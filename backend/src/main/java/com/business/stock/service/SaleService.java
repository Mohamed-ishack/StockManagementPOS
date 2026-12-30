package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.SaleDto;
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
public class SaleService {

    private final SaleRepository saleRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final PaymentRepository paymentRepository;
    private final AuditLogService auditLogService;

    private static class StockDeductionHolder {
        Product product;
        BigDecimal requestedQty;
        BigDecimal previousStock;
        BigDecimal newStock;

        StockDeductionHolder(Product product, BigDecimal requestedQty, BigDecimal previousStock, BigDecimal newStock) {
            this.product = product;
            this.requestedQty = requestedQty;
            this.previousStock = previousStock;
            this.newStock = newStock;
        }
    }

    public SaleService(SaleRepository saleRepository,
                       CustomerRepository customerRepository,
                       ProductRepository productRepository,
                       StockMovementRepository stockMovementRepository,
                       PaymentRepository paymentRepository,
                       AuditLogService auditLogService) {
        this.saleRepository = saleRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.paymentRepository = paymentRepository;
        this.auditLogService = auditLogService;
    }

    /**
     * Create Sale atomically with pessimistic write lock protection against concurrent sales.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public SaleDto.Response createSale(SaleDto.Request request) {
        log.info("Processing sale invoice: {}", request.getInvoiceNumber());

        // Resolve or auto-generate invoice number
        String invoiceNumber;
        if (request.getInvoiceNumber() != null && !request.getInvoiceNumber().isBlank()) {
            invoiceNumber = request.getInvoiceNumber().trim();
        } else {
            String todayStr = (request.getSaleDate() != null ? request.getSaleDate() : LocalDate.now()).toString().replace("-", "");
            invoiceNumber = "INV-POS-" + todayStr + "-" + (int) (1000 + Math.random() * 9000);
        }

        if (saleRepository.existsByInvoiceNumber(invoiceNumber)) {
            throw new DuplicateResourceException("Sale", "invoiceNumber", invoiceNumber);
        }

        // Resolve customer or default to Walk-in Customer
        Customer customer;
        if (request.getCustomerId() != null) {
            customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", request.getCustomerId()));
        } else {
            customer = customerRepository.findByPhone("0000000000")
                    .orElseGet(() -> customerRepository.save(Customer.builder()
                            .name("Walk-in Customer")
                            .phone("0000000000")
                            .creditLimit(BigDecimal.ZERO)
                            .openingBalance(BigDecimal.ZERO)
                            .currentBalance(BigDecimal.ZERO)
                            .active(true)
                            .build()));
        }

        if (Boolean.FALSE.equals(customer.getActive())) {
            throw new BusinessRuleException(String.format("Customer '%s' is inactive and cannot be billed", customer.getName()));
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new BusinessRuleException("Sale invoice must contain at least one line item");
        }

        // Sort items by product ID to avoid deadlocks across concurrent multi-product transactions
        List<SaleDto.ItemRequest> sortedItems = new ArrayList<>(request.getItems());
        sortedItems.sort(Comparator.comparing(SaleDto.ItemRequest::getProductId));

        BigDecimal calculatedSubtotal = BigDecimal.ZERO;
        BigDecimal calculatedDiscountTotal = BigDecimal.ZERO;
        BigDecimal calculatedTaxTotal = BigDecimal.ZERO;

        List<SaleItem> saleItems = new ArrayList<>();
        List<StockDeductionHolder> stockDeductions = new ArrayList<>();

        for (SaleDto.ItemRequest itemReq : sortedItems) {
            Long productId = itemReq.getProductId();
            BigDecimal qty = itemReq.getQuantity();

            if (qty == null || qty.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("Sale item quantity must be strictly greater than zero");
            }

            // Acquire Pessimistic Lock on product row to protect against concurrent negative inventory
            Product product = productRepository.findByIdWithPessimisticLock(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

            if (Boolean.FALSE.equals(product.getActive())) {
                throw new BusinessRuleException(String.format("Product '%s' is inactive and cannot be sold", product.getName()));
            }

            // Validate current stock against requested quantity
            BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
            if (currentStock == null) {
                currentStock = BigDecimal.ZERO;
            }

            if (qty.compareTo(currentStock) > 0) {
                throw new InsufficientStockException(product.getName(), currentStock, qty);
            }

            BigDecimal unitPrice = itemReq.getSellingPrice();
            if (unitPrice == null || unitPrice.compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessRuleException("Selling price cannot be negative");
            }

            BigDecimal lineDiscount = itemReq.getDiscount() != null ? itemReq.getDiscount() : BigDecimal.ZERO;
            if (lineDiscount.compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessRuleException("Item discount cannot be negative");
            }

            BigDecimal taxPercent = itemReq.getTaxPercentage() != null ? itemReq.getTaxPercentage() : BigDecimal.ZERO;
            if (taxPercent.compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessRuleException("Tax percentage cannot be negative");
            }

            // Calculations per item using BigDecimal
            BigDecimal grossLineAmount = qty.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
            if (lineDiscount.compareTo(grossLineAmount) > 0) {
                throw new BusinessRuleException(String.format(
                        "Line discount (%s) cannot exceed line subtotal (%s) for product %s",
                        lineDiscount, grossLineAmount, product.getName()));
            }

            BigDecimal taxableAmount = grossLineAmount.subtract(lineDiscount).setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTaxAmount = taxableAmount.multiply(taxPercent)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = taxableAmount.add(lineTaxAmount).setScale(2, RoundingMode.HALF_UP);

            calculatedSubtotal = calculatedSubtotal.add(grossLineAmount);
            calculatedDiscountTotal = calculatedDiscountTotal.add(lineDiscount);
            calculatedTaxTotal = calculatedTaxTotal.add(lineTaxAmount);

            SaleItem saleItem = SaleItem.builder()
                    .product(product)
                    .quantity(qty)
                    .sellingPrice(unitPrice)
                    .discount(lineDiscount)
                    .taxPercentage(taxPercent)
                    .total(lineTotal)
                    .build();

            saleItems.add(saleItem);

            BigDecimal newStock = currentStock.subtract(qty);
            stockDeductions.add(new StockDeductionHolder(product, qty, currentStock, newStock));
        }

        BigDecimal calculatedGrandTotal = calculatedSubtotal.subtract(calculatedDiscountTotal)
                .add(calculatedTaxTotal)
                .setScale(2, RoundingMode.HALF_UP);

        // Payment status & amount validation
        PaymentStatus paymentStatus = request.getPaymentStatus();
        BigDecimal paidAmount = request.getPaidAmount() != null ? request.getPaidAmount() : BigDecimal.ZERO;
        paidAmount = paidAmount.setScale(2, RoundingMode.HALF_UP);

        if (paymentStatus == PaymentStatus.PAID) {
            // The backend is the single source of truth for tax, discount, and grand total.
            // For PAID status, automatically align paidAmount with the backend-calculated grand total.
            paidAmount = calculatedGrandTotal;
        } else if (paymentStatus == PaymentStatus.CREDIT) {
            if (paidAmount.compareTo(BigDecimal.ZERO) != 0) {
                throw new BusinessRuleException(String.format(
                        "For CREDIT payment status, paid amount must be 0, but got (%s)", paidAmount));
            }
        } else if (paymentStatus == PaymentStatus.PARTIAL) {
            if (paidAmount.compareTo(BigDecimal.ZERO) <= 0 || paidAmount.compareTo(calculatedGrandTotal) >= 0) {
                throw new BusinessRuleException(String.format(
                        "For PARTIAL payment, paid amount (%s) must be greater than 0 and less than grand total (%s)",
                        paidAmount, calculatedGrandTotal));
            }
        }

        if (paidAmount.compareTo(BigDecimal.ZERO) > 0 && request.getPaymentMethod() == null) {
            throw new BusinessRuleException("Payment method is required when paid amount is greater than zero");
        }

        // Save Sale Header and Items
        Sale sale = Sale.builder()
                .invoiceNumber(invoiceNumber)
                .customer(customer)
                .saleDate(request.getSaleDate())
                .subtotal(calculatedSubtotal)
                .discount(calculatedDiscountTotal)
                .taxAmount(calculatedTaxTotal)
                .grandTotal(calculatedGrandTotal)
                .paymentStatus(paymentStatus)
                .status(SaleStatus.COMPLETED)
                .build();

        for (SaleItem si : saleItems) {
            sale.addItem(si);
        }

        Sale savedSale = saleRepository.save(sale);
        String currentUser = getCurrentUsername();

        // Decrease stock & create StockMovement records
        for (StockDeductionHolder holder : stockDeductions) {
            StockMovement movement = StockMovement.builder()
                    .product(holder.product)
                    .movementType(StockMovementType.SALE)
                    .quantity(holder.requestedQty.negate()) // negative quantity in ledger
                    .previousStock(holder.previousStock)
                    .newStock(holder.newStock)
                    .referenceType("SALE")
                    .referenceId(savedSale.getId())
                    .remarks(String.format("Sold via invoice #%s", invoiceNumber))
                    .createdBy(currentUser)
                    .build();

            stockMovementRepository.save(movement);
        }

        // Record Payment if paid amount > 0
        if (paidAmount.compareTo(BigDecimal.ZERO) > 0) {
            String paymentNumber = "PAY-SL-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            Payment payment = Payment.builder()
                    .paymentNumber(paymentNumber)
                    .paymentDate(request.getSaleDate())
                    .amount(paidAmount)
                    .paymentMethod(request.getPaymentMethod())
                    .referenceType("SALE")
                    .referenceId(savedSale.getId())
                    .notes("Payment for Sale invoice #" + invoiceNumber)
                    .build();

            paymentRepository.save(payment);
        }

        // Update Customer balance: balance increases by due amount
        BigDecimal dueAmount = calculatedGrandTotal.subtract(paidAmount).setScale(2, RoundingMode.HALF_UP);
        if (dueAmount.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal currentCustBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
            customer.setCurrentBalance(currentCustBalance.add(dueAmount));
            customerRepository.save(customer);
        }

        auditLogService.log(AuditAction.SALE, "SALE", savedSale.getId(), null,
                String.format("Invoice #%s, Total: %s, Paid: %s, Customer: %s",
                        savedSale.getInvoiceNumber(), savedSale.getGrandTotal(), paidAmount, customer.getName()),
                currentUser, null);

        return mapToResponse(savedSale, paidAmount, dueAmount);
    }

    @Transactional(readOnly = true)
    public SaleDto.Response getSaleById(Long id) {
        Sale sale = saleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale", "id", id));

        BigDecimal paidAmount = getSalePaidAmount(sale.getId());
        BigDecimal dueAmount = sale.getStatus() == SaleStatus.VOID
                ? BigDecimal.ZERO
                : sale.getGrandTotal().subtract(paidAmount).max(BigDecimal.ZERO);

        return mapToResponse(sale, paidAmount, dueAmount);
    }

    @Transactional(readOnly = true)
    public Page<SaleDto.Response> getSales(
            String search,
            Long customerId,
            SaleStatus status,
            PaymentStatus paymentStatus,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        Page<Sale> sales = saleRepository.searchSales(term, customerId, status, paymentStatus, startDate, endDate, pageable);

        if (sales.isEmpty()) {
            return sales.map(s -> mapToResponse(s, BigDecimal.ZERO, BigDecimal.ZERO));
        }

        List<Long> saleIds = sales.getContent().stream().map(Sale::getId).toList();
        Map<Long, BigDecimal> paidMap = new HashMap<>();
        List<Object[]> paidData = paymentRepository.calculateTotalPaidForReferenceIds("SALE", saleIds);
        for (Object[] row : paidData) {
            Long sId = (Long) row[0];
            BigDecimal paidAmt = (BigDecimal) row[1];
            paidMap.put(sId, paidAmt != null ? paidAmt : BigDecimal.ZERO);
        }

        return sales.map(s -> {
            BigDecimal paid = paidMap.getOrDefault(s.getId(), BigDecimal.ZERO);
            BigDecimal due = s.getStatus() == SaleStatus.VOID
                    ? BigDecimal.ZERO
                    : s.getGrandTotal().subtract(paid).max(BigDecimal.ZERO);
            return mapToResponse(s, paid, due);
        });
    }

    /**
     * Cancel / Void a Sale invoice atomically:
     * - Restores stock back with a reverse StockMovement of type ADJUSTMENT_IN
     * - Decrements customer due balance
     * - Marks sale as VOID
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public SaleDto.Response cancelSale(Long id, String reason) {
        log.info("Cancelling sale id: {}", id);

        Sale sale = saleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale", "id", id));

        if (sale.getStatus() == SaleStatus.VOID) {
            throw new BusinessRuleException(String.format("Sale invoice '%s' is already VOID", sale.getInvoiceNumber()));
        }

        Customer customer = sale.getCustomer();
        String currentUser = getCurrentUsername();

        // Sort items by product ID to avoid deadlock when locking
        List<SaleItem> sortedItems = new ArrayList<>(sale.getItems());
        sortedItems.sort(Comparator.comparing(item -> item.getProduct().getId()));

        // Restore Stock for each sold item
        for (SaleItem item : sortedItems) {
            Product product = productRepository.findByIdWithPessimisticLock(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", item.getProduct().getId()));

            BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(product.getId());
            BigDecimal restoredQty = item.getQuantity();
            BigDecimal newStock = currentStock.add(restoredQty);

            StockMovement reversalMovement = StockMovement.builder()
                    .product(product)
                    .movementType(StockMovementType.ADJUSTMENT_IN)
                    .quantity(restoredQty) // positive to replenish stock
                    .previousStock(currentStock)
                    .newStock(newStock)
                    .referenceType("SALE_VOID")
                    .referenceId(sale.getId())
                    .remarks(String.format("Reversal of voided sale invoice #%s. Reason: %s", sale.getInvoiceNumber(), reason))
                    .createdBy(currentUser)
                    .build();

            stockMovementRepository.save(reversalMovement);
        }

        // Reverse customer balance for unpaid portion
        BigDecimal paidAmount = getSalePaidAmount(sale.getId());
        BigDecimal dueAmount = sale.getGrandTotal().subtract(paidAmount).max(BigDecimal.ZERO);

        if (dueAmount.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal currentCustBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
            customer.setCurrentBalance(currentCustBalance.subtract(dueAmount));
            customerRepository.save(customer);
        }

        // Void associated payments with audit notes
        List<Payment> linkedPayments = paymentRepository.findByReferenceTypeAndReferenceIdAndActiveTrue("SALE", sale.getId());
        for (Payment p : linkedPayments) {
            p.setStatus(PaymentStatus.REFUNDED);
            p.setNotes(String.format("[SALE VOID REVERSAL] Invoice #%s voided. Reason: %s", sale.getInvoiceNumber(), reason));
            paymentRepository.save(p);
        }

        sale.setStatus(SaleStatus.VOID);
        Sale updatedSale = saleRepository.save(sale);

        return mapToResponse(updatedSale, paidAmount, BigDecimal.ZERO);
    }

    private BigDecimal getSalePaidAmount(Long saleId) {
        BigDecimal paid = paymentRepository.calculateTotalPaidForReference("SALE", saleId);
        return paid != null ? paid : BigDecimal.ZERO;
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }

    private SaleDto.Response mapToResponse(Sale sale, BigDecimal paidAmount, BigDecimal dueAmount) {
        List<SaleDto.ItemResponse> itemResponses = sale.getItems().stream()
                .map(item -> SaleDto.ItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .sellingPrice(item.getSellingPrice())
                        .taxPercentage(item.getTaxPercentage())
                        .discount(item.getDiscount())
                        .total(item.getTotal())
                        .build())
                .toList();

        return SaleDto.Response.builder()
                .id(sale.getId())
                .invoiceNumber(sale.getInvoiceNumber())
                .customerId(sale.getCustomer().getId())
                .customerName(sale.getCustomer().getName())
                .customerPhone(sale.getCustomer().getPhone())
                .saleDate(sale.getSaleDate())
                .subtotal(sale.getSubtotal())
                .discount(sale.getDiscount())
                .taxAmount(sale.getTaxAmount())
                .grandTotal(sale.getGrandTotal())
                .paidAmount(paidAmount)
                .dueAmount(dueAmount)
                .paymentStatus(sale.getPaymentStatus())
                .status(sale.getStatus())
                .items(itemResponses)
                .createdAt(sale.getCreatedAt())
                .updatedAt(sale.getUpdatedAt())
                .build();
    }
}
