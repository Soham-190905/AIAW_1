import { ERRORS, type ErrorCode, type FieldError } from '@event-portal/shared';

/** An expected error. The error handler turns it into the response from the API contract. */
export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    readonly details: FieldError[] = [],
  ) {
    super(ERRORS[code].message);
    this.name = 'AppError';
    this.status = ERRORS[code].status;
  }
}
