import apiClient from './apiClient';
import type {
  ApiResponse,
  AttendanceBulkRequest,
  AttendanceFilterParams,
  AttendanceMarkRequest,
  AttendanceRecord,
  AttendanceSummaryResponse,
  DailyRosterResponse,
  MyAttendanceResponse,
  PageResponse,
} from '../types';

export const attendanceService = {
  // Self-service (all authenticated users)
  getMyAttendance: async (): Promise<MyAttendanceResponse> => {
    const response = await apiClient.get<ApiResponse<MyAttendanceResponse>>('/attendance/me');
    return response.data.data;
  },

  selfCheckIn: async (notes?: string): Promise<AttendanceRecord> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/me/check-in', {
      notes: notes?.trim() || undefined,
    });
    return response.data.data;
  },

  selfCheckOut: async (notes?: string): Promise<AttendanceRecord> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/me/check-out', {
      notes: notes?.trim() || undefined,
    });
    return response.data.data;
  },

  // Manager / Admin operations
  getDailyRoster: async (params?: {
    date?: string;
    department?: string;
    search?: string;
  }): Promise<DailyRosterResponse> => {
    const queryParams: Record<string, string> = {};
    if (params?.date) queryParams.date = params.date;
    if (params?.department) queryParams.department = params.department;
    if (params?.search && params.search.trim()) queryParams.search = params.search.trim();

    const response = await apiClient.get<ApiResponse<DailyRosterResponse>>('/attendance/roster', {
      params: queryParams,
    });
    return response.data.data;
  },

  getSummary: async (params?: {
    startDate?: string;
    endDate?: string;
    employeeId?: number;
    department?: string;
  }): Promise<AttendanceSummaryResponse> => {
    const queryParams: Record<string, string | number> = {};
    if (params?.startDate) queryParams.startDate = params.startDate;
    if (params?.endDate) queryParams.endDate = params.endDate;
    if (params?.employeeId) queryParams.employeeId = params.employeeId;
    if (params?.department) queryParams.department = params.department;

    const response = await apiClient.get<ApiResponse<AttendanceSummaryResponse>>('/attendance/summary', {
      params: queryParams,
    });
    return response.data.data;
  },

  getAttendanceHistory: async (
    params: AttendanceFilterParams = {}
  ): Promise<PageResponse<AttendanceRecord>> => {
    const { page = 0, size = 10, sort = 'attendanceDate,desc', ...rest } = params;
    const queryParams: Record<string, string | number> = {
      page,
      size,
      sort,
    };
    if (rest.employeeId) queryParams.employeeId = rest.employeeId;
    if (rest.department) queryParams.department = rest.department;
    if (rest.status) queryParams.status = rest.status;
    if (rest.startDate) queryParams.startDate = rest.startDate;
    if (rest.endDate) queryParams.endDate = rest.endDate;
    if (rest.search && rest.search.trim()) queryParams.search = rest.search.trim();

    const response = await apiClient.get<ApiResponse<PageResponse<AttendanceRecord>>>('/attendance', {
      params: queryParams,
    });
    return response.data.data;
  },

  markAttendance: async (data: AttendanceMarkRequest): Promise<AttendanceRecord> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance', data);
    return response.data.data;
  },

  bulkMarkAttendance: async (data: AttendanceBulkRequest): Promise<AttendanceRecord[]> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord[]>>('/attendance/bulk', data);
    return response.data.data;
  },

  checkIn: async (payload: {
    employeeId: number;
    attendanceDate?: string;
    checkInTime?: string;
    notes?: string;
  }): Promise<AttendanceRecord> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/check-in', payload);
    return response.data.data;
  },

  checkOut: async (payload: {
    employeeId: number;
    attendanceDate?: string;
    checkOutTime?: string;
    notes?: string;
  }): Promise<AttendanceRecord> => {
    const response = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/check-out', payload);
    return response.data.data;
  },

  updateAttendance: async (id: number, data: AttendanceMarkRequest): Promise<AttendanceRecord> => {
    const response = await apiClient.put<ApiResponse<AttendanceRecord>>(`/attendance/${id}`, data);
    return response.data.data;
  },

  deleteAttendance: async (id: number): Promise<void> => {
    await apiClient.delete<ApiResponse<void>>(`/attendance/${id}`);
  },
};

export default attendanceService;
