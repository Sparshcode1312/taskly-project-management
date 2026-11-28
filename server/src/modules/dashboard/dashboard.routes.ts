import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validateQuery } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { boardSearchQuerySchema } from '../../validators/board.validator.js';
import { dashboardController } from './dashboard.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', validateQuery(boardSearchQuerySchema), asyncHandler(dashboardController.overview));

export const dashboardRoutes = router;

