import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type {
  BoardDetailFilterQuery,
  BoardIdParam,
  BoardSearchQuery,
  CreateBoardBody,
  StarBoardBody,
  UpdateBoardBody,
} from '../../validators/board.validator.js';
import type { WorkspaceIdParam } from '../../validators/workspace.validator.js';
import { boardService } from './board.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const boardController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const body = req.body as CreateBoardBody;
    const board = await boardService.createBoard(workspaceId, userId, body);
    sendCreated(res, { board }, 'Board created successfully');
  },

  async listByWorkspace(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const query = req.query as unknown as BoardSearchQuery;
    const result = await boardService.listWorkspaceBoards(workspaceId, userId, query);
    sendSuccess(res, result);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const filters = req.query as unknown as BoardDetailFilterQuery;
    const board = await boardService.getBoardDetails(boardId, userId, filters);
    sendSuccess(res, { board });
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const body = req.body as UpdateBoardBody;
    const board = await boardService.updateBoard(boardId, userId, body);
    sendSuccess(res, { board }, 200, 'Board updated successfully');
  },

  async star(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const { starred } = (req.body ?? {}) as StarBoardBody;
    const result = await boardService.toggleStar(boardId, userId, starred);
    sendSuccess(res, result, 200, result.isStarred ? 'Board starred' : 'Board unstarred');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const deleted = await boardService.deleteBoard(boardId, userId);
    sendSuccess(res, { deleted }, 200, 'Board deleted successfully');
  },
};
