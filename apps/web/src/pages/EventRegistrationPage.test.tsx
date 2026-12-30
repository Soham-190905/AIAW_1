import { Role, type UserDto } from '@event-portal/shared';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthContext, type Auth } from '../features/auth/useAuth';
import { apiClient } from '../shared/api';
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
});
