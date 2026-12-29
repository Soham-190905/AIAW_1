import { Role, type EventDetailsDto } from '@event-portal/shared';
import { Alert, Button, Card, Typography } from '@mui/material';
import { useId } from 'react';
import { Link as RouterLink } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { seatsLeft } from './eventText';
import { registrationBlock } from './registrationBlock';

/** Seats left and, for participants, the Register button. */
export function RegistrationPanel({ event }: { event: EventDetailsDto }) {
  const { user } = useAuth();

  return (
    <Card
      component="section"
      variant="outlined"
      aria-label="Registration"
      sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <Typography component="h2" variant="h3">
        {seatsLeft(event)}
      </Typography>
      {user?.role === Role.PARTICIPANT && <RegisterButton event={event} />}
    </Card>
  );
}

function RegisterButton({ event }: { event: EventDetailsDto }) {
  const reasonId = useId();
  const reason = registrationBlock(event);

  if (reason) {
    return (
      <>
        <Button variant="contained" disabled aria-describedby={reasonId}>
          Register
        </Button>
        <Typography id={reasonId}>{reason}</Typography>
      </>
    );
  }

  return (
    <>
      {event.myRegistration?.status === 'CANCELLED' && (
        <Alert severity="info" role="note">
          The organizer cancelled your earlier registration. You can register again.
        </Alert>
      )}
      <Button variant="contained" component={RouterLink} to={`/events/${event.id}/register`}>
        Register
      </Button>
    </>
  );
}
