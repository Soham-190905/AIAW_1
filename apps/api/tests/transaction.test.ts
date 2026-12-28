import { describe, expect, it } from 'vitest';
import type { Prisma } from '../src/generated/prisma/client';
import { prisma } from '../src/lib/prisma';
import { isUniqueViolation, withTransaction } from '../src/lib/transaction';

function createUser(email: string, client: Prisma.TransactionClient = prisma) {
  return client.user.create({
    data: { name: 'Test User', email, passwordHash: 'x', role: 'PARTICIPANT' },
  });
}

describe('withTransaction', () => {
  it('undoes everything after an error and does not try again', async () => {
    let runs = 0;
    const work = withTransaction(async (tx) => {
      runs += 1;
      await createUser('a@demo.test', tx);
      throw new Error('stop');
    });
    await expect(work).rejects.toThrow('stop');
    expect(runs).toBe(1);
    expect(await prisma.user.count()).toBe(0);
  });

  it('tries once more after a real deadlock', { timeout: 30_000 }, async () => {
    const first = await createUser('a@demo.test');
    const second = await createUser('b@demo.test');
    let runs = 0;
    let locked = 0;
    let bothLocked = () => {};
    const waitForBoth = new Promise<void>((resolve) => {
      bothLocked = resolve;
    });

    // Each one locks its first row, waits for the other, and then needs the other's row.
    const updateInOrder = (ids: string[], designation: string) =>
      withTransaction(async (tx) => {
        runs += 1;
        for (const id of ids) {
          await tx.user.update({ where: { id }, data: { designation } });
          locked += 1;
          if (locked === 2) bothLocked();
          await waitForBoth;
        }
      });

    await Promise.all([
      updateInOrder([first.id, second.id], 'one'),
      updateInOrder([second.id, first.id], 'two'),
    ]);
    expect(runs).toBe(3);
  });
});

describe('isUniqueViolation', () => {
  it('recognizes a duplicate, and nothing else', async () => {
    await createUser('a@demo.test');
    const error: unknown = await createUser('a@demo.test').catch((reason: unknown) => reason);
    expect(isUniqueViolation(error)).toBe(true);
    expect(isUniqueViolation(new Error('other'))).toBe(false);
  });
});
