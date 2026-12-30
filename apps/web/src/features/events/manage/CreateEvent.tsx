import { createEventSchema, type CreateEventInput } from '@event-portal/shared';
import { useNavigate } from 'react-router';
import { useNotify } from '../../../shared/hooks/useNotify';
import { EventForm } from './EventForm';
import { useCreateEvent } from './useSaveEvent';

export function CreateEvent() {
  const navigate = useNavigate();
  const { success } = useNotify();
  const { mutateAsync } = useCreateEvent();

  const save = async (input: CreateEventInput) => {
    const { id } = await mutateAsync(input);
    success('Event created.');
    await navigate(`/events/${id}`);
  };

  return (
    <EventForm
      schema={createEventSchema}
      submitLabel="Create event"
      discardLabel="Discard"
      discardTo="/organizer/events"
      onSave={save}
    />
  );
}
