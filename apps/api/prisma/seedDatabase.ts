import { RegistrationStatus } from '@event-portal/shared';
import { hashPassword } from '../src/auth/password';
import type { Prisma, PrismaClient } from '../src/generated/prisma/client';
import {
  sampleEvents,
  sampleOrganizers,
  sampleParticipants,
  type SampleEvent,
  type SampleUser,
} from './sampleData';

/** Only for the demo users on a local database. It is in the README. */
export const DEMO_PASSWORD = 'Demo1234';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

type IdKind = 'organizer' | 'participant' | 'event' | 'registration';
const ID_PREFIX: Record<IdKind, string> = {
  organizer: '10000000',
  participant: '20000000',
  event: '30000000',
  registration: '40000000',
};

/** Fixed IDs, so links to sample data work on every laptop. */
function sampleId(kind: IdKind, number: number): string {
  return `${ID_PREFIX[kind]}-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

function dayAt(now: Date, days: number, hour: number): Date {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function toUser(
  user: SampleUser,
  kind: IdKind,
  index: number,
  passwordHash: string,
): Prisma.UserCreateManyInput {
  return { id: sampleId(kind, index + 1), ...user, passwordHash };
}

function toEvent(event: SampleEvent, index: number, now: Date) {
  const startAt = dayAt(now, event.startDay, event.startHour);
  return {
    id: sampleId('event', index + 1),
    organizerId: sampleId('organizer', event.organizer),
    name: event.name,
    description: event.description,
    category: event.category,
    venue: event.venue,
    startAt,
    endAt: new Date(startAt.getTime() + event.durationHours * HOUR_MS),
    capacity: event.capacity,
    activeCount: event.active.length,
    cancelledAt: event.cancellation
      ? new Date(now.getTime() - event.cancellation.daysAgo * DAY_MS)
      : null,
    cancellationReason: event.cancellation?.reason ?? null,
    createdAt: new Date(now.getTime() - 60 * DAY_MS),
  } satisfies Prisma.EventCreateManyInput;
}

function toRegistrations(sample: SampleEvent, index: number, now: Date) {
  const event = toEvent(sample, index, now);
  const closedAt = Math.min(
    now.getTime(),
    event.startAt.getTime(),
    event.cancelledAt?.getTime() ?? Infinity,
  );

  return [...sample.active, ...sample.cancelled].map((participant, position) => {
    const user = sampleParticipants[participant - 1];
    if (!user) throw new Error(`Participant ${participant} of "${sample.name}" does not exist.`);

    const isActive = position < sample.active.length;
    const registeredAt = new Date(closedAt - (position + 1) * DAY_MS);
    return {
      eventId: event.id,
      userId: sampleId('participant', participant),
      status: isActive ? RegistrationStatus.ACTIVE : RegistrationStatus.CANCELLED,
      fullName: user.name,
      email: user.email,
      phone: user.phone,
      organization: user.organization,
      designation: user.designation,
      consentAccepted: true,
      registeredAt,
      cancelledAt: isActive
        ? null
        : (event.cancelledAt ?? new Date(registeredAt.getTime() + 12 * HOUR_MS)),
    } satisfies Prisma.RegistrationCreateManyInput;
  });
}

/** Adds the sample data. Returns `false`, and changes nothing, when there are users already. */
export async function seedDatabase(prisma: PrismaClient, now = new Date()): Promise<boolean> {
  if ((await prisma.user.count()) > 0) return false;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const users = [
    ...sampleOrganizers.map((user, index) => toUser(user, 'organizer', index, passwordHash)),
    ...sampleParticipants.map((user, index) => toUser(user, 'participant', index, passwordHash)),
  ];
  const events = sampleEvents.map((event, index) => toEvent(event, index, now));
  const registrations = sampleEvents
    .flatMap((event, index) => toRegistrations(event, index, now))
    .map((registration, index) => ({ id: sampleId('registration', index + 1), ...registration }));

  await prisma.$transaction([
    prisma.user.createMany({ data: users }),
    prisma.event.createMany({ data: events }),
    prisma.registration.createMany({ data: registrations }),
  ]);
  return true;
}
