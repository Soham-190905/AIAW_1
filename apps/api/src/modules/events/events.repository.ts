import {
  RegistrationStatus,
  type CancelEventInput,
  type CreateEventInput,
  type UpdateEventInput,
} from '@event-portal/shared';
import type { Prisma, Registration } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';

const include = {
  organizer: { select: { id: true, name: true } },
} satisfies Prisma.EventInclude;

export type EventWithOrganizer = Prisma.EventGetPayload<{ include: typeof include }>;

export async function findEvents(
  where: Prisma.EventWhereInput,
  range: { skip: number; take: number },
): Promise<{ events: EventWithOrganizer[]; total: number }> {
  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      include,
      // The ID keeps the order of events with the same start, so no event is on two pages.
      orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
      ...range,
    }),
    prisma.event.count({ where }),
  ]);
  return { events, total };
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
