# Event Management Portal

A web application where organizers create and manage events, and participants find them and register. It runs locally.

The base is being built step by step. See [docs/starter-code.md](docs/starter-code.md) for the order of the steps.

## Setup

1. Install Node.js 24.24.0 (it includes npm 11.21.3) and Git. The API also needs SQL Server 2025: see [section 3 of the starter code guide](docs/starter-code.md#3-laptop-setup-everyone-by-hand).
2. Clone the repository and install the packages. This also sets up the commit hooks:

   ```powershell
   npm ci
   ```

3. Create `apps/api/.env` as described in the [API README](apps/api/README.md#setup).
4. Create the database, add the sample data and start the API:

   ```powershell
   npm run db:migrate -w apps/api
   npm run db:seed -w apps/api
   npm run dev -w apps/api
   ```

To run the web app without the API, set `VITE_USE_MSW=true` in `apps/web/.env.local` and start it with:

```powershell
npm run dev -w apps/web
```

## Demo logins

The sample data contains these users. All of them have the password `Demo1234`.

| Role | Email |
|---|---|
| Organizer | `organizer1@demo.test`, `organizer2@demo.test` |
| Participant | `participant1@demo.test` to `participant8@demo.test` |

To start again with fresh sample data, run `npm run db:reset -w apps/api`. It **deletes all local data** first.

## Checks

Run these before you push:

```powershell
npm run lint
npm run typecheck
npm run test:shared
npm run test:api
npm run test:web
```

Commit messages follow the pattern `feat(events): add event form`. The allowed scopes are in [commitlint.config.js](commitlint.config.js).

## Documentation

Everything is in [docs/](docs/):

- [SPEC.md](docs/SPEC.md): what we build
- [starter-code.md](docs/starter-code.md): how the base is built
- [tasks.md](docs/tasks.md): who builds what, and in which order
- [api-contract.md](docs/api-contract.md): endpoints, data shapes and error codes
- [acceptance-checklist.md](docs/acceptance-checklist.md): when a feature is accepted
- [team-guide.md](docs/team-guide.md): how we work together
