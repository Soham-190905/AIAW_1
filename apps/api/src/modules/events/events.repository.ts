import {
  RegistrationStatus,
  type CancelEventInput,
  type CreateEventInput,
  type EventListQuery,
  type EventStatus,
  type UpdateEventInput,
} from '@event-portal/shared';
import type { Prisma, Registration } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';
import { escapeWildcards } from '../../lib/search';

const include = {
  organizer: { select: { id: true, name: true } },
} satisfies Prisma.EventInclude;

export type EventWithOrganizer = Prisma.EventGetPayload<{ include: typeof include }>;

type Filters = Pick<EventListQuery, 'search' | 'category' | 'status' | 'from' | 'to'> & {
  organizerId?: string;
};
type Sorting = Pick<EventListQuery, 'sortBy' | 'order'>;

export async function findEvents(
  { sortBy, order, ...filters }: Filters & Sorting,
  range: { skip: number; take: number },
  now: Date,
): Promise<{ events: EventWithOrganizer[]; total: number }> {
  const where = matching(filters, now);
  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      include,
      // The ID keeps the order of equal values, so no event is on two pages.
      orderBy: [{ [sortBy]: order }, { id: 'asc' }],
      ...range,
    }),
    prisma.event.count({ where }),
  ]);
  return { events, total };
}

/** An event must match every filter that is set. Prisma ignores a filter that is `undefined`. */
function matching(
  { organizerId, search, category, status, from, to }: Filters,
  now: Date,
): Prisma.EventWhereInput {
  const contains = search && escapeWildcards(search);
  return {
    organizerId,
    category: { in: category },
    // An event takes place in the period if it doesn't end before `from` or start after `to`.
    endAt: { gte: from },
    startAt: { lte: to },
    OR: contains
      ? [{ name: { contains } }, { venue: { contains } }, { description: { contains } }]
      : undefined,
    // One of the chosen statuses. In `AND`, because `OR` is already used by the search.
    AND: status && { OR: status.map((value) => withStatus(value, now)) },
  };
}

/** The rules of `deriveEventStatus` as database conditions. The status itself isn't stored. */
function withStatus(status: EventStatus, now: Date): Prisma.EventWhereInput {
  switch (status) {
    case 'CANCELLED':
      return { cancelledAt: { not: null } };
    case 'UPCOMING':
      return { cancelledAt: null, startAt: { gt: now } };
    case 'ONGOING':
      return { cancelledAt: null, startAt: { lte: now }, endAt: { gte: now } };
    case 'COMPLETED':
      return { cancelledAt: null, endAt: { lt: now } };
  }
}

export function findEventById(id: string): Promise<EventWithOrganizer | null> {
  return prisma.event.findUnique({ where: { id }, include });
}

export function findRegistration(eventId: string, userId: string): Promise<Registration | null> {
  return prisma.registration.findUnique({ where: { eventId_userId: { eventId, userId } } });
}

export function createEvent(
  organizerId: string,
  input: CreateEventInput,
): Promise<EventWithOrganizer> {
  return prisma.event.create({ data: { ...input, organizerId }, include });
}

/**
 * Reads the event and locks its row until the transaction ends, so that no registration,
 * cancellation or other edit can change it in between. The update takes the lock.
 */
export async function lockEvent(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<EventWithOrganizer | null> {
  await tx.event.updateMany({ where: { id }, data: { updatedAt: new Date() } });
  return tx.event.findUnique({ where: { id }, include });
}

export function updateEvent(
  tx: Prisma.TransactionClient,
  id: string,
  input: UpdateEventInput,
): Promise<EventWithOrganizer> {
  return tx.event.update({ where: { id }, data: input, include });
}

/** Also cancels the active registrations. The event must be locked with `lockEvent`. */
export async function cancelEvent(
  tx: Prisma.TransactionClient,
  id: string,
  { reason }: CancelEventInput,
  cancelledAt: Date,
): Promise<EventWithOrganizer> {
  await tx.registration.updateMany({
    where: { eventId: id, status: RegistrationStatus.ACTIVE },
    data: { status: RegistrationStatus.CANCELLED, cancelledAt },
  });
  return tx.event.update({
    where: { id },
    data: { cancelledAt, cancellationReason: reason ?? null, activeCount: 0 },
    include,
  });
}

/** The database also deletes the registrations of the event. */
export async function deleteEvent(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.event.delete({ where: { id } });
}
