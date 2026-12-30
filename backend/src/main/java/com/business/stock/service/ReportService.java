package com.business.stock.service;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.ReportDto;
import com.business.stock.entity.*;
import com.business.stock.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
public class ReportService {

    private final SaleItemRepository saleItemRepository;
    private final PurchaseRepository purchaseRepository;
    private final PurchaseItemRepository purchaseItemRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ExpenseRepository expenseRepository;
    private final SaleRepository saleRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final PaymentRepository paymentRepository;
    private final ReportExportService reportExportService;

    // ==========================================
    // 0. SUMMARY METRICS FOR REPORT DASHBOARD
    // ==========================================
    public ReportService(SaleItemRepository saleItemRepository,
                         PurchaseRepository purchaseRepository,
                         PurchaseItemRepository purchaseItemRepository,
                         ProductRepository productRepository,
                         StockMovementRepository stockMovementRepository,
                         ExpenseRepository expenseRepository,
                         SaleRepository saleRepository,
                         CustomerRepository customerRepository,
                         SupplierRepository supplierRepository,
                         PaymentRepository paymentRepository,
                         ReportExportService reportExportService) {
        this.saleItemRepository = saleItemRepository;
        this.purchaseRepository = purchaseRepository;
        this.purchaseItemRepository = purchaseItemRepository;
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.expenseRepository = expenseRepository;
        this.saleRepository = saleRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.paymentRepository = paymentRepository;
        this.reportExportService = reportExportService;
    }

    @Transactional(readOnly = true)
    public ReportDto.SummaryMetrics getReportSummary(ReportDto.FilterRequest filter) {
        LocalDate start = filter != null ? filter.getStartDate() : null;
        LocalDate end = filter != null ? filter.getEndDate() : null;

        // 1. Sales Summary
        BigDecimal totalSales = BigDecimal.ZERO;
        long totalInvoices = 0;
        List<Object[]> salesTotals = saleRepository.calculateSalesSummaryTotals(start, end);
        if (!salesTotals.isEmpty() && salesTotals.get(0) != null) {
            Object[] row = salesTotals.get(0);
            totalSales = row[0] != null ? (BigDecimal) row[0] : BigDecimal.ZERO;
            totalInvoices = row[1] != null ? ((Number) row[1]).longValue() : 0;
        }

        // 2. Purchases Summary
        BigDecimal totalPurchases = BigDecimal.ZERO;
        List<Object[]> purchTotals = purchaseRepository.calculatePurchaseSummaryTotals(start, end);
        if (!purchTotals.isEmpty() && purchTotals.get(0) != null) {
            Object[] row = purchTotals.get(0);
            totalPurchases = row[0] != null ? (BigDecimal) row[0] : BigDecimal.ZERO;
        }

        // 3. Operating Expenses Summary
        BigDecimal totalExpenses = expenseRepository.calculateTotalExpenses(start, end);
        if (totalExpenses == null) totalExpenses = BigDecimal.ZERO;

        // 4. Current Stock Valuation & Health
        BigDecimal stockValuation = BigDecimal.ZERO;
        long lowStockCount = 0;
        long outOfStockCount = 0;
        List<Object[]> valuationRows = productRepository.getProductStockValuationData();
        for (Object[] row : valuationRows) {
            BigDecimal price = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            BigDecimal minStock = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;
            BigDecimal qty = row[3] != null ? (BigDecimal) row[3] : BigDecimal.ZERO;

            if (qty.compareTo(BigDecimal.ZERO) <= 0) {
                outOfStockCount++;
            } else if (qty.compareTo(minStock) <= 0) {
                lowStockCount++;
            }

            if (qty.compareTo(BigDecimal.ZERO) > 0) {
                stockValuation = stockValuation.add(qty.multiply(price));
            }
        }

        // 5. Payment Methods Breakdown (Sales)
        BigDecimal cashSales = BigDecimal.ZERO;
        BigDecimal upiSales = BigDecimal.ZERO;
        BigDecimal cardSales = BigDecimal.ZERO;
        BigDecimal otherSales = BigDecimal.ZERO;
        List<Object[]> paymentRows = paymentRepository.aggregateSalesPaymentMethods(start, end);
        for (Object[] row : paymentRows) {
            PaymentMethod method = (PaymentMethod) row[0];
            BigDecimal amt = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            if (method == PaymentMethod.CASH) {
                cashSales = cashSales.add(amt);
            } else if (method == PaymentMethod.UPI) {
                upiSales = upiSales.add(amt);
            } else if (method == PaymentMethod.CARD) {
                cardSales = cardSales.add(amt);
            } else {
                otherSales = otherSales.add(amt);
            }
        }

        // 6. Net Profit calculation: Sales - COGS - Expenses
        BigDecimal cogs = BigDecimal.ZERO;
        LocalDate effectiveStart = start != null ? start : LocalDate.now().minusDays(30);
        LocalDate effectiveEnd = end != null ? end : LocalDate.now();
        List<Object[]> cogsRows = saleRepository.aggregateCogsByDateRange(effectiveStart, effectiveEnd);
        for (Object[] row : cogsRows) {
            BigDecimal amt = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            cogs = cogs.add(amt);
        }
        BigDecimal grossProfit = totalSales.subtract(cogs);
        BigDecimal netProfit = grossProfit.subtract(totalExpenses);

        return ReportDto.SummaryMetrics.builder()
                .totalSales(totalSales.setScale(2, RoundingMode.HALF_UP))
                .totalPurchases(totalPurchases.setScale(2, RoundingMode.HALF_UP))
                .currentStockValue(stockValuation.setScale(2, RoundingMode.HALF_UP))
                .totalExpenses(totalExpenses.setScale(2, RoundingMode.HALF_UP))
                .netProfit(netProfit.setScale(2, RoundingMode.HALF_UP))
                .cashSales(cashSales.setScale(2, RoundingMode.HALF_UP))
                .upiSales(upiSales.setScale(2, RoundingMode.HALF_UP))
                .cardSales(cardSales.setScale(2, RoundingMode.HALF_UP))
                .otherSales(otherSales.setScale(2, RoundingMode.HALF_UP))
                .totalInvoices(totalInvoices)
                .lowStockCount(lowStockCount)
                .outOfStockCount(outOfStockCount)
                .build();
    }

    // ==========================================
    // 1. SALES REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.SalesReportItem> getSalesReport(
            LocalDate startDate, LocalDate endDate, Long productId, Long categoryId,
            Long customerId, PaymentMethod paymentMethod, Pageable pageable) {

        Page<SaleItem> items = saleItemRepository.searchSalesReport(
                startDate, endDate, productId, categoryId, customerId, paymentMethod, pageable);

        return items.map(this::mapToSalesReportItem);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.SalesReportItem> getAllSalesReport(
            LocalDate startDate, LocalDate endDate, Long productId, Long categoryId,
            Long customerId, PaymentMethod paymentMethod) {

        List<SaleItem> items = saleItemRepository.findAllSalesReport(
                startDate, endDate, productId, categoryId, customerId, paymentMethod);

        return items.stream().map(this::mapToSalesReportItem).collect(Collectors.toList());
    }

    private ReportDto.SalesReportItem mapToSalesReportItem(SaleItem si) {
        BigDecimal base = si.getQuantity().multiply(si.getSellingPrice())
                .subtract(si.getDiscount() != null ? si.getDiscount() : BigDecimal.ZERO);
        BigDecimal taxPct = si.getTaxPercentage() != null ? si.getTaxPercentage() : BigDecimal.ZERO;
        BigDecimal calculatedTax = base.multiply(taxPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        return ReportDto.SalesReportItem.builder()
                .id(si.getId())
                .invoiceNumber(si.getSale().getInvoiceNumber())
                .date(si.getSale().getSaleDate())
                .customerName(si.getSale().getCustomer() != null ? si.getSale().getCustomer().getName() : "Walk-in")
                .productName(si.getProduct().getName())
                .categoryName(si.getProduct().getCategory() != null ? si.getProduct().getCategory().getName() : "-")
                .quantity(si.getQuantity())
                .unitPrice(si.getSellingPrice())
                .discount(si.getDiscount())
                .taxAmount(calculatedTax)
                .total(si.getTotal())
                .paymentStatus(si.getSale().getPaymentStatus().name())
                .build();
    }

    // ==========================================
    // 2. PURCHASE REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.PurchaseReportItem> getPurchaseReport(
            LocalDate startDate, LocalDate endDate, Long productId, Long categoryId,
            Long supplierId, PaymentMethod paymentMethod, Pageable pageable) {

        Page<PurchaseItem> items = purchaseItemRepository.searchPurchaseReport(
            startDate, endDate, productId, categoryId, supplierId, paymentMethod, pageable);

        return items.map(this::mapToPurchaseReportItem);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.PurchaseReportItem> getAllPurchaseReport(
            LocalDate startDate, LocalDate endDate, Long productId, Long categoryId,
            Long supplierId, PaymentMethod paymentMethod) {

        List<PurchaseItem> items = purchaseItemRepository.findAllPurchaseReport(
                startDate, endDate, productId, categoryId, supplierId, paymentMethod);

        return items.stream().map(this::mapToPurchaseReportItem).collect(Collectors.toList());
    }

    private ReportDto.PurchaseReportItem mapToPurchaseReportItem(PurchaseItem pi) {
        BigDecimal base = pi.getQuantity().multiply(pi.getPurchasePrice())
                .subtract(pi.getDiscount() != null ? pi.getDiscount() : BigDecimal.ZERO);
        BigDecimal taxPct = pi.getTaxPercentage() != null ? pi.getTaxPercentage() : BigDecimal.ZERO;
        BigDecimal calculatedTax = base.multiply(taxPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        return ReportDto.PurchaseReportItem.builder()
                .id(pi.getId())
                .invoiceNumber(pi.getPurchase().getInvoiceNumber())
                .date(pi.getPurchase().getPurchaseDate())
                .supplierName(pi.getPurchase().getSupplier() != null ? pi.getPurchase().getSupplier().getName() : "-")
                .productName(pi.getProduct().getName())
                .categoryName(pi.getProduct().getCategory() != null ? pi.getProduct().getCategory().getName() : "-")
                .quantity(pi.getQuantity())
                .unitPrice(pi.getPurchasePrice())
                .discount(pi.getDiscount())
                .taxAmount(calculatedTax)
                .total(pi.getTotal())
                .paymentStatus(pi.getPurchase().getPaymentStatus().name())
                .build();
    }

    // ==========================================
    // 3. STOCK REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.StockReportItem> getStockReport(
            Long productId, Long categoryId, Long brandId, String search, Pageable pageable) {

        Page<Product> products = productRepository.searchStockReport(productId, categoryId, brandId, search, pageable);
        return products.map(this::mapToStockReportItem);
    }

    @Transactional(readOnly = true)
    public Page<ReportDto.StockReportItem> getStockReport(
            Long productId, Long categoryId, Pageable pageable) {
        return getStockReport(productId, categoryId, null, null, pageable);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.StockReportItem> getAllStockReport(Long productId, Long categoryId, Long brandId, String search) {
        List<Product> products = productRepository.findAllStockReport(productId, categoryId, brandId, search);
        return products.stream().map(this::mapToStockReportItem).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReportDto.StockReportItem> getAllStockReport(Long productId, Long categoryId) {
        return getAllStockReport(productId, categoryId, null, null);
    }

    private ReportDto.StockReportItem mapToStockReportItem(Product p) {
        BigDecimal currentStock = stockMovementRepository.calculateCurrentStockByProductId(p.getId());
        if (currentStock == null) currentStock = BigDecimal.ZERO;
        BigDecimal minStock = p.getMinimumStock() != null ? p.getMinimumStock() : BigDecimal.ZERO;
        BigDecimal purchasePrice = p.getPurchasePrice() != null ? p.getPurchasePrice() : BigDecimal.ZERO;
        BigDecimal sellingPrice = p.getSellingPrice() != null ? p.getSellingPrice() : BigDecimal.ZERO;

        BigDecimal stockValCost = currentStock.compareTo(BigDecimal.ZERO) > 0
                ? currentStock.multiply(purchasePrice).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        BigDecimal stockValRetail = currentStock.compareTo(BigDecimal.ZERO) > 0
                ? currentStock.multiply(sellingPrice).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        String status = currentStock.compareTo(BigDecimal.ZERO) <= 0 ? "OUT_OF_STOCK"
                : (currentStock.compareTo(minStock) <= 0 ? "LOW_STOCK" : "IN_STOCK");

        return ReportDto.StockReportItem.builder()
                .productId(p.getId())
                .sku(p.getSku())
                .productName(p.getName())
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : "-")
                .brandName(p.getBrand() != null ? p.getBrand().getName() : "-")
                .unitName(p.getUnit() != null ? p.getUnit().getName() : "-")
                .currentStock(currentStock.setScale(2, RoundingMode.HALF_UP))
                .minimumStock(minStock.setScale(2, RoundingMode.HALF_UP))
                .purchasePrice(purchasePrice.setScale(2, RoundingMode.HALF_UP))
                .sellingPrice(sellingPrice.setScale(2, RoundingMode.HALF_UP))
                .stockValueAtCost(stockValCost)
                .stockValueAtRetail(stockValRetail)
                .status(status)
                .build();
    }

    // ==========================================
    // 4. EXPENSE REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.ExpenseReportItem> getExpenseReport(
            LocalDate startDate, LocalDate endDate, Long categoryId,
            PaymentMethod paymentMethod, Pageable pageable) {

        Page<Expense> expenses = expenseRepository.searchExpenses(
                categoryId, paymentMethod, true, startDate, endDate, null, pageable);

        return expenses.map(this::mapToExpenseReportItem);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.ExpenseReportItem> getAllExpenseReport(
            LocalDate startDate, LocalDate endDate, Long categoryId, PaymentMethod paymentMethod) {

        List<Expense> expenses = expenseRepository.findAllExpenses(
                categoryId, paymentMethod, true, startDate, endDate);

        return expenses.stream().map(this::mapToExpenseReportItem).collect(Collectors.toList());
    }

    private ReportDto.ExpenseReportItem mapToExpenseReportItem(Expense e) {
        return ReportDto.ExpenseReportItem.builder()
                .id(e.getId())
                .date(e.getExpenseDate())
                .categoryName(e.getCategory() != null ? e.getCategory().getName() : "-")
                .description(e.getDescription())
                .referenceNumber(e.getReferenceNumber())
                .paymentMethod(e.getPaymentMethod() != null ? e.getPaymentMethod().name() : "-")
                .amount(e.getAmount())
                .createdBy(e.getCreatedBy())
                .build();
    }

    // ==========================================
    // 5. PROFIT REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public ReportDto.ProfitReportResponse getProfitReport(LocalDate startDate, LocalDate endDate) {
        LocalDate start = (startDate != null) ? startDate : LocalDate.now().minusDays(29);
        LocalDate end = (endDate != null) ? endDate : LocalDate.now();

        if (start.isAfter(end)) {
            LocalDate tmp = start;
            start = end;
            end = tmp;
        }

        // Fetch daily aggregations
        Map<LocalDate, BigDecimal> salesMap = new HashMap<>();
        List<Object[]> salesRows = saleRepository.aggregateSalesByDateRange(start, end);
        for (Object[] row : salesRows) {
            LocalDate d = (LocalDate) row[0];
            BigDecimal amt = (BigDecimal) row[1];
            salesMap.put(d, amt != null ? amt : BigDecimal.ZERO);
        }

        Map<LocalDate, BigDecimal> cogsMap = new HashMap<>();
        List<Object[]> cogsRows = saleRepository.aggregateCogsByDateRange(start, end);
        for (Object[] row : cogsRows) {
            LocalDate d = (LocalDate) row[0];
            BigDecimal amt = (BigDecimal) row[1];
            cogsMap.put(d, amt != null ? amt : BigDecimal.ZERO);
        }

        Map<LocalDate, BigDecimal> expenseMap = new HashMap<>();
        List<Object[]> expRows = expenseRepository.aggregateExpensesByDate(start, end);
        for (Object[] row : expRows) {
            LocalDate d = (LocalDate) row[0];
            BigDecimal amt = (BigDecimal) row[1];
            expenseMap.put(d, amt != null ? amt : BigDecimal.ZERO);
        }

        List<ReportDto.ProfitReportItem> items = new ArrayList<>();
        BigDecimal totalSales = BigDecimal.ZERO;
        BigDecimal totalCogs = BigDecimal.ZERO;
        BigDecimal totalExpenses = BigDecimal.ZERO;

        LocalDate curr = start;
        while (!curr.isAfter(end)) {
            BigDecimal daySale = salesMap.getOrDefault(curr, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal dayCogs = cogsMap.getOrDefault(curr, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal dayGross = daySale.subtract(dayCogs).setScale(2, RoundingMode.HALF_UP);
            BigDecimal dayExp = expenseMap.getOrDefault(curr, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal dayNet = dayGross.subtract(dayExp).setScale(2, RoundingMode.HALF_UP);

            items.add(ReportDto.ProfitReportItem.builder()
                    .date(curr)
                    .salesAmount(daySale)
                    .cogsAmount(dayCogs)
                    .grossProfit(dayGross)
                    .expenseAmount(dayExp)
                    .netProfit(dayNet)
                    .build());

            totalSales = totalSales.add(daySale);
            totalCogs = totalCogs.add(dayCogs);
            totalExpenses = totalExpenses.add(dayExp);

            curr = curr.plusDays(1);
        }

        BigDecimal grossProfit = totalSales.subtract(totalCogs).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netProfit = grossProfit.subtract(totalExpenses).setScale(2, RoundingMode.HALF_UP);
        BigDecimal margin = BigDecimal.ZERO;
        if (totalSales.compareTo(BigDecimal.ZERO) > 0) {
            margin = netProfit.multiply(BigDecimal.valueOf(100)).divide(totalSales, 2, RoundingMode.HALF_UP);
        }

        ReportDto.ProfitReportSummary summary = ReportDto.ProfitReportSummary.builder()
                .startDate(start)
                .endDate(end)
                .totalSales(totalSales.setScale(2, RoundingMode.HALF_UP))
                .costOfGoodsSold(totalCogs.setScale(2, RoundingMode.HALF_UP))
                .grossProfit(grossProfit)
                .totalExpenses(totalExpenses.setScale(2, RoundingMode.HALF_UP))
                .netProfit(netProfit)
                .profitMarginPercentage(margin)
                .build();

        return ReportDto.ProfitReportResponse.builder()
                .summary(summary)
                .items(items)
                .build();
    }

    // ==========================================
    // 6. CUSTOMER OUTSTANDING REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.CustomerOutstandingItem> getCustomerOutstandingReport(
            Long customerId, Pageable pageable) {

        Page<Customer> customers = customerRepository.searchCustomerOutstanding(customerId, pageable);
        return customers.map(this::mapToCustomerOutstandingItem);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.CustomerOutstandingItem> getAllCustomerOutstandingReport(Long customerId) {
        List<Customer> customers = customerRepository.findAllCustomerOutstanding(customerId);
        return customers.stream().map(this::mapToCustomerOutstandingItem).collect(Collectors.toList());
    }

    private ReportDto.CustomerOutstandingItem mapToCustomerOutstandingItem(Customer c) {
        BigDecimal totalSales = customerRepository.calculateTotalSales(c.getId());
        BigDecimal totalPaid = customerRepository.calculateTotalPayments(c.getId());
        BigDecimal balance = c.getCurrentBalance() != null ? c.getCurrentBalance() : BigDecimal.ZERO;
        String status = balance.compareTo(BigDecimal.ZERO) > 0 ? "DUE" : "SETTLED";

        return ReportDto.CustomerOutstandingItem.builder()
                .customerId(c.getId())
                .customerName(c.getName())
                .phone(c.getPhone() != null ? c.getPhone() : "-")
                .email(c.getEmail() != null ? c.getEmail() : "-")
                .totalSales(totalSales.setScale(2, RoundingMode.HALF_UP))
                .totalPaid(totalPaid.setScale(2, RoundingMode.HALF_UP))
                .outstandingBalance(balance.setScale(2, RoundingMode.HALF_UP))
                .status(status)
                .build();
    }

    // ==========================================
    // 7. SUPPLIER OUTSTANDING REPORT
    // ==========================================
    @Transactional(readOnly = true)
    public Page<ReportDto.SupplierOutstandingItem> getSupplierOutstandingReport(
            Long supplierId, Pageable pageable) {

        Page<Supplier> suppliers = supplierRepository.searchSupplierOutstanding(supplierId, pageable);
        return suppliers.map(this::mapToSupplierOutstandingItem);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.SupplierOutstandingItem> getAllSupplierOutstandingReport(Long supplierId) {
        List<Supplier> suppliers = supplierRepository.findAllSupplierOutstanding(supplierId);
        return suppliers.stream().map(this::mapToSupplierOutstandingItem).collect(Collectors.toList());
    }

    private ReportDto.SupplierOutstandingItem mapToSupplierOutstandingItem(Supplier s) {
        BigDecimal totalPurchases = supplierRepository.calculateTotalPurchases(s.getId());
        BigDecimal totalPaid = supplierRepository.calculateTotalPayments(s.getId());
        BigDecimal balance = s.getCurrentBalance() != null ? s.getCurrentBalance() : BigDecimal.ZERO;
        String status = balance.compareTo(BigDecimal.ZERO) > 0 ? "DUE" : "SETTLED";

        return ReportDto.SupplierOutstandingItem.builder()
                .supplierId(s.getId())
                .supplierName(s.getName())
                .companyName(s.getCompanyName() != null ? s.getCompanyName() : "-")
                .phone(s.getPhone() != null ? s.getPhone() : "-")
                .email(s.getEmail() != null ? s.getEmail() : "-")
                .totalPurchases(totalPurchases.setScale(2, RoundingMode.HALF_UP))
                .totalPaid(totalPaid.setScale(2, RoundingMode.HALF_UP))
                .outstandingBalance(balance.setScale(2, RoundingMode.HALF_UP))
                .status(status)
                .build();
    }

    // ==========================================
    // PAYMENT REPORT FOR EXPORT
    // ==========================================
    @Transactional(readOnly = true)
    public List<ReportDto.PaymentReportItem> getAllPaymentReport(
            LocalDate startDate, LocalDate endDate, PaymentMethod paymentMethod, String search) {
        Page<Payment> page = paymentRepository.searchPayments(
                null, null, paymentMethod, null, true, startDate, endDate, search, Pageable.unpaged());
        return page.getContent().stream()
                .map(this::mapToPaymentReportItem)
                .toList();
    }

    private ReportDto.PaymentReportItem mapToPaymentReportItem(Payment p) {
        String label = resolvePaymentReferenceLabel(p.getReferenceType(), p.getReferenceId());
        return ReportDto.PaymentReportItem.builder()
                .paymentNumber(p.getPaymentNumber())
                .date(p.getPaymentDate())
                .referenceType(p.getReferenceType())
                .referenceId(p.getReferenceId())
                .referenceLabel(label)
                .paymentMethod(p.getPaymentMethod() != null ? p.getPaymentMethod().name() : "-")
                .amount(p.getAmount() != null ? p.getAmount().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO)
                .status(p.getStatus() != null ? p.getStatus().name() : "PAID")
                .transactionId(p.getTransactionId() != null ? p.getTransactionId() : "-")
                .createdBy(p.getCreatedBy() != null ? p.getCreatedBy() : "-")
                .build();
    }

    private String resolvePaymentReferenceLabel(String referenceType, Long referenceId) {
        if (referenceType == null || referenceId == null) return "-";
        try {
            return switch (referenceType.toUpperCase()) {
                case "SALE" -> saleRepository.findById(referenceId)
                        .map(s -> "Sale " + s.getInvoiceNumber())
                        .orElse("Sale #" + referenceId);
                case "PURCHASE" -> purchaseRepository.findById(referenceId)
                        .map(p -> "Purchase " + p.getInvoiceNumber())
                        .orElse("Purchase #" + referenceId);
                case "CUSTOMER_BALANCE" -> customerRepository.findById(referenceId)
                        .map(c -> "Customer: " + c.getName())
                        .orElse("Customer #" + referenceId);
                case "SUPPLIER_BALANCE" -> supplierRepository.findById(referenceId)
                        .map(s -> "Supplier: " + s.getName())
                        .orElse("Supplier #" + referenceId);
                case "EXPENSE" -> expenseRepository.findById(referenceId)
                        .map(e -> "Expense: " + (e.getDescription() != null ? e.getDescription() : e.getReferenceNumber()))
                        .orElse("Expense #" + referenceId);
                default -> referenceType + " #" + referenceId;
            };
        } catch (Exception e) {
            return referenceType + " #" + referenceId;
        }
    }

    // ==========================================
    // EXPORT DISPATCHER
    // ==========================================
    @Transactional(readOnly = true)
    public byte[] exportReport(
            ReportDto.ReportType reportType,
            ReportDto.ExportFormat format,
            LocalDate startDate,
            LocalDate endDate,
            Long productId,
            Long categoryId,
            Long brandId,
            String search,
            Long supplierId,
            Long customerId,
            PaymentMethod paymentMethod) {

        List<?> items;
        String reportTitle;

        switch (reportType) {
            case SALES -> {
                items = getAllSalesReport(startDate, endDate, productId, categoryId, customerId, paymentMethod);
                reportTitle = "Sales Report";
            }
            case PURCHASE -> {
                items = getAllPurchaseReport(startDate, endDate, productId, categoryId, supplierId, paymentMethod);
                reportTitle = "Purchase Report";
            }
            case STOCK, PRODUCT -> {
                items = getAllStockReport(productId, categoryId, brandId, search);
                reportTitle = "Stock & Inventory Report";
            }
            case EXPENSE -> {
                items = getAllExpenseReport(startDate, endDate, categoryId, paymentMethod);
                reportTitle = "Operating Expense Report";
            }
            case PROFIT -> {
                ReportDto.ProfitReportResponse profitReport = getProfitReport(startDate, endDate);
                items = profitReport.getItems();
                reportTitle = "Profit & Loss Statement";
            }
            case CUSTOMER, CUSTOMER_OUTSTANDING -> {
                items = getAllCustomerOutstandingReport(customerId);
                reportTitle = "Customer Receivables & Outstanding Report";
            }
            case SUPPLIER, SUPPLIER_OUTSTANDING -> {
                items = getAllSupplierOutstandingReport(supplierId);
                reportTitle = "Supplier Payables & Outstanding Report";
            }
            case PAYMENT -> {
                items = getAllPaymentReport(startDate, endDate, paymentMethod, search);
                reportTitle = "Payment Transactions Report";
            }
            case INVOICE -> {
                items = getAllSalesReport(startDate, endDate, productId, categoryId, customerId, paymentMethod);
                reportTitle = "Sales Invoices Report";
            }
            default -> throw new IllegalArgumentException("Unsupported report type: " + reportType);
        }

        return switch (format) {
            case CSV -> reportExportService.exportToCsv(reportType, items);
            case EXCEL -> reportExportService.exportToExcel(reportType, items, reportTitle);
            case PDF -> reportExportService.exportToPdf(reportType, items, reportTitle);
        };
    }

    @Transactional(readOnly = true)
    public byte[] exportReport(
            ReportDto.ReportType reportType,
            ReportDto.ExportFormat format,
            LocalDate startDate,
            LocalDate endDate,
            Long productId,
            Long categoryId,
            Long supplierId,
            Long customerId,
            PaymentMethod paymentMethod) {
        return exportReport(reportType, format, startDate, endDate, productId, categoryId, null, null, supplierId, customerId, paymentMethod);
    }
}
