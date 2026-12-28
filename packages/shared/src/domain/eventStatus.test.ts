import { describe, expect, it } from 'vitest';
import { deriveEventStatus } from './eventStatus';

const event = {
  startAt: '2027-01-10T09:00:00.000Z',
  endAt: '2027-01-10T17:00:00.000Z',
  cancelledAt: null,
};

describe('deriveEventStatus', () => {
  it.each([
    ['just before the start', '2027-01-10T08:59:59.999Z', 'UPCOMING'],
    ['exactly at the start', '2027-01-10T09:00:00.000Z', 'ONGOING'],
    ['between start and end', '2027-01-10T12:00:00.000Z', 'ONGOING'],
    ['exactly at the end', '2027-01-10T17:00:00.000Z', 'ONGOING'],
    ['just after the end', '2027-01-10T17:00:00.001Z', 'COMPLETED'],
  ])('%s', (_when, now, expected) => {
    expect(deriveEventStatus(event, new Date(now))).toBe(expected);
  });

  it.each(['2027-01-01T00:00:00.000Z', '2027-01-10T12:00:00.000Z', '2027-02-01T00:00:00.000Z'])(
    'stays cancelled at %s',
    (now) => {
      const cancelled = { ...event, cancelledAt: '2026-12-30T00:00:00.000Z' };
      expect(deriveEventStatus(cancelled, new Date(now))).toBe('CANCELLED');
    },
  );

  it('accepts Date values from the database', () => {
    const fromDatabase = {
      startAt: new Date(event.startAt),
      endAt: new Date(event.endAt),
      cancelledAt: null,
    };
    expect(deriveEventStatus(fromDatabase, new Date(event.startAt))).toBe('ONGOING');
  });
});
