import { EventStatus, type EventDto } from '@event-portal/shared';

/** SPEC 4.4 */
export const isEditable = ({ status }: Pick<EventDto, 'status'>) =>
  status === EventStatus.UPCOMING || status === EventStatus.ONGOING;
