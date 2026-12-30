package com.business.stock.dto;

import com.business.stock.common.enums.ReturnItemAction;
import com.business.stock.common.enums.ReturnStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ReturnDto {

    // --- SALES RETURN DTOs ---

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesReturnRequest {
        @NotBlank(message = "Return number is required")
        @Size(max = 60, message = "Return number must not exceed 60 characters")
        private String returnNumber;

        @NotNull(message = "Sale ID is required")
        private Long saleId;

        @NotNull(message = "Return date is required")
        private LocalDate returnDate;

        @NotBlank(message = "Reason for return is required")
        @Size(max = 255, message = "Reason cannot exceed 255 characters")
        private String reason;

        @NotEmpty(message = "Sales return must contain at least one item")
        @Valid
        private List<SalesReturnItemRequest> items;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesReturnItemRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
        private BigDecimal quantity;

        @Builder.Default
        private ReturnItemAction action = ReturnItemAction.RESTOCK; // RESTOCK, SCRAP, REPAIR
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesReturnResponse {
        private Long id;
        private String returnNumber;
        private Long saleId;
        private String saleInvoiceNumber;
        private Long customerId;
        private String customerName;
        private LocalDate returnDate;
        private BigDecimal totalAmount;
        private ReturnStatus status;
        private String reason;
        private List<SalesReturnItemResponse> items;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SalesReturnItemResponse {
        private Long id;
        private Long productId;
        private String productSku;
        private String productName;
        private BigDecimal quantity;
        private BigDecimal unitPrice;
        private BigDecimal total;
        private ReturnItemAction action;
    }

    // --- PURCHASE RETURN DTOs ---

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchaseReturnRequest {
        @NotBlank(message = "Return number is required")
        @Size(max = 60, message = "Return number must not exceed 60 characters")
        private String returnNumber;

        @NotNull(message = "Purchase ID is required")
        private Long purchaseId;

        @NotNull(message = "Return date is required")
        private LocalDate returnDate;

        @Size(max = 255, message = "Reason cannot exceed 255 characters")
        private String reason;

        @NotEmpty(message = "Purchase return must contain at least one item")
        @Valid
        private List<PurchaseReturnItemRequest> items;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchaseReturnItemRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
        private BigDecimal quantity;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchaseReturnResponse {
        private Long id;
        private String returnNumber;
        private Long purchaseId;
        private String purchaseInvoiceNumber;
        private Long supplierId;
        private String supplierName;
        private LocalDate returnDate;
        private BigDecimal totalAmount;
        private ReturnStatus status;
        private List<PurchaseReturnItemResponse> items;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchaseReturnItemResponse {
        private Long id;
        private Long productId;
        private String productSku;
        private String productName;
        private BigDecimal quantity;
        private BigDecimal unitPrice;
        private BigDecimal total;
    }
}
