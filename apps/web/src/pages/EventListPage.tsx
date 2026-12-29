import { EventList } from '../features/events/EventList';
import { PageHeader } from '../shared/components';

export default function EventListPage() {
  return (
    <main>
      <PageHeader title="Events" />
      <EventList />
    </main>
  );
}
