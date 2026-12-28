import { describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { toTestDatabaseUrl } from './setup/testDatabase';

describe('test database', () => {
  it('is the one that the tests are connected to', async () => {
    const rows = await prisma.$queryRaw<{ name: string }[]>`SELECT DB_NAME() AS name`;
    expect(rows).toEqual([{ name: 'event_portal_test' }]);
  });

  it('replaces the database and keeps the other settings', () => {
    expect(
      toTestDatabaseUrl('sqlserver://localhost:1433;database=event_portal;user=a;encrypt=true'),
    ).toBe('sqlserver://localhost:1433;database=event_portal_test;user=a;encrypt=true');
  });

  it.each([
    undefined,
    'sqlserver://example.com:1433;database=event_portal',
    'sqlserver://localhost.example.com;database=event_portal',
    'sqlserver://localhost:1433;server=example.com',
    'sqlserver://localhost:1433;initial catalog=event_portal',
  ])('refuses %s', (url) => {
    expect(() => toTestDatabaseUrl(url)).toThrow();
  });
});
