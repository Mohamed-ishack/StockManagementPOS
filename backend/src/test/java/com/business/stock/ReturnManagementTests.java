package com.business.stock;

import com.business.stock.common.enums.*;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.ReturnDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.repository.*;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.ReturnService;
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

@SpringBootTest
class ReturnManagementTests {

    @Autowired
    private ReturnService returnService;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private SaleService saleService;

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
    private CustomerRepository customerRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Autowired
    private SalesReturnRepository salesReturnRepository;

    @Autowired
    private PurchaseReturnRepository purchaseReturnRepository;

    private Product testProduct;
    private Supplier testSupplier;
    private Customer testCustomer;
    private PurchaseDto.Response originalPurchase;
    private SaleDto.Response originalSale;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);

        Category category = categoryRepository.save(Category.builder()
                .name("Cat-Ret-" + runId)
                .active(true)
                .build());

        Brand brand = brandRepository.save(Brand.builder()
                .name("Brand-Ret-" + runId)
                .active(true)
                .build());

        Unit unit = unitRepository.save(Unit.builder()
                .name("Unit-Ret-" + runId)
                .shortName("R-" + runId)
                .allowDecimal(true)
                .active(true)
                .build());

        testProduct = productRepository.save(Product.builder()
                .name("Item-Ret-" + runId)
                .sku("SKU-RT-" + runId)
                .barcode("BAR-RT-" + runId)
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("150.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .minimumStock(new BigDecimal("5.00"))
                .active(true)
                .build());

        testSupplier = supplierRepository.save(Supplier.builder()
                .name("Supplier-Ret-" + runId)
                .phone("5" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());

        testCustomer = customerRepository.save(Customer.builder()
                .name("Customer-Ret-" + runId)
                .phone("4" + (System.currentTimeMillis() % 1000000000L))
                .openingBalance(BigDecimal.ZERO)
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build());

        // 1. Purchase 50 units
        originalPurchase = purchaseService.createPurchase(PurchaseDto.Request.builder()
                .supplierId(testSupplier.getId())
                .invoiceNumber("PUR-RT-" + runId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("5000.00"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .items(List.of(PurchaseDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("50.00"))
                        .purchasePrice(new BigDecimal("100.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build());

        // 2. Sell 20 units to customer
        originalSale = saleService.createSale(SaleDto.Request.builder()
                .customerId(testCustomer.getId())
                .invoiceNumber("SL-RT-" + runId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT) // customer owes for 20 * 150 + 10% tax = 3300.00
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(SaleDto.ItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("20.00"))
                        .sellingPrice(new BigDecimal("150.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(new BigDecimal("10.00"))
                        .build()))
                .build());
    }

    @Test
    @Transactional
    void testSuccessfulSalesReturnFlow() {
        // Customer returns 5 units out of 20 sold.
        // Stock before return: 50 - 20 = 30.
        BigDecimal stockBefore = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("30.000").compareTo(stockBefore));

        String returnNumber = "SR-" + runId;
        ReturnDto.SalesReturnRequest request = ReturnDto.SalesReturnRequest.builder()
                .returnNumber(returnNumber)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("Defective packaging on arrival")
                .items(List.of(ReturnDto.SalesReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("5.00"))
                        .action(ReturnItemAction.RESTOCK)
                        .build()))
                .build();

        ReturnDto.SalesReturnResponse response = returnService.createSalesReturn(request);

        Assertions.assertNotNull(response);
        Assertions.assertEquals(returnNumber, response.getReturnNumber());
        Assertions.assertEquals(ReturnStatus.COMPLETED, response.getStatus());
        // 5 units @ (3300 / 20 = 165.00 per item) = 825.00 total refund
        Assertions.assertEquals(0, new BigDecimal("825.00").compareTo(response.getTotalAmount()));

        // Stock increased from 30 to 35
        BigDecimal stockAfter = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("35.000").compareTo(stockAfter));

        // Verify SALES_RETURN movement created
        List<StockMovement> movements = stockMovementRepository.findAll().stream()
                .filter(m -> m.getMovementType() == StockMovementType.SALES_RETURN && response.getId().equals(m.getReferenceId()))
                .toList();
        Assertions.assertEquals(1, movements.size());
        StockMovement movement = movements.get(0);
        Assertions.assertEquals(0, new BigDecimal("5.00").compareTo(movement.getQuantity()));
        Assertions.assertEquals(0, new BigDecimal("35.000").compareTo(movement.getNewStock()));

        // Verify customer debt reduced from 3300.00 by 825.00 = 2475.00
        Customer updatedCustomer = customerRepository.findById(testCustomer.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("2475.00").compareTo(updatedCustomer.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testSalesReturnExceedingSoldQuantityRejected() {
        // Sold quantity was 20. Attempt to return 25 units.
        ReturnDto.SalesReturnRequest request = ReturnDto.SalesReturnRequest.builder()
                .returnNumber("SR-EXCEED-" + runId)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("Test")
                .items(List.of(ReturnDto.SalesReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("25.00")) // Exceeds 20
                        .build()))
                .build();

        Assertions.assertThrows(BusinessRuleException.class, () -> {
            returnService.createSalesReturn(request);
        });
    }

    @Test
    @Transactional
    void testCumulativeSalesReturnCannotExceedOriginalSale() {
        // Return 15 units first
        returnService.createSalesReturn(ReturnDto.SalesReturnRequest.builder()
                .returnNumber("SR-CUMU-1-" + runId)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("First return")
                .items(List.of(ReturnDto.SalesReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("15.00"))
                        .build()))
                .build());

        // Attempt to return 10 more units (15 + 10 = 25 > 20) -> must be rejected
        ReturnDto.SalesReturnRequest secondRequest = ReturnDto.SalesReturnRequest.builder()
                .returnNumber("SR-CUMU-2-" + runId)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("Second return attempt")
                .items(List.of(ReturnDto.SalesReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("10.00"))
                        .build()))
                .build();

        Assertions.assertThrows(BusinessRuleException.class, () -> {
            returnService.createSalesReturn(secondRequest);
        });
    }

    @Test
    @Transactional
    void testPreventDuplicateSalesReturnNumber() {
        String returnNumber = "SR-DUP-" + runId;
        ReturnDto.SalesReturnRequest request = ReturnDto.SalesReturnRequest.builder()
                .returnNumber(returnNumber)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("Duplicate test")
                .items(List.of(ReturnDto.SalesReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("2.00"))
                        .build()))
                .build();

        returnService.createSalesReturn(request);

        Assertions.assertThrows(DuplicateResourceException.class, () -> {
            returnService.createSalesReturn(request);
        });
    }

    @Test
    @Transactional
    void testSuccessfulPurchaseReturnFlow() {
        // Current stock is 30 (50 purchased - 20 sold).
        // Return 10 units back to supplier.
        String returnNumber = "PR-" + runId;
        ReturnDto.PurchaseReturnRequest request = ReturnDto.PurchaseReturnRequest.builder()
                .returnNumber(returnNumber)
                .purchaseId(originalPurchase.getId())
                .returnDate(LocalDate.now())
                .reason("Over-ordered batch")
                .items(List.of(ReturnDto.PurchaseReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("10.00"))
                        .build()))
                .build();

        ReturnDto.PurchaseReturnResponse response = returnService.createPurchaseReturn(request);

        Assertions.assertNotNull(response);
        Assertions.assertEquals(returnNumber, response.getReturnNumber());
        Assertions.assertEquals(ReturnStatus.COMPLETED, response.getStatus());
        // 10 units * 100.00 = 1000.00 debit
        Assertions.assertEquals(0, new BigDecimal("1000.00").compareTo(response.getTotalAmount()));

        // Stock decreased from 30 to 20
        BigDecimal stockAfter = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("20.000").compareTo(stockAfter));

        // Verify PURCHASE_RETURN movement created
        List<StockMovement> movements = stockMovementRepository.findAll().stream()
                .filter(m -> m.getMovementType() == StockMovementType.PURCHASE_RETURN && response.getId().equals(m.getReferenceId()))
                .toList();
        Assertions.assertEquals(1, movements.size());
        StockMovement movement = movements.get(0);
        Assertions.assertEquals(0, new BigDecimal("-10.00").compareTo(movement.getQuantity()));
        Assertions.assertEquals(0, new BigDecimal("20.000").compareTo(movement.getNewStock()));

        // Verify supplier balance decreased by 1000.00 (from 0 to -1000.00 supplier credit)
        Supplier updatedSupplier = supplierRepository.findById(testSupplier.getId()).orElseThrow();
        Assertions.assertEquals(0, new BigDecimal("-1000.00").compareTo(updatedSupplier.getCurrentBalance()));
    }

    @Test
    @Transactional
    void testPurchaseReturnExceedingStockFails() {
        // Stock on hand is 30.
        // Even though 50 was purchased, on hand is only 30.
        // Attempting to return 40 units must fail due to InsufficientStockException!
        ReturnDto.PurchaseReturnRequest request = ReturnDto.PurchaseReturnRequest.builder()
                .returnNumber("PR-STOCK-FAIL-" + runId)
                .purchaseId(originalPurchase.getId())
                .returnDate(LocalDate.now())
                .reason("Stock failure test")
                .items(List.of(ReturnDto.PurchaseReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("40.00")) // stock has only 30
                        .build()))
                .build();

        Assertions.assertThrows(InsufficientStockException.class, () -> {
            returnService.createPurchaseReturn(request);
        });
    }

    @Test
    @Transactional
    void testPurchaseReturnExceedingPurchasedQuantityFails() {
        // Original purchase had 50 units.
        // Attempting to return 60 units must fail with BusinessRuleException
        ReturnDto.PurchaseReturnRequest request = ReturnDto.PurchaseReturnRequest.builder()
                .returnNumber("PR-EXCEED-" + runId)
                .purchaseId(originalPurchase.getId())
                .returnDate(LocalDate.now())
                .reason("Exceed purchase")
                .items(List.of(ReturnDto.PurchaseReturnItemRequest.builder()
                        .productId(testProduct.getId())
                        .quantity(new BigDecimal("60.00"))
                        .build()))
                .build();

        Assertions.assertThrows(BusinessRuleException.class, () -> {
            returnService.createPurchaseReturn(request);
        });
    }

    @Test
    void testSalesReturnTransactionRollbackOnFailure() {
        String returnNumber = "SR-ROLLBACK-" + runId;
        ReturnDto.SalesReturnRequest request = ReturnDto.SalesReturnRequest.builder()
                .returnNumber(returnNumber)
                .saleId(originalSale.getId())
                .returnDate(LocalDate.now())
                .reason("Rollback test")
                .items(List.of(
                        ReturnDto.SalesReturnItemRequest.builder()
                                .productId(testProduct.getId())
                                .quantity(new BigDecimal("2.00"))
                                .build(),
                        ReturnDto.SalesReturnItemRequest.builder()
                                .productId(777777L) // Non-existent product in sale
                                .quantity(new BigDecimal("2.00"))
                                .build()
                ))
                .build();

        Assertions.assertThrows(Exception.class, () -> {
            returnService.createSalesReturn(request);
        });

        // Verify no return persisted and stock unchanged (still 30)
        Assertions.assertFalse(salesReturnRepository.existsByReturnNumber(returnNumber));
        BigDecimal stock = stockMovementRepository.calculateCurrentStockByProductId(testProduct.getId());
        Assertions.assertEquals(0, new BigDecimal("30.000").compareTo(stock));
    }
}
