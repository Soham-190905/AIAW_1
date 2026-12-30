import { z } from 'zod';
import { EventCategory, EventStatus } from '../enums';
import { pagingSchema, requiredText, searchSchema, sortOrderSchema } from './common';

const startAtSchema = z.iso.datetime({
  error: 'Enter a valid start date and time',
  // An unreadable date gets only this message.
  abort: true,
});
const endAtSchema = z.iso.datetime('Enter a valid end date and time');
const CAPACITY_NOT_WHOLE = 'Capacity must be a whole number';

const eventFields = z.object({
  name: requiredText('Name', 3, 100),
  description: requiredText('Description', 10, 2000),
  category: z.enum(EventCategory, 'Choose a category'),
  venue: requiredText('Venue', 3, 200),
  startAt: startAtSchema,
  endAt: endAtSchema,
  capacity: z
    .number(CAPACITY_NOT_WHOLE)
    .int(CAPACITY_NOT_WHOLE)
    .min(1, 'Capacity must be at least 1')
    .max(100_000, 'Capacity must be at most 100000'),
});

const eventDates = z.object({ startAt: startAtSchema, endAt: endAtSchema });

function endsAfterStart(event: z.infer<typeof eventDates>): boolean {
  return new Date(event.endAt) > new Date(event.startAt);
}

const endAfterStartRule = {
  path: ['endAt'],
  error: 'The end must be after the start',
  // Without this, Zod skips the check while any other field is still wrong.
  when: ({ value }: { value: unknown }) => eventDates.safeParse(value).success,
};

export const createEventSchema = eventFields
  .extend({
    startAt: startAtSchema.refine((startAt) => new Date(startAt) > new Date(), {
      error: 'The start must be in the future',
    }),
  })
  .refine(endsAfterStart, endAfterStartRule);
export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * Accepts a start in the past, because an ongoing event can be edited too.
 * The API checks a changed start, since only it knows the old one (SPEC 4.4 and 5).
 */
export const updateEventSchema = eventFields.refine(endsAfterStart, endAfterStartRule);
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const cancelEventSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, 'Reason must have at most 300 characters')
    .transform((reason) => reason || undefined)
    .optional(),
});
export type CancelEventInput = z.infer<typeof cancelEventSchema>;

/**
 * Several values in one URL parameter, for example `category=WORKSHOP,MEETUP`.
 * Each value is kept once, because SQL Server accepts only about 2100 values in one query.
 */
function commaSeparated<T extends z.ZodType<string, string>>(item: T) {
  return z
    .string()
    .transform((text) => text.split(','))
    .pipe(z.array(item).transform((values) => [...new Set(values)]));
}

/** SQL Server has no year 0, and would answer with an error. */
const periodDateSchema = z.iso
  .datetime()
  .refine((date) => date >= '0001', 'The year must be 0001 or later');

export const eventListQuerySchema = pagingSchema
  .extend({
    owner: z.literal('me').optional(),
    search: searchSchema.optional(),
    category: commaSeparated(z.enum(EventCategory)).optional(),
    status: commaSeparated(z.enum(EventStatus)).optional(),
    /** With `to`: events that take place at any time in this period. */
    from: periodDateSchema.optional(),
    to: periodDateSchema.optional(),
    sortBy: z.enum(['startAt', 'name', 'capacity']).default('startAt'),
    order: sortOrderSchema.default('asc'),
  })
  .refine(({ from, to }) => !from || !to || new Date(from) <= new Date(to), {
    path: ['to'],
    error: 'The end of the period must not be before its start',
  });
export type EventListQuery = z.infer<typeof eventListQuerySchema>;
