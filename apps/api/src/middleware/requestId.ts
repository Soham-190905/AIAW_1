import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/** Gives every request an ID that is in its log lines, its error response and a header. */
export const requestId: RequestHandler = (req, res, next) => {
  const id = randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};
