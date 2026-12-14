# Task report — mathematics stats stem figures

Status: complete. Files created (only these):

- `frontend/src/lib/stemFigures/mathematicsStats.ts` — exports `MATHEMATICS_STATS_FIGURES`
- `frontend/tests/stemFiguresMathematicsStats.test.mjs`
- this report

No existing file was edited. `registry.ts` does not yet import this module; integration is left to the coordinator.

## Types ported (subject `mathematics`)

| type | label | upstream generator |
|---|---|---|
| `mathematics_box_plot` | Box Plot | `box-plot` |
| `mathematics_dot_plot` | Dot Plot | `dot-plot` |
| `mathematics_scatter_plot` | Scatter Plot | `scatter-plot` |
| `mathematics_bar_graph` | Bar Graph | `bar-graph` |
| `mathematics_stem_and_leaf` | Stem-and-Leaf Plot | `stem-and-leaf` |
| `mathematics_cumulative_frequency` | Cumulative Frequency Graph | `cumulative-frequency` |
| `mathematics_two_way_table` | Two-Way Table | `two-way-table` |
| `mathematics_histogram` | Histogram | `histogram` |
| `mathematics_normal_curve` | Normal Curve | `normal-curve` |
| `mathematics_venn_diagram` | Venn Diagram | `venn-diagram` |
| `mathematics_tree_diagram` | Tree Diagram | `tree-diagram` |
| `mathematics_pie_chart` | Pie Chart | `pie-chart` |

Each def carries registry `width`/`height` intrinsic defaults; renderers map their layout into the authored `(width, height)` box directly (no `<g transform>` letterbox wrapper except typographic rotation of category/side-title text).

## What was ported

Settings defaults are verbatim from upstream `settings.ts` per generator (including empty-data defaults: box/dot/scatter/bar/cumulative/histogram/two-way/pie ship with no rows, so defaults render their empty axes/table/blanks exactly as upstream does), then cleaned with upstream rules: enum allow-lists (`oneOf`/`Object.hasOwn` guards, so `__proto__` falls back), title/label modes `text`/`blank`/`none`, upstream range fallbacks (invalid range → fitted auto range; blocks/ticks caps 50/100), and upstream per-field caps (table 30 rows × 6 columns, dot count ≤100/value, scatter ≤200 points, histogram/cumulative bins, stem rows ≤40, venn elements, tree ≤4 stages/≤36 paths, pie ≤12 sectors, normal regions ≤4/marks ≤6, `|z| ≤ 6`). Backstops: label strings ≤400 chars (data DSL strings ≤4000), arrays sliced to 512 before per-generator caps, parsed numbers clamped to ±1e12.

Parsers ported as pure functions (no eval anywhere — upstream's Caret `parseNumber` replaced by a small safe parser):

- typed numbers: decimals, `a/b`, mixed numbers, `2pi`/`π/4` forms, `°` stripped — used for all range fields, normal mean/SD/bounds, cumulative bin starts;
- data lists (`parseData`, dot-plot `readList`/`readCounts` with fraction/mixed handling and auto-ranging, scatter `readPairs` incl. `(x, y)` form and heading-line skip, histogram/cumulative `binData` with `left`/`right` edge rules);
- tables (`cleanRows`/`readTable`/`readValue` with `±` errors and thousands commas, `parseBin`/`parseUpTo` for `10–20`, `10 ≤ x < 20`, `up to 20`);
- bins/auto axes (`niceRange`, dot-plot `autoRange`, scatter `autoAxis` with zero-start and break blocks), box five-number summaries (TI-84 halves) and 1.5·IQR outlier whiskers;
- stem-and-leaf stems (`place`/`rowOf`/`stemRows`/`autoUnit`, split 1/2/5, negative stems, key example + `keyText`);
- scatter own-line parser (`y = 2x + 1`), least-squares `r`/`r²` with upstream rounding;
- cumulative tables (frequency/cumulative/data modes, `lowest` guessing, quartile/readings read off the drawn join to a tenth of a block, monotone-cubic smoothing ported from `stats/smooth.ts`);
- two-way solver (missing counts worked out from row/column lines until fixpoint, relative frequencies count/row/column → decimal/percent/stacked-fraction);
- histogram measures (frequency/relative/percent/density, auto by bin equality), frequency polygon with closing ends;
- normal curve (`Phi`/`PhiInverse` ported, regions by value/z/area incl. outside spans, empirical-rule vs exact percents, density axis);
- venn regions (text split at commas, sets mode element sorting with range lists, circle geometry and arc-built region paths ported from `regions.ts`);
- tree (fraction/decimal/percent probabilities as typed, path products in lowest terms, stage titles, outcome column, grow-on-clash spacing);
- pie (counts/percent/degrees with typed total, fraction-of-whole labels, sector labels incl. blank/letter, inside-fit search then outside fan-out with leaders).

Paints come only from palette roles and `seriesPaint` (local `paintChunk` emits inline `style` for `var(--stem-cat-*)`); the only hex literals are `#000000` (print ink via palette) and `#ffffff` knockouts. Print mode is all-black, so series stay legible via labels/geometry/explicit hatch lines (sampled diagonal/back/cross/dots/horizontal lines clipped by point-in-shape tests — no patterns). Enum lookups are guarded; every coordinate passes finite/clamp formatting and tick/text numbers are expanded from exponent form, so hostile `1e308`/`NaN`/`Infinity` settings cannot leak `NaN`/`Infinity`/exponent numerals (displayed typed text is also sanitised for those tokens). DOCX-safe subset only: no pattern/clipPath/mask/filter/markers/use.

## Simplifications (recorded per spec)

- Fraction tick labels are single-line `1/2` text (upstream stacks them); fraction axis titles are horizontal at top-left (upstream rotates them).
- Scatter/histogram axis breaks draw the zig-zag over the axis line (white cover only in print mode, since theme background is unknown) instead of breaking the axis stroke.
- Tree probabilities and venn contents are plain text (upstream typesets math: stacked fractions, serif digits); pie inside-label halo is dropped in favour of ink/white text by fill darkness.
- Two-way "missing value" readout and fillable-totals button logic are not rendered (they are editor UI; the table itself matches); histogram whole-number-bin (9.5–19.5) warning is not applied to edges.
- Normal-curve label collision avoidance and venn growth fit-testing are approximations of upstream's placers (bounded attempts, then scale-to-fit); extremely long labels may overlap edges rather than grow the figure.
- Very long stem rows / dot columns / venn regions are truncated to fit the authored box (upstream grows its intrinsic canvas instead).

## Verification

- `node --test tests/stemFiguresMathematicsStats.test.mjs` (workdir `frontend`): **50 pass, 0 fail**. Covers, for every def: defaults and `{}` render non-empty inner markup under both palettes; print hex paints ⊆ {#000000, #ffffff} with no `currentColor`/`var(--stem-cat` and no banned DOCX features; theme output has no pure black; default text x stays inside the box; a hostile merged-settings object (script labels, `1e308`/negative/tiny exponents, `__proto__`/`constructor` enums, 600-element arrays incl. malformed data strings, huge tree/normal inputs) renders under both palettes with no `NaN`/`Infinity`/exponent numerals outside text content and no unescaped `<script>`.
- Manual spot checks (node, populated settings, both palettes, 480×280 / 120×80 / 1600×1200): box medians and tick ranges, dot stacks, scatter fit equation/`r`, bar values/key, stem key line (`Key: 1 | 2 = 12`), cumulative median reading (19.5), two-way totals/diagonal titles, histogram polygon values, normal area `0.1587` for X>115 (μ=100, σ=15) and exact percents, venn shaded overlap, tree default `H, H` paths at 0.25, pie percent labels — all finite, all text inside the box.
- Not run, per instructions: full test suite and `npm run build`. TypeScript was not type-checked with `tsc`; the file follows `economics.ts` patterns (erasable syntax only, `import type` for types) but a full build remains the coordinator's check. One fix during cleanup: horizontal (`bars`) bar-graph centres now use the plot-y slot (previously the x slot).

## Risks / unresolved

- Visual parity is semantic, not pixel-identical (see simplifications); a screenshot pass against upstream previews at defaults is still worthwhile.
- The range-number parser diverges from Caret on exotic inputs (e.g. `1+2`, `sqrt(2)` — those now read as invalid and fall back to the fitted range). Typing `1e3` in a range still parses as 1000.
- Print-mode output is bulky for many-series bar/pie figures (explicit hatch lines, ~15–35 KB of markup) — harmless for DOCX but worth knowing.
- Data DSL strings are capped at 4000 chars and parsed values at 512 entries (scatter points capped at upstream's 200); a legitimate paste beyond that truncates silently rather than erroring.

## Follow-up — tsc fixes (type-only, no behaviour change)

Integration `npx tsc -b --force` reported 7 errors in `mathematicsStats.ts`, all fixed at source:
unused `enumKey` helper and pie `leftEmpty` removed; unused parameters renamed `_look` (`fillOpacityFor`), `_pal` (`zigzagH`/`zigzagV`), `_t` (venn sets-mode row builder); `AxSpec` gained the optional `numbering?: Numbering` field it was already assigned/read through (no cast). Verified: `npx tsc -b --force` now shows no errors in `mathematicsStats.ts` (a remaining error in `mathematicsGeometry.ts` belongs to another chunk), and `node --test tests/stemFiguresMathematicsStats.test.mjs` still passes 50/50.
