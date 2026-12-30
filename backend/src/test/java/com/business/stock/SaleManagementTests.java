package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.repository.*;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.SaleService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

@SpringBootTest
class SaleManagementTests {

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
    private StockMovementRepository stockMovementRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private SaleRepository saleRepository;

    private Customer testCustomer;
    private Supplier testSupplier;
    private Product testProduct;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);

        Category category = categoryRepository.save(Category.builder()
                .name("Cat-Sale-" + runId)
                .active(true)
                .build());

        Brand brand = brandRepository.save(Brand.builder()
                .name("Brand-Sale-" + runId)
                .active(true)
                .build());

        Unit unit = unitRepository.save(Unit.builder()
                .name("Unit-Sale-" + runId)
                .shortName("U-" + runId)
                .allowDecimal(true)
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Item-Sale-" + runId)
                .sku("SKU-SL-" + runId)
                .barcode("BAR-SL-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("80.00"))
                .sellingPrice(new BigDecimal("120.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .minimumStock(new BigDecimal("5.00"))
                .active(true)
                .build());

        testCustomer = customerRepository.save(Customer.builder()
                .name("Customer-" + runId)
                .phone("8" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());

        testSupplier = supplierRepository.save(Supplier.builder()
                .name("Supplier-Sale-" + runId)
                .phone("7" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());

        // Stock up product with 50 units via PurchaseService
        PurchaseDto.ItemRequest purchaseItem = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("50.00"))
                .purchasePrice(new BigDecimal("80.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        purchaseService.createPurchase(PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber("PUR-INIT-" + runId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("4000.00"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .items(List.of(purchaseItem))
                .build());
    }

    @Test
    @Transactional
    void testSuccessfulSaleAtomicFlow() {
        String invoiceNo = "INV-SL-" + runId;
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("10.00"))
                .sellingPrice(new BigDecimal("120.00"))
                .discount(new BigDecimal("20.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .build();

        // Gross: 10 * 120 = 1200.00
        // Discount: 20.00 -> Taxable = 1180.00
        // Tax: 10% of 1180 = 118.00
        // Item Total: 1180 + 118 = 1298.00
        // Paid: 500.00 -> PARTIAL. Due: 798.00.
        SaleDto.Request request = SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber(invoiceNo)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PARTIAL)
                .paidAmount(new BigDecimal("500.00"))
                .paymentMethod(PaymentMethod.UPI)
                .items(List.of(item))
                .build();

        SaleDto.Response response = saleService.createSale(request);

        Assertions.assertNotNull(response);
        Assertions.assertEquals(invoiceNo, response.getInvoiceNumber());
        Assertions.assertEquals(0, new BigDecimal("1298.00").compareTo(response.getGrandTotal()));
        Assertions.assertEquals(0, new BigDecimal("500.00").compareTo(response.getPaidAmount()));
        Assertions.assertEquals(0, new BigDecimal("798.00").compareTo(response.getDueAmount()));
        Assertions.assertEquals(PaymentStatus.PARTIAL, response.getPaymentStatus());
        Assertions.assertEquals(SaleStatus.COMPLETED, response.getStatus());

        // Stock verification: Initial 50 - 10 sold = 40 remaining
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("40.000").compareTo(currentStock));

        // Movement verification: SALE movement
        List<StockMovement> movements = stockMovementRepository.findAll().stream()
                .filter(m -> m.getProduct().getId().equals(testProduct.getId()) && m.getMovementType() == StockMovementType.SALE)
                .toList();
        Assertions.assertEquals(1, movements.size());
        StockMovement movement = movements.get(0);
        Assertions.assertEquals(0, new BigDecimal("50.000").compareTo(movement.getPreviousStock()));
        Assertions.assertEquals(0, new BigDecimal("-10.00").compareTo(movement.getQuantity()));
        Assertions.assertEquals(0, new BigDecimal("40.000").compareTo(movement.getNewStock()));
        Assertions.assertEquals("SALE", movement.getReferenceType());
        Assertions.assertEquals(response.getId(), movement.getReferenceId());

        // Payment verification
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> "SALE".equals(p.getReferenceType()) && response.getId().equals(p.getReferenceId()))
                .toList();
        Assertions.assertEquals(1, payments.size());
        Assertions.assertEquals(0, new BigDecimal("500.00").compareTo(payments.get(0).getAmount()));

        // Customer balance verification: debt increased by due amount (798.00)
        Customer updatedCustomer = customerRepository.findById(testCustomer.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("798.00").compareTo(updatedCustomer.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testInsufficientStockRejection() {
        String invoiceNo = "INV-EXCEED-" + runId;
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("55.00")) // available is 50.00
                .sellingPrice(new BigDecimal("120.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request request = SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber(invoiceNo)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(item))
                .build();

        Assertions.assertThrows(InsufficientStockException.class, () -> {
            saleService.createSale(request);
        });

        // Ensure stock remains unchanged
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("50.000").compareTo(currentStock));
    }

    @Test
    @Transactional
    void testDuplicateInvoiceRejection() {
        String invoiceNo = "INV-DUP-SL-" + runId;
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("2.00"))
                .sellingPrice(new BigDecimal("120.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request request = SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber(invoiceNo)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(item))
                .build();

        saleService.createSale(request);

        Assertions.assertThrows(DuplicateResourceException.class, () -> {
            saleService.createSale(request);
        });
    }

    @Test
    @Transactional
    void testCancelSaleReversal() {
        String invoiceNo = "INV-CANCEL-SL-" + runId;
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("15.00"))
                .sellingPrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request request = SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber(invoiceNo)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PARTIAL)
                .paidAmount(new BigDecimal("500.00"))
                .paymentMethod(PaymentMethod.CASH)
                .items(List.of(item))
                .build();

        SaleDto.Response created = saleService.createSale(request);
        BigDecimal postSaleStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("35.000").compareTo(postSaleStock));

        // Cancel sale
        SaleDto.Response cancelled = saleService.cancelSale(created.getId(), "Customer returned items immediately");
        Assertions.assertEquals(SaleStatus.VOID, cancelled.getStatus());

        // Stock restored back to 50
        BigDecimal restoredStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("50.000").compareTo(restoredStock));

        // Customer debt reversed (1500 - 500 = 1000 due reversed to 0)
        Customer customer = customerRepository.findById(testCustomer.getId()).orElseThrow();
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(customer.getCurrentBalance()));
    }

    @Test
    void testTransactionRollbackOnFailure() {
        String invoiceNo = "INV-ROLLBACK-SL-" + runId;
        SaleDto.ItemRequest validItem = SaleDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("5.00"))
                .sellingPrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.ItemRequest invalidItem = SaleDto.ItemRequest.builder()
                .productId(888888L) // non-existent product
                .quantity(new BigDecimal("5.00"))
                .sellingPrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request request = SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber(invoiceNo)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(validItem, invalidItem))
                .build();

        Assertions.assertThrows(Exception.class, () -> {
            saleService.createSale(request);
        });

        // Ensure no partial persistence occurred
        Assertions.assertFalse(saleRepository.existsByInvoiceNumber(invoiceNo));
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("50.000").compareTo(currentStock));
    }

    @Test
    void testConcurrentSalesProtectAgainstNegativeStock() throws InterruptedException {
        // testProduct currently has 50 units.
        // We spawn 10 threads, each attempting to buy 10 units concurrently.
        // Only 5 threads must succeed (5 * 10 = 50), and exactly 5 threads must fail with InsufficientStockException.
        // The final stock must be exactly 0, never negative!
        int numThreads = 10;
        ExecutorService executor = Executors.newFixedThreadPool(numThreads);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(numThreads);

        AtomicInteger successCount = new AtomicInteger(0);
        AtomicInteger failCount = new AtomicInteger(0);

        for (int i = 0; i < numThreads; i++) {
            final int index = i;
            executor.submit(() -> {
                try {
                    startLatch.await(); // ensure all threads blast simultaneously
                    SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                            .productId(testProduct.getId())
                            .quantity(new BigDecimal("10.00"))
                            .sellingPrice(new BigDecimal("100.00"))
                            .discount(BigDecimal.ZERO)
                            .taxPercentage(BigDecimal.ZERO)
                            .build();

                    SaleDto.Request req = SaleDto.Request.builder()
                            .customerId(testCustomer.getId())
                            .invoiceNumber("CONC-SL-" + runId + "-" + index)
                            .saleDate(LocalDate.now())
                            .paymentStatus(PaymentStatus.CREDIT)
                            .paidAmount(BigDecimal.ZERO)
                            .items(List.of(item))
                            .build();

                    saleService.createSale(req);
                    successCount.incrementAndGet();
                } catch (InsufficientStockException ex) {
                    failCount.incrementAndGet();
                } catch (Exception ex) {
                    failCount.incrementAndGet();
                } finally {
                    doneLatch.countDown();
                }
            });
        }

        startLatch.countDown();
        boolean completed = doneLatch.await(30, TimeUnit.SECONDS);
        executor.shutdown();

        Assertions.assertTrue(completed, "Concurrent threads should complete within timeout");
        Assertions.assertEquals(5, successCount.get(), "Exactly 5 purchases of 10 units should succeed from 50 total stock");
        Assertions.assertEquals(5, failCount.get(), "Remaining 5 concurrent purchases should be rejected due to insufficient stock");

        BigDecimal finalStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(finalStock), "Stock must be exactly 0 and never negative");
    }
}
