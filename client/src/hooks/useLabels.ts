import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { labelService } from '@/services/label.service';
import type { LabelColor } from '@/types/board.types';
import { boardKeys } from './useBoards';
import { cardKeys } from './useCards';

export function useCreateLabel(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string; color: LabelColor }) =>
      labelService.create(boardId, payload),
    onSuccess: (label) => {
      toast.success(`Label "${label.name}" created`);
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to create label'));
    },
  });
}

export function useUpdateLabel(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      labelId,
      payload,
    }: {
      labelId: string;
      payload: { name?: string; color?: LabelColor };
    }) => labelService.update(labelId, payload),
    onSuccess: () => {
      toast.success('Label updated');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update label'));
    },
  });
}

export function useDeleteLabel(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (labelId: string) => labelService.remove(labelId),
    onSuccess: () => {
      toast.success('Label deleted');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to delete label'));
    },
  });
}

export function useToggleCardLabel(boardId: string, cardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ labelId, assigned }: { labelId: string; assigned: boolean }) =>
      assigned
        ? labelService.removeFromCard(cardId, labelId)
        : labelService.assignToCard(cardId, labelId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(cardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update card label'));
    },
  });
}

