import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validateBody, validateParams } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  cardLabelParamsSchema,
  createLabelSchema,
  labelIdParamSchema,
  updateLabelSchema,
} from '../../validators/label.validator.js';
import { labelController } from './label.controller.js';

const boardLabelRouter = Router({ mergeParams: true });
boardLabelRouter.use(requireAuth);

boardLabelRouter.post(
  '/',
  validateBody(createLabelSchema),
  asyncHandler(labelController.create)
);

boardLabelRouter.get('/', asyncHandler(labelController.listByBoard));

const labelRouter = Router();
labelRouter.use(requireAuth);

labelRouter.patch(
  '/:labelId',
  validateParams(labelIdParamSchema),
  validateBody(updateLabelSchema),
  asyncHandler(labelController.update)
);

labelRouter.delete(
  '/:labelId',
  validateParams(labelIdParamSchema),
  asyncHandler(labelController.remove)
);

const cardLabelRouter = Router({ mergeParams: true });
cardLabelRouter.use(requireAuth);

cardLabelRouter.post(
  '/:labelId',
  validateParams(cardLabelParamsSchema),
  asyncHandler(labelController.assignToCard)
);

cardLabelRouter.delete(
  '/:labelId',
  validateParams(cardLabelParamsSchema),
  asyncHandler(labelController.removeFromCard)
);

export const boardLabelRoutes = boardLabelRouter;
export const labelRoutes = labelRouter;
export const cardLabelRoutes = cardLabelRouter;

