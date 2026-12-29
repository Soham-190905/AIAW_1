import { Role, type EventDto, type PageMeta, type UserDto } from '@event-portal/shared';
import { configure, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../app/router';
import { env } from '../../config/env';
import { apiClient, AUTH_TOKEN_KEY } from '../../shared/api';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';
import { eventDates } from './eventText';

// The first page of a run can take more than the usual second on a busy laptop.
configure({ asyncUtilTimeout: 4000 });

const url = (path: string) => env.VITE_API_BASE_URL + path;
/** Local time, so the tests pass in every time zone. */
const local = (day: number, hour: number) => new Date(2027, 0, day, hour).toISOString();

const participant: UserDto = {
  id: '1',
  name: 'Asha Rao',
  email: 'asha@demo.test',
  role: Role.PARTICIPANT,
  phone: null,
  organization: null,
  designation: null,
};

const event: EventDto = {
  id: 'e1',
  name: 'Photo Walk',
  description: 'A walk through the old town.',
  category: 'MEETUP',
  venue: 'Main Gate',
  startAt: local(15, 17),
  endAt: local(15, 20),
  status: 'UPCOMING',
  capacity: 80,
  activeRegistrations: 24,
  availableSeats: 56,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'o1', name: 'Meera Nair' },
  createdAt: local(1, 10),
  updatedAt: local(1, 10),
};

function open(path: string) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  server.use(http.get(url('/auth/me'), () => HttpResponse.json({ data: participant })));
  return renderWithProviders(<AppRoutes />, { initialEntries: [path] });
}

function answerList(events: EventDto[], meta: Partial<PageMeta> = {}) {
  server.use(
    http.get(url('/events'), () =>
      HttpResponse.json({
        data: events,
        meta: { page: 1, pageSize: 12, total: events.length, totalPages: 1, ...meta },
      }),
    ),
  );
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('event dates', () => {
  it('names the day once for an event on one day', () => {
    expect(eventDates(event)).toBe('Fri 15 Jan 2027, 17:00 to 20:00');
  });

  it('names both days for a longer event', () => {
    expect(eventDates({ startAt: local(15, 9), endAt: local(16, 16) })).toBe(
      'Fri 15 Jan 2027, 09:00 to Sat 16 Jan 2027, 16:00',
    );
  });
});

describe('event list', () => {
  it('shows everything about an event on its card', async () => {
    answerList([event]);
    open('/events');
    const card = within(await screen.findByRole('listitem'));
    for (const text of [
      'Photo Walk',
      'Meetup',
      'Main Gate',
      'Fri 15 Jan 2027, 17:00 to 20:00',
      'Upcoming',
      '56 of 80 seats left',
    ]) {
      expect(card.getByText(text)).toBeInTheDocument();
    }
  });

  /** Two pages with one event each, named after their page. */
  function answerTwoPages() {
    server.use(
      http.get(url('/events'), ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));
        return HttpResponse.json({
          data: page <= 2 ? [{ ...event, name: `Event on page ${page}` }] : [],
          meta: { page, pageSize: 12, total: 13, totalPages: 2 },
        });
      }),
    );
  }

  it('opens the next page', async () => {
    answerTwoPages();
    open('/events');
    expect(await screen.findByText('Event on page 1')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
    expect(await screen.findByText('Event on page 2')).toBeInTheDocument();
  });

  it.each([
    ['?page=2', 'Event on page 2'],
    ['?page=abc', 'Event on page 1'],
    ['?page=0', 'Event on page 1'],
  ])('reads the page from the URL: %s', async (search, name) => {
    answerTwoPages();
    open(`/events${search}`);
    expect(await screen.findByText(name)).toBeInTheDocument();
  });

  it('leads back from a page that does not exist', async () => {
    answerTwoPages();
    open('/events?page=9');
    await userEvent.click(await screen.findByRole('button', { name: 'Go to the first page' }));
    expect(await screen.findByText('Event on page 1')).toBeInTheDocument();
  });

  it('shows that it is loading', async () => {
    server.use(http.get(url('/events'), () => delay('infinite')));
    open('/events');
    expect(await screen.findByRole('status', { name: 'Loading events' })).toBeInTheDocument();
  });

  it('says so when there are no events', async () => {
    answerList([], { totalPages: 0 });
    open('/events');
    expect(await screen.findByText('No events yet')).toBeInTheDocument();
  });

  it('shows an error, and Retry loads the events', async () => {
    server.use(http.get(url('/events'), () => HttpResponse.error()));
    open('/events');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
    answerList([event]);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Photo Walk')).toBeInTheDocument();
  });
});
