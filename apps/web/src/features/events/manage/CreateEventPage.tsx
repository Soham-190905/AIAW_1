import { createEventSchema, type CreateEventInput } from '@event-portal/shared';
import { useNavigate } from 'react-router';
import { PageHeader } from '../../../shared/components';
import { useNotify } from '../../../shared/hooks/useNotify';
import { useCreateEvent } from './api';
import { EventForm } from './EventForm';
import { emptyEvent } from './eventFormValues';

export function CreateEventPage() {
  const navigate = useNavigate();
  const { success } = useNotify();
  const createEvent = useCreateEvent();

  const save = async (input: CreateEventInput) => {
    const event = await createEvent.mutateAsync(input);
    success(`"${event.name}" was created.`);
    await navigate('/organizer/events');
  };

  return (
    <main>
      <PageHeader title="Create event" />
      <EventForm
        schema={createEventSchema}
        defaultValues={emptyEvent}
        submitLabel="Create event"
        onSave={save}
      />
    </main>
  );
}
