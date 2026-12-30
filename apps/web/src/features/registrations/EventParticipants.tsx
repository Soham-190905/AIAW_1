import { useQuery } from '@tanstack/react-query';
import { ErrorState, LoadingState } from '../../shared/components';
import { EventSummary } from './EventSummary';
import { ExportHint } from './ExportCsv';
import { ParticipantList } from './ParticipantList';
import { eventQuery } from './participantsQuery';

/** The event and its participants. Without the event there is nothing to list. */
export function EventParticipants({ eventId }: { eventId: string }) {
  const { data, error, isFetching, refetch } = useQuery(eventQuery(eventId));

  if (data) {
    return (
      <>
        <EventSummary event={data} />
        <ExportHint eventId={eventId} />
        <ParticipantList event={data} />
      </>
    );
  }
  if (error && !isFetching) {
    return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  }
  return <LoadingState label="Loading event" />;
}
