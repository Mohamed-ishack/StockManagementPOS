package com.business.stock.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductCreateRequest {

    @NotBlank(message = "SKU is required")
    @Size(max = 60, message = "SKU must not exceed 60 characters")
    private String sku;

    @Size(max = 60, message = "Barcode must not exceed 60 characters")
    private String barcode;

    @NotBlank(message = "Product name cannot be empty")
    @Size(max = 200, message = "Product name must not exceed 200 characters")
    private String name;

    private String description;

    @NotNull(message = "Category ID is required")
    private Long categoryId;

    private Long brandId;

    @NotNull(message = "Unit ID is required")
    private Long unitId;

    @NotNull(message = "Purchase price is required")
    @PositiveOrZero(message = "Purchase price cannot be negative")
    private BigDecimal purchasePrice;

    @NotNull(message = "Selling price is required")
    @PositiveOrZero(message = "Selling price cannot be negative")
    private BigDecimal sellingPrice;

    @NotNull(message = "Tax percentage is required")
    @PositiveOrZero(message = "Tax percentage cannot be negative")
    private BigDecimal taxPercentage;

    @NotNull(message = "Minimum stock is required")
    @PositiveOrZero(message = "Minimum stock cannot be negative")
    private BigDecimal minimumStock;

    @Builder.Default
    private Boolean active = true;

    private String imageUrl;
}
