package com.business.stock.controller;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.ReportDto;
import com.business.stock.service.ReportService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Slf4j
@RestController
@RequestMapping({"/api/reports", "/api/v1/reports"})
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
public class ReportController {

    private final ReportService reportService;

    // 0. Summary Metrics for Small Business Dashboard
    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<ReportDto.SummaryMetrics>> getReportSummary(
            @ModelAttribute ReportDto.FilterRequest filter) {
        ReportDto.SummaryMetrics summary = reportService.getReportSummary(filter);
        return ResponseEntity.ok(ApiResponse.ok(summary, "Report summary metrics retrieved successfully"));
    }

    // 1. Sales Report
    @GetMapping("/sales")
    public ResponseEntity<ApiResponse<Page<ReportDto.SalesReportItem>>> getSalesReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.SalesReportItem> result = reportService.getSalesReport(
                startDate, endDate, productId, categoryId, customerId, paymentMethod, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Sales report retrieved successfully"));
    }

    // 2. Purchase Report
    @GetMapping("/purchases")
    public ResponseEntity<ApiResponse<Page<ReportDto.PurchaseReportItem>>> getPurchaseReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.PurchaseReportItem> result = reportService.getPurchaseReport(
                startDate, endDate, productId, categoryId, supplierId, paymentMethod, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Purchase report retrieved successfully"));
    }

    // 3. Stock Report
    @GetMapping("/stock")
    public ResponseEntity<ApiResponse<Page<ReportDto.StockReportItem>>> getStockReport(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.StockReportItem> result = reportService.getStockReport(productId, categoryId, brandId, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Stock report retrieved successfully"));
    }

    // 4. Expense Report
    @GetMapping("/expenses")
    public ResponseEntity<ApiResponse<Page<ReportDto.ExpenseReportItem>>> getExpenseReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.ExpenseReportItem> result = reportService.getExpenseReport(
                startDate, endDate, categoryId, paymentMethod, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Expense report retrieved successfully"));
    }

    // 5. Profit Report
    @GetMapping("/profit")
    public ResponseEntity<ApiResponse<ReportDto.ProfitReportResponse>> getProfitReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        ReportDto.ProfitReportResponse result = reportService.getProfitReport(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.ok(result, "Profit report retrieved successfully"));
    }

    // 6. Customer Outstanding Report
    @GetMapping("/customer-outstanding")
    public ResponseEntity<ApiResponse<Page<ReportDto.CustomerOutstandingItem>>> getCustomerOutstandingReport(
            @RequestParam(required = false) Long customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.CustomerOutstandingItem> result = reportService.getCustomerOutstandingReport(customerId, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Customer outstanding report retrieved successfully"));
    }

    // 7. Supplier Outstanding Report
    @GetMapping("/supplier-outstanding")
    public ResponseEntity<ApiResponse<Page<ReportDto.SupplierOutstandingItem>>> getSupplierOutstandingReport(
            @RequestParam(required = false) Long supplierId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size);
        Page<ReportDto.SupplierOutstandingItem> result = reportService.getSupplierOutstandingReport(supplierId, pageable);
        return ResponseEntity.ok(ApiResponse.ok(result, "Supplier outstanding report retrieved successfully"));
    }

    // 8. Centralized Export Endpoint (PDF, Excel, CSV)
    @GetMapping("/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam ReportDto.ReportType reportType,
            @RequestParam ReportDto.ExportFormat format,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) PaymentMethod paymentMethod) {

        log.info("Generating report export: type={}, format={}", reportType, format);
        byte[] fileBytes = reportService.exportReport(
                reportType, format, startDate, endDate, productId, categoryId, brandId, search, supplierId, customerId, paymentMethod);

        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
        String extension = switch (format) {
            case CSV -> "csv";
            case EXCEL -> "xlsx";
            case PDF -> "pdf";
        };
        String filename = String.format("%s_report_%s.%s", reportType.name().toLowerCase(), timestamp, extension);

        MediaType mediaType = switch (format) {
            case CSV -> MediaType.parseMediaType("text/csv; charset=UTF-8");
            case EXCEL -> MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            case PDF -> MediaType.APPLICATION_PDF;
        };

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
                .contentType(mediaType)
                .body(fileBytes);
    }
}
