import apiClient from './apiClient';
import type {
  ApiResponse,
  PageResponse,
  ProductStock,
  StockMovement,
  StockValuationSummary,
  StockAdjustmentRequest,
  StockMovementType,
} from '../types';

export interface StockFilterParams {
  search?: string;
  categoryId?: number;
  page?: number;
  size?: number;
  sort?: string;
}

export interface StockMovementFilterParams {
  productId?: number;
  movementType?: StockMovementType;
  referenceType?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const stockService = {
  getCurrentStock: async (params: StockFilterParams = {}): Promise<PageResponse<ProductStock>> => {
    const { page = 0, size = 10, sort = 'name,asc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search) queryParams.search = rest.search.trim();
    if (rest.categoryId) queryParams.categoryId = rest.categoryId;

    const response = await apiClient.get<ApiResponse<PageResponse<ProductStock>>>('/stock', {
      params: queryParams,
    });
    return response.data.data;
  },

  getProductStock: async (productId: number): Promise<ProductStock> => {
    const response = await apiClient.get<ApiResponse<ProductStock>>(`/stock/${productId}`);
    return response.data.data;
  },

  getLowStockProducts: async (page = 0, size = 20): Promise<PageResponse<ProductStock>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<ProductStock>>>('/stock/low-stock', {
      params: { page, size },
    });
    return response.data.data;
  },

  getOutOfStockProducts: async (page = 0, size = 20): Promise<PageResponse<ProductStock>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<ProductStock>>>('/stock/out-of-stock', {
      params: { page, size },
    });
    return response.data.data;
  },

  getStockValuation: async (): Promise<StockValuationSummary> => {
    const response = await apiClient.get<ApiResponse<StockValuationSummary>>('/stock/valuation');
    return response.data.data;
  },

  getStockMovements: async (
    params: StockMovementFilterParams = {}
  ): Promise<PageResponse<StockMovement>> => {
    const { page = 0, size = 10, sort = 'createdAt,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.productId) queryParams.productId = rest.productId;
    if (rest.movementType) queryParams.movementType = rest.movementType;
    if (rest.referenceType) queryParams.referenceType = rest.referenceType;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;
    if (rest.search) queryParams.search = rest.search.trim();

    const response = await apiClient.get<ApiResponse<PageResponse<StockMovement>>>('/stock/movements', {
      params: queryParams,
    });
    return response.data.data;
  },

  getProductStockHistory: async (
    productId: number,
    page = 0,
    size = 20
  ): Promise<PageResponse<StockMovement>> => {
    const response = await apiClient.get<ApiResponse<PageResponse<StockMovement>>>(
      `/stock/${productId}/history`,
      {
        params: { page, size, sort: 'createdAt,desc' },
      }
    );
    return response.data.data;
  },

  adjustStock: async (data: StockAdjustmentRequest): Promise<StockMovement> => {
    const response = await apiClient.post<ApiResponse<StockMovement>>('/stock/adjustment', data);
    return response.data.data;
  },
};

export default stockService;
