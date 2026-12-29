import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorState } from './ErrorState';
import { renderWithProviders } from '../../test/renderWithProviders';

describe('ErrorState', () => {
  it('invokes the retry callback', () => {
    const onRetry = vi.fn();
    renderWithProviders(<ErrorState message="Could not load events" onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
