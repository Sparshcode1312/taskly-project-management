import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { cardService } from '@/services/card.service';
import type {
  BoardDetails,
  CreateCardPayload,
  MoveCardPayload,
  UpdateCardPayload,
} from '@/types/board.types';
import { boardKeys } from './useBoards';
import { dashboardKeys } from './useDashboard';

export const cardKeys = {
  all: ['cards'] as const,
  detail: (cardId: string) => ['cards', 'detail', cardId] as const,
  archived: (boardId: string) => ['cards', 'archived', boardId] as const,
};

export function useCardDetails(cardId: string | null) {
  return useQuery({
    queryKey: cardKeys.detail(cardId ?? ''),
    queryFn: () => cardService.getById(cardId!),
    enabled: Boolean(cardId),
    staleTime: 10 * 1000,
  });
}

export function useArchivedCards(boardId: string | undefined, enabled = false) {
  return useQuery({
    queryKey: cardKeys.archived(boardId ?? ''),
    queryFn: () => cardService.listArchived(boardId!, { limit: 50 }),
    enabled: Boolean(boardId) && enabled,
    staleTime: 10 * 1000,
  });
}

export function useCreateCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, payload }: { listId: string; payload: CreateCardPayload }) =>
      cardService.create(listId, payload),
    onSuccess: (createdCard) => {
      toast.success(`Card "${createdCard.title}" created`);
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to create card'));
    },
  });
}

export function useUpdateCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, payload }: { cardId: string; payload: UpdateCardPayload }) =>
      cardService.update(cardId, payload),
    onSuccess: (updatedCard) => {
      toast.success('Card saved');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(updatedCard.id) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update card'));
    },
  });
}

export function useDuplicateCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, title }: { cardId: string; title?: string }) =>
      cardService.duplicate(cardId, title),
    onSuccess: (duplicated) => {
      toast.success(`Card duplicated as "${duplicated.title}"`);
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to duplicate card'));
    },
  });
}

export function useArchiveCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, archived }: { cardId: string; archived: boolean }) =>
      archived ? cardService.archive(cardId, true) : cardService.restore(cardId),
    onSuccess: (updatedCard, { archived }) => {
      toast.success(archived ? 'Card archived' : 'Card restored to list');
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(updatedCard.id) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.archived(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update archive status'));
    },
  });
}

export function useDeleteCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cardId: string) => cardService.remove(cardId),
    onMutate: async (cardId) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        queryClient.setQueryData<BoardDetails>(key, {
          ...data,
          lists: data.lists.map((list) => ({
            ...list,
            cards: list.cards.filter((card) => card.id !== cardId),
          })),
        });
      }

      return { previous };
    },
    onError: (error, _cardId, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, 'Failed to delete card'));
    },
    onSuccess: (deleted) => {
      toast.success('Card deleted');
      queryClient.removeQueries({ queryKey: cardKeys.detail(deleted.id) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.archived(boardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}

export function useMoveCard(boardId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, payload }: { cardId: string; payload: MoveCardPayload }) =>
      cardService.move(cardId, payload),
    onMutate: async ({ cardId, payload }) => {
      await queryClient.cancelQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      const previous = queryClient.getQueriesData<BoardDetails>({
        queryKey: boardKeys.detailPrefix(boardId),
      });

      for (const [key, data] of previous) {
        if (!data) continue;
        let movedCard: BoardDetails['lists'][number]['cards'][number] | undefined;

        const listsWithoutCard = data.lists.map((list) => {
          const found = list.cards.find((c) => c.id === cardId);
          if (found) {
            movedCard = found;
          }
          return {
            ...list,
            cards: list.cards.filter((c) => c.id !== cardId),
          };
        });

        if (movedCard) {
          const cardToInsert = { ...movedCard, listId: payload.targetListId };
          const updatedLists = listsWithoutCard.map((list) => {
            if (list.id !== payload.targetListId) {
              return list;
            }
            const nextCards = [...list.cards];
            const clamped = Math.max(0, Math.min(payload.position, nextCards.length));
            nextCards.splice(clamped, 0, cardToInsert);
            return {
              ...list,
              cards: nextCards.map((c, idx) => ({ ...c, position: idx })),
            };
          });

          queryClient.setQueryData<BoardDetails>(key, {
            ...data,
            lists: updatedLists,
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
      toast.error(getApiErrorMessage(error, 'Failed to move card'));
    },
    onSettled: (_movedCard, _error, { cardId }) => {
      void queryClient.invalidateQueries({ queryKey: boardKeys.detailPrefix(boardId) });
      void queryClient.invalidateQueries({ queryKey: cardKeys.detail(cardId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.activity(boardId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
  });
}
