import { Chip } from '@mui/material';

export function StatusChip({ status }: { status: string }) {
  return <Chip size="small" label={status.replaceAll('_', ' ')} variant="outlined" />;
}
