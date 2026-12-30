package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.SupplierDTO;
import com.business.stock.entity.Customer;
import com.business.stock.entity.Payment;
import com.business.stock.entity.Purchase;
import com.business.stock.entity.Sale;
import com.business.stock.entity.Supplier;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.*;
import com.business.stock.service.CustomerService;
import com.business.stock.service.SupplierService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

@SpringBootTest
@Transactional
class PartnerManagementTests {

    @Autowired
    private SupplierService supplierService;

    @Autowired
    private CustomerService customerService;

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private PurchaseRepository purchaseRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    private final String RUN_ID = String.valueOf(System.currentTimeMillis() % 100000);

    // ==========================================
    // SUPPLIER TESTS
    // ==========================================
    @Test
    void shouldCreateAndRetrieveSupplier() {
        String phone = "+91-987" + RUN_ID;
        String gst = "33AAAAA" + (RUN_ID.length() > 4 ? RUN_ID.substring(0, 4) : RUN_ID) + "1Z5";

        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Global Supplies Ltd " + RUN_ID)
                .companyName("Global Tech Distribution")
                .phone(phone)
                .email("vendor_" + RUN_ID + "@globalsupplies.com")
                .city("Chennai")
                .state("Tamil Nadu")
                .pincode("600001")
                .gstNumber(gst)
                .openingBalance(new BigDecimal("5000.00"))
                .active(true)
                .build();

        SupplierDTO.Response created = supplierService.createSupplier(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(new BigDecimal("5000.00"), created.getOpeningBalance());
        Assertions.assertEquals(new BigDecimal("5000.00"), created.getCurrentBalance());

        SupplierDTO.Response retrieved = supplierService.getSupplierById(created.getId());
        Assertions.assertEquals("Chennai", retrieved.getCity());
        Assertions.assertEquals(gst, retrieved.getGstNumber());
    }

    @Test
    void shouldRejectDuplicateSupplierPhoneOrGst() {
        String phone = "+91-912" + RUN_ID;
        String gst = "33BBBBB" + (RUN_ID.length() > 4 ? RUN_ID.substring(0, 4) : RUN_ID) + "1Z5";

        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Supplier Dup Test")
                .phone(phone)
                .gstNumber(gst)
                .build();
        supplierService.createSupplier(request);

        // Duplicate Phone
        Assertions.assertThrows(DuplicateResourceException.class, () ->
                supplierService.createSupplier(SupplierDTO.CreateRequest.builder()
                        .name("Another Supplier")
                        .phone(phone)
                        .build()));
    }

    @Test
    void shouldCalculateAccurateOutstandingSupplierBalance() {
        String phone = "+91-944" + RUN_ID;
        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Balance Test Supplier " + RUN_ID)
                .phone(phone)
                .openingBalance(new BigDecimal("1000.00"))
                .build();
        SupplierDTO.Response created = supplierService.createSupplier(request);
        Supplier supplier = supplierRepository.findById(created.getId()).orElseThrow();

        // 1. Create a Purchase of 2500.00
        Purchase purchase = Purchase.builder()
                .invoiceNumber("PO-TEST-" + RUN_ID)
                .supplier(supplier)
                .purchaseDate(LocalDate.now())
                .subtotal(new BigDecimal("2500.00"))
                .grandTotal(new BigDecimal("2500.00"))
                .paymentStatus(PaymentStatus.PARTIAL)
                .status(PurchaseStatus.RECEIVED)
                .build();
        Purchase savedPurchase = purchaseRepository.save(purchase);

        // 2. Record a partial Payment of 1500.00
        Payment payment = Payment.builder()
                .paymentNumber("PAY-TEST-" + RUN_ID)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("1500.00"))
                .paymentDate(LocalDate.now())
                .referenceType("PURCHASE")
                .referenceId(savedPurchase.getId())
                .build();
        paymentRepository.save(payment);

        // Financial Ledger Formula:
        // Outstanding Balance = Opening Balance (1000) + Total Purchases (2500) - Total Paid (1500) = 2000.00
        SupplierDTO.Response supplierSummary = supplierService.getSupplierById(supplier.getId());
        Assertions.assertEquals(new BigDecimal("2000.00"), supplierSummary.getCurrentBalance());
        Assertions.assertEquals(new BigDecimal("2500.00"), supplierSummary.getTotalPurchases());
        Assertions.assertEquals(new BigDecimal("1500.00"), supplierSummary.getTotalPaid());
    }

    // ==========================================
    // CUSTOMER TESTS
    // ==========================================
    @Test
    void shouldCreateAndRetrieveCustomer() {
        String phone = "+91-888" + RUN_ID;
        CustomerDTO.CreateRequest request = CustomerDTO.CreateRequest.builder()
                .name("Retail Customer " + RUN_ID)
                .phone(phone)
                .email("cust_" + RUN_ID + "@gmail.com")
                .city("Coimbatore")
                .state("Tamil Nadu")
                .pincode("641001")
                .creditLimit(new BigDecimal("25000.00"))
                .openingBalance(new BigDecimal("200.00"))
                .active(true)
                .build();

        CustomerDTO.Response created = customerService.createCustomer(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(new BigDecimal("200.00"), created.getOpeningBalance());
        Assertions.assertEquals(new BigDecimal("200.00"), created.getCurrentBalance());

        CustomerDTO.Response retrieved = customerService.getCustomerById(created.getId());
        Assertions.assertEquals("Coimbatore", retrieved.getCity());
    }

    @Test
    void shouldCalculateAccurateOutstandingCustomerBalance() {
        String phone = "+91-811" + RUN_ID;
        CustomerDTO.CreateRequest request = CustomerDTO.CreateRequest.builder()
                .name("Receivable Test Customer " + RUN_ID)
                .phone(phone)
                .openingBalance(new BigDecimal("500.00"))
                .creditLimit(new BigDecimal("50000.00"))
                .build();
        CustomerDTO.Response created = customerService.createCustomer(request);
        Customer customer = customerRepository.findById(created.getId()).orElseThrow();

        // 1. Create a Sale of 4000.00
        Sale sale = Sale.builder()
                .invoiceNumber("INV-TEST-" + RUN_ID)
                .customer(customer)
                .saleDate(LocalDate.now())
                .subtotal(new BigDecimal("4000.00"))
                .grandTotal(new BigDecimal("4000.00"))
                .paymentStatus(PaymentStatus.PARTIAL)
                .status(SaleStatus.COMPLETED)
                .build();
        Sale savedSale = saleRepository.save(sale);

        // 2. Record a customer Payment of 2500.00
        Payment payment = Payment.builder()
                .paymentNumber("PAY-CUST-" + RUN_ID)
                .paymentMethod(PaymentMethod.UPI)
                .amount(new BigDecimal("2500.00"))
                .paymentDate(LocalDate.now())
                .referenceType("SALE")
                .referenceId(savedSale.getId())
                .build();
        paymentRepository.save(payment);

        // Financial Ledger Formula:
        // Outstanding Balance = Opening Balance (500) + Total Invoiced (4000) - Total Paid (2500) = 2000.00
        CustomerDTO.Response customerSummary = customerService.getCustomerById(customer.getId());
        Assertions.assertEquals(new BigDecimal("2000.00"), customerSummary.getCurrentBalance());
        Assertions.assertEquals(new BigDecimal("4000.00"), customerSummary.getTotalSales());
        Assertions.assertEquals(new BigDecimal("2500.00"), customerSummary.getTotalPaid());
    }

    @Test
    void shouldSearchCustomersWithPagination() {
        Page<CustomerDTO.Response> page = customerService.getCustomers("Retail", null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void shouldDeleteCustomerWithoutTransactions() {
        String phone = "+91-770" + RUN_ID;
        CustomerDTO.CreateRequest request = CustomerDTO.CreateRequest.builder()
                .name("Delete Target Customer " + RUN_ID)
                .phone(phone)
                .build();
        CustomerDTO.Response created = customerService.createCustomer(request);
        Long customerId = created.getId();

        Assertions.assertTrue(customerRepository.existsById(customerId));

        customerService.deleteCustomer(customerId, false);

        Assertions.assertFalse(customerRepository.existsById(customerId));
    }

    @Test
    void shouldRejectDeletingCustomerWithTransactionsWithoutForce() {
        String phone = "+91-771" + RUN_ID;
        CustomerDTO.CreateRequest request = CustomerDTO.CreateRequest.builder()
                .name("Delete With Sales " + RUN_ID)
                .phone(phone)
                .build();
        CustomerDTO.Response created = customerService.createCustomer(request);
        Customer customer = customerRepository.findById(created.getId()).orElseThrow();

        Sale sale = Sale.builder()
                .invoiceNumber("INV-DEL-" + RUN_ID)
                .customer(customer)
                .saleDate(LocalDate.now())
                .subtotal(new BigDecimal("1000.00"))
                .grandTotal(new BigDecimal("1000.00"))
                .paymentStatus(PaymentStatus.PENDING)
                .status(SaleStatus.COMPLETED)
                .build();
        saleRepository.save(sale);

        Assertions.assertThrows(com.business.stock.exception.BusinessRuleException.class, () ->
                customerService.deleteCustomer(customer.getId(), false)
        );
    }

    @Test
    void shouldForceDeleteCustomerWithTransactions() {
        String phone = "+91-772" + RUN_ID;
        CustomerDTO.CreateRequest request = CustomerDTO.CreateRequest.builder()
                .name("Force Delete Customer " + RUN_ID)
                .phone(phone)
                .build();
        CustomerDTO.Response created = customerService.createCustomer(request);
        Customer customer = customerRepository.findById(created.getId()).orElseThrow();

        Sale sale = Sale.builder()
                .invoiceNumber("INV-FORCE-" + RUN_ID)
                .customer(customer)
                .saleDate(LocalDate.now())
                .subtotal(new BigDecimal("1500.00"))
                .grandTotal(new BigDecimal("1500.00"))
                .paymentStatus(PaymentStatus.PAID)
                .status(SaleStatus.COMPLETED)
                .build();
        Sale savedSale = saleRepository.save(sale);

        Payment payment = Payment.builder()
                .paymentNumber("PAY-FORCE-" + RUN_ID)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1500.00"))
                .paymentDate(LocalDate.now())
                .referenceType("SALE")
                .referenceId(savedSale.getId())
                .build();
        paymentRepository.save(payment);

        Assertions.assertTrue(customerRepository.existsById(customer.getId()));

        customerService.deleteCustomer(customer.getId(), true);

        Assertions.assertFalse(customerRepository.existsById(customer.getId()));
        Assertions.assertFalse(saleRepository.existsById(savedSale.getId()));
    }

    @Test
    void shouldDeleteSupplierWithoutTransactions() {
        String phone = "+91-660" + RUN_ID;
        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Delete Target Supplier " + RUN_ID)
                .phone(phone)
                .build();
        SupplierDTO.Response created = supplierService.createSupplier(request);
        Long supplierId = created.getId();

        Assertions.assertTrue(supplierRepository.existsById(supplierId));

        supplierService.deleteSupplier(supplierId, false);

        Assertions.assertFalse(supplierRepository.existsById(supplierId));
    }

    @Test
    void shouldRejectDeletingSupplierWithTransactionsWithoutForce() {
        String phone = "+91-661" + RUN_ID;
        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Delete With Purchases " + RUN_ID)
                .phone(phone)
                .build();
        SupplierDTO.Response created = supplierService.createSupplier(request);
        Supplier supplier = supplierRepository.findById(created.getId()).orElseThrow();

        Purchase purchase = Purchase.builder()
                .invoiceNumber("PUR-DEL-" + RUN_ID)
                .supplier(supplier)
                .purchaseDate(LocalDate.now())
                .subtotal(new BigDecimal("1000.00"))
                .grandTotal(new BigDecimal("1000.00"))
                .paymentStatus(PaymentStatus.PENDING)
                .status(PurchaseStatus.RECEIVED)
                .build();
        purchaseRepository.save(purchase);

        Assertions.assertThrows(com.business.stock.exception.BusinessRuleException.class, () ->
                supplierService.deleteSupplier(supplier.getId(), false)
        );
    }

    @Test
    void shouldForceDeleteSupplierWithTransactions() {
        String phone = "+91-662" + RUN_ID;
        SupplierDTO.CreateRequest request = SupplierDTO.CreateRequest.builder()
                .name("Force Delete Supplier " + RUN_ID)
                .phone(phone)
                .build();
        SupplierDTO.Response created = supplierService.createSupplier(request);
        Supplier supplier = supplierRepository.findById(created.getId()).orElseThrow();

        Purchase purchase = Purchase.builder()
                .invoiceNumber("PUR-FORCE-" + RUN_ID)
                .supplier(supplier)
                .purchaseDate(LocalDate.now())
                .subtotal(new BigDecimal("1500.00"))
                .grandTotal(new BigDecimal("1500.00"))
                .paymentStatus(PaymentStatus.PAID)
                .status(PurchaseStatus.RECEIVED)
                .build();
        Purchase savedPurchase = purchaseRepository.save(purchase);

        Payment payment = Payment.builder()
                .paymentNumber("PAY-SUP-FORCE-" + RUN_ID)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("1500.00"))
                .paymentDate(LocalDate.now())
                .referenceType("PURCHASE")
                .referenceId(savedPurchase.getId())
                .build();
        paymentRepository.save(payment);

        Assertions.assertTrue(supplierRepository.existsById(supplier.getId()));

        supplierService.deleteSupplier(supplier.getId(), true);

        Assertions.assertFalse(supplierRepository.existsById(supplier.getId()));
        Assertions.assertFalse(purchaseRepository.existsById(savedPurchase.getId()));
    }
}
