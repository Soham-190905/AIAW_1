export const queryKeys = {
  all: ['event-portal'] as const,
  auth: {
    me: () => [...queryKeys.all, 'auth', 'me'] as const,
  },
  dashboard: {
    all: () => [...queryKeys.all, 'dashboard'] as const,
  },
  events: {
    all: () => [...queryKeys.all, 'events'] as const,
    lists: () => [...queryKeys.events.all(), 'list'] as const,
    list: (filters: Record<string, unknown> = {}) =>
      [...queryKeys.events.lists(), filters] as const,
    details: () => [...queryKeys.events.all(), 'detail'] as const,
    detail: (eventId: string) => [...queryKeys.events.details(), eventId] as const,
  },
  registrations: {
    all: () => [...queryKeys.all, 'registrations'] as const,
    list: (eventId: string, filters: Record<string, unknown> = {}) =>
      [...queryKeys.registrations.all(), eventId, filters] as const,
  },
};
