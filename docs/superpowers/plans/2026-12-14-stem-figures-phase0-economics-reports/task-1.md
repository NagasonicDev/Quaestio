# Task 1 — Stem figure palette

## Revision: print mode is pure black (supersedes original "export" mode)

User correction: figures in generated tests/printed papers must be PURE BLACK; theme colours are only for in-app display. The original `"export"` mode (muted plum hexes + `STEM_CATEGORICAL_LIGHT`) is replaced by `"print"` mode. Everything below reflects the revised contract.

## What was done

- Created `frontend/src/lib/stemFigures/palette.ts` exporting:
  - `StemPaletteMode` = `"currentColor" | "print"`, `StemFigurePalette` interface.
  - `STEM_PRINT_INK = "#000000"` (the former `STEM_EXPORT_INK`/`STEM_EXPORT_MUTED`/`STEM_EXPORT_ACCENT` exports are removed).
  - `STEM_CATEGORICAL_LIGHT` and `STEM_CATEGORICAL_DARK` arrays unchanged (theme/display use).
  - `stemFigurePalette(mode = "print", overrides?)`: print mode → `ink`/`muted`/`accent` = `"#000000"` and `categorical` = six × `"#000000"`; currentColor mode → `ink`/`muted` = `"currentColor"`, `accent` = `"var(--primary)"`, categorical = `var(--stem-cat-1)` … `var(--stem-cat-6)`. Overrides spread last.
  - One-line header comment referencing the design spec.
- Created `frontend/tests/stemFigurePalette.test.mjs` copying the `registerHooks` block from `frontend/tests/stemFigures.test.mjs` (lines 5–10), importing from `../src/lib/stemFigures/palette.ts`. Asserts: print palette all `#000000` (ink/muted/accent/categorical), theme categorical constants unchanged, currentColor ink and `var(--stem-cat-N)` pattern, default mode is print, overrides merge.
- Edited `frontend/src/index.css` (CSS variables only): `--stem-cat-1` … `--stem-cat-6` in the first `:root` block (light values, after `--chart-5`) and in the `.dark` block identified by `--background: oklch(0.18 0.025 165)` (dark values). Unchanged by the print revision — theme mode still uses them.

## Test result

- Initial implementation: test failed with module-not-found (expected red), then passed 3/3.
- After print revision: updated test failed first (2 failures — `STEM_PRINT_INK` undefined, default mode still `"export"`), then passes — 4 tests, 4 pass, 0 fail (`node --test tests/stemFigurePalette.test.mjs`, workdir `D:\quaestio\frontend`).

## Concerns

- `index.css` later `:root`/`.dark` override blocks (around lines 1168+/1203+) redefine other tokens but do not mention `--stem-cat-*`, so the new variables remain in effect. Carry them over if token blocks are consolidated.
- Grep of `frontend/src` found no other callers of `stemFigurePalette`/`STEM_EXPORT_*`, so removing the export constants breaks nothing currently in the tree. Later tasks must use `"print"` (not `"export"`) for generated/printed figures and `"currentColor"` for in-app theme display.
- No full build/test suite run, per instructions — only the new test file.
