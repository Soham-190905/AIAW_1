import { Role, type EventDetailsDto, type UserDto } from '@event-portal/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../../config/env';
import { apiClient } from '../../../shared/api';
import { server } from '../../../test/mocks/server';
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

const registrationUrl = `${env.VITE_API_BASE_URL}/events/${event.id}/registrations`;

async function fillReviewStep() {
  await userEvent.type(screen.getByRole('textbox', { name: 'Phone' }), ' +12025550123 ');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.clear(screen.getByRole('textbox', { name: 'Organization' }));
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Organization' }),
    ' Example University ',
  );
  await userEvent.type(screen.getByRole('textbox', { name: 'Designation' }), ' Student ');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
}

beforeEach(() => {
  apiClient.defaults.adapter = 'fetch';
});

afterEach(() => {
  apiClient.defaults.adapter = undefined;
});

describe('RegistrationWizard', () => {
  it('keeps the user on Personal until its required fields are valid', async () => {
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );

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
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );

    await userEvent.type(screen.getByRole('textbox', { name: 'Phone' }), '123');
    await userEvent.tab();

    expect(
      await screen.findByText('Enter 10 to 15 digits, with an optional + at the start'),
    ).toBeVisible();
  });

  it('validates each step, preserves values when going back, and reviews all information', async () => {
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );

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
    expect(screen.getByRole('button', { name: 'Confirm registration' })).toBeInTheDocument();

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

  it('submits the parsed registration and shows confirmation', async () => {
    const requests: unknown[] = [];
    server.use(
      http.post(registrationUrl, async ({ request }) => {
        requests.push(await request.json());
        await delay(100);
        return HttpResponse.json(
          {
            data: {
              id: 'registration-1',
              eventId: event.id,
              fullName: 'Asha Rao',
              email: participant.email,
              phone: '+12025550123',
              organization: 'Example University',
              designation: 'Student',
              status: 'ACTIVE',
              registeredAt: new Date().toISOString(),
              cancelledAt: null,
            },
          },
          { status: 201 },
        );
      }),
    );
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );
    await fillReviewStep();
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'I consent to this registration.' }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Confirm registration' }));

    expect(screen.getByRole('button', { name: 'Submitting…' })).toBeDisabled();
    expect(await screen.findByText("You're registered!")).toBeInTheDocument();
    expect(requests).toEqual([
      {
        fullName: 'Asha Rao',
        phone: '+12025550123',
        organization: 'Example University',
        designation: 'Student',
        consentAccepted: true,
      },
    ]);
  });

  it('shows the API error and lets the participant retry', async () => {
    let attempts = 0;
    server.use(
      http.post(registrationUrl, () => {
        attempts += 1;
        return HttpResponse.json(
          {
            error: {
              code: 'DUPLICATE_REGISTRATION',
              message: 'You are already registered for this event.',
              details: [],
              requestId: 'request-1',
            },
          },
          { status: 409 },
        );
      }),
    );
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );
    await fillReviewStep();
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'I consent to this registration.' }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Confirm registration' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You are already registered for this event.',
    );
    expect(attempts).toBe(1);
    expect(screen.getByRole('button', { name: 'Confirm registration' })).toBeEnabled();
  });

  it('does not send the registration until consent is accepted', async () => {
    const requests: unknown[] = [];
    server.use(
      http.post(registrationUrl, async ({ request }) => {
        requests.push(await request.json());
        return HttpResponse.json({ data: {} }, { status: 201 });
      }),
    );
    renderWithProviders(
      <RegistrationWizard user={participant} event={event} onRegistered={() => undefined} />,
    );
    await fillReviewStep();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm registration' }));

    expect(await screen.findByText('Consent is required')).toBeInTheDocument();
    expect(requests).toEqual([]);
  });
});
