import type { EventCategory, EventStatus, RegistrationStatus, Role } from './enums';
import type { ErrorCode } from './errors';

/** Date and time as ISO-8601 text in UTC. */
export type IsoDateTime = string;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  organization: string | null;
  designation: string | null;
}

/** Answer to signup and login. */
export interface SessionDto {
  token: string;
  expiresAt: IsoDateTime;
  user: UserDto;
}

export interface EventDto {
  id: string;
  name: string;
  description: string;
  category: EventCategory;
  venue: string;
  startAt: IsoDateTime;
  endAt: IsoDateTime;
  status: EventStatus;
  capacity: number;
  activeRegistrations: number;
  availableSeats: number;
  isFull: boolean;
  cancelledAt: IsoDateTime | null;
  cancellationReason: string | null;
  organizer: { id: string; name: string };
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface EventDetailsDto extends EventDto {
  /** Only sent to participants. `null` when they never registered. */
  myRegistration?: { id: string; status: RegistrationStatus } | null;
}

export interface RegistrationDto {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  designation: string;
  status: RegistrationStatus;
  registeredAt: IsoDateTime;
  cancelledAt: IsoDateTime | null;
}

export interface DashboardDto {
  stats: {
    totalEvents: number;
    upcoming: number;
    ongoing: number;
    completed: number;
    cancelled: number;
    totalRegistrations: number;
  };
  registrationsPerEvent: { eventId: string; name: string; active: number; capacity: number }[];
  upcomingEvents: EventDto[];
}

export interface ItemResponse<T> {
  data: T;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PagedResponse<T> {
  data: T[];
  meta: PageMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    /** Filled for `VALIDATION_ERROR`, otherwise empty. */
    details: FieldError[];
    requestId: string;
  };
}
