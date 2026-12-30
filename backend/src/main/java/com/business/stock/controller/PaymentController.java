package com.business.stock.controller;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.PaymentDto;
import com.business.stock.service.PaymentService;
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
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<PaymentDto.Response>> recordPayment(
            @Valid @RequestBody PaymentDto.RecordPaymentRequest request) {
        PaymentDto.Response response = paymentService.recordPayment(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Payment recorded successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<PaymentDto.Response>> getPaymentById(@PathVariable Long id) {
        PaymentDto.Response response = paymentService.getPaymentById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Payment details retrieved successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<Page<PaymentDto.Response>>> getPaymentHistory(
            @RequestParam(required = false) String referenceType,
            @RequestParam(required = false) Long referenceId,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String search,
            @PageableDefault(sort = "paymentDate", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<PaymentDto.Response> page = paymentService.getPaymentHistory(
                referenceType, referenceId, paymentMethod, status, startDate, endDate, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Payment history retrieved successfully"));
    }

    @GetMapping("/customer/{customerId}/outstanding")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<PaymentDto.OutstandingBalanceResponse>> getCustomerOutstanding(
            @PathVariable Long customerId) {
        PaymentDto.OutstandingBalanceResponse response = paymentService.getCustomerOutstanding(customerId);
        return ResponseEntity.ok(ApiResponse.ok(response, "Customer outstanding balance retrieved successfully"));
    }

    @GetMapping("/supplier/{supplierId}/outstanding")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<PaymentDto.OutstandingBalanceResponse>> getSupplierOutstanding(
            @PathVariable Long supplierId) {
        PaymentDto.OutstandingBalanceResponse response = paymentService.getSupplierOutstanding(supplierId);
        return ResponseEntity.ok(ApiResponse.ok(response, "Supplier outstanding balance retrieved successfully"));
    }

    @PostMapping("/{id}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentDto.Response>> refundPayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentDto.RefundRequest request) {
        PaymentDto.Response response = paymentService.refundPayment(id, request.getReason());
        return ResponseEntity.ok(ApiResponse.ok(response, "Payment refunded and balances reversed successfully"));
    }
}
