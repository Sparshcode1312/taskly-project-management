import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { boardService } from '@/services/board.service';
import type {
  BoardDetails,
  BoardFilterParams,
  CreateBoardPayload,
  UpdateBoardPayload,
} from '@/types/board.types';
import type { DashboardOverview } from '@/types/dashboard.types';
import type { WorkspaceDetails } from '@/types/workspace.types';
import { dashboardKeys } from './useDashboard';
import { workspaceKeys } from './useWorkspaces';

export const boardKeys = {
  all: ['boards'] as const,
  detailPrefix: (boardId: string) => ['boards', 'detail', boardId] as const,
  detail: (boardId: string, filters?: BoardFilterParams) =>
    ['boards', 'detail', boardId, filters ?? {}] as const,
  activity: (boardId: string) => ['boards', 'activity', boardId] as const,
  aiSummary: (boardId: string) => ['boards', 'ai-summary', boardId] as const,
};

export function useBoardDetails(boardId: string | undefined, filters?: BoardFilterParams) {
  return useQuery({
    queryKey: boardKeys.detail(boardId ?? '', filters),
    queryFn: () => boardService.getById(boardId!, filters),
    enabled: Boolean(boardId),
    staleTime: 15 * 1000,
  });
}

export function useBoardActivity(boardId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: boardKeys.activity(boardId ?? ''),
    queryFn: () => boardService.getActivity(boardId!, { limit: 30 }),
    enabled: Boolean(boardId) && enabled,
    staleTime: 10 * 1000,
  });
}

export function useBoardAiSummary(boardId: string | undefined, enabled = false) {
  return useQuery({
    queryKey: boardKeys.aiSummary(boardId ?? ''),
    queryFn: () => boardService.getAiSummary(boardId!),
    enabled: Boolean(boardId) && enabled,
    staleTime: 30 * 1000,
    retry: false,
  });
}

export function useGenerateBoardAiSummary(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: { refresh?: boolean; timeZone?: string }) =>
      boardService.generateAiSummary(boardId, payload),
    onSuccess: (summary) => {
      queryClient.setQueryData(boardKeys.aiSummary(boardId), summary);
      toast.success(
        summary.cached ? 'Loaded current AI board summary' : 'AI board summary updated'
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to generate AI board summary'));
    },
  });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceId,
      payload,
    }: {
      workspaceId: string;
      payload: CreateBoardPayload;
    }) => boardService.create(workspaceId, payload),
    onSuccess: (board) => {
      toast.success(`Board "${board.title}" created`);
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to create board'));
    },
  });
}

export function useUpdateBoard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateBoardPayload) => boardService.update(boardId, payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        queryClient.setQueryData<BoardDetails>(key, {
          ...data,
          ...(payload.title !== undefined ? { title: payload.title } : {}),
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          ...(payload.background !== undefined ? { background: payload.background } : {}),
          ...(payload.visibility !== undefined ? { visibility: payload.visibility } : {}),
        });
      }

      return { previous };
    },
    onError: (error, _payload, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to update board'));
    },
    onSuccess: () => {
      toast.success('Board updated');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (boardId: string) => boardService.remove(boardId),
    onSuccess: (deleted) => {
      toast.success(`Board "${deleted.title}" deleted`);
      queryClient.removeQueries({ queryKey: boardKeys.detailPrefix(deleted.id) });
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to delete board'));
    },
  });
}

export function useToggleBoardStar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ boardId, starred }: { boardId: string; starred?: boolean }) =>
      boardService.toggleStar(boardId, starred),
    onMutate: async ({ boardId, starred }) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      await queryClient.cancelQueries({ queryKey: dashboardKeys.all });
      await queryClient.cancelQueries({ queryKey: workspaceKeys.all });

      const previousBoards = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });
      const previousDashboards = queryClient.getQueriesData<DashboardOverview>({
        queryKey: dashboardKeys.all,
      });
      const previousWorkspaces = queryClient.getQueriesData<WorkspaceDetails>({
        queryKey: workspaceKeys.all,
      });

      for (const [key, data] of previousBoards) {
        if (!data) continue;
        const nextStarred = starred !== undefined ? starred : !data.isStarred;
        queryClient.setQueryData<BoardDetails>(key, {
          ...data,
          isStarred: nextStarred,
        });
      }

      for (const [key, data] of previousDashboards) {
        if (!data || !('myBoards' in data)) continue;
        const flip = (isStarred: boolean) => (starred !== undefined ? starred : !isStarred);
        queryClient.setQueryData<DashboardOverview>(key, {
          ...data,
          myBoards: data.myBoards.map((b) =>
            b.id === boardId ? { ...b, isStarred: flip(b.isStarred) } : b
          ),
          recentBoards: data.recentBoards.map((b) =>
            b.id === boardId ? { ...b, isStarred: flip(b.isStarred) } : b
          ),
        });
      }

      for (const [key, data] of previousWorkspaces) {
        if (!data || !('boards' in data)) continue;
        queryClient.setQueryData<WorkspaceDetails>(key, {
          ...data,
          boards: data.boards.map((b) =>
            b.id === boardId
              ? { ...b, isStarred: starred !== undefined ? starred : !b.isStarred }
              : b
          ),
        });
      }

      return { previousBoards, previousDashboards, previousWorkspaces };
    },
    onError: (error, _vars, context) => {
      if (context?.previousBoards) {
        for (const [key, data] of context.previousBoards) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousDashboards) {
        for (const [key, data] of context.previousDashboards) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousWorkspaces) {
        for (const [key, data] of context.previousWorkspaces) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to update favorite status'));
    },
    onSettled: (_data, _error, { boardId }) => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}
