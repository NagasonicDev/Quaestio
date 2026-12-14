# Mathematics shapes + editors — chunk report

Status: done. Created only the three files for this chunk; no existing file edited.

## Files

- `frontend/src/lib/stemFigures/mathematicsShapesEditors.ts` — exports `MATHEMATICS_SHAPES_EDITORS_FIGURES: StemFigureRendererDef[]` with the 11 types
  `mathematics_composite_shape`, `mathematics_composite_3d_shape`, `mathematics_transformations`,
  `mathematics_network_diagram`, `mathematics_unit_cubes`, `mathematics_prism`, `mathematics_cylinder`,
  `mathematics_pyramid`, `mathematics_cone`, `mathematics_net`, `mathematics_sphere`
  (subject `mathematics`, human labels). Header: `// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md`.
- `frontend/tests/stemFiguresMathematicsShapesEditors.test.mjs` — direct-module tests (registerHooks pattern).
- This report.

## Upstream mapping (pinned commit 033f95309377deca29fb8090ff52742331ec7e04)

- `prism` / `cylinder` / `pyramid` / `cone` / `sphere` (incl. `hemisphere` under sphere): one shared implementation,
  `apps/math/src/lib/generators/3d-shape/{settings,layout,solve}.ts` + `Shape3D.svelte`, dispatched by `kind`
  (each generator folder's `Preview.svelte`/`Generator.svelte` is just `<ShapePreview kind="…"/>`).
  Per-kind defaults are upstream `SHARED_DEFAULTS` + `OPENING[kind]` verbatim (pyramid opens 6×6).
- `net`: `apps/math/src/lib/generators/net/{settings,layout,cubes,solve}.ts` + `Net.svelte`; defaults verbatim
  (`hyp`/`slant`/`slantW` labels start as `measure`).
- `unit-cubes`: `apps/math/src/lib/generators/unit-cubes/{settings,layout}.ts` + `UnitCubes.svelte`; defaults verbatim.
- Editors (state is the settings; no `settings.ts` upstream):
  - `composite-shape`: `apps/math/src/lib/editors/composite-shape/{composite,figure}.ts`; defaults = its `starter('l-shape')`
    with `unit: 'm'` and every first-loop side labelled `measure`, exactly as its `Preview.svelte` builds (fixed piece ids `p1`/`p2`).
  - `composite-3d-shape`: `apps/math/src/lib/editors/composite-3d/{model,draw,solid,presets}.ts`; defaults = `starterFigure()`
    (8×4×3 box + 3×4×4 box on its top-left) + `measureEdges` labels, as its `Preview.svelte` builds.
  - `transformations`: `apps/math/src/lib/editors/transformations/{drawing,transform,figure}.ts` + `$lib/grid` settings;
    defaults = `starterDrawing()` (triangle reflected over the y-axis, grid −10…10) with fixed step id `s1`.
  - `network-diagram`: `apps/math/src/lib/editors/network-diagram/{network,figure}.ts`; defaults = `exampleNetwork('spanning-tree')`
    (its directory-card example).

## How each renderer works (all `(settings, width, height, palette) => inner SVG string`, total for `{}`)

- Sanitising everywhere via `shared.ts` helpers + local caps: arrays sliced to ≤512 (`list`), strings ≤400
  (`strOf`; upstream's own tighter caps kept where upstream has them, e.g. network vertex names 12, composite-3d unit 12),
  numbers finite-clamped, enum lookups via `oneOf` before any plain-object access, settings records read through a `Map`
  so `__proto__`/`constructor` keys are inert. Output numbers go through a clamping formatter (no exponents).
- Measure strings (`"12"`, `"5/2"`, `"3sqrt(2)"`) are read by a small safe recursive-descent parser
  (numbers, `+ - * / ^`, parentheses, implicit multiplication, `sqrt`, `pi`/`π`, `√`) — numbers only, never eval.
  Invalid/non-positive measures fall back to the upstream default for that part (instead of upstream's "problem" blank state).
- Colours only from the palette: ink for structure, `seriesPaint` categoricals locally wrapped in `paintChunk`
  (`style="fill:var(--stem-cat-N)"` in theme mode, `#000000` in print). White `#ffffff` appears only as a print-mode
  face knockout (unit-cubes faces, net tabs, composite piece fills). No `pattern`/`clipPath`/`mask`/`filter`/markers/`use`;
  hatching is explicit clipped lines, arrowheads explicit polygons, clipping is manual segment clipping.
- Every figure is letterboxed (aspect preserved, centred) into the authored box with margins for labels.

Per type:

- **Prism/cylinder/pyramid/cone/sphere** — upstream layout ported: 3D corners/faces/circles projected with the
  oblique (prisms/pyramids) or from-above (round shapes) `flat()` map, scaled to the upstream 420×300 fit box;
  face-normal visibility (`normal · view`) decides hidden edges; ovals split hidden/visible per upstream; hidden
  edges dashed and dropped when `hidden:false`. Extras (heights, radius/diameter, slant, apothem, triHeight foot,
  lean/edge for oblique), right-angle squares, corner names, and part labels (`auto`/`measure`/`text`/`none`,
  typed vs solved, `moved` offsets) follow upstream `layout.ts`. Solved measures (hypotenuse, apothem,
  height-from-slant, oblique edge/lean) follow upstream `solve.ts`.
- **Net** — upstream `unfold()` ported (prism row + caps, pyramid fan, cylinder rectangle + circles, cone sector + circle,
  cube nets via upstream `foldCube`); fold edges dashed/solid per `fold`, cut edges solid; edge labels pick upstream's
  best-scoring cut edge per part; inner radius/slant/apothem/triHeight lines, right-angle squares, face names/areas,
  cone sector angle. `showShape` draws the folded solid beside the net reusing the 3D builder (upstream `solidFigure`).
- **Unit cubes** — upstream `cellsOf`/`counted` fills (`all`/`layers`+column/`edges`), face culling against neighbours,
  back-to-front faces, box edges (hidden three dashed, omitted entirely when `fill:'all'` as upstream), count/length
  edge labels, blank-line/`?` missing edges, highlight tinting.
- **Composite shape** — upstream `placeAll`/`outline` ported (pieces mounted on parent sides, seams removed, loops chained,
  straight sides joined, semicircle/quarter arcs). Draws outline loops (or per-edge when styled), side ticks/parallel
  chevrons, side length labels, corner/exterior angle marks + labels + shaded wedges, corner point dots/names,
  extra lines resolved through upstream point kinds (corner/spot/mid/foot/cross/arc) with ticks, labels, right-angle
  squares and ray caps, semicircle radius/centre/arc text, piece shading (categorical in theme, white + explicit
  hatching in print), whole-figure `turn`, and `moved` label offsets.
- **Composite 3D shape** — upstream `placeAll` (quarter-turn rotations, attach faces, cut depth clamping) and
  `viewOf` (front oblique / corner / camera, `orient`, side, from-above/below, angle auto 45°/90°) ported.
  Each piece's wireframe features (edges, rims, silhouette generators, sphere outline) are classified per segment:
  buried inside another piece → omitted; face normal facing the viewer (flipped for cuts) → solid; otherwise hidden
  dashed (subject to `hidden`/`unseen`). Height/radius/diameter/slant extras, beside/dimension labels with
  `moved` offsets, overall measures, and the unit-cube grid (`cubes`) follow upstream `draw.ts` semantics.
  Defaults' labels are computed with an upstream-`measureEdges`-equivalent pass over those labelables.
- **Transformations** — upstream `apply`/`imagesOf`/`primed` ported; shown-shape filtering (`show.preimage/images/between`),
  per-step looks (colour → categorical paint, dash/width), reflection lines with end arrowheads, rotation/dilation
  centres, translation arrows, point labels (name + optional coordinates, `moved` offsets). Grid from the drawing's
  grid settings (ranges/steps parsed with the safe parser, blocks capped at 50), drawn with the authored box;
  shapes clipped manually to the plot box; `xLabel`/`yLabel`/titles honour text/blank/none modes.
- **Network diagram** — upstream curve layout ported (multi-edges bow as quadratic arcs, loops placed in the widest
  gap with upstream open-angle clamping), arrowheads trimmed at the target dot, highlight width 5 / dashed support,
  vertex names and edge weights placed by a collision search against segments/dots/labels/loop interiors.

## Editor / fidelity simplifications (recorded per spec)

1. **Label placers**: upstream's collision placers (`placeLabels`, grid `placer`, network figure's full scoring) are
   replaced by simpler deterministic placement (beside-segment away from centre, first-fitting of the upstream candidate
   spots). `moved` offsets are honoured where upstream stores them (3D shapes, net, composite shape, composite 3D,
   transformations). Labels are horizontal (upstream rotates some along their edge) and rendered as plain escaped text
   (upstream lays out caret math: subscripts/√ glyphs are approximated by `prettyMeasure` text replacement).
2. **3D shapes / net**: arcs are sampled polylines instead of upstream `A`-command paths (visually identical, transformable
   for the net's beside-solid). Invalid measure combinations fall back to defaults instead of upstream's problem state.
3. **Net glue tabs**: trapezoids on glued cut edges without upstream's overlap-avoidance pass.
4. **Composite shape**: interior angle fans at extra-line crossings are not drawn (only outline-corner and exterior
   angles); ray run-on length is a fixed 40 page units past the line end instead of upstream's exit-along-outline
   computation; seam lines are not drawn separately from the extra lines that coincide with them.
5. **Composite 3D**: upstream's per-bit surface probing (`solid.ts` planes + `status()`) is approximated by
   face-normal classification + buried-in-another-piece (oriented bounding box) segment tests; `fill`-container
   measures are not expanded; `seams` has no seam-only features to toggle; sphere equator ellipse is not drawn
   (outline great circle only); leader lines for dragged labels are omitted.
6. **Transformations**: grid is a faithful simplified rendering of upstream `$shared/graph/Grid.svelte` (no rotated
   y-title; axis titles horizontal; caps are arrowheads whenever the cap setting is not `none`); point-label search
   checks plot bounds only, not every grid number box. Translation arrows whose endpoints fall outside the grid are skipped.
7. **Network**: label search uses upstream's candidate sets and cost shape but a capped hit count and near-window
   prefiltering (upstream counts all hits); curves are sampled polylines rather than `Q`/`C` path commands.
8. **Empty editors**: `{}`/empty state renders a dashed empty frame instead of upstream's blank canvas, so every
   renderer returns a valid non-empty figure (registry contract).
9. Settings that upstream's `tidy*` store-readers would drop wholesale (e.g. composite `problem()` overlaps) are kept
   and placed where placeable; only structurally unreadable entries are dropped.

## Tests

`node --test tests/stemFiguresMathematicsShapesEditors.test.mjs` (from `frontend/`): **69 pass, 0 fail**.

- Exact type list, subject and labels; defaults and `{}` under both palettes render non-empty inner SVG.
- Print: hex ⊆ `{#000000, #ffffff}`, no `currentColor`, no `var(--stem-cat-`, no banned DOCX-unsafe features.
- Theme: no `#000`/`#111`/`black`.
- Hostile settings (script labels, `1e308` coords/measures, `__proto__` keys via `JSON.parse`, 600-piece arrays):
  no `NaN`/`Infinity`/exponent-like numbers, no unescaped `<script>`, no prototype pollution, all numbers finite
  even at a 120×80 box.

Additionally sanity-checked (not in the test file): variant settings (hemisphere/bowl, oblique prism/cylinder,
regular-base pyramid from slant, cone from slant, all cube nets via `cubeNet: 11`, net `showShape`/`shade`/`tabs`,
unit-cubes layers/edges/blanks, multi-step transformations, network loops/directed/dashed edges, composite-3d
camera view and cylinder+sphere stack, composite-shape semicircle with radius/centre and a ray extra line) all
render finite, in-box output with the expected labels (`5 cm`, `4 cubes`, `5 m`…`8 m`, primed `A′`, weights).

## Risks / notes for integration

- `registry.ts` wiring is the integrator's job (not touched here). Defs carry `width`/`height` intrinsic defaults
  (480×340 shapes, 520×400 net, 520×520 transformations, 560×350 network, 480×320 composite shape).
- Composite-editors' `sides`/`angles`/`labels` keys are derived from the upstream layout (outline edge keys
  `p1:2#0`, composite-3d edge keys `e:<piece>#<index>`), so bank JSON authored against upstream editor state
  should line up; composite-3d labels stored by upstream's full `drawFigure` may use merged-edge keys
  (`e:p1#2+p1#5`) that this port's per-feature keys won't match — such labels would be ignored rather than misplaced.
- Measure text rendering is plain text (no caret typesetting); acceptable fidelity trade-off, noted above.

## Follow-up: tsc fixes (integration build)

Type-only fixes, no behaviour change: unused `fi` parameter renamed `_fi` (net `facePaint`), unused `nMinX`
removed (net solid placement), explicit `end: V` annotation in the composite outline loop, unused `CSPoint`
type deleted, and the half-cylinder end-pair loop annotated `Array<[number, V3]>` (narrowest correct tuple
type for the `[z, normal]` pairs, runtime values unchanged — `z` stays `number`, `en` stays `V3`).

Verified: `npx tsc -b --force` (from `frontend/`) reports **zero errors in
`mathematicsShapesEditors.ts`** (one pre-existing error remains in `mathematicsGeometry.ts`, another chunk's file,
untouched here); `node --test tests/stemFiguresMathematicsShapesEditors.test.mjs` still **69 pass, 0 fail**.

## Follow-up: escaping audit (reviewer MINOR)

The transformations point-label `<text>` now routes `text-anchor` through shared `attr()` and both text bodies
(vertex name, coordinates) through shared `esc()` (replacing the hand-rolled partial replaces); `esc` added to the
shared import. Full-file grep for raw `="${…}"` attribute interpolations found one more of the same kind —
`stroke-linecap` on transformation shape segments — now also through `attr()`. Every other attribute interpolation
in the file already goes through `attr()` (paints, dash arrays) or the finite/clamp `fmt()` formatter (all numeric
coordinates, `points` lists, widths, radii); those were left unchanged. No behaviour change for internal-enum values.

Verified: `npx tsc -b --force` reports zero errors in `mathematicsShapesEditors.ts`;
`node --test tests/stemFiguresMathematicsShapesEditors.test.mjs` still **69 pass, 0 fail**.
