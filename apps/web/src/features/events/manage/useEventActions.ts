import type { CancelEventInput, EventDto, ItemResponse } from '@event-portal/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest, queryKeys } from '../../../shared/api';

const eventUrl = (id: string) => `/events/${encodeURIComponent(id)}`;

/** Loads everything again that shows events or registrations. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    for (const { all } of [queryKeys.events, queryKeys.registrations, queryKeys.dashboard]) {
      void queryClient.invalidateQueries({ queryKey: all() });
    }
  };
}

export function useCancelEvent(id: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (data: CancelEventInput) => {
      await apiRequest<ItemResponse<EventDto>>({
        method: 'POST',
        url: `${eventUrl(id)}/cancel`,
        data,
      });
    },
    // Also after an error, because a refusal means that the page is outdated.
    onSettled: refresh,
  });
}

export function useDeleteEvent(id: string) {
  const queryClient = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async () => {
      await apiRequest<void>({ method: 'DELETE', url: eventUrl(id) });
    },
    onSuccess: () => queryClient.removeQueries({ queryKey: queryKeys.events.detail(id) }),
    onSettled: refresh,
  });
}
