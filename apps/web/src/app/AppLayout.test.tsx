import { Role, type UserDto } from '@event-portal/shared';
import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../config/env';
import { apiClient, AUTH_TOKEN_KEY } from '../shared/api';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppLayout } from './AppLayout';

const user: UserDto = {
  id: '1',
  name: 'Asha Rao',
  email: 'asha@demo.test',
  role: Role.PARTICIPANT,
  phone: null,
  organization: null,
  designation: null,
};

function openAs(role: Role) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'token');
  server.use(
    http.get(`${env.VITE_API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({ data: { ...user, role } }),
    ),
  );
  renderWithProviders(<AppLayout>Page</AppLayout>, { initialEntries: ['/events'] });
}

const linkNames = (menu: HTMLElement) =>
  within(menu)
    .getAllByRole('link')
    .map((link) => link.textContent);

const mainNavigation = () => screen.getByRole('navigation', { name: 'Main navigation' });

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('AppLayout', () => {
  it('provides primary navigation and an operable mobile menu', async () => {
    renderWithProviders(
      <AppLayout>
        <h1>Page content</h1>
      </AppLayout>,
    );

    expect(screen.getByRole('heading', { name: 'Page content' })).toBeInTheDocument();
    expect(mainNavigation()).toBeInTheDocument();

    fireEvent.click(screen.getByText('Menu'));
    const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
    expect(within(mobileNavigation).getByRole('link', { name: 'Events' })).toBeInTheDocument();
  });

  it('gives organizers a sidebar with the links, their name and the logout', async () => {
    openAs(Role.ORGANIZER);
    expect(await screen.findByText('Organizer')).toBeInTheDocument();

    const sidebar = within(mainNavigation());
    expect(sidebar.getByText('Asha Rao')).toBeInTheDocument();
    expect(sidebar.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page');
    expect(sidebar.getByRole('link', { name: 'My events' })).not.toHaveAttribute('aria-current');
  });

  it('keeps the menu of participants at the top', async () => {
    openAs(Role.PARTICIPANT);
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(within(mainNavigation()).queryByText('Asha Rao')).not.toBeInTheDocument();
    expect(screen.getByRole('banner')).toContainElement(mainNavigation());
  });

  it.each([
    [Role.ORGANIZER, ['Dashboard', 'Events', 'My events']],
    [Role.PARTICIPANT, ['Events']],
  ])('shows the role %s only its own entries, also in the mobile menu', async (role, entries) => {
    openAs(role);
    await screen.findByText('Asha Rao');
    expect(linkNames(mainNavigation())).toEqual(entries);

    fireEvent.click(screen.getByText('Menu'));
    expect(linkNames(screen.getByRole('navigation', { name: 'Mobile navigation' }))).toEqual(
      entries,
    );
  });
});
