import { AppError } from '../../utils/app-error.js';
import type { CreateLabelBody, UpdateLabelBody } from '../../validators/label.validator.js';
import { accessService } from '../shared/access.service.js';
import { labelRepository } from './label.repository.js';

export const labelService = {
  async createLabel(boardId: string, userId: string, input: CreateLabelBody) {
    const { board } = await accessService.requireBoardAction(boardId, userId, 'LABELS_MANAGE');

    const existing = await labelRepository.findByBoardAndName(board.id, input.name);
    if (existing) {
      throw AppError.conflict('A label with this name already exists on this board', 'LABEL_EXISTS');
    }

    return labelRepository.createInBoard({
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      name: input.name,
      color: input.color,
    });
  },

  async listLabels(boardId: string, userId: string) {
    await accessService.requireBoardAction(boardId, userId, 'BOARD_VIEW');
    return labelRepository.findManyByBoard(boardId);
  },

  async updateLabel(labelId: string, userId: string, input: UpdateLabelBody) {
    const { label, board } = await accessService.requireLabelAction(
      labelId,
      userId,
      'LABELS_MANAGE'
    );

    if (input.name && input.name !== label.name) {
      const duplicate = await labelRepository.findByBoardAndName(board.id, input.name);
      if (duplicate) {
        throw AppError.conflict(
          'A label with this name already exists on this board',
          'LABEL_EXISTS'
        );
      }
    }

    return labelRepository.updateById({
      labelId: label.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      name: input.name,
      color: input.color,
    });
  },

  async deleteLabel(labelId: string, userId: string) {
    const { label, board } = await accessService.requireLabelAction(
      labelId,
      userId,
      'LABELS_MANAGE'
    );

    return labelRepository.deleteById({
      labelId: label.id,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      name: label.name,
    });
  },

  async assignLabelToCard(cardId: string, labelId: string, userId: string) {
    const { card, board } = await accessService.requireCardAction(
      cardId,
      userId,
      'LABELS_ASSIGN'
    );

    const label = await labelRepository.findById(labelId);
    if (!label) {
      throw AppError.notFound('Label not found', 'LABEL_NOT_FOUND');
    }

    if (label.boardId !== board.id) {
      throw AppError.badRequest(
        'Label does not belong to the same board as this card',
        undefined,
        'INVALID_BOARD_LABEL'
      );
    }

    return labelRepository.attachToCard({
      cardId: card.id,
      cardTitle: card.title,
      labelId: label.id,
      labelName: label.name,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
    });
  },

  async removeLabelFromCard(cardId: string, labelId: string, userId: string) {
    const { card, board } = await accessService.requireCardAction(
      cardId,
      userId,
      'LABELS_ASSIGN'
    );

    const label = await labelRepository.findById(labelId);
    if (!label || label.boardId !== board.id) {
      throw AppError.notFound('Label not found on this board', 'LABEL_NOT_FOUND');
    }

    return labelRepository.detachFromCard({
      cardId: card.id,
      cardTitle: card.title,
      labelId: label.id,
      labelName: label.name,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
    });
  },
};

