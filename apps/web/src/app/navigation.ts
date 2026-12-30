import { Role, type UserDto } from '@event-portal/shared';
import type { SvgIcon } from '@mui/material';
import { CalendarIcon, DashboardIcon, SearchIcon } from '../shared/components/icons';

interface NavigationItem {
  label: string;
  to: string;
  Icon: typeof SvgIcon;
  /** Only this role sees the entry. Without a role, everyone sees it. */
  role?: Role;
}

const navigation: NavigationItem[] = [
  { label: 'Dashboard', to: '/dashboard', Icon: DashboardIcon, role: Role.ORGANIZER },
  { label: 'Events', to: '/events', Icon: SearchIcon },
  { label: 'My events', to: '/organizer/events', Icon: CalendarIcon, role: Role.ORGANIZER },
];

/** The menu entries of this user. */
export function navigationFor(user: UserDto | null): NavigationItem[] {
  return navigation.filter(({ role }) => !role || role === user?.role);
}
