import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardIdParam } from '../../validators/board.validator.js';
import type {
  CardLabelParams,
  CreateLabelBody,
  LabelIdParam,
  UpdateLabelBody,
} from '../../validators/label.validator.js';
import { labelService } from './label.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const labelController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const body = req.body as CreateLabelBody;
    const label = await labelService.createLabel(boardId, userId, body);
    sendCreated(res, { label }, 'Label created successfully');
  },

  async listByBoard(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const labels = await labelService.listLabels(boardId, userId);
    sendSuccess(res, { labels });
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { labelId } = req.params as LabelIdParam;
    const body = req.body as UpdateLabelBody;
    const label = await labelService.updateLabel(labelId, userId, body);
    sendSuccess(res, { label }, 200, 'Label updated successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { labelId } = req.params as LabelIdParam;
    const deleted = await labelService.deleteLabel(labelId, userId);
    sendSuccess(res, { deleted }, 200, 'Label deleted successfully');
  },

  async assignToCard(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId, labelId } = req.params as CardLabelParams;
    const assignment = await labelService.assignLabelToCard(cardId, labelId, userId);
    sendCreated(res, { assignment }, 'Label assigned to card');
  },

  async removeFromCard(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId, labelId } = req.params as CardLabelParams;
    const removed = await labelService.removeLabelFromCard(cardId, labelId, userId);
    sendSuccess(res, { removed }, 200, 'Label removed from card');
  },
};

