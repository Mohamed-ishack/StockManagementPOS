import apiClient from './apiClient';
import type {
  ApiResponse,
  User,
  UserFormData,
  UserFilterParams,
  UserMetrics,
  RoleDetail,
  PageResponse,
} from '../types';

export const userService = {
  getUsers: async (params: UserFilterParams = {}): Promise<PageResponse<User>> => {
    const { page = 0, size = 10, sort = 'username,asc', ...rest } = params;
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
    if (rest.role && rest.role.trim()) {
      queryParams.role = rest.role.trim();
    }

    const response = await apiClient.get<ApiResponse<PageResponse<User>>>('/users', {
      params: queryParams,
    });
    return response.data.data;
  },

  getUserById: async (id: number): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return response.data.data;
  },

  getUserMetrics: async (): Promise<UserMetrics> => {
    const response = await apiClient.get<ApiResponse<UserMetrics>>('/users/metrics');
    return response.data.data;
  },

  getRoles: async (): Promise<RoleDetail[]> => {
    const response = await apiClient.get<ApiResponse<RoleDetail[]>>('/users/roles');
    return response.data.data;
  },

  createUser: async (data: UserFormData): Promise<User> => {
    const payload = {
      username: data.username.trim(),
      email: data.email.trim(),
      password: data.password?.trim(),
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phoneNumber: data.phoneNumber?.trim() || null,
      roles: data.roles,
      active: data.active ?? true,
    };
    const response = await apiClient.post<ApiResponse<User>>('/users', payload);
    return response.data.data;
  },

  updateUser: async (id: number, data: UserFormData): Promise<User> => {
    const payload = {
      email: data.email.trim(),
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phoneNumber: data.phoneNumber?.trim() || null,
      roles: data.roles,
      active: data.active ?? true,
    };
    const response = await apiClient.put<ApiResponse<User>>(`/users/${id}`, payload);
    return response.data.data;
  },

  toggleStatus: async (id: number, active: boolean): Promise<User> => {
    const response = await apiClient.patch<ApiResponse<User>>(
      `/users/${id}/status`,
      null,
      {
        params: { active },
      }
    );
    return response.data.data;
  },

  resetPassword: async (id: number, newPassword: string): Promise<{ message: string }> => {
    const response = await apiClient.patch<ApiResponse<null>>(
      `/users/${id}/reset-password`,
      { newPassword: newPassword.trim() }
    );
    return {
      message: response.data.message || 'Password reset successfully',
    };
  },

  deleteUser: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete<ApiResponse<null>>(`/users/${id}`);
    return {
      message: response.data.message || 'User deleted successfully',
    };
  },
};

export default userService;
