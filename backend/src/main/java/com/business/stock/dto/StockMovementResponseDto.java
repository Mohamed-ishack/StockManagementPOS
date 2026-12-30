package com.business.stock.dto;

import com.business.stock.common.enums.StockMovementType;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockMovementResponseDto {
    private Long id;
    private Long productId;
    private String productSku;
    private String productName;
    private StockMovementType movementType;
    private BigDecimal quantity;
    private String referenceType;
    private Long referenceId;
    private BigDecimal previousStock;
    private BigDecimal newStock;
    private String remarks;
    private String createdBy;
    private LocalDateTime createdAt;
}
