import type { CreateListBody, ReorderListBody, UpdateListBody } from '../../validators/list.validator.js';
import { accessService } from '../shared/access.service.js';
import { listRepository } from './list.repository.js';

export const listService = {
  async createList(boardId: string, userId: string, input: CreateListBody) {
    const { board } = await accessService.requireBoardAction(boardId, userId, 'LISTS_MANAGE');

    const list = await listRepository.createInBoard({
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: input.title,
    });

    return {
      id: list.id,
      boardId: list.boardId,
      title: list.title,
      position: list.position,
      cardCount: list._count.cards,
      cards: [],
      createdAt: list.createdAt,
      updatedAt: list.updatedAt,
    };
  },

  async updateList(listId: string, userId: string, input: UpdateListBody) {
    const { list, board } = await accessService.requireListAction(listId, userId, 'LISTS_MANAGE');

    const updated = await listRepository.updateTitle({
      listId: list.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: input.title,
    });

    return {
      id: updated.id,
      boardId: updated.boardId,
      title: updated.title,
      position: updated.position,
      cardCount: updated._count.cards,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  },

  async deleteList(listId: string, userId: string) {
    const { list, board } = await accessService.requireListAction(listId, userId, 'LISTS_MANAGE');

    return listRepository.deleteAndNormalize({
      listId: list.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      title: list.title,
    });
  },

  async reorderList(listId: string, userId: string, input: ReorderListBody) {
    const { list, board } = await accessService.requireListAction(listId, userId, 'LISTS_MANAGE');

    const updatedPositions = await listRepository.reorderInBoard({
      listId: list.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      targetPosition: input.position,
    });

    return {
      boardId: board.id,
      lists: updatedPositions,
    };
  },
};

