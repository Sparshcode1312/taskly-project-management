export type AppRole = 'OWNER' | 'MEMBER' | 'VIEWER';

export interface PermissionFlags {
  canViewWorkspace: boolean;
  canManageWorkspace: boolean;
  canDeleteWorkspace: boolean;
  canManageMembers: boolean;
  canTransferOwnership: boolean;
  canCreateBoard: boolean;
  canEditBoard: boolean;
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

export function normalizeAppRole(role?: string | null): AppRole {
  if (role === 'OWNER') return 'OWNER';
  if (role === 'VIEWER') return 'VIEWER';
  return 'MEMBER';
}

export function getPermissionsForRole(role: AppRole): PermissionFlags {
  if (role === 'OWNER') {
    return {
      canViewWorkspace: true,
      canManageWorkspace: true,
      canDeleteWorkspace: true,
      canManageMembers: true,
      canTransferOwnership: true,
      canCreateBoard: true,
      canEditBoard: true,
      canManageBoard: true,
      canDeleteBoard: true,
      canManageLists: true,
      canCreateCard: true,
      canUpdateCard: true,
      canMoveCard: true,
      canArchiveCard: true,
      canDeleteCard: true,
      canManageLabels: true,
      canAssignLabels: true,
      canCreateComment: true,
      canModerateComments: true,
      canViewActivity: true,
      canGenerateAiSummary: true,
    };
  }

  if (role === 'MEMBER') {
    return {
      canViewWorkspace: true,
      canManageWorkspace: false,
      canDeleteWorkspace: false,
      canManageMembers: false,
      canTransferOwnership: false,
      canCreateBoard: true,
      canEditBoard: true,
      canManageBoard: true,
      canDeleteBoard: false,
      canManageLists: true,
      canCreateCard: true,
      canUpdateCard: true,
      canMoveCard: true,
      canArchiveCard: true,
      canDeleteCard: false,
      canManageLabels: false,
      canAssignLabels: true,
      canCreateComment: true,
      canModerateComments: false,
      canViewActivity: true,
      canGenerateAiSummary: true,
    };
  }

  return {
    canViewWorkspace: true,
    canManageWorkspace: false,
    canDeleteWorkspace: false,
    canManageMembers: false,
    canTransferOwnership: false,
    canCreateBoard: false,
    canEditBoard: false,
    canManageBoard: false,
    canDeleteBoard: false,
    canManageLists: false,
    canCreateCard: false,
    canUpdateCard: false,
    canMoveCard: false,
    canArchiveCard: false,
    canDeleteCard: false,
    canManageLabels: false,
    canAssignLabels: false,
    canCreateComment: false,
    canModerateComments: false,
    canViewActivity: true,
    canGenerateAiSummary: false,
  };
}

