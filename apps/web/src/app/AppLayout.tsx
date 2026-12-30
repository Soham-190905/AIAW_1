import { Role } from '@event-portal/shared';
import { useState, type ReactNode } from 'react';
import { AppBar, Box, Button, Drawer, IconButton, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../features/auth/useAuth';
import { navigationFor } from './navigation';
import { SideMenu } from './SideMenu';

/** On wide screens organizers have the menu beside the page, everyone else above it. */
export function AppLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const hasSidebar = user?.role === Role.ORGANIZER;

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    // Without the last page, so the next user starts on their own start page.
    await navigate('/login', { replace: true });
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      {hasSidebar && (
        <SideMenu
          label="Main navigation"
          user={user}
          onLogout={handleLogout}
          sx={{
            display: { xs: 'none', md: 'flex' },
            position: 'sticky',
            top: 0,
            flexShrink: 0,
            width: 248,
            height: '100vh',
          }}
        />
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="static"
          color="inherit"
          elevation={1}
          sx={{ display: { md: hasSidebar ? 'none' : 'flex' } }}
        >
          <Toolbar sx={{ width: '100%', maxWidth: 1280, mx: 'auto', gap: 2 }}>
            <Typography
              component={RouterLink}
              to="/events"
              variant="h6"
              color="primary"
              sx={{ fontWeight: 700, textDecoration: 'none', flexGrow: 1 }}
            >
              Event Portal
            </Typography>
            {!hasSidebar && (
              <Box
                component="nav"
                aria-label="Main navigation"
                sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}
              >
                {navigationFor(user).map((item) => (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    color={location.pathname.startsWith(item.to) ? 'primary' : 'inherit'}
                  >
                    {item.label}
                  </Button>
                ))}
              </Box>
            )}
            {user && !hasSidebar && (
              <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="textSecondary" noWrap sx={{ maxWidth: 200 }}>
                  {user.name}
                </Typography>
                <Button color="inherit" onClick={handleLogout}>
                  Log out
                </Button>
              </Box>
            )}
            <IconButton
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
            >
              <Typography component="span" aria-hidden="true">
                Menu
              </Typography>
            </IconButton>
          </Toolbar>
        </AppBar>
        <Drawer anchor="right" open={menuOpen} onClose={closeMenu}>
          <SideMenu
            label="Mobile navigation"
            user={user}
            onLogout={handleLogout}
            onNavigate={closeMenu}
            sx={{ width: 'min(80vw, 300px)', flex: 1 }}
          />
        </Drawer>
        <Box
          component="div"
          sx={{ width: '100%', maxWidth: 1280, mx: 'auto', p: { xs: 2, sm: 3, md: 4 }, flex: 1 }}
        >
          {children}
        </Box>
        <Box component="footer" sx={{ py: 2, px: 3, textAlign: 'center', color: 'text.secondary' }}>
          <Typography variant="body2">Event Portal</Typography>
        </Box>
      </Box>
    </Box>
  );
}
