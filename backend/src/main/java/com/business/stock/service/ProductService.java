package com.business.stock.service;

import com.business.stock.dto.ProductCreateRequest;
import com.business.stock.dto.ProductResponse;
import com.business.stock.dto.ProductUpdateRequest;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Product;
import com.business.stock.entity.Unit;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.ProductMapper;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Slf4j
@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final UnitRepository unitRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ProductMapper productMapper;

    @Value("${app.business.enforce-selling-price-gte-purchase:false}")
    private boolean enforceSellingGtePurchase;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository,
                          BrandRepository brandRepository,
                          UnitRepository unitRepository,
                          StockMovementRepository stockMovementRepository,
                          ProductMapper productMapper) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.unitRepository = unitRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.productMapper = productMapper;
    }

    @Transactional
    public ProductResponse createProduct(ProductCreateRequest request) {
        log.info("Creating new product with SKU: {}", request.getSku());

        // 1. Uniqueness Validations
        if (productRepository.existsBySku(request.getSku().trim())) {
            throw new DuplicateResourceException("Product", "SKU", request.getSku());
        }
        if (request.getBarcode() != null && !request.getBarcode().isBlank()) {
            if (productRepository.existsByBarcode(request.getBarcode().trim())) {
                throw new DuplicateResourceException("Product", "barcode", request.getBarcode());
            }
        }

        // 2. Business rule check: Selling price vs Purchase price
        validatePriceRelationship(request.getSellingPrice(), request.getPurchasePrice());

        // 3. Resolve associations
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));

        Brand brand = null;
        if (request.getBrandId() != null) {
            brand = brandRepository.findById(request.getBrandId())
                    .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", request.getBrandId()));
        }

        Unit unit = unitRepository.findById(request.getUnitId())
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", request.getUnitId()));

        Product product = productMapper.toEntity(request, category, brand, unit);
        Product savedProduct = productRepository.save(product);

        log.info("Product created successfully with id: {}", savedProduct.getId());
        return productMapper.toResponse(savedProduct, BigDecimal.ZERO);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductUpdateRequest request) {
        log.info("Updating product id: {}", id);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        // Validate SKU uniqueness if modified
        if (request.getSku() != null && !request.getSku().trim().equalsIgnoreCase(product.getSku())) {
            if (productRepository.existsBySku(request.getSku().trim())) {
                throw new DuplicateResourceException("Product", "SKU", request.getSku());
            }
        }

        // Validate Barcode uniqueness if modified
        if (request.getBarcode() != null && !request.getBarcode().isBlank()) {
            if (product.getBarcode() == null || !request.getBarcode().trim().equalsIgnoreCase(product.getBarcode())) {
                if (productRepository.existsByBarcode(request.getBarcode().trim())) {
                    throw new DuplicateResourceException("Product", "barcode", request.getBarcode());
                }
            }
        }

        validatePriceRelationship(request.getSellingPrice(), request.getPurchasePrice());

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));

        Brand brand = null;
        if (request.getBrandId() != null) {
            brand = brandRepository.findById(request.getBrandId())
                    .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", request.getBrandId()));
        }

        Unit unit = unitRepository.findById(request.getUnitId())
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", request.getUnitId()));

        productMapper.updateEntityFromRequest(product, request, category, brand, unit);
        Product updatedProduct = productRepository.save(product);

        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(updatedProduct.getId());
        return productMapper.toResponse(updatedProduct, currentStock);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
        return productMapper.toResponse(product, currentStock);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductBySku(String sku) {
        Product product = productRepository.findBySku(sku.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "SKU", sku));

        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
        return productMapper.toResponse(product, currentStock);
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductByBarcode(String barcode) {
        Product product = productRepository.findByBarcode(barcode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "barcode", barcode));

        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
        return productMapper.toResponse(product, currentStock);
    }

    @Transactional(readOnly = true)
    public Page<ProductResponse> getProducts(
            String search,
            String sku,
            String barcode,
            Long categoryId,
            Long brandId,
            Boolean active,
            Pageable pageable) {

        Specification<Product> spec = ProductSpecifications.filter(search, sku, barcode, categoryId, brandId, active);
        Page<Product> productPage = productRepository.findAll(spec, pageable);

        if (productPage.isEmpty()) {
            return productPage.map(p -> productMapper.toResponse(p, BigDecimal.ZERO));
        }

        List<Long> productIds = productPage.getContent().stream().map(Product::getId).toList();
        Map<Long, BigDecimal> stockMap = new HashMap<>();
        List<Object[]> stockData = stockMovementRepository.calculateCurrentStockForProductIds(productIds);
        for (Object[] row : stockData) {
            Long pId = (Long) row[0];
            BigDecimal qty = (BigDecimal) row[1];
            stockMap.put(pId, qty != null ? qty : BigDecimal.ZERO);
        }

        return productPage.map(product -> {
            BigDecimal currentStock = stockMap.getOrDefault(product.getId(), BigDecimal.ZERO);
            return productMapper.toResponse(product, currentStock);
        });
    }

    @Transactional
    public ProductResponse toggleActive(Long id, boolean active) {
        log.info("Request to toggle active status for product id: {} to {}", id, active);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        product.setActive(active);
        Product saved = productRepository.save(product);
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(saved.getId());
        return productMapper.toResponse(saved, currentStock);
    }

    @Transactional
    public void deleteProduct(Long id, boolean force) {
        log.info("Request to permanently delete product id: {}, force: {}", id, force);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        long saleItemsCount = productRepository.countSaleItemsByProductId(id);
        long purchaseItemsCount = productRepository.countPurchaseItemsByProductId(id);
        long salesReturnItemsCount = productRepository.countSalesReturnItemsByProductId(id);
        long purchaseReturnItemsCount = productRepository.countPurchaseReturnItemsByProductId(id);
        long stockMovementsCount = productRepository.countStockMovementsByProductId(id);

        long commercialRecordsCount = saleItemsCount + purchaseItemsCount + salesReturnItemsCount + purchaseReturnItemsCount;

        if (commercialRecordsCount > 0 && !force) {
            String details = String.format("%d sales, %d purchases, %d sales returns, %d purchase returns",
                    saleItemsCount, purchaseItemsCount, salesReturnItemsCount, purchaseReturnItemsCount);
            throw new BusinessRuleException(String.format(
                    "Product '%s' (SKU: %s) has transaction history (%s). Confirm force deletion to permanently delete the product and its transaction records, or deactivate it instead.",
                    product.getName(), product.getSku(), details
            ));
        }

        if (salesReturnItemsCount > 0) {
            log.info("Deleting {} sales return items for product id {}", salesReturnItemsCount, id);
            productRepository.deleteSalesReturnItemsByProductId(id);
        }
        if (purchaseReturnItemsCount > 0) {
            log.info("Deleting {} purchase return items for product id {}", purchaseReturnItemsCount, id);
            productRepository.deletePurchaseReturnItemsByProductId(id);
        }
        if (saleItemsCount > 0) {
            log.info("Deleting {} sale items for product id {}", saleItemsCount, id);
            productRepository.deleteSaleItemsByProductId(id);
        }
        if (purchaseItemsCount > 0) {
            log.info("Deleting {} purchase items for product id {}", purchaseItemsCount, id);
            productRepository.deletePurchaseItemsByProductId(id);
        }
        if (stockMovementsCount > 0) {
            log.info("Deleting {} stock movements for product id {}", stockMovementsCount, id);
            productRepository.deleteStockMovementsByProductId(id);
        }

        log.info("Permanently deleting product id: {}", id);
        productRepository.delete(product);
        productRepository.flush();
    }

    @Transactional
    public ProductResponse deactivateOrDeleteProduct(Long id) {
        log.info("Request to deactivate or delete product id: {}", id);

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        boolean hasHistory = productRepository.hasTransactionHistory(id);

        if (hasHistory) {
            log.info("Product id {} has historical transactions. Soft deactivating (active=false).", id);
            product.setActive(false);
            Product saved = productRepository.save(product);
            BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(saved.getId());
            return productMapper.toResponse(saved, currentStock);
        } else {
            log.info("Product id {} has no transaction history. Performing hard delete.", id);
            productRepository.delete(product);
            return productMapper.toResponse(product, BigDecimal.ZERO);
        }
    }

    private void validatePriceRelationship(BigDecimal sellingPrice, BigDecimal purchasePrice) {
        if (enforceSellingGtePurchase && sellingPrice.compareTo(purchasePrice) < 0) {
            throw new BusinessRuleException(String.format(
                    "Configured business rule requires selling price (%s) to be greater than or equal to purchase price (%s)",
                    sellingPrice, purchasePrice
            ));
        }
    }
}
