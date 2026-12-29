import type { IsoDateTime, RegistrationDto } from '@event-portal/shared';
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

const COLUMNS = ['Name', 'Contact', 'Organization', 'Registered', 'Status'];

const formatDate = (date: IsoDateTime) => dayjs(date).format('D MMM YYYY');

/** On small screens every row becomes a block, and every value shows the name of its column. */
const responsive: SxProps<Theme> = (theme) => ({
  '& td, & th': { px: 1 },
  '& td': { overflowWrap: 'anywhere' },
  '& th': { whiteSpace: 'nowrap' },
  [theme.breakpoints.down('md')]: {
    '&, & tbody, & tr, & td': { display: 'block' },
    '& thead': { display: 'none' },
    '& tr': { py: 1.5, borderBottom: 1, borderColor: 'divider' },
    '& td': { border: 0, px: 0, py: 0.5 },
    '& td[data-label]': { display: 'grid', gridTemplateColumns: '7rem 1fr' },
    '& td[data-label]::before': {
      content: 'attr(data-label)',
      color: theme.palette.text.secondary,
    },
  },
});

export function ParticipantTable({ registrations }: { registrations: RegistrationDto[] }) {
  return (
    <Table aria-label="Participants" sx={responsive}>
      <TableHead>
        <TableRow>
          {COLUMNS.map((column) => (
            <TableCell key={column}>{column}</TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {registrations.map((registration) => (
          <ParticipantRow key={registration.id} registration={registration} />
        ))}
      </TableBody>
    </Table>
  );
}

function ParticipantRow({ registration }: { registration: RegistrationDto }) {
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
