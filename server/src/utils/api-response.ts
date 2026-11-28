import type { Response } from 'express';

export interface SuccessEnvelope<T> {
  success: true;
  message?: string;
  data: T;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  message?: string
): Response<SuccessEnvelope<T>> {
  const payload: SuccessEnvelope<T> = message
    ? { success: true, message, data }
    : { success: true, data };

  return res.status(statusCode).json(payload);
}

export function sendCreated<T>(
  res: Response,
  data: T,
  message?: string
): Response<SuccessEnvelope<T>> {
  return sendSuccess(res, data, 201, message);
}

