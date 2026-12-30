import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { Dashboard } from '../features/dashboard/Dashboard';
import { PageHeader } from '../shared/components';

export default function DashboardPage() {
  return (
    <main>
      <PageHeader
        title="Dashboard"
        description="Your own events"
        actions={
          <Button component={RouterLink} to="/organizer/events/new" variant="contained">
            Create event
          </Button>
        }
      />
      <Dashboard />
    </main>
  );
}
