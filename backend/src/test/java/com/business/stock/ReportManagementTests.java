package com.business.stock;

import com.business.stock.dto.ReportDto;
import com.business.stock.service.ReportService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDate;

@SpringBootTest
class ReportManagementTests {

    @Autowired
    private ReportService reportService;

    @Test
    void testGetSalesReport() {
        Page<ReportDto.SalesReportItem> page = reportService.getSalesReport(
                null, null, null, null, null, null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testGetPurchaseReport() {
        Page<ReportDto.PurchaseReportItem> page = reportService.getPurchaseReport(
                null, null, null, null, null, null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testGetStockReport() {
        Page<ReportDto.StockReportItem> page = reportService.getStockReport(
                null, null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testGetExpenseReport() {
        Page<ReportDto.ExpenseReportItem> page = reportService.getExpenseReport(
                null, null, null, null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testGetProfitReport() {
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(15);
        ReportDto.ProfitReportResponse profitReport = reportService.getProfitReport(start, end);
        Assertions.assertNotNull(profitReport);
        Assertions.assertNotNull(profitReport.getSummary());
        Assertions.assertNotNull(profitReport.getItems());
        Assertions.assertEquals(16, profitReport.getItems().size());
    }

    @Test
    void testGetCustomerOutstandingReport() {
        Page<ReportDto.CustomerOutstandingItem> page = reportService.getCustomerOutstandingReport(
                null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testGetSupplierOutstandingReport() {
        Page<ReportDto.SupplierOutstandingItem> page = reportService.getSupplierOutstandingReport(
                null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    @Test
    void testExportCsv() {
        byte[] csv = reportService.exportReport(
                ReportDto.ReportType.STOCK,
                ReportDto.ExportFormat.CSV,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(csv);
        Assertions.assertTrue(csv.length > 0);
    }

    @Test
    void testExportExcel() {
        byte[] excel = reportService.exportReport(
                ReportDto.ReportType.STOCK,
                ReportDto.ExportFormat.EXCEL,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(excel);
        Assertions.assertTrue(excel.length > 0);
    }

    @Test
    void testExportPdf() {
        byte[] pdf = reportService.exportReport(
                ReportDto.ReportType.STOCK,
                ReportDto.ExportFormat.PDF,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(pdf);
        Assertions.assertTrue(pdf.length > 0);
    }

    @Test
    void testExportProfitPdfAndExcel() {
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(7);
        byte[] pdf = reportService.exportReport(
                ReportDto.ReportType.PROFIT,
                ReportDto.ExportFormat.PDF,
                start, end, null, null, null, null, null);
        Assertions.assertNotNull(pdf);
        Assertions.assertTrue(pdf.length > 0);

        byte[] excel = reportService.exportReport(
                ReportDto.ReportType.PROFIT,
                ReportDto.ExportFormat.EXCEL,
                start, end, null, null, null, null, null);
        Assertions.assertNotNull(excel);
        Assertions.assertTrue(excel.length > 0);
    }

    @Test
    void testGetReportSummary() {
        ReportDto.FilterRequest filter = ReportDto.FilterRequest.builder()
                .startDate(LocalDate.now().minusDays(30))
                .endDate(LocalDate.now())
                .build();
        ReportDto.SummaryMetrics summary = reportService.getReportSummary(filter);
        Assertions.assertNotNull(summary);
        Assertions.assertNotNull(summary.getTotalSales());
        Assertions.assertNotNull(summary.getTotalPurchases());
        Assertions.assertNotNull(summary.getCurrentStockValue());
        Assertions.assertNotNull(summary.getTotalExpenses());
        Assertions.assertNotNull(summary.getNetProfit());
        Assertions.assertNotNull(summary.getCashSales());
        Assertions.assertNotNull(summary.getUpiSales());
        Assertions.assertNotNull(summary.getCardSales());
    }

    @Test
    void testExportSalesPdfAndExcelAndCsv() {
        byte[] csv = reportService.exportReport(
                ReportDto.ReportType.SALES,
                ReportDto.ExportFormat.CSV,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(csv);
        Assertions.assertTrue(csv.length > 0);

        byte[] excel = reportService.exportReport(
                ReportDto.ReportType.SALES,
                ReportDto.ExportFormat.EXCEL,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(excel);
        Assertions.assertTrue(excel.length > 0);

        byte[] pdf = reportService.exportReport(
                ReportDto.ReportType.SALES,
                ReportDto.ExportFormat.PDF,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(pdf);
        Assertions.assertTrue(pdf.length > 0);
    }

    @Test
    void testExportPurchasePdfAndExcelAndCsv() {
        byte[] csv = reportService.exportReport(
                ReportDto.ReportType.PURCHASE,
                ReportDto.ExportFormat.CSV,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(csv);
        Assertions.assertTrue(csv.length > 0);

        byte[] excel = reportService.exportReport(
                ReportDto.ReportType.PURCHASE,
                ReportDto.ExportFormat.EXCEL,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(excel);
        Assertions.assertTrue(excel.length > 0);

        byte[] pdf = reportService.exportReport(
                ReportDto.ReportType.PURCHASE,
                ReportDto.ExportFormat.PDF,
                null, null, null, null, null, null, null);
        Assertions.assertNotNull(pdf);
        Assertions.assertTrue(pdf.length > 0);
    }
}
