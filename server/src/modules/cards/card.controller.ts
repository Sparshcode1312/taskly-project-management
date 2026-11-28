import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardIdParam } from '../../validators/board.validator.js';
import type {
  ArchiveCardBody,
  CardIdParam,
  CreateCardBody,
  DuplicateCardBody,
  MoveCardBody,
  ReorderCardBody,
  UpdateCardBody,
} from '../../validators/card.validator.js';
import type { PaginationQuery } from '../../validators/common.validator.js';
import type { ListIdParam } from '../../validators/list.validator.js';
import { cardService } from './card.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const cardController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { listId } = req.params as ListIdParam;
    const body = req.body as CreateCardBody;
    const card = await cardService.createCard(listId, userId, body);
    sendCreated(res, { card }, 'Card created successfully');
  },

  async listByList(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { listId } = req.params as ListIdParam;
    const { page, limit } = req.query as unknown as PaginationQuery;
    const result = await cardService.listCardsInList(listId, userId, page, limit);
    sendSuccess(res, result);
  },

  async listArchivedByBoard(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const { page, limit } = req.query as unknown as PaginationQuery;
    const result = await cardService.listArchivedCards(boardId, userId, page, limit);
    sendSuccess(res, result);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const card = await cardService.getCardDetails(cardId, userId);
    sendSuccess(res, { card });
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const body = req.body as UpdateCardBody;
    const card = await cardService.updateCard(cardId, userId, body);
    sendSuccess(res, { card }, 200, 'Card updated successfully');
  },

  async duplicate(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const body = (req.body ?? {}) as DuplicateCardBody;
    const card = await cardService.duplicateCard(cardId, userId, body);
    sendCreated(res, { card }, 'Card duplicated successfully');
  },

  async archive(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const { archived } = req.body as ArchiveCardBody;
    const card = await cardService.archiveCard(cardId, userId, archived);
    sendSuccess(
      res,
      { card },
      200,
      archived ? 'Card archived successfully' : 'Card restored successfully'
    );
  },

  async restore(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const card = await cardService.archiveCard(cardId, userId, false);
    sendSuccess(res, { card }, 200, 'Card restored successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const deleted = await cardService.deleteCard(cardId, userId);
    sendSuccess(res, { deleted }, 200, 'Card deleted successfully');
  },

  async move(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const body = req.body as MoveCardBody;
    const card = await cardService.moveCard(cardId, userId, body);
    sendSuccess(res, { card }, 200, 'Card moved successfully');
  },

  async reorder(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const { position } = req.body as ReorderCardBody;
    const existing = await cardService.getCardDetails(cardId, userId);
    const card = await cardService.moveCard(cardId, userId, {
      targetListId: existing.listId,
      position,
    });
    sendSuccess(res, { card }, 200, 'Card reordered successfully');
  },
};
