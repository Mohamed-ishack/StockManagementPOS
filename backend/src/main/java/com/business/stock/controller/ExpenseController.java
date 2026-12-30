package com.business.stock.controller;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.ExpenseDto;
import com.business.stock.service.ExpenseService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    // --- EXPENSE CATEGORIES ---

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @GetMapping("/categories")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<ExpenseDto.CategoryResponse>>> getCategories() {
        List<ExpenseDto.CategoryResponse> list = expenseService.getAllActiveCategories();
        return ResponseEntity.ok(ApiResponse.ok(list, "Active expense categories retrieved successfully"));
    }

    @PostMapping("/categories")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.CategoryResponse>> createCategory(
            @Valid @RequestBody ExpenseDto.CategoryRequest request) {
        ExpenseDto.CategoryResponse response = expenseService.createCategory(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Expense category created successfully"));
    }

    @PutMapping("/categories/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.CategoryResponse>> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseDto.CategoryRequest request) {
        ExpenseDto.CategoryResponse response = expenseService.updateCategory(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Expense category updated successfully"));
    }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force) {
        expenseService.deleteCategory(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null, force ? "Expense category permanently deleted" : "Expense category deactivated successfully"));
    }

    // --- EXPENSES ---

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.Response>> createExpense(
            @Valid @RequestBody ExpenseDto.CreateRequest request) {
        ExpenseDto.Response response = expenseService.createExpense(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Expense recorded successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.Response>> getExpenseById(@PathVariable Long id) {
        ExpenseDto.Response response = expenseService.getExpenseById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Expense retrieved successfully"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.Response>> updateExpense(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseDto.UpdateRequest request) {
        ExpenseDto.Response response = expenseService.updateExpense(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Expense updated successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Page<ExpenseDto.Response>>> getExpenses(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String search,
            @PageableDefault(sort = "expenseDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<ExpenseDto.Response> page = expenseService.getExpenses(
                categoryId, paymentMethod, active, startDate, endDate, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Expenses retrieved successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteExpense(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force) {
        expenseService.deleteExpense(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null, force ? "Expense permanently deleted successfully" : "Expense deactivated successfully"));
    }

    // --- EXPENSE SUMMARY & REPORTS ---

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ExpenseDto.SummaryResponse>> getExpenseSummary(
            @RequestParam(required = false, defaultValue = "daily") String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        ExpenseDto.SummaryResponse response = expenseService.getExpenseSummary(period, startDate, endDate);
        return ResponseEntity.ok(ApiResponse.ok(response, "Expense summary retrieved successfully"));
    }
}
