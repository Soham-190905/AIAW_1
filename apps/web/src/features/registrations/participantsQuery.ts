import type { RegistrationListQuery } from '@event-portal/shared';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { fetchEvent, fetchRegistrations } from './registrationsApi';

export const eventQuery = (eventId: string) =>
  queryOptions({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () => fetchEvent(eventId),
    retry: false,
  });

export const participantsQuery = (eventId: string, filters: RegistrationListQuery) =>
  queryOptions({
    queryKey: queryKeys.registrations.list(eventId, filters),
    queryFn: () => fetchRegistrations(eventId, filters),
    // The old rows stay until the new ones are there, so the page doesn't jump.
    placeholderData: keepPreviousData,
    retry: false,
  });
