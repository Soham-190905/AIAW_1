import { Checkbox, FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import { useId } from 'react';

interface MultiSelectProps<T extends string> {
  label: string;
  /** Every option with its text, in the order of the list. */
  labels: Record<T, string>;
  value: T[];
  onChange: (value: T[]) => void;
}

/** A list with several choices. */
export function MultiSelect<T extends string>({
  label,
  labels,
  value,
  onChange,
}: MultiSelectProps<T>) {
  const labelId = useId();
  const options = Object.keys(labels) as T[];

  return (
    <FormControl>
      <InputLabel id={labelId}>{label}</InputLabel>
      <Select
        multiple
        labelId={labelId}
        label={label}
        value={value}
        // In the order of the list, so the same choice always gives the same URL.
        onChange={({ target }) => onChange(options.filter((item) => target.value.includes(item)))}
        renderValue={(selected) => selected.map((item) => labels[item]).join(', ')}
      >
        {options.map((item) => (
          <MenuItem key={item} value={item}>
            <Checkbox checked={value.includes(item)} />
            {labels[item]}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
