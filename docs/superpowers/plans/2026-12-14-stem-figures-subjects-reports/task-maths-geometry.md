# Task report — maths geometry stem figures

Status: complete. No existing files edited; no registry/facade wiring done (per task scope).

## Files created

- `frontend/src/lib/stemFigures/mathematicsGeometry.ts` — exports
  `MATHEMATICS_GEOMETRY_FIGURES: StemFigureRendererDef[]` (15 entries, subject
  `mathematics`, labels without trailing "Generator"):
  `mathematics_triangle`, `mathematics_rectangle`, `mathematics_parallelogram`,
  `mathematics_trapezoid`, `mathematics_kite`, `mathematics_regular_polygon`,
  `mathematics_angles`, `mathematics_parallel_lines`,
  `mathematics_congruent_triangles`, `mathematics_similar_figures`,
  `mathematics_triangle_centers`, `mathematics_segment_addition`,
  `mathematics_circle`, `mathematics_unit_circle` (400×400),
  `mathematics_polar_graph` (440×440).
- `frontend/tests/stemFiguresMathematicsGeometry.test.mjs` — imports the module
  directly (registerHooks pattern), renders `def.defaults` and `{}` under both
  palettes.
- This report.

## Verification

- `node --test tests/stemFiguresMathematicsGeometry.test.mjs` (workdir
  `frontend`): **48 pass, 0 fail**. Covers: exact type list/labels/square defs;
  non-empty markup; print hex ⊆ {#000000,#ffffff}, no `currentColor`, no
  `var(--stem-cat`, no `<pattern>/<clipPath>/<mask>/<filter>/marker-end/<use`;
  theme no `#000/#111/black`; text x/y inside the authored box; hostile merged
  settings (prototype keys, `<script>` labels, `1e999`, huge rotations/counts,
  hostile rays/lines/points/parts/spans/equations/angles/arcs) produce no
  `NaN`/`Infinity`, no exponent-form numbers in attributes, and escaped labels.
- Extra scratch checks (not shipped): ~45 non-default variant renders across
  all 15 generators (every congruent layout, every similar layout, every centre
  kind, tangent/from circle lines, unit-circle angle view with shaded triangle,
  polar rose/cardioid/lemniscate/line/points/range/beside-graph) — all passed
  the same palette/finiteness assertions. No full suite/build run (per task).

## Port notes

- Defaults are verbatim upstream `settings.ts` defaults (incl. DSL text measures
  like `"3sqrt(2)"`, label modes auto/measure/text/none, marks, `moved` offsets,
  nested rays/lines/points/angles/arcs/equations records), built from the same
  `plain()`/family/per-layout expansions upstream uses.
- Layout logic ported from upstream `solve.ts`/`kinds.ts`/`layout.ts`/`pair.ts`/
  `geometry.ts`/`compose.ts`/`polar.ts`/`read.ts`/`exact.ts`: triangle solver
  (SSS/SAS/ASA/AAS/SSA), quadrilateral kind corners, congruent pair placement +
  shortcut marks, similar-figure point placement, centre geometry
  (circum/in/centroid/orthocentre/midsegment), segment-addition linear solver,
  circle readLines/nodes/arcs, unit-circle exact surd values, polar
  readRow/pieces/trace semantics.
- Expression/measure parsers are pure tokenizer + recursive-descent evaluators
  returning numbers/ASTs only (`parseNumberPure`, polar AST evaluator with
  sin/cos/tan/sec/csc/cot/arcsin/arccos/arctan/ln/log/abs/sqrt, `^`, implicit
  multiplication, π/θ/e). Never `eval`/`Function`.
- Sanitation only via `shared.ts` (`num/text/list/oneOf/point`-style clamping,
  `resolvePaint/seriesPaint/label/lineEl`-style helpers in local form):
  upstream per-field string limits with 400-char backstop, arrays capped
  (512 backstop, tighter upstream maxima), `oneOf`/`Object.hasOwn` guards on
  every enum-keyed lookup (kind, layout, caps, arc draws, colour names,
  label sizes) so prototype keys cannot leak. Renderers are wrapped in a
  try/catch fallback so any settings object, including `{}`, yields markup.
- Colour: palette roles only; categorical via inline `style="stroke:var(--stem-cat-*)"`
  in theme, `#000000` in print. No hard-coded hex in output except through
  `resolvePaint` roles. DOCX-safe subset throughout: explicit hatch/tick/arrow
  polygons, no patterns/clips/masks/filters/markers/use.
- Geometry is letterbox-fitted into the authored box (aspect preserved,
  centred) and labels are clamped inside the box; `moved` label offsets are
  honoured in part-local along/across directions.

## Deliberate simplifications / deviations

- Unsolvable settings draw a fallback figure instead of upstream's error panel:
  triangle measures are re-solved from clamped/normalised angles; quadrilateral
  givens fall back to the kind's sample measures; congruent layout problems
  (overlap side order, HL without a right angle placed) fall back to the
  `separate` layout. Settings are still sanitised verbatim; only the drawing
  degrades.
- Shared shape label placement is a faithful simplification of upstream
  `shapes/layout.ts` (same arc/square/tick/arrow/label semantics, widest-gap
  angle labels via side rays, overlap sliding along the part) without the full
  collision search; labels are clamped into the authored box.
- Angle shading (`SHADES`): theme uses palette categorical fill at reduced
  opacity; print uses black at 0.14 opacity. Circle `faces` shading is not
  drawn (upstream face-finding omitted); arc `draw` modes map to palette:
  bold = ink 4px, blue/red/green = categorical 0/1/2, hidden = arc omitted.
- Similar figures: whole-side (dimension-line) labels are offset further out
  rather than drawn past a dimension line; `swap` mirrors placement.
- Unit-circle chart: uses fixed inside/outside radial stacks instead of
  upstream's grow-until-no-clash loop; dense charts may have closer labels.
- Polar `rGraph: "beside"` is a simplified r-vs-θ panel (axes, ticks, curves)
  rather than the full shared grid layout. Polar guides label `r` at the
  hypotenuse midpoint offset.
- Triangle-centres incenter bisected-angle arcs and orthocentre extensions are
  approximated (trimmed arcs on the bisector, dashed run-ons to the centre).

## Risks

- Fidelity at defaults was checked by assertions and variant renders, not by
  pixel comparison against upstream previews or Word/LibreOffice DOCX renders;
  arc sweep directions and label placement for reflex/thin angles should get a
  visual pass in the integration phase.
- `mathematicsGeometry.ts` is not yet imported by `registry.ts` (out of scope
  here), so these types are unreachable in-app until the integrator adds them.
- The polar expression parser covers the documented row forms; exotic typed
  forms (nested subscripts, `sin^-1` spellings beyond the common ones) parse
  to "problem" rows and are skipped rather than drawn.

## Follow-up: tsc clean-up

Fixed all `npm run build` (tsc) errors reported in `mathematicsGeometry.ts` at
source, with no intended behaviour change: dropped unused imports (`lineEl`,
`resolvePaint`), unused locals (`r1`, `d`/`dflt` in regular-polygon/unit-circle/
polar renders, write-only `rMath` in the unit-circle angle view, dead `capDraw`
helper and unused `mapF2`/`combined2` in similar-figures swap), prefixed the
unused `boxWh` parameter (`_settings`), added missing `return node` and a
definedness guard in the polar product-argument parser, and aligned tuple
annotations (`Pt` on `cPt`/`outDir`/`fitPts`, `as Pt[]` fallback in congruent
triangles, `as Record<string, number>` on the triangle-solver `fromEntries`,
`as readonly string[]` for the `noSquares` filter).

One correction beyond pure typing: the segment-addition part-label direction
(previously `midpoint(<number>, 0)`, which produced NaN coordinates that the
formatters silently clamped to 0) now computes the intended midpoint offset
`Pfig((at[k] + at[k+1]) / 2, 0) + upDir`. Segment part ticks/labels therefore
move from the origin corner to their intended above-line positions; this is
the only intentional runtime-output change.

Verification: `npx tsc -b --force` reports no errors in
`mathematicsGeometry.ts`, and
`node --test tests/stemFiguresMathematicsGeometry.test.mjs` still passes fully
(48 pass, 0 fail).

## Follow-up: prototype-key hardening

Reviewer MINOR: several accumulators assign settings-controlled keys into plain
`{}` records. Where the key passed validation vacuously (circle `angles`/`arcs`
styles: `[].every(...)` is true for a `"__proto__"` key with no `[pl]\d` ids) or
was unvalidated (circle `marks`), assignment could set the local object's
prototype (no global pollution, but fragile). Audited every `= {}` accumulator
and `Object.entries` loop in the file: the user-fed sites are the angles and
parallel-lines `pointsRec`/`angleStyles`, the circle `marksRec`/`angleStylesC`/
`arcStylesC`, and `readMovedMap`'s offset map (`moved` DSL keys). All other
accumulators are keyed by internal constants/validated ids, and all
`Object.fromEntries` sites use internal keys. The seven user-fed records now
use `Object.create(null)`, so a `"__proto__"` key is stored as a harmless own
property and never reaches any lookup that matters; behaviour for valid inputs
is unchanged (lookups are `Object.hasOwn`/direct index/`in`, all of which work
identically on null-prototype records).

Added a hostile test with JSON-parsed `"__proto__"`/`"constructor"` keys in
top-level settings, `angles`, `points`, `marks`, `arcs`, and the `moved` DSL
for every type under both palettes: renders without throwing, output stays
clean (no NaN/Infinity/unescaped script, palette rules hold), and
`({}).polluted` remains `undefined` with `Object.prototype` own keys unchanged.

Verification: `npx tsc -b --force` clean for `mathematicsGeometry.ts`;
`node --test tests/stemFiguresMathematicsGeometry.test.mjs` passes (49 pass,
0 fail).
