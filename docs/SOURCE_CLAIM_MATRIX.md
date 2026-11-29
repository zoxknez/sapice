# Source claim matrix

Every public claim in Šapice that rests on an external source is listed here with the source ID from `src/data/sources.ts`, the scope the source actually covers, where the claim is used and what the source does **not** establish.

Rules for this file:

- A claim may only cite a source that supports that exact claim. A source for cats is not a source for dogs, and a regulation for licensed facilities is not a rule for private households.
- A geometry-derived value, a calculation and a planning assumption are not source claims. They are labelled in the product as `GEOMETRY`, `CALCULATION` or `ASSUMPTION` and are not listed here.
- When a source is replaced or re-verified, update `accessedAt` in `src/data/sources.ts` and this file in the same change.
- Sources were last verified on 2026-10-03 for the ten sources added with platform 2.0 and earlier for the remaining fourteen (see `accessedAt`).

Each entry below is formatted as: **claim** · source ID · scope · where used · limitations.

## Community cat shelters (cats only)

**Straw, not hay, is the preferred bedding for outdoor winter cat shelters; hay and blankets hold moisture.**
- Source: `alleycat-straw-not-hay`, `aspcapro-community-cat-winter`, `alleycat-cold-weather`
- Scope: outdoor community cat shelters in cold weather
- Used in: `src/data/bedding.ts` (bedding verdicts), guides page bedding matrix, emergency page, every tote and box model with straw bedding
- Limitations: says nothing about dogs, about indoor use, or about the amount of straw beyond "a quarter to half full, loosely". Straw quantity in the BOM is an `ASSUMPTION`.

**A shelter for three to five cats is about 2 × 3 ft and at least 18 in high; the entrance is about 6 to 8 in wide and faces away from prevailing wind, or uses a flap or L-shaped entry.**
- Source: `alleycat-providing-shelter`
- Scope: community cat colonies
- Used in: guides (entrance range), colony models, `cat-l-entry-vestibule`, reuse page (sourcing scrap lumber)
- Limitations: a planning envelope, not a thermal requirement. Šapice shows the entrance as a sourced range together with ASPCApro's 5.5 to 6 in and does not pick a single "correct" width.

**Entrance about 5.5 to 6 in wide; a small, insulated interior that cats warm with body heat; doors away from wind.**
- Source: `aspcapro-community-cat-winter`
- Scope: community cats in winter
- Used in: guides, emergency page, catalog descriptions of small cat shelters
- Limitations: no outdoor temperature is given as safe. Šapice never turns this guidance into a "safe to X °C" statement.

**Tote-in-tote construction: an outer bin of about 30 gallons, an inner bin of about 20 gallons, a thin foam slab under the inner bin, straw and one entrance through both bins.**
- Source: `alleycat-build-outdoor-shelter`
- Scope: one specific DIY construction for cats
- Used in: `tote-in-tote-straw`, `double-tote-insulated` and related tote models
- Limitations: the source gives volumes, not exact dimensions, and no elevation height. Šapice's tote dimensions are `ASSUMPTION` values the builder must check against their own bins.

**Clear snow from entrances; keep antifreeze and de-icers away; elevate the shelter.**
- Source: `alleycat-cold-weather`
- Scope: outdoor cats in cold weather
- Used in: guides, inspection schedules, placement checklist
- Limitations: elevation height is not specified by the source. Ground clearances in the practical models differ per model and are `ASSUMPTION` values.

## Summer use

**Summer shelters belong in shade, on grass or soil rather than concrete, with two openings for air to move; water in shade, refreshed often.**
- Source: `alleycat-summer-weather`
- Scope: outdoor cats in hot weather
- Used in: `summer-shade-cat`, `summer-cross-vent-cat`, guides summer section, season logic in the finder
- Limitations: no airflow rate, no temperature limit. Šapice does not calculate summer comfort.

**Doghouses do not relieve heat and can make it worse; trees and tarps make good shade because they do not block airflow; old, young, overweight and short-muzzled animals are at higher risk.**
- Source: `humane-world-heatwave`
- Scope: pets in heatwaves
- Used in: `summer-shade-dog-*` models, guides summer section
- Limitations: no design dimensions. The shade structure geometry is an `ASSUMPTION`.

## Dogs

**Outdoor dog housing needs wind and rain protection at the entrance, dry bedding in cold, shade outside the shelter and continuous water; unacclimated, elderly, sick or very young dogs should not be housed outdoors.**
- Source: `usda-aphis-dog-temperature`
- Scope: regulatory guidance for US Animal Welfare Act licensees and registrants, not for private companion dogs
- Used in: guides, bedding (wood shavings for dogs), dog model descriptions
- Limitations: its temperature thresholds are **not** carried over as universal safe temperatures. Šapice cites it for the qualitative requirements only.

**Keep pets warm in cold weather; bring vulnerable animals indoors; provide a dry, draft-free shelter.**
- Source: `humane-world-pets-cold`, `aspca-cold-weather`
- Scope: companion animals in cold weather
- Used in: guides, operating guidance on engineered and practical models
- Limitations: general care guidance, not construction data.

**Kennel ventilation must avoid draughts while removing moisture.**
- Source: `gov-uk-dog-kennel-ventilation`
- Scope: UK licensed dog boarding kennels
- Used in: ventilation provision notes on engineered models
- Limitations: no vent size applies to small shelters. Ventilation zones in Šapice are coordination geometry only.

## Materials and thermal values

**Typical R-value per inch: EPS 3.8 to 4.4, XPS 5, polyiso about 6, fiberglass 2.5 to 4, mineral wool board 3 to 4.**
- Source: `doe-basc-insulation-r-values`
- Scope: generic material classes
- Used in: `src/data/material-library.ts` (planning λ and λ ranges via λ = 0.0254 / (R_IP × 0.17611)), substitute calculator on the materials page
- Limitations: generic values. A product datasheet always takes precedence; the conservative thickness uses the worst end of the range.

**Declared λ for 50 to 60 mm XPS.**
- Source: `fibran-xps-300`
- Scope: one specific product
- Used in: engineered models and the XPS library entry
- Limitations: another XPS product must use its own datasheet.

**Thermal conductivity of wood and plywood varies with species, density and moisture.**
- Source: `usfs-wood-handbook-2021`, `nord-marine-birch-plywood`, `iso-10456-2007`
- Scope: wood based materials
- Used in: plywood, OSB and solid wood library entries
- Limitations: planning values. OSB and reused boards with unknown density stay `UNKNOWN` where no value is sourced.

**Surface resistances and the R = d / λ, U = 1 / ΣR method.**
- Source: `iso-6946-2017`
- Scope: steady-state transmission through plane layers
- Used in: engineered thermal method v1.2 and the practical compiler P1.0.0
- Limitations: no infiltration, no ventilation loss, no animal heat, no transient effects. A U-value is shown only when every layer has a sourced λ.

**Transmission and ventilation heat transfer coefficients; condensation calculation methods.**
- Source: `iso-13789-2017`, `iso-13788-2012`
- Scope: methodology references
- Used in: methodology page, guides (condensation warning)
- Limitations: Šapice does **not** implement a condensation simulation. These are cited to explain what is missing.

**Roof sheathing fastening and shingle installation require product instructions.**
- Source: `apa-panel-fastening-n335`, `owens-corning-roof-installation`
- Scope: building roofs
- Used in: engineered compiler hardware schedule, roofing felt library entry
- Limitations: product-specific; the roof covering remains `PRODUCT_SPECIFIC`.

## Reuse and treated wood

**ISPM 15 marks show a phytosanitary treatment: HT for heat treatment, MB for methyl bromide fumigation.**
- Source: `ippc-ispm-15`
- Scope: wood packaging in international trade
- Used in: reuse page, pallet models, reuse checklist (`src/lib/field-checks.ts`)
- Limitations: the mark says nothing about the later history, spills or condition of a used pallet. The reuse checklist therefore rejects material on observed condition (chemical contamination, strong smell, oil, spills, rot, mould, damage, protruding fasteners, unknown treated timber within reach of the animal), not on the mark alone. These reject rules are Šapice decisions, not requirements of the standard.

**CCA-treated wood was withdrawn from US homeowner use at the end of 2003 but remains in older structures; do not burn it; protect against dust when cutting.**
- Source: `epa-cca-treated-wood`
- Scope: US regulatory information
- Used in: reuse page, reuse checklist, old treated timber library entry
- Limitations: Šapice cannot identify treatment from appearance. Unknown old treated timber is rejected wherever an animal could chew or lick it.

## Heating

**Electrical heating appliances for animals must meet the dedicated product standard.**
- Source: `iec-60335-2-71-2018`
- Scope: appliances for breeding and rearing animals
- Used in: heated engineered models, guides, validation rules
- Limitations: Šapice only reserves a provision zone for a purpose-built product. It never specifies wiring or a DIY heater.

## Measured environmental screening and gallery (2026-11-29)

- `npl-dew-point-magnus`: NPL equation 2, liquid water (17.62, 243.12 °C). Used for a measured-air/surface dew-point screening; inputs limited to 0–60 °C, RH (0,100], derived dew point >= -45 °C. The 2 °C caution margin is an explicit UI assumption, not an NPL standard. No freezing-surface or interstitial moisture prediction.
- `gov-uk-dog-kennel-ventilation`: qualitative ventilation without excessive localised draughts or humidity. Commercial kennel guidance is not a small-house ventilation design standard. ACH = independently measured volumetric flow / independently measured clear volume; no prescribed airflow or vent area.
- `humane-world-pets-cold` and `alleycat-providing-shelter`: adequate space and appropriate shelter volume. Measured minimum chamber dimensions are user-selected geometric filters, not animal-size formulas or welfare certification.
- `alleycat-shelter-gallery`, `alleycatadvocates-winter-shelters`: external shelter examples only, not verified builds of Šapice models.

## Regional reference prices (retrieved 2026-11-29)

Source snapshots are examples, not live quotes; confirm VAT, availability, exact SKU, grade, sheet format and packaging. They are not applied automatically and cannot establish a complete budget.
- Pinoles, OSB/3 Kronospan 2500 × 1250 × 12 mm, 1119 RSD/m²; sales unit 3.125 m² board: https://www.pinoles.com/proizvod/kb12-osb3-125x250/
- Varnica Komerc, OSB 2500 × 1250 × 12 mm, 2280 RSD displayed; verify grade and selling unit: https://varnicakomerc.rs/product/osb-ploca-12mm-2500x1250mm/
- Velog, EPS AF 17gr 30 mm 500 × 1000 mm, 234 RSD/m²: https://velog.rs/termoizolacija
- Stancomp, XPS 30 mm 1250 × 600 mm, 545 RSD/m², sold in 10.5 m² packs: https://stancomp.rs/product?slug=stirodur-3cm
- Domis Enterijeri, XPS 50 mm 1250 × 600 mm, 632 RSD/m²: https://domisenterijeri.com/proizvod/stirodur-5cm-trajno-niska-cena

## Advanced planning tools (2026-11-29)

- `nasa-power-daily`: NASA POWER daily point API, https://power.larc.nasa.gov/docs/services/api/temporal/daily/. Uses gridded daily air-temperature extrema, daily RH, precipitation, mean wind at 10 m and daily irradiation for a selected completed year; excludes invalid/missing data. Grid values are not local readings, design snow loads, wind gusts or a forecast. Explicit coordinate submission only, session cache, JSON import fallback.
- `jrc-eurocode-actions`: https://eurocodes.jrc.ec.europa.eu/EN-Eurocodes/eurocode-1-actions-structures and `jrc-national-parameters`: https://eurocodes.jrc.ec.europa.eu/en-eurocodes-implementation/nationally-determined-parameters. National annexes and local conditions matter. The tool only multiplies independently specified net pressure by relevant area (kPa × m² = kN); does not determine loads, combinations, member capacity, uplift, anchorage or stability.
- `energyplus-zone-balance`: https://energyplus.readthedocs.io/en/v26.2.0/guides/engineering-reference/2.1-basis-for-the-zone-and-air-system-integration.html. Supports the energy-balance principle. The scenario tool uses its own one-node analytical model C dT/dt = H(Tout − T) + Q with piecewise-constant hourly inputs; H, C, Q must be independently determined. Not EnergyPlus, no validated shelter prediction or animal-safe temperature. No automatic heat or solar gain model.
- `mdn-svg-path`: https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/path. SVG parts use 1 unit = 1 mm, individual outlines and round cutouts. Segmented foam blanks require post-joining cuts; no CNC instruction or manufacturing certification.
- Template dimensions are constrained by an explicit project assumption (+0–10%, no shrinking or shallower slope). Not a sourced design limit. Variants are unreviewed drafts from existing single-chamber templates, with new fingerprints, never canonical plans. Geometry audit checks bounding rectangles against the sloping top and other openings; conservative, not a complete assembly collision analysis.

## Local workshop tools (2026-11-29)

- Autodesk DXF reference: https://help.autodesk.com/cloudhelp/2024/ENU/AutoCAD-DXF/files/GUID-748FC305-F3F2-4F74-825A-61F04D757A50.htm — closed lightweight polylines and per-vertex bulge group 42. DXF header uses millimetres (INSUNITS=4). The export is a 2D drawing only, not a machining program; supplier must review tolerances and segment notes.
- MDN Cache API: https://developer.mozilla.org/en-US/docs/Web/API/Cache/put and https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers — service-worker caching pattern, response cloning and lifecycle. Cache limits are project decisions, not guarantees of offline availability.
- Supplier optimizer uses project-defined assumptions: exact package quotes, one supplier per requirement, non-negative fixed shipping costs and integer cents. No live prices or stock claims. Maintenance records are user notes, not inspection standards or validation evidence.

## Advanced local workshop tools (2026-11-29)

- Three.js GLTFExporter: https://threejs.org/docs/pages/GLTFExporter.html — binary GLB export from existing Three.js scene, not engineering certification. Metric coordinates and project-specific panel placements; framing, supports, hardware and weathering omitted.
- MDN WebXR Device API: https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API — immersive AR depends on supported hardware/browser and permission. Local hit-test pose is not a surveyed location or dimension. No new remote service.
- EnergyPlus zone-air heat balance: https://energyplus.readthedocs.io/en/stable/guides/engineering-reference/2.1-basis-for-the-zone-and-air-system-integration.html — physical energy-balance principle. The separate two-node lumped RC implementation is a project approximation, not EnergyPlus. Implicit Euler step comparison measures numerical sensitivity only; independent capacitances, conductances and hourly gains required.
- Offcut planner uses a deterministic rectangular packing heuristic with declared kerf and trim allowances. No global optimality, grain, defect, joint, or supplier claims. Exact material and thickness matching is enforced.

## Local project workflow (2026-11-29)

- ZIP32 STORE is a project implementation of ZIP local records, central directory, CRC-32 and end record; independently read by Python zipfile in isolated testing. Size/path limits are project assumptions, not a full ZIP library. Printable HTML uses browser printing; no PDF generator claim.
- Stock layout order, kerf, trim and rotation permissions are explicitly supplied or project planning defaults. Five ordering heuristics and best-fit linear packing do not prove global optimality, material strength or grain compatibility.
- EPS/XPS options use the existing material library's sourced conductivity and typical thickness metadata. R=d/λ comparison is a layer comparison only; fixed template bounds and clear-space restrictions are project decisions, not construction standards.
- Mass estimates use net geometric volume × user-supplied density. Not total shelter weight or lifting/transport safety. Thermal sensitivity uses H=UA+ψL+χ with independently supplied coefficients and separate exterior absorbed solar power I×A×α. This arithmetic is not a calculation of bridge coefficients, interior gains, overheating, or validated thermal performance.
- Local rescue action, offline document packages and layer playback are workflow aids, not evidence of physical validation.

## Quality and engineering follow-up (2026-11-29)

- University of Illinois TAM 251 beam deflection tables: https://courses.grainger.illinois.edu/tam251/fa2016/BeamDeflectionTables.pdf — simply supported beam, uniformly distributed load, linear elastic small deflection, 5qL^4/(384EI). Inputs must be independently established; no plate, connection or structural capacity claim. Static moment balance is elementary force times perpendicular lever arm, not a code load combination or anchorage assessment.
- Three.js OBJExporter and STLExporter documentation: https://threejs.org/docs/pages/OBJExporter.html and https://threejs.org/docs/pages/STLExporter.html — geometry exports using existing Three.js. Coordinates are converted to millimetres; formats have no dependable embedded unit convention. No MTL, watertightness, printability or engineering certification.
- AABB overlaps are broad-phase diagnostic candidates, not triangle/solid intersection or joinery verification. Bounding-box size is the rendered preview only.
- The 168-hour thermal scenario extends the existing project-defined two-node heat balance and implicit Euler method. Additional conductance is supplied by the user, not inferred ventilation or a safe temperature.
- Pareto, inventory and backup policies are explicit software decisions. No new market data, safety standard compliance or physical validation is claimed.

## Local workshop follow-up (2026-11-29)

- Cargo layout uses project-defined rectangular single-orientation grid with explicit user measurements and optional payload arithmetic. Door check is necessary only; it does not prove passage, securing, safe vehicle loading or legal compliance.
- IndexedDB uses browser-local object stores and transactions. Schema, 20-record/128-MiB bounds and standalone archive page are project decisions. Not durable remote backup; browser may evict local data.
- PDF 1.4 generator uses ASCII text streams, standard Courier, byte offsets and xref table. Isolated sample parsed and rendered with Poppler. Unicode HTML remains the full printable guide; PDF summary does not include CAD drawings or certify fabrication.

## Shelter registry and 3D section follow-up (2026-11-29)

- DENSO WAVE QR Code versions and error correction: https://www.qrcode.com/en/about/version.html and https://www.qrcode.com/en/about/error_correction.html. Restricted version 3-L byte-mode encoding (29 x 29) and fixed mask 0; project-specific payload and four-module border. Isolated matrix comparison with Python qrcode for three IDs matched every module. Level L and fixed mask are project decisions, not outdoor durability or scan reliability guarantees.
- Three.js material clipping and renderer documentation: https://threejs.org/docs/pages/Material.html and https://threejs.org/docs/pages/WebGLRenderer.html. World-space clipping planes affect visualization only, do not generate closed section solids or modify exports. Oriented bounding box diagnostics use the existing Three.js OBB addon and nominal tolerance, not full solid/triangle intersections.
- Local UUID registry and inspection dates are user records, not public tracking, live synchronization, validated prototype evidence or automatic maintenance notifications.

## Offline field inspection and timber schematic (2026-11-29)

- MDN Barcode Detection API: https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector and https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector/detect — limited browser availability, secure context and native image decoding. File selection is explicit, no live camera permission or remote upload. Payload validation and bounds are project decisions, not scanner accuracy guarantees.
- MDN service workers: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers — standalone cache seeding and offline retrieval depend on worker activation and browser retention. Registry read-only page uses same-origin localStorage; no network sync.
- Timber overlay uses existing compiler linear part IDs, profiles and lengths. Positions are labelled schematic assumptions, not authoritative geometry or joint design. No physical placement verification.
- For rectangular extrusions without holes, oriented bounds coincide with the rendered solid before tolerance shrink; other shapes remain bounding candidates. No general triangle/solid collision or structural certification.

## Claims Šapice deliberately does not make

- No "safe to X °C" rating for any model, practical or engineered.
- No U-value when any layer has an unknown λ (`INCOMPLETE` or `UNAVAILABLE` thermal status).
- No thermal calculation for emergency wraps, gapped pallets, open shade structures or platforms. The retrofit advisor (`retrofitPlan`) makes no thermal calculation; the retrofit model treats the existing wall as an unknown layer, so it reports no U-value.
- No live market price guarantee. Budget calculations use user-entered prices; dated external examples are explicitly separate.
- No validation state above `DATA_VALIDATED`. No model has been built or field tested by this project.
