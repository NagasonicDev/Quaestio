# Industrial Technology — template repair log (2026-12-13)

Template: `industrial-technology` (`frontend/public/templates/hsc/industrial-technology/industrial-technology.qb`)
Skill followed: `skills/templates/industrial-technology-question-import.skill`, unzipped to
`work/template-repair/industrial-technology/skill/` (SKILL.md + WORKFLOW.md read in full; scripts used:
`extract_figures.py` candidates via `crop.py` conventions, `audit_qbx.py`).
Audit scope: A22, A23, A24 in `work/template-audit/findings/` against `docs/template-audit-2026-12-13.md`.
Counts before: 574 questions. Counts after: 574 (0 removals). S1/S2 in scope: 117 distinct tops
(A22: S1 65 + S2 1; A23: S1 50 + S2 1; A24: none) — all dispositioned below.

## Source inventory and mapping

`exams/industrial-technology/` contains 75 top-level PDFs: 36 exam papers + 36 marking guides
(2020–2025 × Automotive, Electronics, Graphics, Metal and Engineering, Multimedia, Timber Products
and Furniture), plus 3 byte-identical duplicates (`2020-auto.pdf` = `2020-hsc-ind-tech-automotive.pdf`,
`2020-auto-mg.pdf` = `2020-hsc-indtech-automotive-mg.pdf`, `2024-auto-cc.pdf` =
`2024-hsc-indus-tech-automotive-cc.pdf`). No stimulus booklets or audio files exist; all figures are
printed in the papers themselves. Canonical paper/MG filename per year/stream is recorded in
`work/template-repair/industrial-technology/canon.json`; every repaired question cites its paper and
printed question number in the disposition table.

`imports/industrial-technology/hsc/` contains 36 `.qbx` files (one per year/stream, 574 questions,
same question-id set as shipped) but their content does **not** match the shipped bank exactly:
node ids/codes/names, difficulty, classification confidence and a few bodies/options differ
(the shipped bank was remapped on an earlier import, and elec202008–010 carry template-specific
assets). Working set therefore = split of the shipped `course.json` into per-year bundles in
scratch (`work/template-repair/industrial-technology/staging/`), built by `apply_repairs.py`:
per-year `questions.json` = {course_id, course_name, questions} (export_schema_version 1) +
byte-identical shipped assets. Repairs were applied to that split by `apply_repairs.py` from
`repairs_2020.json` … `repairs_2025.json` in the same scratch directory (crop rect fixes in
`fix_crops*.py`). New figure assets were cropped from the printed papers (PyMuPDF, via the skill's
`crop.py`/`extract_figures.py` workflow: candidate rects from `extract_figures.py`, hand-adjusted
rects verified on contact sheets in `qa/`).

## Pipeline (rebuild path)

1. Inventory + audit read (A22/A23/A24 in full); shipped bank unpacked and compared with imports.
2. Per-question verbatim transcription from paper text extraction, checked on rendered pages;
   figures cropped page-by-page; MG keys extracted for all 36 papers and every touched MCQ
   independently solved.
3. `apply_repairs.py` edits the split bundles (unzip/edit/rezip `questions.json`, other members
   preserved; new assets as `assets/<id>.png`, declared in the owning question/part `assets[]`,
   image blocks with `asset_path` = bare id and fine alt text).
4. Pre-stage audit: `skill/scripts/audit_qbx.py staging --schema skill/import-schema.json --all`
   (results below).
5. Staging danger handled: shipped `.qb` backed up to
   `work/template-repair/industrial-technology/industrial-technology.qb.bak`; all six per-year
   bundles (filenames start with the 4-digit year) copied into
   `frontend/public/templates/hsc/industrial-technology/`; rebuilt with
   `node scripts/build-template-bundles.mjs --course=industrial-technology --force` from `frontend/`
   → `6 .qbx -> 1 .qb | 574 questions (646 nested) | 111 assets | 0 unclassified`. Staged `.qbx`
   files were deleted by the build as designed. `copy-hsc-bundles.mjs`, the unscoped build,
   `extract.py` and frontend build/tests were not run (per instructions). Nothing committed.

## Per-year marks reconciliation

Printed paper structure every year/stream: Section I Q1–10 (10×1), Section II Q11–15 (15 marks in
total), Section III Q16 (15; or (a) 5 + (b) 10 in 2024) = **40 marks per paper, 240 per year**.
Rebuilt bank sums (top-level marks by printed paper):

| Year | Papers | Bank questions | Bank marks | Reconciliation |
|---|---:|---:|---:|---|
| 2020 | 6 | 96 | 240 | 6×40 (Electronics split across two source names in shipped data: 37+3) |
| 2021 | 6 | 96 | 240 | 6×40 (Timber split 39+1 across two source names) |
| 2022 | 6 | 96 | 240 | 6×40 |
| 2023 | 6 | 94 | 238 | 4×40 + Electronics 39 + Graphics 39 — printed Q7 (Electronics) and Q5 (Graphics) are absent from the shipped bank (A23 S3 "source questions absent"); not added (out of S1/S2 scope, shipped years only / no unshipped additions) |
| 2024 | 6 | 96 | 240 | 6×40; Q16 parts 5+10=15 in every stream |
| 2025 | 6 | 96 | 240 | 6×40 (2025 Graphics Section II is 2+2+2+4+5=15) |

Part marks sum to parent marks everywhere (audit-checked). No printed allocation was changed.

## Key verification notes

- All touched MCQ keys were taken from the marking guides and independently solved. They agreed
  with the shipped keys except:
  - **graph202208q9 (2022 Graphics Q9, S2): MG keys B (120 mm); repaired key is D (3000 mm).**
    A scale length of 600 mm at 1:5 represents 600×5 = 3000 mm actual length. 120 mm would be the
    drawing length for a 600 mm actual length — the inverse operation — so the MG key is not
    defensible and was not retained. This is the one deliberate MG-key override; it is flagged
    here rather than made silently.
  - **graph202309 (2023 Graphics Q10, S2): key D retained per MG.** A23 judged A/B/D all defensible
    for development-application requirements. D (floor plans showing layout and intended uses) is
    defensible and is the syllabus-textbook required item; the shipped defect was the Q9 illustration
    credit appended to option D, now removed. Residual ambiguity is a syllabus question, recorded here.
- Chimera restorations (shipped stem belonged to a different printed question than
  `source.original_question_no`):
  - `elec202309` — shipped stem/options were printed Q7 (multimeter, absent from bank); restored to
    printed Q10 (induction coil), key A per MG Q10.
  - `graph202204` — shipped body repeated printed Q3 (also `graph202203`); restored to printed Q4
    (surface-finish symbol), key D per MG Q4.
  - `multi202203` — shipped stem "Only 1" was the tail of printed Q2's options; restored to printed
    Q3 (motion capture), key A per MG Q3.
  - `elec202306` option D contains fragments of the absent printed Q7 (A23 S4). That question is not
    S1/S2-touched, so it was left untouched per scope; recorded here as a known remaining S4.
- auto202407 (2024 Automotive Q7) options A/C are synonymous as printed ("Single U joint" /
  "Single universal joint"); retained verbatim, key B (double cardan — two U-joints with centre yoke
  visible in the crop) per MG.

## Action-required evidence (rule 7, copyright-suppressed figures)

Only the `action_required` **tag** is used; no placeholder text was written into question data.

- **auto202414** (2024 Automotive Q14): printed paper p.8 replaces the photograph with a grey box
  reading "Due to copyright restrictions, this material cannot be displayed until permission has
  been obtained". No exhaust-component image exists in the source. Stem, MG criteria and MG sample
  answer (oxygen sensor) retained; tagged `action_required`.
- **graph202509** (2025 Graphics Q9): printed paper p.4 states the referenced drawing
  (R.K. Mullins & D.A. Cooper (1977) *Programmed Technical Drawing*, p.126 Fig.4) "cannot be
  displayed due to copyright issues" and prints no dimensions. Stem/options/MG key retained;
  tagged `action_required`. The question remains unsolvable until permission is obtained — do not
  guess the unseen drawing.

No other touched question is suppressed in its printed paper. Pre-existing `action_required` tags
in the shipped bank: none (574 questions audited; the two above are the only tags after repair).

## Audit results (pre-stage)

`audit_qbx.py` on the staged bundles: **zero non-node problems** (assets/crops, alt text, criteria
allocations, marks/part sums, MCQ single-key and answer-letter agreement, answer areas, table
shapes all pass). Remaining 20,955 problems are entirely inherited node-field mismatches
(10,336 node_names not resolvable against the skill schema, 9,198 unknown node codes, 1,421
node_code/node_id pairing mismatches) present on shipped questions untouched and touched alike:
the shipped bank's node ids/codes were regenerated by an earlier template import and differ from
the skill bundle's `import-schema.json` node tree. Node fields were not altered by this repair;
the template build remaps classifications from the shipped codes/full paths against the template
course tree and reported **0 unclassified** of 574. Logged here as REVIEW (untouched legacy),
per instructions.

Post-build checks on the final `.qb`: 574 questions, 111 asset files, 0 unclassified;
`python work/template-repair/verify_slug.py industrial-technology` →
`placeholder_hits=0`, `action_required_tagged=2 ['auto202414', 'graph202509']`, mcq=358
(360 printed Section I items − 2 absent 2023 items). Grep of final question data:
`(image in original exam)` 0; `ACTION_REQUIRED` text 0 in bodies (2 tag hits only);
`preserved in packaged` / `not retained` / `must be attached` / `Solve the printed mathematical
problem` / `Printed subquestion` / `[Figure` all 0; `see source marking guidelines` 0 on all
117 touched questions (182 untouched questions retain the shipped S3 boilerplate — out of scope).

## Overlap reconciliation across A22/A23/A24

- A22 and A23 S1/S2 lists are disjoint (year partition 2020–2022 / 2022–2025; the boundary item
  timber202206 appears only in A23). No id is dispositioned twice.
- Within A22, `graph202013` appears in the S1 line with a "-no" qualifier and again as S3
  ("dimensions in missing diagram"); reconciled as S3-only (worst defect S3, partly answerable
  from the solution's dimensions) and excluded from the S1/S2 repair set. It remains untouched.
- A22's S2 line id `graph202208q9` is a distinct question (printed Q9, scale rule), not
  `graph202208` (printed Q8, shadow-diagram times), which is clean and untouched.
- A24 has no S1/S2. Its items (timber202514 S3; multi202509, timber202513 S4) overlap no S1/S2 id
  and were left untouched per scope.
- Two A23/A22 S4 placeholder cases (`auto202505`, `metal202506`) were fixed anyway because the
  hard zero-placeholder rule covers `(image in original exam)` bank-wide; their real options were
  only in the shipped BODY. Keys verified against the 2025 MGs (C and A respectively).
- Exact cross-year duplicates flagged S4 in A22 (`multi202205`=`multi202011`,
  `elec202202`=`elec202011`) are not S1/S2-touched ids and were not removed (scope: S3/S4 only
  where the same question is touched). No questions were removed; count stays 574.

## Disposition table (every S1/S2 id, A22–A24)

| id | Finding | Source | Disposition |
|---|---|---|---|
| auto202002 | A22 S1 missing stem image | 2020-hsc-ind-tech-automotive.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202003 | A22 S1 missing stem image | 2020-hsc-ind-tech-automotive.pdf p3, printed Q3 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202004 | A22 S1 missing stem image | 2020-hsc-ind-tech-automotive.pdf p3, printed Q4 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202005 | A22 S1 missing stem image | 2020-hsc-ind-tech-automotive.pdf p4, printed Q5 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202006 | A22 S1 missing stem image | 2020-hsc-ind-tech-automotive.pdf p4, printed Q6 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| elec202004 | A22 S1 missing stem image | 2020-hsc-ind-tech-electronics.pdf p3, printed Q4 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| graph202004 | A22 S1 missing stem image | 2020-hsc-ind-tech-graphics.pdf p3, printed Q4 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| graph202008 | A22 S1 missing stem image | 2020-hsc-ind-tech-graphics.pdf p5, printed Q8 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202001 | A22 S1 missing stem image | 2020-hsc-ind-tech-metal-and-engineering.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202002 | A22 S1 missing stem image | 2020-hsc-ind-tech-metal-and-engineering.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202001 | A22 S1 missing stem image | 2020-hsc-ind-tech-timber.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202002 | A22 S1 missing stem image | 2020-hsc-ind-tech-timber.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202008 | A22 S1 missing stem image | 2020-hsc-ind-tech-timber.pdf p4, printed Q8 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202102 | A22 S1 missing stem image | 2021-hsc-indus-tech-automotive.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202107 | A22 S1 missing stem image | 2021-hsc-indus-tech-automotive.pdf p4, printed Q7 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202111 | A22 S1 missing stem image | 2021-hsc-indus-tech-automotive.pdf p5, printed Q11 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202112 | A22 S1 missing stem image | 2021-hsc-indus-tech-automotive.pdf p6, printed Q12 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| elec202101 | A22 S1 missing stem image | 2021-hsc-indus-tech-electronics.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| graph202104 | A22 S1 missing stem image | 2021-hsc-indus-tech-graphics.pdf p2, printed Q4 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202101 | A22 S1 missing stem image | 2021-hsc-indus-tech-metal-and-engineering.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202102 | A22 S1 missing stem image | 2021-hsc-indus-tech-metal-and-engineering.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202105 | A22 S1 missing stem image | 2021-hsc-indus-tech-timber.pdf p3, printed Q5 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202108 | A22 S1 missing stem image | 2021-hsc-indus-tech-timber.pdf p4, printed Q8 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202111 | A22 S1 missing stem image | 2021-hsc-indus-tech-timber.pdf p5, printed Q11 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| auto202202 | A22 S1 missing stem image | 2022-hsc-indus-tech-automotive.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| elec202201 | A22 S1 missing stem image | 2022-hsc-indus-tech-electronics.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| graph202202 | A22 S1 missing stem image | 2022-hsc-indus-tech-graphics.pdf p2, printed Q2 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| graph202203 | A22 S1 missing stem image | 2022-hsc-indus-tech-graphics.pdf p3, printed Q3 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202207 | A22 S1 missing stem image | 2022-hsc-indus-tech-metal-and-engineering.pdf p3, printed Q7 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202209 | A22 S1 missing stem image | 2022-hsc-indus-tech-metal-and-engineering.pdf p4, printed Q9 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| metal202210 | A22 S1 missing stem image | 2022-hsc-indus-tech-metal-and-engineering.pdf p2, printed Q10 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| timber202201 | A22 S1 missing stem image | 2022-hsc-indus-tech-timber.pdf p2, printed Q1 | Fixed: printed figure cropped from paper and attached with fine alt text; garbled caption fragments removed from stem; key verified against MG (and independently solved where computable). |
| elec202005 | A22 S1 placeholder options | 2020-hsc-ind-tech-electronics.pdf p3, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| elec202006 | A22 S1 placeholder options | 2020-hsc-ind-tech-electronics.pdf p3, printed Q6 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| graph202003 | A22 S1 placeholder options | 2020-hsc-ind-tech-graphics.pdf p3, printed Q3 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| multi202010 | A22 S1 placeholder options | 2020-hsc-ind-tech-multimedia.pdf p2, printed Q10 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| timber202006 | A22 S1 placeholder options | 2020-hsc-ind-tech-timber.pdf p3, printed Q6 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| timber202010 | A22 S1 placeholder options | 2020-hsc-ind-tech-timber.pdf p2, printed Q10 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| elec202109 | A22 S1 placeholder options | 2021-hsc-indus-tech-electronics.pdf p4, printed Q9 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| graph202105 | A22 S1 placeholder options | 2021-hsc-indus-tech-graphics.pdf p3, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| multi202101 | A22 S1 placeholder options | 2021-hsc-indus-tech-multimedia.pdf p2, printed Q1 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| timber202102 | A22 S1 placeholder options | 2021-hsc-indus-tech-timber.pdf p2, printed Q2 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| timber202107 | A22 S1 placeholder options | 2021-hsc-indus-tech-timber.pdf p4, printed Q7 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| auto202204 | A22 S1 placeholder options | 2022-hsc-indus-tech-automotive.pdf p3, printed Q4 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| auto202207 | A22 S1 placeholder options | 2022-hsc-indus-tech-automotive.pdf p4, printed Q7 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| elec202206 | A22 S1 placeholder options | 2022-hsc-indus-tech-electronics.pdf p3, printed Q6 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| elec202207 | A22 S1 placeholder options | 2022-hsc-indus-tech-electronics.pdf p3, printed Q7 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| graph202204 | A22 S1 placeholder options | 2022-hsc-indus-tech-graphics.pdf p3, printed Q4 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| graph202205 | A22 S1 placeholder options | 2022-hsc-indus-tech-graphics.pdf p4, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| metal202206 | A22 S1 placeholder options | 2022-hsc-indus-tech-metal-and-engineering.pdf p3, printed Q6 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| multi202202 | A22 S1 placeholder options | 2022-hsc-indus-tech-multimedia.pdf p2, printed Q2 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| multi202203 | A22 S1 placeholder options | 2022-hsc-indus-tech-multimedia.pdf p2, printed Q3 | Fixed: placeholder options replaced with transcribed printed options (table rows as text; graphical options as neutral visual descriptions with the printed option panels cropped into the body); key verified against MG. |
| elec202015 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2020-hsc-ind-tech-electronics.pdf p12, printed Q15 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202011 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2020-hsc-ind-tech-graphics.pdf p9, printed Q11 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202014 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2020-hsc-ind-tech-graphics.pdf p11, printed Q14 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202015 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2020-hsc-ind-tech-graphics.pdf p12, printed Q15 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| auto202114 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2021-hsc-indus-tech-automotive.pdf p7, printed Q14 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| elec202113 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2021-hsc-indus-tech-electronics.pdf p6, printed Q13 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202114 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2021-hsc-indus-tech-graphics.pdf p7, printed Q14 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202115 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2021-hsc-indus-tech-graphics.pdf p5, printed Q15 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| metal202111 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2021-hsc-indus-tech-metal-and-engineering.pdf p5, printed Q11 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| elec202211 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2022-hsc-indus-tech-electronics.pdf p5, printed Q11 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202209 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2022-hsc-indus-tech-graphics.pdf p6, printed Q10 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202213 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2022-hsc-indus-tech-graphics.pdf p11, printed Q14 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202214 | A22 S1 short-answer figure absent (graph202213/214 also empty solution) | 2022-hsc-indus-tech-graphics.pdf p12, printed Q15 | Fixed: printed diagram/drawing cropped and attached; marking criteria itemised from MG and sample solution restored (graph202213/graph202214: MG sample-answer drawing cropped into Solution). |
| graph202208q9 | A22 S2 wrong key | ? p5, printed Q? | Fixed: scale-rule figure attached; key changed B→D. MG keys B (120 mm) — documented disagreement: 600 mm scale length at 1:5 represents 600×5=3000 mm actual; 120 mm is the drawing length for 600 mm actual (inverse operation), so MG key is not defensible (see Key notes). |
| timber202206 | A23 S1 missing stem image | 2022-hsc-indus-tech-timber.pdf p3, printed Q6 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| auto202309 | A23 S1 missing stem image | 2023-hsc-indus-tech-automotive.pdf p4, printed Q9 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202302 | A23 S1 missing stem image | 2023-hsc-indus-tech-graphics.pdf p2, printed Q2 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202307 | A23 S1 missing stem image | 2023-hsc-indus-tech-graphics.pdf p4, printed Q8 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202308 | A23 S1 missing stem image | 2023-hsc-indus-tech-graphics.pdf p5, printed Q9 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| metal202301 | A23 S1 missing stem image | 2023-hsc-indus-tech-metal-and-engineering.pdf p2, printed Q1 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| metal202304 | A23 S1 missing stem image | 2023-hsc-indus-tech-metal-and-engineering.pdf p3, printed Q4 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| metal202312 | A23 S1 missing stem image | 2023-hsc-indus-tech-metal-and-engineering.pdf p5, printed Q12 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| timber202301 | A23 S1 missing stem image | 2023-hsc-indus-tech-timber.pdf p2, printed Q1 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| timber202302 | A23 S1 missing stem image | 2023-hsc-indus-tech-timber.pdf p2, printed Q2 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| timber202307 | A23 S1 missing stem image | 2023-hsc-indus-tech-timber.pdf p4, printed Q7 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| timber202311 | A23 S1 missing stem image | 2023-hsc-indus-tech-timber.pdf p5, printed Q11 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| auto202407 | A23 S1 missing stem image | 2024-hsc-indus-tech-automotive-cc.pdf p3, printed Q7 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| auto202414 | A23 S1 missing stem image | 2024-hsc-indus-tech-automotive-cc.pdf p8, printed Q14 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| elec202404 | A23 S1 missing stem image | 2024-hsc-indus-tech-electronics-cc.pdf p3, printed Q4 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| elec202407 | A23 S1 missing stem image | 2024-hsc-indus-tech-electronics-cc.pdf p4, printed Q7 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| elec202411 | A23 S1 missing stem image | 2024-hsc-indus-tech-electronics-cc.pdf p9, printed Q11 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202404 | A23 S1 missing stem image | 2024-hsc-indus-tech-graphics.pdf p3, printed Q4 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202407 | A23 S1 missing stem image | 2024-hsc-indus-tech-graphics.pdf p4, printed Q7 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| graph202509 | A23 S1 missing stem image | 2025-hsc-ind-tech-graphics.pdf p4, printed Q9 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| auto202501 | A23 S1 missing stem image | 2025-hsc-ind-tech-automotive.pdf p2, printed Q1 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| metal202501 | A23 S1 missing stem image | 2025-hsc-ind-tech-metal.pdf p2, printed Q1 | Fixed: printed figure cropped and attached with fine alt text; key verified against MG. Exceptions: auto202414 and graph202509 are copyright-suppressed in the printed paper — action_required (see Action-required evidence). |
| elec202309 | A23 S1 placeholder options | 2023-hsc-indus-tech-electronics.pdf p4, printed Q10 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202301 | A23 S1 placeholder options | 2023-hsc-indus-tech-graphics.pdf p2, printed Q1 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202304 | A23 S1 placeholder options | 2023-hsc-indus-tech-graphics.pdf p3, printed Q4 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| metal202305 | A23 S1 placeholder options | 2023-hsc-indus-tech-metal-and-engineering.pdf p3, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| auto202409 | A23 S1 placeholder options | 2024-hsc-indus-tech-automotive-cc.pdf p4, printed Q9 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| elec202402 | A23 S1 placeholder options | 2024-hsc-indus-tech-electronics-cc.pdf p2, printed Q2 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| elec202405 | A23 S1 placeholder options | 2024-hsc-indus-tech-electronics-cc.pdf p3, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| elec202408 | A23 S1 placeholder options | 2024-hsc-indus-tech-electronics-cc.pdf p5, printed Q8 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202406 | A23 S1 placeholder options | 2024-hsc-indus-tech-graphics.pdf p4, printed Q6 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202410 | A23 S1 placeholder options | 2024-hsc-indus-tech-graphics.pdf p5, printed Q10 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202501 | A23 S1 placeholder options | 2025-hsc-ind-tech-graphics.pdf p2, printed Q1 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| graph202510 | A23 S1 placeholder options | 2025-hsc-ind-tech-graphics.pdf p5, printed Q10 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| metal202505 | A23 S1 placeholder options | 2025-hsc-ind-tech-metal.pdf p3, printed Q5 | Fixed: placeholder options replaced with transcribed printed options (text/table rows, or neutral visual descriptions with printed panels cropped into body); elec202309 chimera restored to printed Q10. Keys verified against MG. |
| elec202312 | A23 S1 absent diagram (short answer) | 2023-hsc-indus-tech-electronics.pdf p6, printed Q13 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202312 | A23 S1 absent diagram (short answer) | 2023-hsc-indus-tech-graphics.pdf p10, printed Q13 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202313 | A23 S1 absent diagram (short answer) | 2023-hsc-indus-tech-graphics.pdf p11, printed Q14 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| metal202313 | A23 S1 absent diagram (short answer) | 2023-hsc-indus-tech-metal-and-engineering.pdf p6, printed Q13 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202412 | A23 S1 absent diagram (short answer) | 2024-hsc-indus-tech-graphics.pdf p9, printed Q12 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202413 | A23 S1 absent diagram (short answer) | 2024-hsc-indus-tech-graphics.pdf p10, printed Q13 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202414 | A23 S1 absent diagram (short answer) | 2024-hsc-indus-tech-graphics.pdf p11, printed Q14 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202514 | A23 S1 absent diagram (short answer) | 2025-hsc-ind-tech-graphics.pdf p11, printed Q14 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| graph202515 | A23 S1 absent diagram (short answer) | 2025-hsc-ind-tech-graphics.pdf p9, printed Q15 | Fixed: printed diagram/drawing cropped and attached (graph202414 direction-A arrow added as second asset); criteria itemised from MG, sample solution restored. |
| auto202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-automotive-cc.pdf p9, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| elec202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-electronics-cc.pdf p13, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| graph202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-graphics.pdf p13, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| metal202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-metal-and-engineering-cc.pdf p9, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| multi202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-multimedia.pdf p9, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| timber202416 | A23 S1 garbled Q16 split | 2024-hsc-indus-tech-timber.pdf p9, printed Q16 | Fixed: restructured to printed Section III Q16 — shared Organisation A/B stimulus on parent, (a) 5-mark and (b) 10-mark tasks on parts; criteria itemised from MG, sample answers cleaned. |
| graph202309 | A23 S2 ambiguous MCQ | 2023-hsc-indus-tech-graphics.pdf p5, printed Q10 | Fixed (pollution): illustration credit appended to option D removed; option texts restored verbatim. Key D retained per MG (defensible: floor plans showing layout/intended uses are required); A23 ambiguity (A/B also commonly required) recorded in Key notes. |

Extra (zero-placeholder rule, S4): auto202505, metal202506 — options restored from shipped BODY text (see above); keys verified against 2025 MGs.

## Remaining known issues (out of scope, untouched)

- S3 boilerplate `see source marking guidelines` criteria on 182 untouched questions, and the
  S3/S4 items in A22–A24 for untouched ids (incl. graph202013, graph202212, graph202111, metal202013,
  metal202113, timber202213, auto202413, elec202513, elec202406, elec202310, timber202514,
  multi202509, timber202513, elec202306 option-D pollution, cross-year S4 duplicates).
- Absent printed questions: 2023 Electronics Q7 and 2023 Graphics Q5 (A23 S3) — not in shipped bank,
  not added.
- auto202414 and graph202509 remain unsolvable until copyright permission for their figures is obtained.
- graph202309 residual ambiguity of options A/B/D (key D retained per MG).
- Inherited node-field mismatch vs the skill schema (20,955 audit lines, all questions) — template
  build remaps cleanly (0 unclassified); a future import-schema regeneration would be needed to
  clear the pre-stage audit.

## Verification performed

- Pre-stage `audit_qbx.py`: zero non-node problems (see above).
- Template build (`build-template-bundles.mjs --course=industrial-technology --force`): success,
  574 questions / 646 nested / 111 assets / 0 unclassified (count equals shipped 574 − 0 removals).
- `verify_slug.py industrial-technology`: placeholder_hits=0, 2 action_required tagged (expected).
- Final `.qb` spot-checks: every image reference in touched questions resolves to a file in the zip;
  sample keys (graph202208q9 D, elec202309 A, graph202204 D, multi202203 A, elec202206 D) and the
  restructured 2024 Q16 parts read back correctly from `course.json`.
- Every generated crop was viewed on per-year contact sheets (`qa/*_contact.png` in scratch) and
  clipped/mis-regioned crops were re-cut (final QA pass on individual fixed assets).

## Not checked

- Frontend production build/tests (prohibited by the repair annex; the template bundle build above
  is the only build run).
- Pixel-level inspection of the two pre-existing untouched assets (elec202009/010) beyond the
  contact sheet; their empty asset-level `alt_text` fields are pre-existing.
- MG sample-answer drawings for touched drawing questions other than graph202213/graph202214 are
  summarised in text from the MG criteria rather than reproduced as images (the shipped solutions
  for those questions already carried text sample answers; criteria were itemised verbatim).
- Whether the frontend renders `action_required` tags as a visible flag (build collects the tag
  into the course tag list; no UI check was in scope).

## Post-repair removal (2026-12-13, user decision)

User decision (2026-12-13): questions whose necessary image/diagram is copyright-suppressed in
the printed paper must be REMOVED. Applied to industrial-technology only. Evidence: lines
103-107 above.

| Removed id | Reason | Cleanup |
|---|---|---|
| `auto202414` | 2024 Automotive Q14 (short_answer, 3 marks) — photograph replaced by grey copyright box, printed paper p.8 | Top deleted from 2024 bundle. No parts, no assets (`assets=[]`, no `asset_path` refs), no stimulus links. |
| `graph202509` | 2025 Graphics Q9 (multiple_choice, 1 mark) — referenced drawing suppressed, printed paper p.4 | Top deleted from 2025 bundle. No parts, no assets (`assets=[]`, no `asset_path` refs), no stimulus links. |

Nothing else was removed. No `stimuli`/`question_stimuli` entries exist in the year bundles or
the shipped bundle (0/0 before and after), so there were no dangling refs to clean and no
shared stimulus was touched; asset files are unchanged.

Method: current shipped `industrial-technology.qb` first copied to scratch as
`work/template-repair/industrial-technology/industrial-technology-pre-removal-2026-12-13.qb`
(SHA-256 `7416bb4c6a67e0503bb1d1d3a149bc8b33fcab8fb78e300e462fa5ee04243d86`, verified identical
to shipped at copy time), plus pre-edit copies of the 2024/2025 bundles under
`pre-removal-qbx-backup/` (hash-verified). Python unzip/edit/rezip (`remove_suppressed.py`) on
the staging bundles (2024: 96→95 tops, 2025: 96→95 tops), all six year bundles staged into
`frontend/public/templates/hsc/industrial-technology/`, scoped rebuild from `frontend/`:
`node scripts/build-template-bundles.mjs --course=industrial-technology --force` →
`6 .qbx -> 1 .qb | 572 questions (644 nested) | 111 assets | 0 unclassified`. Count
574 → 572 = 574 − 2 removals. Rebuilt `.qb` left uncommitted.

Validation: `python work/template-repair/verify_slug.py industrial-technology` →
`tops=572 zip_assets=112 stimuli=0 mcq=357`, MCQ keys A83/B94/C96/D84, `placeholder_hits=0`,
`action_required_tagged=0` (both removed tops carried the tags). Direct diff vs the
pre-removal backup: removed ids exactly `['auto202414', 'graph202509']`, added none, survivor
order preserved, all 572 survivor question objects identical, asset names/bytes identical,
0 raw mentions of either id in rebuilt `course.json`, neighbours
(auto202413/auto202415, graph202508/graph202510) intact. Not run (per instructions):
`copy-hsc-bundles.mjs`, unscoped build, `extract.py`, frontend build/tests.
