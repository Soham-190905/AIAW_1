import { Button } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { PageHeader } from '../shared/components';

export default function ForbiddenPage() {
  return (
    <main>
      <PageHeader title="No access" description="Your account can't open this page." />
      <Button variant="contained" component={RouterLink} to="/">
        Go to start page
      </Button>
    </main>
  );
}
