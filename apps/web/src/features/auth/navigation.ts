import { Role } from '@event-portal/shared';
import type { Location } from 'react-router';

/** Where users start after a login. */
export function homePath(role: Role): string {
  return role === Role.ORGANIZER ? '/dashboard' : '/events';
}

/** Remembers in the router state which page the visitor wanted before the login. */
export interface LoginState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>;
}
