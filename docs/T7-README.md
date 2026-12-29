# T7: Create, view and edit events

Owner: M2. Organizers can create events, see their own events in a table, and edit them. The rules come from sections 4.4 and 5 of [SPEC.md](SPEC.md).

Cancel and delete are in T12. Search, filters and sorting are in T13.

## Screens

| Path | What it does |
|---|---|
| `/organizer/events` | Table of the organizer's own events with status, registrations and capacity. The page number is kept in the URL |
| `/organizer/events/new` | Form for a new event |
| `/organizer/events/:id/edit` | The same form, filled with the current event |

After saving, a message appears and the table opens. The table offers Edit only for upcoming and ongoing events.

## Endpoints

| Endpoint | Who | Answer |
|---|---|---|
| `POST /api/v1/events` | Organizer | `201` with the new event |
| `PUT /api/v1/events/:id` | Owner | `200` with the updated event |

Both need all seven fields: `name`, `description`, `category`, `venue`, `startAt`, `endAt`, `capacity`.

| Refused when | Status and code |
|---|---|
| A field is missing or invalid | 400 `VALIDATION_ERROR`, with the list of fields |
| The start is moved into the past, or changed after the event started | 400 `VALIDATION_ERROR` on `startAt` |
| Nobody is logged in | 401 `UNAUTHENTICATED` |
| The user is a participant, or not the owner | 403 `FORBIDDEN` |
| The event doesn't exist | 404 `NOT_FOUND` |
| The event is cancelled or completed | 409 `EVENT_NOT_EDITABLE` |
| The capacity is below the active registrations | 409 `CAPACITY_BELOW_ACTIVE_REGISTRATIONS` |

## Try it in the browser

1. Set up the API and the sample data as described in the [main README](../README.md#setup). Keep `VITE_USE_MSW=false`, because the mock data has no answers for creating and editing.
2. Start both apps, each in its own terminal:

   ```powershell
   npm run dev -w apps/api
   npm run dev -w apps/web
   ```

3. Log in as `organizer1@demo.test`. **Until the login page (T6) is merged**, open <http://localhost:5173>, press F12, and run this in the console:

   ```js
   const response = await fetch('http://localhost:4000/api/v1/auth/login', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ email: 'organizer1@demo.test', password: 'Demo1234' }),
   });
   localStorage.setItem('event-portal-token', (await response.json()).data.token);
   ```

4. Open <http://localhost:5173/organizer/events>.

| Try this | Expected |
|---|---|
| Submit the empty form | An error on every field |
| Set the end before the start | An error on End |
| Set the capacity to 0 or 1.5 | An error on Capacity |
| Edit an event, save, and refresh | The change is still there |
| Set the capacity below the registrations | An error on Capacity |
| Open the edit page of an event of `organizer2@demo.test` | The "No access" page |

## Done when

| Point | Where it is tested |
|---|---|
| Validation errors appear on the right field (03.1, 03.2, 03.3) | API and web tests |
| Capacity can't go below the active registrations (03.4) | API tests, including a registration saved at the same moment. Web test for the message |
| The edit form is prefilled (03.5) | Web test |
| Changes are kept (03.8) | API test reads the event again after saving |
| Only the owner can edit | API and web tests |

Run the tests with:

```powershell
npm run test:api
npm run test:web
```

The new tests are in `apps/api/tests/events.test.ts` and `apps/web/src/features/events/manage/manageEvents.test.tsx`.

## How it works

- **API** (`apps/api/src/modules/events/`): routes → controller → service → repository, like the login module. Editing runs in one transaction that locks the event row before checking the rules, so a registration at the same moment can't break the capacity rule.
- **Web** (`apps/web/src/features/events/manage/`): `EventForm.tsx` is used for create and edit. It checks the values with the schemas from `packages/shared`, and `eventFormValues.ts` converts between form and API values.
- **Pages** (`apps/web/src/pages/`): the three organizer event pages only pass on the new screens. The router didn't change.

## For the next tasks

- **T6:** save the login token under `AUTH_TOKEN_KEY` from `apps/web/src/shared/api/client.ts`. If the session uses the query key `queryKeys.auth.me()`, it must store the plain user there, because the edit page reads it.
- **T11:** a participant who opens the create page or "My events" still sees the screen. The API already refuses to create events for them. The "No access" page for the whole organizer area belongs to T11.
- **T12:** `lockEvent` in `events.repository.ts` can be reused for cancelling and deleting. The buttons belong in the Actions column of `MyEventsPage.tsx`.
