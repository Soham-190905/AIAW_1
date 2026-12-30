import { Role, type EventDetailsDto, type UserDto } from '@event-portal/shared';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../config/env';
import { AuthContext, type Auth } from '../features/auth/useAuth';
import { apiClient } from '../shared/api';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import EventRegistrationPage from './EventRegistrationPage';

const participant: UserDto = {
  id: 'participant-1',
  name: 'Asha Rao',
  email: 'asha@demo.test',
  role: Role.PARTICIPANT,
  phone: null,
  organization: null,
  designation: null,
};

const fullEvent: EventDetailsDto = {
  id: 'event-demo-1',
  name: 'Community Tech Meetup',
  description: 'An evening to connect with local technology enthusiasts.',
  category: 'MEETUP',
  venue: 'City Conference Hall',
  startAt: '2027-01-15T17:00:00.000Z',
  endAt: '2027-01-15T20:00:00.000Z',
  status: 'UPCOMING',
  capacity: 80,
  activeRegistrations: 80,
  availableSeats: 0,
  isFull: true,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'demo-organizer', name: 'Taylor Organizer' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  myRegistration: null,
};

const auth: Auth = {
  status: 'authenticated',
  user: participant,
  login: async () => undefined,
  signup: async () => undefined,
  logout: async () => undefined,
  retry: () => undefined,
};

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
});

describe('EventRegistrationPage', () => {
  it('shows the event summary and a link back to its details', async () => {
    renderWithProviders(
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/events/:id/register" element={<EventRegistrationPage />} />
        </Routes>
      </AuthContext.Provider>,
      { initialEntries: ['/events/event-demo-1/register'] },
    );

    expect(await screen.findByText('Community Tech Meetup')).toBeInTheDocument();
    expect(screen.getByText('City Conference Hall')).toBeInTheDocument();
    expect(screen.getByText('Meetup')).toBeInTheDocument();
    expect(screen.getByText('56 of 80 seats left')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to event' })).toHaveAttribute(
      'href',
      '/events/event-demo-1',
    );
  });

  it('does not show the wizard when the event is full', async () => {
    server.use(
      http.get(`${env.VITE_API_BASE_URL}/events/event-demo-1`, () =>
        HttpResponse.json({ data: fullEvent }),
      ),
    );
    renderWithProviders(
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/events/:id/register" element={<EventRegistrationPage />} />
        </Routes>
      </AuthContext.Provider>,
      { initialEntries: ['/events/event-demo-1/register'] },
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has no seats left.');
    expect(screen.queryByRole('button', { name: 'Confirm registration' })).not.toBeInTheDocument();
  });

  it('keeps the success confirmation after the event reload reports full', async () => {
    let eventRequests = 0;
    server.use(
      http.get(`${env.VITE_API_BASE_URL}/events/event-demo-1`, () => {
        eventRequests += 1;
        return HttpResponse.json({
          data:
            eventRequests === 1
              ? { ...fullEvent, activeRegistrations: 24, availableSeats: 56, isFull: false }
              : fullEvent,
        });
      }),
      http.post(`${env.VITE_API_BASE_URL}/events/event-demo-1/registrations`, () =>
        HttpResponse.json(
          {
            data: {
              id: 'registration-1',
              eventId: 'event-demo-1',
              fullName: participant.name,
              email: participant.email,
              phone: '+12025550123',
              organization: 'Example University',
              designation: 'Student',
              status: 'ACTIVE',
              registeredAt: new Date().toISOString(),
              cancelledAt: null,
            },
          },
          { status: 201 },
        ),
      ),
    );
    renderWithProviders(
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/events/:id/register" element={<EventRegistrationPage />} />
        </Routes>
      </AuthContext.Provider>,
      { initialEntries: ['/events/event-demo-1/register'] },
    );

    await userEvent.type(await screen.findByRole('textbox', { name: 'Phone' }), '+12025550123');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Organization' }),
      'Example University',
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Designation' }), 'Student');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'I consent to this registration.' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirm registration' }));

    expect(await screen.findByRole('status')).toHaveTextContent("You're registered!");
    await waitFor(() => expect(eventRequests).toBeGreaterThanOrEqual(2));
    expect(screen.getByRole('status')).toHaveTextContent('Your seat is reserved');
    expect(screen.queryByText('This event has no seats left.')).not.toBeInTheDocument();
  });
});
