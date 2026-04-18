# Listing Freshness And Trust Cue Beta Slice

## Intent

This slice adds the smallest workable freshness and trust cue for live listings in the controlled private beta without changing browsing IA, area hierarchy, submission/review fundamentals, or lead handling.

## Scope

- Public freshness/trust proof on listing detail pages.
- Minimal internal operator visibility for live listings that have aged past the beta freshness window.
- Reuse existing listing metadata and edit flows before introducing new schema.

## Freshness Rule

- A live listing is treated as stale when it is older than 14 days since its last publish, update, or reconfirmation event.
- For this beta slice, `lastConfirmedAt` is derived as the later of `publishedAt` and `updatedAt`.
- No new database field is introduced in this slice.

## Implementation Shape

- Add `lib/listing-freshness.ts` to centralize:
  - the 14-day threshold
  - `lastConfirmedAt` derivation from existing timestamps
  - fresh vs stale status text for UI use
- Update `app/listing/[id]/page.tsx` to show:
  - live status
  - fresh vs needs-refresh cue
  - last confirmed date
- Update `app/admin/(protected)/listings/page.tsx` to show:
  - last confirmed date for live listings
  - stale vs fresh operator badge
  - a short note explaining that operators can use the existing Edit path after manual verification

## Operational Notes

- This slice does not add a new reconfirmation workflow.
- It makes the rule operationally usable through existing admin tooling by surfacing which live listings are outside the 14-day window.
- Reconfirmation remains aligned to current fundamentals by reusing existing listing maintenance through the admin edit surface after verification.
- Agent portal behavior remains unchanged in this slice, including the current read-only treatment of active listings.

## Beta Evidence Supported

- `% of active listings refreshed or reconfirmed within 14 days`
  - Derivable from active live listings whose `lastConfirmedAt` falls within the 14-day window.
- `% of live listings showing freshness/trust proof`
  - Directly observable because the listing detail page now renders the cue.
- `listing-detail-to-enquiry conversion rate`
  - Better attributable because the trust cue is shown on the required public listing detail surface next to the enquiry path.
- `% of active listings receiving at least one enquiry`
  - Unchanged capture path; public freshness proof reduces ambiguity around whether the listing looked current at the time of enquiry.
- `repeat update/reconfirmation activity from invited agents`
  - Partially supported through the shared `updatedAt` evidence model, but a dedicated agent-side reconfirmation action is intentionally out of scope for this minimal slice.

## Out Of Scope

- New schema fields for manual reconfirmation.
- Agent-side editing or reconfirmation changes for active listings.
- Workflow redesign in review, publishing, browse navigation, or lead handling.
