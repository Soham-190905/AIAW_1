import './testEnv';
import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../../src/lib/prisma';

beforeEach(async () => {
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
