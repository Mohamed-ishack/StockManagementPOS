import apiClient from './apiClient';
import type { ApiResponse, AuthResponse, User } from '../types';

export interface LoginPayload {
  username: string;
  password: string;
}

export const authService = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    return res.data.data;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Continue client cleanup even if backend call fails
    }
  },
};

export default authService;
