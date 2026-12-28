import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/parseEnv';

const valid = { DATABASE_URL: 'sqlserver://localhost:1433', JWT_SECRET: 'x'.repeat(32) };

describe('parseEnv', () => {
  it('uses defaults for everything except the database and the secret', () => {
    expect(parseEnv(valid)).toEqual({
      ...valid,
      NODE_ENV: 'development',
      PORT: 4000,
      CORS_ORIGIN: 'http://localhost:5173',
      JWT_EXPIRES_IN: '8h',
      LOG_LEVEL: 'info',
    });
  });

  it.each([
    ['DATABASE_URL', undefined],
    ['DATABASE_URL', 'postgres://localhost'],
    ['JWT_SECRET', undefined],
    ['JWT_SECRET', 'too-short'],
    ['PORT', 'abc'],
    ['JWT_EXPIRES_IN', 'soon'],
  ])('refuses a wrong %s (%s)', (name, value) => {
    expect(() => parseEnv({ ...valid, [name]: value })).toThrow(name);
  });

  it('does not show the wrong value', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'my-secret' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('my-secret') }),
    );
  });
});
