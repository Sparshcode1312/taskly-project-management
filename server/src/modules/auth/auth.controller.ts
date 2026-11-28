import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import { clearAuthCookie, setAuthCookie } from '../../utils/cookie.js';
import type {
  ChangePasswordBody,
  LoginBody,
  RegisterBody,
  UpdateProfileBody,
} from '../../validators/auth.validator.js';
import { authService } from './auth.service.js';

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const body = req.body as RegisterBody;
    const { user, token } = await authService.register(body);

    setAuthCookie(res, token);
    sendCreated(res, { user }, 'Account created successfully');
  },

  async login(req: Request, res: Response): Promise<void> {
    const body = req.body as LoginBody;
    const { user, token } = await authService.login(body);

    setAuthCookie(res, token);
    sendSuccess(res, { user }, 200, 'Logged in successfully');
  },

  async logout(_req: Request, res: Response): Promise<void> {
    clearAuthCookie(res);
    sendSuccess(res, { loggedOut: true }, 200, 'Logged out successfully');
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const user = await authService.getCurrentUser(req.user.id);
    sendSuccess(res, { user });
  },

  async updateMe(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const body = req.body as UpdateProfileBody;
    const user = await authService.updateProfile(req.user.id, body);
    sendSuccess(res, { user }, 200, 'Profile updated successfully');
  },

  async changePassword(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    const body = req.body as ChangePasswordBody;
    await authService.changePassword(req.user.id, body);
    sendSuccess(res, { updated: true }, 200, 'Password updated successfully');
  },
};

