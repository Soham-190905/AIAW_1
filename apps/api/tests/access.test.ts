import { Role } from '@event-portal/shared';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createToken } from '../src/auth/token';
import { env } from '../src/config/env';
import { errorHandler } from '../src/errors/errorHandler';
import { prisma } from '../src/lib/prisma';
import { authenticate } from '../src/middleware/authenticate';
import { requireRole } from '../src/middleware/requireRole';
import { createOrganizer, createUser } from './helpers/data';
import { anonymous, as, withToken } from './helpers/request';

describe('authenticate', () => {
  it.each(['/auth/me', '/events', '/events/1/registrations', '/registrations/1', '/dashboard'])(
    'refuses %s without a token',
    async (path) => {
      const response = await anonymous.get(path);
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    },
  );

  it.each([
    ['is not a token', () => 'abc'],
    ['was changed', (id: string) => `${createToken(id).token}x`],
    ['has another secret', (id: string) => jwt.sign({}, 'x'.repeat(32), { subject: id })],
    ['has expired', (id: string) => jwt.sign({}, env.JWT_SECRET, { subject: id, expiresIn: -1 })],
    [
      'uses another algorithm',
      (id: string) => jwt.sign({}, env.JWT_SECRET, { subject: id, algorithm: 'HS512' }),
    ],
    ['is not signed', (id: string) => jwt.sign({}, '', { subject: id, algorithm: 'none' })],
    ['has no user', () => jwt.sign({}, env.JWT_SECRET)],
  ])('refuses a token that %s', async (_reason, createBadToken) => {
    const user = await createUser();
    const response = await withToken(createBadToken(user.id)).get('/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('refuses the token of a deleted user', async () => {
    const user = await createUser();
    await prisma.user.delete({ where: { id: user.id } });
    expect((await as(user).get('/auth/me')).status).toBe(401);
  });
});

describe('organizer endpoints', () => {
  // Add every new endpoint for organizers here.
  it.each([
    ['post', '/events'],
    ['put', '/events/1'],
    ['get', '/events/1/registrations'],
    ['get', '/dashboard'],
  ] as const)('%s %s needs a login and the organizer role', async (method, path) => {
    const withoutLogin = await anonymous[method](path);
    expect(withoutLogin.status).toBe(401);
    expect(withoutLogin.body.error.code).toBe('UNAUTHENTICATED');

    const asParticipant = await as(await createUser())[method](path);
    expect(asParticipant.status).toBe(403);
    expect(asParticipant.body.error.code).toBe('FORBIDDEN');
  });
});

describe('requireRole', () => {
  const organizerApp = express();
  organizerApp.get('/', authenticate, requireRole(Role.ORGANIZER), (_req, res) => {
    res.json({ ok: true });
  });
  organizerApp.use(errorHandler);

  const openAs = (user: { id: string }) =>
    request(organizerApp)
      .get('/')
      .set('Authorization', `Bearer ${createToken(user.id).token}`);

  it('allows the right role and refuses the other one', async () => {
    expect((await openAs(await createOrganizer())).status).toBe(200);

    const response = await openAs(await createUser());
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('uses the current role from the database', async () => {
    const user = await createOrganizer();
    await prisma.user.update({ where: { id: user.id }, data: { role: Role.PARTICIPANT } });
    expect((await openAs(user)).status).toBe(403);
  });
});
