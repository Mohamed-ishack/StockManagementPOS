import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  PurchaseRequest,
  PurchaseResponse,
  SupplierOption,
  PaymentStatus,
  PurchaseStatus,
} from '../types';

export interface PurchaseFilterParams {
  search?: string;
  supplierId?: number;
  status?: PurchaseStatus;
  paymentStatus?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const purchaseService = {
  getPurchases: async (params: PurchaseFilterParams = {}): Promise<PageResponse<PurchaseResponse>> => {
    const { page = 0, size = 10, sort = 'purchaseDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search) queryParams.search = rest.search.trim();
    if (rest.supplierId) queryParams.supplierId = rest.supplierId;
    if (rest.status) queryParams.status = rest.status;
    if (rest.paymentStatus) queryParams.paymentStatus = rest.paymentStatus;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;

    const response = await apiClient.get<ApiResponse<PageResponse<PurchaseResponse>>>('/purchases', {
      params: queryParams,
    });
    return response.data.data;
  },

  getPurchaseById: async (id: number): Promise<PurchaseResponse> => {
    const response = await apiClient.get<ApiResponse<PurchaseResponse>>(`/purchases/${id}`);
    return response.data.data;
  },

  createPurchase: async (data: PurchaseRequest): Promise<PurchaseResponse> => {
    const response = await apiClient.post<ApiResponse<PurchaseResponse>>('/purchases', data);
    return response.data.data;
  },

  cancelPurchase: async (id: number, reason: string = 'Cancelled by user'): Promise<PurchaseResponse> => {
    const response = await apiClient.post<ApiResponse<PurchaseResponse>>(`/purchases/${id}/cancel`, null, {
      params: { reason },
    });
    return response.data.data;
  },

  // Helper to load suppliers for selection
  getSuppliers: async (): Promise<SupplierOption[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<SupplierOption>>>('/suppliers', {
      params: { size: 100, active: true, sort: 'name,asc' },
    });
    return response.data.data.content;
  },
};

export default purchaseService;
