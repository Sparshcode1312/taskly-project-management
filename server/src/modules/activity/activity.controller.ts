import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardIdParam } from '../../validators/board.validator.js';
import type { PaginationQuery } from '../../validators/common.validator.js';
import { activityService } from './activity.service.js';

export const activityController = {
  async listByBoard(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const { boardId } = req.params as BoardIdParam;
    const { page, limit } = req.query as unknown as PaginationQuery;
    const result = await activityService.listBoardActivity(boardId, req.user.id, page, limit);
    sendSuccess(res, result);
  },
};

