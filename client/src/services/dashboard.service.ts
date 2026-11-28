import type { ApiSuccessResponse } from '@/types/api.types';
import type { DashboardOverview } from '@/types/dashboard.types';
import { apiClient } from './api';

export const dashboardService = {
  async getOverview(params?: { q?: string; page?: number; limit?: number }): Promise<DashboardOverview> {
    const response = await apiClient.get<ApiSuccessResponse<DashboardOverview>>('/dashboard', {
      params,
    });
    return response.data.data;
  },
};

