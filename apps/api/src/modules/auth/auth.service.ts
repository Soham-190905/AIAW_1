import type { LoginInput, SessionDto, SignupInput } from '@event-portal/shared';
import { hashPassword, verifyPassword } from '../../auth/password';
import { createToken } from '../../auth/token';
import { AppError } from '../../errors/AppError';
import type { User } from '../../generated/prisma/client';
import { isUniqueViolation } from '../../lib/transaction';
import { toUserDto } from './auth.mapper';
import * as repository from './auth.repository';

function createSession(user: User): SessionDto {
  return { ...createToken(user.id), user: toUserDto(user) };
}

export async function signup({ password, ...profile }: SignupInput): Promise<SessionDto> {
  const passwordHash = await hashPassword(password);
  try {
    return createSession(await repository.createUser({ ...profile, passwordHash }));
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('EMAIL_ALREADY_EXISTS');
    throw error;
  }
}

/** A wrong password and an unknown email give the same answer. */
export async function login({ email, password }: LoginInput): Promise<SessionDto> {
  const user = await repository.findUserByEmail(email);
  const isValid = await verifyPassword(password, user?.passwordHash);
  if (!user || !isValid) throw new AppError('INVALID_CREDENTIALS');
  return createSession(user);
}
