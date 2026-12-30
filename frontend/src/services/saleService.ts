import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  SaleRequest,
  SaleResponse,
  CustomerOption,
  PaymentStatus,
  SaleStatus,
} from '../types';

export interface SaleFilterParams {
  search?: string;
  customerId?: number;
  status?: SaleStatus;
  paymentStatus?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const saleService = {
  getSales: async (params: SaleFilterParams = {}): Promise<PageResponse<SaleResponse>> => {
    const { page = 0, size = 10, sort = 'saleDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search) queryParams.search = rest.search.trim();
    if (rest.customerId) queryParams.customerId = rest.customerId;
    if (rest.status) queryParams.status = rest.status;
    if (rest.paymentStatus) queryParams.paymentStatus = rest.paymentStatus;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;

    const response = await apiClient.get<ApiResponse<PageResponse<SaleResponse>>>('/sales', {
      params: queryParams,
    });
    return response.data.data;
  },

  getSaleById: async (id: number): Promise<SaleResponse> => {
    const response = await apiClient.get<ApiResponse<SaleResponse>>(`/sales/${id}`);
    return response.data.data;
  },

  createSale: async (data: SaleRequest): Promise<SaleResponse> => {
    const response = await apiClient.post<ApiResponse<SaleResponse>>('/sales', data);
    return response.data.data;
  },

  cancelSale: async (id: number, reason: string = 'Cancelled by user'): Promise<SaleResponse> => {
    const response = await apiClient.post<ApiResponse<SaleResponse>>(`/sales/${id}/cancel`, null, {
      params: { reason },
    });
    return response.data.data;
  },

  getCustomers: async (search?: string): Promise<CustomerOption[]> => {
    const params: Record<string, string | number | boolean> = {
      size: 100,
      active: true,
      sort: 'name,asc',
    };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const response = await apiClient.get<ApiResponse<PageResponse<CustomerOption>>>('/customers', {
      params,
    });
    return response.data.data.content;
  },
};

export default saleService;
