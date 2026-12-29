import type { EventDto } from '@event-portal/shared';
import { Box, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { StatusChip } from '../../shared/components';

/** Shows which event the participants belong to. */
export function EventSummary({ event }: { event: EventDto }) {
  return (
    <Box sx={{ mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
      <Typography sx={{ fontSize: '2.75rem', fontWeight: 800, lineHeight: 1 }}>
        {dayjs(event.startAt).format('D MMM')}
      </Typography>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{event.name}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <StatusChip status={event.status} />
          <Typography color="textSecondary">
            {event.activeRegistrations} of {event.capacity} seats taken
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
