import {
  deriveEventStatus,
  EventStatus,
  Role,
  type CancelEventInput,
  type CreateEventInput,
  type EventDetailsDto,
  type EventDto,
  type EventListQuery,
  type PagedResponse,
  type UpdateEventInput,
  type UserDto,
} from '@event-portal/shared';
import { AppError } from '../../errors/AppError';
import { toPageMeta, toRange } from '../../lib/paging';
import { withTransaction } from '../../lib/transaction';
import type { Prisma } from '../../generated/prisma/client';
import { toEventDto, toMyRegistration } from './events.mapper';
import * as repository from './events.repository';

type ListQuery = Pick<EventListQuery, 'page' | 'pageSize' | 'owner'>;

export async function listEvents(
  query: ListQuery,
  user: UserDto,
): Promise<PagedResponse<EventDto>> {
  const organizerId = query.owner === 'me' ? user.id : undefined;
  const { events, total } = await repository.findEvents({ organizerId }, toRange(query));
  const now = new Date();
  return {
    data: events.map((event) => toEventDto(event, now)),
    meta: toPageMeta(query, total),
  };
}

export async function getEvent(id: string, user: UserDto): Promise<EventDetailsDto> {
  const event = await repository.findEventById(id);
  if (!event) throw new AppError('NOT_FOUND');

  const details = toEventDto(event, new Date());
  if (user.role !== Role.PARTICIPANT) return details;

  const registration = await repository.findRegistration(event.id, user.id);
  return { ...details, myRegistration: registration && toMyRegistration(registration) };
}

export async function createEvent(input: CreateEventInput, user: UserDto): Promise<EventDto> {
  return toEventDto(await repository.createEvent(user.id, input), new Date());
}

export function updateEvent(id: string, input: UpdateEventInput, user: UserDto): Promise<EventDto> {
  return withTransaction(async (tx) => {
    const event = await lockOwnEvent(tx, id, user);
    const now = new Date();
    assertCanUpdate(event, input, now);
    return toEventDto(await repository.updateEvent(tx, id, input), now);
  });
}

export function cancelEvent(id: string, input: CancelEventInput, user: UserDto): Promise<EventDto> {
  return withTransaction(async (tx) => {
    const event = await lockOwnEvent(tx, id, user);
    const now = new Date();
    if (!isUpcomingOrOngoing(event, now)) throw new AppError('EVENT_NOT_CANCELLABLE');
    return toEventDto(await repository.cancelEvent(tx, id, input, now), now);
  });
}

export function deleteEvent(id: string, user: UserDto): Promise<void> {
  return withTransaction(async (tx) => {
    const event = await lockOwnEvent(tx, id, user);
    if (event.activeCount > 0) throw new AppError('EVENT_HAS_ACTIVE_REGISTRATIONS');
    await repository.deleteEvent(tx, id);
  });
}

async function lockOwnEvent(
  tx: Prisma.TransactionClient,
  id: string,
  user: UserDto,
): Promise<repository.EventWithOrganizer> {
  const event = await repository.lockEvent(tx, id);
  if (!event) throw new AppError('NOT_FOUND');
  if (event.organizerId !== user.id) throw new AppError('FORBIDDEN');
  return event;
}

function isUpcomingOrOngoing(event: repository.EventWithOrganizer, now: Date): boolean {
  const status = deriveEventStatus(event, now);
  return status === EventStatus.UPCOMING || status === EventStatus.ONGOING;
}

/** SPEC 4.4 and 5. */
function assertCanUpdate(
  event: repository.EventWithOrganizer,
  input: UpdateEventInput,
  now: Date,
): void {
  if (!isUpcomingOrOngoing(event, now)) throw new AppError('EVENT_NOT_EDITABLE');

  const startAt = new Date(input.startAt);
  if (startAt.getTime() !== event.startAt.getTime()) {
    if (deriveEventStatus(event, now) === EventStatus.ONGOING) {
      throw wrongStart('The start cannot be changed once the event has started');
    }
    if (startAt <= now) throw wrongStart('The start must be in the future');
  }

  if (input.capacity < event.activeCount) {
    throw new AppError('CAPACITY_BELOW_ACTIVE_REGISTRATIONS');
  }
}

function wrongStart(message: string): AppError {
  return new AppError('VALIDATION_ERROR', [{ field: 'startAt', message }]);
}
