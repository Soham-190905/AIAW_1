import { pagingSchema, type EventDto } from '@event-portal/shared';
import {
  Button,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Navigate, Link as RouterLink, useSearchParams } from 'react-router';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  StatusChip,
} from '../../../shared/components';
import { useMyEvents } from './api';
import { formatDateTime, toLabel } from './format';
import { isEditable } from './isEditable';

const pageSchema = pagingSchema.shape.page.catch(1);

function CreateEventButton() {
  return (
    <Button component={RouterLink} to="/organizer/events/new" variant="contained">
      Create event
    </Button>
  );
}

function EventsTable({ events }: { events: EventDto[] }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table aria-label="My events">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Start</TableCell>
            <TableCell>End</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Registered / capacity</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell component="th" scope="row">
                <Link component={RouterLink} to={`/events/${event.id}`}>
                  {event.name}
                </Link>
              </TableCell>
              <TableCell>{toLabel(event.category)}</TableCell>
              <TableCell>{formatDateTime(event.startAt)}</TableCell>
              <TableCell>{formatDateTime(event.endAt)}</TableCell>
              <TableCell>
                <StatusChip status={event.status} />
              </TableCell>
              <TableCell align="right">
                {event.activeRegistrations} / {event.capacity}
              </TableCell>
              <TableCell>
                {isEditable(event) && (
                  <Button
                    component={RouterLink}
                    to={`/organizer/events/${event.id}/edit`}
                    size="small"
                    aria-label={`Edit ${event.name}`}
                  >
                    Edit
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function MyEventsContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = pageSchema.parse(searchParams.get('page') ?? undefined);
  const { data, error, isPlaceholderData, refetch } = useMyEvents(page);

  if (error) return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  if (!data) return <LoadingState label="Loading events" />;

  const { total, totalPages } = data.meta;
  if (total === 0) {
    return (
      <EmptyState
        title="You have no events yet"
        description="Create your first event to see it here."
        action={<CreateEventButton />}
      />
    );
  }
  if (page > totalPages && !isPlaceholderData) {
    return <Navigate to={`?page=${totalPages}`} replace />;
  }
  return (
    <>
      <EventsTable events={data.data} />
      <Pagination
        page={page}
        pageCount={totalPages}
        onChange={(nextPage) => setSearchParams({ page: String(nextPage) })}
      />
    </>
  );
}

export function MyEventsPage() {
  return (
    <main>
      <PageHeader title="My events" actions={<CreateEventButton />} />
      <MyEventsContent />
    </main>
  );
}
