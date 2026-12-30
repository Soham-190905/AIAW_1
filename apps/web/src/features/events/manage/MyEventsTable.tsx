import type { EventDto } from '@event-portal/shared';
import {
  Button,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material';
import dayjs from 'dayjs';
import { Link as RouterLink } from 'react-router';
import { StatusChip } from '../../../shared/components';
import { eventDates } from '../eventText';
import { isEditable } from './isEditable';

/** The column without a width gets the rest. */
const COLUMNS: { label: string; width?: number | string }[] = [
  { label: 'Date', width: '24%' },
  { label: 'Event' },
  { label: 'Status', width: 140 },
  { label: 'Registrations', width: 130 },
  { label: 'Actions', width: 100 },
];

/** On small screens every row becomes a block, and every value shows the name of its column. */
const responsive: SxProps<Theme> = (theme) => ({
  tableLayout: 'fixed',
  '& td, & th': { px: 1 },
  '& td': { overflowWrap: 'anywhere' },
  [theme.breakpoints.down('md')]: {
    '&, & tbody, & tr, & td': { display: 'block' },
    '& thead': { display: 'none' },
    '& tr': { py: 1.5, borderBottom: 1, borderColor: 'divider' },
    '& td': { border: 0, px: 0, py: 0.5 },
    '& td:empty': { display: 'none' },
    '& td[data-label]': { display: 'grid', gridTemplateColumns: '7rem 1fr', alignItems: 'center' },
    '& td[data-label]::before': {
      content: 'attr(data-label)',
      color: theme.palette.text.secondary,
    },
  },
});

export function MyEventsTable({ events }: { events: EventDto[] }) {
  return (
    <Table aria-label="My events" sx={responsive}>
      <TableHead>
        <TableRow>
          {COLUMNS.map(({ label, width }) => (
            <TableCell key={label} sx={{ width }}>
              {label}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </TableBody>
    </Table>
  );
}

function EventRow({ event }: { event: EventDto }) {
  const { id, name, venue, status, activeRegistrations, capacity } = event;
  return (
    <TableRow>
      <TableCell>
        <Typography sx={{ fontSize: '1.375rem', fontWeight: 800, lineHeight: 1.2 }}>
          {dayjs(event.startAt).format('D MMM')}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {eventDates(event)}
        </Typography>
      </TableCell>
      <TableCell>
        <Link
          component={RouterLink}
          to={`/events/${id}`}
          color="inherit"
          underline="hover"
          sx={{ fontSize: '1rem', fontWeight: 700 }}
        >
          {name}
        </Link>
        <Typography variant="body2" color="textSecondary">
          {venue}
        </Typography>
      </TableCell>
      <TableCell data-label="Status">
        <div>
          <StatusChip status={status} />
        </div>
      </TableCell>
      <TableCell data-label="Registrations">
        <Link
          component={RouterLink}
          to={`/organizer/events/${id}/registrations`}
          aria-label={`${activeRegistrations} of ${capacity} seats, participants of ${name}`}
          sx={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}
        >
          {activeRegistrations} of {capacity}
        </Link>
      </TableCell>
      <TableCell>
        {isEditable(event) && (
          <Button
            component={RouterLink}
            to={`/organizer/events/${id}/edit`}
            variant="outlined"
            aria-label={`Edit ${name}`}
          >
            Edit
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}
