package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.RazorpayDto;
import com.business.stock.service.RazorpayService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/razorpay")
public class RazorpayController {

    private final RazorpayService razorpayService;

    public RazorpayController(RazorpayService razorpayService) {
        this.razorpayService = razorpayService;
    }

    /**
     * Create a Razorpay Order for the given reference and amount.
     * Frontend will use the returned order ID to initialize the Razorpay checkout widget.
     */
    @PostMapping("/create-order")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<RazorpayDto.CreateOrderResponse>> createOrder(
            @Valid @RequestBody RazorpayDto.CreateOrderRequest request) {
        RazorpayDto.CreateOrderResponse response = razorpayService.createOrder(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Razorpay order created successfully"));
    }

    /**
     * Verify Razorpay payment signature and record the payment in the system ledger.
     * Called by the frontend after the Razorpay checkout succeeds.
     */
    @PostMapping("/verify-payment")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<RazorpayDto.VerifyPaymentResponse>> verifyPayment(
            @Valid @RequestBody RazorpayDto.VerifyPaymentRequest request) {
        RazorpayDto.VerifyPaymentResponse response = razorpayService.verifyAndRecordPayment(request);

        if (!response.isVerified()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.ok(response, response.getMessage()));
        }

        return ResponseEntity.ok(ApiResponse.ok(response, "Payment verified and recorded successfully"));
    }
}

