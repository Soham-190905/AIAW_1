interface ErrorDefinition {
  status: number;
  message: string;
}

/** Every error code from the API contract, with its HTTP status and default message. */
export const ERRORS = {
  VALIDATION_ERROR: { status: 400, message: 'Some fields are missing or invalid.' },
  UNAUTHENTICATED: { status: 401, message: 'Please log in to continue.' },
  INVALID_CREDENTIALS: { status: 401, message: 'The email or password is wrong.' },
  FORBIDDEN: { status: 403, message: 'You are not allowed to do this.' },
  NOT_FOUND: { status: 404, message: 'This item does not exist.' },
  EMAIL_ALREADY_EXISTS: { status: 409, message: 'An account with this email already exists.' },
  DUPLICATE_REGISTRATION: {
    status: 409,
    message: 'You are already registered for this event.',
  },
  EVENT_FULL: { status: 409, message: 'This event has no seats left.' },
  EVENT_NOT_OPEN: { status: 409, message: 'Registration for this event is closed.' },
  EVENT_NOT_EDITABLE: {
    status: 409,
    message: 'A cancelled or completed event cannot be edited.',
  },
  EVENT_NOT_CANCELLABLE: {
    status: 409,
    message: 'This event is already cancelled or completed.',
  },
  EVENT_HAS_ACTIVE_REGISTRATIONS: {
    status: 409,
    message: 'An event with active registrations cannot be deleted. Cancel it instead.',
  },
  CAPACITY_BELOW_ACTIVE_REGISTRATIONS: {
    status: 409,
    message: 'The capacity cannot be lower than the number of active registrations.',
  },
  REGISTRATION_NOT_CANCELLABLE: {
    status: 409,
    message: 'This registration is already cancelled, or the event is completed.',
  },
  RATE_LIMITED: { status: 429, message: 'Too many attempts. Please try again in a minute.' },
  INTERNAL_ERROR: { status: 500, message: 'Something went wrong. Please try again.' },
} as const satisfies Record<string, ErrorDefinition>;

export type ErrorCode = keyof typeof ERRORS;
