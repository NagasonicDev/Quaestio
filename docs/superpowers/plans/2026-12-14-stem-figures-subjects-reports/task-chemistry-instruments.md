# Chemistry instruments chunk — report

Date: 2026-12-14. Status: implemented, tests passing. No commit made.

## Created (only these files)

- `frontend/src/lib/stemFigures/chemistryInstruments.ts` — exports `CHEMISTRY_INSTRUMENTS_FIGURES: StemFigureRendererDef[]`
- `frontend/tests/stemFiguresChemistryInstruments.test.mjs`
- this report

No existing file was edited (`registry.ts`, `shared.ts`, `palette.ts`, the facade,
`package.json` untouched). The new types are therefore not yet reachable through
`stemFigureSvg`; the parent session must wire `CHEMISTRY_INSTRUMENTS_FIGURES`
into `registry.ts` (same one-line spread pattern as economics).

## Types ported (subject `chemistry`)

| type | label | upstream source (chemistry app) | def w×h |
|---|---|---|---|
| `chemistry_volume_reading` | Volume Reading | `volume-reading` (cylinder/buret/beaker, scale.ts, layouts, magnifier) | 505×536 |
| `chemistry_volume_by_displacement` | Volume by Displacement | `volume-by-displacement` (objects.ts, readings.ts; reuses cylinder draw) | 280×570 |
| `chemistry_gas_syringe` | Gas Syringe | `gas-syringe` (syringe.ts geometry, setup flask/stand, magnifier above) | 1039×639 |
| `chemistry_length_reading` | Length Reading | `length-reading` **chemistry version** (ruler + caliper + micrometer in one renderer keyed by `instrument`) | 668×538 |
| `chemistry_mass_reading` | Mass Reading | `mass-reading` (triple-beam riders, digital seven-segment display, pan objects) | 1080×332 |
| `chemistry_temperature_reading` | Temperature Reading | `temperature-reading` (glass scale/layout, digital probe) | 482×704 |
| `chemistry_ph_reading` | pH Reading | `ph-reading` (digital/analog/paper, electrode) | 432×332 |

Settings defaults are verbatim upstream `defineSettings` defaults (incl.
`titleMode`/`title`/`answerKey` from `figureTextFields()`, label modes, span,
views, counts), with the upstream tidy/round rules ported (`fitScale`,
`roundReading`, `fixReadings`, `roundTripleBeam`/`roundMass` equivalents,
`roundGlass`/`roundDigital`, `phRules` rounding, ruler snap + caliper/micrometer
`tidyZero`/`tidyReading`). Def `width`/`height` are the intrinsic layouts at
those defaults plus FigureFrame pads; renderers letterbox-fit the intrinsic
drawing into whatever box is authored (all coordinates baked in box units, so
text x/y stay inside the viewBox at any authored size).

## Approach

Upstream `*Figure.svelte` scenes are reimplemented as primitive lists
(lines/polylines/polygons/rects/circles/text, cubic/quadratic curves sampled to
points — meniscus and ticks are explicit geometry). Whole-instrument and
magnified copies are drawn by the same functions at zoom 1 / magnifier zoom,
with stroke/font scaling via upstream `sizeAt` (and caliper `scaleSizes`).
Magnifiers and the caliper close-up replace upstream `clipPath` with manual
convex clipping (48-gon circle / rect): fills via Sutherland–Hodgman, strokes
via per-segment clipping. Source-circle outlines and outer-tangent connector
lines are drawn as in upstream `Magnifier.svelte`; the caliper close-up keeps
its dashed from-rect connectors.

Colour: palette paints only. Ink/muted strokes and text use palette roles;
liquid tint fills use categorical paints (blue/red/green → series 5/4/1,
gray → muted) at reduced opacity (0.38 theme / 0.16 print) with the surface
stroke at full paint; thermometer column uses the same categorical paint
solid. Instrument surfaces that carry ticks/text/digits use a translucent ink
wash (`fill-opacity`) so ink detail stays legible in both modes (a white
knockout fill via `resolvePaint(..., "fill")` remaps to ink in theme mode and
would swallow the detail); detail-free solid parts (cylinder foot, syringe
lip/stand, balance bases) use that white knockout. Magnifier discs use the
wash for the same reason. Seven-segment digits are ported as ink polygons.
pH paper: theme swatches cycle the 6 categorical paints (wet end uses the
matching index); in print each swatch gets a hatch pattern (direction +
spacing by index) and the wet end repeats its swatch's hatch, so matching
still works monochrome. Micrometer frame stamp text uses white on the dark
pad in print, accent on a pale wash pad in theme.

Title/answer-key follow upstream `FigureFrame` (title top-centre bold,
answer lines below), computed from the ported `answerLine` logic per generator.

## Verification

`node --test tests/stemFiguresChemistryInstruments.test.mjs` (from
`frontend/`) — **25 pass, 0 fail**. Coverage: exact type set/subject; defaults
and `{}` non-empty in both palettes; print hexes ⊆ {#000000,#ffffff}, no
`currentColor`/`var(--stem-cat` in print, no banned DOCX constructs
(pattern/clipPath/mask/filter/marker/use/clip-path) in either mode; theme has
no pure black; every text x/y inside the box at def size and at 480×280;
27 variant settings combos (all instruments/sub-variants: buret, beaker,
magnifier-only, rock/cube/cylinder objects, syringe alone/setup, imperial &
100 cm rulers, caliper whole/magnifier/beams-equivalent close-up modes,
micrometer twin zero-error rows, digital/triple-beam extremes, °F/K, pH
paper 9 and 14, analog ends) render in both palettes without NaN/Infinity;
hostile settings (prototype-polluting enum strings, NaN/Infinity/non-numeric
readings, 5000-char strings, markup in title/captions/jawsLabel) produce no
NaN/Infinity/exponent notation and no unescaped markup; title/answer-key
gating and escaping verified on volume reading. No full suite/build run, per
instructions.

## Simplifications and risks

- Magnifier text is kept only when its anchor point lies inside the circle
  (upstream clips glyphs); numbers near the rim may drop out.
- Omitted upstream-only decoration with no palette-paint equivalent:
  draft-shield reflection streaks, micrometer spindle highlight and thimble
  bevel highlight (all were white strokes). Thimble numbers are drawn
  unsquashed (upstream scales by cos(angle)).
- Cable/tube inner hollow line uses the knockout paint as a stroke: correct
  white in print; in theme it resolves to ink, so cables read as one thicker
  dark cable rather than hollow.
- Ruler rock reach is a hard-coded approximation (`0.02–0.98` of its box)
  instead of upstream's computed `ROCK_REACH`; rock ends may be a few px off
  the exact reading marks on rulers.
- Displacement total height uses `max(before, after)` part heights where
  upstream used `before.height` (identical at defaults); this only guards
  containment when the two magnifier layouts differ.
- Theme liquid/object washes are translucent ink, so tints are subtler than
  upstream's flat greys/colours; print output uses light grey washes rather
  than upstream's exact hex greys (required by the palette rule).
- Def widths/heights were derived from upstream layout math at default
  settings, not measured from a render; letterboxing makes authored boxes of
  any aspect safe regardless.
- TypeScript was not type-checked (node test strips types); a parent-side
  `npm run build` during integration may surface type-only issues, though
  the economics module's patterns were mirrored.
- Follow-up: removed the unused `s` parameter from `lengthAnswer` (TS6133 in integration build); `npx tsc -b --force` now reports no errors in `chemistryInstruments.ts` and the module tests still pass (25/25).
- Reviewer follow-up: `knock()` was misused as a stroke paint on the syringe delivery tube and both instrument cables (`stroke="#ffffff"` in print); replaced with `hollowTubePrims` (knockout-fill ribbon, print #ffffff / theme none, under ink edge strokes, physics.ts pattern) and removed the dead first map in `ellipsePts`; print renders now contain no white strokes, tsc clean for this file, tests 25/25.
