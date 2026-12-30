import {
  Role,
  type EventDetailsDto,
  type EventDto,
  type PageMeta,
  type UserDto,
} from '@event-portal/shared';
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

function open(path: string, role: Role = Role.PARTICIPANT) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  server.use(
    http.get(url('/auth/me'), () => HttpResponse.json({ data: { ...participant, role } })),
  );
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

function answerDetails(changes: Partial<EventDetailsDto> = {}) {
  server.use(
    http.get(url('/events/e1'), () =>
      HttpResponse.json({ data: { ...event, myRegistration: null, ...changes } }),
    ),
  );
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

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

  it('opens the details page of an event', async () => {
    answerList([event]);
    answerDetails();
    open('/events');
    await userEvent.click(await screen.findByRole('link', { name: 'Photo Walk' }));
    expect(await heading('Photo Walk')).toBeInTheDocument();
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
    expect(await screen.findByText('No events found')).toBeInTheDocument();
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

describe('event details', () => {
  it('shows the event', async () => {
    answerDetails();
    open('/events/e1');
    expect(await heading('Photo Walk')).toBeInTheDocument();
    for (const text of [
      'A walk through the old town.',
      'Fri 15 Jan 2027, 17:00 to 20:00',
      'Main Gate',
      'Meetup',
      'Meera Nair',
      'Upcoming',
      '56 of 80 seats left',
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('leads to the registration form', async () => {
    answerDetails();
    open('/events/e1');
    await userEvent.click(await screen.findByRole('link', { name: 'Register' }));
    expect(await heading('Event registration')).toBeInTheDocument();
  });

  it('lets a participant register again after the organizer cancelled', async () => {
    answerDetails({ myRegistration: { id: 'r1', status: 'CANCELLED' } });
    open('/events/e1');
    expect(await screen.findByRole('link', { name: 'Register' })).toBeInTheDocument();
    expect(screen.getByText(/You can register again/)).toBeInTheDocument();
  });

  const full = { isFull: true, availableSeats: 0 };
  const registered: Partial<EventDetailsDto> = { myRegistration: { id: 'r1', status: 'ACTIVE' } };

  it.each<[string, Partial<EventDetailsDto>, string]>([
    ['is cancelled', { status: 'CANCELLED' }, 'This event was cancelled.'],
    ['has ended', { status: 'COMPLETED' }, 'This event has ended.'],
    ['has started', { status: 'ONGOING' }, 'This event has already started.'],
    ['is already booked', registered, 'You are already registered for this event.'],
    ['is full', full, 'This event has no seats left.'],
    [
      'is full and booked',
      { ...full, ...registered },
      'You are already registered for this event.',
    ],
    ['is full and has ended', { ...full, status: 'COMPLETED' }, 'This event has ended.'],
  ])('disables Register with a reason when the event %s', async (_case, changes, reason) => {
    answerDetails(changes);
    open('/events/e1');
    const button = await screen.findByRole('button', { name: 'Register' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(reason);
  });

  it('shows why an event was cancelled', async () => {
    answerDetails({ status: 'CANCELLED', cancellationReason: 'The hall is closed.' });
    open('/events/e1');
    expect(await screen.findByText('The hall is closed.')).toBeInTheDocument();
  });

  it('shows no Register button to an organizer', async () => {
    answerDetails({ myRegistration: undefined });
    open('/events/e1', Role.ORGANIZER);
    expect(await screen.findByText('56 of 80 seats left')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
  });

  it('shows that it is loading', async () => {
    server.use(http.get(url('/events/e1'), () => delay('infinite')));
    open('/events/e1');
    expect(await screen.findByRole('status', { name: 'Loading event' })).toBeInTheDocument();
  });

  it('says so when the event does not exist, without Retry', async () => {
    open('/events/missing');
    expect(await heading('Event not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All events' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  it('shows an error, and Retry loads the event', async () => {
    server.use(http.get(url('/events/e1'), () => HttpResponse.error()));
    open('/events/e1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
    answerDetails();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await heading('Photo Walk')).toBeInTheDocument();
  });
});
