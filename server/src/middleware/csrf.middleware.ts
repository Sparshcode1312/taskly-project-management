import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const SIMPLE_FORM_CONTENT_TYPES = [
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'text/plain',
];

function extractOrigin(urlValue: string): string | null {
  try {
    return new URL(urlValue).origin;
  } catch {
    return null;
  }
}

/**
 * Defense-in-depth CSRF protection for HTTP-only cookie authentication:
 * 1. Validates Origin/Referer on mutating requests against ALLOWED_ORIGINS.
 * 2. Rejects cross-site Fetch Metadata requests (Sec-Fetch-Site: cross-site).
 * 3. Rejects form-compatible content types carrying an auth cookie unless an
 *    explicit X-Requested-With header (requiring CORS preflight) is present.
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const secFetchSite = req.get('sec-fetch-site');

  if (originHeader) {
    if (!env.ALLOWED_ORIGINS.includes(originHeader)) {
      next(AppError.forbidden('Request origin is not permitted', 'CSRF_ORIGIN_MISMATCH'));
      return;
    }
  } else if (refererHeader) {
    const refererOrigin = extractOrigin(refererHeader);
    if (!refererOrigin || !env.ALLOWED_ORIGINS.includes(refererOrigin)) {
      next(AppError.forbidden('Request referer is not permitted', 'CSRF_REFERER_MISMATCH'));
      return;
    }
  }

  if (secFetchSite === 'cross-site' && (!originHeader || !env.ALLOWED_ORIGINS.includes(originHeader))) {
    next(AppError.forbidden('Cross-site mutating request blocked', 'CSRF_CROSS_SITE_BLOCKED'));
    return;
  }

  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const hasAuthCookie = Boolean(cookies?.[env.COOKIE_NAME]);
  const contentType = req.get('content-type')?.toLowerCase() ?? '';
  const isSimpleFormContent = SIMPLE_FORM_CONTENT_TYPES.some((type) =>
    contentType.includes(type)
  );
  const hasCustomHeader = Boolean(req.get('x-requested-with'));

  if (hasAuthCookie && isSimpleFormContent && !hasCustomHeader) {
    next(
      AppError.forbidden(
        'Missing required CSRF protection header',
        'CSRF_HEADER_REQUIRED'
      )
    );
    return;
  }

  next();
}

