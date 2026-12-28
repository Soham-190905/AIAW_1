import { describe, expect, it } from 'vitest';
import { idSchema, pagingSchema, personNameSchema, phoneSchema, sortOrderSchema } from './common';

describe('phoneSchema', () => {
  it.each(['1234567890', '123456789012345', '+1234567890', '+123456789012345'])(
    'accepts %s',
    (phone) => {
      expect(phoneSchema.safeParse(phone).success).toBe(true);
    },
  );

  it.each(['', '123456789', '1234567890123456', '12345+67890', '++1234567890', '12345 67890'])(
    'refuses "%s"',
    (phone) => {
      expect(phoneSchema.safeParse(phone).success).toBe(false);
    },
  );
});

describe('pagingSchema', () => {
  it('uses the defaults from the API contract', () => {
    expect(pagingSchema.parse({})).toEqual({ page: 1, pageSize: 12 });
  });

  it('converts text from the URL', () => {
    expect(pagingSchema.parse({ page: '2', pageSize: '100' })).toEqual({ page: 2, pageSize: 100 });
  });

  it.each([{ page: '0' }, { page: '1.5' }, { page: 'x' }, { pageSize: '0' }, { pageSize: '101' }])(
    'refuses %o',
    (query) => {
      expect(pagingSchema.safeParse(query).success).toBe(false);
    },
  );
});

describe('other common fields', () => {
  it('checks IDs and sort order', () => {
    expect(idSchema.safeParse('3f0e4d52-7a55-4a39-9f0c-0b6a3c1c2d11').success).toBe(true);
    expect(idSchema.safeParse('42').success).toBe(false);
    expect(sortOrderSchema.safeParse('desc').success).toBe(true);
    expect(sortOrderSchema.safeParse('up').success).toBe(false);
  });

  it('trims names before checking the length', () => {
    expect(personNameSchema.parse('  Asha  ')).toBe('Asha');
    expect(personNameSchema.safeParse(' A ').success).toBe(false);
    expect(personNameSchema.safeParse('a'.repeat(101)).success).toBe(false);
  });
});
