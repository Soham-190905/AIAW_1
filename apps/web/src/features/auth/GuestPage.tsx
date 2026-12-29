import { Box, Link, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Navigate, Link as RouterLink, useLocation } from 'react-router';
import { LoadingState, PageHeader } from '../../shared/components';
import { homePath, type LoginState } from './navigation';
import { useAuth } from './useAuth';

interface GuestPageProps {
  title: string;
  /** Link to the other page: from login to signup, or back. */
  other: { question: string; label: string; to: string };
  children: ReactNode;
}

/** Frame of the login and signup page. Leaves the page as soon as there is a session. */
export function GuestPage({ title, other, children }: GuestPageProps) {
  const { status, user } = useAuth();
  const state = useLocation().state as LoginState | null;

  if (user) return <Navigate to={state?.from ?? homePath(user.role)} replace />;
  if (status === 'loading') return <LoadingState label="Loading your account" />;

  return (
    <Box component="main" sx={{ maxWidth: 440, mx: 'auto' }}>
      <PageHeader title={title} />
      {children}
      <Typography sx={{ mt: 3 }}>
        {other.question}{' '}
        <Link component={RouterLink} to={other.to} state={state}>
          {other.label}
        </Link>
      </Typography>
    </Box>
  );
}
