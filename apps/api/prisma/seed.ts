import 'dotenv/config';
import { PrismaMssql } from '@prisma/adapter-mssql';
import { PrismaClient } from '../src/generated/prisma/client';
import { isLocalServer } from './localServer';
import { seedDatabase } from './seedDatabase';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set. Add it to apps/api/.env.');
if (!isLocalServer(connectionString)) {
  throw new Error('Sample data is only for sqlserver://localhost.');
}

const prisma = new PrismaClient({ adapter: new PrismaMssql(connectionString) });
try {
  const added = await seedDatabase(prisma);
  process.stdout.write(
    added
      ? 'Added the sample data. The demo logins are in the README.\n'
      : 'The database already has users, so nothing was added.\n',
  );
} finally {
  await prisma.$disconnect();
}
