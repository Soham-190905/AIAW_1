import { randomUUID } from 'node:crypto';
import { RegistrationStatus } from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import {
  createEvent,
  createOrganizer,
  createRegistration,
  createUser,
  daysFromNow,
} from './helpers/data';
import { anonymous, as } from './helpers/request';

const names = (response: { body: { data: { name: string }[] } }) =>
  response.body.data.map(({ name }) => name);

describe('GET /events', () => {
  it('needs a login', async () => {
    expect((await anonymous.get('/events')).status).toBe(401);
  });

  it('answers with an empty list when there are no events', async () => {
    const response = await as(await createUser()).get('/events');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [],
      meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
    });
  });

  it('splits the events into pages, earliest start first', async () => {
    const organizer = await createOrganizer();
    for (const day of [3, 1, 5, 2, 4]) {
      await createEvent(organizer, {
        name: `Day ${day}`,
        startAt: daysFromNow(day),
        endAt: daysFromNow(day + 1),
      });
    }
    const user = as(organizer);

    const second = await user.get('/events?page=2&pageSize=2');
    expect(names(second)).toEqual(['Day 3', 'Day 4']);
    expect(second.body.meta).toEqual({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    expect(names(await user.get('/events?page=3&pageSize=2'))).toEqual(['Day 5']);
    expect(names(await user.get('/events?page=4&pageSize=2'))).toEqual([]);
  });

  it('shows events with the same start on one page only', async () => {
    const organizer = await createOrganizer();
    const times = { startAt: daysFromNow(1), endAt: daysFromNow(2) };
    for (const name of ['One', 'Two', 'Three', 'Four']) {
      await createEvent(organizer, { name, ...times });
    }
    const first = await as(organizer).get('/events?page=1&pageSize=2');
    const second = await as(organizer).get('/events?page=2&pageSize=2');
    expect([...names(first), ...names(second)].sort()).toEqual(['Four', 'One', 'Three', 'Two']);
  });

  it('shows only own events with owner=me', async () => {
    const organizer = await createOrganizer();
    await createEvent(organizer, { name: 'Mine' });
    await createEvent(await createOrganizer(), { name: 'Not mine' });

    const own = await as(organizer).get('/events?owner=me');
    expect(names(own)).toEqual(['Mine']);
    expect(own.body.meta.total).toBe(1);
    expect(names(await as(organizer).get('/events'))).toHaveLength(2);
    expect(names(await as(await createUser()).get('/events?owner=me'))).toEqual([]);
  });

  it.each(['page=0', 'page=abc', 'pageSize=101', 'owner=someone'])('refuses %s', async (query) => {
    const response = await as(await createUser()).get(`/events?${query}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe(query.split('=')[0]);
  });
});

describe('GET /events/:id', () => {
  it('needs a login', async () => {
    const event = await createEvent(await createOrganizer());
    expect((await anonymous.get(`/events/${event.id}`)).status).toBe(401);
  });

  it('answers with exactly the fields of the API contract', async () => {
    const organizer = await createOrganizer({ name: 'Meera Joshi' });
    const event = await createEvent(organizer, { capacity: 3 });
    await createRegistration(event, await createUser());

    const response = await as(organizer).get(`/events/${event.id}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        id: event.id,
        name: 'Test Event',
        description: 'An event for the tests.',
        category: 'WORKSHOP',
        venue: 'Room 1',
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
        status: 'UPCOMING',
        capacity: 3,
        activeRegistrations: 1,
        availableSeats: 2,
        isFull: false,
        cancelledAt: null,
        cancellationReason: null,
        organizer: { id: organizer.id, name: 'Meera Joshi' },
        createdAt: event.createdAt.toISOString(),
        updatedAt: expect.any(String),
      },
    });
  });

  it('shows when an event is full', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, { capacity: 1 });
    await createRegistration(event, await createUser());
    const response = await as(organizer).get(`/events/${event.id}`);
    expect(response.body.data).toMatchObject({ availableSeats: 0, isFull: true });
  });

  it.each([
    ['ONGOING', { startAt: daysFromNow(-1), endAt: daysFromNow(1) }],
    ['COMPLETED', { startAt: daysFromNow(-2), endAt: daysFromNow(-1) }],
    ['CANCELLED', { cancelledAt: new Date(), cancellationReason: 'Storm' }],
  ])('calculates the status %s', async (status, data) => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, data);
    const response = await as(organizer).get(`/events/${event.id}`);
    expect(response.body.data.status).toBe(status);
  });

  it.each([RegistrationStatus.ACTIVE, RegistrationStatus.CANCELLED])(
    'shows participants their own registration that is %s',
    async (status) => {
      const event = await createEvent(await createOrganizer());
      const participant = await createUser();
      const registration = await createRegistration(event, participant, status);
      const response = await as(participant).get(`/events/${event.id}`);
      expect(response.body.data.myRegistration).toEqual({ id: registration.id, status });
    },
  );

  it('shows null to participants without a registration, even if others have one', async () => {
    const event = await createEvent(await createOrganizer());
    await createRegistration(event, await createUser());
    const response = await as(await createUser()).get(`/events/${event.id}`);
    expect(response.body.data.myRegistration).toBeNull();
  });

  it.each([randomUUID(), 'abc'])('answers 404 for the unknown ID %s', async (id) => {
    const response = await as(await createUser()).get(`/events/${id}`);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
