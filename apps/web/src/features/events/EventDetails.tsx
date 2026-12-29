import type { EventDetailsDto } from '@event-portal/shared';
import { Box, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { ErrorState, LoadingState, PageHeader, StatusChip } from '../../shared/components';
import { errorMessage } from '../auth/errorMessage';
import { fetchEvent } from './eventsApi';
import { CATEGORY_LABELS, eventDates } from './eventText';
import { RegistrationPanel } from './RegistrationPanel';

export function EventDetails({ eventId }: { eventId: string }) {
  const {
    data: event,
    error,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () => fetchEvent(eventId),
  });

  // `null`: the event doesn't exist. `undefined`: it isn't loaded yet, or loading failed.
  if (event) return <LoadedEvent event={event} />;
  if (event === null) {
    return <PageHeader title="Event not found" description="It may have been deleted." />;
  }
  return (
    <>
      <PageHeader title="Event details" />
      {error && !isFetching ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <LoadingState label="Loading event" />
      )}
    </>
  );
}

function LoadedEvent({ event }: { event: EventDetailsDto }) {
  return (
    <Box sx={{ overflowWrap: 'anywhere' }}>
      <PageHeader title={event.name} actions={<StatusChip status={event.status} />} />
      <Box
        sx={{
          display: 'grid',
          gap: 4,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
        }}
      >
        <Box component="section">
          <Typography component="h2" variant="h2">
            About this event
          </Typography>
          <Typography sx={{ mt: 1, maxWidth: '62ch', whiteSpace: 'pre-line' }}>
            {event.description}
          </Typography>
          <Box component="dl" sx={{ mt: 3, mb: 0 }}>
            <Fact label="Date" value={eventDates(event)} />
            <Fact label="Venue" value={event.venue} />
            <Fact label="Category" value={CATEGORY_LABELS[event.category]} />
            <Fact label="Organizer" value={event.organizer.name} />
            {event.cancellationReason && (
              <Fact label="Reason for cancelling" value={event.cancellationReason} />
            )}
          </Box>
        </Box>
        <RegistrationPanel event={event} />
      </Box>
    </Box>
  );
}

/** One line of the facts: a label and its value. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" sx={{ m: 0 }}>
        {value}
      </Typography>
    </Box>
  );
}
