import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  ReturnFilterParams,
  SalesReturnRequest,
  SalesReturnResponse,
  PurchaseReturnRequest,
  PurchaseReturnResponse,
} from '../types';

export const returnService = {
  // Sales Returns
  getSalesReturns: async (params: ReturnFilterParams = {}): Promise<PageResponse<SalesReturnResponse>> => {
    const { page = 0, size = 10, sort = 'returnDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search && rest.search.trim()) queryParams.search = rest.search.trim();
    if (rest.saleId) queryParams.saleId = rest.saleId;
    if (rest.customerId) queryParams.customerId = rest.customerId;
    if (rest.status) queryParams.status = rest.status;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;

    const response = await apiClient.get<ApiResponse<PageResponse<SalesReturnResponse>>>('/returns/sales', {
      params: queryParams,
    });
    return response.data.data;
  },

  getSalesReturnById: async (id: number): Promise<SalesReturnResponse> => {
    const response = await apiClient.get<ApiResponse<SalesReturnResponse>>(`/returns/sales/${id}`);
    return response.data.data;
  },

  createSalesReturn: async (data: SalesReturnRequest): Promise<SalesReturnResponse> => {
    const response = await apiClient.post<ApiResponse<SalesReturnResponse>>('/returns/sales', data);
    return response.data.data;
  },

  // Purchase Returns
  getPurchaseReturns: async (params: ReturnFilterParams = {}): Promise<PageResponse<PurchaseReturnResponse>> => {
    const { page = 0, size = 10, sort = 'returnDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search && rest.search.trim()) queryParams.search = rest.search.trim();
    if (rest.purchaseId) queryParams.purchaseId = rest.purchaseId;
    if (rest.supplierId) queryParams.supplierId = rest.supplierId;
    if (rest.status) queryParams.status = rest.status;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;

    const response = await apiClient.get<ApiResponse<PageResponse<PurchaseReturnResponse>>>('/returns/purchases', {
      params: queryParams,
    });
    return response.data.data;
  },

  getPurchaseReturnById: async (id: number): Promise<PurchaseReturnResponse> => {
    const response = await apiClient.get<ApiResponse<PurchaseReturnResponse>>(`/returns/purchases/${id}`);
    return response.data.data;
  },

  createPurchaseReturn: async (data: PurchaseReturnRequest): Promise<PurchaseReturnResponse> => {
    const response = await apiClient.post<ApiResponse<PurchaseReturnResponse>>('/returns/purchases', data);
    return response.data.data;
  },
};

export default returnService;
