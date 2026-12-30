import { Alert, Link, Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useParams } from 'react-router';
import { queryKeys } from '../shared/api';
import { errorMessage } from '../features/auth/errorMessage';
import { fetchEvent } from '../features/events/eventsApi';
import { registrationBlock } from '../features/events/registrationBlock';
import { useAuth } from '../features/auth/useAuth';
import { RegistrationWizard } from '../features/registrations/RegistrationWizard/RegistrationWizard';
import { ErrorState, LoadingState, PageHeader } from '../shared/components';

export default function EventRegistrationPage() {
  const { id = '' } = useParams();
  const { status, user } = useAuth();
  const {
    data: event,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: queryKeys.events.detail(id),
    queryFn: () => fetchEvent(id),
    enabled: status === 'authenticated' && !!user && !!id,
  });
  const blockReason = event ? registrationBlock(event) : null;

  if (status !== 'authenticated' || !user) {
    return <LoadingState label="Loading your account" />;
  }

  return (
    <main>
      <Link
        component={RouterLink}
        to={`/events/${id}`}
        sx={{ mb: 2, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}
      >
        Back to event
      </Link>
      {event ? (
        blockReason ? (
          <Stack spacing={2}>
            <PageHeader title={event.name} />
            <Alert severity="warning">{blockReason}</Alert>
          </Stack>
        ) : (
          <RegistrationWizard user={user} event={event} />
        )
      ) : event === null ? (
        <PageHeader title="Event not found" description="It may have been deleted." />
      ) : error && !isFetching ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <LoadingState label="Loading event" />
      )}
    </main>
  );
}
