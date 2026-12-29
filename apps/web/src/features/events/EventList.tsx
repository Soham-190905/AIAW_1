import { pagingSchema } from '@event-portal/shared';
import { Box, Button } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { queryKeys } from '../../shared/api';
import { EmptyState, ErrorState, LoadingState, Pagination } from '../../shared/components';
import { errorMessage } from '../auth/errorMessage';
import { EventCard } from './EventCard';
import { fetchEvents } from './eventsApi';

/** Anything in the URL that isn't a page number opens page 1. */
const pageSchema = pagingSchema.shape.page.catch(1);

export function EventList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = pageSchema.parse(searchParams.get('page') ?? undefined);
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.events.list({ page }),
    queryFn: () => fetchEvents({ page }),
    // The old page stays until the next one is there, so the page buttons don't jump.
    placeholderData: keepPreviousData,
  });

  // Changes only the page, so other values in the URL are kept.
  const openPage = (nextPage: number) =>
    setSearchParams((params) => {
      params.set('page', String(nextPage));
      return params;
    });

  if (!data) {
    return error && !isFetching ? (
      <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
    ) : (
      <LoadingState label="Loading events" />
    );
  }

  const { data: events, meta } = data;
  if (meta.total === 0) {
    return (
      <EmptyState
        title="No events yet"
        description="New events appear here as soon as an organizer adds them."
      />
    );
  }
  if (events.length === 0) {
    return (
      <EmptyState
        title="No events on this page"
        action={
          <Button variant="outlined" onClick={() => openPage(1)}>
            Go to the first page
          </Button>
        }
      />
    );
  }

  return (
    <>
      <Box
        component="ul"
        aria-label="Events"
        sx={{
          m: 0,
          p: 0,
          listStyle: 'none',
          display: 'grid',
          gap: 2,
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
        }}
      >
        {events.map((event) => (
          <li key={event.id}>
            <EventCard event={event} />
          </li>
        ))}
      </Box>
      <Pagination page={page} pageCount={meta.totalPages} onChange={openPage} />
    </>
  );
}
