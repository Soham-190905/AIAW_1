import { Prisma } from '../generated/prisma/client';
import { prisma } from './prisma';

/** SQL Server can need 5 seconds to notice a deadlock, which is also Prisma's default timeout. */
const TIMEOUT_MS = 15_000;

function hasPrismaCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

const isDeadlock = (error: unknown) => hasPrismaCode(error, 'P2034');

export const isUniqueViolation = (error: unknown) => hasPrismaCode(error, 'P2002');

/**
 * Runs `work` in one database transaction, and once more after a deadlock.
 * `work` can run twice, so it must only change data through `tx`.
 */
export async function withTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const run = () => prisma.$transaction(work, { timeout: TIMEOUT_MS });
  try {
    return await run();
  } catch (error) {
    if (!isDeadlock(error)) throw error;
    return run();
  }
}
