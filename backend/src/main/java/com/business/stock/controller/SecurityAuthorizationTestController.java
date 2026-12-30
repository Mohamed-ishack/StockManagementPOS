package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class SecurityAuthorizationTestController {

    @GetMapping("/users/test")
    public ResponseEntity<ApiResponse<Map<String, String>>> testAdminOnly() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("module", "users", "access", "ADMIN_GRANTED")));
    }

    @GetMapping("/purchases/test")
    public ResponseEntity<ApiResponse<Map<String, String>>> testManager() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("module", "purchases", "access", "MANAGER_GRANTED")));
    }

    @GetMapping("/products/test")
    public ResponseEntity<ApiResponse<Map<String, String>>> testStaff() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("module", "products", "access", "STAFF_GRANTED")));
    }

    @GetMapping("/payments/test")
    public ResponseEntity<ApiResponse<Map<String, String>>> testCashier() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of("module", "payments", "access", "CASHIER_GRANTED")));
    }
}
