import type {
  PagedResponse,
  RegistrationInput,
  RegistrationDto,
  RegistrationListQuery,
  UserDto,
} from '@event-portal/shared';
import { deriveEventStatus, EventStatus, isFull, RegistrationStatus } from '@event-portal/shared';
import { AppError } from '../../errors/AppError';
import { toPageMeta, toRange } from '../../lib/paging';
import { isUniqueViolation, withTransaction } from '../../lib/transaction';
import { lockEvent } from '../events/events.repository';
import { toRegistrationDto } from './registrations.mapper';
import * as repository from './registrations.repository';

export async function createRegistration(
  eventId: string,
  input: RegistrationInput,
  user: UserDto,
): Promise<RegistrationDto> {
  try {
    const registration = await withTransaction(async (tx) => {
      const event = await lockEvent(tx, eventId);
      if (!event) throw new AppError('NOT_FOUND');

      const now = new Date();
      if (deriveEventStatus(event, now) !== EventStatus.UPCOMING) {
        throw new AppError('EVENT_NOT_OPEN');
      }

      const existing = await repository.findUserRegistration(tx, eventId, user.id);
      if (existing?.status === RegistrationStatus.ACTIVE) {
        throw new AppError('DUPLICATE_REGISTRATION');
      }

      if (isFull({ capacity: event.capacity, activeRegistrations: event.activeCount })) {
        throw new AppError('EVENT_FULL');
      }

      const saved = existing
        ? await repository.reactivateRegistration(tx, existing.id, user, input, now)
        : await repository.createRegistration(tx, eventId, user, input, now);
      await repository.incrementActiveCount(tx, eventId);
      return saved;
    });

    return toRegistrationDto(registration);
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('DUPLICATE_REGISTRATION');
    throw error;
  }
}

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
