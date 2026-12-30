import type { Role } from '@event-portal/shared';
import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from './useAuth';

interface RequireRoleProps {
  role: Role;
  /** What users with another role get instead of the page. */
  fallback: ReactNode;
}

/**
 * Shows the pages inside it only to users with this role. Use it inside `RequireAuth`.
 * It only hides the pages. The API checks the role again for every request.
 */
export function RequireRole({ role, fallback }: RequireRoleProps) {
  const { user } = useAuth();
  return user?.role === role ? <Outlet /> : fallback;
}
