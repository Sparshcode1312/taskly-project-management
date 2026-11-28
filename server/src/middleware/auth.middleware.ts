import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { authRepository } from '../modules/auth/auth.repository.js';
import { AppError } from '../utils/app-error.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[env.COOKIE_NAME];

    if (!token) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }

    const payload = verifyAccessToken(token);
    const user = await authRepository.findPublicById(payload.sub);

    if (!user) {
      next(AppError.unauthorized('Session is no longer valid'));
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

