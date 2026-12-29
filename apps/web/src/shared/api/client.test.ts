import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { server } from '../../test/mocks/server';
import { apiClient, ApiError, AUTH_TOKEN_KEY } from './client';

describe('apiClient', () => {
  beforeEach(() => {
    apiClient.defaults.adapter = 'fetch';
  });

  afterEach(() => {
    apiClient.defaults.adapter = undefined;
    window.localStorage.clear();
  });

  it('adds the stored bearer token to requests', async () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'test-token');
    let authorization: string | null = null;
    server.use(
      http.get(`${env.VITE_API_BASE_URL}/auth/me`, ({ request }) => {
        authorization = request.headers.get('authorization');
        return HttpResponse.json({ data: {} });
      }),
    );

    await apiClient.get('/auth/me');

    expect(authorization).toBe('Bearer test-token');
  });

  it('normalizes API failures into ApiError', async () => {
    server.use(
      http.get(`${env.VITE_API_BASE_URL}/events/missing`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'NOT_FOUND',
              message: 'Event not found.',
              details: [],
              requestId: 'request-123',
            },
          },
          { status: 404 },
        ),
      ),
    );

    await expect(apiClient.get('/events/missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
      message: 'Event not found.',
      requestId: 'request-123',
    } satisfies Partial<ApiError>);
  });
});
