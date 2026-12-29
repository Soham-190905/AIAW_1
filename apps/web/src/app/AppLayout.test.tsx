import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppLayout } from './AppLayout';
import { renderWithProviders } from '../test/renderWithProviders';

describe('AppLayout', () => {
  it('provides primary navigation and an operable mobile menu', async () => {
    renderWithProviders(
      <AppLayout>
        <h1>Page content</h1>
      </AppLayout>,
    );

    expect(screen.getByRole('heading', { name: 'Page content' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();

    fireEvent.click(screen.getByText('Menu'));
    const mobileNavigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
    expect(within(mobileNavigation).getByRole('link', { name: 'Events' })).toBeInTheDocument();
  });
});
