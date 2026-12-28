export const Role = {
  PARTICIPANT: 'PARTICIPANT',
  ORGANIZER: 'ORGANIZER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const EventCategory = {
  CONFERENCE: 'CONFERENCE',
  WORKSHOP: 'WORKSHOP',
  MEETUP: 'MEETUP',
  WEBINAR: 'WEBINAR',
  HACKATHON: 'HACKATHON',
  SEMINAR: 'SEMINAR',
  SOCIAL: 'SOCIAL',
  OTHER: 'OTHER',
} as const;
export type EventCategory = (typeof EventCategory)[keyof typeof EventCategory];

export const EventStatus = {
  UPCOMING: 'UPCOMING',
  ONGOING: 'ONGOING',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type EventStatus = (typeof EventStatus)[keyof typeof EventStatus];

export const RegistrationStatus = {
  ACTIVE: 'ACTIVE',
  CANCELLED: 'CANCELLED',
} as const;
export type RegistrationStatus = (typeof RegistrationStatus)[keyof typeof RegistrationStatus];
