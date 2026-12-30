import { Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';

/** A part of the dashboard. Screen readers can jump to it by its title. */
export function DashboardSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <Typography id={titleId} component="h2" variant="h2" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </section>
  );
}
