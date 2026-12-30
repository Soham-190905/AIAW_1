import type {
  RegistrationInput,
  RegistrationDto,
  EventDetailsDto,
  ItemResponse,
  PagedResponse,
  RegistrationListQuery,
} from '@event-portal/shared';
import { apiRequest } from '../../shared/api';

export async function createRegistration(
  eventId: string,
  input: RegistrationInput,
): Promise<RegistrationDto> {
  const response = await apiRequest<ItemResponse<RegistrationDto>>({
    method: 'POST',
    url: `/events/${encodeURIComponent(eventId)}/registrations`,
    data: input,
  });
  return response.data.data;
}

export async function fetchEvent(eventId: string): Promise<EventDetailsDto> {
  const response = await apiRequest<ItemResponse<EventDetailsDto>>({ url: `/events/${eventId}` });
  return response.data.data;
}

export async function fetchRegistrations(
  eventId: string,
  query: RegistrationListQuery,
): Promise<PagedResponse<RegistrationDto>> {
  const response = await apiRequest<PagedResponse<RegistrationDto>>({
    url: `/events/${eventId}/registrations`,
    params: query,
  });
  return response.data;
}

/** Every registration that matches the filters, on all pages. */
export async function fetchRegistrationsCsv(
  eventId: string,
  { search, status, sortBy, order }: RegistrationListQuery,
): Promise<string> {
  const response = await apiRequest<string>({
    url: `/events/${encodeURIComponent(eventId)}/registrations/export`,
    params: { search, status, sortBy, order },
  });
  return response.data;
}

export async function cancelRegistration(id: string): Promise<RegistrationDto> {
  const response = await apiRequest<ItemResponse<RegistrationDto>>({
    method: 'POST',
    url: `/registrations/${encodeURIComponent(id)}/cancel`,
  });
  return response.data.data;
}
