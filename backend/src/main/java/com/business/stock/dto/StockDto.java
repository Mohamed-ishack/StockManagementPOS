package com.business.stock.dto;

import com.business.stock.common.enums.StockMovementType;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class StockDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProductStockResponse {
        private Long productId;
        private String sku;
        private String barcode;
        private String productName;
        private String categoryName;
        private String brandName;
        private String unitName;
        private String unitSymbol;
        private BigDecimal purchasePrice;
        private BigDecimal sellingPrice;
        private BigDecimal currentStock;
        private BigDecimal minimumStock;
        private BigDecimal stockValueAtPurchasePrice;
        private BigDecimal stockValueAtSellingPrice;
        private Boolean isLowStock;
        private Boolean isOutOfStock;
        private Boolean active;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MovementResponse {
        private Long id;
        private Long productId;
        private String productSku;
        private String productName;
        private StockMovementType movementType;
        private BigDecimal quantity;
        private BigDecimal previousStock;
        private BigDecimal newStock;
        private String referenceType;
        private Long referenceId;
        private String remarks;
        private String createdBy;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ValuationSummaryResponse {
        private long totalProducts;
        private long inStockProducts;
        private long lowStockProducts;
        private long outOfStockProducts;
        private BigDecimal totalQuantityOnHand;
        private BigDecimal totalValuationAtCost;
        private BigDecimal totalValuationAtRetail;
        private BigDecimal potentialProfit;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AdjustmentRequest {
        @NotNull(message = "Product ID is required")
        private Long productId;

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.001", message = "Quantity must be greater than zero")
        private BigDecimal quantity;

        @NotNull(message = "Adjustment movement type is required (ADJUSTMENT_IN, ADJUSTMENT_OUT, DAMAGE, TRANSFER_IN, TRANSFER_OUT)")
        private StockMovementType movementType;

        @NotBlank(message = "Adjustment reason is required")
        @Size(max = 100, message = "Reason cannot exceed 100 characters")
        private String reason;

        @NotBlank(message = "Remarks are required for audit traceability")
        @Size(max = 255, message = "Remarks cannot exceed 255 characters")
        private String remarks;
    }
}
