package com.business.stock.entity;

import com.business.stock.common.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Entity
@Table(name = "units", indexes = {
    @Index(name = "idx_unit_name", columnList = "name", unique = true),
    @Index(name = "idx_unit_short_name", columnList = "short_name", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = false, of = "id")
public class Unit extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 50)
    @Column(name = "name", nullable = false, unique = true, length = 50)
    private String name;

    @NotBlank
    @Size(max = 20)
    @Column(name = "short_name", nullable = false, unique = true, length = 20)
    private String shortName;

    @Builder.Default
    @Column(name = "allow_decimal", nullable = false)
    private Boolean allowDecimal = false;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean active = true;
}
