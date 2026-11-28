import { AppError } from '../../utils/app-error.js';
import type {
  BoardDetailFilterQuery,
  BoardSearchQuery,
  CreateBoardBody,
  UpdateBoardBody,
} from '../../validators/board.validator.js';
import { mapCardSummary } from '../cards/card.service.js';
import { permissionsService } from '../permissions/permissions.service.js';
import { accessService } from '../shared/access.service.js';
import { boardRepository } from './board.repository.js';

export const boardService = {
  async createBoard(workspaceId: string, userId: string, input: CreateBoardBody) {
    await accessService.requireWorkspaceAction(workspaceId, userId, 'BOARD_CREATE');

    const board = await boardRepository.createInWorkspace({
      workspaceId,
      title: input.title,
      description: input.description ?? null,
      background: input.background,
      visibility: input.visibility,
      createdById: userId,
    });

    return {
      id: board.id,
      workspaceId: board.workspaceId,
      workspace: board.workspace,
      title: board.title,
      description: board.description,
      background: board.background,
      visibility: board.visibility,
      position: board.position,
      createdBy: board.createdBy,
      isStarred: false,
      listCount: board._count.lists,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
    };
  },

  async listWorkspaceBoards(
    workspaceId: string,
    userId: string,
    query: BoardSearchQuery
  ) {
    await accessService.requireWorkspaceAction(workspaceId, userId, 'WORKSPACE_VIEW');

    const { items, total } = await boardRepository.findManyInWorkspace({
      workspaceId,
      userId,
      q: query.q,
      starred: query.starred,
      page: query.page,
      limit: query.limit,
    });

    return {
      boards: items.map((board) => ({
        id: board.id,
        workspaceId: board.workspaceId,
        workspace: board.workspace,
        title: board.title,
        description: board.description,
        background: board.background,
        visibility: board.visibility,
        position: board.position,
        createdBy: board.createdBy,
        isStarred: board.stars.length > 0,
        listCount: board._count.lists,
        createdAt: board.createdAt,
        updatedAt: board.updatedAt,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getBoardDetails(
    boardId: string,
    userId: string,
    filters?: BoardDetailFilterQuery
  ) {
    const { effectiveRole } = await accessService.requireBoardAction(
      boardId,
      userId,
      'BOARD_VIEW'
    );

    const board = await boardRepository.findFullBoardById(boardId, userId, filters);
    if (!board) {
      throw AppError.notFound('Board not found', 'BOARD_NOT_FOUND');
    }

    await boardRepository.recordVisit(boardId, userId);

    const workspaceMembers = board.workspace.members?.map((m) => m.user) ?? [];
    const rawAssignable =
      board.visibility === 'PRIVATE'
        ? [board.workspace.owner, ...board.members.map((m) => m.user)].filter(Boolean)
        : workspaceMembers;
    const assignableMap = new Map(rawAssignable.map((u) => [u.id, u]));

    return {
      id: board.id,
      workspaceId: board.workspaceId,
      workspace: {
        id: board.workspace.id,
        name: board.workspace.name,
        slug: board.workspace.slug,
      },
      title: board.title,
      description: board.description,
      background: board.background,
      visibility: board.visibility,
      position: board.position,
      createdBy: board.createdBy,
      isStarred: board.stars.length > 0,
      permissions: permissionsService.getBoardPermissionFlags(effectiveRole),
      labels: board.labels,
      assignableMembers: Array.from(assignableMap.values()),
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
      members: board.members.map((member) => ({
        id: member.id,
        role: member.role,
        addedAt: member.addedAt,
        user: member.user,
      })),
      lists: board.lists.map((list) => ({
        id: list.id,
        boardId: list.boardId,
        title: list.title,
        position: list.position,
        createdAt: list.createdAt,
        updatedAt: list.updatedAt,
        cards: list.cards.map(mapCardSummary),
      })),
    };
  },

  async updateBoard(boardId: string, userId: string, input: UpdateBoardBody) {
    const { board } = await accessService.requireBoardAction(boardId, userId, 'BOARD_MANAGE');

    const updated = await boardRepository.updateById(boardId, board.workspaceId, userId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.background !== undefined ? { background: input.background } : {}),
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
    });

    return {
      id: updated.id,
      workspaceId: updated.workspaceId,
      workspace: updated.workspace,
      title: updated.title,
      description: updated.description,
      background: updated.background,
      visibility: updated.visibility,
      position: updated.position,
      createdBy: updated.createdBy,
      isStarred: updated.stars.length > 0,
      listCount: updated._count.lists,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  },

  async toggleStar(boardId: string, userId: string, starred?: boolean) {
    await accessService.requireBoardAction(boardId, userId, 'BOARD_VIEW');
    const isStarred = await boardRepository.setStarred(boardId, userId, starred);
    return { boardId, isStarred };
  },

  async deleteBoard(boardId: string, userId: string) {
    await accessService.requireBoardAction(boardId, userId, 'BOARD_DELETE');
    return boardRepository.deleteById(boardId);
  },
};
