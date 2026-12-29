import {
  Role,
  type EventDetailsDto,
  type EventDto,
  type EventListQuery,
  type PagedResponse,
  type UserDto,
} from '@event-portal/shared';
import { AppError } from '../../errors/AppError';
import { toPageMeta, toRange } from '../../lib/paging';
import { toEventDto, toMyRegistration } from './events.mapper';
import * as repository from './events.repository';

type ListQuery = Pick<EventListQuery, 'page' | 'pageSize' | 'owner'>;

export async function listEvents(
  query: ListQuery,
  user: UserDto,
): Promise<PagedResponse<EventDto>> {
  const organizerId = query.owner === 'me' ? user.id : undefined;
  const { events, total } = await repository.findEvents({ organizerId }, toRange(query));
  const now = new Date();
  return {
    data: events.map((event) => toEventDto(event, now)),
    meta: toPageMeta(query, total),
  };
}

export async function getEvent(id: string, user: UserDto): Promise<EventDetailsDto> {
  const event = await repository.findEventById(id);
  if (!event) throw new AppError('NOT_FOUND');

  const details = toEventDto(event, new Date());
  if (user.role !== Role.PARTICIPANT) return details;

  const registration = await repository.findRegistration(event.id, user.id);
  return { ...details, myRegistration: registration && toMyRegistration(registration) };
}
