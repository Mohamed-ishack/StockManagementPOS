package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.StockDto;
import com.business.stock.entity.Product;
import com.business.stock.entity.StockMovement;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.ProductRepository;
import com.business.stock.repository.StockMovementRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Slf4j
@Service
public class StockService {

    private final StockMovementRepository stockMovementRepository;
    private final ProductRepository productRepository;
    private final AuditLogService auditLogService;

    public StockService(StockMovementRepository stockMovementRepository,
                        ProductRepository productRepository,
                        AuditLogService auditLogService) {
        this.stockMovementRepository = stockMovementRepository;
        this.productRepository = productRepository;
        this.auditLogService = auditLogService;
    }

    /**
     * Get stock status for all products or filtered by search and category via DB Specification.
     */
    @Transactional(readOnly = true)
    public Page<StockDto.ProductStockResponse> getCurrentStock(String search, Long categoryId, Pageable pageable) {
        org.springframework.data.jpa.domain.Specification<Product> spec =
                com.business.stock.repository.ProductSpecifications.filter(search, null, null, categoryId, null, true);
        Page<Product> products = productRepository.findAll(spec, pageable);

        if (products.isEmpty()) {
            return products.map(p -> mapToProductStockResponse(p, BigDecimal.ZERO));
        }

        List<Long> productIds = products.getContent().stream().map(Product::getId).toList();
        java.util.Map<Long, BigDecimal> stockMap = new java.util.HashMap<>();
        List<Object[]> stockData = stockMovementRepository.calculateCurrentStockForProductIds(productIds);
        for (Object[] row : stockData) {
            Long pId = (Long) row[0];
            BigDecimal qty = (BigDecimal) row[1];
            stockMap.put(pId, qty != null ? qty : BigDecimal.ZERO);
        }

        return products.map(p -> mapToProductStockResponse(p, stockMap.getOrDefault(p.getId(), BigDecimal.ZERO)));
    }

    /**
     * Get current stock details for a single product.
     */
    @Transactional(readOnly = true)
    public StockDto.ProductStockResponse getProductStock(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));
        return mapToProductStockResponse(product);
    }

    /**
     * Get products whose current stock <= minimumStock and > 0 using aggregation data.
     */
    @Transactional(readOnly = true)
    public Page<StockDto.ProductStockResponse> getLowStockProducts(Pageable pageable) {
        List<Object[]> valuationRows = productRepository.getProductStockValuationData();
        List<Long> lowStockIds = new java.util.ArrayList<>();
        java.util.Map<Long, BigDecimal> stockMap = new java.util.HashMap<>();

        for (Object[] row : valuationRows) {
            Long pId = (Long) row[0];
            BigDecimal minStock = (BigDecimal) row[2];
            BigDecimal stock = (BigDecimal) row[3];
            if (minStock == null) minStock = BigDecimal.ZERO;
            if (stock == null) stock = BigDecimal.ZERO;

            if (stock.compareTo(BigDecimal.ZERO) > 0 && stock.compareTo(minStock) <= 0) {
                lowStockIds.add(pId);
                stockMap.put(pId, stock);
            }
        }

        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), lowStockIds.size());
        List<Long> pagedIds = (start <= end && start < lowStockIds.size()) ? lowStockIds.subList(start, end) : List.of();

        List<Product> products = pagedIds.isEmpty() ? List.of() : productRepository.findAllById(pagedIds);
        java.util.Map<Long, Product> productMap = products.stream().collect(Collectors.toMap(Product::getId, p -> p));

        List<StockDto.ProductStockResponse> pagedResponses = pagedIds.stream()
                .filter(productMap::containsKey)
                .map(id -> mapToProductStockResponse(productMap.get(id), stockMap.getOrDefault(id, BigDecimal.ZERO)))
                .toList();

        return new PageImpl<>(pagedResponses, pageable, lowStockIds.size());
    }

    /**
     * Get products whose current stock <= 0 using aggregation data.
     */
    @Transactional(readOnly = true)
    public Page<StockDto.ProductStockResponse> getOutOfStockProducts(Pageable pageable) {
        List<Object[]> valuationRows = productRepository.getProductStockValuationData();
        List<Long> outOfStockIds = new java.util.ArrayList<>();
        java.util.Map<Long, BigDecimal> stockMap = new java.util.HashMap<>();

        for (Object[] row : valuationRows) {
            Long pId = (Long) row[0];
            BigDecimal stock = (BigDecimal) row[3];
            if (stock == null) stock = BigDecimal.ZERO;

            if (stock.compareTo(BigDecimal.ZERO) <= 0) {
                outOfStockIds.add(pId);
                stockMap.put(pId, stock);
            }
        }

        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), outOfStockIds.size());
        List<Long> pagedIds = (start <= end && start < outOfStockIds.size()) ? outOfStockIds.subList(start, end) : List.of();

        List<Product> products = pagedIds.isEmpty() ? List.of() : productRepository.findAllById(pagedIds);
        java.util.Map<Long, Product> productMap = products.stream().collect(Collectors.toMap(Product::getId, p -> p));

        List<StockDto.ProductStockResponse> pagedResponses = pagedIds.stream()
                .filter(productMap::containsKey)
                .map(id -> mapToProductStockResponse(productMap.get(id), stockMap.getOrDefault(id, BigDecimal.ZERO)))
                .toList();

        return new PageImpl<>(pagedResponses, pageable, outOfStockIds.size());
    }

    /**
     * Get inventory valuation summary across all active products via single-pass projection.
     */
    @Transactional(readOnly = true)
    public StockDto.ValuationSummaryResponse getStockValuationSummary() {
        List<Object[]> valuationRows = productRepository.getProductStockValuationData();
        long inStockCount = 0;
        long lowStockCount = 0;
        long outOfStockCount = 0;

        BigDecimal totalQuantity = BigDecimal.ZERO;
        BigDecimal totalCost = BigDecimal.ZERO;
        BigDecimal totalRetail = BigDecimal.ZERO;

        java.util.Map<Long, BigDecimal> sellingPriceMap = new java.util.HashMap<>();
        for (Product p : productRepository.findByActiveTrue(Pageable.unpaged()).getContent()) {
            sellingPriceMap.put(p.getId(), p.getSellingPrice() != null ? p.getSellingPrice() : BigDecimal.ZERO);
        }

        for (Object[] row : valuationRows) {
            Long productId = (Long) row[0];
            BigDecimal purchasePrice = (BigDecimal) row[1];
            BigDecimal minStock = (BigDecimal) row[2];
            BigDecimal stock = (BigDecimal) row[3];
            BigDecimal sellingPrice = sellingPriceMap.getOrDefault(productId, BigDecimal.ZERO);

            if (purchasePrice == null) purchasePrice = BigDecimal.ZERO;
            if (minStock == null) minStock = BigDecimal.ZERO;
            if (stock == null) stock = BigDecimal.ZERO;

            if (stock.compareTo(BigDecimal.ZERO) <= 0) {
                outOfStockCount++;
            } else {
                inStockCount++;
                if (stock.compareTo(minStock) <= 0) {
                    lowStockCount++;
                }
            }

            if (stock.compareTo(BigDecimal.ZERO) > 0) {
                totalQuantity = totalQuantity.add(stock);
                totalCost = totalCost.add(stock.multiply(purchasePrice).setScale(2, RoundingMode.HALF_UP));
                totalRetail = totalRetail.add(stock.multiply(sellingPrice).setScale(2, RoundingMode.HALF_UP));
            }
        }

        BigDecimal potentialProfit = totalRetail.subtract(totalCost).setScale(2, RoundingMode.HALF_UP);

        return StockDto.ValuationSummaryResponse.builder()
                .totalProducts(valuationRows.size())
                .inStockProducts(inStockCount)
                .lowStockProducts(lowStockCount)
                .outOfStockProducts(outOfStockCount)
                .totalQuantityOnHand(totalQuantity.setScale(3, RoundingMode.HALF_UP))
                .totalValuationAtCost(totalCost)
                .totalValuationAtRetail(totalRetail)
                .potentialProfit(potentialProfit)
                .build();
    }

    /**
     * Search and filter all stock movements.
     */
    @Transactional(readOnly = true)
    public Page<StockDto.MovementResponse> getStockMovements(
            Long productId,
            StockMovementType movementType,
            String referenceType,
            LocalDateTime startDate,
            LocalDateTime endDate,
            String search,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        String refType = (referenceType != null && !referenceType.trim().isEmpty()) ? referenceType.trim() : null;

        Page<StockMovement> movements = stockMovementRepository.searchMovements(
                productId, movementType, refType, startDate, endDate, term, pageable);

        return movements.map(this::mapToMovementResponse);
    }

    /**
     * Get stock movement history for a specific product.
     */
    @Transactional(readOnly = true)
    public Page<StockDto.MovementResponse> getProductStockHistory(Long productId, Pageable pageable) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product", "id", productId);
        }
        Page<StockMovement> movements = stockMovementRepository.findByProductId(productId, pageable);
        return movements.map(this::mapToMovementResponse);
    }

    /**
     * Process stock adjustment atomically with Pessimistic Locking.
     * Ensures every adjustment produces a traceable StockMovement with reason, remarks, and user.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public StockDto.MovementResponse adjustStock(StockDto.AdjustmentRequest request) {
        log.info("Processing stock adjustment for product ID: {}, type: {}", request.getProductId(), request.getMovementType());

        if (request.getQuantity() == null || request.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Adjustment quantity must be strictly greater than zero");
        }

        // Validate movement type
        StockMovementType type = request.getMovementType();
        boolean isIncrease = (type == StockMovementType.ADJUSTMENT_IN || type == StockMovementType.TRANSFER_IN || type == StockMovementType.OPENING_STOCK);
        boolean isDecrease = (type == StockMovementType.ADJUSTMENT_OUT || type == StockMovementType.TRANSFER_OUT || type == StockMovementType.DAMAGE);

        if (!isIncrease && !isDecrease) {
            throw new BusinessRuleException(String.format("Movement type '%s' is not valid for manual stock adjustment", type));
        }

        // Pessimistic lock product row during adjustment
        Product product = productRepository.findByIdWithPessimisticLock(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", request.getProductId()));

        BigDecimal currentStock = calculateCurrentStock(product.getId());

        BigDecimal delta = isIncrease ? request.getQuantity() : request.getQuantity().negate();
        BigDecimal newStock = currentStock.add(delta);

        // If decreasing, ensure sufficient stock
        if (isDecrease && newStock.compareTo(BigDecimal.ZERO) < 0) {
            throw new InsufficientStockException(
                    String.format("Cannot deduct %s units from product '%s'. Available stock: %s",
                            request.getQuantity(), product.getName(), currentStock));
        }

        String currentUser = getCurrentUsername();
        String fullRemarks = String.format("[%s] %s", request.getReason().trim(), request.getRemarks().trim());

        // Create traceable StockMovement
        StockMovement movement = StockMovement.builder()
                .product(product)
                .movementType(type)
                .quantity(delta)
                .previousStock(currentStock)
                .newStock(newStock)
                .referenceType("STOCK_ADJUSTMENT")
                .referenceId(product.getId())
                .remarks(fullRemarks)
                .createdBy(currentUser)
                .build();

        StockMovement savedMovement = stockMovementRepository.save(movement);
        log.info("Stock adjustment recorded: product={}, delta={}, previousStock={}, newStock={}",
                product.getName(), delta, currentStock, newStock);

        auditLogService.log(AuditAction.STOCK_ADJUSTMENT, "PRODUCT", product.getId(),
                "Stock: " + currentStock, "Stock: " + newStock + " (" + type + " " + request.getQuantity() + ")",
                currentUser, null);

        return mapToMovementResponse(savedMovement);
    }

    private BigDecimal calculateCurrentStock(Long productId) {
        BigDecimal stock = stockMovementRepository.calculateCurrentStockByProductId(productId);
        return stock != null ? stock.setScale(3, RoundingMode.HALF_UP) : BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP);
    }

    private StockDto.ProductStockResponse mapToProductStockResponse(Product product) {
        BigDecimal currentStock = calculateCurrentStock(product.getId());
        return mapToProductStockResponse(product, currentStock);
    }

    private StockDto.ProductStockResponse mapToProductStockResponse(Product product, BigDecimal currentStock) {
        BigDecimal minStock = product.getMinimumStock() != null ? product.getMinimumStock() : BigDecimal.ZERO;
        BigDecimal purchasePrice = product.getPurchasePrice() != null ? product.getPurchasePrice() : BigDecimal.ZERO;
        BigDecimal sellingPrice = product.getSellingPrice() != null ? product.getSellingPrice() : BigDecimal.ZERO;

        BigDecimal stockValCost = currentStock.compareTo(BigDecimal.ZERO) > 0
                ? currentStock.multiply(purchasePrice).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        BigDecimal stockValRetail = currentStock.compareTo(BigDecimal.ZERO) > 0
                ? currentStock.multiply(sellingPrice).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        boolean isOutOfStock = currentStock.compareTo(BigDecimal.ZERO) <= 0;
        boolean isLowStock = currentStock.compareTo(minStock) <= 0;

        return StockDto.ProductStockResponse.builder()
                .productId(product.getId())
                .sku(product.getSku())
                .barcode(product.getBarcode())
                .productName(product.getName())
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .brandName(product.getBrand() != null ? product.getBrand().getName() : null)
                .unitName(product.getUnit() != null ? product.getUnit().getName() : null)
                .unitSymbol(product.getUnit() != null ? product.getUnit().getShortName() : null)
                .purchasePrice(purchasePrice)
                .sellingPrice(sellingPrice)
                .currentStock(currentStock)
                .minimumStock(minStock)
                .stockValueAtPurchasePrice(stockValCost)
                .stockValueAtSellingPrice(stockValRetail)
                .isLowStock(isLowStock)
                .isOutOfStock(isOutOfStock)
                .active(product.getActive())
                .build();
    }

    private StockDto.MovementResponse mapToMovementResponse(StockMovement sm) {
        return StockDto.MovementResponse.builder()
                .id(sm.getId())
                .productId(sm.getProduct().getId())
                .productSku(sm.getProduct().getSku())
                .productName(sm.getProduct().getName())
                .movementType(sm.getMovementType())
                .quantity(sm.getQuantity())
                .previousStock(sm.getPreviousStock())
                .newStock(sm.getNewStock())
                .referenceType(sm.getReferenceType())
                .referenceId(sm.getReferenceId())
                .remarks(sm.getRemarks())
                .createdBy(sm.getCreatedBy())
                .createdAt(sm.getCreatedAt())
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
