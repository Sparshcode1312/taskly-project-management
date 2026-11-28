import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  ChangeMemberRolePayload,
  TransferOwnershipPayload,
  WorkspaceMemberItem,
} from '@/types/workspace.types';
import { apiClient } from './api';

export const memberService = {
  async listByWorkspace(
    workspaceId: string,
    q?: string
  ): Promise<WorkspaceMemberItem[]> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ members: WorkspaceMemberItem[] }>
    >(`/workspaces/${workspaceId}/members`, {
      params: q ? { q } : undefined,
    });
    return response.data.data.members;
  },

  async changeRole(
    workspaceId: string,
    memberId: string,
    payload: ChangeMemberRolePayload
  ): Promise<WorkspaceMemberItem> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ member: WorkspaceMemberItem }>
    >(`/workspaces/${workspaceId}/members/${memberId}/role`, payload);
    return response.data.data.member;
  },

  async remove(
    workspaceId: string,
    memberId: string
  ): Promise<{ id: string; userId: string }> {
    const response = await apiClient.delete<
      ApiSuccessResponse<{ deleted: { id: string; userId: string } }>
    >(`/workspaces/${workspaceId}/members/${memberId}`);
    return response.data.data.deleted;
  },

  async transferOwnership(
    workspaceId: string,
    payload: TransferOwnershipPayload
  ): Promise<{ id: string; ownerId: string }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ workspace: { id: string; ownerId: string } }>
    >(`/workspaces/${workspaceId}/transfer-ownership`, payload);
    return response.data.data.workspace;
  },
};

