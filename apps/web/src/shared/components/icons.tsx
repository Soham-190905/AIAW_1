import { createSvgIcon } from '@mui/material/utils';

function createIcon(name: string, path: string) {
  return createSvgIcon(
    <path
      d={path}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />,
    name,
  );
}

export const CheckIcon = createIcon('Check', 'M4 12l5 5L20 6');
export const CrossIcon = createIcon('Cross', 'M5 5l14 14M19 5L5 19');
export const CalendarIcon = createIcon('Calendar', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4');
export const ClockIcon = createIcon('Clock', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2');
export const FlagIcon = createIcon('Flag', 'M5 21V4h13l-3 4.5 3 4.5H5');
export const SearchIcon = createIcon('Search', 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M16 16l5 5');
export const DashboardIcon = createIcon(
  'Dashboard',
  'M4 4h7v9H4zM15 4h5v5h-5zM15 13h5v7h-5zM4 17h7v3H4z',
);
export const LogOutIcon = createIcon('LogOut', 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4');
export const DownloadIcon = createIcon('Download', 'M12 4v11M7 11l5 5 5-5M4 20h16');
export const BackIcon = createIcon('Back', 'M20 12H4M10 6l-6 6 6 6');
