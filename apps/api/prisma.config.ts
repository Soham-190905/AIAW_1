import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Not Prisma's env() helper: it fails when the variable is missing, as for `prisma generate` in CI.
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
