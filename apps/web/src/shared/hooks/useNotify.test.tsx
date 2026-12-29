import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { useNotify } from './useNotify';

function Buttons() {
  const { success, error } = useNotify();
  return (
    <>
      <button onClick={() => success('Event saved')}>Save</button>
      <button onClick={() => error('Event not saved')}>Fail</button>
    </>
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** In steps, because React starts the next timer only after it has updated the page. */
async function wait(seconds: number) {
  for (let step = 0; step < seconds; step += 1) {
    await act(() => vi.advanceTimersByTimeAsync(1_000));
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  renderWithProviders(<Buttons />);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useNotify', () => {
  it('hides a success message after a while', async () => {
    click('Save');
    expect(screen.getByText('Event saved')).toBeInTheDocument();
    await wait(10);
    expect(screen.queryByText('Event saved')).not.toBeInTheDocument();
  });

  it('keeps an error until it is closed', async () => {
    click('Fail');
    await wait(60);
    expect(screen.getByText('Event not saved')).toBeInTheDocument();

    click('Close message');
    await wait(3);
    expect(screen.queryByText('Event not saved')).not.toBeInTheDocument();
  });

  it('shows the same error only once', () => {
    click('Fail');
    click('Fail');
    expect(screen.getAllByText('Event not saved')).toHaveLength(1);
  });
});
