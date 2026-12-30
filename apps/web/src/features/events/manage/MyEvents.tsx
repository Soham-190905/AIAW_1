import { pagingSchema } from '@event-portal/shared';
import { Button } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { queryKeys } from '../../../shared/api';
import { EmptyState, ErrorState, LoadingState, Pagination } from '../../../shared/components';
import { errorMessage } from '../../auth/errorMessage';
import { fetchEvents } from '../eventsApi';
import { MyEventsTable } from './MyEventsTable';

/** Anything in the URL that isn't a page number opens page 1. */
const pageSchema = pagingSchema.shape.page.catch(1);

export function MyEvents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = pageSchema.parse(searchParams.get('page') ?? undefined);
  const query = { owner: 'me', page } as const;
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.events.list(query),
    queryFn: () => fetchEvents(query),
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
    return <EmptyState title="No events yet" description="Events you create are listed here." />;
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
      <MyEventsTable events={events} />
      <Pagination page={page} pageCount={meta.totalPages} onChange={openPage} />
    </>
  );
}
