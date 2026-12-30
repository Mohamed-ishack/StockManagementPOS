import apiClient from './apiClient';
import type {
  ApiResponse,
  Brand,
  BrandFormData,
  BrandFilterParams,
  PageResponse,
} from '../types';

export const brandService = {
  getBrands: async (params: BrandFilterParams = {}): Promise<PageResponse<Brand>> => {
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

    const response = await apiClient.get<ApiResponse<PageResponse<Brand>>>('/brands', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllBrands: async (): Promise<Brand[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<Brand>>>('/brands', {
      params: { page: 0, size: 500, sort: 'name,asc' },
    });
    return response.data.data.content;
  },

  getBrandById: async (id: number): Promise<Brand> => {
    const response = await apiClient.get<ApiResponse<Brand>>(`/brands/${id}`);
    return response.data.data;
  },

  createBrand: async (data: BrandFormData): Promise<Brand> => {
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || null,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<Brand>>('/brands', payload);
    return response.data.data;
  },

  updateBrand: async (id: number, data: BrandFormData): Promise<Brand> => {
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || null,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<Brand>>(`/brands/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<Brand> => {
    const response = await apiClient.patch<ApiResponse<Brand>>(`/brands/${id}/status`, null, {
      params: { active },
    });
    return response.data.data;
  },

  deleteBrand: async (id: number): Promise<Brand> => {
    const response = await apiClient.delete<ApiResponse<Brand>>(`/brands/${id}`);
    return response.data.data;
  },
};

export default brandService;
