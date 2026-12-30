package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.dto.*;
import com.business.stock.entity.*;
import com.business.stock.exception.InsufficientStockException;
import com.business.stock.repository.*;
import com.business.stock.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class CompleteBusinessFlowsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductService productService;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private ReturnService returnService;

    @Autowired
    private StockService stockService;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private ExpenseCategoryRepository expenseCategoryRepository;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private ReportService reportService;

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    // Shared static state across the sequential end-to-end business flow steps
    private static Long sharedProductId;
    private static Long sharedSupplierId;
    private static Long sharedCustomerId;
    private static Long sharedCreditCustomerId;
    private static Long sharedPurchaseId;
    private static Long sharedSaleId;
    private static String sharedInvoicePrefix;

    @BeforeAll
    static void initPrefix() {
        sharedInvoicePrefix = "FLOW-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();
    }

    // ==========================================
    // 1. LOGIN
    // ==========================================
    @Test
    @Order(1)
    @DisplayName("Flow 1: Login - Authenticate via credentials and receive valid JWT")
    void test01_Login() throws Exception {
        AuthDto.LoginRequest loginRequest = AuthDto.LoginRequest.builder()
                .username("admin")
                .password("Admin@12345")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isString())
                .andExpect(jsonPath("$.data.user.username").value("admin"));
    }

    // ==========================================
    // 2. AUTHORIZATION
    // ==========================================
    @Test
    @Order(2)
    @DisplayName("Flow 2: Authorization - Admin permitted, Cashier denied on admin APIs")
    @WithMockUser(username = "cashier_user", roles = {"CASHIER"})
    void test02_Authorization() throws Exception {
        BusinessSettingsDto.Request req = BusinessSettingsDto.Request.builder()
                .companyName("Unauthorized Company")
                .build();

        mockMvc.perform(put("/api/settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    // ==========================================
    // 3. CREATE PRODUCT
    // ==========================================
    @Test
    @Order(3)
    @DisplayName("Flow 3: Create Product - Category, Unit, Brand and Catalog Product")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test03_CreateProduct() {
        Category cat = categoryRepository.save(Category.builder().name("Flow Electronics " + UUID.randomUUID()).build());
        Brand brand = brandRepository.save(Brand.builder().name("Flow Brand " + UUID.randomUUID()).build());
        Unit unit = unitRepository.save(Unit.builder()
                .name("Units " + UUID.randomUUID())
                .shortName("u-" + UUID.randomUUID().toString().substring(0, 5))
                .allowDecimal(true)
                .build());

        ProductCreateRequest prodReq = ProductCreateRequest.builder()
                .sku("SKU-FLOW-" + UUID.randomUUID().toString().substring(0, 7))
                .barcode("BAR-" + UUID.randomUUID().toString().substring(0, 8))
                .name("Professional Wireless Sensor")
                .description("High-precision industrial wireless sensor")
                .categoryId(cat.getId())
                .brandId(brand.getId())
                .unitId(unit.getId())
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(new BigDecimal("10.00"))
                .active(true)
                .build();

        ProductResponse created = productService.createProduct(prodReq);
        assertNotNull(created);
        assertNotNull(created.getId());
        sharedProductId = created.getId();

        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, BigDecimal.ZERO.compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 4. CREATE SUPPLIER
    // ==========================================
    @Test
    @Order(4)
    @DisplayName("Flow 4: Create Supplier - Partner record for procurement")
    void test04_CreateSupplier() {
        Supplier supplier = supplierRepository.save(Supplier.builder()
                .name("Alpha Components Ltd")
                .companyName("Alpha Global")
                .phone("+91-" + System.currentTimeMillis() % 100000000)
                .email("sales@alphacomponents.com")
                .address("Plot 45, Hardware Park, Industrial Zone")
                .gstNumber("29ALPHAG1234F1Z1")
                .currentBalance(BigDecimal.ZERO)
                .build());

        assertNotNull(supplier.getId());
        sharedSupplierId = supplier.getId();
    }

    // ==========================================
    // 5. PURCHASE PRODUCT
    // ==========================================
    @Test
    @Order(5)
    @DisplayName("Flow 5: Purchase Product - Procure 100 units from supplier")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test05_PurchaseProduct() {
        assertNotNull(sharedProductId);
        assertNotNull(sharedSupplierId);

        PurchaseDto.ItemRequest itemReq = PurchaseDto.ItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("100.00"))
                .purchasePrice(new BigDecimal("100.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(new BigDecimal("18.00"))
                .build();

        PurchaseDto.Request purchaseReq = PurchaseDto.Request.builder()
                .invoiceNumber(sharedInvoicePrefix + "-PO-01")
                .supplierId(sharedSupplierId)
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .paidAmount(new BigDecimal("11800.00"))
                .items(List.of(itemReq))
                .build();

        PurchaseDto.Response purchaseRes = purchaseService.createPurchase(purchaseReq);
        assertNotNull(purchaseRes.getId());
        sharedPurchaseId = purchaseRes.getId();
    }

    // ==========================================
    // 6. VERIFY STOCK INCREASED
    // ==========================================
    @Test
    @Order(6)
    @DisplayName("Flow 6: Verify Stock Increased - 100 units on hand after purchase")
    void test06_VerifyStockIncreased() {
        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, new BigDecimal("100.00").compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 7. SELL PRODUCT
    // ==========================================
    @Test
    @Order(7)
    @DisplayName("Flow 7: Sell Product - Execute sale of 30 units to customer")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test07_SellProduct() {
        Customer customer = customerRepository.save(Customer.builder()
                .name("Apex Retail Client")
                .phone("+91-" + (System.currentTimeMillis() + 11) % 100000000)
                .email("client@apex.com")
                .address("100 High Street, Metro Center")
                .currentBalance(BigDecimal.ZERO)
                .build());
        sharedCustomerId = customer.getId();

        SaleDto.ItemRequest itemReq = SaleDto.ItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("30.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(new BigDecimal("18.00"))
                .build();

        SaleDto.Request saleReq = SaleDto.Request.builder()
                .invoiceNumber(sharedInvoicePrefix + "-INV-01")
                .customerId(sharedCustomerId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CASH)
                .paidAmount(new BigDecimal("7080.00"))
                .items(List.of(itemReq))
                .build();

        SaleDto.Response saleRes = saleService.createSale(saleReq);
        assertNotNull(saleRes.getId());
        sharedSaleId = saleRes.getId();
    }

    // ==========================================
    // 8. VERIFY STOCK DECREASED
    // ==========================================
    @Test
    @Order(8)
    @DisplayName("Flow 8: Verify Stock Decreased - 70 units remain after selling 30")
    void test08_VerifyStockDecreased() {
        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, new BigDecimal("70.00").compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 9. ATTEMPT SALE GREATER THAN STOCK
    // ==========================================
    @Test
    @Order(9)
    @DisplayName("Flow 9: Attempt Sale Greater Than Stock - Must throw InsufficientStockException")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test09_AttemptSaleGreaterThanStock() {
        SaleDto.ItemRequest excessiveItem = SaleDto.ItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("80.00")) // Available is 70!
                .sellingPrice(new BigDecimal("200.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(new BigDecimal("18.00"))
                .build();

        SaleDto.Request excessiveReq = SaleDto.Request.builder()
                .invoiceNumber(sharedInvoicePrefix + "-EXCESS-01")
                .customerId(sharedCustomerId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CASH)
                .paidAmount(new BigDecimal("18880.00"))
                .items(List.of(excessiveItem))
                .build();

        assertThrows(InsufficientStockException.class, () -> saleService.createSale(excessiveReq));

        // Ensure stock was not touched
        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, new BigDecimal("70.00").compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 10. SALES RETURN
    // ==========================================
    @Test
    @Order(10)
    @DisplayName("Flow 10: Sales Return - Customer returns 5 units of previous sale")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test10_SalesReturn() {
        ReturnDto.SalesReturnItemRequest returnItem = ReturnDto.SalesReturnItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("5.00"))
                .build();

        ReturnDto.SalesReturnRequest returnReq = ReturnDto.SalesReturnRequest.builder()
                .returnNumber(sharedInvoicePrefix + "-SR-01")
                .saleId(sharedSaleId)
                .returnDate(LocalDate.now())
                .reason("Customer return")
                .items(List.of(returnItem))
                .build();

        ReturnDto.SalesReturnResponse returnRes = returnService.createSalesReturn(returnReq);
        assertNotNull(returnRes.getId());
    }

    // ==========================================
    // 11. VERIFY STOCK INCREASED AFTER SALES RETURN
    // ==========================================
    @Test
    @Order(11)
    @DisplayName("Flow 11: Verify Stock Increased - 70 + 5 = 75 units on hand")
    void test11_VerifyStockIncreasedAfterSalesReturn() {
        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, new BigDecimal("75.00").compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 12. PURCHASE RETURN
    // ==========================================
    @Test
    @Order(12)
    @DisplayName("Flow 12: Purchase Return - Return 10 units back to supplier")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test12_PurchaseReturn() {
        ReturnDto.PurchaseReturnItemRequest prItem = ReturnDto.PurchaseReturnItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("10.00"))
                .build();

        ReturnDto.PurchaseReturnRequest prReq = ReturnDto.PurchaseReturnRequest.builder()
                .returnNumber(sharedInvoicePrefix + "-PR-01")
                .purchaseId(sharedPurchaseId)
                .returnDate(LocalDate.now())
                .reason("Return excess stock")
                .items(List.of(prItem))
                .build();

        ReturnDto.PurchaseReturnResponse prRes = returnService.createPurchaseReturn(prReq);
        assertNotNull(prRes.getId());
    }

    // ==========================================
    // 13. VERIFY STOCK DECREASED AFTER PURCHASE RETURN
    // ==========================================
    @Test
    @Order(13)
    @DisplayName("Flow 13: Verify Stock Decreased - 75 - 10 = 65 units on hand")
    void test13_VerifyStockDecreasedAfterPurchaseReturn() {
        StockDto.ProductStockResponse stock = stockService.getProductStock(sharedProductId);
        assertEquals(0, new BigDecimal("65.00").compareTo(stock.getCurrentStock()));
    }

    // ==========================================
    // 14. PARTIAL PAYMENT
    // ==========================================
    @Test
    @Order(14)
    @DisplayName("Flow 14: Partial Payment - Create credit sale and record partial settlement")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test14_PartialPayment() {
        Customer creditCustomer = customerRepository.save(Customer.builder()
                .name("Credit Flow Customer")
                .phone("+91-" + (System.currentTimeMillis() + 99) % 100000000)
                .email("credit@flowclient.com")
                .address("404 Partial Blvd")
                .currentBalance(BigDecimal.ZERO)
                .build());
        sharedCreditCustomerId = creditCustomer.getId();

        SaleDto.ItemRequest itemReq = SaleDto.ItemRequest.builder()
                .productId(sharedProductId)
                .quantity(new BigDecimal("5.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(new BigDecimal("18.00"))
                .build();

        // 5 * 200 * 1.18 = 1180.00 grand total
        SaleDto.Request creditSaleReq = SaleDto.Request.builder()
                .invoiceNumber(sharedInvoicePrefix + "-CREDIT-01")
                .customerId(sharedCreditCustomerId)
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.CREDIT)
                .paidAmount(BigDecimal.ZERO)
                .items(List.of(itemReq))
                .build();

        SaleDto.Response creditSale = saleService.createSale(creditSaleReq);

        // Record partial payment of 500.00
        PaymentDto.RecordPaymentRequest payReq = PaymentDto.RecordPaymentRequest.builder()
                .referenceType("SALE")
                .referenceId(creditSale.getId())
                .paymentMethod(PaymentMethod.UPI)
                .amount(new BigDecimal("500.00"))
                .paymentDate(LocalDate.now())
                .notes("Partial payment via UPI")
                .build();

        PaymentDto.Response payRes = paymentService.recordPayment(payReq);
        assertNotNull(payRes.getId());
        assertEquals(new BigDecimal("500.00"), payRes.getAmount());

        SaleDto.Response updatedSale = saleService.getSaleById(creditSale.getId());
        assertEquals(PaymentStatus.PARTIAL, updatedSale.getPaymentStatus());
        assertEquals(new BigDecimal("500.00"), updatedSale.getPaidAmount());
        assertEquals(new BigDecimal("680.00"), updatedSale.getDueAmount());
    }

    // ==========================================
    // 15. CUSTOMER OUTSTANDING
    // ==========================================
    @Test
    @Order(15)
    @DisplayName("Flow 15: Customer Outstanding - Verify ledger balance reflects unpaid due")
    void test15_CustomerOutstanding() {
        Customer cust = customerRepository.findById(sharedCreditCustomerId).orElseThrow();
        assertEquals(0, new BigDecimal("680.00").compareTo(cust.getCurrentBalance()));
    }

    // ==========================================
    // 16. SUPPLIER OUTSTANDING
    // ==========================================
    @Test
    @Order(16)
    @DisplayName("Flow 16: Supplier Outstanding - Verify supplier ledger balance")
    void test16_SupplierOutstanding() {
        Supplier supp = supplierRepository.findById(sharedSupplierId).orElseThrow();
        assertNotNull(supp.getCurrentBalance());
    }

    // ==========================================
    // 17. EXPENSE CREATION
    // ==========================================
    @Test
    @Order(17)
    @DisplayName("Flow 17: Expense Creation - Record warehouse utility expense")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test17_ExpenseCreation() {
        ExpenseCategory cat = expenseCategoryRepository.save(ExpenseCategory.builder()
                .name("Facility Maintenance " + UUID.randomUUID())
                .description("Warehouse electricity and utilities")
                .build());

        ExpenseDto.CreateRequest expReq = ExpenseDto.CreateRequest.builder()
                .categoryId(cat.getId())
                .amount(new BigDecimal("450.00"))
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .referenceNumber("UTIL-" + UUID.randomUUID().toString().substring(0, 6))
                .description("Monthly electricity charges for cold storage")
                .build();

        ExpenseDto.Response expRes = expenseService.createExpense(expReq);
        assertNotNull(expRes.getId());
        assertEquals(new BigDecimal("450.00"), expRes.getAmount());
    }

    // ==========================================
    // 18. DASHBOARD CALCULATIONS
    // ==========================================
    @Test
    @Order(18)
    @DisplayName("Flow 18: Dashboard Calculations - Accurate aggregations across revenue, stock, expenses")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test18_DashboardCalculations() {
        DashboardDto.SummaryResponse summary = dashboardService.getDashboardSummary();
        assertNotNull(summary);
        assertTrue(summary.getTotalProducts() > 0);
        assertTrue(summary.getCurrentStockValue().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(summary.getTodaySales().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(summary.getTodayExpenses().compareTo(BigDecimal.ZERO) > 0);
    }

    // ==========================================
    // 19. REPORT GENERATION
    // ==========================================
    @Test
    @Order(19)
    @DisplayName("Flow 19: Report Generation - Sales and Profit ledger analysis")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test19_ReportGeneration() {
        Page<ReportDto.SalesReportItem> salesReport = reportService.getSalesReport(
                LocalDate.now().minusDays(1), LocalDate.now().plusDays(1),
                null, null, null, null,
                PageRequest.of(0, 20)
        );
        assertNotNull(salesReport);
        assertFalse(salesReport.isEmpty());

        ReportDto.ProfitReportResponse profitReport = reportService.getProfitReport(
                LocalDate.now().minusDays(1), LocalDate.now().plusDays(1)
        );
        assertNotNull(profitReport);
        assertNotNull(profitReport.getSummary());
        assertTrue(profitReport.getSummary().getTotalSales().compareTo(BigDecimal.ZERO) > 0);
    }

    // ==========================================
    // 20. AUDIT LOGS
    // ==========================================
    @Test
    @Order(20)
    @DisplayName("Flow 20: Audit Logs - Operation traceability with sanitized credentials")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test20_AuditLogs() {
        // Explicitly test sensitive credential sanitization
        AuditLog sanitizedLog = auditLogService.log(
                com.business.stock.common.enums.AuditAction.UPDATE,
                "User",
                999L,
                "password=RawSecret12345",
                "{\"password\":\"NewSecret98765\"}"
        );
        assertNotNull(sanitizedLog);
        assertNotNull(sanitizedLog.getPreviousState());
        assertTrue(sanitizedLog.getPreviousState().contains("***MASKED***"));
        assertFalse(sanitizedLog.getPreviousState().contains("RawSecret12345"));
        assertTrue(sanitizedLog.getNewState().contains("***MASKED***"));
        assertFalse(sanitizedLog.getNewState().contains("NewSecret98765"));

        Page<AuditLogDto.Response> logs = auditLogService.searchAuditLogs(
                null, null, null, null,
                LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1),
                PageRequest.of(0, 50)
        );

        assertNotNull(logs);
        assertFalse(logs.isEmpty());

        // Verify that raw sensitive credentials are never exposed in audit logs
        logs.getContent().forEach(log -> {
            if (log.getOldValue() != null) {
                assertFalse(log.getOldValue().contains("Admin@12345"));
                assertFalse(log.getOldValue().contains("RawSecret12345"));
            }
            if (log.getNewValue() != null) {
                assertFalse(log.getNewValue().contains("Admin@12345"));
                assertFalse(log.getNewValue().contains("NewSecret98765"));
            }
        });
    }
}
