# Local PostgreSQL Migration Checkpoint

Date: 2026-06-30

## Objective

Move v-property from local SQLite runtime assumptions to a PostgreSQL-compatible Prisma baseline while preserving the accepted Vhembe marketplace front end and rollback through commit `77b81b2`.

## Docker And Local Database

- Docker Desktop needed to be running; WSL integration was already configured.
- Docker client/server were reachable from Ubuntu-Dev after Docker Desktop started.
- Docker server: Docker Desktop Linux engine.
- Compose was available through Docker Desktop.
- No Docker Engine installation was required inside Ubuntu-Dev.
- Local PostgreSQL container: `vprop-postgres-local`.
- Local bind: `127.0.0.1:54329->5432/tcp`.

## Local Commands

Create ignored local env files from examples when needed:

```bash
cp .env.postgres.example .env.postgres.local
cp .env.example .env.local
```

Start, stop, and reset local PostgreSQL:

```bash
npm run db:postgres:up
npm run db:postgres:down
npm run db:postgres:reset
```

Deploy migrations and seed:

```bash
npm run prisma:migrate:deploy
npm run prisma:seed
```

## Migration Result

- `npm run prisma:validate`: passed.
- `npm run prisma:generate`: passed.
- `npm run prisma:migrate:deploy`: applied `20260629162000_postgres_baseline`.
- `npx prisma migrate status`: database schema up to date.
- Second `npm run prisma:migrate:deploy`: no pending migrations.
- Active Prisma migrations contain only the PostgreSQL baseline plus `migration_lock.toml`.
- SQLite migrations are archived under `prisma/migrations_sqlite_archive/` and were not applied to PostgreSQL.

## Seed And Reset Result

Seed is repeatable and clears/recreates synthetic baseline data.

Final seed counts:

- Locations: 24
- Agents/practitioners: 10
- Verified practitioners: 10
- Agent users: 0
- Listings: 50
- Public live listings: 42
- Listing images: 150
- Developments: 4
- Leads: 0
- Subscription plans: 1
- Subscriptions: 0
- Payment events: 0
- Audit logs: 0
- Temporary QA leads: 0

Status counts:

- `ACTIVE`: 42
- `DRAFT`: 4
- `PENDING_REVIEW`: 2
- `SOLD`: 1
- `RENTED`: 1

Freshness counts for active listings:

- Fresh: 20
- Near threshold: 8
- Stale: 14

`npm run db:postgres:reset`, migration deploy, and reseed returned the same expected baseline counts. The external SQLite backup remained unchanged at `/home/fhatu/v-prop-db-backups/20260629-160645/dev.db`.

## Runtime Validation

Production app was built and run against local PostgreSQL.

Validated:

- `/api/health`: `ok: true`, `db: "up"`.
- `/`: 200.
- `/for-sale`: 200.
- `/to-rent`: 200.
- Valid listing detail route: 200.
- Search/filter query: passed.
- Freshness indicators: visible.
- Real browser enquiry submission: created one synthetic lead and showed durable success feedback.
- Enquiry form reset after success: passed.
- Server-side duplicate enquiry protection: passed.
- Server-error, network-error, and pending duplicate-submit UI states: passed via `verify:lead-enquiry-form`.
- Admin Prisma-backed listing surface: passed.
- Practitioner login surface: passed; authenticated practitioner smoke was not run because seed credentials were intentionally empty and no local agent user existed.

Temporary runtime QA lead and its lead audit log were deleted after validation. Final temporary QA lead count was zero.

## Verifiers And Gates

Passed:

- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `npm run prisma:validate`
- `npm run prisma:generate`
- `npm run prisma:migrate:deploy`
- `npx prisma migrate status`
- `git diff --check`
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/home/fhatu/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome npm run verify:lead-enquiry-form`
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/home/fhatu/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome npm run verify:admin-leads`

There is no general `test` script in `package.json`.

## Rollback Path

- Code rollback: reset branch state to checkpoint `77b81b2`.
- Local PostgreSQL rollback: stop and remove the local test volume with `npm run db:postgres:reset` or `npm run db:postgres:down` followed by volume removal if needed.
- SQLite data rollback: preserve and restore from `/home/fhatu/v-prop-db-backups/20260629-160645/dev.db` only if explicitly approved.
- Do not restore SQLite data into PostgreSQL unless Product Owner authorises data migration beyond synthetic seed recreation.

## Hosted PostgreSQL Prerequisites

- Choose and provision hosted PostgreSQL only after Product Owner approval.
- Store `DATABASE_URL` and any direct migration URL in the platform secret store.
- Use pooled runtime and direct migration URLs if the provider requires them.
- Keep production, preview, staging, and local databases isolated.
- Define backup/recovery before hosted migration deployment.
- Run `npm run prisma:migrate:deploy` from CI or a release job before traffic switch.
- Treat rollback after hosted schema/data changes as a planned restore or forward-fix operation.

## Remaining Warnings

- Docker Desktop must be running before local Postgres commands work from Ubuntu-Dev.
- Next.js reports the `middleware` convention is deprecated in favor of `proxy`.
- Prisma reports a major update is available from 6.16.0 to 7.8.0; no dependency upgrade was performed in this migration pass.
- Hosted PostgreSQL, deployment configuration, Vercel configuration, billing, legal, portal product boundaries, and enquiry-forwarding production delivery were not changed.
