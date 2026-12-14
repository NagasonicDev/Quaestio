# Stem Figures Library — Design

Date: 2026-12-14
Status: approved 2026-12-14
Upstream: https://github.com/teacherdotdev/stem-figures (Apache-2.0 code; figure output CC0),
pinned at commit 033f95309377deca29fb8090ff52742331ec7e04 (2026-12-12)

## Intent and why

Quaestio already has a small vector-figure system (`frontend/src/lib/stemFigures.ts`,
7 presets: triangle, vector, free_body, coordinate_grid, circuit, wave, custom).
Only 83 shipped questions use it, all in Mathematics Extension 2; every other
course's diagrams are raster assets. The upstream stem-figures library's
catalogue (pinned commit above) lists 115 generator entries across maths,
chemistry, physics, biology, and economics, of which 111 are live (not marked
`off: true`). Their pure-TS layout logic can be ported into Quaestio's existing
SVG-string renderer so questions in every STEM subject can carry real,
resolution-free, exportable vector figures authored as JSON settings.

Success: a question in any STEM subject can use a stem figure_type rendering
correctly in the reader, the editor, exam HTML, and DOCX/PDF export, round-tripping
through .qb with no raster asset and no new dependency.

## Goals

- Port every live upstream catalogue generator (111 entries at the pinned
  commit) to Quaestio's SVG-string registry, subject by subject: Maths
  (Adv/Std/Ext1/Ext2), Physics, Chemistry, Biology, Economics. Editor entries
  are included as static-settings renderers. The four upstream-disabled
  (`off: true`) biology entries — cell-diagram, cell-division, food-web,
  microscope-field-of-view — are deferred, not ported.
- Settings are a verbatim port of upstream `settings.ts` per generator,
  including its text DSLs, expression parsers, and label modes
  (written/blank/answer-key), so exam variants survive.
- Keep the 7 legacy figure_types rendering identically (83 bank questions depend
  on them; no bank migration in this work).
- Figures match the site theme in-app (light and dark mode); in generated
  tests (printed exam papers) figures are pure black.

## Non-goals

- Upstream's interactive generator/editor UI (`Generator.svelte` forms,
  drag points, three.js views). Settings are authored via question JSON and the
  Python import toolchain, as today; the BlockEditor keeps its minimal
  type + alt-text + caption controls (type picker grouped by subject).
- Svelte, @caret-js, or three.js dependencies. Rendering is string → SVG only.
- Non-STEM subjects (English, History, languages, arts, music): figures there are
  source images/maps; asset-backed diagrams remain. Upstream "engineering" and
  "stem" apps have no generators, so there is nothing to port for them.
- Converting existing raster-asset diagrams in the bank to stem figures. That is
  separate content work, enabled by this library.

## Anti-goals

- Breaking any existing question, export path, or .qb round-trip.
- A second rendering stack alongside `stemFigures.ts`.
- Pure black in the in-app theme rendering, or theme colours leaking into
  generated tests.

## Constraints (from current code)

- `stemFigureSvg(content)` is a pure string function consumed by
  `QuestionReader.tsx`, `StemFigure.tsx`, `examHtml.ts`, and `docx.ts`.
  Its signature and standalone-SVG output must keep working.
- `normalizeStemFigure()` clamps width 120–1600 (default 480), height 80–1200
  (default 280), slices alt text to 240 chars, and coerces unknown types to
  `custom`. New types plug into this, not around it.
- All settings values are untrusted JSON (imported .qb files): numbers must be
  finite/clamped, arrays capped, strings length-sliced and XML-escaped,
  colours allow-listed (existing `esc`/`attr`/`safeColor` helpers). Because
  settings are ported verbatim (chosen approach), sanitizer limits come from
  upstream's per-field definitions (string fields up to 400 chars, arrays per
  type), with global backstop caps — a generic 120-char/64-item cap would
  silently corrupt upstream DSL and schedule settings. Ported expression
  parsers must parse to numbers/points only; never eval.
- `isStemFigureContent()` gates on a fixed type set; it becomes registry-driven.
- Tests run under plain `node --test` (`frontend/tests/stemFigures.test.mjs`);
  that file is not yet wired into `package.json`.

## Colour rule (theme fit)

Current preset output hard-codes `#111` ink and `#bbb` grid lines — the
"pure black is ugly" problem seen on `girraween-2015-w-sol-girraween2015_q2`.

- In-app (reader/editor): SVG uses `currentColor` for ink; `StemFigure.tsx`
  wrapper sets `color: var(--foreground)` (Tailwind `text-foreground`), so
  light mode renders the deep plum-charcoal `oklch(0.23 0.025 315)` and dark
  mode the warm off-white `oklch(0.93 0.014 92)` from `frontend/src/index.css`.
- Gridlines/muted elements: `currentColor` at reduced opacity (theme
  `--muted-foreground` equivalent), never a fixed grey.
- Generated tests (exam HTML print, DOCX): figures are pure black —
  ink, muted, accent, and every categorical/series paint is `#000000`;
  gridlines may use black at reduced opacity (decorative only). Series are
  distinguished by labels, geometry, and hatching, never by colour alone,
  so renderers must stay legible fully monochrome. (User correction,
  2026-12-14, superseding the earlier plum-ink export idea.)
- Legacy settings that explicitly store `#111`/`#000`/`black` are remapped to
  the palette ink at render time, so old bank figures lose pure black without
  any data migration. Other explicit settings colours are honoured as today.
- Data-encoding colour is not ink: chromatography inks, spectrum lines,
  pie/bar series, cell organelles, and similar categorical colours are
  preserved through a small categorical palette in `palette.ts` with tuned
  light and dark variants in theme mode (print mode uses the all-black set).
  Figures whose upstream settings offer colour/B&W modes keep that setting
  verbatim. Pure-white strokes are remapped to ink in currentColor mode
  (invisible on dark themes); in print mode white survives only as a fill
  knockout.
- API: `stemFigureSvg(content, opts?)` where opts selects
  `{ mode: "currentColor" | "print" }` (default `"print"`, so existing
  examHtml/docx callers get pure-black generated-test figures unchanged)
  plus optional ink/muted/accent overrides. `StemFigure.tsx` passes
  `"currentColor"`.
- Tests assert print-mode output uses only pure-black paints (`#000000`,
  `none`, white knockouts; no `var(--stem-cat-*`, no `currentColor`) for
  every registered type, theme-mode output contains no `#000`/`#111`;
  manual QA screenshots one figure in light and dark mode plus one
  generated test page.

## Approaches considered

1. **Port generators to an SVG-string registry (chosen).** Port each upstream
   generator's pure-TS settings/layout logic into per-subject renderer modules
   that emit SVG strings. Fits the existing architecture and all export paths;
   most work per generator (~100–300 lines of rendering each), but mechanical
   and independently testable per generator. No new dependencies.
2. **Embed upstream Svelte components.** Mount `*Figure.svelte` via Svelte or
   render with svelte/server. Highest fidelity, but pulls in Svelte,
   @caret-js/*, and three; risks the pure-string DOCX/exam exports and bloats
   the React bundle. Rejected.
3. **Infrastructure + core presets per subject only.** Expand the current 7
   presets with a handful of per-subject essentials. Shippable quickly but not
   the "fully implement the library" ask. Rejected as the whole plan; it
   survives as the ordering inside approach 1 (core graphs first per subject).

## Design

### Registry

`frontend/src/lib/stemFigures.ts` stays the public facade (import path used by
reader/editor/exports does not change) and delegates to a new folder:

```
frontend/src/lib/stemFigures/
  palette.ts     ink/muted/accent tokens, currentColor (theme) vs print modes,
                 legacy-black remapping
  shared.ts      esc/attr/safeColor/finite/clamp/label/axes helpers,
                 settings sanitizers (num, str, arr, enum)
  legacy.ts      the existing 7 presets, behaviour unchanged
  economics.ts   graph-panel core + ad-as, business-cycle,
                 cost-revenue-curves, money-markets, phillips-curve,
                 production-possibilities, supply-demand
  mathematics.ts 46 catalogue entries (incl. 4 editors; 5 shape entries
                 share the one upstream 3d-shape implementation)
  physics.ts     19 catalogue entries (20 upstream folders; a folder with
                 no catalogue entry is out of scope)
  chemistry.ts   28 catalogue entries (incl. structure-editor)
  biology.ts     11 live catalogue entries (15 total; 4 off deferred above)
  registry.ts    type → { render, defaults, label, subject } map;
                 isStemFigureContent / normalizeStemFigure / stemFigureSvg
                 become registry-driven
  UPSTREAM_NOTICE.md  Apache-2.0 attribution for ported logic
```

If the folder proves over-split during the infrastructure step, one file per
subject module is the minimum; do not grow the single `stemFigures.ts` past
the facade.

### figure_type naming

New types are `<subject>_<generator>` with the upstream slug snake-cased:
`economics_supply_demand`, `chemistry_bohr_model`, `biology_punnett_square`,
`physics_circuit_diagram`, `mathematics_coordinate_grid`. The prefix resolves
upstream name collisions (`length-reading` exists in maths, chemistry, and
physics — kept as three types, each ported from its own divergent upstream
app implementation) and groups the editor picker. Upstream `alsoOn`
borrowings (e.g. pH reading listed under biology) become separate prefixed
types sharing one renderer. The 7 legacy types keep their names and
rendering; where an upstream generator supersedes one (e.g.
`mathematics_coordinate_grid` vs legacy `coordinate_grid`), the editor offers
the new type for new figures and legacy types remain render-only.

### Renderer contract

Each renderer: `(settings, width, height, palette) => string` returning inner
SVG markup (no `<svg>` wrapper, no `<defs>` — arrow markers are emitted by the
facade). Settings ported from upstream `settings.ts` defaults; every value
passes through `shared.ts` sanitizers (finite numbers clamped to the figure
box, arrays/strings sliced to the upstream per-field limits for that type,
unknown enum values fall back to the upstream default). Renderers must be
total functions: any settings object, including `{}`, yields a valid figure.

Upstream `figure.ts` functions compute their own intrinsic width/height per
settings, while Quaestio authors a box (default 480×280). Reconciliation:
a registry entry may declare `defaultWidth`/`defaultHeight` (its intrinsic
aspect, e.g. square unit circle, portrait pedigree) used when settings omit
dimensions; renderers letterbox-fit their intrinsic layout into the authored
box preserving aspect ratio, centred. Explicitly authored width/height always
win. `normalizeStemFigure` consults registry defaults; legacy defaults are
unchanged.

DOCX-safe SVG subset (settled in builder check): `docx.ts` embeds the SVG
with a 1×1 transparent PNG fallback, so any SVG feature Word rejects renders
as an invisible figure. All renderers therefore avoid patterns, clipPaths,
masks, filters, and markers — hatching is explicit lines, clipping is manual
geometry, arrowheads are explicit polygons. Essential content must not rely
on opacity alone. Fidelity bar (chosen): semantically correct and clearly
recognisable against the upstream preview at default settings; interactive-only
behaviour (dragging, live editing) is excluded, but figure-renderer features
such as the label-collision placer and magnifier insets are ported where they
belong to the figure renderer.

### Editor

`StemFigure.tsx` type Select becomes grouped by subject (Radix
SelectGroup/SelectLabel if the existing ui/select supports it, else a flat
list labelled `Subject — name`). Alt text and caption unchanged. No per-type
settings forms in this pass.

### Import toolchain

`scripts/question_import/qbx_lib.py:stem_figure()` already emits any
figure_type/settings generically, but its validator (qbx_lib.py:543) and
`audit_qbx.py:156` hard-code the 7 legacy types and reject everything else.
Chosen contract: the TS registry is the single source of truth. A generation
script (node, using the same TS-loading pattern as the tests) emits a
checked-in `scripts/question_import/stem_figure_types.json`; qbx_lib.py and
audit_qbx.py load the allowed types from it (regenerated in the same phase
that adds types, so a phase is never un-importable). The same script emits
the type catalogue into `STEM_DIAGRAM_GUIDE.md` (generated section between
markers): type, subject, and a worked default-settings example per type.

### Phasing (each phase independently mergeable and verified)

0. **Infrastructure**: palette (theme colours in-app, pure black in generated tests, including legacy
   presets), registry refactor with legacy renderers moved behind it, editor
   grouping, `test:stem-figures` wired into `package.json` and the `test`
   chain. No new types. Verify legacy output unchanged except colour token
   values; screenshot `girraween-2015-w-sol-girraween2015_q2` in light/dark.
1. **Economics** (7 catalogue entries): proves the shared graph-panel pattern
   that chemistry and physics curve figures reuse.
2. **Mathematics** (46 catalogue entries, incl. 4 editors and 5 shape entries
   sharing the 3d-shape implementation): largest; stats/graphs and geometry
   first, 3D shapes as 2D SVG projections from upstream layout data, never
   WebGL.
3. **Physics** (19 catalogue entries): reuses the graph core;
   circuit/free-body/waves/vector supersede legacy equivalents for new figures.
4. **Chemistry** (28 catalogue entries, incl. structure-editor):
   titration/equilibrium/phase graphs reuse graph core.
5. **Biology** (11 live catalogue entries): pedigree/punnett and kin;
   mostly shapes and labels. The 4 off entries stay deferred.

Subject order after phase 1 may be rearranged to match bank demand without
redesigning anything. Within a subject, order by how often the bank's current
asset diagrams depict that figure.

### Tests

- Extend `frontend/tests/stemFigures.test.mjs` (or per-subject files):
  every registered type renders a bounded transparent standalone SVG from `{}`
  and from its defaults; labels from settings appear escaped
  (`<script>` in a label is inert); print output pure black, theme output no pure black;
  unknown type still coerces to `custom`; legacy 7 outputs byte-stable except
  the colour-token change.
- Port upstream pure-TS layout tests only where they pin behaviour the SVG
  port depends on; do not port wholesale.
- Per phase: `npm run test:stem-figures`, full `npm test`, `npm run build`,
  and a light/dark screenshot check of one default figure per new type
  (upstream `packages/shared/previews` PNGs are the visual reference).
- Per phase: generate one sample `.docx` containing a default figure of each
  new type and verify every figure is visible in Word/LibreOffice (the 1×1
  PNG fallback produces a blank if the DOCX-safe subset is violated).
- Per phase: regenerate `stem_figure_types.json` + the guide catalogue and
  run the Python validator/audit on a fixture bundle using one new type.

## Risks and mitigations

- **Some upstream generators are interactive-first** (transformations,
  network-diagram, structure-editor, composite-shape editors): settings are
  point/element arrays, so static rendering from settings is the port; drag
  editing stays out of scope.
- **Volume**: 111 live renderers is many sessions. Mitigate with the shared
  graph/shape helpers, per-subject batches, and upstream layout code as the
  direct source — the port is translation, not invention.
- **Verbatim DSL/expression parsers expand the untrusted-input surface**:
  upstream parsers (schedules, measure strings like `3sqrt(2)`, Lewis and
  coordinate equations) are ported as pure parsers to numbers/points only,
  covered by the escaping tests, never eval'd or interpolated unescaped.
- **Marker inheritance for `currentColor` arrowheads** in dark mode: verify in
  browser QA; fallback is drawing arrowheads as explicit polygons (planned for
  new renderers anyway).
- **Licence**: Apache-2.0 — keep `UPSTREAM_NOTICE.md`, preserve headers where
  logic is copied near-verbatim, no footage of upstream branding/assets.

## Left to the builder

- Exact hex values for the export ink/accent constants (compute from the
  `oklch()` theme tokens in `index.css`; define once in `palette.ts`).
- Whether Radix Select grouping is available in `ui/select.tsx` or the picker
  stays flat.
- Per-generator simplifications where upstream rendering relied on Svelte
  interactivity, recorded inline as one-line comments.
- Ordering tweaks within each subject phase based on bank diagram frequency.
- Exact categorical palette hues for light/dark variants.
- Implementation details of the generation script (invocation, marker
  comment format in the guide).

Settled in the 2026-12-14 builder check (no longer open): scope = all live
catalogue entries at the pinned commit; settings = verbatim upstream port;
fidelity = semantic correctness + recognisable parity at defaults; Python
registry = generated from the TS registry; sizing = per-type intrinsic
defaults with letterbox fit; SVG = DOCX-safe subset, no markers/patterns/clips.
