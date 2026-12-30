import apiClient from './apiClient';
import type {
  ApiResponse,
  Unit,
  UnitFormData,
  UnitFilterParams,
  PageResponse,
} from '../types';

export const unitService = {
  getUnits: async (params: UnitFilterParams = {}): Promise<PageResponse<Unit>> => {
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

    const response = await apiClient.get<ApiResponse<PageResponse<Unit>>>('/units', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllUnits: async (): Promise<Unit[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<Unit>>>('/units', {
      params: { page: 0, size: 500, sort: 'name,asc' },
    });
    return response.data.data.content;
  },

  getUnitById: async (id: number): Promise<Unit> => {
    const response = await apiClient.get<ApiResponse<Unit>>(`/units/${id}`);
    return response.data.data;
  },

  createUnit: async (data: UnitFormData): Promise<Unit> => {
    const payload = {
      name: data.name.trim(),
      shortName: data.shortName.trim(),
      allowDecimal: data.allowDecimal ?? false,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<Unit>>('/units', payload);
    return response.data.data;
  },

  updateUnit: async (id: number, data: UnitFormData): Promise<Unit> => {
    const payload = {
      name: data.name.trim(),
      shortName: data.shortName.trim(),
      allowDecimal: data.allowDecimal ?? false,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<Unit>>(`/units/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<Unit> => {
    const response = await apiClient.patch<ApiResponse<Unit>>(`/units/${id}/status`, null, {
      params: { active },
    });
    return response.data.data;
  },

  deleteUnit: async (id: number): Promise<Unit> => {
    const response = await apiClient.delete<ApiResponse<Unit>>(`/units/${id}`);
    return response.data.data;
  },
};

export default unitService;
