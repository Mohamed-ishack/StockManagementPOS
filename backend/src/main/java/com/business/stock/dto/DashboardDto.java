package com.business.stock.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class DashboardDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SummaryResponse {
        // Product metrics
        private long totalProducts;
        private long activeProducts;

        // Inventory value & health
        private BigDecimal currentStockValue;
        private long lowStockCount;
        private long outOfStockCount;

        // Today's business metrics
        private BigDecimal todaySales;
        private BigDecimal todayPurchases;
        private BigDecimal todayExpenses;
        private BigDecimal todayProfit;

        // Partner receivables & payables
        private BigDecimal customerOutstanding;
        private BigDecimal supplierOutstanding;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DailyChartDataPoint {
        private LocalDate date;
        private BigDecimal amount;
        private long count;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesVsPurchasesPoint {
        private LocalDate date;
        private BigDecimal sales;
        private BigDecimal purchases;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TopSellingProductPoint {
        private Long productId;
        private String productName;
        private String sku;
        private BigDecimal totalQuantitySold;
        private BigDecimal totalRevenue;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategorySalesPoint {
        private String categoryName;
        private BigDecimal totalSales;
        private BigDecimal totalQuantity;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ChartsResponse {
        private List<DailyChartDataPoint> salesLast7Days;
        private List<DailyChartDataPoint> purchasesLast7Days;
        private List<DailyChartDataPoint> expensesLast7Days;
        private List<SalesVsPurchasesPoint> salesVsPurchases;
        private List<TopSellingProductPoint> topSellingProducts;
        private List<CategorySalesPoint> salesByCategory;
    }
}
