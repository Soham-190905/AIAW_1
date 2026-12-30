import type { CreateEventInput, createEventSchema, EventDto } from '@event-portal/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import type { ReactNode } from 'react';
import {
  Controller,
  useForm,
  type Control,
  type Resolver,
  type ResolverResult,
} from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { ApiError } from '../../../shared/api';
import { errorMessage } from '../../auth/errorMessage';
import { CATEGORY_LABELS } from '../eventText';
import { ErrorSummary } from './ErrorSummary';
import {
  emptyEvent,
  toFieldErrors,
  toFormValues,
  toUncheckedInput,
  type EventFormValues,
} from './eventFormValues';

type FormControl = Control<EventFormValues, unknown, CreateEventInput>;

/** Checks the converted values with a shared schema, so the form has no rules of its own. */
function createResolver(
  schema: typeof createEventSchema,
): Resolver<EventFormValues, unknown, CreateEventInput> {
  // Both sides have the same field names, but the form holds other types.
  const validate = zodResolver(schema) as unknown as (
    values: ReturnType<typeof toUncheckedInput>,
    context: unknown,
    options: unknown,
  ) => Promise<ResolverResult<EventFormValues, CreateEventInput>>;
  return (values, context, options) => validate(toUncheckedInput(values), context, options);
}

interface EventFormProps {
  schema: typeof createEventSchema;
  /** The event to edit. Without it, the form starts empty. */
  event?: EventDto;
  submitLabel: string;
  discardLabel: string;
  discardTo: string;
  /** Rejects when the API refuses the event. */
  onSave: (input: CreateEventInput) => Promise<void>;
}

export function EventForm({
  schema,
  event,
  submitLabel,
  discardLabel,
  discardTo,
  onSave,
}: EventFormProps) {
  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<EventFormValues, unknown, CreateEventInput>({
    defaultValues: event ? toFormValues(event) : emptyEvent,
    resolver: createResolver(schema),
    // The summary gets the focus instead.
    shouldFocusError: false,
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      await onSave(input);
    } catch (error) {
      const fieldErrors = error instanceof ApiError ? toFieldErrors(error) : [];
      for (const { field, message } of fieldErrors) setError(field, { message });
      if (fieldErrors.length === 0) setError('root', { message: errorMessage(error) });
    }
  });

  const hasStarted = event?.status === 'ONGOING';

  return (
    <Stack component="form" noValidate onSubmit={onSubmit} spacing={4} sx={{ maxWidth: 860 }}>
      {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
      <ErrorSummary errors={errors} submitCount={submitCount} onSelect={setFocus} />
      <Box
        sx={{
          display: 'grid',
          gap: 3,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        }}
      >
        <FormTextField control={control} name="name" label="Event name" wide />
        <FormTextField
          control={control}
          name="description"
          label="Description"
          hint="10 to 2,000 characters"
          multiline
          wide
        />
        <FormTextField control={control} name="category" label="Category">
          {Object.entries(CATEGORY_LABELS).map(([category, label]) => (
            <MenuItem key={category} value={category}>
              {label}
            </MenuItem>
          ))}
        </FormTextField>
        <FormTextField
          control={control}
          name="venue"
          label="Venue"
          hint="Write “Online” for a virtual event"
        />
        <FormDateField
          control={control}
          name="startAt"
          label="Start"
          disabled={hasStarted}
          hint={hasStarted ? 'Locked, because the event has started' : undefined}
        />
        <FormDateField control={control} name="endAt" label="End" />
        <FormTextField
          control={control}
          name="capacity"
          label="Capacity"
          hint={capacityHint(event?.activeRegistrations ?? 0)}
          inputMode="numeric"
        />
      </Box>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </Button>
        <Button component={RouterLink} to={discardTo} variant="outlined" disabled={isSubmitting}>
          {discardLabel}
        </Button>
      </Stack>
    </Stack>
  );
}

function capacityHint(active: number): string {
  if (active === 0) return 'Number of seats, from 1 to 100,000';
  return `${active} active ${active === 1 ? 'registration' : 'registrations'}, so ${active} or more`;
}

interface FormTextFieldProps {
  control: FormControl;
  name: 'name' | 'description' | 'category' | 'venue' | 'capacity';
  label: string;
  hint?: string;
  multiline?: boolean;
  inputMode?: 'numeric';
  /** Uses both columns of the form. */
  wide?: boolean;
  /** The options. With options, the field is a select. */
  children?: ReactNode;
}

function FormTextField({
  control,
  name,
  label,
  hint,
  multiline,
  inputMode,
  wide,
  children,
}: FormTextFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, ...field }, fieldState: { error } }) => (
        <TextField
          {...field}
          inputRef={ref}
          id={`event-${name}`}
          label={label}
          required
          multiline={multiline}
          minRows={multiline ? 4 : undefined}
          select={children !== undefined}
          error={!!error}
          helperText={error?.message ?? hint}
          slotProps={{ htmlInput: { inputMode } }}
          sx={{ gridColumn: wide ? '1 / -1' : undefined }}
        >
          {children}
        </TextField>
      )}
    />
  );
}

interface FormDateFieldProps {
  control: FormControl;
  name: 'startAt' | 'endAt';
  label: string;
  hint?: string;
  disabled?: boolean;
}

function FormDateField({ control, name, label, hint, disabled }: FormDateFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      // A new start can make the end right or wrong.
      rules={name === 'startAt' ? { deps: ['endAt'] } : undefined}
      render={({ field, fieldState: { error } }) => (
        <DateTimePicker
          label={label}
          value={field.value}
          onChange={field.onChange}
          // The input of the picker is hidden, so the focus goes to its first visible part.
          ref={(picker: HTMLDivElement | null) =>
            field.ref({
              focus: () => picker?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus(),
            })
          }
          disabled={disabled}
          // The month as a word and 24 hours, like the dates on the other pages.
          format="DD MMM YYYY HH:mm"
          ampm={false}
          slotProps={{
            textField: {
              required: true,
              onBlur: field.onBlur,
              error: !!error,
              helperText: error?.message ?? hint,
            },
          }}
        />
      )}
    />
  );
}
