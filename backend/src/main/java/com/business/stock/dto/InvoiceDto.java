package com.business.stock.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class InvoiceDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Item {
        private String productName;
        private String sku;
        private BigDecimal quantity;
        private BigDecimal rate;
        private BigDecimal discount;
        private BigDecimal tax;
        private BigDecimal total;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FullDetails {
        private String invoiceType; // "SALES" or "PURCHASE"
        private String invoiceTitle; // "TAX INVOICE" or "PURCHASE INVOICE"
        private String invoiceNumber;
        private LocalDate invoiceDate;

        // Business Settings
        private String businessName;
        private String businessLogo;
        private String businessAddress;
        private String businessPhone;
        private String businessEmail;
        private String businessGst;
        private String currencySymbol;

        // Customer / Supplier details
        private String partyType; // "BILL TO (CUSTOMER)" or "VENDOR (SUPPLIER)"
        private String partyName;
        private String partyAddress;
        private String partyPhone;
        private String partyEmail;
        private String partyGst;

        // Financial summary
        private BigDecimal subtotal;
        private BigDecimal discount;
        private BigDecimal taxAmount;
        private BigDecimal grandTotal;
        private String paymentMethod;
        private BigDecimal paidAmount;
        private BigDecimal balance;
        private String paymentStatus;

        // Footer
        private String invoiceFooter;
        private String thankYouMessage;
        private String termsAndConditions;

        // Items
        private List<Item> items;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ItemBean {
        private String productName;
        private String sku;
        private String quantity;
        private String rate;
        private String discount;
        private String tax;
        private String total;
    }
}
