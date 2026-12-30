import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  ReportType,
  ExportFormat,
  ReportFilter,
  SalesReportItem,
  PurchaseReportItem,
  StockReportItem,
  ExpenseReportItem,
  ProfitReportResponse,
  CustomerOutstandingItem,
  SupplierOutstandingItem,
  ReportSummaryMetrics,
} from '../types';

export const reportService = {
  getReportSummary: async (filter: ReportFilter = {}): Promise<ReportSummaryMetrics> => {
    const params: Record<string, string | number> = {};
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;

    const response = await apiClient.get<ApiResponse<ReportSummaryMetrics>>('/reports/summary', { params });
    return response.data.data;
  },

  getSalesReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<SalesReportItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.productId) params.productId = filter.productId;
    if (filter.categoryId) params.categoryId = filter.categoryId;
    if (filter.customerId) params.customerId = filter.customerId;
    if (filter.paymentMethod) params.paymentMethod = filter.paymentMethod;

    const response = await apiClient.get<ApiResponse<PageResponse<SalesReportItem>>>('/reports/sales', { params });
    return response.data.data;
  },

  getPurchaseReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<PurchaseReportItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.productId) params.productId = filter.productId;
    if (filter.categoryId) params.categoryId = filter.categoryId;
    if (filter.supplierId) params.supplierId = filter.supplierId;
    if (filter.paymentMethod) params.paymentMethod = filter.paymentMethod;

    const response = await apiClient.get<ApiResponse<PageResponse<PurchaseReportItem>>>('/reports/purchases', { params });
    return response.data.data;
  },

  getStockReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<StockReportItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.productId) params.productId = filter.productId;
    if (filter.categoryId) params.categoryId = filter.categoryId;
    if (filter.brandId) params.brandId = filter.brandId;
    if (filter.search) params.search = filter.search;

    const response = await apiClient.get<ApiResponse<PageResponse<StockReportItem>>>('/reports/stock', { params });
    return response.data.data;
  },

  getExpenseReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<ExpenseReportItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.categoryId) params.categoryId = filter.categoryId;
    if (filter.paymentMethod) params.paymentMethod = filter.paymentMethod;

    const response = await apiClient.get<ApiResponse<PageResponse<ExpenseReportItem>>>('/reports/expenses', { params });
    return response.data.data;
  },

  getProfitReport: async (startDate?: string, endDate?: string): Promise<ProfitReportResponse> => {
    const params: Record<string, string> = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const response = await apiClient.get<ApiResponse<ProfitReportResponse>>('/reports/profit', { params });
    return response.data.data;
  },

  getCustomerOutstandingReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<CustomerOutstandingItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.customerId) params.customerId = filter.customerId;

    const response = await apiClient.get<ApiResponse<PageResponse<CustomerOutstandingItem>>>('/reports/customer-outstanding', { params });
    return response.data.data;
  },

  getSupplierOutstandingReport: async (filter: ReportFilter = {}, page = 0, size = 15): Promise<PageResponse<SupplierOutstandingItem>> => {
    const params: Record<string, string | number> = { page, size };
    if (filter.supplierId) params.supplierId = filter.supplierId;

    const response = await apiClient.get<ApiResponse<PageResponse<SupplierOutstandingItem>>>('/reports/supplier-outstanding', { params });
    return response.data.data;
  },

  exportReport: async (reportType: ReportType, format: ExportFormat, filter: ReportFilter = {}): Promise<void> => {
    const params: Record<string, string | number> = {
      reportType,
      format,
    };
    if (filter.startDate) params.startDate = filter.startDate;
    if (filter.endDate) params.endDate = filter.endDate;
    if (filter.productId) params.productId = filter.productId;
    if (filter.categoryId) params.categoryId = filter.categoryId;
    if (filter.brandId) params.brandId = filter.brandId;
    if (filter.search) params.search = filter.search;
    if (filter.supplierId) params.supplierId = filter.supplierId;
    if (filter.customerId) params.customerId = filter.customerId;
    if (filter.paymentMethod) params.paymentMethod = filter.paymentMethod;

    const response = await apiClient.get('/reports/export', {
      params,
      responseType: 'blob',
    });

    let filename = `${reportType.toLowerCase()}_report.${format.toLowerCase() === 'excel' ? 'xlsx' : format.toLowerCase()}`;
    const disposition = response.headers['content-disposition'];
    if (disposition && disposition.includes('filename=')) {
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
      if (filenameMatch?.[1]) {
        filename = filenameMatch[1];
      }
    }

    const blob = new Blob([response.data as BlobPart]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

export default reportService;
