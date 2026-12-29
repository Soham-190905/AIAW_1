import { ERRORS, type EventDetailsDto } from '@event-portal/shared';

/**
 * Why a participant can't register (SPEC 4.3), or `null` if they can.
 * It only explains the button. The API checks the same rules again.
 */
export function registrationBlock({
  status,
  myRegistration,
  isFull,
}: Pick<EventDetailsDto, 'status' | 'myRegistration' | 'isFull'>): string | null {
  if (status === 'CANCELLED') return 'This event was cancelled.';
  if (status === 'COMPLETED') return 'This event has ended.';
  if (status === 'ONGOING') return 'This event has already started.';
  if (myRegistration?.status === 'ACTIVE') return ERRORS.DUPLICATE_REGISTRATION.message;
  if (isFull) return ERRORS.EVENT_FULL.message;
  return null;
}
