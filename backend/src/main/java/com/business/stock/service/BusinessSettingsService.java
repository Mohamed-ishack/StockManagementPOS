package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.BusinessSettingsDto;
import com.business.stock.entity.BusinessSettings;
import com.business.stock.repository.BusinessSettingsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Slf4j
@Service
public class BusinessSettingsService {

    private final BusinessSettingsRepository businessSettingsRepository;
    private final AuditLogService auditLogService;

    public BusinessSettingsService(BusinessSettingsRepository businessSettingsRepository,
                                   AuditLogService auditLogService) {
        this.businessSettingsRepository = businessSettingsRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public BusinessSettings getOrCreateSettingsEntity() {
        return businessSettingsRepository.findFirstByOrderByIdAsc()
                .orElseGet(() -> {
                    BusinessSettings defaultSettings = BusinessSettings.builder()
                            .companyName("Stock Management System Enterprise")
                            .logoUrl("")
                            .address("123 Business Avenue, Suite 400, Industrial Park")
                            .phone("+91-9876543210")
                            .email("contact@businessenterprise.com")
                            .currencyCode("INR")
                            .currencySymbol("₹")
                            .taxEnabled(true)
                            .taxName("GST")
                            .defaultTaxRate(new BigDecimal("18.00"))
                            .taxIdentificationNumber("29ABCDE1234F1Z5")
                            .invoicePrefix("INV-")
                            .purchasePrefix("PO-")
                            .invoiceFooter("Authorized Signatory. Computer generated invoice.")
                            .thankYouMessage("Thank you for your business! Please visit us again.")
                            .termsAndConditions("1. Goods once sold are subject to standard return policy.\n2. Invoices are computer generated and valid without signature.\n3. All disputes subject to local jurisdiction.")
                            .defaultPaymentMethod("CASH")
                            .lowStockThreshold(10)
                            .build();
                    return businessSettingsRepository.save(defaultSettings);
                });
    }

    @Transactional
    @Cacheable(value = "businessSettings", key = "'current'")
    public BusinessSettingsDto.Response getSettings() {
        BusinessSettings settings = getOrCreateSettingsEntity();
        return mapToResponse(settings);
    }

    @Transactional
    @CacheEvict(value = "businessSettings", allEntries = true)
    public BusinessSettingsDto.Response updateSettings(BusinessSettingsDto.Request request) {
        BusinessSettings settings = getOrCreateSettingsEntity();
        String oldValues = String.format("Company: %s, GST: %s, Tax: %s, Currency: %s",
                settings.getCompanyName(), settings.getTaxIdentificationNumber(),
                settings.getDefaultTaxRate(), settings.getCurrencyCode());

        if (request.getCompanyName() != null || request.getBusinessName() != null) {
            settings.setCompanyName(request.resolveCompanyName());
        }
        if (request.getLogoUrl() != null || request.getBusinessLogo() != null) {
            settings.setLogoUrl(request.resolveLogoUrl());
        }
        if (request.getAddress() != null) {
            settings.setAddress(request.getAddress().trim());
        }
        if (request.getPhone() != null) {
            settings.setPhone(request.getPhone().trim());
        }
        if (request.getEmail() != null) {
            settings.setEmail(request.getEmail().trim());
        }
        if (request.getCurrencyCode() != null && !request.getCurrencyCode().trim().isEmpty()) {
            settings.setCurrencyCode(request.getCurrencyCode().trim());
        }
        if (request.getCurrencySymbol() != null && !request.getCurrencySymbol().trim().isEmpty()) {
            settings.setCurrencySymbol(request.getCurrencySymbol().trim());
        }
        if (request.getTaxEnabled() != null) {
            settings.setTaxEnabled(request.getTaxEnabled());
        }
        if (request.getTaxName() != null && !request.getTaxName().trim().isEmpty()) {
            settings.setTaxName(request.getTaxName().trim());
        }
        if (request.getDefaultTaxRate() != null) {
            settings.setDefaultTaxRate(request.getDefaultTaxRate());
        }
        if (request.getTaxIdentificationNumber() != null || request.getGstNumber() != null) {
            settings.setTaxIdentificationNumber(request.resolveGstNumber());
        }
        if (request.getInvoicePrefix() != null) {
            settings.setInvoicePrefix(request.getInvoicePrefix().trim());
        }
        if (request.getPurchasePrefix() != null) {
            settings.setPurchasePrefix(request.getPurchasePrefix().trim());
        }
        if (request.getInvoiceFooter() != null) {
            settings.setInvoiceFooter(request.getInvoiceFooter().trim());
        }
        if (request.getThankYouMessage() != null) {
            settings.setThankYouMessage(request.getThankYouMessage().trim());
        }
        if (request.getTermsAndConditions() != null) {
            settings.setTermsAndConditions(request.getTermsAndConditions().trim());
        }
        if (request.getDefaultPaymentMethod() != null && !request.getDefaultPaymentMethod().trim().isEmpty()) {
            settings.setDefaultPaymentMethod(request.getDefaultPaymentMethod().trim().toUpperCase());
        }
        if (request.getLowStockThreshold() != null && request.getLowStockThreshold() >= 0) {
            settings.setLowStockThreshold(request.getLowStockThreshold());
        }

        BusinessSettings saved = businessSettingsRepository.save(settings);
        String newValues = String.format("Company: %s, GST: %s, Tax: %s, Currency: %s",
                saved.getCompanyName(), saved.getTaxIdentificationNumber(),
                saved.getDefaultTaxRate(), saved.getCurrencyCode());

        String currentUser = getCurrentUsername();
        auditLogService.log(AuditAction.SETTINGS_CHANGE, "BUSINESS_SETTINGS", saved.getId(),
                oldValues, newValues, currentUser, null);

        log.info("Business settings updated successfully by admin user: {}", currentUser);
        return mapToResponse(saved);
    }

    private BusinessSettingsDto.Response mapToResponse(BusinessSettings s) {
        String currencyDisplay = String.format("%s (%s)", s.getCurrencyCode(), s.getCurrencySymbol());
        return BusinessSettingsDto.Response.builder()
                .id(s.getId())
                .companyName(s.getCompanyName())
                .businessName(s.getCompanyName())
                .logoUrl(s.getLogoUrl())
                .businessLogo(s.getLogoUrl())
                .address(s.getAddress())
                .phone(s.getPhone())
                .email(s.getEmail())
                .currencyCode(s.getCurrencyCode())
                .currencySymbol(s.getCurrencySymbol())
                .currency(currencyDisplay)
                .taxEnabled(s.getTaxEnabled() != null ? s.getTaxEnabled() : true)
                .taxName(s.getTaxName() != null ? s.getTaxName() : "GST")
                .defaultTaxRate(s.getDefaultTaxRate())
                .taxIdentificationNumber(s.getTaxIdentificationNumber())
                .gstNumber(s.getTaxIdentificationNumber())
                .invoicePrefix(s.getInvoicePrefix())
                .purchasePrefix(s.getPurchasePrefix())
                .invoiceFooter(s.getInvoiceFooter())
                .thankYouMessage(s.getThankYouMessage())
                .termsAndConditions(s.getTermsAndConditions())
                .defaultPaymentMethod(s.getDefaultPaymentMethod() != null ? s.getDefaultPaymentMethod() : "CASH")
                .lowStockThreshold(s.getLowStockThreshold() != null ? s.getLowStockThreshold() : 10)
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
