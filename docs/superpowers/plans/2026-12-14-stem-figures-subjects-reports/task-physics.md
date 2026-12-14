# Physics stem-figures port — task report

Status: complete (code + tests). Not committed, per instructions.

## Files created (only these)

- `frontend/src/lib/stemFigures/physics.ts` — exports `PHYSICS_FIGURES: StemFigureRendererDef[]` (19 defs, subject `physics`).
- `frontend/tests/stemFiguresPhysics.test.mjs` — direct-module tests (registerHooks pattern).
- This report.

No existing file was edited. `registry.ts` does not yet import `PHYSICS_FIGURES` (parent wires it in); until then the types are reachable only by importing `physics.ts` directly, as the test does.

## Types (19)

`physics_free_body_diagram`, `physics_vector_diagram`, `physics_inclined_plane`, `physics_pulley`, `physics_projectile_motion`, `physics_motion_graphs`, `physics_motion_map`, `physics_spring_scale`, `physics_length_reading`, `physics_waves`, `physics_circuit_diagram`, `physics_ray_diagram`, `physics_electric_and_magnetic_fields`, `physics_circular_motion`, `physics_roller_coaster`, `physics_lever`, `physics_torque`, `physics_pendulum`, `physics_spring`. Labels are the upstream catalogue names without trailing "Generator".

## Port approach

- Settings defaults are the upstream `settings.ts` defaults verbatim (field names, values, list rows, label DSLs such as `F_g`, `v_{0x}`, `m_1 g`, `Deltax`). Labels keep the upstream `{mode, text}` object shape; the flat economics spelling (`<key>` string + `<key>Mode`) is also accepted by the renderer helpers.
- Sanitisation via `shared.ts` helpers (`num`, `oneOf`, `clamp`) with upstream per-field min/max, list caps (forces 8, vectors 3, loads 4/6, segments 6, points 2–8, objects 3), backstops (strings ≤400, arrays ≤512). Enum lookups are validated with `oneOf`/own-property checks before indexing records, so `__proto__`/`constructor` values cannot leak prototype values (covered by the hostile test).
- Label DSL is parsed by a pure local parser (`mathText`): symbol names (`theta`→θ, `lambda`→λ, `mu`→μ, `omega`→ω, `deg`→°, `Delta`, `Omega`, …), `_x`/`_{0x}` subscripts and `^2` superscripts to Unicode sub/superscripts, `\vec{}`/`\mathbf{}` stripped to their letters. No `eval`/`Function`/caret dependency anywhere; the only "expressions" in physics settings are label texts and numeric fields.
- Colours only through the palette: ink for structure, `seriesPaint` categoricals when a generator's `color` option is on. A local `paintChunk` emits `style="fill:var(--stem-cat-*)"` for CSS-var paints. DOCX-safe subset throughout: no pattern/clipPath/mask/filter/markers/use; arrowheads are explicit polygons, hatching is explicit lines, field lines are traced polylines clipped manually.
- Graph figures (motion graphs, waves) reuse the economics approach locally: a slim panel class with fitted/manual axes, gridlines, clipped polylines (Liang–Barsky), dotted joins, and axis titles through the same label decoder.
- Intrinsic layouts that upstream fixes at 640×420 (fields, pendulum) or computes in drawing units (free-body, vector, spring scale, ruler) are letterbox-fit into the authored box; other figures are laid out directly in the authored box with upstream proportions/constants (wheel radii, vector lengths, object sizes from upstream `objects.ts`: block 56, ball 52, cart 44 high at size 1).

## Per-generator notes / simplifications

- Free-body / vector: layout port including same-direction side-by-side forces, angle arcs, components, resultant, grid squares, and a port of upstream `placeLabels` for label collision avoidance. Vector `notation` arrow/bold wraps letters as `\vec{}`/`\mathbf{}`, which the text decoder then strips — drawn letters are identical either way (limitation, see Risks).
- Inclined plane / pulley: simplified builders (upstream layouts are 400–800 lines with collision solving). Setups, joined/touching rows, surface hatching, marks and the vector toggles are honoured; label placement is by fixed offsets clamped into the box, so dense vector combinations may crowd more than upstream.
- Projectile: unit-space parabola (v₀=g=1) fitted to the box; path cut past the velocity head, components, gravity at ¾ flight, height/range/cliff marks as upstream.
- Motion graphs/map: segment integration ported exactly (`motionOf`, `positionAt`, `velocityAt`, boundaries); fitted axes via a port of `niceRange`/`fitAxes`; motion-map runs, merged rest dots, arrow scaling, label levels and acceleration marks ported in simplified form. Map samples are capped at 240 (upstream can draw ~700 at Δt=0.5 over 360 s).
- Spring scale: scale tables, zero-offset/force tidying and answer lines ported; body, slot, ticks in N and/or g, pointer, hook, hanging block/masses, unloaded twin, and a magnifier inset showing ±`span` numbered steps around the pointer.
- Length reading: ruler (metric/imperial scales, snapping, ticks, objects, end magnifiers with chord-clipped ticks), caliper (main/sliding scales, aligned-mark highlight, jaws objects, printed least count, closed twin, close-up strip) and micrometer (sleeve/thimble marks from the reading decomposition, datum line, frame, close-up strip, closed twin). Jaw/body silhouettes are simplified; scale readings are exact.
- Waves: transverse sine, longitudinal bunched-line band (compressions at crests), wavelength/period + amplitude dimension marks per upstream `planMarks` logic, fitted or typed axes, crest/trough/compression/rarefaction notes.
- Circuit: series loop and parallel ladder layouts built from the settings (source, switch, ammeter placement and order per upstream `circuitOf`); US/IEC symbols, battery plates, polarity marks, automatic R/L numbering, voltmeter circles with leads. Wire runs stop at symbol edges.
- Ray diagram: optics ported exactly (signed focal length, image equation, principal rays); fitting, lens shapes/symbols, mirror arcs with back-hatching, dashed virtual extensions, dimension marks, cm scale, answer lines.
- Fields: charge field lines traced through the real 1/r² field (RK4, upstream algorithm), plates, bar magnet (pole-face field, traced loops + axis lines), wire circles with right-hand-rule heads.
- Circular motion: top view (string/turntable/road, multiple positions, inner turntable object, radius/diameter/angular-speed/angle marks), vertical circle (string/loop/hill/dip with contact-force lengths from upstream `contactOf`), conical pendulum (ellipse path, tension/gravity/components, velocity dot/cross).
- Roller coaster: monotone-cubic track through the points, loop sized to available room, height/length marks, rough hatching, object and velocity arrows.
- Lever: drawn arms, arrow-length scaling, mass→weight conversion and answer lines ported (3 s.f. worked values). Torque: beam/loads/supports/cable ported with distance-row marks and support-force arrows; moment sums are not drawn (upstream only uses them for the answer key in the panel).
- Pendulum: pivot placement, swing ghosts, path arc, angle/height marks, tension/weight/component arrows ported in simplified form. Spring: coil paths (zigzag/loops) redrawn per length, series/parallel arrangements, before/after and three-position pictures, extension/length/equilibrium marks, motion arrows.

## Verification

- `node --test tests/stemFiguresPhysics.test.mjs` (from `frontend/`): **80 tests pass, 0 fail**. Coverage: exact 19-type catalogue; for every type, defaults and `{}` under both palettes render non-empty clipped-free SVG; print output hexes ⊆ {#000000, #ffffff} with no `currentColor`/`var(--stem-cat-`/banned elements; theme output has no pure black; every text `x` at defaults lies within the viewBox width; a hostile-settings test (prototype keys, 1e21/Infinity/NaN numbers, `<script>` labels, 600-item arrays) asserting no NaN/Infinity/exponent notation, escaped labels, no theme black leak, and no prototype pollution; a variant test exercising each setup branch (pulley table/ramp/tackle, ray elements, field setups, circular setups, length instruments, spring orientations…).
- One-off bounds sweep over defaults (both palettes): all geometry coordinates (lines, circles, polygon points, texts) inside the authored box. Scratch script was in Temp and has been deleted.
- No full suite/build run, per instructions. `physics.ts` uses only type-stripping-safe TypeScript (same style as `economics.ts`); it has not been type-checked with `tsc`.

## Risks / concerns for the integrator

1. **Not yet registered**: `registry.ts` must add `PHYSICS_FIGURES` (and `package.json` test wiring is out of scope here) before the types work through `stemFigureSvg`/`stemFigureDefaults`. The per-type `width`/`height` defaults chosen here (e.g. spring scale 340×560, length reading 720×340) should be sanity-checked in the editor picker.
2. **Fidelity**: pulley, inclined-plane, caliper/micrometer silhouettes and circular vertical views are semantic approximations of upstream, not pixel ports; label collisions are mitigated by clamping rather than upstream's full placer in those figures. Worth a visual pass against upstream previews at defaults before shipping.
3. **Notation**: `arrow`/`bold` vector notation currently renders the same letters (commands stripped). If bold/arrow-over-letter is wanted, `mathText`/`Ctx.textStr` need a bold flag / combining-arrow handling.
4. **Performance**: field-line tracing runs per render (~20–30 ms for the largest densities in tests); acceptable for static figures, but the parent may want caching if previews re-render on every keystroke.
5. **Answer keys** are drawn only for generators whose upstream settings carry `answerKey` (motion map, spring scale, length reading, ray diagram, lever); they reserve strip space at the bottom of the box via `frameBox`.

## Follow-up: tsc clean-up (integration build)

Fixed all `physics.ts` errors reported by `npm run build` (`tsc -b`), type-only/minimal, no behaviour change:

- Deleted genuinely unreferenced helpers after grep (single definition-only hit each): `componentLbl`, `round2`, `groundLine`, `wallLine`, `micrometerReadingOf`; also deleted dead locals (`ln` in the caliper draw, an unused tick `y` in spring scale, the recomputed-but-unused ruler `lengthV`/`sc`/`shortestLen` in `lengthRender`, and the unused `const d` in `fieldsRender`).
- `frontBase` (pulley table/ramp): initialised to `pt(0, 0)` so it is assigned on all paths; its only read is the existing `void frontBase`, so output is unchanged.
- Motion-map acceleration levels: corrected the declaration to `[number, number][][][]` (runs × levels × intervals) with a typed empty-array mapper — the runtime structure was already three-dimensional; only the annotation was one level short.
- Unused parameters (`rulerScaleOf`'s `d`, circular `centreOf`'s `nm`): renamed with `_` prefix plus `void` reads.

Verification: `npx tsc -b --force` from `frontend/` reports no errors in `physics.ts` (one unrelated error remains in `mathematicsGeometry.ts`); `node --test tests/stemFiguresPhysics.test.mjs` still passes 80/80.
