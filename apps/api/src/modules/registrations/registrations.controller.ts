import {
  registrationSchema,
  registrationListQuerySchema,
  type ItemResponse,
  type PagedResponse,
  type RegistrationInput,
  type RegistrationDto,
} from '@event-portal/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/authenticate';
import * as service from './registrations.service';

/** The export has the same filters and sorting as the list, but no pages. */
const exportQuerySchema = registrationListQuerySchema.omit({ page: true, pageSize: true });

export async function createRegistration(
  req: Request<{ id: string }, ItemResponse<RegistrationDto>, RegistrationInput>,
  res: Response<ItemResponse<RegistrationDto>>,
) {
  const input = registrationSchema.parse(req.body);
  const registration = await service.createRegistration(req.params.id, input, currentUser(req));
  res.status(201).json({ data: registration });
}

export async function listRegistrations(
  req: Request<{ id: string }>,
  res: Response<PagedResponse<RegistrationDto>>,
) {
  const query = registrationListQuerySchema.parse(req.query);
  res.json(await service.listRegistrations(req.params.id, query, currentUser(req)));
}

export async function exportRegistrations(req: Request<{ id: string }>, res: Response<string>) {
  const query = exportQuerySchema.parse(req.query);
  const csv = await service.exportRegistrations(req.params.id, query, currentUser(req));
  res.type('text/csv').attachment('registrations.csv').send(csv);
}

export async function cancelRegistration(
  req: Request<{ id: string }>,
  res: Response<ItemResponse<RegistrationDto>>,
) {
  res.json({ data: await service.cancelRegistration(req.params.id, currentUser(req)) });
}
