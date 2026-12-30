/** SQL Server reads %, _ and [ as wildcards, and Prisma doesn't escape them. */
export function escapeWildcards(text: string): string {
  return text.replace(/[%_[]/g, '[$&]');
}
