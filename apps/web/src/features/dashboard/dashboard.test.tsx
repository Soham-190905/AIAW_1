import { Role, type DashboardDto, type EventDto, type UserDto } from '@event-portal/shared';
import { configure, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../app/router';
import { env } from '../../config/env';
import { apiClient, AUTH_TOKEN_KEY, queryKeys } from '../../shared/api';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';

// The first page of a run can take more than the usual second on a busy laptop.
configure({ asyncUtilTimeout: 4000 });

const url = (path: string) => env.VITE_API_BASE_URL + path;
/** Local time, so the tests pass in every time zone. */
const local = (day: number, hour: number) => new Date(2027, 0, day, hour).toISOString();

const organizer: UserDto = {
  id: 'o1',
  name: 'Meera Nair',
  email: 'meera@demo.test',
  role: Role.ORGANIZER,
  phone: null,
  organization: null,
  designation: null,
};

const photoWalk: EventDto = {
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
const chessOpen: EventDto = { ...photoWalk, id: 'e2', name: 'Chess Open', startAt: local(15, 18) };

const dashboard: DashboardDto = {
  stats: {
    totalEvents: 14,
    upcoming: 2,
    ongoing: 3,
    completed: 4,
    cancelled: 5,
    totalRegistrations: 61,
  },
  registrationsPerEvent: [
    { eventId: 'e0', name: 'Old Meetup', active: 37, capacity: 40 },
    { eventId: 'e1', name: 'Photo Walk', active: 24, capacity: 80 },
  ],
  upcomingEvents: [photoWalk, chessOpen],
};
const noEvents: DashboardDto = {
  stats: {
    totalEvents: 0,
    upcoming: 0,
    ongoing: 0,
    completed: 0,
    cancelled: 0,
    totalRegistrations: 0,
  },
  registrationsPerEvent: [],
  upcomingEvents: [],
};

function answer(changes: Partial<DashboardDto> = {}) {
  server.use(
    http.get(url('/dashboard'), () => HttpResponse.json({ data: { ...dashboard, ...changes } })),
  );
}

function open() {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  server.use(http.get(url('/auth/me'), () => HttpResponse.json({ data: organizer })));
  return renderWithProviders(<AppRoutes />, { initialEntries: ['/dashboard'] });
}

/** The number below this label. */
const findNumber = async (label: string) =>
  (await screen.findByText(label, { selector: 'dt' })).nextElementSibling;

const findSection = async (name: string) => within(await screen.findByRole('region', { name }));

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('dashboard', () => {
  it.each([
    ['Total events', '14'],
    ['Upcoming', '2'],
    ['Ongoing', '3'],
    ['Completed', '4'],
    ['Cancelled', '5'],
    ['Active registrations', '61'],
  ])('shows the number for "%s"', async (label, value) => {
    answer();
    open();
    expect(await findNumber(label)).toHaveTextContent(value);
  });

  it('shows the next events in the order of the API', async () => {
    answer();
    open();
    const items = (await findSection('Next events')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Photo Walk');
    expect(items[0]).toHaveTextContent('Fri 15 Jan 2027, 17:00 to 20:00');
    expect(items[0]).toHaveTextContent('Main Gate');
    expect(items[0]).toHaveTextContent('56 of 80 seats left');
    expect(items[1]).toHaveTextContent('Chess Open');
  });

  it('opens the details page of an event', async () => {
    answer();
    server.use(http.get(url('/events/e1'), () => HttpResponse.json({ data: photoWalk })));
    open();
    await userEvent.click(
      (await findSection('Next events')).getByRole('link', { name: 'Photo Walk' }),
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Photo Walk' })).toBeVisible();
  });

  it('says so when no event is upcoming, and still shows the chart', async () => {
    answer({ upcomingEvents: [] });
    open();
    expect((await findSection('Next events')).getByText('No upcoming events.')).toBeVisible();
    expect(await findSection('Registrations and capacity')).toBeDefined();
  });

  it('shows how full every event is', async () => {
    answer({
      registrationsPerEvent: [
        { eventId: 'e0', name: 'Old Meetup', active: 40, capacity: 40 },
        { eventId: 'e1', name: 'Photo Walk', active: 24, capacity: 80 },
        { eventId: 'e2', name: 'Chess Open', active: 0, capacity: 100000 },
      ],
    });
    open();
    const chart = await findSection('Registrations and capacity');
    expect(chart.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Old Meetup40 of 40 registered',
      'Photo Walk24 of 80 registered',
      'Chess Open0 of 100000 registered',
    ]);
    const bars = chart.getAllByRole('progressbar', { hidden: true });
    expect(bars.map((bar) => bar.getAttribute('aria-valuenow'))).toEqual(['100', '30', '0']);
  });

  it('shows two events with the same name separately', async () => {
    answer({
      registrationsPerEvent: [
        { eventId: 'e1', name: 'Meetup', active: 1, capacity: 10 },
        { eventId: 'e2', name: 'Meetup', active: 2, capacity: 20 },
      ],
    });
    open();
    const chart = await findSection('Registrations and capacity');
    expect(chart.getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows new numbers after a change', async () => {
    answer();
    const { queryClient } = open();
    expect(await findNumber('Active registrations')).toHaveTextContent('61');
    answer({ stats: { ...dashboard.stats, totalRegistrations: 60 } });
    // What cancelling a registration or an event does.
    await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all() });
    expect(await findNumber('Active registrations')).toHaveTextContent('60');
  });

  it('shows that it is loading', async () => {
    server.use(http.get(url('/dashboard'), () => delay('infinite')));
    open();
    expect(await screen.findByRole('status', { name: 'Loading dashboard' })).toBeInTheDocument();
  });

  it('says so when the organizer has no events', async () => {
    answer(noEvents);
    open();
    expect(await screen.findByRole('heading', { name: 'No events yet' })).toBeVisible();
    expect(screen.queryByText('Total events')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create event' })).toHaveAttribute(
      'href',
      '/organizer/events/new',
    );
  });

  it('shows an error, and Retry loads the dashboard', async () => {
    server.use(http.get(url('/dashboard'), () => HttpResponse.error()));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server.');
    answer();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await findNumber('Total events')).toHaveTextContent('14');
  });
});
