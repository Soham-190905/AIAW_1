import {
  availableSeats,
  deriveEventStatus,
  isFull,
  type EventCategory,
  type EventDetailsDto,
  type EventDto,
  type RegistrationStatus,
} from '@event-portal/shared';
import type { Registration } from '../../generated/prisma/client';
import type { EventWithOrganizer } from './events.repository';

export function toEventDto(event: EventWithOrganizer, now: Date): EventDto {
  const seats = { capacity: event.capacity, activeRegistrations: event.activeCount };
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    // The database allows only valid categories.
    category: event.category as EventCategory,
    venue: event.venue,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    status: deriveEventStatus(event, now),
    ...seats,
    availableSeats: availableSeats(seats),
    isFull: isFull(seats),
    cancelledAt: event.cancelledAt?.toISOString() ?? null,
    cancellationReason: event.cancellationReason,
    organizer: event.organizer,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export function toMyRegistration({
  id,
  status,
}: Registration): NonNullable<EventDetailsDto['myRegistration']> {
  // The database allows only valid statuses.
  return { id, status: status as RegistrationStatus };
}
