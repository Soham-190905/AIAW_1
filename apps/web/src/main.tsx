import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/providers';
import { AppRouter } from './app/router';
import { ErrorBoundary } from './app/ErrorBoundary';
import { env } from './config/env';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('The root element was not found.');
}

const root = createRoot(rootElement);

async function startApp() {
  if (env.VITE_USE_MSW) {
    const { worker } = await import('./test/mocks/browser');
    await worker.start({ onUnhandledFrame: 'bypass' });
  }

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <AppProviders>
          <AppRouter />
        </AppProviders>
      </ErrorBoundary>
    </StrictMode>,
  );
}

void startApp();
