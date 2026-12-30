package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.BusinessSettingsDto;
import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.InvoiceDto;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Product;
import com.business.stock.entity.StockMovement;
import com.business.stock.entity.Unit;
import com.business.stock.repository.*;
import com.business.stock.service.BusinessSettingsService;
import com.business.stock.service.CustomerService;
import com.business.stock.service.JasperInvoiceService;
import com.business.stock.service.SaleService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class BusinessSettingsTests {

    @Autowired
    private BusinessSettingsService businessSettingsService;

    @Autowired
    private JasperInvoiceService jasperInvoiceService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @Test
    @DisplayName("Should retrieve default business settings")
    @WithMockUser(username = "staff_user", roles = {"STAFF"})
    void testGetDefaultBusinessSettings() {
        BusinessSettingsDto.Response settings = businessSettingsService.getSettings();

        assertNotNull(settings);
        assertNotNull(settings.getCompanyName());
        assertNotNull(settings.getCurrencyCode());
        assertNotNull(settings.getCurrencySymbol());
        assertNotNull(settings.getDefaultTaxRate());
        assertEquals("CASH", settings.getDefaultPaymentMethod());
        assertEquals(10, settings.getLowStockThreshold());
    }

    @Test
    @DisplayName("Should update all business settings successfully as ADMIN")
    @WithMockUser(username = "admin_user", roles = {"ADMIN"})
    void testUpdateAllBusinessSettingsAsAdmin() {
        BusinessSettingsDto.Request request = BusinessSettingsDto.Request.builder()
                .companyName("Apex Retail Corporation")
                .logoUrl("https://example.com/assets/logo.png")
                .address("99 Innovation Way, Cyber City, Bangalore")
                .phone("+91-9988776655")
                .email("finance@apexcorp.com")
                .currencyCode("USD")
                .currencySymbol("$")
                .taxEnabled(true)
                .taxName("VAT")
                .defaultTaxRate(new BigDecimal("12.50"))
                .taxIdentificationNumber("GSTIN-APEX-998877")
                .invoicePrefix("APX-INV-")
                .purchasePrefix("APX-PO-")
                .invoiceFooter("Apex Retail Corp - All rights reserved. E&OE.")
                .thankYouMessage("Thank you for shopping at Apex Retail!")
                .termsAndConditions("Standard 30-day warranty applies.")
                .defaultPaymentMethod("UPI")
                .lowStockThreshold(15)
                .build();

        BusinessSettingsDto.Response updated = businessSettingsService.updateSettings(request);

        assertNotNull(updated);
        assertEquals("Apex Retail Corporation", updated.getCompanyName());
        assertEquals("Apex Retail Corporation", updated.getBusinessName());
        assertEquals("https://example.com/assets/logo.png", updated.getLogoUrl());
        assertEquals("https://example.com/assets/logo.png", updated.getBusinessLogo());
        assertEquals("99 Innovation Way, Cyber City, Bangalore", updated.getAddress());
        assertEquals("+91-9988776655", updated.getPhone());
        assertEquals("finance@apexcorp.com", updated.getEmail());
        assertEquals("USD", updated.getCurrencyCode());
        assertEquals("$", updated.getCurrencySymbol());
        assertEquals("VAT", updated.getTaxName());
        assertTrue(updated.getTaxEnabled());
        assertEquals(new BigDecimal("12.50"), updated.getDefaultTaxRate());
        assertEquals("GSTIN-APEX-998877", updated.getTaxIdentificationNumber());
        assertEquals("GSTIN-APEX-998877", updated.getGstNumber());
        assertEquals("APX-INV-", updated.getInvoicePrefix());
        assertEquals("APX-PO-", updated.getPurchasePrefix());
        assertEquals("Apex Retail Corp - All rights reserved. E&OE.", updated.getInvoiceFooter());
        assertEquals("Thank you for shopping at Apex Retail!", updated.getThankYouMessage());
        assertEquals("UPI", updated.getDefaultPaymentMethod());
        assertEquals(15, updated.getLowStockThreshold());
    }

    @Test
    @DisplayName("Invoices must read business settings dynamically rather than hardcoding")
    @WithMockUser(username = "admin_user", roles = {"ADMIN"})
    void testInvoicesReadBusinessSettingsDynamically() {
        // 1. Configure custom settings
        String uniqueCompanyName = "Dynamic Enterprises Ltd " + UUID.randomUUID().toString().substring(0, 6);
        String uniqueGst = "GSTIN-" + UUID.randomUUID().toString().substring(0, 8);
        String customFooter = "Official Stamp - Powered by Dynamic Enterprises";

        businessSettingsService.updateSettings(BusinessSettingsDto.Request.builder()
                .companyName(uniqueCompanyName)
                .address("42 Dynamic Blvd, Tech Park")
                .phone("+91-8888899999")
                .email("billing@dynamic.org")
                .currencyCode("EUR")
                .currencySymbol("€")
                .taxIdentificationNumber(uniqueGst)
                .invoiceFooter(customFooter)
                .thankYouMessage("We appreciate your patronage!")
                .termsAndConditions("Terms and conditions for dynamic enterprise.")
                .build());

        // 2. Create customer, product, opening stock, and sale
        String phone = "+91-" + System.currentTimeMillis() % 100000000;
        com.business.stock.entity.Customer customer = customerRepository.save(com.business.stock.entity.Customer.builder()
                .name("Alice Wonder")
                .phone(phone)
                .email("alice@example.com")
                .address("10 Maple Street")
                .currentBalance(BigDecimal.ZERO)
                .build());

        Category cat = categoryRepository.save(Category.builder().name("General-" + UUID.randomUUID()).build());
        Brand brand = brandRepository.save(Brand.builder().name("Brand-" + UUID.randomUUID()).build());
        Unit unit = unitRepository.save(Unit.builder().name("Piece-" + UUID.randomUUID()).shortName("pc-" + UUID.randomUUID().toString().substring(0, 5)).build());

        Product product = productRepository.save(Product.builder()
                .name("Keyboard Dynamic")
                .sku("KEY-" + UUID.randomUUID().toString().substring(0, 8))
                .category(cat)
                .brand(brand)
                .unit(unit)
                .purchasePrice(new BigDecimal("100.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .taxPercentage(new BigDecimal("10.00"))
                .minimumStock(BigDecimal.TEN)
                .active(true)
                .build());

        // Opening stock
        stockMovementRepository.save(StockMovement.builder()
                .product(product)
                .quantity(new BigDecimal("50.000"))
                .previousStock(BigDecimal.ZERO)
                .newStock(new BigDecimal("50.000"))
                .movementType(StockMovementType.OPENING_STOCK)
                .referenceType("OPENING_STOCK")
                .referenceId(1L)
                .remarks("Initial Stock")
                .createdBy("admin_user")
                .build());

        SaleDto.ItemRequest itemReq = SaleDto.ItemRequest.builder()
                .productId(product.getId())
                .quantity(new BigDecimal("2.00"))
                .sellingPrice(new BigDecimal("200.00"))
                .discount(BigDecimal.ZERO)
                .taxPercentage(new BigDecimal("10.00"))
                .build();

        SaleDto.Request saleReq = SaleDto.Request.builder()
                .invoiceNumber("DYN-" + UUID.randomUUID().toString().substring(0, 8))
                .customerId(customer.getId())
                .saleDate(LocalDate.now())
                .items(List.of(itemReq))
                .paymentStatus(PaymentStatus.PAID)
                .paymentMethod(PaymentMethod.CASH)
                .paidAmount(new BigDecimal("440.00"))
                .build();

        SaleDto.Response createdSale = saleService.createSale(saleReq);

        // 3. Inspect invoice details
        InvoiceDto.FullDetails invoice = jasperInvoiceService.getSalesInvoiceDetails(createdSale.getId());

        // Verify invoice was populated from business settings and not hardcoded!
        assertEquals(uniqueCompanyName, invoice.getBusinessName());
        assertEquals("42 Dynamic Blvd, Tech Park", invoice.getBusinessAddress());
        assertEquals("+91-8888899999", invoice.getBusinessPhone());
        assertEquals("billing@dynamic.org", invoice.getBusinessEmail());
        assertEquals(uniqueGst, invoice.getBusinessGst());
        assertEquals("€", invoice.getCurrencySymbol());
        assertEquals(customFooter, invoice.getInvoiceFooter());
        assertEquals("We appreciate your patronage!", invoice.getThankYouMessage());
    }
}
