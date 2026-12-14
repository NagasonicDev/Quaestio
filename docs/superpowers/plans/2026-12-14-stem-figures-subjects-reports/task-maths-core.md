# Task report — mathematics core stem figures

Status: complete. Files created (only these):

- `frontend/src/lib/stemFigures/mathematicsCore.ts` — exports `MATHEMATICS_CORE_FIGURES`
- `frontend/tests/stemFiguresMathematicsCore.test.mjs`
- this report

No existing file was edited. `registry.ts` does not yet import this module; integration is left to the coordinator.

## Types ported (subject `mathematics`)

| type | label | upstream generator |
|---|---|---|
| `mathematics_coordinate_grid` | Coordinate Grid | `coordinate-grid` |
| `mathematics_number_line` | Number Line | `number-line` |
| `mathematics_double_number_line` | Double Number Line | `double-number-line` |
| `mathematics_tape_diagram` | Tape Diagram | `tape-diagram` |
| `mathematics_table_of_values` | Table of Values | `table-of-values` |
| `mathematics_mapping_diagram` | Mapping Diagram | `mapping-diagram` |
| `mathematics_length_reading` | Length Reading | `length-reading` |
| `mathematics_protractor` | Protractor | `protractor` |

Each def carries registry `width`/`height` intrinsic defaults; renderers letterbox-fit their intrinsic layout into the authored `(width, height)` box by coordinate mapping (no `<g transform>` anywhere, DOCX-safe).

## What was ported

Settings defaults are verbatim from upstream `settings.ts` (including nested row/tape/line defaults), then cleaned with the same rules upstream applies: enum allow-lists, range fallbacks (invalid axis = 0..15 by 1; invalid number line = −10..10 by 1), legacy upgrades kept where cheap (grid blank-label → blank-title; number-line legacy `inequality` string and `points` style), label modes `text`/`blank`/`none` honoured, and upstream per-field caps (tape label 40 / name 30 / part-size 12, protractor point letters 3 / angle text 12, table 20 values, double-line intervals 1–20 and ≤3 lines, tape ≤5 tapes / ≤24 parts / ≤8 braces). Global backstops: strings ≤400 chars, arrays sliced to 512 before per-generator caps.

Parsers (upstream uses Caret; replaced with a small safe recursive-descent parser to AST → numbers only, never eval):

- typed numbers for ranges: decimals, fractions `a/b`, `pi`/`π` multiples, `sqrt(2)`, `%`-free, `°` stripped, implicit multiplication (`3sqrt(2)`, `2π`, `2x`);
- coordinate equations: sampled linearity test mirroring upstream `sidesGraph` (line `a·x+b·y+c=0` vs curve `y=f(x)` via `F=A·y+B`), functions sin/cos/tan/sec/csc/cot/arcsin/arccos/arctan/sinh/cosh/tanh/ln/log(+base subscript)/exp/abs/`|x|`, real odd-root powers, angle unit radians/degrees; points `(2, 3)`, labelled points `A(1, 2)` / `P(0.35)` via a port of `splitLabels`; inequalities (single, chained compound, ≤/≥ strictness → dashed boundary) with half-plane clipped regions or curve regions, tint or explicit hatch lines; domain suffix `, −2 ≤ x < 3` with open/closed endpoint circles;
- number line: interval sets from chained comparisons (incl. `≠` and `or`/`and` clauses), points lists, sequences `aₙ = 1/n` over `first..last` (≤100 terms), colour-grouped rows, open/closed endpoints, ray arrows past the ends, crosses;
- tape: `valueOf` numeric labels (mixed numbers, fractions, `$`/`%` marks), typed `sizes`, unknown-part lengths solved from brace totals by Gaussian elimination, average-known fallback; `scale`/`equal` and `unit`/`width` align modes; group dividers; shades none/gray/blue/yellow as flat fills, hatch/dots/cross as explicit lines/dots;
- table of values: rule source (range or list x-values, rule read through the coordinate parser incl. `y=…`/`f(x)=…` normalisation, exact-fraction / decimal / π-multiple writing via `writeValue` logic), typed source (rows as x/y pairs), clicked blanks `x3`/`y3`, across/down, gray/plain headers, title and shown/blank rule;
- mapping: list parsing (commas/semicolons/tabs/newlines/spaces-between-numbers), de-duplication, arrows by item text, oval/box/none shapes with side and main titles (text/blank);
- length reading: metric/imperial ruler scales (minor marks, estimated-digit snapping, `marksFit`), ticks/numbers, objects (marbles/rock/cylinder/cube per upstream `objects.ts` placement), guides, schematic magnifier zoom circles, title/answer-key line;
- protractor: two/one scales, marks 1/5/10, numbers every 10/30/90, right/left/any starts, second angle (`next`, `arc2`/`label2` same/on/off semantics), `turn` rotation of the whole figure, ray caps (triangle/line/circle/none), optional lettered points, angle arcs with measure/text labels, title/answer-key.

Paints come only from the palette roles and `seriesPaint` (categorical via inline `style` for `var(--stem-cat-*)`); no hex literals exist in the file. Enum-keyed lookups are guarded (`oneOf` allow-lists, `Object.prototype.hasOwnProperty` for colour/subscript maps), so `__proto__`/`constructor` settings values fall back to defaults. All coordinates pass through finite/clamp formatting; tick numbers are expanded from exponent form, so hostile `1e308` settings cannot produce `NaN`/`Infinity`/exponent numerals. DOCX-safe subset only: no pattern/clipPath/mask/filter/markers/use; hatching is explicit line segments, arrowheads explicit polygons.

## Simplifications (recorded per spec)

- Fraction tick labels are single-line `p/q` text (upstream stacks them); protractor numbers are horizontal (upstream rotates them along the radius); coordinate-grid y-axis title is horizontal (upstream rotates it). No `transform` attributes are emitted anywhere.
- Coordinate-grid asymtotes: only vertical break lines when `asym: "shown"`; end (slant/horizontal) asymptotes are not computed. Curve breaks/holes are detected from sampled jumps rather than upstream's divisor-zero search; holes are not circled.
- Number-line labels above the line use one row (no collision-level stacking); double-number-line has no stagger rows and no split unit row for line labels.
- Tape curly braces are bracket polylines, not true curly-brace paths; brace row packing and right-side obstacle avoidance are simplified stacking.
- Table/math text is plain text (π via replacement, `^2`→`²`), and table headings are not bold.
- Length-reading magnifiers are schematic zoom circles with chord-clipped ticks, not true clipped magnification; object shading is flat muted fills, not upstream's gray streaks/highlights.
- Protractor thin-angle labels are placed at a clamped mid-angle radius (upstream relocates them beside the rays).

## Verification

- `node --test tests/stemFiguresMathematicsCore.test.mjs` (workdir `frontend`): **34 pass, 0 fail**. Covers, for every def: defaults render non-empty under print and theme palettes; print hex paints ⊆ {#000000, #ffffff} with no `currentColor`/`var(--stem-cat`; theme output has no `#000`/`#111`/black; banned DOCX features absent; `{}` settings render under both palettes; a hostile merged-settings object (script labels, `1e308`/`-1e308`, `__proto__`/`constructor` enums, 600-element arrays) renders finite output with no `NaN`/`Infinity`/exponent numbers and no unescaped `<script>`.
- Manual spot checks (node, defaults-based): coordinate grid `y=2x+1`, `y=x^2−4`, `(2, 3)`, `y>2x+1` produced line/curve/point markup; number line `−2 < x ≤ 3` + `P(1.5)` rendered the `P` label; tape defaults show `45` and brace `120`; table rule `y=2x+1` shows −3…7 values; mapping shows `Input`; protractor shows `0` and `180`.
- Not run, per instructions: full test suite and `npm run build`. TypeScript was not type-checked with `tsc`; the code follows the `economics.ts` patterns (erasable syntax only, `import type` for types, numeric enum validation via a local helper) but a full build remains the coordinator's check.

## Risks / unresolved

- Visual parity is semantic, not pixel-identical (see simplifications); a screenshot pass against upstream previews at defaults is still worthwhile.
- The expression parser diverges from Caret on exotic inputs (e.g. Unicode sub/superscripts beyond `log_2`, implicit function application precedence); unparseable rows draw nothing for that row, matching upstream's error-row behaviour.
- Very long mapping lists are capped at 64 items/side as a backstop (upstream has no cap); tape unknown-solving only uses above/below brace totals.

## Follow-up: tsc fixes (type-only, no behaviour change)

Integration `tsc` reported six errors in `mathematicsCore.ts`; all fixed at source:

- `toks` possibly null in `parseAst` (2 sites): added a non-null `tokens` alias after the existing guard; parser internals now reference it. Runtime identical.
- `read.values` possibly null in the number-line row loop: hoisted to a const `rowValues` so narrowing survives the `forEach` closures. Runtime identical.
- Unused `CG_ROW_DEFAULTS` and unused `axisW` declarations: removed.
- TS2367 at the coordinate-grid `hasTitle` line: the clause `(title.trim() && titleMode === "text")` was dead by construction — in `titleMode !== "none" || …` the right side only runs when `titleMode === "none"`, so `=== "text"` could never be true. Simplified to `titleMode !== "none"`, which is exactly the previous runtime value. Note: the upstream-intent form (`blank || (text && trimmed title)`) would differ only when `titleMode` is `text` with an empty title, by dropping the reserved title-row margin; left as-is to keep output unchanged.
- Verified: `npx tsc -b --force` (frontend) reports no errors in `mathematicsCore.ts`; `node --test tests/stemFiguresMathematicsCore.test.mjs` still passes 34/34.
