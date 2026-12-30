import type { EventDto } from '@event-portal/shared';
import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { eventDates, seatsLeft } from '../events/eventText';
import { DashboardSection } from './DashboardSection';

/** The API already sends only the next five events, earliest start first. */
export function UpcomingEvents({ events }: { events: EventDto[] }) {
  return (
    <DashboardSection title="Next events">
      {events.length === 0 ? (
        <Typography color="textSecondary">No upcoming events.</Typography>
      ) : (
        <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {events.map((event) => (
            <UpcomingEvent key={event.id} event={event} />
          ))}
        </Box>
      )}
      <Link component={RouterLink} to="/organizer/events" sx={{ display: 'inline-block', mt: 2 }}>
        See all your events
      </Link>
    </DashboardSection>
  );
}

/** One event: name, dates and venue on the left, seats on the right. */
function UpcomingEvent({ event }: { event: EventDto }) {
  return (
    <Box
      component="li"
      sx={{
        py: 1.5,
        borderTop: 1,
        borderColor: 'divider',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        columnGap: 3,
        overflowWrap: 'anywhere',
      }}
    >
      <Box>
        <Link component={RouterLink} to={`/events/${event.id}`} sx={{ fontWeight: 650 }}>
          {event.name}
        </Link>
        <Typography>{eventDates(event)}</Typography>
        <Typography color="textSecondary">{event.venue}</Typography>
      </Box>
      <Typography>{seatsLeft(event)}</Typography>
    </Box>
  );
}
