import { EventStatus, type EventDto, type RegistrationDto } from '@event-portal/shared';
import { Button } from '@mui/material';
import { useState } from 'react';
import { ConfirmationDialog } from '../../shared/components';
import { useNotify } from '../../shared/hooks/useNotify';
import { failureMessage } from './failureMessage';
import { useCancelRegistration } from './useCancelRegistration';

interface CancelRegistrationProps {
  registration: RegistrationDto;
  event: EventDto;
  onCancelled: () => void;
}

export function CancelRegistration({ registration, event, onCancelled }: CancelRegistrationProps) {
  const [isAsking, setIsAsking] = useState(false);
  const { success, error } = useNotify();
  const { mutateAsync, isPending } = useCancelRegistration(registration.id);

  const cancel = async () => {
    try {
      await mutateAsync();
      success('Registration cancelled. The seat is free again.');
      onCancelled();
    } catch (cause) {
      error(
        failureMessage(cause, 'The registration wasn’t cancelled. Nothing has changed. Try again.'),
      );
    }
    setIsAsking(false);
  };

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        aria-label={`Cancel registration of ${registration.fullName}`}
        onClick={() => setIsAsking(true)}
        sx={{ width: { xs: '100%', md: 'auto' }, px: 1.5, whiteSpace: 'nowrap' }}
      >
        Cancel
      </Button>
      {/* Removed at once when it closes, so a double click can't send a second request. */}
      {isAsking && (
        <ConfirmationDialog
          open
          destructive
          title={`Cancel ${registration.fullName}’s registration?`}
          message={consequences(event)}
          confirmLabel="Cancel registration"
          cancelLabel="Keep registration"
          loading={isPending}
          onConfirm={() => void cancel()}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </>
  );
}

function consequences({ name, status }: EventDto): string {
  const nextChance =
    status === EventStatus.UPCOMING
      ? 'They can register again while seats are left.'
      : 'The event has started, so they can’t register again.';
  return `Their seat at ${name} becomes free immediately. ${nextChance} The portal doesn’t send emails, so tell them yourself.`;
}
