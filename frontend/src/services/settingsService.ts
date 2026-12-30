import apiClient from './apiClient';
import type { ApiResponse, BusinessSettings, BusinessSettingsFormData } from '../types';

export const settingsService = {
  /**
   * Retrieves active business settings.
   */
  getSettings: async (): Promise<BusinessSettings> => {
    const response = await apiClient.get<ApiResponse<BusinessSettings>>('/settings');
    return response.data.data;
  },

  /**
   * Updates business settings (Admin only).
   */
  updateSettings: async (data: BusinessSettingsFormData): Promise<BusinessSettings> => {
    const response = await apiClient.put<ApiResponse<BusinessSettings>>('/settings', data);
    return response.data.data;
  },
};

export default settingsService;
