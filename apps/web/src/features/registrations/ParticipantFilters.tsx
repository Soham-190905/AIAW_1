import {
  RegistrationStatus,
  type RegistrationListQuery,
  type SortOrder,
} from '@event-portal/shared';
import { Box, MenuItem, Tab, Tabs, TextField } from '@mui/material';
import { SearchField } from '../../shared/components';

const ALL = 'ALL';
const TABS = [
  { value: ALL, label: 'All' },
  { value: RegistrationStatus.ACTIVE, label: 'Active' },
  { value: RegistrationStatus.CANCELLED, label: 'Cancelled' },
];

const SORTINGS: { label: string; sortBy: RegistrationListQuery['sortBy']; order: SortOrder }[] = [
  { label: 'Registered, earliest first', sortBy: 'registeredAt', order: 'asc' },
  { label: 'Registered, latest first', sortBy: 'registeredAt', order: 'desc' },
  { label: 'Name, A to Z', sortBy: 'fullName', order: 'asc' },
  { label: 'Name, Z to A', sortBy: 'fullName', order: 'desc' },
];

interface ParticipantFiltersProps {
  filters: RegistrationListQuery;
  onChange: (changes: Partial<RegistrationListQuery>) => void;
  searchText: string;
  onSearchTextChange: (text: string) => void;
}

export function ParticipantFilters({
  filters: { status, sortBy, order },
  onChange,
  searchText,
  onSearchTextChange,
}: ParticipantFiltersProps) {
  const sorting = SORTINGS.findIndex((item) => item.sortBy === sortBy && item.order === order);

  return (
    <>
      <Tabs
        aria-label="Registration status"
        value={status ?? ALL}
        onChange={(_event, value: RegistrationStatus | typeof ALL) =>
          onChange({ status: value === ALL ? undefined : value })
        }
        sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
      >
        {TABS.map(({ value, label }) => (
          <Tab key={value} value={value} label={label} />
        ))}
      </Tabs>
      <Box
        sx={{ mb: 2, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '3fr 2fr' } }}
      >
        <SearchField
          label="Search by name or email"
          value={searchText}
          onChange={onSearchTextChange}
        />
        <TextField
          select
          label="Sort by"
          value={sorting}
          onChange={(event) => {
            const selected = SORTINGS[Number(event.target.value)];
            if (selected) onChange({ sortBy: selected.sortBy, order: selected.order });
          }}
        >
          {SORTINGS.map(({ label }, index) => (
            <MenuItem key={label} value={index}>
              {label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </>
  );
}
