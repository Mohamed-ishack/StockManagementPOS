package com.business.stock.entity;

import com.business.stock.common.entity.BaseEntity;
import com.business.stock.common.enums.StockMovementType;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "stock_movements", indexes = {
    @Index(name = "idx_sm_product", columnList = "product_id"),
    @Index(name = "idx_sm_type", columnList = "movement_type"),
    @Index(name = "idx_sm_ref", columnList = "reference_type, reference_id"),
    @Index(name = "idx_sm_created_at", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = false, of = "id")
public class StockMovement extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, length = 30)
    private StockMovementType movementType;

    @NotNull
    @Column(name = "quantity", nullable = false, precision = 15, scale = 3)
    private BigDecimal quantity;

    @NotBlank
    @Size(max = 50)
    @Column(name = "reference_type", nullable = false, length = 50)
    private String referenceType;

    @NotNull
    @Column(name = "reference_id", nullable = false)
    private Long referenceId;

    @NotNull
    @Column(name = "previous_stock", nullable = false, precision = 15, scale = 3)
    private BigDecimal previousStock;

    @NotNull
    @Column(name = "new_stock", nullable = false, precision = 15, scale = 3)
    private BigDecimal newStock;

    @Size(max = 255)
    @Column(name = "remarks", length = 255)
    private String remarks;

    @NotBlank
    @Size(max = 100)
    @Column(name = "created_by", nullable = false, length = 100)
    private String createdBy;
}
