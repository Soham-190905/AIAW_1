import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { EventCategory, type CreateEventInput, type createEventSchema } from '@event-portal/shared';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, type Control, type Resolver } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { ApiError } from '../../../shared/api';
import { toFieldErrors, toUncheckedInput, type EventFormValues } from './eventFormValues';
import { toLabel } from './format';

type FormControl = Control<EventFormValues, unknown, CreateEventInput>;

/** Checks the converted values with a shared schema, so the form has no rules of its own. */
function createResolver(
  schema: typeof createEventSchema,
): Resolver<EventFormValues, unknown, CreateEventInput> {
  const resolve = zodResolver(schema) as unknown as Resolver<
    ReturnType<typeof toUncheckedInput>,
    unknown,
    CreateEventInput
  >;
  return (values, context, options) =>
    resolve(toUncheckedInput(values), context, options as never) as never;
}

function FormTextField({
  control,
  name,
  label,
  hint,
  multiline = false,
  inputMode,
  children,
}: {
  control: FormControl;
  name: 'name' | 'description' | 'category' | 'venue' | 'capacity';
  label: string;
  hint?: string;
  multiline?: boolean;
  inputMode?: 'numeric';
  /** The options. With options, the field is a select. */
  children?: ReactNode;
}) {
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
          fullWidth
          multiline={multiline}
          minRows={multiline ? 4 : undefined}
          select={children !== undefined}
          error={error !== undefined}
          helperText={error?.message ?? hint}
          slotProps={{ htmlInput: { inputMode } }}
        >
          {children}
        </TextField>
      )}
    />
  );
}

function FormDateField({
  control,
  name,
  label,
  hint,
  disabled = false,
}: {
  control: FormControl;
  name: 'startAt' | 'endAt';
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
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
          inputRef={field.ref}
          disabled={disabled}
          slotProps={{
            textField: {
              required: true,
              fullWidth: true,
              onBlur: field.onBlur,
              error: error !== undefined,
              helperText: error?.message ?? hint,
            },
          }}
        />
      )}
    />
  );
}

export function EventForm({
  schema,
  defaultValues,
  submitLabel,
  startLocked = false,
  activeRegistrations = 0,
  onSave,
}: {
  schema: typeof createEventSchema;
  defaultValues: EventFormValues;
  submitLabel: string;
  /** The start of an ongoing event can't be changed. */
  startLocked?: boolean;
  activeRegistrations?: number;
  /** Rejects with the `ApiError` when the API refuses the event. */
  onSave: (input: CreateEventInput) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string>();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<EventFormValues, unknown, CreateEventInput>({
    defaultValues,
    resolver: createResolver(schema),
  });

  const save = async (input: CreateEventInput) => {
    setFormError(undefined);
    try {
      await onSave(input);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const fieldErrors = toFieldErrors(error);
      fieldErrors.forEach(({ field, message }, index) =>
        setError(field, { type: 'server', message }, { shouldFocus: index === 0 }),
      );
      if (fieldErrors.length === 0) setFormError(error.message);
    }
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      sx={{ maxWidth: 720 }}
    >
      <Stack spacing={3}>
        {formError && <Alert severity="error">{formError}</Alert>}
        <FormTextField control={control} name="name" label="Name" />
        <FormTextField control={control} name="description" label="Description" multiline />
        <FormTextField control={control} name="category" label="Category">
          {Object.values(EventCategory).map((category) => (
            <MenuItem key={category} value={category}>
              {toLabel(category)}
            </MenuItem>
          ))}
        </FormTextField>
        <FormTextField control={control} name="venue" label="Venue" />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
          <FormDateField
            control={control}
            name="startAt"
            label="Start"
            disabled={startLocked}
            hint={startLocked ? 'The event has started, so its start is fixed' : 'Your local time'}
          />
          <FormDateField control={control} name="endAt" label="End" hint="Your local time" />
        </Stack>
        <FormTextField
          control={control}
          name="capacity"
          label="Capacity"
          inputMode="numeric"
          hint={
            activeRegistrations > 0
              ? `At least ${activeRegistrations}, the number of active registrations`
              : undefined
          }
        />
        <Stack direction="row" spacing={2}>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {submitLabel}
          </Button>
          <Button component={RouterLink} to="/organizer/events" disabled={isSubmitting}>
            Back to my events
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
