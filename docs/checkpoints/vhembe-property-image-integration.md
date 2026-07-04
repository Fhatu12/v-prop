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
