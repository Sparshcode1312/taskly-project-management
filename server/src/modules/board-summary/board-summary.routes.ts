import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { aiSummaryRateLimiter } from '../../middleware/rate-limit.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { generateBoardSummaryBodySchema } from '../../validators/board-summary.validator.js';
import { boardSummaryController } from './board-summary.controller.js';

const router = Router({ mergeParams: true });
router.use(requireAuth);

router.get('/', asyncHandler(boardSummaryController.get));

router.post(
  '/',
  aiSummaryRateLimiter,
  validateBody(generateBoardSummaryBodySchema),
  asyncHandler(boardSummaryController.generate)
);

export const boardSummaryRoutes = router;

