# Vhembe Demarcation Coverage Audit

Date: 2026-06-30

Scope: audit and recommendations only. No Prisma schema, migration, seed, hosted PostgreSQL, Vercel, listing, enquiry, billing, legal, compliance, or deployment changes were made.

## Objective

Revisit the geographic-demarcation source used by v-property before any location data changes. The current product boundary remains Limpopo Province, Vhembe District only, with portal-only posture.

## Accepted Product Owner Decisions For Phase 1

- Canonical hierarchy: Province -> District municipality -> Local municipality -> Market region/node -> Locality -> Locality type -> Aliases.
- Statutory levels are province, district municipality, and local municipality.
- Product-defined levels are market region and market node, and must not be presented as statutory boundaries.
- All four Vhembe local municipalities are mandatory: Musina, Makhado, Thulamela, Collins Chabane.
- Musina must appear in homepage fallback discovery.
- Vuwani must be canonical under Collins Chabane while preserving previous Makhado/Vuwani route and search compatibility.
- Makonde relocation remains deferred pending stronger source validation.
- Mutale must not be represented as a current municipality; it may appear only as former-area, historical, alias, or product-context wording.
- Municipality display remains `Makhado`; town display remains `Louis Trichardt (Makhado)` with aliases `Louis Trichardt` and `Makhado`.
- Musina remains the municipality/town display name; `Messina` is a search alias.
- Paired nodes must keep separate child localities: Tshilamba and Tshandama; Vhufuli and Tshitereke.
- Admin and practitioner listing forms must use the same canonical location source.

## Phase 1 Implementation Scope

Phase 1 includes high-confidence towns, nodes, major settlements, existing listing-backed records, aliases, and legacy route/search compatibility. It does not attempt a complete village gazetteer.

Phase 1 Makhado:

- Louis Trichardt (Makhado)
- Dzanani
- Vleifontein
- Waterval
- Elim
- Levubu
- Tshakhuma
- existing high-confidence Makhado records already used by listings

Phase 1 Thulamela:

- Thohoyandou
- Sibasa
- Shayandima
- Makwarela
- Tshilamba
- Tshandama
- Makonde as deferred/unresolved only
- Lwamondo
- Tshaulu
- Tshikombani
- Vhufuli
- Tshitereke
- Makuya
- Tshixwadza
- former-Mutale-area historical context where source-backed

Phase 1 Collins Chabane:

- Malamulele
- Vuwani
- Saselamani
- Hlanganani
- Njhakanjhaka
- Tiyani
- existing high-confidence Collins Chabane records already used by listings

Phase 1 Musina:

- Musina
- Nancefield
- Tshipise
- Pontdrift
- Madimbo
- Mopane/Tshipise tourism-node context

Deferred localities:

- Makonde relocation
- Malale
- Domboni
- uncertain or unsourced villages

## Alias And Legacy Compatibility Policy

- Canonical selector options must remain unique; aliases must not create duplicate options.
- Aliases are search and resolution aids, not separate canonical locations.
- Old spellings and historical names remain searchable where Product Owner approved.
- Legacy route resolution must keep existing valid URLs reachable while canonical URLs and sitemap entries prefer canonical slugs.
- Vuwani legacy route compatibility is specifically required for the previous Makhado/Vuwani path.

## Authoritative Sources Reviewed

- Vhembe District Municipality background/history page: confirms Vhembe comprises Makhado, Musina, Thulamela, and Collins Chabane.
- Municipal Demarcation Board material and MDB spatial data search results: confirms municipal boundary authority and the relevant LIM codes: Musina `LIM341`, Thulamela `LIM343`, Makhado `LIM344`, Collins Chabane `LIM345`, Vhembe District `DC34`.
- Makhado Municipality `2025-2026 FINAL IDP REVIEW replace070425.pdf`: confirms four formal towns: Louis Trichardt, Vleifontein, Waterval, and Dzanani, plus more than 200 villages.
- Thulamela Municipality `final IDP Review 2024 25 - 2026 27.pdf`: used as the reachable current IDP review document; confirms settlement/nodal hierarchy and operational regions.
- Collins Chabane Municipality `DRAFT IDP 2025-2026.pdf` and `FINAL IDP 2025-2026.pdf` search result: confirms nodes and public participation clusters.
- Musina Municipality `DRAFT-IDP-2025-2026-LIM341.pdf`: confirms Musina settlement hierarchy, urban/rural settlement pattern, Musina/Nancefield urban unit, Tshipise/Mopane tourism node, Pontdrift, roads to Madimbo and Malale, and Domboni satellite-office reference.
- Stats SA was considered useful for future locality validation, but this pass did not import locality tables or shapefiles.

Source URLs:

- `https://www.vhembe.gov.za/background-history/`
- `https://www.demarcation.org.za/`
- `https://spatialhub-mdb-sa.opendata.arcgis.com/`
- `https://www.makhado.gov.za/?q=idp`
- `https://www.makhado.gov.za/sstaff/pages/sites/makhado/documents/idp/2025-2026%20%20FINAL%20IDP%20REVIEW%20replace070425.pdf`
- `https://www.thulamela.gov.za/pages/idp.php`
- `https://www.thulamela.gov.za/Documents/final%20IDP%20Review%202024%2025%20-%202026%2027.pdf`
- `https://www.collinschabane.gov.za/lim345-admin/documents/DRAFT%20IDP%202025-2026.pdf`
- `https://www.collinschabane.gov.za/lim345-admin/documents/FINAL%20IDP%202025-2026.pdf`
- `https://www.musina.gov.za/official-documents/idp/`
- `https://www.musina.gov.za/documents/DRAFT-IDP-2025-2026-LIM341.pdf`

## Repository Source Inventory

Current sources of geographic truth or geographic behaviour:

| Source | Role | Notes |
| --- | --- | --- |
| `prisma/schema.prisma` | Data model | `Location` stores `province`, `district`, nullable `localMunicipality`, `town`, `area`, nullable `subArea`. No canonical type, alias, statutory code, parent ID, or active flag exists. |
| `prisma/seed.ts` | Current canonical source | Defines seed locations, seed sub-area source arrays, and deterministic listing distribution. This is the only in-repo canonical-ish locality list. |
| `lib/listings.ts` | Runtime directory/search source | Builds town options, municipality directories, area routes, filters, and slug resolution from database `Location` rows with public live listings. |
| `lib/agent-listings.ts` | Agent listing persistence | Agent-created locations include local municipality and sub-area. Values are free text after selecting from listing-backed options. |
| `lib/admin-listings.ts` | Admin listing persistence | Admin-created locations omit `localMunicipality` and `subArea`; only province, district, town, and area are saved. |
| `components/agent/agent-listing-form.tsx` | Agent selectors | Selects municipality, town, and sub-area from listing-backed runtime options. |
| `components/admin/admin-listing-form.tsx` | Admin selectors | Text inputs for province, district, town, and area; no local municipality or sub-area selector. |
| `components/search-form.tsx` | Public search | Town dropdown is derived from listing-backed town options. |
| `components/listing-filter-form.tsx` | Public filters | Town and sub-area filters are listing-backed. No municipality filter is exposed on generic listing pages. |
| `components/listing-results-page.tsx` | Public browse results | Applies location filters and exposes sub-area drilldown when route context exists. |
| `app/areas/**`, `app/for-sale/**`, `app/to-rent/**` | Public browse routes | Area directory and canonical area listing URLs are generated from live `Location` rows. |
| `app/sitemap.ts` | SEO URLs | Generates municipality, town, and sub-area URLs from live `Location` rows. |
| `app/page.tsx` | Homepage fallback and curated discovery | Fallback municipalities omit Musina; fallback town set includes Musina. Runtime data can override this when database is ready. |
| `docs/SELLERS_GUIDE.md` | Product documentation | Describes a municipality to town to sub-area IDP structure. One worked example places Dzanani as a sub-area under Louis Trichardt, which conflicts with Makhado IDP formal-town treatment. |
| `docs/frontend-redesign-handoff-vhembe.md` | Design checkpoint | Recommends area discovery using Makhado, Thulamela, Collins Chabane, Thohoyandou, Louis Trichardt, Musina, and Malamulele. |
| `docs/checkpoints/*.md` | Checkpoints | Confirm Limpopo/Vhembe-only boundary and PostgreSQL preview counts. |
| `scripts/verify-admin-leads.ts` | QA helper | Creates synthetic Thulamela verification location values during admin lead checks. |

Current canonical source: `prisma/seed.ts`, because the UI directory, filters, routes, sitemap, and listing-backed options are all derived from seeded/runtime `Location` rows.

## Current Data Model And Terminology

Current stored hierarchy:

Province -> District -> localMunicipality -> town -> area -> subArea

Current issues:

- `localMunicipality` stores display-facing slugs such as `makhado` and `collins-chabane`, not formal display names or MDB codes.
- `town` is used for formal towns, nodes, villages, and market browse groups.
- `area` is used for suburbs, townships, villages, or repeated locality names.
- `subArea` is used for neighbourhoods, synthetic extensions, villages, and operational placeholders.
- There is no `localityType`, alias table, statutory code, parent-child table, or valid-from/valid-to support.
- Routes and URLs use current stored strings, so renaming a value can break old area URLs unless aliases/redirects are introduced.

Recommended canonical type vocabulary:

- `province`
- `district_municipality`
- `local_municipality`
- `market_region`
- `municipal_node`
- `settlement_cluster`
- `formal_town`
- `township`
- `suburb`
- `village`
- `farm_area`
- `tourism_node`
- `border_node`
- `mining_or_industrial_node`
- `alias`

Do not use `municipality`, `region`, `cluster`, `ward`, `town`, `suburb`, `township`, `village`, `farm`, and `settlement` interchangeably.

## Current Hierarchy Inventory

The seed source creates 12 base location records and then creates listing-backed sub-area `Location` rows only when a synthetic listing uses a sub-area. Counts below are deterministic from `prisma/seed.ts` and do not query hosted data.

| Displayed name | Stored name | Parent | Type currently implied | Aliases | In seed source | In UI filters/directories | Listings use it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Limpopo | `Limpopo` | South Africa | Province | None | Yes | Yes | Yes |
| Vhembe | `Vhembe` | Limpopo | District | `DC34` recommended | Yes | Yes | Yes |
| Makhado | `makhado` | Vhembe | Local municipality | `LIM344`, Makhado Local Municipality | Yes | Yes when live listings exist | 16 listings |
| Thulamela | `thulamela` | Vhembe | Local municipality | `LIM343`, Thulamela Local Municipality | Yes | Yes when live listings exist | 14 listings |
| Musina | `musina` | Vhembe | Local municipality | `LIM341`, Musina Local Municipality | Yes | Yes when live listings exist; omitted from homepage fallback municipality list | 8 listings |
| Collins Chabane | `collins-chabane` | Vhembe | Local municipality | `LIM345`, Collins Chabane Local Municipality | Yes | Yes when live listings exist | 8 listings |
| Thohoyandou | `Thohoyandou` | Thulamela | Town / primary growth point | None captured | Yes | Yes | 10 listings |
| Sibasa | `Sibasa` | Thohoyandou | Area / district growth point | None captured | Yes | Yes | 5 listings |
| Maniini | `Maniini` | Thohoyandou | Area / suburb-township locality | None captured | Yes | Yes | 5 listings |
| Mukula | `Mukula` | Thulamela | Village / former Mutale-area locality | None captured | Yes | Yes | 4 listings |
| Louis Trichardt (Makhado) | `Louis Trichardt (Makhado)` | Makhado | Formal town / alias pair | `Louis Trichardt`, `Makhado` | Yes | Yes | 8 listings |
| Newtown | `Newtown` | Louis Trichardt (Makhado) | Suburb | None captured | Yes | Yes | 4 listings |
| Songozwi | `Songozwi` | Louis Trichardt (Makhado) | Suburb/area | None captured | Yes | Yes | 4 listings |
| Dzanani | `Dzanani` | Makhado | Formal town | `Makhado A` should be considered | Yes | Yes | 4 listings |
| Tshakhuma | `Tshakhuma` | Makhado | Settlement / market node | None captured | Yes | Yes | 4 listings |
| Vuwani | `Vuwani` | Makhado | Stored as town, but likely Collins Chabane node post-2016 | None captured | Yes | Yes | 4 listings |
| Musina | `Musina` | Musina | Formal town / primary node | `Messina` historical spelling should be considered | Yes | Yes | 4 listings |
| Nancefield | `Nancefield` | Musina town | Township / urban unit | Harper/Campbell extensions source-backed in Musina IDP | Yes | Yes | 4 listings |
| Tshipise | `Tshipise` | Musina | Tourism node / settlement | `Tshipise Resort` | Yes | Yes | 4 listings |
| Malamulele | `Malamulele` | Collins Chabane | District node / town | None captured | Yes | Yes | 4 listings |
| Section E | `Section E` | Malamulele | Township section / sub-area | None captured | Yes | Yes | 4 listings |
| Mavambe | `Mavambe` | Collins Chabane | Village | None captured | Yes | Yes | 4 listings |

Listing-backed sub-area records currently used:

| Stored sub-area | Parent | Current status |
| --- | --- | --- |
| Sibasa Zone 1 | Thulamela > Thohoyandou > Sibasa | Synthetic sub-area; listing-backed |
| Maniini Extension 2 | Thulamela > Thohoyandou > Maniini | Synthetic sub-area; listing-backed |
| Industrial Edge | Makhado > Louis Trichardt (Makhado) > Newtown | Synthetic sub-area; listing-backed |
| Songozwi Extension 1 | Makhado > Louis Trichardt (Makhado) > Songozwi | Synthetic sub-area; listing-backed |
| Nancefield East | Musina > Musina > Nancefield | Synthetic/market sub-area; listing-backed |
| Section E Gardens | Collins Chabane > Malamulele > Section E | Synthetic sub-area; listing-backed |
| Dzanani Central | Makhado > Dzanani > Dzanani | Market sub-area; listing-backed |
| Makonde | Makhado > Vuwani > Vuwani | Ambiguous/wrongly nested candidate; Thulamela IDP also lists Makonde as a local service point |
| Mamburu | Makhado > Tshakhuma > Tshakhuma | Seed-only source-backed status not confirmed in this pass |
| Mukula Central | Thulamela > Mukula > Mukula | Synthetic market sub-area; listing-backed |
| Tshipise East | Musina > Tshipise > Tshipise | Synthetic market sub-area; listing-backed |
| Mavambe West | Collins Chabane > Mavambe > Mavambe | Synthetic market sub-area; listing-backed |

Seed-source names that appear in arrays but are not listing-backed rows unless the deterministic seed loop selects them:

- Sibasa Zone 2, Sibasa Zone 3
- Maniini Extension 1, Muledane Edge
- Newtown North, Newtown South
- Songozwi Extension 2, Songozwi Ridge
- Nancefield West, Border Yard
- Section E North, Section E South
- Madombidzha, Sinthumule
- Vuwani Central, Mphaila
- Tshakhuma Central, Miluwani
- Mukula East, Mukula West
- Tshipise Central, Tshipise West
- Mavambe Central, Mavambe East

## Four Local Municipalities Check

Expected current Vhembe local municipalities:

- Musina
- Makhado
- Thulamela
- Collins Chabane

Findings:

- All four exist in `prisma/seed.ts`.
- The homepage fallback municipality list omits Musina.
- `Mutale` is not stored as a current local municipality in seed data, which is correct. However, source material still references Mutale as a proclaimed area, cost centre, CBD, or former municipal office context. Product copy and future selectors must not present Mutale as a current local municipality.
- `Vuwani` is stored under Makhado, but Collins Chabane IDP material identifies Vuwani as one of Collins Chabane's municipal nodes. This is the highest-priority nesting defect.
- No duplicate current local municipality names were found in seed data.
- Display labels are inconsistent because stored municipality values are slugs/lowercase and UI formatting tries to recover labels from those values.

## Official Reference Hierarchy Summary

Statutory levels:

- Limpopo Province
- Vhembe District Municipality (`DC34`)
- Local municipalities: Musina (`LIM341`), Thulamela (`LIM343`), Makhado (`LIM344`), Collins Chabane (`LIM345`)

Product-defined levels recommended:

- Market region or municipal node
- Locality
- Locality type
- Aliases

Makhado source-backed structure:

- Formal towns: Louis Trichardt, Vleifontein, Waterval, Dzanani.
- Makhado IDP also references Elim/Waterval as a district growth point, Louis Trichardt town including Tshikota, Vleifontein, Tshakhuma population concentration areas/settlements, and Levubu agricultural area.
- Louis Trichardt / Makhado needs alias handling. Recommended display: `Louis Trichardt (Makhado)` for the town while preserving aliases `Louis Trichardt` and `Makhado`.

Thulamela source-backed structure:

- Settlement/nodal hierarchy includes: Thohoyandou, Sibasa, Tshilamba/Tshandama, Makonde, Lwamondo, Tshaulu, Tshikombani, Vhufuli/Tshitereke, Makuya, Tshixwadza.
- Operational regions are named Thohoyandou Region, Tshilamba Region, and Tshitereke Region. These must not be represented as local municipalities.
- Mutale appears as proclaimed area, CBD/service context, cost centre, and former municipal office context. Treat as locality/service-region context, not current local municipality.

Collins Chabane source-backed structure:

- District node: Malamulele.
- Municipal nodes: Saselamani, Vuwani, Hlanganani.
- Public participation clusters/venues: Saselamani, Malamulele, Vuwani, Njhakanjhaka.
- Tiyani and Njhakanjhaka appear as village/locality contexts in IDP need tables.
- Mavambe appears in clinic/village references and is represented in seed data.

Musina source-backed structure:

- Musina town is the primary urban settlement.
- Musina and Nancefield form an urban unit in the IDP.
- Nancefield includes proclaimed township extension context, including Harper and Campbell references.
- Rural settlement/farm-dweller context exists around commercial farms and tribal areas.
- Tshipise and Mopane are tourism nodes; Pontdrift and Tshipise Resort are tourism-related nodes.
- Madimbo, Malale, Domboni, Folovhodwe, Muswodi Dipeni, Mopane, Beitbridge/border context, mining, agriculture, and tourism are source-backed considerations for phased property-market coverage.
- Do not infer every road name or ward reference as a selectable locality.

## Gap Matrix

| Current record | Expected municipality | Expected parent region/cluster | Locality type | Status | Source | Confidence | Recommended action | Data migration required | Existing listings affected |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `makhado` municipality | Makhado | Vhembe | Local municipality | Present | Vhembe/MDB/Makhado IDP | High | Store display name + MDB code separately; keep slug alias | Yes, if schema changes | Yes, URLs/filters may need aliases |
| `thulamela` municipality | Thulamela | Vhembe | Local municipality | Present | Vhembe/MDB/Thulamela IDP | High | Store display name + MDB code separately; keep slug alias | Yes, if schema changes | Yes |
| `musina` municipality | Musina | Vhembe | Local municipality | Present, homepage fallback omission | Vhembe/MDB/Musina IDP | High | Add to fallback/curated discovery in implementation pass | No schema migration; UI change only | No stored listing changes |
| `collins-chabane` municipality | Collins Chabane | Vhembe | Local municipality | Present | Vhembe/MDB/Collins IDP | High | Store display name + MDB code separately; keep slug alias | Yes, if schema changes | Yes |
| `Mutale` | Not a current local municipality | Thulamela operational/former municipality context | Locality/service context | Obsolete if used as municipality; not present in seed as municipality | Thulamela IDP, Vhembe current list | High | Add as alias/locality context only if Product approves | Possible if added as locality | No current seed listings |
| `Louis Trichardt (Makhado)` | Makhado | Louis Trichardt town | Formal town | Present; alias embedded in display name | Makhado IDP | High | Add alias table for `Louis Trichardt`, `Makhado`; preserve current slug | Yes | Yes, 8 seed listings and URLs |
| `Vleifontein` | Makhado | Makhado formal towns | Formal town | Missing | Makhado IDP | High | Add phase-1 selectable formal town | Yes | No current listings |
| `Waterval` | Makhado | Makhado formal towns / Elim-Waterval DGP | Formal town / district growth point | Missing | Makhado IDP | High | Add phase-1 selectable formal town with DGP metadata | Yes | No current listings |
| `Dzanani` | Makhado | Makhado formal towns | Formal town | Present | Makhado IDP | High | Keep but avoid nesting under Louis Trichardt | Possible normalisation only | Yes, 4 listings |
| `Elim` | Makhado | Elim/Waterval DGP | Market node/formal locality | Missing | Makhado IDP | High | Add phase-1 market node/locality | Yes | No current listings |
| `Levubu` | Makhado | Levubu agricultural area | Agricultural/farm area | Missing | Makhado IDP | Medium | Add as phase-2 farm/agricultural locality if Product approves | Yes | No current listings |
| `Tshakhuma` | Makhado | Tshakhuma population concentration area | Settlement/market node | Present | Makhado IDP | High | Keep, add type and aliases later | Yes, if typed | Yes, 4 listings |
| `Vuwani` under Makhado | Collins Chabane | Collins municipal node | Municipal node/town | Wrongly nested | Collins Chabane IDP | High | Move to Collins Chabane with alias/redirect from old URL | Yes | Yes, 4 listings and URLs |
| `Makonde` under Makhado > Vuwani | Thulamela likely, but ambiguous | Thulamela local service point | Local service point/village | Wrongly nested/ambiguous | Thulamela IDP | Medium | Do not move until PO validates exact municipality and village scope | Yes, if moved | Yes, 4 listings |
| `Thohoyandou` | Thulamela | Primary growth point | Town/primary node | Present | Thulamela IDP | High | Keep, type as primary node/formal town-like product locality | Yes, if typed | Yes, 10 listings |
| `Sibasa` | Thulamela | District growth point | CBD/township/locality | Present | Thulamela IDP | High | Keep under Thulamela; consider top-level locality rather than only area under Thohoyandou | Yes | Yes, 5 listings |
| `Shayandima` | Thulamela | Thohoyandou urban area | Township/suburb | Missing | Thulamela IDP | High | Add as phase-1 locality/suburb | Yes | No current listings |
| `Makwarela` | Thulamela | Thohoyandou urban area | Township/suburb | Missing | Thulamela IDP | High | Add as phase-1 locality/suburb | Yes | No current listings |
| `Maniini` | Thulamela | Thohoyandou area | Township/suburb | Present | Thulamela IDP | High | Keep, type as locality/suburb | Yes, if typed | Yes, 5 listings |
| `Tshilamba/Tshandama` | Thulamela | Medium growth point | Nodal point/localities | Missing | Thulamela IDP | High | Add as phase-1/2 locality pair with aliases | Yes | No current listings |
| `Lwamondo` | Thulamela | Local service point | Locality/village | Missing | Thulamela IDP | High | Add phase-2 rural locality | Yes | No current listings |
| `Tshaulu` | Thulamela | Local service point | Locality/village | Missing | Thulamela IDP | High | Add phase-2 rural locality | Yes | No current listings |
| `Tshikombani` | Thulamela | Local service point | Locality/village | Missing | Thulamela IDP | High | Add phase-2 rural locality | Yes | No current listings |
| `Vhufuli/Tshitereke` | Thulamela | Local service point | Locality/village | Missing | Thulamela IDP | High | Add as paired node plus aliases | Yes | No current listings |
| `Makuya` | Thulamela | Local service point/former Mutale area | Locality/village | Missing | Thulamela IDP | High | Add phase-2 former-Mutale locality | Yes | No current listings |
| `Tshixwadza` | Thulamela | Local service point | Locality/village | Missing | Thulamela IDP | High | Add phase-2 rural locality | Yes | No current listings |
| `Malamulele` | Collins Chabane | District node | Town/district node | Present | Collins IDP | High | Keep, type as district node | Yes, if typed | Yes, 4 listings |
| `Saselamani` | Collins Chabane | Municipal node/public participation cluster | Municipal node | Missing | Collins IDP | High | Add phase-1 municipal node | Yes | No current listings |
| `Hlanganani` | Collins Chabane | Municipal node | Municipal node/township area | Missing | Collins IDP | High | Add phase-1 municipal node | Yes | No current listings |
| `Njhakanjhaka` | Collins Chabane | Public participation cluster/village | Village/cluster | Missing | Collins IDP | High | Add phase-2 browse group or locality | Yes | No current listings |
| `Tiyani` | Collins Chabane | Hlanganani/Tiyani locality context | Village/locality | Missing | Collins IDP | Medium-high | Add phase-2 locality, not municipality | Yes | No current listings |
| `Mavambe` | Collins Chabane | Village | Village | Present | Collins IDP | Medium | Keep but type/validate exact browse role | Yes, if typed | Yes, 4 listings |
| `Musina` town | Musina | Primary node | Formal town/primary settlement | Present | Musina IDP | High | Keep, add historical alias `Messina` if PO approves | Yes, if alias table | Yes, 4 listings |
| `Nancefield` | Musina | Musina/Nancefield urban unit | Township/suburb | Present | Musina IDP | High | Keep, type as township/urban unit | Yes, if typed | Yes, 4 listings |
| `Harper`, `Campbell` | Musina | Nancefield extensions | Proclaimed township extensions | Missing | Musina IDP | Medium | Add as aliases/sub-localities only after PO validation | Yes | No current listings |
| `Tshipise` | Musina | Tshipise/Mopane tourism node | Tourism node/settlement | Present | Musina IDP | High | Keep, alias `Tshipise Resort` separately | Yes, if alias table | Yes, 4 listings |
| `Mopane` | Musina | Tourism/informal settlement context | Tourism/farm settlement | Missing | Musina IDP | Medium | Add as phase-2 tourism/farm locality if PO approves | Yes | No current listings |
| `Pontdrift` | Musina | Tourism/border area | Border/tourism node | Missing | Musina IDP | Medium-high | Add phase-2 tourism/border locality | Yes | No current listings |
| `Madimbo` | Musina | Rural/border-area settlement | Village/settlement | Missing | Musina IDP | High | Add phase-2 rural locality | Yes | No current listings |
| `Malale` | Musina | Rural road/settlement context | Settlement/road node | Missing | Musina IDP | Medium | Validate before selectable browse option | Yes | No current listings |
| `Domboni` | Musina | Satellite-office context | Service locality | Missing | Musina IDP | Medium | Validate before selectable browse option | Yes | No current listings |
| `Beitbridge` | Musina | Border crossing context | Border node | Missing as locality | Musina IDP | Medium | Consider as alias/context for Musina border area, not normal suburb | Yes, if modelled | No current listings |

## Municipality-Specific Audit Notes

### Makhado

Current coverage is too narrow and partially outdated. The repo covers Louis Trichardt/Makhado, Dzanani, Tshakhuma, and Vuwani. It misses Vleifontein and Waterval despite both being formal towns in the Makhado IDP. It misses Elim as a district growth point/market node and Levubu as an agricultural/farm-property relevant area. Vuwani should be reviewed for movement to Collins Chabane because the Collins Chabane IDP identifies Vuwani as a municipal node.

Recommended phased rule:

- Phase 1: add formal towns and district/municipal nodes.
- Phase 2: add market nodes with existing property-search demand or IDP nodal role.
- Phase 3: add villages only when there is listing supply, enquiry demand, or PO-approved launch coverage.
- Never add every village merely because it exists in an IDP table.

### Thulamela

Current coverage includes Thohoyandou, Sibasa, Maniini, and Mukula. It misses the IDP nodal hierarchy: Tshilamba/Tshandama, Makonde, Lwamondo, Tshaulu, Tshikombani, Vhufuli/Tshitereke, Makuya, and Tshixwadza. Shayandima and Makwarela are source-backed serviced/proclaimed areas and should be phase-1 candidates. The operational regions Thohoyandou Region, Tshilamba Region, and Tshitereke Region should be represented only as operational service regions or product market regions, never as municipalities.

### Collins Chabane

Current coverage includes Malamulele and Mavambe but misses Saselamani, Hlanganani, Njhakanjhaka, and Tiyani. The largest defect is Vuwani being under Makhado in current seed data while Collins Chabane material identifies Vuwani as a municipal node. Areas inherited through the 2016 demarcation should be represented under Collins Chabane only after PO-approved migration and URL compatibility planning.

### Musina

Current coverage includes Musina/Nancefield and Tshipise. This is a reasonable start but too thin for source-backed Musina coverage. The Musina IDP supports future consideration of Nancefield extensions, Tshipise/Mopane, Pontdrift, Madimbo, Malale, Domboni, Folovhodwe, Muswodi Dipeni, Beitbridge/border context, mining/industrial areas, agricultural/farm areas, and tourism nodes. Only Musina town, Nancefield, Tshipise, Pontdrift, Madimbo, and Mopane/Tshipise tourism context are strong enough from this pass for product discussion; others should be validated before becoming filters.

## Alias Recommendations

- `Louis Trichardt (Makhado)`: aliases `Louis Trichardt`, `Makhado`, possible historical/administrative town variants.
- `Musina`: alias `Messina` only if Product Owner approves historical alias support.
- `Dzanani`: consider alias `Makhado A` if supported by current municipal material.
- `Tshipise`: alias `Tshipise Resort` when tourism-node listings are supported.
- `Vhufuli/Tshitereke`: store separate canonical localities or a canonical paired node with aliases for each side.
- `Tshilamba/Tshandama`: store separate canonical localities or a canonical paired node with aliases for each side.
- `Collins Chabane`: alias `LIM345`; do not alias to Malamulele as a municipality.
- `Mutale`: alias/former-municipality context only, never current municipality.

Alias rules:

- Keep one canonical display name per locality.
- Store many aliases per canonical record.
- Search should match aliases, canonical names, old stored values, and old slugs.
- URL generation should use canonical slug, but old slugs should redirect or resolve.
- Alias matches should not silently rewrite stored listing history without a migration.

## Proposed Canonical Product Hierarchy

Recommended model:

Province -> District municipality -> Local municipality -> Market region or municipal node -> Locality -> Locality type -> Aliases

Statutory levels:

- Province
- District municipality
- Local municipality

Product-defined levels:

- Market region
- Municipal node
- Settlement cluster
- Locality
- Locality type
- Alias

Recommended fields for a future implementation:

- `LocationNode.id`
- `name`
- `slug`
- `type`
- `parentId`
- `municipalityCode`
- `districtCode`
- `source`
- `sourceConfidence`
- `isSelectable`
- `isBrowseLanding`
- `validFrom`
- `validTo`
- `legacySlugs`
- `aliases`

Rural-village phasing:

- Phase 1: all statutory municipalities, formal towns, district/municipal nodes, and current listing-backed areas.
- Phase 2: source-backed market nodes, tourism/border/agricultural nodes, and former-Mutale localities with likely listing demand.
- Phase 3: villages added only by listing supply, search demand, PO approval, or practitioner onboarding need.

## Implementation Impact Assessment

Prisma schema:

- Add a canonical location hierarchy or augment `Location` with type, canonical ID, aliases, and source metadata.
- Consider separating listing address text from searchable locality hierarchy.
- Preserve existing `Location` rows or map them to canonical nodes.

Migrations:

- Required if adding canonical nodes, aliases, locality types, or relationship tables.
- Required for correcting `Vuwani` from Makhado to Collins Chabane if stored values are migrated.
- Required if admin-created rows need backfilled `localMunicipality`.

Seed data:

- Replace slug-like municipality values with canonical display names or foreign keys.
- Add formal towns and nodes in phases, not every village.
- Remove synthetic-only sub-area names or mark them as demo names.

Search and filters:

- Add municipality/market-region awareness.
- Search aliases in addition to canonical names.
- Keep old stored names searchable after canonical renames.

Browse-by-area UI:

- Add all four local municipalities in fallback content, including Musina.
- Separate statutory municipalities from product market regions.
- Avoid presenting operational regions as municipalities.

Admin listing form:

- Add `localMunicipality` and `subArea` support or route admin entries through the same canonical location selector as agent listings.
- Existing admin-created records without `localMunicipality` need backfill logic.

Agent listing form:

- Use canonical selectable nodes.
- Keep free-text fallback only if explicitly approved.
- Support alias search for practitioner familiarity.

Listing detail display:

- Display canonical locality chain.
- Preserve stored address text.
- Show familiar alias where useful, e.g. `Louis Trichardt (Makhado)`.

Tests:

- Add canonical hierarchy unit tests.
- Add route alias/redirect tests.
- Add search/filter tests for renamed and old values.
- Add seed validation tests to prevent obsolete municipality use.

Hosted preview data:

- Existing synthetic listing locations would need migration/reseed if canonical fields are introduced.
- Hosted data should not be changed until Product approves the hierarchy.

URLs and slugs:

- Current URLs are built directly from stored values.
- Moving `Vuwani` to Collins Chabane would affect `/areas/limpopo/vhembe/makhado/vuwani`, `/for-sale/...`, and `/to-rent/...`.
- Old URLs should resolve through legacy slug aliases or redirects.

Documentation:

- Update Seller's Guide examples, especially the Dzanani example.
- Update checkpoint docs only when implementation is accepted.

## Open Product Owner Decisions

- Should `Louis Trichardt (Makhado)` remain the display name, or should display be `Louis Trichardt` with `Makhado` as alias?
- Should `Messina` be supported as a public alias for Musina?
- Should paired nodes such as `Tshilamba/Tshandama` and `Vhufuli/Tshitereke` be modelled as paired browse groups or split localities?
- Should Mutale appear as a searchable former-municipality context, and if yes under which current municipality/product region?
- Should Vuwani be migrated to Collins Chabane immediately in the next implementation pass, or only after PO sign-off on inherited 2016 demarcation coverage?
- Which rural villages should be phase-2 launch candidates versus hidden until listings exist?
- Should admin-created listings use the same guided selector as agent listings?
- Should browse pages expose municipality filters on generic `/for-sale` and `/to-rent` pages?

## Recommended Next Owner

Product Owner should approve the canonical hierarchy and phasing. After that, a Data/Platform Engineer should design the schema and migration plan, followed by a Frontend Engineer for selectors, filters, browse routes, redirects, and tests.

## Copyable Implementation Handoff

Implement a canonical Vhembe location hierarchy without broadening beyond Limpopo/Vhembe. Keep statutory levels separate from market regions and localities. Add all four local municipalities with MDB codes. Correct Vuwani's current Makhado nesting only after Product Owner approval and with legacy URL/search compatibility. Add Makhado formal-town gaps Vleifontein and Waterval, Thulamela nodal gaps, Collins Chabane node gaps, and source-backed Musina nodes in phases. Add aliases and locality types before changing stored listing values. Preserve old URLs and old stored names through alias resolution or redirects.

## Knowledge Capture Assessment

This audit creates reusable product/geography knowledge and should become the working reference for any Vhembe location implementation. Future learnings should update this document or a dedicated `docs/ai/latest-learnings.md` entry if the repository adopts the local AI documentation pack.
