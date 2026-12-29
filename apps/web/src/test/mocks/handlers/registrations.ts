import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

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
  http.get(`${env.VITE_API_BASE_URL}/events/:eventId/registrations`, () =>
    HttpResponse.json({ data: [], meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 } }),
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
