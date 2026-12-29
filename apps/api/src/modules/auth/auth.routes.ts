import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authRateLimit } from '../../middleware/rateLimit';
import * as controller from './auth.controller';

export const authRouter = Router();

authRouter.post('/signup', authRateLimit, controller.signup);
authRouter.post('/login', authRateLimit, controller.login);
authRouter.get('/me', authenticate, controller.me);
authRouter.post('/logout', authenticate, controller.logout);
