import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppError } from '../src/errors/AppError';
import { errorHandler } from '../src/errors/errorHandler';
import { requestId } from '../src/middleware/requestId';

function requestThatFailsWith(fail: () => unknown) {
  const app = express();
  app.use(requestId);
  app.get('/', async () => {
    await fail();
  });
  app.use(errorHandler);
  return request(app).get('/');
}

describe('errorHandler', () => {
  it('uses the status and message of an AppError', async () => {
    const response = await requestThatFailsWith(() => {
      throw new AppError('EVENT_FULL');
    });
    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'EVENT_FULL',
      message: 'This event has no seats left.',
      details: [],
    });
  });

  it('lists every wrong field of a validation error', async () => {
    const schema = z.object({ name: z.string('Name is required'), age: z.number('Not a number') });
    const response = await requestThatFailsWith(() => schema.parse({}));
    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'name', message: 'Name is required' },
        { field: 'age', message: 'Not a number' },
      ],
    });
  });

  it('hides the reason of an unexpected error', async () => {
    const response = await requestThatFailsWith(() => {
      throw new Error('internal detail');
    });
    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(response.text).not.toContain('internal detail');
  });
});
