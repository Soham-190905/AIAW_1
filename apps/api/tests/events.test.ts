import { randomUUID } from 'node:crypto';
import { RegistrationStatus } from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import type { Event } from '../src/generated/prisma/client';
import { prisma } from '../src/lib/prisma';
import { withTransaction } from '../src/lib/transaction';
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
