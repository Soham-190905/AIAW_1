import {
  RegistrationStatus,
  type PageMeta,
  type RegistrationListQuery,
} from '@event-portal/shared';
import { Box, Button, Typography } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { ApiError, queryKeys } from '../../shared/api';
import { EmptyState, ErrorState, LoadingState, Pagination } from '../../shared/components';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { ParticipantFilters } from './ParticipantFilters';
import { ParticipantTable } from './ParticipantTable';
import { fetchRegistrations } from './registrationsApi';
import { useParticipantFilters } from './useParticipantFilters';

export function ParticipantList({ eventId }: { eventId: string }) {
  const { filters, change, searchText, setSearchText } = useParticipantFilters();

  return (
    <>
      <ParticipantFilters
        filters={filters}
        onChange={change}
        searchText={searchText}
        onSearchTextChange={setSearchText}
      />
      <Results
        eventId={eventId}
        filters={filters}
        onPageChange={(page) => change({ page })}
        onClearSearch={() => setSearchText('')}
      />
    </>
  );
}

interface ResultsProps {
  eventId: string;
  filters: RegistrationListQuery;
  onPageChange: (page: number) => void;
  onClearSearch: () => void;
}

function Results({ eventId, filters, onPageChange, onClearSearch }: ResultsProps) {
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: queryKeys.registrations.list(eventId, filters),
    queryFn: () => fetchRegistrations(eventId, filters),
    // The old rows stay until the new ones are there, so the page doesn't jump.
    placeholderData: keepPreviousData,
    retry: false,
  });

  // Only when loading takes longer, otherwise the list blinks on every change.
  const isSlow = useDebounce(isPlaceholderData, 300) && isPlaceholderData;

  // Another organizer's event: trying again would not help.
  if (error instanceof ApiError && error.code === 'FORBIDDEN')
    return <Navigate to="/403" replace />;
  if (error && !isFetching) {
    return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  }
  if (!data) return <LoadingState label="Loading participants" />;

  if (data.meta.total === 0) {
    return <NoResults filters={filters} onClearSearch={onClearSearch} />;
  }
  if (data.data.length === 0) {
    return (
      <EmptyState
        title="This page is empty"
        action={<Button onClick={() => onPageChange(1)}>Go to the first page</Button>}
      />
    );
  }
  return (
    <Box aria-busy={isPlaceholderData} sx={{ opacity: isSlow ? 0.6 : 1 }}>
      <ParticipantTable registrations={data.data} />
      <Typography role="status" variant="body2" color="textSecondary" sx={{ mt: 2 }}>
        {describeRange(data.meta, data.data.length)}
      </Typography>
      <Pagination page={filters.page} pageCount={data.meta.totalPages} onChange={onPageChange} />
    </Box>
  );
}

function describeRange({ page, pageSize, total }: PageMeta, count: number): string {
  const first = (page - 1) * pageSize + 1;
  return `${first} to ${first + count - 1} of ${total} ${total === 1 ? 'registration' : 'registrations'}`;
}

function NoResults({
  filters: { search, status },
  onClearSearch,
}: Pick<ResultsProps, 'filters' | 'onClearSearch'>) {
  if (search) {
    return (
      <EmptyState
        title="No matches"
        description={`Nobody here matches “${search}”.`}
        action={<Button onClick={onClearSearch}>Clear search</Button>}
      />
    );
  }
  switch (status) {
    case RegistrationStatus.ACTIVE:
      return (
        <EmptyState
          title="No active registrations"
          description="People with a seat will be listed here."
        />
      );
    case RegistrationStatus.CANCELLED:
      return (
        <EmptyState
          title="No cancelled registrations"
          description="Cancelled registrations will be listed here."
        />
      );
    default:
      return (
        <EmptyState
          title="No registrations yet"
          description="People who register will be listed here."
        />
      );
  }
}
