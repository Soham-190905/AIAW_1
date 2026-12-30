import { Role } from '@event-portal/shared';
import { Router } from 'express';
import { requireRole } from '../../middleware/requireRole';
import * as controller from './registrations.controller';

/** Mounted at the base URL: its paths start with /events/:id/registrations and /registrations. */
export const registrationsRouter = Router();

registrationsRouter.post(
  '/events/:id/registrations',
  requireRole(Role.PARTICIPANT),
  controller.createRegistration,
);
registrationsRouter.get(
  '/events/:id/registrations',
  requireRole(Role.ORGANIZER),
  controller.listRegistrations,
);
