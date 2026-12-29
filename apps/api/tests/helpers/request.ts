import request from 'supertest';
import { app } from '../../src/app';
import { createToken } from '../../src/auth/token';

const BASE_PATH = '/api/v1';

/** Sends requests without a login. Paths start after `/api/v1`. */
export const anonymous = {
  get: (path: string) => request(app).get(BASE_PATH + path),
  post: (path: string) => request(app).post(BASE_PATH + path),
  put: (path: string) => request(app).put(BASE_PATH + path),
  delete: (path: string) => request(app).delete(BASE_PATH + path),
};

/** Sends requests with this token. */
export function withToken(token: string) {
  const header = `Bearer ${token}`;
  return {
    get: (path: string) => anonymous.get(path).set('Authorization', header),
    post: (path: string) => anonymous.post(path).set('Authorization', header),
    put: (path: string) => anonymous.put(path).set('Authorization', header),
    delete: (path: string) => anonymous.delete(path).set('Authorization', header),
  };
}

/** Sends requests as this user, for example `as(organizer).get('/events')`. */
export const as = (user: { id: string }) => withToken(createToken(user.id).token);
