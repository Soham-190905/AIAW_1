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
