import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { BackIcon } from '../../../shared/components/icons';

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      component={RouterLink}
      to={to}
      sx={{ mb: 2, minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 1 }}
    >
      <BackIcon fontSize="small" />
      {label}
    </Link>
  );
}
