import { ERRORS, type EventDto } from '@event-portal/shared';
import { Box, Button, Menu, MenuItem, TextField, Typography } from '@mui/material';
import { useId, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ConfirmationDialog } from '../../../shared/components';
import { useNotify } from '../../../shared/hooks/useNotify';
import { errorMessage } from '../../auth/errorMessage';
import { isEditable } from './isEditable';
import { useCancelEvent, useDeleteEvent } from './useEventActions';

const REASON_MAX_LENGTH = 300;

/** What the owner can do with an event (SPEC 4.4). */
export function EventActions({ event }: { event: EventDto }) {
  const [dialog, setDialog] = useState<'cancel' | 'delete' | null>(null);
  const { error } = useNotify();
  const hasRegistrations = event.activeRegistrations > 0;

  const askToDelete = () => {
    if (hasRegistrations) error(ERRORS.EVENT_HAS_ACTIVE_REGISTRATIONS.message);
    else setDialog('delete');
  };
  const close = () => setDialog(null);

  return (
    <>
      {isEditable(event) ? (
        <OpenEventActions
          event={event}
          onCancelEvent={() => setDialog('cancel')}
          onDeleteEvent={askToDelete}
        />
      ) : hasRegistrations ? (
        <Typography variant="body2" color="textSecondary">
          Has registrations, so it can’t be deleted
        </Typography>
      ) : (
        <Button
          variant="outlined"
          color="error"
          aria-label={`Delete ${event.name}`}
          onClick={askToDelete}
        >
          Delete
        </Button>
      )}
      {/* Only there while open, so each dialog starts empty. */}
      {dialog === 'cancel' && <CancelEventDialog event={event} onClose={close} />}
      {dialog === 'delete' && <DeleteEventDialog event={event} onClose={close} />}
    </>
  );
}

interface OpenEventActionsProps {
  event: EventDto;
  onCancelEvent: () => void;
  onDeleteEvent: () => void;
}

/** For upcoming and ongoing events: Edit, and a menu with the actions that can't be undone. */
function OpenEventActions({ event, onCancelEvent, onDeleteEvent }: OpenEventActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const choose = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      <Button
        component={RouterLink}
        to={`/organizer/events/${event.id}/edit`}
        variant="outlined"
        aria-label={`Edit ${event.name}`}
      >
        Edit
      </Button>
      <Button
        ref={moreButton}
        aria-label={`More actions for ${event.name}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen(true)}
      >
        More
      </Button>
      <Menu
        id={menuId}
        open={isOpen}
        anchorEl={() => moreButton.current}
        onClose={() => setIsOpen(false)}
      >
        <MenuItem sx={{ color: 'error.main' }} onClick={choose(onCancelEvent)}>
          Cancel event
        </MenuItem>
        <MenuItem sx={{ color: 'error.main' }} onClick={choose(onDeleteEvent)}>
          Delete event
        </MenuItem>
      </Menu>
    </Box>
  );
}

interface DialogProps {
  event: EventDto;
  onClose: () => void;
}

function CancelEventDialog({ event, onClose }: DialogProps) {
  const [reason, setReason] = useState('');
  const { success, error } = useNotify();
  const { mutateAsync, isPending } = useCancelEvent(event.id);

  const cancelEvent = async () => {
    try {
      await mutateAsync({ reason });
      success('Event cancelled.');
    } catch (cause) {
      error(errorMessage(cause));
    }
    onClose();
  };

  return (
    <ConfirmationDialog
      open
      destructive
      title={`Cancel ${event.name}?`}
      message={`${registrationsText(event.activeRegistrations)} You can’t undo this.`}
      confirmLabel="Cancel event"
      cancelLabel="Keep event"
      loading={isPending}
      onConfirm={() => void cancelEvent()}
      onCancel={onClose}
    >
      <TextField
        label="Reason (optional)"
        helperText={`Shown on the event page. At most ${REASON_MAX_LENGTH} characters`}
        value={reason}
        onChange={({ target }) => setReason(target.value)}
        disabled={isPending}
        multiline
        fullWidth
        sx={{ mt: 3 }}
        slotProps={{ htmlInput: { maxLength: REASON_MAX_LENGTH } }}
      />
    </ConfirmationDialog>
  );
}

function registrationsText(count: number): string {
  if (count === 0) return 'Nobody is registered for this event.';
  const registrations = count === 1 ? '1 active registration' : `All ${count} active registrations`;
  return `${registrations} will be cancelled too. The portal doesn’t send emails, so tell people yourself.`;
}

function DeleteEventDialog({ event, onClose }: DialogProps) {
  const { success, error } = useNotify();
  const { mutateAsync, isPending } = useDeleteEvent(event.id);

  const deleteEvent = async () => {
    try {
      await mutateAsync();
      success('Event deleted.');
    } catch (cause) {
      error(errorMessage(cause));
    }
    onClose();
  };

  return (
    <ConfirmationDialog
      open
      destructive
      title={`Delete ${event.name}?`}
      message="The event and any cancelled registrations will be permanently removed. You can’t undo this."
      confirmLabel="Delete event"
      cancelLabel="Keep event"
      loading={isPending}
      onConfirm={() => void deleteEvent()}
      onCancel={onClose}
    />
  );
}
