package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.dto.BusinessSettingsDto;
import com.business.stock.dto.InvoiceDto;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.*;
import com.business.stock.repository.*;
import com.business.stock.service.BusinessSettingsService;
import com.business.stock.service.JasperInvoiceService;
import com.business.stock.service.PurchaseService;
import com.business.stock.service.SaleService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@SpringBootTest
class JasperInvoiceTests {

    @Autowired
    private JasperInvoiceService jasperInvoiceService;

    @Autowired
    private BusinessSettingsService businessSettingsService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private PurchaseService purchaseService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Test
    void testJasperSalesInvoicePdfGeneration() {
        // Setup master data
        Category cat = categoryRepository.save(Category.builder().name("Invoice Cat " + UUID.randomUUID()).build());
        Unit unit = unitRepository.save(Unit.builder().name("Pcs " + UUID.randomUUID()).shortName("p" + UUID.randomUUID().toString().substring(0, 5)).build());
        Product prod = productRepository.save(Product.builder()
                .sku("INV-SKU-" + UUID.randomUUID().toString().substring(0, 8))
                .name("Invoice Test Item")
                .category(cat)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("150.00"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(BigDecimal.TEN)
                .build());

        stockMovementRepository.save(StockMovement.builder()
                .product(prod)
                .movementType(com.business.stock.common.enums.StockMovementType.OPENING_STOCK)
                .quantity(new BigDecimal("10.000"))
                .previousStock(BigDecimal.ZERO)
                .newStock(new BigDecimal("10.000"))
                .referenceType("OPENING_STOCK")
                .referenceId(1L)
                .createdBy("test")
                .build());

        Customer customer = customerRepository.save(Customer.builder()
                .name("Acme Retailer")
                .phone("+91-" + UUID.randomUUID().toString().substring(0, 8))
                .email("acme@retail.com")
                .address("77 Market Square, North District")
                .gstNumber("29ABCDE1234F1Z5")
                .currentBalance(BigDecimal.ZERO)
                .build());

        SaleDto.Request request = SaleDto.Request.builder()
                .invoiceNumber("INV-JASPER-" + UUID.randomUUID().toString().substring(0, 8))
                .customerId(customer.getId())
                .saleDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.UPI)
                .paidAmount(new BigDecimal("177.00"))
                .items(List.of(
                        SaleDto.ItemRequest.builder()
                                .productId(prod.getId())
                                .quantity(new BigDecimal("1.000"))
                                .sellingPrice(new BigDecimal("150.00"))
                                .taxPercentage(new BigDecimal("18.00"))
                                .discount(BigDecimal.ZERO)
                                .build()
                ))
                .build();

        SaleDto.Response sale = saleService.createSale(request);
        Assertions.assertNotNull(sale);

        // 1. Verify JSON details
        InvoiceDto.FullDetails details = jasperInvoiceService.getSalesInvoiceDetails(sale.getId());
        Assertions.assertNotNull(details);
        Assertions.assertEquals("TAX INVOICE", details.getInvoiceTitle());
        Assertions.assertEquals("Acme Retailer", details.getPartyName());
        Assertions.assertEquals("29ABCDE1234F1Z5", details.getPartyGst());
        Assertions.assertEquals(1, details.getItems().size());
        Assertions.assertEquals(new BigDecimal("177.00"), details.getGrandTotal());

        // 2. Test JasperReports PDF Generation
        byte[] pdfBytes = jasperInvoiceService.generateSalesInvoicePdf(sale.getId());
        Assertions.assertNotNull(pdfBytes);
        Assertions.assertTrue(pdfBytes.length > 500, "PDF should contain valid bytes");

        // Verify PDF Magic Header (%PDF)
        String header = new String(pdfBytes, 0, 4);
        Assertions.assertEquals("%PDF", header);
    }

    @Test
    void testJasperPurchaseInvoicePdfGeneration() {
        Category cat = categoryRepository.save(Category.builder().name("Purch Cat " + UUID.randomUUID()).build());
        Unit unit = unitRepository.save(Unit.builder().name("Box " + UUID.randomUUID()).shortName("b" + UUID.randomUUID().toString().substring(0, 5)).build());
        Product prod = productRepository.save(Product.builder()
                .sku("PO-SKU-" + UUID.randomUUID().toString().substring(0, 8))
                .name("Wholesale Goods")
                .category(cat)
                .unit(unit)
                .purchasePrice(new BigDecimal("200.00"))
                .sellingPrice(new BigDecimal("250.00"))
                .taxPercentage(new BigDecimal("12.00"))
                .minimumStock(BigDecimal.TEN)
                .build());

        Supplier supplier = supplierRepository.save(Supplier.builder()
                .name("Global Logistics Corp")
                .companyName("Global Logistics Private Limited")
                .phone("+91-" + UUID.randomUUID().toString().substring(0, 8))
                .email("vendor@global.com")
                .address("500 Harbor Expressway, Port Terminal")
                .gstNumber("27AAACG1234D1Z2")
                .currentBalance(BigDecimal.ZERO)
                .build());

        PurchaseDto.Request request = PurchaseDto.Request.builder()
                .invoiceNumber("PO-JASPER-" + UUID.randomUUID().toString().substring(0, 8))
                .supplierId(supplier.getId())
                .purchaseDate(LocalDate.now())
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .paidAmount(new BigDecimal("224.00"))
                .items(List.of(
                        PurchaseDto.ItemRequest.builder()
                                .productId(prod.getId())
                                .quantity(new BigDecimal("1.000"))
                                .purchasePrice(new BigDecimal("200.00"))
                                .taxPercentage(new BigDecimal("12.00"))
                                .discount(BigDecimal.ZERO)
                                .build()
                ))
                .build();

        PurchaseDto.Response purchase = purchaseService.createPurchase(request);
        Assertions.assertNotNull(purchase);

        // 1. Verify JSON details
        InvoiceDto.FullDetails details = jasperInvoiceService.getPurchaseInvoiceDetails(purchase.getId());
        Assertions.assertNotNull(details);
        Assertions.assertEquals("PURCHASE INVOICE", details.getInvoiceTitle());
        Assertions.assertTrue(details.getPartyName().contains("Global Logistics"));

        // 2. Test JasperReports PDF Generation
        byte[] pdfBytes = jasperInvoiceService.generatePurchaseInvoicePdf(purchase.getId());
        Assertions.assertNotNull(pdfBytes);
        Assertions.assertTrue(pdfBytes.length > 500, "Purchase PDF should contain valid bytes");

        String header = new String(pdfBytes, 0, 4);
        Assertions.assertEquals("%PDF", header);
    }

    @Test
    void testBusinessSettingsControlInvoiceInformation() {
        // Update company name & GST in BusinessSettings
        String updatedCompanyName = "Apex Enterprise Apex Tech Ltd";
        String updatedGst = "33AAACA0000A1Z5";
        String customTerms = "All sales final. Warranty 12 months.";

        BusinessSettingsDto.Request updateReq = BusinessSettingsDto.Request.builder()
                .companyName(updatedCompanyName)
                .address("88 Silicon Tower, Bangalore, Karnataka")
                .phone("+91-8012345678")
                .email("billing@apexenterprise.com")
                .currencyCode("INR")
                .currencySymbol("₹")
                .defaultTaxRate(new BigDecimal("18.00"))
                .taxIdentificationNumber(updatedGst)
                .invoicePrefix("INV-")
                .purchasePrefix("PO-")
                .thankYouMessage("Thank you for choosing Apex Enterprise!")
                .termsAndConditions(customTerms)
                .build();

        BusinessSettingsDto.Response updated = businessSettingsService.updateSettings(updateReq);
        Assertions.assertEquals(updatedCompanyName, updated.getCompanyName());
        Assertions.assertEquals(updatedGst, updated.getTaxIdentificationNumber());

        // Verify that getSettings returns the updated company info
        BusinessSettingsDto.Response fetched = businessSettingsService.getSettings();
        Assertions.assertEquals(updatedCompanyName, fetched.getCompanyName());
        Assertions.assertEquals(updatedGst, fetched.getTaxIdentificationNumber());
        Assertions.assertEquals(customTerms, fetched.getTermsAndConditions());
    }
}
