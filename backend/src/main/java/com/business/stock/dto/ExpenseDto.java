package com.business.stock.dto;

import com.business.stock.common.enums.PaymentMethod;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class ExpenseDto {

    // --- EXPENSE CATEGORY DTOs ---

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategoryRequest {
        @NotBlank(message = "Category name is required")
        @Size(max = 100, message = "Category name must not exceed 100 characters")
        private String name;

        @Size(max = 255, message = "Description must not exceed 255 characters")
        private String description;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategoryResponse {
        private Long id;
        private String name;
        private String description;
        private Boolean active;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    // --- EXPENSE DTOs ---

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotNull(message = "Category ID is required")
        private Long categoryId;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        private BigDecimal amount;

        @Size(max = 1000, message = "Description cannot exceed 1000 characters")
        private String description;

        @NotNull(message = "Expense date is required")
        private LocalDate expenseDate;

        @NotNull(message = "Payment method is required")
        private PaymentMethod paymentMethod;

        @Size(max = 100, message = "Reference number cannot exceed 100 characters")
        private String referenceNumber;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {
        @NotNull(message = "Category ID is required")
        private Long categoryId;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        private BigDecimal amount;

        @Size(max = 1000, message = "Description cannot exceed 1000 characters")
        private String description;

        @NotNull(message = "Expense date is required")
        private LocalDate expenseDate;

        @NotNull(message = "Payment method is required")
        private PaymentMethod paymentMethod;

        @Size(max = 100, message = "Reference number cannot exceed 100 characters")
        private String referenceNumber;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long categoryId;
        private String categoryName;
        private BigDecimal amount;
        private String description;
        private LocalDate expenseDate;
        private PaymentMethod paymentMethod;
        private String referenceNumber;
        private String createdBy;
        private Boolean active;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    // --- EXPENSE REPORT DTOs ---

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SummaryResponse {
        private BigDecimal totalExpenses;
        private long totalCount;
        private LocalDate startDate;
        private LocalDate endDate;
        private List<CategoryBreakdown> categoryBreakdowns;
        private List<PeriodBreakdown> periodicBreakdowns;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategoryBreakdown {
        private String categoryName;
        private BigDecimal totalAmount;
        private long count;
        private BigDecimal percentageOfTotal;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PeriodBreakdown {
        private String periodLabel; // e.g. "2026-10-12", "2026-W41", "2026-10", "2026"
        private BigDecimal totalAmount;
        private long count;
    }
}
