package com.business.stock.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductResponse {
    private Long id;
    private String sku;
    private String barcode;
    private String name;
    private String description;
    private Long categoryId;
    private String categoryName;
    private Long brandId;
    private String brandName;
    private Long unitId;
    private String unitName;
    private String unitShortName;
    private BigDecimal purchasePrice;
    private BigDecimal sellingPrice;
    private BigDecimal taxPercentage;
    private BigDecimal minimumStock;
    private Boolean active;
    private String imageUrl;
    private BigDecimal currentStock;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
