import { useSnackbar } from 'notistack';
import type { VariantType } from 'notistack';

export function useNotify() {
  const { enqueueSnackbar } = useSnackbar();

  return {
    notify(message: string, variant: VariantType = 'default') {
      enqueueSnackbar(message, { variant });
    },
    success(message: string) {
      enqueueSnackbar(message, { variant: 'success' });
    },
    error(message: string) {
      enqueueSnackbar(message, { variant: 'error' });
    },
    info(message: string) {
      enqueueSnackbar(message, { variant: 'info' });
    },
  };
}
