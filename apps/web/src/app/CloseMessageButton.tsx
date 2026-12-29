import { IconButton } from '@mui/material';
import { useSnackbar, type SnackbarKey } from 'notistack';
import { CrossIcon } from '../shared/components/icons';

export function CloseMessageButton({ messageKey }: { messageKey: SnackbarKey }) {
  const { closeSnackbar } = useSnackbar();
  return (
    <IconButton
      color="inherit"
      aria-label="Close message"
      onClick={() => closeSnackbar(messageKey)}
      // The usual focus ring is hard to see on the coloured message.
      sx={{ '&:focus-visible': { outlineColor: 'currentColor', outlineOffset: -3 } }}
    >
      <CrossIcon fontSize="small" />
    </IconButton>
  );
}
