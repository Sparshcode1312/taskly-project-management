import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler.js';
import { healthController } from './health.controller.js';

const router = Router();

router.get('/', asyncHandler(healthController.check));

export const healthRoutes = router;

