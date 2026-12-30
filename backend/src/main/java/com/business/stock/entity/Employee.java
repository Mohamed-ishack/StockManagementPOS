package com.business.stock.entity;

import com.business.stock.common.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "employees", indexes = {
    @Index(name = "idx_employee_code", columnList = "employee_code", unique = true),
    @Index(name = "idx_employee_phone", columnList = "phone"),
    @Index(name = "idx_employee_department", columnList = "department"),
    @Index(name = "idx_employee_active", columnList = "is_active")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = false, of = "id")
@ToString(exclude = {"user"})
public class Employee extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 30)
    @Column(name = "employee_code", nullable = false, unique = true, length = 30)
    private String employeeCode;

    @NotBlank
    @Size(max = 60)
    @Column(name = "first_name", nullable = false, length = 60)
    private String firstName;

    @NotBlank
    @Size(max = 60)
    @Column(name = "last_name", nullable = false, length = 60)
    private String lastName;

    @Email
    @Size(max = 100)
    @Column(name = "email", length = 100)
    private String email;

    @NotBlank
    @Size(max = 30)
    @Column(name = "phone", nullable = false, length = 30)
    private String phone;

    @Size(max = 80)
    @Column(name = "department", length = 80)
    private String department;

    @Size(max = 80)
    @Column(name = "designation", length = 80)
    private String designation;

    @NotNull
    @Column(name = "joining_date", nullable = false)
    private LocalDate joiningDate;

    @Builder.Default
    @Column(name = "monthly_salary", nullable = false, precision = 15, scale = 2)
    private BigDecimal monthlySalary = BigDecimal.ZERO;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true)
    private User user;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean active = true;

    public String getFullName() {
        return (firstName + " " + lastName).trim();
    }
}
