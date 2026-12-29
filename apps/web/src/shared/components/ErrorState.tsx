import { Alert, Button, Stack } from '@mui/material';

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <Alert
      role="alert"
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Retry
        </Button>
      }
    >
      <Stack spacing={0.5}>{message}</Stack>
    </Alert>
  );
}
