package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.dto.PaymentDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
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
import java.util.UUID;

@Slf4j
@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final ExpenseRepository expenseRepository;
    private final SalesReturnRepository salesReturnRepository;
    private final PurchaseReturnRepository purchaseReturnRepository;
    private final AuditLogService auditLogService;

    public PaymentService(PaymentRepository paymentRepository,
                          SaleRepository saleRepository,
                          PurchaseRepository purchaseRepository,
                          CustomerRepository customerRepository,
                          SupplierRepository supplierRepository,
                          ExpenseRepository expenseRepository,
                          SalesReturnRepository salesReturnRepository,
                          PurchaseReturnRepository purchaseReturnRepository,
                          AuditLogService auditLogService) {
        this.paymentRepository = paymentRepository;
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.expenseRepository = expenseRepository;
        this.salesReturnRepository = salesReturnRepository;
        this.purchaseReturnRepository = purchaseReturnRepository;
        this.auditLogService = auditLogService;
    }

    /**
     * Record a centralized financial payment with strict outstanding balance validation.
     * Prevents paying more than outstanding amount.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public PaymentDto.Response recordPayment(PaymentDto.RecordPaymentRequest request) {
        log.info("Recording payment for reference: {} / {}", request.getReferenceType(), request.getReferenceId());

        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Payment amount must be strictly greater than zero");
        }

        BigDecimal payAmount = request.getAmount().setScale(2, RoundingMode.HALF_UP);
        String refType = request.getReferenceType().trim().toUpperCase();
        Long refId = request.getReferenceId();
        String currentUser = getCurrentUsername();
        String referenceLabel;

        switch (refType) {
            case "SALE" -> {
                Sale sale = saleRepository.findById(refId)
                        .orElseThrow(() -> new ResourceNotFoundException("Sale", "id", refId));

                if ("VOID".equalsIgnoreCase(sale.getStatus().name())) {
                    throw new BusinessRuleException(String.format("Sale invoice '%s' is VOID; cannot accept payment", sale.getInvoiceNumber()));
                }

                BigDecimal totalPaid = paymentRepository.calculateTotalPaidForReference("SALE", sale.getId());
                BigDecimal grandTotal = sale.getGrandTotal();
                BigDecimal outstanding = grandTotal.subtract(totalPaid).setScale(2, RoundingMode.HALF_UP);

                if (payAmount.compareTo(outstanding) > 0) {
                    throw new BusinessRuleException(String.format(
                            "Payment amount (%s) cannot exceed outstanding balance (%s) for Sale '%s'",
                            payAmount, outstanding, sale.getInvoiceNumber()));
                }

                // Update sale payment status
                BigDecimal newTotalPaid = totalPaid.add(payAmount);
                if (newTotalPaid.compareTo(grandTotal) >= 0) {
                    sale.setPaymentStatus(PaymentStatus.PAID);
                } else {
                    sale.setPaymentStatus(PaymentStatus.PARTIAL);
                }
                saleRepository.save(sale);

                // Reduce customer receivable debt
                Customer customer = sale.getCustomer();
                BigDecimal currentBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
                customer.setCurrentBalance(currentBalance.subtract(payAmount));
                customerRepository.save(customer);

                referenceLabel = "Sale #" + sale.getInvoiceNumber();
            }
            case "PURCHASE" -> {
                Purchase purchase = purchaseRepository.findById(refId)
                        .orElseThrow(() -> new ResourceNotFoundException("Purchase", "id", refId));

                if ("CANCELLED".equalsIgnoreCase(purchase.getStatus().name())) {
                    throw new BusinessRuleException(String.format("Purchase invoice '%s' is CANCELLED; cannot make payment", purchase.getInvoiceNumber()));
                }

                BigDecimal totalPaid = paymentRepository.calculateTotalPaidForReference("PURCHASE", purchase.getId());
                BigDecimal grandTotal = purchase.getGrandTotal();
                BigDecimal outstanding = grandTotal.subtract(totalPaid).setScale(2, RoundingMode.HALF_UP);

                if (payAmount.compareTo(outstanding) > 0) {
                    throw new BusinessRuleException(String.format(
                            "Payment amount (%s) cannot exceed outstanding balance (%s) for Purchase '%s'",
                            payAmount, outstanding, purchase.getInvoiceNumber()));
                }

                BigDecimal newTotalPaid = totalPaid.add(payAmount);
                if (newTotalPaid.compareTo(grandTotal) >= 0) {
                    purchase.setPaymentStatus(PaymentStatus.PAID);
                } else {
                    purchase.setPaymentStatus(PaymentStatus.PARTIAL);
                }
                purchaseRepository.save(purchase);

                // Reduce supplier payable balance
                Supplier supplier = purchase.getSupplier();
                BigDecimal currentBalance = supplier.getCurrentBalance() != null ? supplier.getCurrentBalance() : BigDecimal.ZERO;
                supplier.setCurrentBalance(currentBalance.subtract(payAmount));
                supplierRepository.save(supplier);

                referenceLabel = "Purchase #" + purchase.getInvoiceNumber();
            }
            case "CUSTOMER_BALANCE" -> {
                Customer customer = customerRepository.findById(refId)
                        .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", refId));

                PaymentDto.OutstandingBalanceResponse bal = getCustomerOutstanding(customer.getId());
                BigDecimal outstanding = bal.getOutstandingBalance();

                if (payAmount.compareTo(outstanding) > 0) {
                    throw new BusinessRuleException(String.format(
                            "Payment amount (%s) exceeds customer '%s' outstanding balance (%s)",
                            payAmount, customer.getName(), outstanding));
                }

                BigDecimal currentBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
                customer.setCurrentBalance(currentBalance.subtract(payAmount));
                customerRepository.save(customer);

                referenceLabel = "Customer Balance: " + customer.getName();
            }
            case "SUPPLIER_BALANCE" -> {
                Supplier supplier = supplierRepository.findById(refId)
                        .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", refId));

                PaymentDto.OutstandingBalanceResponse bal = getSupplierOutstanding(supplier.getId());
                BigDecimal outstanding = bal.getOutstandingBalance();

                if (payAmount.compareTo(outstanding) > 0) {
                    throw new BusinessRuleException(String.format(
                            "Payment amount (%s) exceeds supplier '%s' outstanding balance (%s)",
                            payAmount, supplier.getName(), outstanding));
                }

                BigDecimal currentBalance = supplier.getCurrentBalance() != null ? supplier.getCurrentBalance() : BigDecimal.ZERO;
                supplier.setCurrentBalance(currentBalance.subtract(payAmount));
                supplierRepository.save(supplier);

                referenceLabel = "Supplier Balance: " + supplier.getName();
            }
            case "EXPENSE" -> {
                Expense expense = expenseRepository.findById(refId)
                        .orElseThrow(() -> new ResourceNotFoundException("Expense", "id", refId));

                referenceLabel = "Expense: " + (expense.getDescription() != null ? expense.getDescription() : "ID " + expense.getId());
            }
            default -> throw new BusinessRuleException(String.format("Unsupported reference type '%s'", refType));
        }

        String paymentNumber = "PAY-" + refType.substring(0, Math.min(refType.length(), 4)) + "-" +
                System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();

        Payment payment = Payment.builder()
                .paymentNumber(paymentNumber)
                .paymentMethod(request.getPaymentMethod())
                .amount(payAmount)
                .paymentDate(request.getPaymentDate())
                .referenceType(refType)
                .referenceId(refId)
                .status(PaymentStatus.PAID)
                .transactionId(request.getTransactionId())
                .notes(request.getNotes())
                .createdBy(currentUser)
                .active(true)
                .build();

        Payment saved = paymentRepository.save(payment);
        log.info("Payment recorded: {} for amount {}", saved.getPaymentNumber(), saved.getAmount());

        auditLogService.log(AuditAction.PAYMENT, "PAYMENT", saved.getId(), null,
                String.format("Payment %s of %s via %s for %s",
                        saved.getPaymentNumber(), saved.getAmount(), saved.getPaymentMethod(), referenceLabel),
                currentUser, null);

        return mapToResponse(saved, referenceLabel);
    }

    /**
     * View payment details by ID.
     */
    @Transactional(readOnly = true)
    public PaymentDto.Response getPaymentById(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", "id", id));
        String label = resolveReferenceLabel(payment.getReferenceType(), payment.getReferenceId());
        return mapToResponse(payment, label);
    }

    /**
     * List and search payment history.
     */
    @Transactional(readOnly = true)
    public Page<PaymentDto.Response> getPaymentHistory(
            String referenceType,
            Long referenceId,
            PaymentMethod paymentMethod,
            PaymentStatus status,
            LocalDate startDate,
            LocalDate endDate,
            String search,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        String refType = (referenceType != null && !referenceType.trim().isEmpty()) ? referenceType.trim().toUpperCase() : null;

        Page<Payment> payments = paymentRepository.searchPayments(
                refType, referenceId, paymentMethod, status, true, startDate, endDate, term, pageable);

        return payments.map(p -> {
            String label = resolveReferenceLabel(p.getReferenceType(), p.getReferenceId());
            return mapToResponse(p, label);
        });
    }

    /**
     * Calculate and return Customer outstanding balance based on ledger formula:
     * Outstanding = Opening Balance + Total Invoiced Sales - Total Customer Payments - Total Sales Returns.
     */
    @Transactional(readOnly = true)
    public PaymentDto.OutstandingBalanceResponse getCustomerOutstanding(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", customerId));

        BigDecimal totalSales = customerRepository.calculateTotalSales(customerId);
        BigDecimal totalPaid = customerRepository.calculateTotalPayments(customerId);
        BigDecimal totalReturns = customerRepository.calculateTotalReturns(customerId);

        BigDecimal outstanding = customer.getOpeningBalance()
                .add(totalSales)
                .subtract(totalPaid)
                .subtract(totalReturns)
                .setScale(2, RoundingMode.HALF_UP);

        PaymentStatus status;
        if (outstanding.compareTo(BigDecimal.ZERO) <= 0) {
            status = PaymentStatus.PAID;
        } else if (totalPaid.compareTo(BigDecimal.ZERO) > 0) {
            status = PaymentStatus.PARTIAL;
        } else {
            status = PaymentStatus.PENDING;
        }

        return PaymentDto.OutstandingBalanceResponse.builder()
                .entityType("CUSTOMER")
                .entityId(customer.getId())
                .entityIdentifier(customer.getName() + " (" + customer.getPhone() + ")")
                .totalAmount(totalSales.add(customer.getOpeningBalance()))
                .totalPaid(totalPaid)
                .totalReturns(totalReturns)
                .outstandingBalance(outstanding)
                .paymentStatus(status)
                .build();
    }

    /**
     * Calculate and return Supplier outstanding balance based on ledger formula:
     * Outstanding = Opening Balance + Total Purchases - Total Supplier Payments - Total Purchase Returns.
     */
    @Transactional(readOnly = true)
    public PaymentDto.OutstandingBalanceResponse getSupplierOutstanding(Long supplierId) {
        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", "id", supplierId));

        BigDecimal totalPurchases = supplierRepository.calculateTotalPurchases(supplierId);
        BigDecimal totalPaid = supplierRepository.calculateTotalPayments(supplierId);
        BigDecimal totalReturns = supplierRepository.calculateTotalReturns(supplierId);

        BigDecimal outstanding = supplier.getOpeningBalance()
                .add(totalPurchases)
                .subtract(totalPaid)
                .subtract(totalReturns)
                .setScale(2, RoundingMode.HALF_UP);

        PaymentStatus status;
        if (outstanding.compareTo(BigDecimal.ZERO) <= 0) {
            status = PaymentStatus.PAID;
        } else if (totalPaid.compareTo(BigDecimal.ZERO) > 0) {
            status = PaymentStatus.PARTIAL;
        } else {
            status = PaymentStatus.PENDING;
        }

        return PaymentDto.OutstandingBalanceResponse.builder()
                .entityType("SUPPLIER")
                .entityId(supplier.getId())
                .entityIdentifier(supplier.getName() + " (" + supplier.getPhone() + ")")
                .totalAmount(totalPurchases.add(supplier.getOpeningBalance()))
                .totalPaid(totalPaid)
                .totalReturns(totalReturns)
                .outstandingBalance(outstanding)
                .paymentStatus(status)
                .build();
    }

    /**
     * Refund / Reverse payment with audit trail.
     * Never silently deletes financial records. Reverses ledger debt appropriately.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public PaymentDto.Response refundPayment(Long paymentId, String reason) {
        log.info("Refunding payment id: {}, reason: {}", paymentId, reason);

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", "id", paymentId));

        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw new BusinessRuleException(String.format("Payment '%s' is already refunded", payment.getPaymentNumber()));
        }

        BigDecimal amount = payment.getAmount();
        String refType = payment.getReferenceType();
        Long refId = payment.getReferenceId();

        // Reverse financial impact on associated entities
        if ("SALE".equals(refType)) {
            Sale sale = saleRepository.findById(refId).orElseThrow();
            Customer customer = sale.getCustomer();
            BigDecimal currentCustBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
            customer.setCurrentBalance(currentCustBalance.add(amount));
            customerRepository.save(customer);

            // Recheck sale payment status
            BigDecimal remainingPaid = paymentRepository.calculateTotalPaidForReference("SALE", sale.getId()).subtract(amount);
            if (remainingPaid.compareTo(BigDecimal.ZERO) <= 0) {
                sale.setPaymentStatus(PaymentStatus.CREDIT);
            } else {
                sale.setPaymentStatus(PaymentStatus.PARTIAL);
            }
            saleRepository.save(sale);
        } else if ("PURCHASE".equals(refType)) {
            Purchase purchase = purchaseRepository.findById(refId).orElseThrow();
            Supplier supplier = purchase.getSupplier();
            BigDecimal currentSuppBalance = supplier.getCurrentBalance() != null ? supplier.getCurrentBalance() : BigDecimal.ZERO;
            supplier.setCurrentBalance(currentSuppBalance.add(amount));
            supplierRepository.save(supplier);

            BigDecimal remainingPaid = paymentRepository.calculateTotalPaidForReference("PURCHASE", purchase.getId()).subtract(amount);
            if (remainingPaid.compareTo(BigDecimal.ZERO) <= 0) {
                purchase.setPaymentStatus(PaymentStatus.CREDIT);
            } else {
                purchase.setPaymentStatus(PaymentStatus.PARTIAL);
            }
            purchaseRepository.save(purchase);
        } else if ("CUSTOMER_BALANCE".equals(refType)) {
            Customer customer = customerRepository.findById(refId).orElseThrow();
            BigDecimal currentCustBalance = customer.getCurrentBalance() != null ? customer.getCurrentBalance() : BigDecimal.ZERO;
            customer.setCurrentBalance(currentCustBalance.add(amount));
            customerRepository.save(customer);
        } else if ("SUPPLIER_BALANCE".equals(refType)) {
            Supplier supplier = supplierRepository.findById(refId).orElseThrow();
            BigDecimal currentSuppBalance = supplier.getCurrentBalance() != null ? supplier.getCurrentBalance() : BigDecimal.ZERO;
            supplier.setCurrentBalance(currentSuppBalance.add(amount));
            supplierRepository.save(supplier);
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        String auditNotes = String.format("[REFUNDED: %s] %s", reason != null ? reason.trim() : "User initiated",
                payment.getNotes() != null ? payment.getNotes() : "");
        payment.setNotes(auditNotes);

        Payment updated = paymentRepository.save(payment);
        String label = resolveReferenceLabel(payment.getReferenceType(), payment.getReferenceId());
        String currentUser = getCurrentUsername();

        auditLogService.log(AuditAction.PAYMENT, "PAYMENT", updated.getId(),
                "Status: PAID", "Status: REFUNDED, Reason: " + reason, currentUser, null);

        return mapToResponse(updated, label);
    }

    private String resolveReferenceLabel(String referenceType, Long referenceId) {
        if ("SALE".equals(referenceType)) {
            return saleRepository.findById(referenceId).map(s -> "Sale #" + s.getInvoiceNumber()).orElse("Sale #" + referenceId);
        } else if ("PURCHASE".equals(referenceType)) {
            return purchaseRepository.findById(referenceId).map(p -> "Purchase #" + p.getInvoiceNumber()).orElse("Purchase #" + referenceId);
        } else if ("CUSTOMER_BALANCE".equals(referenceType)) {
            return customerRepository.findById(referenceId).map(c -> "Customer: " + c.getName()).orElse("Customer #" + referenceId);
        } else if ("SUPPLIER_BALANCE".equals(referenceType)) {
            return supplierRepository.findById(referenceId).map(s -> "Supplier: " + s.getName()).orElse("Supplier #" + referenceId);
        } else if ("EXPENSE".equals(referenceType)) {
            return expenseRepository.findById(referenceId).map(e -> "Expense #" + e.getId()).orElse("Expense #" + referenceId);
        }
        return referenceType + " #" + referenceId;
    }

    private PaymentDto.Response mapToResponse(Payment p, String referenceLabel) {
        return PaymentDto.Response.builder()
                .id(p.getId())
                .paymentNumber(p.getPaymentNumber())
                .paymentMethod(p.getPaymentMethod())
                .amount(p.getAmount())
                .paymentDate(p.getPaymentDate())
                .referenceType(p.getReferenceType())
                .referenceId(p.getReferenceId())
                .referenceLabel(referenceLabel)
                .status(p.getStatus())
                .transactionId(p.getTransactionId())
                .notes(p.getNotes())
                .createdBy(p.getCreatedBy())
                .active(p.getActive())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
