import { Role, type EventDetailsDto, type UserDto } from '@event-portal/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { RegistrationWizard } from './RegistrationWizard';

const participant: UserDto = {
  id: 'participant-1',
  name: 'Asha Rao',
  email: 'asha@demo.test',
  role: Role.PARTICIPANT,
  phone: null,
  organization: null,
  designation: null,
};

const event: EventDetailsDto = {
  id: 'event-1',
  name: 'Design Meetup',
  description: 'A meetup about design systems.',
  category: 'MEETUP',
  venue: 'City Hall',
  startAt: '2027-01-15T17:00:00.000Z',
  endAt: '2027-01-15T20:00:00.000Z',
  status: 'UPCOMING',
  capacity: 40,
  activeRegistrations: 12,
  availableSeats: 28,
  isFull: false,
  cancelledAt: null,
  cancellationReason: null,
  organizer: { id: 'organizer-1', name: 'Taylor Organizer' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  myRegistration: null,
};

describe('RegistrationWizard', () => {
  it('keeps the user on Personal until its required fields are valid', async () => {
    renderWithProviders(<RegistrationWizard user={participant} event={event} />);

    expect(screen.getByRole('textbox', { name: 'Full name' })).toHaveValue('Asha Rao');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue('asha@demo.test');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('readonly');

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('heading', { name: 'Personal details' })).toBeInTheDocument();
    expect(
      screen.getByText('Enter 10 to 15 digits, with an optional + at the start'),
    ).toBeInTheDocument();
  });

  it('keeps a field error visible after the field loses focus', async () => {
    renderWithProviders(<RegistrationWizard user={participant} event={event} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Phone' }), '123');
    await userEvent.tab();

    expect(
      await screen.findByText('Enter 10 to 15 digits, with an optional + at the start'),
    ).toBeVisible();
  });

  it('validates each step, preserves values when going back, and reviews all information', async () => {
    renderWithProviders(<RegistrationWizard user={participant} event={event} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Phone' }), '+12025550123');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Professional details' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Organization must have at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Designation must have at least 2 characters')).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Organization' }),
      'Example University',
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Designation' }), 'Student');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('heading', { name: 'Review your information' })).toBeInTheDocument();
    for (const value of [
      'Asha Rao',
      'asha@demo.test',
      '+12025550123',
      'Example University',
      'Student',
    ]) {
      expect(screen.getByText(value)).toBeInTheDocument();
    }
    expect(
      screen.getByRole('checkbox', { name: 'I consent to this registration.' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit registration/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('textbox', { name: 'Organization' })).toHaveValue('Example University');
    expect(screen.getByRole('textbox', { name: 'Designation' })).toHaveValue('Student');
    expect(screen.getByRole('heading', { name: 'Professional details' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveValue('+12025550123');
    expect(screen.getByRole('heading', { name: 'Personal details' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Example University')).toBeInTheDocument();
    expect(screen.getByText('Student')).toBeInTheDocument();
  });
});
