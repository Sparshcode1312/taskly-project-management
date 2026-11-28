import type { AppRole, PermissionAction } from './permissions.types.js';

export const ROLE_RANK: Record<AppRole, number> = {
  VIEWER: 1,
  MEMBER: 2,
  OWNER: 3,
};

/**
 * Centralized RBAC permission matrix.
 *
 * Inheritance rule:
 * - Workspace membership grants baseline access to workspace-visible boards.
 * - Direct board membership can further restrict a workspace MEMBER to VIEWER,
 *   or grant access to a PRIVATE board, but can NEVER elevate a workspace VIEWER
 *   to MEMBER/OWNER or elevate a workspace MEMBER to OWNER.
 * - Workspace OWNER always retains full authority across the workspace and its boards.
 */
export const ROLE_PERMISSIONS: Record<AppRole, ReadonlySet<PermissionAction>> = {
  OWNER: new Set<PermissionAction>([
    'WORKSPACE_VIEW',
    'WORKSPACE_MANAGE',
    'WORKSPACE_DELETE',
    'MEMBERS_MANAGE',
    'OWNERSHIP_TRANSFER',
    'BOARD_VIEW',
    'BOARD_CREATE',
    'BOARD_MANAGE',
    'BOARD_DELETE',
    'LISTS_MANAGE',
    'CARD_CREATE',
    'CARD_UPDATE',
    'CARD_MOVE',
    'CARD_ARCHIVE',
    'CARD_DELETE',
    'LABELS_MANAGE',
    'LABELS_ASSIGN',
    'COMMENT_VIEW',
    'COMMENT_CREATE',
    'COMMENT_EDIT_OWN',
    'COMMENT_DELETE_OWN',
    'COMMENT_DELETE_ANY',
    'ACTIVITY_VIEW',
    'AI_SUMMARY_GENERATE',
  ]),
  MEMBER: new Set<PermissionAction>([
    'WORKSPACE_VIEW',
    'BOARD_VIEW',
    'BOARD_CREATE',
    'BOARD_MANAGE',
    'LISTS_MANAGE',
    'CARD_CREATE',
    'CARD_UPDATE',
    'CARD_MOVE',
    'CARD_ARCHIVE',
    'LABELS_ASSIGN',
    'COMMENT_VIEW',
    'COMMENT_CREATE',
    'COMMENT_EDIT_OWN',
    'COMMENT_DELETE_OWN',
    'ACTIVITY_VIEW',
    'AI_SUMMARY_GENERATE',
  ]),
  VIEWER: new Set<PermissionAction>([
    'WORKSPACE_VIEW',
    'BOARD_VIEW',
    'COMMENT_VIEW',
    'ACTIVITY_VIEW',
  ]),
};

export const ASSIGNABLE_MEMBER_ROLES: readonly ('MEMBER' | 'VIEWER')[] = ['MEMBER', 'VIEWER'];

