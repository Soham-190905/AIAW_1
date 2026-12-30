import {
  RegistrationStatus,
  type RegistrationInput,
  type RegistrationListQuery,
  type UserDto,
} from '@event-portal/shared';
import type { Prisma, Registration } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';
import { escapeWildcards } from '../../lib/search';

type Filters = Pick<RegistrationListQuery, 'search' | 'status'>;
type Sorting = Pick<RegistrationListQuery, 'sortBy' | 'order'>;
/** The list query without paging, as for the export. */
export type FilterAndSort = Filters & Sorting;

export function findEventOwner(eventId: string): Promise<{ organizerId: string } | null> {
  return prisma.event.findUnique({ where: { id: eventId }, select: { organizerId: true } });
}

export function findUserRegistration(
  tx: Prisma.TransactionClient,
  eventId: string,
  userId: string,
): Promise<Registration | null> {
  return tx.registration.findUnique({ where: { eventId_userId: { eventId, userId } } });
}

export function createRegistration(
  tx: Prisma.TransactionClient,
  eventId: string,
  user: UserDto,
  input: RegistrationInput,
  registeredAt: Date,
): Promise<Registration> {
  return tx.registration.create({
    data: {
      eventId,
      userId: user.id,
      ...registrationData(user, input, registeredAt),
    },
  });
}

export function reactivateRegistration(
  tx: Prisma.TransactionClient,
  registrationId: string,
  user: UserDto,
  input: RegistrationInput,
  registeredAt: Date,
): Promise<Registration> {
  return tx.registration.update({
    where: { id: registrationId },
    data: registrationData(user, input, registeredAt),
  });
}

export function incrementActiveCount(
  tx: Prisma.TransactionClient,
  eventId: string,
): Promise<{ activeCount: number }> {
  return tx.event.update({
    where: { id: eventId },
    data: { activeCount: { increment: 1 } },
    select: { activeCount: true },
  });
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

function registrationData(user: UserDto, input: RegistrationInput, registeredAt: Date) {
  return {
    ...input,
    email: user.email,
    status: RegistrationStatus.ACTIVE,
    registeredAt,
    cancelledAt: null,
  };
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
