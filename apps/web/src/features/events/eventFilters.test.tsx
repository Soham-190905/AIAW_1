import { Role, type EventDto, type UserDto } from '@event-portal/shared';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useLocation } from 'react-router';
import { AppRoutes } from '../../app/router';
import { env } from '../../config/env';
import { apiClient, AUTH_TOKEN_KEY } from '../../shared/api';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';

// The first page of a run can take more than the usual second on a busy laptop.
configure({ asyncUtilTimeout: 4000 });

const url = (path: string) => env.VITE_API_BASE_URL + path;
const DEFAULT_QUERY = {
  page: '1',
  pageSize: '12',
  status: 'UPCOMING,ONGOING',
  sortBy: 'startAt',
  order: 'asc',
};

const user: UserDto = {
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
  startAt: '2027-01-15T17:00:00.000Z',
  endAt: '2027-01-15T20:00:00.000Z',
  status: 'UPCOMING',
  capacity: 80,
  activeRegistrations: 24,
  availableSeats: 56,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'o1', name: 'Meera Nair' },
  createdAt: '2027-01-01T10:00:00.000Z',
  updatedAt: '2027-01-01T10:00:00.000Z',
};

/** The query of every request for the list, in order. */
let requests: Record<string, string>[];
const lastRequest = () => requests.at(-1);

/** Finds nothing for the search "marathon", otherwise three pages. */
function answerList() {
  server.use(
    http.get(url('/auth/me'), () => HttpResponse.json({ data: user })),
    http.get(url('/events'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      requests.push(query);
      const total = query.search === 'marathon' ? 0 : 30;
      return HttpResponse.json({
        data: total === 0 ? [] : [event],
        meta: { page: Number(query.page), pageSize: 12, total, totalPages: Math.ceil(total / 12) },
      });
    }),
  );
}

function CurrentUrl() {
  const { search } = useLocation();
  return <output aria-label="URL">{search}</output>;
}
const urlParams = () =>
  Object.fromEntries(new URLSearchParams(screen.getByLabelText('URL').textContent ?? ''));

async function open(search = '') {
  renderWithProviders(
    <>
      <AppRoutes />
      <CurrentUrl />
    </>,
    { initialEntries: [`/events${search}`] },
  );
  await waitFor(() => expect(requests).not.toHaveLength(0));
}

const searchField = () => screen.getByLabelText('Search by name, venue or description');

/** Ticks or unticks options of a list with several choices. */
async function toggle(label: string, ...options: string[]) {
  await userEvent.click(screen.getByRole('combobox', { name: label }));
  const list = within(await screen.findByRole('listbox'));
  for (const name of options) await userEvent.click(list.getByRole('option', { name }));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
}

async function sortBy(option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Sort by' }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

/** Types a date such as "10 Mar 2027" into a date field. */
async function typeDate(label: string, day: string, month: string, year: string) {
  const field = within(screen.getByRole('group', { name: label }));
  await userEvent.click(field.getByRole('spinbutton', { name: 'Day' }));
  await userEvent.keyboard(day + month + year);
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  requests = [];
  answerList();
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('event filters', () => {
  it('starts with upcoming and ongoing events, earliest first', async () => {
    await open();
    expect(requests).toEqual([DEFAULT_QUERY]);
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent('Upcoming, Ongoing');
    expect(urlParams()).toEqual({});
  });

  it('sends one request after the typing stops', async () => {
    await open();
    await userEvent.type(searchField(), ' react ');
    expect(requests).toHaveLength(1);
    await waitFor(() => expect(lastRequest()).toEqual({ ...DEFAULT_QUERY, search: 'react' }));
    expect(requests).toHaveLength(2);
    expect(urlParams()).toEqual({ search: 'react' });
  });

  it('combines search, filters, sorting and pages, and keeps them in the URL', async () => {
    await open();
    await userEvent.type(searchField(), 'react');
    await toggle('Category', 'Workshop', 'Meetup');
    await toggle('Status', 'Ongoing');
    await sortBy('Capacity, largest first');
    await waitFor(() => expect(lastRequest()).toHaveProperty('search', 'react'));
    await userEvent.click(await screen.findByRole('button', { name: 'Go to page 2' }));

    const chosen = {
      search: 'react',
      category: 'WORKSHOP,MEETUP',
      status: 'UPCOMING',
      sortBy: 'capacity',
      order: 'desc',
      page: '2',
    };
    await waitFor(() => expect(lastRequest()).toEqual({ ...DEFAULT_QUERY, ...chosen }));
    expect(urlParams()).toEqual(chosen);
  });

  it('opens with the filters of the URL, for example after a refresh', async () => {
    await open('?search=react&category=SOCIAL&status=CANCELLED&sortBy=name&order=desc&page=2');
    expect(requests).toEqual([
      {
        ...DEFAULT_QUERY,
        search: 'react',
        category: 'SOCIAL',
        status: 'CANCELLED',
        sortBy: 'name',
        order: 'desc',
        page: '2',
      },
    ]);
    expect(searchField()).toHaveValue('react');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Social');
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent('Cancelled');
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Name, Z to A');
  });

  it.each<[string, () => Promise<unknown>]>([
    ['search', () => userEvent.type(searchField(), 'a')],
    ['category', () => toggle('Category', 'Social')],
    ['status', () => toggle('Status', 'Completed')],
    ['date', () => typeDate('From', '10', 'Mar', '2027')],
    ['sorting', () => sortBy('Name, A to Z')],
  ])('goes back to page 1 after a new %s', async (_what, change) => {
    await open('?page=2');
    await change();
    await waitFor(() => expect(requests.length).toBeGreaterThan(1));
    expect(lastRequest()).toHaveProperty('page', '1');
    expect(urlParams()).not.toHaveProperty('page');
  });

  it('returns to the first view when no status is ticked', async () => {
    await open('?status=COMPLETED');
    await toggle('Status', 'Completed');
    await waitFor(() => expect(lastRequest()).toEqual(DEFAULT_QUERY));
    expect(urlParams()).toEqual({});
  });

  it('searches from the start of the first day to the end of the last day', async () => {
    await open();
    await typeDate('From', '10', 'Mar', '2027');
    await typeDate('To', '10', 'Mar', '2027');
    const day = dayjs('2027-03-10');
    await waitFor(() =>
      expect(lastRequest()).toMatchObject({
        from: day.startOf('day').toISOString(),
        to: day.endOf('day').toISOString(),
      }),
    );
  });

  it('does not search with a last day before the first day', async () => {
    await open(`?from=${dayjs('2027-03-10').toISOString()}`);
    await typeDate('To', '09', 'Mar', '2027');
    expect(screen.getByRole('group', { name: 'To' })).toHaveAttribute('aria-invalid', 'true');
    expect(requests).toHaveLength(1);

    // The wrong day was never a filter, but it must disappear too.
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    const field = screen.getByRole('group', { name: 'To' });
    expect(field).toHaveAttribute('aria-invalid', 'false');
    expect(within(field).getByRole('spinbutton', { name: 'Day' })).toHaveTextContent('DD');
  });

  it('removes the filter while its day is wrong', async () => {
    const [from, to] = [dayjs('2027-03-10').toISOString(), dayjs('2027-03-12').toISOString()];
    await open(`?from=${from}&to=${to}`);
    await typeDate('To', '09', 'Mar', '2027');
    await waitFor(() => expect(lastRequest()).toEqual({ ...DEFAULT_QUERY, from }));
    expect(urlParams()).toEqual({ from });
    const field = screen.getByRole('group', { name: 'To' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(within(field).getByRole('spinbutton', { name: 'Day' })).toHaveTextContent('09');
  });

  it.each(['?status=OPEN', '?category=', '?sortBy=venue', '?page=0', '?from=yesterday'])(
    'ignores wrong values in the URL: %s',
    async (search) => {
      await open(search);
      expect(requests).toEqual([DEFAULT_QUERY]);
    },
  );

  it('limits the search to 255 characters', async () => {
    await open();
    await userEvent.click(searchField());
    await userEvent.paste('a'.repeat(300));
    await waitFor(() => expect(lastRequest()).toHaveProperty('search', 'a'.repeat(255)));
  });

  it('clears everything at once, with one request', async () => {
    await open('?search=react&category=SOCIAL&status=CANCELLED&sortBy=name&page=2');
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(lastRequest()).toEqual(DEFAULT_QUERY));
    expect(searchField()).toHaveValue('');
    expect(urlParams()).toEqual({});
    // Longer than the search waits, so the old text would have come back by now.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(requests).toHaveLength(2);
    expect(urlParams()).toEqual({});
  });

  it('says so when nothing matches, and the filters stay usable', async () => {
    await open('?search=marathon');
    expect(await screen.findByText('No events found')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Photo Walk')).toBeInTheDocument();
  });
});
