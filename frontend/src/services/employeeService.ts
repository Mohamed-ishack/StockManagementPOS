import apiClient from './apiClient';
import type {
  ApiResponse,
  Employee,
  EmployeeFilterParams,
  EmployeeFormData,
  EmployeeOption,
  PageResponse,
} from '../types';

export const employeeService = {
  getEmployees: async (params: EmployeeFilterParams = {}): Promise<PageResponse<Employee>> => {
    const { page = 0, size = 10, sort = 'firstName,asc', ...rest } = params;
    const queryParams: Record<string, string | number | boolean> = {
      page,
      size,
      sort,
    };

    if (rest.search && rest.search.trim()) queryParams.search = rest.search.trim();
    if (rest.department) queryParams.department = rest.department;
    if (rest.active !== undefined) queryParams.active = rest.active;

    const response = await apiClient.get<ApiResponse<PageResponse<Employee>>>('/employees', {
      params: queryParams,
    });
    return response.data.data;
  },

  getActiveEmployees: async (): Promise<EmployeeOption[]> => {
    const response = await apiClient.get<ApiResponse<EmployeeOption[]>>('/employees/active');
    return response.data.data;
  },

  getDepartments: async (): Promise<string[]> => {
    const response = await apiClient.get<ApiResponse<string[]>>('/employees/departments');
    return response.data.data;
  },

  getEmployeeById: async (id: number): Promise<Employee> => {
    const response = await apiClient.get<ApiResponse<Employee>>(`/employees/${id}`);
    return response.data.data;
  },

  createEmployee: async (data: EmployeeFormData): Promise<Employee> => {
    const response = await apiClient.post<ApiResponse<Employee>>('/employees', data);
    return response.data.data;
  },

  updateEmployee: async (id: number, data: EmployeeFormData): Promise<Employee> => {
    const response = await apiClient.put<ApiResponse<Employee>>(`/employees/${id}`, data);
    return response.data.data;
  },

  deleteEmployee: async (id: number, force: boolean = false): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(`/employees/${id}`, {
      params: { force },
    });
  },

  activateEmployee: async (id: number): Promise<Employee> => {
    const response = await apiClient.patch<ApiResponse<Employee>>(`/employees/${id}/activate`);
    return response.data.data;
  },
};

export default employeeService;
