import type { Role } from '@event-portal/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';
import { currentUser } from './authenticate';

/** Allows only users with this role. Use it after `authenticate`. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (currentUser(req).role !== role) throw new AppError('FORBIDDEN');
    next();
  };
}
