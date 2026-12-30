import { Role } from '@event-portal/shared';
import { Router } from 'express';
import { requireRole } from '../../middleware/requireRole';
import * as controller from './dashboard.controller';

export const dashboardRouter = Router();

dashboardRouter.get('/', requireRole(Role.ORGANIZER), controller.getDashboard);
