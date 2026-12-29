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
| Text search in the API | Escape `%`, `_` and `[` before a Prisma `contains`. Example: `escapeWildcards` in `registrations.repository.ts` | SQL Server reads them as wildcards and Prisma doesn't escape them. Searching for `_` found everyone | Decided in T10. **Also needed in T13** |
| Length of a search | At most 255 characters, checked in the shared schema. Longer gives `400` | A text of about 4000 characters caused a database error (`500`) | Decided in T10. **Also needed in T13** |
| Order of lists | Always add the ID as the last sorting | Otherwise rows with the same value can appear on two pages | Decided in S11 |
| Pages in the web app | A small file in `pages/`, with its parts in `features/<area>/` | T6 did it this way, and `router.tsx` rarely has to change | Decided in T6 |

## Shared UI (M5)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Look | The colours, font and corners of the design go into the MUI theme, in a separate pull request | One place changes every page | Proposed |
| Colours in your pages | Use theme colours such as `color="primary"`, not codes such as `#0b5a5c` | Your page then follows the theme by itself | Proposed |
| Font | Schibsted Grotesk, loaded from Google Fonts | It is the font of the design. Without internet, a system font appears | Proposed |
| Navigation | Keep the menu at the top, not the sidebar of the design | The SPEC describes no sidebar, and it would be more work | Proposed |
| Status labels | Always a word, an icon and a colour. A cancelled event is red, a cancelled registration is blue-grey | SPEC section 6: never by colour alone | Proposed |

## T10 Participant list (M5)

| Topic | Decision | Why | Status |
|---|---|---|---|
| Default order | Earliest registration first | The contract names no default, and the design shows this one | Decided |
| Access | The role is checked first, then the event, then its owner. A participant gets `403` even if the event doesn't exist | The same check of the role for every organizer endpoint | Decided |
| Pull requests | Two: first the API, then the screen | Keeps each one small enough to review | Decided |
| Filters in the URL | Search, status, sorting and page are kept in the URL | They survive a refresh, as in the event list | Proposed |
| Numbers on the tabs | None, unlike the design | The API contract doesn't return these counts | Proposed |
| Cancel and Export CSV | Not in T10 | They belong to T15, which can reuse the filters in `registrations.repository.ts` | Decided |
