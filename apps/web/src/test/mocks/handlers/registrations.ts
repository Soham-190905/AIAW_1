import {
  ERRORS,
  RegistrationStatus,
  registrationListQuerySchema,
  type ErrorCode,
  type RegistrationDto,
} from '@event-portal/shared';
import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

const FIRST_NAMES = ['Asha', 'Bela', 'Chris', 'Diya', 'Emma', 'Farhan', 'Isha', 'Kabir', 'Liam'];
const LAST_NAMES = ['Rao', 'Das', 'Nair'];

type Participant = Omit<RegistrationDto, 'eventId'>;

/** 24 active and 3 cancelled registrations, one per day. */
const participants = LAST_NAMES.flatMap((lastName) =>
  FIRST_NAMES.map((firstName) => ({ firstName, lastName })),
).map(({ firstName, lastName }, index): Participant => {
  const isCancelled = index % 9 === 4;
  return {
    id: `registration-${index + 1}`,
    fullName: `${firstName} ${lastName}`,
    email: `${firstName}.${lastName}@example.test`.toLowerCase(),
    phone: `+9198765432${index + 10}`,
    organization: 'Example University',
    designation: 'Student',
    status: isCancelled ? RegistrationStatus.CANCELLED : RegistrationStatus.ACTIVE,
    registeredAt: new Date(Date.UTC(2026, 11, index + 1, 9)).toISOString(),
    cancelledAt: isCancelled ? '2026-12-28T09:00:00.000Z' : null,
  };
});

/** Registrations that were cancelled since the start, with the time. */
const cancelled = new Map<string, string>();

/** Undoes every cancellation, so that tests don't influence each other. */
export const resetRegistrations = () => cancelled.clear();

function withCancellation(person: Participant): Participant {
  const cancelledAt = cancelled.get(person.id);
  return cancelledAt ? { ...person, status: RegistrationStatus.CANCELLED, cancelledAt } : person;
}

function refuse(code: ErrorCode) {
  const { status, message } = ERRORS[code];
  const error = { code, message, details: [], requestId: 'mock-request' };
  return HttpResponse.json({ error }, { status });
}

function findParticipants(url: URL) {
  const query = registrationListQuerySchema.parse(Object.fromEntries(url.searchParams));
  const { status, sortBy, order } = query;
  const search = query.search?.toLowerCase() ?? '';
  const direction = order === 'asc' ? 1 : -1;
  const matches = participants
    .map(withCancellation)
    .filter((person) => !status || person.status === status)
    .filter(({ fullName, email }) => `${fullName} ${email}`.toLowerCase().includes(search))
    .sort((a, b) => direction * a[sortBy].localeCompare(b[sortBy]));
  return { query, matches };
}

function listParticipants(url: URL, eventId: string) {
  const { query, matches } = findParticipants(url);
  const { page, pageSize } = query;
  return {
    data: matches
      .slice((page - 1) * pageSize, page * pageSize)
      .map((person) => ({ ...person, eventId })),
    meta: {
      page,
      pageSize,
      total: matches.length,
      totalPages: Math.ceil(matches.length / pageSize),
    },
  };
}

/** Like the API, but without special characters, which the names here don't have. */
function exportParticipants(url: URL): string {
  const rows = findParticipants(url).matches.map((person) =>
    [
      person.id,
      person.fullName,
      person.email,
      `'${person.phone}`,
      person.organization,
      person.designation,
      person.status,
      person.registeredAt,
      person.cancelledAt ?? '',
    ].join(','),
  );
  const header =
    'Registration ID,Full Name,Email,Phone,Organization,Designation,Status,Registered At,Cancelled At';
  return `\uFEFF${[header, ...rows].join('\r\n')}\r\n`;
}

export const registrationHandlers = [
  http.post(
    `${env.VITE_API_BASE_URL}/events/:eventId/registrations`,
    async ({ params, request }) => {
      const body = await request.json();
      const fullName =
        typeof body === 'object' &&
        body !== null &&
        'fullName' in body &&
        typeof body.fullName === 'string'
          ? body.fullName
          : 'Alex Morgan';

      return HttpResponse.json(
        {
          data: {
            id: 'registration-demo-1',
            eventId: String(params.eventId),
            fullName,
            email: 'participant@example.test',
            phone: '+12025550123',
            organization: 'Example University',
            designation: 'Student',
            status: 'ACTIVE',
            registeredAt: '2026-12-29T08:00:00.000Z',
            cancelledAt: null,
          },
        },
        { status: 201 },
      );
    },
  ),
  http.get(`${env.VITE_API_BASE_URL}/events/:eventId/registrations`, ({ params, request }) =>
    HttpResponse.json(listParticipants(new URL(request.url), String(params.eventId))),
  ),
  http.get(`${env.VITE_API_BASE_URL}/events/:eventId/registrations/export`, ({ request }) =>
    HttpResponse.text(exportParticipants(new URL(request.url)), {
      headers: { 'Content-Type': 'text/csv; charset=utf-8' },
    }),
  ),
  http.post(`${env.VITE_API_BASE_URL}/registrations/:registrationId/cancel`, ({ params }) => {
    const person = participants.find(({ id }) => id === params.registrationId);
    if (!person) return refuse('NOT_FOUND');
    if (withCancellation(person).status === RegistrationStatus.CANCELLED) {
      return refuse('REGISTRATION_NOT_CANCELLABLE');
    }
    cancelled.set(person.id, new Date().toISOString());
    return HttpResponse.json({ data: { ...withCancellation(person), eventId: 'event-demo-1' } });
  }),
];
