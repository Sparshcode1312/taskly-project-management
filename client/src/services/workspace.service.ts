import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  CreateWorkspacePayload,
  UpdateWorkspacePayload,
  WorkspaceDetails,
  WorkspaceSummary,
} from '@/types/workspace.types';
import { apiClient } from './api';

export interface WorkspaceListResponse {
  workspaces: WorkspaceSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const workspaceService = {
  async list(params?: { page?: number; limit?: number }): Promise<WorkspaceListResponse> {
    const response = await apiClient.get<ApiSuccessResponse<WorkspaceListResponse>>('/workspaces', {
      params,
    });
    return response.data.data;
  },

  async getById(workspaceId: string): Promise<WorkspaceDetails> {
    const response = await apiClient.get<ApiSuccessResponse<{ workspace: WorkspaceDetails }>>(
      `/workspaces/${workspaceId}`
    );
    return response.data.data.workspace;
  },

  async create(payload: CreateWorkspacePayload): Promise<WorkspaceSummary> {
    const response = await apiClient.post<ApiSuccessResponse<{ workspace: WorkspaceSummary }>>(
      '/workspaces',
      payload
    );
    return response.data.data.workspace;
  },

  async update(
    workspaceId: string,
    payload: UpdateWorkspacePayload
  ): Promise<WorkspaceSummary> {
    const response = await apiClient.patch<ApiSuccessResponse<{ workspace: WorkspaceSummary }>>(
      `/workspaces/${workspaceId}`,
      payload
    );
    return response.data.data.workspace;
  },

  async remove(workspaceId: string): Promise<{ id: string; name: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; name: string } }>
    >(`/workspaces/${workspaceId}`);
    return response.data.data.deleted;
  },
};

