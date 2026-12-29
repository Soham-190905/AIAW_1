import type { PageMeta, Paging } from '@event-portal/shared';

/** The part of a list that belongs to this page, for a Prisma query. */
export function toRange({ page, pageSize }: Paging): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function toPageMeta({ page, pageSize }: Paging, total: number): PageMeta {
  return { page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
}
