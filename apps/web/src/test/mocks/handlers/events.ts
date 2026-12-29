import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

const demoEvent = {
  id: 'event-demo-1',
  name: 'Community Tech Meetup',
  description: 'An evening to connect with local technology enthusiasts.',
  category: 'MEETUP',
  venue: 'City Conference Hall',
  startAt: '2027-01-15T17:00:00.000Z',
  endAt: '2027-01-15T20:00:00.000Z',
  status: 'UPCOMING',
  capacity: 80,
  activeRegistrations: 24,
  availableSeats: 56,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'demo-organizer', name: 'Taylor Organizer' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};
const events = [demoEvent];

export const eventHandlers = [
  http.get(`${env.VITE_API_BASE_URL}/events`, ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('pageSize') || 12);
    return HttpResponse.json({
      data: events,
      meta: { page, pageSize, total: events.length, totalPages: 1 },
    });
  }),
  http.get(`${env.VITE_API_BASE_URL}/events/:eventId`, ({ params }) => {
    const event = events.find((item) => item.id === params.eventId);
    return event
      ? HttpResponse.json({ data: { ...event, myRegistration: null } })
      : HttpResponse.json(
          {
            error: {
              code: 'NOT_FOUND',
              message: 'This item does not exist.',
              details: [],
              requestId: 'mock-request',
            },
          },
          { status: 404 },
        );
  }),
  http.get(`${env.VITE_API_BASE_URL}/dashboard`, () =>
    HttpResponse.json({
      data: {
        stats: {
          totalEvents: events.length,
          upcoming: events.length,
          ongoing: 0,
          completed: 0,
          cancelled: 0,
          totalRegistrations: 24,
        },
        registrationsPerEvent: [
          { eventId: demoEvent.id, name: demoEvent.name, active: 24, capacity: 80 },
        ],
        upcomingEvents: events,
      },
    }),
  ),
];
