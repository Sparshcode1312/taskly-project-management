import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  ArchivedCardItem,
  CardDetails,
  CardSummary,
  CreateCardPayload,
  MoveCardPayload,
  UpdateCardPayload,
} from '@/types/board.types';
import { apiClient } from './api';

export interface ArchivedCardsResponse {
  cards: ArchivedCardItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const cardService = {
  async create(listId: string, payload: CreateCardPayload): Promise<CardSummary> {
    const response = await apiClient.post<ApiSuccessResponse<{ card: CardSummary }>>(
      `/lists/${listId}/cards`,
      payload
    );
    return response.data.data.card;
  },

  async getById(cardId: string): Promise<CardDetails> {
    const response = await apiClient.get<ApiSuccessResponse<{ card: CardDetails }>>(
      `/cards/${cardId}`
    );
    return response.data.data.card;
  },

  async listArchived(
    boardId: string,
    params?: { page?: number; limit?: number }
  ): Promise<ArchivedCardsResponse> {
    const response = await apiClient.get<ApiSuccessResponse<ArchivedCardsResponse>>(
      `/boards/${boardId}/cards/archived`,
      { params }
    );
    return response.data.data;
  },

  async update(cardId: string, payload: UpdateCardPayload): Promise<CardSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ card: CardSummary }>>(
      `/cards/${cardId}`,
      payload
    );
    return response.data.data.card;
  },

  async duplicate(cardId: string, title?: string): Promise<CardSummary> {
    const response = await apiClient.post<ApiSuccessResponse<{ card: CardSummary }>>(
      `/cards/${cardId}/duplicate`,
      title ? { title } : {}
    );
    return response.data.data.card;
  },

  async archive(cardId: string, archived = true): Promise<CardSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ card: CardSummary }>>(
      `/cards/${cardId}/archive`,
      { archived }
    );
    return response.data.data.card;
  },

  async restore(cardId: string): Promise<CardSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ card: CardSummary }>>(
      `/cards/${cardId}/restore`
    );
    return response.data.data.card;
  },

  async move(cardId: string, payload: MoveCardPayload): Promise<CardSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ card: CardSummary }>>(
      `/cards/${cardId}/move`,
      payload
    );
    return response.data.data.card;
  },

  async remove(cardId: string): Promise<{ id: string; listId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; listId: string } }>
    >(`/cards/${cardId}`);
    return response.data.data.deleted;
  },
};
