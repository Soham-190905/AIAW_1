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
