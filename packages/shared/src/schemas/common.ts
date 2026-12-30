import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 100;
/** As long as the longest searched column. SQL Server fails on much longer texts. */
export const MAX_SEARCH_LENGTH = 255;

/** Values come from the URL as text, so they are converted to numbers. */
export const pagingSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type Paging = z.infer<typeof pagingSchema>;

export const sortOrderSchema = z.enum(['asc', 'desc']);
export type SortOrder = z.infer<typeof sortOrderSchema>;

export const searchSchema = z
  .string()
  .trim()
  .max(MAX_SEARCH_LENGTH, `Search must have at most ${MAX_SEARCH_LENGTH} characters`);

export const idSchema = z.uuid('Invalid ID');

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?\d{10,15}$/, 'Enter 10 to 15 digits, with an optional + at the start');

export function requiredText(label: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .min(min, `${label} must have at least ${min} characters`)
    .max(max, `${label} must have at most ${max} characters`);
}

export const personNameSchema = requiredText('Name', 2, 100);
export const organizationSchema = requiredText('Organization', 2, 150);
export const designationSchema = requiredText('Designation', 2, 100);
