# Tasks (MVP)

18 tasks from 28 to 31 December, then the final steps until 4 January. [SPEC.md](SPEC.md) says what to build. Numbers such as `03.4` refer to [acceptance-checklist.md](acceptance-checklist.md).

Start a task when everything under "Depends on" is merged, even if that is earlier than planned. Track progress on the GitHub board, with one issue per task.

## Overview

| Date | M1 | M2 | M3 | M4 | M5 |
|---|---|---|---|---|---|
| **28 Dec** Foundation | T1 | T2 | T3 | T4 | T5 |
| **29 Dec** Main screens | T6 | T7 | T8 | T9 | T10 |
| **30 Dec** Business rules | T11 | T12 | T13 | T14 | T15 |
| **31 Dec** Integration | T16, T18 | T17, T18 | T17, T18 | T17, T18 | T18 (lead) |

## Order and dependencies

| ID | Task | Owner | Depends on | Unblocks |
|---|---|---|---|---|
| T1 | Project setup | M1 | None | T3, T4, T5 |
| T2 | Data model and API contract | M2 | None | T3, T4 |
| T3 | Local API and sample data | M3 | T1, T2 | T6, T7, T8, T10, T14 |
| T4 | Registration fields and validation | M4 | T1, T2 | T9 |
| T5 | Layout and shared components | M5 | T1 | T6, T7, T8, T9, T10 |
| T6 | Login and protected routes | M1 | T3, T5 | T11, T14 |
| T7 | Create, view and edit events | M2 | T3, T5 | T12, T16 |
| T8 | Event list and details | M3 | T3, T5 | T13 |
| T9 | Registration form | M4 | T4, T5 | T14 |
| T10 | Participant list | M5 | T3, T5 | T15 |
| T11 | Role navigation and access checks | M1 | T6 | T17, T18 |
| T12 | Cancel and delete events | M2 | T7 | T16, T17, T18 |
| T13 | Search, filters, sorting, pagination | M3 | T8 | T17, T18 |
| T14 | Submit registration | M4 | T3, T6, T9 | T16, T17, T18 |
| T15 | Cancel registration and CSV | M5 | T10 | T16, T17, T18 |
| T16 | Dashboard | M1 | T7, T12, T14, T15 | T18 |
| T17 | Missing tests | M2, M3, M4 | T11 to T15 | Final steps |
| T18 | Full run-through and fixes | M5 leads, all | T11 to T16 | Final steps |

**Finish first:** T1 and T2, then T3 and T5. All main screens wait for them. When M1 and M2 are done, M1 helps with T5 and M2 helps with T3.

## Starter code

The repository starts empty. T1 to T5 build the base, and [starter-code.md](starter-code.md) splits them into 12 steps (S1 to S12) with owners, files and versions. Follow that file on 28 December, then continue here with T6.

---

## 28 December: foundation

| Task | Steps in [starter-code.md](starter-code.md) | Result |
|---|---|---|
| **T1** Project setup | S1, S2 | Tooling, commit hooks and CI work |
| **T2** Data model and API contract | S3, S4, S7 | Shared types, event validation and database tables exist |
| **T3** Local API and sample data | S5, S9, S11 | API runs with login, sample events and tests |
| **T4** Registration fields and validation | S8 | Validation rules for the registration form exist |
| **T5** Layout and shared components | S6, S10 | Web app runs with layout, shared components and mock data |

T1 and T2 can be discussed at the same time, but the code of T2 needs the tooling from S1. The owner of a task is responsible for its result. Some steps are done by another member, so that nobody waits: M4 does S2, M3 does S4, and M1 does S9.

**Finished when** everyone has passed step S12, the check from a fresh clone.

---

## 29 December: main screens

Until T6 is merged, develop screens against mock data (MSW).

### T6 Login and protected routes (M1)

- **Folders:** `apps/web/src/features/auth/`, `apps/web/src/app/router.tsx`
- **Work:** login and signup pages that use the login API from S9. Session handling, redirect to login, logout.
- **Done when:**
  - [ ] Both roles can sign up, log in and log out (06.6)
  - [ ] The session is kept after a refresh (06.5)
  - [ ] Protected pages lead to the login page (06.4)

### T7 Create, view and edit events (M2)

- **Folders:** `apps/api/src/modules/events/`, `apps/web/src/features/events/`
- **Endpoints:** `POST /events`, `PUT /events/:id`
- **Work:** one form for create and edit, and the "My events" table.
- **Done when:**
  - [ ] Validation errors appear on the right field (03.1, 03.2, 03.3)
  - [ ] Capacity can't go below the active registrations (03.4)
  - [ ] The edit form is prefilled (03.5), and changes are kept (03.8)
  - [ ] Only the owner can edit

### T8 Event list and details (M3)

- **Folders:** `apps/web/src/features/events/`
- **Work:** event cards with name, category, venue, dates, status and seats left. Details page with a Register button that is disabled, with a reason, when registration isn't possible.
- **Done when:**
  - [ ] An event opens its details page (02.7)
  - [ ] Loading, error and empty states work (02.6)

### T9 Registration form (M4)

- **Folders:** `apps/web/src/features/registrations/RegistrationWizard/`
- **Work:** three steps: Personal, Professional, Review. Submitting comes in T14.
- **Done when:**
  - [ ] Next is blocked until the step is valid (04.1)
  - [ ] Data is kept when going back (04.2)
  - [ ] The review step shows all data (04.9)

### T10 Participant list (M5)

- **Folders:** `apps/api/src/modules/registrations/`, `apps/web/src/features/registrations/`
- **Endpoints:** `GET /events/:id/registrations`
- **Done when:**
  - [ ] Only the owner sees the list, and only for the selected event (05.1)
  - [ ] Search, sorting and pagination work together (05.2)
  - [ ] Active and cancelled rows are easy to tell apart (05.5)

---

## 30 December: business rules

### T11 Role navigation and access checks (M1)

- **Folders:** `apps/web/src/features/auth/`, `apps/web/src/app/`
- **Done when:**
  - [ ] Each role sees only its own menu entries (06.1, 06.2)
  - [ ] A participant who opens an organizer URL sees the "no access" page (06.3)
  - [ ] Tests cover every organizer page and endpoint that exists so far

### T12 Cancel and delete events (M2)

- **Folders:** `apps/api/src/modules/events/`, `apps/web/src/features/events/`
- **Endpoints:** `POST /events/:id/cancel`, `DELETE /events/:id`
- **Done when:**
  - [ ] Both actions ask for confirmation (03.6)
  - [ ] Deleting is refused with active registrations, and the message suggests cancelling (03.7)
  - [ ] Cancelling an event also cancels its active registrations
  - [ ] Success and error messages appear (03.9)

### T13 Search, filters, sorting and pagination (M3)

- **Folders:** `apps/api/src/modules/events/`, `apps/web/src/features/events/EventListPage.tsx`
- **Work:** add the remaining parameters to `GET /events` and connect them to the page.
- **Done when:**
  - [ ] Search, filters and sorting work together with pagination (02.1 to 02.4)
  - [ ] Changing a filter goes back to page 1
  - [ ] Filters can be cleared (02.5) and are kept after a refresh

### T14 Submit registration (M4)

- **Folders:** `apps/api/src/modules/registrations/`, `apps/web/src/features/registrations/RegistrationWizard/`
- **Endpoints:** `POST /events/:id/registrations`
- **Work:** check all rules from SPEC 4.3 in one transaction. Follow the three steps described there.
- **Done when:**
  - [ ] Duplicates and closed or full events are refused with a clear message (04.4, 04.5)
  - [ ] Five requests at once for the last seat: exactly one succeeds
  - [ ] Seats left are updated (04.6)
  - [ ] Submit is disabled while sending (04.7), and a confirmation appears (04.8)

### T15 Cancel registration and CSV (M5)

- **Folders:** `apps/api/src/modules/registrations/`, `apps/web/src/features/registrations/`
- **Endpoints:** `POST /registrations/:id/cancel`, `GET /events/:id/registrations/export`
- **Done when:**
  - [ ] Cancelling asks for confirmation and frees the seat (05.3, 05.4)
  - [ ] The CSV matches the list, including rows on other pages (05.6)
  - [ ] Names with commas, quotes or a leading `=` are exported safely

---

## 31 December: dashboard and integration

### T16 Dashboard (M1)

- **Folders:** `apps/api/src/modules/dashboard/`, `apps/web/src/features/dashboard/`
- **Endpoints:** `GET /dashboard`
- **Work:** the screen can be prepared earlier with mock data. The real numbers are connected when T14 and T15 are merged.
- **Done when:**
  - [ ] Cards and chart use real data (01.1) and change after an event or registration changes (01.2)
  - [ ] Upcoming events are in date order (01.3)
  - [ ] Loading, error and empty states work (01.4)

### T17 Missing tests (M2, M3, M4)

Tests are written together with each feature. This task closes the gaps.

| Member | Tests |
|---|---|
| M2 | Event form validation, registration cancellation |
| M3 | Search and filters, protected routes, API failures (07.4) |
| M4 | Registration validation, duplicates, capacity |

- **Done when:**
  - [ ] Every topic in the table has at least one meaningful test
  - [ ] All tests pass in CI (07.5)

### T18 Full run-through (M5 leads, everyone joins)

- **Work:** run the core flow from SPEC section 1 on a freshly seeded database, first as organizer, then as participant.
- **Done when:**
  - [ ] The core flow works from start to finish
  - [ ] Every defect found is on the board, and critical ones are fixed

---

## Final steps: 1 to 4 January

| Date | Work | Owner |
|---|---|---|
| **1 Jan** | Fix defects. Check responsive layout, keyboard use and error page (07.1 to 07.3) | Everyone, own screens |
| **2 Jan** | Go through the acceptance checklist. No new features from today | Backups check, owners fix |
| **3 Jan** | README | M1 |
| | Known limitations, test results and CI status | M2 |
| | User guide | M5, with M3 |
| | Demo script and recording | M4 organizes, everyone presents |
| | Contribution summary | Everyone, own part |
| **4 Jan** | Run from a fresh clone, final check, submission | Everyone |

## Later, only when the MVP is stable

Registration approval, schedule conflict checks, email notifications, "My Registrations", Azure deployment and stretch goals.
