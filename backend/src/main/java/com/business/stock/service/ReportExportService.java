package com.business.stock.service;

import com.business.stock.dto.ReportDto;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.*;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
public class ReportExportService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    // ==========================================
    // CSV EXPORT
    // ==========================================
    public byte[] exportToCsv(ReportDto.ReportType type, List<?> items) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            // Write UTF-8 BOM
            out.write(0xEF);
            out.write(0xBB);
            out.write(0xBF);

            PrintWriter writer = new PrintWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));

            switch (type) {
                case SALES -> {
                    writer.println("Invoice Number,Date,Customer,Product,Category,Quantity,Unit Price,Discount,Tax,Total,Payment Status");
                    for (Object obj : items) {
                        ReportDto.SalesReportItem item = (ReportDto.SalesReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(item.getInvoiceNumber()),
                                escapeCsv(formatDate(item.getDate())),
                                escapeCsv(item.getCustomerName()),
                                escapeCsv(item.getProductName()),
                                escapeCsv(item.getCategoryName()),
                                formatNumber(item.getQuantity()),
                                formatNumber(item.getUnitPrice()),
                                formatNumber(item.getDiscount()),
                                formatNumber(item.getTaxAmount()),
                                formatNumber(item.getTotal()),
                                escapeCsv(item.getPaymentStatus())
                        ));
                    }
                }
                case PURCHASE -> {
                    writer.println("Invoice Number,Date,Supplier,Product,Category,Quantity,Purchase Price,Discount,Tax,Total,Payment Status");
                    for (Object obj : items) {
                        ReportDto.PurchaseReportItem item = (ReportDto.PurchaseReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(item.getInvoiceNumber()),
                                escapeCsv(formatDate(item.getDate())),
                                escapeCsv(item.getSupplierName()),
                                escapeCsv(item.getProductName()),
                                escapeCsv(item.getCategoryName()),
                                formatNumber(item.getQuantity()),
                                formatNumber(item.getUnitPrice()),
                                formatNumber(item.getDiscount()),
                                formatNumber(item.getTaxAmount()),
                                formatNumber(item.getTotal()),
                                escapeCsv(item.getPaymentStatus())
                        ));
                    }
                }
                case STOCK -> {
                    writer.println("SKU,Product Name,Category,Brand,Unit,Current Stock,Min Stock,Purchase Price,Selling Price,Stock Value (Cost),Stock Value (Retail),Status");
                    for (Object obj : items) {
                        ReportDto.StockReportItem item = (ReportDto.StockReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(item.getSku()),
                                escapeCsv(item.getProductName()),
                                escapeCsv(item.getCategoryName()),
                                escapeCsv(item.getBrandName()),
                                escapeCsv(item.getUnitName()),
                                formatNumber(item.getCurrentStock()),
                                formatNumber(item.getMinimumStock()),
                                formatNumber(item.getPurchasePrice()),
                                formatNumber(item.getSellingPrice()),
                                formatNumber(item.getStockValueAtCost()),
                                formatNumber(item.getStockValueAtRetail()),
                                escapeCsv(item.getStatus())
                        ));
                    }
                }
                case EXPENSE -> {
                    writer.println("Date,Category,Description,Reference Number,Payment Method,Amount,Created By");
                    for (Object obj : items) {
                        ReportDto.ExpenseReportItem item = (ReportDto.ExpenseReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(formatDate(item.getDate())),
                                escapeCsv(item.getCategoryName()),
                                escapeCsv(item.getDescription()),
                                escapeCsv(item.getReferenceNumber()),
                                escapeCsv(item.getPaymentMethod()),
                                formatNumber(item.getAmount()),
                                escapeCsv(item.getCreatedBy())
                        ));
                    }
                }
                case PROFIT -> {
                    writer.println("Date,Sales Amount,COGS,Gross Profit,Operating Expenses,Net Profit");
                    for (Object obj : items) {
                        ReportDto.ProfitReportItem item = (ReportDto.ProfitReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(formatDate(item.getDate())),
                                formatNumber(item.getSalesAmount()),
                                formatNumber(item.getCogsAmount()),
                                formatNumber(item.getGrossProfit()),
                                formatNumber(item.getExpenseAmount()),
                                formatNumber(item.getNetProfit())
                        ));
                    }
                }
                case CUSTOMER_OUTSTANDING -> {
                    writer.println("Customer ID,Customer Name,Phone,Email,Total Sales,Total Paid,Outstanding Balance,Status");
                    for (Object obj : items) {
                        ReportDto.CustomerOutstandingItem item = (ReportDto.CustomerOutstandingItem) obj;
                        writer.println(String.join(",",
                                String.valueOf(item.getCustomerId()),
                                escapeCsv(item.getCustomerName()),
                                escapeCsv(item.getPhone()),
                                escapeCsv(item.getEmail()),
                                formatNumber(item.getTotalSales()),
                                formatNumber(item.getTotalPaid()),
                                formatNumber(item.getOutstandingBalance()),
                                escapeCsv(item.getStatus())
                        ));
                    }
                }
                case SUPPLIER_OUTSTANDING -> {
                    writer.println("Supplier ID,Supplier Name,Company Name,Phone,Email,Total Purchases,Total Paid,Outstanding Balance,Status");
                    for (Object obj : items) {
                        ReportDto.SupplierOutstandingItem item = (ReportDto.SupplierOutstandingItem) obj;
                        writer.println(String.join(",",
                                String.valueOf(item.getSupplierId()),
                                escapeCsv(item.getSupplierName()),
                                escapeCsv(item.getCompanyName()),
                                escapeCsv(item.getPhone()),
                                escapeCsv(item.getEmail()),
                                formatNumber(item.getTotalPurchases()),
                                formatNumber(item.getTotalPaid()),
                                formatNumber(item.getOutstandingBalance()),
                                escapeCsv(item.getStatus())
                        ));
                    }
                }
                case PAYMENT -> {
                    writer.println("Payment #,Date,Type,Reference,Payment Method,Amount,Status,Transaction ID,Created By");
                    for (Object obj : items) {
                        ReportDto.PaymentReportItem item = (ReportDto.PaymentReportItem) obj;
                        writer.println(String.join(",",
                                escapeCsv(item.getPaymentNumber()),
                                escapeCsv(formatDate(item.getDate())),
                                escapeCsv(item.getReferenceType()),
                                escapeCsv(item.getReferenceLabel()),
                                escapeCsv(item.getPaymentMethod()),
                                formatNumber(item.getAmount()),
                                escapeCsv(item.getStatus()),
                                escapeCsv(item.getTransactionId()),
                                escapeCsv(item.getCreatedBy())
                        ));
                    }
                }
            }
            writer.flush();
            return out.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate CSV export for {}", type, e);
            throw new RuntimeException("CSV export generation failed: " + e.getMessage(), e);
        }
    }

    // ==========================================
    // EXCEL EXPORT (.xlsx)
    // ==========================================
    public byte[] exportToExcel(ReportDto.ReportType type, List<?> items, String reportTitle) {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet(type.name().replace("_", " "));

            // Styles
            org.apache.poi.ss.usermodel.Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerFont.setFontHeightInPoints((short) 11);

            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.INDIGO.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);
            headerStyle.setBorderBottom(BorderStyle.THIN);
            headerStyle.setBorderTop(BorderStyle.THIN);
            headerStyle.setBorderLeft(BorderStyle.THIN);
            headerStyle.setBorderRight(BorderStyle.THIN);

            CellStyle dataStyle = workbook.createCellStyle();
            dataStyle.setBorderBottom(BorderStyle.THIN);
            dataStyle.setBorderTop(BorderStyle.THIN);
            dataStyle.setBorderLeft(BorderStyle.THIN);
            dataStyle.setBorderRight(BorderStyle.THIN);

            CellStyle numberStyle = workbook.createCellStyle();
            numberStyle.cloneStyleFrom(dataStyle);
            numberStyle.setAlignment(HorizontalAlignment.RIGHT);

            String[] headers;
            switch (type) {
                case SALES, INVOICE -> headers = new String[]{"Invoice #", "Date", "Customer", "Product", "Category", "Quantity", "Unit Price", "Discount", "Tax", "Total", "Payment Status"};
                case PURCHASE -> headers = new String[]{"Invoice #", "Date", "Supplier", "Product", "Category", "Quantity", "Purchase Price", "Discount", "Tax", "Total", "Payment Status"};
                case STOCK, PRODUCT -> headers = new String[]{"SKU", "Product Name", "Category", "Brand", "Unit", "Current Stock", "Min Stock", "Purchase Price", "Selling Price", "Valuation (Cost)", "Valuation (Retail)", "Status"};
                case EXPENSE -> headers = new String[]{"Date", "Category", "Description", "Reference #", "Payment Method", "Amount", "Created By"};
                case PROFIT -> headers = new String[]{"Date", "Sales Amount", "COGS", "Gross Profit", "Operating Expenses", "Net Profit"};
                case CUSTOMER, CUSTOMER_OUTSTANDING -> headers = new String[]{"Customer ID", "Customer Name", "Phone", "Email", "Total Sales", "Total Paid", "Outstanding Balance", "Status"};
                case SUPPLIER, SUPPLIER_OUTSTANDING -> headers = new String[]{"Supplier ID", "Supplier Name", "Company Name", "Phone", "Email", "Total Purchases", "Total Paid", "Outstanding Balance", "Status"};
                case PAYMENT -> headers = new String[]{"Payment #", "Date", "Type", "Reference", "Payment Method", "Amount", "Status", "Transaction ID", "Created By"};
                default -> headers = new String[]{"Data"};
            }

            // Create Header Row
            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // Populate Data Rows
            int rowIdx = 1;
            for (Object obj : items) {
                Row row = sheet.createRow(rowIdx++);
                int colIdx = 0;

                if (obj instanceof ReportDto.SalesReportItem item) {
                    createCell(row, colIdx++, item.getInvoiceNumber(), dataStyle);
                    createCell(row, colIdx++, formatDate(item.getDate()), dataStyle);
                    createCell(row, colIdx++, item.getCustomerName(), dataStyle);
                    createCell(row, colIdx++, item.getProductName(), dataStyle);
                    createCell(row, colIdx++, item.getCategoryName(), dataStyle);
                    createNumericCell(row, colIdx++, item.getQuantity(), numberStyle);
                    createNumericCell(row, colIdx++, item.getUnitPrice(), numberStyle);
                    createNumericCell(row, colIdx++, item.getDiscount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTaxAmount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTotal(), numberStyle);
                    createCell(row, colIdx++, item.getPaymentStatus(), dataStyle);
                } else if (obj instanceof ReportDto.PurchaseReportItem item) {
                    createCell(row, colIdx++, item.getInvoiceNumber(), dataStyle);
                    createCell(row, colIdx++, formatDate(item.getDate()), dataStyle);
                    createCell(row, colIdx++, item.getSupplierName(), dataStyle);
                    createCell(row, colIdx++, item.getProductName(), dataStyle);
                    createCell(row, colIdx++, item.getCategoryName(), dataStyle);
                    createNumericCell(row, colIdx++, item.getQuantity(), numberStyle);
                    createNumericCell(row, colIdx++, item.getUnitPrice(), numberStyle);
                    createNumericCell(row, colIdx++, item.getDiscount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTaxAmount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTotal(), numberStyle);
                    createCell(row, colIdx++, item.getPaymentStatus(), dataStyle);
                } else if (obj instanceof ReportDto.StockReportItem item) {
                    createCell(row, colIdx++, item.getSku(), dataStyle);
                    createCell(row, colIdx++, item.getProductName(), dataStyle);
                    createCell(row, colIdx++, item.getCategoryName(), dataStyle);
                    createCell(row, colIdx++, item.getBrandName(), dataStyle);
                    createCell(row, colIdx++, item.getUnitName(), dataStyle);
                    createNumericCell(row, colIdx++, item.getCurrentStock(), numberStyle);
                    createNumericCell(row, colIdx++, item.getMinimumStock(), numberStyle);
                    createNumericCell(row, colIdx++, item.getPurchasePrice(), numberStyle);
                    createNumericCell(row, colIdx++, item.getSellingPrice(), numberStyle);
                    createNumericCell(row, colIdx++, item.getStockValueAtCost(), numberStyle);
                    createNumericCell(row, colIdx++, item.getStockValueAtRetail(), numberStyle);
                    createCell(row, colIdx++, item.getStatus(), dataStyle);
                } else if (obj instanceof ReportDto.ExpenseReportItem item) {
                    createCell(row, colIdx++, formatDate(item.getDate()), dataStyle);
                    createCell(row, colIdx++, item.getCategoryName(), dataStyle);
                    createCell(row, colIdx++, item.getDescription(), dataStyle);
                    createCell(row, colIdx++, item.getReferenceNumber(), dataStyle);
                    createCell(row, colIdx++, item.getPaymentMethod(), dataStyle);
                    createNumericCell(row, colIdx++, item.getAmount(), numberStyle);
                    createCell(row, colIdx++, item.getCreatedBy(), dataStyle);
                } else if (obj instanceof ReportDto.ProfitReportItem item) {
                    createCell(row, colIdx++, formatDate(item.getDate()), dataStyle);
                    createNumericCell(row, colIdx++, item.getSalesAmount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getCogsAmount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getGrossProfit(), numberStyle);
                    createNumericCell(row, colIdx++, item.getExpenseAmount(), numberStyle);
                    createNumericCell(row, colIdx++, item.getNetProfit(), numberStyle);
                } else if (obj instanceof ReportDto.CustomerOutstandingItem item) {
                    createNumericCell(row, colIdx++, BigDecimal.valueOf(item.getCustomerId()), numberStyle);
                    createCell(row, colIdx++, item.getCustomerName(), dataStyle);
                    createCell(row, colIdx++, item.getPhone(), dataStyle);
                    createCell(row, colIdx++, item.getEmail(), dataStyle);
                    createNumericCell(row, colIdx++, item.getTotalSales(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTotalPaid(), numberStyle);
                    createNumericCell(row, colIdx++, item.getOutstandingBalance(), numberStyle);
                    createCell(row, colIdx++, item.getStatus(), dataStyle);
                } else if (obj instanceof ReportDto.SupplierOutstandingItem item) {
                    createNumericCell(row, colIdx++, BigDecimal.valueOf(item.getSupplierId()), numberStyle);
                    createCell(row, colIdx++, item.getSupplierName(), dataStyle);
                    createCell(row, colIdx++, item.getCompanyName(), dataStyle);
                    createCell(row, colIdx++, item.getPhone(), dataStyle);
                    createCell(row, colIdx++, item.getEmail(), dataStyle);
                    createNumericCell(row, colIdx++, item.getTotalPurchases(), numberStyle);
                    createNumericCell(row, colIdx++, item.getTotalPaid(), numberStyle);
                    createNumericCell(row, colIdx++, item.getOutstandingBalance(), numberStyle);
                    createCell(row, colIdx++, item.getStatus(), dataStyle);
                } else if (obj instanceof ReportDto.PaymentReportItem item) {
                    createCell(row, colIdx++, item.getPaymentNumber(), dataStyle);
                    createCell(row, colIdx++, formatDate(item.getDate()), dataStyle);
                    createCell(row, colIdx++, item.getReferenceType(), dataStyle);
                    createCell(row, colIdx++, item.getReferenceLabel(), dataStyle);
                    createCell(row, colIdx++, item.getPaymentMethod(), dataStyle);
                    createNumericCell(row, colIdx++, item.getAmount(), numberStyle);
                    createCell(row, colIdx++, item.getStatus(), dataStyle);
                    createCell(row, colIdx++, item.getTransactionId(), dataStyle);
                    createCell(row, colIdx++, item.getCreatedBy(), dataStyle);
                }
            }

            // Auto-size columns
            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate Excel export for {}", type, e);
            throw new RuntimeException("Excel export generation failed: " + e.getMessage(), e);
        }
    }

    // ==========================================
    // PDF EXPORT
    // ==========================================
    public byte[] exportToPdf(ReportDto.ReportType type, List<?> items, String reportTitle) {
        Document document = new Document(PageSize.A4.rotate(), 15, 15, 20, 20);
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Fonts
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(30, 41, 59));
            Font subTitleFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(100, 116, 139));
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(30, 41, 59));

            // Title Header
            Paragraph titlePara = new Paragraph(reportTitle != null ? reportTitle : (type.name().replace("_", " ") + " Report"), titleFont);
            titlePara.setAlignment(Element.ALIGN_CENTER);
            titlePara.setSpacingAfter(4);
            document.add(titlePara);

            Paragraph metaPara = new Paragraph("Generated on: " + LocalDateTime.now().format(TS_FMT) + " • Stock Management System Enterprise", subTitleFont);
            metaPara.setAlignment(Element.ALIGN_CENTER);
            metaPara.setSpacingAfter(15);
            document.add(metaPara);

            String[] headers;
            switch (type) {
                case SALES, INVOICE -> headers = new String[]{"Invoice #", "Date", "Customer", "Product", "Category", "Qty", "Unit Price", "Disc", "Tax", "Total", "Status"};
                case PURCHASE -> headers = new String[]{"Invoice #", "Date", "Supplier", "Product", "Category", "Qty", "Price", "Disc", "Tax", "Total", "Status"};
                case STOCK, PRODUCT -> headers = new String[]{"SKU", "Product Name", "Category", "Brand", "Unit", "Stock", "Min", "Cost", "Price", "Val (Cost)", "Val (Retail)", "Status"};
                case EXPENSE -> headers = new String[]{"Date", "Category", "Description", "Ref #", "Method", "Amount", "Created By"};
                case PROFIT -> headers = new String[]{"Date", "Sales", "COGS", "Gross Profit", "Expenses", "Net Profit"};
                case CUSTOMER, CUSTOMER_OUTSTANDING -> headers = new String[]{"ID", "Customer Name", "Phone", "Email", "Total Sales", "Total Paid", "Balance", "Status"};
                case SUPPLIER, SUPPLIER_OUTSTANDING -> headers = new String[]{"ID", "Supplier Name", "Company", "Phone", "Email", "Purchases", "Paid", "Balance", "Status"};
                case PAYMENT -> headers = new String[]{"Payment #", "Date", "Type", "Reference", "Method", "Amount", "Status", "Created By"};
                default -> headers = new String[]{"Data"};
            }

            PdfPTable table = new PdfPTable(headers.length);
            table.setWidthPercentage(100);
            table.setSpacingBefore(5);

            // Table Header Row
            for (String h : headers) {
                PdfPCell cell = new PdfPCell(new Phrase(h, headerFont));
                cell.setBackgroundColor(new Color(30, 41, 59));
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                cell.setPadding(6);
                table.addCell(cell);
            }

            // Data Rows
            int count = 0;
            Color zebraBg = new Color(248, 250, 252);
            for (Object obj : items) {
                Color rowBg = (count % 2 == 1) ? zebraBg : Color.WHITE;
                count++;

                if (obj instanceof ReportDto.SalesReportItem item) {
                    addPdfCell(table, item.getInvoiceNumber(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatDate(item.getDate()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getCustomerName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getProductName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getCategoryName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatNumber(item.getQuantity()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getUnitPrice()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getDiscount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTaxAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTotal()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getPaymentStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                } else if (obj instanceof ReportDto.PurchaseReportItem item) {
                    addPdfCell(table, item.getInvoiceNumber(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatDate(item.getDate()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getSupplierName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getProductName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getCategoryName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatNumber(item.getQuantity()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getUnitPrice()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getDiscount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTaxAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTotal()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getPaymentStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                } else if (obj instanceof ReportDto.StockReportItem item) {
                    addPdfCell(table, item.getSku(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getProductName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getCategoryName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getBrandName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getUnitName(), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, formatNumber(item.getCurrentStock()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getMinimumStock()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getPurchasePrice()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getSellingPrice()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getStockValueAtCost()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getStockValueAtRetail()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                } else if (obj instanceof ReportDto.ExpenseReportItem item) {
                    addPdfCell(table, formatDate(item.getDate()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getCategoryName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getDescription(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getReferenceNumber(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getPaymentMethod(), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, formatNumber(item.getAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getCreatedBy(), cellFont, rowBg, Element.ALIGN_LEFT);
                } else if (obj instanceof ReportDto.ProfitReportItem item) {
                    addPdfCell(table, formatDate(item.getDate()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, formatNumber(item.getSalesAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getCogsAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getGrossProfit()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getExpenseAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getNetProfit()), cellFont, rowBg, Element.ALIGN_RIGHT);
                } else if (obj instanceof ReportDto.CustomerOutstandingItem item) {
                    addPdfCell(table, String.valueOf(item.getCustomerId()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getCustomerName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getPhone(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getEmail(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatNumber(item.getTotalSales()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTotalPaid()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getOutstandingBalance()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                } else if (obj instanceof ReportDto.SupplierOutstandingItem item) {
                    addPdfCell(table, String.valueOf(item.getSupplierId()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getSupplierName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getCompanyName(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getPhone(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getEmail(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatNumber(item.getTotalPurchases()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getTotalPaid()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, formatNumber(item.getOutstandingBalance()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                } else if (obj instanceof ReportDto.PaymentReportItem item) {
                    addPdfCell(table, item.getPaymentNumber(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, formatDate(item.getDate()), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getReferenceType(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getReferenceLabel(), cellFont, rowBg, Element.ALIGN_LEFT);
                    addPdfCell(table, item.getPaymentMethod(), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, formatNumber(item.getAmount()), cellFont, rowBg, Element.ALIGN_RIGHT);
                    addPdfCell(table, item.getStatus(), cellFont, rowBg, Element.ALIGN_CENTER);
                    addPdfCell(table, item.getCreatedBy(), cellFont, rowBg, Element.ALIGN_LEFT);
                }
            }

            if (items.isEmpty()) {
                PdfPCell emptyCell = new PdfPCell(new Phrase("No records found for the selected filter criteria.", subTitleFont));
                emptyCell.setColspan(headers.length);
                emptyCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                emptyCell.setPadding(20);
                table.addCell(emptyCell);
            }

            document.add(table);
            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate PDF export for {}", type, e);
            throw new RuntimeException("PDF export generation failed: " + e.getMessage(), e);
        }
    }

    // ==========================================
    // HELPER UTILITIES
    // ==========================================
    private void createCell(Row row, int colIdx, String value, CellStyle style) {
        Cell cell = row.createCell(colIdx);
        cell.setCellValue(value != null ? value : "");
        cell.setCellStyle(style);
    }

    private void createNumericCell(Row row, int colIdx, BigDecimal value, CellStyle style) {
        Cell cell = row.createCell(colIdx);
        if (value != null) {
            cell.setCellValue(value.doubleValue());
        } else {
            cell.setCellValue(0.0);
        }
        cell.setCellStyle(style);
    }

    private void addPdfCell(PdfPTable table, String text, Font font, Color bg, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text != null ? text : "", font));
        cell.setBackgroundColor(bg);
        cell.setHorizontalAlignment(align);
        cell.setPadding(4);
        table.addCell(cell);
    }

    private String formatDate(LocalDate date) {
        return date != null ? date.format(DATE_FMT) : "";
    }

    private String formatNumber(BigDecimal value) {
        return value != null ? value.toPlainString() : "0.00";
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
