import {
  EventStatus,
  RegistrationStatus,
  type EventDto,
  type IsoDateTime,
  type RegistrationDto,
} from '@event-portal/shared';
import {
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
import { RegistrationStatusChip } from '../../shared/components';
import { CancelRegistration } from './CancelRegistration';

/** Columns without a width share the rest equally. */
const COLUMNS: { label: string; width?: number | string }[] = [
  { label: 'Name' },
  { label: 'Contact', width: '24%' },
  { label: 'Organization' },
  { label: 'Registered', width: 104 },
  { label: 'Status', width: 132 },
  { label: 'Actions', width: 100 },
];

const formatDate = (date: IsoDateTime) => dayjs(date).format('D MMM YYYY');

/** On small screens every row becomes a block, and every value shows the name of its column. */
const responsive: SxProps<Theme> = (theme) => ({
  // Fixed, so the columns don't move when other rows are shown.
  tableLayout: 'fixed',
  '& td, & th': { px: 1 },
  '& td': { overflowWrap: 'anywhere' },
  '& th': { whiteSpace: 'nowrap' },
  [theme.breakpoints.down('md')]: {
    '&, & tbody, & tr, & td': { display: 'block' },
    '& thead': { display: 'none' },
    '& tr': { py: 1.5, borderBottom: 1, borderColor: 'divider' },
    '& td': { border: 0, px: 0, py: 0.5 },
    '& td:empty': { display: 'none' },
    '& td[data-label]': { display: 'grid', gridTemplateColumns: '7rem 1fr' },
    '& td[data-label]::before': {
      content: 'attr(data-label)',
      color: theme.palette.text.secondary,
    },
  },
});

/** SPEC 4.4: until the event is completed. A cancelled event has no active registrations. */
const isCancellable = (registration: RegistrationDto, event: EventDto) =>
  registration.status === RegistrationStatus.ACTIVE &&
  (event.status === EventStatus.UPCOMING || event.status === EventStatus.ONGOING);

interface ParticipantTableProps {
  registrations: RegistrationDto[];
  event: EventDto;
  onCancelled: () => void;
}

export function ParticipantTable({ registrations, event, onCancelled }: ParticipantTableProps) {
  return (
    <Table aria-label="Participants" sx={responsive}>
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
        {registrations.map((registration) => (
          <ParticipantRow
            key={registration.id}
            registration={registration}
            event={event}
            onCancelled={onCancelled}
          />
        ))}
      </TableBody>
    </Table>
  );
}

interface ParticipantRowProps extends Omit<ParticipantTableProps, 'registrations'> {
  registration: RegistrationDto;
}

function ParticipantRow({ registration, event, onCancelled }: ParticipantRowProps) {
  const { fullName, email, phone, organization, designation, status } = registration;
  return (
    <TableRow>
      <TableCell sx={{ fontWeight: 700 }}>{fullName}</TableCell>
      <TableCell data-label="Contact">
        <TwoLines first={email} second={phone} />
      </TableCell>
      <TableCell data-label="Organization">
        <TwoLines first={organization} second={designation} />
      </TableCell>
      <TableCell data-label="Registered" sx={{ whiteSpace: 'nowrap' }}>
        {formatDate(registration.registeredAt)}
      </TableCell>
      <TableCell data-label="Status">
        <div>
          <RegistrationStatusChip status={status} />
          {registration.cancelledAt && (
            <Typography variant="body2" color="textSecondary">
              on {formatDate(registration.cancelledAt)}
            </Typography>
          )}
        </div>
      </TableCell>
      <TableCell>
        {isCancellable(registration, event) && (
          <CancelRegistration registration={registration} event={event} onCancelled={onCancelled} />
        )}
      </TableCell>
    </TableRow>
  );
}

function TwoLines({ first, second }: { first: string; second: string }) {
  return (
    <div>
      {first}
      <Typography variant="body2" color="textSecondary">
        {second}
      </Typography>
    </div>
  );
}
