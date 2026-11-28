import { BoardRole, BoardVisibility, WorkspaceRole } from '@prisma/client';
import { AppError } from '../../utils/app-error.js';
import { ROLE_PERMISSIONS } from './permissions.constants.js';
import type {
  AppRole,
  BoardPermissionFlags,
  PermissionAction,
  WorkspacePermissionFlags,
} from './permissions.types.js';

export const permissionsService = {
  normalizeWorkspaceRole(role: WorkspaceRole | null | undefined): AppRole | null {
    if (!role) return null;
    if (role === WorkspaceRole.OWNER) return 'OWNER';
    if (role === WorkspaceRole.VIEWER) return 'VIEWER';
    return 'MEMBER';
  },

  resolveEffectiveBoardRole(
    workspaceRole: WorkspaceRole | null | undefined,
    visibility: BoardVisibility,
    boardRole?: BoardRole | null
  ): AppRole | null {
    const normalizedWorkspace = this.normalizeWorkspaceRole(workspaceRole);
    if (!normalizedWorkspace) {
      return null;
    }

    // Workspace OWNER always retains full workspace authority
    if (normalizedWorkspace === 'OWNER') {
      return 'OWNER';
    }

    // Private boards require explicit board membership for non-owners
    if (visibility === BoardVisibility.PRIVATE && !boardRole) {
      return null;
    }

    // Workspace VIEWER can never be elevated by a board-level role
    if (normalizedWorkspace === 'VIEWER') {
      return 'VIEWER';
    }

    // Workspace MEMBER can be restricted to VIEWER on a specific board
    if (boardRole === BoardRole.VIEWER) {
      return 'VIEWER';
    }

    return 'MEMBER';
  },

  hasPermission(role: AppRole | null | undefined, action: PermissionAction): boolean {
    if (!role) return false;
    return ROLE_PERMISSIONS[role].has(action);
  },

  assertPermission(
    role: AppRole | null | undefined,
    action: PermissionAction,
    message = 'You do not have permission to perform this action'
  ): void {
    if (!this.hasPermission(role, action)) {
      throw AppError.forbidden(message);
    }
  },

  canViewWorkspace(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'WORKSPACE_VIEW');
  },

  canManageWorkspace(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'WORKSPACE_MANAGE');
  },

  canDeleteWorkspace(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'WORKSPACE_DELETE');
  },

  canManageMembers(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'MEMBERS_MANAGE');
  },

  canTransferOwnership(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'OWNERSHIP_TRANSFER');
  },

  canViewBoard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'BOARD_VIEW');
  },

  canCreateBoard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'BOARD_CREATE');
  },

  canManageBoard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'BOARD_MANAGE');
  },

  canDeleteBoard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'BOARD_DELETE');
  },

  canManageLists(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'LISTS_MANAGE');
  },

  canCreateCard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'CARD_CREATE');
  },

  canUpdateCard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'CARD_UPDATE');
  },

  canMoveCard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'CARD_MOVE');
  },

  canArchiveCard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'CARD_ARCHIVE');
  },

  canDeleteCard(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'CARD_DELETE');
  },

  canManageLabels(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'LABELS_MANAGE');
  },

  canAssignLabels(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'LABELS_ASSIGN');
  },

  canCreateComment(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'COMMENT_CREATE');
  },

  canManageComment(
    role: AppRole | null | undefined,
    isAuthor: boolean,
    operation: 'edit' | 'delete'
  ): boolean {
    if (!role) return false;
    if (operation === 'edit') {
      return isAuthor && this.hasPermission(role, 'COMMENT_EDIT_OWN');
    }
    if (this.hasPermission(role, 'COMMENT_DELETE_ANY')) {
      return true;
    }
    return isAuthor && this.hasPermission(role, 'COMMENT_DELETE_OWN');
  },

  canViewActivity(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'ACTIVITY_VIEW');
  },

  canGenerateAiSummary(role: AppRole | null | undefined): boolean {
    return this.hasPermission(role, 'AI_SUMMARY_GENERATE');
  },

  getWorkspacePermissionFlags(role: AppRole): WorkspacePermissionFlags {
    return {
      canViewWorkspace: this.canViewWorkspace(role),
      canManageWorkspace: this.canManageWorkspace(role),
      canDeleteWorkspace: this.canDeleteWorkspace(role),
      canManageMembers: this.canManageMembers(role),
      canTransferOwnership: this.canTransferOwnership(role),
      canCreateBoard: this.canCreateBoard(role),
    };
  },

  getBoardPermissionFlags(role: AppRole): BoardPermissionFlags {
    return {
      role,
      canEdit: this.canUpdateCard(role),
      canAdmin: this.canDeleteBoard(role),
      canViewBoard: this.canViewBoard(role),
      canManageBoard: this.canManageBoard(role),
      canDeleteBoard: this.canDeleteBoard(role),
      canManageLists: this.canManageLists(role),
      canCreateCard: this.canCreateCard(role),
      canUpdateCard: this.canUpdateCard(role),
      canMoveCard: this.canMoveCard(role),
      canArchiveCard: this.canArchiveCard(role),
      canDeleteCard: this.canDeleteCard(role),
      canManageLabels: this.canManageLabels(role),
      canAssignLabels: this.canAssignLabels(role),
      canCreateComment: this.canCreateComment(role),
      canModerateComments: this.hasPermission(role, 'COMMENT_DELETE_ANY'),
      canViewActivity: this.canViewActivity(role),
      canGenerateAiSummary: this.canGenerateAiSummary(role),
    };
  },
};

