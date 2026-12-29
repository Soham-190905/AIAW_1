import type { SvgIcon } from '@mui/material';
import { CalendarIcon, DashboardIcon, SearchIcon } from '../shared/components/icons';

interface NavigationItem {
  label: string;
  to: string;
  Icon: typeof SvgIcon;
}

export const navigation: NavigationItem[] = [
  { label: 'Dashboard', to: '/dashboard', Icon: DashboardIcon },
  { label: 'Events', to: '/events', Icon: SearchIcon },
  { label: 'My events', to: '/organizer/events', Icon: CalendarIcon },
];
