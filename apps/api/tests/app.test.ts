import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { healthHandler } from '../src/health';

describe('GET /health', () => {
  it('answers when the database is up', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('answers 503 when the database is down', async () => {
    const broken = express().get(
      '/health',
      healthHandler(() => Promise.reject(new Error('no connection'))),
    );
    const response = await request(broken).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
  });
});

describe('app', () => {
  it('answers an unknown path in the error format, with the request ID from the header', async () => {
    const response = await request(app).get('/api/v1/unknown');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'This item does not exist.',
        details: [],
        requestId: response.headers['x-request-id'],
      },
    });
    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('answers broken JSON with VALIDATION_ERROR', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('allows only the web app as origin', async () => {
    const response = await request(app).get('/health').set('Origin', 'http://example.com');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
