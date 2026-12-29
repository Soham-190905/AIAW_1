import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { SnackbarProvider } from 'notistack';
import type { ReactNode } from 'react';
import { AuthProvider } from '../features/auth/AuthProvider';
import { CloseMessageButton } from './CloseMessageButton';
import { theme } from './theme';

const queryClient = new QueryClient();

export function AppProviders({
  children,
  client = queryClient,
}: {
  children: ReactNode;
  client?: QueryClient;
}) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={client}>
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
          <SnackbarProvider
            maxSnack={3}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            action={(key) => <CloseMessageButton messageKey={key} />}
          >
            <AuthProvider>{children}</AuthProvider>
          </SnackbarProvider>
        </LocalizationProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
