# Geography template repair — 2026-12-13

Scope: shipped slug `geography` (`frontend/public/templates/hsc/geography/geography.qb`),
audit assignment A20 (`work/template-audit/findings/A20.txt`, severity distinct/worst
S1=101, S2=1 (+5 S2 defects inside S1 questions), S3=17, S4=4, clean=39).
Spec: `docs/template-repair-prompt.md` lines 20-121. Skills loaded: `question-schema`,
`geography-question-import` (WORKFLOW.md read in full).

## Source inventory (`exams/geography/`)

12 PDFs, six paper/marking-guide pairs, 2020-2025. No separate stimulus-booklet PDF and
no audio: in every year the Stimulus Booklet (4 pages, Sources A-O depending on year) is
the **last four pages of the paper PDF itself** (2020 PDF pp.19-22; 2021 pp.23-26;
2022 pp.19-22; 2023 pp.23-26; 2024 pp.23-26; 2025 pp.23-26). Section I is 20 MCQ in
2020-2024 and 15 MCQ in 2025. Every year has both a paper and a marking guide, so all
keys/criteria come from the marking guides.

Copyright-suppressed material inside the official PDFs (grey boxes, image absent):
2020 Source J lower three panels (Stimulus p.4); 2022 Source I (Stimulus p.3);
2023 Source F (Stimulus p.2). See Unresolved.

## Working set and pipeline

- `imports/geography/hsc/*.qbx` reconcile **exactly** to the shipped bank:
  27+28+29+28+27+23 = 162 questions, same ids as shipped `course.json`. No split of the
  shipped `.qb` was needed.
- Repairs were made on copies in `work/template-repair/geography/repaired/` (scratch only;
  `imports/` untouched). Shipped `.qb` backed up first to
  `work/template-repair/geography/geography-before.qb`.
- 72 new image crops: stimulus-booklet sources cropped from the rendered source pages
  (200 dpi PNG for maps/graphs/diagrams, 150 dpi JPEG for photographs), each source once.
  Sources used by 2+ top-level questions are stimuli (`stimuli` + `question_stimuli`);
  single-use sources and in-paper figures are image blocks in the owning question/part
  body with a matching `assets[]` entry. Alt text describes each crop in detail.
- Staged all six repaired `.qbx` (filenames `2020-hsc-geography.qbx` ...
  `2025-hsc-geography.qbx`) into `frontend/public/templates/hsc/geography/` and ran,
  from `frontend/`: `node scripts/build-template-bundles.mjs --course=geography --force`
  Output: `geography: 6 .qbx -> 1 .qb | 162 questions (232 nested) | 72 assets |
  0 unclassified | 32003368 bytes`. The builder deleted the staged `.qbx` files after
  merging, as designed; repaired copies remain in scratch.

## Per-year counts before/after vs printed papers

Bank marks include all Section III choice questions (students attempt two of three in
2020-2024), hence 120 bank marks against a 100-mark paper in those years.

| Year | Questions before | after | Bank marks (printed structure) | Assets | Stimuli (new) | Question-stimulus links |
|---|---|---|---|---|---|---|
| 2020 | 27 | 27 | 120 (Sec I 20 + Sec II 40 + Sec III 3x20) | 14 | 4 | 13 |
| 2021 | 28 | 28 | 120 (20 + 40 + 3x20) | 12 | 6 | 17 |
| 2022 | 29 | 29 | 120 (20 + 40 incl. Q26 4 + 3x20) | 14 | 8 (+2 pre-existing text stimuli) | 26 (incl. 3 pre-existing) |
| 2023 | 28 | 28 | 120 (20 + 40 + 3x20) | 10 | 4 | 14 |
| 2024 | 27 | 27 | 120 (20 + 40 + 3x20) | 13 | 8 | 26 |
| 2025 | 23 | 23 | 100 (Sec I 15 + Sec II 45 + Sec III 20 + Sec IV 20) | 9 | 3 | 13 |
| Total | 162 | 162 | — | 72 | 33 new + 2 pre-existing = 35 shipped | 109 |

No questions were removed (removals: none), so the rebuilt count equals the before
count. Part-level marks already summed to printed allocations in the shipped bank and
were left unchanged; per-year totals above were re-verified on the rebuilt bundle.

## Disposition table — every S1/S2 id (A20)

S1 = 101 ids; S2 = geo202411, plus S2 defects inside S1 questions geo202205,
geo202221, geo202506, geo202513, geo202515 (noted per row). "Fixed" means the referenced
source/figure is now attached (linked stimulus or body/part image asset) from the cited
source page, or the stem/solution defect is corrected from the paper/marking guide.
Nothing was removed.

| id | Disposition | Source page | Notes |
|---|---|---|---|
| geo202003 | image asset in question/part body | Stimulus Booklet p.1, Source A (paper PDF p.19) |  |
| geo202004 | image asset in question/part body | Stimulus p.1, Source B (PDF p.19) |  |
| geo202008 | image asset in question/part body | Paper PDF p.4, food-web diagram |  |
| geo202009 | image asset in question/part body | Stimulus p.1, Source D (PDF p.19) |  |
| geo202010 | image asset in question/part body | Stimulus p.4, Source H (PDF p.22) |  |
| geo202011 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E | Stimulus p.2, Source E (PDF p.20) |  |
| geo202012 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E | Stimulus p.2, Source E (PDF p.20) |  |
| geo202013 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E | Stimulus p.2, Source E (PDF p.20) |  |
| geo202014 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E | Stimulus p.2, Source E (PDF p.20) |  |
| geo202015 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E | Stimulus p.2, Source E (PDF p.20) |  |
| geo202016 | linked stimulus: Source E – Karijini National Park topographic map extract (Western Australia), with Legend for Source E, Source F – Walking track in Karijini National Park (Western Australia) | Stimulus pp.2-3, Sources E+F (PDF pp.20-21) |  |
| geo202017 | linked stimulus: Employment structure in selected countries – ternary graph for Questions 17 and 18 (2020) | Paper PDF p.7, ternary graph |  |
| geo202018 | linked stimulus: Employment structure in selected countries – ternary graph for Questions 17 and 18 (2020) | Paper PDF p.7, ternary graph |  |
| geo202019 | image asset in question/part body | Stimulus p.4, Source I (PDF p.22) |  |
| geo202020 | linked stimulus: Source G – A Karijini National Park gorge (Western Australia) | Stimulus p.3, Source G (PDF p.21) |  |
| geo202021 | image asset in question/part body | Paper PDF p.10, insect-colonies graph |  |
| geo202101 | image asset in question/part body | Stimulus p.1, Source A (PDF p.23) |  |
| geo202102 | image asset in question/part body | Stimulus p.1, Source B (PDF p.23) |  |
| geo202104 | image asset in question/part body | Stimulus p.1, Source C (PDF p.23) |  |
| geo202105 | image asset in question/part body | Stimulus p.1, Source D (PDF p.23) |  |
| geo202107 | image asset in question/part body | Paper PDF p.4, radar graph |  |
| geo202109 | linked stimulus: Source E – Seaford area cadastral map extract | Stimulus p.2, Source E (PDF p.24) |  |
| geo202110 | linked stimulus: Source E – Seaford area cadastral map extract | Stimulus p.2, Source E (PDF p.24) |  |
| geo202111 | linked stimulus: Source E – Seaford area cadastral map extract | Stimulus p.2, Source E (PDF p.24) |  |
| geo202112 | linked stimulus: Source E – Seaford area cadastral map extract, Source F – Seaford area (aerial photograph) | Stimulus pp.2-3, Sources E+F (PDF pp.24-25) |  |
| geo202113 | linked stimulus: Source E – Seaford area cadastral map extract, Source G – Seaford area land use layer over topographic map | Stimulus pp.2-3, Sources E+G (PDF pp.24-25) |  |
| geo202114 | linked stimulus: Bureau of Meteorology diagram for Questions 14-15 (2021) | Paper PDF p.6, BoM diagram |  |
| geo202115 | linked stimulus: Bureau of Meteorology diagram for Questions 14-15 (2021) | Paper PDF p.6, BoM diagram |  |
| geo202116 | linked stimulus: Source H – Quantity of plastics found in Antarctic waters | Stimulus p.4, Source H (PDF p.26) |  |
| geo202117 | linked stimulus: Source H – Quantity of plastics found in Antarctic waters | Stimulus p.4, Source H (PDF p.26) |  |
| geo202118 | linked stimulus: Source I – Scientific research stations in Antarctica | Stimulus p.4, Source I (PDF p.26) |  |
| geo202119 | linked stimulus: Source I – Scientific research stations in Antarctica | Stimulus p.4, Source I (PDF p.26) |  |
| geo202120 | linked stimulus: Source I – Scientific research stations in Antarctica | Stimulus p.4, Source I (PDF p.26) |  |
| geo202121 | image asset in question/part body | Paper PDF p.11, Antarctic cross-section |  |
| geo202201 | linked stimulus: Source A – A street in a major city of the developed world, Source B – A scene of a city in the developed world | Stimulus p.1, Sources A+B (PDF p.19) |  |
| geo202202 | linked stimulus: Source C – World population by age and gender, 2021, Source D – Population growth in selected cities | Stimulus p.1, Sources C+D (PDF p.19) |  |
| geo202204 | image asset in question/part body | Stimulus p.1, Source E (PDF p.19) |  |
| geo202205 | linked stimulus: Source F – Topographic map extract of central Stockholm | Stimulus p.2, Source F (PDF p.20) | Solution corrected: index contours are at 5 m intervals (MG key B kept; shipped solution wrongly cited grid numbers 28-30 as contours). |
| geo202206 | linked stimulus: Source F – Topographic map extract of central Stockholm | Stimulus p.2, Source F (PDF p.20) |  |
| geo202207 | linked stimulus: Source F – Topographic map extract of central Stockholm | Stimulus p.2, Source F (PDF p.20) |  |
| geo202208 | linked stimulus: Source F – Topographic map extract of central Stockholm; image asset in question/part body | Stimulus p.2, Source F (PDF p.20) + paper PDF p.4 cross-sections A-D |  |
| geo202209 | linked stimulus: Source G – Inner Stockholm and surrounds | Stimulus p.3, Source G (PDF p.21) |  |
| geo202210 | linked stimulus: Source G – Inner Stockholm and surrounds | Stimulus p.3, Source G (PDF p.21) |  |
| geo202212 | linked stimulus: Source F – Topographic map extract of central Stockholm, Source G – Inner Stockholm and surrounds; image asset in question/part body; **action_required** (suppressed source, see Unresolved) | Stimulus pp.2-3, Sources F+G+K (PDF pp.20-21); Source I suppressed (p.3) | Source I (Stockholm landscape photograph) is copyright-suppressed in the official PDF (grey box, Stimulus p.3), so it cannot be attached. F, G and K attached; question tagged action_required; MG key D kept. |
| geo202213 | linked stimulus: Source L – Cartogram of solar capacity and potential | Stimulus p.4, Source L (PDF p.22) |  |
| geo202214 | linked stimulus: Source L – Cartogram of solar capacity and potential | Stimulus p.4, Source L (PDF p.22) |  |
| geo202215 | image asset in question/part body | Stimulus p.4, Sources M+N (PDF p.22) |  |
| geo202216 | linked stimulus: Source O – Climate graph for the Darling Downs | Stimulus p.4, Source O (PDF p.22) |  |
| geo202217 | linked stimulus: Source O – Climate graph for the Darling Downs | Stimulus p.4, Source O (PDF p.22) |  |
| geo202218 | linked stimulus: Source C – World population by age and gender, 2021 | Stimulus p.1, Source C (PDF p.19) |  |
| geo202219 | linked stimulus: Source D – Population growth in selected cities | Stimulus p.1, Source D (PDF p.19) |  |
| geo202220 | linked stimulus: Source F – Topographic map extract of central Stockholm; **action_required** (suppressed source, see Unresolved) | Stimulus p.2, Source F (PDF p.20); Source I suppressed (p.3) | Source I photograph is copyright-suppressed in the official PDF, so the time-of-day question cannot be sourced. F attached; question tagged action_required; MG key C kept; shipped solution (invented shadow description) replaced with key statement. |
| geo202221 | linked stimulus: Source F – Topographic map extract of central Stockholm; image asset in question/part body | Stimulus p.2, Source F (PDF p.20) + paper PDF p.10 transect strip | Part (a) answer/solution corrected to MG sample transect (MG p.2): open space, public building, open space, water body, open space, coniferous forest. Shipped answer/solution disagreed on ordering. |
| geo202224 | stem text restored from printed paper (no source needed) | Paper PDF p.13, printed Q24(a)-(b) stems (no source) | Part stems restored verbatim from printed paper Q24 (paper PDF p.13); previously the tasks existed only in the answers/solutions. |
| geo202301 | linked stimulus: Source A – Global olive oil market revenue over time | Stimulus p.1, Source A (PDF p.23) |  |
| geo202303 | linked stimulus: Source B – Impacts of the global olive oil industry | Stimulus p.1, Source B (PDF p.23) |  |
| geo202304 | linked stimulus: Source B – Impacts of the global olive oil industry | Stimulus p.1, Source B (PDF p.23) |  |
| geo202306 | image asset in question/part body | Stimulus p.1, Source C (PDF p.23) |  |
| geo202307 | linked stimulus: Source D – Pictorial map of lower Manhattan, New York City | Stimulus p.2, Source D (PDF p.24) |  |
| geo202308 | linked stimulus: Source D – Pictorial map of lower Manhattan, New York City; image asset in question/part body | Stimulus p.2, Sources D+E (PDF p.24) |  |
| geo202310 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202311 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202312 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202313 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202314 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202315 | image asset in question/part body | Stimulus p.4, Source H (PDF p.26) |  |
| geo202316 | linked stimulus: Source A – Global olive oil market revenue over time | Stimulus p.1, Source A (PDF p.23) |  |
| geo202317 | linked stimulus: Source G – Topographic map extract of New York City | Stimulus p.3, Source G (PDF p.25) |  |
| geo202318 | linked stimulus: Source G – Topographic map extract of New York City; **action_required** (suppressed source, see Unresolved) | Stimulus p.3, Source G (PDF p.25); Source F suppressed (p.2) | Source F (distorted aerial photograph) is copyright-suppressed in the official PDF ('Due to copyright restrictions...', Stimulus p.2), so point Y on Source F cannot be sourced. G attached; tagged action_required; MG key A kept. |
| geo202319 | linked stimulus: Source G – Topographic map extract of New York City; **action_required** (suppressed source, see Unresolved) | Stimulus p.3, Source G (PDF p.25); Source F suppressed (p.2) | Source F is copyright-suppressed in the official PDF (Stimulus p.2), so its scale cannot be sourced. G attached; tagged action_required; MG key D kept. |
| geo202320 | image asset in question/part body | Stimulus p.4, Source I (PDF p.26) |  |
| geo202401 | image asset in question/part body | Stimulus p.1, Source A (PDF p.23) |  |
| geo202404 | linked stimulus: Source B – Regional university hubs | Stimulus p.1, Source B (PDF p.23) |  |
| geo202405 | linked stimulus: Source B – Regional university hubs | Stimulus p.1, Source B (PDF p.23) |  |
| geo202406 | linked stimulus: Source C – Economic contribution of Regional Universities Network (RUN) 2015-2018 | Stimulus p.1, Source C (PDF p.23) |  |
| geo202407 | linked stimulus: Source D – Map of Aogashima Island | Stimulus p.2, Source D (PDF p.24) |  |
| geo202408 | linked stimulus: Source D – Map of Aogashima Island | Stimulus p.2, Source D (PDF p.24) |  |
| geo202409 | linked stimulus: Source D – Map of Aogashima Island | Stimulus p.2, Source D (PDF p.24) |  |
| geo202410 | linked stimulus: Source D – Map of Aogashima Island, Source E – Aogashima Island (aerial photograph, point Y), Source F – Aogashima Island port, Source G – Text on Aogashima Island | Stimulus pp.2-3, Sources D+E+F+G (PDF pp.24-25) |  |
| geo202411 | image asset in question/part body | Paper PDF p.5, two-ecosystems diagram | S2 ambiguous options flagged in audit. MG key D kept (only defensible marked key; solution now explains the mobility/fragmentation reason). Option A (nutrient loss) remains arguable - see Unresolved. |
| geo202412 | linked stimulus: Source D – Map of Aogashima Island, Source F – Aogashima Island port | Stimulus pp.2-3, Sources D+F (PDF pp.24-25) |  |
| geo202413 | linked stimulus: Source H – Topography of Aogashima Island and surrounds | Stimulus p.3, Source H (PDF p.25) |  |
| geo202414 | linked stimulus: Source I – Meteogram for Aogashima Island | Stimulus p.3, Source I (PDF p.25) |  |
| geo202415 | linked stimulus: Source I – Meteogram for Aogashima Island | Stimulus p.3, Source I (PDF p.25) |  |
| geo202417 | image asset in question/part body | Stimulus p.4, Source J (PDF p.26) |  |
| geo202418 | linked stimulus: Source D – Map of Aogashima Island, Source E – Aogashima Island (aerial photograph, point Y), Source F – Aogashima Island port, Source H – Topography of Aogashima Island and surrounds | Stimulus pp.2-3, Sources D+E+F+H (PDF pp.24-25) |  |
| geo202419 | linked stimulus: Source D – Map of Aogashima Island | Stimulus p.2, Source D (PDF p.24) |  |
| geo202420 | linked stimulus: Source D – Map of Aogashima Island, Source E – Aogashima Island (aerial photograph, point Y) | Stimulus pp.2-3, Sources D+E (PDF pp.24-25) |  |
| geo202421 | linked stimulus: Source D – Map of Aogashima Island; image asset in question/part body | Stimulus p.2, Source D (PDF p.24) + paper PDF p.11 cross-section |  |
| geo202502 | image asset in question/part body | Stimulus p.1, Source A (PDF p.23) |  |
| geo202503 | image asset in question/part body | Stimulus p.1, Source B (PDF p.23) |  |
| geo202504 | image asset in question/part body | Stimulus p.2, Source C (PDF p.24) |  |
| geo202505 | image asset in question/part body | Paper PDF p.3, forest food web |  |
| geo202506 | linked stimulus: Source D – Vauban, an area of the city of Freiburg (satellite image), Source E – Photograph of hikers in the Black Forest (48N) | Stimulus p.2, Sources D+E (PDF p.24) | Solution corrected to MG key D: Source D vertical satellite image, Source E ground-level photograph (shipped solution described E as oblique = option C). |
| geo202508 | linked stimulus: Source F – Topographic map extract of Freiburg | Stimulus p.3, Source F (PDF p.25) |  |
| geo202509 | linked stimulus: Source F – Topographic map extract of Freiburg | Stimulus p.3, Source F (PDF p.25) |  |
| geo202510 | linked stimulus: Source F – Topographic map extract of Freiburg | Stimulus p.3, Source F (PDF p.25) |  |
| geo202511 | linked stimulus: Source F – Topographic map extract of Freiburg | Stimulus p.3, Source F (PDF p.25) |  |
| geo202512 | linked stimulus: Source D – Vauban, an area of the city of Freiburg (satellite image), Source F – Topographic map extract of Freiburg | Stimulus pp.2-3, Sources D+F (PDF pp.24-25) |  |
| geo202513 | image asset in question/part body | Paper PDF p.6, weather map | Solution corrected to MG key C: clockwise flow around the Dublin high; NNE at Paris (shipped solution described anti-clockwise = option D). |
| geo202514 | image asset in question/part body | Stimulus p.4, Source G (PDF p.26) |  |
| geo202515 | linked stimulus: Source E – Photograph of hikers in the Black Forest (48N) | Stimulus p.2, Source E (PDF p.24) | MG key is 'B and C' (both accepted). Template keeps B as the single marked key; solution/marking criteria now state this. action_required tag removed. |

## S3/S4 questions touched (same questions only)

- geo202022 (S3): linked stimuli Sources E, F, G (2020 Stimulus pp.2-3) — parts (b)-(c)
  now sourced; part (a) is generic.
- geo202023 (S3): Source J top collage panel attached to the parent body (2020 Stimulus
  p.4). The lower three Source J panels are copyright-suppressed in the official PDF;
  part (c) (roles of world cities) is answerable from the visible collage, so the
  question was **not** tagged action_required. See Unresolved.
- geo202122 (S3): linked stimuli Sources E, F, G (2021 Stimulus pp.2-3).
- geo202222 (S3): linked stimuli Sources A, B (2022 Stimulus p.1).
- geo202223 (S3 incomplete_stem_part_b): part (b) stem restored verbatim from printed
  paper (2022 PDF p.12); Source H text stimulus linked for part (a).
- geo202325 (S3): technology-advances graph cropped from paper PDF p.18 and attached.
- geo202321 (S4 flattened_graph_table): ternary graph cropped from paper PDF p.11 and
  attached to the parent body.
- geo202422 (S3 parts (a)-(c) sources; S4 cross-ref note): linked stimuli Sources D, G
  (2024 Stimulus pp.2-3); part (d) succession diagram cropped from paper PDF p.13 and
  attached to part (d). The "(a)-(c)" referral in the stem is the paper's own wording
  for the stimulus referral; part (d) follows on the continued page - left as printed.
- geo202424 (S3): linked stimulus Source C (2024 Stimulus p.1); the 2016 Parliamentary
  extract was already transcribed in part (c).
- geo202516, geo202517, geo202518 (S3): linked stimulus Source F (2025 Stimulus p.3);
  geo202518 also linked Source E (its part (a) allows either).

S3/S4 not touched (out of scope, no source needed to make them usable as shipped):
geo202025, geo202026, geo202027, geo202425, geo202426, geo202427 (extended-response
"Sample answer per marking guidelines" solutions - no stimulus missing; not in S1/S2 scope);
geo202326, geo202327, geo202328 (S4 optional Stimulus Booklet reference in Section III
instructions; questions are generic essays and answerable without it).

## Unresolved / action_required (with evidence)

Four questions depend on material that is copyright-suppressed in the official PDFs
themselves. Per repair rule 7 they are kept, tagged `action_required`, keyed from the
marking guide, and no unseen content was guessed:

1. **geo202212** (2022 Q12, largest scale): Source I ("A Stockholm landscape") is a grey
   box reading "This material cannot be displayed due to copyright issues" (2022
   Stimulus p.3, PDF p.21) with only a marinas.com URL. Sources F, G and K are attached;
   MG key D kept.
2. **geo202220** (2022 Q20, time of day of Source I photograph): same suppressed Source I
   photograph - the shadow information the question tests does not exist in the source
   PDF. Source F attached; MG key C kept; shipped solution's invented shadow description
   replaced with the key statement.
3. **geo202318** (2023 Q18, helicopter flight from point Y on Source F): Source F
   ("Distorted aerial photograph of New York City") is suppressed - "Due to copyright
   restrictions, this material cannot be displayed until permission has been obtained"
   (2023 Stimulus p.2, PDF p.24). Point Y exists only on that photograph. Source G
   attached; MG key A kept.
4. **geo202319** (2023 Q19, scale of Source F): same suppressed source; scale cannot be
   sourced. Source G attached; MG key D kept.

Partial suppression (not tagged): **geo202023** part (c) - 2020 Source J lower panels
are grey "cannot be displayed due to copyright issues" boxes (Stimulus p.4), but the
visible top collage panel (New York world-city imagery) was attached and part (c)'s
generic task (explain roles of world cities as economic/cultural authorities) is
answerable from it. If a reviewer wants the full collage, this needs licensing.

Other flagged ambiguities, resolved by keeping the marking-guide key (repair rule 5):

- **geo202411** (S2 ambiguous options): MG key D kept; solution rewritten to justify D
  (fragmentation reduces organism mobility). Option A (nutrient loss through patch
  edges) is also defensible in isolation - the audit flag stands as a known ambiguity
  in the printed question itself, not an import error.
- **geo202515** (S2 multiple defensible keys): the 2025 marking guide accepts **both**
  B (10 am) and C (2 pm). The template can only mark one correct option, so B (first
  listed by the guide) is kept and the solution/marking criteria now state that the
  guide also accepts C. Students selecting C in-app will be marked wrong against the
  printed guide's acceptance - flagged here because the builder requires exactly one
  correct option.

Also noted: 2022 Source J ("Looking across South Djurgarden...") is printed in the
Stimulus Booklet but never referred to by any question (text search of the paper);
it was not cropped. 2023 Q4 SDG-icon strip (paper PDF p.3) was not cropped because the
shipped options already transcribe each SDG set as text; Source B (the actual stimulus)
is now linked.

## Validation (all run, results)

- `python scripts/question_import/audit_qbx.py <repaired .qbx>
  --schema .opencode/skills/geography-question-import/import-schema.json` on each of
  the six repaired bundles **before staging: no problems** (27/28/29/28/27/23 top-level,
  72 assets in total). Baseline shipped 2020 bundle also audited clean, confirming the
  audit path/schema pairing.
- Builder: `node scripts/build-template-bundles.mjs --course=geography --force` from
  `frontend/` succeeded first try: 162 questions, 72 assets, 0 unclassified.
- Placeholder grep on the **rebuilt** `course.json` question data for ACTION_REQUIRED,
  "preserved in packaged", "not retained", "must be attached", "Solve the printed
  mathematical problem", "Printed subquestion", "[Figure", "(image in original exam)":
  **zero hits** (the only `action_required` occurrences are the tag on the four
  suppressed-source questions above).
- Asset linkage on rebuilt bundle: 72 asset files in the zip, 72 referenced, 0 orphaned,
  0 missing; all 109 question-stimulus links resolve. Spot-checked stimuli are in the
  zip and linked: stim-2020-source-e (map + legend), stim-2022-source-f,
  stim-2024-source-d, stim-2025-source-f.
- MCQ keys: every shipped key was re-checked against the marking-guide answer key page
  for its year (2020-2025) before and after repair - all match, including the five
  flagged questions (geo202205 B, geo202506 D, geo202513 C, geo202515 B, geo202411 D);
  only their solutions/criteria wording was wrong and has been corrected.
- Marks: per-year bank totals unchanged and reconciled to printed section structures
  (table above); part sums inside multipart questions were already consistent and are
  enforced by the builder/audit.
- Every cropped asset was visually checked against its source page rendering
  (contact sheets per year, plus individual views of all in-paper figure crops);
  nine crops were re-cropped once to fix clipped axis labels/edges, and the two rotated
  2023 landscape sources were rotated to reading orientation.

## What was NOT checked

- Frontend production build/tests and the template-audit extractor re-run were **not**
  run (controller-central per the assignment annex: `build-template-bundles.mjs` only,
  with `--course=geography`).
- No live in-app rendering check; correctness of stimulus/image rendering rests on the
  builder's asset/stimulus rewriting (verified structurally on the rebuilt zip) and on
  existing shipped precedent for stimulus images in other banks.
- Clean (non-S1/S2) questions were not re-transcribed page-by-page; they were checked
  only for unresolved Source/figure references via the paper referral lines. Two clean
  questions whose bodies describe a simple diagram in text (2021 Q6 food chain, 2025 Q21
  sustainability pillars) were left as transcribed text.
- The four action_required questions and geo202023's suppressed panels cannot be
  completed from the supplied PDFs; they need licensed source images if they are ever
  to be un-tagged.
- Scratch artefacts (scripts, renders, crops, repaired `.qbx` copies, pre-repair
  backup) are under `work/template-repair/geography/` (gitignored work area).

## Post-repair removal — 2026-12-13 (user decision)

User decision (2026-12-13): questions whose necessary image/diagram is
copyright-suppressed in the printed paper must be REMOVED (geography only in
this pass). Applied to the shipped bank above (162 tops).

Removed top-level ids (4): `geo202212`, `geo202220`, `geo202318`, `geo202319`.
Each depends on a copyright-suppressed photograph in the stimulus booklet
(evidence in Unresolved above, lines ~206-224): 2022 Source I (Stockholm
landscape photograph, grey box) for geo202212 (largest scale across F/G/I/K)
and geo202220 (time of day from Source I shadows); 2023 Source F (distorted
aerial photograph of New York City, suppressed) for geo202318 (point Y exists
only on Source F) and geo202319 (scale of Source F). No surviving question
references these question numbers, and neither removed question has parts or
children.

`geo202023` KEPT (verified, not removed): only part (c) refers to Source J,
and its stem is generic — "Explain the roles of world cities as centres of
economic and cultural authority" (5 marks). The visible Source J top collage
panel (New York imagery: Wall St, Broadway, Statue of Liberty, Times Square)
is attached to the parent body and suffices to answer: the marking guide's
3-mark band ("Outlines the roles...") and 2-mark band ("Describes the role of
ONE world city...") require no specific suppressed-panel detail, and the
5-mark band requires only referring to Source J (satisfiable from the visible
panel). Parts (a) 3 marks and (b) 5 marks do not use Source J at all. Unlike
the four removals — where the keyed answer cannot be derived without the
suppressed image — part (c) can be answered without the lower panels, so the
question stays. (Full collage still needs licensing if ever wanted.)

Method (per `work/template-repair/PLAN.md` pipeline annex): current shipped
`geography.qb` copied first to
`work/template-repair/geography/geography-before-removal.qb` (SHA-256 matched
shipped; older `geography-before.qb` predates the repair and was ignored).
Edited scratch working set `work/template-repair/geography/repaired/*.qbx`
via python unzip/edit/rezip: deleted the 4 tops and their 5
`question_stimuli` rows (2022: geo202212-F/G, geo202220-F; 2023:
geo202318-G, geo202319-G); kept all stimuli (F and G in 2022 and G in 2023 are
shared with surviving questions — stimulus count unchanged at 35 shipped);
also dropped the now-orphaned single-use asset `assets/geo2022_srck.jpg`
(only referenced by geo202212) from the 2022 bundle. Staged ALL six year
bundles into `frontend/public/templates/hsc/geography/` and rebuilt from
`frontend/`: `node scripts/build-template-bundles.mjs --course=geography
--force` → `geography: 6 .qbx -> 1 .qb | 158 questions (228 nested) |
71 assets | 0 unclassified | 31900331 bytes` (builder consumed the staged
`.qbx` files as designed; repaired copies remain in scratch).
`copy-hsc-bundles.mjs`, unscoped build, `work/template-audit/extract.py` and
frontend build/tests were NOT run.

Counts: tops 162 -> 158 (= 162-4). Per year after: 2020: 27, 2021: 28,
2022: 27 (29-2), 2023: 26 (28-2), 2024: 27, 2025: 23. Bank marks fall by
1 mark per removed MCQ (2022 and 2023 bank totals 120 -> 118; Section I now
18 MCQs in those years) — expected consequence of the removals; printed
papers unchanged. Assets 72 -> 71 files (orphaned `geo2022_srck` dropped);
stimuli 35 unchanged; question-stimulus links 109 -> 104.

Validation: `python work/template-repair/verify_slug.py geography` on the
rebuilt `.qb`: `tops=158`, `placeholder_hits=0`, `action_required_tagged=0`
(the four removed questions were the only tagged ones), MCQ keys
A25/B32/C29/D25 over 111 MCQs. Rebuilt-bundle checks: none of the 4 removed
ids present; `geo202023` present intact (parts a/b/c 3/5/5, `geo2020_srcj_top`
asset); 0 dangling stimulus links; 0 missing/orphaned asset files.
Rebuilt `.qb` left uncommitted.

## Classification restore (2026-12-14)

Final-pass regression (`work/template-repair/PLAN.md`): geography lost
syllabus dot-point codes on 112 questions (incl. parts) — staged repair
bundles carried topic-level `node_codes` only, and the builder remaps
codes-first then expands ancestors (`build-template-bundles.mjs:152-231`),
so dot points were never re-derived. HEAD (pre-repair) shipped bundle had
a `-D<n>` code on every one of its 232 nodes. Codes restored from HEAD.

Backup: current shipped `geography.qb` copied to
`work/template-repair/geography/geography-pre-classification-fix.qb`
(31,900,331 bytes) before any change.

Working bundles: the repair-dir `*.qbx` set was stale (162 tops — pre-
removal — and no assets/stimuli), so per brief the CURRENT shipped
`course.json` was split into per-year scratch bundles
(`work/template-repair/geography/classification-fix/`): tops grouped by
first 4-digit year in `question_id` (2020: 27, 2021: 28, 2022: 27,
2023: 26, 2024: 27, 2025: 23 = 158), each bundle carrying the full
71-file `assets/` set byte-identical plus that year's `stimuli` /
`question_stimuli` (builder dedupes assets by hash; stimuli grouped by
linked top year — no cross-year stimuli exist).

Patch: recursive walk of every question/part; where `node_codes` had no
code matching `/-D\d+$/` and the HEAD map (path tuple of
`question_id`/`part_label` from top → `(node_codes, node_names)`) had an
entry with a dot-point code, `node_codes` and `node_names` were set from
HEAD. **Patched: 112. Unmatched (still lacking dot codes): none** —
every current path exists in HEAD (the only HEAD-only paths are the 4
removed tops' subtrees: geo202212, geo202220, geo202318, geo202319).

Staged all six bundles into `frontend/public/templates/hsc/geography/`
and rebuilt from `frontend/`:
`node scripts/build-template-bundles.mjs --course=geography --force` →
`geography: 6 .qbx -> 1 .qb | 158 questions (228 nested) | 71 assets |
0 unclassified | 31928839 bytes`. `copy-hsc-bundles.mjs`, unscoped build,
`extract.py`, frontend build/tests NOT run; shipped `.qb` not hand-edited.

Counts before -> after: tops 158 -> 158; nested nodes 228 -> 228;
no-dot-point nodes 112 -> 0; assets 71 -> 71 (same set); stimuli
35 -> 35 (identical); question-stimulus links 104 -> 104 (identical).

Validation:

- Dot-scan on rebuilt `.qb` (brief's one-liner logic; file-run because
  PowerShell quoting breaks the inline `exec`): `NO-DOTPOINT: 0 []`.
- `python work/template-repair/verify_slug.py geography`: `tops=158`,
  `placeholder_hits=0`, `action_required_tagged=0`, MCQ keys
  A25/B32/C29/D25 over 111 MCQs.
- Deep compare rebuilt vs pre-fix backup (`classification-fix/verify_fix.py`):
  all 228 node paths identical; 0 content diffs ignoring
  `node_codes`/`node_names`/`node_ids`; every patched node's rebuilt
  `node_codes` exactly equals its HEAD codes; stimuli, links and asset
  file set byte-/value-identical. Only classification changed.

Rebuilt `.qb` left uncommitted.
