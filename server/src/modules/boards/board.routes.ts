import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  boardDetailFilterQuerySchema,
  boardIdParamSchema,
  boardSearchQuerySchema,
  createBoardSchema,
  starBoardSchema,
  updateBoardSchema,
} from '../../validators/board.validator.js';
import { boardActivityRoutes } from '../activity/activity.routes.js';
import { boardSummaryRoutes } from '../board-summary/board-summary.routes.js';
import { boardArchivedCardRoutes } from '../cards/card.routes.js';
import { boardLabelRoutes } from '../labels/label.routes.js';
import { boardListRoutes } from '../lists/list.routes.js';
import { boardController } from './board.controller.js';

const workspaceBoardRouter = Router({ mergeParams: true });
workspaceBoardRouter.use(requireAuth);

workspaceBoardRouter.post(
  '/',
  validateBody(createBoardSchema),
  asyncHandler(boardController.create)
);

workspaceBoardRouter.get(
  '/',
  validateQuery(boardSearchQuerySchema),
  asyncHandler(boardController.listByWorkspace)
);

const boardRouter = Router();
boardRouter.use(requireAuth);

boardRouter.get(
  '/:boardId',
  validateParams(boardIdParamSchema),
  validateQuery(boardDetailFilterQuerySchema),
  asyncHandler(boardController.getById)
);

boardRouter.patch(
  '/:boardId',
  validateParams(boardIdParamSchema),
  validateBody(updateBoardSchema),
  asyncHandler(boardController.update)
);

boardRouter.patch(
  '/:boardId/star',
  validateParams(boardIdParamSchema),
  validateBody(starBoardSchema),
  asyncHandler(boardController.star)
);

boardRouter.delete(
  '/:boardId',
  validateParams(boardIdParamSchema),
  asyncHandler(boardController.remove)
);

boardRouter.use('/:boardId/lists', validateParams(boardIdParamSchema), boardListRoutes);
boardRouter.use('/:boardId/labels', validateParams(boardIdParamSchema), boardLabelRoutes);
boardRouter.use('/:boardId/activity', validateParams(boardIdParamSchema), boardActivityRoutes);
boardRouter.use('/:boardId/cards', validateParams(boardIdParamSchema), boardArchivedCardRoutes);
boardRouter.use('/:boardId/ai-summary', validateParams(boardIdParamSchema), boardSummaryRoutes);

export const workspaceBoardRoutes = workspaceBoardRouter;
export const boardRoutes = boardRouter;
