package com.business.stock.controller;

import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.StockDto;
import com.business.stock.service.StockService;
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

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<Page<StockDto.ProductStockResponse>>> getCurrentStock(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @PageableDefault(sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<StockDto.ProductStockResponse> page = stockService.getCurrentStock(search, categoryId, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Current stock retrieved successfully"));
    }

    @GetMapping("/{productId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<StockDto.ProductStockResponse>> getProductStock(
            @PathVariable Long productId) {
        StockDto.ProductStockResponse response = stockService.getProductStock(productId);
        return ResponseEntity.ok(ApiResponse.ok(response, "Product stock retrieved successfully"));
    }

    @GetMapping("/low-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<StockDto.ProductStockResponse>>> getLowStock(
            @PageableDefault(page = 0, size = 20) Pageable pageable) {
        Page<StockDto.ProductStockResponse> page = stockService.getLowStockProducts(pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Low stock products retrieved successfully"));
    }

    @GetMapping("/out-of-stock")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<StockDto.ProductStockResponse>>> getOutOfStock(
            @PageableDefault(page = 0, size = 20) Pageable pageable) {
        Page<StockDto.ProductStockResponse> page = stockService.getOutOfStockProducts(pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Out of stock products retrieved successfully"));
    }

    @GetMapping("/valuation")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<StockDto.ValuationSummaryResponse>> getStockValuation() {
        StockDto.ValuationSummaryResponse response = stockService.getStockValuationSummary();
        return ResponseEntity.ok(ApiResponse.ok(response, "Stock valuation summary retrieved successfully"));
    }

    @GetMapping("/movements")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<StockDto.MovementResponse>>> getStockMovements(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) StockMovementType movementType,
            @RequestParam(required = false) String referenceType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false) String search,
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<StockDto.MovementResponse> page = stockService.getStockMovements(
                productId, movementType, referenceType, startDate, endDate, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Stock movements retrieved successfully"));
    }

    @GetMapping("/{productId}/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<StockDto.MovementResponse>>> getProductHistory(
            @PathVariable Long productId,
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<StockDto.MovementResponse> page = stockService.getProductStockHistory(productId, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Product stock history retrieved successfully"));
    }

    @PostMapping("/adjustment")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<StockDto.MovementResponse>> adjustStock(
            @Valid @RequestBody StockDto.AdjustmentRequest request) {
        StockDto.MovementResponse response = stockService.adjustStock(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Stock adjusted and movement ledger updated successfully"));
    }
}
