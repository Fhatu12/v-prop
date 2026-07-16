# Vhembe Location Hierarchy Checkpoint

Date: 2026-07-01

Branch: `feat/vhembe-location-hierarchy`

## Scope

Implement Phase 1 of the canonical Vhembe location hierarchy without changing hosted Preview, hosted PostgreSQL, production, custom domains, enquiry, billing, legal, or compliance behaviour.

## Schema Changes

- Added `LocationType` enum.
- Added `LocationScope` enum.
- Extended `Location` with:
  - `locationType`
  - `locationScope`
  - `canonicalName`
  - `canonicalSlug`
  - `parentId`
  - `municipalityCode`
  - `districtCode`
  - `sourceLabel`
  - `deferredReason`
  - `legacySlugs`
  - `isCanonical`
  - `isSelectable`
  - `isBrowseLanding`
- Added `LocationAlias` for alias, historical-name, paired-node and legacy-route compatibility.
- Added a self-relation on `Location.parentId` for lower-level parent links.

Migration:

- `prisma/migrations/20260701110000_vhembe_location_hierarchy/migration.sql`

## Data Changes

- Canonical municipality display values are now `Musina`, `Makhado`, `Thulamela`, and `Collins Chabane`.
- MDB/source-backed codes are stored where known:
  - Vhembe District: `DC34`
  - Musina: `LIM341`
  - Thulamela: `LIM343`
  - Makhado: `LIM344`
  - Collins Chabane: `LIM345`
- Phase 1 canonical rows are seeded from `lib/vhembe-locations.ts`.
- Seed now creates canonical Phase 1 location rows before attaching the 50 synthetic listings.
- Seeded local PostgreSQL result:
  - Locations: 52
  - Listings: 50
  - Aliases: 11
  - Public live listing posture remains unchanged: 42 active seeded listings.

Location counts by municipality after local seed:

- Collins Chabane: 11
- Makhado: 13
- Musina: 8
- Thulamela: 20

Location counts by type after local seed:

- `MARKET_NODE`: 11
- `FORMAL_TOWN`: 7
- `TOWNSHIP`: 3
- `SUBURB`: 2
- `VILLAGE`: 12
- `FARM_AREA`: 1
- `TOURISM_NODE`: 2
- `BORDER_NODE`: 1
- `LOCALITY`: 1
- `SUB_AREA`: 12

## Vuwani Correction

- Vuwani canonical parent municipality is now Collins Chabane.
- Existing listing foreign keys are preserved because the migration updates existing `Location` rows in place.
- Legacy route compatibility is preserved for previous `makhado/vuwani` resolution.
- Sitemap emits canonical Collins Chabane/Vuwani URLs only.

## Aliases

Implemented aliases include:

- `Louis Trichardt` -> `Louis Trichardt (Makhado)`
- `Makhado` town search compatibility -> `Louis Trichardt (Makhado)`
- `Messina` -> `Musina`
- `Tshipise Resort` -> `Tshipise`
- `Former Mutale area` historical compatibility
- `Tshilamba-Tshandama` paired-node compatibility while keeping separate `Tshilamba` and `Tshandama`
- `Vhufuli-Tshitereke` paired-node compatibility while keeping separate `Vhufuli` and `Tshitereke`
- `Makhado / Vuwani` legacy-route compatibility

Direct locality aliases resolve to one canonical locality. Paired market-node
aliases are the deliberate exception: `Tshilamba-Tshandama` resolves only to
`Tshilamba` and `Tshandama`, and `Vhufuli-Tshitereke` resolves only to
`Vhufuli` and `Tshitereke`.

Aliases do not create duplicate canonical selector options, and paired
market-node alias labels are not selectable as separate canonical locations.

## Makonde Handling

Makonde was not relocated. Existing Makonde listing-backed data remains in its current Vuwani context and is marked with:

`Makonde relocation remains deferred pending stronger source validation.`

## Selectors And Search

- Admin and practitioner listing forms now use the same canonical selector source.
- Homepage fallback now includes all four municipalities, including Musina.
- Public town/search options use canonical selectable rows instead of only live listing-backed rows.
- Search expands approved aliases to canonical terms.
- Product-defined nodes are labelled as market node/locality rather than municipality.

## Routes And Sitemap

- Existing canonical URLs remain reachable.
- Legacy `makhado/vuwani` route resolution maps to canonical Collins Chabane/Vuwani data.
- Sitemap is generated from canonical stored values and excludes the old Makhado/Vuwani alias URL.
- Listing routes by listing ID are unchanged.

## Validation

Local PostgreSQL reset/migrate/seed was run against `127.0.0.1:54329`; hosted Preview was not modified.

Completed checks:

- `npm run prisma:validate`
- `npm run prisma:generate`
- `npm run typecheck`
- `npm run db:postgres:reset`
- `npm run prisma:migrate:deploy`
- `npm run prisma:seed`
- `npx prisma migrate status`
- `npm run verify:vhembe-locations`
- `git diff --check`

New verifier:

- `npm run verify:vhembe-locations`

The verifier checks:

- all four municipalities
- Musina selector presence
- Vuwani under Collins Chabane
- legacy Makhado/Vuwani route resolution
- Mutale not as municipality
- Makonde deferred
- approved aliases
- paired child localities
- duplicate selector prevention
- canonical sitemap behaviour
- listing location foreign-key integrity

## Rollback And Forward Fix

Rollback:

- Do not roll back the hosted Preview database without a provider backup or explicit Product Owner direction.
- For local/dev, reset the local PostgreSQL volume and redeploy migrations from the target branch.
- If this branch is not accepted, continue using `chore/postgres-migration` at `a8a95d6` for the accepted preview baseline.

Forward-fix considerations:

- If a canonical location is mistyped, prefer a corrective migration rather than deleting location rows.
- If a route alias is missing, add a `LocationAlias` and resolver mapping without changing listing FKs.
- If Product later approves Makonde relocation, migrate it explicitly with legacy URL/search compatibility.

Hosted-preview prerequisites:

- Review and approve this local migration.
- Back up or snapshot the hosted preview database if available.
- Run `prisma migrate deploy` against Preview only after QA sign-off.
- Reseed hosted preview only if Product accepts replacing synthetic preview data.
