package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.ExpenseDto;
import com.business.stock.entity.Expense;
import com.business.stock.entity.ExpenseCategory;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.ExpenseCategoryRepository;
import com.business.stock.repository.ExpenseRepository;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.IsoFields;
import java.util.*;

@Slf4j
@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseCategoryRepository expenseCategoryRepository;
    private final AuditLogService auditLogService;

    private static final List<String> DEFAULT_CATEGORIES = List.of(
            "Rent", "Electricity", "Salary", "Transport", "Maintenance", "Internet", "Marketing", "Other"
    );

    public ExpenseService(ExpenseRepository expenseRepository,
                          ExpenseCategoryRepository expenseCategoryRepository,
                          AuditLogService auditLogService) {
        this.expenseRepository = expenseRepository;
        this.expenseCategoryRepository = expenseCategoryRepository;
        this.auditLogService = auditLogService;
    }

    @PostConstruct
    @Transactional
    public void seedDefaultCategories() {
        for (String catName : DEFAULT_CATEGORIES) {
            if (!expenseCategoryRepository.existsByNameIgnoreCase(catName)) {
                expenseCategoryRepository.save(ExpenseCategory.builder()
                        .name(catName)
                        .description("Default system category for " + catName)
                        .active(true)
                        .build());
                log.info("Initialized default expense category: {}", catName);
            }
        }
    }

    // =========================================================================
    // EXPENSE CATEGORY OPERATIONS
    // =========================================================================

    @Transactional
    public ExpenseDto.CategoryResponse createCategory(ExpenseDto.CategoryRequest request) {
        String name = request.getName().trim();
        if (expenseCategoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("ExpenseCategory", "name", name);
        }

        ExpenseCategory category = ExpenseCategory.builder()
                .name(name)
                .description(request.getDescription())
                .active(true)
                .build();

        ExpenseCategory saved = expenseCategoryRepository.save(category);
        return mapToCategoryResponse(saved);
    }

    @Transactional
    public ExpenseDto.CategoryResponse updateCategory(Long id, ExpenseDto.CategoryRequest request) {
        ExpenseCategory category = expenseCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ExpenseCategory", "id", id));

        String name = request.getName().trim();
        if (!category.getName().equalsIgnoreCase(name) && expenseCategoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("ExpenseCategory", "name", name);
        }

        category.setName(name);
        category.setDescription(request.getDescription());
        ExpenseCategory updated = expenseCategoryRepository.save(category);
        return mapToCategoryResponse(updated);
    }

    @Transactional(readOnly = true)
    public List<ExpenseDto.CategoryResponse> getAllActiveCategories() {
        return expenseCategoryRepository.findAllByActiveTrueOrderByNameAsc().stream()
                .map(this::mapToCategoryResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpenseDto.CategoryResponse getCategoryById(Long id) {
        ExpenseCategory category = expenseCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ExpenseCategory", "id", id));
        return mapToCategoryResponse(category);
    }

    @Transactional
    public void deactivateCategory(Long id) {
        deleteCategory(id, false);
    }

    @Transactional
    public void deleteCategory(Long id, boolean force) {
        ExpenseCategory category = expenseCategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ExpenseCategory", "id", id));

        if (expenseCategoryRepository.hasExpenses(id)) {
            if (force) {
                throw new BusinessRuleException(String.format("Cannot permanently delete category '%s' because expenses are associated with it. Please deactivate it instead.", category.getName()));
            }
            category.setActive(false);
            expenseCategoryRepository.save(category);
            log.info("Soft-deactivated category id: {} as it has existing expenses", id);
        } else {
            if (force) {
                expenseCategoryRepository.delete(category);
                log.info("Permanently deleted category id: {}", id);
            } else {
                category.setActive(false);
                expenseCategoryRepository.save(category);
                log.info("Soft-deactivated category id: {}", id);
            }
        }
    }

    // =========================================================================
    // EXPENSE OPERATIONS
    // =========================================================================

    @Transactional
    public ExpenseDto.Response createExpense(ExpenseDto.CreateRequest request) {
        ExpenseCategory category = expenseCategoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("ExpenseCategory", "id", request.getCategoryId()));

        if (Boolean.FALSE.equals(category.getActive())) {
            throw new BusinessRuleException(String.format("Expense category '%s' is inactive", category.getName()));
        }

        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Expense amount must be strictly greater than zero");
        }

        String currentUser = getCurrentUsername();

        Expense expense = Expense.builder()
                .category(category)
                .amount(request.getAmount().setScale(2, RoundingMode.HALF_UP))
                .description(request.getDescription())
                .expenseDate(request.getExpenseDate())
                .paymentMethod(request.getPaymentMethod())
                .referenceNumber(request.getReferenceNumber() != null ? request.getReferenceNumber().trim() : null)
                .createdBy(currentUser)
                .active(true)
                .build();

        Expense saved = expenseRepository.save(expense);
        log.info("Created expense id={}, amount={}, category={}", saved.getId(), saved.getAmount(), category.getName());

        auditLogService.log(AuditAction.EXPENSE, "EXPENSE", saved.getId(), null,
                String.format("Amount: %s, Category: %s, Method: %s", saved.getAmount(), category.getName(), saved.getPaymentMethod()),
                currentUser, null);

        return mapToExpenseResponse(saved);
    }

    @Transactional
    public ExpenseDto.Response updateExpense(Long id, ExpenseDto.UpdateRequest request) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense", "id", id));

        ExpenseCategory category = expenseCategoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("ExpenseCategory", "id", request.getCategoryId()));

        if (Boolean.FALSE.equals(category.getActive())) {
            throw new BusinessRuleException(String.format("Expense category '%s' is inactive", category.getName()));
        }

        if (request.getAmount() == null || request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Expense amount must be strictly greater than zero");
        }

        expense.setCategory(category);
        expense.setAmount(request.getAmount().setScale(2, RoundingMode.HALF_UP));
        expense.setDescription(request.getDescription());
        expense.setExpenseDate(request.getExpenseDate());
        expense.setPaymentMethod(request.getPaymentMethod());
        expense.setReferenceNumber(request.getReferenceNumber() != null ? request.getReferenceNumber().trim() : null);

        Expense updated = expenseRepository.save(expense);
        return mapToExpenseResponse(updated);
    }

    @Transactional(readOnly = true)
    public ExpenseDto.Response getExpenseById(Long id) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense", "id", id));
        return mapToExpenseResponse(expense);
    }

    @Transactional(readOnly = true)
    public Page<ExpenseDto.Response> getExpenses(
            Long categoryId,
            PaymentMethod paymentMethod,
            Boolean active,
            LocalDate startDate,
            LocalDate endDate,
            String search,
            Pageable pageable) {

        String term = (search != null && !search.trim().isEmpty()) ? search.trim() : null;
        Boolean activeFilter = active != null ? active : true;

        Page<Expense> page = expenseRepository.searchExpenses(
                categoryId, paymentMethod, activeFilter, startDate, endDate, term, pageable);

        return page.map(this::mapToExpenseResponse);
    }

    @Transactional
    public void deleteExpense(Long id) {
        deleteExpense(id, false);
    }

    @Transactional
    public void deleteExpense(Long id, boolean force) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense", "id", id));
        if (force) {
            expenseRepository.delete(expense);
            log.info("Permanently deleted expense id: {}", id);
        } else {
            expense.setActive(false);
            expenseRepository.save(expense);
            log.info("Soft-deactivated expense id: {}", id);
        }
    }

    // =========================================================================
    // REPORTING & AGGREGATIONS (DAILY, WEEKLY, MONTHLY, YEARLY, CATEGORY)
    // =========================================================================

    @Transactional(readOnly = true)
    public ExpenseDto.SummaryResponse getExpenseSummary(
            String period, // "daily", "weekly", "monthly", "yearly", or null
            LocalDate startDate,
            LocalDate endDate) {

        LocalDate effectiveStart = startDate != null ? startDate : LocalDate.now().withDayOfMonth(1);
        LocalDate effectiveEnd = endDate != null ? endDate : LocalDate.now();

        BigDecimal totalExpenses = expenseRepository.calculateTotalExpenses(effectiveStart, effectiveEnd);

        // 1. Category breakdown
        List<Object[]> categoryData = expenseRepository.aggregateExpensesByCategory(effectiveStart, effectiveEnd);
        List<ExpenseDto.CategoryBreakdown> categoryBreakdowns = new ArrayList<>();
        long totalCount = 0;

        for (Object[] row : categoryData) {
            String catName = (String) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();
            totalCount += count;

            BigDecimal pct = BigDecimal.ZERO;
            if (totalExpenses.compareTo(BigDecimal.ZERO) > 0) {
                pct = amount.multiply(BigDecimal.valueOf(100)).divide(totalExpenses, 2, RoundingMode.HALF_UP);
            }

            categoryBreakdowns.add(ExpenseDto.CategoryBreakdown.builder()
                    .categoryName(catName)
                    .totalAmount(amount)
                    .count(count)
                    .percentageOfTotal(pct)
                    .build());
        }

        // 2. Periodic breakdown based on requested period type
        List<Object[]> dateData = expenseRepository.aggregateExpensesByDate(effectiveStart, effectiveEnd);
        Map<String, BigDecimal> periodicAmounts = new LinkedHashMap<>();
        Map<String, Long> periodicCounts = new LinkedHashMap<>();

        String groupingType = (period != null) ? period.trim().toLowerCase() : "daily";

        for (Object[] row : dateData) {
            LocalDate date = (LocalDate) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();

            String label;
            switch (groupingType) {
                case "weekly" -> {
                    int week = date.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR);
                    int year = date.get(IsoFields.WEEK_BASED_YEAR);
                    label = String.format("%d-W%02d", year, week);
                }
                case "monthly" -> label = date.format(DateTimeFormatter.ofPattern("yyyy-MM"));
                case "yearly" -> label = String.valueOf(date.getYear());
                case "daily" -> label = date.toString();
                default -> label = date.toString();
            }

            periodicAmounts.put(label, periodicAmounts.getOrDefault(label, BigDecimal.ZERO).add(amount));
            periodicCounts.put(label, periodicCounts.getOrDefault(label, 0L) + count);
        }

        List<ExpenseDto.PeriodBreakdown> periodicBreakdowns = new ArrayList<>();
        for (Map.Entry<String, BigDecimal> entry : periodicAmounts.entrySet()) {
            periodicBreakdowns.add(ExpenseDto.PeriodBreakdown.builder()
                    .periodLabel(entry.getKey())
                    .totalAmount(entry.getValue())
                    .count(periodicCounts.get(entry.getKey()))
                    .build());
        }

        return ExpenseDto.SummaryResponse.builder()
                .totalExpenses(totalExpenses)
                .totalCount(totalCount)
                .startDate(effectiveStart)
                .endDate(effectiveEnd)
                .categoryBreakdowns(categoryBreakdowns)
                .periodicBreakdowns(periodicBreakdowns)
                .build();
    }

    private ExpenseDto.CategoryResponse mapToCategoryResponse(ExpenseCategory cat) {
        return ExpenseDto.CategoryResponse.builder()
                .id(cat.getId())
                .name(cat.getName())
                .description(cat.getDescription())
                .active(cat.getActive())
                .createdAt(cat.getCreatedAt())
                .updatedAt(cat.getUpdatedAt())
                .build();
    }

    private ExpenseDto.Response mapToExpenseResponse(Expense e) {
        return ExpenseDto.Response.builder()
                .id(e.getId())
                .categoryId(e.getCategory().getId())
                .categoryName(e.getCategory().getName())
                .amount(e.getAmount())
                .description(e.getDescription())
                .expenseDate(e.getExpenseDate())
                .paymentMethod(e.getPaymentMethod())
                .referenceNumber(e.getReferenceNumber())
                .createdBy(e.getCreatedBy())
                .active(e.getActive())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
