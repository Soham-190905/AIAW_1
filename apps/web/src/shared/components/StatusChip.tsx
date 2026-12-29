import type { EventStatus, RegistrationStatus } from '@event-portal/shared';
import { Chip, type SvgIcon } from '@mui/material';
import { CalendarIcon, CheckIcon, ClockIcon, CrossIcon, FlagIcon } from './icons';

interface Look {
  label: string;
  color: 'primary' | 'success' | 'error' | 'info';
  Icon: typeof SvgIcon;
}

const EVENT_LOOKS: Record<EventStatus, Look> = {
  UPCOMING: { label: 'Upcoming', color: 'success', Icon: CalendarIcon },
  ONGOING: { label: 'Ongoing', color: 'primary', Icon: ClockIcon },
  COMPLETED: { label: 'Completed', color: 'info', Icon: FlagIcon },
  CANCELLED: { label: 'Cancelled', color: 'error', Icon: CrossIcon },
};

const REGISTRATION_LOOKS: Record<RegistrationStatus, Look> = {
  ACTIVE: { label: 'Active', color: 'success', Icon: CheckIcon },
  CANCELLED: { label: 'Cancelled', color: 'info', Icon: CrossIcon },
};

/** The status of an event: a word, an icon and a colour. */
export function StatusChip({ status }: { status: EventStatus }) {
  return <LookChip look={EVENT_LOOKS[status]} />;
}

/** The status of a registration. Both have the same width, so they line up in a list. */
export function RegistrationStatusChip({ status }: { status: RegistrationStatus }) {
  return <LookChip look={REGISTRATION_LOOKS[status]} minWidth={112} />;
}

function LookChip({ look: { label, color, Icon }, minWidth }: { look: Look; minWidth?: number }) {
  return (
    <Chip
      size="small"
      label={label}
      icon={<Icon color="inherit" />}
      sx={{
        minWidth,
        height: 28,
        borderRadius: 1,
        fontSize: '0.875rem',
        fontWeight: 650,
        color: `${color}.main`,
        bgcolor: `${color}.light`,
      }}
    />
  );
}
