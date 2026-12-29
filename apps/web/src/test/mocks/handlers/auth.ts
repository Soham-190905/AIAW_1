import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

const user = {
  id: 'demo-participant',
  name: 'Alex Morgan',
  email: 'participant@example.test',
  role: 'PARTICIPANT',
  phone: null,
  organization: null,
  designation: null,
};

const session = {
  token: 'mock-access-token',
  expiresAt: '2027-12-31T23:59:59.000Z',
  user,
};

export const authHandlers = [
  http.post(`${env.VITE_API_BASE_URL}/auth/login`, () => HttpResponse.json({ data: session })),
  http.post(`${env.VITE_API_BASE_URL}/auth/signup`, () =>
    HttpResponse.json({ data: session }, { status: 201 }),
  ),
  http.get(`${env.VITE_API_BASE_URL}/auth/me`, () => HttpResponse.json({ data: user })),
  http.post(`${env.VITE_API_BASE_URL}/auth/logout`, () => new HttpResponse(null, { status: 204 })),
];
