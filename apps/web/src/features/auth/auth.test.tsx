import { Role, type UserDto } from '@event-portal/shared';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../app/router';
import { env } from '../../config/env';
import { apiClient, AUTH_TOKEN_KEY, queryKeys } from '../../shared/api';
import { server } from '../../test/mocks/server';
import { renderWithProviders } from '../../test/renderWithProviders';

const url = (path: string) => env.VITE_API_BASE_URL + path;
const savedToken = () => window.localStorage.getItem(AUTH_TOKEN_KEY);

const participant: UserDto = {
  id: '1',
  name: 'Asha Rao',
  email: 'asha@demo.test',
  role: Role.PARTICIPANT,
  phone: null,
  organization: null,
  designation: null,
};
const organizer: UserDto = { ...participant, role: Role.ORGANIZER };

function apiError(status: number, code: string, message: string) {
  return HttpResponse.json({ error: { code, message, details: [], requestId: 'r1' } }, { status });
}

function sessionOf(user: UserDto, status = 200) {
  return HttpResponse.json(
    { data: { token: 'new-token', expiresAt: '2030-01-01T00:00:00.000Z', user } },
    { status },
  );
}

/** Opens the app like after a refresh, with a token from an earlier login. */
function openLoggedIn(path: string, user = participant) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, 'old-token');
  server.use(http.get(url('/auth/me'), () => HttpResponse.json({ data: user })));
  return open(path);
}

function open(path: string) {
  return renderWithProviders(<AppRoutes />, { initialEntries: [path] });
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

async function fillLogin() {
  await userEvent.type(await screen.findByLabelText(/^Email/), 'asha@demo.test');
  await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
  window.localStorage.clear();
});

describe('login', () => {
  it.each([
    ['an organizer', organizer, 'Dashboard'],
    ['a participant', participant, 'Events'],
  ])('opens the start page of %s and saves the token', async (_who, user, page) => {
    server.use(http.post(url('/auth/login'), () => sessionOf(user)));
    open('/login');
    await fillLogin();
    expect(await heading(page)).toBeInTheDocument();
    expect(savedToken()).toBe('new-token');
  });

  it('shows the message of the API after a wrong login', async () => {
    server.use(
      http.post(url('/auth/login'), () =>
        apiError(401, 'INVALID_CREDENTIALS', 'The email or password is wrong.'),
      ),
    );
    open('/login');
    await fillLogin();
    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is wrong.');
    expect(screen.getByLabelText(/^Email/)).toHaveValue('asha@demo.test');
    expect(savedToken()).toBeNull();
  });

  it('shows a clear message when the API is not reachable', async () => {
    server.use(http.post(url('/auth/login'), () => HttpResponse.error()));
    open('/login');
    await fillLogin();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server');
  });

  it('names the empty fields and sends nothing', async () => {
    let requests = 0;
    server.use(
      http.post(url('/auth/login'), () => {
        requests += 1;
        return sessionOf(participant);
      }),
    );
    open('/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(requests).toBe(0);
  });
});

describe('signup', () => {
  async function fillSignup() {
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Asha Rao');
    await userEvent.type(screen.getByLabelText(/^Email/), 'asha@demo.test');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
  }
  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create account' }));

  it.each([
    [/participant/, Role.PARTICIPANT, 'Events'],
    [/organizer/, Role.ORGANIZER, 'Dashboard'],
  ])('creates an account with the role %s', async (label, role, page) => {
    let body: unknown;
    server.use(
      http.post(url('/auth/signup'), async ({ request }) => {
        body = await request.json();
        return sessionOf({ ...participant, role }, 201);
      }),
    );
    open('/signup');
    await fillSignup();
    await userEvent.click(screen.getByRole('radio', { name: label }));
    await submit();
    expect(await heading(page)).toBeInTheDocument();
    // Empty optional fields are left out.
    expect(body).toEqual({
      name: 'Asha Rao',
      email: 'asha@demo.test',
      password: 'Secret123',
      role,
    });
  });

  it('shows a used email at the email field', async () => {
    server.use(
      http.post(url('/auth/signup'), () =>
        apiError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.'),
      ),
    );
    open('/signup');
    await fillSignup();
    await submit();
    await waitFor(() =>
      expect(screen.getByLabelText(/^Email/)).toHaveAccessibleDescription(
        'An account with this email already exists.',
      ),
    );
  });

  it('checks the fields, also a filled optional one', async () => {
    open('/signup');
    await userEvent.type(await screen.findByLabelText(/^Password/), 'short');
    await userEvent.type(screen.getByLabelText(/^Phone/), '123');
    await submit();
    expect(await screen.findByText('Name must have at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Password must have at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText(/^Enter 10 to 15 digits/)).toBeInTheDocument();
  });
});

describe('protected pages', () => {
  it.each([
    '/',
    '/dashboard',
    '/events',
    '/events/1',
    '/events/1/register',
    '/organizer/events',
    '/organizer/events/new',
    '/organizer/events/1/edit',
    '/organizer/events/1/registrations',
  ])('%s leads to the login page', async (path) => {
    open(path);
    expect(await heading('Login')).toBeInTheDocument();
  });

  it('opens the wanted page after the login', async () => {
    server.use(http.post(url('/auth/login'), () => sessionOf(organizer)));
    open('/organizer/events');
    await fillLogin();
    expect(await heading('My events')).toBeInTheDocument();
  });

  it.each([
    ['/403', 'No access'],
    ['/unknown', 'Page not found'],
  ])('%s opens without a login', async (path, title) => {
    open(path);
    expect(await heading(title)).toBeInTheDocument();
  });
});

describe('pages of the other role', () => {
  it.each([
    ['/organizer/events', participant],
    ['/organizer/events/new', participant],
    ['/organizer/events/1/edit', participant],
    ['/organizer/events/1/registrations', participant],
    ['/events/1/register', organizer],
  ])('%s shows "No access" and leads back to the start page', async (path, user) => {
    openLoggedIn(path, user);
    expect(await heading('No access')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Go to start page' }));
    const startPage = user.role === Role.ORGANIZER ? 'Dashboard' : 'Events';
    expect(await heading(startPage)).toBeInTheDocument();
  });

  it('/dashboard sends participants to the events', async () => {
    openLoggedIn('/dashboard');
    expect(await heading('Events')).toBeInTheDocument();
  });

  it('stay closed when the login page was opened by such a URL', async () => {
    server.use(http.post(url('/auth/login'), () => sessionOf(participant)));
    open('/organizer/events');
    await fillLogin();
    expect(await heading('No access')).toBeInTheDocument();
  });

  it.each([
    ['/dashboard', 'Dashboard'],
    ['/organizer/events', 'My events'],
    ['/organizer/events/new', 'Create event'],
  ])('%s opens for organizers', async (path, title) => {
    openLoggedIn(path, organizer);
    expect(await heading(title)).toBeInTheDocument();
  });
});

describe('session', () => {
  it('is kept after a refresh', async () => {
    openLoggedIn('/events');
    expect(await heading('Events')).toBeInTheDocument();
    expect(screen.getByText('Asha Rao')).toBeInTheDocument();
  });

  it.each([
    ['/', 'Dashboard'],
    ['/login', 'Dashboard'],
  ])('leads from %s to the start page', async (path, title) => {
    openLoggedIn(path, organizer);
    expect(await heading(title)).toBeInTheDocument();
  });

  it('ends when the token has expired', async () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'expired');
    server.use(http.get(url('/auth/me'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')));
    open('/events');
    expect(await heading('Login')).toBeInTheDocument();
    expect(savedToken()).toBeNull();
  });

  it('ends when any later request says that the token is not valid', async () => {
    openLoggedIn('/events');
    await heading('Events');
    server.use(
      http.get(url('/dashboard'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')),
    );
    await expect(apiClient.get('/dashboard')).rejects.toThrow();
    expect(await heading('Login')).toBeInTheDocument();
    expect(savedToken()).toBeNull();
  });

  it('is kept when the API is not reachable, and Retry loads the user', async () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'old-token');
    server.use(http.get(url('/auth/me'), () => HttpResponse.error()));
    open('/events');
    expect(await screen.findByText('Your account could not be loaded.')).toBeInTheDocument();
    expect(savedToken()).toBe('old-token');

    server.use(http.get(url('/auth/me'), () => HttpResponse.json({ data: participant })));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await heading('Events')).toBeInTheDocument();
  });
});

describe('logout', () => {
  it.each([
    ['', () => new HttpResponse(null, { status: 204 })],
    [', even if the API fails', () => HttpResponse.error()],
  ])('removes the token and all loaded data%s', async (_case, answer) => {
    let authorization: string | null = null;
    server.use(
      http.post(url('/auth/logout'), ({ request }) => {
        authorization = request.headers.get('authorization');
        return answer();
      }),
    );
    const { queryClient } = openLoggedIn('/organizer/events', organizer);
    await heading('My events');
    queryClient.setQueryData(queryKeys.events.lists(), ['private']);

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await heading('Login')).toBeInTheDocument();
    expect(authorization).toBe('Bearer old-token');
    expect(savedToken()).toBeNull();
    expect(queryClient.getQueryData(queryKeys.events.lists())).toBeUndefined();
  });

  it('does not send the next user to the page of the last one', async () => {
    server.use(http.post(url('/auth/login'), () => sessionOf(participant)));
    openLoggedIn('/organizer/events', organizer);
    await heading('My events');
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await heading('Login');
    await fillLogin();
    expect(await heading('Events')).toBeInTheDocument();
  });
});
