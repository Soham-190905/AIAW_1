import type { RegistrationDto } from '@event-portal/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Route, Routes, useLocation } from 'react-router';
import { env } from '../../config/env';
import ForbiddenPage from '../../pages/ForbiddenPage';
import ParticipantListPage from '../../pages/ParticipantListPage';
import { apiClient } from '../../shared/api';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';

const LIST_URL = `${env.VITE_API_BASE_URL}/events/:id/registrations`;

function CurrentSearch() {
  return <output data-testid="url">{useLocation().search}</output>;
}

/** Opens the page with the 24 active and 3 cancelled participants of the mock API. */
function open(query = '') {
  renderWithProviders(
    <Routes>
      <Route
        path="/organizer/events/:id/registrations"
        element={
          <>
            <ParticipantListPage />
            <CurrentSearch />
          </>
        }
      />
      <Route path="/403" element={<ForbiddenPage />} />
    </Routes>,
    { initialEntries: [`/organizer/events/event-demo-1/registrations${query}`] },
  );
}

function answerWith(registrations: RegistrationDto[], total = registrations.length) {
  const meta = { page: 1, pageSize: 12, total, totalPages: Math.ceil(total / 12) };
  server.use(http.get(LIST_URL, () => HttpResponse.json({ data: registrations, meta })));
}

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const names = () => rows().map((row) => within(row).getAllByRole('cell')[0]?.textContent);
const urlSearch = () => screen.getByTestId('url').textContent;
const results = (text: string) => screen.findByText(text, {}, { timeout: 3_000 });

async function sortBy(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Sort by' }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
});

describe('participant list', () => {
  it('shows the event and every detail of its participants', async () => {
    open();
    expect(await results('1 to 12 of 27 registrations')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Participants' })).toBeInTheDocument();
    expect(screen.getByText('Community Tech Meetup')).toBeInTheDocument();
    expect(screen.getByText('24 of 80 seats taken')).toBeInTheDocument();

    const [first] = rows();
    for (const text of [
      'Asha Rao',
      'asha.rao@example.test',
      '+919876543210',
      'Example University',
      'Student',
      '1 Dec 2026',
      'Active',
    ]) {
      expect(first).toHaveTextContent(text);
    }
  });

  it('shows cancelled registrations as a word, with the date', async () => {
    open('?status=CANCELLED');
    await results('1 to 3 of 3 registrations');
    expect(screen.getByRole('tab', { name: 'Cancelled' })).toHaveAttribute('aria-selected', 'true');
    for (const row of rows()) expect(row).toHaveTextContent('Cancelledon 28 Dec 2026');
  });

  it('combines search, status, sorting and pages, and keeps them in the URL', async () => {
    open();
    await results('1 to 12 of 27 registrations');
    await userEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
    await results('13 to 24 of 27 registrations');
    expect(urlSearch()).toBe('?page=2');

    await userEvent.click(screen.getByRole('tab', { name: 'Active' }));
    await results('1 to 12 of 24 registrations');
    expect(urlSearch()).toBe('?status=ACTIVE');

    await sortBy('Name, Z to A');
    await userEvent.type(screen.getByLabelText('Search by name or email'), 'DAS');
    await results('1 to 8 of 8 registrations');
    expect(names().slice(0, 2)).toEqual(['Liam Das', 'Kabir Das']);
    expect(Object.fromEntries(new URLSearchParams(urlSearch() ?? ''))).toEqual({
      status: 'ACTIVE',
      sortBy: 'fullName',
      order: 'desc',
      search: 'DAS',
    });
  });

  it('goes back to page 1 after a new search', async () => {
    open('?page=2');
    await results('13 to 24 of 27 registrations');
    await userEvent.type(screen.getByLabelText('Search by name or email'), 'example.test');
    await results('1 to 12 of 27 registrations');
    expect(urlSearch()).toBe('?search=example.test');
  });

  it('opens with the filters of the URL, for example after a refresh', async () => {
    open('?search=nair&status=ACTIVE&sortBy=fullName');
    await results('1 to 8 of 8 registrations');
    expect(names()[0]).toBe('Asha Nair');
    expect(screen.getByLabelText('Search by name or email')).toHaveValue('nair');
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Name, A to Z');
  });

  it('ignores wrong values in the URL', async () => {
    open('?page=abc&status=PENDING');
    expect(await results('1 to 12 of 27 registrations')).toBeInTheDocument();
  });

  it('sends one request after the typing stops', async () => {
    const searches: (string | null)[] = [];
    server.events.on('request:start', ({ request }) => {
      const { pathname, searchParams } = new URL(request.url);
      if (pathname.endsWith('/registrations')) searches.push(searchParams.get('search'));
    });
    open();
    await results('1 to 12 of 27 registrations');
    await userEvent.type(screen.getByLabelText('Search by name or email'), 'asha');
    await results('1 to 3 of 3 registrations');
    server.events.removeAllListeners();
    expect(searches).toEqual([null, 'asha']);
  });
});

describe('participant list without rows', () => {
  it.each([
    ['', 'No registrations yet'],
    ['?status=ACTIVE', 'No active registrations'],
    ['?status=CANCELLED', 'No cancelled registrations'],
  ])('explains the empty list for "%s"', async (query, title) => {
    answerWith([]);
    open(query);
    expect(await screen.findByRole('heading', { level: 2, name: title })).toBeInTheDocument();
  });

  it('offers to clear a search without matches', async () => {
    open('?search=zoya');
    await userEvent.click(await screen.findByRole('button', { name: 'Clear search' }));
    expect(await results('1 to 12 of 27 registrations')).toBeInTheDocument();
    expect(screen.getByLabelText('Search by name or email')).toHaveValue('');
  });

  it('leads back from a page that no longer exists', async () => {
    open('?page=9');
    await userEvent.click(await screen.findByRole('button', { name: 'Go to the first page' }));
    expect(await results('1 to 12 of 27 registrations')).toBeInTheDocument();
  });

  it('leads to the "no access" page for the event of another organizer', async () => {
    const error = { code: 'FORBIDDEN', message: 'No.', details: [], requestId: 'r1' };
    server.use(http.get(LIST_URL, () => HttpResponse.json({ error }, { status: 403 })));
    open();
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument();
  });

  it('shows that it is loading', async () => {
    open();
    expect(screen.getByRole('status', { name: 'Loading event' })).toBeInTheDocument();
    await results('1 to 12 of 27 registrations');
  });

  it.each([
    ['participants', LIST_URL],
    ['event', `${env.VITE_API_BASE_URL}/events/:id`],
  ])('shows an error when the %s cannot be loaded, and Retry loads again', async (_what, url) => {
    server.use(http.get(url, () => HttpResponse.error(), { once: true }));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await results('1 to 12 of 27 registrations')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});
