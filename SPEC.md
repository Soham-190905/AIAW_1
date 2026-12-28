# Event Management Portal: MVP Specification

This file says **what** the MVP does. The other MVP files:

| File | Content |
|---|---|
| [starter-code.md](starter-code.md) | How the base is built, step by step, in an empty repository |
| [tasks.md](tasks.md) | Who builds what, when, and in which order |
| [api-contract.md](api-contract.md) | Endpoints, data shapes and error codes |
| [acceptance-checklist.md](acceptance-checklist.md) | Every acceptance criterion, to tick off before submission |
| [team-guide.md](team-guide.md) | How the team works together |

If two files disagree, this one wins. Correct the other one.

## 1. Goal

A stable application that runs locally and meets FR-01 to FR-06. The core flow works by 31 December 2026; submission is on 4 January 2027.

**Core flow:** an organizer logs in and creates an event. A participant finds it and registers. The organizer sees the registration, exports it or cancels it, and the dashboard shows the new numbers.

## 2. Scope

**In the MVP:** FR-01 Dashboard, FR-02 Event listing, FR-03 Event management, FR-04 Registration, FR-05 Registration management, FR-06 Roles and login.

**Later, only when the core is stable:**

- Registration approval, schedule conflict checks and email notifications
- "My Registrations" page, participant dashboard, and participants cancelling their own registration
- Azure deployment and all stretch goals

## 3. Roles

| Action | Participant | Organizer |
|---|---|---|
| Browse events and see details | Yes | Yes |
| Register for an event | Yes | No |
| Create events | No | Yes |
| Edit, cancel and delete events | No | Own events only |
| See, cancel and export registrations | No | Own events only |
| Dashboard | No | Yes, for own events |

Every rule is checked in the web app **and** in the API. Hiding a button is not enough.

## 4. Business rules

### 4.1 Event status

Status is calculated from the dates. Users never set it directly, except by cancelling the event.

| Status | When |
|---|---|
| `CANCELLED` | The organizer cancelled the event |
| `UPCOMING` | Now is before the start |
| `ONGOING` | Now is between start and end |
| `COMPLETED` | Now is after the end |

### 4.2 Seats

- A registration is either `ACTIVE` or `CANCELLED`. Every new registration is active immediately.
- Seats left = capacity − active registrations. The event is full at 0.

### 4.3 Registering

A participant can register only if all of these are true:

1. The event is `UPCOMING`.
2. They have no active registration for it.
3. At least one seat is left.

If the organizer cancelled their registration, they can register again.

**Two people and one last seat:** the API does everything in one database transaction. The event row is always changed first, because that makes parallel requests wait for each other:

1. Add 1 to the event's registration count, but only if the event is upcoming, not cancelled and not full (one `UPDATE` with these conditions).
2. If no row changed, find out why and return `DUPLICATE_REGISTRATION`, `EVENT_NOT_OPEN` or `EVENT_FULL`.
3. Look for an earlier registration of this participant. Active: stop with `DUPLICATE_REGISTRATION`, which also undoes step 1. Cancelled: make the same row active again. None: add a new row.

Cancelling works the same way: lock the event row first, set the registration to `CANCELLED` only if it is still active, then reduce the count by 1.

### 4.4 Changing events

| Action | Allowed when |
|---|---|
| Edit | `UPCOMING` or `ONGOING`. The start can't be changed once the event is ongoing |
| Reduce capacity | Not below the number of active registrations |
| Cancel | `UPCOMING` or `ONGOING`. It also cancels all active registrations and can't be undone |
| Delete | The event has no active registrations |

An organizer can cancel an active registration until the event is completed. The seat becomes free immediately.

## 5. Fields and validation

The web form and the API use the same Zod schemas from `packages/shared`.

**Event**

| Field | Rule |
|---|---|
| Name | Required, 3–100 characters |
| Description | Required, 10–2000 characters |
| Category | Required: Conference, Workshop, Meetup, Webinar, Hackathon, Seminar, Social or Other |
| Venue | Required, 3–200 characters |
| Start | Required, in the future when creating or changing it |
| End | Required, after the start |
| Capacity | Required, whole number, 1–100000 |

**Registration**

| Step | Field | Rule |
|---|---|---|
| 1 Personal | Full name | Required, 2–100 characters, prefilled |
| | Email | Account email, valid format, read-only |
| | Phone | Required, 10–15 digits, optional `+` at the start |
| 2 Professional | Organization | Required, 2–150 characters |
| | Designation | Required, 2–100 characters |
| 3 Review | Consent | Must be ticked |

## 6. Screens

| Path | Screen | Who |
|---|---|---|
| `/login`, `/signup` | Login and signup | Everyone |
| `/dashboard` | Dashboard | Organizer. Participants are sent to `/events` |
| `/events` | Event list | Logged in |
| `/events/:id` | Event details | Logged in |
| `/events/:id/register` | Registration form | Participant |
| `/organizer/events` | My events | Organizer |
| `/organizer/events/new` | Create event | Organizer |
| `/organizer/events/:id/edit` | Edit event | Owner |
| `/organizer/events/:id/registrations` | Participant list | Owner |
| `/403`, anything else | No access, not found | Everyone |

### What each feature shows

- **Dashboard (FR-01):** cards for total, upcoming, ongoing, completed and cancelled events, and total active registrations. One bar chart with registrations and capacity per event. The next 5 upcoming events, earliest first.
- **Event list (FR-02):** search by name, venue or description, 400 ms after typing stops. Filters for category, status and date range. Sort by start date, name or capacity, in both directions. Search, filters and page are kept in the URL.
- **Event management (FR-03):** a table of own events, one form for create and edit, and confirmation dialogs for cancel and delete.
- **Registration (FR-04):** three steps, then a confirmation page. Entered data is kept when moving between steps.
- **Participant list (FR-05):** name, email, phone, organization, designation, date and status. Search by name or email, sort by name or date, filter by active or cancelled. The CSV contains every row that matches the current search and filter, not only the current page.
- **Login (FR-06):** login with demo accounts or signup with a role. Each role sees only its own menu entries.

Every screen that loads data has a loading, an error (with Retry) and an empty state. Status is shown as text, never by colour alone. Screens use standard MUI components; no separate design approval is needed.

## 7. Technology

Exact versions are in [starter-code.md](starter-code.md).

| Area | Choice | Why |
|---|---|---|
| Web app | React, TypeScript (strict), Vite, React Router, MUI | Required by the assignment; MUI gives accessible, responsive components |
| Data loading | TanStack Query with axios | Handles caching, loading and error states, and refreshing after a change |
| Session state | React Context | Only the session is shared across the app |
| Forms | React Hook Form with Zod | Validates per step; the API uses the same rules |
| API | Express, TypeScript, Prisma | One language everywhere; the seat rules need a real server |
| Database | Local SQL Server | Transactions and constraints; matches a later move to Azure SQL |
| Tests | Vitest, Testing Library, MSW, Supertest | Fast tests for rules, screens and endpoints |
| Quality | ESLint, Prettier, Husky, lint-staged, commitlint, GitHub Actions | Required engineering practices |

The assignment asks for a mock REST API with persistent storage. The local API and database fulfil that role. MSW imitates the API in web tests.

## 8. Data

| Table | Main fields |
|---|---|
| User | name, email (unique), password hash, role, phone, organization, designation |
| Event | organizer, name, description, category, venue, start, end, capacity, registration count, cancelled at |
| Registration | event, user, name, email, phone, organization, designation, status, registered at, cancelled at |

There is one registration row per user and event, enforced by the database. Registering again after a cancellation reuses that row.

The complete schema is in step S4 of [starter-code.md](starter-code.md). Later features add their own fields with new migrations.

## 9. Done means

- Every line in [acceptance-checklist.md](acceptance-checklist.md) is ticked.
- The core flow works on a freshly set up laptop.
- Lint, type check, tests and build pass in CI.
- No critical defect is open.
