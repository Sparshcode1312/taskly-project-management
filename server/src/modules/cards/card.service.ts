import { BoardVisibility } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import type {
  CreateCardBody,
  DuplicateCardBody,
  MoveCardBody,
  UpdateCardBody,
} from '../../validators/card.validator.js';
import { permissionsService } from '../permissions/permissions.service.js';
import { accessService } from '../shared/access.service.js';
import { cardRepository } from './card.repository.js';

async function validateAssigneeForBoard(
  boardId: string,
  workspaceId: string,
  visibility: BoardVisibility,
  assigneeId: string | null | undefined
): Promise<void> {
  if (!assigneeId) return;

  const workspaceMember = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: assigneeId,
      },
    },
  });

  if (!workspaceMember) {
    throw AppError.badRequest(
      'Assignee must be a member of this workspace',
      undefined,
      'INVALID_ASSIGNEE'
    );
  }

  if (visibility === BoardVisibility.PRIVATE) {
    const isOwner = workspaceMember.role === 'OWNER';
    if (!isOwner) {
      const boardMember = await prisma.boardMember.findFirst({
        where: { boardId, userId: assigneeId },
      });
      if (!boardMember) {
        throw AppError.badRequest(
          'Assignee must have access to this private board',
          undefined,
          'INVALID_ASSIGNEE'
        );
      }
    }
  } else {
    // Also ensure workspace membership isn't invalid
    const effective = permissionsService.normalizeWorkspaceRole(workspaceMember.role);
    if (!effective) {
      throw AppError.badRequest(
        'Assignee must have valid workspace access',
        undefined,
        'INVALID_ASSIGNEE'
      );
    }
  }
}

interface CardRecordWithRelations {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  position: number;
  dueDate: Date | null;
  isArchived: boolean;
  creator: { id: string; name: string; email: string; avatarUrl: string | null };
  assignee: { id: string; name: string; email: string; avatarUrl: string | null } | null;
  labels?: Array<{ label: { id: string; boardId: string; name: string; color: string } }>;
  _count?: { comments: number };
  createdAt: Date;
  updatedAt: Date;
}

export function mapCardSummary(card: CardRecordWithRelations) {
  return {
    id: card.id,
    listId: card.listId,
    title: card.title,
    description: card.description,
    status: card.status,
    priority: card.priority,
    position: card.position,
    dueDate: card.dueDate,
    isArchived: card.isArchived,
    creator: card.creator,
    assignee: card.assignee,
    labels: card.labels?.map((entry) => entry.label) ?? [],
    commentCount: card._count?.comments ?? 0,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

export const cardService = {
  async createCard(listId: string, userId: string, input: CreateCardBody) {
    const { list, board } = await accessService.requireListAction(listId, userId, 'CARD_CREATE');

    await validateAssigneeForBoard(
      board.id,
      board.workspaceId,
      board.visibility,
      input.assigneeId
    );

    const card = await cardRepository.createInList({
      listId: list.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      creatorId: userId,
      assigneeId: input.assigneeId ?? null,
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      status: input.status,
      dueDate: input.dueDate ?? null,
    });

    return mapCardSummary(card);
  },

  async listCardsInList(listId: string, userId: string, page: number, limit: number) {
    await accessService.requireListAction(listId, userId, 'BOARD_VIEW');

    const { items, total } = await cardRepository.findManyInList(listId, page, limit);

    return {
      cards: items.map(mapCardSummary),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async listArchivedCards(boardId: string, userId: string, page: number, limit: number) {
    await accessService.requireBoardAction(boardId, userId, 'BOARD_VIEW');

    const { items, total } = await cardRepository.findArchivedByBoard(boardId, page, limit);

    return {
      cards: items.map((card) => ({
        ...mapCardSummary(card),
        list: card.list,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getCardDetails(cardId: string, userId: string) {
    await accessService.requireCardAction(cardId, userId, 'BOARD_VIEW', { allowArchived: true });

    const card = await cardRepository.findDetailsById(cardId);
    if (!card) {
      throw AppError.notFound('Card not found', 'CARD_NOT_FOUND');
    }

    return {
      id: card.id,
      listId: card.listId,
      title: card.title,
      description: card.description,
      status: card.status,
      priority: card.priority,
      position: card.position,
      dueDate: card.dueDate,
      isArchived: card.isArchived,
      creator: card.creator,
      assignee: card.assignee,
      labels: card.labels.map((entry) => entry.label),
      list: {
        id: card.list.id,
        title: card.list.title,
      },
      board: {
        id: card.list.board.id,
        title: card.list.board.title,
        workspace: card.list.board.workspace,
      },
      comments: card.comments,
      activityLogs: card.activityLogs,
      createdAt: card.createdAt,
      updatedAt: card.updatedAt,
    };
  },

  async updateCard(cardId: string, userId: string, input: UpdateCardBody) {
    const { card, board } = await accessService.requireCardAction(cardId, userId, 'CARD_UPDATE');

    if (input.assigneeId !== undefined) {
      await validateAssigneeForBoard(
        board.id,
        board.workspaceId,
        board.visibility,
        input.assigneeId
      );
    }

    const updated = await cardRepository.updateById(
      card.id,
      board.id,
      board.workspaceId,
      userId,
      card.title,
      {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
      }
    );

    return mapCardSummary(updated);
  },

  async duplicateCard(cardId: string, userId: string, input: DuplicateCardBody) {
    const { card, board } = await accessService.requireCardAction(cardId, userId, 'CARD_CREATE');

    const duplicated = await cardRepository.duplicateCard({
      sourceCardId: card.id,
      listId: card.listId,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: input.title ?? `${card.title} (Copy)`,
      description: card.description,
      priority: card.priority,
      status: card.status,
      dueDate: card.dueDate,
    });

    return mapCardSummary(duplicated);
  },

  async archiveCard(cardId: string, userId: string, archived = true) {
    const { card, board } = await accessService.requireCardAction(cardId, userId, 'CARD_ARCHIVE', {
      allowArchived: true,
    });

    const updated = await cardRepository.setArchivedState({
      cardId: card.id,
      listId: card.listId,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: card.title,
      archived,
    });

    return mapCardSummary(updated);
  },

  async deleteCard(cardId: string, userId: string) {
    const { card, board } = await accessService.requireCardAction(cardId, userId, 'CARD_DELETE', {
      allowArchived: true,
    });

    return cardRepository.deleteAndNormalize({
      cardId: card.id,
      listId: card.listId,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: card.title,
    });
  },

  async moveCard(cardId: string, userId: string, input: MoveCardBody) {
    const { card, board } = await accessService.requireCardAction(cardId, userId, 'CARD_MOVE');

    const targetList = await cardRepository.findListBoard(input.targetListId);
    if (!targetList || targetList.isArchived) {
      throw AppError.notFound('Target list not found', 'LIST_NOT_FOUND');
    }

    if (targetList.boardId !== board.id) {
      throw AppError.badRequest(
        'Cannot move a card to a list in a different board',
        undefined,
        'INVALID_CROSS_BOARD_MOVE'
      );
    }

    const moved = await cardRepository.moveAcrossOrWithinLists({
      cardId: card.id,
      cardTitle: card.title,
      sourceListId: card.listId,
      sourceListTitle: card.list.title,
      targetListId: targetList.id,
      targetListTitle: targetList.title,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      targetPosition: input.position,
    });

    if (!moved) {
      throw AppError.notFound('Card not found', 'CARD_NOT_FOUND');
    }

    return mapCardSummary(moved);
  },
};
