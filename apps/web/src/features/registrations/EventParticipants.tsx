import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { ErrorState, LoadingState } from '../../shared/components';
import { EventSummary } from './EventSummary';
import { ParticipantList } from './ParticipantList';
import { fetchEvent } from './registrationsApi';

/** The event and its participants. Without the event there is nothing to list. */
export function EventParticipants({ eventId }: { eventId: string }) {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () => fetchEvent(eventId),
    retry: false,
  });

  if (data) {
    return (
      <>
        <EventSummary event={data} />
        <ParticipantList eventId={eventId} />
      </>
    );
  }
  if (error && !isFetching) {
    return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  }
  return <LoadingState label="Loading event" />;
}
