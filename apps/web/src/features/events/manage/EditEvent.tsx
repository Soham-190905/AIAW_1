import {
  ERRORS,
  updateEventSchema,
  type EventDto,
  type UpdateEventInput,
} from '@event-portal/shared';
import { Alert } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router';
import { queryKeys } from '../../../shared/api';
import { EmptyState, ErrorState, LoadingState } from '../../../shared/components';
import { useNotify } from '../../../shared/hooks/useNotify';
import { errorMessage } from '../../auth/errorMessage';
import { useAuth } from '../../auth/useAuth';
import { fetchEvent } from '../eventsApi';
import { EventForm } from './EventForm';
import { isEditable } from './isEditable';
import { useUpdateEvent } from './useSaveEvent';

export function EditEvent({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const {
    data: event,
    error,
    isFetching,
    isFetchedAfterMount,
    refetch,
  } = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () => fetchEvent(eventId),
    // Nothing is loaded again while the form is open, so typed text can't get lost.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (error && !isFetching) {
    return <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />;
  }
  // An event from another page can be outdated, so the form waits for the current one.
  if (error || event === undefined || !isFetchedAfterMount) {
    return <LoadingState label="Loading event" />;
  }
  if (event === null) {
    return <EmptyState title="Event not found" description="It may have been deleted." />;
  }
  if (event.organizer.id !== user?.id) return <Navigate to="/403" replace />;
  if (!isEditable(event)) {
    return <Alert severity="info">{ERRORS.EVENT_NOT_EDITABLE.message}</Alert>;
  }
  return <EditForm event={event} />;
}

function EditForm({ event }: { event: EventDto }) {
  const navigate = useNavigate();
  const { success } = useNotify();
  const { mutateAsync } = useUpdateEvent(event.id);
  const detailsPath = `/events/${event.id}`;

  const save = async (input: UpdateEventInput) => {
    await mutateAsync(input);
    success('Changes saved.');
    await navigate(detailsPath);
  };

  return (
    <EventForm
      schema={updateEventSchema}
      event={event}
      submitLabel="Save changes"
      discardLabel="Discard changes"
      discardTo={detailsPath}
      onSave={save}
    />
  );
}
