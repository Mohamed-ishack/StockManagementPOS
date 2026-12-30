package com.business.stock;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.ExpenseDto;
import com.business.stock.entity.ExpenseCategory;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.ExpenseCategoryRepository;
import com.business.stock.repository.ExpenseRepository;
import com.business.stock.service.ExpenseService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@SpringBootTest
class ExpenseManagementTests {

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private ExpenseCategoryRepository expenseCategoryRepository;

    @Autowired
    private ExpenseRepository expenseRepository;

    private ExpenseCategory testCategory;
    private String runId;

    @BeforeEach
    void setUp() {
        runId = UUID.randomUUID().toString().substring(0, 8);
        testCategory = expenseCategoryRepository.save(ExpenseCategory.builder()
                .name("Office Supplies " + runId)
                .description("Supplies category for testing")
                .active(true)
                .build());
    }

    @Test
    @Transactional
    void testDefaultCategoriesSeeded() {
        List<ExpenseDto.CategoryResponse> categories = expenseService.getAllActiveCategories();
        Assertions.assertFalse(categories.isEmpty());

        List<String> names = categories.stream().map(ExpenseDto.CategoryResponse::getName).toList();
        Assertions.assertTrue(names.contains("Rent"));
        Assertions.assertTrue(names.contains("Electricity"));
        Assertions.assertTrue(names.contains("Salary"));
        Assertions.assertTrue(names.contains("Transport"));
        Assertions.assertTrue(names.contains("Maintenance"));
        Assertions.assertTrue(names.contains("Internet"));
        Assertions.assertTrue(names.contains("Marketing"));
        Assertions.assertTrue(names.contains("Other"));
    }

    @Test
    @Transactional
    void testCreateAndViewExpense() {
        ExpenseDto.CreateRequest request = ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("1500.50"))
                .description("Purchased printer paper and stationery")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.UPI)
                .referenceNumber("UPI-TXN-" + runId)
                .build();

        ExpenseDto.Response created = expenseService.createExpense(request);

        Assertions.assertNotNull(created);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(0, new BigDecimal("1500.50").compareTo(created.getAmount()));
        Assertions.assertEquals(testCategory.getId(), created.getCategoryId());
        Assertions.assertEquals(testCategory.getName(), created.getCategoryName());
        Assertions.assertEquals("UPI-TXN-" + runId, created.getReferenceNumber());
        Assertions.assertEquals(PaymentMethod.UPI, created.getPaymentMethod());
        Assertions.assertTrue(created.getActive());

        // View expense by ID
        ExpenseDto.Response fetched = expenseService.getExpenseById(created.getId());
        Assertions.assertEquals(created.getId(), fetched.getId());
        Assertions.assertEquals(0, new BigDecimal("1500.50").compareTo(fetched.getAmount()));
    }

    @Test
    @Transactional
    void testUpdateExpense() {
        ExpenseDto.CreateRequest createReq = ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("200.00"))
                .description("Initial courier fee")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .referenceNumber("CASH-001")
                .build();

        ExpenseDto.Response created = expenseService.createExpense(createReq);

        ExpenseDto.UpdateRequest updateReq = ExpenseDto.UpdateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("250.00"))
                .description("Adjusted courier fee including express surcharge")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CARD)
                .referenceNumber("CARD-002")
                .build();

        ExpenseDto.Response updated = expenseService.updateExpense(created.getId(), updateReq);

        Assertions.assertEquals(0, new BigDecimal("250.00").compareTo(updated.getAmount()));
        Assertions.assertEquals(PaymentMethod.CARD, updated.getPaymentMethod());
        Assertions.assertEquals("CARD-002", updated.getReferenceNumber());
        Assertions.assertEquals("Adjusted courier fee including express surcharge", updated.getDescription());
    }

    @Test
    @Transactional
    void testDeleteDeactivateExpense() {
        ExpenseDto.CreateRequest createReq = ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("500.00"))
                .description("Temporary expense")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .build();

        ExpenseDto.Response created = expenseService.createExpense(createReq);
        Assertions.assertTrue(created.getActive());

        expenseService.deleteExpense(created.getId());

        ExpenseDto.Response fetched = expenseService.getExpenseById(created.getId());
        Assertions.assertFalse(fetched.getActive());
    }

    @Test
    @Transactional
    void testSearchAndFilterExpenses() {
        // Create 2 expenses with distinct descriptions
        expenseService.createExpense(ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("300.00"))
                .description("High-speed optical fiber monthly recharge " + runId)
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .referenceNumber("REF-FIBER-" + runId)
                .build());

        expenseService.createExpense(ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("120.00"))
                .description("Tea and snacks for client meeting " + runId)
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .referenceNumber("REF-PANTRY-" + runId)
                .build());

        // Search by keyword "optical fiber"
        Page<ExpenseDto.Response> searchResults = expenseService.getExpenses(
                testCategory.getId(),
                null,
                true,
                null,
                null,
                "optical fiber",
                PageRequest.of(0, 10));

        Assertions.assertEquals(1, searchResults.getTotalElements());
        Assertions.assertEquals("REF-FIBER-" + runId, searchResults.getContent().get(0).getReferenceNumber());

        // Filter by payment method CASH
        Page<ExpenseDto.Response> cashResults = expenseService.getExpenses(
                testCategory.getId(),
                PaymentMethod.CASH,
                true,
                null,
                null,
                runId,
                PageRequest.of(0, 10));

        Assertions.assertEquals(1, cashResults.getTotalElements());
        Assertions.assertEquals("REF-PANTRY-" + runId, cashResults.getContent().get(0).getReferenceNumber());
    }

    @Test
    @Transactional
    void testExpenseSummaryAndPeriodicReports() {
        LocalDate today = LocalDate.now();

        expenseService.createExpense(ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("1000.00"))
                .description("Equipment rent")
                .expenseDate(today)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .build());

        expenseService.createExpense(ExpenseDto.CreateRequest.builder()
                .categoryId(testCategory.getId())
                .amount(new BigDecimal("500.00"))
                .description("Fuel charges")
                .expenseDate(today)
                .paymentMethod(PaymentMethod.CASH)
                .build());

        // Daily summary
        ExpenseDto.SummaryResponse dailySummary = expenseService.getExpenseSummary("daily", today, today);
        Assertions.assertNotNull(dailySummary);
        Assertions.assertTrue(dailySummary.getTotalExpenses().compareTo(new BigDecimal("1500.00")) >= 0);
        Assertions.assertFalse(dailySummary.getCategoryBreakdowns().isEmpty());
        Assertions.assertFalse(dailySummary.getPeriodicBreakdowns().isEmpty());

        // Monthly summary
        ExpenseDto.SummaryResponse monthlySummary = expenseService.getExpenseSummary("monthly", today.withDayOfMonth(1), today);
        Assertions.assertNotNull(monthlySummary);
        Assertions.assertTrue(monthlySummary.getTotalExpenses().compareTo(BigDecimal.ZERO) > 0);

        // Yearly summary
        ExpenseDto.SummaryResponse yearlySummary = expenseService.getExpenseSummary("yearly", today.withDayOfYear(1), today);
        Assertions.assertNotNull(yearlySummary);
        Assertions.assertTrue(yearlySummary.getTotalExpenses().compareTo(BigDecimal.ZERO) > 0);
    }

    @Test
    @Transactional
    void testValidationRejectsInvalidAmount() {
        Assertions.assertThrows(BusinessRuleException.class, () -> {
            expenseService.createExpense(ExpenseDto.CreateRequest.builder()
                    .categoryId(testCategory.getId())
                    .amount(BigDecimal.ZERO) // Invalid 0 amount
                    .description("Invalid zero expense")
                    .expenseDate(LocalDate.now())
                    .paymentMethod(PaymentMethod.CASH)
                    .build());
        });
    }

    @Test
    @Transactional
    void testPreventDuplicateCategoryName() {
        Assertions.assertThrows(DuplicateResourceException.class, () -> {
            expenseService.createCategory(ExpenseDto.CategoryRequest.builder()
                    .name("Rent") // Already seeded in system
                    .description("Duplicate Rent attempt")
                    .build());
        });
    }
}
