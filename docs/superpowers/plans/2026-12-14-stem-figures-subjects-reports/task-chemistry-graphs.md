# Task report — chemistry graphs (stem figures port)

Status: complete. One disjoint chunk of the approved port in
`docs/superpowers/specs/2026-12-14-stem-figures-library-design.md`, from the pinned
upstream clone `teacherdotdev/stem-figures` @ `033f95309` (Apache-2.0).

## Files created (only these)

- `frontend/src/lib/stemFigures/chemistryGraphs.ts` — exports `CHEMISTRY_GRAPHS_FIGURES`
  (8 `StemFigureRendererDef[]`, subject `"chemistry"`). Header:
  `// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md`.
- `frontend/tests/stemFiguresChemistryGraphs.test.mjs` — imports the module directly
  (registerHooks pattern), 42 tests.
- This report.

No existing file was edited (registry.ts / shared.ts / palette.ts / facade / package.json untouched;
the parent session still needs to wire `CHEMISTRY_GRAPHS_FIGURES` into `registry.ts`).

## Types ported

| figure_type | upstream generator | settings/defaults source |
|---|---|---|
| `chemistry_titration_curve` | `titration-curve` | `settings.ts` + `curve.ts` (charge-balance pH solver, LM fit for key-points source) |
| `chemistry_heating_cooling_curve` | `heating-cooling-curve` | `settings.ts` + `curve.ts` (6 substances, lengths/properties sources, supercooling) |
| `chemistry_phase_diagram` | `phase-diagram` | `settings.ts` + `phase.ts` (7 NIST substances, units, bend fitting) |
| `chemistry_potential_energy_diagram` | `potential-energy-diagram` | `settings.ts` + `profile.ts` (smoothstep profile, catalysed TS, levels DSL) |
| `chemistry_bond_energy_curve` | `bond-energy-curve` | `settings.ts` + `morse.ts` (Morse curve, length units) |
| `chemistry_equilibrium_graph` | `equilibrium-graph` | `settings.ts` + `model.ts` + `reactions.ts` (extent bisection + RK4 approach, 7 reactions, 3 stresses) |
| `chemistry_half_life_graph` | `half-life-graph` | `settings.ts` + `decay.ts` + `isotopes.ts` (17 isotopes, unit conversion, daughter) |
| `chemistry_rate_law_graphs` | `rate-law-graphs` | `settings.ts` + `kinetics.ts` (orders 0/1/2, seeded scatter, data table) |

Settings defaults are the upstream field fallbacks verbatim (including the shared
`gridFields` ranges/titles/caps/minor/labelSize, and each generator's unit-following
title transforms), sanitised at render time through `shared.ts` helpers with the
upstream per-field limits (numbers clamped to their `number({min,max})` ranges,
strings sliced: titles/labels 120, names 40, species 20, stress/key text 40→400 backstop,
arrays capped at 512 via the levels parser). Unknown enums fall back to the upstream
default via `oneOf` (prototype-safe: no plain-object lookup on unvalidated keys —
object tables are only indexed after `oneOf` validation or with internal constant keys).
Parsers are pure: the potential-energy `levels` DSL (`"50_150_20"` or number[]) and
formula key-text (`N_2`, `Fe^{3+}`) are converted to plain/super-/subscript text; nothing is
eval'd or interpolated unescaped (`label()`/`esc` handle all text).

Titration key-point defaults are computed at module load from the ported chemistry
(the upstream `ph()` rounding): `startPH 2.88, eqMl 25, eqPH 8.73, endPH 12.52`.

## Rendering approach

- A compact graph panel is mirrored locally from `economics.ts` (Liang–Barsky manual
  clipping to the plot box — no `clipPath`; explicit arrowhead polygons — no markers;
  gridlines at reduced opacity; tick numbers; axis marks; text/blank-line label modes).
  Unlike the economics panel, the x-axis title is centred under the plot and every
  label's x is clamped by estimated text width so the whole string stays inside the
  panel box (the axis-title overflow the economics reviewer found).
- Colours only via palette paints: `seriesPaint(pal, i)` for curve series (local
  `paintChunk` emits `style="stroke:var(--stem-cat-N)"` in theme mode), `pal.ink` for
  axes/arrows. Print mode is therefore pure `#000000` (white only as knockout would be
  allowed but is not needed); series stay legible monochrome via the upstream dash
  sets (solid / `12 7` / `3 5`), dots, labels and positions — never colour alone.
- DOCX-safe subset throughout: no pattern/clipPath/mask/filter/markers/use; hatching
  is not needed by these 8 (phase regions are labels, not fills).
- Label modes ported semantically: titration eq/half marks (guides/dot/none ×
  text/blank/none), heating segment/plateau/point labels + corner letters, phase
  region/point/curve/axis-value/normal-point modes incl. the seeded letter shuffle,
  potential-energy arrow labels (symbol/value/mark letters-or-numbers/blank/none) and
  level labels, bond guide labels (values/words/blank) + repulsion/attraction regions,
  equilibrium species labels beside lines + stress words above the grid (auto-text
  follows the stress, as upstream), half-life guide labels (times/T½…/blank) + daughter,
  rate-law guide labels + fitted axes + optional data table under the graphs.

## Simplifications vs upstream (visual semantics kept, placement simplified)

- Upstream's collision placer (`$shared/graph/labels`), rotated along-curve boundary
  text, and below-graph keys are not ported: labels are placed at fixed semantic
  anchors (beside points/arrows/segments, at line ends, stacked legend text top-right
  for multi-curve half-life/bond graphs) and clamped inside the box. Curves, guides,
  dots and label *content/modes* match upstream at defaults.
- Sample counts reduced where invisible: Morse 240 (upstream 400), half-life and
  rate-law curves 160 (400). Titration (400+90 near equivalence), phase (60/40),
  potential smoothstep (60/half-step) and equilibrium (720-wide sampling) keep
  upstream counts.
- Equilibrium RK4 approach has a 5,000-step-per-segment safety cap (upstream
  200,000): defaults settle in far fewer; the cap only truncates pathological
  settings so hostile input stays fast (shortcut: raise the cap if a legitimate
  slow approach ever needs finer resolution).
- Potential-energy ΔH-arrow x placement approximates upstream's text-width-driven
  products run with a fixed 32px cell estimate.
- Minor gridlines (`minor`) and axis end-cap styles are stored in defaults but not
  drawn (axes always get triangle arrowheads, as in the economics panel); the
  `color`/`catColor` name settings map to `seriesPaint` indices per the palette rule.
- Answer-key/screen-reader text (`answerLines`/`describe`) is not rendered (no such
  surface in Quaestio's renderer contract).

## Verification

- `node --test tests/stemFiguresChemistryGraphs.test.mjs` (from `frontend/`): **42 pass, 0 fail**.
  Per type: registered/subject/defaults; non-empty inner SVG from defaults and from `{}` under
  both palettes; print hex ⊆ `{#000000,#ffffff}` with no `currentColor`/`var(--stem-cat`;
  theme output free of `#000`/`#111`/`black`; no banned DOCX-unsafe elements.
  Hostile-settings sweep (proto keys, NaN/Infinity, `<script>` labels, bad ranges merged
  over defaults and standalone) under both palettes: no `NaN`/`Infinity`/exponent
  notation, no unescaped script. Every `<text x>` in default renders lies within `0..width`.
- Extra spot checks (scratch script, not shipped): alternate modes all render sanely
  with in-box text — titration points-source (weak/strong), cooling+supercooling,
  properties-scaled heating, CO₂ phase diagram with isobar/supercritical, custom
  numbered phase diagram, catalysed / level-style / two-step / shape-only potential
  diagrams, 3-bond guides, equilibrium with 3 stresses and the FeSCN³⁺ system,
  3-isotope half-life with daughter, rate-law orders 0/1/2 with seeded points, guides
  and data table; 200×120 boxes also keep all text x in range. Default outputs contain
  the expected labels (e.g. “Equivalence point”, “Melting/Boiling”, “0 °C/100 °C”,
  “Triple point”, reactant/product/Eₐ/ΔH, NH₃ species labels, `[A] (M)`, `ln[A]`, `1/[A] (M⁻¹)`).
- Full suite/build not run (per task instructions); no commit made.

## Risks / notes for the integrating session

- `registry.ts` must import and spread `CHEMISTRY_GRAPHS_FIGURES` (not done here, per scope).
- Equilibrium defaults render in ~20 ms; hostile extreme starts/K are bounded by the
  step cap above but remain the slowest renderer.
- In theme mode, series-coloured *text* labels fall back to ink `currentColor`
  (`shared.ts` `label()` resolves the categorical `var()` paint to ink); series lines,
  dots and arrows keep their categorical colours via the local `paintChunk`.

## Follow-up fix (integration TS6133s)

Removed genuinely unused declarations from `chemistryGraphs.ts` (grep-confirmed, no
behaviour change): `fmtNum` alias, `formulaPlain`, the phase-diagram `sublV` variable
(and its two assignments), and — cascaded from it — the dead `fitted`/`niceAxis`
helpers whose only caller was `fitted`. Verified: `npx tsc -b --force` from `frontend/`
reports no errors in `chemistryGraphs.ts` (exit 2 overall from other files' errors,
out of scope), and `node --test tests/stemFiguresChemistryGraphs.test.mjs` still
passes 42/42.

## Follow-up fix (exponent-notation leak)

`numText` used `String(Number(v.toPrecision(6)))`, which yields `"1e-7"` for tiny
valid values (e.g. custom phase diagram `tripleP: 1e-7` rendered `"1e-7 atm"`).
Fixed at source with no behaviour change for normal values: a shared
`expandExpString` helper now expands any exponent-notation string plainly
(`1e-7` → `0.0000001`, `1234.5` and integers unchanged), and it is applied
consistently — `numText` (6 sig. figs via `expandExp`), `expandExp` itself
(its old `toFixed(0)` large branch also leaked at ≥1e21; now string expansion),
and `phSig3` (its `v.toPrecision(3)` string could go exponential below 1e-6;
≥1000 branch now goes through `fmtPlain`, keeping trailing-zero behaviour such
as `48.0`). Audit of the remaining `String(Number(...))`/`toPrecision`/`toFixed`
paths: tick labels, bond-fit ranges, table/guide times all route through
`fmtPlain`/`expandExp`; coordinate `toFixed(1)` values are bounded pixel
geometry and cannot reach exponent range. New test: custom phase diagram with
`tripleP: 1e-7, tripleT: 1e-7` asserts no exponent notation anywhere and the
plain texts `0.0000001 atm` / `0.0000001 °C`, plus a tiny-step (`1e-7`) titration
axis. Verified: `npx tsc -b --force` clean for `chemistryGraphs.ts`, and
`node --test tests/stemFiguresChemistryGraphs.test.mjs` passes 43/43.
