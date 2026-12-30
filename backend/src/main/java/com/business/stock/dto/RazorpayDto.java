package com.business.stock.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

public class RazorpayDto {

    /**
     * Request to create a Razorpay order for an outstanding payment.
     */
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateOrderRequest {
        @NotBlank(message = "Reference type is required (SALE, PURCHASE, CUSTOMER_BALANCE, SUPPLIER_BALANCE)")
        private String referenceType;

        @NotNull(message = "Reference ID is required")
        private Long referenceId;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "1.00", message = "Minimum payment amount is ₹1.00")
        private BigDecimal amount;

        @Size(max = 255, message = "Notes cannot exceed 255 characters")
        private String notes;
    }

    /**
     * Response returned after creating a Razorpay order.
     * Frontend uses this to initialize the Razorpay checkout widget.
     */
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateOrderResponse {
        private String razorpayOrderId;
        private BigDecimal amount;
        private String currency;
        private String razorpayKeyId;
        private String companyName;
        private String referenceType;
        private Long referenceId;
        private String referenceLabel;
    }

    /**
     * Request from the frontend after Razorpay checkout succeeds.
     * Contains the Razorpay payment ID and signature for server-side verification.
     */
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyPaymentRequest {
        @NotBlank(message = "Razorpay order ID is required")
        private String razorpayOrderId;

        @NotBlank(message = "Razorpay payment ID is required")
        private String razorpayPaymentId;

        @NotBlank(message = "Razorpay signature is required")
        private String razorpaySignature;

        @NotBlank(message = "Reference type is required")
        private String referenceType;

        @NotNull(message = "Reference ID is required")
        private Long referenceId;

        @Size(max = 255, message = "Notes cannot exceed 255 characters")
        private String notes;
    }

    /**
     * Response returned after verifying and recording a Razorpay payment.
     */
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyPaymentResponse {
        private boolean verified;
        private String paymentNumber;
        private String razorpayPaymentId;
        private BigDecimal amount;
        private String referenceType;
        private Long referenceId;
        private String referenceLabel;
        private String status;
        private String message;
    }
}

