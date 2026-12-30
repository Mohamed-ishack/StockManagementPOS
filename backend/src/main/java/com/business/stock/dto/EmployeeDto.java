package com.business.stock.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class EmployeeDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @Size(max = 30, message = "Employee code must not exceed 30 characters")
        private String employeeCode;

        @NotBlank(message = "First name is required")
        @Size(max = 60, message = "First name must not exceed 60 characters")
        private String firstName;

        @NotBlank(message = "Last name is required")
        @Size(max = 60, message = "Last name must not exceed 60 characters")
        private String lastName;

        @Email(message = "Email must be valid")
        @Size(max = 100, message = "Email must not exceed 100 characters")
        private String email;

        @NotBlank(message = "Phone number is required")
        @Size(max = 30, message = "Phone number must not exceed 30 characters")
        private String phone;

        @Size(max = 80, message = "Department must not exceed 80 characters")
        private String department;

        @Size(max = 80, message = "Designation must not exceed 80 characters")
        private String designation;

        @NotNull(message = "Joining date is required")
        private LocalDate joiningDate;

        @DecimalMin(value = "0.00", message = "Monthly salary cannot be negative")
        private BigDecimal monthlySalary;

        @Size(max = 500, message = "Address must not exceed 500 characters")
        private String address;

        private Long userId;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {
        @Size(max = 30, message = "Employee code must not exceed 30 characters")
        private String employeeCode;

        @NotBlank(message = "First name is required")
        @Size(max = 60, message = "First name must not exceed 60 characters")
        private String firstName;

        @NotBlank(message = "Last name is required")
        @Size(max = 60, message = "Last name must not exceed 60 characters")
        private String lastName;

        @Email(message = "Email must be valid")
        @Size(max = 100, message = "Email must not exceed 100 characters")
        private String email;

        @NotBlank(message = "Phone number is required")
        @Size(max = 30, message = "Phone number must not exceed 30 characters")
        private String phone;

        @Size(max = 80, message = "Department must not exceed 80 characters")
        private String department;

        @Size(max = 80, message = "Designation must not exceed 80 characters")
        private String designation;

        @NotNull(message = "Joining date is required")
        private LocalDate joiningDate;

        @DecimalMin(value = "0.00", message = "Monthly salary cannot be negative")
        private BigDecimal monthlySalary;

        @Size(max = 500, message = "Address must not exceed 500 characters")
        private String address;

        private Long userId;

        private Boolean active;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String employeeCode;
        private String firstName;
        private String lastName;
        private String fullName;
        private String email;
        private String phone;
        private String department;
        private String designation;
        private LocalDate joiningDate;
        private BigDecimal monthlySalary;
        private String address;
        private Long userId;
        private String username;
        private Boolean active;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OptionResponse {
        private Long id;
        private String employeeCode;
        private String fullName;
        private String department;
        private String designation;
    }
}
