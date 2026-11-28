import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { authRateLimiter } from '../../middleware/rate-limit.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../../validators/auth.validator.js';
import { authController } from './auth.controller.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  asyncHandler(authController.register)
);

router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  asyncHandler(authController.login)
);

router.post('/logout', asyncHandler(authController.logout));

router.get('/me', requireAuth, asyncHandler(authController.me));

router.patch(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(authController.updateMe)
);

router.patch(
  '/password',
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(authController.changePassword)
);

export const authRoutes = router;

