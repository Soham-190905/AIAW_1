# Event Management Portal: design decisions

As of 29 December 2026. The team's MVP `SPEC.md` is the main source. If this file and the SPEC disagree, the SPEC wins.

## Status

| Phase | What | Status |
| --- | --- | --- |
| A to C | Plan and style guide | Approved 27 December 2026 |
| D to G | Three versions, matched to SPEC v0.6 and your review: 21 screens | Done 28 December 2026. Replaced by phase H |
| H | MVP version, matched to the new, shorter SPEC: 16 screens, 105 states | Ready 29 December 2026 |

The full 21-screen version is kept in `event-portal-design-later-features.zip`, for when the Later features are built.

## Changed to match the MVP SPEC, 29 December 2026

| # | Topic | Before | Now |
| --- | --- | --- | --- |
| M-01 | Registration status | Pending, Approved, Rejected, Cancelled, Expired | Active or Cancelled. Every new registration is active at once |
| M-02 | Approval, schedule clashes, emails | Designed | Removed. The SPEC lists them under Later |
| M-03 | Participant dashboard, My registrations | Two screens | Removed. Participants land on Browse events and see their registration on the event's page |
| M-04 | Cancelling a registration | Participants could cancel their own | Only the organizer can, until the event is completed |
| M-05 | Registering again | Allowed after your own cancellation | Allowed after the organizer cancelled, while the event is upcoming and has seats |
| M-06 | Registration form | 4 steps | 3 steps: Personal, Professional, Review with consent |
| M-07 | Dashboard | Three key numbers, four charts and lists | Six numbers, one chart of registrations and capacity, the next five events |
| M-08 | Participant list | Approval queue with five tabs and bulk approve | All, Active and Cancelled. Search by name or email |
| M-09 | Event form | Approval switch and a status field | Only the fields in the SPEC |
| M-10 | Event list filters | Also "Has seats" and "Newest added" | Category, status and dates. Sort by start date, name or capacity |
| M-11 | Profile and password reset | Designed in the review | Removed. The SPEC has no path or endpoint for them. The menu shows the name and role instead |
| M-12 | Top banner on Browse events | "Featured", which needed a new field | "Next up": the next upcoming event with free seats. No new field needed |

These replace C-01 to C-04, C-06, C-07, C-09, C-11 and V-07 to V-13 where they differ.

## Still valid

| Topic | Decision |
| --- | --- |
| Look | Event platform style, light theme only, white and deep teal, very large dates, Schibsted Grotesk |
| Negative actions | Always red. Cancel is an outline, Delete has a red fill |
| Registration statuses | Both the same width. Always a word, an icon and a colour |
| Soft tables | Light lines and full-contrast text, now on the dashboard numbers and latest participants |
| Messages | At the top of the page, never over a row's buttons |
| My events | Opens on upcoming and ongoing events. Actions are named, not icons |
| Phones | A Register bar at the bottom of event details, and one line for the current step |
| Other organizers' events | Can be viewed, not changed |
| Dialogs | Name what will happen with real numbers. Focus starts on the safe choice, or on the reason box |
| Accessibility | WCAG 2.2 AA, checked at 1280, 768 and 360px |
| Screen numbers | Unchanged, so S04, S13, S16, S17 and S21 are missing |

## Where the design adds to the SPEC

None of these block the build. The team should confirm or drop them. Owners follow `tasks.md`.

| # | Topic | Design | SPEC | Who decides |
| --- | --- | --- | --- | --- |
| V-03 | Event photos | Each event has its own photo | The event has no photo field. The simplest way without one is a fixed picture for each category | M2, M3 |
| V-06 | Components | Own look, drawn in HTML and CSS | Standard MUI components, with no design approval needed. Colours, type and corners can go into the MUI theme | M5 |
| V-01 | Navigation | Sidebar for organizers, top bar for participants | One header with a responsive menu | M5 |
| V-05 | Owner's event page | `/events/:id` also shows Edit, Cancel, Delete and the five latest participants to its owner | Actions are described only for the My events table | M2, M3 |
| V-14 | Add to calendar | On the confirmation page. There is no email or My registrations page to look back at | Not described | M4 |
| V-15 | Privacy notice | Sample wording behind the consent box | Only the consent box. The wording needs approval | M4 |
| V-16 | Field labels | "Company or college" and "Job title or year of study", from your review | Organization and Designation. The data fields keep these names | M4 |
| V-10 | Sign-up | Doesn't ask for phone, organization and designation | Optional in the API | M1 |
| V-17 | Cancelling an event | Asks for an optional reason | In the API contract, not in the SPEC itself | M2 |

## Which screens help which task

| Task | Screens |
| --- | --- |
| T5 Layout and shared components (M5) | Style guide, S18 to S20, and every loading, empty and error state |
| T6, T11 Login, roles (M1) | S01, S02, S18 |
| T7, T12 Events, cancel and delete (M2) | S05, S06, S07 |
| T8, T13 Event list and details (M3) | S09, S10 |
| T9, T14 Registration (M4) | S11, S12, S14, S15 |
| T10, T15 Participant list and CSV (M5) | S08 |
| T16 Dashboard (M1) | S03 |

## Only the real app can prove

05.6 the CSV file, 06.3 to 06.6 sessions and role checks, 07.3 and 07.4 real errors, 07.5 CI. Search, filters and page number in the URL are also left for the app.

## Before claiming WCAG 2.2 AA

Automatic checks find no failures in any state, but these still need a person:

- [ ] Complete sign-up, registration and cancelling a registration with NVDA and VoiceOver
- [x] Repeated buttons and links have unique names (checked by script in all 105 states)
- [ ] Test on real phones, in Safari and Firefox, and at 400% zoom
- [ ] Watch someone who has never seen the portal register for an event
