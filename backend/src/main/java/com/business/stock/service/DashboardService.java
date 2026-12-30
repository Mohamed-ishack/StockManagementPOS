package com.business.stock.service;

import com.business.stock.dto.DashboardDto;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Slf4j
@Service
public class DashboardService {

    private final ProductRepository productRepository;
    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final ExpenseRepository expenseRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;

    public DashboardService(ProductRepository productRepository,
                            SaleRepository saleRepository,
                            PurchaseRepository purchaseRepository,
                            ExpenseRepository expenseRepository,
                            CustomerRepository customerRepository,
                            SupplierRepository supplierRepository) {
        this.productRepository = productRepository;
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.expenseRepository = expenseRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
    }

    /**
     * Compute dashboard summary counters using database-level aggregations.
     */
    @Transactional(readOnly = true)
    public DashboardDto.SummaryResponse getDashboardSummary() {
        LocalDate today = LocalDate.now();

        // 1. Product counts
        long totalProducts = productRepository.count();
        long activeProducts = productRepository.countByActiveTrue();

        // 2. Inventory valuation and stock status via DB projection
        List<Object[]> valuationRows = productRepository.getProductStockValuationData();
        BigDecimal currentStockValue = BigDecimal.ZERO;
        long lowStockCount = 0;
        long outOfStockCount = 0;

        for (Object[] row : valuationRows) {
            BigDecimal purchasePrice = (BigDecimal) row[1];
            BigDecimal minStock = (BigDecimal) row[2];
            BigDecimal currentQty = (BigDecimal) row[3];

            if (purchasePrice != null && currentQty != null && currentQty.compareTo(BigDecimal.ZERO) > 0) {
                currentStockValue = currentStockValue.add(currentQty.multiply(purchasePrice));
            }

            if (currentQty == null || currentQty.compareTo(BigDecimal.ZERO) <= 0) {
                outOfStockCount++;
            } else if (minStock != null && currentQty.compareTo(minStock) <= 0) {
                lowStockCount++;
            }
        }
        currentStockValue = currentStockValue.setScale(2, RoundingMode.HALF_UP);

        // 3. Today's sales, purchases, expenses
        BigDecimal todaySales = saleRepository.calculateTotalSalesByDate(today).setScale(2, RoundingMode.HALF_UP);
        BigDecimal todayPurchases = purchaseRepository.calculateTotalPurchasesByDate(today).setScale(2, RoundingMode.HALF_UP);
        BigDecimal todayExpenses = expenseRepository.calculateTotalExpenses(today, today).setScale(2, RoundingMode.HALF_UP);

        // 4. Today's profit: Sales - COGS - Expenses
        BigDecimal todayCogs = saleRepository.calculateCostOfGoodsSoldByDate(today).setScale(2, RoundingMode.HALF_UP);
        BigDecimal todayProfit = todaySales.subtract(todayCogs).subtract(todayExpenses).setScale(2, RoundingMode.HALF_UP);

        // 5. Receivables and Payables
        BigDecimal customerOutstanding = customerRepository.calculateTotalOutstanding().setScale(2, RoundingMode.HALF_UP);
        BigDecimal supplierOutstanding = supplierRepository.calculateTotalOutstanding().setScale(2, RoundingMode.HALF_UP);

        return DashboardDto.SummaryResponse.builder()
                .totalProducts(totalProducts)
                .activeProducts(activeProducts)
                .currentStockValue(currentStockValue)
                .lowStockCount(lowStockCount)
                .outOfStockCount(outOfStockCount)
                .todaySales(todaySales)
                .todayPurchases(todayPurchases)
                .todayExpenses(todayExpenses)
                .todayProfit(todayProfit)
                .customerOutstanding(customerOutstanding)
                .supplierOutstanding(supplierOutstanding)
                .build();
    }

    /**
     * Compute analytical chart datasets for the last 7 days, top products, and categories.
     */
    @Transactional(readOnly = true)
    public DashboardDto.ChartsResponse getDashboardCharts() {
        LocalDate today = LocalDate.now();
        LocalDate sevenDaysAgo = today.minusDays(6);

        // Map template with last 7 days pre-populated with zeros to guarantee continuous series
        Map<LocalDate, BigDecimal> salesMap = new TreeMap<>();
        Map<LocalDate, Long> salesCountMap = new HashMap<>();
        Map<LocalDate, BigDecimal> purchasesMap = new TreeMap<>();
        Map<LocalDate, Long> purchasesCountMap = new HashMap<>();
        Map<LocalDate, BigDecimal> expensesMap = new TreeMap<>();
        Map<LocalDate, Long> expensesCountMap = new HashMap<>();

        for (int i = 0; i < 7; i++) {
            LocalDate date = sevenDaysAgo.plusDays(i);
            salesMap.put(date, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            salesCountMap.put(date, 0L);
            purchasesMap.put(date, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            purchasesCountMap.put(date, 0L);
            expensesMap.put(date, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            expensesCountMap.put(date, 0L);
        }

        // Fill Sales data
        List<Object[]> salesRows = saleRepository.aggregateSalesByDateRange(sevenDaysAgo, today);
        for (Object[] row : salesRows) {
            LocalDate date = (LocalDate) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();
            salesMap.put(date, amount != null ? amount.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            salesCountMap.put(date, count);
        }

        // Fill Purchases data
        List<Object[]> purchaseRows = purchaseRepository.aggregatePurchasesByDateRange(sevenDaysAgo, today);
        for (Object[] row : purchaseRows) {
            LocalDate date = (LocalDate) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();
            purchasesMap.put(date, amount != null ? amount.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            purchasesCountMap.put(date, count);
        }

        // Fill Expenses data
        List<Object[]> expenseRows = expenseRepository.aggregateExpensesByDate(sevenDaysAgo, today);
        for (Object[] row : expenseRows) {
            LocalDate date = (LocalDate) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();
            expensesMap.put(date, amount != null ? amount.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            expensesCountMap.put(date, count);
        }

        List<DashboardDto.DailyChartDataPoint> salesLast7Days = new ArrayList<>();
        List<DashboardDto.DailyChartDataPoint> purchasesLast7Days = new ArrayList<>();
        List<DashboardDto.DailyChartDataPoint> expensesLast7Days = new ArrayList<>();
        List<DashboardDto.SalesVsPurchasesPoint> salesVsPurchases = new ArrayList<>();

        for (Map.Entry<LocalDate, BigDecimal> entry : salesMap.entrySet()) {
            LocalDate date = entry.getKey();
            BigDecimal saleAmt = entry.getValue();
            BigDecimal purchAmt = purchasesMap.get(date);
            BigDecimal expAmt = expensesMap.get(date);

            salesLast7Days.add(new DashboardDto.DailyChartDataPoint(date, saleAmt, salesCountMap.get(date)));
            purchasesLast7Days.add(new DashboardDto.DailyChartDataPoint(date, purchAmt, purchasesCountMap.get(date)));
            expensesLast7Days.add(new DashboardDto.DailyChartDataPoint(date, expAmt, expensesCountMap.get(date)));

            salesVsPurchases.add(DashboardDto.SalesVsPurchasesPoint.builder()
                    .date(date)
                    .sales(saleAmt)
                    .purchases(purchAmt)
                    .build());
        }

        // Top Selling Products (Limit 5)
        List<Object[]> topProductRows = saleRepository.findTopSellingProducts(PageRequest.of(0, 5));
        List<DashboardDto.TopSellingProductPoint> topProducts = new ArrayList<>();
        for (Object[] row : topProductRows) {
            topProducts.add(DashboardDto.TopSellingProductPoint.builder()
                    .productId((Long) row[0])
                    .productName((String) row[1])
                    .sku((String) row[2])
                    .totalQuantitySold(((BigDecimal) row[3]).setScale(2, RoundingMode.HALF_UP))
                    .totalRevenue(((BigDecimal) row[4]).setScale(2, RoundingMode.HALF_UP))
                    .build());
        }

        // Sales by Category
        List<Object[]> catRows = saleRepository.aggregateSalesByCategory();
        List<DashboardDto.CategorySalesPoint> salesByCategory = new ArrayList<>();
        for (Object[] row : catRows) {
            salesByCategory.add(DashboardDto.CategorySalesPoint.builder()
                    .categoryName((String) row[0])
                    .totalSales(((BigDecimal) row[1]).setScale(2, RoundingMode.HALF_UP))
                    .totalQuantity(((BigDecimal) row[2]).setScale(2, RoundingMode.HALF_UP))
                    .build());
        }

        return DashboardDto.ChartsResponse.builder()
                .salesLast7Days(salesLast7Days)
                .purchasesLast7Days(purchasesLast7Days)
                .expensesLast7Days(expensesLast7Days)
                .salesVsPurchases(salesVsPurchases)
                .topSellingProducts(topProducts)
                .salesByCategory(salesByCategory)
                .build();
    }
}
