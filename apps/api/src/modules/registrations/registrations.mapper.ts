import type { RegistrationDto, RegistrationStatus } from '@event-portal/shared';
import type { Registration } from '../../generated/prisma/client';

export function toRegistrationDto(registration: Registration): RegistrationDto {
  return {
    id: registration.id,
    eventId: registration.eventId,
    fullName: registration.fullName,
    email: registration.email,
    phone: registration.phone,
    organization: registration.organization,
    designation: registration.designation,
    // The database allows only valid statuses.
    status: registration.status as RegistrationStatus,
    registeredAt: registration.registeredAt.toISOString(),
    cancelledAt: registration.cancelledAt?.toISOString() ?? null,
  };
}
