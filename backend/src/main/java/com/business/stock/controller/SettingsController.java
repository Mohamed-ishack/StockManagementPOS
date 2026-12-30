package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.BusinessSettingsDto;
import com.business.stock.service.BusinessSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/settings", "/api/v1/settings"})
public class SettingsController {

    private final BusinessSettingsService businessSettingsService;

    public SettingsController(BusinessSettingsService businessSettingsService) {
        this.businessSettingsService = businessSettingsService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<BusinessSettingsDto.Response>> getSettings() {
        BusinessSettingsDto.Response response = businessSettingsService.getSettings();
        return ResponseEntity.ok(ApiResponse.ok(response, "Business settings retrieved successfully"));
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BusinessSettingsDto.Response>> updateSettings(
            @Valid @RequestBody BusinessSettingsDto.Request request) {
        BusinessSettingsDto.Response response = businessSettingsService.updateSettings(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Business settings updated successfully"));
    }
}
