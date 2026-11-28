import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/services/api';
import { invitationService } from '@/services/invitation.service';
import { memberService } from '@/services/member.service';
import type {
  AssignableWorkspaceRole,
  InviteMemberPayload,
} from '@/types/workspace.types';
import { boardKeys } from './useBoards';
import { dashboardKeys } from './useDashboard';
import { workspaceKeys } from './useWorkspaces';

export const memberKeys = {
  invitations: (workspaceId: string) => ['workspaces', 'invitations', workspaceId] as const,
  preview: (token: string) => ['invitations', 'preview', token] as const,
};

export function useWorkspaceInvitations(workspaceId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: memberKeys.invitations(workspaceId ?? ''),
    queryFn: () => invitationService.listByWorkspace(workspaceId!),
    enabled: Boolean(workspaceId) && enabled,
    staleTime: 15 * 1000,
  });
}

export function useInviteMember(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteMemberPayload) =>
      invitationService.create(workspaceId, payload),
    onSuccess: (invitation) => {
      toast.success(`Invitation created for ${invitation.email}`);
      void queryClient.invalidateQueries({ queryKey: memberKeys.invitations(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to send invitation'));
    },
  });
}

export function useResendInvitation(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      invitationService.resend(workspaceId, invitationId),
    onSuccess: (invitation) => {
      toast.success(`Invitation refreshed for ${invitation.email}`);
      void queryClient.invalidateQueries({ queryKey: memberKeys.invitations(workspaceId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to resend invitation'));
    },
  });
}

export function useRevokeInvitation(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      invitationService.revoke(workspaceId, invitationId),
    onSuccess: () => {
      toast.success('Invitation cancelled');
      void queryClient.invalidateQueries({ queryKey: memberKeys.invitations(workspaceId) });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to cancel invitation'));
    },
  });
}

export function useChangeMemberRole(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      memberId,
      role,
    }: {
      memberId: string;
      role: AssignableWorkspaceRole;
    }) => memberService.changeRole(workspaceId, memberId, { role }),
    onSuccess: (member) => {
      toast.success(`Updated ${member.user.name}'s role to ${member.role}`);
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.detail(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: boardKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to update member role'));
    },
  });
}

export function useRemoveMember(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: string) => memberService.remove(workspaceId, memberId),
    onSuccess: () => {
      toast.success('Member removed from workspace');
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.detail(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to remove member'));
    },
  });
}

export function useTransferOwnership(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newOwnerUserId: string) =>
      memberService.transferOwnership(workspaceId, { newOwnerUserId }),
    onSuccess: () => {
      toast.success('Workspace ownership transferred');
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: boardKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to transfer ownership'));
    },
  });
}

export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: memberKeys.preview(token),
    queryFn: () => invitationService.preview(token),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => invitationService.accept(token),
    onSuccess: () => {
      toast.success('Joined workspace');
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
      void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Unable to accept invitation'));
    },
  });
}

