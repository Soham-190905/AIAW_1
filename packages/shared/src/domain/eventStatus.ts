import { EventStatus } from '../enums';

interface EventTimes {
  startAt: Date | string;
  endAt: Date | string;
  cancelledAt: Date | string | null;
}

/** SPEC 4.1. An event is still ongoing exactly at its start and end time. */
export function deriveEventStatus(event: EventTimes, now: Date): EventStatus {
  if (event.cancelledAt !== null) return EventStatus.CANCELLED;
  if (now < new Date(event.startAt)) return EventStatus.UPCOMING;
  if (now > new Date(event.endAt)) return EventStatus.COMPLETED;
  return EventStatus.ONGOING;
}
