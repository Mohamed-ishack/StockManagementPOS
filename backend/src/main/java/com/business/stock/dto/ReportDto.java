package com.business.stock.dto;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.common.enums.StockMovementType;
import lombok.*;
import org.springframework.format.annotation.DateTimeFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class ReportDto {

    public enum ReportType {
        SALES,
        PURCHASE,
        STOCK,
        STOCK_MOVEMENT,
        LOW_STOCK,
        STOCK_VALUATION,
        PRODUCT,
        PRODUCT_PERFORMANCE,
        CUSTOMER,
        CUSTOMER_OUTSTANDING,
        SUPPLIER,
        SUPPLIER_OUTSTANDING,
        PAYMENT,
        EXPENSE,
        PROFIT,
        INVOICE
    }

    public enum ExportFormat {
        PDF,
        EXCEL,
        CSV
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FilterRequest {
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        private LocalDate startDate;

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        private LocalDate endDate;

        private Long productId;
        private Long categoryId;
        private Long brandId;
        private Long supplierId;
        private Long customerId;
        private PaymentMethod paymentMethod;
        private SaleStatus saleStatus;
        private PurchaseStatus purchaseStatus;
        private StockMovementType movementType;
        private String cashier;
        private Boolean includeInactive;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SummaryMetrics {
        private BigDecimal totalSales;
        private BigDecimal totalPurchases;
        private BigDecimal currentStockValue;
        private BigDecimal totalExpenses;
        private BigDecimal netProfit;
        private BigDecimal cashSales;
        private BigDecimal upiSales;
        private BigDecimal cardSales;
        private BigDecimal otherSales;
        private long totalInvoices;
        private long lowStockCount;
        private long outOfStockCount;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesReportItem {
        private Long id;
        private String invoiceNumber;
        private LocalDate date;
        private String customerName;
        private String productName;
        private String categoryName;
        private BigDecimal quantity;
        private BigDecimal unitPrice;
        private BigDecimal discount;
        private BigDecimal taxAmount;
        private BigDecimal total;
        private String paymentStatus;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchaseReportItem {
        private Long id;
        private String invoiceNumber;
        private LocalDate date;
        private String supplierName;
        private String productName;
        private String categoryName;
        private BigDecimal quantity;
        private BigDecimal unitPrice;
        private BigDecimal discount;
        private BigDecimal taxAmount;
        private BigDecimal total;
        private String paymentStatus;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StockReportItem {
        private Long productId;
        private String sku;
        private String productName;
        private String categoryName;
        private String brandName;
        private String unitName;
        private BigDecimal currentStock;
        private BigDecimal minimumStock;
        private BigDecimal purchasePrice;
        private BigDecimal sellingPrice;
        private BigDecimal stockValueAtCost;
        private BigDecimal stockValueAtRetail;
        private String status; // IN_STOCK, LOW_STOCK, OUT_OF_STOCK
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ExpenseReportItem {
        private Long id;
        private LocalDate date;
        private String categoryName;
        private String description;
        private String referenceNumber;
        private String paymentMethod;
        private BigDecimal amount;
        private String createdBy;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProfitReportSummary {
        private LocalDate startDate;
        private LocalDate endDate;
        private BigDecimal totalSales;
        private BigDecimal costOfGoodsSold;
        private BigDecimal grossProfit;
        private BigDecimal totalExpenses;
        private BigDecimal netProfit;
        private BigDecimal profitMarginPercentage;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProfitReportItem {
        private LocalDate date;
        private BigDecimal salesAmount;
        private BigDecimal cogsAmount;
        private BigDecimal grossProfit;
        private BigDecimal expenseAmount;
        private BigDecimal netProfit;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProfitReportResponse {
        private ProfitReportSummary summary;
        private List<ProfitReportItem> items;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CustomerOutstandingItem {
        private Long customerId;
        private String customerName;
        private String phone;
        private String email;
        private BigDecimal totalSales;
        private BigDecimal totalPaid;
        private BigDecimal outstandingBalance;
        private String status;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SupplierOutstandingItem {
        private Long supplierId;
        private String supplierName;
        private String companyName;
        private String phone;
        private String email;
        private BigDecimal totalPurchases;
        private BigDecimal totalPaid;
        private BigDecimal outstandingBalance;
        private String status;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentReportItem {
        private String paymentNumber;
        private LocalDate date;
        private String referenceType;
        private Long referenceId;
        private String referenceLabel;
        private String paymentMethod;
        private BigDecimal amount;
        private String status;
        private String transactionId;
        private String createdBy;
    }
}
