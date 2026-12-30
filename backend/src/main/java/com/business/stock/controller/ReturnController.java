package com.business.stock.controller;

import com.business.stock.common.enums.ReturnStatus;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.ReturnDto;
import com.business.stock.service.ReturnService;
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

@RestController
@RequestMapping("/api/returns")
public class ReturnController {

    private final ReturnService returnService;

    // --- SALES RETURNS ---

    public ReturnController(ReturnService returnService) {
        this.returnService = returnService;
    }

    @PostMapping("/sales")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'CASHIER')")
    public ResponseEntity<ApiResponse<ReturnDto.SalesReturnResponse>> createSalesReturn(
            @Valid @RequestBody ReturnDto.SalesReturnRequest request) {
        ReturnDto.SalesReturnResponse response = returnService.createSalesReturn(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Sales return completed and stock updated successfully"));
    }

    @GetMapping("/sales/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<ReturnDto.SalesReturnResponse>> getSalesReturnById(@PathVariable Long id) {
        ReturnDto.SalesReturnResponse response = returnService.getSalesReturnById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Sales return retrieved successfully"));
    }

    @GetMapping("/sales")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<Page<ReturnDto.SalesReturnResponse>>> getSalesReturns(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long saleId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) ReturnStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(sort = "returnDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<ReturnDto.SalesReturnResponse> page = returnService.getSalesReturns(
                search, saleId, customerId, status, startDate, endDate, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Sales returns retrieved successfully"));
    }

    // --- PURCHASE RETURNS ---

    @PostMapping("/purchases")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ReturnDto.PurchaseReturnResponse>> createPurchaseReturn(
            @Valid @RequestBody ReturnDto.PurchaseReturnRequest request) {
        ReturnDto.PurchaseReturnResponse response = returnService.createPurchaseReturn(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Purchase return completed and stock debited successfully"));
    }

    @GetMapping("/purchases/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<ReturnDto.PurchaseReturnResponse>> getPurchaseReturnById(@PathVariable Long id) {
        ReturnDto.PurchaseReturnResponse response = returnService.getPurchaseReturnById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Purchase return retrieved successfully"));
    }

    @GetMapping("/purchases")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<ReturnDto.PurchaseReturnResponse>>> getPurchaseReturns(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long purchaseId,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) ReturnStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(sort = "returnDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<ReturnDto.PurchaseReturnResponse> page = returnService.getPurchaseReturns(
                search, purchaseId, supplierId, status, startDate, endDate, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Purchase returns retrieved successfully"));
    }
}
