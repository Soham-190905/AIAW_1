import { ApiError } from '../../shared/api';

/** When the API refused the request, trying again doesn't help, so its reason is shown instead. */
export function failureMessage(error: unknown, tryAgain: string): string {
  const isRefusal =
    error instanceof ApiError && error.status !== null && error.status >= 400 && error.status < 500;
  return isRefusal ? error.message : tryAgain;
}
