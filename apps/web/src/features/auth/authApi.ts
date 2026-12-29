import type {
  ItemResponse,
  LoginInput,
  SessionDto,
  SignupInput,
  UserDto,
} from '@event-portal/shared';
import { apiRequest } from '../../shared/api';

export async function login(input: LoginInput): Promise<SessionDto> {
  const response = await apiRequest<ItemResponse<SessionDto>>({
    method: 'POST',
    url: '/auth/login',
    data: input,
  });
  return response.data.data;
}

export async function signup(input: SignupInput): Promise<SessionDto> {
  const response = await apiRequest<ItemResponse<SessionDto>>({
    method: 'POST',
    url: '/auth/signup',
    data: input,
  });
  return response.data.data;
}

export async function fetchCurrentUser(): Promise<UserDto> {
  const response = await apiRequest<ItemResponse<UserDto>>({ url: '/auth/me' });
  return response.data.data;
}

/** The timeout keeps a slow API from holding up the logout. */
export async function logout(): Promise<void> {
  await apiRequest({ method: 'POST', url: '/auth/logout', timeout: 5_000 });
}
