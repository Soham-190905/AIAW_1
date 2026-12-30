import { randomUUID } from 'node:crypto';
import { RegistrationStatus } from '@event-portal/shared';
import { describe, expect, it } from 'vitest';
import type { Event } from '../src/generated/prisma/client';
import { prisma } from '../src/lib/prisma';
import {
  createEvent,
  createOrganizer,
  createRegistration,
  createUser,
  daysFromNow,
} from './helpers/data';
import { anonymous, as } from './helpers/request';

const names = (response: { body: { data: { fullName: string }[] } }) =>
  response.body.data.map(({ fullName }) => fullName);

const listPath = (event: { id: string }, query = '') => `/events/${event.id}/registrations${query}`;
const registrationPath = (event: { id: string }) => `/events/${event.id}/registrations`;

const registrationInput = {
  fullName: 'Asha Rao',
  phone: '+491234567890',
  organization: 'Example University',
  designation: 'Student',
  consentAccepted: true,
};

async function createOwnEvent() {
  const organizer = await createOrganizer();
  return { event: await createEvent(organizer), owner: as(organizer) };
}

/** Registers people one day after another, the first one longest ago. */
async function registerAll(
  event: Event,
  people: { name: string; email?: string; status?: RegistrationStatus }[],
) {
  for (const [index, { status, ...user }] of people.entries()) {
    const { id } = await createRegistration(event, await createUser(user), status);
    await prisma.registration.update({
      where: { id },
      data: { registeredAt: daysFromNow(index - people.length) },
    });
  }
}

describe('POST /events/:id/registrations', () => {
  it('requires an authenticated participant', async () => {
    const { event } = await createOwnEvent();

    expect((await anonymous.post(registrationPath(event)).send(registrationInput)).status).toBe(
      401,
    );
    expect(
      (
        await as(await createOrganizer())
          .post(registrationPath(event))
          .send(registrationInput)
      ).status,
    ).toBe(403);
  });

  it('creates a trimmed registration for the current participant and updates the count', async () => {
    const { event } = await createOwnEvent();
    const participant = await createUser({ name: 'Asha Rao', email: 'asha@demo.test' });
    const response = await as(participant)
      .post(registrationPath(event))
      .send({
        ...registrationInput,
        fullName: '  Asha Rao  ',
        phone: ' +491234567890 ',
        organization: ' Example University ',
        designation: ' Student ',
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      eventId: event.id,
      fullName: 'Asha Rao',
      email: participant.email,
      phone: '+491234567890',
      organization: 'Example University',
      designation: 'Student',
      status: RegistrationStatus.ACTIVE,
      cancelledAt: null,
    });
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 1,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(1);
  });

  it('rejects invalid input without changing the event count', async () => {
    const { event } = await createOwnEvent();
    const participant = await createUser();
    const response = await as(participant)
      .post(registrationPath(event))
      .send({ ...registrationInput, phone: '123' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toContainEqual(expect.objectContaining({ field: 'phone' }));
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 0,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(0);
  });

  it('rejects an active duplicate without changing the event count', async () => {
    const { event } = await createOwnEvent();
    const participant = await createUser();
    await createRegistration(event, participant);

    const response = await as(participant).post(registrationPath(event)).send(registrationInput);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_REGISTRATION');
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 1,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(1);
  });

  it('reactivates a cancelled registration in place when a seat is available', async () => {
    const { event } = await createOwnEvent();
    const participant = await createUser();
    const previous = await createRegistration(event, participant, RegistrationStatus.CANCELLED);
    const response = await as(participant)
      .post(registrationPath(event))
      .send({ ...registrationInput, fullName: 'Updated Name' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: previous.id,
      eventId: event.id,
      fullName: 'Updated Name',
      status: RegistrationStatus.ACTIVE,
      cancelledAt: null,
    });
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 1,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(1);
  });

  it('rejects a full event without changing its count', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, { capacity: 1 });
    await createRegistration(event, await createUser());
    const participant = await createUser();

    const response = await as(participant).post(registrationPath(event)).send(registrationInput);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_FULL');
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 1,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(1);
  });

  it('rejects ongoing, completed and cancelled events', async () => {
    const organizer = await createOrganizer();
    const events = [
      await createEvent(organizer, {
        startAt: daysFromNow(-1),
        endAt: daysFromNow(1),
      }),
      await createEvent(organizer, {
        startAt: daysFromNow(-2),
        endAt: daysFromNow(-1),
      }),
      await createEvent(organizer, { cancelledAt: new Date() }),
    ];

    for (const event of events) {
      const response = await as(await createUser())
        .post(registrationPath(event))
        .send(registrationInput);
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_NOT_OPEN');
    }

    expect(await prisma.registration.count()).toBe(0);
  });

  it('returns not found for a missing event', async () => {
    const response = await as(await createUser())
      .post(registrationPath({ id: randomUUID() }))
      .send(registrationInput);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('accepts only one request for the final seat', { timeout: 30_000 }, async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, { capacity: 1 });
    const participants = await Promise.all(Array.from({ length: 5 }, () => createUser()));

    const responses = await Promise.all(
      participants.map((participant) =>
        as(participant).post(registrationPath(event)).send(registrationInput),
      ),
    );

    expect(responses.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(responses.filter(({ body }) => body.error?.code === 'EVENT_FULL')).toHaveLength(4);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      activeCount: 1,
    });
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(1);
  });
});

describe('GET /events/:id/registrations', () => {
  it('needs a login', async () => {
    const { event } = await createOwnEvent();
    expect((await anonymous.get(listPath(event))).status).toBe(401);
  });

  it.each([
    ['a participant', createUser],
    ['another organizer', createOrganizer],
  ])('refuses %s', async (_who, create) => {
    const { event } = await createOwnEvent();
    const response = await as(await create()).get(listPath(event));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it.each([randomUUID(), 'abc'])('answers 404 for the unknown event %s', async (id) => {
    const response = await as(await createOrganizer()).get(listPath({ id }));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('answers with an empty list when nobody registered', async () => {
    const { event, owner } = await createOwnEvent();
    const response = await owner.get(listPath(event));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: [],
      meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
    });
  });

  it.each([RegistrationStatus.ACTIVE, RegistrationStatus.CANCELLED])(
    'answers with exactly the fields of the API contract when %s',
    async (status) => {
      const { event, owner } = await createOwnEvent();
      const user = await createUser({ name: 'Asha Rao', email: 'asha@demo.test' });
      const registration = await createRegistration(event, user, status);
      const response = await owner.get(listPath(event));
      expect(response.body.data).toEqual([
        {
          id: registration.id,
          eventId: event.id,
          fullName: 'Asha Rao',
          email: 'asha@demo.test',
          phone: '+491234567890',
          organization: 'Test Organization',
          designation: 'Tester',
          status,
          registeredAt: registration.registeredAt.toISOString(),
          cancelledAt: registration.cancelledAt?.toISOString() ?? null,
        },
      ]);
    },
  );

  it('lists only participants of the selected event', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    await registerAll(event, [{ name: 'Mine' }]);
    await registerAll(await createEvent(organizer), [{ name: 'Other event' }]);
    // A search must not reach other events either.
    for (const query of ['', '?search=e']) {
      const response = await as(organizer).get(listPath(event, query));
      expect(names(response)).toEqual(['Mine']);
      expect(response.body.meta.total).toBe(1);
    }
  });

  it('sorts by date or name, in both directions, earliest first by default', async () => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [{ name: 'Chris' }, { name: 'Asha' }, { name: 'Bela' }]);
    const sorted = async (query: string) => names(await owner.get(listPath(event, query)));

    expect(await sorted('')).toEqual(['Chris', 'Asha', 'Bela']);
    expect(await sorted('?order=desc')).toEqual(['Bela', 'Asha', 'Chris']);
    expect(await sorted('?sortBy=fullName')).toEqual(['Asha', 'Bela', 'Chris']);
    expect(await sorted('?sortBy=fullName&order=desc')).toEqual(['Chris', 'Bela', 'Asha']);
  });

  it('shows participants with the same name on one page only', async () => {
    const { event, owner } = await createOwnEvent();
    await registerAll(
      event,
      Array.from({ length: 4 }, () => ({ name: 'Same Name' })),
    );
    const ids = [];
    for (const page of [1, 2]) {
      const query = `?sortBy=fullName&pageSize=2&page=${page}`;
      const response = await owner.get(listPath(event, query));
      ids.push(...response.body.data.map(({ id }: { id: string }) => id));
    }
    expect(new Set(ids).size).toBe(4);
    expect(ids).toEqual([...ids].sort());
  });

  it('answers with an empty list after the last page', async () => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [{ name: 'Asha' }]);
    const response = await owner.get(listPath(event, '?page=2'));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta).toEqual({ page: 2, pageSize: 12, total: 1, totalPages: 1 });
  });

  it.each(['?search=', '?search=%20'])('shows everyone for the empty search %s', async (query) => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [{ name: 'Asha' }, { name: 'Bela' }]);
    expect(names(await owner.get(listPath(event, query)))).toEqual(['Asha', 'Bela']);
  });

  it('accepts the longest search, even if it has only wildcards', async () => {
    const { event, owner } = await createOwnEvent();
    const response = await owner.get(listPath(event, `?search=${'_'.repeat(255)}`));
    expect(response.status).toBe(200);
  });

  it.each([
    ['part of a name, in any case', 'ASHA', ['Asha Rao']],
    ['part of an email', 'bela@', ['Bela Das']],
    ['a percent sign', '%', ['100% Real']],
    ['an underscore', '_', ['Under_score']],
    ['a bracket', '[', ['Bracket [A]']],
    ['something nobody has', 'zoya', []],
  ])('searches for %s', async (_what, search, expected) => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [
      { name: 'Asha Rao', email: 'one@demo.test' },
      { name: 'Bela Das', email: 'bela@demo.test' },
      { name: '100% Real', email: 'two@demo.test' },
      { name: 'Under_score', email: 'three@demo.test' },
      { name: 'Bracket [A]', email: 'four@demo.test' },
    ]);
    const query = `?search=${encodeURIComponent(search)}`;
    expect(names(await owner.get(listPath(event, query)))).toEqual(expected);
  });

  it('combines search, status, sorting and paging', async () => {
    const { event, owner } = await createOwnEvent();
    const { CANCELLED } = RegistrationStatus;
    await registerAll(event, [
      { name: 'Rao Chris' },
      { name: 'Rao Asha' },
      { name: 'Rao Dev', status: CANCELLED },
      { name: 'Rao Bela' },
      { name: 'Someone Else', email: 'else@demo.test' },
    ]);
    const query = '?search=rao&status=ACTIVE&sortBy=fullName&order=desc&pageSize=2';

    const first = await owner.get(listPath(event, query));
    expect(names(first)).toEqual(['Rao Chris', 'Rao Bela']);
    expect(first.body.meta).toEqual({ page: 1, pageSize: 2, total: 3, totalPages: 2 });
    expect(names(await owner.get(listPath(event, `${query}&page=2`)))).toEqual(['Rao Asha']);
    expect(names(await owner.get(listPath(event, '?status=CANCELLED')))).toEqual(['Rao Dev']);
  });

  it.each([
    'page=0',
    'pageSize=101',
    'status=PENDING',
    'sortBy=email',
    'order=up',
    'search=a&search=b',
    `search=${'a'.repeat(256)}`,
  ])('refuses %s', async (query) => {
    const { event, owner } = await createOwnEvent();
    const response = await owner.get(listPath(event, `?${query}`));
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].field).toBe(query.split('=')[0]);
  });
});

describe('GET /events/:id/registrations/export', () => {
  const HEADER =
    'Registration ID,Full Name,Email,Phone,Organization,Designation,Status,Registered At,Cancelled At';
  const exportPath = (event: { id: string }, query = '') => listPath(event, `/export${query}`);
  /** Only for names without commas, quotes or line breaks. */
  const exportedNames = ({ text }: { text: string }) =>
    text
      .trimEnd()
      .split('\r\n')
      .slice(1)
      .map((line) => line.split(',')[1]);

  it('needs a login', async () => {
    const { event } = await createOwnEvent();
    expect((await anonymous.get(exportPath(event))).status).toBe(401);
  });

  it.each([
    ['a participant', createUser],
    ['another organizer', createOrganizer],
  ])('refuses %s', async (_who, create) => {
    const { event } = await createOwnEvent();
    const response = await as(await create()).get(exportPath(event));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('answers 404 for an unknown event', async () => {
    const response = await as(await createOrganizer()).get(exportPath({ id: randomUUID() }));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('answers with a CSV file that has the columns of the API contract', async () => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [
      { name: 'Zoë Rao', email: 'zoe@demo.test' },
      { name: 'Bela Das', email: 'bela@demo.test', status: RegistrationStatus.CANCELLED },
    ]);
    const [zoe, bela] = (await owner.get(listPath(event))).body.data;

    const response = await owner.get(exportPath(event));
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toBe('attachment; filename=registrations.csv');
    const same = "'+491234567890,Test Organization,Tester";
    expect(response.text).toBe(
      [
        `\uFEFF${HEADER}`,
        `${zoe.id},Zoë Rao,zoe@demo.test,${same},ACTIVE,${zoe.registeredAt},`,
        `${bela.id},Bela Das,bela@demo.test,${same},CANCELLED,${bela.registeredAt},${bela.cancelledAt}`,
        '',
      ].join('\r\n'),
    );
  });

  it('has only the header when nobody matches', async () => {
    const { event, owner } = await createOwnEvent();
    expect((await owner.get(exportPath(event))).text).toBe(`\uFEFF${HEADER}\r\n`);
  });

  it('contains the rows of every page, even if a page is asked for', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, { capacity: 15 });
    const people = Array.from({ length: 15 }, (_, index) => ({ name: `Person ${index + 1}` }));
    await registerAll(event, people);
    for (const query of ['', '?page=2&pageSize=5']) {
      const response = await as(organizer).get(exportPath(event, query));
      expect(exportedNames(response)).toEqual(people.map(({ name }) => name));
    }
  });

  it('has the same rows in the same order as the list', async () => {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer);
    await registerAll(event, [
      { name: 'Rao Asha' },
      { name: 'Rao Chris' },
      { name: 'Rao Dev', status: RegistrationStatus.CANCELLED },
      { name: 'Someone Else', email: 'else@demo.test' },
    ]);
    await registerAll(await createEvent(organizer), [{ name: 'Rao Other Event' }]);

    const query = '?search=rao&status=ACTIVE&sortBy=fullName&order=desc';
    const exported = exportedNames(await as(organizer).get(exportPath(event, query)));
    expect(exported).toEqual(['Rao Chris', 'Rao Asha']);
    expect(exported).toEqual(names(await as(organizer).get(listPath(event, query))));
  });

  it.each([
    ['a comma', 'Rao, Asha', '"Rao, Asha"'],
    ['quotes', 'Asha "Ash" Rao', '"Asha ""Ash"" Rao"'],
    ['a line break', 'Asha\nRao', '"Asha\nRao"'],
    ['a leading =', '=1+1', "'=1+1"],
    ['a leading +', '+1', "'+1"],
    ['a leading -', '-1', "'-1"],
    ['a leading @', '@SUM(A1)', "'@SUM(A1)"],
    ['a formula with commas and quotes', '=IF(1,"a","b")', `"'=IF(1,""a"",""b"")"`],
    ['a harmless = inside', 'a=b', 'a=b'],
  ])('exports a name with %s safely', async (_what, name, expected) => {
    const { event, owner } = await createOwnEvent();
    await registerAll(event, [{ name, email: 'asha@demo.test' }]);
    const response = await owner.get(exportPath(event));
    expect(response.text).toContain(`,${expected},asha@demo.test,`);
  });

  it('refuses a wrong filter', async () => {
    const { event, owner } = await createOwnEvent();
    const response = await owner.get(exportPath(event, '?status=PENDING'));
    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('status');
  });
});

describe('POST /registrations/:id/cancel', () => {
  const cancelPath = ({ id }: { id: string }) => `/registrations/${id}/cancel`;

  async function createOwnRegistration(
    eventData: Parameters<typeof createEvent>[1] = {},
    status?: RegistrationStatus,
  ) {
    const organizer = await createOrganizer();
    const event = await createEvent(organizer, eventData);
    const registration = await createRegistration(event, await createUser(), status);
    return { event, registration, owner: as(organizer) };
  }

  const activeCount = async ({ id }: Event) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).activeCount;
  const statusOf = async ({ id }: { id: string }) =>
    (await prisma.registration.findUniqueOrThrow({ where: { id } })).status;

  it('needs a login', async () => {
    const { registration } = await createOwnRegistration();
    expect((await anonymous.post(cancelPath(registration))).status).toBe(401);
  });

  it.each([
    ['a participant', createUser],
    ['another organizer', createOrganizer],
  ])('refuses %s and changes nothing', async (_who, create) => {
    const { event, registration } = await createOwnRegistration();
    const response = await as(await create()).post(cancelPath(registration));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(await statusOf(registration)).toBe('ACTIVE');
    expect(await activeCount(event)).toBe(1);
  });

  it.each([randomUUID(), 'abc'])('answers 404 for the unknown registration %s', async (id) => {
    const response = await as(await createOrganizer()).post(cancelPath({ id }));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('cancels only this registration and frees its seat', async () => {
    const { event, registration, owner } = await createOwnRegistration({ capacity: 2 });
    const other = await createRegistration(event, await createUser());
    expect((await owner.get(`/events/${event.id}`)).body.data.isFull).toBe(true);

    const response = await owner.post(cancelPath(registration));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      id: registration.id,
      eventId: event.id,
      fullName: registration.fullName,
      email: registration.email,
      phone: registration.phone,
      organization: registration.organization,
      designation: registration.designation,
      status: 'CANCELLED',
      registeredAt: registration.registeredAt.toISOString(),
      cancelledAt: expect.stringMatching(/^\d{4}-.*Z$/),
    });

    expect((await owner.get(`/events/${event.id}`)).body.data).toMatchObject({
      activeRegistrations: 1,
      availableSeats: 1,
      isFull: false,
    });
    expect(await statusOf(other)).toBe('ACTIVE');
  });

  it('is possible while the event is ongoing', async () => {
    const { event, registration, owner } = await createOwnRegistration({
      startAt: daysFromNow(-1),
      endAt: daysFromNow(1),
    });
    expect((await owner.post(cancelPath(registration))).status).toBe(200);
    expect(await activeCount(event)).toBe(0);
  });

  it('is refused when the event is completed', async () => {
    const { event, registration, owner } = await createOwnRegistration({
      startAt: daysFromNow(-2),
      endAt: daysFromNow(-1),
    });
    const response = await owner.post(cancelPath(registration));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('REGISTRATION_NOT_CANCELLABLE');
    expect(await statusOf(registration)).toBe('ACTIVE');
    expect(await activeCount(event)).toBe(1);
  });

  it('is refused when the registration is already cancelled', async () => {
    const { event, registration, owner } = await createOwnRegistration(
      {},
      RegistrationStatus.CANCELLED,
    );
    await createRegistration(event, await createUser());
    const response = await owner.post(cancelPath(registration));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('REGISTRATION_NOT_CANCELLABLE');
    expect(await activeCount(event)).toBe(1);
  });

  it('is refused when the event was cancelled, which cancels its registrations too', async () => {
    const { event, registration, owner } = await createOwnRegistration(
      { cancelledAt: new Date() },
      RegistrationStatus.CANCELLED,
    );
    const response = await owner.post(cancelPath(registration));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('REGISTRATION_NOT_CANCELLABLE');
    expect(await activeCount(event)).toBe(0);
  });

  it('frees the seat only once when cancelled several times at once', async () => {
    const { event, registration, owner } = await createOwnRegistration();
    await createRegistration(event, await createUser());
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => owner.post(cancelPath(registration))),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await activeCount(event)).toBe(1);
  });

  it('frees every seat when several people are cancelled at once', async () => {
    const { event, registration, owner } = await createOwnRegistration();
    const others = [
      await createRegistration(event, await createUser()),
      await createRegistration(event, await createUser()),
    ];
    const responses = await Promise.all(
      [registration, ...others].map((item) => owner.post(cancelPath(item))),
    );
    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await activeCount(event)).toBe(0);
  });
});
