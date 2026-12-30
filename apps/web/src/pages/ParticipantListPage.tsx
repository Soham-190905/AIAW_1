import { Link } from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import { EventParticipants } from '../features/registrations/EventParticipants';
import { ExportButton } from '../features/registrations/ExportCsv';
import { PageHeader } from '../shared/components';
import { BackIcon } from '../shared/components/icons';

export default function ParticipantListPage() {
  const { id = '' } = useParams();
  return (
    <main>
      <Link
        component={RouterLink}
        to={`/events/${id}`}
        sx={{ mb: 2, minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 1 }}
      >
        <BackIcon fontSize="small" />
        Back to event
      </Link>
      <PageHeader title="Participants" actions={<ExportButton key={id} eventId={id} />} />
      {/* The key starts again for another event, so its list never shows rows of the last one. */}
      <EventParticipants key={id} eventId={id} />
    </main>
  );
}
