import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { CardIdParam } from '../../validators/card.validator.js';
import type {
  CommentIdParam,
  CreateCommentBody,
  UpdateCommentBody,
} from '../../validators/comment.validator.js';
import type { PaginationQuery } from '../../validators/common.validator.js';
import { commentService } from './comment.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const commentController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const body = req.body as CreateCommentBody;
    const comment = await commentService.createComment(cardId, userId, body);
    sendCreated(res, { comment }, 'Comment added successfully');
  },

  async listByCard(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { cardId } = req.params as CardIdParam;
    const { page, limit } = req.query as unknown as PaginationQuery;
    const result = await commentService.listComments(cardId, userId, page, limit);
    sendSuccess(res, result);
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { commentId } = req.params as CommentIdParam;
    const body = req.body as UpdateCommentBody;
    const comment = await commentService.updateComment(commentId, userId, body);
    sendSuccess(res, { comment }, 200, 'Comment updated successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { commentId } = req.params as CommentIdParam;
    const deleted = await commentService.deleteComment(commentId, userId);
    sendSuccess(res, { deleted }, 200, 'Comment deleted successfully');
  },
};

