import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboard.service';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  overview: (params?: { q?: string; page?: number; limit?: number }) =>
    ['dashboard', 'overview', params ?? {}] as const,
};

export function useDashboardOverview(params?: { q?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: dashboardKeys.overview(params),
    queryFn: () => dashboardService.getOverview(params),
    staleTime: 30 * 1000,
  });
}

