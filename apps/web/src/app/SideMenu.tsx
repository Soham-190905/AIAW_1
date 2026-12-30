import { Role, type UserDto } from '@event-portal/shared';
import { Box, ListItemButton, Typography, type SxProps, type Theme } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router';
import { LogOutIcon } from '../shared/components/icons';
import { navigationFor } from './navigation';

interface SideMenuProps {
  label: string;
  user: UserDto | null;
  onLogout: () => void;
  onNavigate?: () => void;
  sx?: SxProps<Theme>;
}

const item = {
  flexGrow: 0,
  minHeight: 44,
  px: 1.5,
  gap: 1.5,
  borderRadius: 1,
  fontSize: '1rem',
  fontWeight: 600,
  '&:hover': { bgcolor: 'primary.main' },
  '&:focus-visible': { outlineColor: 'currentColor', outlineOffset: -3 },
  '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'common.white', color: 'primary.dark' },
} satisfies SxProps<Theme>;

/** The dark menu: beside the page for organizers, and in the drawer on small screens. */
export function SideMenu({ label, user, onLogout, onNavigate, sx }: SideMenuProps) {
  const { pathname } = useLocation();

  return (
    <Box
      component="nav"
      aria-label={label}
      sx={[
        {
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
          px: 1.5,
          py: 3,
          overflowY: 'auto',
          bgcolor: 'primary.dark',
          color: 'common.white',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Typography sx={{ px: 1.5, pb: 3, fontSize: '1.125rem', fontWeight: 800 }}>
        Event Portal
      </Typography>
      {navigationFor(user).map(({ label: text, to, Icon }) => {
        const selected = pathname.startsWith(to);
        return (
          <ListItemButton
            key={to}
            component={RouterLink}
            to={to}
            selected={selected}
            aria-current={selected ? 'page' : undefined}
            onClick={onNavigate}
            sx={item}
          >
            <Icon fontSize="small" />
            {text}
          </ListItemButton>
        );
      })}
      {user && (
        <Box sx={{ mt: 'auto', pt: 3 }}>
          <Box sx={{ px: 1.5, pb: 1.5 }}>
            <Typography noWrap sx={{ fontWeight: 700 }}>
              {user.name}
            </Typography>
            <Typography variant="body2">
              {user.role === Role.ORGANIZER ? 'Organizer' : 'Participant'}
            </Typography>
          </Box>
          <ListItemButton component="button" onClick={onLogout} sx={[item, { width: '100%' }]}>
            <LogOutIcon fontSize="small" />
            Log out
          </ListItemButton>
        </Box>
      )}
    </Box>
  );
}
