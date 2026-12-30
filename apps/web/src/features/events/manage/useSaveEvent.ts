import type {
  CreateEventInput,
  EventDto,
  ItemResponse,
  UpdateEventInput,
} from '@event-portal/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest, queryKeys } from '../../../shared/api';

function useSaveEvent<Input>(method: 'POST' | 'PUT', url: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Input) => {
      const response = await apiRequest<ItemResponse<EventDto>>({ method, url, data });
      return response.data.data;
    },
    onSuccess: (event) => {
      // The details page opens next and shows the new values at once.
      queryClient.setQueryData(queryKeys.events.detail(event.id), event);
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all() });
    },
  });
}

export const useCreateEvent = () => useSaveEvent<CreateEventInput>('POST', '/events');
export const useUpdateEvent = (id: string) =>
  useSaveEvent<UpdateEventInput>('PUT', `/events/${encodeURIComponent(id)}`);
