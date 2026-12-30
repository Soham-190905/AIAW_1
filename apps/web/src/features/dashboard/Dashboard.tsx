import { Stack } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { EmptyState, ErrorState, LoadingState } from '../../shared/components';
import { errorMessage } from '../auth/errorMessage';
import { fetchDashboard } from './dashboardApi';
import { RegistrationsChart } from './RegistrationsChart';
import { StatCards } from './StatCards';
import { UpcomingEvents } from './UpcomingEvents';

/** Loads the numbers of the organizer's own events and shows them in three parts. */
export function Dashboard() {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.dashboard.all(),
    queryFn: fetchDashboard,
  });

  if (!data) {
    return error && !isFetching ? (
      <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
    ) : (
      <LoadingState label="Loading dashboard" />
    );
  }
  if (data.stats.totalEvents === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="Create your first event and its numbers will appear here."
      />
    );
  }
  return (
    <Stack spacing={5}>
      <StatCards stats={data.stats} />
      <UpcomingEvents events={data.upcomingEvents} />
      <RegistrationsChart events={data.registrationsPerEvent} />
    </Stack>
  );
}
