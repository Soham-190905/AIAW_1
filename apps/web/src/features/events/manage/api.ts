import type {
  CreateEventInput,
  EventDetailsDto,
  EventDto,
  ItemResponse,
  PagedResponse,
  UpdateEventInput,
  UserDto,
} from '@event-portal/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest, queryKeys } from '../../../shared/api';

export function useMyEvents(page: number) {
  const params = { owner: 'me', page };
  return useQuery({
    queryKey: queryKeys.events.list(params),
    queryFn: async () =>
      (await apiRequest<PagedResponse<EventDto>>({ url: '/events', params })).data,
    placeholderData: keepPreviousData,
  });
}

/** Asking again doesn't help when the API refused the request, for example with 404. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const wasRefused = error instanceof ApiError && error.status !== null && error.status < 500;
  return !wasRefused && failureCount < 3;
}

/**
 * The event and the logged-in user for the edit page.
 * Nothing is loaded again while the form is open, so typed text can't get lost.
 */
export function useEventToEdit(id: string) {
  const options = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false };
  const event = useQuery({
    ...options,
    queryKey: queryKeys.events.detail(id),
    queryFn: async () =>
      (await apiRequest<ItemResponse<EventDetailsDto>>({ url: `/events/${id}` })).data.data,
  });
  const user = useQuery({
    ...options,
    queryKey: queryKeys.auth.me(),
    queryFn: async () => (await apiRequest<ItemResponse<UserDto>>({ url: '/auth/me' })).data.data,
  });
  return { event, user };
}

function useSaveEvent<Input>(method: 'POST' | 'PUT', url: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Input) =>
      (await apiRequest<ItemResponse<EventDto>>({ method, url, data })).data.data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all() });
    },
  });
}

export const useCreateEvent = () => useSaveEvent<CreateEventInput>('POST', '/events');
export const useUpdateEvent = (id: string) =>
  useSaveEvent<UpdateEventInput>('PUT', `/events/${id}`);
