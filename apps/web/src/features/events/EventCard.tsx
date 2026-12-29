import type { EventDto } from '@event-portal/shared';
import { Box, Card, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { StatusChip } from '../../shared/components';
import { CATEGORY_LABELS, eventDates, seatsLeft } from './eventText';

/** The whole card can be clicked, but only the name is a link, so screen readers read it once. */
export function EventCard({ event }: { event: EventDto }) {
  return (
    <Card
      variant="outlined"
      sx={{
        position: 'relative',
        height: '100%',
        p: 2.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        overflowWrap: 'anywhere',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {CATEGORY_LABELS[event.category]}
        </Typography>
        <StatusChip status={event.status} />
      </Box>
      <Typography component="h2" variant="h3">
        <Link
          component={RouterLink}
          to={`/events/${event.id}`}
          underline="hover"
          sx={{ '&::after': { content: '""', position: 'absolute', inset: 0 } }}
        >
          {event.name}
        </Link>
      </Typography>
      <Typography>{eventDates(event)}</Typography>
      <Typography color="text.secondary">{event.venue}</Typography>
      <Typography sx={{ mt: 'auto', fontWeight: 650 }}>{seatsLeft(event)}</Typography>
    </Card>
  );
}
