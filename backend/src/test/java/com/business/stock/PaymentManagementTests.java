package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.dto.PaymentDto;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.repository.*;
import com.business.stock.service.PaymentService;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.SaleService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@SpringBootTest
class PaymentManagementTests {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private PurchaseRepository purchaseRepository;

    private Customer testCustomer;
    private Supplier testSupplier;
    private Product testProduct;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);

        Category category = categoryRepository.save(Category.builder()
                .name("Cat-Pay-" + runId)
                .active(true)
                .build());

        Brand brand = brandRepository.save(Brand.builder()
                .name("Brand-Pay-" + runId)
                .active(true)
                .build());

        Unit unit = unitRepository.save(Unit.builder()
                .name("Unit-Pay-" + runId)
                .shortName("PT" + runId.substring(0, 3))
                .allowDecimal(true)
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Item-Pay-" + runId)
                .sku("SKU-PAY-" + runId)
                .barcode("BAR-PAY-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .taxPercentage(BigDecimal.ZERO)
                .minimumStock(new BigDecimal("2.00"))
                .active(true)
                .build());

        testSupplier = supplierRepository.save(Supplier.builder()
                .name("Supplier-Pay-" + runId)
                .phone("3" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(new BigDecimal("500.00")) // initial debt 500
                .currentBalance(new BigDecimal("500.00"))
                .active(true)
                .build());

        testCustomer = customerRepository.save(Customer.builder()
                .name("Customer-Pay-" + runId)
                .phone("2" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(new BigDecimal("300.00")) // initial receivable 300
                .currentBalance(new BigDecimal("300.00"))
                .active(true)
                .build());

        // Stock up product with 100 units
        purchaseService.createPurchase(PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber("PUR-PAY-INIT-" + runId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("10000.00"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .items(List.of(PurchaseDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("100.00"))
                        .purchasePrice(new BigDecimal("100.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());
    }

    @Test
    @Transactional
    void testSalePartialAndFullPaymentFlow() {
        // Create credit sale for 10 units @ 200 = 2000.00
        SaleDto.Response sale = saleService.createSale(SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber("SL-PAY-" + runId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(SaleDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("10.00"))
                        .sellingPrice(new BigDecimal("200.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());

        // 1. Partial payment: 800.00
        PaymentDto.Response partialPayment = paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.UPI)
                .amount(new BigDecimal("800.00"))
                .paymentDate(LocalDate.now())
                .referenceType("SALE")
                .referenceId(sale.getId())
                .transactionId("UPI-PARTIAL-" + runId)
                .notes("Installment 1")
                .build());

        Assertions.assertNotNull(partialPayment);
        Assertions.assertEquals(0, new BigDecimal("800.00").compareTo(partialPayment.getAmount()));
        Assertions.assertEquals(PaymentStatus.PAID, partialPayment.getStatus());

        // Verify sale status is now PARTIAL
        Sale updatedSale = saleRepository.findById(sale.getId()).orElseThrow();
        Assertions.assertEquals(PaymentStatus.PARTIAL, updatedSale.getPaymentStatus());

        // 2. Reject over-payment: remaining outstanding is 1200.00. Attempt 1300.00 -> should fail!
        Assertions.assertThrows(BusinessRuleException.class, () -> {
            paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                    .paymentMethod(PaymentMethod.CASH)
                    .amount(new BigDecimal("1300.00"))
                    .paymentDate(LocalDate.now())
                    .referenceType("SALE")
                    .referenceId(sale.getId())
                    .build());
        });

        // 3. Complete remaining payment: 1200.00
        PaymentDto.Response fullPayment = paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.CARD)
                .amount(new BigDecimal("1200.00"))
                .paymentDate(LocalDate.now())
                .referenceType("SALE")
                .referenceId(sale.getId())
                .transactionId("CARD-FINAL-" + runId)
                .notes("Installment 2 final")
                .build());

        Assertions.assertEquals(0, new BigDecimal("1200.00").compareTo(fullPayment.getAmount()));

        // Verify sale status is now PAID
        updatedSale = saleRepository.findById(sale.getId()).orElseThrow();
        Assertions.assertEquals(PaymentStatus.PAID, updatedSale.getPaymentStatus());
    }

    @Test
    @Transactional
    void testPurchasePaymentAndSupplierOutstanding() {
        // Create credit purchase for 20 units @ 100 = 2000.00
        PurchaseDto.Response purchase = purchaseService.createPurchase(PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber("PUR-DEBT-" + runId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(PurchaseDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("20.00"))
                        .purchasePrice(new BigDecimal("100.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());

        // Supplier outstanding = 500 (opening) + 2000 = 2500.00
        PaymentDto.OutstandingBalanceResponse suppOut = paymentService.getSupplierOutstanding(testSupplier.getId());
        Assertions.assertEquals(0, new BigDecimal("2500.00").compareTo(suppOut.getOutstandingBalance()));

        // Pay 1500.00 against purchase
        paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("1500.00"))
                .paymentDate(LocalDate.now())
                .referenceType("PURCHASE")
                .referenceId(purchase.getId())
                .build());

        Purchase updatedPurchase = purchaseRepository.findById(purchase.getId()).orElseThrow();
        Assertions.assertEquals(PaymentStatus.PARTIAL, updatedPurchase.getPaymentStatus());

        // Supplier outstanding now: 2500 - 1500 = 1000.00
        suppOut = paymentService.getSupplierOutstanding(testSupplier.getId());
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(suppOut.getOutstandingBalance()));
    }

    @Test
    @Transactional
    void testCustomerOutstandingBalanceCalculation() {
        // Customer opening balance is 300.00
        PaymentDto.OutstandingBalanceResponse initialOut = paymentService.getCustomerOutstanding(testCustomer.getId());
        Assertions.assertEquals(0, new BigDecimal("300.00").compareTo(initialOut.getOutstandingBalance()));

        // Clear 300.00 via CUSTOMER_BALANCE payment
        paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("300.00"))
                .paymentDate(LocalDate.now())
                .referenceType("CUSTOMER_BALANCE")
                .referenceId(testCustomer.getId())
                .notes("Clear opening balance")
                .build());

        Customer customer = customerRepository.findById(testCustomer.getId()).orElseThrow();
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(customer.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testPaymentHistorySearchAndFiltering() {
        // Record 2 payments for customer opening balance
        paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.UPI)
                .amount(new BigDecimal("100.00"))
                .paymentDate(LocalDate.now())
                .referenceType("CUSTOMER_BALANCE")
                .referenceId(testCustomer.getId())
                .transactionId("UPI-HIST-1-" + runId)
                .notes("First tranche " + runId)
                .build());

        paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("50.00"))
                .paymentDate(LocalDate.now())
                .referenceType("CUSTOMER_BALANCE")
                .referenceId(testCustomer.getId())
                .transactionId("CASH-HIST-2-" + runId)
                .notes("Second tranche " + runId)
                .build());

        // Filter by referenceType and search query
        Page<PaymentDto.Response> results = paymentService.getPaymentHistory(
                "CUSTOMER_BALANCE",
                testCustomer.getId(),
                PaymentMethod.UPI,
                PaymentStatus.PAID,
                null,
                null,
                runId,
                PageRequest.of(0, 10));

        Assertions.assertEquals(1, results.getTotalElements());
        Assertions.assertEquals("UPI-HIST-1-" + runId, results.getContent().get(0).getTransactionId());
        Assertions.assertEquals(0, new BigDecimal("100.00").compareTo(results.getContent().get(0).getAmount()));
    }

    @Test
    @Transactional
    void testRefundPaymentReversal() {
        // Create credit sale for 5 units @ 200 = 1000.00
        SaleDto.Response sale = saleService.createSale(SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber("SL-REFUND-" + runId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(SaleDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("5.00"))
                        .sellingPrice(new BigDecimal("200.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());

        // Record payment of 1000.00 (PAID)
        PaymentDto.Response payment = paymentService.recordPayment(PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.CARD)
                .amount(new BigDecimal("1000.00"))
                .paymentDate(LocalDate.now())
                .referenceType("SALE")
                .referenceId(sale.getId())
                .build());

        Sale paidSale = saleRepository.findById(sale.getId()).orElseThrow();
        Assertions.assertEquals(PaymentStatus.PAID, paidSale.getPaymentStatus());

        // Refund payment
        PaymentDto.Response refunded = paymentService.refundPayment(payment.getId(), "Bank chargeback reversal");
        Assertions.assertEquals(PaymentStatus.REFUNDED, refunded.getStatus());
        Assertions.assertTrue(refunded.getNotes().contains("Bank chargeback reversal"));

        // Verify sale returned to CREDIT
        Sale revertedSale = saleRepository.findById(sale.getId()).orElseThrow();
        Assertions.assertEquals(PaymentStatus.CREDIT, revertedSale.getPaymentStatus());

        // Verify duplicate refund rejected
        Assertions.assertThrows(BusinessRuleException.class, () -> {
            paymentService.refundPayment(payment.getId(), "Duplicate refund attempt");
        });
    }
}
