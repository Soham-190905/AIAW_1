import { eventListQuerySchema, MAX_SEARCH_LENGTH, type EventListQuery } from '@event-portal/shared';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDebounce } from '../../shared/hooks/useDebounce';

/** The first view shows no old events. */
const DEFAULT_STATUS = 'UPCOMING,ONGOING';
const DEFAULTS = eventListQuerySchema.parse({ status: DEFAULT_STATUS });

/** Reads the filters from the URL. Wrong values, for example typed by hand, give the defaults. */
function readFilters(params: URLSearchParams): EventListQuery {
  const result = eventListQuerySchema.safeParse({
    status: DEFAULT_STATUS,
    ...Object.fromEntries(params),
  });
  return result.success ? result.data : DEFAULTS;
}

/** Leaves out empty values and defaults, so the URL stays short. */
function toParams(filters: EventListQuery): URLSearchParams {
  const defaults = new Map<string, unknown>(Object.entries(DEFAULTS));
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    // As text, because lists such as the statuses can't be compared directly.
    const text = String(value ?? '');
    if (text && text !== String(defaults.get(name))) params.set(name, text);
  }
  return params;
}

/** Search, filters, sorting and page. They are kept in the URL, so a refresh doesn't lose them. */
export function useEventFilters() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const [searchText, setSearchText] = useState(filters.search ?? '');
  const search = useDebounce(searchText.trim());

  /** Every change except a new page leads back to page 1. */
  const change = useCallback(
    (changes: Partial<EventListQuery>) =>
      setParams((current) => toParams({ ...readFilters(current), page: 1, ...changes }), {
        replace: true,
      }),
    [setParams],
  );

  const clear = () => {
    setSearchText('');
    setParams({}, { replace: true });
  };

  // Only when the typing has stopped. Otherwise the old text would come back after `clear`.
  const isSearchNew = search === searchText.trim() && search !== (filters.search ?? '');
  useEffect(() => {
    if (isSearchNew) change({ search });
  }, [change, isSearchNew, search]);

  return {
    filters,
    change,
    clear,
    searchText,
    setSearchText: (text: string) => setSearchText(text.slice(0, MAX_SEARCH_LENGTH)),
  };
}
