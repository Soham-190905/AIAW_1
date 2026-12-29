import { Box, Pagination as MuiPagination, Typography } from '@mui/material';

export function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <Box
      sx={{
        mt: 2,
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
      }}
    >
      <Typography variant="body2" color="text.secondary">
        Page {page} of {pageCount}
      </Typography>
      <MuiPagination
        count={pageCount}
        page={page}
        onChange={(_event, nextPage) => onChange(nextPage)}
        color="primary"
        shape="rounded"
        siblingCount={0}
      />
    </Box>
  );
}
