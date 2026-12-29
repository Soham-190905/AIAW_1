import type { SessionDto } from '@event-portal/shared';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

const ALGORITHM = 'HS256';

/** The token contains only the user ID. Everything else is loaded from the database. */
export function createToken(userId: string): Pick<SessionDto, 'token' | 'expiresAt'> {
  const token = jwt.sign({}, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    subject: userId,
    // parseEnv has checked the format.
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
  const { exp = 0 } = jwt.decode(token, { json: true }) ?? {};
  return { token, expiresAt: new Date(exp * 1000).toISOString() };
}

/** Returns the user ID, or `undefined` when the token is wrong or has expired. */
export function verifyToken(token: string): string | undefined {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    return typeof payload === 'string' ? undefined : payload.sub;
  } catch {
    return undefined;
  }
}
