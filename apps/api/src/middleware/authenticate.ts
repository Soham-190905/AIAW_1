import type { UserDto } from '@event-portal/shared';
import type { Request, RequestHandler } from 'express';
import { verifyToken } from '../auth/token';
import { AppError } from '../errors/AppError';
import { toUserDto } from '../modules/auth/auth.mapper';
import { findUserById } from '../modules/auth/auth.repository';

function readToken(req: Request): string | undefined {
  return /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
}

/** Checks the token and loads the user, so a deleted user or a changed role counts immediately. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token = readToken(req);
  const userId = token && verifyToken(token);
  const user = userId ? await findUserById(userId) : null;
  if (!user) throw new AppError('UNAUTHENTICATED');

  req.user = toUserDto(user);
  next();
};

/** The logged-in user. Only for routes behind `authenticate`. */
export function currentUser(req: Request): UserDto {
  if (!req.user) throw new AppError('UNAUTHENTICATED');
  return req.user;
}
