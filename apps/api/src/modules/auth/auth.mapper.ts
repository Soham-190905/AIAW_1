import type { Role, UserDto } from '@event-portal/shared';
import type { User } from '../../generated/prisma/client';

/** Names every field, so the password hash can't get into a response. */
export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    // The database allows only valid roles.
    role: user.role as Role,
    phone: user.phone,
    organization: user.organization,
    designation: user.designation,
  };
}
