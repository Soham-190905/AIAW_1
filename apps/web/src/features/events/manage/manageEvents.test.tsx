import { Role, type EventDto, type UserDto } from '@event-portal/shared';
import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/router';
import { env } from '../../../config/env';
import { apiClient, AUTH_TOKEN_KEY } from '../../../shared/api';
import { server } from '../../../test/mocks/server';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { eventDates } from '../eventText';

// The first page of a run can take more than the usual second on a busy laptop.
configure({ asyncUtilTimeout: 4000 });

const url = (path: string) => env.VITE_API_BASE_URL + path;

const organizer: UserDto = {
  id: 'o1',
  name: 'Meera Nair',
  email: 'meera@demo.test',
  role: Role.ORGANIZER,
  phone: null,
  organization: null,
  designation: null,
};

const event: EventDto = {
  id: 'e1',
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
  organizer: { id: organizer.id, name: organizer.name },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const { name, description, category, venue, startAt, endAt, capacity } = event;
const input = { name, description, category, venue, startAt, endAt, capacity };

function open(path: string, user = organizer) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  server.use(http.get(url('/auth/me'), () => HttpResponse.json({ data: user })));
  renderWithProviders(<AppRoutes />, { initialEntries: [path] });
}

function answerEvent(changes: Partial<EventDto> = {}) {
  server.use(
    http.get(url('/events/e1'), () => HttpResponse.json({ data: { ...event, ...changes } })),
  );
}

/** Records the query of every request. */
function answerList(events: EventDto[], total = events.length) {
  const queries: object[] = [];
  server.use(
    http.get(url('/events'), ({ request }) => {
      queries.push(Object.fromEntries(new URL(request.url).searchParams));
      const meta = { page: 1, pageSize: 12, total, totalPages: Math.ceil(total / 12) };
      return HttpResponse.json({ data: events, meta });
    }),
  );
  return queries;
}

/** Records what the form sends and answers with the saved event. */
function answerSave(method: 'post' | 'put', path: string) {
  const bodies: unknown[] = [];
  server.use(
    http[method](url(path), async ({ request }) => {
      const body = await request.json();
      bodies.push(body);
      return HttpResponse.json({ data: { ...event, ...(body as object) } });
    }),
  );
  return bodies;
}

function refuseSave(status: number, error: object) {
  server.use(
    http.put(url('/events/e1'), () =>
      HttpResponse.json({ error: { details: [], requestId: 'r1', ...error } }, { status }),
    ),
  );
}

const heading = (title: string) => screen.findByRole('heading', { level: 1, name: title });
const field = (label: RegExp) => screen.getByRole('textbox', { name: label });
const change = (label: RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const click = (label: string) => userEvent.click(screen.getByRole('button', { name: label }));
const summary = () => screen.findByRole('group', { name: 'Fields to fix' });

const inPicker = (iso: string) => dayjs(iso).format('DD MMM YYYY HH:mm');
const dateGroup = (label: string) => screen.getByRole('group', { name: new RegExp(`^${label}`) });
/** The hidden input behind a date field. */
const dateInput = (label: string) =>
  within(dateGroup(label)).getByRole('textbox', { hidden: true });
const changeDate = (label: string, iso: string) =>
  fireEvent.change(dateInput(label), { target: { value: inPicker(iso) } });

async function openCreate() {
  open('/organizer/events/new');
  await heading('Create event');
}

async function openEdit(changes: Partial<EventDto> = {}) {
  answerEvent(changes);
  open('/organizer/events/e1/edit');
  await screen.findByRole('button', { name: 'Save changes' });
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('create event', () => {
  async function fillForm() {
    change(/^Event name/, name);
    change(/^Description/, description);
    change(/^Venue/, venue);
    change(/^Capacity/, String(capacity));
    changeDate('Start', startAt);
    changeDate('End', endAt);
    await userEvent.click(screen.getByRole('combobox', { name: /^Category/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Workshop' }));
  }

  it('shows an error on every empty field and in the summary, and sends nothing', async () => {
    const bodies = answerSave('post', '/events');
    await openCreate();
    await click('Create event');

    const list = await summary();
    expect(list).toHaveTextContent('7 things need fixing');
    await waitFor(() => expect(list).toHaveFocus());

    const messages = {
      name: 'Name must have at least 3 characters',
      description: 'Description must have at least 10 characters',
      venue: 'Venue must have at least 3 characters',
      capacity: 'Capacity must be a whole number',
    };
    expect(field(/^Event name/)).toHaveAccessibleDescription(messages.name);
    expect(field(/^Description/)).toHaveAccessibleDescription(messages.description);
    expect(field(/^Venue/)).toHaveAccessibleDescription(messages.venue);
    expect(field(/^Capacity/)).toHaveAccessibleDescription(messages.capacity);
    expect(screen.getByRole('combobox', { name: /^Category/ })).toHaveAccessibleDescription(
      'Choose a category',
    );
    // Once on the field and once in the summary.
    expect(screen.getAllByText('Enter a valid start date and time')).toHaveLength(2);
    expect(screen.getAllByText('Enter a valid end date and time')).toHaveLength(2);
    expect(bodies).toEqual([]);
  });

  it('leads from the summary to the field', async () => {
    await openCreate();
    await click('Create event');
    await userEvent.click(
      within(await summary()).getByRole('button', {
        name: 'Venue must have at least 3 characters',
      }),
    );
    expect(field(/^Venue/)).toHaveFocus();
    await userEvent.click(
      within(await summary()).getByRole('button', { name: 'Enter a valid start date and time' }),
    );
    expect(within(dateGroup('Start')).getByRole('spinbutton', { name: 'Day' })).toHaveFocus();
  });

  it('sends the event, then shows a message and the event', async () => {
    const bodies = answerSave('post', '/events');
    answerEvent();
    await openCreate();
    await fillForm();
    await click('Create event');

    expect(await screen.findByText('Event created.')).toBeInTheDocument();
    expect(await heading(name)).toBeInTheDocument();
    expect(bodies).toEqual([input]);
  });

  it('refuses an end before the start, until the start is corrected', async () => {
    const bodies = answerSave('post', '/events');
    await openCreate();
    await fillForm();
    changeDate('Start', dayjs(endAt).add(1, 'day').toISOString());
    await click('Create event');
    expect(await summary()).toHaveTextContent('The end must be after the start');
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
    await openCreate();
    change(/^Capacity/, value);
    await click('Create event');
    await waitFor(() => expect(field(/^Capacity/)).toHaveAccessibleDescription(message));
  });
});

describe('edit event', () => {
  it('is prefilled, sends unchanged values as they were, and shows the changed event', async () => {
    const bodies = answerSave('put', '/events/e1');
    await openEdit();
    expect(field(/^Event name/)).toHaveValue(name);
    expect(field(/^Description/)).toHaveValue(description);
    expect(field(/^Venue/)).toHaveValue(venue);
    expect(field(/^Capacity/)).toHaveValue('50');
    expect(field(/^Capacity/)).toHaveAccessibleDescription(
      '12 active registrations, so 12 or more',
    );
    expect(screen.getByRole('combobox', { name: /^Category/ })).toHaveTextContent('Workshop');
    expect(dateInput('Start')).toHaveValue(inPicker(startAt));
    expect(dateInput('End')).toHaveValue(inPicker(endAt));

    change(/^Venue/, 'Room 2');
    answerEvent({ venue: 'Room 2' });
    await click('Save changes');
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument();
    expect(await heading(name)).toBeInTheDocument();
    expect(screen.getByText('Room 2')).toBeInTheDocument();
    expect(bodies).toEqual([{ ...input, venue: 'Room 2' }]);
  });

  it('shows on the field that the capacity is below the active registrations', async () => {
    const message = 'The capacity cannot be lower than the number of active registrations.';
    refuseSave(409, { code: 'CAPACITY_BELOW_ACTIVE_REGISTRATIONS', message });
    await openEdit();
    change(/^Capacity/, '5');
    await click('Save changes');
    await waitFor(() => expect(field(/^Capacity/)).toHaveAccessibleDescription(message));
    expect(field(/^Capacity/)).toHaveValue('5');
    await waitFor(async () => expect(await summary()).toHaveFocus());
  });

  it('shows field errors from the API on the field', async () => {
    const message = 'The start must be in the future';
    const details = [{ field: 'startAt', message }];
    refuseSave(400, { code: 'VALIDATION_ERROR', message: 'Invalid', details });
    await openEdit();
    await click('Save changes');
    expect(await screen.findAllByText(message)).toHaveLength(2);
  });

  it('shows other errors above the form and keeps the typed text', async () => {
    refuseSave(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong.' });
    await openEdit();
    change(/^Venue/, 'Room 2');
    await click('Save changes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.');
    expect(field(/^Venue/)).toHaveValue('Room 2');
  });

  it('leads to "no access" when the event belongs to someone else', async () => {
    answerEvent();
    open('/organizer/events/e1/edit', { ...organizer, id: 'o2' });
    expect(await heading('No access')).toBeInTheDocument();
  });

  it('locks the start of an ongoing event', async () => {
    await openEdit({ status: 'ONGOING', startAt: dayjs().subtract(1, 'day').toISOString() });
    expect(dateInput('Start')).toBeDisabled();
    expect(dateInput('End')).toBeEnabled();
    expect(screen.getByText('Locked, because the event has started')).toBeInTheDocument();
  });

  it.each(['CANCELLED', 'COMPLETED'] as const)('has no form for a %s event', async (status) => {
    answerEvent({ status });
    open('/organizer/events/e1/edit');
    expect(
      await screen.findByText('A cancelled or completed event cannot be edited.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('says so when the event does not exist', async () => {
    open('/organizer/events/missing/edit');
    expect(await screen.findByText('Event not found')).toBeInTheDocument();
  });

  it('shows an error, and Retry loads the event', async () => {
    server.use(http.get(url('/events/e1'), () => HttpResponse.error()));
    open('/organizer/events/e1/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
    answerEvent();
    await click('Retry');
    expect(await screen.findByRole('textbox', { name: /^Event name/ })).toHaveValue(name);
  });
});

describe('my events', () => {
  it('lists own events with links to their participants and the edit form', async () => {
    const queries = answerList([event]);
    open('/organizer/events');
    const row = within(await screen.findByRole('row', { name: /React Workshop/ }));
    for (const text of [dayjs(startAt).format('D MMM'), eventDates(event), 'Room 1', 'Upcoming']) {
      expect(row.getByText(text)).toBeInTheDocument();
    }
    const links = {
      'React Workshop': '/events/e1',
      '12 of 50 seats, participants of React Workshop': '/organizer/events/e1/registrations',
      'Edit React Workshop': '/organizer/events/e1/edit',
    };
    for (const [label, href] of Object.entries(links)) {
      expect(row.getByRole('link', { name: label })).toHaveAttribute('href', href);
    }
    expect(queries).toEqual([{ owner: 'me', page: '1' }]);
  });

  it.each(['CANCELLED', 'COMPLETED'] as const)('has no Edit for a %s event', async (status) => {
    answerList([{ ...event, status }]);
    open('/organizer/events');
    expect(await screen.findByRole('link', { name })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: `Edit ${name}` })).not.toBeInTheDocument();
  });

  it('opens the page from the URL and moves to other pages', async () => {
    const queries = answerList([event], 30);
    open('/organizer/events?page=2');
    await userEvent.click(await screen.findByRole('button', { name: 'Go to page 3' }));
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    await waitFor(() =>
      expect(queries).toEqual([
        { owner: 'me', page: '2' },
        { owner: 'me', page: '3' },
      ]),
    );
  });

  it('leads back from a page that does not exist', async () => {
    answerList([], 30);
    open('/organizer/events?page=9');
    const button = await screen.findByRole('button', { name: 'Go to the first page' });
    answerList([event], 30);
    await userEvent.click(button);
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument();
  });

  it('shows that it is loading', async () => {
    server.use(http.get(url('/events'), () => delay('infinite')));
    open('/organizer/events');
    expect(await screen.findByRole('status', { name: 'Loading events' })).toBeInTheDocument();
  });

  it('says so when there are no events', async () => {
    answerList([]);
    open('/organizer/events');
    expect(await screen.findByText('No events yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create event' })).toBeInTheDocument();
  });

  it('shows an error, and Retry loads the events', async () => {
    server.use(http.get(url('/events'), () => HttpResponse.error()));
    open('/organizer/events');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
    answerList([event]);
    await click('Retry');
    expect(await screen.findByRole('table', { name: 'My events' })).toBeInTheDocument();
  });
});
