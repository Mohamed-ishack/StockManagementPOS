package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.SaleDto;
import com.business.stock.entity.Customer;
import com.business.stock.entity.Sale;
import com.business.stock.entity.SalesReturn;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.PartnerMapper;
import com.business.stock.repository.CustomerRepository;
import com.business.stock.repository.PaymentRepository;
import com.business.stock.repository.SaleRepository;
import com.business.stock.repository.SalesReturnRepository;
import com.business.stock.repository.StockMovementRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final SalesReturnRepository salesReturnRepository;
    private final PaymentRepository paymentRepository;
    private final StockMovementRepository stockMovementRepository;
    private final PartnerMapper mapper;
    private final AuditLogService auditLogService;

    public CustomerService(CustomerRepository customerRepository,
                           SaleRepository saleRepository,
                           SalesReturnRepository salesReturnRepository,
                           PaymentRepository paymentRepository,
                           StockMovementRepository stockMovementRepository,
                           PartnerMapper mapper,
                           AuditLogService auditLogService) {
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.salesReturnRepository = salesReturnRepository;
        this.paymentRepository = paymentRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.mapper = mapper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public CustomerDTO.Response createCustomer(CustomerDTO.CreateRequest request) {
        log.info("Creating customer with phone: {}", request.getPhone());
        if (customerRepository.existsByPhone(request.getPhone().trim())) {
            throw new DuplicateResourceException("Customer", "phone", request.getPhone());
        }
        if (request.getGstNumber() != null && !request.getGstNumber().isBlank()) {
            if (customerRepository.existsByGstNumber(request.getGstNumber().trim())) {
                throw new DuplicateResourceException("Customer", "gstNumber", request.getGstNumber());
            }
        }

        Customer customer = mapper.toCustomerEntity(request);
        Customer saved = customerRepository.save(customer);

        auditLogService.log(AuditAction.CREATE, "CUSTOMER", saved.getId(), null,
                String.format("Customer created: %s, Phone: %s", saved.getName(), saved.getPhone()));

        return mapper.toCustomerResponse(saved, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, saved.getOpeningBalance(), 0L);
    }

    @Transactional
    public CustomerDTO.Response updateCustomer(Long id, CustomerDTO.UpdateRequest request) {
        log.info("Updating customer id: {}", id);
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));

        if (!customer.getPhone().equalsIgnoreCase(request.getPhone().trim())) {
            if (customerRepository.existsByPhone(request.getPhone().trim())) {
                throw new DuplicateResourceException("Customer", "phone", request.getPhone());
            }
        }

        if (request.getGstNumber() != null && !request.getGstNumber().isBlank()) {
            if (customer.getGstNumber() == null || !customer.getGstNumber().equalsIgnoreCase(request.getGstNumber().trim())) {
                if (customerRepository.existsByGstNumber(request.getGstNumber().trim())) {
                    throw new DuplicateResourceException("Customer", "gstNumber", request.getGstNumber());
                }
            }
        }

        String oldVal = customer.getName() + " (" + customer.getPhone() + ")";
        mapper.updateCustomerEntity(customer, request);
        Customer updated = customerRepository.save(customer);
        String newVal = updated.getName() + " (" + updated.getPhone() + ")";

        auditLogService.log(AuditAction.UPDATE, "CUSTOMER", updated.getId(), oldVal, newVal);

        return buildCustomerResponse(updated);
    }

    @Transactional(readOnly = true)
    public CustomerDTO.Response getCustomerById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));
        return buildCustomerResponse(customer);
    }

    @Transactional(readOnly = true)
    public Page<CustomerDTO.Response> getCustomers(String search, Boolean active, Pageable pageable) {
        Page<Customer> page = customerRepository.searchCustomers(search, active, pageable);
        return page.map(this::buildCustomerResponse);
    }

    @Transactional(readOnly = true)
    public Page<SaleDto.Response> getSalesHistory(Long customerId, Pageable pageable) {
        if (!customerRepository.existsById(customerId)) {
            throw new ResourceNotFoundException("Customer", "id", customerId);
        }
        Page<Sale> sales = saleRepository.findByCustomerId(customerId, pageable);
        return sales.map(this::toSaleResponse);
    }

    @Transactional
    public CustomerDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for customer id: {}", active, id);
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));

        customer.setActive(active);
        Customer saved = customerRepository.save(customer);
        auditLogService.log(AuditAction.UPDATE, "CUSTOMER", saved.getId(), "active=" + !active, "active=" + active);
        return buildCustomerResponse(saved);
    }

    @Transactional
    public void deleteCustomer(Long id, boolean force) {
        log.info("Request to permanently delete customer id: {}, force: {}", id, force);

        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));

        if ("0000000000".equals(customer.getPhone()) || "Walk-in Customer".equalsIgnoreCase(customer.getName())) {
            throw new BusinessRuleException("The default Walk-in Customer cannot be deleted as it is required for POS operations.");
        }

        long saleCount = customerRepository.countSalesByCustomerId(id);
        long returnCount = customerRepository.countReturnsByCustomerId(id);
        long paymentCount = customerRepository.countPaymentsByCustomerId(id);
        long totalTransactions = saleCount + returnCount + paymentCount;

        if (totalTransactions > 0 && !force) {
            String details = String.format("%d sale(s), %d sales return(s), %d payment transaction(s)", saleCount, returnCount, paymentCount);
            throw new BusinessRuleException(String.format(
                    "Customer '%s' has transaction history (%s). Confirm force deletion to permanently delete this customer and all associated transaction records, or deactivate the account instead.",
                    customer.getName(), details
            ));
        }

        if (totalTransactions > 0) {
            // 1. Delete associated sales returns and their stock movements
            List<SalesReturn> returns = salesReturnRepository.findByCustomerId(id);
            List<Long> returnIds = returns.stream().map(SalesReturn::getId).toList();
            if (!returnIds.isEmpty()) {
                log.info("Deleting stock movements for {} sales returns of customer id {}", returnIds.size(), id);
                stockMovementRepository.deleteMovementsForReturnIds(returnIds);
                log.info("Deleting {} sales returns for customer id {}", returns.size(), id);
                salesReturnRepository.deleteAll(returns);
                salesReturnRepository.flush();
            }

            // 2. Delete sales, payments, and stock movements
            List<Sale> sales = saleRepository.findByCustomerId(id);
            List<Long> saleIds = sales.stream().map(Sale::getId).toList();
            if (!saleIds.isEmpty()) {
                log.info("Deleting payments for {} sales of customer id {}", saleIds.size(), id);
                paymentRepository.deleteSalePayments(saleIds);

                List<SalesReturn> orphanedReturns = salesReturnRepository.findBySaleIdIn(saleIds);
                if (!orphanedReturns.isEmpty()) {
                    List<Long> orphanedReturnIds = orphanedReturns.stream().map(SalesReturn::getId).toList();
                    stockMovementRepository.deleteMovementsForReturnIds(orphanedReturnIds);
                    salesReturnRepository.deleteAll(orphanedReturns);
                    salesReturnRepository.flush();
                }

                log.info("Deleting stock movements for {} sales of customer id {}", saleIds.size(), id);
                stockMovementRepository.deleteMovementsForSaleIds(saleIds);

                log.info("Deleting {} sales for customer id {}", sales.size(), id);
                saleRepository.deleteAll(sales);
                saleRepository.flush();
            }

            // 3. Delete direct customer balance payments
            log.info("Deleting customer balance payments for customer id {}", id);
            paymentRepository.deleteCustomerBalancePayments(id);
            paymentRepository.flush();
        }

        log.info("Permanently deleting customer id: {}", id);
        customerRepository.delete(customer);
        customerRepository.flush();

        auditLogService.log(AuditAction.DELETE, "CUSTOMER", customer.getId(), customer.getName(),
                totalTransactions > 0 ? "Customer and all associated records permanently force deleted" : "Customer permanently deleted");
    }

    @Transactional
    public CustomerDTO.Response deactivateOrDeleteCustomer(Long id) {
        log.info("Request to delete or deactivate customer id: {}", id);
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));

        long saleCount = customerRepository.countSalesByCustomerId(id);

        if (saleCount > 0) {
            log.info("Customer id {} has historical sales ({}). Soft deactivating.", id, saleCount);
            customer.setActive(false);
            Customer saved = customerRepository.save(customer);
            auditLogService.log(AuditAction.DELETE, "CUSTOMER", saved.getId(), "active=true", "active=false (soft deleted)");
            return buildCustomerResponse(saved);
        } else {
            log.info("Customer id {} has no sales history. Deleting permanently.", id);
            deleteCustomer(id, false);
            return mapper.toCustomerResponse(customer, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, 0L);
        }
    }

    public CustomerDTO.Response buildCustomerResponse(Customer customer) {
        Long id = customer.getId();
        BigDecimal totalSales = customerRepository.calculateTotalSales(id);
        BigDecimal totalPaid = customerRepository.calculateTotalPayments(id);
        BigDecimal totalReturns = customerRepository.calculateTotalReturns(id);
        long saleCount = customerRepository.countSalesByCustomerId(id);

        // Financial Ledger Strategy:
        // Outstanding Balance = Opening Balance + Total Invoiced Sales - Total Customer Payments - Total Sales Returns
        BigDecimal currentBalance = customer.getOpeningBalance()
                .add(totalSales)
                .subtract(totalPaid)
                .subtract(totalReturns);

        return mapper.toCustomerResponse(customer, totalSales, totalPaid, totalReturns, currentBalance, saleCount);
    }

    private SaleDto.Response toSaleResponse(Sale s) {
        List<SaleDto.ItemResponse> items = s.getItems().stream().map(item ->
                SaleDto.ItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .sellingPrice(item.getSellingPrice())
                        .taxPercentage(item.getTaxPercentage())
                        .discount(item.getDiscount())
                        .total(item.getTotal())
                        .build()
        ).toList();

        return SaleDto.Response.builder()
                .id(s.getId())
                .invoiceNumber(s.getInvoiceNumber())
                .customerId(s.getCustomer().getId())
                .customerName(s.getCustomer().getName())
                .saleDate(s.getSaleDate())
                .subtotal(s.getSubtotal())
                .discount(s.getDiscount())
                .taxAmount(s.getTaxAmount())
                .grandTotal(s.getGrandTotal())
                .paymentStatus(s.getPaymentStatus())
                .status(s.getStatus())
                .items(items)
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}
