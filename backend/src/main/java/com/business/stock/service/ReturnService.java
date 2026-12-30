package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.ReturnItemAction;
import com.business.stock.common.enums.ReturnStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.ReturnDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Slf4j
@Service
public class ReturnService {

    private final SalesReturnRepository salesReturnRepository;
    private final PurchaseReturnRepository purchaseReturnRepository;
    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final StockMovementRepository stockMovementRepository;
    private final AuditLogService auditLogService;

    // =========================================================================
    // SALES RETURN IMPLEMENTATION
    // =========================================================================

    public ReturnService(SalesReturnRepository salesReturnRepository,
                         PurchaseReturnRepository purchaseReturnRepository,
                         SaleRepository saleRepository,
                         PurchaseRepository purchaseRepository,
                         ProductRepository productRepository,
                         CustomerRepository customerRepository,
                         SupplierRepository supplierRepository,
                         StockMovementRepository stockMovementRepository,
                         AuditLogService auditLogService) {
        this.salesReturnRepository = salesReturnRepository;
        this.purchaseReturnRepository = purchaseReturnRepository;
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public ReturnDto.SalesReturnResponse createSalesReturn(ReturnDto.SalesReturnRequest request) {
        String returnNumber = request.getReturnNumber().trim();
        log.info("Processing sales return: {}", returnNumber);

        if (salesReturnRepository.existsByReturnNumber(returnNumber)) {
            throw new DuplicateResourceException("SalesReturn", "returnNumber", returnNumber);
        }

        Sale sale = saleRepository.findById(request.getSaleId())
                .orElseThrow(() -> new ResourceNotFoundException("Sale", "id", request.getSaleId()));

        if ("VOID".equalsIgnoreCase(sale.getStatus().name())) {
            throw new BusinessRuleException(String.format("Sale invoice '%s' is VOID; cannot process return", sale.getInvoiceNumber()));
        }

        Customer customer = sale.getCustomer();
        Map<Long, SaleItem> saleItemMap = new HashMap<>();
        for (SaleItem si : sale.getItems()) {
            saleItemMap.put(si.getProduct().getId(), si);
        }

        List<SalesReturnItem> returnItems = new ArrayList<>();
        BigDecimal totalRefundAmount = BigDecimal.ZERO;
        String currentUser = getCurrentUsername();

        // Sort items by product ID to avoid deadlocks across concurrent threads
        List<ReturnDto.SalesReturnItemRequest> sortedItems = new ArrayList<>(request.getItems());
        sortedItems.sort(Comparator.comparing(ReturnDto.SalesReturnItemRequest::getProductId));

        for (ReturnDto.SalesReturnItemRequest itemReq : sortedItems) {
            Long productId = itemReq.getProductId();
            BigDecimal returnQty = itemReq.getQuantity();

            if (returnQty == null || returnQty.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("Return quantity must be strictly greater than zero");
            }

            SaleItem originalSaleItem = saleItemMap.get(productId);
            if (originalSaleItem == null) {
                throw new BusinessRuleException(String.format(
                        "Product ID %d was not part of original Sale invoice '%s'", productId, sale.getInvoiceNumber()));
            }

            BigDecimal previouslyReturnedQty = salesReturnRepository.calculateReturnedQuantityForProduct(sale.getId(), productId);
            BigDecimal remainingReturnableQty = originalSaleItem.getQuantity().subtract(previouslyReturnedQty);

            if (returnQty.compareTo(remainingReturnableQty) > 0) {
                throw new BusinessRuleException(String.format(
                        "Cannot return %s units of product '%s'. Originally sold: %s, previously returned: %s, max returnable: %s",
                        returnQty, originalSaleItem.getProduct().getName(), originalSaleItem.getQuantity(), previouslyReturnedQty, remainingReturnableQty));
            }

            BigDecimal effectiveUnitPrice = originalSaleItem.getTotal().divide(originalSaleItem.getQuantity(), 4, RoundingMode.HALF_UP);
            BigDecimal itemTotal = returnQty.multiply(effectiveUnitPrice).setScale(2, RoundingMode.HALF_UP);
            totalRefundAmount = totalRefundAmount.add(itemTotal);

            ReturnItemAction action = itemReq.getAction() != null ? itemReq.getAction() : ReturnItemAction.RESTOCK;

            SalesReturnItem returnItem = SalesReturnItem.builder()
                    .product(originalSaleItem.getProduct())
                    .quantity(returnQty)
                    .unitPrice(originalSaleItem.getSellingPrice())
                    .total(itemTotal)
                    .action(action)
                    .build();

            returnItems.add(returnItem);
        }

        SalesReturn salesReturn = SalesReturn.builder()
                .returnNumber(returnNumber)
                .sale(sale)
                .customer(customer)
                .returnDate(request.getReturnDate())
                .totalAmount(totalRefundAmount)
                .status(ReturnStatus.COMPLETED)
                .reason(request.getReason())
                .build();

        for (SalesReturnItem sri : returnItems) {
            salesReturn.addItem(sri);
        }

        SalesReturn savedSalesReturn = salesReturnRepository.save(salesReturn);

        // Increase Stock for returned items marked for RESTOCK & create StockMovement
        for (SalesReturnItem sri : returnItems) {
            if (sri.getAction() == ReturnItemAction.RESTOCK) {
                Product product = productRepository.findByIdWithPessimisticLock(sri.getProduct().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Product", "id", sri.getProduct().getId()));

                BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
                BigDecimal newStock = currentStock.add(sri.getQuantity());

                StockMovement movement = StockMovement.builder()
                        .product(product)
                        .movementType(StockMovementType.SALES_RETURN)
                        .quantity(sri.getQuantity()) // positive delta
                        .previousStock(currentStock)
                        .newStock(newStock)
                        .referenceType("SALES_RETURN")
                        .referenceId(savedSalesReturn.getId())
                        .remarks(String.format("Customer return #%s for Sale #%s", returnNumber, sale.getInvoiceNumber()))
                        .createdBy(currentUser)
                        .build();

                stockMovementRepository.save(movement);
            }
        }

        // Adjust Customer balance (reduce outstanding balance or credit note)
        BigDecimal currentCustomerBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
        customer.setCurrentBalance(currentCustomerBalance.subtract(totalRefundAmount));
        customerRepository.save(customer);

        auditLogService.log(AuditAction.SALE_RETURN, "SALES_RETURN", savedSalesReturn.getId(), null,
                String.format("Return #%s for Sale #%s, Amount: %s, Customer: %s",
                        returnNumber, sale.getInvoiceNumber(), totalRefundAmount, customer.getName()),
                currentUser, null);

        log.info("Sales Return {} completed. Total refund amount: {}", returnNumber, totalRefundAmount);
        return mapToSalesReturnResponse(savedSalesReturn);
    }

    @Transactional(readOnly = true)
    public ReturnDto.SalesReturnResponse getSalesReturnById(Long id) {
        SalesReturn sr = salesReturnRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SalesReturn", "id", id));
        return mapToSalesReturnResponse(sr);
    }

    @Transactional(readOnly = true)
    public Page<ReturnDto.SalesReturnResponse> getSalesReturns(
            String search,
            Long saleId,
            Long customerId,
            ReturnStatus status,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        Page<SalesReturn> page = salesReturnRepository.searchSalesReturns(term, saleId, customerId, status, startDate, endDate, pageable);
        return page.map(this::mapToSalesReturnResponse);
    }

    // =========================================================================
    // PURCHASE RETURN IMPLEMENTATION
    // =========================================================================

    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public ReturnDto.PurchaseReturnResponse createPurchaseReturn(ReturnDto.PurchaseReturnRequest request) {
        String returnNumber = request.getReturnNumber().trim();
        log.info("Processing purchase return: {}", returnNumber);

        if (purchaseReturnRepository.existsByReturnNumber(returnNumber)) {
            throw new DuplicateResourceException("PurchaseReturn", "returnNumber", returnNumber);
        }

        Purchase purchase = purchaseRepository.findById(request.getPurchaseId())
                .orElseThrow(() -> new ResourceNotFoundException("Purchase", "id", request.getPurchaseId()));

        if ("CANCELLED".equalsIgnoreCase(purchase.getStatus().name())) {
            throw new BusinessRuleException(String.format("Purchase invoice '%s' is CANCELLED; cannot process return", purchase.getInvoiceNumber()));
        }

        Supplier supplier = purchase.getSupplier();
        Map<Long, PurchaseItem> purchaseItemMap = new HashMap<>();
        for (PurchaseItem pi : purchase.getItems()) {
            purchaseItemMap.put(pi.getProduct().getId(), pi);
        }

        List<PurchaseReturnItem> returnItems = new ArrayList<>();
        BigDecimal totalDebitAmount = BigDecimal.ZERO;
        String currentUser = getCurrentUsername();

        // Sort items by product ID
        List<ReturnDto.PurchaseReturnItemRequest> sortedItems = new ArrayList<>(request.getItems());
        sortedItems.sort(Comparator.comparing(ReturnDto.PurchaseReturnItemRequest::getProductId));

        for (ReturnDto.PurchaseReturnItemRequest itemReq : sortedItems) {
            Long productId = itemReq.getProductId();
            BigDecimal returnQty = itemReq.getQuantity();

            if (returnQty == null || returnQty.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("Return quantity must be strictly greater than zero");
            }

            PurchaseItem originalPurchaseItem = purchaseItemMap.get(productId);
            if (originalPurchaseItem == null) {
                throw new BusinessRuleException(String.format(
                        "Product ID %d was not part of original Purchase invoice '%s'", productId, purchase.getInvoiceNumber()));
            }

            BigDecimal previouslyReturnedQty = purchaseReturnRepository.calculateReturnedQuantityForProduct(purchase.getId(), productId);
            BigDecimal remainingReturnableQty = originalPurchaseItem.getQuantity().subtract(previouslyReturnedQty);

            if (returnQty.compareTo(remainingReturnableQty) > 0) {
                throw new BusinessRuleException(String.format(
                        "Cannot return %s units of product '%s'. Originally purchased: %s, previously returned: %s, max returnable: %s",
                        returnQty, originalPurchaseItem.getProduct().getName(), originalPurchaseItem.getQuantity(), previouslyReturnedQty, remainingReturnableQty));
            }

            BigDecimal effectiveUnitPrice = originalPurchaseItem.getTotal().divide(originalPurchaseItem.getQuantity(), 4, RoundingMode.HALF_UP);
            BigDecimal itemTotal = returnQty.multiply(effectiveUnitPrice).setScale(2, RoundingMode.HALF_UP);
            totalDebitAmount = totalDebitAmount.add(itemTotal);

            PurchaseReturnItem returnItem = PurchaseReturnItem.builder()
                    .product(originalPurchaseItem.getProduct())
                    .quantity(returnQty)
                    .unitPrice(originalPurchaseItem.getPurchasePrice())
                    .total(itemTotal)
                    .build();

            returnItems.add(returnItem);
        }

        // Verify available stock before decreasing
        for (PurchaseReturnItem pri : returnItems) {
            Product product = productRepository.findByIdWithPessimisticLock(pri.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", pri.getProduct().getId()));

            BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
            if (currentStock == null || pri.getQuantity().compareTo(currentStock) > 0) {
                throw new InsufficientStockException(
                        String.format("Cannot return %s units to supplier for product '%s'. Current stock available: %s",
                                pri.getQuantity(), product.getName(), currentStock));
            }
        }

        PurchaseReturn purchaseReturn = PurchaseReturn.builder()
                .returnNumber(returnNumber)
                .purchase(purchase)
                .supplier(supplier)
                .returnDate(request.getReturnDate())
                .totalAmount(totalDebitAmount)
                .status(ReturnStatus.COMPLETED)
                .build();

        for (PurchaseReturnItem pri : returnItems) {
            purchaseReturn.addItem(pri);
        }

        PurchaseReturn savedPurchaseReturn = purchaseReturnRepository.save(purchaseReturn);

        // Decrease Stock & create StockMovement for each returned item
        for (PurchaseReturnItem pri : returnItems) {
            Product product = productRepository.findById(pri.getProduct().getId()).orElseThrow();
            BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
            BigDecimal newStock = currentStock.subtract(pri.getQuantity());

            StockMovement movement = StockMovement.builder()
                    .product(product)
                    .movementType(StockMovementType.PURCHASE_RETURN)
                    .quantity(pri.getQuantity().negate()) // negative delta
                    .previousStock(currentStock)
                    .newStock(newStock)
                    .referenceType("PURCHASE_RETURN")
                    .referenceId(savedPurchaseReturn.getId())
                    .remarks(String.format("Supplier debit return #%s for PO #%s", returnNumber, purchase.getInvoiceNumber()))
                    .createdBy(currentUser)
                    .build();

            stockMovementRepository.save(movement);
        }

        // Adjust Supplier accounts payable balance (decrease supplier debt)
        BigDecimal currentSupplierBalance = supplier.getCurrentBalance() != null ? supplier.getCurrentBalance() : BigDecimal.ZERO;
        supplier.setCurrentBalance(currentSupplierBalance.subtract(totalDebitAmount));
        supplierRepository.save(supplier);

        auditLogService.log(AuditAction.PURCHASE_RETURN, "PURCHASE_RETURN", savedPurchaseReturn.getId(), null,
                String.format("Debit Return #%s for PO #%s, Amount: %s, Supplier: %s",
                        returnNumber, purchase.getInvoiceNumber(), totalDebitAmount, supplier.getName()),
                currentUser, null);

        log.info("Purchase Return {} completed. Total debit amount: {}", returnNumber, totalDebitAmount);
        return mapToPurchaseReturnResponse(savedPurchaseReturn);
    }

    @Transactional(readOnly = true)
    public ReturnDto.PurchaseReturnResponse getPurchaseReturnById(Long id) {
        PurchaseReturn pr = purchaseReturnRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseReturn", "id", id));
        return mapToPurchaseReturnResponse(pr);
    }

    @Transactional(readOnly = true)
    public Page<ReturnDto.PurchaseReturnResponse> getPurchaseReturns(
            String search,
            Long purchaseId,
            Long supplierId,
            ReturnStatus status,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        Page<PurchaseReturn> page = purchaseReturnRepository.searchPurchaseReturns(term, purchaseId, supplierId, status, startDate, endDate, pageable);
        return page.map(this::mapToPurchaseReturnResponse);
    }

    private ReturnDto.SalesReturnResponse mapToSalesReturnResponse(SalesReturn sr) {
        List<ReturnDto.SalesReturnItemResponse> itemResponses = sr.getItems().stream()
                .map(item -> ReturnDto.SalesReturnItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .total(item.getTotal())
                        .action(item.getAction())
                        .build())
                .toList();

        return ReturnDto.SalesReturnResponse.builder()
                .id(sr.getId())
                .returnNumber(sr.getReturnNumber())
                .saleId(sr.getSale().getId())
                .saleInvoiceNumber(sr.getSale().getInvoiceNumber())
                .customerId(sr.getCustomer().getId())
                .customerName(sr.getCustomer().getName())
                .returnDate(sr.getReturnDate())
                .totalAmount(sr.getTotalAmount())
                .status(sr.getStatus())
                .reason(sr.getReason())
                .items(itemResponses)
                .createdAt(sr.getCreatedAt())
                .build();
    }

    private ReturnDto.PurchaseReturnResponse mapToPurchaseReturnResponse(PurchaseReturn pr) {
        List<ReturnDto.PurchaseReturnItemResponse> itemResponses = pr.getItems().stream()
                .map(item -> ReturnDto.PurchaseReturnItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .total(item.getTotal())
                        .build())
                .toList();

        return ReturnDto.PurchaseReturnResponse.builder()
                .id(pr.getId())
                .returnNumber(pr.getReturnNumber())
                .purchaseId(pr.getPurchase().getId())
                .purchaseInvoiceNumber(pr.getPurchase().getInvoiceNumber())
                .supplierId(pr.getSupplier().getId())
                .supplierName(pr.getSupplier().getName())
                .returnDate(pr.getReturnDate())
                .totalAmount(pr.getTotalAmount())
                .status(pr.getStatus())
                .items(itemResponses)
                .createdAt(pr.getCreatedAt())
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
