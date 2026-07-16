# Vhembe Property Image Integration Checkpoint

Date: 2026-07-04
Branch: `feat/vhembe-property-images`
Starting checkpoint: `d81b8dd test: strengthen vhembe location hierarchy verification`

## Objective

Replace synthetic SVG seed listing illustrations with approved synthetic Vhembe property JPEGs while preserving the accepted Limpopo/Vhembe-only portal scope, enquiry-forwarding model, freshness/compliance meanings, and existing Vhembe location hierarchy.

## Source Asset Provenance

- Source archive: `/mnt/d/dev/v-prop-assets/vhembe-property-images/incoming/vhembe_property_images_individual.zip`
- Source archive SHA-256: `a885a37d5190320a549add411d9da35d6376cb3fde6dbfbd38f977c3af2b20a5`
- Source archive contents: 30 JPEG files, all `1600x1200`, no duplicate entries, no path traversal entries, no executable bits.
- Import method: extracted outside the repo, visually reviewed, processed with the existing `sharp` dependency, and copied only approved final JPEGs into `public/images/listings/vhembe/`.
- Not committed: source ZIP, raw extracted files, contact sheets, rejected images, or visual QA evidence.

## Asset Processing

- Approved image count: 26
- Rejected image count: 4
- Public directory: `public/images/listings/vhembe/`
- Final dimensions: `1600x1200` for clean originals and `1200x900` for cropped composite-edge images.
- Crop policy: clean originals were retained at native generated size; composite-edge images were center-cropped to `1200x900` without upscaling.
- Metadata policy: imported JPEGs were re-encoded through `sharp` and verified to have no EXIF, XMP, or GPS metadata.
- Native-photo claim policy: these are synthetic demonstration assets only and must not be represented as real property photos or verified locations.

## Approved Manifest

The canonical image registry is `data/vhembe-property-image-manifest.ts`.

The manifest records:

- public path
- visual category
- compatible property types
- intended canonical municipality
- intended market node or locality
- synthetic source disclosure
- accessible alt text
- allowed listing-use tags

Important mapping rules preserved:

- Vuwani images map to `Collins Chabane`.
- `Mutale` is not used as a municipality.
- No combined municipality values are used.
- Makonde remains deferred and unchanged.
- Paired-node location behavior is unchanged.

## Rejected Files

The following source images were rejected and are intentionally not present under `public/images/listings/vhembe/`:

- `vhembe-commercial-02.jpg`: readable/cut-off signage and composite-edge contamination.
- `vhembe-commercial-03.jpg`: nonsensical readable signage and composite-edge contamination.
- `vhembe-hospitality-03.jpg`: readable invented signage risk and composite-edge contamination.
- `vhembe-residential-11.jpg`: visible number/sign-like plaque that could imply a pseudo-address.

## Seed Integration

The Prisma seed now assigns three manifest-backed JPEGs to every seeded listing via `ListingImage` rows and keeps the denormalized `Listing.images` fallback aligned.

Seed invariants retained:

- `50` seeded listings
- `52` seeded locations
- `150` seeded listing-image rows
- existing status distribution retained
- existing freshness distribution retained
- no new leads or audits created by seeding

Known limitation:

- A few approved hospitality assets are retained in the manifest for future-compatible demos but are not used by the current seed because the existing product scope has no hospitality/accommodation listing template.
- Image reuse is unavoidable with `50` listings, `150` gallery rows, and `26` approved assets. Galleries do not duplicate the same image within a listing, but some compatible images are reused across multiple seeded listings.

## Runtime Presentation

- Public cards and listing-detail galleries now render JPEG property imagery from `ListingImage` rows first.
- The existing image fallback behavior remains in place for missing images.
- SVG fallback rendering is marked `unoptimized` for Next Image so `/property-placeholder.svg` remains usable without weakening JPEG optimization.
- Listing detail pages include visible synthetic-demo disclosure text: `Preview listings and images are synthetic demonstration content.`

## Validation Summary

Core checks run during the pass:

- `npm run verify:vhembe-locations`
- `npm run verify:listing-images`
- `npm run prisma:migrate:deploy`
- `npm run prisma:seed`
- `npx prisma migrate status`
- `npm run build`
- local runtime smoke against homepage, browse routes, representative listing-detail pages, protected admin/agent redirects, and fallback assets
- Playwright responsive screenshot smoke at `360x740`, `430x932`, `768x1024`, and `1440x900`

Known non-blocking warning:

- Next.js reports the existing middleware file-convention deprecation during build.

## Boundaries Preserved

- No backend scope change.
- No database migration added.
- No hosted database, Vercel, deployment, merge, or push work.
- No billing/payment changes.
- No enquiry-forwarding model change.
- No legal/compliance posture change.
- No product-scope expansion beyond synthetic demo imagery.
- No broad information-architecture rewrite.

## QA Focus

QA should prioritize:

- public homepage/browse/detail image rendering
- missing-image fallback behavior
- mobile gallery layout and sticky enquiry actions
- listing-card scanability with real JPEG ratios
- synthetic disclosure visibility on listing detail
- Vuwani/Collins Chabane and Mutale-not-municipality invariants
- seed determinism and `ListingImage` ordering

## Follow-up Rebalance Correction

Date: 2026-07-05
Commit intent: `fix: rebalance vhembe listing image assignments`

The UI/UX review found avoidable primary-image repetition, weak warehouse/gallery coherence, and title-based alt text on runtime property imagery. The follow-up correction keeps the same 26 approved JPEG assets, 50 seeded listings, and 150 `ListingImage` rows.

Addressed findings:

- Commercial browse primaries now use deterministic primary pools separately from secondary gallery pools.
- The first visible commercial for-sale results avoid repeated primaries.
- The first visible commercial to-rent results avoid repeated primaries; the full page still has a documented constraint because only two industrial assets are suitable warehouse primaries.
- The initial Vuwani for-sale result set avoids repeated primaries while Vuwani remains under Collins Chabane.
- `vhembe-commercial-05.jpg` is now treated as office/commercial-block imagery and is not used as a warehouse primary.
- Warehouse galleries lead with `vhembe-industrial-01.jpg` or `vhembe-industrial-02.jpg`; `vhembe-commercial-05.jpg` is allowed only as a secondary warehouse-compatible commercial-block asset.
- Townhouse and flat galleries prefer townhouse/complex assets, with compact residential images used as supporting rental imagery.
- Garden-cottage galleries use compact residential/garden-home imagery.
- Vacant-land galleries avoid completed-building-dominant assets.
- Farm/smallholding galleries use agricultural/smallholding land assets and avoid unrelated commercial buildings.

Reuse summary:

| Asset                       | Before total assignments | After total assignments | Note                                                                                                                   |
| --------------------------- | -----------------------: | ----------------------: | ---------------------------------------------------------------------------------------------------------------------- |
| `vhembe-commercial-05.jpg`  |                       14 |                      10 | Still above 8 because office and warehouse-secondary pools are small.                                                  |
| `vhembe-residential-02.jpg` |                       11 |                       8 | Reduced by separating townhouse/rental pools.                                                                          |
| `vhembe-commercial-01.jpg`  |                       10 |                      10 | Commercial storefront/office pool constraint.                                                                          |
| `vhembe-commercial-04.jpg`  |                       10 |                       9 | Commercial storefront/office pool constraint.                                                                          |
| `vhembe-land-03.jpg`        |                       10 |                       5 | Reduced by separating vacant-land and farm gallery use.                                                                |
| `vhembe-residential-05.jpg` |                       10 |                       1 | Reduced by avoiding large detached-house imagery in rental galleries.                                                  |
| `vhembe-land-01.jpg`        |                        5 |                      10 | Increased as a plausible open-land/smallholding secondary, replacing drier land reuse.                                 |
| `vhembe-industrial-01.jpg`  |                        4 |                       9 | Increased because it is the only flexible non-storefront commercial/warehouse asset besides the two industrial images. |

Primary-image uniqueness rules:

- Primary image assignment is selected before secondary gallery selection.
- Initial visible commercial and Vuwani result sets must have unique primaries.
- Adjacent listings in checked result sets must not repeat a primary image.
- Where a category pool is smaller than a full result page, the verifier checks the first visible slice and reports remaining reuse constraints instead of hiding them with unrelated imagery.

Alt-text strategy:

- Manifest alt text now describes visible content directly and no longer repeats the old `Synthetic demonstration image of...` prefix.
- Synthetic status remains represented by `synthetic: true`, source documentation, and the visible listing-detail disclosure.
- Runtime cards, homepage featured listings, browse cards, listing-detail galleries, admin review previews, and practitioner image previews resolve manifest visual alt text when an image path is in the approved manifest.
- Non-manifest images use concise listing/photo fallbacks and do not expose raw filenames.

Verifier additions:

- Manifest alt descriptions must be non-empty, non-filename, and not use the old repeated synthetic prefix.
- Listing image paths must resolve through the manifest.
- `vhembe-commercial-05.jpg` must not be a warehouse primary.
- Warehouse primaries must use industrial imagery.
- Commercial and Vuwani first visible result sets must have unique primaries.
- Checked result sets must avoid adjacent primary repeats.
- Galleries must keep three distinct paths.
- Rejected assets remain excluded.
- `50` listings, `150` listing-image rows, `52` locations, zero orphan images, Vuwani/Collins Chabane, Mutale absence, Makonde deferral, and zero pre-browser leads/audits are asserted.
- The verifier prints highest total reuse, highest primary reuse, assets above eight assignments, and result sets containing repeated primaries.

Sequential validation requirement:

- Run local database and browser-dependent checks sequentially against the shared `.next` output and local PostgreSQL database.
- Do not run build/browser verifiers concurrently.

Remaining asset-pool limitations:

- Commercial/office/retail reuse remains constrained by only three true commercial storefront/office assets.
- Warehouse primary uniqueness across a full six-card commercial-rental page is mathematically constrained by only two industrial primary assets.
- Hospitality assets remain approved but unused because the current seed still has no hospitality/accommodation listing type.

## Public Search Control Accessibility Correction

Date: 2026-07-05
Commit intent: `fix: label property search controls`

The QA accessibility review found that the public property search controls for minimum price, maximum price, and result sorting relied on placeholders or surrounding context instead of direct programmatic labels.

Correction:

- Minimum price controls now expose the accessible name `Minimum price`.
- Maximum price controls now expose the accessible name `Maximum price`.
- Result sorting selects now expose the accessible name `Sort results`.
- Price labels preserve the existing visible `Price range (ZAR)` grouping and use the existing `sr-only` utility where visible duplicate text would clutter the layout.
- Mobile and desktop filter forms use distinct ID prefixes so the coexisting DOM variants do not create duplicate IDs.
- Query parameters, filter defaults, sort values, town locks, and route-specific browse semantics remain unchanged.

Focused regression coverage:

- Added `npm run verify:search-control-labels`.
- The verifier checks `/for-sale`, `/to-rent`, `/commercial/for-sale`, and `/for-sale/limpopo/vhembe/thulamela/thohoyandou`.
- Viewports checked: `360x740`, `430x932`, `768x1024`, and `1440x900`.
- The verifier asserts no duplicate IDs, no missing labels on affected controls, exact accessible names after hydration, keyboard focus on sort, price filter URL behavior, sort URL preservation, reset behavior, and no horizontal overflow.

## Preview-Safe Synthetic Refresh Path

Date: 2026-07-07
Commit intent: `feat: add preview-safe synthetic refresh path`

This pass adds a bounded refresh path for hosted Preview-style Prisma PostgreSQL databases without running destructive table resets. Hosted Preview, Vercel, and the remote database were not accessed or mutated during this implementation pass.

Ownership boundary:

- Synthetic agents are owned only when their email matches the deterministic reserved seed set under `@synthetic.vprop.test`.
- Synthetic locations are owned only when their canonical tuple matches the deterministic seed snapshot derived from the existing Vhembe hierarchy and listing-backed locality selection.
- Synthetic listings are owned only when their deterministic demo address, expected synthetic agent, and expected synthetic location tuple all match the accepted seed snapshot.
- Synthetic developments are owned only when their deterministic seeded names match exactly.
- Unknown rows, manual rows, preserved AuditLog evidence, non-synthetic agents, non-synthetic AgentUsers, leads, sessions, payments, and subscriptions remain outside the refresh ownership boundary.
- If any row carries a synthetic-looking marker but does not match the deterministic ownership rules exactly, the preview refresh aborts instead of guessing.

Operational split:

- `npm run prisma:seed` remains the destructive local reset path for authorised local PostgreSQL use only.
- The destructive local reset clears synthetic `AuditLog` rows as part of restoring the complete accepted local deterministic baseline.
- The destructive seed now refuses production-classified environments and non-local database hosts unless `ALLOW_NON_LOCAL_DESTRUCTIVE_SEED=ALLOW_NON_LOCAL_DESTRUCTIVE_SEED` is set explicitly for an exceptional authorised reset.
- `npm run prisma:preview-refresh:dry-run` is the default inspection path and performs no writes.
- `npm run prisma:preview-refresh:apply` requires both `--apply` through the script and `PRISMA_PREVIEW_REFRESH_CONFIRM=REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA`.
- Preview refresh rejects `VERCEL_ENV=production` and other explicit production-classified environment markers.
- Preview refresh verifies that the hierarchy schema and `LocationAlias` table exist before applying.
- The preview refresh apply transaction now uses a repo-encoded bounded interactive transaction config instead of relying on Prisma's shorter default timeout.

Refresh behaviour:

- Synthetic agents are created or updated only within the reserved deterministic set.
- Synthetic listings refresh their scalar fields and replace legacy listing-image rows only for owned synthetic listings.
- Listing ownership requires the deterministic demo address, deterministic title, expected synthetic agent, and expected canonical location tuple before a row may be refreshed.
- A deterministic synthetic listing linked to the wrong location tuple is treated as unsafe and causes an abort instead of a repair update.
- Unknown/manual listings, unknown/manual locations, non-synthetic agents, AgentUsers, AuditLog rows, leads, payment events, subscriptions, and sessions are preserved untouched.
- The inspection command reports synthetic versus preserved listing and agent counts, canonical location count, listing-image prefix distribution, listings without images, orphan counts, AuditLog count, and whether the database is safe for preview refresh.

Transaction timeout configuration:

- `PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS` is the only supported override and applies only to the preview refresh apply transaction.
- Default transaction timeout: `180000` milliseconds.
- Default transaction `maxWait`: `30000` milliseconds.
- Accepted timeout override range: integer milliseconds from `15000` through `300000`.
- Malformed, decimal, non-integer, zero, negative, below-minimum, above-maximum, and otherwise invalid values abort the command before any refresh work begins.
- Invalid timeout values do not silently fall back to defaults.
- Dry-run and apply output now report the effective timeout, effective `maxWait`, and whether the timeout came from the default or the env override, without printing any database secrets.

Runbook and validation:

- Hosted lesson learned:

- The first hosted preview-refresh apply attempt timed out with Prisma `P2028` while using Prisma's older interactive transaction default window.
- No partial hosted change was accepted from that timed-out attempt.
- The hosted refresh then succeeded after rerunning with a longer bounded timeout.
- This is why the repository now owns the preview-refresh timeout configuration instead of leaving that window to an external default.

- Timeout override boundary:

- Use a timeout override only for an explicitly authorised Preview refresh.
- A timeout override is justified only after a safe dry-run, a current logical backup, verified restore or rollback confidence, Product Owner approval, and DevOps execution ownership are all in place.
- Routine local operations should use the repository default timeout.
- Use only the committed repository command and the documented `PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS` variable.
- Do not introduce ad hoc wrappers, monkeypatches, shell aliases, or temporary scripts for normal preview-refresh operations.
- If an operator believes a value outside the accepted range is required, stop and take that through a reviewed repository code change instead of an operational bypass.

- Hosted rerun boundary:

- Do not rerun hosted preview refresh merely to test timeout behavior.
- The hosted refresh is already complete.
- The final hosted dry-run should be a no-op/idempotent confirmation only.
- Timeout experimentation belongs on confirmed local PostgreSQL only.
- A hosted apply may run again only for a genuine approved refresh need, not for timeout probing.

- Approval boundary before any hosted apply:

- Current logical backup captured.
- Backup checksum verified.
- Rollback path accepted.
- Safe dry-run reviewed.
- Product Owner approval recorded.
- DevOps execution ownership confirmed.
- Preview versus Production isolation confirmed.
- Exact apply confirmation token prepared as `PRISMA_PREVIEW_REFRESH_CONFIRM=REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA`.

- Operational sequence:

- Verify the target environment and stop immediately if it is not the intended isolated Preview target.
- Verify the current logical backup, its checksum, and the accepted rollback path.
- Apply hierarchy migration `20260701110000_vhembe_location_hierarchy` before any preview refresh attempt.
- Confirm migrations are already at the expected repository state before refresh work.
- `npm run prisma:preview-refresh:dry-run` must be executed and reviewed before any apply attempt.
- Review ownership checks and planned synthetic-versus-preserved counts before any apply.
- Set a bounded timeout override only when the justification and approvals above are fully satisfied.
- Run the committed apply command only with the exact confirmation token.
- Inspect the result and validate the expected post-refresh counts and safety verdict.
- Run a final no-op dry-run to confirm idempotent completion.
- Retain non-sensitive operational evidence only.
- Stop without deployment, push, or environment promotion unless separately authorised.

- Required repository commands:

- Added `npm run prisma:preview-refresh:dry-run`.
- Added `npm run prisma:preview-refresh:apply`.
- Added `npm run prisma:preview-refresh:inspect`.
- Added `npm run test:preview-refresh`.
- Apply requires the exact confirmation value `PRISMA_PREVIEW_REFRESH_CONFIRM=REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA`.
- Preserved manual and unknown rows must not be deleted.
- Abort conditions include missing hierarchy schema, missing `LocationAlias`, synthetic-domain identity mismatches, deterministic listing location mismatches, canonical location tuple collisions, and referenced `SubscriptionPlan` conflicts.
- Expected synthetic baseline after a successful refresh remains `52` canonical locations, `50` synthetic listings, and `150` synthetic listing-image rows.
- Post-refresh inspection must confirm the synthetic/preserved listing and agent counts, image path-prefix distribution, listings without images, orphan counts, `AuditLog` count, and preview-refresh safety verdict.
- Post-refresh validation should include the existing Vhembe location, listing-image, search-control-label, lead-enquiry, and admin-leads verifiers on the isolated target environment.
- Rollback boundary: restore only to an approved isolated database from a separately captured logical backup; do not assume provider-native snapshots or point-in-time recovery are available.
- Hosted execution requires separate Product Owner and DevOps approval.
- This corrective local pass does not authorise hosted execution.
- Operational noise note:

- Confirmation and configuration failures may currently include stack traces in command output.
- Operators must follow the first clear validation error instead of treating the stack trace as additional authority.
- Stack traces are not permission to bypass any safeguard, approval gate, confirmation token, or environment check.
- Cleaner CLI error presentation is a later non-blocking improvement, not an excuse to weaken the current guardrails.

- Local validation confirmed a fresh deterministic PostgreSQL seed produces a no-op preview-refresh dry run and a no-op apply when the confirmation variable is present.
- Automated local tests now cover timeout config validation, dry-run non-mutation, apply confirmation gating, repeated apply idempotency, and a local transaction that completes beyond Prisma's legacy five-second interactive timeout using the preview refresh timeout settings.
- Local inspection after validation reported `50` synthetic listings, `52` canonical locations, `150` listing images, zero listings without images, zero orphaned listing images, zero orphaned listing-location relationships, zero leads, and zero AuditLog rows on the clean reset baseline.
- The existing middleware deprecation warning remains non-blocking during build.
