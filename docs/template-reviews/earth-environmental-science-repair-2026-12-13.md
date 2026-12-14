# Earth and Environmental Science — template repair log (2026-12-13)

Assignment A08 repair following `docs/template-repair-prompt.md`. Skill source
(mandatory, unzipped and followed): `skills/templates/earth-environmental-science-question-import.skill`
-> `work/template-repair/earth-environmental-science/skill/` (SKILL.md / WORKFLOW.md /
import-schema.json / nodes.txt / scripts incl. crop.py, audit_qbx.py, qbx_lib.py).
Question-schema concepts per the imported skill's WORKFLOW (body/hint/answer/solution/
marking_criteria slots, parts hierarchy, MCQ rules, asset rules).

## Inventory

- Sources: `exams/earth-environmental-science/` — complete paper + marking-guide pairs
  for 2020, 2021, 2022, 2023, 2024, 2025 (12 PDFs, no stimulus booklets or audio).
  Every affected question was read page-by-page in both paper and marking guide.
- Shipped bank before repair: 203 top-level questions (2020: 33, 2021: 32, 2022: 34,
  2023: 35, 2024: 34, 2025: 35), 1 zip asset, 1 stimulus (Geological Time Scale).
- Feeding bundles `imports/earth-environmental-science/hsc/*.qbx` total 208 questions:
  five MCQs present there were never shipped (ees202017, ees202019, ees202020,
  ees202120, ees202420). They are outside A08 scope and were NOT added (builder count
  must equal 203 minus documented removals). Their absence is visible in the per-year
  mark totals below.
- Audit scope (A08): S1 95, S2 1, S3 4, S4 12, clean 91.

## Pipeline path

1. Skill bundle unzipped to scratch (above). Scratch only:
   `work/template-repair/earth-environmental-science/`.
2. Working set: imports did not match the shipped 203 exactly, so the shipped
   `frontend/public/templates/hsc/earth-environmental-science/earth-environmental-science.qb`
   was split into per-year .qbx in scratch `staging/` (questions.json with
   course_id/course_name/questions + byte-identical shipped assets; the Geological
   Time Scale stimulus kept only in the 2020 file, as shipped). Backup of the
   original .qb: scratch `orig/earth-environmental-science.qb.bak`.
3. Edits applied by python unzip/edit/rezip of questions.json (repair.py + specs*.py),
   preserving all other members. New figure assets cropped from the printed papers
   (PyMuPDF clips at 200 dpi, `crop_all.py`/`recrop.py`) as `assets/<id>.png`, declared
   in the owning question/part `assets[]` with `asset_path` = bare id and fine alt text
   (`alts.py`). 69 crops, 69 distinct asset ids (one shared graph crop serves
   ees202013/ees202014). Tables legible in print were transcribed as `table` blocks
   instead of crops (listed per question in the disposition notes).
4. Truncated stems restored verbatim from the papers, including printed (a)/(b)
   part structure and marks; answers/criteria/sample answers transcribed from the
   marking guides, allocation first (`"3 marks: ..."`). Every MCQ touched was
   independently solved and checked against the marking-guide key (see notes).
5. Pre-staging validation: `skill/scripts/audit_qbx.py --schema skill/import-schema.json`
   per bundle, full problem list (see Validation).
6. Staging + rebuild (danger respected): backup .qb saved to scratch first; all six
   per-year .qbx staged into `frontend/public/templates/hsc/earth-environmental-science/`;
   `node scripts/build-template-bundles.mjs --course=earth-environmental-science --force`
   run from `frontend/`; new top count 203 == 203 - 0 removals. No copy-hsc-bundles,
   no unscoped build, no frontend build/tests run. Nothing committed.
7. Question ids unchanged throughout (no id mapping needed; no removals).

## Per-year marks reconciliation (top-level marks sum vs printed paper total 100)

| Year | Shipped tops | Marks sum | Printed total | Difference |
|---|---:|---:|---:|---|
| 2020 | 33 | 97 | 100 | -3: shipped bank has never contained Q17/Q19/Q20 MCQs (present in imports/) |
| 2021 | 32 | 99 | 100 | -1: shipped bank has never contained Q20 MCQ |
| 2022 | 34 | 100 | 100 | 0 |
| 2023 | 35 | 100 | 100 | 0 |
| 2024 | 34 | 99 | 100 | -1: shipped bank has never contained Q20 MCQ |
| 2025 | 35 | 100 | 100 | 0 |

All repaired multipart questions sum part-by-part to their printed header totals
(verified programmatically on the rebuilt course.json: zero mismatches).

## Disposition — every S1/S2 question in A08 (96 ids)

| ID | Disposition |
|---|---|
| ees202023 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202024 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.16; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202025 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.17; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202026 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.18; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202027 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.19; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202028 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.20; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202029 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.21; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202030 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.22; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202032 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202033 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.25; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202034 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.26; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202035 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.27; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202036 | fixed — full stem (and printed parts, where present) restored verbatim from 2020 paper PDF p.29; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2020 marking guide (allocation-first). |
| ees202121 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.14; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202122 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202123 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.16; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202124 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.17; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202125 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.18; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202126 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.19; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202127 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.21; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202128 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.22; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202129 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202130 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.26; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202131 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.28; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202132 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.32; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202133 | fixed — full stem (and printed parts, where present) restored verbatim from 2021 paper PDF p.33; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2021 marking guide (allocation-first). |
| ees202221 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.14; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202222 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202224 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.17; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202225 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.18; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202226 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.19; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202227 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.20; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202228 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.22; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202229 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202230 | action_required — stem and parts (a)/(b) restored verbatim from 2022 paper PDF p.26; the two graphs the parts depend on are withheld in the printed paper itself ('This material cannot be displayed due to copyright issues', with source URL, PDF p.26). No image fabricated; question tagged action_required; MG criteria and sample answers transcribed. |
| ees202231 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.28; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202232 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.30; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202233 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.32; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202234 | fixed — full stem (and printed parts, where present) restored verbatim from 2022 paper PDF p.35; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2022 marking guide (allocation-first). |
| ees202322 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202324 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.17; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202325 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.18; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202326 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.19; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202327 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.20; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202328 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.22; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202329 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202330 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.26; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202331 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.27; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202332 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.28; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202333 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.30; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202334 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.32; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202335 | fixed — full stem (and printed parts, where present) restored verbatim from 2023 paper PDF p.34; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2023 marking guide (allocation-first). |
| ees202423 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202426 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.19; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202427 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.20; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202428 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.22; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202429 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202430 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.26; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202431 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.27; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202432 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.28; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202433 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.30; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202434 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.32; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202435 | fixed — full stem (and printed parts, where present) restored verbatim from 2024 paper PDF p.33; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2024 marking guide (allocation-first). |
| ees202521 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.13; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202522 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.14; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202523 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202524 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.15; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202525 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.16; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202526 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.18; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202527 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.20; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202530 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.23; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202531 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.24; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202532 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.25; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202533 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.26; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202534 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.28; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202535 | fixed — full stem (and printed parts, where present) restored verbatim from 2025 paper PDF p.30; figures/tables on that page cropped as assets or transcribed as table blocks; marking criteria and sample answer transcribed from the 2025 marking guide (allocation-first). |
| ees202013 | fixed — shared graph cropped from 2020 paper PDF p.5 and attached (scenario X reaches about +1.9°C over the ~15°C baseline by 2100 ≈ 17°C, key D verified). |
| ees202105 | action_required — stem restored and outcome-table options transcribed as text rows from 2021 paper PDF p.3; the model diagram the question depends on is replaced in the printed paper by a copyright box ('Due to copyright restrictions, this material cannot be displayed until permission has been obtained', PDF p.3), so no crop exists. Key D retained from the 2021 marking guide; question tagged action_required. |
| ees202117 | fixed — Gangotri glacier cross-section cropped from 2021 paper PDF p.10; key B verified by measuring leading-edge distances per interval on the to-scale drawing (1935-1950 fastest). |
| ees202201 | fixed — shipped body was the Questions 10-12 water-quality table mislabelled as Q1; true Q1 stem and options restored from 2022 paper PDF p.2 ('The frozen water part of the Earth's system is the' — cryosphere, key B per marking guide, independently verified). |
| ees202207 | fixed — rock-strata diagram cropped from 2022 paper PDF p.4 and attached; options/key unchanged (A, marking guide). Auditor noted A/D both defensible: judged A uniquely best because the diagram combines absolute dating of volcanic ash layers with relative (superposition) bracketing of the fossil layer, while D (radiometric + absolute) combines a method with its own category. |
| ees202220 | fixed — seismogram panel and station/epicentre location map cropped from 2022 paper PDF p.10 and attached; options W/X/Y/Z retained; key X from marking guide and checked against P-arrival order (AUKAR earliest, MBWA latest). |
| ees202306 | fixed — fossil time-range diagram cropped from 2023 paper PDF p.4; key Y verified (shortest range). |
| ees202317 | fixed — four option graphs cropped separately from 2023 paper PDF p.9 and attached inside the MCQ options with text descriptions of each curve; key C verified independently (CO2 rose steadily and increasingly steeply, 1970-2020). |
| ees202319 | fixed — timeline transcribed as a table from 2023 paper PDF p.10; four donut-chart options cropped separately with segment percentages transcribed in option text; key D verified against Late Archean/Mid Proterozoic timings (34% / 22% / 44%). |
| ees202411 | fixed — Arctic sea-ice graph cropped from 2024 paper PDF p.5; key B verified by extrapolating the grey trend line (≈0.04 million km2/year; below 13 million km2 by ~2032). |
| ees202419 | fixed — shared stimulus intro and abalone measuring-tool image cropped from 2024 paper PDF p.10 and attached; key D retained from marking guide (smallest minimum size, 10 cm, in Port Phillip Bay is consistent with a more abundant stock; other options assert maturity/growth/threat facts the tool does not state). |
| ees202507 | fixed — river-system diagram cropped from 2025 paper PDF p.5 (W at waterfall, X rapids, Y mid-course, Z estuary/ocean); key W verified (greatest head at waterfall). |
| ees202518 | fixed — stacked-bar fuel graph and the four option graphs cropped from 2025 paper PDF p.10, options attached as images with text descriptions of each trend; key D verified independently (black coal ~60%→35%, renewables ~7%→30%). |
| ees202106 | fixed — bare-letter short_answer converted to multiple_choice with stem, figure (where printed) and all four options transcribed from 2021 paper PDF p.3; key set from marking guide and independently solved. |
| ees202110 | fixed — bare-letter short_answer converted to multiple_choice with stem, figure (where printed) and all four options transcribed from 2021 paper PDF p.5; key set from marking guide and independently solved. |
| ees202116 | fixed — bare-letter short_answer converted to multiple_choice with stem, figure (where printed) and all four options transcribed from 2021 paper PDF p.9; key set from marking guide and independently solved. |
| ees202210 | fixed — bare-letter short_answer converted to multiple_choice with stem, figure (where printed) and all four options transcribed from 2022 paper PDF pp.6-7; key set from marking guide and independently solved. |
| ees202310 | fixed — bare-letter short_answer converted to multiple_choice with stem, figure (where printed) and all four options transcribed from 2023 paper PDF p.6; key set from marking guide and independently solved. |
| ees202414 | fixed — shared investigation intro and waste-mass table (transcribed as a table block from 2024 paper PDF p.8) prepended to the question; options unchanged; key B verified (food scraps largest average mass, 2.8 kg). |
| ees202405 | fixed (S2) — stem/options verified verbatim against 2024 paper PDF p.3; marking-guide key C (pollen grains in sedimentary rocks) retained and independently justified: in the course syllabus pollen in sedimentary rocks is ancient evidence, whereas ice-core gas bubbles and stalactite/stalagmite isotopes are classified as more recent evidence and dendrochronology is recent. Solution text added stating this distinction. Auditor's 'B also defensible' noted; C is the only syllabus-classified ancient-evidence option. |

## S3/S4 items also fixed (trivially safe / same question touched)

| ID | Disposition |
|---|---|
| ees202217 (S3) | fixed — converted bare-letter short_answer to MCQ; dam stem and all four options transcribed from 2022 paper PDF p.9; key C verified (release water as necessary to keep levels below full balances supply and flood mitigation). |
| ees202309 (S3) | fixed — converted to MCQ with CO2 graph cropped from 2023 paper PDF p.5; key A verified (800,000-year record requires ice-core gas bubbles). |
| ees202519 (S3) | fixed — converted to MCQ; options transcribed from 2025 paper PDF p.11 (removing the merged tail that leaked them into ees202518 option D); key C verified (uniformitarian constancy of plant-climate conditions). |
| ees202415 (S3) | fixed — shared waste-audit intro and waste table added (same stimulus as ees202414). |
| ees202014 (S4) | fixed — same shared graph as ees202013 attached; page-number artefact removed from option D. |
| ees202503 (S4) | fixed — flattened VEI numbers replaced with a transcribed VEI table (volumes and recurrence by VEI 0-8, read by word position from 2025 paper PDF p.3); key D verified (VEI 7 = 1000s of years). |
| ees202012 (S4) | fixed — next-question tail (Q13/14 intro and graph credit) removed from option D, leaving 'Oxygen' (paper PDF p.4). |
| ees202109 (S4) | fixed — option A contained the flattened Q9 table plus the whole of Q10; split into four proper options (Convergent/Divergent x eruption/depth rows, paper PDF p.5); key B unchanged. |
| ees202115 (S4) | fixed — option A contained flattened options plus Q16 tail; split into four CO2/pH rows (paper PDF p.8); key A unchanged. |
| ees202209 (S4) | fixed — Q10-12 stimulus text removed from option D (it now lives in ees202210). |
| ees202216 (S4) | fixed — option A contained flattened stage rows plus Q17 tail; split into four Stage 1-4 rows (paper PDF p.8); key C unchanged. |
| ees202308 (S4) | fixed — option A contained flattened boundary rows plus Q9/Q10 tails; split into four rows (paper PDF p.5); key D unchanged. |
| ees202413 (S4) | fixed — merged Q14-16 stimulus removed from option D tail (it now lives in ees202414/15/16); experiment diagram cropped from 2024 paper PDF p.7 and attached; key D verified. |
| ees202416 (S4) | fixed — same shared investigation intro and waste table added as ees202414/15 (its stem referred to 'this investigation' with no stimulus present). |
| ees202418 (S4) | fixed — Q19-20 abalone stimulus removed from option D (it now lives in ees202419). |
| ees202520 (S4) | fixed — end-of-paper furniture removed from option D, leaving 'Proterozoic eon'. |

## Additional legacy fixes required for zero placeholders (not in A08 S1/S2)

The deterministic placeholder check (`verify_slug.py`) flagged 12 further extended
questions whose stems were complete (audited clean) but whose marking criteria were
the boilerplate `see marking guidelines` with a generic answer. To reach the required
zero placeholder hits, their criteria and sample answers were transcribed from the
marking guides (bodies verified verbatim against the papers; no figures are printed
for these twelve): ees202021, ees202022, ees202031 (2020 marking guide Section II
Q21/Q22/Q31); ees202223 (2022 MG Q23); ees202321, ees202323 (2023 MG Q21/Q23 — Q23's
completed comparison table is the solution); ees202421, ees202422, ees202424, ees202425
(2024 MG Q21/Q22/Q24/Q25); ees202528, ees202529 (2025 MG Q28/Q29).
Also ees202018 (untouched MCQ): removed a spurious legacy `action_required` tag and a
stray answer_area block; stem, options and key B verified against 2020 paper PDF p.8.

## Validation

- `audit_qbx.py` (skill copy, `--schema skill/import-schema.json`) on all six staged
  bundles, full untruncated problem list: **0 problems on any of the 125 touched
  question ids** in every year. (Node triplets on touched questions were rebuilt from
  the skill schema by code.) Remaining audit problems (103/72/95/91/72/142 lines by
  year) are all on untouched legacy questions — REVIEW (legacy): shipped node_ids do
  not correspond to the skill schema's node_id assignment for the same codes, some
  shipped node codes do not exist in the skill schema, and some shipped node_names are
  not resolvable paths. These are pre-existing, untouched, and out of scope; the
  frontend builder remaps classification by code/path and reported 0 unclassified.
- `python work/template-repair/verify_slug.py earth-environmental-science`:
  `tops=203 zip_assets=71 stimuli=1 mcq=115`, **placeholder_hits=0**, and
  `action_required_tagged=2` — only ees202105 and ees202230, the two genuine
  copyright-withheld questions below.
- Builder (`--course=earth-environmental-science --force`): `6 .qbx -> 1 .qb |
  203 questions (291 nested) | 70 assets | 0 unclassified`. Top count 203 == 203 - 0
  removals, so the backup was not restored.
- Spot-check of rebuilt course.json: sampled extended/MCQ questions (incl. ees202024,
  ees202035, ees202131 nested parts, ees202317/202318 option-graph MCQs, ees202105,
  ees202230, ees202405, ees202419, ees202210, ees202109, ees202525) — figures present
  as zip assets, every image block resolves to a file in the zip (0 missing), options
  are text (option graphs carry an image plus a text description), keys match the
  marking guides, parts sum to parents.
- Not run (per annex): copy-hsc-bundles, unscoped build, frontend build/tests,
  work/template-audit/extract.py.

## Unresolved / concerns

- **action_required (2):** ees202105 (2021 Q5 model withheld for copyright in the
  printed paper, p.3 box) and ees202230 (2022 Q30 graphs withheld in the printed
  paper, p.26 notice + source URL). Stems, parts, options/criteria and keys are in
  place; pixels cannot be sourced without fetching the external copyrighted images,
  which was not done. If licensing is later obtained, crop the 2021 waste-model image
  and the 2022 Namibia stalagmite/temperature graphs and drop the tags.
- **Ambiguous-key judgements:** ees202207 (kept MG key A; see disposition) and
  ees202405 (kept MG key C; see disposition) — both logged with reasoning rather than
  silently re-keyed.
- **Option-graph MCQs** (ees202317, ees202319, ees202518): graphs are attached as
  image blocks inside mcq_options plus a text description of each curve/chart. The
  app renders option images; PDF/DOCX export flattens option images, but the text
  descriptions preserve the tested trend/percentage information.
- **Pre-existing gaps not in scope:** the five MCQs present in imports/ but never
  shipped (see Inventory) keep 2020/2021/2024 bank totals at 97/99/99 marks.
  Untouched legacy node-classification mismatches remain (REVIEW above).
- Solutions for a few parts whose marking guides give only a diagram as the sample
  answer (ees202231(a) burrow sequence, ees202225(b) redrawn model, ees202233(a)
  MSLP graph, ees202324 house annotations, ees202328 waste flow chart, ees202332(a)
  cross-section, ees202334(a) tree rings) are written as faithful text equivalents
  derived from the printed data/diagram and the guide criteria, not placeholders.

## Counts

- Before: 203 tops; S1 95, S2 1, S3 4, S4 12 (A08).
- After: 203 tops (0 removals, ids stable); S1/S2 remaining: 0 unfixed — 94 fixed
  outright, 2 action_required by design (copyright-withheld source material).
  S3/S4: all 16 fixed. Plus 12 legacy boilerplate extended questions repaired and
  1 spurious tag removed (125 touched ids in total; 112 in A08 scope).
- Assets: 1 -> 71 zip assets (70 builder-counted distinct images + the shipped
  Geological Time Scale sheet asset).

## Post-repair removal (2026-12-13, user decision)

User decision 2026-12-13: questions whose necessary image/diagram is
copyright-suppressed in the printed paper must be REMOVED (earth-environmental-science
only in this pass). Removed exactly 2 top-level ids, nothing else:

| ID | Evidence (this log) | Printed paper |
|---|---|---|
| ees202105 | line 149: model diagram replaced by a copyright box ('Due to copyright restrictions, this material cannot be displayed until permission has been obtained') | 2021 paper p.3 |
| ees202230 | line 106: two graphs the parts depend on withheld ('This material cannot be displayed due to copyright issues', with source URL); also lines 234-235 | 2022 paper p.26 |

Method (per `work/template-repair/PLAN.md` annex):

1. Pre-removal backup of the shipped `.qb` copied to scratch
   `work/template-repair/earth-environmental-science/pre-removal-earth-environmental-science.qb.bak`
   (SHA256 verified identical to the shipped file before editing); pre-edit
   staging copies kept in `staging-pre-removal/`.
2. Python unzip/edit/rezip of the staged per-year bundles in scratch
   (`remove_copyright_suppressed.py`): deleted the 2 tops from
   `staging/2021-hsc-earth-environmental-science.qbx` (32 -> 31) and
   `staging/2022-hsc-earth-environmental-science.qbx` (34 -> 33). Both removed
   questions carried no assets and no stimulus/link references (asserted in the
   script), and no dangling references to either id remain in any staged bundle;
   all other zip members preserved.
3. All six 4-digit-year bundles staged into
   `frontend/public/templates/hsc/earth-environmental-science/` and rebuilt from
   `frontend/`: `node scripts/build-template-bundles.mjs --course=earth-environmental-science --force`
   -> `6 .qbx -> 1 .qb | 201 questions (287 nested) | 70 assets | 0 unclassified`.
   Nested 291 -> 287 (= ees202105 alone + ees202230 with its 2 parts); assets
   unchanged (neither removed question owned an asset).
4. `copy-hsc-bundles.mjs`, unscoped build, `extract.py` and frontend build/tests
   were NOT run. Rebuilt `.qb` left uncommitted.

Validation:

- `python work/template-repair/verify_slug.py earth-environmental-science`:
  `tops=201 zip_assets=71 stimuli=1 mcq_keys={C:29, B:32, A:27, D:26} mcq=114`,
  `placeholder_hits=0`, `action_required_tagged=0` (the 2 removed questions were
  the only tagged ones; MCQ key D drops 27 -> 26 for the removed ees202105).
  Top count 201 == 203 - 2 removals, so the backup was not restored.
- Id-set diff of rebuilt vs pre-removal backup `course.json`: removed exactly
  `['ees202105', 'ees202230']`, added none, remaining order preserved.

Counts after removal: 201 tops (2020: 33, 2021: 31, 2022: 33, 2023: 35, 2024: 34,
2025: 35); 71 zip assets; 1 stimulus; 0 action_required-tagged questions.

## Classification restore (2026-12-14)

Final-pass regression (`test:template-classifications`): 31 nodes (17 tops + 14
parts) shipped with topic-level `node_codes` only, no syllabus dot-point
(`/-D\d+$/`) code. Root cause per PLAN.md regression note: staged bundles
carried topic-level codes; the builder remaps codes-first then expands
ancestors, so dot points were lost in staging.

- Backup of the pre-fix shipped bundle:
  `work/template-repair/earth-environmental-science/pre-classification-fix/earth-environmental-science.qb`
  (SHA-256 prefix `f3458c5fc070714f`, 10,910,390 bytes, matches pre-fix shipped).
- HEAD map: `git show HEAD:.../earth-environmental-science.qb` recursive walk,
  key = tuple path of (`question_id` or `part_label`), value =
  (`node_codes`, `node_names`). HEAD shipped bank is flat (203 tops, 0 parts,
  every entry dot-classified), so part-level tuples have no HEAD entry; parts
  inherit their top's classification in the builder
  (`expandClassificationAncestors`, build-template-bundles.mjs:209-231).
- Working bundles: scratch `staging/` six per-year `.qbx` (2020-2025, 201 tops),
  patched in place (`classification_restore.py --apply` in scratch; assets
  byte-identical, only `questions.json` rewritten). Per-year patched tops:
  2020: 1, 2021: 4, 2022: 2, 2023: 5, 2024: 4, 2025: 1 (17 total).
  Patched tops: ees202025, ees202122, ees202126, ees202129, ees202132, ees202210,
  ees202234, ees202310, ees202324, ees202325, ees202326, ees202331, ees202418,
  ees202422, ees202423, ees202431, ees202521. Unmatched: 86 staging parts with
  no HEAD tuple entry (flat HEAD, above) — 14 sit under the 17 patched tops and
  inherit the restored dot codes on rebuild; the other 72 already inherited
  dot codes from already-classified tops. No unmatched tops.
- Staged all six bundles (4-digit-year-prefixed) into
  `frontend/public/templates/hsc/earth-environmental-science/` and rebuilt from
  `frontend/`: `node scripts/build-template-bundles.mjs --course=earth-environmental-science --force`
  -> `6 .qbx -> 1 .qb | 201 questions (287 nested) | 70 assets | 0 unclassified
  | 10911056 bytes`. No copy-hsc-bundles / unscoped extract / hand-edit of `.qb`.
- Verification on the rebuilt bundle: tops = 201 (unchanged); dot-point scan
  `NO-DOTPOINT: 0` (was 31); `verify_slug.py earth-environmental-science` ->
  `placeholder_hits=0`, `action_required_tagged=0`, MCQ keys
  A27/B32/C29/D26 over 114 MCQs, 71 zip assets, 1 stimulus. Diff vs the
  pre-fix backup ignoring `node_codes`/`node_names`/`node_ids`: 0 content
  diffs; exactly 31 nodes changed classification (the 17 tops + their 14
  parts), asset count unchanged (71). Rebuilt `.qb` left uncommitted.
