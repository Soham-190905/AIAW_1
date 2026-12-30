import type { DashboardDto } from '@event-portal/shared';
import { Box, LinearProgress, Typography } from '@mui/material';
import { DashboardSection } from './DashboardSection';

/** One bar per event. It shows how full the event is, so small and large events can be compared. */
export function RegistrationsChart({ events }: { events: DashboardDto['registrationsPerEvent'] }) {
  return (
    <DashboardSection title="Registrations and capacity">
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 2 }}>
        {events.map(({ eventId, name, active, capacity }) => (
          <li key={eventId}>
            <Box
              sx={{
                mb: 0.5,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                columnGap: 3,
                overflowWrap: 'anywhere',
              }}
            >
              <Typography>{name}</Typography>
              <Typography>{`${active} of ${capacity} registered`}</Typography>
            </Box>
            {/* Hidden from screen readers, because the text above says the same. */}
            <LinearProgress
              aria-hidden
              variant="determinate"
              value={(active / capacity) * 100}
              sx={{ height: 16, borderRadius: 1 }}
            />
          </li>
        ))}
      </Box>
    </DashboardSection>
  );
}
