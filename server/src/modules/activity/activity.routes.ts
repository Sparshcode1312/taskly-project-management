import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validateQuery } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { paginationQuerySchema } from '../../validators/common.validator.js';
import { activityController } from './activity.controller.js';

const boardActivityRouter = Router({ mergeParams: true });
boardActivityRouter.use(requireAuth);

boardActivityRouter.get(
  '/',
  validateQuery(paginationQuerySchema),
  asyncHandler(activityController.listByBoard)
);

export const boardActivityRoutes = boardActivityRouter;

