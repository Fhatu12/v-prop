# Portal Launch Boundary Hardening Beta Slice

## Intent

This slice adds the smallest enforceable repo change needed to support the approved portal-model launch path while the product remains in controlled private beta.

## Scope

- Keep public marketplace surfaces on the portal and enquiry-forwarding side.
- Exclude seeded/demo listing stock from public live inventory.
- Require an explicit verified-practitioner signal before listings can surface publicly.
- Reuse current admin listing and review flows instead of redesigning workflow.

## Why A Small Schema Change Is Required

- The existing `Agent` model had no field that could distinguish:
  - synthetic/demo seed agents
  - private-beta but not launch-cleared accounts
  - verified practitioners approved for limited live portal beta
- Existing listing status and publish fields were therefore insufficient because `ACTIVE` plus `publishedAt` alone could not express launch eligibility.
- The smallest safe addition for this slice is `Agent.ppraVerifiedAt`.

## Implementation Shape

- Add nullable `Agent.ppraVerifiedAt`.
- Treat a listing as public-live only when all of the following are true:
  - `Listing.status === ACTIVE`
  - `Listing.publishedAt` is present
  - `Listing.agent.ppraVerifiedAt` is present
- Centralize that rule in shared listing helpers and reuse it across:
  - listing results
  - listing detail pages
  - featured/home queries
  - area-directory counts
  - sitemap generation
  - practitioner directory visibility
- Reuse the existing admin listing edit form to mark a practitioner as launch-verified.
- Block review approval from publishing a listing when the linked practitioner has not been marked verified.

## Public Boundary Copy

- Public terms, disclaimer, footer, contact, home, and listing-detail copy should state that v-property:
  - operates as a portal and enquiry-forwarding service only
  - does not negotiate on behalf of users
  - does not provide legal or financial advice
  - does not receive deposits, rent, trust money, or other transaction funds
- Public legal/information routes for this slice are:
  - `/contact`
  - `/how-it-works`
  - `/privacy`
  - `/terms`
  - `/legal`
- Home hero copy is hardened to the current portal-only beta posture:
  - `Browse local property listings in Limpopo/Vhembe`
  - `v-property helps users discover listings and forward enquiries to the relevant listing practitioner or responsible contact.`
- Listing detail wording should use `Send an enquiry` and state that enquiries are forwarded to the relevant listing practitioner or responsible contact.
- Footer should expose the legal/info route set, operator contact details, and the current portal-only disclaimer.

## Seeded Inventory Handling

- Synthetic seeded agents remain non-public by default because `ppraVerifiedAt` is unset.
- As a result, seeded/demo listings can still exist for local QA, admin review, and workflow verification without appearing in public live stock.
- No seed-content rewrite is required for this slice.

## Out Of Scope

- Section 4 exemption work itself.
- Broader compliance process design.
- Workflow redesign in submissions, browsing IA, lead handling, or review states.
- Payment, negotiation, or mandate features.
- README updates.
- Changes to `components/lead-enquiry-form.tsx`.
