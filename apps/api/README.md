# Event Portal API

The Express API of the Event Management Portal. It runs locally and stores its data in SQL Server.

So far it contains the base (settings, database, errors, logging and `/health`), the login module, reading, creating and editing events (`GET /events`, `GET /events/:id`, `POST /events` and `PUT /events/:id`), and the participant list with its CSV export and cancelling (`GET /events/:id/registrations`, `GET /events/:id/registrations/export` and `POST /registrations/:id/cancel`). The route file of the dashboard is connected but still empty. Endpoints are described in the [API contract](../../docs/api-contract.md).

## Setup

You need Node.js and SQL Server from [section 3 of the starter code guide](../../docs/starter-code.md#3-laptop-setup-everyone-by-hand). Run all commands in the root folder of the repository.

1. Install the packages:

   ```powershell
   npm ci
   ```

2. Copy the example settings, then fill in your database password and a `JWT_SECRET`:

   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   The second command prints a value for `JWT_SECRET`. Never commit `.env`.

3. Create the database and start the API:

   ```powershell
   npm run db:migrate -w apps/api
   npm run dev -w apps/api
   ```

4. Open <http://localhost:4000/health>. It answers `{ "status": "ok", "db": "up" }`. Without a database connection it answers with status 503 and `"db": "down"`.

## Settings

The API checks its settings at startup and stops with a list of the wrong ones.

| Name | Default | Meaning |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `4000` | Port of the API |
| `DATABASE_URL` | Required | SQL Server connection |
| `CORS_ORIGIN` | `http://localhost:5173` | Address of the web app |
| `JWT_SECRET` | Required | Signs the login tokens, at least 32 characters |
| `JWT_EXPIRES_IN` | `8h` | How long a login is valid |
| `LOG_LEVEL` | `info` | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent` |

## Scripts

Run them with `-w apps/api`, for example `npm run dev -w apps/api`.

| Script | What it does |
|---|---|
| `dev` | Starts the API and restarts it after every change |
| `build`, `start` | Builds the API into `dist/`, and starts that build |
| `test` | Runs the API tests |
| `typecheck` | Checks the types |
| `db:migrate` | Creates the database if needed, applies new migrations and generates the Prisma client |
| `db:check` | Reports events with a wrong number of active registrations |
| `db:seed` | Adds sample data, unless the database already has users |
| `db:reset` | **Deletes all local data**, then migrates and seeds |

## Folders

```text
prisma/          schema, migrations, sample data, database check
src/
  auth/          password hashing, login tokens
  app.ts         the app without listen, so tests can load it alone
  server.ts      starts the app
  health.ts      GET /health
  config/        settings
  errors/        AppError, error handler, "not found" handler
  lib/           database client, transactions, paging, logger
  middleware/    request ID, request log, login check, role check, rate limit
  modules/       auth, events, registrations, dashboard
tests/
  helpers/       create test data, send requests as a user
  setup/         test settings and test database
```

## Adding an endpoint

Each module has the layers **routes → controller → service → repository**. Business rules belong in the service. The route files are already connected in `app.ts`. Copy the pattern of `modules/auth`.

- **Login:** everything under `/events`, `/registrations` and `/dashboard` already needs a token. Get the user with `currentUser(req)`.
- **Role:** add `requireRole(Role.ORGANIZER)` to the route. Check in the service whether the user owns the event.
- **Lists:** use `toRange` and `toPageMeta` from `lib/paging.ts`, as in `modules/events`.
- **Expected errors:** `throw new AppError('EVENT_FULL')`. The codes are in `packages/shared`, and the error handler creates the response.
- **Validation:** call `schema.parse(req.body)` with a schema from `packages/shared`. A wrong value becomes a `VALIDATION_ERROR` with the list of fields.
- **Transactions:** use `withTransaction`. After a deadlock it runs your function a second time, so change data only through `tx`.
- **Duplicates:** use `isUniqueViolation(error)` to recognize a broken unique rule.

Every response has an `X-Request-Id` header. Errors contain the same ID, so you can find the matching log lines.

## Tests

```powershell
npm run test:api
```

The tests use the server and login from your `DATABASE_URL`, but always the database `event_portal_test`. It is created automatically and **emptied before each test**. Your data in `event_portal` is not touched. Tests refuse to run against any server except `localhost`.

Use the helpers in `tests/helpers/`:

```ts
const organizer = await createOrganizer();
const event = await createEvent(organizer, { capacity: 1 });
await createRegistration(event, await createUser());
const response = await as(organizer).get(`/events/${event.id}`);
```

## Common problems

| Problem | Solution |
|---|---|
| `Invalid settings` at startup | Correct the listed names in `apps/api/.env` |
| `/health` says `"db": "down"` | Check that SQL Server runs and that TCP/IP is enabled on port 1433 |
| `The TLS settings didn't allow the connection` | Keep `DATABASE_URL` on one line, ending with `encrypt=true;trustServerCertificate=true` |
| Login failed for the database user | Check the password in `DATABASE_URL`, and that SQL Server allows SQL logins |
| `Cannot find module '../generated/prisma/client'` | Run `npm run db:migrate -w apps/api` |
| `The API can't use port 4000` | Stop the other program, or change `PORT` |
