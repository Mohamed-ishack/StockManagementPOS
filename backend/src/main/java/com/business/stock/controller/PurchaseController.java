package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.service.PurchaseService;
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
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<PurchaseDto.Response>> createPurchase(
            @Valid @RequestBody PurchaseDto.Request request) {
        PurchaseDto.Response response = purchaseService.createPurchase(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Purchase invoice created and inventory updated successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<PurchaseDto.Response>> getPurchaseById(@PathVariable Long id) {
        PurchaseDto.Response response = purchaseService.getPurchaseById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Purchase retrieved successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Page<PurchaseDto.Response>>> getPurchases(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) PurchaseStatus status,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(sort = "purchaseDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<PurchaseDto.Response> purchases = purchaseService.getPurchases(
                search, supplierId, status, paymentStatus, startDate, endDate, pageable);
        return ResponseEntity.ok(ApiResponse.ok(purchases, "Purchases retrieved successfully"));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PurchaseDto.Response>> cancelPurchase(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "Cancelled by user") String reason) {
        PurchaseDto.Response response = purchaseService.cancelPurchase(id, reason);
        return ResponseEntity.ok(ApiResponse.ok(response, "Purchase invoice cancelled and inventory reversed"));
    }
}
