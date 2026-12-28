import type { RequestHandler } from 'express';
import { logger } from './lib/logger';

export function healthHandler(pingDatabase: () => Promise<unknown>): RequestHandler {
  return async (_req, res) => {
    try {
      await pingDatabase();
      res.json({ status: 'ok', db: 'up' });
    } catch (error) {
      logger.error({ err: error }, 'The database is not available');
      res.status(503).json({ status: 'error', db: 'down' });
    }
  };
}
