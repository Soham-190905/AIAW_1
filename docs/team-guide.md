# Team Guide (MVP)

How the five of us work until 4 January.

## Who does what

| Member | Name | Area | Backup and first reviewer |
|---|---|---|---|
| M1 | | Setup, login and roles, dashboard | M2 |
| M2 | | Data model, event management | M3 |
| M3 | | Local API, event listing | M4 |
| M4 | | Registration | M5 |
| M5 | | Shared components, registration management | M1 |

The backup knows enough about the area to continue if the owner is unavailable. Decisions are made by the team, not by one person.

## Your first hour

1. Read [SPEC.md](SPEC.md) and your own tasks in [tasks.md](tasks.md).
2. Set up your laptop with section 3 of [starter-code.md](starter-code.md).
3. Once steps S5 and S6 are merged, start the API and the web app, each in its own terminal:

   ```powershell
   npm run dev -w apps/api
   npm run dev -w apps/web
   ```

4. Open <http://localhost:4000/health> and <http://localhost:5173>. If one doesn't work within 30 minutes, ask in the chat.

## Working on a task

1. Check that the tasks under "Depends on" are merged.
2. Update `dev` and create a branch:

   ```powershell
   git switch dev
   git pull
   npm ci
   npm run db:migrate -w apps/api
   git switch -c feature/T7-event-form
   ```

3. Build the task in small steps, with its tests.
4. Before you push, run:

   ```powershell
   npm run lint
   npm run typecheck
   npm run test:shared
   npm run test:api
   npm run test:web
   ```

5. Open a pull request into `dev` and ask your first reviewer.
6. After one approval and green checks, merge it and tell the people waiting for it.

**Commit messages:** `feat(events): add event form`. Common types are `feat`, `fix`, `test`, `docs` and `chore`. Scopes are listed in `commitlint.config.js`.

**Branches:** `feature/...` → `dev` → `main`. Nobody commits directly to `dev` or `main`. M1 or M2 merges `dev` into `main` when the core flow works.

## Pull requests

- Keep them small, under about 400 changed lines. Split a big task into an API part and a screen part.
- Review within two hours during the working day. If your reviewer is busy, ask anyone else.
- As a reviewer, check three things: it does what the task says, it has tests, and you understand it.
- Everyone reviews at least one pull request a day.

## Using AI tools

- Read and understand every line before you merge it. Each of us explains our own code in the demo.
- Never paste passwords, keys or `.env` contents.
- Don't let a tool add features, install packages or weaken tests. `CLAUDE.md` has the full rules.

## Every day

A 15-minute call. Each person answers in the chat first:

```text
Done:
Next:
Blocked by:
```

Then run the application from `dev` together. If something is broken, fixing it comes before new work.

## When something goes wrong

| Problem | What to do |
|---|---|
| Stuck for more than an hour | Ask in the chat |
| Waiting for someone's task | Use mock data, help that person, or take your next task |
| Owner is unavailable | The backup takes over the same day |
| `dev` is broken | Say so, stop merging, and revert the last pull request |
| A task takes longer than planned | Tell the team early. Reduce extras, not acceptance criteria |
| SPEC is unclear | Ask, decide together, then update the file |

## Rules we keep

- No Azure work until the core application is stable.
- No new features from 2 January. Only fixes.
- New packages need the agreement of M1 or M2. Approved versions are in section 5 of [starter-code.md](starter-code.md).
