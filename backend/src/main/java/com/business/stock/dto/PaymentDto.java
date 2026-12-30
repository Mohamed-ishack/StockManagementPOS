package com.business.stock.dto;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class PaymentDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecordPaymentRequest {
        @NotNull(message = "Payment method is required")
        private PaymentMethod paymentMethod;

        @NotNull(message = "Payment amount is required")
        @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero")
        private BigDecimal amount;

        @NotNull(message = "Payment date is required")
        private LocalDate paymentDate;

        @NotBlank(message = "Reference type is required (SALE, PURCHASE, CUSTOMER_BALANCE, SUPPLIER_BALANCE, EXPENSE)")
        private String referenceType;

        @NotNull(message = "Reference ID is required")
        private Long referenceId;

        @Size(max = 100, message = "Transaction ID cannot exceed 100 characters")
        private String transactionId;

        @Size(max = 255, message = "Notes cannot exceed 255 characters")
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String paymentNumber;
        private PaymentMethod paymentMethod;
        private BigDecimal amount;
        private LocalDate paymentDate;
        private String referenceType;
        private Long referenceId;
        private String referenceLabel; // Invoice number, partner name, or expense title
        private PaymentStatus status;
        private String transactionId;
        private String notes;
        private String createdBy;
        private Boolean active;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OutstandingBalanceResponse {
        private String entityType; // CUSTOMER, SUPPLIER, SALE, PURCHASE
        private Long entityId;
        private String entityIdentifier; // Name or Invoice number
        private BigDecimal totalAmount;
        private BigDecimal totalPaid;
        private BigDecimal totalReturns;
        private BigDecimal outstandingBalance;
        private PaymentStatus paymentStatus;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RefundRequest {
        @NotBlank(message = "Reason for refund is required")
        @Size(max = 255, message = "Reason cannot exceed 255 characters")
        private String reason;
    }
}
