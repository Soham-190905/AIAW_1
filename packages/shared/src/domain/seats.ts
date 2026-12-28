interface EventSeats {
  capacity: number;
  activeRegistrations: number;
}

/** SPEC 4.2: seats left = capacity − active registrations. */
export function availableSeats(event: EventSeats): number {
  return event.capacity - event.activeRegistrations;
}

export function isFull(event: EventSeats): boolean {
  return availableSeats(event) <= 0;
}
