import type { DashboardDto } from '@event-portal/shared';
import { Box, Card, Typography } from '@mui/material';
import { STATUS_LABELS } from '../events/eventText';

type Stats = DashboardDto['stats'];

/** In the order of the cards. */
const LABELS: Record<keyof Stats, string> = {
  totalEvents: 'Total events',
  upcoming: STATUS_LABELS.UPCOMING,
  ongoing: STATUS_LABELS.ONGOING,
  completed: STATUS_LABELS.COMPLETED,
  cancelled: STATUS_LABELS.CANCELLED,
  totalRegistrations: 'Active registrations',
};
const NAMES = Object.keys(LABELS) as (keyof Stats)[];

/** The six numbers at the top of the dashboard. */
export function StatCards({ stats }: { stats: Stats }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gap: 2,
        // A very long number continues on the next line instead of being cut off.
        overflowWrap: 'anywhere',
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' },
      }}
    >
      {NAMES.map((name) => (
        <Card
          key={name}
          variant="outlined"
          sx={{ p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
        >
          <Typography component="dt" variant="body2" color="textSecondary">
            {LABELS[name]}
          </Typography>
          <Typography component="dd" variant="h2" sx={{ m: 0, mt: 0.5 }}>
            {stats[name]}
          </Typography>
        </Card>
      ))}
    </Box>
  );
}
