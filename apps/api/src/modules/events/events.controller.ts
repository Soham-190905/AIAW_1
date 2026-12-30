import {
  cancelEventSchema,
  createEventSchema,
  eventListQuerySchema,
  updateEventSchema,
  type EventDetailsDto,
  type EventDto,
  type ItemResponse,
  type PagedResponse,
} from '@event-portal/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/authenticate';
import * as service from './events.service';

/** Search, filters and sorting are added in T13. */
const listQuerySchema = eventListQuerySchema.pick({ page: true, pageSize: true, owner: true });

export async function listEvents(req: Request, res: Response<PagedResponse<EventDto>>) {
  res.json(await service.listEvents(listQuerySchema.parse(req.query), currentUser(req)));
}

export async function getEvent(
  req: Request<{ id: string }>,
  res: Response<ItemResponse<EventDetailsDto>>,
) {
  res.json({ data: await service.getEvent(req.params.id, currentUser(req)) });
}

export async function createEvent(req: Request, res: Response<ItemResponse<EventDto>>) {
  const event = await service.createEvent(createEventSchema.parse(req.body), currentUser(req));
  res.status(201).json({ data: event });
}

export async function updateEvent(
  req: Request<{ id: string }>,
  res: Response<ItemResponse<EventDto>>,
) {
  const input = updateEventSchema.parse(req.body);
  res.json({ data: await service.updateEvent(req.params.id, input, currentUser(req)) });
}

export async function cancelEvent(
  req: Request<{ id: string }>,
  res: Response<ItemResponse<EventDto>>,
) {
  // The reason is optional, so the request can also come without a body.
  const input = cancelEventSchema.parse(req.body ?? {});
  res.json({ data: await service.cancelEvent(req.params.id, input, currentUser(req)) });
}

export async function deleteEvent(req: Request<{ id: string }>, res: Response<void>) {
  await service.deleteEvent(req.params.id, currentUser(req));
  res.status(204).end();
}
