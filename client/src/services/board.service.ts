import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  ActivityLogEntry,
  BoardAiSummaryRecord,
  BoardDetails,
  BoardFilterParams,
  BoardSummary,
  CreateBoardPayload,
  UpdateBoardPayload,
} from '@/types/board.types';
import { apiClient } from './api';

export interface BoardListResponse {
  boards: BoardSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface BoardActivityResponse {
  activities: ActivityLogEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const boardService = {
  async listByWorkspace(
    workspaceId: string,
    params?: { q?: string; starred?: boolean; page?: number; limit?: number }
  ): Promise<BoardListResponse> {
    const response = await apiClient.get<ApiSuccessResponse<BoardListResponse>>(
      `/workspaces/${workspaceId}/boards`,
      { params }
    );
    return response.data.data;
  },

  async getById(boardId: string, filters?: BoardFilterParams): Promise<BoardDetails> {
    const params: Record<string, string> = {};
    if (filters?.q) params.q = filters.q;
    if (filters?.priority) params.priority = filters.priority;
    if (filters?.labelId) params.labelId = filters.labelId;
    if (filters?.due) params.due = filters.due;
    if (filters?.archived) params.archived = 'true';

    const response = await apiClient.get<ApiSuccessResponse<{ board: BoardDetails }>>(
      `/boards/${boardId}`,
      { params }
    );
    return response.data.data.board;
  },

  async getActivity(
    boardId: string,
    params?: { page?: number; limit?: number }
  ): Promise<BoardActivityResponse> {
    const response = await apiClient.get<ApiSuccessResponse<BoardActivityResponse>>(
      `/boards/${boardId}/activity`,
      { params }
    );
    return response.data.data;
  },

  async create(workspaceId: string, payload: CreateBoardPayload): Promise<BoardSummary> {
    const response = await apiClient.post<ApiSuccessResponse<{ board: BoardSummary }>>(
      `/workspaces/${workspaceId}/boards`,
      payload
    );
    return response.data.data.board;
  },

  async update(boardId: string, payload: UpdateBoardPayload): Promise<BoardSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ board: BoardSummary }>>(
      `/boards/${boardId}`,
      payload
    );
    return response.data.data.board;
  },

  async toggleStar(
    boardId: string,
    starred?: boolean
  ): Promise<{ boardId: string; isStarred: boolean }> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ boardId: string; isStarred: boolean }>
    >(`/boards/${boardId}/star`, starred !== undefined ? { starred } : {});
    return response.data.data;
  },

  async remove(boardId: string): Promise<{ id: string; title: string; workspaceId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; title: string; workspaceId: string } }>
    >(`/boards/${boardId}`);
    return response.data.data.deleted;
  },

  async getAiSummary(boardId: string): Promise<BoardAiSummaryRecord | null> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ summary: BoardAiSummaryRecord | null }>
    >(`/boards/${boardId}/ai-summary`);
    return response.data.data.summary;
  },

  async generateAiSummary(
    boardId: string,
    payload?: { refresh?: boolean; timeZone?: string }
  ): Promise<BoardAiSummaryRecord> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ summary: BoardAiSummaryRecord }>
    >(`/boards/${boardId}/ai-summary`, payload ?? {});
    return response.data.data.summary;
  },
};
