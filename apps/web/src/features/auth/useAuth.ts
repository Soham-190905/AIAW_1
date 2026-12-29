import type { LoginInput, SignupInput, UserDto } from '@event-portal/shared';
import { createContext, useContext } from 'react';

type Session =
  | { status: 'authenticated'; user: UserDto }
  /** `error`: there is a token, but the user could not be loaded. */
  | { status: 'anonymous' | 'loading' | 'error'; user: null };

export type Auth = Session & {
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Loads the user again after an error. */
  retry: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider above it.');
  return auth;
}
