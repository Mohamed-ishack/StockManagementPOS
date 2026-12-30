package com.business.stock.controller;

import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.SaleDto;
import com.business.stock.service.SaleService;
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
@RequestMapping("/api/sales")
public class SaleController {

    private final SaleService saleService;

    public SaleController(SaleService saleService) {
        this.saleService = saleService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'CASHIER', 'STAFF')")
    public ResponseEntity<ApiResponse<SaleDto.Response>> createSale(
            @Valid @RequestBody SaleDto.Request request) {
        SaleDto.Response response = saleService.createSale(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Sale completed and stock deducted successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<SaleDto.Response>> getSaleById(@PathVariable Long id) {
        SaleDto.Response response = saleService.getSaleById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Sale retrieved successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<Page<SaleDto.Response>>> getSales(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) SaleStatus status,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(sort = "saleDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<SaleDto.Response> sales = saleService.getSales(
                search, customerId, status, paymentStatus, startDate, endDate, pageable);
        return ResponseEntity.ok(ApiResponse.ok(sales, "Sales retrieved successfully"));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<SaleDto.Response>> cancelSale(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "Cancelled by user") String reason) {
        SaleDto.Response response = saleService.cancelSale(id, reason);
        return ResponseEntity.ok(ApiResponse.ok(response, "Sale invoice voided and stock restored"));
    }
}
