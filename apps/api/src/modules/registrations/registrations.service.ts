import type {
  PagedResponse,
  RegistrationDto,
  RegistrationListQuery,
  UserDto,
} from '@event-portal/shared';
import { AppError } from '../../errors/AppError';
import { toPageMeta, toRange } from '../../lib/paging';
import { toRegistrationDto } from './registrations.mapper';
import * as repository from './registrations.repository';

export async function listRegistrations(
  eventId: string,
  query: RegistrationListQuery,
  user: UserDto,
): Promise<PagedResponse<RegistrationDto>> {
  await checkEventOwner(eventId, user);
  const { registrations, total } = await repository.findRegistrations(
    eventId,
    query,
    toRange(query),
  );
  return { data: registrations.map(toRegistrationDto), meta: toPageMeta(query, total) };
}

async function checkEventOwner(eventId: string, user: UserDto): Promise<void> {
  const event = await repository.findEventOwner(eventId);
  if (!event) throw new AppError('NOT_FOUND');
  if (event.organizerId !== user.id) throw new AppError('FORBIDDEN');
}
