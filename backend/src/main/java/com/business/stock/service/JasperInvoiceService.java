package com.business.stock.service;

import com.business.stock.dto.InvoiceDto;
import com.business.stock.entity.*;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import net.sf.jasperreports.engine.*;
import net.sf.jasperreports.engine.data.JRBeanCollectionDataSource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
public class JasperInvoiceService {

    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final PaymentRepository paymentRepository;
    private final BusinessSettingsService businessSettingsService;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd-MMM-yyyy");
    private JasperReport cachedJasperReport;

    public JasperInvoiceService(SaleRepository saleRepository,
                                PurchaseRepository purchaseRepository,
                                PaymentRepository paymentRepository,
                                BusinessSettingsService businessSettingsService) {
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.paymentRepository = paymentRepository;
        this.businessSettingsService = businessSettingsService;
    }

    /**
     * Compile or retrieve cached JasperReport template.
     */
    private synchronized JasperReport getJasperReport() {
        if (cachedJasperReport == null) {
            try (InputStream is = getClass().getResourceAsStream("/reports/invoice_template.jrxml")) {
                if (is == null) {
                    throw new IllegalStateException("Invoice template not found at /reports/invoice_template.jrxml");
                }
                cachedJasperReport = JasperCompileManager.compileReport(is);
                log.info("JasperReports template compiled and cached successfully");
            } catch (Exception e) {
                log.error("Error compiling JasperReports template: {}", e.getMessage(), e);
                throw new RuntimeException("Failed to compile JasperReports invoice template: " + e.getMessage(), e);
            }
        }
        return cachedJasperReport;
    }

    // ==========================================
    // 1. SALES INVOICE
    // ==========================================
    @Transactional(readOnly = true)
    public InvoiceDto.FullDetails getSalesInvoiceDetails(Long saleId) {
        Sale sale = saleRepository.findById(saleId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale", "id", saleId));

        BusinessSettings settings = businessSettingsService.getOrCreateSettingsEntity();

        // Calculate payments
        BigDecimal totalPaid = paymentRepository.calculateTotalPaidForReference("SALE", sale.getId());
        if (totalPaid == null) totalPaid = BigDecimal.ZERO;
        BigDecimal balance = sale.getGrandTotal().subtract(totalPaid);
        if (balance.compareTo(BigDecimal.ZERO) < 0) balance = BigDecimal.ZERO;

        // Payment method used
        List<Payment> payments = paymentRepository.findByReferenceTypeAndReferenceIdAndActiveTrue("SALE", sale.getId());
        String paymentMethod = payments.isEmpty() ? "CASH" : payments.get(payments.size() - 1).getPaymentMethod().name();

        Customer customer = sale.getCustomer();

        List<InvoiceDto.Item> items = sale.getItems().stream().map(si -> InvoiceDto.Item.builder()
                .productName(si.getProduct().getName())
                .sku(si.getProduct().getSku())
                .quantity(formatQuantity(si.getQuantity()))
                .rate(si.getSellingPrice().setScale(2, RoundingMode.HALF_UP))
                .discount(si.getDiscount().setScale(2, RoundingMode.HALF_UP))
                .tax(si.getTaxPercentage().setScale(2, RoundingMode.HALF_UP))
                .total(si.getTotal().setScale(2, RoundingMode.HALF_UP))
                .build()
        ).collect(Collectors.toList());

        return InvoiceDto.FullDetails.builder()
                .invoiceType("SALES")
                .invoiceTitle("TAX INVOICE")
                .invoiceNumber(sale.getInvoiceNumber())
                .invoiceDate(sale.getSaleDate())
                // Business settings
                .businessName(settings.getCompanyName())
                .businessLogo(settings.getLogoUrl())
                .businessAddress(settings.getAddress() != null ? settings.getAddress() : "-")
                .businessPhone(settings.getPhone() != null ? settings.getPhone() : "-")
                .businessEmail(settings.getEmail() != null ? settings.getEmail() : "-")
                .businessGst(settings.getTaxIdentificationNumber() != null ? settings.getTaxIdentificationNumber() : "-")
                .currencySymbol(settings.getCurrencySymbol())
                // Customer details
                .partyType("BILL TO (CUSTOMER)")
                .partyName(customer != null ? customer.getName() : "Walk-in Customer")
                .partyAddress(customer != null && customer.getAddress() != null ? customer.getAddress() : "-")
                .partyPhone(customer != null && customer.getPhone() != null ? customer.getPhone() : "-")
                .partyEmail(customer != null && customer.getEmail() != null ? customer.getEmail() : "-")
                .partyGst(customer != null && customer.getGstNumber() != null ? customer.getGstNumber() : "-")
                // Financials
                .subtotal(sale.getSubtotal().setScale(2, RoundingMode.HALF_UP))
                .discount(sale.getDiscount().setScale(2, RoundingMode.HALF_UP))
                .taxAmount(sale.getTaxAmount().setScale(2, RoundingMode.HALF_UP))
                .grandTotal(sale.getGrandTotal().setScale(2, RoundingMode.HALF_UP))
                .paymentMethod(paymentMethod)
                .paidAmount(totalPaid.setScale(2, RoundingMode.HALF_UP))
                .balance(balance.setScale(2, RoundingMode.HALF_UP))
                .paymentStatus(sale.getPaymentStatus().name())
                // Footer
                .invoiceFooter(settings.getInvoiceFooter())
                .thankYouMessage(settings.getThankYouMessage())
                .termsAndConditions(settings.getTermsAndConditions())
                .items(items)
                .build();
    }

    @Transactional(readOnly = true)
    public byte[] generateSalesInvoicePdf(Long saleId) {
        InvoiceDto.FullDetails details = getSalesInvoiceDetails(saleId);
        return renderJasperPdf(details);
    }

    // ==========================================
    // 2. PURCHASE INVOICE
    // ==========================================
    @Transactional(readOnly = true)
    public InvoiceDto.FullDetails getPurchaseInvoiceDetails(Long purchaseId) {
        Purchase purchase = purchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase", "id", purchaseId));

        BusinessSettings settings = businessSettingsService.getOrCreateSettingsEntity();

        // Calculate payments
        BigDecimal totalPaid = paymentRepository.calculateTotalPaidForReference("PURCHASE", purchase.getId());
        if (totalPaid == null) totalPaid = BigDecimal.ZERO;
        BigDecimal balance = purchase.getGrandTotal().subtract(totalPaid);
        if (balance.compareTo(BigDecimal.ZERO) < 0) balance = BigDecimal.ZERO;

        List<Payment> payments = paymentRepository.findByReferenceTypeAndReferenceIdAndActiveTrue("PURCHASE", purchase.getId());
        String paymentMethod = payments.isEmpty() ? "BANK_TRANSFER" : payments.get(payments.size() - 1).getPaymentMethod().name();

        Supplier supplier = purchase.getSupplier();

        List<InvoiceDto.Item> items = purchase.getItems().stream().map(pi -> InvoiceDto.Item.builder()
                .productName(pi.getProduct().getName())
                .sku(pi.getProduct().getSku())
                .quantity(formatQuantity(pi.getQuantity()))
                .rate(pi.getPurchasePrice().setScale(2, RoundingMode.HALF_UP))
                .discount(pi.getDiscount().setScale(2, RoundingMode.HALF_UP))
                .tax(pi.getTaxPercentage().setScale(2, RoundingMode.HALF_UP))
                .total(pi.getTotal().setScale(2, RoundingMode.HALF_UP))
                .build()
        ).collect(Collectors.toList());

        String supplierDisplayName = supplier != null ? (supplier.getName() + (supplier.getCompanyName() != null ? " (" + supplier.getCompanyName() + ")" : "")) : "-";

        return InvoiceDto.FullDetails.builder()
                .invoiceType("PURCHASE")
                .invoiceTitle("PURCHASE INVOICE")
                .invoiceNumber(purchase.getInvoiceNumber())
                .invoiceDate(purchase.getPurchaseDate())
                // Business settings
                .businessName(settings.getCompanyName())
                .businessLogo(settings.getLogoUrl())
                .businessAddress(settings.getAddress() != null ? settings.getAddress() : "-")
                .businessPhone(settings.getPhone() != null ? settings.getPhone() : "-")
                .businessEmail(settings.getEmail() != null ? settings.getEmail() : "-")
                .businessGst(settings.getTaxIdentificationNumber() != null ? settings.getTaxIdentificationNumber() : "-")
                .currencySymbol(settings.getCurrencySymbol())
                // Supplier details
                .partyType("VENDOR (SUPPLIER)")
                .partyName(supplierDisplayName)
                .partyAddress(supplier != null && supplier.getAddress() != null ? supplier.getAddress() : "-")
                .partyPhone(supplier != null && supplier.getPhone() != null ? supplier.getPhone() : "-")
                .partyEmail(supplier != null && supplier.getEmail() != null ? supplier.getEmail() : "-")
                .partyGst(supplier != null && supplier.getGstNumber() != null ? supplier.getGstNumber() : "-")
                // Financials
                .subtotal(purchase.getSubtotal().setScale(2, RoundingMode.HALF_UP))
                .discount(purchase.getDiscount().setScale(2, RoundingMode.HALF_UP))
                .taxAmount(purchase.getTaxAmount().setScale(2, RoundingMode.HALF_UP))
                .grandTotal(purchase.getGrandTotal().setScale(2, RoundingMode.HALF_UP))
                .paymentMethod(paymentMethod)
                .paidAmount(totalPaid.setScale(2, RoundingMode.HALF_UP))
                .balance(balance.setScale(2, RoundingMode.HALF_UP))
                .paymentStatus(purchase.getPaymentStatus().name())
                // Footer
                .invoiceFooter(settings.getInvoiceFooter())
                .thankYouMessage(settings.getThankYouMessage())
                .termsAndConditions(settings.getTermsAndConditions())
                .items(items)
                .build();
    }

    @Transactional(readOnly = true)
    public byte[] generatePurchaseInvoicePdf(Long purchaseId) {
        InvoiceDto.FullDetails details = getPurchaseInvoiceDetails(purchaseId);
        return renderJasperPdf(details);
    }

    // ==========================================
    // JASPERREPORTS RENDERING
    // ==========================================
    private byte[] renderJasperPdf(InvoiceDto.FullDetails details) {
        try {
            JasperReport jasperReport = getJasperReport();
            String symbol = details.getCurrencySymbol() != null ? details.getCurrencySymbol() : "₹";

            // Prepare Parameters Map
            Map<String, Object> params = new HashMap<>();
            params.put("businessName", details.getBusinessName());
            params.put("businessAddress", details.getBusinessAddress());
            params.put("businessPhone", details.getBusinessPhone());
            params.put("businessEmail", details.getBusinessEmail());
            params.put("businessGst", details.getBusinessGst());

            params.put("invoiceTitle", details.getInvoiceTitle());
            params.put("invoiceNumber", details.getInvoiceNumber());
            params.put("invoiceDate", details.getInvoiceDate() != null ? details.getInvoiceDate().format(DATE_FMT) : "-");

            params.put("partyType", details.getPartyType());
            params.put("partyName", details.getPartyName());
            params.put("partyAddress", details.getPartyAddress());
            params.put("partyPhone", details.getPartyPhone());
            params.put("partyEmail", details.getPartyEmail());
            params.put("partyGst", details.getPartyGst());

            params.put("subtotal", symbol + " " + details.getSubtotal().toPlainString());
            params.put("discount", symbol + " " + details.getDiscount().toPlainString());
            params.put("taxAmount", symbol + " " + details.getTaxAmount().toPlainString());
            params.put("grandTotal", symbol + " " + details.getGrandTotal().toPlainString());

            params.put("paymentMethod", details.getPaymentMethod());
            params.put("paidAmount", symbol + " " + details.getPaidAmount().toPlainString());
            params.put("balance", symbol + " " + details.getBalance().toPlainString());
            params.put("paymentStatus", details.getPaymentStatus());

            params.put("thankYouMessage", details.getThankYouMessage());
            params.put("termsAndConditions", details.getTermsAndConditions());

            // Prepare Item Beans Data Source
            List<InvoiceDto.ItemBean> itemBeans = details.getItems().stream().map(it -> InvoiceDto.ItemBean.builder()
                    .productName(it.getProductName())
                    .sku(it.getSku())
                    .quantity(it.getQuantity().toPlainString())
                    .rate(symbol + " " + it.getRate().toPlainString())
                    .discount(symbol + " " + it.getDiscount().toPlainString())
                    .tax(it.getTax().toPlainString() + "%")
                    .total(symbol + " " + it.getTotal().toPlainString())
                    .build()
            ).collect(Collectors.toList());

            JRBeanCollectionDataSource dataSource = new JRBeanCollectionDataSource(itemBeans);
            JasperPrint jasperPrint = JasperFillManager.fillReport(jasperReport, params, dataSource);

            return JasperExportManager.exportReportToPdf(jasperPrint);
        } catch (Exception e) {
            log.error("Failed to render JasperReports invoice PDF: {}", e.getMessage(), e);
            throw new RuntimeException("JasperReports PDF rendering failed: " + e.getMessage(), e);
        }
    }

    private BigDecimal formatQuantity(BigDecimal qty) {
        if (qty == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        int scale = Math.max(2, qty.stripTrailingZeros().scale());
        return qty.setScale(scale, RoundingMode.HALF_UP);
    }
}
