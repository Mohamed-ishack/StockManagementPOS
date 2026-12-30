package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.*;
import com.business.stock.service.PurchaseService;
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

@SpringBootTest
class PurchaseManagementTests {

    @Autowired
    private PurchaseService purchaseService;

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
    private PurchaseRepository purchaseRepository;

    private Supplier testSupplier;
    private Product testProduct;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);

        Category category = categoryRepository.save(Category.builder()
                .name("Cat-" + runId)
                .active(true)
                .build());

        Brand brand = brandRepository.save(Brand.builder()
                .name("Brand-" + runId)
                .active(true)
                .build());

        Unit unit = unitRepository.save(Unit.builder()
                .name("Unit-" + runId)
                .shortName("U" + runId.substring(0, 4))
                .allowDecimal(true)
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Item-" + runId)
                .sku("SKU-" + runId)
                .barcode("BAR-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("150.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .minimumStock(new BigDecimal("2.00"))
                .active(true)
                .build());

        testSupplier = supplierRepository.save(Supplier.builder()
                .name("Supplier-" + runId)
                .phone("9" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());
    }

    @Test
    @Transactional
    void testSuccessfulPurchaseAtomicFlow() {
        String invoiceNo = "INV-" + runId;
        PurchaseDto.ItemRequest item = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("20.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .discount(new BigDecimal("50.00")) // discount
                .taxPercentage(new BigDecimal("10.00"))
                .build();

        // Gross: 20 * 100 = 2000.
        // Taxable: 2000 - 50 = 1950.
        // Tax: 10% of 1950 = 195.00.
        // Item total: 1950 + 195 = 2145.00.
        // Paid amount: 1000.00 -> PARTIAL. Balance payable: 1145.00.
        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .notes("Stock order batch")
                .paymentStatus(PaymentStatus.PARTIAL)
                .paidAmount(new BigDecimal("1000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .items(List.of(item))
                .build();

        PurchaseDto.Response response = purchaseService.createPurchase(request);

        Assertions.assertNotNull(response);
        Assertions.assertEquals(invoiceNo, response.getInvoiceNumber());
        Assertions.assertEquals(0, new BigDecimal("2145.00").compareTo(response.getGrandTotal()));
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(response.getPaidAmount()));
        Assertions.assertEquals(0, new BigDecimal("1145.00").compareTo(response.getDueAmount()));
        Assertions.assertEquals(PaymentStatus.PARTIAL, response.getPaymentStatus());

        // Verify stock updated via stock ledger
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("20.000").compareTo(currentStock));

        // Verify StockMovement recorded
        List<StockMovement> movements = stockMovementRepository.findAll().stream()
                .filter(m -> m.getProduct().getId().equals(testProduct.getId()))
                .toList();
        Assertions.assertFalse(movements.isEmpty());
        StockMovement movement = movements.get(movements.size() - 1);
        Assertions.assertEquals(StockMovementType.PURCHASE, movement.getMovementType());
        Assertions.assertEquals(0, new BigDecimal("0.000").compareTo(movement.getPreviousStock()));
        Assertions.assertEquals(0, new BigDecimal("20.00").compareTo(movement.getQuantity()));
        Assertions.assertEquals(0, new BigDecimal("20.000").compareTo(movement.getNewStock()));
        Assertions.assertEquals("PURCHASE", movement.getReferenceType());
        Assertions.assertEquals(response.getId(), movement.getReferenceId());

        // Verify payment recorded
        List<Payment> payments = paymentRepository.findAll().stream()
                .filter(p -> p.getReferenceType() != null && p.getReferenceType().equals("PURCHASE")
                        && p.getReferenceId().equals(response.getId()))
                .toList();
        Assertions.assertEquals(1, payments.size());
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(payments.get(0).getAmount()));

        // Verify supplier balance updated
        Supplier updatedSupplier = supplierRepository.findById(testSupplier.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("1145.00").compareTo(updatedSupplier.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testPreventDuplicateInvoiceNumber() {
        String invoiceNo = "INV-DUP-" + runId;
        PurchaseDto.ItemRequest item = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("5.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(item))
                .build();

        purchaseService.createPurchase(request);

        // Attempt duplicate invoice
        Assertions.assertThrows(DuplicateResourceException.class, () -> {
            purchaseService.createPurchase(request);
        });
    }

    @Test
    @Transactional
    void testInvalidQuantityRejection() {
        String invoiceNo = "INV-ZERO-" + runId;
        PurchaseDto.ItemRequest item = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(BigDecimal.ZERO) // Invalid 0 quantity
                .purchasePrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(item))
                .build();

        Assertions.assertThrows(BusinessRuleException.class, () -> {
            purchaseService.createPurchase(request);
        });
    }

    @Test
    @Transactional
    void testCreditPurchaseFlow() {
        String invoiceNo = "INV-CREDIT-" + runId;
        PurchaseDto.ItemRequest item = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("10.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .taxPercentage(BigDecimal.ZERO)
                .discount(BigDecimal.ZERO)
                .build();

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(item))
                .build();

        PurchaseDto.Response response = purchaseService.createPurchase(request);

        Assertions.assertEquals(PaymentStatus.CREDIT, response.getPaymentStatus());
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(response.getDueAmount()));
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(response.getPaidAmount()));

        Supplier updatedSupplier = supplierRepository.findById(testSupplier.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(updatedSupplier.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testCancelPurchaseReversal() {
        String invoiceNo = "INV-CANCEL-" + runId;
        PurchaseDto.ItemRequest item = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("15.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .taxPercentage(BigDecimal.ZERO)
                .discount(BigDecimal.ZERO)
                .build();

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PARTIAL)
                .paidAmount(new BigDecimal("500.00"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .items(List.of(item))
                .build();

        PurchaseDto.Response created = purchaseService.createPurchase(request);
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("15.000").compareTo(currentStock));

        // Now cancel purchase
        PurchaseDto.Response cancelled = purchaseService.cancelPurchase(created.getId(), "Defective goods delivered");
        Assertions.assertEquals(PurchaseStatus.CANCELLED, cancelled.getStatus());

        // Verify stock reverted back to 0.000
        BigDecimal revertedStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(revertedStock));

        // Verify supplier balance reduced by due amount (1500 - 500 = 1000 due was added, now reduced by 1000)
        Supplier revertedSupplier = supplierRepository.findById(testSupplier.getId()).orElseThrow();
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(revertedSupplier.getCurrentBalance()));
    }

    @Test
    void testTransactionRollbackOnFailure() {
        String invoiceNo = "INV-ROLLBACK-" + runId;
        // Non-existent product ID to trigger exception during processing
        PurchaseDto.ItemRequest itemValid = PurchaseDto.ItemRequest.builder()
                .productId(testProduct.getId())
                .quantity(new BigDecimal("10.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        PurchaseDto.ItemRequest itemInvalid = PurchaseDto.ItemRequest.builder()
                .productId(999999L) // Non-existent product
                .quantity(new BigDecimal("10.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber(invoiceNo)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(itemValid, itemInvalid))
                .build();

        Assertions.assertThrows(Exception.class, () -> {
            purchaseService.createPurchase(request);
        });

        // Verify that purchase was not saved and product stock was NOT increased
        Assertions.assertFalse(purchaseRepository.existsByInvoiceNumber(invoiceNo));
        BigDecimal checkStock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(checkStock));
    }
}
