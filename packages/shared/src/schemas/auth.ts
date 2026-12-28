import { z } from 'zod';
import { Role } from '../enums';
import { designationSchema, organizationSchema, personNameSchema, phoneSchema } from './common';

/** Emails are stored and compared in lower case. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(255, 'Email must have at most 255 characters')
  .pipe(z.email('Enter a valid email address'));

export const newPasswordSchema = z
  .string()
  .min(8, 'Password must have at least 8 characters')
  .max(72, 'Password must have at most 72 characters')
  .regex(/\p{L}/u, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one digit');

export const signupSchema = z.object({
  name: personNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
  role: z.enum(Role),
  phone: phoneSchema.optional(),
  organization: organizationSchema.optional(),
  designation: designationSchema.optional(),
});
export type SignupInput = z.infer<typeof signupSchema>;

/** Login doesn't repeat the password rules, so they can change without locking anyone out. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;
