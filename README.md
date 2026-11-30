# Šapice · Pet Shelter Engineering

Open, bilingual plans for practical shelters for cats and dogs, from free emergency solutions to engineered models.

Šapice is **not** an AI design generator. Public models are versioned, deterministic definitions that compile into dimensions, 3D geometry, technical drawings, material quantities, cut parts, sheet layouts, thermal estimates, framing schedules, cost inputs and build steps.

## Current product state

The repository currently includes:

- SR / EN routing with localized URLs
- 74 canonical models: 16 engineered reference models (compiler v1.8) and 58 practical models (practical compiler P1.1.0)
- design classes `EMERGENCY` (3), `REUSE` (11), `BUDGET` (33), `STANDARD_DIY` (11), `ENGINEERED` (16), kept separate from the validation ladder
- per-model calculation coverage (geometry, BOM, cut list, nesting, thermal transmission, cost, drawing, build guide), derived by the compiler and checked against the declared value
- deterministic Finder 2.0: hard constraints, lexicographic ranking, "why it matches" and compromises per result, single-constraint relaxations including the smallest sufficient footprint
- side-by-side model comparison
- persistent comparison tray, heating-counterpart links and deterministic related models
- parametric WebGL 3D viewer
- assembled / roof-off / exploded / framing 3D views
- compiler-driven workshop drawing sheet with front / side / plan / roof views
- reusable wall / floor / roof assemblies
- source-bound material thermal values
- steady-state envelope transmission estimates
- true-geometry cut lists for exterior panels, interior linings, XPS and sloped dividers
- deterministic stock nesting for 12 mm plywood, 9 mm plywood and XPS
- true part-area vs conservative packing-envelope utilization
- provisional framing / support schedule with stud-spacing invariants
- provisional high-rear ventilation provision zones coordinated around framing
- service-roof front-hinge / rear-latch positions coordinated with roof runoff
- compiler-derived BOM CSV and versioned JSON export
- local cost estimator with nesting, framing, hardware, roof, finish and ventilation quantities
- persistent workshop build mode
- plan-bound prototype evidence worksheet stored locally in the browser
- source / provenance library
- dynamic model OG images, large social cards and Web Share support
- schema.org WebApplication / HowTo structured data
- sitemap, robots, manifest and locale-aware canonical / hreflang metadata
- localized 404 / error states and accessibility baseline
- Playwright desktop + mobile smoke suite
- Neon runtime schema for mutable data

## Platform routes

| Route (EN) | Route (SR) | Purpose |
| :- | :- | :- |
| `/emergency` | `/hitno` | choose an emergency solution from what is at hand; printable instruction cards; pre-cached offline |
| `/build-with-what-you-have` | `/napravi-od-onoga-sto-imas` | "My workshop": local inventory, offcut fitting, owned vs to obtain |
| `/budget` | `/budzet` | budget fit from the user's own prices; missing prices give `UNKNOWN` |
| `/retrofit` | `/unapredi-kucicu` | ordered improvements for an existing house, no thermal claim |
| `/rescue` | `/za-udruzenja` | batch planning for rescues: shared sheet nesting, capacity, work days |
| `/reuse` | `/ponovna-upotreba` | ISPM 15 marks, treated wood, reuse checklist |
| `/materials` | `/materijali` | material library v2 and substitute calculator (R = d / λ with caveats) |
| `/plans/[topic]` | `/planovi/[topic]` | 11 topic pages with localized slugs |

Local browser storage keys: `sapice:workshop:v1` (inventory and tools) and `sapice:prices:v1` (price profile). Nothing is sent to a server.

## Practical models

Practical models (`src/data/practical-models.ts`) compile through construction families: `PANEL_BOX`, `TOTE_IN_TOTE`, `FOAM_CONTAINER`, `CRATE`, `EMERGENCY_WRAP`, `PALLET_FRAME`, `SHADE_STRUCTURE`, `RAISED_PLATFORM`, `RETROFIT`. Each compiled plan has an envelope, cut parts, linear parts, nesting, a BOM with a basis per line (`NESTED`, `GEOMETRY`, `ASSUMPTION`), build steps, an inspection schedule and a deterministic fingerprint.

Thermal status per practical model:

- `COMPLETE` (25): every layer has a sourced λ, so a U-value is shown
- `INCOMPLETE` (15): some layers are unknown; only the resistance of known layers is shown, no U-value
- `UNAVAILABLE` (6): no controlled insulation layer, for example emergency wraps
- `NOT_APPLICABLE` (12): open structures without an enclosed space

The material library (`src/data/material-library.ts`) has 40 materials: 11 with a sourced λ, 9 with an unknown λ and 20 where thermal behaviour is not modelled. Sources and their limits are listed in [docs/SOURCE_CLAIM_MATRIX.md](docs/SOURCE_CLAIM_MATRIX.md).

The expanded catalog includes covered-only economy dog houses in three sizes, a reclaimed twin cat shelter, a raised dog bed using inspected offcuts, a small rain/wind auxiliary shelter, two private-chamber cat shelters and two serviceable XPS 60 dog houses. Budget classes are planning categories, not quoted prices. These additions require the software release gate and physical review before construction claims can be upgraded.

## Budget and field tools expansion (2026-11-29)

- Budget: local named regional price profiles, dated external supplier references, explicit sheet thickness/unit prices, measured minimum clear chamber and entrance dimensions, available tools and exposure filters, all matching results and phased new-plan costs.
- Workshop: optional actual stock thickness and dimensions for full-sheet deductions. Older untyped sheets and offcuts are not silently counted as exact matches in the budget.
- Batch planning: stock grouped by material/thickness, shared layout compared with separate feasible layouts, labour-hour estimate and versioned CSV cutting schedule. Custom sheet formats, supplier packaging and cut tolerances require review.
- Practical models: lazy WebGL preview of individual cut parts and assembled outer panel-box shell with removable roof (other no-cut-list models have schematic envelopes), cut-order CSV and existing fingerprint-bound prototype worksheet. Assembly omits internal layers, framing and hardware and does not add THREE_D compiler coverage.
- Environmental tool: NPL Magnus liquid-water dew-point screening using measured indoor air and coldest surface temperatures; ACH only from user-supplied measured flow and volume. No safe animal ventilation target, frost, interstitial condensation or certified temperature claim.
- Guides: public moderated build registry, currently empty of actual Šapice builds; external galleries clearly separated. Submissions via optional public GitHub issue, with consent and privacy review. No automatic publication or account system.

The additions use the existing Next.js App Router, React, TypeScript, three.js, R3F and Vitest; no dependency upgrades or new services. Full release gate and field validation remain pending. The current practical compiler's geometry, cutout coordination and stock plans require physical/supplier review; CSV is not CNC output.

## Advanced planning tools (2026-11-29)

- Bounded template configurator in the Budget page: eligible single-chamber insulated panel boxes, dimensions +0–10% only, fixed opening/materials, original minimum roof slope, distinct draft fingerprint, deterministic recompile, drawing, BOM and JSON/CSV/SVG export. A variant is not a new canonical model or a reviewed construction plan.
- Practical compiler P1.1.0 aligns front cutouts across shell, insulation and lining, with raw cut-part geometry diagnostics before stock segmentation. CSV and individual millimetre SVG export are blocked on diagnostics or compiler invariants. This is a conservative 2D check, not complete 3D collision detection.
- Guides: on-demand NASA POWER daily point history, session caching and local JSON import; missing values remain visible. Independently supplied design pressure × area calculation and 24-hour one-node energy-balance scenario, no automatic load determination, safe temperature or stability claim.
- No new dependencies or paid services. Local verification command `pnpm verify` runs typecheck, lint, unit tests, build and Playwright. Install dependencies and Chromium locally first.
- Isolated copies of the new geometry/SVG, climate parsing and scenario functions were strict-TypeScript checked locally and passed 14 Node assertions. This is not the full repository release gate; local clone is blocked by DNS and the required dependencies/runtime are unavailable in this environment.

## Local workshop tools (2026-11-29)

- Budget page: compare manually entered supplier quotes with whole package rounding and delivery charged once per supplier; exact dynamic programming for one supplier per required line, with up to three suppliers in the UI. No automatic prices, inventory availability, minimum order value, split deliveries or cross-line package sharing. Uses matching local workshop inventory if requested and exports the planned basket as CSV. No new API calls.
- My projects and maintenance: local browser records keyed by canonical model fingerprint, personal inspection dates, maintenance logs and known costs, JSON backup and explicit replacement import. Old fingerprints remain separate and no validation state is promoted. No account, server, synchronization or background reminder.
- Technical part export: geometry-gated millimetre DXF R2000 outlines with rounded corners as closed polyline bulges; edge-touching holes excluded. SVG remains available. Not CNC toolpaths; segmented insulation still requires finishing and workshop review.
- PWA: same-origin bounded page/static caches; no arbitrary query URLs, API responses or private/no-store responses in runtime caches. Only previously visited pages/assets (plus emergency/fallback seeds) can be expected offline, not a complete offline installation.
- No new dependencies, third-party runtime services, credentials, databases, paid CI or external APIs. Existing optional NASA POWER tool remains unchanged.

## Advanced local workshop tools (2026-11-29)

- Compatible practical panel boxes now expose unsegmented design outlines for a layered 3D visualization (shell, insulation, lining and dividers), layer toggles and exploded view. The original cut list is unchanged. Frames, hardware, supports, covering and joint details are not represented; models with geometry issues or secondary openings are excluded from the layered assembly.
- Local binary GLB export uses the existing Three.js GLTFExporter, metric coordinates and plan fingerprint metadata. Optional immersive WebXR hit-test placement uses device support and explicit camera/session permission; no camera upload or remote AR service. Unsupported devices retain the ordinary 3D view. Neither GLB nor AR is a dimensional or structural certification.
- Practical nesting pages support independent material/thickness offcut groups, trimming and kerf, a baseline new-sheet comparison, and coordinate CSV. Uses a conservative packing heuristic, not a globally optimal layout. Offcuts do not automatically modify workshop inventory or budget totals.
- Guides include a two-node air/thermal mass RC scenario, with independently entered hourly gains and outdoor temperatures, implicit Euler integration at 30/60-second steps, comparison of step sensitivity, graph, accessible table and CSV. Not a validated shelter prediction, moisture simulation or safe-temperature recommendation.
- No new runtime services, remote APIs, subscriptions, database or npm dependencies. Existing browser APIs and the existing Three.js dependency are used. Regression tests are committed; full release gate and real-device AR verification remain pending.

## Local project packages and rescue workflow (2026-11-29)

- Single-click ZIP for practical models with cut-list coverage and compatible drafts. Deterministic ZIP32 STORE with bounded size, safe paths and CRC-32. Includes portable print-ready HTML (browser Print / Save as PDF, not a generated PDF binary), model fingerprint, BOM, unit-specific user price estimate, inspection list, JSON, available CSV/SVG/DXF files and optional GLB. Geometry diagnostics omit cutting exports. Unknown prices remain unknown.
- Template drafts: same original bounded +0–10% dimensional envelope, compatible EPS/XPS typical thicknesses with sourced conductivity and no reduction in insulation layer resistance, conservative minimum clear-space and roof-slope checks. User supplies required internal dimensions, not animal-size safety assumptions. Reference comparison and a local saved draft per template, recompiled and fingerprint-checked on load. No structural-layer change or new canonical validation.
- Alternative stock layouts compare five deterministic packing orders; rotation disabled by default and only allowed on user confirmation of suitability. Timber best-fit decreasing by material/profile with user stock length, kerf and end trim. No global optimum or automatic BOM changes.
- Layer visualization playback is a visual explanation, not a verified assembly sequence. Frames, fittings and structural collision analysis remain incomplete.
- Rescue action board stores one local action with model targets, built/installed counts, roles/tasks, donated materials/tools and explicit JSON replacement import. No personal-data requirement, shared account, live collaboration, donation payment or automatic stock credit.
- Portable offline library: all 74 catalog summaries and nested document ZIPs for the 58 practical plans, generated locally. Engineered plans have summaries only; no bulk GLB, interactive offline app or live data. Initial code load can require internet; archive size limit is 64 MB. No complete PWA offline install guarantee.
- Optional user-density partial modelled panel/timber mass, plus independently supplied heat-bridge and solar absorption sensitivity. No transport/lifting, overheating, structural stability or animal-safety conclusion.
- No new npm dependency, runtime external service/API, subscription, account or database. Isolated copy of ZIP implementation passed 8 Node assertions and 5 Python ZIP-reader checks including UTF-8 content, nested archives and invalid paths. Full repo release gate remains unexecuted in this environment; Vercel preview status checked separately.

## Quality and engineering follow-up (2026-11-29)

- Workshop inventory consumes a shared balance once per material/unit and requires matching sheet thickness and dimensions; unknown or unmapped materials remain outstanding, not owned. Offcut credit requires a matching thickness and a complete conservative fit with trimming. Multiple sheet batches can be entered separately.
- Independent cutting layout checks verify expected part identities, count, dimensions, kerf, margins and non-overlap. Alternative optimizers reject invalid layouts; project ZIP cutting exports are gated on the checks.
- Budget Pareto frontier compares in-budget complete rows using purchase cost, sheet waste and upper estimated build time. Unknown values are excluded rather than invented.
- Two-node RC thermal scenario supports 24 or 168 hourly values, optionally including independently specified additional hourly air conductance. No safe temperature or validated shelter prediction.
- Idealized simply supported beam with uniform load and static moment balance scenarios, requiring independently supplied modulus, loads, geometry and lever arms. Not plate, joint, anchor or capacity design.
- Compatible 3D panel view supports selection of individual parts, preview bounds and conservative AABB overlap candidates, and OBJ/STL in millimetres (existing Three.js). Neither mesh export nor broad-phase overlap checking certifies fit, watertightness, fabrication or printability.
- Unified core local JSON backup of workshop, active prices, projects and rescue action; explicit category replacement and attempted rollback on write failure. Other browser records are excluded. Storage estimates and application cache clearing are available; full offline installation remains incomplete.
- Whole-catalog regression suite added. Three isolated copies of the numerical modules compiled under strict TypeScript and passed 15 Node assertions. Full checkout/release gate was blocked by DNS, unavailable pnpm and Node 22 instead of the declared Node 24. The new suite has not been executed against the complete repository. Physical validation remains pending.
- No new dependency, subscription, remote runtime API, account or database.

## Local workshop follow-up (2026-11-29)

- Rescue tools: measured cargo interior, loading opening and finished shelter dimensions; a single-layer uniform grid with optional 90-degree rotation, per-edge clearance, optional measured mass and remaining payload, trip count, visualization and CSV. No stacking, mixed orientation optimum, loading-path simulation, load securing, axle, stability or safe-transport assessment.
- Local archive vault: browser IndexedDB version 1, separate metadata and ZIP blobs, atomic write/delete, up to 20 entries and 128 MiB total (64,000,000-byte maximum per archive). Explicit save/replace by plan identity and locale, or full practical library by locale. Same-origin standalone HTML/JS viewer, seeded by service worker v6, can retrieve saved ZIPs without Next.js hydration once the worker has installed/activated. No remote storage, synchronization, encryption or guaranteed persistence. Cache eviction and browser quota may affect availability; keep downloaded backups. Service worker upgrade clears older app caches; saved IndexedDB archives are separate.
- Direct text-only PDF 1.4 summary for practical plans and compatible variants, included in ZIP and available separately. A4, paginated standard Courier, ASCII transliteration (Serbian diacritics retained in Unicode HTML guide). No embedded CAD drawings or production certification; existing geometry/layout gates omit cut summary on diagnostics. Full HTML, CSV and drawing files remain available.
- Added Vitest regressions for transport, PDF and archive identity and Playwright scenarios for transport form and standalone archive. Isolated copies of cargo and PDF modules passed strict TypeScript compilation and 16 Node assertions; sample PDF independently read and rendered with Poppler. Complete repository test gate, browser/IndexedDB E2E and real-device offline behavior are not yet executed.
- No additional runtime API, paid service, npm dependency, account, database server or paid CI retry.

## Individual shelter registry and CAD sections (2026-11-29)

- Rescue page: local register of up to 250 individual built shelters, each with UUID v4, original model slug and fingerprint, name, optional private site label, lifecycle state, inspection due date and up to 100 maintenance notes per shelter. Registry JSON is validated and limited to 2 MB; explicit replacement import and separate backup. Records do not synchronize with batch action counts or prove physical validation.
- Restricted QR Model 2 version 3-L, byte mode, fixed mask 0, with four-module quiet zone and SVG export. Encodes only an opaque SAPICE-prefixed UUID, not a URL, location or personal data. Paste the decoded string into the local registry search. No in-app camera reader, external QR service or general-purpose encoder. Isolated copy of encoder matched an independent Python qrcode implementation at all 841 modules for three different IDs; physical label durability and scanner performance not verified.
- Layered 3D visualization: interactive X/Y/Z clipping planes, millimetre position and reverse visible side. GPU material clipping, no geometry reconstruction for each slider movement. No capped solid sections, exports remain full model. Existing visualized layers only; framing, joints and hardware are still omitted.
- AABB overlap candidates refined using oriented bounding boxes (OBB) with nominal 1 mm tolerance. Counts are diagnostic bounding-volume candidates, not exact intersections of solids, watertightness or fabrication verification. Rotated roof/panel boxes and openings can still yield false positives; small overlaps may be omitted by tolerance.
- Added regression tests for QR reference matrix, local registry identity/date validation and OBB subset/finite bounds. Full repository release gate and browser/device checks remain unexecuted in this environment. No new runtime API, service, dependencies, server database or paid CI.

## Offline field inspection and timber schematic (2026-11-29)

- Registry QR image import: native browser BarcodeDetector where available, local PNG/JPEG/WebP photo selection (mobile file picker may offer camera capture), max 8 MB file and 25 million decoded pixels. Accepts one distinct SAPICE UUID only, never follows URLs, and does not grant application live camera access. Manual QR text entry remains available. Existing permission policy is unchanged.
- Standalone same-origin offline inspection page reads the validated local registry without Next.js hydration; searches ID/name, filters active due or unscheduled inspections, lists notes and exports a copy. Read-only, not offline editing or a full offline app. Service worker v7 seeds the page and JS and protects mandatory offline resources from ordinary cache eviction. Prior successful online worker activation and retained browser storage required.
- Core JSON backup includes the individual shelter registry; old backups without that optional category remain compatible. IndexedDB archives remain separate.
- Optional timber overlay uses compiler-listed lengths and profiles for corner battens and timber raising supports. Placements are schematic, insulation interference unresolved, no joints or fastener placement. Excluded from canonical geometry, mesh exports and collision diagnostics. Hardware is still BOM-only.
- AABB/OBB report separately identifies intersecting modelled solid rectangular panel volumes (nominal tolerance) from approximate candidates for openings or sloped shapes. Not a general mesh collision or fabrication check.
- Isolated QR payload module copy (import adjusted locally) compiled with strict TypeScript and passed 8 Node assertions, including unsupported browser fallback. New Vitest and Playwright regressions committed but not executed against the full repository. Node 22, missing pnpm and blocked DNS remain local release-gate blockers. Native camera picker/QR recognition, browser offline behavior, 3D and physical validation remain unverified.
- No new dependency, external runtime API, paid service, account or server database.

## Offline field maintenance (2026-11-29)

- The standalone offline inspection view now adds maintenance records and sets the next inspection date for existing active shelters, using the same version-1 registry and existing record/log limits. No new account, remote write or network dependency; initial online service worker installation remains necessary. Registry creation/deletion and other edits remain in the main application.
- Both registry editors reject saves when the stored snapshot has changed. Offline export also rejects stale snapshots. The offline form preserves the note on stale-save failure; refresh manually before retrying. This is best-effort stale-snapshot protection, not an atomic cross-tab transaction or synchronization protocol. Avoid simultaneous edits across tabs.
- Service worker v8 refreshes required standalone resources at installation. The full Next application remains only partially available offline.
- Eleven isolated Node checks of copied registry validation and save logic with mocked storage passed (valid save, stale snapshot, retired record, invalid date, blank/oversize note, invalid type, full history, write failure, invalid registry, unknown record). Browser regression added for maintenance, due-date update and stale export/save; not executed against the repository. Local release gate remains blocked by DNS, missing pnpm and Node 22. Full integration, device and physical checks are pending.
- No new runtime dependencies, APIs, subscriptions or paid CI.

## Release-quality maintenance (2026-11-29)

- No new product modules or model data changes. Budget estimates reject invalid batch sizes and budget amounts, bound imported price values/keys and no longer aggregate fractional full-sheet quantities across batches or credit unverified sheet formats. Inventory parser bounds identifiers, stock dimensions and tool lists.
- Shared cutting diagnostics apply the existing independent layout and geometry checks consistently to individual supplier CSV/SVG/DXF, alternative layouts and the project package. No new geometry or fabrication validation claim.
- Budget and workshop avoid automatic writeback on load; unreadable local data is preserved, stale snapshot writes rejected and persistence failures displayed. Destructive clearing and currency changes require confirmation. Snapshot checks are best-effort, not cross-tab transactions.
- Sticky overflow restricted to actual desktop sidebars; other existing tool panels flow naturally, with larger controls and responsive table scrolling. Print avoids sticky clipped sidebars. This is targeted accessibility and responsive CSS maintenance, not WCAG certification or a completed mobile audit.
- Added Vitest and Playwright regressions. An exact copy of revised budget.ts (Git blob 61763c6f9717765814b7034c6b39074c054e842f) passed 13 Node assertions with synthetic fixtures. Local repository gate could not run: git ls-remote failed DNS resolution, Node 22.16.0 is present, pnpm unavailable. Browser regression and full catalog gate are unexecuted.
- No new package, runtime API, paid service or paid CI.

## Persistence and export quality maintenance (2026-11-29)

- Existing projects and rescue action editors reject stale snapshot writes and exports and retain form input or pending imports if saving fails. Projects validate the entire record and enforce the existing 5 MB import bound on serialized saves. Regional price profiles reject unreadable records rather than silently replacing them; loading or deleting a profile requires confirmation. No change to storage schema. Local snapshot checks are best-effort, not atomic multi-tab transactions.
- Offcut planner independently audits the baseline and combined new-stock/offcut layout, with actual stock coordinates, kerf, margins, quantity and part identities. Empty groups are rejected. No new packing strategy, model geometry, grain or fabrication claim.
- Exact copy of local-snapshot.ts (Git blob e989c3eac0357f6ecc2aa7a0d9d1cd7fa0362fd1) compiled with strict TypeScript and passed 14 isolated Node assertions using mocked storage. Vitest regressions added but complete repository gate and browser tests remain unexecuted. GitHub DNS failed, pnpm unavailable, Node 22.16.0 rather than declared Node 24. No paid CI retry, no new dependencies or product features.

## Render and export stability maintenance (2026-11-29)

- Existing layered 3D preview retains a complete mesh group while changing layer visibility, selected part, animation stage and exploded offsets. Clipping updates only request a material shader update when the clipping-plane count or face mode changes. Export groups remain independent; partial assembly allocation errors dispose previously created geometry/materials. Model identity/locale changes remount the viewer; a local error boundary isolates render failures from the rest of the model page. No model geometry or new product feature changes. Performance improvement is code-level; GPU/heap benchmarks have not been measured.
- WebXR startup checks session ownership after asynchronous setup, cancels a late hit-test source and releases resources after session end. Repeated starts are disabled during an active/pending session. Physical device behavior and all browser races remain unverified.
- Existing CSV downloads and project ZIP files share one defensive encoder: quoted fields, formula-like textual prefixes (including common control and full-width prefixes), explicit UNKNOWN for non-finite numbers. Numeric negatives stay numeric. This reduces formula injection risk, not a universal spreadsheet sandbox. ZIP price bounds align with the existing budget parser.
- Exact revised safe-csv.ts Git blob 4c131399db5748cf1dd93c9f400d1b0e33695d00 compiled under strict TypeScript and passed 17 isolated Node assertions. Added Vitest CSV and mesh-reuse regressions; full repository gate remains blocked (git ls-remote DNS failure, Node 22.16.0, pnpm missing). Browser, GPU and physical AR tests not run. No additional dependency, external runtime API, paid service or paid CI.

## Mobile layout quality maintenance (2026-11-29)

- Mobile navigation switches to a compact menu at 1100px, constrains the menu to available width and viewport height, allows internal vertical scrolling and closes on route selection. Short landscape screens avoid stacked sticky navigation.
- Narrow layouts use shrinkable grid tracks and card minimums capped by available width; emergency, workshop, budget, rescue and practical model panels no longer rely on a minimum track width larger than their container. Typography, footer, form inputs, touch targets, tables and build focus dialog have targeted responsive adjustments. Horizontal overflow is not hidden globally.
- Practical 3D preview height adapts to narrow viewport height; model subnavigation measures actual sticky header bounds, avoids needless scrolling and honors reduced motion. Comparison tray no longer covers content on small screens.
- Existing responsive Playwright coverage extended to 320px and 430px, additional English routes, short landscape/open menu and expanded tool panels. These are committed regressions, not executed browser results. No full local release gate, physical mobile device test, GPU benchmark or WCAG certification claimed.
- Previous PR #12 preview initially failed TS18048 because the native WebXR hit-test source may be undefined; explicitly guard that case before use. Corrected preview reached READY before merge. No new module, model geometry, dependency, paid API or paid CI.

## Mobile interaction and viewer maintenance (2026-11-29)

- Catalog comparison selection controls now appear before the model list; selected cards retain a direct action to focus the existing comparison table. Table headers identify row/column scope, and the horizontal scroll region can receive keyboard focus. Both filter groups have explicit accessible names, and targeted mobile controls use 44 px minimum height.
- Engineered 3D viewer separates canvas and controls on narrow screens; camera controls, view modes, dimensions and instructions no longer overlay the model. Demand rendering, bounded DPR (1–1.5), stable camera arrays and per-mode contact shadow rendering reduce unnecessary render work. No actual GPU, battery or frame-rate benchmark has been measured.
- An isolated error boundary for the engineered viewer preserves access to the surrounding technical page when rendering fails and permits returning to the static preview.
- Updated Playwright mobile interaction and viewer regression tests. Full local gate and browser/device execution remain blocked by environment (GitHub DNS resolution failed; Node 22.16.0, pnpm absent). No new model data, dependencies, APIs, services, or paid CI. No WCAG certification or physical validation claimed.

## Build checklist and prototype draft quality (2026-11-29)

- Existing build progress and prototype worksheet use shared local draft handling keyed by model/plan fingerprint. No automatic write on hydration; unreadable records are preserved, stale saves rejected and persistence failures visible. Unsaved worksheet data remains exportable when measurements are valid. Snapshot checks are best-effort rather than atomic cross-tab transactions.
- Prototype draft parsing preserves historical partial records and defaults only missing checkbox values to unchecked. Non-boolean flags, invalid types and oversized fields are rejected. Export rejects invalid measurement formats, non-finite values, negative durations, humidity outside 0–100%, temperatures below absolute zero, invalid dates and reversed observation dates. Missing observations remain missing; no new validation-state claims.
- Build mode resumes the first incomplete step after hydration, locks background body scrolling while open, retains keyboard focus handling and exposes storage warnings. Mobile worksheet fields and existing checklists use targeted reflow and larger touch targets.
- Added unit and mobile browser regressions. Exact source copy of prototype-draft.ts (Git blob 9871d4ce9dd25c02b5d45174b632d82b9caf6bc3) compiled under strict TypeScript with only local import relocation and copied validDate helper; 24 isolated Node assertions passed. Full repository gate and browser/device runs remain unexecuted: git ls-remote DNS failure, Node 22.16.0, pnpm absent. No new product modules, model changes, dependencies, APIs, paid services or paid CI.

## Offline and backup reliability maintenance (2026-11-29)

- Core backup validation rejects invalid material IDs and reserved price keys before normalization, verifies the stored project schema version, and uses the same 8 MB byte limit for import/export. The confirmation snapshot is checked against current included categories before writes. Rollback is restricted to successful writes and avoids knowingly replacing concurrent external changes; this is best-effort localStorage protection, not an atomic transaction.
- Local backup file selection ignores superseded asynchronous reads. Cache clearing preserves previously cached required offline pages/scripts while removing additional assets and visited-page caches.
- Service worker v9 validates required offline responses and tolerates CacheStorage read/write failures without blocking usable network responses; offline cache failure produces a controlled 503. No full offline application claim.
- Vault download/delete checks current archive metadata within the same IndexedDB transaction; unreadable metadata is reported. No change to existing archive schema.
- Added core backup and service worker regression tests. Six isolated assertions passed against the exact fetched public/sw.js Git blob 8601daa3723589c3ba75727c83b46f7c867acb6e with mocked fetch, CacheStorage and URL/Response. Full repository tests, browser IndexedDB and device checks remain unexecuted (GitHub DNS failure, pnpm absent, Node 22.16.0 rather than declared Node 24). No new product module, dependency, service, paid API or paid CI.

## Catalog loading and rendering maintenance (2026-11-29)

- Existing catalog sends a display-only projection of catalog entries to the browser, preserving fields needed for cards, filters and comparison; material line items, source lists and other unused row fields remain on the server. Other tools still use the full catalog. No model geometry or validation-state changes.
- Memoized catalog cards and a reusable localized search index reduce repeated work during filter and comparison changes. Catalog and home carousel model links disable automatic route prefetch; opening a model still works normally. Home carousel rotation pauses outside the viewport or in a hidden browser tab.
- SVG thumbnail gradient IDs are scoped to individual rendered instances to avoid duplicate IDs across repeated cards. Added full-catalog projection and browser filtering regressions.
- 31 isolated assertions passed against the exact fetched projection function (Git blob 2b10a071344a96931c69b2b8db9daf683070a410, TypeScript syntax removed for execution) with a synthetic fixture. Full catalog unit tests, browser tests, bundle transfer and device performance measurements remain unexecuted. Local release gate remains unavailable (DNS resolution failure, missing pnpm, Node 22.16.0 instead of declared Node 24). No measured performance percentage, new dependencies, new product modules or paid services.

## Numerical calculator quality maintenance (2026-11-29)

- Existing procurement optimizer rejects sub-0.001 quantities and skips overflowing nonnegative cost assignments without discarding representable alternatives. If no representable complete assignment remains, it returns INVALID. Pricing assumptions and supplier constraints are unchanged.
- One-node thermal scenario uses a cancellation-resistant analytic update with expm1. Input domain is H > 0 through 100,000 W/K and C from 1 through 10^10 J/K, consistent with existing two-node parameter scale. Both thermal scenarios reject computed temperatures below absolute zero or above the existing two-node numerical ceiling of 300 °C; these are numerical/model bounds, not animal safety thresholds.
- Two-node backward Euler uses the algebraically expanded determinant; applied-load calculations reject non-finite derived forces; beam calculations reject degenerate computed section properties. No structural, physical or field validation status is changed.
- Shared bounded decimal hourly-series parser rejects malformed, non-finite and nondecimal entries, and limits text to 8192 characters. Existing 24/168-hour interfaces use it. Added numerical regression tests.
- 32 isolated assertions passed on the exact fetched calculation functions with TypeScript syntax removed, using synthetic cases (scenarios.ts 28e11602419e8d64e48d5dc178dd3aa5410524e7; two-node-thermal.ts 3d2f217beb9eefbd8250b510e6a709e8dbf7d52e; procurement.ts b9e204e692249662ddbea26b22f03729ced426d9; hourly-series.ts db846c1adc164940972213beabc25e8d93da6711; static-scenarios.ts 3733428466c71cbc7f783da511db29961811a360). Full repository release gate and browser tests not executed. No physical validation or measured runtime speedup. No new product modules, dependencies, paid services or CI.

## Climate input reliability (2026-11-29)

- Existing NASA POWER client integration: permit the existing exact HTTPS origin in connect-src; no new provider, API route or proxy. Requests omit credentials and referrer and reject redirects, use a 20-second timeout, and bound downloaded JSON to 2 MB including streamed bytes. Invalid/unavailable session cache does not prevent a fresh request. File imports use the same limit; concurrent requests are blocked and outstanding network work is aborted on unmount.
- Annual climate summaries validate real calendar dates, reject mixed years and mismatched requested years, exclude invalid values, and show coverage against 365/366 calendar days, including missing series. This is not verification of source authenticity, local measurements or design loads.
- Added regression tests for annual coverage and response parsing. 19 isolated assertions passed on exact fetched climate.ts blob a5334a6c44c094fc3a0855a973274f6c21b9358f with TypeScript syntax removed and synthetic fixtures; this checked date/coverage and response header size, not streaming execution or live NASA availability. Full pnpm verify and browser tests remain unexecuted. No new product modules, dependencies, paid services or CI.

## Mobile navigation and focus maintenance (2026-11-30)

- Measure the actual sticky header and model navigation heights with ResizeObserver and resize fallback, expose them through CSS custom properties, and use a single scroll-padding offset instead of fixed per-section margins. Short landscape screens retain non-sticky navigation. Refresh section tracking after main content height changes.
- Section links focus the target while preserving native anchor navigation. Keyboard selection of mobile links restores focus to the summary when closing the menu; modifier-click behavior is unchanged and menus close when hidden at the desktop breakpoint.
- Mobile offline notice remains in document flow instead of covering content; dismiss target is 44 px and the announcement alone is a live region. Offline availability is explicitly qualified.
- Added responsive Playwright regressions for enlarged sticky header, keyboard section focus, landscape, Escape and offline notice. Source review only; the browser regressions have not been executed. Local environment rechecked: Node 22.16.0, pnpm unavailable and GitHub DNS resolution failure. Full release gate and physical mobile checks remain outstanding. No new modules, dependencies or paid services.

## Mobile technical drawing quality (2026-11-30)

- Practical front/side/plan drawings use one common scale with a separate plan-depth bound, reserving room for the lower dimension marks inside the existing SVG frame. No compiled geometry changes. Schematic notices are visible in the figure caption; text equivalents identify each entrance individually and use row headers.
- Practical drawings and both existing sheet layout types have keyboard-focusable local horizontal scrolling and bounded mobile widths rather than shrinking all labels. Practical sheet titles retain individual part identifiers and coordinates; visible labels are rendered only when estimated to fit. Print styling restores full-width drawings without scrolling. Unavailable individual SVG downloads are disabled, and download controls have larger touch targets.
- 96 synthetic dimensional combinations passed the bounds assertion using the exact fetched drawing-scale.ts formula (Git blob 995a1aa598d07dfa492c5365675acf981412e346, TypeScript annotation removed). The old formula exceeded the frame in 36 of those synthetic cases. Added actual-catalog unit regressions and mobile browser regressions, not yet executed. No full browser/device or print validation claimed. No new product module, dependency, API or paid service.

## Export and download reliability (2026-11-30)

- Engineered BOM CSV now shares the defensive CSV encoder while retaining its existing comma separator; practical exports retain semicolon separation. Rounded numeric quantities are passed as numbers (trailing decimal zeros may differ), so negative numeric coordinates are not treated as formula-like text. JSON structure and file names are unchanged.
- Shared browser download helper cleans up anchors and schedules object URL release after 1 second, including failed initiation. Existing engineered CSV/JSON, practical cutting CSV/SVG/DXF and project ZIP/PDF downloads use it. Status feedback describes initiation, not confirmed disk writes. ZIP export uses an immediate in-flight guard and distinguishes local storage success from download initiation, including missing GLB.
- Sharing prevents overlapping requests, respects native cancellation, attempts clipboard fallback after other sharing failures, and reports clipboard denial. Mobile export/share controls wrap with targeted 44 px touch targets and readable status feedback.
- 41 isolated assertions passed using the exact fetched safe-csv.ts (30590f9f5d43cfb27e59ea5eb441987ed260d7e7) and download-blob.ts (3992cc8bd8aed84cecc0419adb1548191bc7184e) functions with TypeScript annotations removed and mock browser APIs. Added unit and mobile browser regressions; full pnpm verify, actual browser download and physical mobile checks remain unexecuted. No new product module, dependency, external service or paid CI. Existing per-model cost calculator persistence and price validation remain a separate review item.

## Validation language

Every model carries an explicit validation state:

1. `DATA_VALIDATED`
2. `GEOMETRY_VALIDATED`
3. `ENGINEERING_REVIEWED`
4. `PROTOTYPE_BUILT`
5. `FIELD_TESTED`

Local typecheck, lint, unit tests and production build pass; the full E2E suite passes against the production server. Hosted GitHub Actions status is summarized under Repository status. The catalog remains at **DATA_VALIDATED** until evidence for later validation stages is explicitly recorded.

A software test is never treated as physical validation.

## One source of truth

Canonical model definitions live in Git.

```text
ShelterModel
  -> construction assemblies
  -> compiler v1.8 plan fingerprint
  -> compiled internal / interface geometry
  -> 3D viewer
  -> technical drawing
  -> cut list
  -> stock nesting
  -> framing + hardware schedule
  -> ventilation provision geometry
  -> heating provision geometry (heated models)
  -> roof weathering / runoff gate
  -> thermal estimate
  -> cost lines
  -> build guide
```

Mutable runtime data belongs in Neon:

- local / market material prices
- saved project settings later
- optional shared price profiles later

Canonical engineering geometry does **not** live in the database.

## Wall joinery

Compiler v1.8 uses one explicit buildable convention: the front and rear walls remain full width, while the left and right wall assemblies fit between their inner planes. This convention drives side-panel cut geometry, internal clear depth, side framing, 3D geometry, technical drawings and exports.

The full exterior side envelope is still included in the thermal calculation: the central side-panel area plus the exposed front/rear corner returns. Exterior vertical corner joints receive a separate weather-trim BOM allowance.

## Thermal model

The current engine is intentionally limited.

Thermal method v1.2 calculates approximate steady-state envelope transmission through the wall, floor and roof assemblies. It uses orientation-specific ISO 6946 internal surface resistances (wall 0.13, upward roof flow 0.10, downward floor flow 0.17 m²K/W) and Rse 0.04 m²K/W:

```text
R_layer = thickness / lambda
U = 1 / R_total
Q = U × area × deltaT
```

Current public output does **not** claim:

- a validated entrance infiltration model
- a validated airflow model for the provisional ventilation insert zones
- wind-pressure heat loss
- animal metabolic heat contribution
- transient thermal storage
- certified minimum safe outdoor temperature
- full hygrothermal / condensation simulation

Therefore Šapice does not publish a false “safe to -15 °C” badge.

See [docs/METHODOLOGY.md](docs/METHODOLOGY.md).

## Material data

V1 thermal values are source-bound.

Examples:

- 50–60 mm XPS uses declared λ values from FIBRANxps 300 technical data
- plywood uses a conservative birch / marine plywood reference and explicitly documents variability with species, density and moisture
- ISO 10456 is tracked as the design-value methodology reference

The selected real-world product data sheet should replace generic planning values before a physical build is treated as engineering-reviewed.

## Heating

Heated models do not define improvised electrical heaters.

They compile one product-placement provision zone per chamber plus a matching protected cable-entry BOM item. Each zone deliberately leaves a positive unheated floor-choice area. The zone is coordination geometry only: manufacturer instructions remain authoritative for actual product footprint, power, voltage, thermostat behavior, cable routing, protection and wet-location suitability.

## Roof weathering

The roof compiler explicitly identifies the front edge as the high side and the rear edge as the runoff side, so normal water shedding is directed behind the shelter and away from entrances.

The final roof covering remains **PRODUCT_SPECIFIC**. The selected membrane, roll roofing, shingle or other covering must explicitly permit the compiled slope and define its own underlayment, overlaps, fastening and edge/drip details. The compiler exposes rear drip-edge length and full roof-edge protection length for planning, but does not invent a universal minimum roof slope.

## Ventilation

V1 does not claim a universal vent-opening area.

Each chamber receives one **PROVISIONAL high-rear coordination zone**. The compiler places that zone inside the chamber and away from provisional rear studs. The zone is not the actual cutout. A selected adjustable vent insert must define its own cutout and net free area.

Physical validation must inspect condensation, moisture and localized drafts. Ventilation airflow is not currently included in the thermal model.

## Plan identity

Every compiled plan carries:

- model version
- compiler version
- deterministic 16-character plan fingerprint

The fingerprint is stamped into the web view, workshop drawing and exported plan files so prototype evidence can reference the exact generated plan. It is a reproducibility identifier, not a cryptographic signature.

## Prototype evidence

The model page includes a local-only physical-validation worksheet tied to the exact plan fingerprint. It records build/observation dates, environmental readings, deviations and inspection observations and can export a JSON evidence record.

Completing the worksheet does **not** automatically change a model's public validation state.

## Stock nesting

Current planning defaults:

- plywood: 2500 × 1250 mm
- XPS: 1250 × 600 mm
- plywood kerf: 3 mm
- XPS kerf: 2 mm

Trapezoid parts are currently packed by bounding box, so V1 is deterministic and reproducible but not polygon-optimal. The UI now draws the true trapezoid/cutout geometry separately from the dashed packing envelope and reports both true material utilization and envelope utilization.

## Framing

The framing schedule is currently marked **PROVISIONAL**.

Member lengths and positions are geometry-derived where possible. Intermediate-stud positions and timber profile selection remain explicit design assumptions. V1 enforces a provisional maximum stud spacing and coordinates rear ventilation provision zones around those supports.

## Local development

Requirements:

- Node.js 24.21.0
- pnpm 12.7.0

```bash
pnpm install
pnpm dev
```

Quality checks:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

## Environment

Copy the example file:

```bash
cp .env.example .env.local
```

Expected variables:

```env
DATABASE_URL=postgresql://...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Never commit a real database connection string.

## Neon

The initial runtime schema is in:

```text
db/0001_runtime.sql
```

It creates runtime tables for:

- material prices
- price profiles
- saved projects

The schema is deliberately separate from canonical model definitions.

## Repository status

The application code is under active construction.

Hosted GitHub Actions is blocked by billing; the maintainer prefers unpaid local verification. Use `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium`, then `pnpm verify` with the declared Node/pnpm versions. Record the verified commit SHA and actual results before merging. Hosted CI remains configured but is not manually retried. A successful software run does not establish physical prototype or field-test evidence.

Physical prototype and field-test status require real-world evidence, not code completion.

## License

License decision is still pending. Do not assume model plans are certified products or professional engineering sign-off until the relevant validation state says so.
