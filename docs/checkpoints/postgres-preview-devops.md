# PostgreSQL Preview DevOps Checkpoint

Date: 2026-06-30

## Scope

Provision and validate an isolated hosted PostgreSQL database and protected Vercel Preview deployment for stakeholder preview use from branch `chore/postgres-migration`.

## Source And Rollback

- Source branch: `chore/postgres-migration`.
- Accepted migration checkpoint: `efe7084`.
- DevOps deployment checkpoint: `783751e`.
- Rollback checkpoint: `77b81b2`.
- No merge to `master`, production deployment, custom domain, production alias, or traffic switch was performed.

## Provider And Cost

- Selected provider: Prisma Postgres through Vercel Marketplace.
- Product slug: `prisma/prisma-postgres`.
- Plan: `free`.
- Cost status: no-charge/free plan selected through CLI.
- Region: `fra1` (Frankfurt), the closest available Prisma Postgres marketplace region to South African users from the CLI-supported list.
- Resource name: `v-prop-stakeholder-preview-postgres`.
- Purpose: stakeholder preview only, synthetic data only, non-production.
- Limits noted during assessment: Prisma Postgres Free currently exposes limited free storage/operations suitable for preview usage; do not use for production.
- Backup/recovery note: included automatic backup capability was not confirmed for the free tier during this pass. Treat deterministic reseed/manual export as the preview recovery path unless the provider dashboard confirms included backups.
- Billing note: no paid plan, paid add-on, or contract commitment was accepted.

## Vercel Project

- Project: `v-prop-stakeholder-preview`.
- Project ID: `prj_TkR00Q1dmQ75u8YprFZbkT2c9fTD`.
- Owner scope: `fhatu12s-projects`.
- Framework preset: Next.js.
- Build command: `npm run build`.
- Output directory: Next.js default.
- Node.js version: 24.x.
- Existing `sikhwarig` project was inspected only and not modified.
- GitHub repository connection through Vercel CLI failed and remains a human-gated Vercel GitHub app authorization step. CLI deployments were used instead.

## Environment Separation

Preview-only environment variables configured by name:

- `DATABASE_URL`
- `POSTGRES_URL`
- `PRISMA_DATABASE_URL`
- `EMAIL_MODE`
- `EMAIL_FROM`
- `ADMIN_PASSWORD`
- `ADMIN_COOKIE_SIGNING_KEY`
- `AGENT_COOKIE_SIGNING_KEY`

Production environment variables on the new Vercel project were confirmed empty during this pass.

No secret values were committed to Git or recorded in this checkpoint.

## Migration And Seed

Hosted migration command:

```bash
vercel env run -e preview -- npm run prisma:migrate:deploy
```

Result:

- Applied migration: `20260629162000_postgres_baseline`.
- `npx prisma migrate status`: schema up to date.
- Second `npm run prisma:migrate:deploy`: no pending migrations.

Hosted seed command:

```bash
vercel env run -e preview -- npm run prisma:seed
```

Final hosted counts:

- Listings: 50
- Agents/practitioners: 10
- Verified practitioners: 10
- Public live listings: 42
- Leads: 0
- Audit logs: 0
- Payment events: 0

The old SQLite database, local PostgreSQL volume data, real records, and QA evidence were not imported.

## Preview Deployment

- Deployment URL: `https://v-prop-stakeholder-preview-b94p90olx-fhatu12s-projects.vercel.app`
- Deployment ID: `dpl_DTW28rbQMC6WfnTQoDmSF4YkyXD9`
- Inspect URL: `https://vercel.com/fhatu12s-projects/v-prop-stakeholder-preview/DTW28rbQMC6WfnTQoDmSF4YkyXD9`
- Target: Preview.
- Deployment status: Ready.
- Build logs: Prisma Client generation and Next.js build succeeded; no SQLite runtime dependency appeared.

## Access Protection And Indexing

- Vercel SSO deployment protection is active for all deployments except custom domains.
- Unauthenticated requests redirect to Vercel SSO.
- Stakeholders require Vercel access for the protected preview.
- Vercel returned `x-robots-tag: noindex` on unauthenticated SSO redirects.
- The app also returns `Disallow: /` from `robots.txt` when `VERCEL_ENV=preview`.
- Vercel CLI generated an automation protection bypass for validation. Treat it as a secret controlled by Vercel; do not share it.

## Runtime Validation

Protected preview validation used `vercel curl` against the deployment.

Passed:

- `/api/health`: `{"ok":true,"db":"up"}`
- `/`
- `/for-sale`
- `/to-rent`
- Valid listing detail route
- Search query handling
- Filter query handling
- Empty-result state
- Listing detail content
- Freshness indicators
- Navigation/footer shell via page render
- Limpopo/Vhembe and portal-only context
- `robots.txt` preview disallow

## Enquiry Validation

Synthetic preview enquiry result:

- API response: `{"ok":true}`.
- Exactly one hosted PostgreSQL lead was created.
- One matching audit log was created.
- Duplicate request returned the expected duplicate-enquiry error.
- Temporary preview QA lead and matching audit log were deleted.
- Final preview lead count: 0.
- Final preview audit log count: 0.

`EMAIL_MODE=log` kept delivery disabled, but synthetic lead notification content appears in Vercel function logs. Do not use real personal data in preview while log email mode is active.

## Admin And Practitioner Scope

- Admin login surface was reachable through protected preview access.
- Public practitioner-related route `/estate-agents` rendered successfully.
- Authenticated admin listings and authenticated practitioner flows were not fully exercised in-browser because Vercel SSO protection and encrypted preview credentials prevent non-interactive browser login without a controlled stakeholder account flow.
- Seeded practitioner credentials remain intentionally absent.

## Observability

- Vercel build logs are available through the deployment inspector.
- Function logs are available with `vercel logs`.
- `/api/health` exposes safe database status output.
- No credentials were observed in build logs or summaries.

## Rollback And Recovery

- Redeploy prior accepted frontend checkpoint by checking out `77b81b2` and creating a non-production Vercel deployment from that commit if needed.
- Disable or remove Preview deployment through the Vercel dashboard or CLI deployment removal.
- Disconnect Preview database variables by removing Preview env vars from the Vercel project.
- Preserve or delete the preview database from the Vercel Marketplace Prisma resource dashboard depending on Product Owner direction.
- For preview database recovery, prefer deterministic reseed or provider backup restore if the dashboard confirms backups are available.
- Prisma schema rollback is not guaranteed automatically; failed hosted migrations may require a forward-fix migration or provider restore.
- No production traffic switch occurred.

## Remaining Limitations

- Prisma Postgres resource still appeared as `Initializing` in the Vercel integration list even after migration, seed, and runtime access succeeded.
- Vercel GitHub repository connection failed from CLI and needs human dashboard/GitHub app authorization if Git-triggered previews are desired.
- Authenticated practitioner flows remain deferred because no controlled preview practitioner credentials exist.
- The Next.js middleware deprecation warning remains; no middleware-to-proxy refactor was performed.
- Prisma major upgrade was not performed.
