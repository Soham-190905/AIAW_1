import { MemoryStore, rateLimit } from 'express-rate-limit';
import { AppError } from '../errors/AppError';

/** Exported so that tests can reset the counts. */
export const authRateLimitStore = new MemoryStore();

/** Login and signup share one count: 10 requests per minute and address. */
export const authRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: authRateLimitStore,
  handler: (_req, _res, next) => {
    next(new AppError('RATE_LIMITED'));
  },
});
