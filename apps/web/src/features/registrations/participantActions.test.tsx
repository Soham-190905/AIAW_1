import { EventStatus, type EventDto } from '@event-portal/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import ParticipantListPage from '../../pages/ParticipantListPage';
import { apiClient } from '../../shared/api';
import { resetRegistrations } from '../../test/mocks/handlers/registrations';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';
import { countRows, csvFileName } from './csvFile';

const EVENT_URL = `${env.VITE_API_BASE_URL}/events/:id`;
const LIST_URL = `${EVENT_URL}/registrations`;
const EXPORT_URL = `${LIST_URL}/export`;
const CANCEL_URL = `${env.VITE_API_BASE_URL}/registrations/:id/cancel`;

const event: EventDto = {
  id: 'event-demo-1',
  name: 'Startup Weekend',
  description: 'An event for the tests.',
  category: 'WORKSHOP',
  venue: 'Room 1',
  startAt: '2027-01-15T17:00:00.000Z',
  endAt: '2027-01-15T20:00:00.000Z',
  status: EventStatus.UPCOMING,
  capacity: 80,
  activeRegistrations: 24,
  availableSeats: 56,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'organizer-1', name: 'Meera Nair' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

/** Answers with this event. Its seats follow the number of requests to cancel. */
function answerWithEvent(changes: Partial<EventDto> = {}) {
  let activeRegistrations = event.activeRegistrations;
  server.use(
    http.get(EVENT_URL, () =>
      HttpResponse.json({ data: { ...event, activeRegistrations, ...changes } }),
    ),
  );
  return { freeSeat: () => (activeRegistrations -= 1) };
}

function open(query = '') {
  renderWithProviders(
    <Routes>
      <Route path="/organizer/events/:id/registrations" element={<ParticipantListPage />} />
    </Routes>,
    { initialEntries: [`/organizer/events/${event.id}/registrations${query}`] },
  );
}

const refusal = (status: number, code: string, message: string) => () =>
  HttpResponse.json({ error: { code, message, details: [], requestId: 'r1' } }, { status });

const cancelButton = (name: string) =>
  screen.findByRole('button', { name: `Cancel registration of ${name}` }, { timeout: 3_000 });
const rowOf = (name: string) => screen.getByRole('cell', { name }).closest('tr');

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  resetRegistrations();
  server.events.removeAllListeners();
});

describe('cancelling a registration', () => {
  it('asks first, and "Keep registration" changes nothing', async () => {
    const onCancel = vi.fn();
    answerWithEvent();
    server.use(http.post(CANCEL_URL, onCancel));
    open();
    await userEvent.click(await cancelButton('Asha Rao'));

    const dialog = await screen.findByRole('dialog', { name: 'Cancel Asha Rao’s registration?' });
    expect(dialog).toHaveTextContent(
      'Their seat at Startup Weekend becomes free immediately. They can register again while seats are left. The portal doesn’t send emails, so tell them yourself.',
    );
    const keep = within(dialog).getByRole('button', { name: 'Keep registration' });
    expect(keep).toHaveFocus();

    await userEvent.click(keep);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await cancelButton('Asha Rao')).toHaveFocus();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels, says so, and shows the new status and the free seat', async () => {
    const { freeSeat } = answerWithEvent();
    server.events.on('response:mocked', ({ request }) => {
      if (request.url.endsWith('/registrations/registration-1/cancel')) freeSeat();
    });
    open();
    await userEvent.click(await cancelButton('Asha Rao'));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel registration' }));

    expect(
      await screen.findByText('Registration cancelled. The seat is free again.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(rowOf('Asha Rao')).toHaveTextContent('Cancelled'));
    expect(await screen.findByText('23 of 80 seats taken')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Participant list' })).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: 'Cancel registration of Asha Rao' }),
    ).not.toBeInTheDocument();
    expect(await cancelButton('Bela Rao')).toBeInTheDocument();
  });

  it('sends only one request after a double click', async () => {
    let cancelRequests = 0;
    answerWithEvent();
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/cancel')) cancelRequests += 1;
    });
    open();
    await userEvent.click(await cancelButton('Asha Rao'));
    const confirm = await screen.findByRole('button', { name: 'Cancel registration' });
    // The list takes long to load again, so the row is still there for the second click.
    server.use(http.get(LIST_URL, () => delay('infinite')));
    fireEvent.click(confirm);
    await screen.findByText('Registration cancelled. The seat is free again.');
    fireEvent.click(confirm);
    // Enough time for a second request to start.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(cancelRequests).toBe(1);
  });

  it('says that nothing has changed when the request fails', async () => {
    answerWithEvent();
    server.use(http.post(CANCEL_URL, () => HttpResponse.error()));
    open();
    await userEvent.click(await cancelButton('Asha Rao'));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel registration' }));
    expect(
      await screen.findByText('The registration wasn’t cancelled. Nothing has changed. Try again.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await cancelButton('Asha Rao')).toBeInTheDocument();
  });

  it('shows the reason of a refusal and loads the list again', async () => {
    let listRequests = 0;
    answerWithEvent();
    server.events.on('request:start', ({ request }) => {
      if (new URL(request.url).pathname.endsWith('/registrations')) listRequests += 1;
    });
    server.use(
      http.post(CANCEL_URL, refusal(409, 'REGISTRATION_NOT_CANCELLABLE', 'Already cancelled.')),
    );
    open();
    await userEvent.click(await cancelButton('Asha Rao'));
    expect(listRequests).toBe(1);
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel registration' }));
    expect(await screen.findByText('Already cancelled.')).toBeInTheDocument();
    await waitFor(() => expect(listRequests).toBe(2));
  });

  it('explains that nobody can register again once the event has started', async () => {
    answerWithEvent({ status: EventStatus.ONGOING });
    open();
    await userEvent.click(await cancelButton('Asha Rao'));
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'The event has started, so they can’t register again.',
    );
  });

  it('is offered only for active registrations', async () => {
    answerWithEvent();
    open('?status=CANCELLED');
    await screen.findByRole('table');
    expect(screen.queryByRole('button', { name: /^Cancel registration/ })).not.toBeInTheDocument();
  });

  it.each([EventStatus.COMPLETED, EventStatus.CANCELLED])(
    'is not offered when the event is %s',
    async (status) => {
      answerWithEvent({ status });
      open('?status=ACTIVE');
      await screen.findByRole('table');
      expect(
        screen.queryByRole('button', { name: /^Cancel registration/ }),
      ).not.toBeInTheDocument();
    },
  );
});

describe('exporting the participants', () => {
  let files: { blob: Blob; name: string }[];

  beforeEach(() => {
    files = [];
    let blob = new Blob();
    // jsdom doesn't have these two. They stay for this file, because the URL is released later.
    Object.assign(URL, {
      createObjectURL: (file: Blob) => {
        blob = file;
        return 'blob:test';
      },
      revokeObjectURL: () => undefined,
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      files.push({ blob, name: this.download });
    });
  });

  const exportButton = () => screen.getByRole('button', { name: 'Export CSV' });

  function readBytes(blob: Blob): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(new Error('The file could not be read.'));
      reader.readAsArrayBuffer(blob);
    });
  }

  it('saves everyone who matches the filters, and not only this page', async () => {
    const queries: string[] = [];
    answerWithEvent();
    server.events.on('request:start', ({ request }) => {
      const { pathname, search } = new URL(request.url);
      if (pathname.endsWith('/export')) queries.push(search);
    });
    open('?status=ACTIVE&sortBy=fullName&order=desc&search=example&page=2');
    await screen.findByText('13 to 24 of 24 registrations');
    expect(exportButton()).toHaveAccessibleDescription(
      'Export CSV includes everyone who matches your search and filter, on every page.',
    );
    await userEvent.click(exportButton());

    expect(
      await screen.findByText('Exported 24 registrations for Startup Weekend.'),
    ).toBeInTheDocument();
    expect(queries.map((query) => Object.fromEntries(new URLSearchParams(query)))).toEqual([
      { status: 'ACTIVE', sortBy: 'fullName', order: 'desc', search: 'example' },
    ]);
    expect(files.map(({ name }) => name)).toEqual(['Startup-Weekend-participants.csv']);
  });

  it('keeps the mark that lets Excel show letters such as é', async () => {
    answerWithEvent();
    const csv = '\uFEFFRegistration ID,Full Name\r\n1,Zoé\r\n';
    server.use(http.get(EXPORT_URL, () => HttpResponse.text(csv)));
    open();
    await screen.findByRole('table');
    await userEvent.click(exportButton());
    await screen.findByText('Exported 1 registration for Startup Weekend.');

    const [file] = files;
    const bytes = await readBytes(file?.blob ?? new Blob());
    expect([...bytes]).toEqual([...new TextEncoder().encode(csv)]);
  });

  it('is disabled, with the reason, when nobody matches', async () => {
    answerWithEvent();
    open('?search=zoya');
    expect(await screen.findByText('There is nobody to export.')).toBeInTheDocument();
    expect(exportButton()).toBeDisabled();
    expect(exportButton()).toHaveAccessibleDescription('There is nobody to export.');
  });

  it.each([
    ['cannot be reached', () => HttpResponse.error(), 'The file wasn’t created. Try again.'],
    [
      'has an error',
      refusal(500, 'INTERNAL_ERROR', 'Oops.'),
      'The file wasn’t created. Try again.',
    ],
    ['refuses', refusal(403, 'FORBIDDEN', 'You are not allowed.'), 'You are not allowed.'],
  ])('shows a message and saves nothing when the API %s', async (_what, answer, message) => {
    answerWithEvent();
    server.use(http.get(EXPORT_URL, answer));
    open();
    await screen.findByRole('table');
    await userEvent.click(exportButton());
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(files).toEqual([]);
    expect(exportButton()).toBeEnabled();
  });
});

describe('the CSV file', () => {
  it('counts rows, even with line breaks, commas and quotes in a name', () => {
    expect(countRows('ID,Name\r\n')).toBe(0);
    expect(countRows('ID,Name\r\n1,Asha\r\n')).toBe(1);
    expect(countRows('ID,Name\r\n1,"Asha\r\n""Ash"", Rao"\r\n2,Bela\r\n')).toBe(2);
  });

  it.each([
    ['Startup Weekend', 'Startup-Weekend-participants.csv'],
    ['  C++ / C#: "Q&A"?  ', 'C-C-Q-A-participants.csv'],
    ['Café für alle', 'Café-für-alle-participants.csv'],
    ['???', 'participants.csv'],
  ])('names the file for the event "%s"', (name, expected) => {
    expect(csvFileName(name)).toBe(expected);
  });
});
