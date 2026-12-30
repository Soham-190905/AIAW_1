import {
  MAX_SEARCH_LENGTH,
  registrationListQuerySchema,
  type RegistrationListQuery,
} from '@event-portal/shared';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDebounce } from '../../shared/hooks/useDebounce';

const DEFAULTS = registrationListQuerySchema.parse({});

/** Reads the filters from the URL. Wrong values, for example typed by hand, give the defaults. */
function readFilters(params: URLSearchParams): RegistrationListQuery {
  const result = registrationListQuerySchema.safeParse(Object.fromEntries(params));
  return result.success ? result.data : DEFAULTS;
}

/** Leaves out empty values and defaults, so the URL stays short. */
function toParams(filters: RegistrationListQuery): URLSearchParams {
  const defaults = new Map<string, unknown>(Object.entries(DEFAULTS));
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value && value !== defaults.get(name)) params.set(name, String(value));
  }
  return params;
}

/** The filters that the list shows now. */
export function useUrlFilters(): RegistrationListQuery {
  const [params] = useSearchParams();
  return readFilters(params);
}

/** Search, status, sorting and page. They are kept in the URL, so a refresh doesn't lose them. */
export function useParticipantFilters() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const [searchText, setSearchText] = useState(filters.search ?? '');
  const search = useDebounce(searchText.trim());

  /** Every change except a new page leads back to page 1. */
  const change = useCallback(
    (changes: Partial<RegistrationListQuery>) =>
      setParams((current) => toParams({ ...readFilters(current), page: 1, ...changes }), {
        replace: true,
      }),
    [setParams],
  );

  const isSearchNew = search !== (filters.search ?? '');
  useEffect(() => {
    if (isSearchNew) change({ search });
  }, [change, isSearchNew, search]);

  return {
    filters,
    change,
    searchText,
    setSearchText: (text: string) => setSearchText(text.slice(0, MAX_SEARCH_LENGTH)),
  };
}
