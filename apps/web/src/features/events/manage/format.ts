import type { IsoDateTime } from '@event-portal/shared';
import dayjs from 'dayjs';

/** For example `WORKSHOP` becomes `Workshop`. */
export const toLabel = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

/** In the local time of the user. */
export const formatDateTime = (date: IsoDateTime) => dayjs(date).format('D MMM YYYY, HH:mm');
