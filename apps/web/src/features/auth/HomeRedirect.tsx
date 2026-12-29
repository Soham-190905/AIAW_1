import { Navigate } from 'react-router';
import { homePath } from './navigation';
import { useAuth } from './useAuth';

/** Sends a logged-in user from `/` to their start page. */
export function HomeRedirect() {
  const { user } = useAuth();
  return user && <Navigate to={homePath(user.role)} replace />;
}
