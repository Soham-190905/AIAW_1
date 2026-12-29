# Rules for Claude Code

Event Management Portal: an MVP built by five people until 4 January 2027. It runs locally.

## Where to look

| Question | File |
|---|---|
| What do we build? | `docs/SPEC.md` |
| How do we build the base? | `docs/starter-code.md` (steps S1 to S12) |
| Which feature comes next? | `docs/tasks.md` (tasks T1 to T18) |
| Endpoints, data shapes, error codes | `docs/api-contract.md` |
| When is a feature accepted? | `docs/acceptance-checklist.md` |
| How do we work together? | `docs/team-guide.md` |
| What did we already decide? | `docs/decisions.md` |

If two files disagree or something is missing, ask the user. Don't guess.

## Before writing code

- Work on **one** step or task. If the user names none, ask which one.
- Read it, and the SPEC and contract sections it needs.
- Check that everything it depends on is already in the code. If not, say so and stop.
- Give a short plan: files to change and tests to add. Wait for the user's OK.

## While working

- Stay inside the folders of the task.
- Build only what the documents describe. No approval flow, schedule conflicts, emails, Azure or stretch goals.
- Copy the pattern of the login module: routes → controller → service → repository.
- Business rules and permissions are checked in the API, not only in the web app.
- Use the types, validation and rules in `packages/shared`. Don't write them twice.
- Every transaction that changes seats updates the event row first, then registrations (SPEC 4.3).
- TypeScript strict, no `any`, no `console.log`. Clear names and small functions.
- Use the package versions in `docs/starter-code.md` section 5. Ask before adding a package.
- Write the tests with the feature. Never remove or weaken a test to make it pass.

## Never

- Read or print `.env` files, passwords, keys or tokens. Use `.env.example` for the names.
- Run database commands against anything except `localhost`.
- Change a migration that is already merged. Add a new one.
- Commit, push or merge unless the user asks. Never commit directly to `dev` or `main`.

## Before saying it's done

- [ ] Every "Done when" point is met
- [ ] Lint, type check and tests were run. Show the result, and say so if something wasn't run
- [ ] Only files of this task changed
- [ ] List what you assumed
