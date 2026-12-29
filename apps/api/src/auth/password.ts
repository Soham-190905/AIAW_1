import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

const ROUNDS = 10;

/** Compared when the user doesn't exist, so that both cases take the same time. */
const dummyHash = bcrypt.hashSync(randomUUID(), ROUNDS);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const matches = await bcrypt.compare(password, hash ?? dummyHash);
  return hash !== undefined && matches;
}
