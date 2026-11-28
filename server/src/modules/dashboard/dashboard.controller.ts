import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { BoardSearchQuery } from '../../validators/board.validator.js';
import { dashboardService } from './dashboard.service.js';

export const dashboardController = {
  async overview(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const query = req.query as unknown as BoardSearchQuery;
    const overview = await dashboardService.getOverview(req.user.id, {
      q: query.q,
      page: query.page,
      limit: query.limit,
    });

    sendSuccess(res, overview);
  },
};

