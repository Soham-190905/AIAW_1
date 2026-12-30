import type { EventListQuery } from '@event-portal/shared';
import { Box, Button } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../shared/api';
import { EmptyState, ErrorState, LoadingState, Pagination } from '../../shared/components';
import { errorMessage } from '../auth/errorMessage';
import { EventCard } from './EventCard';
import { EventFilters } from './EventFilters';
import { fetchEvents } from './eventsApi';
import { useEventFilters } from './useEventFilters';

export function EventList() {
  const { filters, change, clear, searchText, setSearchText } = useEventFilters();

  return (
    <>
      <EventFilters
        filters={filters}
        onChange={change}
        onClear={clear}
        searchText={searchText}
        onSearchTextChange={setSearchText}
      />
      <Results filters={filters} onPageChange={(page) => change({ page })} />
    </>
  );
}

interface ResultsProps {
  filters: EventListQuery;
  onPageChange: (page: number) => void;
}

function Results({ filters, onPageChange }: ResultsProps) {
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.events.list(filters),
    queryFn: () => fetchEvents(filters),
    // The old page stays until the next one is there, so the page buttons don't jump.
    placeholderData: keepPreviousData,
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
        title="No events found"
        description="Change the filters, or clear them to see all upcoming and ongoing events."
      />
    );
  }
  if (events.length === 0) {
    return (
      <EmptyState
        title="No events on this page"
        action={
          <Button variant="outlined" onClick={() => onPageChange(1)}>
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
      <Pagination page={filters.page} pageCount={meta.totalPages} onChange={onPageChange} />
    </>
  );
}
