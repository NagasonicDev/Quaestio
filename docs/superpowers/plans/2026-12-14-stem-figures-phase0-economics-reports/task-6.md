# Task 6 Report — Economics generators port

Status: DONE. `frontend/src/lib/stemFigures/economics.ts` stub replaced with `ECONOMICS_FIGURES` (7 defs) + internal graph core (panel axes/gridlines/numbers, curve clipping/sampling, crossings, PCHIP `smoothThrough`, `niceAxis` fitting, shift arrows, braces, callouts, explicit hatch regions). Test file `frontend/tests/stemFiguresEconomics.test.mjs` created; appended to `test:stem-figures` in `frontend/package.json`. No facade change needed (`NormalizedStemFigure` already casts via registry; no widening required). No Python/guide files touched. No commit.

## Per-generator upstream sources (pinned 033f953)

- economics_supply_demand: `generators/supply-demand/{settings,figure}.ts`, `graph/curves.ts`, `graph/fit.ts`, `graph/shifts.ts`, `graph/settings.ts`.
- economics_ad_as: `generators/ad-as/{settings,figure}.ts`, `graph/smooth.ts`, `graph/curves.ts`, `graph/fit.ts`.
- economics_business_cycle: `generators/business-cycle/{settings,figure,model}.ts` (mulberry32 seed, half-cosine swings).
- economics_cost_revenue_curves: `generators/cost-revenue-curves/{settings,figure,model}.ts` (cubic TC costsOf, priceTaker/priceMaker logic ported inline).
- economics_money_markets: `generators/money-markets/{settings,figure}.ts` (STRAIGHT/RESERVES/SPAN constants).
- economics_phillips_curve: `generators/phillips-curve/{settings,figure}.ts` (`modelOf`/`schematicMove`/`movedThrough` ported).
- economics_production_possibilities: `generators/production-possibilities/{settings,figure}.ts` (superellipse + pulled-in Bézier bends, `pointsOf` DSL).
- Shared: `graph/{panel,figure,settings}.ts` concepts, `packages/shared/src/{settings,labelSize}.ts`, `packages/shared/src/graph/{axes,caps}.ts` (lookFields/gridFields defaults expanded verbatim), `examples/license.ts` noted (Apache-2.0 header kept).

Defaults: copied verbatim from each upstream `defaultSettings` (field names, enums, DSL strings incl. schedules/`POINTS`, label words + `*Mode` companions, lookFields ranges/caps/labelSize; money-markets excludes xTitle/yTitle as upstream; ad-as/phillips `xEvery: 2`).

## Simplifications (one line each)

- Panel label placer: fixed heuristics (curve-end/above/beside offsets, clamped to box) instead of upstream collision-placer score search.
- Business cycle: seeded half-cosine swings + sampled turns; phase names at fixed fractions of first/every rise/fall instead of upstream iterative layout; letters assigned in x-order.
- Supply-demand: surplus/DWL regions approximated as straight polygons between points; control brace placed on the price line.
- AD–AS: `full` shift sized by intersection distance (SRAS ×0.5 approx); LRAS-after-shift label not renumbered (first LRAS stays plain).
- Cost-revenue: market side-panel connector simplified; monopolistic excess-capacity callout is a generic leader arrow.
- Money-markets: shift arrows at fixed fractions (no clearArrows avoidance search); upright-supply guides omitted as upstream.
- Phillips: numeric fit approximated with `niceAxis` (no SRPC tail-room iteration); symbol marks (π/u_n) used as upstream.
- PPC: inside/outside points scaled radially (0.6/1.2) without upstream reach/guide-nudge search; steps drawn as dashed staircases with Δ labels.
- Minor gridlines (`minor` setting) not drawn; axis end caps beyond arrows not drawn (defaults are `none`).

## Tests (TDD)

- Red (before implementation): `node --test tests/stemFiguresEconomics.test.mjs` → 21 pass / 1 fail (unknown types coerced to empty `custom`; supply-demand `>D<` assertion failed as expected).
- Green (after): economics file 22/22 pass; combined with the other three stem-figures files 37/37 pass (`node --test tests/stemFiguresEconomics.test.mjs tests/stemFigures.test.mjs tests/stemFigurePalette.test.mjs tests/stemFigureShared.test.mjs`, workdir `frontend`).
- Extra manual checks (temp script, not committed): all 7 defaults contain expected curve/axis labels; hostile settings (`<script>` label/schedule, object values, arity 9999) render escaped without crashing; 15 non-default variants (numeric+shifts+tax/control, recession+callout, letters+shade, market panel, monopoly regulation+both, reserves limited, funds, numeric Phillips srpc, along+longRun, PPC side/together/numeric steps) all start with `<svg` and hex paints ⊆ {#000000,#ffffff}.

## Concerns

- Full `npm run build` not run (per instructions; controller gate) — TS strict errors (e.g. unused vars) would surface there; code was kept free of obvious unused imports/vars but not type-checked.
- Visual fidelity vs upstream previews not screenshot-checked (deferred to Task 7); label placement is heuristic and may collide at small authored sizes or with long custom labels.
- `NormalizedStemFigure.figure_type` is still the legacy union cast in the facade; runtime works via registry but the type does not include new economics types (left untouched per "prefer not touching facade").
- Parallel working-tree changes exist (Task 5 python/guide, skills) — not touched by this task.

## Controller gate fix

- Root cause: `Panel.shiftArrows()` parameter was typed `PanelOpts["box"]` (`AxisRange`, requiring `xStep`/`yStep`), but it only forwards the box to `clipRuns()`, which needs just `{x0,x1,y0,y1}` — schematic draw boxes (supply-demand/AD–AS/money-markets/Phillips) legitimately have no steps. Node tests strip types, so this only surfaced under `tsc`.
- Change (no behaviour change): added `type DataBox = { x0; x1; y0; y1 }` beside `AxisRange` and widened `shiftArrows(..., drawBox?: DataBox)`; removed unused `crMinMC`.
- Verify: `npx tsc -b --force` (workdir frontend) exits 0 with zero errors; combined stem-figures tests still 37/37 pass.

## Reviewer-fix round

1. Axis-title/curve-label overflow: x-title beside-axis condition slack `+30` removed (`xEnd+6+wdt <= ox+cw`); `endLabel` now start-anchors past/at-start labels only when the estimated end fits the canvas, else end-/middle-anchors above the end (fixes "D = MR = AR = P"). Numeric/schematic x-title row moves below the marks row when marks are present, with bottom margin grown (numeric 38→56, schematic 32→46 when an x-title shows) so tick/marks/title rows no longer overlap. Default test expectations unchanged (no existing test conflicted).
2. Market connector: replaced garbled x-expression with `lineEl(mPanel.pix(ePt2).x, mPanel.pix(ePt2).y, panel.pix({x:0,y:firmPrice}).x, panel.pix({x:0,y:firmPrice}).y, ...)` connecting market equilibrium to the firm price axis; removed now-unused `yPix`.
3. Prototype-key lookups: added `shiftShareOf()` validating via `oneOf(v, ["small","medium","large"], "medium")` before `SHIFT_SHARE` lookup (all 6 call sites: supply-demand, AD–AS ×2 + LRAS, money-markets, Phillips, PPC); `labelSize` map and AD–AS `gapShares` now also go through `oneOf`. Remaining `[key]` lookups audited — all keyed by already-`oneOf`-validated enums (shapes, START_AT, prices, KEYS/MM_RESERVES/SPAN/BEND, PPC place/fracs) or internal literals.
4. NaN/Infinity (numeric Phillips `along` + `u2:0`): Phillips fit points filtered to finite x/y; `niceAxis` sanitises non-finite/inverted bounds to a 0-based span and guards its result; `parseAxis.mk` now also rejects non-finite `to`/`step` (falls back to typed defaults). Non-finite B/C points are already skipped by the existing on-graph guard when drawn.
- Tests added to `stemFiguresEconomics.test.mjs`: hostile-settings loop over all 7 types (print + currentColor) asserting no `NaN`/`Infinity` substrings; within-canvas check that every default-render `<text>` x is within `[0, viewBox width]`.
- Verify: `npx tsc -b --force` exits 0; `npm run test:stem-figures` 41/41 pass. No shared.ts/legacy.ts edits; no existing test expectations changed.
