import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardIdParam } from '../../validators/board.validator.js';
import type {
  CreateListBody,
  ListIdParam,
  ReorderListBody,
  UpdateListBody,
} from '../../validators/list.validator.js';
import { listService } from './list.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const listController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const body = req.body as CreateListBody;
    const list = await listService.createList(boardId, userId, body);
    sendCreated(res, { list }, 'List created successfully');
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { listId } = req.params as ListIdParam;
    const body = req.body as UpdateListBody;
    const list = await listService.updateList(listId, userId, body);
    sendSuccess(res, { list }, 200, 'List updated successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { listId } = req.params as ListIdParam;
    const deleted = await listService.deleteList(listId, userId);
    sendSuccess(res, { deleted }, 200, 'List deleted successfully');
  },

  async reorder(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { listId } = req.params as ListIdParam;
    const body = req.body as ReorderListBody;
    const result = await listService.reorderList(listId, userId, body);
    sendSuccess(res, result, 200, 'List reordered successfully');
  },
};

