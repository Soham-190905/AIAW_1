import { Box, CircularProgress, Typography } from '@mui/material';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <Box
      role="status"
      aria-label={label}
      sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 4 }}
    >
      <CircularProgress size={24} aria-label={label} />
      <Typography>{label}…</Typography>
    </Box>
  );
}
