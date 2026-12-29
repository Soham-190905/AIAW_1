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
