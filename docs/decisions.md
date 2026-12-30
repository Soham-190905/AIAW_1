# Decisions

Choices we made while building that the other documents don't cover. Read the general part and your own task before you start, so that we all build the same way.

**This file doesn't replace the other documents.** If it disagrees with [SPEC.md](SPEC.md) or [api-contract.md](api-contract.md), those win: ask the team, then correct this file.

## How to add a decision

- Add it in the pull request of your task, under the heading of that task.
- Write down only what affects someone else or could be done in two ways. Not every detail of the code.
- **Decided** means: follow it. **Proposed** means: the team hasn't agreed yet, so don't build on it.
- If a decision changes, edit its row and tell the people it affects.

## For everyone

| Topic | Decision | Why | Status |
|---|---|---|---|
| Text search in the API | Escape `%`, `_` and `[` before a Prisma `contains`. Use `escapeWildcards` from `apps/api/src/lib/search.ts` | SQL Server reads them as wildcards and Prisma doesn't escape them. Searching for `_` found everyone | Decided in T10 |
| Length of a search | At most 255 characters. Use `searchSchema` from `packages/shared`. Longer gives `400` | A text of about 4000 characters caused a database error (`500`) | Decided in T10 |
| Order of lists | Always add the ID as the last sorting | Otherwise rows with the same value can appear on two pages | Decided in S11 |
| Pages in the web app | A small file in `pages/`, with its parts in `features/<area>/` | T6 did it this way, and `router.tsx` rarely has to change | Decided in T6 |

## Shared UI (M5)

The [design](design/README.md) shows how the pages should look. Where the app does something else on purpose, it is listed here.

| Topic | Decision | Why | Status |
|---|---|---|---|
| Look | The colours, font and corners of the design are in the MUI theme, `apps/web/src/app/theme.ts` | One place changes every page | Decided |
| Colours in your pages | Use theme colours such as `color="primary"`, not codes such as `#0b5a5c`. For grey text use `color="textSecondary"` in `Typography`: `text.secondary` does nothing there in our MUI version | Your page then follows the theme by itself | Decided |
| Font | Schibsted Grotesk, loaded from Google Fonts | It is the font of the design. Without internet, a system font appears | Decided |
| Navigation | Organizers have a sidebar, everyone else a bar at the top. Small screens have a drawer. The links are in `apps/web/src/app/navigation.ts` | As in the design. T11 can filter the links by role in one place | Decided |
| Messages | Use `useNotify`. Messages appear at the top, errors stay until they are closed, others disappear after about 5 seconds | Nobody misses an error. In the design, all messages stay and push the page down | Decided |
| Scrollbar | The page always shows a scrollbar, also when everything fits | Otherwise the page moves sideways when a list gets shorter | Decided |
| Status labels | `StatusChip` for events, `RegistrationStatusChip` for registrations. A cancelled event is red, a cancelled registration is blue-grey | SPEC section 6: never by colour alone, so they have a word, an icon and a colour | Decided |
| Confirmation dialogs | Use `destructive` in `ConfirmationDialog` when something is cancelled or deleted | The design shows these buttons in red | Decided |

## T10 Participant list (M5)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Default order | Earliest registration first | The contract names no default, and the design shows this one | Decided |
| Access | The role is checked first, then the event, then its owner. A participant gets `403` even if the event doesn't exist | The same check of the role for every organizer endpoint | Decided |
| Pull requests | Two: first the API, then the screen | Keeps each one small enough to review | Decided |
| Filters in the URL | Search, status, sorting and page are kept in the URL | They survive a refresh, as in the event list | Decided |
| Numbers on the tabs | None, unlike the design | The API contract doesn't return these counts | Decided |
| Cancel and Export CSV | Not in T10 | They belong to T15, which can reuse the filters in `registrations.repository.ts` | Decided |

## T15 Cancel registration and CSV (M5)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Phone numbers in the CSV | A number such as `+49123` is exported as `'+49123` | The contract asks for the `'` before every value that starts with `+` | Decided |
| Dates in the CSV | ISO text in UTC, as in the rest of the API | The API doesn't know the user's time zone | Decided |
| Encoding of the CSV | UTF-8 with a byte order mark | Otherwise Excel shows letters such as é wrong | Decided |
| Pull requests | Two: first the API, then the screen | As in T10 | Decided |
| Focus in confirmation dialogs | `ConfirmationDialog` starts on the safe button, for example "Keep registration". With extra content, such as the reason field of T12, it doesn't | As in the design. Pressing Enter by accident then changes nothing | Decided. **Also affects T12** |
| Messages after an error | If the API refused the request, its reason. Otherwise the text of the design, which says to try again | Trying again doesn't help after a refusal | Decided |
| Name of the CSV file | Made by the web app from the event, for example `Startup-Weekend-participants.csv` | The browser can't read the name that the API sends | Decided |

## T8 Event list and details (M3)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Dates, category names and seats | Use `eventDates`, `CATEGORY_LABELS` and `seatsLeft` from `features/events/eventText.ts` | Events read the same on every page | Decided. **Also useful in T7, T9 and T16** |
| Event that doesn't exist | `fetchEvent` in `eventsApi.ts` returns `null`, not an error | The page says so at once. An error would be requested three more times first | Decided. **Also for T7 and T9** |
| Reason for a disabled Register button | `registrationBlock.ts` gives the first that applies: cancelled, ended, started, already registered, full | One place for the rules of SPEC 4.3 in the web app. The API still checks them in T14 | Decided |
| Order of the event list | Earliest start first. Since T13, only upcoming and ongoing events at first | See T13 | Decided |
| Extras in the design | No photos, "Next up" banner or owner actions on these pages | The SPEC doesn't ask for them | Decided |

## T7 Create, view and edit events (M2)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Changing an event in the API | `lockEvent` in `events.repository.ts` locks the event row first, then the rules are checked in the same transaction | A registration at the same moment can't break the capacity rule | Decided. **Also useful in T12** |
| After saving | The event's details page opens with a message | As in the design | Decided |
| Errors in the event form | On the field, and in a summary above the form that leads to each field | As in the style guide. The form is long | Decided |
| Start and end | One field each for date and time, with the month as a word and 24 hours | A standard MUI component, and it reads like the dates on the other pages | Decided |
| My events | All own events, earliest start first, without search and filters | The API gets status filter, search and sorting in T13. The design opens on upcoming and ongoing events | Decided, until T13 |
| Cancel and delete in "My events" | Not in T7 | They belong to T12, in the Actions column of `MyEventsTable.tsx` | Decided |

## T12 Cancel and delete events (M2)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Cancelling an event in the API | One transaction locks the event, cancels its active registrations and sets `activeCount` to 0 | A registration at the same moment is cancelled too | Decided. **T15 also has to lock the event first, with `lockEvent`** |
| Reason for cancelling | Optional, at most 300 characters, shown on the event page | In the API contract and the design (V-17) | Decided |
| Actions in "My events" | Edit, and a "More" menu with Cancel and Delete. Cancelled and completed events only have Delete | As in the design | Decided |
| Deleting with active registrations | A message suggests cancelling, without a dialog. A completed event says why it can't be deleted. The API checks it too | A completed event can't be cancelled either | Decided |
| Fields in a confirmation dialog | `ConfirmationDialog` shows optional `children` below the message | Needed for the reason | Decided. **Also useful in T15** |
| Owner's event page | No Cancel or Delete there | The SPEC describes these actions only for "My events". V-05 is still open | Decided, until V-05 |

## T13 Search, filters, sorting and pagination (M3)

| Topic | Decision | Why | Status |
|---|---|---|---|
| `from` and `to` in `GET /events` | Find events that take place at any time in this period, not only those that start in it. `to` before `from` gives `400` | A long event is also interesting on its second day. A wrong period would otherwise find wrong events | Decided |
| Status filter in the API | `withStatus` in `events.repository.ts` repeats the rules of `deriveEventStatus` as database conditions. Change both together | The status isn't stored, and filtering after the query would break the pages | Decided |
| Own events | All filters also work with `owner=me` | "My events" can use them | Decided |
| First view of the event list | Upcoming and ongoing events, earliest start first. "Clear filters" returns to it, and so does unticking every status | As in the design. Users don't start with old events | Decided |
| Filters in the web app | `useEventFilters.ts` keeps them in the URL, in the same way as `useParticipantFilters.ts` (T10). Both could become one shared hook later | T15 still works on the participant list, so it wasn't changed now | Decided |
| Several choices and days | `MultiSelect.tsx` and `DateFilter.tsx` in `features/events/` can be reused, for example in "My events" | They don't depend on the event list | Decided |
| Pull requests | Two: first the API, then the page | Keeps each one small enough to review | Decided |

## T11 Role navigation and access checks (M1)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Page for one role | Put its route inside the matching `RequireRole` in `router.tsx`. Don't check the role in the page | All rules are in one place | Decided |
| Wrong role | The "No access" page appears at the same URL. Only `/dashboard` sends participants to `/events` (SPEC section 6) | The Back button keeps working | Decided |
| Menu entry for one role | Add `role` to the entry in `navigation.ts` | The sidebar, top bar and mobile menu use the same list | Decided |
| New organizer endpoint | Add it to the list "organizer endpoints" in `apps/api/tests/access.test.ts` | One list shows that every endpoint refuses participants | Decided. **Needed in T12, T15 and T16** |

## T16 Dashboard (M1, built by M3)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Numbers in `GET /dashboard` | One query loads all own events, and every number is counted from that list | The numbers always agree with each other, and the status rules aren't written again | Decided |
| `registrationsPerEvent` | Every own event, also completed and cancelled ones, earliest start first | As in the design | Decided |
| Pull requests | Two: first the API, then the page | Keeps each one small enough to review | Decided |
| Chart of registrations and capacity | One bar per event that fills up to its own capacity (`LinearProgress`), as in the design. `@mui/x-charts` isn't used | On a shared scale, one event with 300 seats made all other bars too small to read | Decided. **The package can be removed if nobody else needs it** |
| Dashboard without events | One message instead of six zeros and an empty chart | As in the design | Decided |
