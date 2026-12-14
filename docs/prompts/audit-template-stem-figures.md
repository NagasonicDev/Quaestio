# Prompt: audit template questions and adopt stem figures where possible

Give everything below the line to an agent session run in this repo
(`D:\quaestio`). It assumes the stem-figures library is already implemented
(128 `figure_type`s); no new renderer code is in scope.

---

You are working in the Quaestio repo. A stem-figures library (ported from
teacherdotdev/stem-figures) is implemented, but almost every shipped template
question still uses raster diagram assets. Your job: audit every diagram in
every template course, and where a stem figure can faithfully reproduce the
raster, convert that diagram block to a stem figure. Where it cannot, leave
the raster untouched and record why.

## Ground truth (read these first, do not guess)

- Templates: `frontend/public/templates/hsc/<course>/<course>.qb` — 34
  courses. A `.qb` is a zip containing `course.json` plus asset files.
  Questions are keyed by `question_id`; content blocks are
  `{block_type, content}`. Diagram blocks are either raster
  (`content.asset_path`) or vector (`content.figure_type` + `settings`).
  83 Maths Extension 2 questions already use legacy figure types — leave
  those alone except to note them as already converted.
- Type menu: `scripts/question_import/STEM_DIAGRAM_GUIDE.md` (generated
  catalogue of all 128 types with default settings — your source for what
  types exist and what settings they take) and
  `scripts/question_import/stem_figure_types.json`.
- Renderer contract: `frontend/src/lib/stemFigures/registry.ts` is the
  source of truth; `frontend/src/lib/stemFigures.ts` exposes
  `stemFigureSvg(content, opts)` / `stemFigureDefaults(type)`. When
  `figure_type` is present, reader/editor/exam/DOCX render the stem SVG and
  ignore `asset_path`. In-app figures use theme colours; generated tests
  (exam HTML, DOCX) render pure black — never put explicit colours in
  settings that could leak into print.
- Python side: `scripts/question_import/qbx_lib.py` has
  `stem_figure(figure_type, settings, alt_text, caption)` and
  `stem_figure_types()`; `audit_qbx.py` validates bundles.

## Phase 1 — inventory (script it, don't eyeball)

Write a throwaway Python script (zipfile + json) that scans all 34 `.qb`
files and writes a per-course inventory: total diagram blocks, already-stem
count, asset-backed count, and a list of `(question_id, asset_path)` for
every asset-backed diagram. Report the totals before touching any bundle.

## Phase 2 — classify every asset-backed diagram

View each asset image (extract from the bundle) and classify:

- **A — exact fit:** a figure type exists whose settings can encode the
  whole figure: same geometry, labels, and values readable in the image.
- **B — near fit:** semantic parity is achievable but with a visible
  difference (layout, styling, a label the type renders differently).
  Record the exact difference; B conversions need the diff listed in your
  report.
- **C — no fit:** photographs, maps, artwork, source-text excerpts,
  freeform/complex figures, or a type missing a needed feature. Leave the
  asset. Expected for most non-STEM subjects (English, History, languages,
  arts, music) — that is a correct outcome, not a failure.

Expectation by subject: maths/physics/chemistry/biology/economics will have
most A/B candidates; other subjects mostly C, with occasional simple
maps/charts that may fit.

## Phase 3 — convert, one course at a time

For each course, in order:

1. Back up the `.qb` (timestamped copy outside the templates dir) before
   editing it.
2. For each A diagram (and B only where the diff is cosmetic): set
   `content.figure_type`, `content.settings` (values read from the image —
   axis values, data points, labels, component names), and
   `content.alt_text` describing the figure faithfully.
   - **Keep `asset_path` and all asset files in the bundle unchanged** as
     fallback — dual-mode content is supported and this keeps rollback
     trivial.
   - **Never guess a value.** If any label/value/geometry needed by the
     settings is unreadable in the raster, downgrade that diagram to
     "flagged" (class C with reason `unreadable value`) instead of
     inventing numbers. A wrong exam figure is worse than a raster.
   - Use settings shapes exactly as documented in the guide/upstream
     defaults; don't invent fields or new figure types. If a type is a
     near-miss missing one feature, log it as a feature-gap for future
     porting rather than hacking a renderer.
3. Rewrite the zip preserving every other entry; rebuild from the modified
   `course.json`.

Hard limits: do not change question text, answers, marking criteria, or
assets; do not modify application code or storage schemas — if conversion
seems to need a code change, stop that item and report it instead.

## Phase 4 — verify each converted course

- Python: bundle loads via `qbx_lib`, every new type is in
  `stem_figure_types()`, `audit_qbx.py` passes (if it fails on the
  pre-existing missing `scripts/import-schema.json`, say so — don't invent
  a schema to silence it).
- Round-trip: import → export the bundle; confirm everything except the
  intended diagram blocks is unchanged, and all original zip entries still
  exist.
- Visual: render each converted figure with `stemFigureSvg` in both modes
  (print = pure black paints only; theme = no `#000`/`#111`) and compare
  side-by-side with the original raster. Any A figure that doesn't match
  its raster gets reverted to asset-only and reclassified.
- After all courses: in `frontend/`, run `npm run test:stem-figures`,
  `npm test`, and `npm run build` and report results.

If a course fails validation, restore its backup, record the failure, and
continue with the next course.

## Phase 5 — report

Write `docs/prompts/audit-template-stem-figures-report.md` containing:

- Coverage before/after per course (% of diagram blocks that are stem
  figures) and overall.
- Per converted diagram: `question_id`, former `asset_path`, class (A/B),
  `figure_type`, and for B the visible difference accepted.
- Every C/flagged diagram grouped by reason (no type fits / feature gap /
  unreadable value), with the feature-gap list called out separately.
- Verification results (round-trip, visual, npm gates) and any course
  restored from backup.

Do not commit. Finish with a short summary message: totals converted,
totals left as raster by reason, gate results, and the biggest risks
(wrong-value risk items, B-class diffs).
