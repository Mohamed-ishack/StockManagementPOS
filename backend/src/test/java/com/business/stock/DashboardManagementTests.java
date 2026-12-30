package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.dto.DashboardDto;
import com.business.stock.dto.ExpenseDto;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.repository.*;
import com.business.stock.service.DashboardService;
import com.business.stock.service.ExpenseService;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.SaleService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@SpringBootTest
class DashboardManagementTests {

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private ExpenseService expenseService;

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
    private ExpenseCategoryRepository expenseCategoryRepository;

    @Test
    void testDashboardSummaryMetrics() {
        String suffix = UUID.randomUUID().toString().substring(0, 5);

        // 1. Setup Master Data
        Category cat = categoryRepository.save(Category.builder().name("DashCat " + suffix).active(true).build());
        Brand brand = brandRepository.save(Brand.builder().name("DashBrand " + suffix).active(true).build());
        Unit unit = unitRepository.save(Unit.builder().name("DashUnit " + suffix).shortName("DU" + suffix).active(true).build());

        Product product = productRepository.save(Product.builder()
                .name("DashProd " + suffix)
                .sku("SKU-DASH-" + suffix)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("150.00"))
                .taxPercentage(new BigDecimal("5.00"))
                .minimumStock(new BigDecimal("5.00"))
                .category(cat)
                .brand(brand)
                .unit(unit)
                .active(true)
                .build());

        Supplier supplier = supplierRepository.save(Supplier.builder()
                .name("DashSupp " + suffix)
                .phone("94" + suffix)
                .companyName("DashSupp Co")
                .openingBalance(new BigDecimal("200.00"))
                .currentBalance(new BigDecimal("200.00"))
                .active(true)
                .build());

        Customer customer = customerRepository.save(Customer.builder()
                .name("DashCust " + suffix)
                .phone("93" + suffix)
                .openingBalance(new BigDecimal("300.00"))
                .currentBalance(new BigDecimal("300.00"))
                .active(true)
                .build());

        // 2. Execute Purchase: 20 units @ 100.00 = 2000.00
        PurchaseDto.Request purchaseReq = PurchaseDto.Request.builder()
                .invoiceNumber("PO-DASH-" + suffix)
                .supplierId(supplier.getId())
                .purchaseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("2000.00"))
                .items(List.of(PurchaseDto.ItemRequest.builder()
                        .productId(product.getId())
                        .quantity(new BigDecimal("20.00"))
                        .purchasePrice(new BigDecimal("100.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build();
        purchaseService.createPurchase(purchaseReq);

        // 3. Execute Sale: 5 units @ 150.00 = 750.00
        SaleDto.Request saleReq = SaleDto.Request.builder()
                .invoiceNumber("INV-DASH-" + suffix)
                .customerId(customer.getId())
                .saleDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .paymentStatus(PaymentStatus.PAID)
                .paidAmount(new BigDecimal("750.00"))
                .items(List.of(SaleDto.ItemRequest.builder()
                        .productId(product.getId())
                        .quantity(new BigDecimal("5.00"))
                        .sellingPrice(new BigDecimal("150.00"))
                        .discount(BigDecimal.ZERO)
                        .taxPercentage(BigDecimal.ZERO)
                        .build()))
                .build();
        saleService.createSale(saleReq);

        // 4. Execute Expense: 50.00
        ExpenseCategory expCat = expenseCategoryRepository.findByNameIgnoreCase("Rent")
                .orElseGet(() -> expenseCategoryRepository.save(ExpenseCategory.builder().name("Rent").active(true).build()));

        ExpenseDto.CreateRequest expReq = ExpenseDto.CreateRequest.builder()
                .categoryId(expCat.getId())
                .amount(new BigDecimal("50.00"))
                .description("Dash expense test")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .build();
        expenseService.createExpense(expReq);

        // 5. Query Dashboard Summary
        DashboardDto.SummaryResponse summary = dashboardService.getDashboardSummary();

        Assertions.assertNotNull(summary);
        Assertions.assertTrue(summary.getTotalProducts() >= 1);
        Assertions.assertTrue(summary.getActiveProducts() >= 1);
        Assertions.assertNotNull(summary.getCurrentStockValue());
        Assertions.assertTrue(summary.getCurrentStockValue().compareTo(BigDecimal.ZERO) > 0);

        Assertions.assertTrue(summary.getTodaySales().compareTo(BigDecimal.ZERO) > 0);
        Assertions.assertTrue(summary.getTodayPurchases().compareTo(BigDecimal.ZERO) > 0);
        Assertions.assertTrue(summary.getTodayExpenses().compareTo(BigDecimal.ZERO) > 0);
        Assertions.assertNotNull(summary.getTodayProfit());

        Assertions.assertNotNull(summary.getCustomerOutstanding());
        Assertions.assertNotNull(summary.getSupplierOutstanding());
    }

    @Test
    void testDashboardChartsData() {
        DashboardDto.ChartsResponse charts = dashboardService.getDashboardCharts();

        Assertions.assertNotNull(charts);

        // 1. Last 7 days continuous series
        Assertions.assertEquals(7, charts.getSalesLast7Days().size());
        Assertions.assertEquals(7, charts.getPurchasesLast7Days().size());
        Assertions.assertEquals(7, charts.getExpensesLast7Days().size());
        Assertions.assertEquals(7, charts.getSalesVsPurchases().size());

        // 2. Sales vs Purchases points have valid amounts and non-null dates
        for (DashboardDto.SalesVsPurchasesPoint pt : charts.getSalesVsPurchases()) {
            Assertions.assertNotNull(pt.getDate());
            Assertions.assertNotNull(pt.getSales());
            Assertions.assertNotNull(pt.getPurchases());
        }

        // 3. Top selling products
        Assertions.assertNotNull(charts.getTopSellingProducts());

        // 4. Sales by category
        Assertions.assertNotNull(charts.getSalesByCategory());
    }
}
