import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  PaymentResponse,
  PaymentMethod,
  PaymentStatus,
  RecordPaymentRequest,
  OutstandingBalanceResponse,
} from '../types';

export interface PaymentFilterParams {
  referenceType?: string;
  referenceId?: number;
  paymentMethod?: PaymentMethod;
  status?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const paymentService = {
  getPayments: async (params: PaymentFilterParams = {}): Promise<PageResponse<PaymentResponse>> => {
    const { page = 0, size = 10, sort = 'paymentDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number> = {
      page,
      size,
      sort,
    };

    if (rest.referenceType && rest.referenceType !== '') queryParams.referenceType = rest.referenceType;
    if (rest.referenceId) queryParams.referenceId = rest.referenceId;
    if (rest.paymentMethod && rest.paymentMethod !== ('' as unknown)) queryParams.paymentMethod = rest.paymentMethod;
    if (rest.status && rest.status !== ('' as unknown)) queryParams.status = rest.status;
    if (rest.startDate && rest.startDate !== '') queryParams.startDate = rest.startDate;
    if (rest.endDate && rest.endDate !== '') queryParams.endDate = rest.endDate;
    if (rest.search && rest.search.trim()) queryParams.search = rest.search.trim();

    const response = await apiClient.get<ApiResponse<PageResponse<PaymentResponse>>>('/payments', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllPayments: async (): Promise<PaymentResponse[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<PaymentResponse>>>('/payments', {
      params: { page: 0, size: 500, sort: 'paymentDate,desc' },
    });
    return response.data.data.content;
  },

  getPaymentById: async (id: number): Promise<PaymentResponse> => {
    const response = await apiClient.get<ApiResponse<PaymentResponse>>(`/payments/${id}`);
    return response.data.data;
  },

  recordPayment: async (data: RecordPaymentRequest): Promise<PaymentResponse> => {
    const payload = {
      paymentMethod: data.paymentMethod,
      amount: Number(data.amount),
      paymentDate: data.paymentDate,
      referenceType: data.referenceType,
      referenceId: Number(data.referenceId),
      transactionId: data.transactionId?.trim() || null,
      notes: data.notes?.trim() || null,
    };
    const response = await apiClient.post<ApiResponse<PaymentResponse>>('/payments', payload);
    return response.data.data;
  },

  getCustomerOutstanding: async (customerId: number): Promise<OutstandingBalanceResponse> => {
    const response = await apiClient.get<ApiResponse<OutstandingBalanceResponse>>(
      `/payments/customer/${customerId}/outstanding`
    );
    return response.data.data;
  },

  getSupplierOutstanding: async (supplierId: number): Promise<OutstandingBalanceResponse> => {
    const response = await apiClient.get<ApiResponse<OutstandingBalanceResponse>>(
      `/payments/supplier/${supplierId}/outstanding`
    );
    return response.data.data;
  },

  refundPayment: async (id: number, reason: string): Promise<PaymentResponse> => {
    const response = await apiClient.post<ApiResponse<PaymentResponse>>(
      `/payments/${id}/refund`,
      { reason: reason.trim() }
    );
    return response.data.data;
  },
};

export default paymentService;
