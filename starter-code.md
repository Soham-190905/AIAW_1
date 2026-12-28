# Starter Code: From an Empty Repository to a Running Base

The new repository starts without any code. These 12 steps build the base that all features need. They are the details of tasks T1 to T5 in [tasks.md](tasks.md), planned for 28 December. T6 to T18 follow after them.

## 1. Order

| Step | What | Owner | Needs | Part of |
|---|---|---|---|---|
| **S1** | Repository and tooling | M1 | – | T1 |
| **S2** | CI | M4 | S1 | T1 |
| **S3** | Shared types and rules | M2 | S1 | T2 |
| **S4** | Database schema | M3 | S1 | T2 |
| **S5** | API skeleton | M3 | S3, S4 | T3 |
| **S6** | Web skeleton | M5 | S1 | T5 |
| **S7** | Event validation | M2 | S3 | T2 |
| **S8** | Registration validation | M4 | S3 | T4 |
| **S9** | Login API with tests | M1 | S5 | T3 |
| **S10** | Layout, shared components, mock API | M5 | S6 | T5 |
| **S11** | Sample data and event read endpoints | M3 | S9 | T3 |
| **S12** | Check from a fresh clone | Everyone | S1 to S11 | T1 to T5 |

**What can run at the same time**

| Round | Steps |
|---|---|
| 1 | S1 |
| 2 | S2, S3, S4, S6 |
| 3 | S5, S7, S8, S10 |
| 4 | S9 |
| 5 | S11 |
| 6 | S12 |

The longest chain is S1 → S3 and S4 → S5 → S9 → S11. Review those pull requests first. If one person builds everything, follow S1 to S12 in number order.

## 2. Before S1: create the repository (by hand)

1. Create the repository on GitHub, private or public as the team decided, and add all members.
2. Clone it and copy the MVP files into it like this:

   ```text
   CLAUDE.md                      in the root folder
   docs/SPEC.md
   docs/tasks.md
   docs/starter-code.md
   docs/api-contract.md
   docs/acceptance-checklist.md
   docs/team-guide.md
   ```

3. Commit them and create the `dev` branch:

   ```powershell
   git switch -c main
   git add CLAUDE.md docs
   git commit -m "docs: add MVP plan"
   git push -u origin main
   git switch -c dev
   git push -u origin dev
   ```

   If `git switch -c main` says that `main` already exists, skip that line.

4. On GitHub, make `dev` the default branch. Protect `dev` and `main`: pull request required, one approval. Add the CI check as required after S2.

This first commit is the only one that goes to `main` directly.

## 3. Laptop setup (everyone, by hand)

| Tool | Version |
|---|---|
| Node.js | 24.24.0 (includes npm 11.21.3) |
| SQL Server | 2025, Developer or Express. Not LocalDB |
| Git | Current version |

**SQL Server**

1. In *SQL Server Configuration Manager*, enable **TCP/IP**. Under *IPAll*, clear *TCP Dynamic Ports* and set *TCP Port* to `1433`.
2. In Management Studio, open the server properties → *Security* and choose **SQL Server and Windows Authentication mode**. Restart the service.
3. Create a login for the application. Use letters and digits only, and a password you use nowhere else:

   ```sql
   CREATE LOGIN event_portal_app WITH PASSWORD = '<your local password>';
   ALTER SERVER ROLE dbcreator ADD MEMBER event_portal_app;
   ```

Don't create the databases. The first migration does that.

**After S5 is merged**

1. Copy `apps/api/.env.example` to `apps/api/.env`, and `apps/web/.env.example` to `apps/web/.env`.
2. Fill in your database password, and a `JWT_SECRET` created with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. Run:

   ```powershell
   npm ci
   npm run db:migrate -w apps/api
   npm run db:seed -w apps/api
   ```

   `db:seed` works only after S11.

Never commit `.env` files or paste their contents into an AI tool.

## 4. Folder structure

```text
apps/
  api/                 Express API
    prisma/            schema, migrations, seed
    src/
      config/ errors/ lib/ middleware/
      modules/         auth, events, registrations, dashboard
    tests/
  web/                 React app
    src/
      app/             router, providers, layout, error boundary
      config/
      features/        auth, events, registrations, dashboard
      shared/          api, components, hooks
      test/            test setup, mock API
packages/
  shared/src/          enums, types, error codes, validation, rules
docs/
```

## 5. Package versions

Install exactly these. Another version needs the agreement of M1 or M2. `npm audit` reports 4 high findings with these versions. Do not run `npm audit fix --force`: it makes breaking version changes. Discuss findings in the team instead.

| Area | Packages |
|---|---|
| Language and lint | `typescript` 6.0.3, `typescript-eslint` 8.76.0, `eslint` and `@eslint/js` 9.39.5, `eslint-plugin-jsx-a11y` 6.10.2, `prettier` 3.10.3 |
| Hooks | `husky` 9.1.7, `lint-staged` 17.7.0, `@commitlint/cli` and `@commitlint/config-conventional` 21.3.0 |
| API | `express` 5.3.0, `prisma`, `@prisma/client` and `@prisma/adapter-mssql` 7.10.1, `zod` 4.6.7, `jsonwebtoken` 9.0.3, `bcryptjs` 3.0.3, `helmet` 9.0.0, `cors` 2.8.6, `express-rate-limit` 8.7.6, `pino` 10.4.0, `pino-http` 11.0.0, `dotenv` 18.0.10, `tsx` 4.23.16, `tsup` 9.0.0 |
| Web | `react` and `react-dom` 19.3.1, `react-router` 8.5.5, `vite` 8.4.4, `@vitejs/plugin-react` 6.3.1, `@mui/material` 9.6.0, `@mui/x-charts` and `@mui/x-date-pickers` 9.20.0, `@emotion/react` 11.14.0, `@emotion/styled` 11.14.1, `@tanstack/react-query` 5.108.8, `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.22, `axios` 1.22.0, `notistack` 3.0.2, `dayjs` 1.11.23 |
| Tests | `vitest` 5.1.2, `jsdom` 31.3.0, `msw` 3.0.11, `supertest` 7.3.2, `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.15, `@testing-library/jest-dom` 8.0.0 |
| Types | `@types/node` 24.19.5, `@types/express` 5.0.6, `@types/cors` 2.8.19, `@types/jsonwebtoken` 9.0.10, `@types/supertest` 7.2.1, `@types/react` 19.3.4, `@types/react-dom` 19.3.0 |

---

## 6. The steps

### S1 Repository and tooling (M1)

**Branch:** `chore/S1-tooling` · **Needs:** nothing

**Create**

- Root `package.json`: private, `"type": "module"`, workspaces `apps/web`, `apps/api` and `packages/shared`, Node and npm versions under `engines`. Scripts: `lint`, `typecheck` (all workspaces), `test:shared`, `test:api`, `test:web`, `build` and `prepare` (`husky`).
- One `package.json` and `tsconfig.json` per workspace: `@event-portal/web`, `@event-portal/api`, `@event-portal/shared`. Install **all** packages from section 5 now, so that later steps don't all change the lockfile.
- `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `moduleResolution: "bundler"`, `noEmit`.
- `eslint.config.js`: recommended rules for JavaScript and TypeScript, `no-console` as an error, accessibility rules for `apps/web`. Unused arguments that start with `_` are allowed. Ignore `dist/` and `apps/api/src/generated/`.
- `.prettierrc` (single quotes, 100 characters), `.editorconfig`, `.nvmrc`, and `.gitattributes` with `* text=auto eol=lf`.
- `.npmrc` with `save-exact=true` and `engine-strict=true`.
- `.gitignore`: `node_modules/`, `dist/`, `coverage/`, `.env`, `.env.*` but not `.env.example`, `apps/api/src/generated/`.
- `.husky/pre-commit` runs lint-staged (`eslint --fix`, `prettier --write`). `.husky/commit-msg` runs commitlint.
- `commitlint.config.js`: conventional commits. Allowed scopes: `web`, `api`, `shared`, `auth`, `events`, `registrations`, `dashboard`, `ci`, `deps`. The scope is optional.
- `.github/pull_request_template.md`: task ID, what and why, how to test, screenshots, checklist.
- `README.md` with the project name, setup steps and a link to `docs/`.

**Done when**

- [ ] `npm ci`, `npm run lint` and `npm run typecheck` pass
- [ ] A commit with a wrong message is refused
- [ ] A staged file is formatted on commit

### S2 CI (M4)

**Branch:** `chore/S2-ci` · **Needs:** S1

**Create** `.github/workflows/ci.yml`, for pull requests to `dev` and `main`:

1. `npm ci`
2. `npx prisma generate` in `apps/api`, once the schema exists. The generated client isn't in Git, and the type check needs it.
3. Lint, type check
4. Tests: shared, web, API. Use `--if-present` until all scripts exist.
5. Build

API tests need a SQL Server service: `mcr.microsoft.com/mssql/server:2025-CU9-ubuntu-24.04` with a throwaway password and a health check. Give the workflow read-only permissions.

**Done when**

- [ ] The pull request for this step shows a green check
- [ ] A lint error makes the check fail
- [ ] The check is required on `dev` and `main` (set by hand on GitHub)

### S3 Shared types and rules (M2)

**Branch:** `feature/S3-shared` · **Needs:** S1

**Create** in `packages/shared/src/`:

| File | Content |
|---|---|
| `enums.ts` | `Role`, `EventCategory`, `EventStatus`, `RegistrationStatus` (`ACTIVE`, `CANCELLED`) |
| `errors.ts` | Every error code from the API contract, with HTTP status and default message |
| `dto.ts` | Types for user, session, event, event details, registration, dashboard and paged lists, exactly as in the API contract |
| `schemas/common.ts` | Paging, sort order, ID, phone, person name, organization, designation |
| `schemas/auth.ts` | Signup and login. New passwords: 8–72 characters, at least one letter and one digit |
| `domain/eventStatus.ts` | `deriveEventStatus(event, now)` from SPEC 4.1 |
| `domain/seats.ts` | `availableSeats(event)` and `isFull(event)` from SPEC 4.2 |
| `index.ts` | Exports everything |

The apps import this package as TypeScript source (`"exports": "./src/index.ts"`), without a build step.

**Done when**

- [ ] Unit tests cover the event status exactly at the start and end time
- [ ] Unit tests cover phone, email and password rules
- [ ] Everyone has agreed that the types match [api-contract.md](api-contract.md)

### S4 Database schema (M3)

**Branch:** `feature/S4-database` · **Needs:** S1

**Create** `apps/api/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "sqlserver"
}

model User {
  id           String   @id @default(uuid()) @db.NChar(36)
  name         String   @db.NVarChar(100)
  email        String   @unique @db.NVarChar(255)
  passwordHash String   @map("password_hash") @db.NVarChar(255)
  role         String   @db.NVarChar(32)
  phone        String?  @db.NVarChar(20)
  organization String?  @db.NVarChar(150)
  designation  String?  @db.NVarChar(100)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  events        Event[]
  registrations Registration[]

  @@map("users")
}

model Event {
  id                 String    @id @default(uuid()) @db.NChar(36)
  organizerId        String    @map("organizer_id") @db.NChar(36)
  name               String    @db.NVarChar(100)
  description        String    @db.NVarChar(Max)
  category           String    @db.NVarChar(32)
  venue              String    @db.NVarChar(200)
  startAt            DateTime  @map("start_at")
  endAt              DateTime  @map("end_at")
  capacity           Int
  activeCount        Int       @default(0) @map("active_count")
  cancelledAt        DateTime? @map("cancelled_at")
  cancellationReason String?   @map("cancellation_reason") @db.NVarChar(300)
  createdAt          DateTime  @default(now()) @map("created_at")
  updatedAt          DateTime  @updatedAt @map("updated_at")

  organizer     User           @relation(fields: [organizerId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  registrations Registration[]

  @@index([organizerId, startAt])
  @@index([startAt, endAt])
  @@map("events")
}

model Registration {
  id              String    @id @default(uuid()) @db.NChar(36)
  eventId         String    @map("event_id") @db.NChar(36)
  userId          String    @map("user_id") @db.NChar(36)
  status          String    @db.NVarChar(32)
  fullName        String    @map("full_name") @db.NVarChar(100)
  email           String    @db.NVarChar(255)
  phone           String    @db.NVarChar(20)
  organization    String    @db.NVarChar(150)
  designation     String    @db.NVarChar(100)
  consentAccepted Boolean   @map("consent_accepted")
  registeredAt    DateTime  @map("registered_at")
  cancelledAt     DateTime? @map("cancelled_at")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  event Event @relation(fields: [eventId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  user  User  @relation(fields: [userId], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@unique([eventId, userId])
  @@index([eventId, status, registeredAt])
  @@map("registrations")
}
```

`activeCount` stores the number of active registrations. SQL Server refuses some combinations of cascading deletes, so only `Registration.event` uses `Cascade`.

**Also create**

- `prisma.config.ts` that reads `process.env.DATABASE_URL` and works without it, because `prisma generate` in CI has no database.
- A second migration, written by hand (`prisma migrate dev --create-only`), with these checks: valid role, category and status; capacity 1 to 100000; end after start; `active_count` between 0 and capacity; `cancelled_at` is set exactly when the status is `CANCELLED`; consent is true.
- Scripts in `apps/api/package.json`: `db:migrate`, `db:seed`, `db:reset`, `db:check`. `db:check` reports events whose `active_count` differs from their real number of active registrations.

**Done when**

- [ ] `npm run db:migrate -w apps/api` creates the database on an empty server
- [ ] An event with an end before its start is refused by the database

### S5 API skeleton (M3)

**Branch:** `feature/S5-api-skeleton` · **Needs:** S3, S4

**Create** in `apps/api/`:

| File | Purpose |
|---|---|
| `src/config/env.ts` | Checks the settings with Zod at startup |
| `src/lib/prisma.ts` | Database client with `PrismaMssql` from `@prisma/adapter-mssql` |
| `src/lib/transaction.ts` | `withTransaction`, which tries once more after a deadlock, and `isUniqueViolation` |
| `src/errors/` | `AppError` with a code, one central error handler, "not found" handler |
| `src/middleware/` | Request ID and request log |
| `src/modules/*/` | Empty route files for auth, events, registrations and dashboard, already connected in `app.ts` |
| `src/app.ts`, `src/server.ts` | App without `listen`, and the start file, so tests can load the app alone |
| `.env.example` | `NODE_ENV`, `PORT=4000`, `DATABASE_URL`, `CORS_ORIGIN=http://localhost:5173`, `JWT_SECRET`, `JWT_EXPIRES_IN=8h`, `LOG_LEVEL` |

Each module has the same layers: **routes → controller → service → repository**. Business rules live in the service.

`DATABASE_URL` format: `sqlserver://localhost:1433;database=event_portal;user=event_portal_app;password=<password>;encrypt=true;trustServerCertificate=true`

**Test setup** in `apps/api/tests/`: tests use the database `event_portal_test`, refuse every server except `localhost`, and empty the tables before each test. Test files run one after the other because they share that database.

**Done when**

- [ ] `GET http://localhost:4000/health` returns `{ "status": "ok", "db": "up" }`
- [ ] Every error has the format from the API contract
- [ ] `npm run test:api` passes on a laptop and in CI

### S6 Web skeleton (M5)

**Branch:** `feature/S6-web-skeleton` · **Needs:** S1

**Create** in `apps/web/`:

- `vite.config.ts` with port 5173 and `strictPort: true`, `index.html`, `src/main.tsx`
- `src/config/env.ts` and `.env.example`: `VITE_API_BASE_URL=http://localhost:4000/api/v1`, `VITE_USE_MSW=false`
- `src/app/router.tsx` with every path from SPEC section 6. Each page is its own file with only a title, so nobody has to edit the router later.
- `src/app/providers.tsx`: MUI theme, TanStack Query, snackbars, date picker locale
- `src/app/ErrorBoundary.tsx`: fallback page for unexpected errors

**Done when**

- [ ] Every path opens a page with its title
- [ ] An error inside a page shows the fallback, not a blank screen (07.3)

### S7 Event validation (M2)

**Branch:** `feature/S7-event-schema` · **Needs:** S3

**Create** `packages/shared/src/schemas/event.ts`: schemas for creating, updating and cancelling an event, and for the list parameters. Rules are in SPEC section 5.

**Done when**

- [ ] Unit tests cover missing fields, end before start, and capacity 0, negative and decimal (03.1 to 03.3)

### S8 Registration validation (M4)

**Branch:** `feature/S8-registration-schema` · **Needs:** S3

**Create** `packages/shared/src/schemas/registration.ts`: one schema per form step, and the full schema for the API.

**Done when**

- [ ] Unit tests cover valid and invalid values for each step (04.3)

### S9 Login API with tests (M1)

**Branch:** `feature/S9-login-api` · **Needs:** S5

**Create** in `apps/api/src/`:

- `auth/`: password hashing with bcryptjs, creating and checking tokens (HS256 only)
- `middleware/authenticate.ts`: checks the token and loads the user from the database
- `middleware/requireRole.ts`: allows only the given role
- `middleware/rateLimit.ts`: 10 login or signup requests per minute and address
- `modules/auth/`: `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`

Everything except `/health`, signup and login needs a token.

This module is the **example that everyone copies**, so keep it clean and small. Also add test helpers that create users, events and registrations, and that send requests as a given user.

**Done when**

- [ ] Wrong password and unknown email give the same answer
- [ ] No token gives 401, the wrong role gives 403
- [ ] The password hash is never in a response
- [ ] Tests cover all of this

### S10 Layout, shared components and mock API (M5)

**Branch:** `feature/S10-shared-ui` · **Needs:** S6 · Split it into two or three pull requests.

**Create** in `apps/web/src/`:

- `app/`: layout with header and responsive menu
- `shared/api/`: one HTTP client that adds the token and turns every failure into the same error type, plus the query keys
- `shared/components/`: confirmation dialog, loading, empty and error state, status chip, page header, search field, pagination
- `shared/hooks/`: `useDebounce`, `useNotify`
- `test/`: test setup, a render helper with all providers, and MSW with one handler file per feature

**Done when**

- [ ] `VITE_USE_MSW=true` runs the web app without the API
- [ ] The error state has a working Retry button (07.4)
- [ ] The layout works at 360, 768 and 1280 pixels

### S11 Sample data and event read endpoints (M3)

**Branch:** `feature/S11-seed-events` · **Needs:** S9 · Two pull requests: sample data, endpoints.

**Create**

- `apps/api/prisma/seed.ts`: 2 organizers, 8 participants, about 20 events in every status including a full one, and registrations of both statuses. Dates are relative to today. The seed stops if the database already has users.
- `GET /events` with paging and `owner=me`, and `GET /events/:id`. Search and filters come in T13.
- Demo logins in the README, for example `organizer1@demo.test` and `participant1@demo.test`.

**Done when**

- [ ] `db:reset` gives everyone the same sample data
- [ ] `db:check` finds no wrong counts
- [ ] Tests cover paging, `owner=me` and an unknown ID

### S12 Check from a fresh clone (everyone)

Each member clones the repository into a new folder, follows the README and checks:

- [ ] `npm ci`, migration and sample data work
- [ ] The API answers at `/health`, and the web app opens
- [ ] A login with a demo account through the API returns a token
- [ ] Lint, type check, tests and build pass
- [ ] CI is green on `dev`

Then the base is ready, and T6 to T10 start.

## 7. Working with Claude Code

Open the new repository folder in Claude Code. It reads `CLAUDE.md` by itself. Use one new chat per step:

```text
Do step S1 from docs/starter-code.md.
First give me a short plan with the files you will create. Wait for my OK before you write code.
```

After S12, continue with the feature tasks:

```text
Do task T7 from docs/tasks.md.
First give me a short plan with the files you will change and the tests you will add. Wait for my OK.
```

These parts need a person: creating the GitHub repository and its branch protection, installing Node and SQL Server, filling in `.env` files, and reviewing and approving pull requests.
