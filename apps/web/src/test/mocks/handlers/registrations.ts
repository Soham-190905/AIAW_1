import {
  RegistrationStatus,
  registrationListQuerySchema,
  type RegistrationDto,
} from '@event-portal/shared';
import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

const FIRST_NAMES = ['Asha', 'Bela', 'Chris', 'Diya', 'Emma', 'Farhan', 'Isha', 'Kabir', 'Liam'];
const LAST_NAMES = ['Rao', 'Das', 'Nair'];

/** 24 active and 3 cancelled registrations, one per day. */
const participants = LAST_NAMES.flatMap((lastName) =>
  FIRST_NAMES.map((firstName) => ({ firstName, lastName })),
).map(({ firstName, lastName }, index): Omit<RegistrationDto, 'eventId'> => {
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

function listParticipants(url: URL, eventId: string) {
  const query = registrationListQuerySchema.parse(Object.fromEntries(url.searchParams));
  const { page, pageSize, status, sortBy, order } = query;
  const search = query.search?.toLowerCase() ?? '';
  const direction = order === 'asc' ? 1 : -1;
  const matches = participants
    .filter((person) => !status || person.status === status)
    .filter(({ fullName, email }) => `${fullName} ${email}`.toLowerCase().includes(search))
    .sort((a, b) => direction * a[sortBy].localeCompare(b[sortBy]));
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
  http.post(`${env.VITE_API_BASE_URL}/registrations/:registrationId/cancel`, () =>
    HttpResponse.json({
      data: {
        id: 'registration-demo-1',
        status: 'CANCELLED',
        cancelledAt: '2026-12-29T08:00:00.000Z',
      },
    }),
  ),
];
