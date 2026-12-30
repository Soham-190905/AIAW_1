import type {
  EventDetailsDto,
  EventDto,
  EventListQuery,
  ItemResponse,
  PagedResponse,
} from '@event-portal/shared';
import { ApiError, apiRequest } from '../../shared/api';

export async function fetchEvents({
  category,
  status,
  ...query
}: Partial<EventListQuery>): Promise<PagedResponse<EventDto>> {
  const response = await apiRequest<PagedResponse<EventDto>>({
    url: '/events',
    // The API expects several values separated by commas.
    params: { ...query, category: category?.join(), status: status?.join() },
  });
  return response.data;
}

/** `null` when the event doesn't exist. That is an answer, so it isn't requested again. */
export async function fetchEvent(id: string): Promise<EventDetailsDto | null> {
  try {
    const response = await apiRequest<ItemResponse<EventDetailsDto>>({
      url: `/events/${encodeURIComponent(id)}`,
    });
    return response.data.data;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') return null;
    throw error;
  }
}
