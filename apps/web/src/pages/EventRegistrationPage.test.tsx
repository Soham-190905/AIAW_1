import { Role, type EventDetailsDto, type UserDto } from '@event-portal/shared';
import { screen } from '@testing-library/react';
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
});
