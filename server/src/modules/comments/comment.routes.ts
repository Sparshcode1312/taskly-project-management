import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  commentIdParamSchema,
  createCommentSchema,
  updateCommentSchema,
} from '../../validators/comment.validator.js';
import { paginationQuerySchema } from '../../validators/common.validator.js';
import { commentController } from './comment.controller.js';

const cardCommentRouter = Router({ mergeParams: true });
cardCommentRouter.use(requireAuth);

cardCommentRouter.post(
  '/',
  validateBody(createCommentSchema),
  asyncHandler(commentController.create)
);

cardCommentRouter.get(
  '/',
  validateQuery(paginationQuerySchema),
  asyncHandler(commentController.listByCard)
);

const commentRouter = Router();
commentRouter.use(requireAuth);

commentRouter.patch(
  '/:commentId',
  validateParams(commentIdParamSchema),
  validateBody(updateCommentSchema),
  asyncHandler(commentController.update)
);

commentRouter.delete(
  '/:commentId',
  validateParams(commentIdParamSchema),
  asyncHandler(commentController.remove)
);

export const cardCommentRoutes = cardCommentRouter;
export const commentRoutes = commentRouter;

