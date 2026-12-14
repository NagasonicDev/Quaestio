# Stem Figures Phase 0 + Economics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hard-coded 7-preset stem-figure renderer with a registry-driven SVG-string system (theme colours in-app, pure black in generated tests, DOCX-safe subset), proven end-to-end by porting all 7 upstream Economics generators.

**Architecture:** `frontend/src/lib/stemFigures.ts` stays the public facade and delegates to `frontend/src/lib/stemFigures/` modules: `palette.ts` (theme tokens), `shared.ts` (sanitizers/SVG helpers), `legacy.ts` (existing 7 presets), `economics.ts` (7 ported generators), `registry.ts` (type → renderer map). Settings port upstream verbatim. A generation script emits the same registry as JSON for the Python importer.

**Tech Stack:** TypeScript (strict, no new dependencies), React 19, node:test, Python 3 (qbx_lib/audit), upstream pure-TS sources cloned at C:\Users\adamq\AppData\Local\Temp\opencode\stem-figures-upstream (commit 033f95309377deca29fb8090ff52742331ec7e04).

**Spec:** docs/superpowers/specs/2026-12-14-stem-figures-library-design.md (approved 2026-12-14)

## Global Constraints

- Existing exports from `frontend/src/lib/stemFigures.ts` keep working: `isStemFigureContent`, `normalizeStemFigure`, `stemFigureSvg`, `stemFigureDefaults`, types `StemFigureType`, `StemFigureContent`, `NormalizedStemFigure`, `StemPoint`, `StemPrimitive`. Callers: `StemFigure.tsx`, `examHtml.ts:30`, `docx.ts:30`.
- Legacy 7 types render with unchanged geometry/labels; only colour tokens and arrowhead implementation (markers → polygons) change.
- In-app (currentColor mode): no pure black (`#000`, `#111`, `black`). Generated tests (print mode, the default): pure black monochrome — ink/muted/accent/categorical all `#000000`, series distinguished by labels/geometry/hatching, never colour alone. Theme hex equivalents (light fg `#211925`, muted `#51665c`, primary `#2f2435`, computed from `index.css` oklch tokens) are used as constants only where a fixed light value is needed.
- DOCX-safe SVG subset: no `<pattern>`, `<clipPath>`, `<mask>`, `<filter>`, markers/`marker-end`, or `<use>` in any renderer output.
- New figure_types are `<subject>_<snake_slug>`: economics_ad_as, economics_business_cycle, economics_cost_revenue_curves, economics_money_markets, economics_phillips_curve, economics_production_possibilities, economics_supply_demand.
- Sanitizers use upstream per-field limits; global backstops: strings ≤400 chars (unless upstream field allows more), arrays ≤512 items. Numbers finite + clamped. Never eval; all settings text XML-escaped.
- No commits (project rule: commit only when user asks). No new npm/Python dependencies.
- Implementers do not run the full build/test suite and do not commit; the controller runs the central verification gate after each wave. Each implementer writes its report to `docs/superpowers/plans/2026-12-14-stem-figures-phase0-economics-reports/task-<n>.md` and returns only status + concerns.

## Review Focus

- Hostile imported settings (`<script>` in labels, NaN, 10k-item arrays, `#000` colours) → expect bounded, escaped SVG, no crash; theme mode no pure black, print mode pure black paints only. Pinned in Task 2 tests (sanitizers) and Task 6 tests (loop over every type).
- Dark-mode rendering: figures must stay visible on dark cards → `currentColor` mode output uses `currentColor` + `var(--stem-cat-*`; print mode (generated tests on white paper) is pure black. Pinned in Task 1 tests; visual check in Task 7.
- DOCX export of curve figures → Word blanks unsupported SVG features behind a 1×1 PNG. Pinned by subset assertions in Task 6 tests + sample `.docx` in Task 7.
- Authored box with different aspect than intrinsic (e.g. square box for a wide graph) → letterbox-preserved, not stretched. Pinned in Task 4 test (registry default dims + explicit box wins).
- Exam label modes in verbatim settings (blank/answer-key) → labels hidden/shown per upstream setting, not always rendered. Pinned in Task 6 supply-demand test using upstream's actual field name/values.
- Python/TS registry drift (new type rejected at import, or typo silently → custom) → generated JSON is the contract. Pinned in Task 7 regeneration + validator check.

---

## Pinned interfaces (all tasks)

`palette.ts`:
```ts
export type StemPaletteMode = "currentColor" | "print";
export interface StemFigurePalette {
  mode: StemPaletteMode;
  ink: string;      // print (generated tests): "#000000"; currentColor: "currentColor"
  muted: string;    // print: "#000000"; currentColor: "currentColor" (renderers use opacity on decorative gridlines only)
  accent: string;   // print: "#000000"; currentColor: "var(--primary)"
  categorical: string[]; // 6 entries; print: all "#000000"; currentColor: "var(--stem-cat-1)".."6"
}
export const STEM_PRINT_INK = "#000000";
export const STEM_CATEGORICAL_LIGHT = ["#5b4a8a", "#1f7a6d", "#b45309", "#5c7a3a", "#9d4e6e", "#38618c"];
export const STEM_CATEGORICAL_DARK = ["#a78bca", "#5ec2b0", "#e8a04c", "#a3c47a", "#e08bb0", "#7ba7d9"];
export function stemFigurePalette(mode?: StemPaletteMode, overrides?: Partial<StemFigurePalette>): StemFigurePalette;
```
`index.css` gains `--stem-cat-1..6` under `:root` (light hexes) and under the dark selector (dark hexes), values exactly the constants above. Note: `var()` is not valid inside SVG presentation attributes — whichever mechanism Task 2 chooses (e.g. inline `style`), its tests pin the observable output strings.

`shared.ts` exports: `esc`, `attr`, `finite`, `clamp`, `safeColor(value, fallback?)`, `num(value, fallback, min, max)`, `text(value, fallback, maxLen?)`, `list(value, max)`, `oneOf(value, allowed, fallback)`, `point(value, fallback)`, `type StemPoint`, `resolvePaint(value, palette, role: "ink"|"muted"|"accent")` (remaps `#111`/`#000`/`black` → palette.ink; `#fff`/`#ffffff`/`white` → palette.ink only when palette.mode is currentColor), `strokePaint(palette, roleOrIndex)` returning the paint string, `label(text, x, y, palette, opts?)`, `lineEl(x1,y1,x2,y2,palette,opts?)`, `arrowEl(x1,y1,x2,y2,palette,opts?)` (line + explicit polygon arrowhead, no markers), `commonStroke(colorValue, palette, opts?)` returning the attribute chunk renderers splice in.

`registry.ts`:
```ts
export type StemFigureSubject = "legacy" | "economics" | "mathematics" | "physics" | "chemistry" | "biology";
export interface StemFigureRendererDef {
  type: string; subject: StemFigureSubject; label: string;
  defaults: Record<string, unknown>;
  width?: number; height?: number;   // intrinsic/aspect defaults
  render: (settings: Record<string, unknown>, width: number, height: number, palette: StemFigurePalette) => string;
}
export const STEM_FIGURE_REGISTRY: Record<string, StemFigureRendererDef>;
export function stemFigureTypeOptions(): Array<{ type: string; label: string; subject: StemFigureSubject }>;
```
Subject order in options: legacy, economics, mathematics, physics, chemistry, biology.

Facade `stemFigures.ts`:
```ts
export interface StemFigureSvgOptions { mode?: StemPaletteMode; palette?: Partial<StemFigurePalette> }
export function stemFigureSvg(content, opts?: StemFigureSvgOptions): string
export function stemFigureDefaults(type?: string): StemFigureContent  // registry defaults; unknown type → triangle def
```
`normalizeStemFigure`: unknown type → `custom` (unchanged); width = clamp(settings.width ?? def.width ?? 480, 120, 1600), height = clamp(settings.height ?? def.height ?? 280, 80, 1200). `stemFigureSvg` default mode is `"print"` (pure black, generated tests).

---

### Task 1: Palette module + theme CSS vars (Wave 1, parallel)

**Files:**
- Create: `frontend/src/lib/stemFigures/palette.ts`
- Modify: `frontend/src/index.css` (add `--stem-cat-1..6` to `:root` and dark block; find dark block by its `--background: oklch(0.18 0.025 165)` line)
- Test: `frontend/tests/stemFigurePalette.test.mjs`

**Interfaces:** Produces pinned `palette.ts` API above. Consumes nothing.

- [ ] **Step 1: Write failing test** — copy the registerHooks block from `tests/stemFigures.test.mjs:5-10`, import `../src/lib/stemFigures/palette.ts`, assert: print palette ink/muted/accent and every categorical entry equal `#000000`; currentColor palette ink is `currentColor`, categorical entries all match `/^var\(--stem-cat-\d\)$/`, and no currentColor paint is `#000`/`#111`; overrides merge.
- [ ] **Step 2: Run** `node --test tests/stemFigurePalette.test.mjs` (workdir `frontend`) → FAIL module not found.
- [ ] **Step 3: Implement** `palette.ts` exactly per pinned interface; add the 12 CSS vars to `index.css`.
- [ ] **Step 4: Run** same command → PASS. Write report `task-1.md`.

### Task 2: Shared sanitizers + SVG helpers (Wave 1, parallel)

**Files:**
- Create: `frontend/src/lib/stemFigures/shared.ts`
- Test: `frontend/tests/stemFigureShared.test.mjs`

**Interfaces:** Consumes `StemFigurePalette` from Task 1 (pinned above). Produces all `shared.ts` exports listed in Pinned interfaces — Task 4/6 code against these signatures.

- [ ] **Step 1: Write failing test** — registerHooks pattern; import `shared.ts`. Assert: `esc("<a>")` inert; `num("x", 5, 0, 10)===5`, `num(999,5,0,10)===10`; `text("a".repeat(500), "")` length ≤400; `list([1,2,3],2)` length 2; `resolvePaint("#000", printPal, "ink")==="#000000"`; `resolvePaint("#5b4a8a", printPal, "ink")==="#5b4a8a"` (explicit authored colour honoured verbatim; renderers use palette paints for series); `arrowEl(0,0,100,0,printPal)` contains `<polygon` and not `marker-end`; `label("<b>",10,10,printPal)` contains `&lt;b&gt;` and `fill="#000000"` (or currentColor in currentColor mode).
- [ ] **Step 2: Run** → FAIL module not found.
- [ ] **Step 3: Implement** — move `esc/attr/safeColor/finite/clamp/point` logic from current `stemFigures.ts:36-70` (read it; keep behaviour), add sanitizers + palette-aware paint/label/line/arrow. Arrowhead: polygon computed from line direction, head length 12, half-angle 25°, filled with the stroke paint.
- [ ] **Step 4: Run** → PASS. Write report `task-2.md`.

### Task 3: Editor grouping + currentColor preview (Wave 1, parallel)

**Files:**
- Modify: `frontend/src/components/ui/select.tsx` (add `SelectGroup`/`SelectLabel` exports following the existing Radix wrapper pattern in that file)
- Modify: `frontend/src/components/StemFigure.tsx`
- Test: none unit (component); verification is `npm run build` by controller in Wave 2 gate. Do not run build yourself.

**Interfaces:** Consumes pinned `stemFigureTypeOptions()` and `stemFigureSvg(content, {mode})` from Tasks 1/2/4 contract. Produces: editable type picker grouped by subject.

- [ ] **Step 1:** Read `ui/select.tsx` exports and `StemFigure.tsx` (36 lines). Replace local `TYPES` with `stemFigureTypeOptions()`; render one `SelectGroup` per subject present, label map: legacy→"Legacy", economics→"Economics", mathematics→"Mathematics", physics→"Physics", chemistry→"Chemistry", biology→"Biology"; item text = def label.
- [ ] **Step 2:** Preview svg becomes `stemFigureSvg(content, { mode: "currentColor" })`; wrapper div className adds `text-foreground`. Alt-text input and caption unchanged. `NewStemFigure` unchanged.
- [ ] **Step 3:** Write report `task-3.md` noting anything in select.tsx that differed from expectation. (This task intentionally has no failing-test step; compile verification happens at the Wave 2 gate because it depends on Task 4's facade.)

### Task 4: Registry + facade + legacy migration (Wave 2, sequential gate)

**Files:**
- Create: `frontend/src/lib/stemFigures/legacy.ts`, `frontend/src/lib/stemFigures/registry.ts`, `frontend/src/lib/stemFigures/economics.ts` (stub: `export const ECONOMICS_FIGURES: StemFigureRendererDef[] = [];`), `frontend/src/lib/stemFigures/UPSTREAM_NOTICE.md`
- Rewrite: `frontend/src/lib/stemFigures.ts` (facade per pinned API)
- Modify: `frontend/tests/stemFigures.test.mjs` (marker assertion → polygon assertion), `frontend/package.json` (add `test:stem-figures` script and append `&& npm run test:stem-figures` to the `test` chain)
- Test: `frontend/tests/stemFigures.test.mjs`

**Interfaces:** Consumes Tasks 1–3 outputs. Produces facade + registry consumed by Tasks 5–7.

- [ ] **Step 1: Write failing tests** in `stemFigures.test.mjs`: (a) update free_body test: expect `<polygon`, not `marker-end`; (b) new: `stemFigureSvg({figure_type:"triangle"})` (default print mode) contains `#000000`, not `#111`, not `currentColor`, no `var(--stem-cat`; (c) currentColor mode contains `currentColor`; (d) legacy `custom` element `{type:"line", from:{x:1,y:2}, to:{x:3,y:4}}` renders a `<line` (from/to fallback — fixes the silently-blank stored figures found in recon); (e) `normalizeStemFigure({figure_type:"triangle", settings:{width:100,height:60}})` clamps to 120×80 and a def with intrinsic dims (none legacy; assert via registry directly: set no dims → 480×280).
- [ ] **Step 2: Run** `node --test tests/stemFigures.test.mjs` → FAIL.
- [ ] **Step 3: Implement.** Move `presetSvg` branches + `primitiveSvg` into `legacy.ts` as per-type `render` functions using `shared.ts` (palette-aware; `arrowEl` replaces marker lines; custom primitives keep cap 200 and gain from/to fallback). `registry.ts` builds map from legacy defs + `ECONOMICS_FIGURES`. Facade per pinned API; `stemFigureSvg` emits wrapper with NO `<defs>`/marker. `UPSTREAM_NOTICE.md`: Apache-2.0 attribution, pinned commit `033f95309377deca29fb8090ff52742331ec7e04`, note that logic is ported not copied wholesale. Header comment in each new module: `// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md`.
- [ ] **Step 4: Run** `node --test tests/stemFigures.test.mjs tests/stemFigurePalette.test.mjs tests/stemFigureShared.test.mjs` → PASS. Controller gate after this task: `npm run build` must pass (validates Task 3 too) before Wave 3 starts.
- [ ] Write report `task-4.md`.

### Task 5: Python registry generation (Wave 3, parallel with Task 6)

**Files:**
- Create: `frontend/scripts/generate-stem-figure-types.mjs`, `scripts/question_import/stem_figure_types.json` (generated)
- Modify: `scripts/question_import/qbx_lib.py` (line 543 `allowed` set → loader), `scripts/question_import/audit_qbx.py` (lines 156–157 → same loader pattern), `scripts/question_import/STEM_DIAGRAM_GUIDE.md` (generated catalogue between `<!-- stem-figure-types:start -->` / `<!-- stem-figure-types:end -->` markers)
- Test: verification snippet in Step 4 (no Python test suite exists for qbx_lib; do not invent one)

**Interfaces:** Consumes facade `stemFigureTypeOptions()` + `stemFigureDefaults(type)` (Task 4). Produces `stem_figure_types.json`: `{"types": [{"type": "...", "subject": "...", "label": "...", "defaults": {...}}]}` in registry order.

- [ ] **Step 1:** Script: copy registerHooks block from `tests/stemFigures.test.mjs:5-10`, import `../src/lib/stemFigures.ts`, write JSON next to qbx_lib (path relative to repo root — resolve from script location `../..`), rewrite guide section between markers (table `type | subject | defaults` with pipes in JSON escaped as `\|`), print count. Guide currently asserts only 7 presets (line 15) — replace that sentence to point at the generated catalogue.
- [ ] **Step 2:** In qbx_lib.py add (near top after imports) a cached loader reading `stem_figure_types.json` beside the module, falling back to the legacy 7 if missing; line 543 becomes `allowed = stem_figure_types()`. Same loader duplicated in audit_qbx.py (matching existing duplication). `stem_figure()` emitter unchanged.
- [ ] **Step 3:** Run script (needs Task 6 types present for full list; run again at Task 7 gate regardless).
- [ ] **Step 4: Verify:** `python -c "import sys; sys.path.insert(0,'scripts/question_import'); import qbx_lib; print('economics_supply_demand' in qbx_lib.stem_figure_types())"` → `True` after Task 6 merges (before that, expect `False` with legacy types present — note which in report). Write report `task-5.md`.

### Task 6: Economics generators port (Wave 3, parallel with Task 5)

**Files:**
- Modify: `frontend/src/lib/stemFigures/economics.ts` (replace stub)
- Test: `frontend/tests/stemFiguresEconomics.test.mjs`
- Sources (read-only): upstream `apps/economics/src/lib/graph/{panel,figure,curves,fit,shifts,smooth,settings}.ts`, each `apps/economics/src/lib/generators/<slug>/{settings,figure,model,setups}.ts` (whichever exist), visual reference `graph/EconFigure.svelte`, `graph/Panel.svelte`, `generators/<slug>/<Name>Figure.svelte`, licences in `apps/economics/src/lib/examples/license.ts`.

**Interfaces:** Consumes `shared.ts` + `StemFigureRendererDef` (pinned). Produces `ECONOMICS_FIGURES` (7 defs) consumed by `registry.ts`; append this test file to `test:stem-figures` in `package.json`.

- [ ] **Step 1: Write failing test** — loop over all 7 types: `stemFigureSvg({figure_type: t, settings: stemFigureDefaults(t).settings})` starts with `<svg`, contains `viewBox`, and combined print-mode output uses only `#000000`/`#ffffff` hex paints (no other hex, no `currentColor`, no `var(--stem-cat`), contains none of: `<pattern`, `<clipPath`, `marker-end`, `<mask`, `<filter`, `<use`; theme-mode output (currentColor) contains no `#000`/`#111`/`black`. Plus supply-demand: render with upstream's blank-label mode value in its verbatim settings field (copy field name + enum value from upstream `supply-demand/settings.ts`) and assert a known curve label present in labelled mode is absent in blank mode.
- [ ] **Step 2: Run** `node --test tests/stemFiguresEconomics.test.mjs` → FAIL (unknown types coerce to custom; the type-specific assertions fail).
- [ ] **Step 3: Implement.** Port graph core helpers (panel axes/gridlines, curve sampling from upstream `curves.ts`/`fit.ts`/`smooth.ts`, shifts) as internal functions in `economics.ts` using `shared.ts` paints (series colours via `palette.categorical[i % 6]`). One renderer per generator translating upstream `figure.ts` layout output to SVG elements (polylines, labels via `label()`, letterbox handled by facade dims — renderer draws in the given width/height box). Defaults copied verbatim from upstream `settings.ts` `defaultSettings`. Keep Apache header comment.
- [ ] **Step 4: Run** → PASS. Screenshot-level check deferred to Task 7. Write report `task-6.md` listing any upstream behaviour simplified (one line each).

### Task 7: Controller integration gate (controller, after Waves 1–3)

**Files:** modify `frontend/package.json` only if Task 6 didn't append its test; regenerated `stem_figure_types.json` + guide section.

- [ ] Run generation script (Task 5) so JSON/guide include Economics types.
- [ ] `npm run test:stem-figures` and full `npm test` (workdir `frontend`) → all PASS. `npm run build` → PASS.
- [ ] Python check from Task 5 Step 4 → `True`; run `python scripts/question_import/audit_qbx.py` on one existing shipped bundle if it accepts a path arg (read its CLI help first) → no unknown-STEM-type errors for legacy content.
- [ ] Sample DOCX: through the app's exam export or `tests/solutionsDocx` fixture path, export a paper containing one Economics figure per type; open the `.docx` (LibreOffice/Word) and confirm all 7 figures visible, not 1×1 blanks.
- [ ] Visual: render one default figure per Economics type + legacy triangle in light and dark (dev server, QuestionReader on a scratch question is acceptable) → in-app ink follows theme with no pure black; a generated test page shows the same figures in pure black; recognisable vs upstream previews at `packages/shared/previews`.
- [ ] Dispatch one fresh reviewer subagent over the whole diff (read-only). Address findings, then report to user. No commit unless user asks.

## Follow-on plans (not in this plan)

Same template per subject: mathematics (46 entries), physics (19), chemistry (28), biology (11 live) — each: port task(s) against `shared.ts`/`registry.ts`, register defs, regenerate Python JSON/guide, sample DOCX + light/dark visual gate. Writing those plans is separate work after this plan's gate passes.

## Self-review notes

- Spec coverage: palette/colour rule → Tasks 1,3,4; registry/facade → Task 4; naming → Task 6 types; verbatim settings → Task 6 (+sanitizer limits Task 2); sizing/letterbox → pinned `width?/height?` + normalize (Task 4 test (e) covers defaults; letterbox asserted when a subject declares intrinsic dims unequal to 480×280 — economics graphs are landscape, so full letterbox test lands with the first subject that declares non-default dims); DOCX subset → Tasks 2/6 tests + Task 7 sample; Python generated registry → Task 5; editor grouping → Task 3; licence → Task 4 notice; phasing → this plan is phases 0–1, follow-ons listed.
- Deviation from spec test bullet: legacy output is not byte-stable beyond colour — arrow markers become polygons (DOCX safety). Geometry/labels unchanged.
- Proportions: this plan covers infrastructure + 1 of 5 subjects; remaining subjects intentionally not spelled out per-subsystem (separate plans).
