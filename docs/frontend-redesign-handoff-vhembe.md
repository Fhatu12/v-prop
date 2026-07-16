# v-prop Front-End Redesign Handoff

Date: 2026-06-29
Owner: Senior UI/UX Designer
Scope: Front-end redesign direction only. No IA rewrite, no product-scope change, no legal/compliance reopen.

Live references reviewed:
- Property24: https://www.property24.com/
- Private Property: https://www.privateproperty.co.za/
- Pam Golding: https://www.pamgolding.co.za/
- Rawson: https://www.rawson.co.za/

Current repo surfaces reviewed:
- `app/page.tsx`
- `components/search-form.tsx`
- `components/listing-card.tsx`
- `components/listing-results-page.tsx`
- `app/listing/[id]/page.tsx`
- `components/lead-enquiry-form.tsx`
- `components/listing-gallery.tsx`
- `docs/technical-spec-listing-freshness-trust-beta.md`

## 1. Problem Framing

v-prop already has the correct product boundary: a Limpopo/Vhembe-only property portal with enquiry forwarding, freshness cues, and portal-not-agent compliance language. The current UI issue is not product definition. It is presentation.

Today the experience feels functionally correct but visually generic:
- the homepage hero is broad but not strongly search-led
- browse and listing pages feel form-heavy and card-dense
- trust cues exist, but they are visually secondary instead of confidence-building
- enquiry is available, but the conversion path does not yet feel deliberately designed
- the overall tone is cleaner than some portals, but not yet distinct enough to feel premium, local, and calm

The redesign should therefore be a bounded visual and layout upgrade, not a structural reinvention.

## 2. User Goal

Help a Vhembe-area buyer or renter quickly answer three questions:
- Is this property in the right local area for me?
- Does this listing feel current and trustworthy?
- Can I contact the relevant practitioner quickly on mobile without friction?

Secondary user needs:
- browse by familiar place names, not national real-estate taxonomy
- compare listings without dense visual fatigue
- understand portal role clearly without losing trust

## 3. Business Goal

- Increase search-to-listing and listing-to-enquiry conversion
- Strengthen trust through freshness, locality, and cleaner presentation
- Make v-prop feel more premium than its current baseline without implying luxury brokerage positioning
- Preserve current compliance posture and enquiry flow while making them easier to use

## 4. Concise Mood Board Summary

Target mood:
- Calm
- Local
- Sunlit
- Trustworthy
- Editorial, not flashy
- Practical, not portal-busy

Borrowed direction:
- Property24: search-first start and area-led browsing
- Private Property: clear buy/rent split and practical utilities
- Pam Golding: whitespace, restrained typography, image-led confidence
- Rawson: obvious enquiry affordances and listing-card action clarity

Do not imitate:
- Property24's portal sprawl
- Private Property's utility overload
- Pam Golding's aspirational luxury bias
- Rawson's promotional clutter and stacked calls to action

Recommended visual character for v-prop:
- warm off-white backgrounds instead of cold portal grey
- earthy greens and deep ink/navy for trust
- clay/sand accent tones tied to Limpopo landscape
- large image areas with restrained chrome
- generous spacing and quiet section transitions

## 5. Recommended Flow

Homepage:
1. User lands on a location-led hero with immediate buy/rent toggle and lightweight search.
2. User chooses a route: buy or rent.
3. User either searches directly or taps into Vhembe area discovery.
4. User scans a small, high-quality featured listing rail.
5. User sees freshness/trust proof before first listing click.

Browse/search:
1. User lands on filtered results with clear page title and scoped context.
2. User refines with a small set of high-value filters.
3. User compares calm, spacious listing cards.
4. User opens a listing from either card tap or primary action.

Listing detail:
1. Hero gallery establishes quality.
2. Price, title, location, and key facts are visible above the fold.
3. Trust/freshness block and enquiry panel stay near the top of the decision path.
4. Description, details, and location support evaluation.
5. User enquires without leaving the page or decoding too many options.

## 6. Homepage Wireframe Direction

Order:
1. Slim top nav
2. Search-first hero
3. Buy/rent task split
4. Vhembe area discovery
5. Featured listings
6. Trust/freshness strip
7. Short portal/how-it-works reassurance
8. Compact footer

Hero direction:
- Replace broad marketing-first framing with a search-led hero card over local landscape photography.
- Keep a local identity line such as `Property portal for Limpopo / Vhembe`.
- Headline should be shorter and calmer, for example: `Find property across Vhembe, without the national portal noise.`
- Search box should prioritize:
  - buy/rent toggle
  - town selector
  - keyword
  - primary CTA
- Advanced filters should not appear in the hero by default.

Buy/rent section:
- Use two clear cards directly under hero search.
- Each card explains the route in one line and links into results.
- This borrows the clarity of Private Property without introducing service sprawl.

Area discovery:
- Promote municipality and town discovery as the main secondary browse path.
- Present a limited set of local places first, not a giant directory.
- Use chips or compact image tiles for Makhado, Thulamela, Collins Chabane, Thohoyandou, Louis Trichardt, Musina, Malamulele.
- Include counts, but keep them visually quiet.

Featured listings:
- Limit to 3 on mobile, 4 on tablet, 6 on desktop.
- Prefer one horizontal carousel on mobile and a grid on desktop.
- Avoid stacking too many badges.

Trust strip:
- Add a compact row such as:
  - `Limpopo / Vhembe only`
  - `Freshness checked`
  - `Enquiries forwarded to the relevant practitioner`
- This should sit above the footer and below featured content.

## 7. Search / Browse Section Direction

Core direction:
- Keep search filters, but reduce visible complexity.
- The current left-rail form is functional; redesign it into a lighter filter panel with stronger hierarchy and fewer always-open controls.

Recommended browse layout:
- Page header with route title, scoped location context, result count, sort, and optional map trigger later if ever needed
- Filter drawer on mobile
- Narrow filter rail on desktop
- Spacious one-column cards on mobile
- Two-column cards on tablet/desktop only if card density remains breathable

Filter priority:
- Town
- Sub-area when relevant
- Price range
- Bedrooms
- Property type
- Keyword

Filters to visually de-emphasize:
- raw numeric entry fields when a select or segmented control would reduce effort
- any future optional filters that make the homepage or browse pages feel portal-heavy

What to borrow:
- Property24: strong search framing
- Private Property: clear result context and practical sorting

What to avoid:
- long advanced-filter stacks
- map-first layouts
- dozens of pills or badges competing with listings

## 8. Listing-Card Anatomy

Target anatomy:
1. Large lead image, 4:3 or slightly wider
2. Small top-left status badge: `For Sale` or `To Rent`
3. Optional secondary badge only when meaningful: `New`, `Recently updated`, or `Featured`
4. Price
5. Short title
6. Local area line: town first, area second
7. Key facts row: beds, baths, parking, property type
8. Trust utility row: listing reference and freshness cue
9. Single clear action: `View details`

Direction:
- Remove excess chip density.
- Avoid showing too many badge types at once.
- Keep the image visually dominant.
- Use the same CTA placement on every card.
- If freshness is shown on card, show it as a small quiet text row, not a loud badge.

Recommended card states:
- default
- hover
- keyboard focus
- featured
- stale-but-live

Freshness cue on card:
- Place below facts or in footer row.
- Example pattern:
  - green dot + `Updated recently`
  - amber dot + `Needs reconfirmation`

## 9. Listing-Detail Anatomy

Above the fold:
1. Gallery
2. Status badge
3. Price
4. Title
5. Location summary
6. Core facts row
7. Enquiry panel visible in the right column on desktop, early in flow on mobile

Main content order:
1. Overview
2. Property details
3. Location
4. Portal trust note if needed in supporting position

Right column / sticky side:
1. Trust and freshness card
2. Listing contact summary
3. Enquiry form

Detail page direction:
- Keep the existing data architecture.
- Upgrade layout rhythm and proximity.
- Make the top of the page feel more editorial and less like stacked utility boxes.
- The enquiry area should feel like one intentional panel, not several separate modules.

Content behavior:
- Keep all current portal-role language, but move repetitive notices into one compact trust area plus one short form intro.
- Retain listing reference near the enquiry panel.
- Keep map access secondary.

## 10. Enquiry-Panel Direction

Intent:
- Keep enquiry as the primary conversion action without implying brokerage or transaction handling.

Panel structure:
1. Short heading: `Enquire about this property`
2. One-sentence explainer: v-prop forwards the enquiry to the relevant listing practitioner or responsible contact
3. Agent/contact summary when available
4. Primary actions in this order:
  - Send enquiry
  - Call
  - Email
5. Form with low-friction fields
6. Privacy/compliance note in small text

Design notes:
- On desktop, combine trust status and enquiry affordance into one visually related stack.
- On mobile, show a sticky bottom action bar with `Enquire` and `Call` when phone exists.
- Avoid three equal CTAs competing above the fold. One primary, others secondary.
- Keep success and error states calm and obvious.

## 11. Trust / Freshness Cue Placement Guidance

Homepage:
- Use one slim trust strip below featured listings or directly below area discovery.

Browse:
- Optional quiet cue in results header such as `Live listings in Limpopo / Vhembe`.
- On cards, use a lightweight freshness text row only when helpful.

Listing detail:
- Keep freshness as a dedicated block near enquiry.
- Include:
  - live status
  - freshness label
  - last confirmed date
  - short portal-only notice

Placement principle:
- Trust cues should support action, not interrupt it.
- Best placement is near first decision moments: before card click, beside enquiry, and near listing facts.

## 12. Visual System Direction

Tone:
- Cleaner and calmer than Property24 and Private Property
- More premium than current baseline
- Less formal-luxury than Pam Golding
- More polished than Rawson

Color direction:
- Background: warm off-white
- Surface: soft white
- Primary text: deep ink
- Brand/trust color: dark green or muted forest
- Accent: restrained sand or terracotta for highlights only
- Success/freshness: muted green
- Warning/stale: muted amber

Typography:
- Keep the current serif/sans split if desired, but reduce contrast in personality.
- Serif should feel grounded and editorial, not ornate.
- Sans should do the hard-working UI.
- Headings should be fewer, larger, and calmer.

Spacing:
- Increase vertical spacing between sections.
- Reduce stacked border-box feeling.
- Let imagery and whitespace do more work than repeated background fills.

Imagery:
- Favor real, bright, local property photography.
- Use local landscape imagery sparingly and only where it anchors place.
- Avoid generic cityscape or luxury-resort cues.

Icons and chrome:
- Use icons only where they reduce scanning effort.
- Prefer text labels over decorative icon overload.

## 13. Interaction Notes

- Hero search should submit with one primary CTA and preserve clean URLs.
- Buy/rent toggle should switch context clearly before deeper filters appear.
- Filter drawer on mobile should open full height and show active filter count.
- Sticky enquiry action on mobile should never obscure important legal text or form fields.
- Listing gallery should keep swipe-friendly behavior and larger tap targets.
- Sort and filter actions should remain stable across navigation.
- Focus states must remain obvious on image cards, buttons, form fields, and drawer controls.

## 14. Responsive And Accessibility Notes

Mobile:
- Design from 360px upward.
- Keep hero search compact and thumb-friendly.
- Move filters into a drawer or sheet.
- Keep listing cards single-column.
- Add sticky bottom enquiry action on listing detail.

Tablet:
- Allow two-column listing grid only if cards maintain strong image size and readable meta.
- Keep detail page as stacked content unless width comfortably supports a side panel.

Desktop:
- Use a contained layout, not over-wide portal sprawl.
- Keep browse filters narrow and results visually dominant.
- Use sticky enquiry side panel on detail pages.

Accessibility:
- Minimum 44px tap targets for primary controls
- Strong color contrast for trust badges and buttons
- Do not rely on color alone for freshness state
- Ensure filter drawer is keyboard accessible and trap-managed
- Preserve semantic headings and form labels
- Ensure gallery controls have descriptive labels
- Keep body copy at readable sizes and avoid pale low-contrast metadata

## 15. What Should Change

- Search should become the homepage anchor
- Buy/rent split should become more explicit and visually first-order
- Area discovery should feel curated and local, not directory-heavy
- Listing cards should become roomier, simpler, and more image-led
- Listing detail should prioritize trust and enquiry earlier
- Freshness cues should become more legible and intentionally placed
- Footer should be shortened and de-cluttered
- Overall palette and spacing should feel calmer and more premium

## 16. What Should Not Change

- Limpopo/Vhembe-only positioning
- Portal-only posture
- Current enquiry intent and forwarding behavior
- Current legal/compliance posture
- Freshness/trust rule itself
- Existing browse IA and page family structure
- Existing core field set unless a UI simplification can reuse the same data

## 17. Developer Handoff Notes

Keep this pass modular and minimal-diff friendly. Implement as layout and component refinement on top of existing routes and data contracts.

Suggested component-by-component touchpoints:
- `app/page.tsx`
  - re-order homepage sections
  - compress hero copy
  - make search card the primary visual object
  - reduce browse-by-goal card noise
- `components/search-form.tsx`
  - turn route select into a visible buy/rent segmented control
  - keep advanced fields available but less visually dominant
  - prepare a compact mode for homepage and a fuller mode for results
- `components/listing-results-page.tsx`
  - redesign results header
  - convert filters to desktop rail plus mobile drawer
  - reduce card density and improve spacing rhythm
- `components/listing-card.tsx`
  - simplify chip stack
  - add optional freshness row
  - standardize CTA hierarchy
- `app/listing/[id]/page.tsx`
  - reorganize the above-the-fold structure
  - unify trust, contact, and enquiry into a more intentional right-column flow
  - reduce repetitive compliance text blocks
- `components/lead-enquiry-form.tsx`
  - support panel styling that fits a premium but practical conversion module
- `components/listing-gallery.tsx`
  - preserve current interaction model
  - improve thumb rail spacing and mobile gesture feel
- `components/site-footer.tsx`
  - reduce link count and visual weight

Implementation principles:
- no data-model changes required for this pass
- no route changes required for this pass
- no change to legal copy meaning
- no change to lead submission API contract
- prefer new style variants over rewriting component logic

Recommended new reusable UI variants:
- `SearchForm` variants: `hero`, `browse`
- `ListingCard` variants: `featured`, `results`
- `TrustBadge` component for freshness/live states
- `EnquiryPanel` wrapper that composes existing contact and form content

## 18. Suggested Next Implementation Step

Create a front-end-only first pass focused on the highest-leverage surfaces in this order:

1. Homepage hero + search module + buy/rent split
2. Listing-card redesign
3. Browse results header and mobile filter drawer
4. Listing-detail side panel and trust/enquiry regrouping

This order delivers the clearest visible improvement without reopening scope, data, or compliance decisions.
