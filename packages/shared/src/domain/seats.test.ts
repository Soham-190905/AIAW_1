import { describe, expect, it } from 'vitest';
import { availableSeats, isFull } from './seats';

describe('seats', () => {
  it.each([
    [0, 50, false],
    [49, 1, false],
    [50, 0, true],
  ])('with %i of 50 seats taken', (activeRegistrations, seatsLeft, full) => {
    const event = { capacity: 50, activeRegistrations };
    expect(availableSeats(event)).toBe(seatsLeft);
    expect(isFull(event)).toBe(full);
  });
});
