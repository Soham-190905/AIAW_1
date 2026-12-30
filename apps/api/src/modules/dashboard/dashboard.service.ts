import { EventStatus, type DashboardDto, type UserDto } from '@event-portal/shared';
import { toEventDto } from '../events/events.mapper';
import * as repository from './dashboard.repository';

/** SPEC section 6, FR-01. */
const MAX_UPCOMING_EVENTS = 5;

/** All numbers come from the same list of events, so they always agree with each other. */
export async function getDashboard(user: UserDto): Promise<DashboardDto> {
  const now = new Date();
  const events = (await repository.findOwnEvents(user.id)).map((event) => toEventDto(event, now));
  const withStatus = (status: EventStatus) => events.filter((event) => event.status === status);
  const upcoming = withStatus(EventStatus.UPCOMING);

  return {
    stats: {
      totalEvents: events.length,
      upcoming: upcoming.length,
      ongoing: withStatus(EventStatus.ONGOING).length,
      completed: withStatus(EventStatus.COMPLETED).length,
      cancelled: withStatus(EventStatus.CANCELLED).length,
      totalRegistrations: events.reduce((sum, event) => sum + event.activeRegistrations, 0),
    },
    registrationsPerEvent: events.map(({ id, name, activeRegistrations, capacity }) => ({
      eventId: id,
      name,
      active: activeRegistrations,
      capacity,
    })),
    // Already in date order, because the repository sorts by start.
    upcomingEvents: upcoming.slice(0, MAX_UPCOMING_EVENTS),
  };
}
