import { prisma } from '../../lib/prisma';
import type { EventWithOrganizer } from '../events/events.repository';

/** Earliest start first. The ID keeps the order of events with the same start. */
export function findOwnEvents(organizerId: string): Promise<EventWithOrganizer[]> {
  return prisma.event.findMany({
    where: { organizerId },
    include: { organizer: { select: { id: true, name: true } } },
    orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
  });
}
