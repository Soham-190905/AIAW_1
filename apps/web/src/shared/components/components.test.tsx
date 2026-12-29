import { EventStatus, RegistrationStatus } from '@event-portal/shared';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmationDialog } from './ConfirmationDialog';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { RegistrationStatusChip, StatusChip } from './StatusChip';
import { renderWithProviders } from '../../test/renderWithProviders';

describe('ErrorState', () => {
  it('invokes the retry callback', () => {
    const onRetry = vi.fn();
    renderWithProviders(<ErrorState message="Could not load events" onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('status chips', () => {
  it.each([
    [EventStatus.UPCOMING, 'Upcoming', 'CalendarIcon'],
    [EventStatus.ONGOING, 'Ongoing', 'ClockIcon'],
    [EventStatus.COMPLETED, 'Completed', 'FlagIcon'],
    [EventStatus.CANCELLED, 'Cancelled', 'CrossIcon'],
  ])('shows the event status %s as a word and an icon', (status, label, icon) => {
    renderWithProviders(<StatusChip status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByTestId(icon)).toBeInTheDocument();
  });

  it.each([
    [RegistrationStatus.ACTIVE, 'Active', 'CheckIcon'],
    [RegistrationStatus.CANCELLED, 'Cancelled', 'CrossIcon'],
  ])('shows the registration status %s as a word and an icon', (status, label, icon) => {
    renderWithProviders(<RegistrationStatusChip status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByTestId(icon)).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('has a heading below the title of the page', () => {
    renderWithProviders(<EmptyState title="No events" />);
    expect(screen.getByRole('heading', { level: 2, name: 'No events' })).toBeInTheDocument();
  });
});

describe('ConfirmationDialog', () => {
  it('confirms only after a click on the confirm button', () => {
    const onConfirm = vi.fn();
    renderWithProviders(
      <ConfirmationDialog
        open
        destructive
        title="Delete event?"
        message="You can't undo this."
        confirmLabel="Delete event"
        cancelLabel="Keep event"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Delete event' })).not.toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
