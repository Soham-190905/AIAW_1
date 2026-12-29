import { QueryClient, type QueryClientConfig } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router';
import { AppProviders } from '../app/providers';

type RenderWithProvidersOptions = Omit<RenderOptions, 'wrapper'> & {
  initialEntries?: MemoryRouterProps['initialEntries'];
  queryClientConfig?: QueryClientConfig;
};

export function renderWithProviders(
  ui: ReactElement,
  { initialEntries = ['/'], queryClientConfig, ...options }: RenderWithProvidersOptions = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    ...queryClientConfig,
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AppProviders client={client}>
        <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
      </AppProviders>
    );
  }

  return {
    ...render(ui, { wrapper: Wrapper, ...options }),
    queryClient: client,
  };
}
