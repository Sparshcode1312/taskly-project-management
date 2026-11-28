import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { workspaceService } from '@/services/workspace.service';
import type { CreateWorkspacePayload, UpdateWorkspacePayload } from '@/types/workspace.types';
import { dashboardKeys } from './useDashboard';

export const workspaceKeys = {
  all: ['workspaces'] as const,
  list: (params?: { page?: number; limit?: number }) =>
    ['workspaces', 'list', params ?? {}] as const,
  detail: (workspaceId: string) => ['workspaces', 'detail', workspaceId] as const,
};

export function useWorkspaces(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: workspaceKeys.list(params),
    queryFn: () => workspaceService.list(params),
    staleTime: 30 * 1000,
  });
}

export function useWorkspaceDetails(workspaceId: string | undefined) {
  return useQuery({
    queryKey: workspaceKeys.detail(workspaceId ?? ''),
    queryFn: () => workspaceService.getById(workspaceId!),
    enabled: Boolean(workspaceId),
    staleTime: 30 * 1000,
  });
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateWorkspacePayload) => workspaceService.create(payload),
    onSuccess: (workspace) => {
      toast.success(`Workspace "${workspace.name}" created`);
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to create workspace'));
    },
  });
}

export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateWorkspacePayload) =>
      workspaceService.update(workspaceId, payload),
    onSuccess: (workspace) => {
      toast.success(`Workspace "${workspace.name}" updated`);
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update workspace'));
    },
  });
}

export function useDeleteWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (workspaceId: string) => workspaceService.remove(workspaceId),
    onSuccess: (deleted) => {
      toast.success(`Workspace "${deleted.name}" deleted`);
      queryClient.removeQueries({ queryKey: workspaceKeys.detail(deleted.id) });
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to delete workspace'));
    },
  });
}

