import type { RegistrationListQuery } from '@event-portal/shared';
import type { Prisma, Registration } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';

type Filters = Pick<RegistrationListQuery, 'search' | 'status'>;
type Sorting = Pick<RegistrationListQuery, 'sortBy' | 'order'>;

export function findEventOwner(eventId: string): Promise<{ organizerId: string } | null> {
  return prisma.event.findUnique({ where: { id: eventId }, select: { organizerId: true } });
}

export async function findRegistrations(
  eventId: string,
  { search, status, sortBy, order }: Filters & Sorting,
  range: { skip: number; take: number },
): Promise<{ registrations: Registration[]; total: number }> {
  const where = matching(eventId, { search, status });
  const [registrations, total] = await prisma.$transaction([
    prisma.registration.findMany({
      where,
      // The ID keeps the order of equal values, so no registration is on two pages.
      orderBy: [{ [sortBy]: order }, { id: 'asc' }],
      ...range,
    }),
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
