import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardIdParam } from '../../validators/board.validator.js';
import type { GenerateBoardSummaryBody } from '../../validators/board-summary.validator.js';
import { boardSummaryService } from './board-summary.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const boardSummaryController = {
  async get(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const summary = await boardSummaryService.getPersistedSummary(boardId, userId);
    sendSuccess(res, { summary });
  },

  async generate(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { boardId } = req.params as BoardIdParam;
    const body = req.body as GenerateBoardSummaryBody;
    const summary = await boardSummaryService.generateSummary(boardId, userId, {
      refresh: body.refresh,
      timeZone: body.timeZone,
    });
    sendSuccess(
      res,
      { summary },
      200,
      summary.cached
        ? 'Loaded current AI board summary'
        : 'AI board summary generated successfully'
    );
  },
};

