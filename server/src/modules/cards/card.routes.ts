import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  archiveCardSchema,
  cardIdParamSchema,
  createCardSchema,
  duplicateCardSchema,
  moveCardSchema,
  reorderCardSchema,
  updateCardSchema,
} from '../../validators/card.validator.js';
import { paginationQuerySchema } from '../../validators/common.validator.js';
import { cardCommentRoutes } from '../comments/comment.routes.js';
import { cardLabelRoutes } from '../labels/label.routes.js';
import { cardController } from './card.controller.js';

const listCardRouter = Router({ mergeParams: true });
listCardRouter.use(requireAuth);

listCardRouter.post('/', validateBody(createCardSchema), asyncHandler(cardController.create));
listCardRouter.get(
  '/',
  validateQuery(paginationQuerySchema),
  asyncHandler(cardController.listByList)
);

const boardArchivedCardRouter = Router({ mergeParams: true });
boardArchivedCardRouter.use(requireAuth);
boardArchivedCardRouter.get(
  '/archived',
  validateQuery(paginationQuerySchema),
  asyncHandler(cardController.listArchivedByBoard)
);

const cardRouter = Router();
cardRouter.use(requireAuth);

cardRouter.get(
  '/:cardId',
  validateParams(cardIdParamSchema),
  asyncHandler(cardController.getById)
);

cardRouter.patch(
  '/:cardId',
  validateParams(cardIdParamSchema),
  validateBody(updateCardSchema),
  asyncHandler(cardController.update)
);

cardRouter.post(
  '/:cardId/duplicate',
  validateParams(cardIdParamSchema),
  validateBody(duplicateCardSchema),
  asyncHandler(cardController.duplicate)
);

cardRouter.patch(
  '/:cardId/archive',
  validateParams(cardIdParamSchema),
  validateBody(archiveCardSchema),
  asyncHandler(cardController.archive)
);

cardRouter.patch(
  '/:cardId/restore',
  validateParams(cardIdParamSchema),
  asyncHandler(cardController.restore)
);

cardRouter.patch(
  '/:cardId/move',
  validateParams(cardIdParamSchema),
  validateBody(moveCardSchema),
  asyncHandler(cardController.move)
);

cardRouter.patch(
  '/:cardId/reorder',
  validateParams(cardIdParamSchema),
  validateBody(reorderCardSchema),
  asyncHandler(cardController.reorder)
);

cardRouter.delete(
  '/:cardId',
  validateParams(cardIdParamSchema),
  asyncHandler(cardController.remove)
);

cardRouter.use('/:cardId/comments', validateParams(cardIdParamSchema), cardCommentRoutes);
cardRouter.use('/:cardId/labels', validateParams(cardIdParamSchema), cardLabelRoutes);

export const listCardRoutes = listCardRouter;
export const boardArchivedCardRoutes = boardArchivedCardRouter;
export const cardRoutes = cardRouter;
