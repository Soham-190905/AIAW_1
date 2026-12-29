import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { MyEvents } from '../features/events/manage/MyEvents';
import { PageHeader } from '../shared/components';

export default function MyEventsPage() {
  return (
    <main>
      <PageHeader
        title="My events"
        description="Events you created"
        actions={
          <Button component={RouterLink} to="/organizer/events/new" variant="contained">
            Create event
          </Button>
        }
      />
      <MyEvents />
    </main>
  );
}
