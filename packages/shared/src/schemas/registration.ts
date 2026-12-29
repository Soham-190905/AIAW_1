import { z } from 'zod';
import { RegistrationStatus } from '../enums';
import {
  designationSchema,
  MAX_SEARCH_LENGTH,
  organizationSchema,
  pagingSchema,
  personNameSchema,
  phoneSchema,
  sortOrderSchema,
} from './common';
import { emailSchema } from './auth';

export const personalRegistrationSchema = z.object({
  fullName: personNameSchema,
  email: emailSchema,
  phone: phoneSchema,
});
export type PersonalRegistrationInput = z.infer<typeof personalRegistrationSchema>;

export const professionalRegistrationSchema = z.object({
  organization: organizationSchema,
  designation: designationSchema,
});
export type ProfessionalRegistrationInput = z.infer<typeof professionalRegistrationSchema>;

export const reviewRegistrationSchema = z.object({
  consentAccepted: z.literal(true, 'Consent is required'),
});
export type ReviewRegistrationInput = z.infer<typeof reviewRegistrationSchema>;

/** API request fields. The API takes the account email and does not accept it in the body. */
export const registrationSchema = z
  .object({
    fullName: personNameSchema,
    phone: phoneSchema,
    organization: organizationSchema,
    designation: designationSchema,
    consentAccepted: z.literal(true, 'Consent is required'),
  })
  .strict();
export type RegistrationInput = z.infer<typeof registrationSchema>;

export const createRegistrationSchema = registrationSchema;
export type CreateRegistrationInput = RegistrationInput;

export const registrationListQuerySchema = pagingSchema.extend({
  search: z
    .string()
    .trim()
    .max(MAX_SEARCH_LENGTH, `Search must have at most ${MAX_SEARCH_LENGTH} characters`)
    .optional(),
  status: z.enum(RegistrationStatus).optional(),
  sortBy: z.enum(['registeredAt', 'fullName']).default('registeredAt'),
  order: sortOrderSchema.default('asc'),
});
export type RegistrationListQuery = z.infer<typeof registrationListQuerySchema>;
