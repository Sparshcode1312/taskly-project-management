import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validateBody, validateParams } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  createListSchema,
  listIdParamSchema,
  reorderListSchema,
  updateListSchema,
} from '../../validators/list.validator.js';
import { listCardRoutes } from '../cards/card.routes.js';
import { listController } from './list.controller.js';

const boardListRouter = Router({ mergeParams: true });
boardListRouter.use(requireAuth);

boardListRouter.post('/', validateBody(createListSchema), asyncHandler(listController.create));

const listRouter = Router();
listRouter.use(requireAuth);

listRouter.patch(
  '/:listId',
  validateParams(listIdParamSchema),
  validateBody(updateListSchema),
  asyncHandler(listController.update)
);

listRouter.delete(
  '/:listId',
  validateParams(listIdParamSchema),
  asyncHandler(listController.remove)
);

listRouter.patch(
  '/:listId/reorder',
  validateParams(listIdParamSchema),
  validateBody(reorderListSchema),
  asyncHandler(listController.reorder)
);

listRouter.use('/:listId/cards', validateParams(listIdParamSchema), listCardRoutes);

export const boardListRoutes = boardListRouter;
export const listRoutes = listRouter;

