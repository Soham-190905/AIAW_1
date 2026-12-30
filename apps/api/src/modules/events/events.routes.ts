import { Role } from '@event-portal/shared';
import { Router } from 'express';
import { requireRole } from '../../middleware/requireRole';
import * as controller from './events.controller';

export const eventsRouter = Router();

eventsRouter.get('/', controller.listEvents);
eventsRouter.get('/:id', controller.getEvent);
eventsRouter.post('/', requireRole(Role.ORGANIZER), controller.createEvent);
eventsRouter.put('/:id', requireRole(Role.ORGANIZER), controller.updateEvent);
eventsRouter.post('/:id/cancel', requireRole(Role.ORGANIZER), controller.cancelEvent);
eventsRouter.delete('/:id', requireRole(Role.ORGANIZER), controller.deleteEvent);
