import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';
import {
  cancelEventSchema,
  createEventSchema,
  eventListQuerySchema,
  updateEventSchema,
} from './event';

const NOW = '2027-01-10T09:00:00.000Z';

const event = {
  name: 'React Workshop',
  description: 'A hands-on day about React.',
  category: 'WORKSHOP',
  venue: 'Room 1',
  startAt: '2027-01-20T09:00:00.000Z',
  endAt: '2027-01-20T17:00:00.000Z',
  capacity: 50,
};

function wrongFields(schema: z.ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(NOW) });
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  ['createEventSchema', createEventSchema],
  ['updateEventSchema', updateEventSchema],
])('%s', (_name, schema) => {
  it('accepts a valid event', () => {
    expect(schema.parse(event)).toEqual(event);
  });

  it.each(Object.keys(event))('needs %s', (field) => {
    expect(wrongFields(schema, { ...event, [field]: undefined })).toEqual([field]);
  });

  it.each([
    ['name', 3, 100],
    ['description', 10, 2000],
    ['venue', 3, 200],
  ])('limits the length of %s to %i–%i characters', (field, min, max) => {
    const withLength = (length: number) => ({ ...event, [field]: 'a'.repeat(length) });
    expect(wrongFields(schema, withLength(min))).toEqual([]);
    expect(wrongFields(schema, withLength(max))).toEqual([]);
    expect(wrongFields(schema, withLength(min - 1))).toEqual([field]);
    expect(wrongFields(schema, withLength(max + 1))).toEqual([field]);
  });

  it('refuses a name of spaces and an unknown category', () => {
    expect(wrongFields(schema, { ...event, name: '     ' })).toEqual(['name']);
    expect(wrongFields(schema, { ...event, category: 'PARTY' })).toEqual(['category']);
  });

  it.each([1, 100_000])('accepts capacity %d', (capacity) => {
    expect(wrongFields(schema, { ...event, capacity })).toEqual([]);
  });

  it.each([0, -1, 1.5, 100_001, Number.NaN, '50'])('refuses capacity %s', (capacity) => {
    expect(wrongFields(schema, { ...event, capacity })).toEqual(['capacity']);
  });

  it.each([
    ['before', '2027-01-20T08:59:59.999Z'],
    ['exactly at', event.startAt],
  ])('refuses an end %s the start', (_when, endAt) => {
    expect(wrongFields(schema, { ...event, endAt })).toEqual(['endAt']);
  });

  it('reports a wrong end together with other wrong fields', () => {
    const wrong = { ...event, name: '', endAt: '2027-01-19T09:00:00.000Z' };
    expect(wrongFields(schema, wrong)).toEqual(['name', 'endAt']);
  });

  it.each(['tomorrow', '2027-01-20', '2027-01-20T09:00:00+05:30'])(
    'refuses the start %s, which is not a UTC date and time',
    (startAt) => {
      expect(wrongFields(schema, { ...event, startAt })).toEqual(['startAt']);
    },
  );
});

describe('start in the past', () => {
  it.each(['2027-01-10T08:00:00.000Z', NOW])('refuses %s for a new event', (startAt) => {
    expect(wrongFields(createEventSchema, { ...event, startAt })).toEqual(['startAt']);
  });

  it('accepts it when editing, because the event can be ongoing', () => {
    const ongoing = { ...event, startAt: '2027-01-10T08:00:00.000Z' };
    expect(wrongFields(updateEventSchema, ongoing)).toEqual([]);
  });
});

describe('cancelEventSchema', () => {
  it('has an optional reason', () => {
    expect(cancelEventSchema.parse({})).toEqual({});
    expect(cancelEventSchema.parse({ reason: ' Speaker is ill ' })).toEqual({
      reason: 'Speaker is ill',
    });
    expect(cancelEventSchema.parse({ reason: '  ' }).reason).toBeUndefined();
  });

  it('limits the reason to 300 characters', () => {
    expect(wrongFields(cancelEventSchema, { reason: 'a'.repeat(300) })).toEqual([]);
    expect(wrongFields(cancelEventSchema, { reason: 'a'.repeat(301) })).toEqual(['reason']);
  });
});

describe('eventListQuerySchema', () => {
  it('has defaults', () => {
    expect(eventListQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 12,
      sortBy: 'startAt',
      order: 'asc',
    });
  });

  it('reads every parameter from the URL', () => {
    const query = {
      page: '2',
      pageSize: '20',
      owner: 'me',
      search: ' react ',
      category: 'WORKSHOP,MEETUP',
      status: 'UPCOMING',
      from: '2027-01-01T00:00:00.000Z',
      to: '2027-01-31T00:00:00.000Z',
      sortBy: 'capacity',
      order: 'desc',
    };
    expect(eventListQuerySchema.parse(query)).toEqual({
      ...query,
      page: 2,
      pageSize: 20,
      search: 'react',
      category: ['WORKSHOP', 'MEETUP'],
      status: ['UPCOMING'],
    });
  });

  it('limits the search to 255 characters', () => {
    const accepts = (length: number) =>
      eventListQuerySchema.safeParse({ search: 'a'.repeat(length) }).success;
    expect(accepts(255)).toBe(true);
    expect(accepts(256)).toBe(false);
  });

  it('keeps repeated values only once', () => {
    const query = { category: 'SOCIAL,MEETUP,SOCIAL', status: 'ONGOING,ONGOING' };
    expect(eventListQuerySchema.parse(query)).toMatchObject({
      category: ['SOCIAL', 'MEETUP'],
      status: ['ONGOING'],
    });
  });

  it('refuses a period that ends before it starts', () => {
    const [first, second] = ['2027-01-01T00:00:00Z', '2027-01-02T00:00:00Z'];
    expect(wrongFields(eventListQuerySchema, { from: second, to: first })).toEqual(['to']);
    expect(wrongFields(eventListQuerySchema, { from: first, to: second })).toEqual([]);
    expect(wrongFields(eventListQuerySchema, { from: first, to: first })).toEqual([]);
  });

  it.each([
    { owner: 'someone' },
    { category: 'WORKSHOP,PARTY' },
    { status: 'OPEN' },
    { from: 'yesterday' },
    { from: '0000-12-31T23:59:59Z' },
    { sortBy: 'venue' },
    { order: 'up' },
    { pageSize: '101' },
  ])('refuses %o', (query) => {
    expect(eventListQuerySchema.safeParse(query).success).toBe(false);
  });
});
