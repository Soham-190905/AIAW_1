import { RegistrationStatus, type RegistrationListQuery } from '@event-portal/shared';
import type { Prisma, Registration } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';

type Filters = Pick<RegistrationListQuery, 'search' | 'status'>;
type Sorting = Pick<RegistrationListQuery, 'sortBy' | 'order'>;
/** The list query without paging, as for the export. */
export type FilterAndSort = Filters & Sorting;

export function findEventOwner(eventId: string): Promise<{ organizerId: string } | null> {
  return prisma.event.findUnique({ where: { id: eventId }, select: { organizerId: true } });
}

export async function findRegistrations(
  eventId: string,
  query: FilterAndSort,
  range: { skip: number; take: number },
): Promise<{ registrations: Registration[]; total: number }> {
  const where = matching(eventId, query);
  const [registrations, total] = await prisma.$transaction([
    prisma.registration.findMany({ where, orderBy: sorted(query), ...range }),
    prisma.registration.count({ where }),
  ]);
  return { registrations, total };
}

function matching(eventId: string, { search, status }: Filters): Prisma.RegistrationWhereInput {
  const contains = search && escapeWildcards(search);
  return {
    eventId,
    status,
    OR: contains ? [{ fullName: { contains } }, { email: { contains } }] : undefined,
  };
}

/** SQL Server reads %, _ and [ as wildcards, and Prisma doesn't escape them. */
function escapeWildcards(text: string): string {
  return text.replace(/[%_[]/g, '[$&]');
}

export function findAllRegistrations(
  eventId: string,
  query: FilterAndSort,
): Promise<Registration[]> {
  return prisma.registration.findMany({
    where: matching(eventId, query),
    orderBy: sorted(query),
  });
}

export function findRegistrationEvent(id: string): Promise<{ eventId: string } | null> {
  return prisma.registration.findUnique({ where: { id }, select: { eventId: true } });
}

/**
 * Cancels the registration and frees its seat, or returns `null` if it isn't active anymore.
 * The event must already be locked in this transaction.
 */
export async function cancelRegistration(
  tx: Prisma.TransactionClient,
  { id, eventId }: { id: string; eventId: string },
  cancelledAt: Date,
): Promise<Registration | null> {
  const { count } = await tx.registration.updateMany({
    where: { id, status: RegistrationStatus.ACTIVE },
    data: { status: RegistrationStatus.CANCELLED, cancelledAt },
  });
  if (count === 0) return null;
  await tx.event.update({ where: { id: eventId }, data: { activeCount: { decrement: 1 } } });
  return tx.registration.findUniqueOrThrow({ where: { id } });
}

/** The ID keeps the order of equal values, so no registration is on two pages. */
function sorted({ sortBy, order }: Sorting): Prisma.RegistrationOrderByWithRelationInput[] {
  return [{ [sortBy]: order }, { id: 'asc' }];
}
