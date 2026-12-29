import { Router } from 'express';
import * as controller from './events.controller';

export const eventsRouter = Router();

eventsRouter.get('/', controller.listEvents);
eventsRouter.get('/:id', controller.getEvent);
