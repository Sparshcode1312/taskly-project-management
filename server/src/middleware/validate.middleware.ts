import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/app-error.js';

type ValidationTarget = 'body' | 'params' | 'query';

function createValidator<T>(
  target: ValidationTarget,
  schema: ZodType<T>
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      }));

      next(AppError.badRequest('Validation failed', details, 'VALIDATION_ERROR'));
      return;
    }

    (req as unknown as Record<ValidationTarget, unknown>)[target] = result.data;
    next();
  };
}

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return createValidator('body', schema);
}

export function validateParams<T>(schema: ZodType<T>): RequestHandler {
  return createValidator('params', schema);
}

export function validateQuery<T>(schema: ZodType<T>): RequestHandler {
  return createValidator('query', schema);
}
