import apiClient from './apiClient';
import type {
  ApiResponse,
  Supplier,
  SupplierFormData,
  SupplierFilterParams,
  PageResponse,
  PurchaseResponse,
} from '../types';

export const supplierService = {
  getSuppliers: async (params: SupplierFilterParams = {}): Promise<PageResponse<Supplier>> => {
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

    const response = await apiClient.get<ApiResponse<PageResponse<Supplier>>>('/suppliers', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllSuppliers: async (active?: boolean): Promise<Supplier[]> => {
    const queryParams: Record<string, string | number | boolean> = {
      page: 0,
      size: 500,
      sort: 'name,asc',
    };
    if (active !== undefined) {
      queryParams.active = active;
    }
    const response = await apiClient.get<ApiResponse<PageResponse<Supplier>>>('/suppliers', {
      params: queryParams,
    });
    return response.data.data.content;
  },

  getSupplierById: async (id: number): Promise<Supplier> => {
    const response = await apiClient.get<ApiResponse<Supplier>>(`/suppliers/${id}`);
    return response.data.data;
  },

  getSupplierPurchaseHistory: async (
    id: number,
    params: { page?: number; size?: number; sort?: string } = {}
  ): Promise<PageResponse<PurchaseResponse>> => {
    const { page = 0, size = 10, sort = 'purchaseDate,desc' } = params;
    const response = await apiClient.get<ApiResponse<PageResponse<PurchaseResponse>>>(
      `/suppliers/${id}/purchases`,
      {
        params: { page, size, sort },
      }
    );
    return response.data.data;
  },

  createSupplier: async (data: SupplierFormData): Promise<Supplier> => {
    const payload = {
      name: data.name.trim(),
      companyName: data.companyName?.trim() || null,
      phone: data.phone.trim(),
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      city: data.city?.trim() || null,
      state: data.state?.trim() || null,
      pincode: data.pincode?.trim() || null,
      gstNumber: data.gstNumber?.trim() || null,
      openingBalance: Number(data.openingBalance) || 0,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<Supplier>>('/suppliers', payload);
    return response.data.data;
  },

  updateSupplier: async (id: number, data: SupplierFormData): Promise<Supplier> => {
    const payload = {
      name: data.name.trim(),
      companyName: data.companyName?.trim() || null,
      phone: data.phone.trim(),
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      city: data.city?.trim() || null,
      state: data.state?.trim() || null,
      pincode: data.pincode?.trim() || null,
      gstNumber: data.gstNumber?.trim() || null,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<Supplier>>(`/suppliers/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<Supplier> => {
    const response = await apiClient.patch<ApiResponse<Supplier>>(
      `/suppliers/${id}/status`,
      null,
      {
        params: { active },
      }
    );
    return response.data.data;
  },

  deleteSupplier: async (id: number, force: boolean = false): Promise<{ message: string }> => {
    const response = await apiClient.delete<ApiResponse<null>>(`/suppliers/${id}`, {
      params: { force },
    });
    return {
      message: response.data.message || 'Supplier deleted successfully',
    };
  },
};

export default supplierService;
