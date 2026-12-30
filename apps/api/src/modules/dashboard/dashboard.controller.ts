import type { DashboardDto, ItemResponse } from '@event-portal/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/authenticate';
import * as service from './dashboard.service';

export async function getDashboard(req: Request, res: Response<ItemResponse<DashboardDto>>) {
  res.json({ data: await service.getDashboard(currentUser(req)) });
}
