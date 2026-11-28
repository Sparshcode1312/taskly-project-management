import type { ApiSuccessResponse } from '@/types/api.types';
import type { CardCommentItem } from '@/types/board.types';
import { apiClient } from './api';

export interface CommentsListResponse {
  comments: CardCommentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const commentService = {
  async listByCard(
    cardId: string,
    params?: { page?: number; limit?: number }
  ): Promise<CommentsListResponse> {
    const response = await apiClient.get<ApiSuccessResponse<CommentsListResponse>>(
      `/cards/${cardId}/comments`,
      { params }
    );
    return response.data.data;
  },

  async create(cardId: string, content: string): Promise<CardCommentItem> {
    const response = await apiClient.post<ApiSuccessResponse<{ comment: CardCommentItem }>>(
      `/cards/${cardId}/comments`,
      { content }
    );
    return response.data.data.comment;
  },

  async update(commentId: string, content: string): Promise<CardCommentItem> {
    const response = await apiClient.patch<ApiSuccessResponse<{ comment: CardCommentItem }>>(
      `/comments/${commentId}`,
      { content }
    );
    return response.data.data.comment;
  },

  async remove(commentId: string): Promise<{ id: string; cardId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; cardId: string } }>
    >(`/comments/${commentId}`);
    return response.data.data.deleted;
  },
};

