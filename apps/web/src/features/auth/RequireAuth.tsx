import { Navigate, Outlet, useLocation } from 'react-router';
import { ErrorState, LoadingState } from '../../shared/components';
import type { LoginState } from './navigation';
import { useAuth } from './useAuth';

/** Shows the pages inside it only to logged-in users. Others are sent to the login page. */
export function RequireAuth() {
  const { status, retry } = useAuth();
  const { pathname, search, hash } = useLocation();

  switch (status) {
    case 'authenticated':
      return <Outlet />;
    case 'loading':
      return <LoadingState label="Loading your account" />;
    case 'error':
      return <ErrorState message="Your account could not be loaded." onRetry={retry} />;
    case 'anonymous': {
      const state: LoginState = { from: { pathname, search, hash } };
      return <Navigate to="/login" replace state={state} />;
    }
  }
}
