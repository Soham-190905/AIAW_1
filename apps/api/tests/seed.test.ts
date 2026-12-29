import {
  deriveEventStatus,
  EventStatus,
  loginSchema,
  registrationSchema,
  Role,
  updateEventSchema,
} from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import { isLocalServer } from '../prisma/localServer';
import { DEMO_PASSWORD, seedDatabase } from '../prisma/seedDatabase';
import { prisma } from '../src/lib/prisma';
import { createUser } from './helpers/data';
import { anonymous } from './helpers/request';

describe('seedDatabase', () => {
  it('adds 2 organizers, 8 participants and events in every status', async () => {
    expect(await seedDatabase(prisma)).toBe(true);
    expect(await prisma.user.count({ where: { role: Role.ORGANIZER } })).toBe(2);
    expect(await prisma.user.count({ where: { role: Role.PARTICIPANT } })).toBe(8);

    const events = await prisma.event.findMany();
    const statuses = events.map((event) => deriveEventStatus(event, new Date()));
    const count = (status: EventStatus) => statuses.filter((item) => item === status).length;
    expect({
      upcoming: count(EventStatus.UPCOMING),
      ongoing: count(EventStatus.ONGOING),
      completed: count(EventStatus.COMPLETED),
      cancelled: count(EventStatus.CANCELLED),
    }).toEqual({ upcoming: 9, ongoing: 3, completed: 5, cancelled: 3 });
  });

  // The hours of the events must not matter for their status.
  it.each([0, 8, 23])('gives every event its status when run at %i:59', async (hour) => {
    const now = new Date();
    now.setHours(hour, 59, 0, 0);
    await seedDatabase(prisma, now);
    const events = await prisma.event.findMany({ where: { cancelledAt: null } });
    const statuses = events.map((event) => deriveEventStatus(event, now));
    expect(statuses.filter((status) => status === EventStatus.ONGOING)).toHaveLength(3);
    expect(statuses.filter((status) => status === EventStatus.UPCOMING)).toHaveLength(9);
  });

  it('stores correct seat counts, with a full upcoming event', async () => {
    await seedDatabase(prisma);
    const events = await prisma.event.findMany({
      include: { _count: { select: { registrations: { where: { status: 'ACTIVE' } } } } },
    });
    for (const event of events) expect(event.activeCount).toBe(event._count.registrations);

    const now = new Date();
    const fullUpcoming = events.filter(
      (event) =>
        event.activeCount === event.capacity &&
        deriveEventStatus(event, now) === EventStatus.UPCOMING,
    );
    expect(fullUpcoming).toHaveLength(1);
  });

  it('follows the rules for events and registrations', async () => {
    await seedDatabase(prisma);
    const events = await prisma.event.findMany({ include: { registrations: true } });
    const now = new Date();
    for (const event of events) {
      updateEventSchema.parse({
        ...event,
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
      });
      for (const registration of event.registrations) {
        const { fullName, phone, organization, designation, consentAccepted } = registration;
        registrationSchema.parse({ fullName, phone, organization, designation, consentAccepted });
        expect(registration.registeredAt < event.startAt).toBe(true);
        expect(registration.registeredAt < now).toBe(true);
        if (registration.cancelledAt) {
          expect(registration.cancelledAt > registration.registeredAt).toBe(true);
        }
        if (event.cancelledAt) expect(registration.status).toBe('CANCELLED');
      }
    }
    const all = events.flatMap((event) => event.registrations);
    expect(new Set(all.map(({ status }) => status))).toEqual(new Set(['ACTIVE', 'CANCELLED']));
  });

  it.each(['organizer1@demo.test', 'participant1@demo.test'])('lets %s log in', async (email) => {
    await seedDatabase(prisma);
    const login = loginSchema.parse({ email, password: DEMO_PASSWORD });
    expect((await anonymous.post('/auth/login').send(login)).status).toBe(200);
  });

  it('changes nothing when there are users already', async () => {
    await createUser();
    expect(await seedDatabase(prisma)).toBe(false);
    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.event.count()).toBe(0);
  });
});

describe('isLocalServer', () => {
  it.each([
    ['sqlserver://localhost:1433;database=event_portal', true],
    ['sqlserver://example.com:1433;database=event_portal', false],
    ['sqlserver://localhost:1433;server=example.com', false],
  ])('%s: %s', (url, expected) => {
    expect(isLocalServer(url)).toBe(expected);
  });
});
