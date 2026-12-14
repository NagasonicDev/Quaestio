# Chemistry structures chunk — report

Status: complete. 13 types ported in one new module; tests pass.

## Created

- `frontend/src/lib/stemFigures/chemistryStructures.ts` — exports `CHEMISTRY_STRUCTURES_FIGURES: StemFigureRendererDef[]` (subject `chemistry`), header `// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md`. No existing file edited (registry/facade wiring left to the integrator, per brief).
- `frontend/tests/stemFiguresChemistryStructures.test.mjs` — imports the module (and palette) directly, `registerHooks` pattern copied from `stemFiguresEconomics.test.mjs`.

Types: `chemistry_chromatography`, `chemistry_structure_editor`, `chemistry_particle_diagram`, `chemistry_bohr_model`, `chemistry_nuclide_notation`, `chemistry_lewis_structures`, `chemistry_vsepr_shapes`, `chemistry_dot_and_cross`, `chemistry_orbital_diagram`, `chemistry_line_spectrum`, `chemistry_photoelectron_spectrum`, `chemistry_mass_spectrum`, `chemistry_electrochemical_cells`.

## Ported (settings defaults verbatim from upstream `settings.ts`)

- **chromatography**: samples DSL as data (name + colour/distance spots, cleanName ≤12, ≤6×5, front 4–15 cm clamped, spots capped at front), before/after papers, beaker/solvent/rod setup, measurements (double-headed dimension arrows as explicit polygons), part labels with leaders, Rf answer key.
- **structure-editor** (from `lib/editors/structure-editor/`, static renderer): `structure {atoms,bonds}` + view settings (`view/labelEnds/labelRings/acids/reverseLeft/numbering/flip/caption`) with upstream editor defaults; default structure = upstream Preview (2-phenylethanol). Skeletal/carbons/condensed/full views, added hydrogens in full view, acid `CO₂H` groups, chiral `*`, carbon numbering. Drag editing out of scope as briefed.
- **particle-diagram**: kinds/looks tidied (≤4 kinds, counts 0–60), gas scatter (seeded, mulberry32), liquid pour, solid stack, lattice (pure/alternate/substitute/interstitial, touching/spaced), box(es) with single/double borders, arrow + label, key (particles or atoms list), `show` box/both/key.
- **bohr-model**: protons/neutrons (≤200), balls nucleus (seeded hex cluster, >40 falls back to text)/text/blank, shell electrons DSL (`"2-8-1"` string also accepted), even/paired placement, gained/lost electrons against the neutral ground state, colour/symbol choices, brackets+charge, shell labels, key.
- **nuclide-notation**: element/custom/particle kinds, Z/mass/charge clamping (mass ≥ Z, charge ≤ Z), shown/blank/off parts, box/line blanks, symbol/hyphen/both notations, name/symbol hyphen, sans/serif, answer key (name, counts, blanks).
- **lewis-structures**: formula parser (plain ASCII, sub/superscripts, charge patterns), octet/fewest builder (`correctStructures` explore port, 5000-state cap), all 21 listed structures, flat/shaped placement, resonance one/all with ↔, form index, lines/dots bond styles, formal charges, full/bonds/skeleton scaffolds, `changes` edits (string DSL or array) and `central` re-centring. Unresolvable formulas render the escaped formula + reason instead of crashing.
- **vsepr-shapes**: shape via Lewis resolve (octet, flat), full AXE shape-spec table (incl. planar radical), yaw/pitch view, schematic wedge-and-dash (wedge polygons, segmented dashes) and ball-and-stick (perspective), lone-pair lobes/dots/none, outer-atom pairs, bond-angle arcs + typed labels, charge brackets, Shape/Electron-geometry/AXE under-lines with question-blank mode, answer key.
- **dot-and-cross**: formula/name reader (common names, atoms up to Ca, binary ionic compounds, covalent molecules via Lewis with formal-charge/octet checks), owners/marks (dot/cross/open circle/open square, swap), inner shells, every/numbered ionic layouts, charges show/blank/none, `edits` DSL (`e3x_s1_c0b`), blank-electrons mode, answer lines. Unreadable species render escaped formula + reason.
- **orbital-diagram**: ground-state configurations (filling order, NIST exceptions, cation loss order), noble-gas core, filling/shell order, Hund ground orbitals, teacher `changes` (tidied to drawn sublevels), row/energy arrangements, squares/lines, up/down/pair arrows (full/half heads as explicit lines), symbol/labels/config-line text/blank/none modes, extra empty sublevels, electrons on/off.
- **line-spectrum**: element presets (15 NIST line sets), custom lines parser, mixtures, emission/absorption/print styles (rainbow as explicit segment rects — no gradient), uniform/relative strengths, names/symbols/blank/none labels, bottom/each/no axis with ticks/numbers/title.
- **photoelectron-spectrum**: textbook + Lotz binding-energy tables (H–Xe), peaks per sublevel, log/linear/broken energy axes, Gaussian peak polylines or bars, dashed comparison element, sublevel/count/energy labels with stacking, y numbers/gridlines, names on/off, labelSize scaling, answer lines.
- **mass-spectrum**: full isotope table (CIAAW abundances), element/custom sources (typed `mass-pct` DSL string also accepted), percent/relative scales, fitted or typed x-axis, abundance labels with stacking, element name, leave-out peak, grid titles/numbers, answer key (relative atomic mass).
- **electrochemical-cells**: 8 metals with standard potentials, anode/cathode by potential, table/typed E°cell, digital/dial/coil meters, salt bridge, solution/electrode labels, electron-flow arrows, electrodes caption, answer key (half-reactions + overall).

## Colour / safety contract

- All paint goes through the palette: ink/muted/accent roles + `seriesPaint` (local `paintChunk` style form for `var(--stem-cat-*)`). Chromatography inks, Bohr component colours, VSEPR ball colours, dot-and-cross marks (when `color` on), spectrum lines/rainbow buckets, metal strips and meter needles map to categorical slots; upstream hex colours are never emitted. Print mode is therefore `#000000`/`#ffffff` only, with geometry/labels carrying meaning.
- Every renderer is total (any settings incl. `{}`), letterbox-fits its intrinsic layout into the authored box, and clamps all coordinates/text x inside the box. Numbers pass through finite/clamp helpers and are formatted with `toFixed` (no exponents, no NaN/Infinity).
- Sanitisation honours upstream per-field limits (formula 40, names, solvent 24, angles 60, …), arrays via shared `list` (≤512 backstop, smaller per-field caps applied on top). Two upstream-longer string fields exceed the 400 backstop deliberately: `changes`/`edits` DSLs are capped at 1600 chars (upstream allows up to ~200 edits). Enum lookups are validated with `oneOf` before any object access (prototype-safe); element/sublevel lookups use `Map`s. Parsers are pure (formula, changes, edits, custom lines, typed isotopes) — no eval/Function.
- DOCX-safe subset: no pattern/clipPath/mask/filter/markers/use. Wedges, dashes, arrowheads, halos and the rainbow are explicit geometry.

## Simplifications (vs upstream previews)

- Text widths estimated (~0.56em avg) instead of measured Arial metrics; only affects layout spacing (nuclide hyphen column, chromatography lanes, keys).
- Lewis `sideBySide` placement is greedy grouping instead of upstream's exhaustive permutation search; lone-pair directions use a greedy widest-gap search instead of the exhaustive candidate search. Resonance/builder logic is otherwise faithful.
- Dot-and-cross ionic `every` layout draws ions in a simple row (upstream centres the minority ion and mirrors anions so gained electrons face the metal).
- VSEPR bond-angle arcs use a simplified slerp arc + mid label (upstream scores every pair/swing against blockers) and lone-pair lobes are symmetrical balloon outlines.
- Particle-diagram key is a simplified listing (disc swatches + description/name + note) instead of upstream's spanned key layout; liquid settling and lattice placement follow upstream algorithms.
- PES y-axis title is drawn horizontally at top-left (upstream rotates it); mass-spectrum axis titles are horizontal (upstream rotates the y title on the shared grid) and caps/minor gridlines are not drawn. Digital voltmeter reading is set as text instead of seven-segment polygons.
- Structure-editor carbon numbering is simplified (ring order from top atom; longest carbon path by diameter) without upstream's principal-group locant ranking; hydrogen spread in full view is greedy.
- Answer keys are drawn as centred lines under the figure (upstream's FigureFrame key block); title/blank handling follows upstream label modes.

## Verification

- `node --test tests/stemFiguresChemistryStructures.test.mjs` (from `frontend/`): **56 pass, 0 fail**. Covers, per type: defaults + `{}` non-empty under both palettes; print hex ⊆ {#000000,#ffffff}, no `currentColor`/`var(--stem-cat`/banned elements; theme has no pure black; text x within the authored width. Plus hostile settings across all types (markup in formula/title/solvent/symbol, `1e308` numerics, `__proto__` enums, 600-item arrays): escaped output, no NaN/Infinity/exponent text.
- Manual spot-checks (throwaway script, not shipped): Lewis H₂O (4 lone dots, 2 bonds; dots style 8 dots), CO₂ double bonds, NH₄⁺ bracket charge; VSEPR NH₃ trigonal pyramidal, CH₄ ball-and-stick, H₂O `<109.5°` squeezed label; dot-and-cross H₂O crosses/dots, MgCl₂ charges; Bohr nucleus balls+electrons count, text nucleus, Cl⁻ gained-electron key; orbital O squares/arrows, Fe²⁺ 4s emptied; nuclide C/Cl-37/α values; PES Na log axis + 4 peaks, comparison element; mass Mg bars/labels, custom isotopes; line spectrum labels/axis, absorption segments; chromatography spots, dimensions, part labels; particle discs/charges, lattice 20 discs, key lines; cell Zn/Cu 1.10 V, dial + electrodes + electron flow; structure skeletal/full/condensed/numbering label sets.
- Not run (per brief: no full suite/build): `tsc`/Vite build, DOCX export check, light/dark screenshots. Registry wiring (`registry.ts`, facade, `stem_figure_types.json`) intentionally untouched — the integrator must add `CHEMISTRY_STRUCTURES_FIGURES` to the registry for the types to render through `stemFigureSvg`.

## Risks

- First-pass visual parity is approximate in the spots listed above; worth a screenshot pass against upstream previews before shipping defaults-heavy content.
- `solid` particle layout and PES broken-axis stretches are the least exercised paths (covered only by generic hostile/default renders).

## Follow-up (integration build fix)

Removed the seven TS6133 unused declarations reported by the integration `tsc -b` build, at source in `chemistryStructures.ts`, with no behaviour change: the `subNum` and `MASS_NUMBERS` constants, the dead Bohr `textFillFor` helper (and its `void` reference), the unused `ion` local in the Lewis ionic-formula rejection, `electronKeyOf`, the unused `g` callback parameter in the VSEPR lobe reach calculation (renamed `_g`), and the unused `d` alias in `massRender`. Verified from `frontend/`: `npx tsc -b --force` now reports no errors in `chemistryStructures.ts` (in fact no output at all), and `node --test tests/stemFiguresChemistryStructures.test.mjs` still passes 56/56.

## Reviewer findings (prototype crash, print contract, exponent leak)

- **Prototype-safe lookups**: added an `ownGet` helper (`Object.prototype.hasOwnProperty.call`) and guarded every settings-keyed plain-object map lookup in the file — `MOLECULE_NAMES_DC`/`ANION_NAMES_DC`/`DC_ION_CHARGE` (dot-and-cross name reading, the reported crash on `__proto__`/`constructor`/`toString`), plus `INK_IDX`, `P_RADIUS`, `P_DIRS`, `P_SHADE_FILL_OP`, `SIZE_WORDS`, `SHADE_NAMES`, `SYMBOL_DRAWN`, `PARTICLE_INFO`/`SYMBOL_TEXT` (via a single `pInfo` fallback), `LWIDTHS`, `POSN`, `LABEL_SCALE_MAP`, `Y_TITLES`, `METAL_INFO` (via `metalInfoOf`) and `SE_VALENCE`. Numeric-key tables (`EXCEPTIONS`, PES/isotope tables) and internal literal keys (`BEAKERS[side]`, `V_SPECS["3,0"]`, single-char edit-letter maps) cannot receive prototype keys and were left as-is. New tests render `formula: "__proto__" | "constructor" | "toString" | "toString ion"` through Lewis/VSEPR/dot-and-cross under both palettes asserting no throw and clean output (no NaN/Infinity/undefined/`[object`).
- **Salt-bridge print contract**: replaced the white bridge stroke with a white filled ribbon polygon (per-point normals ±8.5 units) behind the ink stroke — fill `#ffffff` in print, `none` in theme, following physics.ts `knockoutFill`. Verified: zero white strokes in either mode (remaining `#ffffff` uses in the file are all fills/text fills).
- **Exponent leak**: added `fixedTrim` (`toFixed(6)`, strip trailing zeros/dot) used by `msAbundanceText`'s tiny-value branch and by the custom-isotope `String(p.pct)` site in mass peak texts. New test: custom isotopes with pct `0.0000001` render with no exponent (`0%`).
- **Minor**: `font-weight` in `Ctx.txt`/`runTxt` now routed through shared `attr()`.

Verified from `frontend/`: `npx tsc -b --force` clean for `chemistryStructures.ts`; `node --test tests/stemFiguresChemistryStructures.test.mjs` passes 58/58 including the new cases.
