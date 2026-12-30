package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.repository.*;
import com.business.stock.service.SaleService;
import com.business.stock.service.StockService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class POSTransactionIntegrationTest {

    @Autowired
    private SaleService saleService;

    @Autowired
    private StockService stockService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UnitRepository unitRepository;

    private static Long testProductId;

    @BeforeEach
    void setupTestProduct() {
        if (testProductId == null) {
            Category category = categoryRepository.findByName("POS Test Category")
                    .orElseGet(() -> categoryRepository.save(Category.builder()
                            .name("POS Test Category")
                            .active(true)
                            .build()));

            Unit unit = unitRepository.findByShortName("pcs")
                    .orElseGet(() -> unitRepository.save(Unit.builder()
                            .name("Pieces")
                            .shortName("pcs")
                            .allowDecimal(false)
                            .active(true)
                            .build()));

            Product product = productRepository.findBySku("POS-TEST-001")
                    .orElseGet(() -> {
                        Product p = Product.builder()
                                .sku("POS-TEST-001")
                                .barcode("999123456789")
                                .name("POS Test Item")
                                .category(category)
                                .unit(unit)
                                .purchasePrice(new BigDecimal("100.00"))
                                .sellingPrice(new BigDecimal("250.00"))
                                .minimumStock(new BigDecimal("5.00"))
                                .taxPercentage(BigDecimal.ZERO)
                                .active(true)
                                .build();
                        Product saved = productRepository.save(p);

                        // Seed initial stock of 50 units via StockMovement
                        StockMovement movement = StockMovement.builder()
                                .product(saved)
                                .movementType(StockMovementType.OPENING_STOCK)
                                .quantity(new BigDecimal("50.00"))
                                .referenceType("OPENING_STOCK")
                                .referenceId(1L)
                                .previousStock(BigDecimal.ZERO)
                                .newStock(new BigDecimal("50.00"))
                                .remarks("Opening stock for POS test")
                                .createdBy("system")
                                .build();
                        stockMovementRepository.save(movement);
                        return saved;
                    });
            testProductId = product.getId();
        }
    }

    @Test
    @Order(1)
    @DisplayName("POS 1: Walk-in Customer & Auto-generated Invoice Number")
    @WithMockUser(username = "cashier1", roles = {"STAFF"})
    void test01_WalkInCustomerAndAutoInvoice() {
        BigDecimal initialStock = stockMovementRepository.calculateCurrentStockByProductId(testProductId);
        assertNotNull(initialStock);
        assertTrue(initialStock.compareTo(new BigDecimal("5.00")) > 0);

        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProductId)
                .quantity(new BigDecimal("2.00"))
                .sellingPrice(new BigDecimal("250.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        // Null customerId and null invoiceNumber simulate retail walk-in checkout
        SaleDto.Request req = SaleDto.Request.builder()
                .customerId(null)
                .invoiceNumber(null)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CASH)
                .paidAmount(new BigDecimal("500.00"))
                .items(List.of(item))
                .notes("Walk-in retail cash purchase")
                .build();

        SaleDto.Response res = saleService.createSale(req);

        assertNotNull(res);
        assertNotNull(res.getId());
        assertTrue(res.getInvoiceNumber().startsWith("INV-POS-"));
        assertEquals("Walk-in Customer", res.getCustomerName());
        assertEquals(0, new BigDecimal("500.00").compareTo(res.getGrandTotal()));
        assertEquals(PaymentStatus.PAID, res.getPaymentStatus());

        // Verify stock deducted by 2
        BigDecimal newStock = stockMovementRepository.calculateCurrentStockByProductId(testProductId);
        assertEquals(0, initialStock.subtract(new BigDecimal("2.00")).compareTo(newStock));
    }

    @Test
    @Order(2)
    @DisplayName("POS 2: GPay / UPI Payment Processing")
    @WithMockUser(username = "cashier1", roles = {"CASHIER"})
    void test02_UPIPaymentProcessing() {
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProductId)
                .quantity(new BigDecimal("1.00"))
                .sellingPrice(new BigDecimal("250.00"))
                .discount(new BigDecimal("10.00")) // Discount applied
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request req = SaleDto.Request.builder()
                .customerId(null)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.UPI)
                .paidAmount(new BigDecimal("240.00"))
                .items(List.of(item))
                .notes("POS Ref: UPI-TXN-8839201")
                .build();

        SaleDto.Response res = saleService.createSale(req);

        assertNotNull(res);
        assertEquals(0, new BigDecimal("240.00").compareTo(res.getGrandTotal()));
        assertEquals(PaymentStatus.PAID, res.getPaymentStatus());
    }

    @Test
    @Order(3)
    @DisplayName("POS 3: CARD Payment Processing")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test03_CardPaymentProcessing() {
        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProductId)
                .quantity(new BigDecimal("1.00"))
                .sellingPrice(new BigDecimal("250.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request req = SaleDto.Request.builder()
                .customerId(null)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CARD)
                .paidAmount(new BigDecimal("250.00"))
                .items(List.of(item))
                .notes("POS Ref: AUTH-491029")
                .build();

        SaleDto.Response res = saleService.createSale(req);

        assertNotNull(res);
        assertEquals(0, new BigDecimal("250.00").compareTo(res.getGrandTotal()));
        assertEquals(PaymentStatus.PAID, res.getPaymentStatus());
    }

    @Test
    @Order(4)
    @DisplayName("POS 4: Insufficient Stock Rejection")
    @WithMockUser(username = "cashier1", roles = {"STAFF"})
    void test04_InsufficientStockRejection() {
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(testProductId);
        assertNotNull(currentStock);

        BigDecimal excessiveQuantity = currentStock.add(new BigDecimal("50.00"));

        SaleDto.ItemRequest item = SaleDto.ItemRequest.builder()
                .productId(testProductId)
                .quantity(excessiveQuantity)
                .sellingPrice(new BigDecimal("250.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(BigDecimal.ZERO)
                .build();

        SaleDto.Request req = SaleDto.Request.builder()
                .customerId(null)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CASH)
                .paidAmount(new BigDecimal("50000.00"))
                .items(List.of(item))
                .build();

        assertThrows(InsufficientStockException.class, () -> saleService.createSale(req));

        // Ensure stock has NOT changed after rejected attempt
        BigDecimal stockAfterFail = stockMovementRepository.calculateCurrentStockByProductId(testProductId);
        assertEquals(0, currentStock.compareTo(stockAfterFail));
    }
}
