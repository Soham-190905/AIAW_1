import 'dotenv/config';
import { PrismaMssql } from '@prisma/adapter-mssql';
import { PrismaClient } from '../src/generated/prisma/client';

/** Reports events whose stored active_count differs from their real number of active registrations. */
async function checkActiveCounts(prisma: PrismaClient): Promise<void> {
  const events = await prisma.event.findMany({
    select: {
      id: true,
      name: true,
      activeCount: true,
      _count: { select: { registrations: { where: { status: 'ACTIVE' } } } },
    },
  });
  const wrong = events.filter((event) => event.activeCount !== event._count.registrations);

  for (const event of wrong) {
    process.stderr.write(
      `${event.id} "${event.name}": active_count is ${event.activeCount}, but it has ${event._count.registrations} active registrations\n`,
    );
  }
  process.stdout.write(`Checked ${events.length} events, ${wrong.length} with a wrong count.\n`);
  if (wrong.length > 0) process.exitCode = 1;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set. Add it to apps/api/.env.');

const prisma = new PrismaClient({ adapter: new PrismaMssql(connectionString) });
try {
  await checkActiveCounts(prisma);
} finally {
  await prisma.$disconnect();
}
