import apiClient from './apiClient';
import type { ApiResponse, Product, ProductFormData, PageResponse, CategoryOption, BrandOption, UnitOption } from '../types';

export interface ProductFilterParams {
  search?: string;
  sku?: string;
  barcode?: string;
  categoryId?: number;
  brandId?: number;
  active?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export const productService = {
  getProducts: async (params: ProductFilterParams = {}): Promise<PageResponse<Product>> => {
    const { page = 0, size = 10, sort = 'createdAt,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search) queryParams.search = rest.search.trim();
    if (rest.sku) queryParams.sku = rest.sku.trim();
    if (rest.barcode) queryParams.barcode = rest.barcode.trim();
    if (rest.categoryId) queryParams.categoryId = rest.categoryId;
    if (rest.brandId) queryParams.brandId = rest.brandId;
    if (rest.active !== undefined) queryParams.active = rest.active;

    const response = await apiClient.get<ApiResponse<PageResponse<Product>>>('/products', {
      params: queryParams,
    });
    return response.data.data;
  },

  getProductById: async (id: number): Promise<Product> => {
    const response = await apiClient.get<ApiResponse<Product>>(`/products/${id}`);
    return response.data.data;
  },

  getProductBySku: async (sku: string): Promise<Product> => {
    const response = await apiClient.get<ApiResponse<Product>>(`/products/sku/${encodeURIComponent(sku)}`);
    return response.data.data;
  },

  getProductByBarcode: async (barcode: string): Promise<Product> => {
    const response = await apiClient.get<ApiResponse<Product>>(`/products/barcode/${encodeURIComponent(barcode)}`);
    return response.data.data;
  },

  createProduct: async (data: ProductFormData): Promise<Product> => {
    const response = await apiClient.post<ApiResponse<Product>>('/products', data);
    return response.data.data;
  },

  updateProduct: async (id: number, data: ProductFormData): Promise<Product> => {
    const response = await apiClient.put<ApiResponse<Product>>(`/products/${id}`, data);
    return response.data.data;
  },

  deleteProduct: async (id: number, force = false): Promise<void> => {
    await apiClient.delete(`/products/${id}`, {
      params: { force },
    });
  },

  toggleStatus: async (id: number, active: boolean): Promise<Product> => {
    const response = await apiClient.patch<ApiResponse<Product>>(`/products/${id}/status`, null, {
      params: { active },
    });
    return response.data.data;
  },

  deactivateProduct: async (id: number): Promise<Product> => {
    const response = await apiClient.patch<ApiResponse<Product>>(`/products/${id}/status`, null, {
      params: { active: false },
    });
    return response.data.data;
  },

  // Metadata dropdown helpers
  getCategories: async (): Promise<CategoryOption[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<CategoryOption>>>('/categories', {
      params: { size: 100, sort: 'name,asc' },
    });
    return response.data.data.content;
  },

  getBrands: async (): Promise<BrandOption[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<BrandOption>>>('/brands', {
      params: { size: 100, sort: 'name,asc' },
    });
    return response.data.data.content;
  },

  getUnits: async (): Promise<UnitOption[]> => {
    const response = await apiClient.get<ApiResponse<PageResponse<UnitOption>>>('/units', {
      params: { size: 100, sort: 'name,asc' },
    });
    return response.data.data.content;
  },
};

export default productService;
