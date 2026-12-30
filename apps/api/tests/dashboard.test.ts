import type { DashboardDto } from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import type { User } from '../src/generated/prisma/client';
import {
  createEvent,
  createOrganizer,
  createRegistration,
  createUser,
  daysFromNow,
} from './helpers/data';
import { as } from './helpers/request';

const past = { startAt: daysFromNow(-3), endAt: daysFromNow(-2) };
const ongoing = { startAt: daysFromNow(-1), endAt: daysFromNow(1) };

async function getDashboard(organizer: User): Promise<DashboardDto> {
  const response = await as(organizer).get('/dashboard');
  expect(response.status).toBe(200);
  return response.body.data;
}

const names = (events: { name: string }[]) => events.map(({ name }) => name);

// Login and role are checked in access.test.ts.
describe('GET /dashboard', () => {
  it('answers with zeros and empty lists when there are no events', async () => {
    expect(await getDashboard(await createOrganizer())).toEqual({
      stats: {
        totalEvents: 0,
        upcoming: 0,
        ongoing: 0,
        completed: 0,
        cancelled: 0,
        totalRegistrations: 0,
      },
      registrationsPerEvent: [],
      upcomingEvents: [],
    });
  });

  it('counts the events by status and the active registrations', async () => {
    const organizer = await createOrganizer();
    const upcoming = await createEvent(organizer);
    await createEvent(organizer);
    await createEvent(organizer);
    await createEvent(organizer, ongoing);
    await createEvent(organizer, ongoing);
    const completed = await createEvent(organizer, past);
    // Its dates must not give a cancelled event any other status.
    for (const dates of [{}, ongoing, past, past]) {
      await createEvent(organizer, { ...dates, cancelledAt: new Date() });
    }
    await createRegistration(upcoming, await createUser());
    await createRegistration(upcoming, await createUser());
    await createRegistration(upcoming, await createUser(), 'CANCELLED');
    await createRegistration(completed, await createUser());

    expect((await getDashboard(organizer)).stats).toEqual({
      totalEvents: 10,
      upcoming: 3,
      ongoing: 2,
      completed: 1,
      cancelled: 4,
      totalRegistrations: 3,
    });
  });

  it('shows the registrations and capacity of every event, earliest start first', async () => {
    const organizer = await createOrganizer();
    const later = await createEvent(organizer, { name: 'Later', capacity: 5 });
    const earlier = await createEvent(organizer, { name: 'Earlier', capacity: 1, ...past });
    await createRegistration(earlier, await createUser());

    expect((await getDashboard(organizer)).registrationsPerEvent).toEqual([
      { eventId: earlier.id, name: 'Earlier', active: 1, capacity: 1 },
      { eventId: later.id, name: 'Later', active: 0, capacity: 5 },
    ]);
  });

  it('shows the next five upcoming events, earliest start first', async () => {
    const organizer = await createOrganizer();
    for (const day of [6, 2, 4, 1, 5, 3]) {
      await createEvent(organizer, {
        name: `Day ${day}`,
        startAt: daysFromNow(day),
        endAt: daysFromNow(day + 1),
      });
    }
    await createEvent(organizer, { name: 'Ongoing', ...ongoing });
    await createEvent(organizer, { name: 'Completed', ...past });
    await createEvent(organizer, {
      name: 'Cancelled',
      startAt: daysFromNow(0.5),
      cancelledAt: new Date(),
    });

    const { upcomingEvents } = await getDashboard(organizer);
    expect(names(upcomingEvents)).toEqual(['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5']);
    // The same fields as in the event list.
    const list = await as(organizer).get('/events?status=UPCOMING&pageSize=5');
    expect(upcomingEvents).toEqual(list.body.data);
  });

  it('leaves out the events of other organizers', async () => {
    const organizer = await createOrganizer();
    await createEvent(organizer, { name: 'Mine' });
    const other = await createEvent(await createOrganizer(), { name: 'Not mine' });
    await createRegistration(other, await createUser());

    const { stats, registrationsPerEvent, upcomingEvents } = await getDashboard(organizer);
    expect(stats).toMatchObject({ totalEvents: 1, totalRegistrations: 0 });
    expect(names(registrationsPerEvent)).toEqual(['Mine']);
    expect(names(upcomingEvents)).toEqual(['Mine']);
  });

  it('changes after registrations and events change', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const register = async () =>
      as(await createUser())
        .post(`/events/${event.id}/registrations`)
        .send({
          fullName: 'Asha Rao',
          phone: '+911234567890',
          organization: 'Test Organization',
          designation: 'Tester',
          consentAccepted: true,
        });

    const first = await register();
    expect(first.status).toBe(201);
    expect((await register()).status).toBe(201);
    let dashboard = await getDashboard(organizer);
    expect(dashboard.stats.totalRegistrations).toBe(2);
    expect(dashboard.registrationsPerEvent[0]?.active).toBe(2);

    await as(organizer).post(`/registrations/${first.body.data.id}/cancel`);
    dashboard = await getDashboard(organizer);
    expect(dashboard.stats.totalRegistrations).toBe(1);
    expect(dashboard.registrationsPerEvent[0]?.active).toBe(1);

    await as(organizer).post(`/events/${event.id}/cancel`);
    dashboard = await getDashboard(organizer);
    expect(dashboard.stats).toMatchObject({ upcoming: 0, cancelled: 1, totalRegistrations: 0 });
    expect(dashboard.upcomingEvents).toEqual([]);

    await as(organizer).delete(`/events/${event.id}`);
    expect((await getDashboard(organizer)).stats.totalEvents).toBe(0);
  });
});
