import { Link } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import { EventDetails } from '../features/events/EventDetails';

export default function EventDetailsPage() {
  const { id = '' } = useParams();
  return (
    <main>
      <Link component={RouterLink} to="/events" sx={{ display: 'inline-block', mb: 2 }}>
        All events
      </Link>
      <EventDetails eventId={id} />
    </main>
  );
}
