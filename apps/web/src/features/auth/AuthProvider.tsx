import type { SessionDto } from '@event-portal/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { apiClient, ApiError, AUTH_TOKEN_KEY, queryKeys } from '../../shared/api';
import * as authApi from './authApi';
import { AuthContext, type Auth } from './useAuth';

/** Keeps the session. Only the token is stored; the user is always loaded from the API. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(
    () => window.localStorage.getItem(AUTH_TOKEN_KEY) !== null,
  );

  const startSession = useCallback(
    ({ token, user }: SessionDto) => {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      queryClient.setQueryData(queryKeys.auth.me(), user);
      setHasToken(true);
    },
    [queryClient],
  );

  /** Also removes all loaded data, so the next user doesn't see it. */
  const endSession = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    setHasToken(false);
    queryClient.clear();
  }, [queryClient]);

  // A layout effect, because it must be ready before the first request is sent.
  useLayoutEffect(() => {
    const id = apiClient.interceptors.response.use(undefined, (error: unknown) => {
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') endSession();
      return Promise.reject(error);
    });
    return () => apiClient.interceptors.response.eject(id);
  }, [endSession]);

  const {
    data: user,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: authApi.fetchCurrentUser,
    enabled: hasToken,
    staleTime: Infinity,
    retry: false,
  });

  const auth = useMemo<Auth>(() => {
    const actions = {
      login: async (input: Parameters<Auth['login']>[0]) =>
        startSession(await authApi.login(input)),
      signup: async (input: Parameters<Auth['signup']>[0]) =>
        startSession(await authApi.signup(input)),
      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // The session ends here in any case.
        } finally {
          // The protected page is gone before this ends, so the caller decides where to go next.
          flushSync(endSession);
        }
      },
      retry: () => void refetch(),
    };
    if (!hasToken) return { status: 'anonymous', user: null, ...actions };
    if (user) return { status: 'authenticated', user, ...actions };
    return { status: isFetching ? 'loading' : 'error', user: null, ...actions };
  }, [endSession, hasToken, isFetching, refetch, startSession, user]);

  return <AuthContext value={auth}>{children}</AuthContext>;
}
