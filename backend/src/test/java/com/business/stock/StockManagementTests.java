package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.StockDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.repository.*;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.StockService;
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
class StockManagementTests {

    @Autowired
    private StockService stockService;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    private Product productA;
    private Product productB;
    private Supplier testSupplier;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);

        Category category = categoryRepository.save(Category.builder()
                .name("Cat-Stock-" + runId)
                .active(true)
                .build());

        Brand brand = brandRepository.save(Brand.builder()
                .name("Brand-Stock-" + runId)
                .active(true)
                .build());

        Unit unit = unitRepository.save(Unit.builder()
                .name("Unit-Stock-" + runId)
                .shortName("ST" + runId.substring(0, 3))
                .allowDecimal(true)
                .active(true)
                .build());

        // Product A: minimum stock = 10.00
        productA = productRepository.save(Product.builder()
                .name("ProductA-" + runId)
                .sku("SKU-A-" + runId)
                .barcode("BAR-A-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("150.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .minimumStock(new BigDecimal("10.00"))
                .active(true)
                .build());

        // Product B: minimum stock = 5.00
        productB = productRepository.save(Product.builder()
                .name("ProductB-" + runId)
                .sku("SKU-B-" + runId)
                .barcode("BAR-B-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("200.00"))
                .sellingPrice(new BigDecimal("280.00"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(new BigDecimal("5.00"))
                .active(true)
                .build());

        testSupplier = supplierRepository.save(Supplier.builder()
                .name("Supplier-Stock-" + runId)
                .phone("6" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());
    }

    @Test
    @Transactional
    void testCurrentStockAndHistory() {
        // Initially productA has 0 stock
        StockDto.ProductStockResponse stockResp = stockService.getProductStock(productA.getId());
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(stockResp.getCurrentStock()));
        Assertions.assertTrue(stockResp.getIsOutOfStock());
        Assertions.assertTrue(stockResp.getIsLowStock());

        // Receive 25 units via Purchase
        purchaseService.createPurchase(PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber("PUR-STK-" + runId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("2500.00"))
                .paymentMethod(PaymentMethod.CASH)
                .items(List.of(PurchaseDto.ItemRequest.builder()
                        .productId(productA.getId())
                        .quantity(new BigDecimal("25.00"))
                        .purchasePrice(new BigDecimal("100.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());

        // Now verify stock updated
        StockDto.ProductStockResponse updatedStock = stockService.getProductStock(productA.getId());
        Assertions.assertEquals(0, new BigDecimal("25.000").compareTo(updatedStock.getCurrentStock()));
        Assertions.assertFalse(updatedStock.getIsOutOfStock());
        Assertions.assertFalse(updatedStock.getIsLowStock());

        // Verify product stock history has the PURCHASE movement
        Page<StockDto.MovementResponse> history = stockService.getProductStockHistory(productA.getId(), PageRequest.of(0, 10));
        Assertions.assertEquals(1, history.getTotalElements());
        Assertions.assertEquals(StockMovementType.PURCHASE, history.getContent().get(0).getMovementType());
        Assertions.assertEquals(0, new BigDecimal("25.00").compareTo(history.getContent().get(0).getQuantity()));
    }

    @Test
    @Transactional
    void testStockAdjustmentInAndOutTraceability() {
        // 1. Initial manual adjustment IN (Opening stock / correction)
        StockDto.AdjustmentRequest adjustIn = StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("30.00"))
                .movementType(StockMovementType.ADJUSTMENT_IN)
                .reason("Physical stock audit surplus")
                .remarks("Discovered extra inventory in rack B4")
                .build();

        StockDto.MovementResponse inResponse = stockService.adjustStock(adjustIn);
        Assertions.assertNotNull(inResponse);
        Assertions.assertEquals(0, new BigDecimal("0.000").compareTo(inResponse.getPreviousStock()));
        Assertions.assertEquals(0, new BigDecimal("30.000").compareTo(inResponse.getNewStock()));
        Assertions.assertEquals("STOCK_ADJUSTMENT", inResponse.getReferenceType());
        Assertions.assertTrue(inResponse.getRemarks().contains("Physical stock audit surplus"));

        // Verify current stock
        StockDto.ProductStockResponse stockA = stockService.getProductStock(productA.getId());
        Assertions.assertEquals(0, new BigDecimal("30.000").compareTo(stockA.getCurrentStock()));

        // 2. Adjustment OUT (Damage / loss)
        StockDto.AdjustmentRequest adjustOut = StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("5.00"))
                .movementType(StockMovementType.DAMAGE)
                .reason("Water leak damage")
                .remarks("Packaging ruined during rain leak")
                .build();

        StockDto.MovementResponse outResponse = stockService.adjustStock(adjustOut);
        Assertions.assertEquals(0, new BigDecimal("30.000").compareTo(outResponse.getPreviousStock()));
        Assertions.assertEquals(0, new BigDecimal("-5.00").compareTo(outResponse.getQuantity()));
        Assertions.assertEquals(0, new BigDecimal("25.000").compareTo(outResponse.getNewStock()));

        // Verify current stock is now 25
        stockA = stockService.getProductStock(productA.getId());
        Assertions.assertEquals(0, new BigDecimal("25.000").compareTo(stockA.getCurrentStock()));
    }

    @Test
    @Transactional
    void testStockAdjustmentExceedingStockFails() {
        // productA has 0 stock currently.
        // Attempt to adjust OUT 10 units
        StockDto.AdjustmentRequest adjustOut = StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("10.00"))
                .movementType(StockMovementType.ADJUSTMENT_OUT)
                .reason("Spillage")
                .remarks("Attempting deduct from zero stock")
                .build();

        Assertions.assertThrows(InsufficientStockException.class, () -> {
            stockService.adjustStock(adjustOut);
        });

        // Verify stock is still 0
        BigDecimal stock = stockMovementRepository.calculateCurrentStockByProductId(productA.getId());
        Assertions.assertEquals(0, BigDecimal.ZERO.compareTo(stock));
    }

    @Test
    @Transactional
    void testLowStockAndOutOfStockFiltering() {
        // productA has minStock=10. Adjust IN 8 units -> low stock (8 <= 10)
        stockService.adjustStock(StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("8.00"))
                .movementType(StockMovementType.ADJUSTMENT_IN)
                .reason("Init")
                .remarks("Initial batch")
                .build());

        // productB has minStock=5. It currently has 0 stock -> Out of stock (0 <= 0)
        Page<StockDto.ProductStockResponse> lowStockPage = stockService.getLowStockProducts(PageRequest.of(0, 100));
        boolean productAInLowStock = lowStockPage.getContent().stream()
                .anyMatch(p -> p.getProductId().equals(productA.getId()));
        Assertions.assertTrue(productAInLowStock, "Product A should be in low stock list");

        Page<StockDto.ProductStockResponse> outOfStockPage = stockService.getOutOfStockProducts(PageRequest.of(0, 100));
        boolean productBInOutOfStock = outOfStockPage.getContent().stream()
                .anyMatch(p -> p.getProductId().equals(productB.getId()));
        Assertions.assertTrue(productBInOutOfStock, "Product B should be in out of stock list");
    }

    @Test
    @Transactional
    void testStockValuationCalculations() {
        // Adjust productA: 20 units @ purchasePrice 100.00 = 2000 cost, retail 150 = 3000
        stockService.adjustStock(StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("20.00"))
                .movementType(StockMovementType.ADJUSTMENT_IN)
                .reason("Stock in")
                .remarks("Valuation test item")
                .build());

        StockDto.ValuationSummaryResponse summary = stockService.getStockValuationSummary();
        Assertions.assertNotNull(summary);
        Assertions.assertTrue(summary.getTotalProducts() >= 2);
        Assertions.assertTrue(summary.getTotalValuationAtCost().compareTo(new BigDecimal("2000.00")) >= 0);
        Assertions.assertTrue(summary.getTotalValuationAtRetail().compareTo(new BigDecimal("3000.00")) >= 0);
        Assertions.assertTrue(summary.getPotentialProfit().compareTo(BigDecimal.ZERO) > 0);
    }

    @Test
    @Transactional
    void testStockMovementSearchAndFiltering() {
        // Perform 2 distinct movements on productA
        stockService.adjustStock(StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("12.00"))
                .movementType(StockMovementType.ADJUSTMENT_IN)
                .reason("Batch Audit")
                .remarks("Batch audit verified item count")
                .build());

        stockService.adjustStock(StockDto.AdjustmentRequest.builder()
                .productId(productA.getId())
                .quantity(new BigDecimal("2.00"))
                .movementType(StockMovementType.DAMAGE)
                .reason("Transit scratch")
                .remarks("Damaged carton")
                .build());

        // Search by product and movementType
        Page<StockDto.MovementResponse> results = stockService.getStockMovements(
                productA.getId(),
                StockMovementType.DAMAGE,
                null,
                null,
                null,
                "scratch",
                PageRequest.of(0, 10));

        Assertions.assertEquals(1, results.getTotalElements());
        Assertions.assertEquals(StockMovementType.DAMAGE, results.getContent().get(0).getMovementType());
        Assertions.assertEquals(0, new BigDecimal("-2.00").compareTo(results.getContent().get(0).getQuantity()));
    }
}
