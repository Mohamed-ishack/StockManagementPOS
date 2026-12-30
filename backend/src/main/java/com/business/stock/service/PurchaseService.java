package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Slf4j
@Service
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final PaymentRepository paymentRepository;
    private final AuditLogService auditLogService;

    public PurchaseService(PurchaseRepository purchaseRepository,
                           SupplierRepository supplierRepository,
                           ProductRepository productRepository,
                           StockMovementRepository stockMovementRepository,
                           PaymentRepository paymentRepository,
                           AuditLogService auditLogService) {
        this.purchaseRepository = purchaseRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.paymentRepository = paymentRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public PurchaseDto.Response createPurchase(PurchaseDto.Request request) {
        log.info("Processing purchase creation for invoice: {}", request.getInvoiceNumber());

        // 1. Prevent duplicate invoice number
        String invoiceNumber = request.getInvoiceNumber().trim();
        if (purchaseRepository.existsByInvoiceNumber(invoiceNumber)) {
            throw new DuplicateResourceException("Purchase", "invoiceNumber", invoiceNumber);
        }

        // 2. Validate Supplier
        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", request.getSupplierId()));

        if (!Boolean.TRUE.equals(supplier.getActive())) {
            throw new BusinessRuleException("Cannot create purchase for inactive supplier: " + supplier.getName());
        }

        // 3. Current user auditing
        String currentUser = getCurrentUsername();

        // 4. Calculate items: quantity, purchasePrice, discount, tax, item total
        BigDecimal calculatedSubtotal = BigDecimal.ZERO;
        BigDecimal calculatedDiscountTotal = BigDecimal.ZERO;
        BigDecimal calculatedTaxTotal = BigDecimal.ZERO;

        List<PurchaseItem> purchaseItems = new ArrayList<>();
        List<ProductStockUpdateHolder> stockUpdates = new ArrayList<>();

        for (PurchaseDto.ItemRequest itemReq : request.getItems()) {
            if (itemReq.getQuantity() == null || itemReq.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("Quantity must be greater than zero for all purchase items");
            }

            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", itemReq.getProductId()));

            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new BusinessRuleException("Cannot purchase inactive product: " + product.getName());
            }

            BigDecimal qty = itemReq.getQuantity();
            BigDecimal unitPrice = itemReq.getPurchasePrice();
            BigDecimal itemDiscount = itemReq.getDiscount() != null ? itemReq.getDiscount() : BigDecimal.ZERO;
            BigDecimal taxPct = itemReq.getTaxPercentage() != null ? itemReq.getTaxPercentage() : BigDecimal.ZERO;

            // Line calculation:
            // Base = quantity * unitPrice
            // Discounted Base = Base - discount
            // Tax = Discounted Base * (taxPct / 100)
            // Item Total = Discounted Base + Tax
            BigDecimal baseAmount = qty.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);
            BigDecimal discountedBase = baseAmount.subtract(itemDiscount);
            if (discountedBase.compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessRuleException("Discount cannot exceed item gross total for SKU: " + product.getSku());
            }

            BigDecimal lineTax = discountedBase.multiply(taxPct)
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

            BigDecimal lineTotal = discountedBase.add(lineTax).setScale(2, RoundingMode.HALF_UP);

            calculatedSubtotal = calculatedSubtotal.add(baseAmount);
            calculatedDiscountTotal = calculatedDiscountTotal.add(itemDiscount);
            calculatedTaxTotal = calculatedTaxTotal.add(lineTax);

            PurchaseItem item = PurchaseItem.builder()
                    .product(product)
                    .quantity(qty)
                    .purchasePrice(unitPrice)
                    .discount(itemDiscount)
                    .taxPercentage(taxPct)
                    .total(lineTotal)
                    .build();

            purchaseItems.add(item);
            stockUpdates.add(new ProductStockUpdateHolder(product, qty, unitPrice));
        }

        BigDecimal calculatedGrandTotal = calculatedSubtotal
                .subtract(calculatedDiscountTotal)
                .add(calculatedTaxTotal)
                .setScale(2, RoundingMode.HALF_UP);

        // 5. Payment Validation
        BigDecimal paidAmount = request.getPaidAmount() != null ? request.getPaidAmount() : BigDecimal.ZERO;
        PaymentStatus paymentStatus = request.getPaymentStatus();

        if (paymentStatus == PaymentStatus.PAID) {
            if (paidAmount.compareTo(calculatedGrandTotal) < 0) {
                throw new BusinessRuleException(String.format(
                        "Paid amount (%s) must equal grand total (%s) for payment status PAID",
                        paidAmount, calculatedGrandTotal));
            }
            if (paidAmount.compareTo(calculatedGrandTotal) > 0) {
                throw new BusinessRuleException("Overpayment not permitted. Paid amount exceeds grand total.");
            }
        } else if (paymentStatus == PaymentStatus.CREDIT) {
            paidAmount = BigDecimal.ZERO;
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

        // 6. Save Purchase Header and Items
        Purchase purchase = Purchase.builder()
                .invoiceNumber(invoiceNumber)
                .supplier(supplier)
                .purchaseDate(request.getPurchaseDate())
                .subtotal(calculatedSubtotal)
                .discount(calculatedDiscountTotal)
                .taxAmount(calculatedTaxTotal)
                .grandTotal(calculatedGrandTotal)
                .paymentStatus(paymentStatus)
                .status(PurchaseStatus.RECEIVED)
                .build();

        for (PurchaseItem pi : purchaseItems) {
            purchase.addItem(pi);
        }

        Purchase savedPurchase = purchaseRepository.save(purchase);

        // 7. Increase Stock & Create Immutable StockMovement for each product
        for (ProductStockUpdateHolder holder : stockUpdates) {
            Product prod = holder.product;
            BigDecimal qty = holder.quantity;

            BigDecimal previousStock = stockMovementRepository.calculateCurrentStockByProductId(prod.getId());
            BigDecimal newStock = previousStock.add(qty);

            StockMovement movement = StockMovement.builder()
                    .product(prod)
                    .movementType(StockMovementType.PURCHASE)
                    .quantity(qty) // positive delta
                    .referenceType("PURCHASE")
                    .referenceId(savedPurchase.getId())
                    .previousStock(previousStock)
                    .newStock(newStock)
                    .remarks(String.format("Goods received for PO #%s", invoiceNumber))
                    .createdBy(currentUser)
                    .build();

            stockMovementRepository.save(movement);

            // Update latest purchase price on product master
            prod.setPurchasePrice(holder.unitPrice);
            productRepository.save(prod);
        }

        // 8. Record Payment if paidAmount > 0
        if (paidAmount.compareTo(BigDecimal.ZERO) > 0) {
            Payment payment = Payment.builder()
                    .paymentNumber("PAY-PUR-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase())
                    .paymentMethod(request.getPaymentMethod())
                    .amount(paidAmount)
                    .paymentDate(request.getPurchaseDate())
                    .referenceType("PURCHASE")
                    .referenceId(savedPurchase.getId())
                    .notes("Payment recorded for purchase " + invoiceNumber)
                    .build();
            paymentRepository.save(payment);
        }

        // 9. Update Supplier Accounts Payable Balance
        // Net increase in supplier balance = Grand Total - Paid Amount
        BigDecimal netPayableIncrease = calculatedGrandTotal.subtract(paidAmount);
        supplier.setCurrentBalance(supplier.getCurrentBalance().add(netPayableIncrease));
        supplierRepository.save(supplier);

        auditLogService.log(AuditAction.PURCHASE, "PURCHASE", savedPurchase.getId(), null,
                String.format("Invoice #%s, Total: %s, Paid: %s, Supplier: %s",
                        savedPurchase.getInvoiceNumber(), savedPurchase.getGrandTotal(), paidAmount, supplier.getName()),
                currentUser, null);

        log.info("Purchase {} successfully created with Grand Total: {}, Paid: {}", invoiceNumber, calculatedGrandTotal, paidAmount);
        return toResponseDto(savedPurchase, paidAmount);
    }

    @Transactional(readOnly = true)
    public PurchaseDto.Response getPurchaseById(Long id) {
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase", "id", id));
        BigDecimal paidAmount = calculatePaidAmount(purchase.getId());
        return toResponseDto(purchase, paidAmount);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseDto.Response> getPurchases(
            String search,
            Long supplierId,
            PurchaseStatus status,
            PaymentStatus paymentStatus,
            LocalDate startDate,
            LocalDate endDate,
            Pageable pageable) {

        Page<Purchase> page = purchaseRepository.searchPurchases(
                search, supplierId, status, paymentStatus, startDate, endDate, pageable);

        if (page.isEmpty()) {
            return page.map(p -> toResponseDto(p, BigDecimal.ZERO));
        }

        List<Long> purchaseIds = page.getContent().stream().map(Purchase::getId).toList();
        Map<Long, BigDecimal> paidMap = new HashMap<>();
        List<Object[]> paidData = paymentRepository.calculateTotalPaidForReferenceIds("PURCHASE", purchaseIds);
        for (Object[] row : paidData) {
            Long pId = (Long) row[0];
            BigDecimal paidAmt = (BigDecimal) row[1];
            paidMap.put(pId, paidAmt != null ? paidAmt : BigDecimal.ZERO);
        }

        return page.map(p -> {
            BigDecimal paidAmount = paidMap.getOrDefault(p.getId(), BigDecimal.ZERO);
            return toResponseDto(p, paidAmount);
        });
    }

    @Transactional
    public PurchaseDto.Response cancelPurchase(Long id, String reason) {
        log.info("Cancelling purchase id: {}", id);
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase", "id", id));

        if (purchase.getStatus() == PurchaseStatus.CANCELLED) {
            throw new BusinessRuleException("Purchase is already cancelled");
        }

        String currentUser = getCurrentUsername();

        // Reverse stock increments via negative PURCHASE movement
        for (PurchaseItem item : purchase.getItems()) {
            Product prod = item.getProduct();
            BigDecimal prevStock = stockMovementRepository.calculateCurrentStockByProductId(prod.getId());
            BigDecimal newStock = prevStock.subtract(item.getQuantity());

            StockMovement reversal = StockMovement.builder()
                    .product(prod)
                    .movementType(StockMovementType.PURCHASE)
                    .quantity(item.getQuantity().negate()) // negative adjustment
                    .referenceType("PURCHASE_CANCEL")
                    .referenceId(purchase.getId())
                    .previousStock(prevStock)
                    .newStock(newStock)
                    .remarks(String.format("Reversal for cancelled PO #%s. Reason: %s", purchase.getInvoiceNumber(), reason))
                    .createdBy(currentUser)
                    .build();

            stockMovementRepository.save(reversal);
        }

        // Reverse supplier balance
        BigDecimal paidAmount = calculatePaidAmount(purchase.getId());
        BigDecimal unpaidPortion = purchase.getGrandTotal().subtract(paidAmount);

        Supplier supplier = purchase.getSupplier();
        supplier.setCurrentBalance(supplier.getCurrentBalance().subtract(unpaidPortion));
        supplierRepository.save(supplier);

        // Mark associated payments as REFUNDED
        List<Payment> linkedPayments = paymentRepository.findByReferenceTypeAndReferenceIdAndActiveTrue("PURCHASE", purchase.getId());
        for (Payment p : linkedPayments) {
            p.setStatus(PaymentStatus.REFUNDED);
            p.setNotes(String.format("[PURCHASE CANCEL REVERSAL] Invoice #%s cancelled. Reason: %s", purchase.getInvoiceNumber(), reason));
            paymentRepository.save(p);
        }

        purchase.setStatus(PurchaseStatus.CANCELLED);
        Purchase saved = purchaseRepository.save(purchase);

        return toResponseDto(saved, paidAmount);
    }

    private BigDecimal calculatePaidAmount(Long purchaseId) {
        BigDecimal paid = paymentRepository.calculateTotalPaidForReference("PURCHASE", purchaseId);
        return paid != null ? paid : BigDecimal.ZERO;
    }

    private PurchaseDto.Response toResponseDto(Purchase p, BigDecimal paidAmount) {
        BigDecimal grandTotal = p.getGrandTotal();
        BigDecimal dueAmount = grandTotal.subtract(paidAmount != null ? paidAmount : BigDecimal.ZERO);

        List<PurchaseDto.ItemResponse> items = p.getItems().stream().map(item -> {
            BigDecimal discountedBase = item.getQuantity().multiply(item.getPurchasePrice()).subtract(item.getDiscount());
            BigDecimal taxAmt = discountedBase.multiply(item.getTaxPercentage()).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            return PurchaseDto.ItemResponse.builder()
                    .id(item.getId())
                    .productId(item.getProduct().getId())
                    .productSku(item.getProduct().getSku())
                    .productName(item.getProduct().getName())
                    .quantity(item.getQuantity())
                    .purchasePrice(item.getPurchasePrice())
                    .discount(item.getDiscount())
                    .taxPercentage(item.getTaxPercentage())
                    .taxAmount(taxAmt)
                    .total(item.getTotal())
                    .build();
        }).toList();

        return PurchaseDto.Response.builder()
                .id(p.getId())
                .invoiceNumber(p.getInvoiceNumber())
                .supplierId(p.getSupplier().getId())
                .supplierName(p.getSupplier().getName())
                .supplierPhone(p.getSupplier().getPhone())
                .purchaseDate(p.getPurchaseDate())
                .subtotal(p.getSubtotal())
                .discount(p.getDiscount())
                .taxAmount(p.getTaxAmount())
                .grandTotal(p.getGrandTotal())
                .paidAmount(paidAmount)
                .dueAmount(dueAmount)
                .paymentStatus(p.getPaymentStatus())
                .status(p.getStatus())
                .items(items)
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }

    private static class ProductStockUpdateHolder {
        final Product product;
        final BigDecimal quantity;
        final BigDecimal unitPrice;

        ProductStockUpdateHolder(Product product, BigDecimal quantity, BigDecimal unitPrice) {
            this.product = product;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
        }
    }
}
