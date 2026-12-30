package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.InvoiceDto;
import com.business.stock.service.JasperInvoiceService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping({"/api/invoices", "/api/v1/invoices"})
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
public class InvoiceController {

    private final JasperInvoiceService jasperInvoiceService;

    // Sales Invoice JSON details for print-friendly UI
    public InvoiceController(JasperInvoiceService jasperInvoiceService) {
        this.jasperInvoiceService = jasperInvoiceService;
    }

    @GetMapping("/sales/{id}")
    public ResponseEntity<ApiResponse<InvoiceDto.FullDetails>> getSalesInvoiceDetails(@PathVariable Long id) {
        InvoiceDto.FullDetails details = jasperInvoiceService.getSalesInvoiceDetails(id);
        return ResponseEntity.ok(ApiResponse.ok(details, "Sales invoice details retrieved successfully"));
    }

    // Sales Invoice PDF generated via JasperReports
    @GetMapping("/sales/{id}/pdf")
    public ResponseEntity<byte[]> downloadSalesInvoicePdf(@PathVariable Long id) {
        InvoiceDto.FullDetails details = jasperInvoiceService.getSalesInvoiceDetails(id);
        byte[] pdfBytes = jasperInvoiceService.generateSalesInvoicePdf(id);

        String filename = String.format("Invoice_%s.pdf", details.getInvoiceNumber());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }

    // Purchase Invoice JSON details for print-friendly UI
    @GetMapping("/purchases/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<InvoiceDto.FullDetails>> getPurchaseInvoiceDetails(@PathVariable Long id) {
        InvoiceDto.FullDetails details = jasperInvoiceService.getPurchaseInvoiceDetails(id);
        return ResponseEntity.ok(ApiResponse.ok(details, "Purchase invoice details retrieved successfully"));
    }

    // Purchase Invoice PDF generated via JasperReports
    @GetMapping("/purchases/{id}/pdf")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<byte[]> downloadPurchaseInvoicePdf(@PathVariable Long id) {
        InvoiceDto.FullDetails details = jasperInvoiceService.getPurchaseInvoiceDetails(id);
        byte[] pdfBytes = jasperInvoiceService.generatePurchaseInvoicePdf(id);

        String filename = String.format("PurchaseInvoice_%s.pdf", details.getInvoiceNumber());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
