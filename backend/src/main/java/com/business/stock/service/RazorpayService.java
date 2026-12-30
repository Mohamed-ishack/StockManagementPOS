package com.business.stock.service;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.config.RazorpayConfig;
import com.business.stock.dto.PaymentDto;
import com.business.stock.dto.RazorpayDto;
import com.business.stock.exception.BusinessRuleException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

@Slf4j
@Service
public class RazorpayService {

    private final RazorpayClient razorpayClient;
    private final RazorpayConfig razorpayConfig;
    private final PaymentService paymentService;

    public RazorpayService(RazorpayClient razorpayClient,
                           RazorpayConfig razorpayConfig,
                           PaymentService paymentService) {
        this.razorpayClient = razorpayClient;
        this.razorpayConfig = razorpayConfig;
        this.paymentService = paymentService;
    }

    /**
     * Create a Razorpay Order for the requested amount.
     * Razorpay expects amount in the smallest currency unit (paise for INR).
     */
    public RazorpayDto.CreateOrderResponse createOrder(RazorpayDto.CreateOrderRequest request) {
        log.info("Creating Razorpay order for {} #{}, amount: {}",
                request.getReferenceType(), request.getReferenceId(), request.getAmount());

        BigDecimal amount = request.getAmount().setScale(2, RoundingMode.HALF_UP);

        // Convert to paise (smallest currency unit): ₹100.50 -> 10050
        int amountInPaise = amount.multiply(BigDecimal.valueOf(100)).intValue();

        if (amountInPaise < 100) {
            throw new BusinessRuleException("Minimum Razorpay payment amount is ₹1.00");
        }

        try {
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountInPaise);
            orderRequest.put("currency", razorpayConfig.getCurrency());
            orderRequest.put("receipt", buildReceipt(request.getReferenceType(), request.getReferenceId()));
            orderRequest.put("payment_capture", 1); // Auto-capture payment

            JSONObject notes = new JSONObject();
            notes.put("reference_type", request.getReferenceType());
            notes.put("reference_id", request.getReferenceId());
            if (request.getNotes() != null && !request.getNotes().isBlank()) {
                notes.put("user_notes", request.getNotes());
            }
            orderRequest.put("notes", notes);

            Order order = razorpayClient.orders.create(orderRequest);

            log.info("Razorpay order created: {}", order.get("id"));

            return RazorpayDto.CreateOrderResponse.builder()
                    .razorpayOrderId(order.get("id"))
                    .amount(amount)
                    .currency(razorpayConfig.getCurrency())
                    .razorpayKeyId(razorpayConfig.getKeyId())
                    .companyName(razorpayConfig.getCompanyName())
                    .referenceType(request.getReferenceType())
                    .referenceId(request.getReferenceId())
                    .referenceLabel(request.getReferenceType() + " #" + request.getReferenceId())
                    .build();

        } catch (RazorpayException e) {
            log.error("Failed to create Razorpay order: {}", e.getMessage(), e);
            throw new BusinessRuleException("Failed to create Razorpay payment order: " + e.getMessage());
        }
    }

    /**
     * Verify the Razorpay payment signature and, if valid, record the payment
     * in the system using the existing PaymentService ledger flow.
     */
    @Transactional
    public RazorpayDto.VerifyPaymentResponse verifyAndRecordPayment(RazorpayDto.VerifyPaymentRequest request) {
        log.info("Verifying Razorpay payment - orderId: {}, paymentId: {}",
                request.getRazorpayOrderId(), request.getRazorpayPaymentId());

        // Step 1: Verify the payment signature cryptographically
        boolean isValid;
        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", request.getRazorpayOrderId());
            attributes.put("razorpay_payment_id", request.getRazorpayPaymentId());
            attributes.put("razorpay_signature", request.getRazorpaySignature());

            isValid = Utils.verifyPaymentSignature(attributes, razorpayConfig.getKeySecret());
        } catch (RazorpayException e) {
            log.error("Razorpay signature verification failed: {}", e.getMessage(), e);
            return RazorpayDto.VerifyPaymentResponse.builder()
                    .verified(false)
                    .razorpayPaymentId(request.getRazorpayPaymentId())
                    .message("Payment signature verification failed. Payment not recorded.")
                    .build();
        }

        if (!isValid) {
            log.warn("Invalid Razorpay signature for paymentId: {}", request.getRazorpayPaymentId());
            return RazorpayDto.VerifyPaymentResponse.builder()
                    .verified(false)
                    .razorpayPaymentId(request.getRazorpayPaymentId())
                    .message("Invalid payment signature. Possible tampering detected.")
                    .build();
        }

        // Step 2: Fetch the payment amount from Razorpay order
        BigDecimal paymentAmount;
        try {
            Order order = razorpayClient.orders.fetch(request.getRazorpayOrderId());
            int amountPaise = order.get("amount");
            paymentAmount = BigDecimal.valueOf(amountPaise).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } catch (RazorpayException e) {
            log.error("Failed to fetch Razorpay order details: {}", e.getMessage(), e);
            throw new BusinessRuleException("Failed to verify payment amount from Razorpay: " + e.getMessage());
        }

        // Step 3: Record the payment using the existing PaymentService
        String notes = "Razorpay Online Payment";
        if (request.getNotes() != null && !request.getNotes().isBlank()) {
            notes += " | " + request.getNotes().trim();
        }

        PaymentDto.RecordPaymentRequest paymentRequest = PaymentDto.RecordPaymentRequest.builder()
                .paymentMethod(PaymentMethod.RAZORPAY)
                .amount(paymentAmount)
                .paymentDate(LocalDate.now())
                .referenceType(request.getReferenceType().trim().toUpperCase())
                .referenceId(request.getReferenceId())
                .transactionId(request.getRazorpayPaymentId())
                .notes(notes)
                .build();

        PaymentDto.Response paymentResponse = paymentService.recordPayment(paymentRequest);

        log.info("Razorpay payment verified and recorded: {} -> {}",
                request.getRazorpayPaymentId(), paymentResponse.getPaymentNumber());

        return RazorpayDto.VerifyPaymentResponse.builder()
                .verified(true)
                .paymentNumber(paymentResponse.getPaymentNumber())
                .razorpayPaymentId(request.getRazorpayPaymentId())
                .amount(paymentAmount)
                .referenceType(paymentResponse.getReferenceType())
                .referenceId(paymentResponse.getReferenceId())
                .referenceLabel(paymentResponse.getReferenceLabel())
                .status(paymentResponse.getStatus().name())
                .message("Payment verified and recorded successfully")
                .build();
    }

    private String buildReceipt(String referenceType, Long referenceId) {
        String prefix = referenceType.length() > 4 ? referenceType.substring(0, 4) : referenceType;
        return "rcpt_" + prefix + "_" + referenceId + "_" + System.currentTimeMillis();
    }
}

