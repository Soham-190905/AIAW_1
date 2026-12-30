import type { EventCategory, EventDto, EventStatus } from '@event-portal/shared';
import dayjs from 'dayjs';

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONFERENCE: 'Conference',
  WORKSHOP: 'Workshop',
  MEETUP: 'Meetup',
  WEBINAR: 'Webinar',
  HACKATHON: 'Hackathon',
  SEMINAR: 'Seminar',
  SOCIAL: 'Social',
  OTHER: 'Other',
};

export const STATUS_LABELS: Record<EventStatus, string> = {
  UPCOMING: 'Upcoming',
  ONGOING: 'Ongoing',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const DATE = 'ddd D MMM YYYY';
const TIME = 'HH:mm';

/** Start and end in local time. The date appears once if both are on the same day. */
export function eventDates({ startAt, endAt }: Pick<EventDto, 'startAt' | 'endAt'>): string {
  const start = dayjs(startAt);
  const end = dayjs(endAt);
  const endFormat = start.isSame(end, 'day') ? TIME : `${DATE}, ${TIME}`;
  return `${start.format(`${DATE}, ${TIME}`)} to ${end.format(endFormat)}`;
}

export function seatsLeft({
  availableSeats,
  capacity,
}: Pick<EventDto, 'availableSeats' | 'capacity'>): string {
  return `${availableSeats} of ${capacity} ${capacity === 1 ? 'seat' : 'seats'} left`;
}
