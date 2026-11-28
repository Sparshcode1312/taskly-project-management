export type AppRole = 'OWNER' | 'MEMBER' | 'VIEWER';

export type PermissionAction =
  | 'WORKSPACE_VIEW'
  | 'WORKSPACE_MANAGE'
  | 'WORKSPACE_DELETE'
  | 'MEMBERS_MANAGE'
  | 'OWNERSHIP_TRANSFER'
  | 'BOARD_VIEW'
  | 'BOARD_CREATE'
  | 'BOARD_MANAGE'
  | 'BOARD_DELETE'
  | 'LISTS_MANAGE'
  | 'CARD_CREATE'
  | 'CARD_UPDATE'
  | 'CARD_MOVE'
  | 'CARD_ARCHIVE'
  | 'CARD_DELETE'
  | 'LABELS_MANAGE'
  | 'LABELS_ASSIGN'
  | 'COMMENT_VIEW'
  | 'COMMENT_CREATE'
  | 'COMMENT_EDIT_OWN'
  | 'COMMENT_DELETE_OWN'
  | 'COMMENT_DELETE_ANY'
  | 'ACTIVITY_VIEW'
  | 'AI_SUMMARY_GENERATE';

export interface WorkspacePermissionFlags {
  canViewWorkspace: boolean;
  canManageWorkspace: boolean;
  canDeleteWorkspace: boolean;
  canManageMembers: boolean;
  canTransferOwnership: boolean;
  canCreateBoard: boolean;
}

export interface BoardPermissionFlags {
  role: AppRole;
  canEdit: boolean;
  canAdmin: boolean;
  canViewBoard: boolean;
  canManageBoard: boolean;
  canDeleteBoard: boolean;
  canManageLists: boolean;
  canCreateCard: boolean;
  canUpdateCard: boolean;
  canMoveCard: boolean;
  canArchiveCard: boolean;
  canDeleteCard: boolean;
  canManageLabels: boolean;
  canAssignLabels: boolean;
  canCreateComment: boolean;
  canModerateComments: boolean;
  canViewActivity: boolean;
  canGenerateAiSummary: boolean;
}

