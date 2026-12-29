import type { EventDto } from '@event-portal/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../../config/env';
import MyEventsPage from '../../../pages/MyEventsPage';
import OrganizerEventCreatePage from '../../../pages/OrganizerEventCreatePage';
import OrganizerEventEditPage from '../../../pages/OrganizerEventEditPage';
import { apiClient } from '../../../shared/api';
import { server } from '../../../test/mocks/server';
import { renderWithProviders } from '../../../test/renderWithProviders';

const API = env.VITE_API_BASE_URL;
const OWNER_ID = 'organizer-1';

const event: EventDto = {
  id: 'event-1',
  name: 'React Workshop',
  description: 'A hands-on day about React.',
  category: 'WORKSHOP',
  venue: 'Room 1',
  startAt: dayjs().add(3, 'day').startOf('minute').toISOString(),
  endAt: dayjs().add(4, 'day').startOf('minute').toISOString(),
  status: 'UPCOMING',
  capacity: 50,
  activeRegistrations: 12,
  availableSeats: 38,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: OWNER_ID, name: 'Meera Joshi' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const { name, description, category, venue, startAt, endAt, capacity } = event;
const input = { name, description, category, venue, startAt, endAt, capacity };

function mockEvent(data: EventDto, userId = OWNER_ID) {
  server.use(
    http.get(`${API}/events/:id`, () => HttpResponse.json({ data })),
    http.get(`${API}/auth/me`, () => HttpResponse.json({ data: { id: userId } })),
  );
}

function mockList(events: EventDto[], total = events.length) {
  const pages: (string | null)[] = [];
  server.use(
    http.get(`${API}/events`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      expect(query.get('owner')).toBe('me');
      pages.push(query.get('page'));
      const meta = { page: 1, pageSize: 12, total, totalPages: Math.ceil(total / 12) };
      return HttpResponse.json({ data: events, meta });
    }),
  );
  return pages;
}

/** Records what the form sends and answers with the saved event. */
function mockSave(method: 'post' | 'put', path: string) {
  const bodies: unknown[] = [];
  server.use(
    http[method](API + path, async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json({ data: event });
    }),
  );
  return bodies;
}

function mockRefusal(status: number, error: object) {
  server.use(
    http.put(`${API}/events/:id`, () =>
      HttpResponse.json({ error: { details: [], requestId: 'r1', ...error } }, { status }),
    ),
  );
}

function open(path: string) {
  renderWithProviders(
    <Routes>
      <Route path="/organizer/events" element={<MyEventsPage />} />
      <Route path="/organizer/events/new" element={<OrganizerEventCreatePage />} />
      <Route path="/organizer/events/:id/edit" element={<OrganizerEventEditPage />} />
      <Route path="/403" element={<h1>No access</h1>} />
    </Routes>,
    { initialEntries: [path] },
  );
}

const openEdit = async () => {
  open('/organizer/events/event-1/edit');
  return screen.findByRole('textbox', { name: /^Name/ });
};
const field = (label: RegExp) => screen.getByRole('textbox', { name: label });
const change = (label: RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const click = (label: string) => userEvent.click(screen.getByRole('button', { name: label }));

/** The hidden input behind a date field. */
function dateInput(label: string): HTMLInputElement {
  const input = within(screen.getByRole('group', { name: new RegExp(`^${label}`) })).getByRole(
    'textbox',
    { hidden: true },
  );
  return input as HTMLInputElement;
}
const changeDate = (label: string, iso: string) =>
  fireEvent.change(dateInput(label), {
    target: { value: dayjs(iso).format('MM/DD/YYYY hh:mm A') },
  });

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
});

describe('create event', () => {
  async function fillForm() {
    change(/^Name/, name);
    change(/^Description/, description);
    change(/^Venue/, venue);
    change(/^Capacity/, String(capacity));
    changeDate('Start', startAt);
    changeDate('End', endAt);
    await userEvent.click(screen.getByRole('combobox', { name: /^Category/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Workshop' }));
  }

  it('shows an error on every empty field and sends nothing', async () => {
    const bodies = mockSave('post', '/events');
    open('/organizer/events/new');
    await click('Create event');

    expect(await screen.findByText('Name must have at least 3 characters')).toBeInTheDocument();
    for (const message of [
      'Description must have at least 10 characters',
      'Choose a category',
      'Venue must have at least 3 characters',
      'Enter a valid start date and time',
      'Enter a valid end date and time',
      'Capacity must be a whole number',
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(field(/^Name/)).toHaveAccessibleDescription('Name must have at least 3 characters');
    expect(bodies).toEqual([]);
  });

  it('sends the event, then shows a message and the table', async () => {
    const bodies = mockSave('post', '/events');
    mockList([event]);
    open('/organizer/events/new');
    await fillForm();
    await click('Create event');

    expect(await screen.findByText('"React Workshop" was created.')).toBeInTheDocument();
    expect(await screen.findByRole('table', { name: 'My events' })).toBeInTheDocument();
    expect(bodies).toEqual([input]);
  });

  it('refuses an end before the start, until the start is corrected', async () => {
    const bodies = mockSave('post', '/events');
    open('/organizer/events/new');
    await fillForm();
    changeDate('Start', dayjs(endAt).add(1, 'day').toISOString());
    await click('Create event');
    expect(await screen.findByText('The end must be after the start')).toBeInTheDocument();
    expect(bodies).toEqual([]);

    changeDate('Start', startAt);
    await waitFor(() =>
      expect(screen.queryByText('The end must be after the start')).not.toBeInTheDocument(),
    );
  });

  it.each([
    ['0', 'Capacity must be at least 1'],
    ['-5', 'Capacity must be at least 1'],
    ['1.5', 'Capacity must be a whole number'],
    ['ten', 'Capacity must be a whole number'],
  ])('refuses the capacity %s', async (value, message) => {
    open('/organizer/events/new');
    change(/^Capacity/, value);
    await click('Create event');
    await waitFor(() => expect(field(/^Capacity/)).toHaveAccessibleDescription(message));
  });
});

describe('edit event', () => {
  it('is prefilled and sends unchanged values as they were', async () => {
    mockEvent(event);
    mockList([event]);
    const bodies = mockSave('put', '/events/event-1');

    expect(await openEdit()).toHaveValue(name);
    expect(field(/^Description/)).toHaveValue(description);
    expect(field(/^Venue/)).toHaveValue(venue);
    expect(field(/^Capacity/)).toHaveValue('50');
    expect(screen.getByRole('combobox', { name: /^Category/ })).toHaveTextContent('Workshop');
    expect(dateInput('Start').value).toBe(dayjs(startAt).format('MM/DD/YYYY hh:mm A'));
    expect(dateInput('End').value).toBe(dayjs(endAt).format('MM/DD/YYYY hh:mm A'));

    change(/^Venue/, 'Room 2');
    await click('Save changes');
    expect(await screen.findByText('"React Workshop" was saved.')).toBeInTheDocument();
    expect(bodies).toEqual([{ ...input, venue: 'Room 2' }]);
  });

  it('shows on the field that the capacity is below the active registrations', async () => {
    mockEvent(event);
    const message = 'The capacity cannot be lower than the number of active registrations.';
    mockRefusal(409, { code: 'CAPACITY_BELOW_ACTIVE_REGISTRATIONS', message });
    await openEdit();
    change(/^Capacity/, '5');
    await click('Save changes');
    await waitFor(() => expect(field(/^Capacity/)).toHaveAccessibleDescription(message));
    expect(field(/^Capacity/)).toHaveValue('5');
  });

  it('shows field errors from the API on the field', async () => {
    mockEvent(event);
    const message = 'The start must be in the future';
    const details = [{ field: 'startAt', message }];
    mockRefusal(400, { code: 'VALIDATION_ERROR', message: 'Invalid', details });
    await openEdit();
    await click('Save changes');
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('shows other errors above the form and keeps the typed text', async () => {
    mockEvent(event);
    mockRefusal(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong.' });
    await openEdit();
    change(/^Venue/, 'Room 2');
    await click('Save changes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(field(/^Venue/)).toHaveValue('Room 2');
  });

  it('leads to "no access" when the event belongs to someone else', async () => {
    mockEvent(event, 'organizer-2');
    open('/organizer/events/event-1/edit');
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument();
  });

  it('locks the start of an ongoing event', async () => {
    mockEvent({ ...event, status: 'ONGOING', startAt: dayjs().subtract(1, 'day').toISOString() });
    await openEdit();
    expect(dateInput('Start')).toBeDisabled();
    expect(dateInput('End')).toBeEnabled();
  });

  it.each(['CANCELLED', 'COMPLETED'] as const)('has no form for a %s event', async (status) => {
    mockEvent({ ...event, status });
    open('/organizer/events/event-1/edit');
    expect(
      await screen.findByText('A cancelled or completed event cannot be edited.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('shows an error with Retry when the event cannot be loaded', async () => {
    mockEvent(event);
    server.use(
      http.get(`${API}/events/:id`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'This item does not exist.' } },
          { status: 404 },
        ),
      ),
    );
    open('/organizer/events/unknown/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('This item does not exist.');
    mockEvent(event);
    await click('Retry');
    expect(await screen.findByRole('textbox', { name: /^Name/ })).toHaveValue(name);
  });
});

describe('my events', () => {
  it('lists own events, with Edit only where it is allowed', async () => {
    mockList([event, { ...event, id: 'event-2', name: 'Old Meetup', status: 'COMPLETED' }]);
    open('/organizer/events');
    const row = await screen.findByRole('row', { name: /React Workshop/ });
    expect(row).toHaveTextContent('Workshop');
    expect(row).toHaveTextContent('UPCOMING');
    expect(row).toHaveTextContent('12 / 50');
    expect(within(row).getByRole('link', { name: 'Edit React Workshop' })).toHaveAttribute(
      'href',
      '/organizer/events/event-1/edit',
    );
    expect(screen.queryByRole('link', { name: 'Edit Old Meetup' })).not.toBeInTheDocument();
  });

  it('opens the page from the URL and moves to other pages', async () => {
    const pages = mockList([event], 30);
    open('/organizer/events?page=2');
    await userEvent.click(await screen.findByRole('button', { name: /page 3$/ }));
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    await waitFor(() => expect(pages).toEqual(['2', '3']));
  });

  it('goes to the last page when the page does not exist', async () => {
    mockList([event], 30);
    open('/organizer/events?page=9');
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
  });

  it('has an empty state', async () => {
    mockList([]);
    open('/organizer/events');
    expect(await screen.findByText('You have no events yet')).toBeInTheDocument();
  });

  it('has an error state with Retry', async () => {
    server.use(http.get(`${API}/events`, () => new HttpResponse(null, { status: 500 })));
    open('/organizer/events');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    mockList([event]);
    await click('Retry');
    expect(await screen.findByRole('table', { name: 'My events' })).toBeInTheDocument();
  });
});
