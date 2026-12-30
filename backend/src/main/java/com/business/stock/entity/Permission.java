package com.business.stock.entity;

import com.business.stock.common.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Entity
@Table(name = "permissions", indexes = {
    @Index(name = "idx_perm_name", columnList = "name", unique = true),
    @Index(name = "idx_perm_module", columnList = "module")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = false, of = "id")
public class Permission extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 100)
    @Column(name = "name", nullable = false, unique = true, length = 100)
    private String name;

    @NotBlank
    @Size(max = 50)
    @Column(name = "module", nullable = false, length = 50)
    private String module;

    @Size(max = 255)
    @Column(name = "description", length = 255)
    private String description;
}
