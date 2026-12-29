import axios, { type AxiosRequestConfig } from 'axios';
import { ERRORS, type ErrorCode, type FieldError } from '@event-portal/shared';
import { env } from '../../config/env';

export const AUTH_TOKEN_KEY = 'event-portal-token';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly code: ErrorCode | 'NETWORK_ERROR' | 'UNKNOWN_ERROR',
    readonly details: FieldError[] = [],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiErrorResponse = {
  error?: {
    code?: string;
    message?: string;
    details?: FieldError[];
    requestId?: string;
  };
};

function isErrorCode(value: string): value is ErrorCode {
  return Object.hasOwn(ERRORS, value);
}

function normalizeError(error: unknown): ApiError {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return new ApiError('Something went wrong. Please try again.', null, 'UNKNOWN_ERROR');
  }

  const status = error.response?.status ?? null;
  const payload = error.response?.data?.error;
  const code = payload?.code;
  const message = payload?.message;

  if (status === null) {
    return new ApiError(
      'Unable to reach the server. Check your connection and try again.',
      null,
      'NETWORK_ERROR',
    );
  }

  return new ApiError(
    message || 'Something went wrong. Please try again.',
    status,
    code && isErrorCode(code) ? code : 'UNKNOWN_ERROR',
    Array.isArray(payload?.details) ? payload.details : [],
    payload?.requestId,
  );
}

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeError(error)),
);

export function apiRequest<T>(config: AxiosRequestConfig) {
  return apiClient.request<T>(config);
}
