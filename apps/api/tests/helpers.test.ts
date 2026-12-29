import { RegistrationStatus } from '@event-portal/shared';
import { expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { createEvent, createOrganizer, createRegistration, createUser } from './helpers/data';

it('the test helpers count only active registrations', async () => {
  const event = await createEvent(await createOrganizer());
  await createRegistration(event, await createUser());
  await createRegistration(event, await createUser(), RegistrationStatus.CANCELLED);

  const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
  expect(saved.activeCount).toBe(1);
  expect(await prisma.registration.count()).toBe(2);
});
