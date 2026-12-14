# Task 2 — Shared sanitizers + SVG helpers

## What was done

- Created `frontend/src/lib/stemFigures/shared.ts` (type-only import of `StemFigurePalette` from `./palette.ts`):
  - Moved verbatim from `stemFigures.ts:36-46,67-70` (original file untouched): `finite`, `clamp`, `esc`, `attr`, `safeColor` (allowlist regex extracted to `COLOR_RE`, default fallback `"#111"` kept), `point`, and `StemPoint` type.
  - New sanitizers: `num` (finite then clamp), `text` (`String(value ?? fallback)` sliced to `maxLen`, default 400), `list` (`slice(0, max ?? 512)` or `[]`), `oneOf`.
  - Paint resolution: `resolvePaint` (empty → `palette[role]`; `#111`/`#000`/`black` → `palette.ink`; `#fff`/`#ffffff`/`white` → `palette.ink` in currentColor mode, else `"#ffffff"`; other safe colours passed through, unsafe → `palette[role]`), `strokePaint` (`palette[role]`), `seriesPaint` (modulo with negative-index wrap, empty categorical → ink).
  - SVG helpers: `label` (same shape as legacy `label` at `stemFigures.ts:74-77`, fill via `resolvePaint(..., "ink")`; `var(` paints go in `style="fill:..."`, others in `fill="..."`), `commonStroke` (stroke chunk with width default 2, round caps/joins, optional `6 5` dash, `var(` via `style="stroke:..."`), `lineEl`, and `arrowEl` (line + explicit polygon arrowhead, head length 12, half-angle 25°, no markers).
  - Print-mode revision: added optional `opts.opacity` to `commonStroke`/`lineEl`/`arrowEl`, emitted as `opacity="<n>"` (finite, clamped 0–1) when provided — on the line, and on the arrowhead polygon too. `resolvePaint` does not force explicit hexes to black; print renderers get pure black from the all-`#000000` print palette.
- Created `frontend/tests/stemFigureShared.test.mjs` (registerHooks block copied from `stemFigures.test.mjs:5-10`), asserting: `esc("<a>") === "&lt;a&gt;"`; `num("x",5,0,10)===5`; `num(999,5,0,10)===10`; `text("a".repeat(500),"")` length ≤ 400; `list([1,2,3],2)` deep-equals `[1,2]`; `resolvePaint("#000", printPal, "ink") === "#000000"`; `resolvePaint("#5b4a8a", printPal, "ink") === "#5b4a8a"`; `resolvePaint("#ffffff", currentColorPal, "ink") === "currentColor"`; `arrowEl(0,0,100,0,printPal)` contains `<polygon` and `#000000`, not `marker-end` or `#211925`; `lineEl` opacity emission; `label("<b>",10,10,printPal)` contains `&lt;b&gt;` and `#000000` (no `#211925`); label in currentColor mode contains `currentColor`.

## Test result

- Before implementation: `node --test tests/stemFigureShared.test.mjs` (workdir `D:\quaestio\frontend`) failed with `ERR_MODULE_NOT_FOUND` for `shared.ts` — expected red.
- After implementation (including the print-mode revision): same command passes — 4 tests, 4 pass, 0 fail.
- No full build/test suite run, per instructions — only this test file. `stemFigures.ts` not modified (verified via `git status`).

## Concerns

- At first run `palette.ts` still carried the old `"export"`/`#211925` contract; it was updated in parallel to `"print"` (all `#000000`) before the final run, so the green result depends on that parallel revision landing.
- `safeColor` keeps its legacy `"#111"` default fallback (moved verbatim); renderers must go through `resolvePaint` for palette-correct (print-black) output — a bare `safeColor` call in a new renderer would reintroduce `#111`.
- Arrowhead polygon coordinates are rounded to 2 decimals; `opacity` values are clamped to 0–1 (non-finite → 1).
