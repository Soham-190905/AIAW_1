import {
  ERRORS,
  EventStatus,
  updateEventSchema,
  type EventDto,
  type UpdateEventInput,
} from '@event-portal/shared';
import { Alert } from '@mui/material';
import { Navigate, useNavigate, useParams } from 'react-router';
import { ErrorState, LoadingState, PageHeader } from '../../../shared/components';
import { useNotify } from '../../../shared/hooks/useNotify';
import { useEventToEdit, useUpdateEvent } from './api';
import { EventForm } from './EventForm';
import { toFormValues } from './eventFormValues';
import { isEditable } from './isEditable';

function EditEventForm({ event }: { event: EventDto }) {
  const navigate = useNavigate();
  const { success } = useNotify();
  const updateEvent = useUpdateEvent(event.id);

  const save = async (input: UpdateEventInput) => {
    const updated = await updateEvent.mutateAsync(input);
    success(`"${updated.name}" was saved.`);
    await navigate('/organizer/events');
  };

  return (
    <EventForm
      schema={updateEventSchema}
      defaultValues={toFormValues(event)}
      submitLabel="Save changes"
      startLocked={event.status === EventStatus.ONGOING}
      activeRegistrations={event.activeRegistrations}
      onSave={save}
    />
  );
}

function EditEventContent({ id }: { id: string }) {
  const { event, user } = useEventToEdit(id);

  const error = event.error ?? user.error;
  if (error) {
    const retry = () => {
      if (event.isError) void event.refetch();
      if (user.isError) void user.refetch();
    };
    return <ErrorState message={error.message} onRetry={retry} />;
  }
  // Cached data can be outdated, so the form waits for the current event and user.
  const isCurrent = event.isFetchedAfterMount && user.isFetchedAfterMount;
  if (!isCurrent || !event.data || !user.data) return <LoadingState label="Loading event" />;

  if (event.data.organizer.id !== user.data.id) return <Navigate to="/403" replace />;
  if (!isEditable(event.data)) {
    return <Alert severity="info">{ERRORS.EVENT_NOT_EDITABLE.message}</Alert>;
  }
  return <EditEventForm event={event.data} />;
}

export function EditEventPage() {
  const { id = '' } = useParams();
  return (
    <main>
      <PageHeader title="Edit event" />
      <EditEventContent key={id} id={id} />
    </main>
  );
}
