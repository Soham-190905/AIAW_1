import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './errors/errorHandler';
import { notFoundHandler } from './errors/notFoundHandler';
import { healthHandler } from './health';
import { prisma } from './lib/prisma';
import { authenticate } from './middleware/authenticate';
import { requestId } from './middleware/requestId';
import { requestLog } from './middleware/requestLog';
import { authRouter } from './modules/auth/auth.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { eventsRouter } from './modules/events/events.routes';
import { registrationsRouter } from './modules/registrations/registrations.routes';

const BASE_PATH = '/api/v1';

/** The app without `listen`, so tests can load it alone. */
export const app = express();

app.use(requestId);
app.use(requestLog);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

app.get(
  '/health',
  healthHandler(() => prisma.$queryRaw`SELECT 1 AS ok`),
);
app.use(`${BASE_PATH}/auth`, authRouter);

// Everything below needs a login.
app.use(
  [`${BASE_PATH}/events`, `${BASE_PATH}/registrations`, `${BASE_PATH}/dashboard`],
  authenticate,
);
app.use(`${BASE_PATH}/events`, eventsRouter);
app.use(`${BASE_PATH}/dashboard`, dashboardRouter);
app.use(BASE_PATH, registrationsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
