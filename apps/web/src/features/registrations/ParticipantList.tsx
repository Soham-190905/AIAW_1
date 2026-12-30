import {
  RegistrationStatus,
  type EventDto,
  type PageMeta,
  type RegistrationListQuery,
} from '@event-portal/shared';
import { Box, Button, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { ApiError } from '../../shared/api';
import { EmptyState, ErrorState, LoadingState, Pagination } from '../../shared/components';
import { useDebounce } from '../../shared/hooks/useDebounce';
import { ParticipantFilters } from './ParticipantFilters';
import { ParticipantTable } from './ParticipantTable';
import { participantsQuery } from './participantsQuery';
import { useParticipantFilters } from './useParticipantFilters';

export function ParticipantList({ event }: { event: EventDto }) {
  const { filters, change, searchText, setSearchText } = useParticipantFilters();
  const list = useRef<HTMLDivElement>(null);
  const [cancellations, setCancellations] = useState(0);

  // The button that was used disappears, so keyboard and screen reader users continue here.
  useEffect(() => {
    if (cancellations > 0) list.current?.focus();
  }, [cancellations]);

  return (
    <>
      <ParticipantFilters
        filters={filters}
        onChange={change}
        searchText={searchText}
        onSearchTextChange={setSearchText}
      />
      <Box ref={list} role="region" aria-label="Participant list" tabIndex={-1}>
        <Results
          event={event}
          filters={filters}
          onPageChange={(page) => change({ page })}
          onClearSearch={() => setSearchText('')}
          onCancelled={() => setCancellations((count) => count + 1)}
        />
      </Box>
    </>
  );
}

interface ResultsProps {
  event: EventDto;
  filters: RegistrationListQuery;
  onPageChange: (page: number) => void;
  onClearSearch: () => void;
  onCancelled: () => void;
}

function Results({ event, filters, onPageChange, onClearSearch, onCancelled }: ResultsProps) {
  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery(
    participantsQuery(event.id, filters),
  );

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
      <ParticipantTable registrations={data.data} event={event} onCancelled={onCancelled} />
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
