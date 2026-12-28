import type { ErrorResponse } from '@event-portal/shared';
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../lib/logger';
import { AppError } from './AppError';

/** Express marks requests that it can't read, such as broken JSON, with a 4xx status. */
function isUnreadableRequest(error: unknown): boolean {
  if (!(error instanceof Error) || !('status' in error)) return false;
  return typeof error.status === 'number' && error.status >= 400 && error.status < 500;
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new AppError('VALIDATION_ERROR', details);
  }
  if (isUnreadableRequest(error)) return new AppError('VALIDATION_ERROR');
  return new AppError('INTERNAL_ERROR');
}

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const appError = toAppError(error);
  const requestId = String(req.id);
  if (appError.code === 'INTERNAL_ERROR')
    logger.error({ err: error, requestId }, 'Unexpected error');

  const body: ErrorResponse = {
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details,
      requestId,
    },
  };
  res.status(appError.status).json(body);
};
