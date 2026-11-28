import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { commentService } from '@/services/comment.service';
import { boardKeys } from './useBoards';
import { cardKeys } from './useCards';

export function useCreateComment(boardId: string, cardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => commentService.create(cardId, content),
    onSuccess: () => {
      toast.success('Comment added');
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(cardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to add comment'));
    },
  });
}

export function useUpdateComment(boardId: string, cardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      commentService.update(commentId, content),
    onSuccess: () => {
      toast.success('Comment updated');
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(cardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update comment'));
    },
  });
}

export function useDeleteComment(boardId: string, cardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) => commentService.remove(commentId),
    onSuccess: () => {
      toast.success('Comment deleted');
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(cardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to delete comment'));
    },
  });
}

