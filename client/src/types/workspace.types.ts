export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type AssignableWorkspaceRole = 'MEMBER' | 'VIEWER';
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface WorkspacePermissionFlags {
  canViewWorkspace: boolean;
  canManageWorkspace: boolean;
  canDeleteWorkspace: boolean;
  canManageMembers: boolean;
  canTransferOwnership: boolean;
  canCreateBoard: boolean;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  ownerId?: string;
  owner?: UserSummary;
  currentUserRole: WorkspaceRole;
  memberCount: number;
  boardCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMemberItem {
  id: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: UserSummary;
}

export interface WorkspaceBoardSummary {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  background: BoardBackground;
  visibility: 'WORKSPACE' | 'PRIVATE';
  position: number;
  createdBy: UserSummary;
  isStarred: boolean;
  listCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceDetails {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  ownerId: string;
  owner: UserSummary;
  currentUserRole: WorkspaceRole;
  permissions?: WorkspacePermissionFlags;
  createdAt: string;
  updatedAt: string;
  members: WorkspaceMemberItem[];
  boards: WorkspaceBoardSummary[];
}

export interface WorkspaceInvitationItem {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  invitedBy: UserSummary;
  devInviteUrl?: string;
}

export interface InvitationPreview {
  workspaceName: string;
  role: WorkspaceRole;
  invitedByName: string;
  email: string;
  expiresAt: string;
}

export interface InviteMemberPayload {
  email: string;
  role: AssignableWorkspaceRole;
}

export interface ChangeMemberRolePayload {
  role: AssignableWorkspaceRole;
}

export interface TransferOwnershipPayload {
  newOwnerUserId: string;
}

export interface CreateWorkspacePayload {
  name: string;
  description?: string | null;
}

export interface UpdateWorkspacePayload {
  name?: string;
  description?: string | null;
}

import type { BoardBackground } from './board.types';

