import type { CreateEventInput, EventDto, FieldError } from '@event-portal/shared';
import dayjs, { type Dayjs } from 'dayjs';
import type { ApiError } from '../../../shared/api';

/** What the fields hold while the user types. The shared schemas check the converted values. */
export interface EventFormValues {
  name: string;
  description: string;
  category: string;
  venue: string;
  startAt: Dayjs | null;
  endAt: Dayjs | null;
  capacity: string;
}

/** In the order of the form. */
export const FIELD_NAMES = [
  'name',
  'description',
  'category',
  'venue',
  'startAt',
  'endAt',
  'capacity',
] as const satisfies (keyof EventFormValues)[];

export const emptyEvent: EventFormValues = {
  name: '',
  description: '',
  category: '',
  venue: '',
  startAt: null,
  endAt: null,
  capacity: '',
};

export function toFormValues(event: EventDto): EventFormValues {
  return {
    name: event.name,
    description: event.description,
    category: event.category,
    venue: event.venue,
    startAt: dayjs(event.startAt),
    endAt: dayjs(event.endAt),
    capacity: String(event.capacity),
  };
}

const toIso = (date: Dayjs | null) => (date?.isValid() ? date.toISOString() : '');

/** The values as the API expects them, but not checked yet. */
export function toUncheckedInput(
  values: EventFormValues,
): Record<keyof CreateEventInput, string | number> {
  return {
    ...values,
    startAt: toIso(values.startAt),
    endAt: toIso(values.endAt),
    // `Number('')` would be 0.
    capacity: values.capacity.trim() === '' ? Number.NaN : Number(values.capacity),
  };
}

/** The errors from the API that belong to a field of the form. */
export function toFieldErrors(error: ApiError): (FieldError & { field: keyof EventFormValues })[] {
  if (error.code === 'CAPACITY_BELOW_ACTIVE_REGISTRATIONS') {
    return [{ field: 'capacity', message: error.message }];
  }
  return error.details.flatMap(({ field, message }) => {
    const name = FIELD_NAMES.find((fieldName) => fieldName === field);
    return name ? [{ field: name, message }] : [];
  });
}
