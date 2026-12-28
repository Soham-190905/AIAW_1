import type { RequestHandler } from 'express';
import { AppError } from './AppError';

export const notFoundHandler: RequestHandler = () => {
  throw new AppError('NOT_FOUND');
};
