# Biology stem-figures port — task report

Status: complete (code + tests), not committed, registry not wired (per brief: `registry.ts` untouched).

## Files created

- `frontend/src/lib/stemFigures/biology.ts` — exports `BIOLOGY_FIGURES: StemFigureRendererDef[]` (11 defs, subject `"biology"`), header `// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md`.
- `frontend/tests/stemFiguresBiology.test.mjs` — imports `biology.ts` directly (registerHooks pattern, both palettes via `stemFigurePalette`).
- This report.

No existing file was edited.

## Types

`biology_population_growth`, `biology_punnett_square`, `biology_pedigree`, `biology_cladogram`,
`biology_predator_prey`, `biology_enzyme_activity`, `biology_dna_protein_synthesis`,
`biology_photosynthesis_rate`, `biology_osmosis`, `biology_gel_electrophoresis`,
`biology_micropipette_reading`. The four `off: true` entries (cell-diagram, cell-division,
food-web, microscope-field-of-view) are not ported.

## Approach

- Settings defaults are a verbatim port of each upstream `settings.ts` (incl. `defineSettings`
  fix-ups: Punnett unparseable cross → starting cross per kind/dominance, dihybrid forced
  complete dominance, blanks bitmask; pedigree generations/seed rounding + single A–Z letter;
  micropipette volume tidied to the chosen pipette's steps/range; osmosis `three` view coerced
  to `both` off-cell; predator–prey default rates computed from the default hare/lynx pair via
  the ported Lotka–Volterra `ratesFor`; cladogram/gel JSON trees/lanes tidied by ports of
  upstream `tidyTree`/`tidyLanes` (MAX_TAXA 16, labels ≤40; lanes 2–12, bands text ≤160) with
  the upstream default tree (vertebrate ladder) / scenario-0 lanes as fallback).
- Model/layout logic ported per generator: population growth ODEs (logistic/exponential/
  overshoot lag-Heun/crash RK4, inflection, phases, seeded census); Punnett cross parser
  (superscript/subscript/Unicode pastes, X-linked, complete/incomplete/codominance), gametes,
  phenotype classes, ratios (ratio/percent/fraction, daughters/sons split), shading patterns
  as explicit lines/dots (no `<pattern>`); pedigree family DSL parser, genotype-elimination +
  likelihood/`tellsMode`, seeded `randomFamily` (mulberry32, deterministic — no `Math.random`
  anywhere; `settings.family` wins when it parses), tidy-tree layout, symbols (carrier
  half/dot, deceased slash, proband arrow), key; cladogram t/d placement for diagonal and
  rectangular styles, trait ticks/labels (names/blank-with-number/ticks), node numbers;
  predator–prey RK4-on-logs simulation, extremes/period/lag, fitted axes, phase plane with
  direction arrowheads; enzyme temperature/pH/Michaelis–Menten models, Vmax/½Vmax/Km marks;
  photosynthesis limiting-factor model + imagined chamber RK4, saturation/compensation;
  DNA sequence reading (written ends, T/U normalisation, ≤36 bases), translation, seeded
  blanks/mistakes, codon chart; osmosis tonicity/outcome model, all five scenes (blood/plant/
  beaker/U-tube/bag) as polygons, seeded single-disc scatter, solute scale/counts, water &
  solute arrows, key; gel log migration with crowded ends, ladder band data, merged bands,
  electrode badges, mm ruler; micropipette models/digits/decimal line, part labels.
- Graphs (population, predator–prey, enzyme, photosynthesis) use a lean in-file panel modelled
  on `economics.ts` (clipped polylines, dashed guides, explicit cap polygons, tick labels,
  word labels with blank-line mode). Shape-only axes draw no numbers; numbered axes use the
  typed ranges or upstream-style fitted ranges (`niceAxis`, predator `fitSpan`/`fitHeights`).
- Non-graph figures are laid out in upstream intrinsic coordinates and letterbox-fitted into
  the authored box (`framed()` helper, also rendering the FigureFrame title/answer-key lines).
  Intrinsic sizes are declared on the defs (e.g. pedigree portrait 560×640, osmosis three-up
  1180×400, micropipette 180×620).
- Sanitisation: every field goes through `shared.ts` `num`/`oneOf` with upstream min/max,
  strings sliced to upstream per-field limits (400 backstop; DNA `seq` 400 then ≤36 bases;
  families/lanes/trees via the tidiers), arrays capped (512 backstop), enum lookups validated
  before any record access (prototype-safe), parsers pure (no `eval`). Colour names map to
  palette series/currentColor; print mode emits only `#000000`/`#ffffff`. Number formatting
  expands exponent notation, so hostile `1e308` cannot leak `e+308`, `NaN` or `Infinity`.
- DOCX-safe subset throughout: no patterns, clipPaths, masks, filters, markers or `<use>`;
  arrowheads/shading are explicit geometry. The upstream gel glow blur is omitted (see below).

## Verification

Only the prescribed command was run (after the final edits):

```
node --test tests/stemFiguresBiology.test.mjs   (in frontend/)
→ 25 tests, 25 pass, 0 fail (~0.7 s)
```

The suite asserts, for `def.defaults` and `{}` under both palettes: non-empty output; print-mode
hex ⊆ `{#000000, #ffffff}` with no `currentColor`/`var(--stem-cat-` and no banned elements;
theme mode has no pure black and no banned elements; pedigree defaults render identically
twice; and a hostile settings object (markup in seq/parents/names/labels/titles, `1e308`
numbers and axis strings, `__proto__`/`constructor` enum values via `JSON.parse`, a 1000-lane
array, a 600-taxon tree) renders escaped (`&lt;script&gt;`) with no `NaN`/`Infinity`/exponents
for every type in both modes.

## Simplifications and concerns

- Label placement: the upstream collision `placer` is not ported. Graph labels (K line,
  inflection/optimum/denatured, saturation/compensation, lag/period spans, phase band) use a
  fixed candidate-spot list clamped inside the plot; crowded custom labels may overlap curves.
  Cladogram's crowded-label respreading loop is likewise omitted (single layout pass).
- Axis end caps are drawn as explicit polygons at the grid edge instead of upstream markers
  extending 20 units past the grid; default caps are `none` almost everywhere, so defaults are
  unaffected.
- Predator–prey `simulate` step cap lowered from upstream 200,000 to 20,000 (commented
  `shortcut:` in code) and curves down-sampled for drawing; stiff hostile rates therefore
  deviate from upstream numerically but stay bounded/clipped. Lag/period arrows use a fixed
  height above the peaks instead of upstream's clearance search.
- Osmosis particles are single discs only (upstream `scatterIn` generalised to joined
  particle kinds, which osmosis never uses — solutes are single discs there too); scatter
  seeds/counts and the scale logic follow upstream. Plant-cell interior particles sit in the
  vacuole region only, as upstream.
- Gel `glow` look: the SVG blur filter is DOCX-unsafe and dropped (flat white bands). In theme
  mode the glow gel background is palette ink (`currentColor`), so in dark mode the gel is
  light and white bands lose contrast — print mode is unaffected (white gel, black bands).
  DNA base tints and osmosis/pipette tints use categorical paints at reduced opacity in theme
  mode and collapse to black/white in print, per the colour rule.
- Population census table: column grouping follows upstream logic but table geometry is
  recomputed against the authored box rather than upstream's intrinsic size; with the table on
  and many counts the groups extend right and the whole figure letterboxes via the panel width.
- Editor-only behaviour is excluded by design: pedigree person editing, cladogram tree editor,
  DNA shuffle buttons, drag points. Pedigree renders the settings/default (seeded) family only.
- Not done (per brief): no `registry.ts`/`stemFigures.ts` wiring — `BIOLOGY_FIGURES` is not yet
  reachable from `stemFigureSvg`/`stemFigureDefaults`; integrator must add it to the registry
  loop alongside legacy/economics. No build, full test suite, screenshot QA, DOCX sample, or
  Python-validator fixture was run; the new types are therefore unexercised through the facade
  and `normalizeStemFigure` defaults path (def width/height are set, so that path should work
  unchanged once registered). TypeScript type errors would not be caught by `node --test`
  (types are stripped); a `tsc` pass at integration time is advisable.

## Follow-up: integration type fixes (2026-12-14)

Fixed at source in `biology.ts` only, no behaviour change: removed three dead declarations
(`intVal`, the unused photosynthesis `names`, osmosis `paintFor`, and the unused `TOP` in
`oBagScene`); cast the predator–prey census index (`c[key as "prey" | "predators"]`) and the
enzyme fitted-axis lookup (`(fitKey as Record<string, unknown>)[k]`); underscore-prefixed four
unused callback parameters; made pedigree `tidyPerson` generic (`<P extends Person>(p: P): P`)
so the `Member` spread at the tidy call site typechecks with the same runtime shape.

Verified: `npx tsc -b --force` from `frontend/` reports no errors in `biology.ts` (5 error
lines remain in other files); `node --test tests/stemFiguresBiology.test.mjs` still passes
25/25.

## Follow-up: white-stroke blocker (2026-12-14)

Reviewer blocker fixed: every white halo stroke in `biology.ts` is replaced by a filled
knockout shape behind the paint/ink stroke — enlarged filled circles/polygons behind marker
dots, phase-plane arrowheads, peaks, letters and key markers (`haloPoly`), and filled ribbon
polygons behind the osmosis membrane dashes and leader lines (`ribbonPoly`). A single
`knockoutFill(pal)` helper now supplies all white fills as well (print `#ffffff`, theme
`"none"`, the `physics.ts` precedent): panel dots, census/points/square markers, Punnett key
swatches, DNA boxes/beads, osmosis discs/solution/cell/bag/blank-arrow box, gel body/wells/
blank electrode/ruler, and micropipette body/tip/window. Remaining literal `#ffffff` fills are
deliberate reversals on filled shapes, never strokes: glow-gel bands (theme), electrode badge
glyphs, osmosis charge text and plant nucleolus on dark discs, plus the pedigree/cladogram
conditional fills that already encoded the same print-white/theme-none rule.

Verified: `npx tsc -b --force` clean for `biology.ts`; `node --test
tests/stemFiguresBiology.test.mjs` passes 26/26. The test now parses every `stroke=` value in
print renders (must be `#000000` or `none`, and no `stroke:#ffffff` via style) and asserts no
white stroke in theme mode, including variant renders (predator census/phase/peaks,
photosynthesis points/letters/gases, osmosis beaker/U-tube/plant, enzyme substrate marks) that
previously carried the white halo strokes.
