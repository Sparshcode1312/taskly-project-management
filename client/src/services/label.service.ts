import type { ApiSuccessResponse } from '@/types/api.types';
import type { BoardLabel, LabelColor } from '@/types/board.types';
import { apiClient } from './api';

export const labelService = {
  async listByBoard(boardId: string): Promise<BoardLabel[]> {
    const response = await apiClient.get<ApiSuccessResponse<{ labels: BoardLabel[] }>>(
      `/boards/${boardId}/labels`
    );
    return response.data.data.labels;
  },

  async create(
    boardId: string,
    payload: { name: string; color: LabelColor }
  ): Promise<BoardLabel> {
    const response = await apiClient.post<ApiSuccessResponse<{ label: BoardLabel }>>(
      `/boards/${boardId}/labels`,
      payload
    );
    return response.data.data.label;
  },

  async update(
    labelId: string,
    payload: { name?: string; color?: LabelColor }
  ): Promise<BoardLabel> {
    const response = await apiClient.patch<ApiSuccessResponse<{ label: BoardLabel }>>(
      `/labels/${labelId}`,
      payload
    );
    return response.data.data.label;
  },

  async remove(labelId: string): Promise<{ id: string; boardId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; boardId: string } }>
    >(`/labels/${labelId}`);
    return response.data.data.deleted;
  },

  async assignToCard(cardId: string, labelId: string): Promise<void> {
    await apiClient.post(`/cards/${cardId}/labels/${labelId}`);
  },

  async removeFromCard(cardId: string, labelId: string): Promise<void> {
    await apiClient.delete(`/cards/${cardId}/labels/${labelId}`);
  },
};

