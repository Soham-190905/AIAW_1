import { BackLink } from '../features/events/manage/BackLink';
import { CreateEvent } from '../features/events/manage/CreateEvent';
import { PageHeader } from '../shared/components';

export default function OrganizerEventCreatePage() {
  return (
    <main>
      <BackLink to="/organizer/events" label="Back to my events" />
      <PageHeader title="Create event" />
      <CreateEvent />
    </main>
  );
}
