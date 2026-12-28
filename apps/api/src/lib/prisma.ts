import { PrismaMssql } from '@prisma/adapter-mssql';
import { env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

export const prisma = new PrismaClient({ adapter: new PrismaMssql(env.DATABASE_URL) });
