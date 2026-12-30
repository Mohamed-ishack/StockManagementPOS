package com.business.stock.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;

public class BusinessSettingsDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String companyName;
        private String businessName; // Alias for companyName
        private String logoUrl;
        private String businessLogo; // Alias for logoUrl
        private String address;
        private String phone;
        private String email;
        private String currencyCode;
        private String currencySymbol;
        private String currency; // Combined alias e.g. "INR (₹)"
        private Boolean taxEnabled;
        private String taxName;
        private BigDecimal defaultTaxRate;
        private String taxIdentificationNumber;
        private String gstNumber; // Alias for taxIdentificationNumber
        private String invoicePrefix;
        private String purchasePrefix;
        private String invoiceFooter;
        private String thankYouMessage;
        private String termsAndConditions;
        private String defaultPaymentMethod;
        private Integer lowStockThreshold;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        @Size(max = 150)
        private String companyName;

        @Size(max = 150)
        private String businessName; // Can be provided instead of companyName

        @Size(max = 500)
        private String logoUrl;

        @Size(max = 500)
        private String businessLogo; // Can be provided instead of logoUrl

        private String address;

        @Size(max = 30)
        private String phone;

        @Size(max = 100)
        private String email;

        @Size(max = 10)
        private String currencyCode;

        @Size(max = 10)
        private String currencySymbol;

        private Boolean taxEnabled;

        @Size(max = 50)
        private String taxName;

        @PositiveOrZero
        private BigDecimal defaultTaxRate;

        @Size(max = 50)
        private String taxIdentificationNumber;

        @Size(max = 50)
        private String gstNumber; // Can be provided instead of taxIdentificationNumber

        @Size(max = 20)
        private String invoicePrefix;

        @Size(max = 20)
        private String purchasePrefix;

        @Size(max = 500)
        private String invoiceFooter;

        @Size(max = 255)
        private String thankYouMessage;

        private String termsAndConditions;

        @Size(max = 30)
        private String defaultPaymentMethod;

        private Integer lowStockThreshold;

        /**
         * Resolves business name from companyName or businessName.
         */
        public String resolveCompanyName() {
            if (companyName != null && !companyName.trim().isEmpty()) {
                return companyName.trim();
            }
            if (businessName != null && !businessName.trim().isEmpty()) {
                return businessName.trim();
            }
            return "Stock Management System Enterprise";
        }

        /**
         * Resolves GST number from gstNumber or taxIdentificationNumber.
         */
        public String resolveGstNumber() {
            if (gstNumber != null && !gstNumber.trim().isEmpty()) {
                return gstNumber.trim();
            }
            return taxIdentificationNumber;
        }

        /**
         * Resolves logo URL from businessLogo or logoUrl.
         */
        public String resolveLogoUrl() {
            if (businessLogo != null && !businessLogo.trim().isEmpty()) {
                return businessLogo.trim();
            }
            return logoUrl;
        }
    }
}
