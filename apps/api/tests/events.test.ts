import { randomUUID } from 'node:crypto';
import { deriveEventStatus, EventStatus, RegistrationStatus } from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import type { Event } from '../src/generated/prisma/client';
import { prisma } from '../src/lib/prisma';
import { withTransaction } from '../src/lib/transaction';
import { findEvents } from '../src/modules/events/events.repository';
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

  it.each([
    ['part of a name, in any case', 'REACT', ['React Basics']],
    ['part of a venue', 'lakeside', ['Chess Open']],
    ['part of a description', 'telescope', ['Star Night']],
    ['a percent sign', '%', ['100% Design']],
    ['an underscore', '_', ['Snake_case Talk']],
    ['a bracket', '[', ['Demo [Beta]']],
    ['a quote', "o'b", ["O'Brien Talk"]],
    ['something no event has', 'marathon', []],
  ])('searches for %s', async (_what, search, expected) => {
    const organizer = await createOrganizer();
    await createEvent(organizer, { name: 'React Basics' });
    await createEvent(organizer, { name: 'Chess Open', venue: 'Lakeside Hall' });
    await createEvent(organizer, { name: 'Star Night', description: 'Bring your telescope.' });
    await createEvent(organizer, { name: '100% Design' });
    await createEvent(organizer, { name: 'Snake_case Talk' });
    await createEvent(organizer, { name: 'Demo [Beta]' });
    await createEvent(organizer, { name: "O'Brien Talk" });
    const response = await as(organizer).get(`/events?search=${encodeURIComponent(search)}`);
    expect(names(response)).toEqual(expected);
  });

  it('shows every event for an empty search', async () => {
    const organizer = await createOrganizer();
    await createEvent(organizer);
    expect(names(await as(organizer).get('/events?search=%20'))).toHaveLength(1);
  });

  it('accepts the longest search, even if it has only wildcards', async () => {
    const response = await as(await createUser()).get(`/events?search=${'_'.repeat(255)}`);
    expect(response.status).toBe(200);
  });

  it('filters by one or more categories', async () => {
    const organizer = await createOrganizer();
    for (const category of ['MEETUP', 'SOCIAL', 'WORKSHOP']) {
      await createEvent(organizer, { name: category, category });
    }
    const user = as(organizer);
    expect(names(await user.get('/events?category=SOCIAL'))).toEqual(['SOCIAL']);
    const two = await user.get('/events?category=MEETUP,WORKSHOP&sortBy=name');
    expect(names(two)).toEqual(['MEETUP', 'WORKSHOP']);
  });

  it.each([
    ['UPCOMING', ['Upcoming']],
    ['ONGOING', ['Ongoing']],
    ['COMPLETED', ['Completed']],
    ['CANCELLED', ['Cancelled later', 'Cancelled now', 'Cancelled past']],
    ['UPCOMING,ONGOING', ['Ongoing', 'Upcoming']],
  ])('filters by the status %s', async (status, expected) => {
    const organizer = await createOrganizer();
    const past = { startAt: daysFromNow(-3), endAt: daysFromNow(-2) };
    const now = { startAt: daysFromNow(-1), endAt: daysFromNow(1) };
    const cancelledAt = new Date();
    await createEvent(organizer, { name: 'Upcoming' });
    await createEvent(organizer, { name: 'Ongoing', ...now });
    await createEvent(organizer, { name: 'Completed', ...past });
    // Its dates must not give a cancelled event any other status.
    await createEvent(organizer, { name: 'Cancelled later', cancelledAt });
    await createEvent(organizer, { name: 'Cancelled now', ...now, cancelledAt });
    await createEvent(organizer, { name: 'Cancelled past', ...past, cancelledAt });

    const response = await as(organizer).get(`/events?status=${status}&sortBy=name`);
    expect(names(response)).toEqual(expected);
    for (const event of response.body.data) expect(status.split(',')).toContain(event.status);
  });

  it.each([
    ['from the last moment', 'from=2027-03-12T18:00:00.000Z', 1],
    ['from after the end', 'from=2027-03-12T18:00:00.001Z', 0],
    ['to the first moment', 'to=2027-03-10T09:00:00.000Z', 1],
    ['to before the start', 'to=2027-03-10T08:59:59.999Z', 0],
    ['within the event', 'from=2027-03-11T00:00:00.000Z&to=2027-03-11T23:59:59.999Z', 1],
    ['without milliseconds', 'from=2027-03-11T00:00:00Z', 1],
  ])('finds events that take place in a period: %s', async (_case, period, count) => {
    const organizer = await createOrganizer();
    await createEvent(organizer, {
      startAt: new Date('2027-03-10T09:00:00.000Z'),
      endAt: new Date('2027-03-12T18:00:00.000Z'),
    });
    const response = await as(organizer).get(`/events?${period}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(count);
  });

  // Without removing the repeated values, these are too many for one query in SQL Server.
  it.each([
    ['status', 'ONGOING', 1100],
    ['category', 'SOCIAL', 2200],
  ])('accepts a %s that is repeated very often', async (name, value, count) => {
    const values = Array(count).fill(value).join();
    const response = await as(await createUser()).get(`/events?${name}=${values}`);
    expect(response.status).toBe(200);
  });

  it('sorts by start, name or capacity, in both directions', async () => {
    const organizer = await createOrganizer();
    await createEvent(organizer, { name: 'B', capacity: 30, startAt: daysFromNow(1) });
    await createEvent(organizer, { name: 'C', capacity: 10, startAt: daysFromNow(2) });
    await createEvent(organizer, { name: 'A', capacity: 20, startAt: daysFromNow(3) });
    const sorted = async (query: string) => names(await as(organizer).get(`/events?${query}`));

    expect(await sorted('order=desc')).toEqual(['A', 'C', 'B']);
    expect(await sorted('sortBy=name')).toEqual(['A', 'B', 'C']);
    expect(await sorted('sortBy=name&order=desc')).toEqual(['C', 'B', 'A']);
    expect(await sorted('sortBy=capacity')).toEqual(['C', 'A', 'B']);
    expect(await sorted('sortBy=capacity&order=desc')).toEqual(['B', 'A', 'C']);
  });

  it('shows events with the same capacity on one page only', async () => {
    const organizer = await createOrganizer();
    for (const name of ['One', 'Two', 'Three', 'Four']) await createEvent(organizer, { name });
    const query = '/events?sortBy=capacity&order=desc&pageSize=2';
    const first = await as(organizer).get(query);
    const second = await as(organizer).get(`${query}&page=2`);
    expect([...names(first), ...names(second)].sort()).toEqual(['Four', 'One', 'Three', 'Two']);
  });

  it('combines own events, search, filters, sorting and paging', async () => {
    const organizer = await createOrganizer();
    for (const name of ['React A', 'React B', 'React C', 'Vue']) {
      await createEvent(organizer, { name });
    }
    await createEvent(organizer, { name: 'React Social', category: 'SOCIAL' });
    await createEvent(organizer, { name: 'React Off', cancelledAt: new Date() });
    await createEvent(organizer, {
      name: 'React Later',
      startAt: daysFromNow(30),
      endAt: daysFromNow(31),
    });
    await createEvent(await createOrganizer(), { name: 'React Other' });

    const query =
      '/events?owner=me&search=react&category=WORKSHOP&status=UPCOMING&sortBy=name&order=desc&pageSize=2' +
      `&from=${daysFromNow(1).toISOString()}&to=${daysFromNow(20).toISOString()}`;
    const first = await as(organizer).get(query);
    expect(names(first)).toEqual(['React C', 'React B']);
    expect(first.body.meta).toEqual({ page: 1, pageSize: 2, total: 3, totalPages: 2 });
    expect(names(await as(organizer).get(`${query}&page=2`))).toEqual(['React A']);
  });

  it.each([
    'page=0',
    'page=abc',
    'pageSize=101',
    'owner=someone',
    'from=yesterday',
    'to=2027-13-01T00:00:00Z',
    'to=2027-01-01T00:00:00Z&from=2027-01-02T00:00:00Z',
    'from=0000-01-01T00:00:00Z',
    'category=MEETUP&category=SOCIAL',
    'sortBy=venue',
    'order=up',
    `search=${'a'.repeat(256)}`,
  ])('refuses %s', async (query) => {
    const response = await as(await createUser()).get(`/events?${query}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe(query.split('=')[0]);
  });

  it.each([
    ['category=MEETUP,PARTY', 'category.1'],
    ['status=OPEN', 'status.0'],
    ['status=', 'status.0'],
  ])('refuses %s and names the wrong value', async (query, field) => {
    const response = await as(await createUser()).get(`/events?${query}`);
    expect(response.status).toBe(400);
    expect(wrongFields(response)).toEqual([field]);
  });
});

describe('findEvents', () => {
  const startAt = new Date('2027-03-10T09:00:00.000Z');
  const endAt = new Date('2027-03-10T17:00:00.000Z');

  // The API always uses the current time, so only the repository can be tested at an exact moment.
  it.each([
    ['just before the start', new Date(startAt.getTime() - 1)],
    ['at the start', startAt],
    ['at the end', endAt],
    ['just after the end', new Date(endAt.getTime() + 1)],
  ])('finds an event only with the status that it shows: %s', async (_case, now) => {
    const event = await createEvent(await createOrganizer(), { startAt, endAt });
    const found = [];
    for (const status of Object.values(EventStatus)) {
      const query = { status: [status], sortBy: 'startAt' as const, order: 'asc' as const };
      const { total } = await findEvents(query, { skip: 0, take: 1 }, now);
      if (total === 1) found.push(status);
    }
    expect(found).toEqual([deriveEventStatus(event, now)]);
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

const newEvent = () => ({
  name: 'React Workshop',
  description: 'A hands-on day about React.',
  category: 'WORKSHOP',
  venue: 'Room 1',
  startAt: daysFromNow(3).toISOString(),
  endAt: daysFromNow(4).toISOString(),
  capacity: 50,
});

const wrongFields = (response: { body: { error: { details: { field: string }[] } } }) =>
  response.body.error.details.map(({ field }) => field);

describe('POST /events', () => {
  it('creates an event that belongs to the organizer', async () => {
    const organizer = await createOrganizer();
    const input = newEvent();
    const response = await as(organizer).post('/events').send(input);
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      ...input,
      status: 'UPCOMING',
      activeRegistrations: 0,
      availableSeats: 50,
      organizer: { id: organizer.id, name: organizer.name },
    });

    const saved = await as(organizer).get(`/events/${response.body.data.id}`);
    expect(saved.body.data).toEqual(response.body.data);
  });

  it('ignores fields that the organizer cannot set', async () => {
    const organizer = await createOrganizer();
    const other = await createOrganizer();
    const response = await as(organizer)
      .post('/events')
      .send({ ...newEvent(), organizerId: other.id, activeCount: 5 });
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      organizer: { id: organizer.id },
      activeRegistrations: 0,
    });
  });

  it('needs a login and the organizer role', async () => {
    expect((await anonymous.post('/events').send(newEvent())).status).toBe(401);

    const participant = await createUser();
    expect((await as(participant).post('/events').send(newEvent())).status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('reports every missing field', async () => {
    const organizer = await createOrganizer();
    const response = await as(organizer).post('/events').send({});
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(wrongFields(response).sort()).toEqual(Object.keys(newEvent()).sort());
  });

  it.each([
    ['endAt', { endAt: daysFromNow(2).toISOString() }],
    ['startAt', { startAt: daysFromNow(-1).toISOString() }],
    ['capacity', { capacity: 0 }],
    ['capacity', { capacity: 1.5 }],
  ])('refuses a wrong %s: %o', async (field, change) => {
    const organizer = await createOrganizer();
    const response = await as(organizer)
      .post('/events')
      .send({ ...newEvent(), ...change });
    expect(response.status).toBe(400);
    expect(wrongFields(response)).toEqual([field]);
  });
});

describe('PUT /events/:id', () => {
  /** What the edit form sends when nothing was changed. */
  const unchanged = (event: Event) => ({
    name: event.name,
    description: event.description,
    category: event.category,
    venue: event.venue,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    capacity: event.capacity,
  });

  /** Sends the edit form with these changes. */
  const edit = (user: { id: string }, event: Event, change: object = {}) =>
    as(user)
      .put(`/events/${event.id}`)
      .send({ ...unchanged(event), ...change });

  it('changes the event and keeps the changes', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const input = { ...newEvent(), name: 'New name', category: 'MEETUP', capacity: 20 };
    const response = await edit(organizer, event, input);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: event.id, ...input });

    const saved = await as(organizer).get(`/events/${event.id}`);
    expect(saved.body.data).toEqual(response.body.data);
  });

  it('allows only the owner', async () => {
    const event = await createEvent(await createOrganizer());
    expect((await anonymous.put(`/events/${event.id}`).send(unchanged(event))).status).toBe(401);
    for (const user of [await createOrganizer(), await createUser()]) {
      const response = await edit(user, event, { name: 'Taken over' });
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
    // A refused edit leaves no trace, not even a new `updatedAt`.
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toEqual(event);
  });

  it('answers 404 for an unknown event', async () => {
    const organizer = await createOrganizer();
    const response = await as(organizer).put(`/events/${randomUUID()}`).send(newEvent());
    expect(response.status).toBe(404);
  });

  it('allows a capacity equal to the active registrations, but not below', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    await createRegistration(event, await createUser());
    await createRegistration(event, await createUser());
    await createRegistration(event, await createUser(), RegistrationStatus.CANCELLED);

    const tooLow = await edit(organizer, event, { capacity: 1 });
    expect(tooLow.status).toBe(409);
    expect(tooLow.body.error.code).toBe('CAPACITY_BELOW_ACTIVE_REGISTRATIONS');

    const equal = await edit(organizer, event, { capacity: 2 });
    expect(equal.status).toBe(200);
    expect(equal.body.data).toMatchObject({ capacity: 2, isFull: true });
  });

  it('counts registrations that are being saved at the same moment', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const send = async () => edit(organizer, event, { capacity: 1 });
    let pending: ReturnType<typeof send> | undefined;
    await withTransaction(async (tx) => {
      await tx.event.update({ where: { id: event.id }, data: { activeCount: { increment: 2 } } });
      pending = send();
      // Gives the edit time to reach the locked row before this transaction ends.
      await new Promise((resolve) => setTimeout(resolve, 500));
    });
    const response = await pending;
    expect(response?.status).toBe(409);
    expect(response?.body.error.code).toBe('CAPACITY_BELOW_ACTIVE_REGISTRATIONS');
  });

  it.each([
    ['completed', { startAt: daysFromNow(-2), endAt: daysFromNow(-1) }],
    ['cancelled', { cancelledAt: new Date() }],
  ])('refuses to edit a %s event', async (_status, data) => {
    const organizer = await createOrganizer();
    const response = await edit(organizer, await createEvent(organizer, data));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_NOT_EDITABLE');
  });

  it('lets an ongoing event change, except for its start', async () => {
    const organizer = await createOrganizer();
    const times = { startAt: daysFromNow(-1), endAt: daysFromNow(1) };
    const event = await createEvent(organizer, times);

    const allowed = { venue: 'Room 2', endAt: daysFromNow(2).toISOString() };
    expect((await edit(organizer, event, allowed)).status).toBe(200);

    const moved = await edit(organizer, event, { startAt: daysFromNow(0.5).toISOString() });
    expect(moved.status).toBe(400);
    expect(wrongFields(moved)).toEqual(['startAt']);
  });

  it('refuses to move the start of an upcoming event into the past', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await edit(organizer, event, { startAt: daysFromNow(-1).toISOString() });
    expect(response.status).toBe(400);
    expect(wrongFields(response)).toEqual(['startAt']);
  });

  it('refuses invalid fields', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await edit(organizer, event, { name: '', endAt: event.startAt.toISOString() });
    expect(response.status).toBe(400);
    expect(wrongFields(response)).toEqual(['name', 'endAt']);
  });
});

/** Registers someone while `send` is waiting for the locked event, and returns its answer. */
async function whileRegistering<T>(event: Event, send: () => Promise<T>): Promise<T> {
  const participant = await createUser();
  let pending: Promise<T> | undefined;
  await withTransaction(async (tx) => {
    await tx.event.update({ where: { id: event.id }, data: { activeCount: { increment: 1 } } });
    pending = send();
    // Gives the request time to reach the locked row before this transaction ends.
    await new Promise((resolve) => setTimeout(resolve, 500));
    await tx.registration.create({
      data: {
        eventId: event.id,
        userId: participant.id,
        status: RegistrationStatus.ACTIVE,
        fullName: participant.name,
        email: participant.email,
        phone: '+491234567890',
        organization: 'Test Organization',
        designation: 'Tester',
        consentAccepted: true,
        registeredAt: new Date(),
      },
    });
  });
  if (!pending) throw new Error('Nothing was sent');
  return pending;
}

const findEvent = ({ id }: Event) => prisma.event.findUnique({ where: { id } });
const findRegistrations = ({ id }: Event) =>
  prisma.registration.findMany({ where: { eventId: id } });

describe('POST /events/:id/cancel', () => {
  const cancel = (user: { id: string }, { id }: { id: string }, body?: object) =>
    as(user).post(`/events/${id}/cancel`).send(body);

  it('cancels the event with a reason and keeps it', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await cancel(organizer, event, { reason: '  Storm  ' });
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: event.id,
      status: 'CANCELLED',
      cancelledAt: expect.any(String),
      cancellationReason: 'Storm',
    });

    const saved = await as(organizer).get(`/events/${event.id}`);
    expect(saved.body.data).toEqual(response.body.data);
  });

  it.each([undefined, {}, { reason: '' }])('needs no reason: %o', async (body) => {
    const organizer = await createOrganizer();
    const response = await cancel(organizer, await createEvent(organizer), body);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ status: 'CANCELLED', cancellationReason: null });
  });

  it('refuses a reason that is too long', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await cancel(organizer, event, { reason: 'x'.repeat(301) });
    expect(response.status).toBe(400);
    expect(wrongFields(response)).toEqual(['reason']);
    expect(await findEvent(event)).toEqual(event);
  });

  it('cancels the active registrations of this event only', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const other = await createEvent(organizer);
    const participant = await createUser();
    await createRegistration(event, participant);
    await createRegistration(event, await createUser());
    const earlier = await createRegistration(
      event,
      await createUser(),
      RegistrationStatus.CANCELLED,
    );
    const elsewhere = await createRegistration(other, participant);

    const response = await cancel(organizer, event);
    expect(response.body.data).toMatchObject({ activeRegistrations: 0, availableSeats: 10 });

    const registrations = await findRegistrations(event);
    expect(registrations.map(({ status }) => status)).toEqual(Array(3).fill('CANCELLED'));
    expect(registrations.every(({ cancelledAt }) => cancelledAt !== null)).toBe(true);
    // A registration that was cancelled before keeps its date.
    expect(registrations).toContainEqual(earlier);
    expect(await findRegistrations(other)).toEqual([elsewhere]);
    expect((await findEvent(other))?.activeCount).toBe(1);
  });

  it('also cancels a registration that is being saved at the same moment', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await whileRegistering(event, async () => cancel(organizer, event));
    expect(response.status).toBe(200);
    expect(response.body.data.activeRegistrations).toBe(0);
    expect(await findRegistrations(event)).toMatchObject([{ status: 'CANCELLED' }]);
  });

  it('cancels an ongoing event', async () => {
    const organizer = await createOrganizer();
    const times = { startAt: daysFromNow(-1), endAt: daysFromNow(1) };
    const response = await cancel(organizer, await createEvent(organizer, times));
    expect(response.status).toBe(200);
  });

  it.each([
    ['completed', { startAt: daysFromNow(-2), endAt: daysFromNow(-1) }],
    ['cancelled', { cancelledAt: new Date(), cancellationReason: 'Storm' }],
  ])('refuses to cancel a %s event', async (_status, data) => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, data);
    const response = await cancel(organizer, event, { reason: 'Other' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_NOT_CANCELLABLE');
    expect(await findEvent(event)).toEqual(event);
  });

  it('allows only the owner', async () => {
    const event = await createEvent(await createOrganizer());
    expect((await anonymous.post(`/events/${event.id}/cancel`)).status).toBe(401);
    for (const user of [await createOrganizer(), await createUser()]) {
      const response = await cancel(user, event);
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
    expect(await findEvent(event)).toEqual(event);
  });

  it('answers 404 for an unknown event', async () => {
    expect((await cancel(await createOrganizer(), { id: randomUUID() })).status).toBe(404);
  });
});

describe('DELETE /events/:id', () => {
  const remove = (user: { id: string }, { id }: { id: string }) => as(user).delete(`/events/${id}`);

  it('deletes an event with its cancelled registrations', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    await createRegistration(event, await createUser(), RegistrationStatus.CANCELLED);

    const response = await remove(organizer, event);
    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    expect((await as(organizer).get(`/events/${event.id}`)).status).toBe(404);
    expect(await findRegistrations(event)).toEqual([]);
  });

  it('refuses with active registrations, until the event is cancelled', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    await createRegistration(event, await createUser());

    const refused = await remove(organizer, event);
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('EVENT_HAS_ACTIVE_REGISTRATIONS');
    expect(refused.body.error.message).toContain('Cancel it instead');
    expect(await findRegistrations(event)).toHaveLength(1);

    await as(organizer).post(`/events/${event.id}/cancel`);
    expect((await remove(organizer, event)).status).toBe(204);
  });

  it('counts a registration that is being saved at the same moment', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    const response = await whileRegistering(event, async () => remove(organizer, event));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_ACTIVE_REGISTRATIONS');
    expect(await findRegistrations(event)).toMatchObject([{ status: 'ACTIVE' }]);
  });

  it('allows only the owner', async () => {
    const event = await createEvent(await createOrganizer());
    expect((await anonymous.delete(`/events/${event.id}`)).status).toBe(401);
    for (const user of [await createOrganizer(), await createUser()]) {
      const response = await remove(user, event);
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    }
    expect(await findEvent(event)).toEqual(event);
  });

  it('answers 404 for an unknown event', async () => {
    expect((await remove(await createOrganizer(), { id: randomUUID() })).status).toBe(404);
  });
});
