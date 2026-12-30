package com.business.stock.entity;

import com.business.stock.common.entity.BaseEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "business_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = false, of = "id")
public class BusinessSettings extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 150)
    @Column(name = "company_name", nullable = false, length = 150)
    private String companyName;

    @Size(max = 500)
    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    @Size(max = 30)
    @Column(name = "phone", length = 30)
    private String phone;

    @Size(max = 100)
    @Column(name = "email", length = 100)
    private String email;

    @NotBlank
    @Size(max = 10)
    @Column(name = "currency_code", nullable = false, length = 10)
    private String currencyCode;

    @NotBlank
    @Size(max = 10)
    @Column(name = "currency_symbol", nullable = false, length = 10)
    private String currencySymbol;

    @Builder.Default
    @Column(name = "tax_enabled")
    private Boolean taxEnabled = true;

    @Builder.Default
    @Size(max = 50)
    @Column(name = "tax_name", length = 50)
    private String taxName = "GST";

    @NotNull
    @PositiveOrZero
    @Column(name = "default_tax_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultTaxRate;

    @Size(max = 50)
    @Column(name = "tax_identification_number", length = 50)
    private String taxIdentificationNumber;

    @Size(max = 20)
    @Column(name = "invoice_prefix", length = 20)
    private String invoicePrefix;

    @Size(max = 20)
    @Column(name = "purchase_prefix", length = 20)
    private String purchasePrefix;

    @Builder.Default
    @Size(max = 500)
    @Column(name = "invoice_footer", length = 500)
    private String invoiceFooter = "Authorized Signatory. Computer generated invoice.";

    @Builder.Default
    @Size(max = 255)
    @Column(name = "thank_you_message", length = 255)
    private String thankYouMessage = "Thank you for your business! Please visit us again.";

    @Builder.Default
    @Column(name = "terms_and_conditions", columnDefinition = "TEXT")
    private String termsAndConditions = "1. Goods once sold are subject to standard return policy.\n2. Invoices are computer generated and valid without signature.\n3. All disputes subject to local jurisdiction.";

    @Builder.Default
    @Size(max = 30)
    @Column(name = "default_payment_method", length = 30)
    private String defaultPaymentMethod = "CASH";

    @Builder.Default
    @Column(name = "low_stock_threshold")
    private Integer lowStockThreshold = 10;

    /**
     * Convenience alias for businessName.
     */
    public String getBusinessName() {
        return this.companyName;
    }

    public void setBusinessName(String businessName) {
        this.companyName = businessName;
    }

    /**
     * Convenience alias for gstNumber.
     */
    public String getGstNumber() {
        return this.taxIdentificationNumber;
    }

    public void setGstNumber(String gstNumber) {
        this.taxIdentificationNumber = gstNumber;
    }
}
