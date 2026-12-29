import type {
  EventDetailsDto,
  ItemResponse,
  PagedResponse,
  RegistrationDto,
  RegistrationListQuery,
} from '@event-portal/shared';
import { apiRequest } from '../../shared/api';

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
