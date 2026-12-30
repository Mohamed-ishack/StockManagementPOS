import apiClient from './apiClient';
import type {
  ApiResponse,
  Customer,
  CustomerFormData,
  CustomerFilterParams,
  PageResponse,
  SaleResponse,
} from '../types';

export const customerService = {
  getCustomers: async (params: CustomerFilterParams = {}): Promise<PageResponse<Customer>> => {
    const { page = 0, size = 10, sort = 'name,asc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search && rest.search.trim()) {
      queryParams.search = rest.search.trim();
    }
    if (rest.active !== undefined) {
      queryParams.active = rest.active;
    }

    const response = await apiClient.get<ApiResponse<PageResponse<Customer>>>('/customers', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllCustomers: async (active?: boolean): Promise<Customer[]> => {
    const queryParams: Record<string, string | number | boolean> = {
      page: 0,
      size: 500,
      sort: 'name,asc',
    };
    if (active !== undefined) {
      queryParams.active = active;
    }
    const response = await apiClient.get<ApiResponse<PageResponse<Customer>>>('/customers', {
      params: queryParams,
    });
    return response.data.data.content;
  },

  getCustomerById: async (id: number): Promise<Customer> => {
    const response = await apiClient.get<ApiResponse<Customer>>(`/customers/${id}`);
    return response.data.data;
  },

  getCustomerSalesHistory: async (
    id: number,
    params: { page?: number; size?: number; sort?: string } = {}
  ): Promise<PageResponse<SaleResponse>> => {
    const { page = 0, size = 10, sort = 'saleDate,desc' } = params;
    const response = await apiClient.get<ApiResponse<PageResponse<SaleResponse>>>(
      `/customers/${id}/sales`,
      {
        params: { page, size, sort },
      }
    );
    return response.data.data;
  },

  createCustomer: async (data: CustomerFormData): Promise<Customer> => {
    const payload = {
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      city: data.city?.trim() || null,
      state: data.state?.trim() || null,
      pincode: data.pincode?.trim() || null,
      gstNumber: data.gstNumber?.trim() || null,
      creditLimit: Number(data.creditLimit) || 0,
      openingBalance: Number(data.openingBalance) || 0,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<Customer>>('/customers', payload);
    return response.data.data;
  },

  updateCustomer: async (id: number, data: CustomerFormData): Promise<Customer> => {
    const payload = {
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      city: data.city?.trim() || null,
      state: data.state?.trim() || null,
      pincode: data.pincode?.trim() || null,
      gstNumber: data.gstNumber?.trim() || null,
      creditLimit: Number(data.creditLimit) || 0,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<Customer>>(`/customers/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<Customer> => {
    const response = await apiClient.patch<ApiResponse<Customer>>(
      `/customers/${id}/status`,
      null,
      {
        params: { active },
      }
    );
    return response.data.data;
  },

  deleteCustomer: async (id: number, force: boolean = false): Promise<{ message: string }> => {
    const response = await apiClient.delete<ApiResponse<null>>(`/customers/${id}`, {
      params: { force },
    });
    return {
      message: response.data.message || 'Customer deleted successfully',
    };
  },
};

export default customerService;
