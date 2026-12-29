import { EventCategory, RegistrationStatus, Role } from '@event-portal/shared';
import { hashPassword } from '../../src/auth/password';
import type { Event, Prisma, Registration, User } from '../../src/generated/prisma/client';
import { prisma } from '../../src/lib/prisma';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The password of every user from `createUser`. */
export const TEST_PASSWORD = 'Password1';
const passwordHash = hashPassword(TEST_PASSWORD);

let userCount = 0;

export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);

/** Creates a participant, unless `data` says otherwise. */
export async function createUser(data: Partial<Prisma.UserCreateInput> = {}): Promise<User> {
  userCount += 1;
  return prisma.user.create({
    data: {
      name: `User ${userCount}`,
      email: `user${userCount}@demo.test`,
      passwordHash: await passwordHash,
      role: Role.PARTICIPANT,
      ...data,
    },
  });
}

export function createOrganizer(data: Partial<Prisma.UserCreateInput> = {}): Promise<User> {
  return createUser({ role: Role.ORGANIZER, ...data });
}

/** Creates an upcoming event with 10 seats, unless `data` says otherwise. */
export function createEvent(
  organizer: User,
  data: Partial<Prisma.EventUncheckedCreateInput> = {},
): Promise<Event> {
  return prisma.event.create({
    data: {
      organizerId: organizer.id,
      name: 'Test Event',
      description: 'An event for the tests.',
      category: EventCategory.WORKSHOP,
      venue: 'Room 1',
      startAt: daysFromNow(7),
      endAt: daysFromNow(8),
      capacity: 10,
      ...data,
    },
  });
}

/** Creates a registration and keeps the count of the event correct. */
export function createRegistration(
  event: Event,
  user: User,
  status: RegistrationStatus = RegistrationStatus.ACTIVE,
): Promise<Registration> {
  const isActive = status === RegistrationStatus.ACTIVE;
  return prisma.$transaction(async (tx) => {
    await tx.event.update({
      where: { id: event.id },
      data: { activeCount: { increment: isActive ? 1 : 0 } },
    });
    return tx.registration.create({
      data: {
        eventId: event.id,
        userId: user.id,
        status,
        fullName: user.name,
        email: user.email,
        phone: '+491234567890',
        organization: 'Test Organization',
        designation: 'Tester',
        consentAccepted: true,
        registeredAt: new Date(),
        cancelledAt: isActive ? null : new Date(),
      },
    });
  });
}
