import {
  registrationListQuerySchema,
  type PagedResponse,
  type RegistrationDto,
} from '@event-portal/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/authenticate';
import * as service from './registrations.service';

export async function listRegistrations(
  req: Request<{ id: string }>,
  res: Response<PagedResponse<RegistrationDto>>,
) {
  const query = registrationListQuerySchema.parse(req.query);
  res.json(await service.listRegistrations(req.params.id, query, currentUser(req)));
}
