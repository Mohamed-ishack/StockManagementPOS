package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.DashboardDto;
import com.business.stock.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/dashboard", "/api/v1/dashboard"})
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardDto.SummaryResponse>> getDashboardSummary() {
        DashboardDto.SummaryResponse summary = dashboardService.getDashboardSummary();
        return ResponseEntity.ok(ApiResponse.ok(summary, "Dashboard summary metrics retrieved successfully"));
    }

    @GetMapping("/charts")
    public ResponseEntity<ApiResponse<DashboardDto.ChartsResponse>> getDashboardCharts() {
        DashboardDto.ChartsResponse charts = dashboardService.getDashboardCharts();
        return ResponseEntity.ok(ApiResponse.ok(charts, "Dashboard charts data retrieved successfully"));
    }
}
