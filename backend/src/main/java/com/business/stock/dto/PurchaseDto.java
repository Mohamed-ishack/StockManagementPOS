package com.business.stock.dto;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class PurchaseDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        @NotBlank(message = "Invoice number is required")
        @Size(max = 60, message = "Invoice number must not exceed 60 characters")
        private String invoiceNumber;

        @NotNull(message = "Supplier ID is required")
        private Long supplierId;

        @NotNull(message = "Purchase date is required")
        private LocalDate purchaseDate;

        @NotEmpty(message = "Purchase must contain at least one item")
        @Valid
        private List<ItemRequest> items;

        @NotNull(message = "Payment status is required")
        private PaymentStatus paymentStatus; // PAID, PARTIAL, CREDIT

        private PaymentMethod paymentMethod; // CASH, UPI, CARD, BANK_TRANSFER (required if paymentAmount > 0)

        @PositiveOrZero(message = "Paid amount cannot be negative")
        private BigDecimal paidAmount;

        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ItemRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
        private BigDecimal quantity;

        @NotNull(message = "Purchase price is required")
        @PositiveOrZero(message = "Purchase price cannot be negative")
        private BigDecimal purchasePrice;

        @Builder.Default
        @PositiveOrZero(message = "Discount cannot be negative")
        private BigDecimal discount = BigDecimal.ZERO;

        @Builder.Default
        @PositiveOrZero(message = "Tax percentage cannot be negative")
        private BigDecimal taxPercentage = BigDecimal.ZERO;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String invoiceNumber;
        private Long supplierId;
        private String supplierName;
        private String supplierPhone;
        private LocalDate purchaseDate;
        private BigDecimal subtotal;
        private BigDecimal discount;
        private BigDecimal taxAmount;
        private BigDecimal grandTotal;
        private BigDecimal paidAmount;
        private BigDecimal dueAmount;
        private PaymentStatus paymentStatus;
        private PurchaseStatus status;
        private List<ItemResponse> items;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ItemResponse {
        private Long id;
        private Long productId;
        private String productSku;
        private String productName;
        private BigDecimal quantity;
        private BigDecimal purchasePrice;
        private BigDecimal discount;
        private BigDecimal taxPercentage;
        private BigDecimal taxAmount;
        private BigDecimal total;
    }
}
