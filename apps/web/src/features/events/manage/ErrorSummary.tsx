import { Alert, Box, Link } from '@mui/material';
import { useEffect, useRef } from 'react';
import type { FieldErrors } from 'react-hook-form';
import { FIELD_NAMES, type EventFormValues } from './eventFormValues';

/** Lists every wrong field above the form. It gets the focus after each refused submit. */
export function ErrorSummary({
  errors,
  submitCount,
  onSelect,
}: {
  errors: FieldErrors<EventFormValues>;
  submitCount: number;
  /** Moves the focus to the field. */
  onSelect: (field: keyof EventFormValues) => void;
}) {
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => summary.current?.focus(), [submitCount]);

  const wrongFields = FIELD_NAMES.filter((name) => errors[name]);
  if (wrongFields.length === 0) return null;
  return (
    <Alert ref={summary} severity="error" role="group" aria-label="Fields to fix" tabIndex={-1}>
      {wrongFields.length === 1
        ? 'One thing needs fixing'
        : `${wrongFields.length} things need fixing`}
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {wrongFields.map((name) => (
          <li key={name}>
            <Link
              component="button"
              type="button"
              color="inherit"
              onClick={() => onSelect(name)}
              sx={{ font: 'inherit', textAlign: 'left' }}
            >
              {errors[name]?.message}
            </Link>
          </li>
        ))}
      </Box>
    </Alert>
  );
}
