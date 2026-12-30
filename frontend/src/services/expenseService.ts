import apiClient from './apiClient';
import type {
  ApiResponse,
  Expense,
  ExpenseFormData,
  ExpenseFilterParams,
  ExpenseCategory,
  ExpenseCategoryFormData,
  ExpenseSummary,
  PageResponse,
} from '../types';

export const expenseService = {
  /**
   * Fetch paginated list of expenses with optional filtering
   */
  getExpenses: async (params: ExpenseFilterParams = {}): Promise<PageResponse<Expense>> => {
    const { page = 0, size = 10, sort = 'expenseDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search && rest.search.trim()) {
      queryParams.search = rest.search.trim();
    }
    if (rest.categoryId) {
      queryParams.categoryId = rest.categoryId;
    }
    if (rest.paymentMethod) {
      queryParams.paymentMethod = rest.paymentMethod;
    }
    if (rest.active !== undefined) {
      queryParams.active = rest.active;
    }
    if (rest.startDate) {
      queryParams.startDate = rest.startDate;
    }
    if (rest.endDate) {
      queryParams.endDate = rest.endDate;
    }

    const response = await apiClient.get<ApiResponse<PageResponse<Expense>>>('/expenses', {
      params: queryParams,
    });
    return response.data.data;
  },

  /**
   * Get single expense details
   */
  getExpenseById: async (id: number): Promise<Expense> => {
    const response = await apiClient.get<ApiResponse<Expense>>(`/expenses/${id}`);
    return response.data.data;
  },

  /**
   * Record a new operating expense
   */
  createExpense: async (data: ExpenseFormData): Promise<Expense> => {
    const response = await apiClient.post<ApiResponse<Expense>>('/expenses', data);
    return response.data.data;
  },

  /**
   * Update existing expense
   */
  updateExpense: async (id: number, data: ExpenseFormData): Promise<Expense> => {
    const response = await apiClient.put<ApiResponse<Expense>>(`/expenses/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete or soft-deactivate an expense
   */
  deleteExpense: async (id: number, force: boolean = false): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(`/expenses/${id}`, {
      params: { force },
    });
  },

  /**
   * Fetch all active expense categories
   */
  getCategories: async (): Promise<ExpenseCategory[]> => {
    const response = await apiClient.get<ApiResponse<ExpenseCategory[]>>('/expenses/categories');
    return response.data.data;
  },

  /**
   * Create a new expense category
   */
  createCategory: async (data: ExpenseCategoryFormData): Promise<ExpenseCategory> => {
    const response = await apiClient.post<ApiResponse<ExpenseCategory>>('/expenses/categories', data);
    return response.data.data;
  },

  /**
   * Update an expense category
   */
  updateCategory: async (id: number, data: ExpenseCategoryFormData): Promise<ExpenseCategory> => {
    const response = await apiClient.put<ApiResponse<ExpenseCategory>>(`/expenses/categories/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete or deactivate an expense category
   */
  deleteCategory: async (id: number, force: boolean = false): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(`/expenses/categories/${id}`, {
      params: { force },
    });
  },

  /**
   * Fetch summarized financial metrics and category/periodic breakdowns
   */
  getExpenseSummary: async (params?: {
    period?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ExpenseSummary> => {
    const response = await apiClient.get<ApiResponse<ExpenseSummary>>('/expenses/summary', {
      params,
    });
    return response.data.data;
  },
};

export default expenseService;
