import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';

interface DateFilterProps {
  label: string;
  value: string | undefined;
  minDate?: string;
  maxDate?: string;
  onChange: (date: Dayjs | null) => void;
}

const toDate = (value: string | undefined) => (value ? dayjs(value) : null);

/** A day that can be left empty. Half-typed and wrong days stay in the field, but don't filter. */
export function DateFilter({ label, value, minDate, maxDate, onChange }: DateFilterProps) {
  const [typed, setTyped] = useState(() => toDate(value));
  const [isWrong, setIsWrong] = useState(false);
  const [lastValue, setLastValue] = useState(value);

  // Follows changes from outside, for example a link to the page without filters.
  // A wrong day also removes the filter, but it must stay in the field to be corrected.
  if (value !== lastValue) {
    setLastValue(value);
    if (value || !isWrong) setTyped(toDate(value));
  }

  return (
    <DatePicker
      label={label}
      value={typed}
      minDate={toDate(minDate) ?? undefined}
      maxDate={toDate(maxDate) ?? undefined}
      onChange={(date, { validationError }) => {
        setTyped(date);
        setIsWrong(!!validationError);
        if (!validationError) onChange(date);
        else if (value) onChange(null);
      }}
      // The month as a word, like the dates on the other pages.
      format="DD MMM YYYY"
      slotProps={{ field: { clearable: true } }}
    />
  );
}
