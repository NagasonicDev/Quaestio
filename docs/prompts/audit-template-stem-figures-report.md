# Audit report: template stem figures

Source prompt: `docs/prompts/audit-template-stem-figures.md`. Scope: every diagram block in all 34 template `.qb` bundles under `frontend/public/templates/hsc/<course>/<course>.qb` (zip: `course.json` + asset files; diagram blocks keyed by `question_id`, content `{block_type, content}`; raster = `content.asset_path`, vector = `content.figure_type` + `settings`).

Method in brief: Phase 1 scripted inventory (zipfile+json) reported before any bundle was touched; per-chunk classification subagents viewed extracted rasters on contact sheets plus individual images for candidates (values read only from the image, never `alt_text`); A (exact fit) and B (near fit, cosmetic diff only) conversions applied course-by-course after a timestamped backup outside the templates dir; `asset_path` and all asset files kept unchanged as fallback (only `content.figure_type`, `content.settings`, `content.alt_text` set); unverifiable values flagged instead of guessed. Verification per course: Python `qbx_lib` type check, `audit_qbx.py` run, zip-level import/export round-trip diff, `parseCourseBundle` round-trip parse, and side-by-side visual render (original raster vs `stemFigureSvg` print mode vs theme mode, screenshot-reviewed) with paint checks (print = pure black plus white knockout fills only; theme = no `#000`/`#111`).

## Coverage before/after

Overall diagram blocks: 2712. Stem-figure coverage before: 87/2712 = 3.2% (all pre-existing legacy figures in mathematics-extension-2, left untouched). After: 464/2712 = 17.1%. New conversions this audit: 377 (A 55 + B-convert 322). Classified asset-backed diagrams: 2625 (A 55, B-convert 322, B-not-converted 47, C 2201).

| Course | Diagram blocks | Stem before | Asset-only before | A | B converted | B not converted | C | Stem after | Coverage after |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ancient-history-2017 | 20 | 0 | 20 | 0 | 0 | 0 | 20 | 0 | 0.0% |
| biology-2017 | 49 | 0 | 49 | 0 | 3 | 2 | 44 | 3 | 6.1% |
| chemistry-2017 | 168 | 0 | 168 | 43 | 54 | 4 | 67 | 97 | 57.7% |
| chinese-continuers | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| chinese-extension | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| design-and-technology | 4 | 0 | 4 | 0 | 1 | 0 | 3 | 1 | 25.0% |
| earth-environmental-science | 59 | 0 | 59 | 0 | 3 | 0 | 56 | 3 | 5.1% |
| economics-2011 | 13 | 0 | 13 | 0 | 6 | 0 | 7 | 6 | 46.2% |
| engineering-studies | 145 | 0 | 145 | 0 | 7 | 0 | 138 | 7 | 4.8% |
| english-advanced | 13 | 0 | 13 | 0 | 0 | 0 | 13 | 0 | 0.0% |
| english-extension | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| english-standard | 3 | 0 | 3 | 0 | 0 | 0 | 3 | 0 | 0.0% |
| enterprise-computing | 2 | 0 | 2 | 0 | 0 | 0 | 2 | 0 | 0.0% |
| food-technology | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| french-continuers | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| french-extension | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| geography | 71 | 0 | 71 | 0 | 2 | 0 | 69 | 2 | 2.8% |
| health-and-movement-science | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| hospitality | 6 | 0 | 6 | 0 | 0 | 0 | 6 | 0 | 0.0% |
| industrial-technology | 111 | 0 | 111 | 0 | 14 | 0 | 97 | 14 | 12.6% |
| italian-continuers | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| italian-extension | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| legal-studies-2009 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| mathematics-advanced | 92 | 0 | 92 | 0 | 4 | 0 | 88 | 4 | 4.3% |
| mathematics-extension-1 | 286 | 0 | 286 | 3 | 55 | 3 | 225 | 58 | 20.3% |
| mathematics-extension-2 | 654 | 87 | 567 | 1 | 59 | 12 | 495 | 147 | 22.5% |
| mathematics-standard | 183 | 0 | 183 | 6 | 58 | 0 | 119 | 64 | 35.0% |
| modern-history-2017 | 31 | 0 | 31 | 0 | 3 | 0 | 28 | 3 | 9.7% |
| music-1-2010 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| music-2-2010 | 101 | 0 | 101 | 0 | 0 | 0 | 101 | 0 | 0.0% |
| physics-2017 | 657 | 0 | 657 | 2 | 53 | 25 | 577 | 55 | 8.4% |
| studies-of-religion-1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0% |
| studies-of-religion-2 | 3 | 0 | 3 | 0 | 0 | 1 | 2 | 0 | 0.0% |
| visual-arts | 41 | 0 | 41 | 0 | 0 | 0 | 41 | 0 | 0.0% |

Courses with zero diagram blocks (no classification entries): chinese-continuers, chinese-extension, english-extension, food-technology, french-continuers, french-extension, health-and-movement-science, italian-continuers, italian-extension, legal-studies-2009, music-1-2010, studies-of-religion-1.

## Converted diagrams (per course)

Each row: chunk index, `question_id`, former `asset_path` (kept in the bundle as fallback), class, `figure_type`, and for B the accepted visible difference. Settings are in the shipped `.qb` files (applied logs omit settings; full proposals are in `audit_summary.json` `converted_proposals`).

### biology-2017 (3 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 3 | biology-2017-bio202020 | bio202020_chart | B | biology_bar_graph | Key is rendered unboxed below the axis instead of in a boxed KEY below-left; vertical panel dividers between traits are omitted and horizontal gridlines are solid-light rather than dotted. Pattern fills (cross-hatching, dots, hatching) match the three series. |
| 13 | biology-2017-bio202127 | bio202127_dnaprofile | B | biology_gel_electrophoresis | Rendered as a vertical gel with wells at the top of each lane and lane labels above (long labels diagonal), instead of a wide table with a horizontal header row and wide horizontal bands; band bp values are hidden position encodings (sizeLabels none) chosen to reproduce the two band heights. |
| 38 | biology-2017-bio202414 | bio202414_dnagraph | B | mathematics_coordinate_grid | y-axis title is rendered horizontal at top-left rather than rotated along the axis; 0 tick labels are added on both axes; segment labels L-P are shown with a filled midpoint dot on each segment rather than plain text offset from the line; segment P ends at x=8 rather than slightly beyond the 8 tick. |

### chemistry-2017 (97 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 1 | chemistry-2017-chem202006 | chem2017-2020-q06-structure | B | chemistry_structure_editor | OH group rendered as O with a separate H and bond instead of the compact OH label in the original |
| 3 | chemistry-2017-chem202008 | chem2017-2020-q08-ph-curve | B | chemistry_titration_curve | Curve fitted through start (pH 12.0), equivalence (59 mL, pH 4.7) and end (pH 0.45) points read from the raster; the start is clipped at the axis top |
| 4 | chemistry-2017-chem202009 | chem2017-2020-q09-opt-a | A | chemistry_structure_editor |  |
| 5 | chemistry-2017-chem202009 | chem2017-2020-q09-opt-b | A | chemistry_structure_editor |  |
| 6 | chemistry-2017-chem202009 | chem2017-2020-q09-opt-c | A | chemistry_structure_editor |  |
| 7 | chemistry-2017-chem202009 | chem2017-2020-q09-opt-d | A | chemistry_structure_editor |  |
| 9 | chemistry-2017-chem202015 | chem2017-2020-q15-structure | A | chemistry_structure_editor |  |
| 20 | chemistry-2017-chem202026-b | chem2017-2020-q26b-energy-profile | B | chemistry_potential_energy_diagram | Renderer places the N₂, O₂ and NO labels above the curve levels (original below the flat ends) and uses its fixed smoothstep profile proportions |
| 24 | chemistry-2017-chem202103 | chem2017-2021-q03-structure | A | chemistry_structure_editor |  |
| 25 | chemistry-2017-chem202104 | chem2017-2021-q04-structure | A | chemistry_structure_editor |  |
| 36 | chemistry-2017-chem202110 | chem2017-2021-q10-opt-a | A | chemistry_structure_editor |  |
| 37 | chemistry-2017-chem202110 | chem2017-2021-q10-opt-b | A | chemistry_structure_editor |  |
| 38 | chemistry-2017-chem202110 | chem2017-2021-q10-opt-c | A | chemistry_structure_editor |  |
| 39 | chemistry-2017-chem202110 | chem2017-2021-q10-opt-d | A | chemistry_structure_editor |  |
| 41 | chemistry-2017-chem202112 | chem2017-2021-q12-opt-a | A | chemistry_structure_editor |  |
| 42 | chemistry-2017-chem202112 | chem2017-2021-q12-opt-b | B | chemistry_structure_editor | Methyl substituent rendered as an explicit C with three separate H atoms instead of the compact CH3 group label in the original |
| 43 | chemistry-2017-chem202112 | chem2017-2021-q12-opt-c | A | chemistry_structure_editor |  |
| 44 | chemistry-2017-chem202112 | chem2017-2021-q12-opt-d | A | chemistry_structure_editor |  |
| 45 | chemistry-2017-chem202114 | chem2017-2021-q14-calibration-curve | B | mathematics_scatter_plot | Phase-4 visual: x-axis title collides with 0.002 tick label (cosmetic layout). |
| 53 | chemistry-2017-chem202204 | chem2017-2022-q04-mn-lines | B | chemistry_line_spectrum | Renderer adds intermediate wavelength axis numbers/ticks (400-700 nm); the original labels only the 380 and 750 endpoints |
| 54 | chemistry-2017-chem202204 | chem2017-2022-q04-lamp-a | B | chemistry_line_spectrum | Renderer adds intermediate wavelength axis numbers/ticks (400-700 nm); the original labels only the 380 and 750 endpoints |
| 55 | chemistry-2017-chem202204 | chem2017-2022-q04-lamp-b | B | chemistry_line_spectrum | Renderer adds intermediate wavelength axis numbers/ticks (400-700 nm); the original labels only the 380 and 750 endpoints |
| 56 | chemistry-2017-chem202204 | chem2017-2022-q04-lamp-c | B | chemistry_line_spectrum | Renderer adds intermediate wavelength axis numbers/ticks (400-700 nm); the original labels only the 380 and 750 endpoints |
| 57 | chemistry-2017-chem202204 | chem2017-2022-q04-lamp-d | B | chemistry_line_spectrum | Renderer adds intermediate wavelength axis numbers/ticks (400-700 nm); the original labels only the 380 and 750 endpoints |
| 59 | chemistry-2017-chem202209 | chem2017-2022-q09-opt-a | A | chemistry_structure_editor |  |
| 60 | chemistry-2017-chem202209 | chem2017-2022-q09-opt-b | A | chemistry_structure_editor |  |
| 61 | chemistry-2017-chem202209 | chem2017-2022-q09-opt-c | A | chemistry_structure_editor |  |
| 62 | chemistry-2017-chem202209 | chem2017-2022-q09-opt-d | A | chemistry_structure_editor |  |
| 63 | chemistry-2017-chem202211 | chem2017-2022-q11-reaction | B | custom | Subscripts rendered as Unicode ₂₄ glyphs and the arrow label centred over the arrow instead of typeset subscripts placed left of centre |
| 64 | chemistry-2017-chem202211 | chem2017-2022-q11-opt-a | A | chemistry_structure_editor |  |
| 65 | chemistry-2017-chem202211 | chem2017-2022-q11-opt-b | A | chemistry_structure_editor |  |
| 66 | chemistry-2017-chem202211 | chem2017-2022-q11-opt-c | A | chemistry_structure_editor |  |
| 67 | chemistry-2017-chem202211 | chem2017-2022-q11-opt-d | B | chemistry_structure_editor | Hydroxy group rendered as a compact OH label instead of O with a separate vertical O-H bond to H in the original |
| 68 | chemistry-2017-chem202212 | chem2017-2022-q12-opt-a | A | chemistry_structure_editor |  |
| 69 | chemistry-2017-chem202212 | chem2017-2022-q12-opt-b | A | chemistry_structure_editor |  |
| 70 | chemistry-2017-chem202212 | chem2017-2022-q12-opt-c | A | chemistry_structure_editor |  |
| 71 | chemistry-2017-chem202212 | chem2017-2022-q12-opt-d | A | chemistry_structure_editor |  |
| 74 | chemistry-2017-chem202218 | chem2017-2022-q18-opt-a | B | chemistry_structure_editor | Option letter shown as a centred title and the molar mass/number-of-units combined into one centred caption line instead of a top-left heading and two left-aligned data lines |
| 75 | chemistry-2017-chem202218 | chem2017-2022-q18-opt-b | B | chemistry_structure_editor | Option letter shown as a centred title and the molar mass/number-of-units combined into one centred caption line instead of a top-left heading and two left-aligned data lines |
| 76 | chemistry-2017-chem202218 | chem2017-2022-q18-opt-c | B | chemistry_structure_editor | Option letter shown as a centred title and the molar mass/number-of-units combined into one centred caption line instead of a top-left heading and two left-aligned data lines |
| 77 | chemistry-2017-chem202218 | chem2017-2022-q18-opt-d | B | chemistry_structure_editor | Option letter shown as a centred title and the molar mass/number-of-units combined into one centred caption line instead of a top-left heading and two left-aligned data lines |
| 80 | chemistry-2017-chem202224 | chem2017-2022-q24-bp-graph | B | mathematics_scatter_plot | Renderer shows a broken-axis extension/zigzag left of the x-axis start at 60 (original axis begins at 60) and solid rather than dotted gridlines |
| 85 | chemistry-2017-chem202303 | chem2017-2023-q03-structure | A | chemistry_structure_editor |  |
| 86 | chemistry-2017-chem202305 | chem2017-2023-q05-beaker-a | B | chemistry_particle_diagram | Square particle box instead of a beaker outline with a liquid surface line; particle positions are seeded-random (counts and identities unchanged) |
| 87 | chemistry-2017-chem202305 | chem2017-2023-q05-beaker-b | B | chemistry_particle_diagram | Square particle box instead of a beaker outline with a liquid surface line; particle positions are seeded-random (counts and identities unchanged) |
| 88 | chemistry-2017-chem202305 | chem2017-2023-q05-beaker-c | B | chemistry_particle_diagram | Square particle box instead of a beaker outline with a liquid surface line; particle positions are seeded-random (counts and identities unchanged) |
| 89 | chemistry-2017-chem202305 | chem2017-2023-q05-beaker-d | B | chemistry_particle_diagram | Square particle box instead of a beaker outline with a liquid surface line; particle positions are seeded-random (counts and identities unchanged) |
| 99 | chemistry-2017-chem202333 | chem2017-2023-q33-piston | B | custom | Stipple shading of piston omitted (plain outline); custom primitives at best B. |
| 101 | chemistry-2017-chem202336 | chem2017-2023-q36-pathway | B | custom | Letters not bold; formula subscripts/superscript as Unicode characters; custom primitives at best B. |
| 103 | chemistry-2017-chem202401 | chem2017-2024-q01-opt-a | A | chemistry_structure_editor |  |
| 104 | chemistry-2017-chem202401 | chem2017-2024-q01-opt-b | A | chemistry_structure_editor |  |
| 105 | chemistry-2017-chem202401 | chem2017-2024-q01-opt-c | A | chemistry_structure_editor |  |
| 106 | chemistry-2017-chem202401 | chem2017-2024-q01-opt-d | A | chemistry_structure_editor |  |
| 108 | chemistry-2017-chem202404 | chem2017-2024-q04-opt-a | A | chemistry_structure_editor |  |
| 109 | chemistry-2017-chem202404 | chem2017-2024-q04-opt-b | A | chemistry_structure_editor |  |
| 110 | chemistry-2017-chem202404 | chem2017-2024-q04-opt-c | A | chemistry_structure_editor |  |
| 111 | chemistry-2017-chem202404 | chem2017-2024-q04-opt-d | A | chemistry_structure_editor |  |
| 116 | chemistry-2017-chem202412 | chem2017-2024-q12-structure | A | chemistry_structure_editor |  |
| 117 | chemistry-2017-chem202414 | chem2017-2024-q14-glycine | A | chemistry_structure_editor |  |
| 119 | chemistry-2017-chem202414 | chem2017-2024-q14-opt-a | A | chemistry_structure_editor |  |
| 120 | chemistry-2017-chem202414 | chem2017-2024-q14-opt-b | A | chemistry_structure_editor |  |
| 121 | chemistry-2017-chem202414 | chem2017-2024-q14-opt-c | A | chemistry_structure_editor |  |
| 122 | chemistry-2017-chem202414 | chem2017-2024-q14-opt-d | A | chemistry_structure_editor |  |
| 124 | chemistry-2017-chem202418 | chem2017-2024-q18-graph-a | B | mathematics_coordinate_grid | Phase-4 visual: bold strokes, origin 0 omitted, title below source (cosmetic styling). |
| 125 | chemistry-2017-chem202418 | chem2017-2024-q18-graph-b | B | mathematics_coordinate_grid | Phase-4 visual: bold strokes/title placement vs source (cosmetic). |
| 126 | chemistry-2017-chem202418 | chem2017-2024-q18-graph-c | B | mathematics_coordinate_grid | Phase-4 visual: bold strokes/title placement vs source (cosmetic). |
| 127 | chemistry-2017-chem202418 | chem2017-2024-q18-graph-d | B | mathematics_coordinate_grid | Phase-4 visual: bold strokes/title placement vs source (cosmetic); source raster time label cropped, conversion reads Time. |
| 128 | chemistry-2017-chem202419 | chem2017-2024-q19-opt-a | B | chemistry_structure_editor | Internal CH hydrogens shown inline in condensed labels (CH) instead of above/below the carbon as in the source; all other labels and bonds match. |
| 129 | chemistry-2017-chem202419 | chem2017-2024-q19-opt-b | B | chemistry_structure_editor | Internal CH hydrogens shown inline in condensed labels (CH) instead of above/below the carbon as in the source; all other labels and bonds match. |
| 130 | chemistry-2017-chem202419 | chem2017-2024-q19-opt-c | B | chemistry_structure_editor | Internal CH hydrogens shown inline in condensed labels (CH) instead of above/below the carbon as in the source; all other labels and bonds match. |
| 131 | chemistry-2017-chem202419 | chem2017-2024-q19-opt-d | B | chemistry_structure_editor | Internal CH hydrogens shown inline in condensed labels (CH) instead of above/below the carbon as in the source; all other labels and bonds match. |
| 132 | chemistry-2017-chem202422 | chem2017-2024-q22-vinyl-fluoride | B | chemistry_structure_editor | Phase-4 visual: same connectivity/labels but proportions stretched horizontal vs bent source (cosmetic proportions). |
| 133 | chemistry-2017-chem202425 | chem2017-2024-q25-calibration-graph | B | mathematics_scatter_plot | Point y-values read from minor-grid dot centres (0.164, 0.327, 0.491, 0.654, 0.817, 0.98); minor grid drawn at 5 subdivisions per major step instead of source 10. |
| 134 | chemistry-2017-chem202426-a | chem2017-2024-q26-axes | B | mathematics_coordinate_grid | Rotated y-axis title drawn horizontal at top left; outer box border formed by edge gridlines. |
| 137 | chemistry-2017-chem202434 | chem2017-2024-q34-conductivity-graph | B | mathematics_coordinate_grid | Unnumbered y-axis reproduced in arbitrary units from drawn proportions (minimum at 4.5 mL from x grid); rotated Conductivity title with up-arrow drawn horizontal without arrow. |
| 139 | chemistry-2017-chem202501 | chem2017-2025-q01-particle-box | B | chemistry_particle_diagram | Ion labels H+ and A- replaced by + and - charges inside circles; particle positions are seeded random rather than source positions. |
| 141 | chemistry-2017-chem202503 | chem2017-2025-q03-opt-a | B | chemistry_structure_editor | Option letter at upper left omitted. |
| 142 | chemistry-2017-chem202503 | chem2017-2025-q03-opt-b | B | chemistry_structure_editor | Option letter at upper left omitted. |
| 143 | chemistry-2017-chem202503 | chem2017-2025-q03-opt-c | B | chemistry_structure_editor | Option letter at upper left omitted. |
| 144 | chemistry-2017-chem202503 | chem2017-2025-q03-opt-d | B | chemistry_structure_editor | Option letter at upper left omitted. |
| 145 | chemistry-2017-chem202505 | chem2017-2025-q05-graph-a | B | mathematics_coordinate_grid | Option letter omitted; vertical Concentration axis title drawn horizontal (source rotated along axis); axes plain-ended as source. |
| 146 | chemistry-2017-chem202505 | chem2017-2025-q05-graph-b | B | mathematics_coordinate_grid | Option letter omitted; vertical Concentration axis title drawn horizontal (source rotated along axis); axes plain-ended as source. |
| 147 | chemistry-2017-chem202505 | chem2017-2025-q05-graph-c | B | mathematics_coordinate_grid | Option letter omitted; vertical Concentration axis title drawn horizontal (source rotated along axis); axes plain-ended as source. |
| 148 | chemistry-2017-chem202505 | chem2017-2025-q05-graph-d | B | mathematics_coordinate_grid | Option letter omitted; vertical Concentration axis title drawn horizontal (source rotated along axis); axes plain-ended as source. |
| 150 | chemistry-2017-chem202511 | chem2017-2025-q11-structure-y | B | chemistry_structure_editor | Phase-4 visual: Y title centred at top vs below source axis (cosmetic placement). |
| 152 | chemistry-2017-chem202515 | chem2017-2025-q15-opt-a | B | chemistry_structure_editor | Option letter at left omitted; three skeletal structures drawn as disconnected components in one structure_editor figure. |
| 153 | chemistry-2017-chem202515 | chem2017-2025-q15-opt-b | B | chemistry_structure_editor | Option letter at left omitted; three skeletal structures drawn as disconnected components in one structure_editor figure. |
| 154 | chemistry-2017-chem202515 | chem2017-2025-q15-opt-c | B | chemistry_structure_editor | Option letter at left omitted; three skeletal structures drawn as disconnected components in one structure_editor figure. |
| 155 | chemistry-2017-chem202515 | chem2017-2025-q15-opt-d | B | chemistry_structure_editor | Option letter at left omitted; three skeletal structures drawn as disconnected components in one structure_editor figure. |
| 156 | chemistry-2017-chem202517 | chem2017-2025-q17-opt-a | A | chemistry_structure_editor |  |
| 157 | chemistry-2017-chem202517 | chem2017-2025-q17-opt-b | B | chemistry_structure_editor | Option letter B. at upper left omitted. |
| 158 | chemistry-2017-chem202517 | chem2017-2025-q17-opt-c | A | chemistry_structure_editor |  |
| 159 | chemistry-2017-chem202517 | chem2017-2025-q17-opt-d | B | chemistry_structure_editor | Option letter D. at upper left omitted. |
| 160 | chemistry-2017-chem202520 | chem2017-2025-q20-calibration | B | mathematics_scatter_plot | Minor grid drawn at 5 subdivisions per major step instead of source 10; rotated Absorbance title drawn horizontal. |
| 164 | chemistry-2017-chem202528-a | chem2017-2025-q28-shown-monomer | B | chemistry_structure_editor | Phase-4 visual: same monomer structure, rotated layout (cosmetic). |
| 166 | chemistry-2017-chem202535 | chem2017-2025-q35-energy-profile | B | chemistry_potential_energy_diagram | Forward arrow labelled Ea (source Ea1) and reverse arrow Ea (reverse) (source Ea2); arrows at/near the peak instead of the left plateau and products plateau; dashed guides shortened to arrow spans. |
| 167 | chemistry-2017-chem202536 | chem2017-2025-q36-molecule | A | chemistry_structure_editor |  |

### design-and-technology (1 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 3 | dt202509 | dt202509-graph | B | mathematics_bar_graph | High and Low words beside the 5 and 0 ticks are not rendered; 'Product rating' appears horizontally at the top of the axis instead of rotated along it; the boxed KEY heading is omitted (unboxed key below); bw default pattern fills differ from the source for Price to consumers (white instead of dots), Function (dots instead of white) and Aesthetics (cross-hatching instead of dark-grey solid), with the key mapping each pattern to its series. Series data, 0-5 axis, titles and key labels otherwise match. |

### earth-environmental-science (3 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 29 | ees202233-b | ees2022_q33_chart | B | mathematics_bar_graph | Bars are separated by narrow gaps rather than contiguous, and light gridlines are solid rather than dotted; dotted bar fill, titles and axis match. |
| 34 | ees202324 | ees2023_q24_house | B | custom | Custom line rendering traced from the source proportions; stroke weight and join rendering differ slightly. |
| 52 | ees202518 | ees2025_q18_graph | B | mathematics_bar_graph | Renewables segment uses back-hatching instead of the source triangle pattern, the key below runs in stack order (reverse of source order), and the source credit line is not reproduced. |

### economics-2011 (6 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 0 | econ2011_2020_q9 | econ2011-2020-q09-ad-shift | B | custom | Custom straight-line rendering (8 primitives); font/label placement differ from print original; line positions schematic as original is unscaled. |
| 3 | econ2011_2022_q19 | econ2011-2022-q19-tariff-market | B | economics_supply_demand | Renderer adds a filled equilibrium dot at ($14, 40m) (no E text), axis arrowheads and 0 tick labels, and clips lines at the top of the axes instead of extending above the grid; axis titles rendered on one line. |
| 4 | econ2011_2022_q20 | econ2011-2022-q19-tariff-market | B | economics_supply_demand | Renderer adds a filled equilibrium dot at ($14, 40m) (no E text), axis arrowheads and 0 tick labels, and clips lines at the top of the axes instead of extending above the grid; axis titles rendered on one line. |
| 5 | econ2011_2023_q4 | econ2011-2023-q04-ad-as | B | economics_ad_as | Curved AS rendered as a straight upward line; equilibria are filled dots (only P1/P2 and Y1/Y2 labelled) instead of hollow circles; the diagonal arrow between equilibria is omitted; axis titles rendered on one line. |
| 6 | econ2011_2023_q11 | econ2011-2023-q11-fx-supply | B | economics_supply_demand | Renderer adds filled equilibrium dots at the crossings (no E text) and axis arrowheads, and places the single leftward shift arrow lower on S1 than in the original; axis titles rendered on one line. |
| 9 | econ2011_2024_q11 | econ2011-2024-q11-as-shift | B | economics_ad_as | Curved AD and AS rendered straight; renderer adds filled equilibrium dots at the crossings (no E text) and axis arrowheads; each curve labelled once (at one end) instead of at both ends; shift arrow placed lower on AS1 than in the original. |

### engineering-studies (7 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 17 | 2BVSQ2 | asset_6bfaa12a8044 | B | physics_inclined_plane | Renderer draws a solid wedge ramp with hatched ground and a plain angle arc, where the original uses plain slope and baseline lines with an arrow-headed angle arc; block, slope and 24-degree label are otherwise the same. |
| 28 | 9ZW171 | asset_94d27261027a | B | physics_inclined_plane | Renderer draws a solid wedge ramp with hatched ground and the N arrow starting at the block centre, where the original uses plain slope and baseline lines with the N arrow drawn from below the plane up to the block; M, theta and N are otherwise the same. |
| 31 | 2SGLN3 | asset_6b6b2204e419 | B | custom | Thick filled block arrows in the original are rendered as thin line arrows; the three step labels and their left-to-right order are unchanged. |
| 61 | 8NGQNP | asset_6e879cb607c9 | B | physics_lever | Seated child pictograms are rendered as a labelled block on the left and a labelled downward effort arrow on the right, and the plank is level rather than slightly tilted; pivot position, 2 m arms and 25 kg/20 kg values are unchanged. |
| 95 | Z7H0QM | asset_6x6ofw_d | B | mathematics_triangle | Renderer draws the closed triangle with the 27.8 m and 250 m labels on the vertical and sloping sides instead of the original offset dimension lines; the short flat segments at A and B and the NOT TO SCALE note are omitted. A, B and both values are unchanged. |
| 117 | R45NRA | asset_d8tv9m_c | B | physics_roller_coaster | Renderer adds vertical support lines under the track points and places the 55 m and h height dimensions beside points A and B instead of at the far left and right; valley and exit heights are unlabelled proportions of the drawn profile. The cart at A and the A and B labels are otherwise the same. |
| 130 | F0Q1CD | asset_f0q1cd_fig | B | mathematics_rectangle | Renderer draws a plain unhatched rectangle with the 75 and 300 labels on the top and side edges instead of the original hatched section with external dimension lines. Proportions and both values are unchanged. |

### geography (2 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 12 | geo202105 | geo2021_srcd | B | mathematics_bar_graph | Two mirrored panels (2009 bars extending left from centre city labels) become one grouped horizontal bar chart with left city labels and a 2009/2025 key; theme colours replace the original orange/grey panel; bar values are read from the labelled axis. |
| 51 |  | geo2022_srcd | B | mathematics_bar_graph | Segment values are read from the unlabelled axis (nearest ~0.5m) rather than printed labels; theme fill colours and legend order (bottom segment first) differ from the original. |

### industrial-technology (14 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 15 | graph202014 | graph202014_sp | B | custom | Text and tripod are rendered with the default sans font and uniform thin strokes; tripod arm lengths and angles approximate the printed marker. |
| 32 | graph202105 | graph202105_opts | B | custom | Panel B's quarter-circle is drawn as a multi-segment polygon approximation to the arc; all other outlines are straight-edge polygons and label positions are approximate. |
| 34 | graph202114 | graph202114_sp | B | custom | Lines and sans-serif text replace the printed strokes; arm lengths and text position approximate the original marker. |
| 48 | graph202202 | graph202202_fig | B | custom | The outline is one closed polygon plus the central vertical edge line; vertex positions approximate the printed perspective outline. |
| 50 | graph202204 | graph202204_fig | B | custom | Rendered as two thin straight lines through the same endpoints; the printed strokes are slightly thicker. |
| 56 | graph202213 | graph202213_sp | B | custom | Six thin line segments reproduce the four arms and small central cross; arm endpoints approximate the printed marker. |
| 59 | graph202214 | graph202214_sp | B | custom | Lines and sans-serif text replace the printed strokes; arm lengths and text position approximate the original marker. |
| 76 | graph202313 | graph202313_sp | B | custom | Text is placed fully inside the canvas below the corner (the print sits at the page edge); line lengths approximate the printed marker. |
| 91 | elec202407 | elec202407_fig | B | physics_circuit_diagram | Part order around the loop differs: the renderer places the cell and resistor along the top run rather than cell at left centre and resistor at top centre; single-cell and IEC rectangle symbols, values 3.3 V and 120 Omega, and loop topology match. |
| 95 | graph202404 | graph202404_fig | B | custom | Arrowhead is the renderer's small filled triangle instead of the large printed wedge; plate and reference-line proportions and triangle position are approximate. |
| 96 | graph202406 | graph202406_fig | B | custom | Vertex positions and proportions are estimated from the printed isometric drawing; strokes are uniform thin lines and faces are unfilled. |
| 98 | graph202407 | graph202407_fig | B | custom | Face shading is omitted (unfilled outlines only) and vertex positions are estimated from the printed pictorial; face edges and bottom notches match in layout. |
| 100 | graph202412 | graph202412_fig | B | custom | Plate fill and hole fill are omitted (unfilled outlines); the quarter-circle corner is approximated by a multi-segment polygon and centre/circle positions are estimated. |
| 103 | graph202414 | graph202414_arrow | B | custom | Label A is placed fully inside the canvas instead of clipped at the right edge in the print; arrow shaft angle, length and arrowhead are approximate. |

### mathematics-advanced (4 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 23 | adv2021q6 | adv2021q06_tree | B | mathematics_tree_diagram | Second-stage probabilities blank as in source; path names and path probabilities hidden (no end-of-tree columns in source); fractions shown inline. |
| 30 | adv2021q18 | adv2021q18_diag | B | mathematics_triangle | Obtuse SSA solution selected with other=true; NOT TO SCALE note omitted; base set to BC. |
| 35 | adv2021q32 | adv2021q32_curve | B | mathematics_normal_curve | Phase-4 visual: rendered bell narrower/taller with 7 ticks vs wider flatter source (~11 ticks); reclassified A->B cosmetic. |
| 44 | adv2022q14 | q14_sine | B | mathematics_coordinate_grid | Equation shown as a centred title rather than top-left text; axis ranges estimated from the unlabelled cropped raster; curve in default ink and axis aspect differs from source. |

### mathematics-extension-1 (58 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 4 | me1-abbotsleigh-2010-7-a | q7_figure | B | mathematics_triangle | AB = 100 m shown as a side label along AB instead of the external double-arrow dimension line to its right; β/α, dashed CD=w to foot D and right-angle mark at D otherwise as shown. |
| 8 | me1-fort-street-2010-4-b | me1-fort-street-2010-4b_diagram | B | mathematics_circle | Small dots are drawn at touch point P and at crossing R (forced by naming those points in mathematics_circle); source has no dots there. Centre label O placement also differs slightly. |
| 13 | me1-abbotsleigh-2011-5-b | me1-abbotsleigh-2011-5b_diagram | B | mathematics_circle | Small dots are drawn at crossings X and Y (forced by naming those points); source shows only the crossing lines with X/Y labels and no dots. |
| 16 | me1-baulkham-hills-2011-5-b | p004_f01 | B | mathematics_circle | Small dot at touch point P (forced by naming the touch point); tangent extension past P is the fixed short renderer extension, shorter than in the source. |
| 29 | me1-baulkham-hills-2012-6 | q6_figure | A | mathematics_circle |  |
| 31 | me1-baulkham-hills-2012-13-b | q13b_figure | B | mathematics_circle | Centre label O is placed down-left of the centre dot by the renderer (source O is to the left of the dot on DC); tangent extensions beyond D and C are fixed renderer lengths. |
| 33 | me1-north-sydney-boys-2012-q6 | q6_figure | A | mathematics_circle |  |
| 34 | me1-north-sydney-boys-2012-q13-b | q13b_figure | B | mathematics_circle | Centre label O is placed down-left of the centre dot by the renderer (source O is to the left of the dot on DC); tangent extensions beyond D and C are fixed renderer lengths. |
| 36 | me1-baulkham-hills-2013-8 | me1-baulkham-hills-2013-8_graph | B | mathematics_coordinate_grid | Extra 0 tick label at the origin; horizontal axis does not extend left of the origin and vertical axis does not extend above 2 as in the source; bottom tick labels at π/2, 3π/2, 2π are restored from the visible tick positions (labels cropped in source). |
| 38 | me1-fort-st-2013-14-a | me1-fort-st-2013-14a_diagram | B | mathematics_circle | Centre label O is placed down-left of the centre dot (source O is to the right of its dot); the A label at the cropped left edge is restored from the ∠AXC text visible in the image. |
| 41 | me1-north-sydney-boys-2013-13-d | q13_parabola | B | mathematics_circle | No geometry diff beyond rendering: F and E are taken as midpoints of DC and DA (as drawn), giving FE parallel to CA with arrow marks as shown. |
| 44 | me1-ascham-2014-4 | me1-ascham-2014-4_graph | B | mathematics_coordinate_grid | Blue curve is rendered in ink; extra π/4 tick labels are shown left of the origin (source labels start at -π/4) and the minor grid density differs from the source graph paper. |
| 54 | me1-fort-street-2014-2 | me1-fort-street-2014-2_circle | B | mathematics_circle | Centre label O is placed down-left of the centre dot by the renderer (source O is above the dot). |
| 56 | me1-fort-street-2014-14-a | me1-fort-street-2014-14a_graph | B | mathematics_coordinate_grid | Extra 0 tick label at the origin (source labels the origin O); horizontal axis does not extend left of the origin as in the source. |
| 65 | me1-ascham-2015-5 | q5_figure-d7dca074 | A | mathematics_circle |  |
| 66 | me1-ascham-2015-6 | me1-ascham-2015-6_graph | B | mathematics_coordinate_grid | Extra 0 tick labels on both axes (source origin is unlabelled); axes end at ±3 and ±π/2 in the reconstruction instead of extending beyond to arrowheads as in the source. |
| 67 | me1-ascham-2015-9 | q9_figure | B | mathematics_coordinate_grid | Extra tick labels are shown (t axis 0,1,3,4,6 and v axis -1,0,1,2,4 in the reconstruction; source labels only t=2,5 and v=-2,0,3); t and v axes do not extend left/below the origin as in the source. |
| 68 | me1-ascham-2015-12-b | q12b_figure | B | mathematics_circle | Angle arc at A is the small renderer arc (source arc is larger); F and B labels are placed along the tangent inside its ends (source labels sit below the ends). |
| 79 | me1-north-sydney-boys-2015-7 | q7_circle | B | mathematics_circle | Small dot at touch point A (forced by naming the touch point in mathematics_circle); source shows no dot at A. |
| 80 | me1-north-sydney-boys-2015-12-d | q12_geometry | B | mathematics_circle | M and N labels are placed along the tangent inside its ends (source labels sit above the ends); right-angle squares at D/E, altitudes and DE are as shown. |
| 82 | me1-abbotsleigh-2016-1 | me1-abbotsleigh-2016-1_graph | B | mathematics_coordinate_grid | Red curve is rendered in ink; π-fraction tick labels are plain text (source labels are stacked fractions) and minor grid density is approximate. |
| 84 | me1-abbotsleigh-2016-12-b | me1-abbotsleigh-2016-12b_diagram | B | mathematics_circle | M and N labels are placed along the tangent inside its ends (source labels sit just outside/below the ends). |
| 86 | me1-ascham-2016-2 | q2_circle_hi | B | mathematics_circle | Centre label O is placed down-left of the centre dot (source O is to the left of the dot at the same height). |
| 90 | me1-baulkham-hills-2016-5 | me1-baulkham-hills-2016-5_diagram | B | mathematics_circle | Source marked NOT TO SCALE: point directions estimated from the drawing with B and D placed exactly on secants A-C and A-E; length labels sit at segment midpoints. |
| 96 | me1-fort-street-2016-11-f | q11f_figure | B | mathematics_circle | Schematic point directions estimated from the drawing, with V and U placed at the intersections of the secant lines produced; renderer also dots the external points V and U. |
| 99 | me1-north-sydney-boys-2016-6 | q6_diagram-c307d30b | B | mathematics_coordinate_grid | Slope read as exactly 1 from the origin and the 45-degree line through integer ticks; renderer adds 0 tick labels and clips axes and line at +/-5 instead of the source overshoot. |
| 105 | me1-baulkham-hills-2017-6 | q6_figure-4e4e38b8 | B | mathematics_circle | Schematic point directions estimated from the drawing, with C at the intersection of the tangents at B and D; tangent extensions beyond B, D and C are the renderer's fixed run lengths. |
| 106 | me1-baulkham-hills-2017-14-b | q14b_figure-c0b4f059 | B | mathematics_circle | Schematic point positions estimated from the drawing (S placed on secant QP, R on TP); renderer places the parallel arrow marks at segment midpoints. |
| 108 | me1-fort-st-2017-14-a | me1-fort-st-2017-14a_diagram | B | mathematics_circle | Schematic point directions estimated from the drawing; grey shading of angles p, q, q and r is not rendered (arc marks and labels retained). |
| 111 | me1-north-sydney-boys-2017-12-c | q12c_arc | B | mathematics_circle | Central angle drawn at about 120 degrees (theta has no numeric value in the source); arc label L, radius label r and chord label d are placed by the renderer beside their features. |
| 112 | me1-north-sydney-boys-2017-13-a | q13a_circle | B | mathematics_circle | Schematic point directions estimated from the drawing, with I at the intersection of chords AC and BD and X, Y on the tangent at D; renderer also dots interior point I. |
| 115 | me1-baulkham-hills-2018-10 | q10_diagram | B | mathematics_circle | Schematic point directions estimated from the drawing, with E and F placed at exact chord midpoints and G at the AC/BD intersection; renderer also dots point B, which has no dot in the source. |
| 119 | me1-fort-st-2018-13-d | q13_pile | B | mathematics_coordinate_grid | Curve-end labels f and a are not rendered (curves identified by solid/dashed style and position); renderer labels every integer tick and clips segments at the plot rectangle x=-3 to 8, y=-2 to 6. |
| 123 | me1-baulkham-hills-2019-7 | q7_figure-e88b97f5 | B | mathematics_circle | Points other than O and the tangent are unlabelled in the source; schematic directions estimated (the 30-degree angle is not drawn to measure); label k sits beside the tangent segment rather than at its far end. |
| 129 | me1-north-sydney-boys-2019-q2 | q2_figure | B | mathematics_circle | Points are unlabelled in the source; schematic directions estimated (the 100-degree angle is not drawn at exact measure). |
| 131 | me1-north-sydney-boys-2019-q13-c | q13c_figure-116a488a | B | mathematics_circle | Schematic point directions estimated from the drawing; renderer dots all six named points as in the source. |
| 139 | me1202006 | q6_stem | B | custom | Tilde notation under a and b in the source is rendered as plain letters a and b; arrow directions and relative lengths are schematic (no magnitudes are given in the figure). |
| 142 | me1202011-c | q11c_parabola | B | mathematics_coordinate_grid | Equation inferred exactly from the labelled vertex and intercepts; renderer labels every integer tick (source labels only -2, 2 and -3) and clips the curve at the top of the plot. |
| 146 | me1-ascham-2020-6 | q6_rectangle | B | custom | No side lengths are given in the source, so the wide rectangle proportions are schematic; surrounding cropped question text in the asset is not part of the figure. |
| 168 | me1-north-sydney-boys-2021-q4 | me1-north-sydney-boys-2021-q4_diagram | B | physics_free_body_diagram | Lengths of F1 and F2 estimated proportionally from the drawing (their magnitudes are not printed; 10, 3 and 4 lengths scaled accordingly); black dots at arrow tips in the source are omitted and labels sit beyond the tips. |
| 176 | me1202212-a | me1202212_a_points | B | mathematics_coordinate_grid | Renderer shows point letters only (the coordinate suffixes in the source labels are not appended); extra integer tick labels are added and the ruled answer lines below the axes in the asset are omitted. |
| 189 | me1-baulkham-hills-2022-12-d | q12d_triangle | B | custom | Position of dot B on AC is estimated from the drawing (about 38% of the way from A to C; no numeric position is printed); cropped surrounding question text in the asset is omitted. |
| 191 | me1-baulkham-hills-2022-13-b | q13b_projectile | B | physics_projectile_motion | Launch angle is estimated from the drawing (about 55 degrees; theta is symbolic in the source) and cliff/range proportions are schematic; renderer draws the trajectory dashed instead of solid. |
| 192 | me1-north-sydney-boys-2022-10 | q10_graph | B | mathematics_coordinate_grid | Renderer adds x and y axis tip labels and clips axes at x=-2..2 and y=0..1; graph line width is the renderer's thick style. |
| 196 | me1202308 | me1202308_fig | B | mathematics_coordinate_grid | Graph segments are read exactly from the labelled integer grid (slope +/-1 between integer points); renderer labels every integer tick including x=+/-7 and y=-1,5, clips axes and graph at the plot rectangle, and approximates the source bold/light graph paper with standard plus minor gridlines. |
| 212 | me1-baulkham-hills-2023-5 | me1-baulkham-hills-2023-5_diagram | B | custom | The 60-degree angle arc is omitted (the 60-degree label is retained), tilde notation under u, v, w is rendered as plain letters, and vertex positions are estimated from the drawing. |
| 231 | me1-ascham-2024-5 | me1-ascham-2024-5_diagram | B | mathematics_coordinate_grid | Grid coordinates are read exactly from the unit grid squares; the u label (with tilde) and the letter O at the origin are not rendered by coordinate_grid (the vector is identified by its position), and the pale blue grid is rendered in the theme muted ink. |
| 240 | me1202509 | q9_vectors | B | custom | The theta angle arc is omitted (theta label retained), tilde notation under a, b, c is rendered as plain letters, and directions/lengths are estimated from the drawing as the source is marked NOT TO SCALE. |
| 241 | me1202512-a | q12a_sector | B | mathematics_circle | Radius directions are estimated from the drawing (about +/-25 degrees, so theta is about 50 degrees; theta has no numeric value in the source); renderer removes point dots and centre label as in the source and places the r label beside the upper radius. |
| 251 | me1-ascham-2025-11-e-i | q11_graph | B | mathematics_coordinate_grid | Equation is inferred exactly from the labelled vertex and intercepts; renderer labels every integer tick (source labels only -2, 0, 2 and -4) and clips the curve and axes at the plot rectangle. |
| 252 | me1-ascham-2025-11-e-ii | q11_graph | B | mathematics_coordinate_grid | Equation is inferred exactly from the labelled vertex and intercepts; renderer labels every integer tick (source labels only -2, 0, 2 and -4) and clips the curve and axes at the plot rectangle. |
| 262 | me1-fort-st-2025-11-c | me1-fort-st-2025-11_forces | B | custom | The 30-degree angle arc and the right-angle mark between the forces are omitted (the 30-degree label is retained); arrow directions are taken from the printed 30-degree and right-angle labels and lengths are estimated from the drawing (source marked NOT TO SCALE). |
| 263 | me1-fort-st-2025-12-a | me1-fort-st-2025-12_graph | B | mathematics_coordinate_grid | Cubic equation is inferred exactly from the three labelled roots and the two labelled extrema; coordinate text labels beside the dots are not rendered (dots are shown at roots and extrema), renderer labels integer ticks instead of sqrt(3) ticks, and clips curve/axes at the plot rectangle. |
| 268 | me1-north-sydney-boys-2025-11-b | me1-north-sydney-boys-2025-11_graph | B | mathematics_coordinate_grid | Rational equation is inferred exactly from the labelled asymptotes, double touch at B(-2,0), local maximum C(-0.5,-3) and y-intercept A(0,-4); point coordinate text is rendered as point letters B, C, A only, renderer labels integer ticks and clips branches at the plot rectangle. |
| 272 | me1-baulkham-hills-2026-12-a | q12_graph-52ea8296 | B | mathematics_coordinate_grid | Renderer adds a 0 tick label at the origin (source omits 0) and small filled dots at the (-2,-2) and (2,-2) segment joins (source shows plain corners there); the four segment equations are read exactly from the labelled integer grid points. |
| 277 | me1-fort-st-2026-15-b | me1-fort-st-2026-15_forces | B | physics_free_body_diagram | Long horizontal line through P with label A at its left end and P below the point is not rendered; the renderer shows a central dot and short dashed horizontal reference segments for the three angle arcs. F is drawn at an estimated 55 degrees with schematic length (its magnitude and theta are not printed), the 3.5 N and 6.5 N lengths are scaled to their printed magnitudes rather than as drawn, and the source F Newtons label is cropped at the right edge. |
| 280 | me1-north-sydney-boys-2026-12-a | q12_graph-452fabef | B | mathematics_coordinate_grid | Equation is not printed; it is inferred as the cubic through the exact labelled x-intercepts -2, 1 and 4 with grid-read y-intercept 1.6 (scale 0.2, giving turning values about ±2.08 read from the labelled axes). Renderer labels every integer tick (source omits 0 and labels only to x ±4 and y ±2) and clips the curve at the reconstruction window x ±5, y ±3 instead of at the source image edges. |
| 281 | me1-north-sydney-boys-2026-12-a | q12_graph-452fabef | B | mathematics_coordinate_grid | Equation is not printed; it is inferred as the cubic through the exact labelled x-intercepts -2, 1 and 4 with grid-read y-intercept 1.6 (scale 0.2, giving turning values about ±2.08 read from the labelled axes). Renderer labels every integer tick (source omits 0 and labels only to x ±4 and y ±2) and clips the curve at the reconstruction window x ±5, y ±3 instead of at the source image edges. |

### mathematics-extension-2 (60 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 0 | abbotsleigh201003-a-i | q3_graph | A | mathematics_coordinate_grid |  |
| 1 | abbotsleigh201007-a-i | q7_circle | B | mathematics_circle | Schematic point directions/distances estimated from the drawing (no numeric values in source); renderer places point labels radially, and the XY tangent extension beyond Y is a shorter fixed length than in the source. |
| 8 | baulkham-hills-2010-w-sol05-b | bh2010-q5b-graph | B | mathematics_coordinate_grid | Renderer labels every integer tick in range (extra tick numbers vs source showing only -1, 1 on x and -2, 2 on y); curve and dashed asymptote are clipped at the range edges x=+/-3 instead of the cropped raster edges. |
| 14 | northsydneyboys201008-b | nsb2010-q08b-diagram | B | mathematics_circle | Schematic point directions estimated from the drawing; renderer marks the right angles at X and Y from the joining lines and places interior labels X and Y in the widest gap between their lines (source labels sit just below the horizontal SY line and below-left of X). |
| 84 | abbotsleigh201105-b | abb2011-q5b-diagram | B | mathematics_circle | Source is marked Not to Scale (note itself not rendered); schematic point directions estimated from the drawing, renderer places labels radially and puts the parallel arrows at segment midpoints rather than at the source positions on PQ and R-L. |
| 144 | ascham2011-q5-b | ascham2011-q5b-triangle | B | mathematics_circle | Schematic point directions/distances estimated from the drawing (no numeric values in source); renderer places point labels radially from the circle centre, and the bottom-right vertex label is cropped in the source (vertex named C from the visible AC reference in the cropped text at top). |
| 152 | nsb201103-d | nsb2011-q03d-diagram | B | mathematics_circle | Schematic point directions/distances estimated from the drawing (no numeric values in source), with T placed at the intersection of the tangent at A and line BC produced; renderer places point labels radially, shows no dot at A (dots off; centre dot kept), and extends the tangent beyond A by a fixed length. |
| 153 | nsb201103-d | nsb2011-q03d-diagram | B | mathematics_circle | Schematic point directions/distances estimated from the drawing (no numeric values in source), with T placed at the intersection of the tangent at A and line BC produced; renderer places point labels radially, shows no dot at A (dots off; centre dot kept), and extends the tangent beyond A by a fixed length. |
| 162 | fort-st-2011-w-sol-fortst2011q8-b | q8b_strings | B | mathematics_triangle | Renderer draws AB as the horizontal base solid instead of the vertical dashed side at left in the source (a rotation of the same triangle); angle measures 48.3 and 57.1 degrees are estimated proportionally from the drawing, the source labelling them only alpha and beta. |
| 177 | northsydneyboys201213-e | q13e_source | B | mathematics_circle | Schematic point directions/distances estimated from the drawing (no numeric values in source); renderer places the interior labels Z and M radially from the centre rather than beside the chord intersection and segment as in the source, and the small dot at M is not shown. |
| 215 | fort-st-2014-w-sol-fortst2014-q15-b | q15_geometry | B | mathematics_triangle | Source draws AB dashed with one tick on each half and shows 24 on an external double-arrow dimension line; the triangle renderer draws AB solid without half ticks and places 24 beside AB. All lengths, the dashed altitude, the right angle and θ are retained. |
| 278 | girraween-2016-w-sol-girraween201607 | girraween16c_incline | B | physics_inclined_plane | Renderer draws a closed ramp triangle with a hatched ground line and the particle as a ball sitting on the slope (friction arrow starts at the upslope face), instead of an open slope line with a dot centred on the line and friction drawn from the dot; slope angle set to 29 degrees to match the drawing (theta is symbolic in the source). |
| 296 | girraween-2017-w-sol-q05 | q8_graph | B | mathematics_coordinate_grid | Printed curve labels y=x^2+1 and y=5 next to the curves are not rendered by the coordinate-grid type; stray cropped marginal letters at the left and bottom edges of the source image are omitted. |
| 338 | ascham2019-15-c | ascham2019-q15c-shape | B | custom | Concave circular top arc rendered as a multi-segment polygon approximation; straight sides, apex angle theta and side label r matched. |
| 356 | me2202004 | hsc2020_q4_stem | B | custom | Dashed circle rendered as a solid circle (custom type has no dashed-circle primitive); axes, arrowheads, centre label O and point position matched to the source. |
| 357 | me2202004 | hsc2020_q4_optA | B | custom | Dashed circle rendered as a solid circle (custom type has no dashed-circle primitive); axes, arrowheads, centre label O and point position matched to the source. |
| 358 | me2202004 | hsc2020_q4_optB | B | custom | Dashed circle rendered as a solid circle (custom type has no dashed-circle primitive); axes, arrowheads, centre label O and point position matched to the source. |
| 359 | me2202004 | hsc2020_q4_optC | B | custom | Dashed circle rendered as a solid circle (custom type has no dashed-circle primitive); axes, arrowheads, centre label O and point position matched to the source. |
| 360 | me2202004 | hsc2020_q4_optD | B | custom | Dashed circle rendered as a solid circle (custom type has no dashed-circle primitive); axes, arrowheads, centre label O and point position matched to the source. |
| 361 | me2202012-a | hsc2020_q12a_box | B | physics_free_body_diagram | Ground line under the block and the horizontal reference line through its centre extending to the right of the block are omitted (free-body type draws the block and force arrows only); force lengths are schematic; the 30 degree arc is drawn from the horizontal by the type. |
| 362 | me2202012-b | hsc2020_q12b_flight | B | physics_projectile_motion | Angle set to 50 degrees estimated from the drawing (theta is symbolic in the source); y-axis and x/y tip labels are missing (renderer draws the ground line only, no vertical axis); a range dimension bracket with dashed uprights is added below the ground (source labels the landing point R directly under the axis); a small launch dot is added at the origin. |
| 363 | me2202013-c | hsc2020_q13c_triangle | B | custom | Side expressions set as custom text labels (mathematics_triangle side fields are numeric); right-angle mark drawn as two short segments; triangle proportions matched to the source |
| 364 | me2202014-a | hsc2020_q14a_argand | B | custom | Point dots at O, A and B omitted (segment endpoints are labelled); otherwise matched to the source |
| 365 | me2202015-b | hsc2020_q15b_interval | B | mathematics_network_diagram | Mid-segment vector arrowheads on OA, OC and OB omitted (network edges are plain lines); vector labels a and b are shown as edge weights at the segment midpoints; vertex dots and names match the source |
| 367 | me2202016-a | hsc2020_q16a_pulley | B | physics_pulley | Renderer adds a ceiling line and pulley support (source wheel floats with a centre dot only); mass labels are inside the blocks (source labels sit outside left and right); blocks are plain white instead of speckled and hatched; dashed v arrows are drawn beside both blocks (source shows a single solid v arrow to the left of the 4m block) |
| 368 | ascham2020q1 | ascham2020-q01-argand | B | custom | Axes rendered straight (source scan is slightly skewed); cropped stem sentence at the top of the asset omitted |
| 372 | ascham2020q13-c | ascham2020-q13c-quadrilateral | B | mathematics_parallelogram | Side lengths (10 and 6) and angle at A (78 degrees) estimated proportionally from the drawing (no numeric values in source), rotated 5 degrees to match the tilt of AB; cropped text fragments at the top and bottom edges omitted |
| 378 | q11-6-b | bh2020-q11b-diagram | B | custom | Origin and real axis are cropped below the frame in the source; origin placed at the foot of the Im axis at the bottom of the canvas where the two sector lines meet the axis; arc approximated by two straight segments; cropped set-builder text at the top omitted |
| 384 | fort-st-2020-w-sol-fortst2020q15-a | q15a_square | B | mathematics_coordinate_grid | Vertex dots are added at O, A, B and C (source has plain corners); the O label sits above-right of the origin dot instead of below-right; square vertices B and C derived from A(3, 1) and perpendicular equal sides |
| 388 | james-ruse-2020-w-sol-jamesruse202012-a | q14a_argand_triangle | B | custom | Vertex dots at z₁, z₂ and z₃ omitted (corners are labelled); axes rendered with plain negative ends and arrowheads on the positive ends as in the source |
| 390 | me2202108 | hsc2021_q08_stem | B | custom | Curve approximated by four straight segments; dots at P and B omitted (endpoints are labelled); velocity arrow label v without the vector tilde |
| 393 | me2202113-c-ii | hsc2021_q13_regions | B | mathematics_coordinate_grid | Dotted shading of regions A and B omitted (coordinate grid cannot shade regions bounded by the circle and ln curve); printed curve labels y=1, x^2+y^2=1 and y=ln x omitted; region labels A and B are shown as labelled points inside the regions; ln curve clipped at y=-2 (source leaves the crop) |
| 400 | trial-q14-c | abb2021-q14c-triangle | B | mathematics_triangle | Mid-side vector arrowheads omitted (triangle type has no arrowhead marks on its sides; direction is given by the side labels a, b and c = a - b); vector tildes rendered as plain letters; leg lengths estimated from the drawing (no numeric lengths in source) |
| 403 | ascham2021ext208 | ascham2021-q08-slope | B | physics_inclined_plane | Angle set to 23 degrees estimated from the drawing (theta is symbolic in the source); block rendered plain white instead of red and its mass label rendered with the block; right-angle mark at the bottom-left corner omitted; cropped text fragments at the top and bottom of the asset omitted |
| 415 | q01 | hsc2022_q1a | B | mathematics_coordinate_grid | Dotted stipple shading omitted (coordinate grid cannot shade the trapezoid bounded by x=1 and x=3); line slopes set to y=x/2 and y=2x estimated from the drawing (no y tick labels in source); extra x tick labels -1, 0, 2, 4 shown (source labels only 1 and 3); option letter centred as a title (source at top left) |
| 416 | q01 | hsc2022_q1b | B | mathematics_coordinate_grid | Dotted stipple shading omitted (coordinate grid cannot shade the trapezoid bounded by x=1 and x=3); line slopes set to y=x/2 and y=2x estimated from the drawing (no y tick labels in source); extra x tick labels -1, 0, 2, 4 shown (source labels only 1 and 3); option letter centred as a title (source at top left) |
| 417 | q01 | hsc2022_q1c | B | mathematics_coordinate_grid | Dotted stipple shading omitted (coordinate grid cannot shade the trapezoid bounded by x=1 and x=3); line slopes set to y=x/2 and y=2x estimated from the drawing (no y tick labels in source); extra x tick labels -1, 0, 2, 4 shown (source labels only 1 and 3); option letter centred as a title (source at top left) |
| 418 | q01 | hsc2022_q1d | B | mathematics_coordinate_grid | Dotted stipple shading omitted (coordinate grid cannot shade the trapezoid bounded by x=1 and x=3); line slopes set to y=x/2 and y=2x estimated from the drawing (no y tick labels in source); extra x tick labels -1, 0, 2, 4 shown (source labels only 1 and 3); option letter centred as a title (source at top left) |
| 425 | ascham202210 | ascham2022-q10-vtgraph | B | mathematics_coordinate_grid | Minor grid has 5 subdivisions per pi/6 block (source shows about 10); curve is clipped at the trough at x=-pi/6 at the left edge (source trough is inset from the edge); curve rendered black instead of red |
| 427 | barker202208 | barker2022_q8 | B | mathematics_coordinate_grid | Open-circle points at 2 and -2i rendered as filled dots; the label -2i is rendered as the y-axis tick -2 at the left of the axis; ray arrowheads fall at the plot edges instead of inset in the source; extra integer tick labels on both axes (source labels only 2 and -2i); cropped stem text at the top and bottom omitted |
| 434 | fort-st-2022-w-sol-q10 | q10_argand-c31f1c87 | B | custom | NOT TO SCALE rendered on one line (source stacks it on two lines); vector endpoint angles estimated from the drawing; P(z₁) and Q(z₂) set as plain custom text with subscript characters |
| 435 | fort-st-2022-w-sol-q13-d | q13_triangle | B | mathematics_triangle_centers | Side lengths 6, 9 and 12 estimated proportionally from the drawing (no numeric values in source); vertex label E is cropped at the right edge in the source and is shown in full here |
| 436 | fort-st-2022-w-sol-q14-c | q14_argand | B | custom | Segment endpoint directions estimated from the drawing; labels set as plain custom text; otherwise matched to the source |
| 439 | james-ruse-2022-w-sol-q04 | jr2022-q04-graph | B | mathematics_coordinate_grid | Curve-end arrowhead omitted (a domain-restricted curve draws no arrowhead at its interior end; source arrowhead is on the descent near x=2.25); extra horizontal tick labels -0.5, 0 and 2.5 shown (source labels 0.5, 1, 1.5 and 2); vertical axis extends only slightly above the y=4 peak (source axis continues well above it) |
| 447 | 2023-hsc-mathematics-extension-2-q13-c | hsc2023_me2q13 | B | mathematics_coordinate_grid | Printed equation labels along the curves are not rendered by the coordinate-grid type; the x₀≈2.25 tick label is omitted (tick labels are suppressed on the x-axis to match the otherwise unlabelled axis); extra y tick labels -1, 0 and 2 shown (source labels only 1); the x₀ label itself is cropped at the bottom edge in the source |
| 454 | abbotsleigh202312-c | q12c_figure | B | custom | Custom reconstruction (6 primitives) with vertex and side-label positions matched to the drawing; blue stroke rendered in default ink. No numeric side lengths are given in the source (OA = 3a, OB = 6b are symbolic), so canvas proportions follow the drawing. |
| 458 | barker202311-c | barker2023-q11c-triangle | B | custom | Custom reconstruction (7 primitives); 'NOT TO SCALE' note omitted. Side lengths are symbolic expressions in the source, so canvas proportions follow the drawing. |
| 460 | barker202312-d | barker2023-q12d-graph | B | mathematics_coordinate_grid | No tick numbers are shown in the source, so the plot window (x -2 to 8, y -20 to 60) is estimated from the drawing extents and the curve is clipped at the window edges; x/y axis labels and arrowheads at both ends of the curve are retained. |
| 461 | barker202314-a | barker2023-q14a-pulley | B | physics_pulley | Renderer draws a closed ramp triangle with supporting platform and hatched ground line, a spoked pulley wheel, and a horizontal string run from the top of the ramp to the wheel, instead of the source plain slope and dashed baseline, plain pulley circle, and string running directly to the pulley tangent; M₁, M₂, the 30 degree angle and the hanging mass are retained. |
| 466 | nsb2023q14-di | nsb2023-q14d-diagram | B | custom | Custom reconstruction (8 primitives); cropped stem text visible below the source image is omitted. Point P position along AB follows the drawing (no numeric ratio in the figure). |
| 473 | 2024-hsc-mathematics-extension-2-q06 | hsc2024_q6_pulley | B | physics_pulley | Renderer draws a spoked pulley wheel on a single centre support, plain ropes, and unfilled blocks with mass labels inside the blocks, instead of the source plain circle with centre dot on a double top bracket, textured ropes, grey blocks and mass labels beside the blocks; ceiling hatching, left mass lower than the right, and both masses are retained. |
| 494 | james-ruse-2024-w-sol-jr24_q09 | q9_incline | B | physics_inclined_plane | Renderer draws a closed wedge ramp with hatched ground line and a solid angle arc at the foot, instead of an open slope with a dashed horizontal reference at the lower end; the block is unfilled and the friction arrow starts at the upslope face. Theta is symbolic in the source, so the slope angle is set to 24 degrees measured from the drawing. |
| 504 | me22025q16-b | hsc2025_q16_projectile | B | custom | Custom reconstruction (8 primitives); the small angle arc at the origin is omitted (theta label retained), and cropped stem text above the source image is omitted. Theta is symbolic in the source, so the arrow direction follows the drawing. |
| 532 | bh202511-c | bh2025-q11c-diagram | B | custom | Custom reconstruction (8 primitives); 'Not to scale' note omitted. Axes are unnumbered in the source, so P and Q positions are schematic from the drawing. |
| 533 | bh202515-c | q15_argand | B | custom | Custom reconstruction (8 primitives); leftward and downward axis arrowheads are omitted (custom arrows have a single head) and cropped stem text around the source image is omitted. Triangle proportions follow the drawing (axes unnumbered). |
| 542 | girraween-2025-w-sol-girraween2025_q10 | q10_pulley | B | physics_pulley | Rendered pulley is spoked and suspended from a hatched ceiling support; the word PULLEY inside the source wheel is omitted; block sizes are equalised. |
| 553 | q07-9 | nsb2026-q07-diagram | B | mathematics_coordinate_grid | Axis extents and tail lengths are schematic; the Im label sits at the axis tip rather than beside it; no tick labels in either version. |
| 556 | fort-st-2026-w-sol-fortst202607 | q7_pulley | B | physics_pulley | Rendered ramp adds ground hatching and a platform under the pulley corner and a spoked wheel; block labels sit inside the blocks instead of beside them; the string runs along the block edge instead of from the centre dots. |
| 557 | fort-st-2026-w-sol-fortst202611-a | q11_argand | B | mathematics_vector_diagram | Magnitude and angle are the integer-rounded values derived from z = 1 + 2i (2.236 at 63 degrees); the tip carries an arrowhead instead of a dot and the label sits beside the shaft instead of above the point; axes are shorter than in the source. |
| 563 | girraween-2026-w-sol-girraween2026q08 | q8_inclined_plane | B | physics_inclined_plane | Solid wedge with ground hatching instead of dashed guide lines and no slope extension; an angle arc is added at the foot; the block is unshaded instead of grey; the friction arrow starts at the block front edge instead of detached below the block. |

### mathematics-standard (64 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 2 | ms12020std111 | ms12020std111-fig | B | mathematics_triangle | Orientation set by flip+rotate (unverified rendering); NOT TO SCALE note omitted; all labels exact. |
| 7 | ms12020std121 | ms12020std121-fig1 | A | mathematics_network_diagram |  |
| 8 | ms12020std121-b | ms12020std121-fig2 | A | mathematics_network_diagram |  |
| 12 | ms12020std126 | ms12020std126-fig | A | mathematics_two_way_table |  |
| 14 | ms12020std128 | ms12020std128-fig | B | mathematics_similar_figures | Dot markers at A and D replaced by matching angle arc marks; Triangle I/II captions omitted (named in alt text). |
| 15 | ms12020std129 | ms12020std129-fig | B | mathematics_coordinate_grid | Minor dotted grid is the renderer's 4-way subdivision approximation; axis ranges and titles exact. |
| 17 | ms22020std215 | ms22020std215-fig | B | mathematics_two_way_table | Blank header row added by table renderer. |
| 21 | ms22020std226 | ms22020std226-fig | B | mathematics_network_diagram | Activity arrows drawn at target vertices instead of mid-edge; curved C(8) activity bowed by parallel-edge rule. |
| 25 | ms22020std231 | ms22020std231-fig | B | custom | Vertex dots omitted; NOT TO SCALE note omitted. |
| 26 | ms22020std232 | ms22020std232-fig | B | custom | Custom reconstruction (8 primitives); equal tick marks drawn as short cross-lines on OA and OB. |
| 28 | ms22020std236 | ms22020std236-fig | A | mathematics_box_plot |  |
| 31 | ms12021std103 | ms12021std103-fig | B | mathematics_network_diagram | Curved A-B edge rendered as bowed parallel pair. |
| 32 | ms12021std117 | ms12021std117-fig | B | mathematics_network_diagram | Curved Kingsville-Underwood and Walltown-Fernville edges rendered straight. |
| 43 | ms12021std128 | ms12021std128-fig | B | mathematics_triangle | 16 cm shown beside base rather than on dimension line below; NOT TO SCALE note omitted. |
| 45 | ms22021std211 | ms22021std211-fig | B | mathematics_tree_diagram | Second-stage probabilities blank as in source; path-probability column hidden. |
| 47 | ms22021std214 | ms22021std214-fig | B | custom | Angle arc and dot at B omitted (25 degree label retained); NOT TO SCALE note omitted. |
| 50 | ms22021std228 | ms22021std228-fig | B | mathematics_scatter_plot | Line of best fit recomputed from the points and drawn solid instead of dashed; equation text hidden. |
| 52 | ms22021std236 | ms22021std236-fig | B | mathematics_network_diagram | Activity arrows drawn at target vertices instead of mid-edge chevrons. |
| 53 | ms22021std237 | ms22021std237-fig | B | mathematics_triangle | Obtuse SSA solution selected with other=true; NOT TO SCALE note omitted; base set to BC. |
| 56 | ms22021std241 | ms22021std241-fig | B | mathematics_normal_curve | Phase-4 visual: rendered bell taller/narrower with 7 tick dashes vs wider flatter source bell (~11 ticks); reclassified A->B cosmetic. |
| 57 | ms12022std102 | ms12022std102-fig | B | mathematics_network_diagram | Curved edges AB and GD rendered straight. |
| 63 | ms12022std116 | ms12022std116-fig | B | mathematics_scatter_plot | Minor vertical gridlines at 2 m spacing instead of source 1 m dotted spacing; x-axis extended to 40. |
| 66 | ms12022std125 | ms12022std125-fig | B | mathematics_coordinate_grid | Lines labelled y=4x and y=1.5x+60 instead of R and C. |
| 67 | ms12022std127 | ms12022std127-fig | B | mathematics_triangle | Orientation set by flip+rotate (unverified rendering); NOT TO SCALE note omitted. |
| 74 | ms2202std217 | ms2202std217-fig | B | mathematics_tree_diagram | Blank answer lines rendered as blank outcome spaces; probabilities hidden (none printed in source). |
| 81 | ms2202std231 | ms2202std231-fig2 | B | mathematics_network_diagram | Arrows drawn at target vertices instead of mid-edge chevrons. |
| 85 | ms2202std235 | ms2202std235-fig | B | mathematics_scatter_plot | Diamond markers rendered as dots; broken axes cropped to first labelled ticks; fitted line recomputed from points. |
| 88 | ms12023std108 | ms12023std108-fig | B | custom | Face-down card backs rendered as unshaded outlines (no explicit colours); rounded corners squared. |
| 91 | ms12023std113 | ms12023std113-fig | B | mathematics_bar_graph | Dotted bar fill rendered with bw fills; axis arrowheads omitted. |
| 92 | ms12023std114 | ms12023std114-fig | B | mathematics_coordinate_grid | Stage A, Stage B and Home labels omitted (drawn lines are unlabelled; equations y=100x for 0 to 1.5 hours and y=150 for 1.5 to 2 hours are in the alt text); minor grid subdivisions differ from source squares; y-axis title rendered horizontally at the top instead of rotated. |
| 94 | ms12023std116 | ms12023std116-fig | B | custom | Cliff hatching and seabed texture omitted; dashed horizontal and line-of-sight rendered solid; vertex dots, right-angle mark and angle arc omitted (18 degree label retained); NOT TO SCALE note omitted. |
| 96 | ms12023std119 | ms12023std119-fig | B | mathematics_scatter_plot | Broken x-axis rendered from 18 with a break zigzag instead of the source 0 axis with break before 20; the y=19 point is read between the 18 and 20 gridlines. |
| 102 | ms22023std208 | ms22023std208-fig | B | mathematics_two_way_table | Die and four-sector spinner illustrations above the table omitted; their numbers are retained as table headings. |
| 105 | ms22023std218 | ms22023std218-fig | B | mathematics_histogram | Bar values read from the frequency grid (42 and 84 on the 2-unit minor grid); x-axis numbers fall at class edges (14.5, 24.5, ...) instead of the source centre labels and a small broken-axis zigzag appears at the origin; dotted fill rendered as flat fill. |
| 106 | ms22023std220 | ms22023std220-fig | B | mathematics_coordinate_grid | Printed equation h=-6t^2+24t omitted from the curve (curve drawn from that equation, named in alt text); minor grid is the renderer subdivision rather than the source fine squares; y-axis title rendered horizontally at the top instead of rotated; grid top edge at 25. |
| 109 | ms22023std226-a | ms22023std226-fig | B | custom | Path shading dotted fill, House and Path words with leader omitted (path is the U-shaped border between the two rectangles, open at the house side); dimension lines rendered solid with no arrowheads or extension ticks. |
| 111 | ms22023std231 | ms22023std231-fig | B | mathematics_network_diagram | Mid-edge chevrons drawn as arrowheads at target vertices; the curved J, 12 edge rendered straight; vertex positions schematic. |
| 113 | ms22023std234 | ms22023std234-fig | B | mathematics_coordinate_grid | Broken y-axis (0 with zigzag break to 160, x-axis at 0) and the minor-grid strip below 160 omitted; axis starts at 160; minor grid spacing is the renderer approximation; y-axis title rendered horizontally at the top instead of rotated. |
| 114 | ms22023std235 | ms22023std235-fig | B | mathematics_triangle | All labels exact as rendered; orientation set by rotate 15 degrees is approximate (source triangle drawn rotated more steeply) and angle arcs are smaller than in the source. |
| 121 | ms12024std107 | ms12024std107-fig | B | mathematics_triangle | 40 degree vertex at bottom-left and x on the left side as in source (render-verified); a small angle arc is drawn at the 40 degree vertex (none in source); right-angle square at the top vertex matches source. |
| 126 | ms12024std114 | ms12024std114-fig | B | custom | Vertex dots and the right-angle mark omitted; dashed hypotenuse rendered solid; drawn proportions follow the source drawing (not to scale). |
| 127 | ms12024std115 | ms12024std115-fig | A | mathematics_network_diagram |  |
| 129 | ms12024std118 | ms12024std118-fig | B | mathematics_composite_shape | 7 m shown on the vertical side instead of a left-hand dimension line; diameter rendered solid instead of dashed; right-angle mark at the foot of the vertical side omitted; centre dot from the radius line start; NOT TO SCALE note omitted. Phase-4 visual: rendered figure is vertically flipped vs source (semicircle above diameter, triangle tip below-left); pieces/area identical (7 m side, 3 m radius). |
| 132 | ms12024std125 | ms12024std125-fig | B | custom | Right-angle mark omitted; drawn slope angle steeper than 4 degrees as in the source drawing. |
| 134 | ms12024std120 | ms12024std120-fig | B | mathematics_network_diagram | Blank boxed answer panel with unconnected vertex dots and Weight line below the network omitted; vertex positions and label placement schematic. |
| 136 | ms12024std129 | ms12024std129-fig | B | custom | Dotted shading of the living area omitted; dimension values placed beside the sides without dimension lines or ticks as in source; numbers have no units in source. |
| 137 | ms12024std132 | ms12024std132-fig | B | mathematics_coordinate_grid | Axes suppressed (no numbers or arrowheads) but faint axis lines remain along the bottom and left grid edges; point names placed by the renderer. |
| 140 | std2_2024_q19 | std2_2024_q19-fig | B | mathematics_scatter_plot | Line of best fit recomputed by regression from the five read points (coincides with the drawn line through (0,6) and (10,20)); minor vertical grid is 0.8 units instead of the source 0.4; top/right grid borders omitted; axis titles rendered horizontally instead of rotated/below (x-title sits on the tick-number line). |
| 145 | std2_2024_q28 | std2_2024_q28-fig | B | mathematics_box_plot | Five-number values read from the axis to the nearest 1 unit; dots marking whisker ends omitted (plain whisker ends). |
| 155 | ms12025std103 | ms12025std103-fig | A | mathematics_network_diagram |  |
| 156 | ms12025std105 | ms12025std105-fig | B | mathematics_coordinate_grid | R = 10n and C = 20 + 5n line labels omitted (lines drawn unlabelled from those equations, named in alt text); y-axis title rendered horizontally at the top instead of rotated. |
| 157 | ms12025std106 | ms12025std106-fig | B | mathematics_network_diagram | Vertex positions and weight-label placement schematic; NOT TO SCALE note omitted. |
| 159 | ms12025std108 | ms12025std108-fig | B | mathematics_bar_graph | Bar heights read from the labelled grid (White bar top lies just below the 50 line, read as 49); category axis title is cropped in the source and omitted. |
| 160 | ms12025std111 | ms12025std111-fig | B | custom | Right-angle marks omitted (2); tick marks drawn as short cross-lines on the two equal sides; NOT TO SCALE note omitted. |
| 161 | ms12025std113 | ms12025std113-fig | B | custom | Dimension lines rendered solid without arrowheads and extension ticks; trapezium proportions schematic as in the source (top length a is the unknown); NOT TO SCALE note omitted. |
| 163 | ms12025std115 | ms12025std115-fig | B | mathematics_scatter_plot | Points read from labelled axes to the nearest 1-2 minutes; line of best fit recomputed by regression from the read points. |
| 167 | ms12025std122 | ms12025std122-fig | B | mathematics_circle | 4.8 cm label sits on chord AC instead of on the dashed dimension line below the circle; A and C placed at 195 and 345 degrees so drawn chord proportions are approximate; NOT TO SCALE note omitted. |
| 168 | 2025std2q17 | 2025std2q17-fig | B | mathematics_scatter_plot | Top (y=18) and right (x=6) grid border lines of the source omitted; axis arrowheads sit at the tips as in source. |
| 169 | 2025std2q19 | 2025std2q19-fig | B | mathematics_network_diagram | Mid-edge chevrons drawn as arrowheads at target vertices; blank immediate-prerequisites table below omitted (workspace). |
| 172 | 2025std2q22 | 2025std2q22-fig2 | B | mathematics_network_diagram | Mid-edge chevrons drawn as arrowheads at the target vertices; vertex positions schematic. |
| 173 | 2025std2q25 | 2025std2q25-fig | B | mathematics_scatter_plot | Points read from the labelled axes to the nearest 1-2 minutes. |
| 176 | 2025std2q28 | 2025std2q28-fig | B | mathematics_cumulative_frequency | Histogram bars behind the ogive omitted (cumulative values read from the ogive corners/bar tops to within 1 student: 15, 18, 23, 28, 30); blank box-plot axis panel below omitted; x numbers at class edges instead of the source centre labels 135, 145, ...; lowest student 130 cm and tallest 180 cm are in the source text, not the graph. |
| 180 | 2025std2q35 | 2025std2q35-fig | B | custom | NOT TO SCALE note omitted; dashed 75 m dimension line has no end arrowheads or end ticks (single dashed line with midpoint label). |
| 182 | 2025std2q39 | 2025std2q39-fig | B | mathematics_coordinate_grid | y-axis title rendered horizontally at top left instead of vertically along the axis; all gridlines at standard weight (source 1 h and 5 mg major lines are heavier); extra x tick label 3 at the right grid edge where the source labels stop at 2; curve ends at the x=3 plot edge. |

### modern-history-2017 (3 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 9 | mh20172015q006 | mh2017-2015-source-d | B | mathematics_bar_graph | Value-axis title rendered horizontally at the top of the axis instead of vertically alongside it; outer border omitted and category labels bold. Grey (bw) fills match the original shading; bar values 4, 7, 24, 25, 43, 36 are read from the labelled 0-45 axis. |
| 11 | mh20172015q007 | mh2017-2015-source-d | B | mathematics_bar_graph | Value-axis title rendered horizontally at the top of the axis instead of vertically alongside it; outer border omitted and category labels bold. Grey (bw) fills match the original shading; bar values 4, 7, 24, 25, 43, 36 are read from the labelled 0-45 axis. |
| 26 |  | mh2017-2015-source-d | B | mathematics_bar_graph | Value-axis title rendered horizontally at the top of the axis instead of vertically alongside it; outer border omitted and category labels bold. Grey (bw) fills match the original shading; bar values 4, 7, 24, 25, 43, 36 are read from the labelled 0-45 axis. |

### physics-2017 (55 conversions)

| idx | question_id | asset_path | class | figure_type | diff (B) / note |
|---:|---|---|---|---|---|
| 10 | GBOQ28 | asset_042491c5a0e1 | B | physics_coordinate_grid | Force axis title is rendered horizontally at the top left instead of vertically along the axis; axis arrowheads and line weight are the renderer's standard style. |
| 38 | YI5N4U | asset_7a2b3e38fd8c | B | physics_half_life_graph | Minor dotted gridlines (1 h and 5% subdivisions) are omitted, leaving only the labelled major gridlines; the y-axis title is rendered horizontally at the top instead of vertically along the axis. |
| 91 | VZ4GK2 | asset_0a703811dee5 | B | physics_coordinate_grid | Minor grid is rendered at 5 subdivisions per major square (renderer maximum) instead of the source's 10 dotted subdivisions, gridlines are solid rather than dotted, there is no outer frame box, and the vertical-axis title is horizontal at top left instead of vertical along the axis. |
| 104 | Y51UJN | repair2004q32b1_or | B | custom | Gate outline is a polygon with a straight V-shaped input indent instead of the printed concave curve; font and label placement are the renderer standard style. |
| 122 | RNMSP4 | asset_7d99c2e45a8a | B | mathematics_scatter_plot | Minor grid is 5 subdivisions (renderer maximum) instead of 10 dotted subdivisions and gridlines are solid; an x-axis 0 tick label is added (source labelling starts at 0.5) and the y-axis title is horizontal at top left instead of vertical. |
| 131 | R2GEP0 | repair2005q32b_triangular | B | mathematics_coordinate_grid | Tick labels 0 on both axes and 2.5 on the time axis are added (source labels only 0.5, 1, 1.5, 2 ms and 0.6 V); the final rising segment ends at 2.25 ms, the proportional crop point in the source; the y-axis title is horizontal at top left instead of stacked at the left. |
| 143 | IU4FDZ | asset_b67cabea4547 | B | physics_coordinate_grid | Minor grid is rendered at 5 subdivisions per major square (renderer maximum) instead of the source's 10 dotted subdivisions, gridlines are solid rather than dotted, there is no outer frame box, and the vertical-axis title is horizontal at top left instead of vertical along the axis. |
| 159 | J8U46R | asset_46b14d15a24e | B | mathematics_coordinate_grid | Source has no tick numbers or values (heights are proportional only) and small tick marks at the three zero crossings, which the renderer omits; the y-axis title is horizontal at top left instead of vertical. |
| 163 | BO1WVP | asset_7bc889f6a772 | B | physics_coordinate_grid | Minor grid is rendered at 5 subdivisions per major square (renderer maximum) instead of the source's 10 dotted subdivisions, gridlines are solid rather than dotted, there is no outer frame box, and the vertical-axis title is horizontal at top left instead of vertical along the axis. |
| 183 | LXZ3UN | asset_fef15ee2e43d | B | custom | Current arrowheads at wire ends instead of mid-wire triangles; dimension arrowheads simplified. Filled triangular arrowheads become outline arrowheads. |
| 213 | CQGCH5 | asset_6bf9a24155d5 | B | custom | Label positions approximate; upright text instead of italic letter labels. |
| 216 | B2FA34 | asset_8537ddb7942e | B | custom | Current arrowheads at wire ends instead of mid-wire triangles; dimension arrowheads simplified. Double-headed dimension drawn as a single labelled line; NOT TO SCALE stacked words on one line. |
| 217 | DY4B81 | asset_70ca9d3a503c | B | custom | Current arrowheads at wire ends instead of mid-wire triangles; dimension arrowheads simplified. NOT TO SCALE caption omitted from drawing (stated in alt text) to stay within 8 primitives. |
| 233 | Y18B0A | asset_e92125f3ccb2 | B | physics_projectile_motion | Astronaut, stone and textured cliff replaced by a ball and plain cliff block; trajectory solid instead of dashed; launch angle approximated from the arc shape. |
| 239 | FINYQ2 | asset_a6c2efed2e59 | B | mathematics_coordinate_grid | Extra 0.5 tick label at right edge; axis title placement differs. |
| 256 | 5VOG20 | asset_28c71f302118 | B | mathematics_scatter_plot | Solid gridlines instead of dotted; boxed axes instead of open arrow axes; plot ends at the 36 tick. |
| 266 | M7I29E | asset_461b069b83e6 | B | physics_electric_and_magnetic_fields | Renders 8 field lines (fewest setting) instead of 6 drawn; line lengths differ. |
| 294 | 1V0DF5 | asset_45b45cd796f9 | B | custom | Plus/minus signs are text rows rather than individually placed signs; sign spacing differs. |
| 299 | 1UG1M0 | asset_2db656cebb77 | B | custom | M and N are upright text instead of italic; plate proportions are redrawn to the same layout. |
| 302 | HV69TD | asset_28cf6c52af70 | B | physics_coordinate_grid | Short tick marks are not drawn; emf is horizontal at top left instead of beside the axis; the horizontal axis ends at 2.5, one half-step beyond the last labelled tick. |
| 323 | XJR2BR | asset_8be17f9f2335 | B | physics_coordinate_grid | Short tick marks are not drawn; the Gravitational Potential Energy title is horizontal at top left instead of rotated along the axis. |
| 376 | 8BZS87 | asset_91192c6c3d56 | B | physics_coordinate_grid | Circled letter markers become filled dots with adjacent letters; dotted horizontal gridlines become light full gridlines. |
| 377 | 1LR93Z | asset_c6c6468aa549 | B | custom | Custom line rendition: the separation dimension is a dashed line without arrowheads; plate lead ticks and label positions are approximate. |
| 391 | QMZA5V | asset_df58dcaba562 | B | physics_coordinate_grid | Fitted curve is the approximation y=0.75/x^2 through the crosses; dotted gridlines become light solid gridlines and axis titles are horizontal. |
| 392 | QMZA5V | asset_5429cb412f2f | B | physics_coordinate_grid | Straight fit is approximated through the crosses; dotted gridlines become light solid gridlines and axis titles are horizontal. |
| 406 | 8AP3WX | asset_c7e39bfe73df | B | physics_waves | Dashed horizontal guides from the +340/-340 labels to the peaks are omitted; axis ticks and arrowheads differ. |
| 422 | 385T1P | asset_f10da9764d31 | B | physics_coordinate_grid | Minor grid is coarser than the source fine grid; axis titles are single-line horizontal titles rather than stacked two-line titles. |
| 424 | TG9913 | repair2017q31b2_pspath | B | custom | Grey shading of the solid and liquid layers is omitted (labels retained); the arrow label sits above the arrow midpoint. |
| 444 | JCB9TJ | asset_85612a137c82 | B | custom | Custom line rendition only; line weights and text spacing differ slightly from the source. |
| 479 | A8K5EX | asset_380ed18771f9 | B | chemistry_line_spectrum | The renderer's print-style strips and downward axis ticks differ from the source upward in-strip ticks; line positions are read from the wavelength axis; strip proportions are the renderer's standard. |
| 484 | 84VUYK | asset_3cc4fac034cc | B | custom | Dashed trajectory is a solid polygon curve; the 10 cm and d labels sit on their dimension lines and dimension arrowheads are simplified, with no end ticks. |
| 485 | 84VUYK | asset_76983aae6d59 | B | custom | Dashed trajectory is a solid polygon curve; the 10 cm and d labels sit on their dimension lines and dimension arrowheads are simplified, with no end ticks. |
| 489 | BA4TZ5 | asset_038c862a3413 | B | physics_coordinate_grid | Fine dotted minor ruling (10 subdivisions per major step) is coarsened to 5 subdivisions and drawn solid light; the Maximum kinetic energy title is horizontal at the top left instead of rotated. |
| 493 | XHO9KX | asset_9180951ae3f8 | B | physics_coordinate_grid | Torque title is horizontal at the top left instead of rotated along the axis; cross positions are read from the grid. |
| 502 | ZU8WDS | asset_c68691e2a08e | B | physics_coordinate_grid | Three-level graph-paper ruling is reproduced with one minor ruling (10 g and 10 year subdivisions) drawn solid light instead of dotted; the Mass remaining title is horizontal at the top left; cross positions are read from the grid. |
| 504 | EVLX9X | asset_b7365734c10e | B | physics_coordinate_grid | The unnumbered axis tick marks are omitted; the Voltage and Time titles are horizontal (top left and below the axis) rather than beside the arrow tips. |
| 508 | 4WC8Y7 | asset_47b37062e77a | B | custom | Current arrowheads are at the wire ends instead of mid-wire triangles; I labels sit above the wire midpoints and the F label sits above its arrow midpoint. |
| 515 | 1FPU6S | asset_e571326d9aaf | B | physics_coordinate_grid | Dotted gridlines become light solid gridlines; the angular velocity title is horizontal at the top left instead of rotated. |
| 516 | DKO7U9 | asset_f4f85aa95c3a | B | physics_coordinate_grid | Three-level graph-paper ruling is reproduced with one minor ruling; the vertical displacement title is horizontal at the top left instead of rotated; cross positions are read from the grid. |
| 518 | W0UC6R | asset_009018c9c7a7 | B | physics_coordinate_grid | Dotted gridlines become light solid gridlines; the Intensity title is horizontal at the top left instead of rotated; the curve is the Planck-law form fitted to the plotted peak (about 1.07 at 590 nm). |
| 522 | HL2H18 | asset_b572bc2d3a29 | B | custom | Ellipse is a polygon approximation; the Sun is an unshaded outline circle instead of a grey disc. |
| 523 | OT1LN1 | asset_b5974a750a15 | B | custom | Grey shading of the mass and pulley is omitted; the Mass label sits above the block instead of inside it and the Motor/Pulley labels sit above their leader lines. |
| 529 | WWY2J5 | asset_8e63c1f471db | B | custom | The plus sign is a separate centred text and the v label sits above its arrow instead of below the tip; arrow spacing is approximate. |
| 533 | C251VX | asset_ccaa567e75a5 | B | custom | Star labels sit above the circles instead of inside them and the grey shading is omitted; the X label sits above its dot instead of beside it. |
| 536 | 3BARMG | asset_ce8d849a488a | B | custom | Ovals are polygon approximations; the First/Second polariser labels are single-line instead of stacked two-line labels; I1 and I2 labels sit above the midpoints of their beam segments. |
| 559 | ACXUD7 | asset_7fe9fc32980e | B | physics_coordinate_grid | Tick label 0 is added at the origin; axis titles are placed below/above the axes instead of at the axis ends and the y-axis title is horizontal instead of rotated; the y scale is arbitrary because the original y-axis is unnumbered (peak set at 4 units). |
| 562 | A0TFJ6 | asset_d4bb36e9a43a | B | physics_coordinate_grid | Small dots appear under the X and Y line-end labels; an extra 2 tick label appears at the left of the frequency axis; tick marks are omitted and the y-axis title is horizontal instead of rotated; slopes/intercepts are read from the graph (0.42 eV per 10^14 Hz; intercepts 4.5 and 7.0). |
| 571 | ZTH0HD | asset_2926c38907a0 | B | physics_half_life_graph | Phase-4 visual: chart title and horizontal y-axis title overlap at top (both legible); reclassified A->B. |
| 596 | CRZYV9 | asset_17dd342e69d4 | B | custom | The direction arrowhead is joined by a short straight tangent shaft instead of lying directly on the circumference; the centre dot is an open circle instead of filled. |
| 598 | H2XXEZ | asset_e79eaf88149e | B | custom | The spectrum line is drawn thinner than the bold original line; strip proportions are matched approximately (line at 84% of strip width). |
| 601 | 7JYWER | asset_0a2e300ff526 | B | physics_coordinate_grid | Y-axis title is horizontal at the top-left instead of rotated along the axis; gridlines are solid instead of dotted and protruding tick marks are omitted; axes end at the last numbered tick. |
| 614 | GFE0BO | asset_4c04c9ee587e | B | custom | Planet and satellites are unfilled outlines instead of cross-hatched; satellite positions are placed at the measured angles on the two orbits. |
| 621 | CM6G5E | asset_999cc6239d88 | B | mathematics_scatter_plot | Points are solid dots instead of pale grey circles; the y-axis title is horizontal at the top-left instead of rotated; point coordinates and the fit slope (510 km/s per Mpc) are read from the graph. |
| 645 | YXTRJ7 | asset_279a3a3cec8b | A | physics_coordinate_grid |  |
| 649 | X8A503 | asset_ea1515eba49c | A | mathematics_triangle |  |

## Diagrams left as raster, grouped by reason

Counts below are from the per-chunk classification records (B-not-converted entries first, then C by `reason_group`).

| reason_group | count |
|---|---:|
| photograph/map/artwork/source excerpt/complex figure | 1133 |
| unreadable value | 183 |
| B (near fit, not converted — diff judged non-cosmetic) | 47 |
| no type fits | 24 |
| feature gap: slope/direction field (no such type) | 15 |
| source excerpt | 13 |
| feature gap: no continuous UV-absorbance spectrum curve type | 5 |
| feature gap: no forward/reverse rate-vs-time graph type | 4 |
| feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges | 4 |
| feature gap: multiple panels in one asset (stem Argand diagram plus four options A-D) | 4 |
| missing asset | 4 |
| unreadable value: garbled axis title | 4 |
| feature gap: three aligned depth panels (density, temperature, seismic velocity) sharing a broken non-uniform depth axis to 5150 km, with shaded/stepped profiles and two velocity curves | 3 |
| feature gap: logarithmic resistance axis | 3 |
| feature gap: no 13C NMR spectrum type | 2 |
| feature gap: multiple series with shaded uncertainty bands and distinct markers | 2 |
| feature gap: long-short chain-line dash pattern (custom dashed lines are uniformly short dashes) | 2 |
| feature gap: bridge rectifier: four diodes in a diamond, AC source and + and - output terminals | 2 |
| feature gap: ternary plot | 2 |
| feature gap: four-panel MCQ graph options (a)-(d) at the top of the page - coordinate_grid draws one panel only | 2 |
| feature gap: freehand sketched curve y=f(x) with minimum (-2, 0), maximum (0, 4) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 2 |
| feature gap: rectangular hyperbola xy=c^2 (first-quadrant branch) with points A and B, a dashed tangent at B and the ordinate segment at A (symbolic c and schematic point positions; coordinate_grid needs a numeric equation and point coordinates) | 2 |
| feature gap: candle, block and wall shadow diagram cropped at the left edge (flame and h1 label cut off), with shaded block H, dashed light ray, dotted horizontal at block-top height and l1/l2/h1 dimension arrows (custom would need more than 8 primitives including the labels) | 2 |
| feature gap: axes and tick labels (0, 2, 4 on Re(z)) for a bare circle centred at 2; circle type has no axes | 2 |
| feature gap: radius datum (dashed line to centre labelled radius = 500 m) and 2-degree bank angle below the inclined-plane angle minimum | 2 |
| feature gap: anchored two-rope construction with dashed projection lines; custom would exceed 8 primitives | 2 |
| feature gap: op-amp circuit with inverting input, feedback resistor and grounded non-inverting input | 2 |
| feature gap: arbitrary LDR resistance-illumination curve with unlabelled intermediate values | 2 |
| feature gap: logic-gate network (inverter/OR/AND gates) with a gate-function key | 2 |
| feature gap: op-amp inverting-amplifier circuits (op-amp symbol with feedback/input resistors, grounded non-inverting input, Vout terminals); no op-amp type | 2 |
| feature gap: summing op-amp circuit (op-amp symbol with V1/V2 input resistors, 300k feedback, grounded input); no op-amp type | 2 |
| feature gap: generic plotted potential-energy curve (no generic curve type) | 2 |
| feature gap: three time-snapshot panels (waves type draws a single wave) | 2 |
| feature gap: logic gates (no logic-gate figure type) | 2 |
| feature gap: OR/NOT/AND logic-gate symbols | 2 |
| feature gap: three parallel current-carrying conductors with dimensioned separations | 2 |
| unreadable value: cross markers render as literal ???? | 2 |
| feature gap: open/filled ball markers with key on an unscaled grid | 2 |
| feature gap: logic gate symbols (NOT gates feeding a NAND gate) | 2 |
| feature gap: thermistor/diode/relay potential-divider circuit | 2 |
| feature gap: spurious chord line in custom trajectory | 2 |
| feature gap: four-panel figure with two series (dots with curve and triangles) per panel on a log-dose axis | 1 |
| feature gap: custom pedigree key wording (Yellow/Orange) and custom individual labels I/II | 1 |
| feature gap: three smooth hormone series distinguished by line style with legend | 1 |
| feature gap: four-panel set of line graphs A-D | 1 |
| feature gap: four separate pedigrees A-D in one figure | 1 |
| feature gap: three genotype series with distinct markers and fitted curves | 1 |
| feature gap: LH test-strip diagram with labelled control/test/stop lines | 1 |
| feature gap: three age-group series with distinct markers and legend | 1 |
| feature gap: two founder couples (the mating partner's parents are also shown) | 1 |
| feature gap: eight-panel ray-diagram table with tree, lens and eye shapes | 1 |
| feature gap: four dialysis panels with continuous urea-concentration gradients | 1 |
| feature gap: annotation arrows and text for the 1991/2007/2013 programs below the axis | 1 |
| feature gap: two stacked graphs, the upper with dual axes and multiple series | 1 |
| feature gap: four-panel set of exponential graphs A-D | 1 |
| feature gap: amino-acid chain of eight circles (custom would exceed 8 primitives) | 1 |
| feature gap: two series distinguished by solid/dotted line style with legend | 1 |
| feature gap: chromosome gene map with gene boxes and mutation crosses (no gene-map type; custom would exceed 8 primitives) | 1 |
| feature gap: four separate pedigrees 1-4 in one figure | 1 |
| feature gap: flowchart of labelled boxes joined by bent arrows | 1 |
| feature gap: polymer bracket/subscript-n notation and aromatic ring circle not supported | 1 |
| feature gap: no multi-series line graph type for the three unnumbered yield curves | 1 |
| feature gap: no continuous-curve plot type; scatter plot renders points only | 1 |
| feature gap: mass-spectrum custom peak list capped at 6 peaks by the renderer; figure shows about 19 peaks | 1 |
| feature gap: log-scale x-axis with two marker series and legend not supported | 1 |
| feature gap: polymer continuation (stub) bonds at truncated chain ends not supported | 1 |
| feature gap: no 13C NMR spectrum type for the lower panel | 1 |
| feature gap: diprotic two-jump titration curve not supported by the single-equivalence titration type | 1 |
| feature gap: gas-syringe type renders the syringe only, with no conical flask, stopper or tubing assembly | 1 |
| feature gap: no proton NMR spectrum type | 1 |
| feature gap: no multi-line ΔH/TΔS-vs-temperature graph type | 1 |
| feature gap: no multi-curve pH-vs-time graph type with key | 1 |
| feature gap: no two-curve continuous UV spectrum graph with legend type | 1 |
| feature gap: no piecewise-linear continuous graph type; scatter plot renders points only | 1 |
| feature gap: polymer continuation bonds at truncated chain ends not supported | 1 |
| feature gap: no four-curve species-fraction-vs-pH graph type with legend | 1 |
| feature gap: reaction arrow and empty product box not supported by structure editor; custom replica of the full H layout would exceed 8 primitives | 1 |
| feature gap: two-step pAg curve with two equivalence jumps at about 25 and 50 mL; titration type draws a single equivalence curve | 1 |
| feature gap: KEY legend (solid forward / dashed reverse) and symbolic t axis tick unsupported; also two discontinuous rate curves | 1 |
| feature gap: three named structures in stacked panels (butan-2-one, butanal, 2-methylpropanal); structure editor draws one structure with no per-panel names | 1 |
| feature gap: three-curve A2/B2/AB2 amount graph with KEY legend and change at 8 min; equilibrium-graph presets do not include this stoichiometry or species labels | 1 |
| feature gap: two-step (diprotic) titration curve with rises near 20 and 40 mL; titration type draws a single equivalence curve | 1 |
| feature gap: reduction arrow and label between two skeletal structures unsupported | 1 |
| feature gap: table of three structures with molar-mass row and blank answer row unsupported | 1 |
| feature gap: reaction arrow between two full-display structures unsupported | 1 |
| feature gap: bracketed carboxylate with terminal O-; structure editor implicit-H logic would add an H to the terminal oxygen and has no charge/bracket support | 1 |
| feature gap: symbolic time-axis labels t0, t1, t2 unsupported (numeric ticks only); curve ends at t1 tick | 1 |
| feature gap: mathematics_bar_graph cannot render an unnumbered Low-High axis with gridlines (numeric ticks would add 0-6 labels absent from the source, and suppressing ticks also removes the gridlines); bar values have no labelled numeric scale | 1 |
| feature gap: icons, title/subtitles and long region labels not supported by venn type | 1 |
| feature gap: two-way table does not wrap long text cells (single-line truncated) | 1 |
| feature gap: irregular multi-station seismogram waveforms | 1 |
| feature gap: floating range bars above zero on an unnumbered time axis | 1 |
| feature gap: dual-axis dense time series with guideline | 1 |
| feature gap: partial/clipped shaded circular arcs | 1 |
| feature gap: joined annual line series with separate trend and dashed missing segment | 1 |
| feature gap: five measuring cylinders in one experiment (single-cylinder type) | 1 |
| feature gap: dual qualitative Low-High axes (reef health left, resilience right) | 1 |
| feature gap: curve joining scatter data points | 1 |
| feature gap: discontinuous curve ending in a vertical drop arrow on unnumbered qualitative axes | 1 |
| feature gap: hysteresis loop with dashed directional arrows on unnumbered qualitative axes | 1 |
| feature gap: business_cycle cannot mark arbitrary labelled points X and Y on the falling limb with an X-to-Y arrow; it labels peaks/troughs/phases only, always draws a dashed trend line (absent in original), and draws repeating cycles rather than one peak flattening out | 1 |
| feature gap: economics_ad_as numbers the original curve AD1 and the shifted curve AD2, so it cannot render the original's plain AD shifting left to a curve labelled AD1 | 1 |
| feature gap: no type renders a labelled solid fixed-exchange-rate horizontal line at 0.50; economics_supply_demand control lines are dashed, unlabelled and full-width, and y-axis ticks 0.50/0.75/1.00 with an unnumbered quantity axis are not jointly supported | 1 |
| feature gap: no type renders a labelled solid world-price horizontal line at $5; economics_supply_demand control lines are dashed and unlabelled ('World price' text at the line end cannot be shown) | 1 |
| feature gap: no type renders the labelled solid World line at P4 together with long labels 'S (domestic)' / 'S (including quota)' and a point marked X at their intersection; supply-shift numbering (S1/S2) and dashed tax curves do not match | 1 |
| feature gap: no type renders the labelled solid World line at $20 plus dotted guides at $10/$30/$40 and at quantities 100-700; supply_demand guides are drawn only at the single equilibrium point | 1 |
| feature gap: no type renders dotted guides/labels at the non-equilibrium intersections P3/Q1 (and the P0 line at Q2); the tax analogue in economics_supply_demand marks only equilibrium and taxed-equilibrium points, and draws the shifted (social cost) curve dashed | 1 |
| feature gap: two side-by-side before/after rectification V-t panels in one figure | 1 |
| feature gap: logic-gate symbols (NOR bubble gate and AND gate) driven by labelled switches wired to a lamp | 1 |
| feature gap: paired plan and elevation views of a stayed pole in one figure | 1 |
| feature gap: uniformly distributed load over the whole beam span, with 2 m/5 m/1 m segment dimensions and labelled reactions | 1 |
| feature gap: radio circuit components: tapped inductor coil, variable capacitor, diode A and shunt capacitor B driving a speaker | 1 |
| feature gap: curved aerofoil outline with a 10-degree resultant-force arc (no curve/arc support in custom) | 1 |
| feature gap: body-centred cubic unit cell: wireframe cube with atoms at eight corners and one at the centre | 1 |
| feature gap: inclined force F on a simply supported beam between named pin support L and roller support R | 1 |
| feature gap: paired plan/elevation orthographic views of points A-D with a third-angle projection symbol | 1 |
| feature gap: logic-gate symbols NAND, NOR and AND fed by digital inputs A and B | 1 |
| feature gap: belt-drive layout: tangent belt runs around three pulleys X/Y/Z, centre marks, radius leaders and a rotation arrow | 1 |
| feature gap: bar side elevation with vertical diameter dimension line, rotated tolerance label and hatched broken end | 1 |
| feature gap: curved aerofoil outline with lift and airflow arrows and Pressure 1/Pressure 2 labels | 1 |
| feature gap: compound two-bar lever linkage joined by a vertical link, with 100/200 dimension spans | 1 |
| feature gap: cyclist pictogram at the top of the incline and point labels A/B (inclined-plane objects are block/ball/cart only) | 1 |
| feature gap: hollow pillar elevation with a 3 kN downward force arrow on top and a reaction arrow at the base | 1 |
| feature gap: hatched annulus cross-section with double-headed diameter dimension lines for 32 and 28 mm | 1 |
| feature gap: three-sheave block and tackle (six rope parts, beyond the tackle strand limit) with a labelled free-end effort E | 1 |
| feature gap: mixed topology with no source: two 100 ohm resistors in parallel, in series with a third 100 ohm resistor | 1 |
| feature gap: isometric transition piece with labelled faces X, Y, W and Z | 1 |
| feature gap: four voltage-time graph panels (Graphs 1-4) in one figure | 1 |
| feature gap: two side-by-side bracket states with force F acting at W in one and at X in the other | 1 |
| feature gap: resultant reaction R into the plane plus applied force P angled away from the plane surface | 1 |
| feature gap: numbered logic gates 1, 2 and 3 between labelled input and output boxes | 1 |
| feature gap: dimensioned three-lobed fidget-spinner top view with R16/R28 arcs, 60-degree force Q and 20 N resistance | 1 |
| feature gap: bolt side elevation with hex head and 50/36/7 dimension lines | 1 |
| feature gap: parallel dashed offset outline around a solid outline with a curved end (custom polygons cannot be dashed) | 1 |
| feature gap: venturi tube outline with two pressure-gauge symbols P1 and P2 teed into the lower wall | 1 |
| feature gap: shock absorber damper body with eye ends, dashed extended position, force F and 90 mm/120 mm length dimensions | 1 |
| feature gap: paired tensile specimens before and during load, with CSA values and axial force arrows | 1 |
| feature gap: laminated timber beam with lamination lines on its faces and 2100/250/90 external dimension lines | 1 |
| feature gap: lattice tower truss with two repeater transmitters mounted on its members | 1 |
| feature gap: lamp hung on two cables between posts 5 m apart, at 70 degrees and 50 degrees to the posts | 1 |
| feature gap: applied force P acting at angle phi to the plane surface, with the phi arc marked | 1 |
| feature gap: logic-gate symbols AND, OR and NOR with inputs A, B, C, D and output Z | 1 |
| feature gap: hatched riveted-joint section through two plates with formed rivet heads top and bottom | 1 |
| feature gap: Warren truss with roller support A, pin support B, labelled member C and applied loads | 1 |
| feature gap: pin-jointed three-member section with break lines and a rotated Member 3 label | 1 |
| feature gap: gear pair with toothed profiles: Gear 1 driving 80 teeth meshing with Gear 2 driven 25 teeth | 1 |
| feature gap: transistor and LED symbols with Input A/B terminals (circuit loads are resistor/bulb only) | 1 |
| feature gap: 2 ohm plus 1 ohm series branch in parallel with 3 ohm, in series with ammeter (mixed topology) | 1 |
| feature gap: inclined force F on a pin-and-roller simply supported beam marked TO SCALE (torque loads are vertical only) | 1 |
| feature gap: diode symbol in series circuit (circuit loads are resistor/bulb only) | 1 |
| feature gap: toothed profiles of the 15/45/15/60-tooth compound gear train | 1 |
| feature gap: paired top and front orthographic views of the link plate and pins | 1 |
| feature gap: four-sheave vertical block-and-tackle with labelled effort E and load L (tackle renderer is horizontal with no effort label) | 1 |
| feature gap: top view plus two side orthographic views of the watch casing at SCALE 1:1 | 1 |
| feature gap: AS 1100 line-type table with numbered headings and continuous/dashed/chain/break lines | 1 |
| feature gap: shaded pin and plates with d and t dimension lines and block force arrows (faithful custom exceeds 8 primitives) | 1 |
| feature gap: near-vertical lever with 1100/100/75 dimensions to ground level, pivot below ground and horizontal 250 N effort (lever renderer is horizontal) | 1 |
| feature gap: three sectioned hole features with hatching and centrelines (countersunk, spotfaced, counterbored) | 1 |
| feature gap: pin and roller supports plus downward Force at C (network diagram has no support symbols or external load arrow) | 1 |
| feature gap: paired top and front orthographic views with corner line 1-a | 1 |
| feature gap: tall end-post frame with R_L/R_R labels, segmented 2 m/2 m/1 m dimension line and hanging child/adult silhouettes | 1 |
| feature gap: AND/AND/NAND logic-gate symbols fed by three labelled input switches driving a warning light | 1 |
| feature gap: 60-degree angle arc at the ladder foot and brick-course wall (custom primitives have no arc) | 1 |
| feature gap: pin/roller support reactions with magnitudes and angles, tonne loads, car pictogram and completion table | 1 |
| feature gap: partial left view plus SECTION A-A orthographic drawings to be completed | 1 |
| feature gap: hatched shear-force diagram with SF, 0, + and - axis labels and vertical support-boundary lines | 1 |
| feature gap: tapered tube with two pressure-gauge dials A and B and low/high-velocity flow arrows | 1 |
| feature gap: top, front and side orthographic views of the router in one figure | 1 |
| feature gap: 10 ohm resistor in the main series line with 20 ohm and 25 ohm in parallel (mixed topology) | 1 |
| feature gap: pin/roller supports, 200 N load at B and angled 150 N load at D with member annotation on AB | 1 |
| feature gap: aircraft pictogram with large arcs a, b and c and offset double arrow d between flight-path and chord dashed lines | 1 |
| feature gap: three stacked data/carrier/modulated waveform strips with shaded segments (waves renderer draws a single wave) | 1 |
| feature gap: torque renderer does not render load label A (tiny double-headed arrow); roller support circles also lost | 1 |
| feature gap: fan-shaped top view with triangular front and side views and end-view projection symbol | 1 |
| feature gap: no UI form type; custom (max 8 primitives) cannot encode textboxes, radio buttons, calendar icon and annotations | 1 |
| feature gap: no DFD type; network diagram has uniform point vertices and straight weighted edges, not process/entity/store shapes with curved labelled flows | 1 |
| feature gap: dual-axis climate chart combining a temperature line with rainfall columns | 1 |
| feature gap: logarithmic y-axis joined-line graph (scatter plots are linear with no join) | 1 |
| feature gap: radar/spider chart with two polygons | 1 |
| feature gap: layered cross-section profile with ice/land/ocean fills | 1 |
| feature gap: four smooth cross-section profiles in separate panels | 1 |
| feature gap: transect strip with stippled/hatched patterned segments and pattern key | 1 |
| feature gap: six-row annotated stacked bars (bn sub-labels, callout, source note); renderer squashes bottom rows | 1 |
| feature gap: categorical-axis curve changing from solid to dashed with an arrowhead | 1 |
| feature gap: irregular freeform ecosystem patch shapes in two panels | 1 |
| feature gap: radius-scaled proportional wedge chart with inset world map | 1 |
| feature gap: disjoint smooth elevation profile with a missing B-C segment | 1 |
| feature gap: dual-axis climate chart with precipitation columns and two temperature lines | 1 |
| feature gap: boxed node labels for a directed food web (network vertices are dots with names truncated to 12 characters) | 1 |
| feature gap: ternary plot with population-scaled symbols | 1 |
| feature gap: population pyramid with back-to-back male/female age bars | 1 |
| feature gap: square-area cartogram with a choropleth potential colour scale | 1 |
| feature gap: dual-axis climate chart with highest/lowest-on-record bands | 1 |
| feature gap: meteogram combining wind barbs, daylight shading and dual temp/rain scales | 1 |
| feature gap: custom has no curved outlines for the two cup bodies and handles and cannot faithfully render the shaded liquid layers within 8 primitives | 1 |
| feature gap: custom has no ellipses or curves for the glass foot and tumbler base rim and cannot render the shaded glass artwork | 1 |
| feature gap: transformer coil loops are overlapping ellipses (custom has no ellipse/curve primitive and the loops would exceed 8 primitives) | 1 |
| feature gap: logic-gate symbols (NOT triangle with output bubble and semicircular AND gate) driven by labelled switches A and B wired to lamp Z (no gate/arc primitives, over 8 custom primitives) | 1 |
| feature gap: isometric stepped block with an elliptical hole in its top face and a bottom notch (no ellipse primitive, over 8 face/edge primitives) | 1 |
| feature gap: four orthographic option panels with hidden dashed lines, circles and centre lines in one figure (over 8 primitives) | 1 |
| feature gap: three pulley views in one figure (top view circles with centre lines, side groove section and isometric elliptical 3D view) | 1 |
| feature gap: boxed-eave section with crossed batten blocks, brick pier hatching and Member X leader over 8 primitives (hatching unsupported) | 1 |
| feature gap: stippled concrete footing section with a thick dashed outline and leader A (stipple pattern and thick dashed line unsupported) | 1 |
| feature gap: paired front and side orthographic views with dimensions (diameter 25, square 10, 33 CRS, 50, 45, 30, 25) and centre lines in one figure | 1 |
| feature gap: two-part perspective construction (diamond plan, Eye level/CV/Picture plane line, vertical to Ground line with SP, and step front elevation) in one figure | 1 |
| feature gap: exploded isometric timber rails with elliptical dowel holes and cylindrical dowels (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: isometric open hinge with elliptical screw holes and a cylindrical pin barrel (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: long diagonal rod with loop handle and blade plus two magnified circular details C and H with cross-hatched bands (over 8 primitives) | 1 |
| feature gap: transistor symbol in a circle (base bar, collector and emitter leads with arrowhead, and B/C/E labels total 10 custom primitives, over the 8-primitive limit) | 1 |
| feature gap: four stacked waveform panels A-D each with its own axis, zero label and dashed peak lines (single-wave renderers only, over 8 primitives) | 1 |
| feature gap: mixed topology with no source: 10 ohm series resistor feeding a 10/20 ohm parallel pair from a 6 V battery through ammeter A (physics_circuit_diagram is series-only or all-parallel) | 1 |
| feature gap: paired top and side orthographic views (rectangles divided into three strips) with a Front view label in one figure (over 8 primitives) | 1 |
| feature gap: dimensioned isometric flange plate and boss with elliptical holes and diameter 30/20/5, 50, 12 and 3 mm fillet annotations (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: isometric hollow T-pipe with concentric elliptical pipe ends and a Light source leader arrow (no ellipse/curve primitive, over 8 primitives) | 1 |
| feature gap: conical cutter with a curved rotation arrow (no curve/arc support in custom) above a sectioned workpiece with a flared conical hole | 1 |
| feature gap: hatched L-shaped button section with threaded screw and Table top/Rail labels (hatching unsupported, over 8 primitives) | 1 |
| feature gap: dense fuse and relay box diagram with dozens of numbered relays and fuses with printed ampere values (over 8 primitives) | 1 |
| feature gap: four tyre-tread panels with curved tread outlines and wavy groove curves (no curve support, over 8 groove primitives) | 1 |
| feature gap: side view of a striped oval component on a printed circuit board with bent lead, solder blobs and four leader labels (no oval primitive, over 8 primitives) | 1 |
| feature gap: paired plan view (centre lines and stepped cutting plane A-A through two holes) and hatched section view in one figure (hatching unsupported) | 1 |
| feature gap: isometric stepped block with dashed hidden lines, elliptical holes, NOT TO SCALE text and a Front view arrow (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: four orthographic option panels with dashed hidden lines, centre lines and a circle in one figure (over 8 primitives) | 1 |
| feature gap: dual-edge scale rule (1:5 millimetre scale on top, 1:50 metre scale below) with dozens of graduations and scale numbers (length-reading renderers draw a single ruler with a measured object) | 1 |
| feature gap: dimensioned flat plan plate (hexagonal hole, long slot, small hole and side V-notches) with 100, X and 20 dimension lines (over 8 primitives) | 1 |
| feature gap: paired side and plan orthographic views of a crank-arm plate with diameter 70, R24, R20, R12, 100, 40, 28 and 20 dimensions and centre lines in one figure | 1 |
| feature gap: exploded isometric shaft, bush and housing with diameter 16/20/10 dimensions, centre distances and section line A-A (ellipses, over 8 primitives) | 1 |
| feature gap: hammering process diagram with a wavy uneven sheet edge (no curve support in custom) between hammer and ball stake | 1 |
| feature gap: three petal outlines numbered 1-3 distinguished by grey fills and outline weights (no petal-curve or grey-fill support in custom) | 1 |
| feature gap: mixed topology with no source: 20 K and 10 K parallel pair in series with 15 K and 980 resistors, a lamp and an open switch (physics_circuit_diagram is series-only or all-parallel) | 1 |
| feature gap: isometric stepped and notched block needs 9 or more face/edge custom primitives (over the 8-primitive limit) | 1 |
| feature gap: four orthographic option panels with internal divisions and dashed lines in one figure (over 8 primitives) | 1 |
| feature gap: joined wall/door elevation — custom primitives render disjointed, joins/proportions wrong | 1 |
| feature gap: wall and footing section with hatched wall leaves, stippled footing and slab, and Ground level/Slab labels (hatch and stipple patterns unsupported) | 1 |
| feature gap: house floor plan with room fixtures, wall breaks and 5500/1820/1730/1630/2530/2740 mm dimensions (over 8 primitives) | 1 |
| feature gap: dimensioned isometric L-shaped block with circular boss and holes shown as ellipses and 110/50/56, diameter 36/16 annotations (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: micrometer barrel close-up with 0-5 mm sleeve graduations and thimble 30 datum line (length-reading strip and whole-instrument renderers show boxed scales with 0/5-style labels, not this cylindrical barrel) | 1 |
| feature gap: dimensioned isometric open steel box and lid (500/300/250 with 20 and 15 folded-seam dimensions) over 8 primitives | 1 |
| feature gap: isometric U-channel mitre box with angled and vertical saw slots in both walls (9 or more face/slot primitives) | 1 |
| feature gap: four rectangular panels filled with tooth, crosshatch, curved-line and diagonal-line surface patterns (pattern fills unsupported, over 8 primitives) | 1 |
| feature gap: four circuit panels A-D with different series/parallel resistor topologies in one figure (single-circuit renderer only) | 1 |
| feature gap: four isolated resistor-symbol options in one figure (single-circuit renderer only; custom would need 4 rectangles, 8 leads, 3 arrows/lines and 4 labels, over 8 primitives) | 1 |
| feature gap: NAND and OR logic-gate outlines with curved wires, 1/0 input boxes, shaded lamp and X junction (no gate or arc primitives, over 8 custom primitives) | 1 |
| feature gap: four option sheets each containing three orthographic views of the stepped block (over 8 custom primitives in one figure) | 1 |
| feature gap: four cube option drawings A-D in one figure (12 face polygons plus 4 labels, over 8 custom primitives) | 1 |
| feature gap: hex bolt head defined by curved chamfer arcs and cropped at the head top/bottom (no curve primitive in custom) | 1 |
| feature gap: dimensioned bent pipe with curved bend, dashed hidden bore, flange and dimensions 150, 120, 50, 44 and 2 holes diameter 12 (no curve primitive, over 8 primitives) | 1 |
| feature gap: four option pairs each with concentric end-view circles, centre lines and a trapezoidal side view in one figure (over 8 custom primitives) | 1 |
| feature gap: two separate solids (gradient-shaded sphere and cuboid) side by side in one figure, cuboid cropped at the bottom (single-solid renderers; separate unmounted solids unsupported) | 1 |
| feature gap: four option solids combining sphere and cuboid with curved spherical faces and cut-outs in one figure (over 8 custom primitives) | 1 |
| feature gap: three orthographic views labelled A-I with SCALE 1:1 text, viewing arrow and right side view cropped at the right edge (over 8 primitives in one figure) | 1 |
| feature gap: dimensioned isometric machine part with elliptical boss and bore, keyway, semicircular cut-out, section arrows A-A and dimensions 32, 22, R14, 37, 28 and 4 (no ellipse primitive, over 8 primitives) | 1 |
| feature gap: semicircular bump from (4,3) to (8,3) cannot be drawn as an implicit-circle equation row in coordinate_grid; dashed guide lines also unsupported | 1 |
| feature gap: semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle and has no external 16 cm dimension line | 1 |
| feature gap: shaded normal region bounded by symbolic z; normal_curve regions require a numeric bound | 1 |
| feature gap: finite shaded region bounded by a line, an unlabelled hyperbola-like curve, the x-axis and x=4; coordinate_grid cannot shade a region between two curves cut by a vertical line | 1 |
| feature gap: two side-by-side panels in one image; single coordinate-grid renderer cannot render two panels and neither curve equation is labelled | 1 |
| feature gap: drawn arch matches neither printed equation (line y=2x+3 or parabola y=x^2); arch equation is unlabelled | 1 |
| feature gap: implicit circle x^2+y^2=2 with triangle legs on the y-axis and top edge to (1,1); coordinate_grid cannot plot the implicit circle and unit_circle triangle foot is on the x-axis | 1 |
| feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the circular segment radius/angle are absent from the image (only in alt_text/stem) | 1 |
| feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the mountain/bearing points and values are absent from the image (only in alt_text/stem) | 1 |
| feature gap: symbolic parabola x^2=4ay with point P(2ap,ap^2), tangent meeting axes at R and T, and rectangle point Q - coordinate_grid cannot use symbolic a/p or label symbolic coordinate points | 1 |
| feature gap: golf projectile from a tee to a hole on a raised green with flag and 50 m elevation - physics_projectile_motion has no tee, green, flag or raised landing surface | 1 |
| feature gap: inverted conical vessel (apex down) with shaded water surface at depth h - mathematics_cone is apex-up only and cannot draw the internal water ellipse or the external 30 cm / h cm dimension lines | 1 |
| feature gap: triangular-prism roof - mathematics_prism cannot draw the face diagonal FC across the rectangular face (the B vertex label is also cropped at the bottom edge) | 1 |
| feature gap: mathematics_triangle_centers (orthocenter) draws the three altitudes and feet P, Q, R meeting at T, but cannot draw the dashed segment PQ joining the feet, and cannot dash only the AR altitude | 1 |
| feature gap: spiral of successive right-angled triangles with dashed hypotenuses, right-angle marks and labels 12 cm, 9 cm, x - no spiral type exists and custom would exceed 8 primitives | 1 |
| feature gap: symbolic parabola x^2=4ay with focal chord PQ through S(0,a), midpoint M and directrix point N - symbolic a/p/q coordinates and labels are unsupported | 1 |
| feature gap: hemispherical bowl with stippled water surface at depth x cm - mathematics_sphere (hemisphere/bowl) cannot draw the water level, shading or the x dimension | 1 |
| feature gap: two cones (iceberg at t=0, height 40 m radius 30 m, and inner dashed cone at time t with height h and radius r) with callout labels - mathematics_cone draws a single cone only | 1 |
| feature gap: projectile with mid-trajectory point P, velocity components 40 m/s horizontal and 30 m/s vertical at P, and 250 m drop to A - physics_projectile_motion cannot label components at an intermediate point or the drop dimension, and OA is unlabelled | 1 |
| feature gap: triangular-prism water trough (right-isosceles cross-section, 150 cm long) with bold internal water-surface parallelogram at depth h - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| feature gap: triangular-prism water trough with bold internal water-surface parallelogram at depth h cm - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| feature gap: right-angled triangle OPB with point A on OB joined to P, angle APB labelled θ and OP labelled x (OA=3 m, AB=1 m in cropped text) - no type draws a chord from a point on a side to the opposite vertex except altitudes/medians/bisectors in triangle_centers; custom would exceed 8 primitives including the right-angle mark | 1 |
| feature gap: two intersecting circles (large and small) with common chord ZY and points B, X - mathematics_circle draws a single circle only (X and bottom point labels are also cropped) | 1 |
| feature gap: projectile landing at T on an inclined road, with road angle α to the horizontal, θ between velocity V and the road, distance r along the road and a dashed vertical to the horizontal axis - physics_projectile_motion lands on flat ground or a cliff, with no inclined road | 1 |
| feature gap: two intersecting circles C1 and C2 meeting at P and Q, with tangent TP at P - mathematics_circle draws a single circle only | 1 |
| feature gap: shaded region bounded by y=e^(2x), the y-axis, dashed y=e^2 and dashed x=1 - coordinate_grid cannot shade a region bounded by a curve plus several lines and cannot label the e^2 tick | 1 |
| feature gap: lighthouse combined plan/elevation with east and north direction arrows, angles θ and φ, height h and distance d - no type fits; custom would exceed 8 primitives with angle arcs | 1 |
| feature gap: two intersecting/touching circles with points P, R, T - mathematics_circle draws a single circle only (left and bottom labels are also cropped) | 1 |
| feature gap: Phase-4 visual — renderer adds spurious point E and segments not in source (tangent diagram) | 1 |
| feature gap: sand-bunker profile 8 m wide and 1 m deep with ball at the bottom centre, velocity arrow 12 m/s at angle α and edge point A - no bunker/profile type and the profile equation is not printed | 1 |
| feature gap: shaded area under y=2 sin^-1 x from 0 to 1/2 bounded by the axes and dashed x=1/2 - coordinate_grid cannot shade a region bounded by a curve plus axes/dashed line (multi-condition inequalities with a curve are unsupported) | 1 |
| feature gap: symbolic parabola x^2=4ay with S(0,a), chord PQ, tangent at Q meeting vertical through P at R - symbolic a/p/q coordinates unsupported (P and R labels also cropped) | 1 |
| feature gap: symbolic parabola x^2=4ay with S(0,a), chord PQ through the focus, tangent at Q meeting the vertical through P at R - symbolic a/p/q coordinates and point labels such as P(2ap,ap^2) are unsupported | 1 |
| feature gap: tree across a creek combining plan and elevation (BT=h vertical, AB perpendicular to AC, bank lines, water wiggle marks, 43° and 11° elevation arcs, AC=100 m) - no type fits; custom would exceed 8 primitives | 1 |
| feature gap: projectile from O at 20 m/s at symbolic angle α hitting a vertical wall 20 m away at height h - physics_projectile_motion has no wall or h/20 m dimensions and α is symbolic | 1 |
| feature gap: projectile arc with a 10 m vertical marker at an unlabelled distance along the range (range labelled 100 m, velocity V at angle α) - physics_projectile_motion cannot place a mid-trajectory height marker, and V is symbolic | 1 |
| feature gap: shaded region bounded by y=ln((x-sqrt(x^2-4))/2), the x-axis and vertical line x=e+1/e - coordinate_grid cannot shade a curve-plus-lines region and cannot label the e+1/e tick | 1 |
| feature gap: two tangent circles touching at A with common tangent ST - mathematics_circle draws a single circle only | 1 |
| feature gap: symbolic parabola x^2=4ay with tangents at P and Q meeting at T and focus S(0,a) - symbolic a/p/q coordinates such as P(2ap,ap^2) and Q(2aq,aq^2) are unsupported | 1 |
| feature gap: graph with symbolic x-tick labels -a, 0, a (no numeric value for a printed) and no equation - coordinate_grid tick labels and equations are numeric | 1 |
| feature gap: two intersecting circles with common chord AB and points on both circles - mathematics_circle draws a single circle only (several point labels cropped) | 1 |
| feature gap: 3D paraboloid y=(1/4)x^2 shown as a surface of revolution with rim ellipse and inner ellipse at height h - coordinate_grid cannot draw the 3D ellipses and rim dimensions are unlabelled | 1 |
| feature gap: spatial bearing/elevation diagram with dashed QP (no 3D point type; custom would exceed 8 primitives) | 1 |
| feature gap: two projectile trajectories from different origins with velocities u and v (projectile type draws one trajectory) | 1 |
| feature gap: two intersecting circles (circle type draws a single circle) | 1 |
| feature gap: inverse-trig-shaped curve from (-2,pi/2) to (0,-pi/2) on a pi-scaled y-axis, no equation printed | 1 |
| feature gap: shaded sand bunker cross-section with 8 m and 1 m dimension lines and a 12 m/s velocity arrow at P | 1 |
| feature gap: symbolic parabola points P(2ap,ap^2) and Q(2aq,aq^2) with tangents and normals (numeric grid cannot encode symbolic a,p,q) | 1 |
| feature gap: arcsin-shaped curve from (-3,pi/2) to (3,-pi/2) with dotted axis projections, no equation printed | 1 |
| feature gap: two touching circles of different sizes with common tangents (circle type draws a single circle) | 1 |
| feature gap: symbolic parabola x^2=4ay with unspecified points P, Q, R and midpoint M (numeric grid would invent a and coordinates) | 1 |
| feature gap: spatial diagram of horizontal triangle ABC with vertical pole AD and two right angles at A (no 3D point type; custom exceeds 8 primitives) | 1 |
| feature gap: two non-parallel lines joined by three dashed vector arrows (parallel-lines type needs parallel lines and a transversal; custom exceeds 8 primitives) | 1 |
| feature gap: angle alpha at B spans intermediate chord BA (circle renderer labels only adjacent-ray angles); dot angle-marks at A are also unsupported | 1 |
| feature gap: symbolic parabola point P(2ap,ap^2) with focus S and a tangent-parallel line k (symbolic coordinates a,p) | 1 |
| feature gap: tan-shaped curve with pi/2 asymptotes and pi/2 tick labels, no equation printed | 1 |
| feature gap: inverted frustum glass shown in two views, height 10 cm with 3 cm and 4 cm widths (no frustum type) | 1 |
| feature gap: four-panel MCQ number-line options A-D (number-line type draws one line) | 1 |
| feature gap: four-panel MCQ graph options A-D (coordinate grid draws one panel) | 1 |
| feature gap: four-panel MCQ vector-triangle options A-D (no multi-panel vector type) | 1 |
| feature gap: four-panel MCQ slope-field options A-D (no slope-field type) | 1 |
| feature gap: shaded region R between y=sinx and y=cos(2x) with a rotation arrow about the x-axis (between-curve shading unsupported) | 1 |
| feature gap: unlabelled branches of y=g(x) through (-1,0) and (1,0), no equation printed | 1 |
| feature gap: three-branch curve with cusp at (1/2,0) and asymptotes x=-1 and y=2, no equation printed | 1 |
| feature gap: shaded region between y=sinx and y=cosx on a pi-scaled x-axis (between-curve shading unsupported) | 1 |
| feature gap: small shaded region between unlabelled curve y=f(x) and a straight line at the origin, no equations printed | 1 |
| feature gap: hatched lens between two unlabelled curves f and c meeting at A and B on a grid, no equations printed | 1 |
| feature gap: unlabelled curve y=f(x) with dashed horizontal asymptotes, no equation printed | 1 |
| feature gap: paraboloid OMN inside its circumscribing cylinder on axes, with symbolic h and b (no solid-of-revolution type) | 1 |
| feature gap: ladder/incline diagram with internal segment MC to point M on incline LD, lengths 7, x and y (triangle types draw only the outer triangle or altitudes) | 1 |
| feature gap: shaded three-dimensional bowl with elliptical rim, dashed inner curve and 2 m height (no bowl type) | 1 |
| feature gap: shaded diamond between straight lines through (0,2) and an unlabelled curve through (-2,0), (0,-1) and (2,0), no equations printed | 1 |
| feature gap: trapezoid with diagonals AC and BD marked equal by ticks (trapezoid type has no diagonal tick marks) | 1 |
| feature gap: shaded region under an unlabelled curve from (-3,top) to (3,0) beside the y-axis, no equation printed | 1 |
| feature gap: odd-function graph on a squared grid with vertical asymptotes x=-2 and x=2 and points (4,1), (1,-1), no equation printed | 1 |
| feature gap: triangle with internal segment B-D and ratio points X on AB and Y on AC (triangle types draw only the outer triangle or altitudes) | 1 |
| feature gap: unlabelled multi-branch graph y=f(x) with dashed asymptotes, no equation printed | 1 |
| feature gap: unlabelled multi-branch graph y=g(x) with dashed asymptotes, no equation printed | 1 |
| feature gap: unlabelled graph y=f(x)+g(x) with no equation or labelled intercepts | 1 |
| feature gap: five vectors from a common origin labelled u and i+j combinations (vector diagram chains vectors tip-to-tail, at most 3) | 1 |
| feature gap: unlabelled polynomial graph y=P(x) touching the axis at x=-1 and x=2, no equation or degree printed | 1 |
| feature gap: unlabelled curve with vertical tangent at (0,3pi/2) and x-intercept -1 on a pi-scaled y-axis, no equation printed | 1 |
| feature gap: five-panel graph set (main y=f(x)/y=g(x) axes plus MCQ options A-D) - coordinate_grid draws one panel | 1 |
| feature gap: basketball player silhouette shooting to a hoop/backboard with 1.75 m, 3 m and 4.5 m dimensions - physics_projectile_motion has no player or hoop | 1 |
| feature gap: shaded finite region between y=(x-2)/sqrt(x^2+4), the y-axis and x-axis from 0 to 2 - coordinate_grid cannot shade a bounded curve-plus-axes region | 1 |
| feature gap: complex figure O-P-A-Q-B-R-C-S with tick marks, internal segments PQ and SR and vector labels u, v, w - no type fits and custom would exceed 8 primitives | 1 |
| feature gap: projectile landing at T on a shaded 10-degree inclined hill with 25-degree velocity V - physics_projectile_motion lands on flat ground or a cliff only | 1 |
| feature gap: cone inscribed in its circumscribing sphere with elliptical base, radii r and R, slant l and height dimension 2 - mathematics_cone and mathematics_sphere each draw a single solid only | 1 |
| feature gap: slope/direction field with marked point (-2,1) (no such type) | 1 |
| feature gap: graphs y=f(x) and y=g(x) with symbolic x positions a, b, c and dashed verticals at a and c - no equations or numeric axis scale are printed | 1 |
| feature gap: shaded region R under an unlabelled curve on a grid with a rotation arrow about the y-axis - bounded shading and rotation arrow are unsupported and no equation is printed | 1 |
| feature gap: hemispherical bowl with stippled water surface, rim radius R, water depth h and Hole label - mathematics_sphere cannot draw the internal water level or h dimension | 1 |
| feature gap: two projectile trajectories, Particle B horizontal with velocity u from height H and Particle A with velocity v at angle theta - physics_projectile_motion draws one trajectory | 1 |
| feature gap: two touching circles of radii R and r with centres J and I touching at O, points Q and P and angles 2t and t - mathematics_circle draws a single circle only | 1 |
| feature gap: vector triangle with point A on CB and internal segment OA labelled a alongside OB=b and OC=ka-2b - triangle types cannot draw an arbitrary cevian to a point on a side, and custom would exceed 8 primitives with all labels | 1 |
| feature gap: dotted projectile over a pool of water under a Ceiling, launched with velocity u at symbolic angle alpha - physics_projectile_motion has no ceiling or pool | 1 |
| feature gap: four-panel MCQ graph options (a)-(d) - coordinate_grid draws one panel only | 1 |
| feature gap: shaded slice of the semicircle y=sqrt(r^2-x^2) between x=r-w and x=r with symbolic r and w - coordinate_grid cannot encode symbolic r/w or shade the bounded slice | 1 |
| feature gap: stippled regions between unlabelled curves y=f(x) and y=g(x), with dashed projections at x=-3 and x=-1 and vertical lines at x=-4 and x=4 - between-curve shading is unsupported and no equations or y-scale are printed | 1 |
| feature gap: shaded region R between y=x and y=sin(x) from 0 to pi/2 with a dashed vertical at pi/2 - coordinate_grid cannot shade a finite between-curve region | 1 |
| feature gap: slope/direction field for dP/dt on P-t axes with points S, T and (0,2000) (no such type) | 1 |
| feature gap: five arrows from a common origin (r1, r2, u, v solid and dashed v1, v2 connectors) - mathematics_vector_diagram chains at most three vectors tip-to-tail and custom would exceed 8 primitives with all labels | 1 |
| feature gap: shaded region under an unlabelled curve bounded by the axes and x=1 - bounded shading is unsupported and no equation is printed | 1 |
| feature gap: triangle ABC with internal segment AD, point M on AD and point X on AC - triangle types draw only the outer triangle or altitudes/medians to side midpoints | 1 |
| feature gap: four-panel MCQ parabola options A-D - coordinate_grid draws one panel only | 1 |
| feature gap: coloured slope/direction field on -10 to 10 axes (no such type) | 1 |
| feature gap: four-panel MCQ graph options A-D - coordinate_grid draws one panel only | 1 |
| feature gap: shaded regions A above the x-axis and B below it under an unlabelled curve from (0,3) through (2,0) to (3,-1) - finite shading is unsupported and no equation is printed | 1 |
| feature gap: two horizontal projectiles, U m/s from A and V m/s from B, landing at the same point on the x-axis - physics_projectile_motion draws one trajectory | 1 |
| feature gap: slope/direction field on a -5 to 5 grid (no such type) | 1 |
| feature gap: shaded region D bounded by y=e^x+2e^-x, the axes and x=ln4, with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| feature gap: two particles: A projected from height H with velocity v at angle alpha and B from the ground at distance D with velocity u at angle beta - physics_projectile_motion draws one trajectory | 1 |
| feature gap: triangle OVU with A on OV, C and D trisecting VU, B on OU, internal segments AD and CB crossing at a right angle, and vectors u and v labelled - triangle types cannot draw these cevians and points, and custom would exceed 8 primitives | 1 |
| feature gap: quadrilateral ABCD with diagonal BD and vector arrowheads and labels 4i+kj on AD, 5i+j on BD and i-10j on DC - mathematics_trapezoid has a BD diagonal option but no vector arrowheads on sides or diagonal | 1 |
| feature gap: shaded region bounded by the axes and a curve whose label is cropped (y=ta...), with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| feature gap: point P on a descending projectile trajectory with a vertical dimension 12a/5 from the ground to P, velocity sqrt(15ag) at symbolic theta - physics_projectile_motion heightMark is only at the peak and cannot dimension a point P on the path | 1 |
| feature gap: direction field for a logistic differential equation dP/dt on P-t axes (no such type) | 1 |
| feature gap: shaded region S under y=4/(x(4-x^2)^(1/4)) bounded by x=1, x=sqrt(2) and the x-axis - coordinate_grid cannot shade this bounded region | 1 |
| feature gap: joined triangles OBC and ACD with A on OC, segments BC and AD crossing at X and side CD - no type draws two crossing triangles with an intersection point X, and custom would exceed 8 primitives | 1 |
| feature gap: bullet projectile from a shooter silhouette to a clay pigeon intercepted mid-air, 50 m/s at angle alpha, 40 metres horizontal and 30 m/s vertical dotted dimension - physics_projectile_motion has no shooter, pigeon or mid-air endpoint | 1 |
| feature gap: coloured slope/direction field (no such type) | 1 |
| feature gap: projectile inside a rectangular room of width w and height h, launched at 5 m/s at 40 degrees from 1.5 m up the left wall to the bottom-right corner - physics_projectile_motion has no room walls or symbolic w/h dimensions | 1 |
| feature gap: Phase-4 visual — arcsin curve silently not rendered by mathematics_coordinate_grid (equations dropped); axes/dots only | 1 |
| feature gap: two rotated squares sharing O (OA=2a, OC=2c, OD=2d, OF=2f, angle theta at O) with centre points W and X and dashed midpoint segments CD (midpoint Y) and AF (midpoint Z) - no type draws two squares sharing a vertex with those interior and midpoint points | 1 |
| feature gap: shaded region bounded by y=sqrt(sin 2x + sin^2 2x), the x-axis and the vertical line x=pi/6 - coordinate_grid cannot shade a region bounded by a curve plus the axes and a vertical line and cannot render the printed equation label | 1 |
| feature gap: slope/direction field on [-10,10] x [-10,10] (no slope-field type) | 1 |
| feature gap: two opposed projectile trajectories from points A and B 120 m apart (32 m/s at angle alpha from A and 24 m/s at angle beta from B) with a y-axis at A - physics_projectile_motion draws a single projectile from one origin (the B origin and beta are also cropped at the right edge) | 1 |
| feature gap: rectangular table with six chair circles (each with a centre dot) on each side labelled Left side and Right Side - mathematics_rectangle draws the table only and custom would exceed 8 primitives | 1 |
| feature gap: parallelogram OABC with extension of OC beyond C to point D on line D-C-O - mathematics_parallelogram draws a single quadrilateral OABC with no external point on the extension of a side (mid-side vector arrowheads labelled a-tilde on OA and c-tilde on OC are also not drawn) | 1 |
| feature gap: ellipse with tangent and normal at P meeting the axes at M and N (no ellipse type; implicit conic not supported by coordinate_grid) | 1 |
| feature gap: ellipse with thick horizontal slice strip between -x1 and x1 and vertical axis x=28 (no ellipse/slice type) | 1 |
| feature gap: triangle with internal cevians AX and BY, segment XY and interior intersection Z (triangle types draw only outer triangle, altitudes or centres; custom would exceed 8 primitives) | 1 |
| feature gap: curve y=ln x with unit-width rectangles under the curve, ellipsis dashes and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| feature gap: curve y=ln x with unit-width rectangles above the curve, ellipsis dashes and variable endpoint n (no rectangles-over-curve type; numeric axis range cannot end at n) | 1 |
| feature gap: hyperbola x^2/a^2-y^2/b^2=1 with circle x^2+y^2=a^2, tangent at T and perpendicular construction at M (no hyperbola/implicit-conic support) | 1 |
| feature gap: freehand sketched curve y=f(x) through the origin with turning point (1,1) and no equation or data points in the figure (coordinate_grid encodes equations/points only) | 1 |
| feature gap: implicit astroid-like curve \|x\|^(1/2)+\|y\|^(1/2)=1 with shaded vertical slice strip at P(x,y) (implicit sqrt curve and slice strip unsupported) | 1 |
| feature gap: multi-panel solid changing from circular top (radius 2 cm) to elliptical base (4 cm by 3 cm) with elliptical cross-section slice at height h (no tapered ellipse-to-circle solid or multi-panel layout) | 1 |
| feature gap: open hollow half-cylindrical trough of length l and width 2r showing interior surfaces (solid types draw closed solids; open trough interior unsupported) | 1 |
| feature gap: shaded 3D cylindrical wedge with small triangular slice ABC on the cylinder, coordinate axes, equation label and a separate 2D right-triangle inset labelled 30 degrees and y | 1 |
| feature gap: finite shaded region between y=4-x^2 and y=x^2+2x with point A, dashed axis x=-2 and curved rotation arrow (coordinate_grid cannot shade the lens between two curves or draw the rotation arrow) | 1 |
| feature gap: 3D solid transitioning from circular end radius a to square end PQRS of side 2a over length h, with shaded trapezoidal slice at height x from centre O | 1 |
| feature gap: cross-section of a ball in a square-based frustum with shaded slice strip KLM, dashed auxiliary lines, centre O, radius R, angle theta and multiple right-angle marks (composite construction unsupported by any single type) | 1 |
| feature gap: shaded region between a downward parabola and the horizontal line AB, with a curved rotation arrow about the y-axis and no equation or numeric values printed in the figure (coordinate_grid cannot shade between a curve and a line or draw the rotation arrow) | 1 |
| feature gap: freehand sketched curve y=f(x) crossing the x-axis at x=1, touching at x=3 and peaking near (1.7, 2), with no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| feature gap: first-quadrant arc of x^2+y^2=a^2 from (0, a) to (a, 0) with horizontal segment LM, L on the y-axis and M on the arc (implicit circle unsupported by coordinate_grid; arc endpoints are the symbolic values a and b) | 1 |
| feature gap: hyperbola xy=c^2 in the first and third quadrants with tangent at T meeting the y-axis at Q and the x-axis at P, a perpendicular line through T to R on y=x, and a right-angle mark at T (symbolic c; coordinate_grid needs a numeric equation) | 1 |
| feature gap: curve y=n sin(pi x/(2n)) from O to A(n, n) and B(2n, 0) with unit-width rectangles under the curve at x=1, 2, 3 and n-1 (no rectangles-under-curve type; numeric axis ranges cannot end at the symbolic n and 2n) | 1 |
| feature gap: right elliptical cone with its top cut off by a plane parallel to the elliptical base, dashed extension to the apex, an elliptical slice at height h and total height 6 (cone type draws a circular cone; no elliptical frustum or dashed apex extension) | 1 |
| feature gap: rectangular hyperbola xy=9 with chord PM meeting the asymptotes at L and M, where P=(3p, 3/p) is symbolic in p and M's label/coordinate is cropped at the left edge of the image | 1 |
| feature gap: two intersecting circles with points P, B and N and joining lines, cropped at the bottom edge so the lower arcs and labels are missing (mathematics_circle draws a single circle) | 1 |
| feature gap: implicit four-cusped curve \|x\|^(1/2)+\|y\|^(1/2)=L^(1/2) symmetric about the axes, with symbolic L and no numeric axis values (four-branch implicit sqrt curve unsupported by coordinate_grid) | 1 |
| feature gap: circle x^2+(y-2)^2=2^2 centred at C(0, 2) with bold arc PQ, thick segments AP, AB and BQ, and a generic slice line at variable height y (implicit circle and bold region construction unsupported) | 1 |
| feature gap: frustum solid with trapezoidal faces (bottom edge 10 cm, top edge 2 cm, slant side 8 cm) and depth edges of 3 cm and 7 cm (prism types offer rectangle/triangle/regular bases only; no frustum solid) | 1 |
| feature gap: finite shaded region between y=1/(x+1) and y=1/(x-5) from the y-axis to x=2, with a curved rotation arrow about the x-axis (coordinate_grid cannot shade the region between two curves or draw the rotation arrow) | 1 |
| feature gap: ellipse with semi-axes 5 (horizontal) and 4/-4 (diagonal axis) and an inscribed triangle overlapping it, vertices on the ellipse (no ellipse type; implicit conic unsupported by coordinate_grid) | 1 |
| feature gap: freehand sketched curve y=f(x) with minimum touching (-2, 0), maximum (0, 2) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| feature gap: circumcircle of ABC with a second inner circle centred at O touching the sides at P, Q and R, and line AO produced to meet the circumcircle at X (mathematics_circle draws a single circle) | 1 |
| feature gap: hatched disc on Argand (Re/Im) axes centred at (1, 0) with radius 2, marked -1, 1 and 3 on the Re axis (no type hatch-fills a disc locus region; mathematics_circle draws only the outline) | 1 |
| feature gap: two position vectors OP (labelled P: 6+ai) and OB from the origin O in Argand axes (Im/Re) with a right-angle mark at O (mathematics_vector_diagram chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| feature gap: rational-looking graph with dashed asymptotes x=-1 and y=1 and intercepts (0, -1) and (1, 0), but no equation printed in the figure (coordinate_grid requires an equation; deriving a fractional-linear form would be guessing) | 1 |
| feature gap: frustum of a cone (top diameter 10, base diameter 20, total height 10) with a horizontal slice ellipse at height h and radius x (cone type draws a full cone to an apex; no truncated cone or intermediate slice) | 1 |
| feature gap: shaded region between y=1/x, y=x^2/8 and x=1 (coordinate-grid fill supports one curve only) | 1 |
| feature gap: shaded circular segment bounded by a diagonal and a horizontal line on x/y axes | 1 |
| feature gap: shaded region bounded by y=sinx, y=1 and the y-axis (bounded-domain fill) | 1 |
| feature gap: two overlapping circles (circle type draws one circle) | 1 |
| feature gap: sideways parabola y^2=4ax, multi-valued in y, with parametric a | 1 |
| feature gap: ellipse with parametric semi-axes a and b (no ellipse figure type) | 1 |
| feature gap: ellipse with semi-axes 4 and 3, directrix x=5 and chord (no ellipse figure type) | 1 |
| feature gap: two Argand panels in one figure with dashed unit circles and Re(z)/Im(z) axes | 1 |
| feature gap: external triangle with altitude and right angle around a circle, with unlabelled point positions | 1 |
| feature gap: sideways parabola shaded between its branches up to x=a | 1 |
| feature gap: shaded circular segment bounded by diagonal y=x-1 and horizontal line y=-1 on axes | 1 |
| feature gap: two side-by-side panels with shaded semicircle/circle regions | 1 |
| feature gap: shaded region between line 4x+y=16 and curve y=(x-4)^2 (two-curve fill) | 1 |
| feature gap: ellipse with tangent and horizontal lines (no ellipse figure type) | 1 |
| feature gap: two intersecting circles with external points and a tangent (single-circle type) | 1 |
| feature gap: shaded circular segment bounded by a diagonal and a horizontal line on axes | 1 |
| feature gap: shaded annulus between concentric circles of radii 1 and 2 (two circles, fill and axes) | 1 |
| feature gap: two Argand unit-circle panels in one figure with dashed circles and Re(z)/Im(z) axes | 1 |
| feature gap: horizontal segment from generic point P(x,y) on y=sqrt(x^2-1) to line x=2, with segment height unlabelled | 1 |
| feature gap: semi-ellipse with parametric semi-axes p and q (no ellipse figure type) | 1 |
| feature gap: generic rectangles at x=k/n for unspecified n under y=sqrt(1-x^2) | 1 |
| feature gap: unnamed bell-shaped curve (only peak value 1 shown, no equation in figure) | 1 |
| feature gap: tilted axes with parabolic segment construction and generic point P(x,y) | 1 |
| feature gap: hyperbola with generic parameters (quadratic in y, not plottable on coordinate grid) | 1 |
| feature gap: two intersecting circles (circle type covers a single circle only) | 1 |
| feature gap: multiple panels in one asset (four locus diagrams A-D) | 1 |
| feature gap: unnamed wiggly curve with no equation or tick values in figure | 1 |
| feature gap: multiple panels in one asset (four choice diagrams A-D) | 1 |
| feature gap: multiple panels in one asset (four small Argand options A-D) | 1 |
| feature gap: unnamed arch curve with dx strip near x=pi (no equation in figure) | 1 |
| feature gap: frustum skip-bin solid with internal slice ABCD (no frustum type) | 1 |
| feature gap: 24 roots labelled A-X around unit circle (unit-circle type labels angles/coords, not root letters) | 1 |
| feature gap: unnamed f(x) curve with vertical asymptote x=-2 (no equation in figure) | 1 |
| feature gap: two intersecting circles c and d (circle type covers a single circle only) | 1 |
| feature gap: generic-parameter parabola 4ay=x^2 and hyperbola xy=c^2 (a and c not numeric in figure) | 1 |
| feature gap: coordinate axes through origin O not available in parallelogram type (angle arc at P and vertex dots also absent) | 1 |
| feature gap: region shading + printed equation labels not rendered by mathematics_coordinate_grid; shaded region is the question referent | 1 |
| feature gap: vertical height dimension diagram (h, H, point P above ground) has no type; custom would exceed 8 primitives | 1 |
| feature gap: banked-road wedge cross-section with forces N, F, mg and angle alpha (no wedge cross-section type) | 1 |
| feature gap: multiple panels in one asset (four option graphs A-D) | 1 |
| feature gap: multiple panels in one asset (four option shapes A-D) | 1 |
| feature gap: marked point C(1,0) on the Re axis is not encodable in the vector diagram type | 1 |
| feature gap: shaded semicircular region with dotted rotation axis x=2 and rotation arrow (region bounded by semicircle and diameter cannot be shaded by coordinate grid) | 1 |
| feature gap: two intersecting circles with dotted construction lines (circle type covers a single circle only) | 1 |
| feature gap: unnamed two-branch curve approaching the axes (no equation or scale values in figure) | 1 |
| feature gap: multiple panels in one asset (four damped-oscillation graphs A-D) | 1 |
| feature gap: multiple panels in one asset (four Argand ray diagrams A-D) | 1 |
| feature gap: ellipse with equation containing y^2 term (not affine in y, cannot be plotted by coordinate grid) | 1 |
| feature gap: three tangents to a cropped circle with labelled intersection points C, P, Q (intersection labels are not anchored features of the circle type) | 1 |
| feature gap: ellipse with focus S and dashed directrix (quadratic in y, not plottable) | 1 |
| feature gap: unnamed curve with dashed straight asymptote (no equation in figure) | 1 |
| feature gap: three overlapping circles/ellipses with dashed chords (circle type covers a single circle only) | 1 |
| feature gap: Argand axes Im(z)/Re(z) not available in triangle type (vertex dots also absent) | 1 |
| feature gap: centre point S (midpoint of QR) and segment OS with its intersection T in parallelogram OPQR (parallelogram type draws outline and diagonals only; custom would exceed 8 primitives) | 1 |
| feature gap: coordinate axes through origin O not available in parallelogram type (asset cropped at the left edge through O) | 1 |
| feature gap: unnamed bell-shaped curve with peak value 1 and axis tick labels but no equation in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| feature gap: physics_inclined_plane tension arrow + T label silently not rendered | 1 |
| feature gap: unnamed decreasing curve with unit-width rectangles at x=1 to 4 and n-1 to n, ellipsis dots and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| feature gap: two panels of rectangles under f(x)=sqrt(x(2-x)) with ellipsis and variable strip width 2/n (no rectangles-under-curve type) | 1 |
| feature gap: Argand axes and tick labels (0, 1, 2 and -1, -2) plus arg(z-2) and arg(z+2i) angle annotations not available in circle type (single circle through origin, 2 and -2i with right angle at z) | 1 |
| feature gap: coordinate axes and tick label 1 not available in circle type (points M and N on the line x=1 with vectors u and v and angles alpha and beta are encodable, the axes are not) | 1 |
| feature gap: shaded unit strip under y=1/x between symbolic x=m and x=m+1 (coordinate_grid needs numeric strip bounds) | 1 |
| feature gap: long prism subdivided into four cubes with named vertices K, T, L, S, M, R, N, Q, O, P, F (composite and unit-cube types have no vertex-name labels for the subdivisions) | 1 |
| feature gap: dashed root spokes through origin on a dashed unit circle with a marked exterior point a+ib (label cropped at the top edge); polar and unit-circle spokes have fixed angle offsets and no exterior marked point | 1 |
| feature gap: 3D coordinate axes with points A and B projected by dashed lines to axis ticks 20, 5, 12 and 10 (no 3D axes type; custom would exceed 8 primitives) | 1 |
| feature gap: multiple panels in one asset (four Argand arrow options A-D) | 1 |
| feature gap: midpoint labels M on AB and N on diagonal AC and vector arrowheads at A and C not available in parallelogram type | 1 |
| feature gap: three partial dashed bisector segments through side points D, E, F meeting at O, with point P on the E segment (triangle-centers reach draws centre-to-side and centre-to-vertex segments only; the segments here extend beyond the sides and stop inside the triangle) | 1 |
| feature gap: multiple panels in one asset (three line arrangements for n=2, 3 and 4) | 1 |
| feature gap: vertical wall at distance c with window squares and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| feature gap: vertical wall at distance c with window squares (middle window cropped at the right edge) and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| feature gap: double incline at 2theta (left) and theta (right) with blocks m1 and m2 roped over an apex pulley (inclined-plane and pulley types draw a single incline) | 1 |
| feature gap: two position vectors OP (length 2, angle theta to the Re axis) and OQ (length 1) perpendicular at O in Argand axes Im/Re, handwritten (vector-diagram type chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| feature gap: compound pulley system with fixed pulley P, movable pulley P1 and masses M, m1, m2 hanging at different levels (pulley types draw a single Atwood or tackle arrangement) | 1 |
| feature gap: hanging weight on ropes T1 and T2 from C and F with dimension lines d, 2d, l and h and angles theta and phi (no type; custom would exceed 8 primitives) | 1 |
| feature gap: inner triangle joining corner zB to side points zA=5 (right side) and zC (bottom side) of the square (rectangle type draws outline and full diagonals only; custom would exceed 8 primitives) | 1 |
| feature gap: coordinate axes through origin O not available in regular-polygon type (pentagon of roots with radii to the vertices and a dotted outline; the axes are not encodable) | 1 |
| feature gap: extension point F on AB produced beyond B and segment DF meeting BC at E in triangle ABC, with D on AC (triangle type draws only the triangle and its altitudes; custom would exceed 8 primitives) | 1 |
| feature gap: multiple panels in one asset (four Argand ray options A-D; the ray in D is covered by a black bar at the right edge) | 1 |
| feature gap: rectangle ABCD cropped at right and bottom (vertices B and C off-image) with midpoints E and F and interior segments DO and OB (rectangle type draws outline and diagonals only) | 1 |
| feature gap: 3D axes with point P(x1,y1,z1) projected perpendicularly (dashed PQ with right angle at Q) onto the line r=λ(1,3,1) (no 3D projection type) | 1 |
| feature gap: 3D axes with point T on a line parallel to r=λ(1,3,1) projected perpendicularly (dashed TS with right angle at S) onto r (no 3D projection type) | 1 |
| feature gap: velocity arrow at B and x dimension double-arrow spanning A to B below the particle points A, B and Start, with a dotted trajectory from Start to B (network diagram draws vertices and edges only; custom would exceed 8 primitives with the point dots) | 1 |
| feature gap: stipple-shaded exterior of a dashed circular disc centred near (-0.2, 1.4) on ticked axes (implicit-circle exterior shading is unsupported by coordinate_grid) | 1 |
| feature gap: unnamed curve from O to endpoint E with no equation or tick values in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| feature gap: i/j unit-vector frame at the foot of the slope and right-angle marks at the foot and at the particle not available in inclined-plane type (forces R, v and mg and angle theta are encodable) | 1 |
| feature gap: paired anticlockwise/clockwise triangles in one figure (single-triangle types) | 1 |
| feature gap: stem Venn plus four option Venn panels in one asset | 1 |
| feature gap: symbolic p,q cubic with rectangle MNAB and shaded region G | 1 |
| feature gap: four Argand arc panels A-D in one asset | 1 |
| feature gap: shaded area under unlabelled curve to symbolic endpoint a (1 unit squared label) | 1 |
| feature gap: balloon with four 1 kg weights (no balloon type) | 1 |
| feature gap: 3D wireframe with coordinate-labelled points B(x,y,z), C, D, E | 1 |
| feature gap: hatched disk segment: implicit circle plus half-plane shading, open point at (1,0) | 1 |
| feature gap: vertical applied force F on incline block (incline applied force only along slope) | 1 |
| feature gap: regular octagon vertex labels P1-P8 and A (regular polygon auto-letters only) | 1 |
| feature gap: triangle interior points E,F,P,D with segments EP, FP and side dots | 1 |
| feature gap: tetrahedron wireframe with interior i,j,k axes at O and midpoints M,N | 1 |
| feature gap: triangle OAQ with cevians AB, OT, PQ intersecting at R | 1 |
| feature gap: sphere above magnet with distance dimension x and force labels | 1 |
| feature gap: symbolic y=cos(kx) with implicit circle and point P(a,b) | 1 |
| feature gap: parallelogram diagonals to edge points E,F with vector arrows p and q | 1 |
| feature gap: implicit Argand circle (centre 2, radius 2) with answer options in same asset | 1 |
| feature gap: four Argand root-location panels A-D in one asset | 1 |
| feature gap: four Argand locus panels A-D in one asset | 1 |
| feature gap: pulley joining masses on two perpendicular inclines | 1 |
| feature gap: tower with height dimension h and balls A and B (projectile type has no tower) | 1 |
| feature gap: squares on triangle sides with outer labels P,Q,S,R,M, segment QS and tick marks | 1 |
| feature gap: dashed squares on parallelogram OABC sides with centres W,X,Y,Z | 1 |
| feature gap: four Argand panels A-D in one asset | 1 |
| feature gap: four graph panels A-D in one asset | 1 |
| feature gap: shaded section triangle XYO and edge-vector labels a,b,c on tetrahedron | 1 |
| feature gap: main Argand diagram plus four option panels in one asset | 1 |
| feature gap: position vectors OA, OB, OC with coordinate labels on a cuboid | 1 |
| feature gap: horizontal applied force F on pendulum mass (pendulum forces are tension/weight only) | 1 |
| feature gap: custom is limited to 8 primitives; figure needs 3 lines, a right-angle marker, point dots and 5 labels | 1 |
| feature gap: dotted altitude from D to interior foot T is not available in the pyramid type | 1 |
| feature gap: two opposing inclines with labelled force arrows (normal, tension, friction, gravity) on both blocks | 1 |
| feature gap: arbitrary cevian feet P, Q, T concurrent at X are not a standard triangle centre | 1 |
| feature gap: centroid G and midpoints K, L, M are shown without medians, which triangle-centers always draws | 1 |
| feature gap: Argand axes, circumcircle, dashed diagonals CA/DA and interior points Y, Z cannot be combined in the regular-polygon or circle types | 1 |
| feature gap: mathematics_circle has no coordinate axes and cannot place arrowheads at the A/B endpoints | 1 |
| feature gap: vector diagram chains vectors tail-to-tip and has no endpoint labels A, B, O or joining segment BA | 1 |
| feature gap: labelled interior points T, S, R and 3D coordinate labels on a triangle | 1 |
| feature gap: stepped shaded blood-pressure regions with printed region labels; coordinate-grid inequalities cannot render stepped labelled regions | 1 |
| feature gap: open-top hollow container with interior; solid box/prism types do not render a hollow open top | 1 |
| feature gap: dimension-line labels for 5 cm roof slopes and 11 cm overall altitude cannot be reliably mapped to composite-3d edge keys | 1 |
| feature gap: Phase-4 visual — mathematics_network_diagram rendered layout scrambled, straight edges cross creating false intersections; original two rounded loop components unreadable in render | 1 |
| feature gap: unlabelled rectangular grid without axes or numbers; coordinate grid would add axes and scale not in source | 1 |
| feature gap: clock-time horizontal axis (7 am to 10 am) and leg letters A-F on segments are not supported | 1 |
| feature gap: pair of similar house-shaped pentagons with dimension arrows and dashed altitude lines; no similar-pentagon type and custom exceeds 8 primitives | 1 |
| feature gap: semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle | 1 |
| feature gap: four-point bearing diagram with dashed north line, bold edges and shaded triangle 466 m2 exceeds custom primitive budget | 1 |
| feature gap: Phase-4 visual — custom pentagons overlap/intersect each other creating a false merged figure (labels collide) vs separate side-by-side originals | 1 |
| feature gap: hollow funnel profile widening to a stem has no surface-of-revolution type | 1 |
| feature gap: clock-time horizontal axis labels (8 am to 1 pm) are not supported by numeric-axis renderers | 1 |
| feature gap: two overlapping right triangles sharing vertex B with dimension line and angle arcs exceed custom 8-primitive budget; no multi-triangle type | 1 |
| feature gap: earliest-start/earliest-finish number boxes at network nodes are not supported by the network renderer | 1 |
| feature gap: six-point dam plan with diagonals, 150 degree angle mark and dimension labels exceeds custom 8-primitive budget | 1 |
| feature gap: dashed cut curve separating Source and C is not supported by the network renderer | 1 |
| feature gap: airport pictogram artwork with bearing lines and distance labels exceeds custom 8-primitive budget | 1 |
| feature gap: stacked hemisphere and cylinder diameter/height dimension labels cannot be reliably mapped to composite-3d keys | 1 |
| feature gap: full weighted network and a second spanning-tree network in one asset; network renderer draws one network | 1 |
| feature gap: bearing diagram at X with points C, Y and foot P, compass axes, 40 km and 15 km labels and 120 degree arc exceeds custom 8-element budget; no bearing type | 1 |
| feature gap: clock-time horizontal axis labels (8 am to 12 pm) are not supported by numeric-axis renderers | 1 |
| feature gap: dashed cut curve across the directed network is not supported by the network renderer | 1 |
| feature gap: outline with two curved lower edges meeting at a point; polygon/composite types are straight-edged apart from semicircle pieces | 1 |
| feature gap: rectangle containing a circular sector with centre O inside it, chord PQ on the top edge, arc bulging above the rectangle and 110 degree angle; no rectangle-plus-sector type and circle renderer draws a full circle | 1 |
| feature gap: named persons (Jo, Kim, Lee, Mal) with paired Before filled-dot and After open-square markers and key; scatter renderer needs numeric x and one marker, dot-plot renderer is a single numeric series | 1 |
| feature gap: clock-time horizontal axis (10 am to 3 pm) and piecewise legs are not supported by numeric-axis renderers | 1 |
| feature gap: single and double equal-side tick marks on two independent (non-similar) triangles plus three side labels exceed custom 8-element budget; similar-figures renderer forces a scaled copy of the first triangle | 1 |
| feature gap: 20-sector numbered roulette wheel (0 to 19) with pointer; pie-chart renderer supports at most 12 sectors and has no pointer | 1 |
| feature gap: two dot-plot series (Class A and Class B) in one asset; dot-plot renderer supports one series | 1 |
| feature gap: two scatter series with distinct markers (open squares Female, filled dots Male) and key; scatter renderer supports one marker series | 1 |
| feature gap: shaded circular segments between pentagon sides and circumcircle and a 72 degree central angle at O; regular-polygon and circle renderers cannot shade those segments | 1 |
| feature gap: EST/LST data table below the activity network is a second data panel the network renderer cannot encode | 1 |
| feature gap: four-point bearing quadrilateral at O with distances 67.5 m, 42 m, 40 m, 38 m and bearings 285 and 110 degrees exceeds custom 8-element budget; no bearing type | 1 |
| feature gap: cube net with pip counts on faces; net renderer has no pip faces and pip circles exceed custom budget | 1 |
| feature gap: shaded rectangle on an unlabelled fine graph-paper grid whose side lengths are only obtainable by counting squares; no graph-paper area type | 1 |
| feature gap: dashed cut curve labelled Cut across the directed network is not supported by the network renderer | 1 |
| feature gap: four shaded spheres inside a transparent square pyramid with dashed height h; pyramid renderer cannot draw interior spheres in a transparent pyramid | 1 |
| feature gap: stippled inner triangle joining 9:3 points on each outer side, with equal-tick inner sides and six segment labels; no subdivided nested-triangle type and custom exceeds 8 primitives with no stipple fill | 1 |
| feature gap: uniform magnetic field out of the page (circled dots) with a moving positive charge and velocity arrow | 1 |
| feature gap: arbitrary piecewise resistance-temperature curve with a steep transition near 4 K | 1 |
| feature gap: sloped trapezoid force-time graph with S-W point labels and dotted drop lines | 1 |
| feature gap: smooth curved velocity-time graph (motion-graphs type draws piecewise-linear velocity) | 1 |
| feature gap: two-panel comparison: projectile at its peak (A) and circular motion about a pivot (B), both 25 m and 20 m/s | 1 |
| feature gap: two parallel wires with double-headed dimension lines (3.0 m, 0.75 m) and mid-wire current arrowheads | 1 |
| feature gap: blank graph paper with a fine dotted minor grid (about 10 subdivisions per major square) and no axes | 1 |
| feature gap: logic-gate network (NAND/NOT/OR gates) with a gate-function key table | 1 |
| feature gap: labelled points P and Q on a solid trajectory with balls at both ends | 1 |
| feature gap: unequally spaced X-marked points P-S on the track, plus a detailed car and direction-of-travel annotation | 1 |
| feature gap: dashed datum guides to the labelled point (3.0 A, 0.7 N) with selective tick labels | 1 |
| feature gap: arbitrary log-scale atmospheric transmission curve with multiple absorption bands | 1 |
| feature gap: parallel plates connected to a 1000 V supply with an electron beam entering between them | 1 |
| feature gap: multiple labelled travel-time curves (P, S, P' and P'') | 1 |
| feature gap: per-line H-alpha to H-delta labels and wavelength numbers at each line on a stalk axis, with a NOT TO SCALE note | 1 |
| feature gap: illumination arrows falling on the LDR in the relay circuit | 1 |
| feature gap: two concentric planetary orbits of radii r and 4r with planets at different angles and direction arrowheads | 1 |
| feature gap: inclined current-carrying wire in a uniform magnetic field with length and angle dimensioning | 1 |
| feature gap: uniform magnetic field into the page (crosses) with a positive ion moving between boundary lines M and N | 1 |
| feature gap: inset linear-fit annotation box giving slope, intercept and correlation | 1 |
| feature gap: two data series with different markers (circles and squares), two fitted lines and a legend | 1 |
| feature gap: two stacked arbitrary force-distance curves (gravitational and electrostatic) | 1 |
| feature gap: op-amp circuit with thermistor divider input and relay-coil output | 1 |
| feature gap: arbitrary thermistor resistance-temperature curve with unlabelled intermediate values | 1 |
| feature gap: shaded planet spheres with centre dots and arrowed datum lines marking distance d | 1 |
| feature gap: arbitrary black-body intensity-wavelength curve (the normal-curve type is a symmetric Gaussian) | 1 |
| feature gap: roundabout plan with intersecting roads, a dashed circular car path and a top-down car | 1 |
| feature gap: two dotted concentric orbits with an Earth North-pole marker | 1 |
| feature gap: perspective parallel conductors with rotated labels and dimension arrows | 1 |
| feature gap: shaded cladding/glass-fibre layers, point P on the boundary, and a critical-angle arc arrow Ic at the normal (no arc or shaded-fill in custom, and >8 primitives) | 1 |
| feature gap: logic-circuit network (AND gate, inverter, dashed box X with output, and branched input E); no logic-gate type | 1 |
| feature gap: 11 equally spaced position dots along a projectile arc with no ground or labels (projectile type caps positions at 8 and draws a ground line and launch ball; custom exceeds 8 primitives) | 1 |
| feature gap: iron-cored transformer circuit (primary/secondary coils on a core, battery, switch, resistor R and galvanometer G) | 1 |
| feature gap: arbitrary black-body intensity-wavelength curves at 3000 K, 5000 K and 8000 K with unlabelled peak values | 1 |
| feature gap: three labelled shaded energy bands (conduction band, dopant level, valence band) with leader arrows; no band type and custom exceeds 8 primitives with no shaded fill | 1 |
| feature gap: vacuum photoelectric cell (glass envelope, grid at 100 V, metal surface, microammeter and earth in the external circuit) | 1 |
| feature gap: parallel plates (negative upper, positive lower) separated by 2.0 cm connected to a 49 V supply, with a charged particle suspended midway (plates field setup has fixed opposite sign order and no supply/particle) | 1 |
| feature gap: rectangular bubble-chamber proton-track sketch with curved diverging tracks (custom lines are straight only and approximating the curves exceeds 8 primitives) | 1 |
| feature gap: three absorption-spectrum strips with Violet/Blue/Green/Red word labels, source names at right, a NOT TO SCALE box, and broadened fuzzy lines in strip C (line-spectrum strips cannot broaden lines or place source labels at right) | 1 |
| feature gap: pair of photographic star plates (two 1x1 arcsecond fields of star symbols with star X displaced between plates); many symbols and two panels | 1 |
| feature gap: arbitrary apparent-magnitude curve over 200 days with unlabelled extrema and a dotted reference line | 1 |
| feature gap: arbitrary brightness-time curve with labelled dips A, B and C and no numeric axis values | 1 |
| feature gap: op-amp circuit panel (+/-15 V supplies, Vi/Vo terminals) next to a saturating piecewise-linear transfer graph; no op-amp type | 1 |
| feature gap: opto-isolator circuit (LED/detector symbol in dashed box, switch S, divider resistors, +10 V/+5 V supplies and logic-gate output G); no opto-isolator or logic-gate type | 1 |
| feature gap: dashed circular path with centre O, string to point X, D label and three curved direction-of-motion arrows A, B, C at X (circular-motion type draws a single straight velocity arrow) | 1 |
| feature gap: inclined current-carrying wire (I = 3 A) in a uniform into-page magnetic field (cross grid), with 0.4 m length dimension and 45 degree angle mark | 1 |
| feature gap: uniform out-of-page magnetic field dot grid with a dashed rotation axis; no charge, wire or field-line setup of the fields type matches | 1 |
| feature gap: rectangular survey-area map with stations A, B, C at 0, 10, 20 km and a north-south axis; labelled map layout beyond the custom primitive limit | 1 |
| feature gap: smooth arbitrary elevation-profile curve with X-marked stations A (50 m), B (100 m) and C (50 m) and no distance labels | 1 |
| feature gap: logic-gate network with gates numbered 1 (NOT), 2 (OR) and 3 (AND) for inputs A, B, C to output Q; no logic-gate type | 1 |
| feature gap: arbitrary resistance-temperature curve falling steeply from -20 C and levelling near zero, with intermediate values unlabelled | 1 |
| feature gap: thermistor divider circuit (slashed-rectangle thermistor symbol in series with a fixed resistor across 12 V, output terminals across the resistor); circuit type has resistor/bulb loads only and no output terminals | 1 |
| feature gap: arbitrary sensor-output voltage-temperature curve rising and levelling near 12 V, with intermediate values unlabelled | 1 |
| feature gap: mathematics_coordinate_grid equations silently not rendered (empty axes in Phase-4 render) | 1 |
| feature gap: scientific-method flowchart of eight text stages with a feedback loop from Lack of support to New hypothesis; no flowchart type | 1 |
| feature gap: negatively charged cylinder (circle of minus signs) above a positively charged plate (+ signs) with a blank region for sketching field lines | 1 |
| feature gap: negatively charged cylinder above a positively charged plate with point Y between them and a blank field region | 1 |
| feature gap: substation-transformer-office block diagram with 240 V and 230 A labels (boxes, arrows and labels exceed the custom primitive limit; no block-diagram type) | 1 |
| feature gap: irregular seismic trace waveforms for a nuclear test and an earthquake with a laboratory credit caption | 1 |
| feature gap: arbitrary nucleon force-distance curve (repulsive at small distance, attractive minimum, then zero at Z) with unlabelled values | 1 |
| feature gap: two op-amp circuits (summing and inverting amplifiers with +/-15 V supplies) each with its input waveform graph; no op-amp type | 1 |
| feature gap: transistor, LED and LDR circuit topology (circuit type supports only resistor/bulb series-parallel loops) | 1 |
| feature gap: thermistor in parallel in a voltage divider (thermistor load and tapped divider not supported) | 1 |
| feature gap: generic measured resistance-temperature curve (no functional form readable; equation fitting would be estimated) | 1 |
| feature gap: silicon-block load (circuit type supports only resistor/bulb loads) | 1 |
| feature gap: physics_circuit_diagram cannot draw voltmeter branch | 1 |
| feature gap: plotted data points with labelled line of best fit (point values not on labelled grid intersections) | 1 |
| feature gap: logarithmic-axis data line (linear coordinate grid only) | 1 |
| feature gap: operational-amplifier summing circuit topology | 1 |
| feature gap: two dotted trajectories from a table-mounted launch device (single-trajectory projectile type, no table/device) | 1 |
| feature gap: four measured extension-mass curves on one axes (no multi-curve data type) | 1 |
| feature gap: arbitrary numbered absorption-line positions on two spectrum strips (element-preset strips only) | 1 |
| feature gap: generic binding-energy curve (no generic curve type) | 1 |
| feature gap: ADC circuit with op-amps and logic gates | 1 |
| feature gap: physics_circular_motion does not render string line | 1 |
| feature gap: transformer drawing (no transformer type) | 1 |
| feature gap: uniform B-field crosses region with charged-particle arc and radius (fields type has no cross-grid trajectory) | 1 |
| feature gap: measured potential-difference trace with data points (no generic trace type) | 1 |
| feature gap: generic beta-spectrum curve (no generic curve type) | 1 |
| feature gap: thermistor and op-amplifier circuit topology | 1 |
| feature gap: logarithmic measured thermistor curve with plotted points | 1 |
| feature gap: pendulum with split ring moving in a B-field region between contact positions (pendulum type has no field region or contacts) | 1 |
| feature gap: parallel-plate field with battery and labelled electron (plates field type has no battery or particle labels) | 1 |
| feature gap: generic resistance-temperature curve (no generic curve type) | 1 |
| feature gap: multi-section solar charger circuit with diode and logic (simple loop circuit type only) | 1 |
| feature gap: rectangular B-field region crossed by an inclined wire at 30 degrees (wire field type draws circular field around a straight wire) | 1 |
| feature gap: unnumbered magnetic-flux time axes (wave types number their tick axes) | 1 |
| feature gap: curved charged-particle paths in a cross-field grid with path labels | 1 |
| feature gap: end-labelled P/S curves with a rounded discontinuity near 2900 km depth | 1 |
| feature gap: logarithmic HR scatter field with unlabelled regions | 1 |
| feature gap: stepped eclipse light curve with rounded transitions and unlabelled dip depths | 1 |
| feature gap: op-amp, thermistor and relay circuit (circuit type supports only simple resistor/bulb loops) | 1 |
| feature gap: two-panel into-page field cross grids with rings of differing size | 1 |
| unreadable value: garbled axis-title glyphs in render | 1 |
| feature gap: tapped potential-divider node with LDR and earth (no Vout tap or earth in circuit type) | 1 |
| feature gap: logarithmic axes | 1 |
| feature gap: operational-amplifier triangle symbol | 1 |
| unreadable value: garbled axis labels in render | 1 |
| feature gap: charged plates with particle key (open/filled markers and legend) | 1 |
| feature gap: square current loop with side current arrows and corner labels (exceeds custom primitive limit) | 1 |
| feature gap: evacuated photoelectric-tube schematic with curved aluminium surface and collector circuit | 1 |
| feature gap: two-cannon comparison with shared maximum-height line (projectile type is single-object) | 1 |
| feature gap: AND/OR/NOT logic-gate symbols | 1 |
| feature gap: operational-amplifier triangle symbols | 1 |
| feature gap: triangular waveform with flat zero segment (wave type is sinusoidal) | 1 |
| feature gap: physics_waves amplitude exceeds source (unrecorded) | 1 |
| feature gap: multi-panel energy-band gaps with double-headed dimensions | 1 |
| feature gap: circular and tall narrow loops in cross-field panels | 1 |
| feature gap: coupled-coil transformer on an iron core with galvanometer | 1 |
| feature gap: Hertz spark apparatus with coil winding, loop detector and spark labels | 1 |
| feature gap: trolley, copper plate and suspended magnet track diagram | 1 |
| feature gap: symbolic/categorical axis labels A-D and v with dashed/dotted guides | 1 |
| feature gap: symbolic/categorical axis labels A-D, vi and vf with dashed guides | 1 |
| feature gap: timeline of circles with event names and dates | 1 |
| feature gap: dual-axis graph with labelled P-wave and density curves | 1 |
| feature gap: dotted vertex markers + sharp narrow dips misrepresent smooth shallow transits | 1 |
| feature gap: feedback block diagram with summing junction | 1 |
| feature gap: bar magnet approaching a copper tube along a labelled path | 1 |
| feature gap: two independent Earth/Xerus orbit diagrams with satellites | 1 |
| feature gap: projectile path inside a lift enclosure | 1 |
| feature gap: motorcycle pictogram, circular-path direction arrows and leader label | 1 |
| feature gap: coupled coils with AC source and oscilloscope | 1 |
| feature gap: inverted velocity axis with 'Gradient = -9.8' annotation | 1 |
| feature gap: uniform into-page cross field with electron beam label | 1 |
| feature gap: coil with rope mass, DC generator, switch and bulb circuit | 1 |
| feature gap: two-panel input/output voltage graphs | 1 |
| feature gap: logic gate symbols (NOT, AND and OR gates) | 1 |
| feature gap: vertical voltage-range bar with High/Low braces | 1 |
| feature gap: op-amp, transistor and fan switching circuit | 1 |
| feature gap: grey screen with open circles A-D and star markers P/Q | 1 |
| feature gap: transformer and capacitor circuit | 1 |
| feature gap: triangular current loop in a uniform horizontal field | 1 |
| feature gap: two-loop transformer circuit with voltmeters V1 and V2 | 1 |
| feature gap: AC supply feeding a bulb along two long parallel conductors | 1 |
| feature gap: charged-particle curved path in an into-page cross field labelled B | 1 |
| feature gap: Earth dipole field loops with equator line and points X/Y | 1 |
| feature gap: rectangular coil ABCD between magnet poles with dimension lines | 1 |
| feature gap: shaded Visible band and '5000 K' label on radiation curve | 1 |
| feature gap: circular conductor loop with voltmeter in an into-page cross field | 1 |
| feature gap: flux title obscures 0.6 tick label | 1 |
| feature gap: two-panel inclined compressed spring and horizontal compression diagrams | 1 |
| feature gap: interleaved solid/dashed electric and magnetic field arrows with key | 1 |
| feature gap: two-panel hydrogen spectrum and energy-level transition diagram | 1 |
| feature gap: XOR logic gate symbol with inputs X, Y and output Z | 1 |
| feature gap: cross-coupled NOR latch logic gates | 1 |
| feature gap: LDR/LED logic switching circuit | 1 |
| feature gap: op-amp summing circuit | 1 |
| feature gap: labelled rectangular block chain (microphone to loudspeaker) | 1 |
| feature gap: categorical month axis labels Jan-Dec | 1 |
| feature gap: angled current conductor with length dimension in uniform B field | 1 |
| feature gap: hatched band-gap diagrams X and Y | 1 |
| feature gap: parallel plates wired to a 1000 V battery with electron beam | 1 |
| feature gap: electron circular path in a uniform out-of-page dot field | 1 |
| feature gap: Michelson-Morley interferometer layout with mirrors and beamsplitter | 1 |
| feature gap: metal names along photoelectric lines with threshold-axis circles | 1 |
| feature gap: segment fit adds spurious oscillation | 1 |
| feature gap: three dimensioned parallel current wires (no three-wire type; exceeds custom limit) | 1 |
| feature gap: successive-position dots along a parabola ending at labelled point P (projectile type adds ground, path and velocity arrow) | 1 |
| feature gap: two side-by-side displacement/velocity graphs sharing a time axis | 1 |
| feature gap: two-panel light curves (binary star and Type I Cepheid panels with separate axes) | 1 |
| feature gap: logarithmic period axis with inverted absolute-magnitude axis | 1 |
| feature gap: beta-spectrum curve with Emax endpoint label (no generic spectrum-curve type) | 1 |
| feature gap: logarithmic transistor-count axis | 1 |
| feature gap: coupled coils on a solid iron rod with switch, cell and galvanometer (no transformer-on-core type) | 1 |
| feature gap: hatched polariser ovals with vertical and diagonal shading (exceeds custom limit) | 1 |
| feature gap: double-slit maxima diagram with 1 mm slit, 0.3 m screen distance and 0.08 m fringe spacing (ray type is lens/mirror only) | 1 |
| feature gap: two lamp-loop circuits in an into-page cross field joined P-Q (fields type has no lamp loops) | 1 |
| feature gap: transformer with solid iron core, AC supply and resistive load (circuit type has no transformer) | 1 |
| feature gap: perpendicular E and B sine waves from an oscillating charge (waves type draws a single wave) | 1 |
| feature gap: rectangular current loop between N/S poles with corner labels W X Y Z, battery and P-Q axis (exceeds custom limit) | 1 |
| feature gap: fan thrust measured by a spring balance (spring-scale type is an instrument reading only) | 1 |
| feature gap: spurious kink dot | 1 |
| feature gap: uniform into-page cross field with proton and alpha-particle entry arrows (fields type has no cross-grid region) | 1 |
| feature gap: graduated protractor on a car roof with a hanging mass on a light string (pendulum type has no protractor) | 1 |
| feature gap: directed decay arrows between nuclide points U, R and Q (coordinate-grid segments have no arrowheads) | 1 |
| feature gap: Metal X and Metal Y labels at the ends of two parallel photoelectric lines | 1 |
| feature gap: uniform rightward field lines with rod PQ lying on a dashed circular path (wire field type draws concentric circles) | 1 |
| feature gap: boxed Model X and Model Y labels on two crossing intensity curves | 1 |
| feature gap: alpha-source, beryllium barrier and unknown-radiation arrows with labels (exceeds custom limit) | 1 |
| feature gap: custom apparatus disjointed, X/Y/Z labels lost | 1 |
| unreadable value: axis title/tick garble collision | 1 |
| feature gap: truncated d dimension line | 1 |
| feature gap: truncated 2d dimension line | 1 |
| feature gap: jagged stellar spectrum trace with Y leader arrows to selected absorption lines | 1 |
| feature gap: energy-level transition arrows labelled W, X, Y and Z (Bohr type draws orbit rings; exceeds custom limit) | 1 |
| feature gap: twin spring-suspended conductors forming an AC-supply/lamp loop labelled X and Y (exceeds custom limit) | 1 |
| feature gap: evacuated chamber with internal plates, starting mass dot and external switch/cell wiring (exceeds custom limit) | 1 |
| feature gap: glass bulb with sample and electrode wired to a variable DC supply and galvanometer G (circuit type is simple loops only) | 1 |
| feature gap: particle trajectory around cylinder in B-field cross grid | 1 |
| feature gap: ten minor grid subdivisions per major line | 1 |
| feature gap: proton midway between plates with twin 6 cm dimensions | 1 |
| feature gap: data table beside the KE graph | 1 |
| feature gap: radioisotope source and curved ray trajectory | 1 |
| feature gap: wire between facing N and S pole faces | 1 |
| feature gap: elliptical orbit with star at focus | 1 |
| feature gap: wall and rebound velocity v | 1 |
| feature gap: simultaneous electric and magnetic fields with charged particle | 1 |
| feature gap: curved charged-particle paths in magnetic field | 1 |
| feature gap: double-slit wavefront arcs | 1 |
| feature gap: blackbody intensity curve with unnumbered y-axis | 1 |
| feature gap: Ra/Th labels on decay-chain plot | 1 |
| feature gap: circled-plus particle, field label and landing point X | 1 |
| feature gap: circled-plus particle, field label and landing point Y | 1 |
| feature gap: transformer core with switch and X/Y ring components | 1 |
| feature gap: two smooth acceleration curves for different speeds | 1 |
| feature gap: circular path with candidate arrows W X Y Z at P | 1 |
| feature gap: two trajectories (dropped P and projectile Q) | 1 |
| feature gap: four labelled rod-length curves W X Y Z | 1 |
| feature gap: rotating conductor in into-page magnetic field | 1 |
| feature gap: Li/Mg/Ag labels at line ends | 1 |
| feature gap: absorption curve with labelled dips W X Y Z | 1 |
| unreadable value: x-title overlaps axis tick labels | 1 |
| feature gap: dimensioned electron gun, plates and screen | 1 |
| feature gap: no phase offset (sine starts at zero, source curve starts at its maximum at t = 0); voltage amplitude has no labelled numeric scale | 1 |

### Feature gaps (C items needing a renderer/type feature, counted separately)

Each line is one distinct feature-gap statement from the classification records with its occurrence count. These are candidates for future porting, per the prompt — none were worked around with renderer hacks.

| feature gap | count |
|---|---:|
| slope/direction field (no such type) | 15 |
| no continuous UV-absorbance spectrum curve type | 5 |
| no forward/reverse rate-vs-time graph type | 4 |
| blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges | 4 |
| multiple panels in one asset (stem Argand diagram plus four options A-D) | 4 |
| three aligned depth panels (density, temperature, seismic velocity) sharing a broken non-uniform depth axis to 5150 km, with shaded/stepped profiles and two velocity curves | 3 |
| logarithmic resistance axis | 3 |
| no 13C NMR spectrum type | 2 |
| multiple series with shaded uncertainty bands and distinct markers | 2 |
| long-short chain-line dash pattern (custom dashed lines are uniformly short dashes) | 2 |
| bridge rectifier: four diodes in a diamond, AC source and + and - output terminals | 2 |
| ternary plot | 2 |
| four-panel MCQ graph options (a)-(d) at the top of the page - coordinate_grid draws one panel only | 2 |
| freehand sketched curve y=f(x) with minimum (-2, 0), maximum (0, 4) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 2 |
| rectangular hyperbola xy=c^2 (first-quadrant branch) with points A and B, a dashed tangent at B and the ordinate segment at A (symbolic c and schematic point positions; coordinate_grid needs a numeric equation and point coordinates) | 2 |
| candle, block and wall shadow diagram cropped at the left edge (flame and h1 label cut off), with shaded block H, dashed light ray, dotted horizontal at block-top height and l1/l2/h1 dimension arrows (custom would need more than 8 primitives including the labels) | 2 |
| axes and tick labels (0, 2, 4 on Re(z)) for a bare circle centred at 2; circle type has no axes | 2 |
| radius datum (dashed line to centre labelled radius = 500 m) and 2-degree bank angle below the inclined-plane angle minimum | 2 |
| anchored two-rope construction with dashed projection lines; custom would exceed 8 primitives | 2 |
| op-amp circuit with inverting input, feedback resistor and grounded non-inverting input | 2 |
| arbitrary LDR resistance-illumination curve with unlabelled intermediate values | 2 |
| logic-gate network (inverter/OR/AND gates) with a gate-function key | 2 |
| op-amp inverting-amplifier circuits (op-amp symbol with feedback/input resistors, grounded non-inverting input, Vout terminals); no op-amp type | 2 |
| summing op-amp circuit (op-amp symbol with V1/V2 input resistors, 300k feedback, grounded input); no op-amp type | 2 |
| generic plotted potential-energy curve (no generic curve type) | 2 |
| three time-snapshot panels (waves type draws a single wave) | 2 |
| logic gates (no logic-gate figure type) | 2 |
| OR/NOT/AND logic-gate symbols | 2 |
| three parallel current-carrying conductors with dimensioned separations | 2 |
| open/filled ball markers with key on an unscaled grid | 2 |
| logic gate symbols (NOT gates feeding a NAND gate) | 2 |
| thermistor/diode/relay potential-divider circuit | 2 |
| spurious chord line in custom trajectory | 2 |
| four-panel figure with two series (dots with curve and triangles) per panel on a log-dose axis | 1 |
| custom pedigree key wording (Yellow/Orange) and custom individual labels I/II | 1 |
| three smooth hormone series distinguished by line style with legend | 1 |
| four-panel set of line graphs A-D | 1 |
| four separate pedigrees A-D in one figure | 1 |
| three genotype series with distinct markers and fitted curves | 1 |
| LH test-strip diagram with labelled control/test/stop lines | 1 |
| three age-group series with distinct markers and legend | 1 |
| two founder couples (the mating partner's parents are also shown) | 1 |
| eight-panel ray-diagram table with tree, lens and eye shapes | 1 |
| four dialysis panels with continuous urea-concentration gradients | 1 |
| annotation arrows and text for the 1991/2007/2013 programs below the axis | 1 |
| two stacked graphs, the upper with dual axes and multiple series | 1 |
| four-panel set of exponential graphs A-D | 1 |
| amino-acid chain of eight circles (custom would exceed 8 primitives) | 1 |
| two series distinguished by solid/dotted line style with legend | 1 |
| chromosome gene map with gene boxes and mutation crosses (no gene-map type; custom would exceed 8 primitives) | 1 |
| four separate pedigrees 1-4 in one figure | 1 |
| flowchart of labelled boxes joined by bent arrows | 1 |
| polymer bracket/subscript-n notation and aromatic ring circle not supported | 1 |
| no multi-series line graph type for the three unnumbered yield curves | 1 |
| no continuous-curve plot type; scatter plot renders points only | 1 |
| mass-spectrum custom peak list capped at 6 peaks by the renderer; figure shows about 19 peaks | 1 |
| log-scale x-axis with two marker series and legend not supported | 1 |
| polymer continuation (stub) bonds at truncated chain ends not supported | 1 |
| no 13C NMR spectrum type for the lower panel | 1 |
| diprotic two-jump titration curve not supported by the single-equivalence titration type | 1 |
| gas-syringe type renders the syringe only, with no conical flask, stopper or tubing assembly | 1 |
| no proton NMR spectrum type | 1 |
| no multi-line ΔH/TΔS-vs-temperature graph type | 1 |
| no multi-curve pH-vs-time graph type with key | 1 |
| no two-curve continuous UV spectrum graph with legend type | 1 |
| no piecewise-linear continuous graph type; scatter plot renders points only | 1 |
| polymer continuation bonds at truncated chain ends not supported | 1 |
| no four-curve species-fraction-vs-pH graph type with legend | 1 |
| reaction arrow and empty product box not supported by structure editor; custom replica of the full H layout would exceed 8 primitives | 1 |
| two-step pAg curve with two equivalence jumps at about 25 and 50 mL; titration type draws a single equivalence curve | 1 |
| KEY legend (solid forward / dashed reverse) and symbolic t axis tick unsupported; also two discontinuous rate curves | 1 |
| three named structures in stacked panels (butan-2-one, butanal, 2-methylpropanal); structure editor draws one structure with no per-panel names | 1 |
| three-curve A2/B2/AB2 amount graph with KEY legend and change at 8 min; equilibrium-graph presets do not include this stoichiometry or species labels | 1 |
| two-step (diprotic) titration curve with rises near 20 and 40 mL; titration type draws a single equivalence curve | 1 |
| reduction arrow and label between two skeletal structures unsupported | 1 |
| table of three structures with molar-mass row and blank answer row unsupported | 1 |
| reaction arrow between two full-display structures unsupported | 1 |
| bracketed carboxylate with terminal O-; structure editor implicit-H logic would add an H to the terminal oxygen and has no charge/bracket support | 1 |
| symbolic time-axis labels t0, t1, t2 unsupported (numeric ticks only); curve ends at t1 tick | 1 |
| mathematics_bar_graph cannot render an unnumbered Low-High axis with gridlines (numeric ticks would add 0-6 labels absent from the source, and suppressing ticks also removes the gridlines); bar values have no labelled numeric scale | 1 |
| icons, title/subtitles and long region labels not supported by venn type | 1 |
| two-way table does not wrap long text cells (single-line truncated) | 1 |
| irregular multi-station seismogram waveforms | 1 |
| floating range bars above zero on an unnumbered time axis | 1 |
| dual-axis dense time series with guideline | 1 |
| partial/clipped shaded circular arcs | 1 |
| joined annual line series with separate trend and dashed missing segment | 1 |
| five measuring cylinders in one experiment (single-cylinder type) | 1 |
| dual qualitative Low-High axes (reef health left, resilience right) | 1 |
| curve joining scatter data points | 1 |
| discontinuous curve ending in a vertical drop arrow on unnumbered qualitative axes | 1 |
| hysteresis loop with dashed directional arrows on unnumbered qualitative axes | 1 |
| business_cycle cannot mark arbitrary labelled points X and Y on the falling limb with an X-to-Y arrow; it labels peaks/troughs/phases only, always draws a dashed trend line (absent in original), and draws repeating cycles rather than one peak flattening out | 1 |
| economics_ad_as numbers the original curve AD1 and the shifted curve AD2, so it cannot render the original's plain AD shifting left to a curve labelled AD1 | 1 |
| no type renders a labelled solid fixed-exchange-rate horizontal line at 0.50; economics_supply_demand control lines are dashed, unlabelled and full-width, and y-axis ticks 0.50/0.75/1.00 with an unnumbered quantity axis are not jointly supported | 1 |
| no type renders a labelled solid world-price horizontal line at $5; economics_supply_demand control lines are dashed and unlabelled ('World price' text at the line end cannot be shown) | 1 |
| no type renders the labelled solid World line at P4 together with long labels 'S (domestic)' / 'S (including quota)' and a point marked X at their intersection; supply-shift numbering (S1/S2) and dashed tax curves do not match | 1 |
| no type renders the labelled solid World line at $20 plus dotted guides at $10/$30/$40 and at quantities 100-700; supply_demand guides are drawn only at the single equilibrium point | 1 |
| no type renders dotted guides/labels at the non-equilibrium intersections P3/Q1 (and the P0 line at Q2); the tax analogue in economics_supply_demand marks only equilibrium and taxed-equilibrium points, and draws the shifted (social cost) curve dashed | 1 |
| two side-by-side before/after rectification V-t panels in one figure | 1 |
| logic-gate symbols (NOR bubble gate and AND gate) driven by labelled switches wired to a lamp | 1 |
| paired plan and elevation views of a stayed pole in one figure | 1 |
| uniformly distributed load over the whole beam span, with 2 m/5 m/1 m segment dimensions and labelled reactions | 1 |
| radio circuit components: tapped inductor coil, variable capacitor, diode A and shunt capacitor B driving a speaker | 1 |
| curved aerofoil outline with a 10-degree resultant-force arc (no curve/arc support in custom) | 1 |
| body-centred cubic unit cell: wireframe cube with atoms at eight corners and one at the centre | 1 |
| inclined force F on a simply supported beam between named pin support L and roller support R | 1 |
| paired plan/elevation orthographic views of points A-D with a third-angle projection symbol | 1 |
| logic-gate symbols NAND, NOR and AND fed by digital inputs A and B | 1 |
| belt-drive layout: tangent belt runs around three pulleys X/Y/Z, centre marks, radius leaders and a rotation arrow | 1 |
| bar side elevation with vertical diameter dimension line, rotated tolerance label and hatched broken end | 1 |
| curved aerofoil outline with lift and airflow arrows and Pressure 1/Pressure 2 labels | 1 |
| compound two-bar lever linkage joined by a vertical link, with 100/200 dimension spans | 1 |
| cyclist pictogram at the top of the incline and point labels A/B (inclined-plane objects are block/ball/cart only) | 1 |
| hollow pillar elevation with a 3 kN downward force arrow on top and a reaction arrow at the base | 1 |
| hatched annulus cross-section with double-headed diameter dimension lines for 32 and 28 mm | 1 |
| three-sheave block and tackle (six rope parts, beyond the tackle strand limit) with a labelled free-end effort E | 1 |
| mixed topology with no source: two 100 ohm resistors in parallel, in series with a third 100 ohm resistor | 1 |
| isometric transition piece with labelled faces X, Y, W and Z | 1 |
| four voltage-time graph panels (Graphs 1-4) in one figure | 1 |
| two side-by-side bracket states with force F acting at W in one and at X in the other | 1 |
| resultant reaction R into the plane plus applied force P angled away from the plane surface | 1 |
| numbered logic gates 1, 2 and 3 between labelled input and output boxes | 1 |
| dimensioned three-lobed fidget-spinner top view with R16/R28 arcs, 60-degree force Q and 20 N resistance | 1 |
| bolt side elevation with hex head and 50/36/7 dimension lines | 1 |
| parallel dashed offset outline around a solid outline with a curved end (custom polygons cannot be dashed) | 1 |
| venturi tube outline with two pressure-gauge symbols P1 and P2 teed into the lower wall | 1 |
| shock absorber damper body with eye ends, dashed extended position, force F and 90 mm/120 mm length dimensions | 1 |
| paired tensile specimens before and during load, with CSA values and axial force arrows | 1 |
| laminated timber beam with lamination lines on its faces and 2100/250/90 external dimension lines | 1 |
| lattice tower truss with two repeater transmitters mounted on its members | 1 |
| lamp hung on two cables between posts 5 m apart, at 70 degrees and 50 degrees to the posts | 1 |
| applied force P acting at angle phi to the plane surface, with the phi arc marked | 1 |
| logic-gate symbols AND, OR and NOR with inputs A, B, C, D and output Z | 1 |
| hatched riveted-joint section through two plates with formed rivet heads top and bottom | 1 |
| Warren truss with roller support A, pin support B, labelled member C and applied loads | 1 |
| pin-jointed three-member section with break lines and a rotated Member 3 label | 1 |
| gear pair with toothed profiles: Gear 1 driving 80 teeth meshing with Gear 2 driven 25 teeth | 1 |
| transistor and LED symbols with Input A/B terminals (circuit loads are resistor/bulb only) | 1 |
| 2 ohm plus 1 ohm series branch in parallel with 3 ohm, in series with ammeter (mixed topology) | 1 |
| inclined force F on a pin-and-roller simply supported beam marked TO SCALE (torque loads are vertical only) | 1 |
| diode symbol in series circuit (circuit loads are resistor/bulb only) | 1 |
| toothed profiles of the 15/45/15/60-tooth compound gear train | 1 |
| paired top and front orthographic views of the link plate and pins | 1 |
| four-sheave vertical block-and-tackle with labelled effort E and load L (tackle renderer is horizontal with no effort label) | 1 |
| top view plus two side orthographic views of the watch casing at SCALE 1:1 | 1 |
| AS 1100 line-type table with numbered headings and continuous/dashed/chain/break lines | 1 |
| shaded pin and plates with d and t dimension lines and block force arrows (faithful custom exceeds 8 primitives) | 1 |
| near-vertical lever with 1100/100/75 dimensions to ground level, pivot below ground and horizontal 250 N effort (lever renderer is horizontal) | 1 |
| three sectioned hole features with hatching and centrelines (countersunk, spotfaced, counterbored) | 1 |
| pin and roller supports plus downward Force at C (network diagram has no support symbols or external load arrow) | 1 |
| paired top and front orthographic views with corner line 1-a | 1 |
| tall end-post frame with R_L/R_R labels, segmented 2 m/2 m/1 m dimension line and hanging child/adult silhouettes | 1 |
| AND/AND/NAND logic-gate symbols fed by three labelled input switches driving a warning light | 1 |
| 60-degree angle arc at the ladder foot and brick-course wall (custom primitives have no arc) | 1 |
| pin/roller support reactions with magnitudes and angles, tonne loads, car pictogram and completion table | 1 |
| partial left view plus SECTION A-A orthographic drawings to be completed | 1 |
| hatched shear-force diagram with SF, 0, + and - axis labels and vertical support-boundary lines | 1 |
| tapered tube with two pressure-gauge dials A and B and low/high-velocity flow arrows | 1 |
| top, front and side orthographic views of the router in one figure | 1 |
| 10 ohm resistor in the main series line with 20 ohm and 25 ohm in parallel (mixed topology) | 1 |
| pin/roller supports, 200 N load at B and angled 150 N load at D with member annotation on AB | 1 |
| aircraft pictogram with large arcs a, b and c and offset double arrow d between flight-path and chord dashed lines | 1 |
| three stacked data/carrier/modulated waveform strips with shaded segments (waves renderer draws a single wave) | 1 |
| torque renderer does not render load label A (tiny double-headed arrow); roller support circles also lost | 1 |
| fan-shaped top view with triangular front and side views and end-view projection symbol | 1 |
| no UI form type; custom (max 8 primitives) cannot encode textboxes, radio buttons, calendar icon and annotations | 1 |
| no DFD type; network diagram has uniform point vertices and straight weighted edges, not process/entity/store shapes with curved labelled flows | 1 |
| dual-axis climate chart combining a temperature line with rainfall columns | 1 |
| logarithmic y-axis joined-line graph (scatter plots are linear with no join) | 1 |
| radar/spider chart with two polygons | 1 |
| layered cross-section profile with ice/land/ocean fills | 1 |
| four smooth cross-section profiles in separate panels | 1 |
| transect strip with stippled/hatched patterned segments and pattern key | 1 |
| six-row annotated stacked bars (bn sub-labels, callout, source note); renderer squashes bottom rows | 1 |
| categorical-axis curve changing from solid to dashed with an arrowhead | 1 |
| irregular freeform ecosystem patch shapes in two panels | 1 |
| radius-scaled proportional wedge chart with inset world map | 1 |
| disjoint smooth elevation profile with a missing B-C segment | 1 |
| dual-axis climate chart with precipitation columns and two temperature lines | 1 |
| boxed node labels for a directed food web (network vertices are dots with names truncated to 12 characters) | 1 |
| ternary plot with population-scaled symbols | 1 |
| population pyramid with back-to-back male/female age bars | 1 |
| square-area cartogram with a choropleth potential colour scale | 1 |
| dual-axis climate chart with highest/lowest-on-record bands | 1 |
| meteogram combining wind barbs, daylight shading and dual temp/rain scales | 1 |
| custom has no curved outlines for the two cup bodies and handles and cannot faithfully render the shaded liquid layers within 8 primitives | 1 |
| custom has no ellipses or curves for the glass foot and tumbler base rim and cannot render the shaded glass artwork | 1 |
| transformer coil loops are overlapping ellipses (custom has no ellipse/curve primitive and the loops would exceed 8 primitives) | 1 |
| logic-gate symbols (NOT triangle with output bubble and semicircular AND gate) driven by labelled switches A and B wired to lamp Z (no gate/arc primitives, over 8 custom primitives) | 1 |
| isometric stepped block with an elliptical hole in its top face and a bottom notch (no ellipse primitive, over 8 face/edge primitives) | 1 |
| four orthographic option panels with hidden dashed lines, circles and centre lines in one figure (over 8 primitives) | 1 |
| three pulley views in one figure (top view circles with centre lines, side groove section and isometric elliptical 3D view) | 1 |
| boxed-eave section with crossed batten blocks, brick pier hatching and Member X leader over 8 primitives (hatching unsupported) | 1 |
| stippled concrete footing section with a thick dashed outline and leader A (stipple pattern and thick dashed line unsupported) | 1 |
| paired front and side orthographic views with dimensions (diameter 25, square 10, 33 CRS, 50, 45, 30, 25) and centre lines in one figure | 1 |
| two-part perspective construction (diamond plan, Eye level/CV/Picture plane line, vertical to Ground line with SP, and step front elevation) in one figure | 1 |
| exploded isometric timber rails with elliptical dowel holes and cylindrical dowels (no ellipse primitive, over 8 primitives) | 1 |
| isometric open hinge with elliptical screw holes and a cylindrical pin barrel (no ellipse primitive, over 8 primitives) | 1 |
| long diagonal rod with loop handle and blade plus two magnified circular details C and H with cross-hatched bands (over 8 primitives) | 1 |
| transistor symbol in a circle (base bar, collector and emitter leads with arrowhead, and B/C/E labels total 10 custom primitives, over the 8-primitive limit) | 1 |
| four stacked waveform panels A-D each with its own axis, zero label and dashed peak lines (single-wave renderers only, over 8 primitives) | 1 |
| mixed topology with no source: 10 ohm series resistor feeding a 10/20 ohm parallel pair from a 6 V battery through ammeter A (physics_circuit_diagram is series-only or all-parallel) | 1 |
| paired top and side orthographic views (rectangles divided into three strips) with a Front view label in one figure (over 8 primitives) | 1 |
| dimensioned isometric flange plate and boss with elliptical holes and diameter 30/20/5, 50, 12 and 3 mm fillet annotations (no ellipse primitive, over 8 primitives) | 1 |
| isometric hollow T-pipe with concentric elliptical pipe ends and a Light source leader arrow (no ellipse/curve primitive, over 8 primitives) | 1 |
| conical cutter with a curved rotation arrow (no curve/arc support in custom) above a sectioned workpiece with a flared conical hole | 1 |
| hatched L-shaped button section with threaded screw and Table top/Rail labels (hatching unsupported, over 8 primitives) | 1 |
| dense fuse and relay box diagram with dozens of numbered relays and fuses with printed ampere values (over 8 primitives) | 1 |
| four tyre-tread panels with curved tread outlines and wavy groove curves (no curve support, over 8 groove primitives) | 1 |
| side view of a striped oval component on a printed circuit board with bent lead, solder blobs and four leader labels (no oval primitive, over 8 primitives) | 1 |
| paired plan view (centre lines and stepped cutting plane A-A through two holes) and hatched section view in one figure (hatching unsupported) | 1 |
| isometric stepped block with dashed hidden lines, elliptical holes, NOT TO SCALE text and a Front view arrow (no ellipse primitive, over 8 primitives) | 1 |
| four orthographic option panels with dashed hidden lines, centre lines and a circle in one figure (over 8 primitives) | 1 |
| dual-edge scale rule (1:5 millimetre scale on top, 1:50 metre scale below) with dozens of graduations and scale numbers (length-reading renderers draw a single ruler with a measured object) | 1 |
| dimensioned flat plan plate (hexagonal hole, long slot, small hole and side V-notches) with 100, X and 20 dimension lines (over 8 primitives) | 1 |
| paired side and plan orthographic views of a crank-arm plate with diameter 70, R24, R20, R12, 100, 40, 28 and 20 dimensions and centre lines in one figure | 1 |
| exploded isometric shaft, bush and housing with diameter 16/20/10 dimensions, centre distances and section line A-A (ellipses, over 8 primitives) | 1 |
| hammering process diagram with a wavy uneven sheet edge (no curve support in custom) between hammer and ball stake | 1 |
| three petal outlines numbered 1-3 distinguished by grey fills and outline weights (no petal-curve or grey-fill support in custom) | 1 |
| mixed topology with no source: 20 K and 10 K parallel pair in series with 15 K and 980 resistors, a lamp and an open switch (physics_circuit_diagram is series-only or all-parallel) | 1 |
| isometric stepped and notched block needs 9 or more face/edge custom primitives (over the 8-primitive limit) | 1 |
| four orthographic option panels with internal divisions and dashed lines in one figure (over 8 primitives) | 1 |
| joined wall/door elevation — custom primitives render disjointed, joins/proportions wrong | 1 |
| wall and footing section with hatched wall leaves, stippled footing and slab, and Ground level/Slab labels (hatch and stipple patterns unsupported) | 1 |
| house floor plan with room fixtures, wall breaks and 5500/1820/1730/1630/2530/2740 mm dimensions (over 8 primitives) | 1 |
| dimensioned isometric L-shaped block with circular boss and holes shown as ellipses and 110/50/56, diameter 36/16 annotations (no ellipse primitive, over 8 primitives) | 1 |
| micrometer barrel close-up with 0-5 mm sleeve graduations and thimble 30 datum line (length-reading strip and whole-instrument renderers show boxed scales with 0/5-style labels, not this cylindrical barrel) | 1 |
| dimensioned isometric open steel box and lid (500/300/250 with 20 and 15 folded-seam dimensions) over 8 primitives | 1 |
| isometric U-channel mitre box with angled and vertical saw slots in both walls (9 or more face/slot primitives) | 1 |
| four rectangular panels filled with tooth, crosshatch, curved-line and diagonal-line surface patterns (pattern fills unsupported, over 8 primitives) | 1 |
| four circuit panels A-D with different series/parallel resistor topologies in one figure (single-circuit renderer only) | 1 |
| four isolated resistor-symbol options in one figure (single-circuit renderer only; custom would need 4 rectangles, 8 leads, 3 arrows/lines and 4 labels, over 8 primitives) | 1 |
| NAND and OR logic-gate outlines with curved wires, 1/0 input boxes, shaded lamp and X junction (no gate or arc primitives, over 8 custom primitives) | 1 |
| four option sheets each containing three orthographic views of the stepped block (over 8 custom primitives in one figure) | 1 |
| four cube option drawings A-D in one figure (12 face polygons plus 4 labels, over 8 custom primitives) | 1 |
| hex bolt head defined by curved chamfer arcs and cropped at the head top/bottom (no curve primitive in custom) | 1 |
| dimensioned bent pipe with curved bend, dashed hidden bore, flange and dimensions 150, 120, 50, 44 and 2 holes diameter 12 (no curve primitive, over 8 primitives) | 1 |
| four option pairs each with concentric end-view circles, centre lines and a trapezoidal side view in one figure (over 8 custom primitives) | 1 |
| two separate solids (gradient-shaded sphere and cuboid) side by side in one figure, cuboid cropped at the bottom (single-solid renderers; separate unmounted solids unsupported) | 1 |
| four option solids combining sphere and cuboid with curved spherical faces and cut-outs in one figure (over 8 custom primitives) | 1 |
| three orthographic views labelled A-I with SCALE 1:1 text, viewing arrow and right side view cropped at the right edge (over 8 primitives in one figure) | 1 |
| dimensioned isometric machine part with elliptical boss and bore, keyway, semicircular cut-out, section arrows A-A and dimensions 32, 22, R14, 37, 28 and 4 (no ellipse primitive, over 8 primitives) | 1 |
| semicircular bump from (4,3) to (8,3) cannot be drawn as an implicit-circle equation row in coordinate_grid; dashed guide lines also unsupported | 1 |
| semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle and has no external 16 cm dimension line | 1 |
| shaded normal region bounded by symbolic z; normal_curve regions require a numeric bound | 1 |
| finite shaded region bounded by a line, an unlabelled hyperbola-like curve, the x-axis and x=4; coordinate_grid cannot shade a region between two curves cut by a vertical line | 1 |
| two side-by-side panels in one image; single coordinate-grid renderer cannot render two panels and neither curve equation is labelled | 1 |
| drawn arch matches neither printed equation (line y=2x+3 or parabola y=x^2); arch equation is unlabelled | 1 |
| implicit circle x^2+y^2=2 with triangle legs on the y-axis and top edge to (1,1); coordinate_grid cannot plot the implicit circle and unit_circle triangle foot is on the x-axis | 1 |
| blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the circular segment radius/angle are absent from the image (only in alt_text/stem) | 1 |
| blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the mountain/bearing points and values are absent from the image (only in alt_text/stem) | 1 |
| symbolic parabola x^2=4ay with point P(2ap,ap^2), tangent meeting axes at R and T, and rectangle point Q - coordinate_grid cannot use symbolic a/p or label symbolic coordinate points | 1 |
| golf projectile from a tee to a hole on a raised green with flag and 50 m elevation - physics_projectile_motion has no tee, green, flag or raised landing surface | 1 |
| inverted conical vessel (apex down) with shaded water surface at depth h - mathematics_cone is apex-up only and cannot draw the internal water ellipse or the external 30 cm / h cm dimension lines | 1 |
| triangular-prism roof - mathematics_prism cannot draw the face diagonal FC across the rectangular face (the B vertex label is also cropped at the bottom edge) | 1 |
| mathematics_triangle_centers (orthocenter) draws the three altitudes and feet P, Q, R meeting at T, but cannot draw the dashed segment PQ joining the feet, and cannot dash only the AR altitude | 1 |
| spiral of successive right-angled triangles with dashed hypotenuses, right-angle marks and labels 12 cm, 9 cm, x - no spiral type exists and custom would exceed 8 primitives | 1 |
| symbolic parabola x^2=4ay with focal chord PQ through S(0,a), midpoint M and directrix point N - symbolic a/p/q coordinates and labels are unsupported | 1 |
| hemispherical bowl with stippled water surface at depth x cm - mathematics_sphere (hemisphere/bowl) cannot draw the water level, shading or the x dimension | 1 |
| two cones (iceberg at t=0, height 40 m radius 30 m, and inner dashed cone at time t with height h and radius r) with callout labels - mathematics_cone draws a single cone only | 1 |
| projectile with mid-trajectory point P, velocity components 40 m/s horizontal and 30 m/s vertical at P, and 250 m drop to A - physics_projectile_motion cannot label components at an intermediate point or the drop dimension, and OA is unlabelled | 1 |
| triangular-prism water trough (right-isosceles cross-section, 150 cm long) with bold internal water-surface parallelogram at depth h - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| triangular-prism water trough with bold internal water-surface parallelogram at depth h cm - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| right-angled triangle OPB with point A on OB joined to P, angle APB labelled θ and OP labelled x (OA=3 m, AB=1 m in cropped text) - no type draws a chord from a point on a side to the opposite vertex except altitudes/medians/bisectors in triangle_centers; custom would exceed 8 primitives including the right-angle mark | 1 |
| two intersecting circles (large and small) with common chord ZY and points B, X - mathematics_circle draws a single circle only (X and bottom point labels are also cropped) | 1 |
| projectile landing at T on an inclined road, with road angle α to the horizontal, θ between velocity V and the road, distance r along the road and a dashed vertical to the horizontal axis - physics_projectile_motion lands on flat ground or a cliff, with no inclined road | 1 |
| two intersecting circles C1 and C2 meeting at P and Q, with tangent TP at P - mathematics_circle draws a single circle only | 1 |
| shaded region bounded by y=e^(2x), the y-axis, dashed y=e^2 and dashed x=1 - coordinate_grid cannot shade a region bounded by a curve plus several lines and cannot label the e^2 tick | 1 |
| lighthouse combined plan/elevation with east and north direction arrows, angles θ and φ, height h and distance d - no type fits; custom would exceed 8 primitives with angle arcs | 1 |
| two intersecting/touching circles with points P, R, T - mathematics_circle draws a single circle only (left and bottom labels are also cropped) | 1 |
| Phase-4 visual — renderer adds spurious point E and segments not in source (tangent diagram) | 1 |
| sand-bunker profile 8 m wide and 1 m deep with ball at the bottom centre, velocity arrow 12 m/s at angle α and edge point A - no bunker/profile type and the profile equation is not printed | 1 |
| shaded area under y=2 sin^-1 x from 0 to 1/2 bounded by the axes and dashed x=1/2 - coordinate_grid cannot shade a region bounded by a curve plus axes/dashed line (multi-condition inequalities with a curve are unsupported) | 1 |
| symbolic parabola x^2=4ay with S(0,a), chord PQ, tangent at Q meeting vertical through P at R - symbolic a/p/q coordinates unsupported (P and R labels also cropped) | 1 |
| symbolic parabola x^2=4ay with S(0,a), chord PQ through the focus, tangent at Q meeting the vertical through P at R - symbolic a/p/q coordinates and point labels such as P(2ap,ap^2) are unsupported | 1 |
| tree across a creek combining plan and elevation (BT=h vertical, AB perpendicular to AC, bank lines, water wiggle marks, 43° and 11° elevation arcs, AC=100 m) - no type fits; custom would exceed 8 primitives | 1 |
| projectile from O at 20 m/s at symbolic angle α hitting a vertical wall 20 m away at height h - physics_projectile_motion has no wall or h/20 m dimensions and α is symbolic | 1 |
| projectile arc with a 10 m vertical marker at an unlabelled distance along the range (range labelled 100 m, velocity V at angle α) - physics_projectile_motion cannot place a mid-trajectory height marker, and V is symbolic | 1 |
| shaded region bounded by y=ln((x-sqrt(x^2-4))/2), the x-axis and vertical line x=e+1/e - coordinate_grid cannot shade a curve-plus-lines region and cannot label the e+1/e tick | 1 |
| two tangent circles touching at A with common tangent ST - mathematics_circle draws a single circle only | 1 |
| symbolic parabola x^2=4ay with tangents at P and Q meeting at T and focus S(0,a) - symbolic a/p/q coordinates such as P(2ap,ap^2) and Q(2aq,aq^2) are unsupported | 1 |
| graph with symbolic x-tick labels -a, 0, a (no numeric value for a printed) and no equation - coordinate_grid tick labels and equations are numeric | 1 |
| two intersecting circles with common chord AB and points on both circles - mathematics_circle draws a single circle only (several point labels cropped) | 1 |
| 3D paraboloid y=(1/4)x^2 shown as a surface of revolution with rim ellipse and inner ellipse at height h - coordinate_grid cannot draw the 3D ellipses and rim dimensions are unlabelled | 1 |
| spatial bearing/elevation diagram with dashed QP (no 3D point type; custom would exceed 8 primitives) | 1 |
| two projectile trajectories from different origins with velocities u and v (projectile type draws one trajectory) | 1 |
| two intersecting circles (circle type draws a single circle) | 1 |
| inverse-trig-shaped curve from (-2,pi/2) to (0,-pi/2) on a pi-scaled y-axis, no equation printed | 1 |
| shaded sand bunker cross-section with 8 m and 1 m dimension lines and a 12 m/s velocity arrow at P | 1 |
| symbolic parabola points P(2ap,ap^2) and Q(2aq,aq^2) with tangents and normals (numeric grid cannot encode symbolic a,p,q) | 1 |
| arcsin-shaped curve from (-3,pi/2) to (3,-pi/2) with dotted axis projections, no equation printed | 1 |
| two touching circles of different sizes with common tangents (circle type draws a single circle) | 1 |
| symbolic parabola x^2=4ay with unspecified points P, Q, R and midpoint M (numeric grid would invent a and coordinates) | 1 |
| spatial diagram of horizontal triangle ABC with vertical pole AD and two right angles at A (no 3D point type; custom exceeds 8 primitives) | 1 |
| two non-parallel lines joined by three dashed vector arrows (parallel-lines type needs parallel lines and a transversal; custom exceeds 8 primitives) | 1 |
| angle alpha at B spans intermediate chord BA (circle renderer labels only adjacent-ray angles); dot angle-marks at A are also unsupported | 1 |
| symbolic parabola point P(2ap,ap^2) with focus S and a tangent-parallel line k (symbolic coordinates a,p) | 1 |
| tan-shaped curve with pi/2 asymptotes and pi/2 tick labels, no equation printed | 1 |
| inverted frustum glass shown in two views, height 10 cm with 3 cm and 4 cm widths (no frustum type) | 1 |
| four-panel MCQ number-line options A-D (number-line type draws one line) | 1 |
| four-panel MCQ graph options A-D (coordinate grid draws one panel) | 1 |
| four-panel MCQ vector-triangle options A-D (no multi-panel vector type) | 1 |
| four-panel MCQ slope-field options A-D (no slope-field type) | 1 |
| shaded region R between y=sinx and y=cos(2x) with a rotation arrow about the x-axis (between-curve shading unsupported) | 1 |
| unlabelled branches of y=g(x) through (-1,0) and (1,0), no equation printed | 1 |
| three-branch curve with cusp at (1/2,0) and asymptotes x=-1 and y=2, no equation printed | 1 |
| shaded region between y=sinx and y=cosx on a pi-scaled x-axis (between-curve shading unsupported) | 1 |
| small shaded region between unlabelled curve y=f(x) and a straight line at the origin, no equations printed | 1 |
| hatched lens between two unlabelled curves f and c meeting at A and B on a grid, no equations printed | 1 |
| unlabelled curve y=f(x) with dashed horizontal asymptotes, no equation printed | 1 |
| paraboloid OMN inside its circumscribing cylinder on axes, with symbolic h and b (no solid-of-revolution type) | 1 |
| ladder/incline diagram with internal segment MC to point M on incline LD, lengths 7, x and y (triangle types draw only the outer triangle or altitudes) | 1 |
| shaded three-dimensional bowl with elliptical rim, dashed inner curve and 2 m height (no bowl type) | 1 |
| shaded diamond between straight lines through (0,2) and an unlabelled curve through (-2,0), (0,-1) and (2,0), no equations printed | 1 |
| trapezoid with diagonals AC and BD marked equal by ticks (trapezoid type has no diagonal tick marks) | 1 |
| shaded region under an unlabelled curve from (-3,top) to (3,0) beside the y-axis, no equation printed | 1 |
| odd-function graph on a squared grid with vertical asymptotes x=-2 and x=2 and points (4,1), (1,-1), no equation printed | 1 |
| triangle with internal segment B-D and ratio points X on AB and Y on AC (triangle types draw only the outer triangle or altitudes) | 1 |
| unlabelled multi-branch graph y=f(x) with dashed asymptotes, no equation printed | 1 |
| unlabelled multi-branch graph y=g(x) with dashed asymptotes, no equation printed | 1 |
| unlabelled graph y=f(x)+g(x) with no equation or labelled intercepts | 1 |
| five vectors from a common origin labelled u and i+j combinations (vector diagram chains vectors tip-to-tail, at most 3) | 1 |
| unlabelled polynomial graph y=P(x) touching the axis at x=-1 and x=2, no equation or degree printed | 1 |
| unlabelled curve with vertical tangent at (0,3pi/2) and x-intercept -1 on a pi-scaled y-axis, no equation printed | 1 |
| five-panel graph set (main y=f(x)/y=g(x) axes plus MCQ options A-D) - coordinate_grid draws one panel | 1 |
| basketball player silhouette shooting to a hoop/backboard with 1.75 m, 3 m and 4.5 m dimensions - physics_projectile_motion has no player or hoop | 1 |
| shaded finite region between y=(x-2)/sqrt(x^2+4), the y-axis and x-axis from 0 to 2 - coordinate_grid cannot shade a bounded curve-plus-axes region | 1 |
| complex figure O-P-A-Q-B-R-C-S with tick marks, internal segments PQ and SR and vector labels u, v, w - no type fits and custom would exceed 8 primitives | 1 |
| projectile landing at T on a shaded 10-degree inclined hill with 25-degree velocity V - physics_projectile_motion lands on flat ground or a cliff only | 1 |
| cone inscribed in its circumscribing sphere with elliptical base, radii r and R, slant l and height dimension 2 - mathematics_cone and mathematics_sphere each draw a single solid only | 1 |
| slope/direction field with marked point (-2,1) (no such type) | 1 |
| graphs y=f(x) and y=g(x) with symbolic x positions a, b, c and dashed verticals at a and c - no equations or numeric axis scale are printed | 1 |
| shaded region R under an unlabelled curve on a grid with a rotation arrow about the y-axis - bounded shading and rotation arrow are unsupported and no equation is printed | 1 |
| hemispherical bowl with stippled water surface, rim radius R, water depth h and Hole label - mathematics_sphere cannot draw the internal water level or h dimension | 1 |
| two projectile trajectories, Particle B horizontal with velocity u from height H and Particle A with velocity v at angle theta - physics_projectile_motion draws one trajectory | 1 |
| two touching circles of radii R and r with centres J and I touching at O, points Q and P and angles 2t and t - mathematics_circle draws a single circle only | 1 |
| vector triangle with point A on CB and internal segment OA labelled a alongside OB=b and OC=ka-2b - triangle types cannot draw an arbitrary cevian to a point on a side, and custom would exceed 8 primitives with all labels | 1 |
| dotted projectile over a pool of water under a Ceiling, launched with velocity u at symbolic angle alpha - physics_projectile_motion has no ceiling or pool | 1 |
| four-panel MCQ graph options (a)-(d) - coordinate_grid draws one panel only | 1 |
| shaded slice of the semicircle y=sqrt(r^2-x^2) between x=r-w and x=r with symbolic r and w - coordinate_grid cannot encode symbolic r/w or shade the bounded slice | 1 |
| stippled regions between unlabelled curves y=f(x) and y=g(x), with dashed projections at x=-3 and x=-1 and vertical lines at x=-4 and x=4 - between-curve shading is unsupported and no equations or y-scale are printed | 1 |
| shaded region R between y=x and y=sin(x) from 0 to pi/2 with a dashed vertical at pi/2 - coordinate_grid cannot shade a finite between-curve region | 1 |
| slope/direction field for dP/dt on P-t axes with points S, T and (0,2000) (no such type) | 1 |
| five arrows from a common origin (r1, r2, u, v solid and dashed v1, v2 connectors) - mathematics_vector_diagram chains at most three vectors tip-to-tail and custom would exceed 8 primitives with all labels | 1 |
| shaded region under an unlabelled curve bounded by the axes and x=1 - bounded shading is unsupported and no equation is printed | 1 |
| triangle ABC with internal segment AD, point M on AD and point X on AC - triangle types draw only the outer triangle or altitudes/medians to side midpoints | 1 |
| four-panel MCQ parabola options A-D - coordinate_grid draws one panel only | 1 |
| coloured slope/direction field on -10 to 10 axes (no such type) | 1 |
| four-panel MCQ graph options A-D - coordinate_grid draws one panel only | 1 |
| shaded regions A above the x-axis and B below it under an unlabelled curve from (0,3) through (2,0) to (3,-1) - finite shading is unsupported and no equation is printed | 1 |
| two horizontal projectiles, U m/s from A and V m/s from B, landing at the same point on the x-axis - physics_projectile_motion draws one trajectory | 1 |
| slope/direction field on a -5 to 5 grid (no such type) | 1 |
| shaded region D bounded by y=e^x+2e^-x, the axes and x=ln4, with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| two particles: A projected from height H with velocity v at angle alpha and B from the ground at distance D with velocity u at angle beta - physics_projectile_motion draws one trajectory | 1 |
| triangle OVU with A on OV, C and D trisecting VU, B on OU, internal segments AD and CB crossing at a right angle, and vectors u and v labelled - triangle types cannot draw these cevians and points, and custom would exceed 8 primitives | 1 |
| quadrilateral ABCD with diagonal BD and vector arrowheads and labels 4i+kj on AD, 5i+j on BD and i-10j on DC - mathematics_trapezoid has a BD diagonal option but no vector arrowheads on sides or diagonal | 1 |
| shaded region bounded by the axes and a curve whose label is cropped (y=ta...), with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| point P on a descending projectile trajectory with a vertical dimension 12a/5 from the ground to P, velocity sqrt(15ag) at symbolic theta - physics_projectile_motion heightMark is only at the peak and cannot dimension a point P on the path | 1 |
| direction field for a logistic differential equation dP/dt on P-t axes (no such type) | 1 |
| shaded region S under y=4/(x(4-x^2)^(1/4)) bounded by x=1, x=sqrt(2) and the x-axis - coordinate_grid cannot shade this bounded region | 1 |
| joined triangles OBC and ACD with A on OC, segments BC and AD crossing at X and side CD - no type draws two crossing triangles with an intersection point X, and custom would exceed 8 primitives | 1 |
| bullet projectile from a shooter silhouette to a clay pigeon intercepted mid-air, 50 m/s at angle alpha, 40 metres horizontal and 30 m/s vertical dotted dimension - physics_projectile_motion has no shooter, pigeon or mid-air endpoint | 1 |
| coloured slope/direction field (no such type) | 1 |
| projectile inside a rectangular room of width w and height h, launched at 5 m/s at 40 degrees from 1.5 m up the left wall to the bottom-right corner - physics_projectile_motion has no room walls or symbolic w/h dimensions | 1 |
| Phase-4 visual — arcsin curve silently not rendered by mathematics_coordinate_grid (equations dropped); axes/dots only | 1 |
| two rotated squares sharing O (OA=2a, OC=2c, OD=2d, OF=2f, angle theta at O) with centre points W and X and dashed midpoint segments CD (midpoint Y) and AF (midpoint Z) - no type draws two squares sharing a vertex with those interior and midpoint points | 1 |
| shaded region bounded by y=sqrt(sin 2x + sin^2 2x), the x-axis and the vertical line x=pi/6 - coordinate_grid cannot shade a region bounded by a curve plus the axes and a vertical line and cannot render the printed equation label | 1 |
| slope/direction field on [-10,10] x [-10,10] (no slope-field type) | 1 |
| two opposed projectile trajectories from points A and B 120 m apart (32 m/s at angle alpha from A and 24 m/s at angle beta from B) with a y-axis at A - physics_projectile_motion draws a single projectile from one origin (the B origin and beta are also cropped at the right edge) | 1 |
| rectangular table with six chair circles (each with a centre dot) on each side labelled Left side and Right Side - mathematics_rectangle draws the table only and custom would exceed 8 primitives | 1 |
| parallelogram OABC with extension of OC beyond C to point D on line D-C-O - mathematics_parallelogram draws a single quadrilateral OABC with no external point on the extension of a side (mid-side vector arrowheads labelled a-tilde on OA and c-tilde on OC are also not drawn) | 1 |
| ellipse with tangent and normal at P meeting the axes at M and N (no ellipse type; implicit conic not supported by coordinate_grid) | 1 |
| ellipse with thick horizontal slice strip between -x1 and x1 and vertical axis x=28 (no ellipse/slice type) | 1 |
| triangle with internal cevians AX and BY, segment XY and interior intersection Z (triangle types draw only outer triangle, altitudes or centres; custom would exceed 8 primitives) | 1 |
| curve y=ln x with unit-width rectangles under the curve, ellipsis dashes and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| curve y=ln x with unit-width rectangles above the curve, ellipsis dashes and variable endpoint n (no rectangles-over-curve type; numeric axis range cannot end at n) | 1 |
| hyperbola x^2/a^2-y^2/b^2=1 with circle x^2+y^2=a^2, tangent at T and perpendicular construction at M (no hyperbola/implicit-conic support) | 1 |
| freehand sketched curve y=f(x) through the origin with turning point (1,1) and no equation or data points in the figure (coordinate_grid encodes equations/points only) | 1 |
| implicit astroid-like curve \|x\|^(1/2)+\|y\|^(1/2)=1 with shaded vertical slice strip at P(x,y) (implicit sqrt curve and slice strip unsupported) | 1 |
| multi-panel solid changing from circular top (radius 2 cm) to elliptical base (4 cm by 3 cm) with elliptical cross-section slice at height h (no tapered ellipse-to-circle solid or multi-panel layout) | 1 |
| open hollow half-cylindrical trough of length l and width 2r showing interior surfaces (solid types draw closed solids; open trough interior unsupported) | 1 |
| shaded 3D cylindrical wedge with small triangular slice ABC on the cylinder, coordinate axes, equation label and a separate 2D right-triangle inset labelled 30 degrees and y | 1 |
| finite shaded region between y=4-x^2 and y=x^2+2x with point A, dashed axis x=-2 and curved rotation arrow (coordinate_grid cannot shade the lens between two curves or draw the rotation arrow) | 1 |
| 3D solid transitioning from circular end radius a to square end PQRS of side 2a over length h, with shaded trapezoidal slice at height x from centre O | 1 |
| cross-section of a ball in a square-based frustum with shaded slice strip KLM, dashed auxiliary lines, centre O, radius R, angle theta and multiple right-angle marks (composite construction unsupported by any single type) | 1 |
| shaded region between a downward parabola and the horizontal line AB, with a curved rotation arrow about the y-axis and no equation or numeric values printed in the figure (coordinate_grid cannot shade between a curve and a line or draw the rotation arrow) | 1 |
| freehand sketched curve y=f(x) crossing the x-axis at x=1, touching at x=3 and peaking near (1.7, 2), with no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| first-quadrant arc of x^2+y^2=a^2 from (0, a) to (a, 0) with horizontal segment LM, L on the y-axis and M on the arc (implicit circle unsupported by coordinate_grid; arc endpoints are the symbolic values a and b) | 1 |
| hyperbola xy=c^2 in the first and third quadrants with tangent at T meeting the y-axis at Q and the x-axis at P, a perpendicular line through T to R on y=x, and a right-angle mark at T (symbolic c; coordinate_grid needs a numeric equation) | 1 |
| curve y=n sin(pi x/(2n)) from O to A(n, n) and B(2n, 0) with unit-width rectangles under the curve at x=1, 2, 3 and n-1 (no rectangles-under-curve type; numeric axis ranges cannot end at the symbolic n and 2n) | 1 |
| right elliptical cone with its top cut off by a plane parallel to the elliptical base, dashed extension to the apex, an elliptical slice at height h and total height 6 (cone type draws a circular cone; no elliptical frustum or dashed apex extension) | 1 |
| rectangular hyperbola xy=9 with chord PM meeting the asymptotes at L and M, where P=(3p, 3/p) is symbolic in p and M's label/coordinate is cropped at the left edge of the image | 1 |
| two intersecting circles with points P, B and N and joining lines, cropped at the bottom edge so the lower arcs and labels are missing (mathematics_circle draws a single circle) | 1 |
| implicit four-cusped curve \|x\|^(1/2)+\|y\|^(1/2)=L^(1/2) symmetric about the axes, with symbolic L and no numeric axis values (four-branch implicit sqrt curve unsupported by coordinate_grid) | 1 |
| circle x^2+(y-2)^2=2^2 centred at C(0, 2) with bold arc PQ, thick segments AP, AB and BQ, and a generic slice line at variable height y (implicit circle and bold region construction unsupported) | 1 |
| frustum solid with trapezoidal faces (bottom edge 10 cm, top edge 2 cm, slant side 8 cm) and depth edges of 3 cm and 7 cm (prism types offer rectangle/triangle/regular bases only; no frustum solid) | 1 |
| finite shaded region between y=1/(x+1) and y=1/(x-5) from the y-axis to x=2, with a curved rotation arrow about the x-axis (coordinate_grid cannot shade the region between two curves or draw the rotation arrow) | 1 |
| ellipse with semi-axes 5 (horizontal) and 4/-4 (diagonal axis) and an inscribed triangle overlapping it, vertices on the ellipse (no ellipse type; implicit conic unsupported by coordinate_grid) | 1 |
| freehand sketched curve y=f(x) with minimum touching (-2, 0), maximum (0, 2) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| circumcircle of ABC with a second inner circle centred at O touching the sides at P, Q and R, and line AO produced to meet the circumcircle at X (mathematics_circle draws a single circle) | 1 |
| hatched disc on Argand (Re/Im) axes centred at (1, 0) with radius 2, marked -1, 1 and 3 on the Re axis (no type hatch-fills a disc locus region; mathematics_circle draws only the outline) | 1 |
| two position vectors OP (labelled P: 6+ai) and OB from the origin O in Argand axes (Im/Re) with a right-angle mark at O (mathematics_vector_diagram chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| rational-looking graph with dashed asymptotes x=-1 and y=1 and intercepts (0, -1) and (1, 0), but no equation printed in the figure (coordinate_grid requires an equation; deriving a fractional-linear form would be guessing) | 1 |
| frustum of a cone (top diameter 10, base diameter 20, total height 10) with a horizontal slice ellipse at height h and radius x (cone type draws a full cone to an apex; no truncated cone or intermediate slice) | 1 |
| shaded region between y=1/x, y=x^2/8 and x=1 (coordinate-grid fill supports one curve only) | 1 |
| shaded circular segment bounded by a diagonal and a horizontal line on x/y axes | 1 |
| shaded region bounded by y=sinx, y=1 and the y-axis (bounded-domain fill) | 1 |
| two overlapping circles (circle type draws one circle) | 1 |
| sideways parabola y^2=4ax, multi-valued in y, with parametric a | 1 |
| ellipse with parametric semi-axes a and b (no ellipse figure type) | 1 |
| ellipse with semi-axes 4 and 3, directrix x=5 and chord (no ellipse figure type) | 1 |
| two Argand panels in one figure with dashed unit circles and Re(z)/Im(z) axes | 1 |
| external triangle with altitude and right angle around a circle, with unlabelled point positions | 1 |
| sideways parabola shaded between its branches up to x=a | 1 |
| shaded circular segment bounded by diagonal y=x-1 and horizontal line y=-1 on axes | 1 |
| two side-by-side panels with shaded semicircle/circle regions | 1 |
| shaded region between line 4x+y=16 and curve y=(x-4)^2 (two-curve fill) | 1 |
| ellipse with tangent and horizontal lines (no ellipse figure type) | 1 |
| two intersecting circles with external points and a tangent (single-circle type) | 1 |
| shaded circular segment bounded by a diagonal and a horizontal line on axes | 1 |
| shaded annulus between concentric circles of radii 1 and 2 (two circles, fill and axes) | 1 |
| two Argand unit-circle panels in one figure with dashed circles and Re(z)/Im(z) axes | 1 |
| horizontal segment from generic point P(x,y) on y=sqrt(x^2-1) to line x=2, with segment height unlabelled | 1 |
| semi-ellipse with parametric semi-axes p and q (no ellipse figure type) | 1 |
| generic rectangles at x=k/n for unspecified n under y=sqrt(1-x^2) | 1 |
| unnamed bell-shaped curve (only peak value 1 shown, no equation in figure) | 1 |
| tilted axes with parabolic segment construction and generic point P(x,y) | 1 |
| hyperbola with generic parameters (quadratic in y, not plottable on coordinate grid) | 1 |
| two intersecting circles (circle type covers a single circle only) | 1 |
| multiple panels in one asset (four locus diagrams A-D) | 1 |
| unnamed wiggly curve with no equation or tick values in figure | 1 |
| multiple panels in one asset (four choice diagrams A-D) | 1 |
| multiple panels in one asset (four small Argand options A-D) | 1 |
| unnamed arch curve with dx strip near x=pi (no equation in figure) | 1 |
| frustum skip-bin solid with internal slice ABCD (no frustum type) | 1 |
| 24 roots labelled A-X around unit circle (unit-circle type labels angles/coords, not root letters) | 1 |
| unnamed f(x) curve with vertical asymptote x=-2 (no equation in figure) | 1 |
| two intersecting circles c and d (circle type covers a single circle only) | 1 |
| generic-parameter parabola 4ay=x^2 and hyperbola xy=c^2 (a and c not numeric in figure) | 1 |
| coordinate axes through origin O not available in parallelogram type (angle arc at P and vertex dots also absent) | 1 |
| region shading + printed equation labels not rendered by mathematics_coordinate_grid; shaded region is the question referent | 1 |
| vertical height dimension diagram (h, H, point P above ground) has no type; custom would exceed 8 primitives | 1 |
| banked-road wedge cross-section with forces N, F, mg and angle alpha (no wedge cross-section type) | 1 |
| multiple panels in one asset (four option graphs A-D) | 1 |
| multiple panels in one asset (four option shapes A-D) | 1 |
| marked point C(1,0) on the Re axis is not encodable in the vector diagram type | 1 |
| shaded semicircular region with dotted rotation axis x=2 and rotation arrow (region bounded by semicircle and diameter cannot be shaded by coordinate grid) | 1 |
| two intersecting circles with dotted construction lines (circle type covers a single circle only) | 1 |
| unnamed two-branch curve approaching the axes (no equation or scale values in figure) | 1 |
| multiple panels in one asset (four damped-oscillation graphs A-D) | 1 |
| multiple panels in one asset (four Argand ray diagrams A-D) | 1 |
| ellipse with equation containing y^2 term (not affine in y, cannot be plotted by coordinate grid) | 1 |
| three tangents to a cropped circle with labelled intersection points C, P, Q (intersection labels are not anchored features of the circle type) | 1 |
| ellipse with focus S and dashed directrix (quadratic in y, not plottable) | 1 |
| unnamed curve with dashed straight asymptote (no equation in figure) | 1 |
| three overlapping circles/ellipses with dashed chords (circle type covers a single circle only) | 1 |
| Argand axes Im(z)/Re(z) not available in triangle type (vertex dots also absent) | 1 |
| centre point S (midpoint of QR) and segment OS with its intersection T in parallelogram OPQR (parallelogram type draws outline and diagonals only; custom would exceed 8 primitives) | 1 |
| coordinate axes through origin O not available in parallelogram type (asset cropped at the left edge through O) | 1 |
| unnamed bell-shaped curve with peak value 1 and axis tick labels but no equation in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| physics_inclined_plane tension arrow + T label silently not rendered | 1 |
| unnamed decreasing curve with unit-width rectangles at x=1 to 4 and n-1 to n, ellipsis dots and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| two panels of rectangles under f(x)=sqrt(x(2-x)) with ellipsis and variable strip width 2/n (no rectangles-under-curve type) | 1 |
| Argand axes and tick labels (0, 1, 2 and -1, -2) plus arg(z-2) and arg(z+2i) angle annotations not available in circle type (single circle through origin, 2 and -2i with right angle at z) | 1 |
| coordinate axes and tick label 1 not available in circle type (points M and N on the line x=1 with vectors u and v and angles alpha and beta are encodable, the axes are not) | 1 |
| shaded unit strip under y=1/x between symbolic x=m and x=m+1 (coordinate_grid needs numeric strip bounds) | 1 |
| long prism subdivided into four cubes with named vertices K, T, L, S, M, R, N, Q, O, P, F (composite and unit-cube types have no vertex-name labels for the subdivisions) | 1 |
| dashed root spokes through origin on a dashed unit circle with a marked exterior point a+ib (label cropped at the top edge); polar and unit-circle spokes have fixed angle offsets and no exterior marked point | 1 |
| 3D coordinate axes with points A and B projected by dashed lines to axis ticks 20, 5, 12 and 10 (no 3D axes type; custom would exceed 8 primitives) | 1 |
| multiple panels in one asset (four Argand arrow options A-D) | 1 |
| midpoint labels M on AB and N on diagonal AC and vector arrowheads at A and C not available in parallelogram type | 1 |
| three partial dashed bisector segments through side points D, E, F meeting at O, with point P on the E segment (triangle-centers reach draws centre-to-side and centre-to-vertex segments only; the segments here extend beyond the sides and stop inside the triangle) | 1 |
| multiple panels in one asset (three line arrangements for n=2, 3 and 4) | 1 |
| vertical wall at distance c with window squares and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| vertical wall at distance c with window squares (middle window cropped at the right edge) and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| double incline at 2theta (left) and theta (right) with blocks m1 and m2 roped over an apex pulley (inclined-plane and pulley types draw a single incline) | 1 |
| two position vectors OP (length 2, angle theta to the Re axis) and OQ (length 1) perpendicular at O in Argand axes Im/Re, handwritten (vector-diagram type chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| compound pulley system with fixed pulley P, movable pulley P1 and masses M, m1, m2 hanging at different levels (pulley types draw a single Atwood or tackle arrangement) | 1 |
| hanging weight on ropes T1 and T2 from C and F with dimension lines d, 2d, l and h and angles theta and phi (no type; custom would exceed 8 primitives) | 1 |
| inner triangle joining corner zB to side points zA=5 (right side) and zC (bottom side) of the square (rectangle type draws outline and full diagonals only; custom would exceed 8 primitives) | 1 |
| coordinate axes through origin O not available in regular-polygon type (pentagon of roots with radii to the vertices and a dotted outline; the axes are not encodable) | 1 |
| extension point F on AB produced beyond B and segment DF meeting BC at E in triangle ABC, with D on AC (triangle type draws only the triangle and its altitudes; custom would exceed 8 primitives) | 1 |
| multiple panels in one asset (four Argand ray options A-D; the ray in D is covered by a black bar at the right edge) | 1 |
| rectangle ABCD cropped at right and bottom (vertices B and C off-image) with midpoints E and F and interior segments DO and OB (rectangle type draws outline and diagonals only) | 1 |
| 3D axes with point P(x1,y1,z1) projected perpendicularly (dashed PQ with right angle at Q) onto the line r=λ(1,3,1) (no 3D projection type) | 1 |
| 3D axes with point T on a line parallel to r=λ(1,3,1) projected perpendicularly (dashed TS with right angle at S) onto r (no 3D projection type) | 1 |
| velocity arrow at B and x dimension double-arrow spanning A to B below the particle points A, B and Start, with a dotted trajectory from Start to B (network diagram draws vertices and edges only; custom would exceed 8 primitives with the point dots) | 1 |
| stipple-shaded exterior of a dashed circular disc centred near (-0.2, 1.4) on ticked axes (implicit-circle exterior shading is unsupported by coordinate_grid) | 1 |
| unnamed curve from O to endpoint E with no equation or tick values in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| i/j unit-vector frame at the foot of the slope and right-angle marks at the foot and at the particle not available in inclined-plane type (forces R, v and mg and angle theta are encodable) | 1 |
| paired anticlockwise/clockwise triangles in one figure (single-triangle types) | 1 |
| stem Venn plus four option Venn panels in one asset | 1 |
| symbolic p,q cubic with rectangle MNAB and shaded region G | 1 |
| four Argand arc panels A-D in one asset | 1 |
| shaded area under unlabelled curve to symbolic endpoint a (1 unit squared label) | 1 |
| balloon with four 1 kg weights (no balloon type) | 1 |
| 3D wireframe with coordinate-labelled points B(x,y,z), C, D, E | 1 |
| hatched disk segment: implicit circle plus half-plane shading, open point at (1,0) | 1 |
| vertical applied force F on incline block (incline applied force only along slope) | 1 |
| regular octagon vertex labels P1-P8 and A (regular polygon auto-letters only) | 1 |
| triangle interior points E,F,P,D with segments EP, FP and side dots | 1 |
| tetrahedron wireframe with interior i,j,k axes at O and midpoints M,N | 1 |
| triangle OAQ with cevians AB, OT, PQ intersecting at R | 1 |
| sphere above magnet with distance dimension x and force labels | 1 |
| symbolic y=cos(kx) with implicit circle and point P(a,b) | 1 |
| parallelogram diagonals to edge points E,F with vector arrows p and q | 1 |
| implicit Argand circle (centre 2, radius 2) with answer options in same asset | 1 |
| four Argand root-location panels A-D in one asset | 1 |
| four Argand locus panels A-D in one asset | 1 |
| pulley joining masses on two perpendicular inclines | 1 |
| tower with height dimension h and balls A and B (projectile type has no tower) | 1 |
| squares on triangle sides with outer labels P,Q,S,R,M, segment QS and tick marks | 1 |
| dashed squares on parallelogram OABC sides with centres W,X,Y,Z | 1 |
| four Argand panels A-D in one asset | 1 |
| four graph panels A-D in one asset | 1 |
| shaded section triangle XYO and edge-vector labels a,b,c on tetrahedron | 1 |
| main Argand diagram plus four option panels in one asset | 1 |
| position vectors OA, OB, OC with coordinate labels on a cuboid | 1 |
| horizontal applied force F on pendulum mass (pendulum forces are tension/weight only) | 1 |
| custom is limited to 8 primitives; figure needs 3 lines, a right-angle marker, point dots and 5 labels | 1 |
| dotted altitude from D to interior foot T is not available in the pyramid type | 1 |
| two opposing inclines with labelled force arrows (normal, tension, friction, gravity) on both blocks | 1 |
| arbitrary cevian feet P, Q, T concurrent at X are not a standard triangle centre | 1 |
| centroid G and midpoints K, L, M are shown without medians, which triangle-centers always draws | 1 |
| Argand axes, circumcircle, dashed diagonals CA/DA and interior points Y, Z cannot be combined in the regular-polygon or circle types | 1 |
| mathematics_circle has no coordinate axes and cannot place arrowheads at the A/B endpoints | 1 |
| vector diagram chains vectors tail-to-tip and has no endpoint labels A, B, O or joining segment BA | 1 |
| labelled interior points T, S, R and 3D coordinate labels on a triangle | 1 |
| stepped shaded blood-pressure regions with printed region labels; coordinate-grid inequalities cannot render stepped labelled regions | 1 |
| open-top hollow container with interior; solid box/prism types do not render a hollow open top | 1 |
| dimension-line labels for 5 cm roof slopes and 11 cm overall altitude cannot be reliably mapped to composite-3d edge keys | 1 |
| Phase-4 visual — mathematics_network_diagram rendered layout scrambled, straight edges cross creating false intersections; original two rounded loop components unreadable in render | 1 |
| unlabelled rectangular grid without axes or numbers; coordinate grid would add axes and scale not in source | 1 |
| clock-time horizontal axis (7 am to 10 am) and leg letters A-F on segments are not supported | 1 |
| pair of similar house-shaped pentagons with dimension arrows and dashed altitude lines; no similar-pentagon type and custom exceeds 8 primitives | 1 |
| semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle | 1 |
| four-point bearing diagram with dashed north line, bold edges and shaded triangle 466 m2 exceeds custom primitive budget | 1 |
| Phase-4 visual — custom pentagons overlap/intersect each other creating a false merged figure (labels collide) vs separate side-by-side originals | 1 |
| hollow funnel profile widening to a stem has no surface-of-revolution type | 1 |
| clock-time horizontal axis labels (8 am to 1 pm) are not supported by numeric-axis renderers | 1 |
| two overlapping right triangles sharing vertex B with dimension line and angle arcs exceed custom 8-primitive budget; no multi-triangle type | 1 |
| earliest-start/earliest-finish number boxes at network nodes are not supported by the network renderer | 1 |
| six-point dam plan with diagonals, 150 degree angle mark and dimension labels exceeds custom 8-primitive budget | 1 |
| dashed cut curve separating Source and C is not supported by the network renderer | 1 |
| airport pictogram artwork with bearing lines and distance labels exceeds custom 8-primitive budget | 1 |
| stacked hemisphere and cylinder diameter/height dimension labels cannot be reliably mapped to composite-3d keys | 1 |
| full weighted network and a second spanning-tree network in one asset; network renderer draws one network | 1 |
| bearing diagram at X with points C, Y and foot P, compass axes, 40 km and 15 km labels and 120 degree arc exceeds custom 8-element budget; no bearing type | 1 |
| clock-time horizontal axis labels (8 am to 12 pm) are not supported by numeric-axis renderers | 1 |
| dashed cut curve across the directed network is not supported by the network renderer | 1 |
| outline with two curved lower edges meeting at a point; polygon/composite types are straight-edged apart from semicircle pieces | 1 |
| rectangle containing a circular sector with centre O inside it, chord PQ on the top edge, arc bulging above the rectangle and 110 degree angle; no rectangle-plus-sector type and circle renderer draws a full circle | 1 |
| named persons (Jo, Kim, Lee, Mal) with paired Before filled-dot and After open-square markers and key; scatter renderer needs numeric x and one marker, dot-plot renderer is a single numeric series | 1 |
| clock-time horizontal axis (10 am to 3 pm) and piecewise legs are not supported by numeric-axis renderers | 1 |
| single and double equal-side tick marks on two independent (non-similar) triangles plus three side labels exceed custom 8-element budget; similar-figures renderer forces a scaled copy of the first triangle | 1 |
| 20-sector numbered roulette wheel (0 to 19) with pointer; pie-chart renderer supports at most 12 sectors and has no pointer | 1 |
| two dot-plot series (Class A and Class B) in one asset; dot-plot renderer supports one series | 1 |
| two scatter series with distinct markers (open squares Female, filled dots Male) and key; scatter renderer supports one marker series | 1 |
| shaded circular segments between pentagon sides and circumcircle and a 72 degree central angle at O; regular-polygon and circle renderers cannot shade those segments | 1 |
| EST/LST data table below the activity network is a second data panel the network renderer cannot encode | 1 |
| four-point bearing quadrilateral at O with distances 67.5 m, 42 m, 40 m, 38 m and bearings 285 and 110 degrees exceeds custom 8-element budget; no bearing type | 1 |
| cube net with pip counts on faces; net renderer has no pip faces and pip circles exceed custom budget | 1 |
| shaded rectangle on an unlabelled fine graph-paper grid whose side lengths are only obtainable by counting squares; no graph-paper area type | 1 |
| dashed cut curve labelled Cut across the directed network is not supported by the network renderer | 1 |
| four shaded spheres inside a transparent square pyramid with dashed height h; pyramid renderer cannot draw interior spheres in a transparent pyramid | 1 |
| stippled inner triangle joining 9:3 points on each outer side, with equal-tick inner sides and six segment labels; no subdivided nested-triangle type and custom exceeds 8 primitives with no stipple fill | 1 |
| uniform magnetic field out of the page (circled dots) with a moving positive charge and velocity arrow | 1 |
| arbitrary piecewise resistance-temperature curve with a steep transition near 4 K | 1 |
| sloped trapezoid force-time graph with S-W point labels and dotted drop lines | 1 |
| smooth curved velocity-time graph (motion-graphs type draws piecewise-linear velocity) | 1 |
| two-panel comparison: projectile at its peak (A) and circular motion about a pivot (B), both 25 m and 20 m/s | 1 |
| two parallel wires with double-headed dimension lines (3.0 m, 0.75 m) and mid-wire current arrowheads | 1 |
| blank graph paper with a fine dotted minor grid (about 10 subdivisions per major square) and no axes | 1 |
| logic-gate network (NAND/NOT/OR gates) with a gate-function key table | 1 |
| labelled points P and Q on a solid trajectory with balls at both ends | 1 |
| unequally spaced X-marked points P-S on the track, plus a detailed car and direction-of-travel annotation | 1 |
| dashed datum guides to the labelled point (3.0 A, 0.7 N) with selective tick labels | 1 |
| arbitrary log-scale atmospheric transmission curve with multiple absorption bands | 1 |
| parallel plates connected to a 1000 V supply with an electron beam entering between them | 1 |
| multiple labelled travel-time curves (P, S, P' and P'') | 1 |
| per-line H-alpha to H-delta labels and wavelength numbers at each line on a stalk axis, with a NOT TO SCALE note | 1 |
| illumination arrows falling on the LDR in the relay circuit | 1 |
| two concentric planetary orbits of radii r and 4r with planets at different angles and direction arrowheads | 1 |
| inclined current-carrying wire in a uniform magnetic field with length and angle dimensioning | 1 |
| uniform magnetic field into the page (crosses) with a positive ion moving between boundary lines M and N | 1 |
| inset linear-fit annotation box giving slope, intercept and correlation | 1 |
| two data series with different markers (circles and squares), two fitted lines and a legend | 1 |
| two stacked arbitrary force-distance curves (gravitational and electrostatic) | 1 |
| op-amp circuit with thermistor divider input and relay-coil output | 1 |
| arbitrary thermistor resistance-temperature curve with unlabelled intermediate values | 1 |
| shaded planet spheres with centre dots and arrowed datum lines marking distance d | 1 |
| arbitrary black-body intensity-wavelength curve (the normal-curve type is a symmetric Gaussian) | 1 |
| roundabout plan with intersecting roads, a dashed circular car path and a top-down car | 1 |
| two dotted concentric orbits with an Earth North-pole marker | 1 |
| perspective parallel conductors with rotated labels and dimension arrows | 1 |
| shaded cladding/glass-fibre layers, point P on the boundary, and a critical-angle arc arrow Ic at the normal (no arc or shaded-fill in custom, and >8 primitives) | 1 |
| logic-circuit network (AND gate, inverter, dashed box X with output, and branched input E); no logic-gate type | 1 |
| 11 equally spaced position dots along a projectile arc with no ground or labels (projectile type caps positions at 8 and draws a ground line and launch ball; custom exceeds 8 primitives) | 1 |
| iron-cored transformer circuit (primary/secondary coils on a core, battery, switch, resistor R and galvanometer G) | 1 |
| arbitrary black-body intensity-wavelength curves at 3000 K, 5000 K and 8000 K with unlabelled peak values | 1 |
| three labelled shaded energy bands (conduction band, dopant level, valence band) with leader arrows; no band type and custom exceeds 8 primitives with no shaded fill | 1 |
| vacuum photoelectric cell (glass envelope, grid at 100 V, metal surface, microammeter and earth in the external circuit) | 1 |
| parallel plates (negative upper, positive lower) separated by 2.0 cm connected to a 49 V supply, with a charged particle suspended midway (plates field setup has fixed opposite sign order and no supply/particle) | 1 |
| rectangular bubble-chamber proton-track sketch with curved diverging tracks (custom lines are straight only and approximating the curves exceeds 8 primitives) | 1 |
| three absorption-spectrum strips with Violet/Blue/Green/Red word labels, source names at right, a NOT TO SCALE box, and broadened fuzzy lines in strip C (line-spectrum strips cannot broaden lines or place source labels at right) | 1 |
| pair of photographic star plates (two 1x1 arcsecond fields of star symbols with star X displaced between plates); many symbols and two panels | 1 |
| arbitrary apparent-magnitude curve over 200 days with unlabelled extrema and a dotted reference line | 1 |
| arbitrary brightness-time curve with labelled dips A, B and C and no numeric axis values | 1 |
| op-amp circuit panel (+/-15 V supplies, Vi/Vo terminals) next to a saturating piecewise-linear transfer graph; no op-amp type | 1 |
| opto-isolator circuit (LED/detector symbol in dashed box, switch S, divider resistors, +10 V/+5 V supplies and logic-gate output G); no opto-isolator or logic-gate type | 1 |
| dashed circular path with centre O, string to point X, D label and three curved direction-of-motion arrows A, B, C at X (circular-motion type draws a single straight velocity arrow) | 1 |
| inclined current-carrying wire (I = 3 A) in a uniform into-page magnetic field (cross grid), with 0.4 m length dimension and 45 degree angle mark | 1 |
| uniform out-of-page magnetic field dot grid with a dashed rotation axis; no charge, wire or field-line setup of the fields type matches | 1 |
| rectangular survey-area map with stations A, B, C at 0, 10, 20 km and a north-south axis; labelled map layout beyond the custom primitive limit | 1 |
| smooth arbitrary elevation-profile curve with X-marked stations A (50 m), B (100 m) and C (50 m) and no distance labels | 1 |
| logic-gate network with gates numbered 1 (NOT), 2 (OR) and 3 (AND) for inputs A, B, C to output Q; no logic-gate type | 1 |
| arbitrary resistance-temperature curve falling steeply from -20 C and levelling near zero, with intermediate values unlabelled | 1 |
| thermistor divider circuit (slashed-rectangle thermistor symbol in series with a fixed resistor across 12 V, output terminals across the resistor); circuit type has resistor/bulb loads only and no output terminals | 1 |
| arbitrary sensor-output voltage-temperature curve rising and levelling near 12 V, with intermediate values unlabelled | 1 |
| mathematics_coordinate_grid equations silently not rendered (empty axes in Phase-4 render) | 1 |
| scientific-method flowchart of eight text stages with a feedback loop from Lack of support to New hypothesis; no flowchart type | 1 |
| negatively charged cylinder (circle of minus signs) above a positively charged plate (+ signs) with a blank region for sketching field lines | 1 |
| negatively charged cylinder above a positively charged plate with point Y between them and a blank field region | 1 |
| substation-transformer-office block diagram with 240 V and 230 A labels (boxes, arrows and labels exceed the custom primitive limit; no block-diagram type) | 1 |
| irregular seismic trace waveforms for a nuclear test and an earthquake with a laboratory credit caption | 1 |
| arbitrary nucleon force-distance curve (repulsive at small distance, attractive minimum, then zero at Z) with unlabelled values | 1 |
| two op-amp circuits (summing and inverting amplifiers with +/-15 V supplies) each with its input waveform graph; no op-amp type | 1 |
| transistor, LED and LDR circuit topology (circuit type supports only resistor/bulb series-parallel loops) | 1 |
| thermistor in parallel in a voltage divider (thermistor load and tapped divider not supported) | 1 |
| generic measured resistance-temperature curve (no functional form readable; equation fitting would be estimated) | 1 |
| silicon-block load (circuit type supports only resistor/bulb loads) | 1 |
| physics_circuit_diagram cannot draw voltmeter branch | 1 |
| plotted data points with labelled line of best fit (point values not on labelled grid intersections) | 1 |
| logarithmic-axis data line (linear coordinate grid only) | 1 |
| operational-amplifier summing circuit topology | 1 |
| two dotted trajectories from a table-mounted launch device (single-trajectory projectile type, no table/device) | 1 |
| four measured extension-mass curves on one axes (no multi-curve data type) | 1 |
| arbitrary numbered absorption-line positions on two spectrum strips (element-preset strips only) | 1 |
| generic binding-energy curve (no generic curve type) | 1 |
| ADC circuit with op-amps and logic gates | 1 |
| physics_circular_motion does not render string line | 1 |
| transformer drawing (no transformer type) | 1 |
| uniform B-field crosses region with charged-particle arc and radius (fields type has no cross-grid trajectory) | 1 |
| measured potential-difference trace with data points (no generic trace type) | 1 |
| generic beta-spectrum curve (no generic curve type) | 1 |
| thermistor and op-amplifier circuit topology | 1 |
| logarithmic measured thermistor curve with plotted points | 1 |
| pendulum with split ring moving in a B-field region between contact positions (pendulum type has no field region or contacts) | 1 |
| parallel-plate field with battery and labelled electron (plates field type has no battery or particle labels) | 1 |
| generic resistance-temperature curve (no generic curve type) | 1 |
| multi-section solar charger circuit with diode and logic (simple loop circuit type only) | 1 |
| rectangular B-field region crossed by an inclined wire at 30 degrees (wire field type draws circular field around a straight wire) | 1 |
| unnumbered magnetic-flux time axes (wave types number their tick axes) | 1 |
| curved charged-particle paths in a cross-field grid with path labels | 1 |
| end-labelled P/S curves with a rounded discontinuity near 2900 km depth | 1 |
| logarithmic HR scatter field with unlabelled regions | 1 |
| stepped eclipse light curve with rounded transitions and unlabelled dip depths | 1 |
| op-amp, thermistor and relay circuit (circuit type supports only simple resistor/bulb loops) | 1 |
| two-panel into-page field cross grids with rings of differing size | 1 |
| tapped potential-divider node with LDR and earth (no Vout tap or earth in circuit type) | 1 |
| logarithmic axes | 1 |
| operational-amplifier triangle symbol | 1 |
| charged plates with particle key (open/filled markers and legend) | 1 |
| square current loop with side current arrows and corner labels (exceeds custom primitive limit) | 1 |
| evacuated photoelectric-tube schematic with curved aluminium surface and collector circuit | 1 |
| two-cannon comparison with shared maximum-height line (projectile type is single-object) | 1 |
| AND/OR/NOT logic-gate symbols | 1 |
| operational-amplifier triangle symbols | 1 |
| triangular waveform with flat zero segment (wave type is sinusoidal) | 1 |
| physics_waves amplitude exceeds source (unrecorded) | 1 |
| multi-panel energy-band gaps with double-headed dimensions | 1 |
| circular and tall narrow loops in cross-field panels | 1 |
| coupled-coil transformer on an iron core with galvanometer | 1 |
| Hertz spark apparatus with coil winding, loop detector and spark labels | 1 |
| trolley, copper plate and suspended magnet track diagram | 1 |
| symbolic/categorical axis labels A-D and v with dashed/dotted guides | 1 |
| symbolic/categorical axis labels A-D, vi and vf with dashed guides | 1 |
| timeline of circles with event names and dates | 1 |
| dual-axis graph with labelled P-wave and density curves | 1 |
| dotted vertex markers + sharp narrow dips misrepresent smooth shallow transits | 1 |
| feedback block diagram with summing junction | 1 |
| bar magnet approaching a copper tube along a labelled path | 1 |
| two independent Earth/Xerus orbit diagrams with satellites | 1 |
| projectile path inside a lift enclosure | 1 |
| motorcycle pictogram, circular-path direction arrows and leader label | 1 |
| coupled coils with AC source and oscilloscope | 1 |
| inverted velocity axis with 'Gradient = -9.8' annotation | 1 |
| uniform into-page cross field with electron beam label | 1 |
| coil with rope mass, DC generator, switch and bulb circuit | 1 |
| two-panel input/output voltage graphs | 1 |
| logic gate symbols (NOT, AND and OR gates) | 1 |
| vertical voltage-range bar with High/Low braces | 1 |
| op-amp, transistor and fan switching circuit | 1 |
| grey screen with open circles A-D and star markers P/Q | 1 |
| transformer and capacitor circuit | 1 |
| triangular current loop in a uniform horizontal field | 1 |
| two-loop transformer circuit with voltmeters V1 and V2 | 1 |
| AC supply feeding a bulb along two long parallel conductors | 1 |
| charged-particle curved path in an into-page cross field labelled B | 1 |
| Earth dipole field loops with equator line and points X/Y | 1 |
| rectangular coil ABCD between magnet poles with dimension lines | 1 |
| shaded Visible band and '5000 K' label on radiation curve | 1 |
| circular conductor loop with voltmeter in an into-page cross field | 1 |
| flux title obscures 0.6 tick label | 1 |
| two-panel inclined compressed spring and horizontal compression diagrams | 1 |
| interleaved solid/dashed electric and magnetic field arrows with key | 1 |
| two-panel hydrogen spectrum and energy-level transition diagram | 1 |
| XOR logic gate symbol with inputs X, Y and output Z | 1 |
| cross-coupled NOR latch logic gates | 1 |
| LDR/LED logic switching circuit | 1 |
| op-amp summing circuit | 1 |
| labelled rectangular block chain (microphone to loudspeaker) | 1 |
| categorical month axis labels Jan-Dec | 1 |
| angled current conductor with length dimension in uniform B field | 1 |
| hatched band-gap diagrams X and Y | 1 |
| parallel plates wired to a 1000 V battery with electron beam | 1 |
| electron circular path in a uniform out-of-page dot field | 1 |
| Michelson-Morley interferometer layout with mirrors and beamsplitter | 1 |
| metal names along photoelectric lines with threshold-axis circles | 1 |
| segment fit adds spurious oscillation | 1 |
| three dimensioned parallel current wires (no three-wire type; exceeds custom limit) | 1 |
| successive-position dots along a parabola ending at labelled point P (projectile type adds ground, path and velocity arrow) | 1 |
| two side-by-side displacement/velocity graphs sharing a time axis | 1 |
| two-panel light curves (binary star and Type I Cepheid panels with separate axes) | 1 |
| logarithmic period axis with inverted absolute-magnitude axis | 1 |
| beta-spectrum curve with Emax endpoint label (no generic spectrum-curve type) | 1 |
| logarithmic transistor-count axis | 1 |
| coupled coils on a solid iron rod with switch, cell and galvanometer (no transformer-on-core type) | 1 |
| hatched polariser ovals with vertical and diagonal shading (exceeds custom limit) | 1 |
| double-slit maxima diagram with 1 mm slit, 0.3 m screen distance and 0.08 m fringe spacing (ray type is lens/mirror only) | 1 |
| two lamp-loop circuits in an into-page cross field joined P-Q (fields type has no lamp loops) | 1 |
| transformer with solid iron core, AC supply and resistive load (circuit type has no transformer) | 1 |
| perpendicular E and B sine waves from an oscillating charge (waves type draws a single wave) | 1 |
| rectangular current loop between N/S poles with corner labels W X Y Z, battery and P-Q axis (exceeds custom limit) | 1 |
| fan thrust measured by a spring balance (spring-scale type is an instrument reading only) | 1 |
| spurious kink dot | 1 |
| uniform into-page cross field with proton and alpha-particle entry arrows (fields type has no cross-grid region) | 1 |
| graduated protractor on a car roof with a hanging mass on a light string (pendulum type has no protractor) | 1 |
| directed decay arrows between nuclide points U, R and Q (coordinate-grid segments have no arrowheads) | 1 |
| Metal X and Metal Y labels at the ends of two parallel photoelectric lines | 1 |
| uniform rightward field lines with rod PQ lying on a dashed circular path (wire field type draws concentric circles) | 1 |
| boxed Model X and Model Y labels on two crossing intensity curves | 1 |
| alpha-source, beryllium barrier and unknown-radiation arrows with labels (exceeds custom limit) | 1 |
| custom apparatus disjointed, X/Y/Z labels lost | 1 |
| truncated d dimension line | 1 |
| truncated 2d dimension line | 1 |
| jagged stellar spectrum trace with Y leader arrows to selected absorption lines | 1 |
| energy-level transition arrows labelled W, X, Y and Z (Bohr type draws orbit rings; exceeds custom limit) | 1 |
| twin spring-suspended conductors forming an AC-supply/lamp loop labelled X and Y (exceeds custom limit) | 1 |
| evacuated chamber with internal plates, starting mass dot and external switch/cell wiring (exceeds custom limit) | 1 |
| glass bulb with sample and electrode wired to a variable DC supply and galvanometer G (circuit type is simple loops only) | 1 |
| particle trajectory around cylinder in B-field cross grid | 1 |
| ten minor grid subdivisions per major line | 1 |
| proton midway between plates with twin 6 cm dimensions | 1 |
| data table beside the KE graph | 1 |
| radioisotope source and curved ray trajectory | 1 |
| wire between facing N and S pole faces | 1 |
| elliptical orbit with star at focus | 1 |
| wall and rebound velocity v | 1 |
| simultaneous electric and magnetic fields with charged particle | 1 |
| curved charged-particle paths in magnetic field | 1 |
| double-slit wavefront arcs | 1 |
| blackbody intensity curve with unnumbered y-axis | 1 |
| Ra/Th labels on decay-chain plot | 1 |
| circled-plus particle, field label and landing point X | 1 |
| circled-plus particle, field label and landing point Y | 1 |
| transformer core with switch and X/Y ring components | 1 |
| two smooth acceleration curves for different speeds | 1 |
| circular path with candidate arrows W X Y Z at P | 1 |
| two trajectories (dropped P and projectile Q) | 1 |
| four labelled rod-length curves W X Y Z | 1 |
| rotating conductor in into-page magnetic field | 1 |
| Li/Mg/Ag labels at line ends | 1 |
| absorption curve with labelled dips W X Y Z | 1 |
| dimensioned electron gun, plates and screen | 1 |
| no phase offset (sine starts at zero, source curve starts at its maximum at t = 0); voltage amplitude has no labelled numeric scale | 1 |

### B-not-converted per course

| course | B not converted |
|---|---:|
| biology-2017 | 2 |
| chemistry-2017 | 4 |
| mathematics-extension-1 | 3 |
| mathematics-extension-2 | 12 |
| physics-2017 | 25 |
| studies-of-religion-2 | 1 |

Per-course C breakdown by reason group:

| course | reason_group | count |
|---|---|---:|
| ancient-history-2017 | photograph/map/artwork/source excerpt/complex figure | 20 |
| biology-2017 | photograph/map/artwork/source excerpt/complex figure | 22 |
| biology-2017 | unreadable value | 3 |
| biology-2017 | feature gap: four-panel figure with two series (dots with curve and triangles) per panel on a log-dose axis | 1 |
| biology-2017 | feature gap: custom pedigree key wording (Yellow/Orange) and custom individual labels I/II | 1 |
| biology-2017 | feature gap: three smooth hormone series distinguished by line style with legend | 1 |
| biology-2017 | feature gap: four-panel set of line graphs A-D | 1 |
| biology-2017 | feature gap: four separate pedigrees A-D in one figure | 1 |
| biology-2017 | feature gap: three genotype series with distinct markers and fitted curves | 1 |
| biology-2017 | feature gap: LH test-strip diagram with labelled control/test/stop lines | 1 |
| biology-2017 | feature gap: three age-group series with distinct markers and legend | 1 |
| biology-2017 | feature gap: two founder couples (the mating partner's parents are also shown) | 1 |
| biology-2017 | feature gap: eight-panel ray-diagram table with tree, lens and eye shapes | 1 |
| biology-2017 | feature gap: four dialysis panels with continuous urea-concentration gradients | 1 |
| biology-2017 | feature gap: annotation arrows and text for the 1991/2007/2013 programs below the axis | 1 |
| biology-2017 | feature gap: two stacked graphs, the upper with dual axes and multiple series | 1 |
| biology-2017 | feature gap: four-panel set of exponential graphs A-D | 1 |
| biology-2017 | feature gap: amino-acid chain of eight circles (custom would exceed 8 primitives) | 1 |
| biology-2017 | feature gap: two series distinguished by solid/dotted line style with legend | 1 |
| biology-2017 | feature gap: chromosome gene map with gene boxes and mutation crosses (no gene-map type; custom would exceed 8 primitives) | 1 |
| biology-2017 | feature gap: four separate pedigrees 1-4 in one figure | 1 |
| biology-2017 | feature gap: flowchart of labelled boxes joined by bent arrows | 1 |
| chemistry-2017 | photograph/map/artwork/source excerpt/complex figure | 19 |
| chemistry-2017 | unreadable value | 9 |
| chemistry-2017 | feature gap: no continuous UV-absorbance spectrum curve type | 5 |
| chemistry-2017 | feature gap: no forward/reverse rate-vs-time graph type | 4 |
| chemistry-2017 | feature gap: no 13C NMR spectrum type | 2 |
| chemistry-2017 | feature gap: polymer bracket/subscript-n notation and aromatic ring circle not supported | 1 |
| chemistry-2017 | feature gap: no multi-series line graph type for the three unnumbered yield curves | 1 |
| chemistry-2017 | feature gap: no continuous-curve plot type; scatter plot renders points only | 1 |
| chemistry-2017 | feature gap: mass-spectrum custom peak list capped at 6 peaks by the renderer; figure shows about 19 peaks | 1 |
| chemistry-2017 | feature gap: log-scale x-axis with two marker series and legend not supported | 1 |
| chemistry-2017 | feature gap: polymer continuation (stub) bonds at truncated chain ends not supported | 1 |
| chemistry-2017 | feature gap: no 13C NMR spectrum type for the lower panel | 1 |
| chemistry-2017 | feature gap: diprotic two-jump titration curve not supported by the single-equivalence titration type | 1 |
| chemistry-2017 | feature gap: gas-syringe type renders the syringe only, with no conical flask, stopper or tubing assembly | 1 |
| chemistry-2017 | feature gap: no proton NMR spectrum type | 1 |
| chemistry-2017 | feature gap: no multi-line ΔH/TΔS-vs-temperature graph type | 1 |
| chemistry-2017 | feature gap: no multi-curve pH-vs-time graph type with key | 1 |
| chemistry-2017 | feature gap: no two-curve continuous UV spectrum graph with legend type | 1 |
| chemistry-2017 | feature gap: no piecewise-linear continuous graph type; scatter plot renders points only | 1 |
| chemistry-2017 | feature gap: polymer continuation bonds at truncated chain ends not supported | 1 |
| chemistry-2017 | feature gap: no four-curve species-fraction-vs-pH graph type with legend | 1 |
| chemistry-2017 | feature gap: reaction arrow and empty product box not supported by structure editor; custom replica of the full H layout would exceed 8 primitives | 1 |
| chemistry-2017 | feature gap: two-step pAg curve with two equivalence jumps at about 25 and 50 mL; titration type draws a single equivalence curve | 1 |
| chemistry-2017 | feature gap: KEY legend (solid forward / dashed reverse) and symbolic t axis tick unsupported; also two discontinuous rate curves | 1 |
| chemistry-2017 | feature gap: three named structures in stacked panels (butan-2-one, butanal, 2-methylpropanal); structure editor draws one structure with no per-panel names | 1 |
| chemistry-2017 | feature gap: three-curve A2/B2/AB2 amount graph with KEY legend and change at 8 min; equilibrium-graph presets do not include this stoichiometry or species labels | 1 |
| chemistry-2017 | no type fits | 1 |
| chemistry-2017 | feature gap: two-step (diprotic) titration curve with rises near 20 and 40 mL; titration type draws a single equivalence curve | 1 |
| chemistry-2017 | feature gap: reduction arrow and label between two skeletal structures unsupported | 1 |
| chemistry-2017 | feature gap: table of three structures with molar-mass row and blank answer row unsupported | 1 |
| chemistry-2017 | feature gap: reaction arrow between two full-display structures unsupported | 1 |
| chemistry-2017 | feature gap: bracketed carboxylate with terminal O-; structure editor implicit-H logic would add an H to the terminal oxygen and has no charge/bracket support | 1 |
| chemistry-2017 | feature gap: symbolic time-axis labels t0, t1, t2 unsupported (numeric ticks only); curve ends at t1 tick | 1 |
| design-and-technology | photograph/map/artwork/source excerpt/complex figure | 2 |
| design-and-technology | feature gap: mathematics_bar_graph cannot render an unnumbered Low-High axis with gridlines (numeric ticks would add 0-6 labels absent from the source, and suppressing ticks also removes the gridlines); bar values have no labelled numeric scale | 1 |
| earth-environmental-science | photograph/map/artwork/source excerpt/complex figure | 40 |
| earth-environmental-science | feature gap: multiple series with shaded uncertainty bands and distinct markers | 2 |
| earth-environmental-science | unreadable value | 2 |
| earth-environmental-science | feature gap: icons, title/subtitles and long region labels not supported by venn type | 1 |
| earth-environmental-science | feature gap: two-way table does not wrap long text cells (single-line truncated) | 1 |
| earth-environmental-science | feature gap: irregular multi-station seismogram waveforms | 1 |
| earth-environmental-science | feature gap: floating range bars above zero on an unnumbered time axis | 1 |
| earth-environmental-science | feature gap: dual-axis dense time series with guideline | 1 |
| earth-environmental-science | feature gap: partial/clipped shaded circular arcs | 1 |
| earth-environmental-science | feature gap: joined annual line series with separate trend and dashed missing segment | 1 |
| earth-environmental-science | feature gap: five measuring cylinders in one experiment (single-cylinder type) | 1 |
| earth-environmental-science | feature gap: dual qualitative Low-High axes (reef health left, resilience right) | 1 |
| earth-environmental-science | feature gap: curve joining scatter data points | 1 |
| earth-environmental-science | feature gap: discontinuous curve ending in a vertical drop arrow on unnumbered qualitative axes | 1 |
| earth-environmental-science | feature gap: hysteresis loop with dashed directional arrows on unnumbered qualitative axes | 1 |
| economics-2011 | feature gap: business_cycle cannot mark arbitrary labelled points X and Y on the falling limb with an X-to-Y arrow; it labels peaks/troughs/phases only, always draws a dashed trend line (absent in original), and draws repeating cycles rather than one peak flattening out | 1 |
| economics-2011 | feature gap: economics_ad_as numbers the original curve AD1 and the shifted curve AD2, so it cannot render the original's plain AD shifting left to a curve labelled AD1 | 1 |
| economics-2011 | feature gap: no type renders a labelled solid fixed-exchange-rate horizontal line at 0.50; economics_supply_demand control lines are dashed, unlabelled and full-width, and y-axis ticks 0.50/0.75/1.00 with an unnumbered quantity axis are not jointly supported | 1 |
| economics-2011 | feature gap: no type renders a labelled solid world-price horizontal line at $5; economics_supply_demand control lines are dashed and unlabelled ('World price' text at the line end cannot be shown) | 1 |
| economics-2011 | feature gap: no type renders the labelled solid World line at P4 together with long labels 'S (domestic)' / 'S (including quota)' and a point marked X at their intersection; supply-shift numbering (S1/S2) and dashed tax curves do not match | 1 |
| economics-2011 | feature gap: no type renders the labelled solid World line at $20 plus dotted guides at $10/$30/$40 and at quantities 100-700; supply_demand guides are drawn only at the single equilibrium point | 1 |
| economics-2011 | feature gap: no type renders dotted guides/labels at the non-equilibrium intersections P3/Q1 (and the P0 line at Q2); the tax analogue in economics_supply_demand marks only equilibrium and taxed-equilibrium points, and draws the shifted (social cost) curve dashed | 1 |
| engineering-studies | photograph/map/artwork/source excerpt/complex figure | 66 |
| engineering-studies | unreadable value | 3 |
| engineering-studies | feature gap: two side-by-side before/after rectification V-t panels in one figure | 1 |
| engineering-studies | feature gap: logic-gate symbols (NOR bubble gate and AND gate) driven by labelled switches wired to a lamp | 1 |
| engineering-studies | feature gap: paired plan and elevation views of a stayed pole in one figure | 1 |
| engineering-studies | feature gap: uniformly distributed load over the whole beam span, with 2 m/5 m/1 m segment dimensions and labelled reactions | 1 |
| engineering-studies | feature gap: radio circuit components: tapped inductor coil, variable capacitor, diode A and shunt capacitor B driving a speaker | 1 |
| engineering-studies | feature gap: curved aerofoil outline with a 10-degree resultant-force arc (no curve/arc support in custom) | 1 |
| engineering-studies | feature gap: body-centred cubic unit cell: wireframe cube with atoms at eight corners and one at the centre | 1 |
| engineering-studies | feature gap: inclined force F on a simply supported beam between named pin support L and roller support R | 1 |
| engineering-studies | feature gap: paired plan/elevation orthographic views of points A-D with a third-angle projection symbol | 1 |
| engineering-studies | feature gap: logic-gate symbols NAND, NOR and AND fed by digital inputs A and B | 1 |
| engineering-studies | feature gap: belt-drive layout: tangent belt runs around three pulleys X/Y/Z, centre marks, radius leaders and a rotation arrow | 1 |
| engineering-studies | feature gap: bar side elevation with vertical diameter dimension line, rotated tolerance label and hatched broken end | 1 |
| engineering-studies | feature gap: curved aerofoil outline with lift and airflow arrows and Pressure 1/Pressure 2 labels | 1 |
| engineering-studies | feature gap: compound two-bar lever linkage joined by a vertical link, with 100/200 dimension spans | 1 |
| engineering-studies | feature gap: cyclist pictogram at the top of the incline and point labels A/B (inclined-plane objects are block/ball/cart only) | 1 |
| engineering-studies | feature gap: hollow pillar elevation with a 3 kN downward force arrow on top and a reaction arrow at the base | 1 |
| engineering-studies | feature gap: hatched annulus cross-section with double-headed diameter dimension lines for 32 and 28 mm | 1 |
| engineering-studies | feature gap: three-sheave block and tackle (six rope parts, beyond the tackle strand limit) with a labelled free-end effort E | 1 |
| engineering-studies | feature gap: long-short chain-line dash pattern (custom dashed lines are uniformly short dashes) | 1 |
| engineering-studies | feature gap: mixed topology with no source: two 100 ohm resistors in parallel, in series with a third 100 ohm resistor | 1 |
| engineering-studies | feature gap: isometric transition piece with labelled faces X, Y, W and Z | 1 |
| engineering-studies | feature gap: four voltage-time graph panels (Graphs 1-4) in one figure | 1 |
| engineering-studies | feature gap: two side-by-side bracket states with force F acting at W in one and at X in the other | 1 |
| engineering-studies | feature gap: resultant reaction R into the plane plus applied force P angled away from the plane surface | 1 |
| engineering-studies | feature gap: numbered logic gates 1, 2 and 3 between labelled input and output boxes | 1 |
| engineering-studies | feature gap: dimensioned three-lobed fidget-spinner top view with R16/R28 arcs, 60-degree force Q and 20 N resistance | 1 |
| engineering-studies | feature gap: bolt side elevation with hex head and 50/36/7 dimension lines | 1 |
| engineering-studies | feature gap: parallel dashed offset outline around a solid outline with a curved end (custom polygons cannot be dashed) | 1 |
| engineering-studies | feature gap: bridge rectifier: four diodes in a diamond, AC source and + and - output terminals | 1 |
| engineering-studies | feature gap: venturi tube outline with two pressure-gauge symbols P1 and P2 teed into the lower wall | 1 |
| engineering-studies | feature gap: shock absorber damper body with eye ends, dashed extended position, force F and 90 mm/120 mm length dimensions | 1 |
| engineering-studies | feature gap: paired tensile specimens before and during load, with CSA values and axial force arrows | 1 |
| engineering-studies | feature gap: laminated timber beam with lamination lines on its faces and 2100/250/90 external dimension lines | 1 |
| engineering-studies | feature gap: lattice tower truss with two repeater transmitters mounted on its members | 1 |
| engineering-studies | feature gap: lamp hung on two cables between posts 5 m apart, at 70 degrees and 50 degrees to the posts | 1 |
| engineering-studies | feature gap: applied force P acting at angle phi to the plane surface, with the phi arc marked | 1 |
| engineering-studies | feature gap: logic-gate symbols AND, OR and NOR with inputs A, B, C, D and output Z | 1 |
| engineering-studies | feature gap: hatched riveted-joint section through two plates with formed rivet heads top and bottom | 1 |
| engineering-studies | feature gap: Warren truss with roller support A, pin support B, labelled member C and applied loads | 1 |
| engineering-studies | feature gap: pin-jointed three-member section with break lines and a rotated Member 3 label | 1 |
| engineering-studies | feature gap: gear pair with toothed profiles: Gear 1 driving 80 teeth meshing with Gear 2 driven 25 teeth | 1 |
| engineering-studies | feature gap: transistor and LED symbols with Input A/B terminals (circuit loads are resistor/bulb only) | 1 |
| engineering-studies | feature gap: 2 ohm plus 1 ohm series branch in parallel with 3 ohm, in series with ammeter (mixed topology) | 1 |
| engineering-studies | feature gap: inclined force F on a pin-and-roller simply supported beam marked TO SCALE (torque loads are vertical only) | 1 |
| engineering-studies | feature gap: diode symbol in series circuit (circuit loads are resistor/bulb only) | 1 |
| engineering-studies | feature gap: toothed profiles of the 15/45/15/60-tooth compound gear train | 1 |
| engineering-studies | feature gap: paired top and front orthographic views of the link plate and pins | 1 |
| engineering-studies | feature gap: four-sheave vertical block-and-tackle with labelled effort E and load L (tackle renderer is horizontal with no effort label) | 1 |
| engineering-studies | feature gap: top view plus two side orthographic views of the watch casing at SCALE 1:1 | 1 |
| engineering-studies | feature gap: AS 1100 line-type table with numbered headings and continuous/dashed/chain/break lines | 1 |
| engineering-studies | feature gap: shaded pin and plates with d and t dimension lines and block force arrows (faithful custom exceeds 8 primitives) | 1 |
| engineering-studies | feature gap: near-vertical lever with 1100/100/75 dimensions to ground level, pivot below ground and horizontal 250 N effort (lever renderer is horizontal) | 1 |
| engineering-studies | feature gap: three sectioned hole features with hatching and centrelines (countersunk, spotfaced, counterbored) | 1 |
| engineering-studies | feature gap: pin and roller supports plus downward Force at C (network diagram has no support symbols or external load arrow) | 1 |
| engineering-studies | feature gap: paired top and front orthographic views with corner line 1-a | 1 |
| engineering-studies | feature gap: tall end-post frame with R_L/R_R labels, segmented 2 m/2 m/1 m dimension line and hanging child/adult silhouettes | 1 |
| engineering-studies | feature gap: AND/AND/NAND logic-gate symbols fed by three labelled input switches driving a warning light | 1 |
| engineering-studies | feature gap: 60-degree angle arc at the ladder foot and brick-course wall (custom primitives have no arc) | 1 |
| engineering-studies | feature gap: pin/roller support reactions with magnitudes and angles, tonne loads, car pictogram and completion table | 1 |
| engineering-studies | feature gap: partial left view plus SECTION A-A orthographic drawings to be completed | 1 |
| engineering-studies | feature gap: hatched shear-force diagram with SF, 0, + and - axis labels and vertical support-boundary lines | 1 |
| engineering-studies | feature gap: tapered tube with two pressure-gauge dials A and B and low/high-velocity flow arrows | 1 |
| engineering-studies | feature gap: top, front and side orthographic views of the router in one figure | 1 |
| engineering-studies | feature gap: 10 ohm resistor in the main series line with 20 ohm and 25 ohm in parallel (mixed topology) | 1 |
| engineering-studies | feature gap: pin/roller supports, 200 N load at B and angled 150 N load at D with member annotation on AB | 1 |
| engineering-studies | feature gap: aircraft pictogram with large arcs a, b and c and offset double arrow d between flight-path and chord dashed lines | 1 |
| engineering-studies | feature gap: three stacked data/carrier/modulated waveform strips with shaded segments (waves renderer draws a single wave) | 1 |
| engineering-studies | feature gap: torque renderer does not render load label A (tiny double-headed arrow); roller support circles also lost | 1 |
| engineering-studies | feature gap: fan-shaped top view with triangular front and side views and end-view projection symbol | 1 |
| english-advanced | photograph/map/artwork/source excerpt/complex figure | 13 |
| english-standard | photograph/map/artwork/source excerpt/complex figure | 3 |
| enterprise-computing | feature gap: no UI form type; custom (max 8 primitives) cannot encode textboxes, radio buttons, calendar icon and annotations | 1 |
| enterprise-computing | feature gap: no DFD type; network diagram has uniform point vertices and straight weighted edges, not process/entity/store shapes with curved labelled flows | 1 |
| geography | photograph/map/artwork/source excerpt/complex figure | 46 |
| geography | unreadable value | 3 |
| geography | feature gap: ternary plot | 2 |
| geography | feature gap: dual-axis climate chart combining a temperature line with rainfall columns | 1 |
| geography | feature gap: logarithmic y-axis joined-line graph (scatter plots are linear with no join) | 1 |
| geography | feature gap: radar/spider chart with two polygons | 1 |
| geography | feature gap: layered cross-section profile with ice/land/ocean fills | 1 |
| geography | feature gap: four smooth cross-section profiles in separate panels | 1 |
| geography | feature gap: transect strip with stippled/hatched patterned segments and pattern key | 1 |
| geography | feature gap: six-row annotated stacked bars (bn sub-labels, callout, source note); renderer squashes bottom rows | 1 |
| geography | feature gap: categorical-axis curve changing from solid to dashed with an arrowhead | 1 |
| geography | feature gap: irregular freeform ecosystem patch shapes in two panels | 1 |
| geography | feature gap: radius-scaled proportional wedge chart with inset world map | 1 |
| geography | feature gap: disjoint smooth elevation profile with a missing B-C segment | 1 |
| geography | feature gap: dual-axis climate chart with precipitation columns and two temperature lines | 1 |
| geography | feature gap: boxed node labels for a directed food web (network vertices are dots with names truncated to 12 characters) | 1 |
| geography | feature gap: ternary plot with population-scaled symbols | 1 |
| geography | feature gap: population pyramid with back-to-back male/female age bars | 1 |
| geography | feature gap: square-area cartogram with a choropleth potential colour scale | 1 |
| geography | feature gap: dual-axis climate chart with highest/lowest-on-record bands | 1 |
| geography | feature gap: meteogram combining wind barbs, daylight shading and dual temp/rain scales | 1 |
| hospitality | photograph/map/artwork/source excerpt/complex figure | 4 |
| hospitality | feature gap: custom has no curved outlines for the two cup bodies and handles and cannot faithfully render the shaded liquid layers within 8 primitives | 1 |
| hospitality | feature gap: custom has no ellipses or curves for the glass foot and tumbler base rim and cannot render the shaded glass artwork | 1 |
| industrial-technology | photograph/map/artwork/source excerpt/complex figure | 40 |
| industrial-technology | feature gap: transformer coil loops are overlapping ellipses (custom has no ellipse/curve primitive and the loops would exceed 8 primitives) | 1 |
| industrial-technology | feature gap: logic-gate symbols (NOT triangle with output bubble and semicircular AND gate) driven by labelled switches A and B wired to lamp Z (no gate/arc primitives, over 8 custom primitives) | 1 |
| industrial-technology | feature gap: isometric stepped block with an elliptical hole in its top face and a bottom notch (no ellipse primitive, over 8 face/edge primitives) | 1 |
| industrial-technology | feature gap: four orthographic option panels with hidden dashed lines, circles and centre lines in one figure (over 8 primitives) | 1 |
| industrial-technology | feature gap: three pulley views in one figure (top view circles with centre lines, side groove section and isometric elliptical 3D view) | 1 |
| industrial-technology | feature gap: boxed-eave section with crossed batten blocks, brick pier hatching and Member X leader over 8 primitives (hatching unsupported) | 1 |
| industrial-technology | feature gap: stippled concrete footing section with a thick dashed outline and leader A (stipple pattern and thick dashed line unsupported) | 1 |
| industrial-technology | feature gap: paired front and side orthographic views with dimensions (diameter 25, square 10, 33 CRS, 50, 45, 30, 25) and centre lines in one figure | 1 |
| industrial-technology | feature gap: two-part perspective construction (diamond plan, Eye level/CV/Picture plane line, vertical to Ground line with SP, and step front elevation) in one figure | 1 |
| industrial-technology | feature gap: exploded isometric timber rails with elliptical dowel holes and cylindrical dowels (no ellipse primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: isometric open hinge with elliptical screw holes and a cylindrical pin barrel (no ellipse primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: long diagonal rod with loop handle and blade plus two magnified circular details C and H with cross-hatched bands (over 8 primitives) | 1 |
| industrial-technology | feature gap: transistor symbol in a circle (base bar, collector and emitter leads with arrowhead, and B/C/E labels total 10 custom primitives, over the 8-primitive limit) | 1 |
| industrial-technology | feature gap: four stacked waveform panels A-D each with its own axis, zero label and dashed peak lines (single-wave renderers only, over 8 primitives) | 1 |
| industrial-technology | feature gap: mixed topology with no source: 10 ohm series resistor feeding a 10/20 ohm parallel pair from a 6 V battery through ammeter A (physics_circuit_diagram is series-only or all-parallel) | 1 |
| industrial-technology | feature gap: long-short chain-line dash pattern (custom dashed lines are uniformly short dashes) | 1 |
| industrial-technology | feature gap: paired top and side orthographic views (rectangles divided into three strips) with a Front view label in one figure (over 8 primitives) | 1 |
| industrial-technology | feature gap: dimensioned isometric flange plate and boss with elliptical holes and diameter 30/20/5, 50, 12 and 3 mm fillet annotations (no ellipse primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: isometric hollow T-pipe with concentric elliptical pipe ends and a Light source leader arrow (no ellipse/curve primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: conical cutter with a curved rotation arrow (no curve/arc support in custom) above a sectioned workpiece with a flared conical hole | 1 |
| industrial-technology | feature gap: hatched L-shaped button section with threaded screw and Table top/Rail labels (hatching unsupported, over 8 primitives) | 1 |
| industrial-technology | feature gap: dense fuse and relay box diagram with dozens of numbered relays and fuses with printed ampere values (over 8 primitives) | 1 |
| industrial-technology | feature gap: four tyre-tread panels with curved tread outlines and wavy groove curves (no curve support, over 8 groove primitives) | 1 |
| industrial-technology | feature gap: side view of a striped oval component on a printed circuit board with bent lead, solder blobs and four leader labels (no oval primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: paired plan view (centre lines and stepped cutting plane A-A through two holes) and hatched section view in one figure (hatching unsupported) | 1 |
| industrial-technology | feature gap: isometric stepped block with dashed hidden lines, elliptical holes, NOT TO SCALE text and a Front view arrow (no ellipse primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: four orthographic option panels with dashed hidden lines, centre lines and a circle in one figure (over 8 primitives) | 1 |
| industrial-technology | feature gap: dual-edge scale rule (1:5 millimetre scale on top, 1:50 metre scale below) with dozens of graduations and scale numbers (length-reading renderers draw a single ruler with a measured object) | 1 |
| industrial-technology | feature gap: dimensioned flat plan plate (hexagonal hole, long slot, small hole and side V-notches) with 100, X and 20 dimension lines (over 8 primitives) | 1 |
| industrial-technology | feature gap: paired side and plan orthographic views of a crank-arm plate with diameter 70, R24, R20, R12, 100, 40, 28 and 20 dimensions and centre lines in one figure | 1 |
| industrial-technology | feature gap: exploded isometric shaft, bush and housing with diameter 16/20/10 dimensions, centre distances and section line A-A (ellipses, over 8 primitives) | 1 |
| industrial-technology | feature gap: hammering process diagram with a wavy uneven sheet edge (no curve support in custom) between hammer and ball stake | 1 |
| industrial-technology | feature gap: three petal outlines numbered 1-3 distinguished by grey fills and outline weights (no petal-curve or grey-fill support in custom) | 1 |
| industrial-technology | feature gap: mixed topology with no source: 20 K and 10 K parallel pair in series with 15 K and 980 resistors, a lamp and an open switch (physics_circuit_diagram is series-only or all-parallel) | 1 |
| industrial-technology | feature gap: isometric stepped and notched block needs 9 or more face/edge custom primitives (over the 8-primitive limit) | 1 |
| industrial-technology | feature gap: four orthographic option panels with internal divisions and dashed lines in one figure (over 8 primitives) | 1 |
| industrial-technology | feature gap: joined wall/door elevation — custom primitives render disjointed, joins/proportions wrong | 1 |
| industrial-technology | feature gap: wall and footing section with hatched wall leaves, stippled footing and slab, and Ground level/Slab labels (hatch and stipple patterns unsupported) | 1 |
| industrial-technology | feature gap: house floor plan with room fixtures, wall breaks and 5500/1820/1730/1630/2530/2740 mm dimensions (over 8 primitives) | 1 |
| industrial-technology | feature gap: dimensioned isometric L-shaped block with circular boss and holes shown as ellipses and 110/50/56, diameter 36/16 annotations (no ellipse primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: micrometer barrel close-up with 0-5 mm sleeve graduations and thimble 30 datum line (length-reading strip and whole-instrument renderers show boxed scales with 0/5-style labels, not this cylindrical barrel) | 1 |
| industrial-technology | feature gap: dimensioned isometric open steel box and lid (500/300/250 with 20 and 15 folded-seam dimensions) over 8 primitives | 1 |
| industrial-technology | feature gap: isometric U-channel mitre box with angled and vertical saw slots in both walls (9 or more face/slot primitives) | 1 |
| industrial-technology | feature gap: four rectangular panels filled with tooth, crosshatch, curved-line and diagonal-line surface patterns (pattern fills unsupported, over 8 primitives) | 1 |
| industrial-technology | feature gap: four circuit panels A-D with different series/parallel resistor topologies in one figure (single-circuit renderer only) | 1 |
| industrial-technology | feature gap: bridge rectifier: four diodes in a diamond, AC source and + and - output terminals | 1 |
| industrial-technology | feature gap: four isolated resistor-symbol options in one figure (single-circuit renderer only; custom would need 4 rectangles, 8 leads, 3 arrows/lines and 4 labels, over 8 primitives) | 1 |
| industrial-technology | feature gap: NAND and OR logic-gate outlines with curved wires, 1/0 input boxes, shaded lamp and X junction (no gate or arc primitives, over 8 custom primitives) | 1 |
| industrial-technology | feature gap: four option sheets each containing three orthographic views of the stepped block (over 8 custom primitives in one figure) | 1 |
| industrial-technology | feature gap: four cube option drawings A-D in one figure (12 face polygons plus 4 labels, over 8 custom primitives) | 1 |
| industrial-technology | feature gap: hex bolt head defined by curved chamfer arcs and cropped at the head top/bottom (no curve primitive in custom) | 1 |
| industrial-technology | feature gap: dimensioned bent pipe with curved bend, dashed hidden bore, flange and dimensions 150, 120, 50, 44 and 2 holes diameter 12 (no curve primitive, over 8 primitives) | 1 |
| industrial-technology | feature gap: four option pairs each with concentric end-view circles, centre lines and a trapezoidal side view in one figure (over 8 custom primitives) | 1 |
| industrial-technology | feature gap: two separate solids (gradient-shaded sphere and cuboid) side by side in one figure, cuboid cropped at the bottom (single-solid renderers; separate unmounted solids unsupported) | 1 |
| industrial-technology | feature gap: four option solids combining sphere and cuboid with curved spherical faces and cut-outs in one figure (over 8 custom primitives) | 1 |
| industrial-technology | feature gap: three orthographic views labelled A-I with SCALE 1:1 text, viewing arrow and right side view cropped at the right edge (over 8 primitives in one figure) | 1 |
| industrial-technology | feature gap: dimensioned isometric machine part with elliptical boss and bore, keyway, semicircular cut-out, section arrows A-A and dimensions 32, 22, R14, 37, 28 and 4 (no ellipse primitive, over 8 primitives) | 1 |
| mathematics-advanced | photograph/map/artwork/source excerpt/complex figure | 40 |
| mathematics-advanced | unreadable value | 35 |
| mathematics-advanced | feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges | 4 |
| mathematics-advanced | feature gap: semicircular bump from (4,3) to (8,3) cannot be drawn as an implicit-circle equation row in coordinate_grid; dashed guide lines also unsupported | 1 |
| mathematics-advanced | feature gap: semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle and has no external 16 cm dimension line | 1 |
| mathematics-advanced | feature gap: shaded normal region bounded by symbolic z; normal_curve regions require a numeric bound | 1 |
| mathematics-advanced | feature gap: finite shaded region bounded by a line, an unlabelled hyperbola-like curve, the x-axis and x=4; coordinate_grid cannot shade a region between two curves cut by a vertical line | 1 |
| mathematics-advanced | feature gap: two side-by-side panels in one image; single coordinate-grid renderer cannot render two panels and neither curve equation is labelled | 1 |
| mathematics-advanced | feature gap: drawn arch matches neither printed equation (line y=2x+3 or parabola y=x^2); arch equation is unlabelled | 1 |
| mathematics-advanced | feature gap: implicit circle x^2+y^2=2 with triangle legs on the y-axis and top edge to (1,1); coordinate_grid cannot plot the implicit circle and unit_circle triangle foot is on the x-axis | 1 |
| mathematics-advanced | feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the circular segment radius/angle are absent from the image (only in alt_text/stem) | 1 |
| mathematics-advanced | feature gap: blank unlabelled axes in an official-figure frame; no scale or labels to encode without inventing axis ranges, and the mountain/bearing points and values are absent from the image (only in alt_text/stem) | 1 |
| mathematics-extension-1 | unreadable value | 50 |
| mathematics-extension-1 | photograph/map/artwork/source excerpt/complex figure | 38 |
| mathematics-extension-1 | feature gap: slope/direction field (no such type) | 15 |
| mathematics-extension-1 | feature gap: four-panel MCQ graph options (a)-(d) at the top of the page - coordinate_grid draws one panel only | 2 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with point P(2ap,ap^2), tangent meeting axes at R and T, and rectangle point Q - coordinate_grid cannot use symbolic a/p or label symbolic coordinate points | 1 |
| mathematics-extension-1 | feature gap: golf projectile from a tee to a hole on a raised green with flag and 50 m elevation - physics_projectile_motion has no tee, green, flag or raised landing surface | 1 |
| mathematics-extension-1 | feature gap: inverted conical vessel (apex down) with shaded water surface at depth h - mathematics_cone is apex-up only and cannot draw the internal water ellipse or the external 30 cm / h cm dimension lines | 1 |
| mathematics-extension-1 | feature gap: triangular-prism roof - mathematics_prism cannot draw the face diagonal FC across the rectangular face (the B vertex label is also cropped at the bottom edge) | 1 |
| mathematics-extension-1 | feature gap: mathematics_triangle_centers (orthocenter) draws the three altitudes and feet P, Q, R meeting at T, but cannot draw the dashed segment PQ joining the feet, and cannot dash only the AR altitude | 1 |
| mathematics-extension-1 | feature gap: spiral of successive right-angled triangles with dashed hypotenuses, right-angle marks and labels 12 cm, 9 cm, x - no spiral type exists and custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with focal chord PQ through S(0,a), midpoint M and directrix point N - symbolic a/p/q coordinates and labels are unsupported | 1 |
| mathematics-extension-1 | feature gap: hemispherical bowl with stippled water surface at depth x cm - mathematics_sphere (hemisphere/bowl) cannot draw the water level, shading or the x dimension | 1 |
| mathematics-extension-1 | feature gap: two cones (iceberg at t=0, height 40 m radius 30 m, and inner dashed cone at time t with height h and radius r) with callout labels - mathematics_cone draws a single cone only | 1 |
| mathematics-extension-1 | feature gap: projectile with mid-trajectory point P, velocity components 40 m/s horizontal and 30 m/s vertical at P, and 250 m drop to A - physics_projectile_motion cannot label components at an intermediate point or the drop dimension, and OA is unlabelled | 1 |
| mathematics-extension-1 | feature gap: triangular-prism water trough (right-isosceles cross-section, 150 cm long) with bold internal water-surface parallelogram at depth h - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| mathematics-extension-1 | feature gap: triangular-prism water trough with bold internal water-surface parallelogram at depth h cm - mathematics_prism cannot draw the internal water surface or h dimension | 1 |
| mathematics-extension-1 | feature gap: right-angled triangle OPB with point A on OB joined to P, angle APB labelled θ and OP labelled x (OA=3 m, AB=1 m in cropped text) - no type draws a chord from a point on a side to the opposite vertex except altitudes/medians/bisectors in triangle_centers; custom would exceed 8 primitives including the right-angle mark | 1 |
| mathematics-extension-1 | feature gap: two intersecting circles (large and small) with common chord ZY and points B, X - mathematics_circle draws a single circle only (X and bottom point labels are also cropped) | 1 |
| mathematics-extension-1 | feature gap: projectile landing at T on an inclined road, with road angle α to the horizontal, θ between velocity V and the road, distance r along the road and a dashed vertical to the horizontal axis - physics_projectile_motion lands on flat ground or a cliff, with no inclined road | 1 |
| mathematics-extension-1 | feature gap: two intersecting circles C1 and C2 meeting at P and Q, with tangent TP at P - mathematics_circle draws a single circle only | 1 |
| mathematics-extension-1 | feature gap: shaded region bounded by y=e^(2x), the y-axis, dashed y=e^2 and dashed x=1 - coordinate_grid cannot shade a region bounded by a curve plus several lines and cannot label the e^2 tick | 1 |
| mathematics-extension-1 | feature gap: lighthouse combined plan/elevation with east and north direction arrows, angles θ and φ, height h and distance d - no type fits; custom would exceed 8 primitives with angle arcs | 1 |
| mathematics-extension-1 | feature gap: two intersecting/touching circles with points P, R, T - mathematics_circle draws a single circle only (left and bottom labels are also cropped) | 1 |
| mathematics-extension-1 | feature gap: Phase-4 visual — renderer adds spurious point E and segments not in source (tangent diagram) | 1 |
| mathematics-extension-1 | feature gap: sand-bunker profile 8 m wide and 1 m deep with ball at the bottom centre, velocity arrow 12 m/s at angle α and edge point A - no bunker/profile type and the profile equation is not printed | 1 |
| mathematics-extension-1 | feature gap: shaded area under y=2 sin^-1 x from 0 to 1/2 bounded by the axes and dashed x=1/2 - coordinate_grid cannot shade a region bounded by a curve plus axes/dashed line (multi-condition inequalities with a curve are unsupported) | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with S(0,a), chord PQ, tangent at Q meeting vertical through P at R - symbolic a/p/q coordinates unsupported (P and R labels also cropped) | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with S(0,a), chord PQ through the focus, tangent at Q meeting the vertical through P at R - symbolic a/p/q coordinates and point labels such as P(2ap,ap^2) are unsupported | 1 |
| mathematics-extension-1 | feature gap: tree across a creek combining plan and elevation (BT=h vertical, AB perpendicular to AC, bank lines, water wiggle marks, 43° and 11° elevation arcs, AC=100 m) - no type fits; custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: projectile from O at 20 m/s at symbolic angle α hitting a vertical wall 20 m away at height h - physics_projectile_motion has no wall or h/20 m dimensions and α is symbolic | 1 |
| mathematics-extension-1 | feature gap: projectile arc with a 10 m vertical marker at an unlabelled distance along the range (range labelled 100 m, velocity V at angle α) - physics_projectile_motion cannot place a mid-trajectory height marker, and V is symbolic | 1 |
| mathematics-extension-1 | feature gap: shaded region bounded by y=ln((x-sqrt(x^2-4))/2), the x-axis and vertical line x=e+1/e - coordinate_grid cannot shade a curve-plus-lines region and cannot label the e+1/e tick | 1 |
| mathematics-extension-1 | feature gap: two tangent circles touching at A with common tangent ST - mathematics_circle draws a single circle only | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with tangents at P and Q meeting at T and focus S(0,a) - symbolic a/p/q coordinates such as P(2ap,ap^2) and Q(2aq,aq^2) are unsupported | 1 |
| mathematics-extension-1 | feature gap: graph with symbolic x-tick labels -a, 0, a (no numeric value for a printed) and no equation - coordinate_grid tick labels and equations are numeric | 1 |
| mathematics-extension-1 | feature gap: two intersecting circles with common chord AB and points on both circles - mathematics_circle draws a single circle only (several point labels cropped) | 1 |
| mathematics-extension-1 | feature gap: 3D paraboloid y=(1/4)x^2 shown as a surface of revolution with rim ellipse and inner ellipse at height h - coordinate_grid cannot draw the 3D ellipses and rim dimensions are unlabelled | 1 |
| mathematics-extension-1 | feature gap: spatial bearing/elevation diagram with dashed QP (no 3D point type; custom would exceed 8 primitives) | 1 |
| mathematics-extension-1 | feature gap: two projectile trajectories from different origins with velocities u and v (projectile type draws one trajectory) | 1 |
| mathematics-extension-1 | feature gap: two intersecting circles (circle type draws a single circle) | 1 |
| mathematics-extension-1 | feature gap: inverse-trig-shaped curve from (-2,pi/2) to (0,-pi/2) on a pi-scaled y-axis, no equation printed | 1 |
| mathematics-extension-1 | feature gap: shaded sand bunker cross-section with 8 m and 1 m dimension lines and a 12 m/s velocity arrow at P | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola points P(2ap,ap^2) and Q(2aq,aq^2) with tangents and normals (numeric grid cannot encode symbolic a,p,q) | 1 |
| mathematics-extension-1 | feature gap: arcsin-shaped curve from (-3,pi/2) to (3,-pi/2) with dotted axis projections, no equation printed | 1 |
| mathematics-extension-1 | feature gap: two touching circles of different sizes with common tangents (circle type draws a single circle) | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola x^2=4ay with unspecified points P, Q, R and midpoint M (numeric grid would invent a and coordinates) | 1 |
| mathematics-extension-1 | feature gap: spatial diagram of horizontal triangle ABC with vertical pole AD and two right angles at A (no 3D point type; custom exceeds 8 primitives) | 1 |
| mathematics-extension-1 | feature gap: two non-parallel lines joined by three dashed vector arrows (parallel-lines type needs parallel lines and a transversal; custom exceeds 8 primitives) | 1 |
| mathematics-extension-1 | feature gap: angle alpha at B spans intermediate chord BA (circle renderer labels only adjacent-ray angles); dot angle-marks at A are also unsupported | 1 |
| mathematics-extension-1 | feature gap: symbolic parabola point P(2ap,ap^2) with focus S and a tangent-parallel line k (symbolic coordinates a,p) | 1 |
| mathematics-extension-1 | feature gap: tan-shaped curve with pi/2 asymptotes and pi/2 tick labels, no equation printed | 1 |
| mathematics-extension-1 | feature gap: inverted frustum glass shown in two views, height 10 cm with 3 cm and 4 cm widths (no frustum type) | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ number-line options A-D (number-line type draws one line) | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ graph options A-D (coordinate grid draws one panel) | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ vector-triangle options A-D (no multi-panel vector type) | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ slope-field options A-D (no slope-field type) | 1 |
| mathematics-extension-1 | feature gap: shaded region R between y=sinx and y=cos(2x) with a rotation arrow about the x-axis (between-curve shading unsupported) | 1 |
| mathematics-extension-1 | feature gap: unlabelled branches of y=g(x) through (-1,0) and (1,0), no equation printed | 1 |
| mathematics-extension-1 | feature gap: three-branch curve with cusp at (1/2,0) and asymptotes x=-1 and y=2, no equation printed | 1 |
| mathematics-extension-1 | feature gap: shaded region between y=sinx and y=cosx on a pi-scaled x-axis (between-curve shading unsupported) | 1 |
| mathematics-extension-1 | feature gap: small shaded region between unlabelled curve y=f(x) and a straight line at the origin, no equations printed | 1 |
| mathematics-extension-1 | feature gap: hatched lens between two unlabelled curves f and c meeting at A and B on a grid, no equations printed | 1 |
| mathematics-extension-1 | feature gap: unlabelled curve y=f(x) with dashed horizontal asymptotes, no equation printed | 1 |
| mathematics-extension-1 | feature gap: paraboloid OMN inside its circumscribing cylinder on axes, with symbolic h and b (no solid-of-revolution type) | 1 |
| mathematics-extension-1 | feature gap: ladder/incline diagram with internal segment MC to point M on incline LD, lengths 7, x and y (triangle types draw only the outer triangle or altitudes) | 1 |
| mathematics-extension-1 | feature gap: shaded three-dimensional bowl with elliptical rim, dashed inner curve and 2 m height (no bowl type) | 1 |
| mathematics-extension-1 | feature gap: shaded diamond between straight lines through (0,2) and an unlabelled curve through (-2,0), (0,-1) and (2,0), no equations printed | 1 |
| mathematics-extension-1 | feature gap: trapezoid with diagonals AC and BD marked equal by ticks (trapezoid type has no diagonal tick marks) | 1 |
| mathematics-extension-1 | feature gap: shaded region under an unlabelled curve from (-3,top) to (3,0) beside the y-axis, no equation printed | 1 |
| mathematics-extension-1 | feature gap: odd-function graph on a squared grid with vertical asymptotes x=-2 and x=2 and points (4,1), (1,-1), no equation printed | 1 |
| mathematics-extension-1 | feature gap: triangle with internal segment B-D and ratio points X on AB and Y on AC (triangle types draw only the outer triangle or altitudes) | 1 |
| mathematics-extension-1 | feature gap: unlabelled multi-branch graph y=f(x) with dashed asymptotes, no equation printed | 1 |
| mathematics-extension-1 | feature gap: unlabelled multi-branch graph y=g(x) with dashed asymptotes, no equation printed | 1 |
| mathematics-extension-1 | feature gap: unlabelled graph y=f(x)+g(x) with no equation or labelled intercepts | 1 |
| mathematics-extension-1 | feature gap: five vectors from a common origin labelled u and i+j combinations (vector diagram chains vectors tip-to-tail, at most 3) | 1 |
| mathematics-extension-1 | feature gap: unlabelled polynomial graph y=P(x) touching the axis at x=-1 and x=2, no equation or degree printed | 1 |
| mathematics-extension-1 | feature gap: unlabelled curve with vertical tangent at (0,3pi/2) and x-intercept -1 on a pi-scaled y-axis, no equation printed | 1 |
| mathematics-extension-1 | feature gap: five-panel graph set (main y=f(x)/y=g(x) axes plus MCQ options A-D) - coordinate_grid draws one panel | 1 |
| mathematics-extension-1 | feature gap: basketball player silhouette shooting to a hoop/backboard with 1.75 m, 3 m and 4.5 m dimensions - physics_projectile_motion has no player or hoop | 1 |
| mathematics-extension-1 | feature gap: shaded finite region between y=(x-2)/sqrt(x^2+4), the y-axis and x-axis from 0 to 2 - coordinate_grid cannot shade a bounded curve-plus-axes region | 1 |
| mathematics-extension-1 | feature gap: complex figure O-P-A-Q-B-R-C-S with tick marks, internal segments PQ and SR and vector labels u, v, w - no type fits and custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: projectile landing at T on a shaded 10-degree inclined hill with 25-degree velocity V - physics_projectile_motion lands on flat ground or a cliff only | 1 |
| mathematics-extension-1 | feature gap: cone inscribed in its circumscribing sphere with elliptical base, radii r and R, slant l and height dimension 2 - mathematics_cone and mathematics_sphere each draw a single solid only | 1 |
| mathematics-extension-1 | feature gap: slope/direction field with marked point (-2,1) (no such type) | 1 |
| mathematics-extension-1 | feature gap: graphs y=f(x) and y=g(x) with symbolic x positions a, b, c and dashed verticals at a and c - no equations or numeric axis scale are printed | 1 |
| mathematics-extension-1 | feature gap: shaded region R under an unlabelled curve on a grid with a rotation arrow about the y-axis - bounded shading and rotation arrow are unsupported and no equation is printed | 1 |
| mathematics-extension-1 | feature gap: hemispherical bowl with stippled water surface, rim radius R, water depth h and Hole label - mathematics_sphere cannot draw the internal water level or h dimension | 1 |
| mathematics-extension-1 | feature gap: two projectile trajectories, Particle B horizontal with velocity u from height H and Particle A with velocity v at angle theta - physics_projectile_motion draws one trajectory | 1 |
| mathematics-extension-1 | feature gap: two touching circles of radii R and r with centres J and I touching at O, points Q and P and angles 2t and t - mathematics_circle draws a single circle only | 1 |
| mathematics-extension-1 | feature gap: vector triangle with point A on CB and internal segment OA labelled a alongside OB=b and OC=ka-2b - triangle types cannot draw an arbitrary cevian to a point on a side, and custom would exceed 8 primitives with all labels | 1 |
| mathematics-extension-1 | feature gap: dotted projectile over a pool of water under a Ceiling, launched with velocity u at symbolic angle alpha - physics_projectile_motion has no ceiling or pool | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ graph options (a)-(d) - coordinate_grid draws one panel only | 1 |
| mathematics-extension-1 | feature gap: shaded slice of the semicircle y=sqrt(r^2-x^2) between x=r-w and x=r with symbolic r and w - coordinate_grid cannot encode symbolic r/w or shade the bounded slice | 1 |
| mathematics-extension-1 | feature gap: stippled regions between unlabelled curves y=f(x) and y=g(x), with dashed projections at x=-3 and x=-1 and vertical lines at x=-4 and x=4 - between-curve shading is unsupported and no equations or y-scale are printed | 1 |
| mathematics-extension-1 | feature gap: shaded region R between y=x and y=sin(x) from 0 to pi/2 with a dashed vertical at pi/2 - coordinate_grid cannot shade a finite between-curve region | 1 |
| mathematics-extension-1 | feature gap: slope/direction field for dP/dt on P-t axes with points S, T and (0,2000) (no such type) | 1 |
| mathematics-extension-1 | feature gap: five arrows from a common origin (r1, r2, u, v solid and dashed v1, v2 connectors) - mathematics_vector_diagram chains at most three vectors tip-to-tail and custom would exceed 8 primitives with all labels | 1 |
| mathematics-extension-1 | feature gap: shaded region under an unlabelled curve bounded by the axes and x=1 - bounded shading is unsupported and no equation is printed | 1 |
| mathematics-extension-1 | feature gap: triangle ABC with internal segment AD, point M on AD and point X on AC - triangle types draw only the outer triangle or altitudes/medians to side midpoints | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ parabola options A-D - coordinate_grid draws one panel only | 1 |
| mathematics-extension-1 | feature gap: coloured slope/direction field on -10 to 10 axes (no such type) | 1 |
| mathematics-extension-1 | feature gap: four-panel MCQ graph options A-D - coordinate_grid draws one panel only | 1 |
| mathematics-extension-1 | feature gap: shaded regions A above the x-axis and B below it under an unlabelled curve from (0,3) through (2,0) to (3,-1) - finite shading is unsupported and no equation is printed | 1 |
| mathematics-extension-1 | feature gap: two horizontal projectiles, U m/s from A and V m/s from B, landing at the same point on the x-axis - physics_projectile_motion draws one trajectory | 1 |
| mathematics-extension-1 | feature gap: slope/direction field on a -5 to 5 grid (no such type) | 1 |
| mathematics-extension-1 | feature gap: shaded region D bounded by y=e^x+2e^-x, the axes and x=ln4, with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| mathematics-extension-1 | feature gap: two particles: A projected from height H with velocity v at angle alpha and B from the ground at distance D with velocity u at angle beta - physics_projectile_motion draws one trajectory | 1 |
| mathematics-extension-1 | feature gap: triangle OVU with A on OV, C and D trisecting VU, B on OU, internal segments AD and CB crossing at a right angle, and vectors u and v labelled - triangle types cannot draw these cevians and points, and custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: quadrilateral ABCD with diagonal BD and vector arrowheads and labels 4i+kj on AD, 5i+j on BD and i-10j on DC - mathematics_trapezoid has a BD diagonal option but no vector arrowheads on sides or diagonal | 1 |
| mathematics-extension-1 | feature gap: shaded region bounded by the axes and a curve whose label is cropped (y=ta...), with a rotation arrow about the x-axis - coordinate_grid cannot shade this bounded region or draw the rotation arrow | 1 |
| mathematics-extension-1 | feature gap: point P on a descending projectile trajectory with a vertical dimension 12a/5 from the ground to P, velocity sqrt(15ag) at symbolic theta - physics_projectile_motion heightMark is only at the peak and cannot dimension a point P on the path | 1 |
| mathematics-extension-1 | feature gap: direction field for a logistic differential equation dP/dt on P-t axes (no such type) | 1 |
| mathematics-extension-1 | feature gap: shaded region S under y=4/(x(4-x^2)^(1/4)) bounded by x=1, x=sqrt(2) and the x-axis - coordinate_grid cannot shade this bounded region | 1 |
| mathematics-extension-1 | feature gap: joined triangles OBC and ACD with A on OC, segments BC and AD crossing at X and side CD - no type draws two crossing triangles with an intersection point X, and custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: bullet projectile from a shooter silhouette to a clay pigeon intercepted mid-air, 50 m/s at angle alpha, 40 metres horizontal and 30 m/s vertical dotted dimension - physics_projectile_motion has no shooter, pigeon or mid-air endpoint | 1 |
| mathematics-extension-1 | feature gap: coloured slope/direction field (no such type) | 1 |
| mathematics-extension-1 | feature gap: projectile inside a rectangular room of width w and height h, launched at 5 m/s at 40 degrees from 1.5 m up the left wall to the bottom-right corner - physics_projectile_motion has no room walls or symbolic w/h dimensions | 1 |
| mathematics-extension-1 | feature gap: Phase-4 visual — arcsin curve silently not rendered by mathematics_coordinate_grid (equations dropped); axes/dots only | 1 |
| mathematics-extension-1 | feature gap: two rotated squares sharing O (OA=2a, OC=2c, OD=2d, OF=2f, angle theta at O) with centre points W and X and dashed midpoint segments CD (midpoint Y) and AF (midpoint Z) - no type draws two squares sharing a vertex with those interior and midpoint points | 1 |
| mathematics-extension-1 | feature gap: shaded region bounded by y=sqrt(sin 2x + sin^2 2x), the x-axis and the vertical line x=pi/6 - coordinate_grid cannot shade a region bounded by a curve plus the axes and a vertical line and cannot render the printed equation label | 1 |
| mathematics-extension-1 | feature gap: slope/direction field on [-10,10] x [-10,10] (no slope-field type) | 1 |
| mathematics-extension-1 | feature gap: two opposed projectile trajectories from points A and B 120 m apart (32 m/s at angle alpha from A and 24 m/s at angle beta from B) with a y-axis at A - physics_projectile_motion draws a single projectile from one origin (the B origin and beta are also cropped at the right edge) | 1 |
| mathematics-extension-1 | feature gap: rectangular table with six chair circles (each with a centre dot) on each side labelled Left side and Right Side - mathematics_rectangle draws the table only and custom would exceed 8 primitives | 1 |
| mathematics-extension-1 | feature gap: parallelogram OABC with extension of OC beyond C to point D on line D-C-O - mathematics_parallelogram draws a single quadrilateral OABC with no external point on the extension of a side (mid-side vector arrowheads labelled a-tilde on OA and c-tilde on OC are also not drawn) | 1 |
| mathematics-extension-2 | photograph/map/artwork/source excerpt/complex figure | 271 |
| mathematics-extension-2 | unreadable value | 41 |
| mathematics-extension-2 | no type fits | 9 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (stem Argand diagram plus four options A-D) | 4 |
| mathematics-extension-2 | feature gap: freehand sketched curve y=f(x) with minimum (-2, 0), maximum (0, 4) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 2 |
| mathematics-extension-2 | feature gap: rectangular hyperbola xy=c^2 (first-quadrant branch) with points A and B, a dashed tangent at B and the ordinate segment at A (symbolic c and schematic point positions; coordinate_grid needs a numeric equation and point coordinates) | 2 |
| mathematics-extension-2 | feature gap: candle, block and wall shadow diagram cropped at the left edge (flame and h1 label cut off), with shaded block H, dashed light ray, dotted horizontal at block-top height and l1/l2/h1 dimension arrows (custom would need more than 8 primitives including the labels) | 2 |
| mathematics-extension-2 | feature gap: axes and tick labels (0, 2, 4 on Re(z)) for a bare circle centred at 2; circle type has no axes | 2 |
| mathematics-extension-2 | feature gap: radius datum (dashed line to centre labelled radius = 500 m) and 2-degree bank angle below the inclined-plane angle minimum | 2 |
| mathematics-extension-2 | feature gap: anchored two-rope construction with dashed projection lines; custom would exceed 8 primitives | 2 |
| mathematics-extension-2 | feature gap: ellipse with tangent and normal at P meeting the axes at M and N (no ellipse type; implicit conic not supported by coordinate_grid) | 1 |
| mathematics-extension-2 | feature gap: ellipse with thick horizontal slice strip between -x1 and x1 and vertical axis x=28 (no ellipse/slice type) | 1 |
| mathematics-extension-2 | feature gap: triangle with internal cevians AX and BY, segment XY and interior intersection Z (triangle types draw only outer triangle, altitudes or centres; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: curve y=ln x with unit-width rectangles under the curve, ellipsis dashes and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| mathematics-extension-2 | feature gap: curve y=ln x with unit-width rectangles above the curve, ellipsis dashes and variable endpoint n (no rectangles-over-curve type; numeric axis range cannot end at n) | 1 |
| mathematics-extension-2 | feature gap: hyperbola x^2/a^2-y^2/b^2=1 with circle x^2+y^2=a^2, tangent at T and perpendicular construction at M (no hyperbola/implicit-conic support) | 1 |
| mathematics-extension-2 | feature gap: freehand sketched curve y=f(x) through the origin with turning point (1,1) and no equation or data points in the figure (coordinate_grid encodes equations/points only) | 1 |
| mathematics-extension-2 | feature gap: implicit astroid-like curve \|x\|^(1/2)+\|y\|^(1/2)=1 with shaded vertical slice strip at P(x,y) (implicit sqrt curve and slice strip unsupported) | 1 |
| mathematics-extension-2 | feature gap: multi-panel solid changing from circular top (radius 2 cm) to elliptical base (4 cm by 3 cm) with elliptical cross-section slice at height h (no tapered ellipse-to-circle solid or multi-panel layout) | 1 |
| mathematics-extension-2 | feature gap: open hollow half-cylindrical trough of length l and width 2r showing interior surfaces (solid types draw closed solids; open trough interior unsupported) | 1 |
| mathematics-extension-2 | feature gap: shaded 3D cylindrical wedge with small triangular slice ABC on the cylinder, coordinate axes, equation label and a separate 2D right-triangle inset labelled 30 degrees and y | 1 |
| mathematics-extension-2 | feature gap: finite shaded region between y=4-x^2 and y=x^2+2x with point A, dashed axis x=-2 and curved rotation arrow (coordinate_grid cannot shade the lens between two curves or draw the rotation arrow) | 1 |
| mathematics-extension-2 | feature gap: 3D solid transitioning from circular end radius a to square end PQRS of side 2a over length h, with shaded trapezoidal slice at height x from centre O | 1 |
| mathematics-extension-2 | feature gap: cross-section of a ball in a square-based frustum with shaded slice strip KLM, dashed auxiliary lines, centre O, radius R, angle theta and multiple right-angle marks (composite construction unsupported by any single type) | 1 |
| mathematics-extension-2 | feature gap: shaded region between a downward parabola and the horizontal line AB, with a curved rotation arrow about the y-axis and no equation or numeric values printed in the figure (coordinate_grid cannot shade between a curve and a line or draw the rotation arrow) | 1 |
| mathematics-extension-2 | feature gap: freehand sketched curve y=f(x) crossing the x-axis at x=1, touching at x=3 and peaking near (1.7, 2), with no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| mathematics-extension-2 | feature gap: first-quadrant arc of x^2+y^2=a^2 from (0, a) to (a, 0) with horizontal segment LM, L on the y-axis and M on the arc (implicit circle unsupported by coordinate_grid; arc endpoints are the symbolic values a and b) | 1 |
| mathematics-extension-2 | feature gap: hyperbola xy=c^2 in the first and third quadrants with tangent at T meeting the y-axis at Q and the x-axis at P, a perpendicular line through T to R on y=x, and a right-angle mark at T (symbolic c; coordinate_grid needs a numeric equation) | 1 |
| mathematics-extension-2 | feature gap: curve y=n sin(pi x/(2n)) from O to A(n, n) and B(2n, 0) with unit-width rectangles under the curve at x=1, 2, 3 and n-1 (no rectangles-under-curve type; numeric axis ranges cannot end at the symbolic n and 2n) | 1 |
| mathematics-extension-2 | feature gap: right elliptical cone with its top cut off by a plane parallel to the elliptical base, dashed extension to the apex, an elliptical slice at height h and total height 6 (cone type draws a circular cone; no elliptical frustum or dashed apex extension) | 1 |
| mathematics-extension-2 | feature gap: rectangular hyperbola xy=9 with chord PM meeting the asymptotes at L and M, where P=(3p, 3/p) is symbolic in p and M's label/coordinate is cropped at the left edge of the image | 1 |
| mathematics-extension-2 | feature gap: two intersecting circles with points P, B and N and joining lines, cropped at the bottom edge so the lower arcs and labels are missing (mathematics_circle draws a single circle) | 1 |
| mathematics-extension-2 | feature gap: implicit four-cusped curve \|x\|^(1/2)+\|y\|^(1/2)=L^(1/2) symmetric about the axes, with symbolic L and no numeric axis values (four-branch implicit sqrt curve unsupported by coordinate_grid) | 1 |
| mathematics-extension-2 | feature gap: circle x^2+(y-2)^2=2^2 centred at C(0, 2) with bold arc PQ, thick segments AP, AB and BQ, and a generic slice line at variable height y (implicit circle and bold region construction unsupported) | 1 |
| mathematics-extension-2 | feature gap: frustum solid with trapezoidal faces (bottom edge 10 cm, top edge 2 cm, slant side 8 cm) and depth edges of 3 cm and 7 cm (prism types offer rectangle/triangle/regular bases only; no frustum solid) | 1 |
| mathematics-extension-2 | feature gap: finite shaded region between y=1/(x+1) and y=1/(x-5) from the y-axis to x=2, with a curved rotation arrow about the x-axis (coordinate_grid cannot shade the region between two curves or draw the rotation arrow) | 1 |
| mathematics-extension-2 | feature gap: ellipse with semi-axes 5 (horizontal) and 4/-4 (diagonal axis) and an inscribed triangle overlapping it, vertices on the ellipse (no ellipse type; implicit conic unsupported by coordinate_grid) | 1 |
| mathematics-extension-2 | feature gap: freehand sketched curve y=f(x) with minimum touching (-2, 0), maximum (0, 2) and x-intercept (2, 0) but no equation in the figure (coordinate_grid encodes equations or discrete points only) | 1 |
| mathematics-extension-2 | feature gap: circumcircle of ABC with a second inner circle centred at O touching the sides at P, Q and R, and line AO produced to meet the circumcircle at X (mathematics_circle draws a single circle) | 1 |
| mathematics-extension-2 | feature gap: hatched disc on Argand (Re/Im) axes centred at (1, 0) with radius 2, marked -1, 1 and 3 on the Re axis (no type hatch-fills a disc locus region; mathematics_circle draws only the outline) | 1 |
| mathematics-extension-2 | feature gap: two position vectors OP (labelled P: 6+ai) and OB from the origin O in Argand axes (Im/Re) with a right-angle mark at O (mathematics_vector_diagram chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: rational-looking graph with dashed asymptotes x=-1 and y=1 and intercepts (0, -1) and (1, 0), but no equation printed in the figure (coordinate_grid requires an equation; deriving a fractional-linear form would be guessing) | 1 |
| mathematics-extension-2 | feature gap: frustum of a cone (top diameter 10, base diameter 20, total height 10) with a horizontal slice ellipse at height h and radius x (cone type draws a full cone to an apex; no truncated cone or intermediate slice) | 1 |
| mathematics-extension-2 | feature gap: shaded region between y=1/x, y=x^2/8 and x=1 (coordinate-grid fill supports one curve only) | 1 |
| mathematics-extension-2 | feature gap: shaded circular segment bounded by a diagonal and a horizontal line on x/y axes | 1 |
| mathematics-extension-2 | feature gap: shaded region bounded by y=sinx, y=1 and the y-axis (bounded-domain fill) | 1 |
| mathematics-extension-2 | feature gap: two overlapping circles (circle type draws one circle) | 1 |
| mathematics-extension-2 | feature gap: sideways parabola y^2=4ax, multi-valued in y, with parametric a | 1 |
| mathematics-extension-2 | feature gap: ellipse with parametric semi-axes a and b (no ellipse figure type) | 1 |
| mathematics-extension-2 | feature gap: ellipse with semi-axes 4 and 3, directrix x=5 and chord (no ellipse figure type) | 1 |
| mathematics-extension-2 | feature gap: two Argand panels in one figure with dashed unit circles and Re(z)/Im(z) axes | 1 |
| mathematics-extension-2 | feature gap: external triangle with altitude and right angle around a circle, with unlabelled point positions | 1 |
| mathematics-extension-2 | feature gap: sideways parabola shaded between its branches up to x=a | 1 |
| mathematics-extension-2 | feature gap: shaded circular segment bounded by diagonal y=x-1 and horizontal line y=-1 on axes | 1 |
| mathematics-extension-2 | feature gap: two side-by-side panels with shaded semicircle/circle regions | 1 |
| mathematics-extension-2 | feature gap: shaded region between line 4x+y=16 and curve y=(x-4)^2 (two-curve fill) | 1 |
| mathematics-extension-2 | feature gap: ellipse with tangent and horizontal lines (no ellipse figure type) | 1 |
| mathematics-extension-2 | feature gap: two intersecting circles with external points and a tangent (single-circle type) | 1 |
| mathematics-extension-2 | feature gap: shaded circular segment bounded by a diagonal and a horizontal line on axes | 1 |
| mathematics-extension-2 | feature gap: shaded annulus between concentric circles of radii 1 and 2 (two circles, fill and axes) | 1 |
| mathematics-extension-2 | feature gap: two Argand unit-circle panels in one figure with dashed circles and Re(z)/Im(z) axes | 1 |
| mathematics-extension-2 | feature gap: horizontal segment from generic point P(x,y) on y=sqrt(x^2-1) to line x=2, with segment height unlabelled | 1 |
| mathematics-extension-2 | feature gap: semi-ellipse with parametric semi-axes p and q (no ellipse figure type) | 1 |
| mathematics-extension-2 | feature gap: generic rectangles at x=k/n for unspecified n under y=sqrt(1-x^2) | 1 |
| mathematics-extension-2 | feature gap: unnamed bell-shaped curve (only peak value 1 shown, no equation in figure) | 1 |
| mathematics-extension-2 | feature gap: tilted axes with parabolic segment construction and generic point P(x,y) | 1 |
| mathematics-extension-2 | feature gap: hyperbola with generic parameters (quadratic in y, not plottable on coordinate grid) | 1 |
| mathematics-extension-2 | feature gap: two intersecting circles (circle type covers a single circle only) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four locus diagrams A-D) | 1 |
| mathematics-extension-2 | feature gap: unnamed wiggly curve with no equation or tick values in figure | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four choice diagrams A-D) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four small Argand options A-D) | 1 |
| mathematics-extension-2 | feature gap: unnamed arch curve with dx strip near x=pi (no equation in figure) | 1 |
| mathematics-extension-2 | feature gap: frustum skip-bin solid with internal slice ABCD (no frustum type) | 1 |
| mathematics-extension-2 | feature gap: 24 roots labelled A-X around unit circle (unit-circle type labels angles/coords, not root letters) | 1 |
| mathematics-extension-2 | feature gap: unnamed f(x) curve with vertical asymptote x=-2 (no equation in figure) | 1 |
| mathematics-extension-2 | feature gap: two intersecting circles c and d (circle type covers a single circle only) | 1 |
| mathematics-extension-2 | feature gap: generic-parameter parabola 4ay=x^2 and hyperbola xy=c^2 (a and c not numeric in figure) | 1 |
| mathematics-extension-2 | feature gap: coordinate axes through origin O not available in parallelogram type (angle arc at P and vertex dots also absent) | 1 |
| mathematics-extension-2 | feature gap: region shading + printed equation labels not rendered by mathematics_coordinate_grid; shaded region is the question referent | 1 |
| mathematics-extension-2 | feature gap: vertical height dimension diagram (h, H, point P above ground) has no type; custom would exceed 8 primitives | 1 |
| mathematics-extension-2 | feature gap: banked-road wedge cross-section with forces N, F, mg and angle alpha (no wedge cross-section type) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four option graphs A-D) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four option shapes A-D) | 1 |
| mathematics-extension-2 | feature gap: marked point C(1,0) on the Re axis is not encodable in the vector diagram type | 1 |
| mathematics-extension-2 | feature gap: shaded semicircular region with dotted rotation axis x=2 and rotation arrow (region bounded by semicircle and diameter cannot be shaded by coordinate grid) | 1 |
| mathematics-extension-2 | feature gap: two intersecting circles with dotted construction lines (circle type covers a single circle only) | 1 |
| mathematics-extension-2 | feature gap: unnamed two-branch curve approaching the axes (no equation or scale values in figure) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four damped-oscillation graphs A-D) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four Argand ray diagrams A-D) | 1 |
| mathematics-extension-2 | feature gap: ellipse with equation containing y^2 term (not affine in y, cannot be plotted by coordinate grid) | 1 |
| mathematics-extension-2 | feature gap: three tangents to a cropped circle with labelled intersection points C, P, Q (intersection labels are not anchored features of the circle type) | 1 |
| mathematics-extension-2 | feature gap: ellipse with focus S and dashed directrix (quadratic in y, not plottable) | 1 |
| mathematics-extension-2 | feature gap: unnamed curve with dashed straight asymptote (no equation in figure) | 1 |
| mathematics-extension-2 | feature gap: three overlapping circles/ellipses with dashed chords (circle type covers a single circle only) | 1 |
| mathematics-extension-2 | feature gap: Argand axes Im(z)/Re(z) not available in triangle type (vertex dots also absent) | 1 |
| mathematics-extension-2 | feature gap: centre point S (midpoint of QR) and segment OS with its intersection T in parallelogram OPQR (parallelogram type draws outline and diagonals only; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: coordinate axes through origin O not available in parallelogram type (asset cropped at the left edge through O) | 1 |
| mathematics-extension-2 | feature gap: unnamed bell-shaped curve with peak value 1 and axis tick labels but no equation in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| mathematics-extension-2 | feature gap: physics_inclined_plane tension arrow + T label silently not rendered | 1 |
| mathematics-extension-2 | feature gap: unnamed decreasing curve with unit-width rectangles at x=1 to 4 and n-1 to n, ellipsis dots and variable endpoint n (no rectangles-under-curve type; numeric axis range cannot end at n) | 1 |
| mathematics-extension-2 | feature gap: two panels of rectangles under f(x)=sqrt(x(2-x)) with ellipsis and variable strip width 2/n (no rectangles-under-curve type) | 1 |
| mathematics-extension-2 | feature gap: Argand axes and tick labels (0, 1, 2 and -1, -2) plus arg(z-2) and arg(z+2i) angle annotations not available in circle type (single circle through origin, 2 and -2i with right angle at z) | 1 |
| mathematics-extension-2 | feature gap: coordinate axes and tick label 1 not available in circle type (points M and N on the line x=1 with vectors u and v and angles alpha and beta are encodable, the axes are not) | 1 |
| mathematics-extension-2 | feature gap: shaded unit strip under y=1/x between symbolic x=m and x=m+1 (coordinate_grid needs numeric strip bounds) | 1 |
| mathematics-extension-2 | feature gap: long prism subdivided into four cubes with named vertices K, T, L, S, M, R, N, Q, O, P, F (composite and unit-cube types have no vertex-name labels for the subdivisions) | 1 |
| mathematics-extension-2 | feature gap: dashed root spokes through origin on a dashed unit circle with a marked exterior point a+ib (label cropped at the top edge); polar and unit-circle spokes have fixed angle offsets and no exterior marked point | 1 |
| mathematics-extension-2 | feature gap: 3D coordinate axes with points A and B projected by dashed lines to axis ticks 20, 5, 12 and 10 (no 3D axes type; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four Argand arrow options A-D) | 1 |
| mathematics-extension-2 | feature gap: midpoint labels M on AB and N on diagonal AC and vector arrowheads at A and C not available in parallelogram type | 1 |
| mathematics-extension-2 | missing asset | 1 |
| mathematics-extension-2 | feature gap: three partial dashed bisector segments through side points D, E, F meeting at O, with point P on the E segment (triangle-centers reach draws centre-to-side and centre-to-vertex segments only; the segments here extend beyond the sides and stop inside the triangle) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (three line arrangements for n=2, 3 and 4) | 1 |
| mathematics-extension-2 | feature gap: vertical wall at distance c with window squares and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| mathematics-extension-2 | feature gap: vertical wall at distance c with window squares (middle window cropped at the right edge) and a horizontal trajectory arrow into the wall (projectile-motion type has no wall) | 1 |
| mathematics-extension-2 | feature gap: double incline at 2theta (left) and theta (right) with blocks m1 and m2 roped over an apex pulley (inclined-plane and pulley types draw a single incline) | 1 |
| mathematics-extension-2 | feature gap: two position vectors OP (length 2, angle theta to the Re axis) and OQ (length 1) perpendicular at O in Argand axes Im/Re, handwritten (vector-diagram type chains vectors tip-to-tail and cannot draw both from the origin; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: compound pulley system with fixed pulley P, movable pulley P1 and masses M, m1, m2 hanging at different levels (pulley types draw a single Atwood or tackle arrangement) | 1 |
| mathematics-extension-2 | feature gap: hanging weight on ropes T1 and T2 from C and F with dimension lines d, 2d, l and h and angles theta and phi (no type; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: inner triangle joining corner zB to side points zA=5 (right side) and zC (bottom side) of the square (rectangle type draws outline and full diagonals only; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: coordinate axes through origin O not available in regular-polygon type (pentagon of roots with radii to the vertices and a dotted outline; the axes are not encodable) | 1 |
| mathematics-extension-2 | feature gap: extension point F on AB produced beyond B and segment DF meeting BC at E in triangle ABC, with D on AC (triangle type draws only the triangle and its altitudes; custom would exceed 8 primitives) | 1 |
| mathematics-extension-2 | feature gap: multiple panels in one asset (four Argand ray options A-D; the ray in D is covered by a black bar at the right edge) | 1 |
| mathematics-extension-2 | feature gap: rectangle ABCD cropped at right and bottom (vertices B and C off-image) with midpoints E and F and interior segments DO and OB (rectangle type draws outline and diagonals only) | 1 |
| mathematics-extension-2 | feature gap: 3D axes with point P(x1,y1,z1) projected perpendicularly (dashed PQ with right angle at Q) onto the line r=λ(1,3,1) (no 3D projection type) | 1 |
| mathematics-extension-2 | feature gap: 3D axes with point T on a line parallel to r=λ(1,3,1) projected perpendicularly (dashed TS with right angle at S) onto r (no 3D projection type) | 1 |
| mathematics-extension-2 | feature gap: velocity arrow at B and x dimension double-arrow spanning A to B below the particle points A, B and Start, with a dotted trajectory from Start to B (network diagram draws vertices and edges only; custom would exceed 8 primitives with the point dots) | 1 |
| mathematics-extension-2 | feature gap: stipple-shaded exterior of a dashed circular disc centred near (-0.2, 1.4) on ticked axes (implicit-circle exterior shading is unsupported by coordinate_grid) | 1 |
| mathematics-extension-2 | feature gap: unnamed curve from O to endpoint E with no equation or tick values in figure (coordinate_grid encodes equations or discrete points only) | 1 |
| mathematics-extension-2 | feature gap: i/j unit-vector frame at the foot of the slope and right-angle marks at the foot and at the particle not available in inclined-plane type (forces R, v and mg and angle theta are encodable) | 1 |
| mathematics-extension-2 | feature gap: paired anticlockwise/clockwise triangles in one figure (single-triangle types) | 1 |
| mathematics-extension-2 | feature gap: stem Venn plus four option Venn panels in one asset | 1 |
| mathematics-extension-2 | feature gap: symbolic p,q cubic with rectangle MNAB and shaded region G | 1 |
| mathematics-extension-2 | feature gap: four Argand arc panels A-D in one asset | 1 |
| mathematics-extension-2 | feature gap: shaded area under unlabelled curve to symbolic endpoint a (1 unit squared label) | 1 |
| mathematics-extension-2 | feature gap: balloon with four 1 kg weights (no balloon type) | 1 |
| mathematics-extension-2 | feature gap: 3D wireframe with coordinate-labelled points B(x,y,z), C, D, E | 1 |
| mathematics-extension-2 | feature gap: hatched disk segment: implicit circle plus half-plane shading, open point at (1,0) | 1 |
| mathematics-extension-2 | feature gap: vertical applied force F on incline block (incline applied force only along slope) | 1 |
| mathematics-extension-2 | feature gap: regular octagon vertex labels P1-P8 and A (regular polygon auto-letters only) | 1 |
| mathematics-extension-2 | feature gap: triangle interior points E,F,P,D with segments EP, FP and side dots | 1 |
| mathematics-extension-2 | feature gap: tetrahedron wireframe with interior i,j,k axes at O and midpoints M,N | 1 |
| mathematics-extension-2 | feature gap: triangle OAQ with cevians AB, OT, PQ intersecting at R | 1 |
| mathematics-extension-2 | feature gap: sphere above magnet with distance dimension x and force labels | 1 |
| mathematics-extension-2 | feature gap: symbolic y=cos(kx) with implicit circle and point P(a,b) | 1 |
| mathematics-extension-2 | feature gap: parallelogram diagonals to edge points E,F with vector arrows p and q | 1 |
| mathematics-extension-2 | feature gap: implicit Argand circle (centre 2, radius 2) with answer options in same asset | 1 |
| mathematics-extension-2 | feature gap: four Argand root-location panels A-D in one asset | 1 |
| mathematics-extension-2 | feature gap: four Argand locus panels A-D in one asset | 1 |
| mathematics-extension-2 | feature gap: pulley joining masses on two perpendicular inclines | 1 |
| mathematics-extension-2 | feature gap: tower with height dimension h and balls A and B (projectile type has no tower) | 1 |
| mathematics-extension-2 | feature gap: squares on triangle sides with outer labels P,Q,S,R,M, segment QS and tick marks | 1 |
| mathematics-extension-2 | feature gap: dashed squares on parallelogram OABC sides with centres W,X,Y,Z | 1 |
| mathematics-extension-2 | feature gap: four Argand panels A-D in one asset | 1 |
| mathematics-extension-2 | feature gap: four graph panels A-D in one asset | 1 |
| mathematics-extension-2 | feature gap: shaded section triangle XYO and edge-vector labels a,b,c on tetrahedron | 1 |
| mathematics-extension-2 | feature gap: main Argand diagram plus four option panels in one asset | 1 |
| mathematics-extension-2 | feature gap: position vectors OA, OB, OC with coordinate labels on a cuboid | 1 |
| mathematics-extension-2 | feature gap: horizontal applied force F on pendulum mass (pendulum forces are tension/weight only) | 1 |
| mathematics-extension-2 | feature gap: custom is limited to 8 primitives; figure needs 3 lines, a right-angle marker, point dots and 5 labels | 1 |
| mathematics-extension-2 | feature gap: dotted altitude from D to interior foot T is not available in the pyramid type | 1 |
| mathematics-extension-2 | feature gap: two opposing inclines with labelled force arrows (normal, tension, friction, gravity) on both blocks | 1 |
| mathematics-extension-2 | feature gap: arbitrary cevian feet P, Q, T concurrent at X are not a standard triangle centre | 1 |
| mathematics-extension-2 | feature gap: centroid G and midpoints K, L, M are shown without medians, which triangle-centers always draws | 1 |
| mathematics-extension-2 | feature gap: Argand axes, circumcircle, dashed diagonals CA/DA and interior points Y, Z cannot be combined in the regular-polygon or circle types | 1 |
| mathematics-extension-2 | feature gap: mathematics_circle has no coordinate axes and cannot place arrowheads at the A/B endpoints | 1 |
| mathematics-extension-2 | feature gap: vector diagram chains vectors tail-to-tip and has no endpoint labels A, B, O or joining segment BA | 1 |
| mathematics-extension-2 | feature gap: labelled interior points T, S, R and 3D coordinate labels on a triangle | 1 |
| mathematics-standard | photograph/map/artwork/source excerpt/complex figure | 47 |
| mathematics-standard | unreadable value | 21 |
| mathematics-standard | source excerpt | 13 |
| mathematics-standard | feature gap: stepped shaded blood-pressure regions with printed region labels; coordinate-grid inequalities cannot render stepped labelled regions | 1 |
| mathematics-standard | feature gap: open-top hollow container with interior; solid box/prism types do not render a hollow open top | 1 |
| mathematics-standard | feature gap: dimension-line labels for 5 cm roof slopes and 11 cm overall altitude cannot be reliably mapped to composite-3d edge keys | 1 |
| mathematics-standard | feature gap: Phase-4 visual — mathematics_network_diagram rendered layout scrambled, straight edges cross creating false intersections; original two rounded loop components unreadable in render | 1 |
| mathematics-standard | feature gap: unlabelled rectangular grid without axes or numbers; coordinate grid would add axes and scale not in source | 1 |
| mathematics-standard | feature gap: clock-time horizontal axis (7 am to 10 am) and leg letters A-F on segments are not supported | 1 |
| mathematics-standard | feature gap: pair of similar house-shaped pentagons with dimension arrows and dashed altitude lines; no similar-pentagon type and custom exceeds 8 primitives | 1 |
| mathematics-standard | feature gap: semicircle (not full circle) with inscribed right triangle and shaded segments; circle renderer draws a full circle | 1 |
| mathematics-standard | feature gap: four-point bearing diagram with dashed north line, bold edges and shaded triangle 466 m2 exceeds custom primitive budget | 1 |
| mathematics-standard | feature gap: Phase-4 visual — custom pentagons overlap/intersect each other creating a false merged figure (labels collide) vs separate side-by-side originals | 1 |
| mathematics-standard | feature gap: hollow funnel profile widening to a stem has no surface-of-revolution type | 1 |
| mathematics-standard | feature gap: clock-time horizontal axis labels (8 am to 1 pm) are not supported by numeric-axis renderers | 1 |
| mathematics-standard | feature gap: two overlapping right triangles sharing vertex B with dimension line and angle arcs exceed custom 8-primitive budget; no multi-triangle type | 1 |
| mathematics-standard | feature gap: earliest-start/earliest-finish number boxes at network nodes are not supported by the network renderer | 1 |
| mathematics-standard | feature gap: six-point dam plan with diagonals, 150 degree angle mark and dimension labels exceeds custom 8-primitive budget | 1 |
| mathematics-standard | feature gap: dashed cut curve separating Source and C is not supported by the network renderer | 1 |
| mathematics-standard | feature gap: airport pictogram artwork with bearing lines and distance labels exceeds custom 8-primitive budget | 1 |
| mathematics-standard | feature gap: stacked hemisphere and cylinder diameter/height dimension labels cannot be reliably mapped to composite-3d keys | 1 |
| mathematics-standard | feature gap: full weighted network and a second spanning-tree network in one asset; network renderer draws one network | 1 |
| mathematics-standard | feature gap: bearing diagram at X with points C, Y and foot P, compass axes, 40 km and 15 km labels and 120 degree arc exceeds custom 8-element budget; no bearing type | 1 |
| mathematics-standard | feature gap: clock-time horizontal axis labels (8 am to 12 pm) are not supported by numeric-axis renderers | 1 |
| mathematics-standard | feature gap: dashed cut curve across the directed network is not supported by the network renderer | 1 |
| mathematics-standard | feature gap: outline with two curved lower edges meeting at a point; polygon/composite types are straight-edged apart from semicircle pieces | 1 |
| mathematics-standard | feature gap: rectangle containing a circular sector with centre O inside it, chord PQ on the top edge, arc bulging above the rectangle and 110 degree angle; no rectangle-plus-sector type and circle renderer draws a full circle | 1 |
| mathematics-standard | feature gap: named persons (Jo, Kim, Lee, Mal) with paired Before filled-dot and After open-square markers and key; scatter renderer needs numeric x and one marker, dot-plot renderer is a single numeric series | 1 |
| mathematics-standard | feature gap: clock-time horizontal axis (10 am to 3 pm) and piecewise legs are not supported by numeric-axis renderers | 1 |
| mathematics-standard | feature gap: single and double equal-side tick marks on two independent (non-similar) triangles plus three side labels exceed custom 8-element budget; similar-figures renderer forces a scaled copy of the first triangle | 1 |
| mathematics-standard | feature gap: 20-sector numbered roulette wheel (0 to 19) with pointer; pie-chart renderer supports at most 12 sectors and has no pointer | 1 |
| mathematics-standard | feature gap: two dot-plot series (Class A and Class B) in one asset; dot-plot renderer supports one series | 1 |
| mathematics-standard | feature gap: two scatter series with distinct markers (open squares Female, filled dots Male) and key; scatter renderer supports one marker series | 1 |
| mathematics-standard | feature gap: shaded circular segments between pentagon sides and circumcircle and a 72 degree central angle at O; regular-polygon and circle renderers cannot shade those segments | 1 |
| mathematics-standard | feature gap: EST/LST data table below the activity network is a second data panel the network renderer cannot encode | 1 |
| mathematics-standard | feature gap: four-point bearing quadrilateral at O with distances 67.5 m, 42 m, 40 m, 38 m and bearings 285 and 110 degrees exceeds custom 8-element budget; no bearing type | 1 |
| mathematics-standard | feature gap: cube net with pip counts on faces; net renderer has no pip faces and pip circles exceed custom budget | 1 |
| mathematics-standard | feature gap: shaded rectangle on an unlabelled fine graph-paper grid whose side lengths are only obtainable by counting squares; no graph-paper area type | 1 |
| mathematics-standard | feature gap: dashed cut curve labelled Cut across the directed network is not supported by the network renderer | 1 |
| mathematics-standard | feature gap: four shaded spheres inside a transparent square pyramid with dashed height h; pyramid renderer cannot draw interior spheres in a transparent pyramid | 1 |
| mathematics-standard | feature gap: stippled inner triangle joining 9:3 points on each outer side, with equal-tick inner sides and six segment labels; no subdivided nested-triangle type and custom exceeds 8 primitives with no stipple fill | 1 |
| modern-history-2017 | photograph/map/artwork/source excerpt/complex figure | 28 |
| music-2-2010 | photograph/map/artwork/source excerpt/complex figure | 101 |
| physics-2017 | photograph/map/artwork/source excerpt/complex figure | 290 |
| physics-2017 | unreadable value | 16 |
| physics-2017 | no type fits | 14 |
| physics-2017 | unreadable value: garbled axis title | 4 |
| physics-2017 | missing asset | 3 |
| physics-2017 | feature gap: three aligned depth panels (density, temperature, seismic velocity) sharing a broken non-uniform depth axis to 5150 km, with shaded/stepped profiles and two velocity curves | 3 |
| physics-2017 | feature gap: logarithmic resistance axis | 3 |
| physics-2017 | feature gap: op-amp circuit with inverting input, feedback resistor and grounded non-inverting input | 2 |
| physics-2017 | feature gap: arbitrary LDR resistance-illumination curve with unlabelled intermediate values | 2 |
| physics-2017 | feature gap: logic-gate network (inverter/OR/AND gates) with a gate-function key | 2 |
| physics-2017 | feature gap: op-amp inverting-amplifier circuits (op-amp symbol with feedback/input resistors, grounded non-inverting input, Vout terminals); no op-amp type | 2 |
| physics-2017 | feature gap: summing op-amp circuit (op-amp symbol with V1/V2 input resistors, 300k feedback, grounded input); no op-amp type | 2 |
| physics-2017 | feature gap: generic plotted potential-energy curve (no generic curve type) | 2 |
| physics-2017 | feature gap: three time-snapshot panels (waves type draws a single wave) | 2 |
| physics-2017 | feature gap: logic gates (no logic-gate figure type) | 2 |
| physics-2017 | feature gap: OR/NOT/AND logic-gate symbols | 2 |
| physics-2017 | feature gap: three parallel current-carrying conductors with dimensioned separations | 2 |
| physics-2017 | unreadable value: cross markers render as literal ???? | 2 |
| physics-2017 | feature gap: open/filled ball markers with key on an unscaled grid | 2 |
| physics-2017 | feature gap: logic gate symbols (NOT gates feeding a NAND gate) | 2 |
| physics-2017 | feature gap: thermistor/diode/relay potential-divider circuit | 2 |
| physics-2017 | feature gap: spurious chord line in custom trajectory | 2 |
| physics-2017 | feature gap: uniform magnetic field out of the page (circled dots) with a moving positive charge and velocity arrow | 1 |
| physics-2017 | feature gap: arbitrary piecewise resistance-temperature curve with a steep transition near 4 K | 1 |
| physics-2017 | feature gap: sloped trapezoid force-time graph with S-W point labels and dotted drop lines | 1 |
| physics-2017 | feature gap: smooth curved velocity-time graph (motion-graphs type draws piecewise-linear velocity) | 1 |
| physics-2017 | feature gap: two-panel comparison: projectile at its peak (A) and circular motion about a pivot (B), both 25 m and 20 m/s | 1 |
| physics-2017 | feature gap: two parallel wires with double-headed dimension lines (3.0 m, 0.75 m) and mid-wire current arrowheads | 1 |
| physics-2017 | feature gap: blank graph paper with a fine dotted minor grid (about 10 subdivisions per major square) and no axes | 1 |
| physics-2017 | feature gap: logic-gate network (NAND/NOT/OR gates) with a gate-function key table | 1 |
| physics-2017 | feature gap: labelled points P and Q on a solid trajectory with balls at both ends | 1 |
| physics-2017 | feature gap: unequally spaced X-marked points P-S on the track, plus a detailed car and direction-of-travel annotation | 1 |
| physics-2017 | feature gap: dashed datum guides to the labelled point (3.0 A, 0.7 N) with selective tick labels | 1 |
| physics-2017 | feature gap: arbitrary log-scale atmospheric transmission curve with multiple absorption bands | 1 |
| physics-2017 | feature gap: parallel plates connected to a 1000 V supply with an electron beam entering between them | 1 |
| physics-2017 | feature gap: multiple labelled travel-time curves (P, S, P' and P'') | 1 |
| physics-2017 | feature gap: per-line H-alpha to H-delta labels and wavelength numbers at each line on a stalk axis, with a NOT TO SCALE note | 1 |
| physics-2017 | feature gap: illumination arrows falling on the LDR in the relay circuit | 1 |
| physics-2017 | feature gap: two concentric planetary orbits of radii r and 4r with planets at different angles and direction arrowheads | 1 |
| physics-2017 | feature gap: inclined current-carrying wire in a uniform magnetic field with length and angle dimensioning | 1 |
| physics-2017 | feature gap: uniform magnetic field into the page (crosses) with a positive ion moving between boundary lines M and N | 1 |
| physics-2017 | feature gap: inset linear-fit annotation box giving slope, intercept and correlation | 1 |
| physics-2017 | feature gap: two data series with different markers (circles and squares), two fitted lines and a legend | 1 |
| physics-2017 | feature gap: two stacked arbitrary force-distance curves (gravitational and electrostatic) | 1 |
| physics-2017 | feature gap: op-amp circuit with thermistor divider input and relay-coil output | 1 |
| physics-2017 | feature gap: arbitrary thermistor resistance-temperature curve with unlabelled intermediate values | 1 |
| physics-2017 | feature gap: shaded planet spheres with centre dots and arrowed datum lines marking distance d | 1 |
| physics-2017 | feature gap: arbitrary black-body intensity-wavelength curve (the normal-curve type is a symmetric Gaussian) | 1 |
| physics-2017 | feature gap: roundabout plan with intersecting roads, a dashed circular car path and a top-down car | 1 |
| physics-2017 | feature gap: two dotted concentric orbits with an Earth North-pole marker | 1 |
| physics-2017 | feature gap: perspective parallel conductors with rotated labels and dimension arrows | 1 |
| physics-2017 | feature gap: shaded cladding/glass-fibre layers, point P on the boundary, and a critical-angle arc arrow Ic at the normal (no arc or shaded-fill in custom, and >8 primitives) | 1 |
| physics-2017 | feature gap: logic-circuit network (AND gate, inverter, dashed box X with output, and branched input E); no logic-gate type | 1 |
| physics-2017 | feature gap: 11 equally spaced position dots along a projectile arc with no ground or labels (projectile type caps positions at 8 and draws a ground line and launch ball; custom exceeds 8 primitives) | 1 |
| physics-2017 | feature gap: iron-cored transformer circuit (primary/secondary coils on a core, battery, switch, resistor R and galvanometer G) | 1 |
| physics-2017 | feature gap: arbitrary black-body intensity-wavelength curves at 3000 K, 5000 K and 8000 K with unlabelled peak values | 1 |
| physics-2017 | feature gap: three labelled shaded energy bands (conduction band, dopant level, valence band) with leader arrows; no band type and custom exceeds 8 primitives with no shaded fill | 1 |
| physics-2017 | feature gap: vacuum photoelectric cell (glass envelope, grid at 100 V, metal surface, microammeter and earth in the external circuit) | 1 |
| physics-2017 | feature gap: parallel plates (negative upper, positive lower) separated by 2.0 cm connected to a 49 V supply, with a charged particle suspended midway (plates field setup has fixed opposite sign order and no supply/particle) | 1 |
| physics-2017 | feature gap: rectangular bubble-chamber proton-track sketch with curved diverging tracks (custom lines are straight only and approximating the curves exceeds 8 primitives) | 1 |
| physics-2017 | feature gap: three absorption-spectrum strips with Violet/Blue/Green/Red word labels, source names at right, a NOT TO SCALE box, and broadened fuzzy lines in strip C (line-spectrum strips cannot broaden lines or place source labels at right) | 1 |
| physics-2017 | feature gap: pair of photographic star plates (two 1x1 arcsecond fields of star symbols with star X displaced between plates); many symbols and two panels | 1 |
| physics-2017 | feature gap: arbitrary apparent-magnitude curve over 200 days with unlabelled extrema and a dotted reference line | 1 |
| physics-2017 | feature gap: arbitrary brightness-time curve with labelled dips A, B and C and no numeric axis values | 1 |
| physics-2017 | feature gap: op-amp circuit panel (+/-15 V supplies, Vi/Vo terminals) next to a saturating piecewise-linear transfer graph; no op-amp type | 1 |
| physics-2017 | feature gap: opto-isolator circuit (LED/detector symbol in dashed box, switch S, divider resistors, +10 V/+5 V supplies and logic-gate output G); no opto-isolator or logic-gate type | 1 |
| physics-2017 | feature gap: dashed circular path with centre O, string to point X, D label and three curved direction-of-motion arrows A, B, C at X (circular-motion type draws a single straight velocity arrow) | 1 |
| physics-2017 | feature gap: inclined current-carrying wire (I = 3 A) in a uniform into-page magnetic field (cross grid), with 0.4 m length dimension and 45 degree angle mark | 1 |
| physics-2017 | feature gap: uniform out-of-page magnetic field dot grid with a dashed rotation axis; no charge, wire or field-line setup of the fields type matches | 1 |
| physics-2017 | feature gap: rectangular survey-area map with stations A, B, C at 0, 10, 20 km and a north-south axis; labelled map layout beyond the custom primitive limit | 1 |
| physics-2017 | feature gap: smooth arbitrary elevation-profile curve with X-marked stations A (50 m), B (100 m) and C (50 m) and no distance labels | 1 |
| physics-2017 | feature gap: logic-gate network with gates numbered 1 (NOT), 2 (OR) and 3 (AND) for inputs A, B, C to output Q; no logic-gate type | 1 |
| physics-2017 | feature gap: arbitrary resistance-temperature curve falling steeply from -20 C and levelling near zero, with intermediate values unlabelled | 1 |
| physics-2017 | feature gap: thermistor divider circuit (slashed-rectangle thermistor symbol in series with a fixed resistor across 12 V, output terminals across the resistor); circuit type has resistor/bulb loads only and no output terminals | 1 |
| physics-2017 | feature gap: arbitrary sensor-output voltage-temperature curve rising and levelling near 12 V, with intermediate values unlabelled | 1 |
| physics-2017 | feature gap: mathematics_coordinate_grid equations silently not rendered (empty axes in Phase-4 render) | 1 |
| physics-2017 | feature gap: scientific-method flowchart of eight text stages with a feedback loop from Lack of support to New hypothesis; no flowchart type | 1 |
| physics-2017 | feature gap: negatively charged cylinder (circle of minus signs) above a positively charged plate (+ signs) with a blank region for sketching field lines | 1 |
| physics-2017 | feature gap: negatively charged cylinder above a positively charged plate with point Y between them and a blank field region | 1 |
| physics-2017 | feature gap: substation-transformer-office block diagram with 240 V and 230 A labels (boxes, arrows and labels exceed the custom primitive limit; no block-diagram type) | 1 |
| physics-2017 | feature gap: irregular seismic trace waveforms for a nuclear test and an earthquake with a laboratory credit caption | 1 |
| physics-2017 | feature gap: arbitrary nucleon force-distance curve (repulsive at small distance, attractive minimum, then zero at Z) with unlabelled values | 1 |
| physics-2017 | feature gap: two op-amp circuits (summing and inverting amplifiers with +/-15 V supplies) each with its input waveform graph; no op-amp type | 1 |
| physics-2017 | feature gap: transistor, LED and LDR circuit topology (circuit type supports only resistor/bulb series-parallel loops) | 1 |
| physics-2017 | feature gap: thermistor in parallel in a voltage divider (thermistor load and tapped divider not supported) | 1 |
| physics-2017 | feature gap: generic measured resistance-temperature curve (no functional form readable; equation fitting would be estimated) | 1 |
| physics-2017 | feature gap: silicon-block load (circuit type supports only resistor/bulb loads) | 1 |
| physics-2017 | feature gap: physics_circuit_diagram cannot draw voltmeter branch | 1 |
| physics-2017 | feature gap: plotted data points with labelled line of best fit (point values not on labelled grid intersections) | 1 |
| physics-2017 | feature gap: logarithmic-axis data line (linear coordinate grid only) | 1 |
| physics-2017 | feature gap: operational-amplifier summing circuit topology | 1 |
| physics-2017 | feature gap: two dotted trajectories from a table-mounted launch device (single-trajectory projectile type, no table/device) | 1 |
| physics-2017 | feature gap: four measured extension-mass curves on one axes (no multi-curve data type) | 1 |
| physics-2017 | feature gap: arbitrary numbered absorption-line positions on two spectrum strips (element-preset strips only) | 1 |
| physics-2017 | feature gap: generic binding-energy curve (no generic curve type) | 1 |
| physics-2017 | feature gap: ADC circuit with op-amps and logic gates | 1 |
| physics-2017 | feature gap: physics_circular_motion does not render string line | 1 |
| physics-2017 | feature gap: transformer drawing (no transformer type) | 1 |
| physics-2017 | feature gap: uniform B-field crosses region with charged-particle arc and radius (fields type has no cross-grid trajectory) | 1 |
| physics-2017 | feature gap: measured potential-difference trace with data points (no generic trace type) | 1 |
| physics-2017 | feature gap: generic beta-spectrum curve (no generic curve type) | 1 |
| physics-2017 | feature gap: thermistor and op-amplifier circuit topology | 1 |
| physics-2017 | feature gap: logarithmic measured thermistor curve with plotted points | 1 |
| physics-2017 | feature gap: pendulum with split ring moving in a B-field region between contact positions (pendulum type has no field region or contacts) | 1 |
| physics-2017 | feature gap: parallel-plate field with battery and labelled electron (plates field type has no battery or particle labels) | 1 |
| physics-2017 | feature gap: generic resistance-temperature curve (no generic curve type) | 1 |
| physics-2017 | feature gap: multi-section solar charger circuit with diode and logic (simple loop circuit type only) | 1 |
| physics-2017 | feature gap: rectangular B-field region crossed by an inclined wire at 30 degrees (wire field type draws circular field around a straight wire) | 1 |
| physics-2017 | feature gap: unnumbered magnetic-flux time axes (wave types number their tick axes) | 1 |
| physics-2017 | feature gap: curved charged-particle paths in a cross-field grid with path labels | 1 |
| physics-2017 | feature gap: end-labelled P/S curves with a rounded discontinuity near 2900 km depth | 1 |
| physics-2017 | feature gap: logarithmic HR scatter field with unlabelled regions | 1 |
| physics-2017 | feature gap: stepped eclipse light curve with rounded transitions and unlabelled dip depths | 1 |
| physics-2017 | feature gap: op-amp, thermistor and relay circuit (circuit type supports only simple resistor/bulb loops) | 1 |
| physics-2017 | feature gap: two-panel into-page field cross grids with rings of differing size | 1 |
| physics-2017 | unreadable value: garbled axis-title glyphs in render | 1 |
| physics-2017 | feature gap: tapped potential-divider node with LDR and earth (no Vout tap or earth in circuit type) | 1 |
| physics-2017 | feature gap: logarithmic axes | 1 |
| physics-2017 | feature gap: operational-amplifier triangle symbol | 1 |
| physics-2017 | unreadable value: garbled axis labels in render | 1 |
| physics-2017 | feature gap: charged plates with particle key (open/filled markers and legend) | 1 |
| physics-2017 | feature gap: square current loop with side current arrows and corner labels (exceeds custom primitive limit) | 1 |
| physics-2017 | feature gap: evacuated photoelectric-tube schematic with curved aluminium surface and collector circuit | 1 |
| physics-2017 | feature gap: two-cannon comparison with shared maximum-height line (projectile type is single-object) | 1 |
| physics-2017 | feature gap: AND/OR/NOT logic-gate symbols | 1 |
| physics-2017 | feature gap: operational-amplifier triangle symbols | 1 |
| physics-2017 | feature gap: triangular waveform with flat zero segment (wave type is sinusoidal) | 1 |
| physics-2017 | feature gap: physics_waves amplitude exceeds source (unrecorded) | 1 |
| physics-2017 | feature gap: multi-panel energy-band gaps with double-headed dimensions | 1 |
| physics-2017 | feature gap: circular and tall narrow loops in cross-field panels | 1 |
| physics-2017 | feature gap: coupled-coil transformer on an iron core with galvanometer | 1 |
| physics-2017 | feature gap: Hertz spark apparatus with coil winding, loop detector and spark labels | 1 |
| physics-2017 | feature gap: trolley, copper plate and suspended magnet track diagram | 1 |
| physics-2017 | feature gap: symbolic/categorical axis labels A-D and v with dashed/dotted guides | 1 |
| physics-2017 | feature gap: symbolic/categorical axis labels A-D, vi and vf with dashed guides | 1 |
| physics-2017 | feature gap: timeline of circles with event names and dates | 1 |
| physics-2017 | feature gap: dual-axis graph with labelled P-wave and density curves | 1 |
| physics-2017 | feature gap: dotted vertex markers + sharp narrow dips misrepresent smooth shallow transits | 1 |
| physics-2017 | feature gap: feedback block diagram with summing junction | 1 |
| physics-2017 | feature gap: bar magnet approaching a copper tube along a labelled path | 1 |
| physics-2017 | feature gap: two independent Earth/Xerus orbit diagrams with satellites | 1 |
| physics-2017 | feature gap: projectile path inside a lift enclosure | 1 |
| physics-2017 | feature gap: motorcycle pictogram, circular-path direction arrows and leader label | 1 |
| physics-2017 | feature gap: coupled coils with AC source and oscilloscope | 1 |
| physics-2017 | feature gap: inverted velocity axis with 'Gradient = -9.8' annotation | 1 |
| physics-2017 | feature gap: uniform into-page cross field with electron beam label | 1 |
| physics-2017 | feature gap: coil with rope mass, DC generator, switch and bulb circuit | 1 |
| physics-2017 | feature gap: two-panel input/output voltage graphs | 1 |
| physics-2017 | feature gap: logic gate symbols (NOT, AND and OR gates) | 1 |
| physics-2017 | feature gap: vertical voltage-range bar with High/Low braces | 1 |
| physics-2017 | feature gap: op-amp, transistor and fan switching circuit | 1 |
| physics-2017 | feature gap: grey screen with open circles A-D and star markers P/Q | 1 |
| physics-2017 | feature gap: transformer and capacitor circuit | 1 |
| physics-2017 | feature gap: triangular current loop in a uniform horizontal field | 1 |
| physics-2017 | feature gap: two-loop transformer circuit with voltmeters V1 and V2 | 1 |
| physics-2017 | feature gap: AC supply feeding a bulb along two long parallel conductors | 1 |
| physics-2017 | feature gap: charged-particle curved path in an into-page cross field labelled B | 1 |
| physics-2017 | feature gap: Earth dipole field loops with equator line and points X/Y | 1 |
| physics-2017 | feature gap: rectangular coil ABCD between magnet poles with dimension lines | 1 |
| physics-2017 | feature gap: shaded Visible band and '5000 K' label on radiation curve | 1 |
| physics-2017 | feature gap: circular conductor loop with voltmeter in an into-page cross field | 1 |
| physics-2017 | feature gap: flux title obscures 0.6 tick label | 1 |
| physics-2017 | feature gap: two-panel inclined compressed spring and horizontal compression diagrams | 1 |
| physics-2017 | feature gap: interleaved solid/dashed electric and magnetic field arrows with key | 1 |
| physics-2017 | feature gap: two-panel hydrogen spectrum and energy-level transition diagram | 1 |
| physics-2017 | feature gap: XOR logic gate symbol with inputs X, Y and output Z | 1 |
| physics-2017 | feature gap: cross-coupled NOR latch logic gates | 1 |
| physics-2017 | feature gap: LDR/LED logic switching circuit | 1 |
| physics-2017 | feature gap: op-amp summing circuit | 1 |
| physics-2017 | feature gap: labelled rectangular block chain (microphone to loudspeaker) | 1 |
| physics-2017 | feature gap: categorical month axis labels Jan-Dec | 1 |
| physics-2017 | feature gap: angled current conductor with length dimension in uniform B field | 1 |
| physics-2017 | feature gap: hatched band-gap diagrams X and Y | 1 |
| physics-2017 | feature gap: parallel plates wired to a 1000 V battery with electron beam | 1 |
| physics-2017 | feature gap: electron circular path in a uniform out-of-page dot field | 1 |
| physics-2017 | feature gap: Michelson-Morley interferometer layout with mirrors and beamsplitter | 1 |
| physics-2017 | feature gap: metal names along photoelectric lines with threshold-axis circles | 1 |
| physics-2017 | feature gap: segment fit adds spurious oscillation | 1 |
| physics-2017 | feature gap: three dimensioned parallel current wires (no three-wire type; exceeds custom limit) | 1 |
| physics-2017 | feature gap: successive-position dots along a parabola ending at labelled point P (projectile type adds ground, path and velocity arrow) | 1 |
| physics-2017 | feature gap: two side-by-side displacement/velocity graphs sharing a time axis | 1 |
| physics-2017 | feature gap: two-panel light curves (binary star and Type I Cepheid panels with separate axes) | 1 |
| physics-2017 | feature gap: logarithmic period axis with inverted absolute-magnitude axis | 1 |
| physics-2017 | feature gap: beta-spectrum curve with Emax endpoint label (no generic spectrum-curve type) | 1 |
| physics-2017 | feature gap: logarithmic transistor-count axis | 1 |
| physics-2017 | feature gap: coupled coils on a solid iron rod with switch, cell and galvanometer (no transformer-on-core type) | 1 |
| physics-2017 | feature gap: hatched polariser ovals with vertical and diagonal shading (exceeds custom limit) | 1 |
| physics-2017 | feature gap: double-slit maxima diagram with 1 mm slit, 0.3 m screen distance and 0.08 m fringe spacing (ray type is lens/mirror only) | 1 |
| physics-2017 | feature gap: two lamp-loop circuits in an into-page cross field joined P-Q (fields type has no lamp loops) | 1 |
| physics-2017 | feature gap: transformer with solid iron core, AC supply and resistive load (circuit type has no transformer) | 1 |
| physics-2017 | feature gap: perpendicular E and B sine waves from an oscillating charge (waves type draws a single wave) | 1 |
| physics-2017 | feature gap: rectangular current loop between N/S poles with corner labels W X Y Z, battery and P-Q axis (exceeds custom limit) | 1 |
| physics-2017 | feature gap: fan thrust measured by a spring balance (spring-scale type is an instrument reading only) | 1 |
| physics-2017 | feature gap: spurious kink dot | 1 |
| physics-2017 | feature gap: uniform into-page cross field with proton and alpha-particle entry arrows (fields type has no cross-grid region) | 1 |
| physics-2017 | feature gap: graduated protractor on a car roof with a hanging mass on a light string (pendulum type has no protractor) | 1 |
| physics-2017 | feature gap: directed decay arrows between nuclide points U, R and Q (coordinate-grid segments have no arrowheads) | 1 |
| physics-2017 | feature gap: Metal X and Metal Y labels at the ends of two parallel photoelectric lines | 1 |
| physics-2017 | feature gap: uniform rightward field lines with rod PQ lying on a dashed circular path (wire field type draws concentric circles) | 1 |
| physics-2017 | feature gap: boxed Model X and Model Y labels on two crossing intensity curves | 1 |
| physics-2017 | feature gap: alpha-source, beryllium barrier and unknown-radiation arrows with labels (exceeds custom limit) | 1 |
| physics-2017 | feature gap: custom apparatus disjointed, X/Y/Z labels lost | 1 |
| physics-2017 | unreadable value: axis title/tick garble collision | 1 |
| physics-2017 | feature gap: truncated d dimension line | 1 |
| physics-2017 | feature gap: truncated 2d dimension line | 1 |
| physics-2017 | feature gap: jagged stellar spectrum trace with Y leader arrows to selected absorption lines | 1 |
| physics-2017 | feature gap: energy-level transition arrows labelled W, X, Y and Z (Bohr type draws orbit rings; exceeds custom limit) | 1 |
| physics-2017 | feature gap: twin spring-suspended conductors forming an AC-supply/lamp loop labelled X and Y (exceeds custom limit) | 1 |
| physics-2017 | feature gap: evacuated chamber with internal plates, starting mass dot and external switch/cell wiring (exceeds custom limit) | 1 |
| physics-2017 | feature gap: glass bulb with sample and electrode wired to a variable DC supply and galvanometer G (circuit type is simple loops only) | 1 |
| physics-2017 | feature gap: particle trajectory around cylinder in B-field cross grid | 1 |
| physics-2017 | feature gap: ten minor grid subdivisions per major line | 1 |
| physics-2017 | feature gap: proton midway between plates with twin 6 cm dimensions | 1 |
| physics-2017 | feature gap: data table beside the KE graph | 1 |
| physics-2017 | feature gap: radioisotope source and curved ray trajectory | 1 |
| physics-2017 | feature gap: wire between facing N and S pole faces | 1 |
| physics-2017 | feature gap: elliptical orbit with star at focus | 1 |
| physics-2017 | feature gap: wall and rebound velocity v | 1 |
| physics-2017 | feature gap: simultaneous electric and magnetic fields with charged particle | 1 |
| physics-2017 | feature gap: curved charged-particle paths in magnetic field | 1 |
| physics-2017 | feature gap: double-slit wavefront arcs | 1 |
| physics-2017 | feature gap: blackbody intensity curve with unnumbered y-axis | 1 |
| physics-2017 | feature gap: Ra/Th labels on decay-chain plot | 1 |
| physics-2017 | feature gap: circled-plus particle, field label and landing point X | 1 |
| physics-2017 | feature gap: circled-plus particle, field label and landing point Y | 1 |
| physics-2017 | feature gap: transformer core with switch and X/Y ring components | 1 |
| physics-2017 | feature gap: two smooth acceleration curves for different speeds | 1 |
| physics-2017 | feature gap: circular path with candidate arrows W X Y Z at P | 1 |
| physics-2017 | feature gap: two trajectories (dropped P and projectile Q) | 1 |
| physics-2017 | feature gap: four labelled rod-length curves W X Y Z | 1 |
| physics-2017 | feature gap: rotating conductor in into-page magnetic field | 1 |
| physics-2017 | feature gap: Li/Mg/Ag labels at line ends | 1 |
| physics-2017 | feature gap: absorption curve with labelled dips W X Y Z | 1 |
| physics-2017 | unreadable value: x-title overlaps axis tick labels | 1 |
| physics-2017 | feature gap: dimensioned electron gun, plates and screen | 1 |
| physics-2017 | feature gap: no phase offset (sine starts at zero, source curve starts at its maximum at t = 0); voltage amplitude has no labelled numeric scale | 1 |
| studies-of-religion-2 | photograph/map/artwork/source excerpt/complex figure | 2 |
| visual-arts | photograph/map/artwork/source excerpt/complex figure | 41 |

## Verification results

- **Python / types:** every converted course loads via `qbx_lib`; every new `figure_type` is in `stem_figure_types()` (128 types). Settings keys were validated against `stem_figure_types.json` defaults at apply time (legacy types use documented shapes from `legacy.ts`). No explicit colours in settings (palette role words such as `tint`/`hatch`/`ink` resolve through the renderer palette in both modes and are print-safe).
- **`audit_qbx.py`:** exits 1 on every course, including the untouched baseline, with the pre-existing failure `qbx_lib.SpecError: schema not found: D:\quaestio\scripts\import-schema.json`. The schema file is absent from this repo checkout; per the prompt it was not invented to silence the check. This failure predates and is unrelated to these edits.
- **Round-trip (zip level):** for every converted course, `verify_course.py` against its timestamped pre-edit backup confirms: zip entry names and order identical; every non-`course.json` entry byte-identical; changed leaves in `course.json` only at `content.figure_type` / `content.settings` / `content.alt_text`; `asset_path` preserved on every converted block; all asset files still present. Rejected proposals at final apply: 0 (`rejected_actual` = 0).
- **Round-trip (app parse):** `parseCourseBundle` (via Vite `ssrLoadModule` of `frontend/src/lib/exchange.ts`) parses every converted bundle successfully and reports the expected figure/asset block counts (e.g. chemistry-2017 fig 97, physics-2017 fig 55, mathematics-standard fig 64, mathematics-extension-2 fig 146 incl. 86 pre-existing legacy, mathematics-extension-1 fig 55 in questions + 3 in stimuli = 58 applied). Limitation: a full DB import→export cycle was not exercised headless (`exportCourse` needs the app database); parse-level round-trip plus the byte-level zip diff above stand in for it.
- **Visual:** every converted figure was screenshot-compared side-by-side (raster | print SVG | theme SVG) and judged. Final render paint checks: 0 failures on every course (print paints pure black, white knockout fills only; theme paints contain no `#000`/`#111`). Figures that failed visual comparison were reverted (below) rather than shipped.
- **npm gates (frontend/):** `npm run test:stem-figures` PASS (477/477); `npm test` PASS (full chained suite, ending 477/477); `npm run build` PASS (`tsc -b && vite build`, only pre-existing chunk-size and ineffective-dynamic-import warnings).
- **Backups:** timestamped pre-edit copies of every edited bundle are outside the templates dir under `C:\Users\adamq\AppData\Local\Temp\opencode\audit\backups\` (one per apply; final-apply backup paths are recorded in each `audit\applied_<course>.json`).

## Reverts after visual verification (restored from backup and re-applied without them)

- geography idx23 (stacked bars mangled — bottom rows squashed, sub-labels/callout/source note omitted) → C feature gap.
- engineering-studies idx142 (`physics_torque`: renderer does not render the load label `A`; roller circles lost) → C feature gap.
- industrial-technology idx71 (custom wall/door elevation renders disjointed/floating vs continuous joined elevation) → C feature gap.
- chemistry-2017: first apply rejected 9 settings whose `fill` used palette role words (`tint`/`hatch`/`ink`); after confirming these resolve through the palette in both modes, the backup was restored and all 97 proposals applied cleanly. No chemistry figure was reverted on visual grounds.
- physics-2017, 23 diagrams reverted to C: idx158 (coordinate-grid sine curves silently not rendered — empty axes), 193 (circuit voltmeter branch missing entirely), 227 (circular-motion string not rendered), 297/347 (axis titles garbled `m s??` + tick overlap), 300/317 (custom crosses render literal `????`), 311 (garbled axis labels), 320/321 (garbled frequency titles), 342 (wave amplitude ≈1.4 vs source 1.0), 348 (garbled title), 367 (dotted vertex markers added, sharp dips vs rounded), 420 (title obscures 0.6 tick), 455 (spurious oscillation), 497 (spurious kink dot), 506/528 (spurious chord line), 524 (apparatus disjointed, X/Y/Z labels lost), 525 (title/tick collision garble), 526/527 (truncated dimension segments), 624 (`Radius^3` title garbles over tick).
- mathematics-standard idx30 (network layout scrambled, false edge intersections), idx58 (custom pentagons overlap/intersect), idx125 (spurious scatter point near (0.2,195) plus near-duplicate, axis-read positions unreliable) → C.
- mathematics-extension-1 idx55 (renderer invents spurious point E + triangle not in source), idx266 (arcsin curve silently not rendered — same dropped-equations class as physics idx158) → C feature gap.
- mathematics-extension-2 idx324 (enclosed-region shading and equation labels not rendered; shading was the referent of the question), idx374 (tension arrow + `T` label silently not rendered, crop-verified) → C feature gap.

Courses restored from backup at least once: geography, engineering-studies, industrial-technology, chemistry-2017, physics-2017, mathematics-standard, mathematics-extension-1, mathematics-extension-2. No course failed validation outright; every restored course re-applied and passed verification.

## A→B reclassifications after visual review

These diagrams render faithfully in substance but with a visible cosmetic difference found at visual review; class was edited A→B (conversion kept, diff recorded in the conversion table above / classification records): chemistry-2017 idx45 (x-axis title collides with tick label), idx124/125/126/127 (bold strokes and title placement), idx132 (stretched proportions), idx150 (title position), idx164 (rotated monomer layout); physics-2017 idx571 (chart title overlaps horizontal y-title, both legible); mathematics-advanced idx35 (normal curve renders narrower/taller, 7 ticks vs wider flatter source); mathematics-standard idx56 (same normal-curve difference).

## Risks and known limitations

- **Axis-read values:** many graph/bar values were read from labelled axes/gridlines (the prompt endorses axis values and data points). Precision is recorded per item in the diffs (e.g. earth-environmental-science rainfall ±0.3 mm, stacked percentages ±0.1% with segment sums adjusted to 100; geography bars; modern-history rounded billions; chemistry titration/calibration axis-measured points; standard scatters ±1–2 units). These are readings, not printed values — spot-check before high-stakes reuse.
- **Inferred equations:** a small number of B conversions encode an equation inferred exactly from printed labelled features rather than printed equation text, each visually verified against the raster but still the highest wrong-value risk: mathematics-extension-1 idx280/idx281 (duplicate cubic from intercepts −2, 1, 4 and grid-read y-intercept 1.6), idx263 (cubic through ±√3 roots/extrema — rendered integer tick labels instead of √3 ticks), idx268 (rational function from asymptotes/points), idx142 (parabola — visually exact); mathematics-standard idx182 (exponential pinned by dotted points (0,15) and (2,9)); mathematics-extension-2 idx460 (cubic in an estimated, unlabelled window), idx415–418 (assumed slopes y=x/2 / y=2x, with per-option dash/solid discriminability preserved and verified).
- **Renderer silent-drop class:** `mathematics_coordinate_grid` equation encodings were silently not rendered in two cases (physics-2017 idx158, mathematics-extension-1 idx266) — both reverted. Other coordinate-grid equation conversions in this audit were visually verified to render, but future conversions of this type should be render-checked before shipping.
- **Glyph garbling:** axis titles containing ×, superscripts or minus signs garble in the shipped SVG font (the physics reverts above). π renders correctly. Affected conversions were reverted; axis titles in kept figures were visually checked.
- **Horizontal y-axis titles:** the renderer draws y-axis titles horizontally at top-left, recurringly colliding with the top tick label (noted per item; cosmetic, values unaffected).
- **White fills on dark theme:** earth-environmental-science idx52 (stacked bars incl. a white segment) and chemistry-2017 line spectra idx53–57 (white bar, faint lines) are legible in print and light theme but low-contrast on dark theme panels.
- **Particle identity loss:** chemistry-2017 idx139 and idx86–89 render ion identities as bare +/− circles (source letters H+/A− not reproduced); counts and charges match.
- **Schematic proportions:** network vertex placement, circle point direction/distance, triangle orientations and similar layout-only geometry are schematic (several `NOT TO SCALE` notes in sources are omitted where recorded in diffs). Topology, labels and values were verified to match.
- **Template rebuild risk (important):** the shipped `.qb` bundles are generated from hidden per-year `.qbx` sources (private `imports/`, not in this repo) by `frontend/scripts/build-template-bundles.mjs` / `copy-hsc-bundles.mjs`. These conversions exist only in the shipped `.qb` files and in the timestamped backups under `C:\Users\adamq\AppData\Local\Temp\opencode\audit\backups\`. **Rebuilding templates from the `.qbx` sources would lose all 377 conversions.** Port the conversions to the `.qbx` sources before any template rebuild, and do not run `build-template-bundles` until that is done.
- **`audit_qbx.py` cannot pass** in this checkout until `scripts/import-schema.json` is supplied (pre-existing; the file was not invented for this audit).
- **No commits** were made, per instructions. Working tree changes from this task are exactly the 14 converted `.qb` bundles listed in the coverage table (plus this report).

## Addendum — rescan and shaded rollout (2026-12-15)

Follow-up to the audit above: a rescan of every still-C figure against the current renderer, plus a shaded/hatching rollout (`settings.shaded:true`) in the shipped generator. Net result: **17 new B conversions applied** (394 applied in total, up from 377; with 87 pre-existing stem figures in mathematics-extension-2 legacy, coverage is (87+394)/2712 = 17.7%), **16 already-converted figures shaded**, 1 shaded conversion deferred (mathematics-standard idx94), and 1 rescan proposal reverted at visual review (engineering-studies idx34, below). No commits were made for this addendum either; the shipped `.qb` bundles and the timestamped backups under `C:\Users\adamq\AppData\Local\Temp\opencode\audit\backups\` remain the record, and the template-rebuild risk noted above still applies.

### Generator changes behind the shaded rollout

- `settings.shaded:true` is now a recognised figure-wide setting (`frontend/src/lib/stemFigures/figures.ts`); `Ctx.polygon` renders white-filled shapes as spaced diagonal ink hatch lines (width 1.1, opacity 0.85) clipped to the shape, identically in print and theme. Print mode forces ink strokes to black (`#000`/`currentColor` normalised in `stemFigureSvg`).
- `drawObject` (`frontend/src/lib/stemFigures/physics.ts`) now fills non-white objects grey (blocks, masses), so pulley/bar masses hatch under `shaded:true`; the incline wedge polygon stays `fill="none"` (verified by re-render below).
- `mathematicsGeometry.ts` `shapeWrap` hatches filled shapes in both modes, and `mathematics_coordinate_grid` regions route through the same hatch when `shaded:true`.
- Known remaining blocker, unchanged: `mathematics_circle` angle-style `shade` is forced to 0 at `mathematicsGeometry.ts:3263`, so wedge/sector angles still cannot shade (e.g. mathematics-extension-1 idx108). All other prior feature gaps were rechecked; the still-C counts per course are in the `rescan_<course>.json` files in the audit temp dir.

### New B conversions applied in the rescan (17)

| Course | idx | Question | Asset | Figure type | Known difference (from rescan diff) |
|---|---|---|---|---|---|
| physics-2017 | 542 | 6WOYVY | asset_47002adcf4de | custom | Disc stipple is rendered as diagonal hatching (shaded: true on the white-filled disc circle; the X/Y ink dots stay solid); the long curved rotation arrow outside the disc is rendered as a straight tangent arrow at lower right, still showing the anticlockwise sense. |
| physics-2017 | 633 | G76HJD | asset_0362b28dee27 | custom | Grey field region is rendered as diagonal hatching (shaded: true on the white-filled rect); the smooth dashed curved path is approximated by four straight dashed segments (upward bend and top-right exit preserved); arrowheads are filled triangles instead of open chevrons; the cropped stem sentence at the top of the asset is not reproduced. |
| physics-2017 | 594 | 4BI6HZ | asset_6a103108740f | custom | Flat grey bars are rendered as diagonal hatching (shaded: true on the white-filled rects); the six plus signs per bar are a single spaced text row, so sign spacing is approximate; the cropped stem sentence at the top of the asset is not reproduced. |
| engineering-studies | 22 | P6Z50X | asset_4c5d61adb859 | custom | Renderer hatch lines slope opposite to the original; the original two-line Shear force label is drawn on one line, and A and B are drawn as polygon labels at their points. The axis arrow, SF = 0 line, kink at C and D end point are otherwise unchanged. |
| engineering-studies | 126 | 2Z8L3J | asset_2z8l3j_fig | custom | Renderer hatch lines slope opposite to the original; the zero line is formed by the polygon edges and the zero-crossing is placed proportionally rather than measured. Both support-boundary lines and the SF, 0, + and - labels are otherwise unchanged. |
| industrial-technology | 40 | timber202105 | timber202105_fig | custom | Button hatching is the renderer's spaced diagonal lines clipped to the two button pieces and may differ slightly in spacing from the print; screw threads are a zigzag polygon approximation; sans-serif text replaces printed lettering and vertex positions are estimated from the print. |
| mathematics-advanced | 6 | adv2020q9 | adv2020q9a | mathematics_normal_curve | Diagonal hatch (shaded:true) replaces the source stipple dots in both print and theme; renderer adds mu +/- 3 sigma tick labels and dashed sd lines at +/-3 sigma and extends the axis to +/-3.5 sigma (source labels only mu-2sigma..mu+2sigma; reach is fixed at 3 by the renderer); solid bound position pixel-interpolated between the labelled sigma ticks (tick-fit residual <0.3px), no numeric bound label as in source; panel letter in the source raster is a caption and is not encoded. Measured bound z=-1.334 (panel A). |
| mathematics-advanced | 7 | adv2020q9 | adv2020q9b | mathematics_normal_curve | Diagonal hatch (shaded:true) replaces the source stipple dots in both print and theme; renderer adds mu +/- 3 sigma tick labels and dashed sd lines at +/-3 sigma and extends the axis to +/-3.5 sigma (source labels only mu-2sigma..mu+2sigma; reach is fixed at 3 by the renderer); solid bound position pixel-interpolated between the labelled sigma ticks (tick-fit residual <0.3px), no numeric bound label as in source; panel letter in the source raster is a caption and is not encoded. Measured bound z=-0.666 (panel B). |
| mathematics-advanced | 8 | adv2020q9 | adv2020q9c | mathematics_normal_curve | Diagonal hatch (shaded:true) replaces the source stipple dots in both print and theme; renderer adds mu +/- 3 sigma tick labels and dashed sd lines at +/-3 sigma and extends the axis to +/-3.5 sigma (source labels only mu-2sigma..mu+2sigma; reach is fixed at 3 by the renderer); solid bound position pixel-interpolated between the labelled sigma ticks (tick-fit residual <0.3px), no numeric bound label as in source; panel letter in the source raster is a caption and is not encoded. Measured bounds z=-1.334 and -0.669 (panel C). |
| mathematics-advanced | 9 | adv2020q9 | adv2020q9d | mathematics_normal_curve | Diagonal hatch (shaded:true) replaces the source stipple dots in both print and theme; renderer adds mu +/- 3 sigma tick labels and dashed sd lines at +/-3 sigma and extends the axis to +/-3.5 sigma (source labels only mu-2sigma..mu+2sigma; reach is fixed at 3 by the renderer); solid bound position pixel-interpolated between the labelled sigma ticks (tick-fit residual <0.3px), no numeric bound label as in source; panel letter in the source raster is a caption and is not encoded. Measured bounds z=-1.668 and -1.332 (panel D). |
| mathematics-advanced | 14 | adv2021q4 | adv2021q04_given | mathematics_bar_graph | Solid grey bars replaced by diagonal hatch (shaded:true) in print+theme; axis arrowheads omitted; value-axis title horizontal at top-left instead of rotated along the axis; tick labels only (no tick marks/gridlines) as in source; bar values pixel-measured against the labelled value axis (linear tick fit), heights reproduce the raster within ~1px; 560x360 canvas vs wide source raster; no explicit colours/fills. Daily values pixel-measured to 1dp (uncertainty ~0.3 downloads); nearest-integer snap is ambiguous for a few bars, so measured decimals are encoded. |
| mathematics-advanced | 15 | adv2021q4 | adv2021q04a | mathematics_bar_graph | Solid grey bars replaced by diagonal hatch (shaded:true) in print+theme; axis arrowheads omitted; value-axis title horizontal at top-left instead of rotated along the axis; tick labels only (no tick marks/gridlines) as in source; bar values pixel-measured against the labelled value axis (linear tick fit), heights reproduce the raster within ~1px; 560x360 canvas vs wide source raster; no explicit colours/fills. Cumulative values pixel-measured to 1dp (uncertainty ~3 downloads at 3.2 units/px). |
| mathematics-advanced | 16 | adv2021q4 | adv2021q04b | mathematics_bar_graph | Solid grey bars replaced by diagonal hatch (shaded:true) in print+theme; axis arrowheads omitted; value-axis title horizontal at top-left instead of rotated along the axis; tick labels only (no tick marks/gridlines) as in source; bar values pixel-measured against the labelled value axis (linear tick fit), heights reproduce the raster within ~1px; 560x360 canvas vs wide source raster; no explicit colours/fills. Cumulative values pixel-measured to 1dp (uncertainty ~3 downloads at 3.2 units/px). |
| mathematics-advanced | 17 | adv2021q4 | adv2021q04c | mathematics_bar_graph | Solid grey bars replaced by diagonal hatch (shaded:true) in print+theme; axis arrowheads omitted; value-axis title horizontal at top-left instead of rotated along the axis; tick labels only (no tick marks/gridlines) as in source; bar values pixel-measured against the labelled value axis (linear tick fit), heights reproduce the raster within ~1px; 560x360 canvas vs wide source raster; no explicit colours/fills. Cumulative values pixel-measured to 1dp (uncertainty ~3 downloads at 3.2 units/px). |
| mathematics-advanced | 18 | adv2021q4 | adv2021q04d | mathematics_bar_graph | Solid grey bars replaced by diagonal hatch (shaded:true) in print+theme; axis arrowheads omitted; value-axis title horizontal at top-left instead of rotated along the axis; tick labels only (no tick marks/gridlines) as in source; bar values pixel-measured against the labelled value axis (linear tick fit), heights reproduce the raster within ~1px; 560x360 canvas vs wide source raster; no explicit colours/fills. Final bar (824) exceeds the 800 axis maximum and is clamped at the axis top by the renderer; other values pixel-measured to 1dp (uncertainty ~3 downloads). |
| mathematics-standard | 181 | 2025std2q37 | 2025std2q37-fig | custom | Stippled inner triangle rendered as spaced diagonal hatch (shaded:true on white fill); three equal-side tick marks omitted (inner triangle equilateral is stated in the question stem and alt text); NOT TO SCALE note omitted; outer and inner triangles drawn as exact equilaterals from the 9:3 side divisions. |
| earth-environmental-science | 54 | ees202526 | ees2025_q26_fig1 | custom | Both the ocean and sea-floor regions use the same spaced diagonal hatch instead of the source grey gradients (ocean darkening with depth, pale sea floor); region identity is retained by the Ocean/Sea floor labels and the shared boundary line, which is the substantive content (wave height/steepness growth over the shallowing floor). The curling crest is approximated by straight polygon segments, and the source credit line (already cropped at the right edge of the raster) is omitted. |

- **engineering-studies idx34** was proposed in the rescan but **reverted at visual review** (central top rectangle/hole feature missing in the conversion; shapes do not match the section detail) and re-applied without it from backup `engineering-studies_20261215-153543.qb`. It stays C.
- chemistry-2017 and mathematics-extension-2: rescan proposed 0 new B conversions (all still-C groups rechecked and remain C — see `rescan_chemistry-2017.json` / `rescan_mathematics-extension-2.json`).

### Shaded rollout on already-converted figures (16 applied, 1 deferred)

`fills_set` = number of shapes whose fill was set to white (so it hatches) at apply time; 0 means the figure was already filled by its generator and only the `shaded:true` flag was added.

| Course | idx | Question | Figure type | fills_set | Evidence (abridged from shaded audit) |
|---|---|---|---|---|---|
| chemistry-2017 | 99 | chemistry-2017-chem202333 | custom | 2 | Original: piston block and its central stem are filled with dot stipple, marking the movable piston as one solid piece against the empty container headspace and gas space below; current conversion renders both rects as plain outlines and its recorded diff flags the omitted stipple. shaded:true alone |
| engineering-studies | 130 | F0Q1CD | mathematics_rectangle | 0 | Original img/0130_asset_f0q1cd_fig.png is a fully diagonal-hatched rectangle dimensioned 75 by 300; the applied diff records the renderer draws a plain unhatched rectangle instead of the original hatched section, and render/engineering-studies/page1.png shows a blank interior in print and theme. sha |
| industrial-technology | 98 | graph202407 | custom | 6 | Original pictorial wedge faces are solid grey tones (light top/slope faces, mid-grey front profile and end faces); prior diff states 'Face shading is omitted (unfilled outlines only)' and render/page2.png raster vs print-svg shows grey faces now blank outlines. Recommend shaded:true with fill white  |
| industrial-technology | 100 | graph202412 | custom | 1 | Original plate is a single solid light-grey fill with a white circular hole; prior diff states 'Plate fill and hole fill are omitted (unfilled outlines)' and render/page3.png raster vs print-svg shows the grey plate now as a blank outline. Recommend shaded:true with fill white on the plate polygon o |
| mathematics-extension-2 | 367 | me2202016-a | physics_pulley | 0 | Original Atwood blocks are textured fills (light stipple on the 2m block, dense cross-hatch on the 4m block) against the white pulley and background; the conversion diff records the blocks rendered plain white instead of speckled and hatched. shaded:true hatches the white block fills and restores th |
| mathematics-extension-2 | 403 | ascham2021ext208 | physics_inclined_plane | 0 | Original block is a solid-filled (red) rectangle seated on the ramp; the conversion renders it plain white (diff: block rendered plain white instead of red). Hatching the solid block fill restores the block distinction from the white ramp interior in theme/print; the exact hue is not reproduced. |
| mathematics-extension-2 | 473 | 2024-hsc-mathematics-extension-2-q06 | physics_pulley | 0 | Original 9 kg and 5 kg blocks are solid grey squares; the conversion renders unfilled white blocks with the mass labels inside (diff: instead of the source grey blocks). shaded:true hatches the block fills and restores the grey-block distinction in print and theme modes. |
| mathematics-extension-2 | 542 | girraween-2025-w-sol-girraween2025_q10 | physics_pulley | 0 | Original 4 kg and 6 kg blocks are pale-grey filled squares against the white PULLEY disc, and the conversion leaves the blocks plain white. shaded:true hatches the block fills so the blocks stay distinct from the disc and background in theme mode. |
| mathematics-extension-2 | 563 | girraween-2026-w-sol-girraween2026q08 | physics_inclined_plane | 0 | Original 5 kg block is light-grey filled on the 30-degree slope with dashed guide lines; the conversion diff records the block unshaded instead of grey. shaded:true hatches the block fill and restores its distinction from the white guide triangle. |
| mathematics-standard | 109 | ms22023std226-a | custom | 1 | Original U-shaped path between the house-side outer rectangle and the inner garden rectangle is stippled/dotted, distinct from the blank garden interior, and the question asks for the area of the path. Converted custom renders two blank rectangle outlines so path and garden are indistinguishable, di |
| mathematics-standard | 136 | ms12024std129 | custom | 1 | Original living area rectangle is stippled over the whole floor except the blank white cupboard rectangle along the bottom edge; tiles are not placed under the cupboard. Converted custom renders both living area and cupboard as blank outlines, so the cupboard area is indistinguishable except by its  |
| physics-2017 | 424 | TG9913 | custom | 2 | Original: both layers are grey-filled (solid light grey over liquid mid grey) while the converted custom layer rects are fill-less outlines. Set both layer rects' fill to white (role word) with shaded:true so both layers hatch and read as shaded regions again. Caveat: a single hatch spacing cannot r |
| physics-2017 | 522 | HL2H18 | custom | 1 | Original: the Sun is a light-grey filled disc at the right focus of the orbit ellipse; the converted custom Sun circle is a fill-less outline. Set the Sun circle's fill to white with shaded:true so only the Sun hatches; the ellipse polygon must stay unfilled. |
| physics-2017 | 523 | OT1LN1 | custom | 2 | Original: the Mass block and the inner pulley hub circle are light-grey filled, while the outer motor ring is white; the converted custom rect and inner circle are fill-less outlines. Set fill white on the Mass rect and inner pulley circle with shaded:true; the outer motor circle must stay unfilled. |
| physics-2017 | 533 | C251VX | custom | 2 | Original: both Star circles are light-grey filled; the converted Star circles are fill-less outlines. Set fill white on the two Star circles with shaded:true so they hatch; the M circle is white in the source and must stay unfilled, and the X dot is an ink marker (excluded from hatching). |
| physics-2017 | 614 | GFE0BO | custom | 3 | Original: the Planet disc and both satellite dots are densely cross-hatched; the converted custom circles are fill-less outlines. Set fill white on the planet circle and the two satellite circles with shaded:true so diagonal hatching approximates the cross-hatching; the two orbit circles must stay u |

- **Deferred:** mathematics-standard idx94 (`ms12023std116`, custom) — the converted custom figure is line-only (cliff outline, seabed line) with no filled polygons to hatch; needs filled polygons added to the custom settings first. It remains unshaded.

### Verification for this addendum

- **Byte-level rescan diff** (`verify_rescan.py` against the rescan backups, temp audit dir): all 8 touched courses PASS — zip entry names/order identical, every non-`course.json` entry byte-identical, changed leaves only at `content.figure_type` / `content.settings` / `content.alt_text`. Changed leaves per course: physics-2017 24, engineering-studies 7, industrial-technology 12, mathematics-advanced 27, mathematics-standard 19, earth-environmental-science 2, chemistry-2017 3, mathematics-extension-2 5.
- **Ext2 wedge re-render:** mathematics-extension-2 idx403/563 re-rendered (print + theme): the incline wedge polygon is `fill="none"` in all four renders, and hatch-line counts (width 1.1, opacity 0.85) match print-to-theme (idx403: 9/9, idx563: 8/8, block only) — the wedge does not hatch.
- **Round-trip parse:** `parseCourseBundle` (Vite `ssrLoadModule` of `frontend/src/lib/exchange.ts`, temp harness since deleted) parses all 8 touched bundles: physics-2017 836, engineering-studies 251, industrial-technology 567, mathematics-advanced 192, mathematics-standard 368, earth-environmental-science 201, chemistry-2017 216, mathematics-extension-2 3070 questions.
- **npm gates (frontend/):** `npm run test:stem-figures` PASS (477/477); `npm run build` PASS (only pre-existing chunk-size and ineffective-dynamic-import warnings); `npm test` PASS (full chained suite, exit 0).
- **Risks:** the hatch direction/spacing differs from source stipple/grey fills on several items (recorded per item in the tables above); physics-2017 idx542/633 and the mathematics-advanced normal curves are the most visibly different. Rebuilding templates from `.qbx` sources would lose these conversions too — port to the `.qbx` sources first, as noted above.

## Follow-up — circle shading, idx83/idx94, and the .qbx port (2026-12-15)

- **Renderer:** `mathematics_circle` angle-style `shade` is no longer forced to 0 (`mathematicsGeometry.ts`, formerly line 3263); the circle generator now paints a translucent sector for `shade >= 1` (radius from the smaller angle arm room, clamped 16–40px × fit; print fill-opacity 0.14, theme 0.3). New test in `frontend/tests/stemFigures.test.mjs`; stem-figures suite is now 478/478. Bounded-region-by-curve and circular-segment shading in `mathematics_coordinate_grid` remain unattempted feature gaps.
- **mathematics-extension-1 idx83** (`me1-abbotsleigh-2016-7_diagram`, questions[639].body[1]) converted to `mathematics_circle` (backup `mathematics-extension-1_20261215-163016.qb`): centre O, diameter BE vertical, tangent at B to A, chords BC/BD/FC/FD/FE/CD/DE/CE, shaded 25° sector at B and 22° sector at F (explicit angle text; point positions estimated from the raster — geometric CBA is 35° and CFD 30°, so the diagram is schematic as in the source). Only that block's `content.figure_type/settings/alt_text` changed.
- **mathematics-standard idx94** (`ms12023std116-fig`, questions[199].body[1]) shaded conversion applied (backup `mathematics-standard_20261215-163154.qb`): the cliff line became a closed white-filled polygon and the ground line a seabed strip polygon, with `shaded:true` — still 8 custom elements, no cap raise. Render-verified: hatch spans the cliff (x128–170) and seabed in both modes.
- **Port to `.qbx` sources (partial, safe subset):** of the 395 shipped conversion candidates (377 prior + 17 rescan + idx83), 54 blocks were ported into asset-based `imports/*.qbx` files where the asset block exists exactly once (physics-2017 24 blocks/6 files, mathematics-extension-1 5/3, mathematics-extension-2 20/6, engineering-studies 5/3; 18 files). Pre-port backups are under `audit\qbx_backups\20261215-163628\`; record in `audit/port_applied.json`. The other 341 cannot be ported mechanically: those courses' current HSC `.qbx` generation is text-only (diagrams recorded as "Diagram:" prose, no image blocks or assets), so there is no block to attach `figure_type/settings/alt_text` to; idx83 and idx94 are shipped-only for the same reason (or missing occurrence). `audit/port_dryrun.json` is the record for a future asset-based re-import. Do not rebuild templates from the text-only `.qbx` generation without first re-importing assets, or those 341 conversions will be lost.
- **Audit:** the 18 touched `.qbx` files were re-run through `scripts/question_import/audit_qbx.py` per file (`--all --schema <per-course .opencode/skills schema>`) before and after the port: **zero new problems on every file** (physics-2017 files clean; ext1/ext2/engineering pre-existing problems identical before/after). Record in `audit/audit_perfile.json`. `scripts/import-schema.json` was not invented; per-course schemas were used as the import docs prescribe.
- **Gates:** `npm run test:stem-figures` PASS 478/478; `npm run build` PASS (pre-existing chunk-size / dynamic-import warnings only); `npm test` PASS (full suite, exit 0).
- **Commit scope:** only the renderer code, its test, and these docs are committed. The `.qb` bundles are deliberately left uncommitted: they also carry the unrelated template-question-id workstream's uncommitted changes, and staging them wholesale would sweep that work in. `imports/` is gitignored, so the `.qbx` port lives on disk (with backups), not in git. Remaining still-C figures are rescan-verified non-convertible (photographs/maps/artwork, multi-panel or >8-primitive scenes, unreadable values); no mass conversion was attempted.

## Follow-up 2 — bounded regions and circular segments (2026-12-15)

Full inventory first: across all 33 shipped template bundles there are 482 stem figures and 2,773 raster blocks. Every raster block already had a per-course classification (`rescan_<course>.json` / `result_*.json` in the audit temp dir). Most of the remainder is photographs, maps, artwork, source excerpts, multi-panel figures, >8-primitive scenes, or unreadable values — converting those to line figures would destroy their content, so they stay raster. This round converted everything newly unlocked by two renderer features: **31 more blocks** (stem total 482 → 513).

- **Renderer — bounded regions in `mathematics_coordinate_grid`:** rows may now be comma-separated multi-inequalities (e.g. `y<=x^2, y>=0, x>=0, x<=2`); `condsRegionPolys` intersects the per-x interval from every condition (curves via their y-lead, lines, vertical bounds) and fills it with the row's `fill` (`hatch` or `tint`). Regions accumulate across rows. Test added; suite 478 → 479.
- **Renderer — circular segments in `mathematics_circle`:** new `settings.segments: [{a, b, mid, shade}]` fills the chord+arc segment through the given mid-angle (validated, capped at 8, hostile-safe). Test added; suite 479 → 480. (`settings.faces` in defaults is vestigial and unused.)
- **Bounded-region conversions (21):** mathematics-extension-1: `0O3SCY`, `4KGIFH`, `7VR9FU`, `UJ86Z1`, `11VZ7C`, `H5U1E1`, `TU271N`, `86P1J8`, `XBU1IG`, `J61XM2`, `S3IJMO`, `VBESR8`, `I0ZL9I`; mathematics-extension-2: `UOP74L`, `O65BPA`, `3Z8HCW`, `1571FI`, `P7H6U3`, `4P1IDS`; mathematics-advanced: `AWFE1C`, `5N2DLR`. Backups `*_20261215-182248.qb` (+ `182306` for `4KGIFH`).
- **Segment/disc conversions (10):** mathematics-advanced `8WX1HM` and mathematics-standard `SHTH33` (semicircle XYZ, shaded segments XY/YZ, 30° at X — note shipped IDs differ from audit-report IDs); mathematics-standard `16OY1S` (pentagon segments); mathematics-extension-2 Argand/disc regions `X366HO`, `OKNL2S`, `GHV7S7` (|z−1|≤√2 wedge), `55O2O4` (|z−1|≤2 disc), `LYQ73P` (annulus 1≤|z|≤2), `O9BV0B` (exterior of Apollonius disc), `LV3PP6` (|z−i|≤2 wedge). Backups `*_20261215-182836.qb`.
- **Recorded differences:** `J61XM2` — no equations are printed in the source; a schematic cubic/line pair with the exact crossings (−3,−1,1) and sign intervals is encoded. `5N2DLR` — source gives no equation (NOT TO SCALE); a schematic even quartic with exact intercepts is encoded. `H5U1E1` — point A is graph-read (a≈1.75). `4KGIFH` — the diagram's minus sign in ln((x−√(x²−4))/2) governs over the bundle text layer, which mis-reads it as plus. Semicircle items omit the 16 cm diameter dimension and NOT TO SCALE note (dimension is in alt text). Stipple/grey source fills become hatch or translucent tint; rotation curl arrows are omitted on several items; the `O9BV0B` dashed boundary draws solid.
- **Deliberately left as raster:** `FA0U38` (symbolic r, w — numeric substitution would misrepresent a proof-in-r,w question), `BVA3TW` (only three ordinates are given by design; any boundary curve would invent data), `6BPM6K` (the figure *is* 2 mm graph paper for a count-the-squares task).
- **Verification:** all 31 render-verified in print + theme (no NaN; hatch/tint/segment fills present; schematic intervals spot-checked). Byte-level diffs vs backups: zip order identical, non-`course.json` entries byte-identical, changed leaves only at `content.figure_type/settings/alt_text`. Gates: `npm run test:stem-figures` PASS 480/480; `npm run build` PASS; `npm test` PASS (exit 0). These 31 are shipped-bundle-only (not ported to the gitignored `.qbx` sources); template installs never update existing courses, so reinstall the templates in the app to see them.
