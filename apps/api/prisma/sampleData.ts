import { EventCategory, Role } from '@event-portal/shared';

export interface SampleUser {
  name: string;
  email: string;
  role: Role;
  phone: string;
  organization: string;
  designation: string;
}

export interface SampleEvent {
  /** 1 for organizer1, 2 for organizer2. */
  organizer: 1 | 2;
  name: string;
  description: string;
  category: EventCategory;
  venue: string;
  /** Days from today. */
  startDay: number;
  startHour: number;
  durationHours: number;
  capacity: number;
  /** Numbers of participants, for example 3 for participant3. */
  active: number[];
  cancelled: number[];
  /** Only for cancelled events. They have no active registrations. */
  cancellation?: { daysAgo: number; reason: string };
}

function person(
  role: Role,
  email: string,
  [name, phone, organization, designation]: [string, string, string, string],
): SampleUser {
  return { role, email, name, phone, organization, designation };
}

const ORGANIZERS: [string, string, string, string][] = [
  ['Meera Joshi', '+919800000001', 'Bright Events', 'Event Manager'],
  ['Daniel Weber', '+919800000002', 'Open Tech Circle', 'Community Lead'],
];

const PARTICIPANTS: [string, string, string, string][] = [
  ['Aarav Patil', '+919810000001', 'Northwind Labs', 'Software Engineer'],
  ['Sara Khan', '+919810000002', 'Lakeside College', 'Student'],
  ['Liam Murphy', '+919810000003', 'Green Energy Co', 'Project Manager'],
  ['Nisha Verma', '+919810000004', 'Studio Nine', 'UX Designer'],
  ['Omar Haddad', '+919810000005', 'City Hospital', 'Data Analyst'],
  ['Emma Fischer', '+919810000006', 'Blue Harbor Bank', 'Product Owner'],
  ['Rohan Desai', '+919810000007', 'Lakeside College', 'Lecturer'],
  ['Chloe Martin', '+919810000008', 'Freelance', 'Technical Writer'],
];

export const sampleOrganizers = ORGANIZERS.map((details, index) =>
  person(Role.ORGANIZER, `organizer${index + 1}@demo.test`, details),
);

export const sampleParticipants = PARTICIPANTS.map((details, index) =>
  person(Role.PARTICIPANT, `participant${index + 1}@demo.test`, details),
);

export const sampleEvents: SampleEvent[] = [
  // Upcoming
  {
    organizer: 1,
    name: 'React Basics Workshop',
    description: 'Build your first React application step by step. Bring your own laptop.',
    category: EventCategory.WORKSHOP,
    venue: 'Training Room 2, Pune',
    startDay: 2,
    startHour: 10,
    durationHours: 6,
    capacity: 5,
    active: [1, 2, 3, 4, 5], // Full
    cancelled: [6],
  },
  {
    organizer: 1,
    name: 'Design Systems Meetup',
    description: 'Short talks about shared components, followed by an open discussion.',
    category: EventCategory.MEETUP,
    venue: 'Studio Nine, Mumbai',
    startDay: 4,
    startHour: 18,
    durationHours: 3,
    capacity: 4,
    active: [2, 4, 8], // One seat left
    cancelled: [],
  },
  {
    organizer: 2,
    name: 'Cloud Cost Webinar',
    description: 'Learn how to read a cloud bill and where teams usually save money.',
    category: EventCategory.WEBINAR,
    venue: 'Online',
    startDay: 6,
    startHour: 16,
    durationHours: 1,
    capacity: 500,
    active: [1, 3, 5, 6, 7, 8],
    cancelled: [],
  },
  {
    organizer: 1,
    name: 'Tech Leadership Conference',
    description: 'Two days of talks about leading engineering teams, with time to meet others.',
    category: EventCategory.CONFERENCE,
    venue: 'Grand Convention Centre, Bengaluru',
    startDay: 12,
    startHour: 9,
    durationHours: 33,
    capacity: 300,
    active: [3, 6, 7],
    cancelled: [1],
  },
  {
    organizer: 2,
    name: 'Green City Hackathon',
    description: 'Teams of four build prototypes that help cities save energy in one weekend.',
    category: EventCategory.HACKATHON,
    venue: 'Innovation Hub, Hyderabad',
    startDay: 16,
    startHour: 9,
    durationHours: 32,
    capacity: 80,
    active: [1, 2, 5, 7],
    cancelled: [],
  },
  {
    organizer: 1,
    name: 'Research Methods Seminar',
    description: 'How to plan a study, choose a method and avoid the most common mistakes.',
    category: EventCategory.SEMINAR,
    venue: 'Lakeside College, Hall B',
    startDay: 20,
    startHour: 14,
    durationHours: 3,
    capacity: 40,
    active: [2, 7],
    cancelled: [],
  },
  {
    organizer: 2,
    name: 'Summer Networking Evening',
    description: 'Meet people from local companies in a relaxed setting with food and music.',
    category: EventCategory.SOCIAL,
    venue: 'Rooftop Garden, Pune',
    startDay: 25,
    startHour: 19,
    durationHours: 4,
    capacity: 60,
    active: [4, 6],
    cancelled: [8],
  },
  {
    organizer: 1,
    name: 'SQL Performance Workshop',
    description: 'Read execution plans, choose the right indexes and fix slow queries together.',
    category: EventCategory.WORKSHOP,
    venue: 'Training Room 1, Pune',
    startDay: 32,
    startHour: 10,
    durationHours: 7,
    capacity: 20,
    active: [],
    cancelled: [],
  },
  {
    organizer: 2,
    name: 'Volunteer Planning Day',
    description: 'We plan the community projects for the next months. New volunteers are welcome.',
    category: EventCategory.OTHER,
    venue: 'Community House, Nashik',
    startDay: 45,
    startHour: 11,
    durationHours: 5,
    capacity: 30,
    active: [],
    cancelled: [],
  },
  // Ongoing: they start yesterday or earlier and end tomorrow or later.
  {
    organizer: 1,
    name: 'Product Innovation Week',
    description: 'A week of sessions about finding, testing and improving product ideas.',
    category: EventCategory.CONFERENCE,
    venue: 'Exhibition Hall 3, Mumbai',
    startDay: -2,
    startHour: 9,
    durationHours: 152,
    capacity: 200,
    active: [1, 4, 6, 8],
    cancelled: [2],
  },
  {
    organizer: 2,
    name: 'Open Source Hackathon',
    description: 'Fix real issues in open source projects with the help of experienced mentors.',
    category: EventCategory.HACKATHON,
    venue: 'Open Tech Circle, Chennai',
    startDay: -1,
    startHour: 10,
    durationHours: 80,
    capacity: 50,
    active: [1, 5, 7],
    cancelled: [],
  },
  {
    organizer: 1,
    name: 'Online Writing Course',
    description: 'Daily exercises and feedback for people who write documentation at work.',
    category: EventCategory.WEBINAR,
    venue: 'Online',
    startDay: -5,
    startHour: 17,
    durationHours: 240,
    capacity: 25,
    active: [2, 8],
    cancelled: [],
  },
  // Completed
  {
    organizer: 1,
    name: 'TypeScript Deep Dive',
    description: 'Generics, narrowing and strict settings, explained with real examples.',
    category: EventCategory.WORKSHOP,
    venue: 'Training Room 2, Pune',
    startDay: -7,
    startHour: 10,
    durationHours: 6,
    capacity: 15,
    active: [1, 2, 7],
    cancelled: [3],
  },
  {
    organizer: 2,
    name: 'Data Science Meetup',
    description: 'Three short talks about data projects in hospitals, banks and schools.',
    category: EventCategory.MEETUP,
    venue: 'City Library, Delhi',
    startDay: -12,
    startHour: 18,
    durationHours: 3,
    capacity: 6,
    active: [1, 3, 4, 5, 6, 7], // Full
    cancelled: [],
  },
  {
    organizer: 1,
    name: 'Accessibility Seminar',
    description: 'How people use screen readers and keyboards, and what that means for design.',
    category: EventCategory.SEMINAR,
    venue: 'Lakeside College, Hall A',
    startDay: -18,
    startHour: 14,
    durationHours: 2,
    capacity: 70,
    active: [4, 8],
    cancelled: [],
  },
  {
    organizer: 2,
    name: 'Startup Pitch Night',
    description:
      'Eight young companies present their ideas and answer questions from the audience.',
    category: EventCategory.SOCIAL,
    venue: 'Innovation Hub, Hyderabad',
    startDay: -24,
    startHour: 18,
    durationHours: 4,
    capacity: 120,
    active: [3, 6],
    cancelled: [5],
  },
  {
    organizer: 2,
    name: 'Security Awareness Webinar',
    description: 'Recognize phishing, protect your accounts and know whom to ask for help.',
    category: EventCategory.WEBINAR,
    venue: 'Online',
    startDay: -30,
    startHour: 11,
    durationHours: 1,
    capacity: 1000,
    active: [2, 5, 6],
    cancelled: [],
  },
  // Cancelled
  {
    organizer: 1,
    name: 'Mobile Testing Workshop',
    description: 'Test applications on real devices and learn which problems emulators hide.',
    category: EventCategory.WORKSHOP,
    venue: 'Training Room 1, Pune',
    startDay: 9,
    startHour: 10,
    durationHours: 6,
    capacity: 12,
    active: [],
    cancelled: [1, 4],
    cancellation: { daysAgo: 1, reason: 'The trainer is ill.' },
  },
  {
    organizer: 2,
    name: 'Robotics Conference',
    description: 'Talks and live demonstrations about robots in factories, hospitals and homes.',
    category: EventCategory.CONFERENCE,
    venue: 'Grand Convention Centre, Bengaluru',
    startDay: 28,
    startHour: 9,
    durationHours: 9,
    capacity: 250,
    active: [],
    cancelled: [3, 5, 7],
    cancellation: { daysAgo: 3, reason: 'The venue is no longer available.' },
  },
  {
    organizer: 2,
    name: 'Neighbourhood Clean-up',
    description: 'We collect litter along the river together and finish with a shared lunch.',
    category: EventCategory.OTHER,
    venue: 'River Park, Nashik',
    startDay: -3,
    startHour: 9,
    durationHours: 4,
    capacity: 40,
    active: [],
    cancelled: [],
    cancellation: { daysAgo: 5, reason: 'Heavy rain is expected.' },
  },
];
