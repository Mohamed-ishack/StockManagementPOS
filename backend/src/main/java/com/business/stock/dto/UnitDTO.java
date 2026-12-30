package com.business.stock.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;

public class UnitDTO {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotBlank(message = "Unit name is required")
        @Size(max = 50, message = "Unit name must not exceed 50 characters")
        private String name;

        @NotBlank(message = "Short name is required")
        @Size(max = 20, message = "Short name must not exceed 20 characters")
        private String shortName;

        @Builder.Default
        private Boolean allowDecimal = false;

        @Builder.Default
        private Boolean active = true;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {
        @NotBlank(message = "Unit name is required")
        @Size(max = 50, message = "Unit name must not exceed 50 characters")
        private String name;

        @NotBlank(message = "Short name is required")
        @Size(max = 20, message = "Short name must not exceed 20 characters")
        private String shortName;

        private Boolean allowDecimal;

        private Boolean active;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String name;
        private String shortName;
        private Boolean allowDecimal;
        private Boolean active;
        private Long productCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
