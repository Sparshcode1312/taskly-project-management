import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { permissionsService } from '../permissions/permissions.service.js';
import type { PermissionAction } from '../permissions/permissions.types.js';

export type AccessMode = 'read' | 'edit' | 'admin';

export const publicUserSummarySelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} as const;

export const accessService = {
  async requireWorkspaceAction(
    workspaceId: string,
    userId: string,
    action: PermissionAction
  ) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId },
          take: 1,
        },
      },
    });

    if (!workspace) {
      throw AppError.notFound('Workspace not found', 'WORKSPACE_NOT_FOUND');
    }

    const membership = workspace.members[0];
    if (!membership) {
      throw AppError.forbidden('You do not have access to this workspace');
    }

    const effectiveRole = permissionsService.normalizeWorkspaceRole(membership.role);
    permissionsService.assertPermission(
      effectiveRole,
      action,
      'You do not have permission to perform this workspace action'
    );

    return { workspace, membership, effectiveRole: effectiveRole! };
  },

  async requireBoardAction(boardId: string, userId: string, action: PermissionAction) {
    const board = await prisma.board.findUnique({
      where: { id: boardId },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
            ownerId: true,
            members: {
              where: { userId },
              take: 1,
            },
          },
        },
        members: {
          where: { userId },
          take: 1,
        },
      },
    });

    if (!board || board.isArchived) {
      throw AppError.notFound('Board not found', 'BOARD_NOT_FOUND');
    }

    const workspaceMember = board.workspace.members[0];
    if (!workspaceMember) {
      throw AppError.forbidden('You do not have access to this board');
    }

    const boardMember = board.members[0] ?? null;
    const effectiveRole = permissionsService.resolveEffectiveBoardRole(
      workspaceMember.role,
      board.visibility,
      boardMember?.role ?? null
    );

    if (!effectiveRole) {
      throw AppError.forbidden('You do not have access to this private board');
    }

    permissionsService.assertPermission(effectiveRole, action);

    return { board, workspaceMember, boardMember, effectiveRole };
  },

  async requireListAction(listId: string, userId: string, action: PermissionAction) {
    const list = await prisma.list.findUnique({
      where: { id: listId },
      select: {
        id: true,
        boardId: true,
        title: true,
        position: true,
        isArchived: true,
      },
    });

    if (!list || list.isArchived) {
      throw AppError.notFound('List not found', 'LIST_NOT_FOUND');
    }

    const boardAccess = await accessService.requireBoardAction(list.boardId, userId, action);
    return { list, ...boardAccess };
  },

  async requireCardAction(
    cardId: string,
    userId: string,
    action: PermissionAction,
    options?: { allowArchived?: boolean }
  ) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      select: {
        id: true,
        listId: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        dueDate: true,
        position: true,
        isArchived: true,
        list: {
          select: {
            id: true,
            boardId: true,
            title: true,
            isArchived: true,
          },
        },
      },
    });

    if (!card || card.list.isArchived || (!options?.allowArchived && card.isArchived)) {
      throw AppError.notFound('Card not found', 'CARD_NOT_FOUND');
    }

    const boardAccess = await accessService.requireBoardAction(
      card.list.boardId,
      userId,
      action
    );
    return { card, ...boardAccess };
  },

  async requireLabelAction(labelId: string, userId: string, action: PermissionAction) {
    const label = await prisma.label.findUnique({
      where: { id: labelId },
      select: {
        id: true,
        boardId: true,
        name: true,
        color: true,
      },
    });

    if (!label) {
      throw AppError.notFound('Label not found', 'LABEL_NOT_FOUND');
    }

    const boardAccess = await accessService.requireBoardAction(label.boardId, userId, action);
    return { label, ...boardAccess };
  },

  async requireCommentAccess(
    commentId: string,
    userId: string,
    action: 'edit' | 'delete'
  ) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        cardId: true,
        authorId: true,
        content: true,
        card: {
          select: {
            id: true,
            title: true,
            isArchived: true,
            list: {
              select: {
                id: true,
                boardId: true,
                isArchived: true,
              },
            },
          },
        },
      },
    });

    if (!comment || comment.card.list.isArchived) {
      throw AppError.notFound('Comment not found', 'COMMENT_NOT_FOUND');
    }

    const boardAccess = await accessService.requireBoardAction(
      comment.card.list.boardId,
      userId,
      'COMMENT_VIEW'
    );

    const isAuthor = comment.authorId === userId;
    if (!permissionsService.canManageComment(boardAccess.effectiveRole, isAuthor, action)) {
      throw AppError.forbidden(
        action === 'edit'
          ? 'You can only edit your own comments'
          : 'You do not have permission to delete this comment'
      );
    }

    return { comment, ...boardAccess };
  },

  // Backward-compatible wrappers delegating to centralized permission checks
  async requireBoardAccess(boardId: string, userId: string, mode: AccessMode = 'read') {
    const action: PermissionAction =
      mode === 'admin' ? 'BOARD_DELETE' : mode === 'edit' ? 'CARD_UPDATE' : 'BOARD_VIEW';
    return accessService.requireBoardAction(boardId, userId, action);
  },

  async requireListAccess(listId: string, userId: string, mode: AccessMode = 'read') {
    const action: PermissionAction = mode === 'read' ? 'BOARD_VIEW' : 'LISTS_MANAGE';
    return accessService.requireListAction(listId, userId, action);
  },

  async requireCardAccess(
    cardId: string,
    userId: string,
    mode: AccessMode = 'read',
    options?: { allowArchived?: boolean }
  ) {
    const action: PermissionAction = mode === 'read' ? 'BOARD_VIEW' : 'CARD_UPDATE';
    return accessService.requireCardAction(cardId, userId, action, options);
  },
};
