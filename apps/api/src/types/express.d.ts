import type { UserDto } from '@event-portal/shared';

declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticate`. Read it with `currentUser(req)`. */
      user?: UserDto;
    }
  }
}
