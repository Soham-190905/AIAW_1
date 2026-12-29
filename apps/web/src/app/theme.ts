import { createTheme } from '@mui/material';

/** Text sizes: 16px for normal text, and nothing below 14px. */
const SMALL = '0.875rem';
/** Everything that can be clicked is at least this tall, so it is easy to hit on a phone. */
const TARGET = 44;

const CONTROL_BORDER = '#667573';

/**
 * The look of the design. Pages use it through theme colours, for example `color="primary"`.
 * `main` is for text, icons and buttons. `light` is the matching background.
 */
export const theme = createTheme({
  palette: {
    primary: { main: '#0b5a5c', dark: '#073f41', light: '#dcecea' },
    success: { main: '#1b6b3a', light: '#e0f2e6' },
    warning: { main: '#7d4e00', light: '#fdeecb' },
    error: { main: '#ab2320', dark: '#861a18', light: '#fde6e3' },
    info: { main: '#45566b', light: '#e6ebf1' },
    text: { primary: '#14211f', secondary: '#51605e' },
    divider: '#d5dddb',
  },
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: '"Schibsted Grotesk", system-ui, "Segoe UI", sans-serif',
    h1: { fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 750, lineHeight: 1.05 },
    h2: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.15 },
    h3: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.25 },
    button: { fontSize: '1rem', fontWeight: 650, textTransform: 'none' },
    caption: { fontSize: SMALL },
    overline: { fontSize: SMALL },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Always there, so the page doesn't move sideways when a list gets shorter.
        html: { overflowY: 'scroll' },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animation: 'none !important',
            transition: 'none !important',
          },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: ({ theme: { palette } }) => ({
          '&:focus-visible': { outline: `3px solid ${palette.primary.main}`, outlineOffset: 2 },
        }),
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: TARGET } },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: TARGET, minHeight: TARGET } } },
    MuiPaginationItem: {
      styleOverrides: {
        root: { minWidth: TARGET, height: TARGET, margin: 0 },
        ellipsis: {
          height: TARGET,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
    },
    // Inside the tab, because the row of tabs cuts off everything around it.
    MuiTab: { styleOverrides: { root: { '&:focus-visible': { outlineOffset: -3 } } } },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: CONTROL_BORDER } } },
    MuiFormHelperText: { styleOverrides: { root: { fontSize: SMALL } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 8 } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 8 } } },
    MuiAlert: {
      styleOverrides: {
        standard: ({ theme: { palette }, ownerState: { severity = 'success' } }) => ({
          color: palette[severity].main,
          backgroundColor: palette[severity].light,
          '& .MuiAlert-icon': { color: 'inherit' },
        }),
      },
    },
  },
});
