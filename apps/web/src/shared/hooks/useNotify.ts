import { useSnackbar } from 'notistack';
import type { VariantType } from 'notistack';

export function useNotify() {
  const { enqueueSnackbar } = useSnackbar();

  function notify(message: string, variant: VariantType = 'default') {
    const isError = variant === 'error';
    // Errors stay until they are closed, so nobody misses them. The same error is shown only once.
    enqueueSnackbar(message, { variant, persist: isError, preventDuplicate: isError });
  }

  return {
    notify,
    success: (message: string) => notify(message, 'success'),
    error: (message: string) => notify(message, 'error'),
    info: (message: string) => notify(message, 'info'),
  };
}
