# Rescan + shaded rollout — status (context checkpoint)

State as of this checkpoint. Compression is disabled for the session; this file is the durable record.

## Done
- Stem-figure generators updated (uncommitted): theme-mode white shape fills → transparent outlines; new `settings.shaded: true` renders solid/white fills as spaced diagonal ink lines clipped to shape (explicit line geometry, DOCX-safe, no SVG patterns). Palette already flipped via CSS vars.
  - Files: frontend/src/lib/stemFigures/{palette.ts,shared.ts,physics.ts,chemistryStructures.ts,chemistryInstruments.ts,biology.ts,mathematicsStats.ts,mathematicsShapesEditors.ts,mathematicsGeometry.ts,economics.ts,legacy.ts} + frontend/src/lib/stemFigures.ts (settings.shaded → palette).
  - Gates after generator change: test:stem-figures 477/477, npm test chain PASS, build PASS. Smoke: all 128 types theme = no white shape fills; shaded customs/bars hatch both modes.
- C-class rescan + shading scan: all 22 diagram-bearing courses done by parallel subagents (proposal-only). Outputs in C:\Users\adamq\AppData\Local\Temp\opencode\audit\rescan_<course>.json + shaded_<course>.json.
  - New B proposals applied: 17 net (physics 542/633/594; engineering 22/126 [34 reverted at visual]; indtech 40; maths-advanced 6/7/8/9 normal_curve + 14-18 bar_graph; standard 181; earth 54).
  - Shaded recommendations applied: 16 blocks (chemistry 99; engineering 130; indtech 98/100; ext2 367/403/473/542/563; standard 109/136; physics 424/522/523/533/614). Standard 94 deferred (line-only custom, needs filled polygons added).
  - Generator fixes made during apply: physics drawObject shaded→"white" fill (ext2 incline theme hatch), pulley drawHangBlock shaded→"white", mathematicsGeometry shapeWrap hatch (segP takes Pt tuples — fixed after safeRender fallback debug), physics wedge polygon fill → "none" always (no print wedge hatch).
- Applied via audit\apply_rescan.py (backups audit\backups\<course>_20261215-15*.qb, logs rescan_applied_<course>.json). Render-verified: audit\render2\<course>\page*.png (raster|print|theme), render2\render_check.json — all proposals hatch both modes, theme no white shape fills/pure black, print hexes clean. Visual review done: ALL KEEP except engineering idx34 REVERTED (central rectangle/hole missing) and re-applied without it (backup engineering-studies_20261215-153543.qb).
- Temp scripts deleted: frontend/roundtrip_tmp.mjs (earlier), shaded_tmp*.mjs, dbg_tmp.mjs, render_rescan_tmp.mjs.

## Remaining (in order)
1. Run verify_rescan.py (written, not yet run): zip entries order, non-course.json byte-identical, changed leaves only content.figure_type/settings/alt_text for the 8 touched courses (physics-2017, engineering-studies, industrial-technology, mathematics-advanced, mathematics-standard, earth-environmental-science, chemistry-2017, mathematics-extension-2) vs rescan backups in rescan_applied logs.
2. Re-render ext2 only to confirm wedge no longer hatches in print (403/563) — recreate temporary render script if needed (pattern: registerHooks + stemFigureSvg from frontend/tests/stemFigures.test.mjs header; extractor patterns in audit\extract_rescan_blocks.py / render2 pages).
3. Round-trip parse: recreate frontend/roundtrip_tmp.mjs using vite ssrLoadModule('/src/lib/exchange.ts') + parseCourseBundle(File) per tests/courseBundleLimits.test.mjs:6-8, run from frontend/ cwd for the 8 courses, then DELETE the temp file.
4. Gates: npm run test:stem-figures (fresh physics/geometry edits since last run), npm run build (tsc). Full npm test if time.
5. Append addendum to docs/prompts/audit-template-stem-figures-report.md: rescan totals (17 new B conversions → overall 377+17=394, coverage (87+394)/2712=17.7%), 16 shaded applications (+94 deferred), per-item table from rescan_*.json/shaded_*.json, remaining feature gaps (bounded-region/circular-segment shading in coordinate_grid/circle; mathematics_circle shade forced 0 at mathematicsGeometry.ts:~3259 blocking ext1 idx108 wedges; coordinate_grid equations silently dropped class; glyph garbling), verification results.
6. No commits unless user asks. Pre-existing dirty files NOT to touch: .opencode/skills/*, skills/, .vite/, frontend/src/lib/{db/sqlite,exchange,id}.ts, frontend/tests/importQuestionIds.test.mjs, deleted mathematics-extension-2-question-import.skill. Audit commit 4f565f7 already pushed earlier; generator+rescan changes are uncommitted on top.

## Key numbers
- Audit totals: 2712 diagram blocks, 87 pre-existing stem (ext2 legacy), 2625 asset-backed classified: A55, B-convert322, B-not47, C2201, applied 377. After rescan: +17 proposals = 394 new conversions.
- Shaded recs applied 16 blocks; deferred standard idx94.
