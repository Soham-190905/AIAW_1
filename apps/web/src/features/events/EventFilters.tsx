import type { EventListQuery, SortOrder } from '@event-portal/shared';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { useState } from 'react';
import { SearchField } from '../../shared/components';
import { DateFilter } from './DateFilter';
import { CATEGORY_LABELS, STATUS_LABELS } from './eventText';
import { MultiSelect } from './MultiSelect';

const SORTINGS: { label: string; sortBy: EventListQuery['sortBy']; order: SortOrder }[] = [
  { label: 'Start date, soonest first', sortBy: 'startAt', order: 'asc' },
  { label: 'Start date, latest first', sortBy: 'startAt', order: 'desc' },
  { label: 'Name, A to Z', sortBy: 'name', order: 'asc' },
  { label: 'Name, Z to A', sortBy: 'name', order: 'desc' },
  { label: 'Capacity, smallest first', sortBy: 'capacity', order: 'asc' },
  { label: 'Capacity, largest first', sortBy: 'capacity', order: 'desc' },
];

interface EventFiltersProps {
  filters: EventListQuery;
  onChange: (changes: Partial<EventListQuery>) => void;
  onClear: () => void;
  searchText: string;
  onSearchTextChange: (text: string) => void;
}

export function EventFilters({
  filters: { category, status, from, to, sortBy, order },
  onChange,
  onClear,
  searchText,
  onSearchTextChange,
}: EventFiltersProps) {
  const sorting = SORTINGS.findIndex((item) => item.sortBy === sortBy && item.order === order);

  // A new key empties the date fields, also when they show a wrong day that was never a filter.
  const [clearCount, setClearCount] = useState(0);
  const handleClear = () => {
    setClearCount(clearCount + 1);
    onClear();
  };

  return (
    <Box
      sx={{
        mb: 3,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' },
      }}
    >
      <Box sx={{ gridColumn: { sm: 'span 2', md: 'span 3' } }}>
        <SearchField
          label="Search by name, venue or description"
          value={searchText}
          onChange={onSearchTextChange}
        />
      </Box>
      <TextField
        select
        label="Sort by"
        value={sorting}
        onChange={(event) => {
          const selected = SORTINGS[Number(event.target.value)];
          if (selected) onChange({ sortBy: selected.sortBy, order: selected.order });
        }}
        sx={{ gridColumn: { sm: 'span 2', md: 'auto' } }}
      >
        {SORTINGS.map(({ label }, index) => (
          <MenuItem key={label} value={index}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      <MultiSelect
        label="Category"
        labels={CATEGORY_LABELS}
        value={category ?? []}
        onChange={(value) => onChange({ category: value })}
      />
      <MultiSelect
        label="Status"
        labels={STATUS_LABELS}
        value={status ?? []}
        onChange={(value) => onChange({ status: value })}
      />
      <DateFilter
        key={`from-${clearCount}`}
        label="From"
        value={from}
        maxDate={to}
        onChange={(date) => onChange({ from: date?.startOf('day').toISOString() })}
      />
      <DateFilter
        key={`to-${clearCount}`}
        label="To"
        value={to}
        minDate={from}
        onChange={(date) => onChange({ to: date?.endOf('day').toISOString() })}
      />
      <Button variant="outlined" onClick={handleClear} sx={{ justifySelf: 'start' }}>
        Clear filters
      </Button>
    </Box>
  );
}
