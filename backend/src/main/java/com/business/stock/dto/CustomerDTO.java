package com.business.stock.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CustomerDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotBlank(message = "Customer name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        private String name;

        @NotBlank(message = "Phone number is required")
        @Size(max = 30, message = "Phone must not exceed 30 characters")
        private String phone;

        @Email(message = "Must be a valid email address")
        @Size(max = 100, message = "Email must not exceed 100 characters")
        private String email;

        private String address;

        @Size(max = 80, message = "City must not exceed 80 characters")
        private String city;

        @Size(max = 80, message = "State must not exceed 80 characters")
        private String state;

        @Size(max = 20, message = "Pincode must not exceed 20 characters")
        private String pincode;

        @Size(max = 50, message = "GST number must not exceed 50 characters")
        private String gstNumber;

        @Builder.Default
        @PositiveOrZero(message = "Credit limit cannot be negative")
        private BigDecimal creditLimit = BigDecimal.ZERO;

        @Builder.Default
        @PositiveOrZero(message = "Opening balance cannot be negative")
        private BigDecimal openingBalance = BigDecimal.ZERO;

        @Builder.Default
        private Boolean active = true;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {
        @NotBlank(message = "Customer name is required")
        @Size(max = 150, message = "Name must not exceed 150 characters")
        private String name;

        @NotBlank(message = "Phone number is required")
        @Size(max = 30, message = "Phone must not exceed 30 characters")
        private String phone;

        @Email(message = "Must be a valid email address")
        @Size(max = 100, message = "Email must not exceed 100 characters")
        private String email;

        private String address;

        @Size(max = 80, message = "City must not exceed 80 characters")
        private String city;

        @Size(max = 80, message = "State must not exceed 80 characters")
        private String state;

        @Size(max = 20, message = "Pincode must not exceed 20 characters")
        private String pincode;

        @Size(max = 50, message = "GST number must not exceed 50 characters")
        private String gstNumber;

        @PositiveOrZero(message = "Credit limit cannot be negative")
        private BigDecimal creditLimit;

        private Boolean active;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String name;
        private String phone;
        private String email;
        private String address;
        private String city;
        private String state;
        private String pincode;
        private String gstNumber;
        private BigDecimal creditLimit;
        private BigDecimal openingBalance;
        private BigDecimal totalSales;
        private BigDecimal totalPaid;
        private BigDecimal totalReturns;
        private BigDecimal currentBalance; // Live verified outstanding balance
        private Boolean active;
        private Long saleCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
