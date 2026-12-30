import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { cancelRegistration } from './registrationsApi';

export function useCancelRegistration(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelRegistration(id),
    // Also after an error, because a refusal means that the page is outdated.
    onSettled: () => {
      for (const { all } of [queryKeys.registrations, queryKeys.events, queryKeys.dashboard]) {
        void queryClient.invalidateQueries({ queryKey: all() });
      }
    },
  });
}
