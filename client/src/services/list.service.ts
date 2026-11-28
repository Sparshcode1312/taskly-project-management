import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  BoardList,
  CreateListPayload,
  ReorderListPayload,
  UpdateListPayload,
} from '@/types/board.types';
import { apiClient } from './api';

export const listService = {
  async create(boardId: string, payload: CreateListPayload): Promise<BoardList> {
    const response = await apiClient.post<ApiSuccessResponse<{ list: BoardList }>>(
      `/boards/${boardId}/lists`,
      payload
    );
    return response.data.data.list;
  },

  async update(listId: string, payload: UpdateListPayload): Promise<BoardList> {
    const response = await apiClient.patch<ApiSuccessResponse<{ list: BoardList }>>(
      `/lists/${listId}`,
      payload
    );
    return response.data.data.list;
  },

  async reorder(
    listId: string,
    payload: ReorderListPayload
  ): Promise<{ boardId: string; lists: Array<{ id: string; position: number }> }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ boardId: string; lists: Array<{ id: string; position: number }> }>
    >(`/lists/${listId}/reorder`, payload);
    return response.data.data;
  },

  async remove(listId: string): Promise<{ id: string; boardId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; boardId: string } }>
    >(`/lists/${listId}`);
    return response.data.data.deleted;
  },
};

