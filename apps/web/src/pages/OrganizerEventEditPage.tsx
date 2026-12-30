import { useParams } from 'react-router';
import { BackLink } from '../features/events/manage/BackLink';
import { EditEvent } from '../features/events/manage/EditEvent';
import { PageHeader } from '../shared/components';

export default function OrganizerEventEditPage() {
  const { id = '' } = useParams();
  return (
    <main>
      <BackLink to={`/events/${id}`} label="Back to event" />
      <PageHeader title="Edit event" />
      {/* The key starts again for another event, so the form never keeps values of the last one. */}
      <EditEvent key={id} eventId={id} />
    </main>
  );
}
