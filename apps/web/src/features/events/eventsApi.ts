import type { EventDto, EventListQuery, PagedResponse } from '@event-portal/shared';
import { apiRequest } from '../../shared/api';

export async function fetchEvents(
  query: Pick<EventListQuery, 'page'>,
): Promise<PagedResponse<EventDto>> {
  const response = await apiRequest<PagedResponse<EventDto>>({ url: '/events', params: query });
  return response.data;
}
