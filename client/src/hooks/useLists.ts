import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { listService } from '@/services/list.service';
import type { BoardDetails, CreateListPayload, UpdateListPayload } from '@/types/board.types';
import { boardKeys } from './useBoards';
import { dashboardKeys } from './useDashboard';

export function useCreateList(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateListPayload) => listService.create(boardId, payload),
    onSuccess: (createdList) => {
      toast.success(`List "${createdList.title}" added`);
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to create list'));
    },
  });
}

export function useUpdateList(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, payload }: { listId: string; payload: UpdateListPayload }) =>
      listService.update(listId, payload),
    onMutate: async ({ listId, payload }) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        queryClient.setQueryData<BoardDetails>(key, {
          ...data,
          lists: data.lists.map((list) =>
            list.id === listId ? { ...list, title: payload.title } : list
          ),
        });
      }

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to rename list'));
    },
    onSuccess: () => {
      toast.success('List renamed');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
  });
}

export function useDeleteList(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (listId: string) => listService.remove(listId),
    onMutate: async (listId) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        queryClient.setQueryData<BoardDetails>(key, {
          ...data,
          lists: data.lists.filter((list) => list.id !== listId),
        });
      }

      return { previous };
    },
    onError: (error, _listId, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to delete list'));
    },
    onSuccess: () => {
      toast.success('List deleted');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useReorderList(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, position }: { listId: string; position: number }) =>
      listService.reorder(listId, { position }),
    onMutate: async ({ listId, position }) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        const nextLists = [...data.lists];
        const currentIndex = nextLists.findIndex((l) => l.id === listId);
        if (currentIndex !== -1) {
          const [moved] = nextLists.splice(currentIndex, 1);
          const targetIndex = Math.max(0, Math.min(position, nextLists.length));
          nextLists.splice(targetIndex, 0, moved);

          queryClient.setQueryData<BoardDetails>(key, {
            ...data,
            lists: nextLists.map((l, idx) => ({ ...l, position: idx })),
          });
        }
      }

      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to reorder list'));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
  });
}
