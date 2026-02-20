# v-property (Vhembe Listings MVP)

Next.js App Router + TypeScript + Tailwind + Prisma.

## Environment

Create `.env.local` (never commit secrets):

```bash
DATABASE_URL="file:./dev.db"
ADMIN_PASSWORD="your-dev-admin-password"
AGENT_COOKIE_SIGNING_KEY="change-me-for-dev"
SEED_AGENT_EMAIL=""
SEED_AGENT_PASSWORD=""
EMAIL_MODE="log"
EMAIL_FROM="no-reply@v-property.co.za"
RESEND_API_KEY=""
EMAIL_ADMIN_TO=""
```

`SEED_AGENT_EMAIL` and `SEED_AGENT_PASSWORD` are optional. If both are set,
`npm run prisma:seed` creates one demo agent portal user linked to the first
seeded agent.

`AGENT_COOKIE_SIGNING_KEY` is required in production for agent session signing.
The development fallback key is for local/dev/test use only.

### Email notifications

- Set `EMAIL_MODE="log"` in local/dev to log outbound emails to the server console.
- Set `EMAIL_MODE="resend"` in production to deliver via Resend API.
- Required in production (`EMAIL_MODE="resend"`):
  - `EMAIL_FROM`
  - `RESEND_API_KEY`
- `EMAIL_ADMIN_TO` is used for general enquiries (no `listingId`).

### Local dev database (SQLite)

- Default: `DATABASE_URL="file:./dev.db"`
- Prisma commands:
  - `npm run prisma:generate`
  - `npm run prisma:migrate`
  - `npm run prisma:seed`

### Optional Postgres

Use a Postgres connection string in `DATABASE_URL`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?schema=public"
```

Then run:

```bash
npm run prisma:generate
npm run prisma:migrate
```

## Local run

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Admin (dev-only)

- URL: `/admin/login`
- Password: `ADMIN_PASSWORD` from `.env.local`
- This is a temporary dev-only gate and must be replaced by real auth before production.

## Vercel deployment notes

Set these environment variables in Vercel Project Settings:

- `DATABASE_URL`
- `ADMIN_PASSWORD`
- `EMAIL_MODE`
- `EMAIL_FROM`
- `RESEND_API_KEY`
- `EMAIL_ADMIN_TO`

### Prisma migration strategy

Choose one approach:

1. Manual migration (recommended for control)

- Run `npx prisma migrate deploy` from CI or a release job before traffic switch.
- Keep Vercel build command focused on app build.

2. Build-time migration (small projects)

- Run migration before `next build` in your build command.
- Example: `npx prisma migrate deploy && npm run build`

Use `npm run prisma:generate` during build if your pipeline does not run `postinstall`.

## Public beta checks

- Health endpoint: `/api/health`
- Sitemap: `/sitemap.xml`
- Robots: `/robots.txt`
- Rate limiting is currently in-memory (`lib/rate-limit.ts`) and best-effort
  for single-instance use; use a shared store in production.
