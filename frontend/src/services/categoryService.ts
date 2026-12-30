import apiClient from './apiClient';
import type {
  ApiResponse,
  Category,
  CategoryFormData,
  CategoryFilterParams,
  PageResponse,
} from '../types';

export const categoryService = {
  getCategories: async (params: CategoryFilterParams = {}): Promise<PageResponse<Category>> => {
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

    const response = await apiClient.get<ApiResponse<PageResponse<Category>>>('/categories', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAllCategories: async (): Promise<Category[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<Category>>>('/categories', {
      params: { page: 0, size: 500, sort: 'name,asc' },
    });
    return response.data.data.content;
  },

  getCategoryById: async (id: number): Promise<Category> => {
    const response = await apiClient.get<ApiResponse<Category>>(`/categories/${id}`);
    return response.data.data;
  },

  createCategory: async (data: CategoryFormData): Promise<Category> => {
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || null,
      parentId: data.parentId || null,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<Category>>('/categories', payload);
    return response.data.data;
  },

  updateCategory: async (id: number, data: CategoryFormData): Promise<Category> => {
    const payload = {
      name: data.name.trim(),
      description: data.description?.trim() || null,
      parentId: data.parentId || null,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<Category>>(`/categories/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<Category> => {
    const response = await apiClient.patch<ApiResponse<Category>>(`/categories/${id}/status`, null, {
      params: { active },
    });
    return response.data.data;
  },

  deleteCategory: async (id: number): Promise<Category> => {
    const response = await apiClient.delete<ApiResponse<Category>>(`/categories/${id}`);
    return response.data.data;
  },
};

export default categoryService;
