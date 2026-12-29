import { authHandlers } from './auth';
import { eventHandlers } from './events';
import { registrationHandlers } from './registrations';
import { http, HttpResponse } from 'msw';
import { env } from '../../../config/env';

const preflightHandler = http.options(
  `${env.VITE_API_BASE_URL}/*`,
  () =>
    new HttpResponse(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      },
    }),
);

export const handlers = [
  preflightHandler,
  ...authHandlers,
  ...eventHandlers,
  ...registrationHandlers,
];
