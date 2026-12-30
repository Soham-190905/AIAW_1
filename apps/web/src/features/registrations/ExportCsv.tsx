import { Button, Typography } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { DownloadIcon } from '../../shared/components/icons';
import { useNotify } from '../../shared/hooks/useNotify';
import { countRows, csvFileName, saveCsv } from './csvFile';
import { failureMessage } from './failureMessage';
import { eventQuery, participantsQuery } from './participantsQuery';
import { fetchRegistrationsCsv } from './registrationsApi';
import { useUrlFilters } from './useParticipantFilters';

const HINT_ID = 'export-csv-hint';

/** Looks at what the page has already loaded, without a request of its own. */
function useLoaded(eventId: string) {
  const filters = useUrlFilters();
  const { data: event } = useQuery({ ...eventQuery(eventId), enabled: false });
  const { data: list } = useQuery({ ...participantsQuery(eventId, filters), enabled: false });
  return { filters, event, isNobodyThere: list?.meta.total === 0 };
}

export function ExportButton({ eventId }: { eventId: string }) {
  const { filters, event, isNobodyThere } = useLoaded(eventId);
  const { success, error } = useNotify();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: () => fetchRegistrationsCsv(eventId, filters),
  });

  const exportCsv = async (eventName: string) => {
    try {
      const csv = await mutateAsync();
      saveCsv(csv, csvFileName(eventName));
      const count = countRows(csv);
      success(
        `Exported ${count} ${count === 1 ? 'registration' : 'registrations'} for ${eventName}.`,
      );
    } catch (cause) {
      error(failureMessage(cause, 'The file wasn’t created. Try again.'));
    }
  };

  return (
    <Button
      variant="outlined"
      startIcon={<DownloadIcon />}
      aria-describedby={event && HINT_ID}
      disabled={!event || isNobodyThere || isPending}
      onClick={() => event && void exportCsv(event.name)}
      sx={{ width: { xs: '100%', sm: 'auto' } }}
    >
      Export CSV
    </Button>
  );
}

/** Says what the button exports, or why it is disabled. */
export function ExportHint({ eventId }: { eventId: string }) {
  const { isNobodyThere } = useLoaded(eventId);
  return (
    <Typography id={HINT_ID} variant="body2" color="textSecondary" sx={{ mb: 2 }}>
      {isNobodyThere
        ? 'There is nobody to export.'
        : 'Export CSV includes everyone who matches your search and filter, on every page.'}
    </Typography>
  );
}
