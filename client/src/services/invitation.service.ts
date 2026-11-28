import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  InvitationPreview,
  InviteMemberPayload,
  WorkspaceInvitationItem,
  WorkspaceRole,
} from '@/types/workspace.types';
import { apiClient } from './api';

export const invitationService = {
  async listByWorkspace(workspaceId: string): Promise<WorkspaceInvitationItem[]> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ invitations: WorkspaceInvitationItem[] }>
    >(`/workspaces/${workspaceId}/invitations`);
    return response.data.data.invitations;
  },

  async create(
    workspaceId: string,
    payload: InviteMemberPayload
  ): Promise<WorkspaceInvitationItem> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ invitation: WorkspaceInvitationItem }>
    >(`/workspaces/${workspaceId}/invitations`, payload);
    return response.data.data.invitation;
  },

  async resend(
    workspaceId: string,
    invitationId: string
  ): Promise<WorkspaceInvitationItem> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ invitation: WorkspaceInvitationItem }>
    >(`/workspaces/${workspaceId}/invitations/${invitationId}/resend`);
    return response.data.data.invitation;
  },

  async revoke(workspaceId: string, invitationId: string): Promise<void> {
    await apiClient.delete(`/workspaces/${workspaceId}/invitations/${invitationId}`);
  },

  async preview(token: string): Promise<InvitationPreview> {
    const response = await apiClient.get<
      ApiSuccessResponse<{ invitation: InvitationPreview }>
    >('/invitations/preview', { params: { token } });
    return response.data.data.invitation;
  },

  async accept(token: string): Promise<{ workspaceId: string; role: WorkspaceRole }> {
    const response = await apiClient.post<
      ApiSuccessResponse<{ workspaceId: string; role: WorkspaceRole }>
    >('/invitations/accept', { token });
    return response.data.data;
  },
};

