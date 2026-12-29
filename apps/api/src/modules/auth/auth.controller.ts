import {
  loginSchema,
  signupSchema,
  type ItemResponse,
  type SessionDto,
  type UserDto,
} from '@event-portal/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/authenticate';
import * as service from './auth.service';

export async function signup(req: Request, res: Response<ItemResponse<SessionDto>>): Promise<void> {
  const session = await service.signup(signupSchema.parse(req.body));
  res.status(201).json({ data: session });
}

export async function login(req: Request, res: Response<ItemResponse<SessionDto>>): Promise<void> {
  const session = await service.login(loginSchema.parse(req.body));
  res.json({ data: session });
}

export function me(req: Request, res: Response<ItemResponse<UserDto>>): void {
  res.json({ data: currentUser(req) });
}

/** The API stores no sessions. The web app ends the session by deleting its token. */
export function logout(_req: Request, res: Response): void {
  res.status(204).end();
}
