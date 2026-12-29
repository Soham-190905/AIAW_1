import { Role } from '@event-portal/shared';
import bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { createUser, TEST_PASSWORD } from './helpers/data';
import { anonymous, as, withToken } from './helpers/request';

const newUser = {
  name: 'Asha Rao',
  email: 'asha@demo.test',
  password: 'Secret123',
  role: Role.PARTICIPANT,
};

describe('POST /auth/signup', () => {
  it.each([Role.PARTICIPANT, Role.ORGANIZER])('creates a %s who is logged in', async (role) => {
    const response = await anonymous.post('/auth/signup').send({ ...newUser, role });
    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      token: expect.any(String),
      expiresAt: expect.any(String),
      user: {
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@demo.test',
        role,
        phone: null,
        organization: null,
        designation: null,
      },
    });

    const me = await withToken(response.body.data.token).get('/auth/me');
    expect(me.body.data).toEqual(response.body.data.user);
  });

  it('saves the optional fields', async () => {
    const optional = { phone: '+911234567890', organization: 'Acme', designation: 'Engineer' };
    const response = await anonymous.post('/auth/signup').send({ ...newUser, ...optional });
    expect(response.body.data.user).toMatchObject(optional);
  });

  it('stores the password only as a hash', async () => {
    await anonymous.post('/auth/signup').send(newUser);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: newUser.email } });
    expect(user.passwordHash).not.toContain(newUser.password);
    expect(await bcrypt.compare(newUser.password, user.passwordHash)).toBe(true);
  });

  it('refuses a used email, also in other letter case', async () => {
    await createUser({ email: newUser.email });
    const response = await anonymous
      .post('/auth/signup')
      .send({ ...newUser, email: 'ASHA@demo.test' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('names the wrong fields', async () => {
    const response = await anonymous
      .post('/auth/signup')
      .send({ ...newUser, email: 'asha', password: 'short1', role: 'ADMIN' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const fields = response.body.error.details.map(({ field }: { field: string }) => field);
    expect(fields.sort()).toEqual(['email', 'password', 'role']);
  });
});

describe('POST /auth/login', () => {
  it('answers with a session that is valid for 8 hours', async () => {
    const user = await createUser();
    const response = await anonymous
      .post('/auth/login')
      .send({ email: user.email.toUpperCase(), password: TEST_PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(user.id);

    const hoursLeft = (Date.parse(response.body.data.expiresAt) - Date.now()) / 3_600_000;
    expect(hoursLeft).toBeCloseTo(8, 1);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const user = await createUser();
    const compare = vi.spyOn(bcrypt, 'compare');
    const wrongPassword = await anonymous
      .post('/auth/login')
      .send({ email: user.email, password: 'Wrong1234' });
    const unknownEmail = await anonymous
      .post('/auth/login')
      .send({ email: 'nobody@demo.test', password: 'Wrong1234' });

    for (const response of [wrongPassword, unknownEmail]) {
      expect(response.status).toBe(401);
      expect(response.body.error).toEqual({
        code: 'INVALID_CREDENTIALS',
        message: 'The email or password is wrong.',
        details: [],
        requestId: expect.any(String),
      });
    }
    // Both compare a hash, so the time doesn't show which emails exist.
    expect(compare).toHaveBeenCalledTimes(2);
    compare.mockRestore();
  });
});

describe('GET /auth/me', () => {
  it('answers with the user', async () => {
    const user = await createUser({ name: 'Ravi Shah' });
    const response = await as(user).get('/auth/me');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: user.id, name: 'Ravi Shah' });
  });
});

describe('POST /auth/logout', () => {
  it('answers 204, and 401 without a login', async () => {
    const response = await as(await createUser()).post('/auth/logout');
    expect(response.status).toBe(204);
    expect(response.body).toEqual({});
    expect((await anonymous.post('/auth/logout')).status).toBe(401);
  });
});

describe('password hash', () => {
  it('is in no response', async () => {
    const responses = [
      await anonymous.post('/auth/signup').send(newUser),
      await anonymous
        .post('/auth/login')
        .send({ email: newUser.email, password: newUser.password }),
      await as(await createUser()).get('/auth/me'),
    ];
    for (const response of responses) {
      expect(response.ok).toBe(true);
      expect(response.text).not.toMatch(/passwordHash|password_hash|\$2[aby]\$/);
    }
  });
});

describe('rate limit', () => {
  it('refuses the 11th login or signup in a minute', async () => {
    for (let count = 0; count < 5; count += 1) {
      expect((await anonymous.post('/auth/login').send({})).status).toBe(400);
      expect((await anonymous.post('/auth/signup').send({})).status).toBe(400);
    }
    const response = await anonymous.post('/auth/login').send({});
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  });
});
