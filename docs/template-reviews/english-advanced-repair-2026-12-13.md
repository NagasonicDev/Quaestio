# English Advanced template repair — 2026-12-13

Slug `english-advanced`. Audit scope: assignment A13
(`work/template-audit/findings/A13.txt`): 75 shipped questions, S1 9, S2 0,
S3 6, S4 8, clean 52. Every S1/S2 id is dispositioned below; S3/S4 were
fixed where the fix was trivially safe (text verified against the printed
page), and investigated otherwise.

Skill followed: `skills/templates/english-advanced-question-import.skill`
unzipped to `work/template-repair/english-advanced/skill/` — its `SKILL.md`,
`WORKFLOW.md` and `import-schema.json` (audit with that schema) were the
contract, with the `question-schema` concepts in WORKFLOW §2–§9 (kept vs
dropped fields, parts, stimuli+`question_stimuli`, assets declared on the
owning question, mark-allocation-first criteria). Note: the bundle's
`course-instructions.md` contains erroneous Ancient History text
(`course_ancient_history`, "979 nodes"); it was not used for nodes — the
SKILL.md course values (`course_english_advanced`, 98 nodes) and the schema
were used instead.

## Inventory (step 1) — `exams/english-advanced/` (16 PDFs, no other files)

| File | Pp | What it is | Matches shipped? |
|---|---|---|---|
| 2020-hsc-english-advanced.pdf | 20 | Paper 2 — Modules (60 marks): Q1 Module A, Q2–Q8 Module B alternatives, Q9 Module C | Yes — shipped 2020 = this paper (ea202001–014) |
| 2020-hsc-english-advanced-mg.pdf | 6 | **Paper 1** Marking Guidelines | **No Paper 2 MG exists locally** |
| 2021-hsc-english-advanced.pdf | 20 | Paper 1 (question booklet pp1–12 + Stimulus Booklet pp13–20 in same PDF) | Yes — shipped 2021 (ea202101–106) |
| 2021-hsc-english-advanced-mg.pdf | 5 | Paper 1 MG | Yes |
| 2022-hsc-english-advanced.pdf | 24 | Paper 1 (questions + Stimulus Booklet pp17–24 in same PDF) | Yes — shipped 2022 (ea202201–219) |
| 2022-hsc-english-advanced-mg.pdf | 6 | Paper 1 MG | Yes |
| 2023-hsc-english-advanced.pdf | 20 | Paper 1 (questions + Stimulus Booklet in same PDF) | Yes — shipped 2023 (ea202301–306) |
| 2023-hsc-english-advanced-mg.pdf | 4 | **Paper 2** Marking Guidelines | **No Paper 1 MG exists locally** |
| 2024-hsc-english-advanced.pdf | 8 | Paper 2 — Modules (60 marks, compact) | Yes — shipped 2024 (ea202401–403) |
| 2024-hsc-english-advanced-mg.pdf | 6 | **Paper 1** Marking Guidelines | **No Paper 2 MG exists locally** |
| 2025-hsc-english-advanced-paper-1.pdf | 20 | Paper 1 (questions + Stimulus Booklet in same PDF) | Yes — shipped ea202501–506 |
| 2025-hsc-english-advanced-paper-1-mg.pdf | 6 | Paper 1 MG | Yes |
| 2025-hsc-english-advanced-paper-2.pdf | 20 | Paper 2 — Modules (60 marks) | Yes — shipped ea202507–527 |
| 2025-hsc-english-advanced.pdf | 20 | Byte-identical duplicate of Paper 2 (same SHA-256 prefix `1418c44d9cb0`) | duplicate |
| 2025-hsc-english-advanced-paper-2-mg.pdf | 4 | Paper 2 MG | Yes |
| 2025-hsc-english-advanced-mg.pdf | 4 | Byte-identical duplicate of Paper 2 MG (`9751e57a359f`) | duplicate |

No separate stimulus-booklet or audio files exist: Paper 1 stimulus
booklets are appended inside the same PDF; there is no listening component
in English Advanced. No MCQs exist in this bank (all 75 are
extended_response), so no MCQ keys were involved.

## Working set reconciliation (imports vs shipped)

`imports/english-advanced/hsc/*.qbx` = 75 questions (2020:14, 2021:6,
2022:19, 2023:6, 2024:3, 2025:27), 34 stimuli — same ids and stimuli as
shipped, but content does **not** match shipped exactly:

- `ea202207` import body ends “…prescribed text.\nOR\n1022” (page furniture
  from the next page); shipped correctly ends “…prescribed text.\nOR”.
- `ea202526`/`ea202527`: imports carry `marks: 20` and “20 marks:”
  criteria; shipped carries the correct 12/8 (fixed in the 2026-12-12
  review, `docs/template-reviews/10-english-advanced.md`, and confirmed
  here against the printed paper p.18 and the 2025 Paper 2 MG mapping grid).
- Classifications differ (imports: one node per question; shipped: leaf
  node plus ancestors, as produced by the template builder).

Per the annex else-branch, the working set is therefore a split of shipped:
`frontend/public/templates/hsc/english-advanced/english-advanced.qb`
`course.json` → per-year bundles in
`work/template-repair/english-advanced/working/`
(`2020-…` … `2025-hsc-english-advanced.qbx`, `questions.json` =
{export_schema_version, course_id, course_name, questions, stimuli?,
question_stimuli?}, no shipped assets existed to preserve). Pre-build `.qb`
backed up to `work/template-repair/english-advanced/backup-before.qb`
(SHA-256 `ff9497b597f976153567f6b3a13a8096335233b6aa40bea4428ecbbe1c141fff`,
45,915 bytes). Split baseline audited clean before edits.

## Marks reconciliation

No marks were changed by this repair (shipped working set already carried
the correct 12/8 for 2025 Q3). Every top-level mark below was checked
against the printed allocation for that question. The bank contains
**0 parts**: attempt-one alternatives are encoded as separate top-level
questions, exactly as shipped (ids kept stable; no restructuring). Bank
mark sums therefore exceed printed paper totals wherever alternatives are
banked — a candidate attempts one alternative per section.

| Year / paper | Tops before→after | Bank marks sum | Printed total | Reconciliation |
|---|---:|---:|---|---|
| 2020 Paper 2 | 14→14 | 280 | 60 (Q1 20 + one of Q2–Q8 20 + Q9 20) | Each banked alternative is 20 marks as printed (Q2a–c, Q3a–b, Q4a–b, Q5a–b, Q6, Q7, Q8, plus Q1 and Q9) |
| 2021 Paper 1 | 6→6 | 40 | 40 (Section I 3+3+4+4+6=20, Section II Q6 20) | Exact |
| 2022 Paper 1 | 19→19 | 300 | 40 (Section I 3+4+4+3+6=20, Section II one of Q6a–n at 20) | 14 banked Q6 alternatives ×20 + Section I 20 |
| 2023 Paper 1 | 6→6 | 40 | 40 (Section I 3+4+4+4+5=20, Section II Q6 20) | Exact |
| 2024 Paper 2 | 3→3 | 60 | 60 (Q1 20 + Q2 20 + Q3 20) | Exact |
| 2025 Paper 1 | 6→6 | 40 | 40 (Section I 3+4+4+4+5=20, Section II Q6 20) | Exact (ea202501–506) |
| 2025 Paper 2 | 21→21 | 400 | 60 (one of Q1a–g 20 + one of Q2a–l 20 + Q3 20) | Q1a–g and Q2a–l banked as separate 20-mark tops; Q3 = 12+8=20 (ea202526/527, printed p.18) |

Assets before: 0. After: 12 distinct image files (8 in 2020, 4 in 2025,
one of which is declared by both ea202526 and ea202527).
Stimuli before: 34/34 links. After: 31/31 (three copyright-notice stimuli
removed, see S1 table).

## Disposition table — S1 (9) and S2 (0) in A13

| Question id | Severity | Disposition | Evidence / source page |
|---|---|---|---|
| ea202201 | S1 missing stimulus (copyright notice) | **action_required** (rule 7). Stimulus `stim-2022-t1` removed (slot left empty of invented text), question tagged `action_required`. Answer/criteria from MG. | 2022 Paper 1 Stimulus Booklet p.2 (PDF p.18): “This material cannot be displayed due to copyright issues. https://poets.org/poem/nine-spice-mix” — Azzam poem text is suppressed in the official PDF; nothing exists to transcribe. MG p.1 (Q1 criteria 3/2/1 + sample answer) transcribed verbatim. Unblock: licensed poem text. |
| ea202205 | S1 missing visual stimulus (copyright notice) | **action_required**. Photograph stimulus `stim-2022-t6` removed; Falconer text stimulus kept. Tagged. MG criteria + sample answer verbatim. | Stimulus Booklet p.7 (PDF p.23): “Due to copyright restrictions, this material cannot be displayed until permission has been obtained.” (Text 6 — Photograph, Paine; PDF has 0 embedded images.) MG p.4 (Q5 criteria 6–1 + sample answer describing Daisy on her bike). Unblock: licensed photograph. |
| ea202505 | S1 missing stimulus (ISBN notice) | **action_required**. Stimulus `stim-2025-t5` removed, tagged. MG criteria + sample answer verbatim. | 2025 Paper 1 Stimulus Booklet p.6 (PDF p.18): “This material cannot be displayed due to copyright issues. Please refer to the extract from Robert Macfarlane’s Underland ISBN: 978-0-241-14380-3, A Deep Time Journey (2019), page 3–4 ‘The way into… in the darkness’”. MG Paper 1 p.4 (Q5 criteria 5–1 + sample answer). Unblock: licensed extract pp.3–4. |
| ea202523 | S1 missing stimulus (cannot display / IMDb quotes) | **action_required**. Copyright-notice and source-link lines removed from body (stem kept verbatim otherwise), tagged. Criteria = MG Section II bands verbatim; answer = authored method points only (no unseen-extract details claimed). | 2025 Paper 2 p.15: grey box “This material cannot be displayed due to copyright issues.” / “Please refer to the source link below (encompassing speech and stills as video) https://www.imdb.com/title/tt0433383/quotes/?item=qt0351921”. No stills are printed on the page (visually confirmed). MG Paper 2 p.2. Unblock: licensed closing-scene extract/stills. |
| ea202011 | S1 missing visual stimulus (screenshots absent) | **Fixed**. Four screenshots cropped as assets `ea202011_shot1–4.png` in printed reading order (top-left, top-right, bottom-left, bottom-right), declared on the question with fine alt text; body rebuilt in printed order. Authored rubric/indicative answer (no local MG, see below). | 2020 Paper 2 p.14 (printed –14–): four embedded screenshots (xrefs 895–898), “Reproduced by permission of Icon Film Distribution”. |
| ea202012 | S1 missing visual stimulus (screenshots absent) | **Fixed**. Four screenshots as `ea202012_shot1–4.png`, same treatment. | 2020 Paper 2 p.15 (printed –15–): four embedded screenshots (xrefs 55–58), “Reproduced with permission by the National Film and Sound Archive of Australia”. |
| ea202524 | S1 missing visual stimulus (closing scene; only jazz/voiceover line in body) | **Fixed**. Three stills as `ea202524_still1–3.png` interleaved with the printed captions in printed order (still, “Upbeat jazz music plays throughout this scene.”, still, “Voice over: Great success comes when you least expect it.”, still, © line, stem). Criteria = MG Section II bands verbatim; answer = authored points tied to the stills/captions. | 2025 Paper 2 p.16 (printed –16–): three embedded stills (xrefs 657–659). |
| ea202526 | S1 missing visual stimulus (provided image absent) | **Fixed**. Provided image as `ea2025q3_provided_image.png`, declared on ea202526 (and ea202527). Marks 12 kept as shipped/printed. Criteria = MG Q3(a) bands verbatim. | 2025 Paper 2 p.18 (printed –18–): image above Q3(a)/(b), licence line “Licensed under CC BY 2.0 https://creativecommons.org/licenses/by/2.0/?ref=openverse”, part (a) printed “12”. |
| ea202527 | S1 missing visual stimulus (depends on (a) image) | **Fixed**. Same provided-image asset declared on ea202527 with the licence line retained in its body. Marks 8 kept. Criteria = MG Q3(b) bands verbatim. | Same page as ea202526; part (b) printed “8”. |

S2: A13 records **S2 = 0** for english-advanced (no MCQs exist in this
bank), so there are no S2 ids to disposition. S1 remaining after repair:
**4** (ea202201, ea202205, ea202505, ea202523 — all genuinely
copyright-suppressed in the official PDFs, tagged `action_required` with
the evidence above). S1 fixed: 5.

### Answers/criteria provenance (touched questions)

- MG sample answer + criteria transcribed verbatim: ea202201 (2022 MG p.1),
  ea202205 (2022 MG p.4), ea202505 (2025 Paper 1 MG p.4), ea202105 (2021 MG p.3).
- MG band criteria verbatim, authored indicative-content answer (MG
  publishes no sample): ea202523, ea202524, ea202526, ea202527 (2025 Paper 2
  MG pp.2–3), ea202513 (MG p.1), ea202106 (2021 MG p.4), ea202506 (2025
  Paper 1 MG p.5). Indicative points are tied only to the printed
  extract/stills/image or to the question’s own demands.
- **No matching MG exists locally** (2020 Paper 2, 2023 Paper 1, 2024
  Paper 2 — see inventory): criteria are authored rubrics built from the
  paper’s own printed “assessed on how well you” bullets (allocation-first
  bands, per WORKFLOW §4), and answers are authored indicative points tied
  to the printed excerpt/stills. Affected touched questions: ea202001,
  ea202003, ea202007, ea202011, ea202012, ea202306, ea202401, ea202402,
  ea202305. These are flagged here and in their disposition rows; no
  rubric is presented as MG verbatim.
- Every touched question had “See HSC marking guidelines.” removed from
  `answer` (20 questions). Untouched questions retain it — logged as
  REVIEW legacy below, not silently endorsed.

## Disposition — S3 (6): prescribed texts not identified

All six **fixed** by embedding the printed prescribed-text list into the
body (the “listed on pages …” pointer line replaced by the list itself),
with criteria/answers as above. Module A / Section II lists exceed the
1,200-character body-text gate as plain text, so they are `table` blocks
(titles verbatim); ea202402’s Module B list fits as text (body 1,069 chars).

| Id | Fix | Source pages |
|---|---|---|
| ea202001 | Module A table + authored Module A rubric/answer | 2020 Paper 2 pp.3–4 (printed –3––4–) |
| ea202401 | Module A table (same list) + authored rubric/answer | 2024 Paper 2 pp.4–5 |
| ea202402 | Module B list as text + authored Module B rubric/answer | 2024 Paper 2 p.7 |
| ea202106 | Section II table + MG Section II bands verbatim | 2021 Paper 1 pp.10–11 |
| ea202306 | Section II table + authored Section II rubric/answer | 2023 Paper 1 pp.10–11 |
| ea202506 | Section II table + MG Section II bands verbatim | 2025 Paper 1 pp.10–11 |

## Disposition — S4 (8)

| Id | Finding | Outcome |
|---|---|---|
| ea202003 | Garbled stem (“prescribe / OR / d text”) | **Fixed** — printed p.6 reads “…to your prescribed text.” then OR separator; body corrected verbatim. Authored rubric/answer (no MG). |
| ea202007 | Garbled stem (“Ibs” truncated) | **Fixed** — printed p.10 reads “Ibsen’s play?”; body corrected. Authored rubric/answer (no MG). |
| ea202008 | Garbled stimulus (“coms”) | **Investigated, no edit** — “the coms and petticoats” is printed that way (visually confirmed, 2020 Paper 2 p.11); shipped stimulus is otherwise word-for-word the printed text. Source typo retained verbatim; question untouched (legacy REVIEW answer remains). |
| ea202105 | Garbled/truncated stimulus | **Fixed** — stimulus is otherwise verbatim (word-diff vs PDF pp.18–19); added the two printed permission lines (“© Anne Enright 2020 / Reprinted by permission of The Random House Group Limited”, Stimulus Booklet p.7). MG criteria + sample verbatim. |
| ea202304 | Garbled stimulus (attribution) | **Investigated, no edit** — shipped stimulus is word-for-word the printed Text 4 (2023 Stimulus Booklet p.5), including the printed attribution line “Writer's piece be Eleanor Robertson in Frankie Magazine Jan/Feb 2023 - page 71” (source typo retained verbatim). Untouched. |
| ea202305 | Truncated stimulus (attribution) | **Fixed** — added missing citation line “Victoria University Press, 2015 Wellington, New Zealand” and corrected the double-dash artefact to the printed single em-dashes (2023 Stimulus Booklet p.6, visually confirmed). Authored bands/answer (no MG). |
| ea202520 | Garbled/truncated stimulus | **Investigated, no edit** — shipped stimulus is word-for-word the printed extract (2025 Paper 2 p.12), including “…sighs the streets close under Milk waking Wood.” as printed. Untouched. |
| ea202513 | Extraneous Section II instructions bled into body | **Fixed** — body now ends at “– Margaret Atwood, Hag-Seed” (printed p.5, End of Section I). MG Section I bands verbatim; authored indicative answer. |

## Verification

- Pre-stage: `scripts/audit_qbx.py` (skill copy) with
  `work/template-repair/english-advanced/skill/import-schema.json` on the
  six working bundles — **clean** (75 tops, 0 parts, 12 assets, no
  problems). Baseline split was also clean before edits.
- Scoped build (only staged bundles for this slug, backup taken first):
  `node scripts/build-template-bundles.mjs --course=english-advanced --force`
  from `frontend/` → `english-advanced: 6 .qbx -> 1 .qb | 75 questions
  (75 nested) | 12 assets | 0 unclassified`. Staged `.qbx` deleted by the
  builder as designed. Count after (75) = before (75) − removals (0). ✓
  (`verify_slug.py` reports `zip_assets=13` because the builder’s zip also
  contains the `assets/` directory entry; file count is 12.)
- `python work/template-repair/verify_slug.py english-advanced`:
  `tops=75 … stimuli=31 mcq=0`, `placeholder_hits=0`,
  `action_required_tagged=4 ['ea202201', 'ea202205', 'ea202505', 'ea202523']`.
- Direct rebuilt-`course.json` spot-checks: ids identical (set and order)
  to shipped; testzip OK; all 12 declared assets present as
  `assets/<id>.png` and referenced by image blocks on the owning questions
  (ea202011, ea202012, ea202524, ea202526, ea202527); stimulus links all
  valid (31/31); the three removed copyright stimuli are absent;
  placeholder-pattern scan (questions **and** stimuli, tags exempt) = 0
  hits; no exact-duplicate bodies (checked pre-stage); asset bytes are
  extracted from the embedded PDF images (RGB-converted PNGs — visually
  re-checked), not page renders with furniture.
- Frontend production build/tests were **not** run (controller annex
  reserves them centrally; `copy-hsc-bundles.mjs`, unscoped builds,
  `extract.py` were not run). The rebuilt `.qb` is left uncommitted.

## Unresolved / REVIEW (untouched legacy)

- **4 × `action_required`** (above): ea202201, ea202205, ea202505,
  ea202523 — prescribed poem/photograph/extract/closing scene are
  copyright-suppressed in the official PDFs themselves. Stems, MG
  criteria and (where published) MG sample answers are retained; nothing
  was invented. Unblock requires licensed source material.
- **55 untouched questions** retain the legacy answer text
  “See HSC marking guidelines.” and the generic one-line criteria from the
  shipped bank (ea202002, ea202004–ea202006, ea202008–ea202010,
  ea202013–ea202014, ea202101–ea202104, ea202202–ea202204, ea202206–ea202219,
  ea202301–ea202304, ea202403, ea202501–ea202504, ea202507–ea202512,
  ea202514–ea202522, ea202525). These were out of scope (S1/S2 repair):
  criteria/answers for them remain **REVIEW** items. Note the
  `verify_slug.py` pattern is the contiguous phrase “See marking
  guidelines”, which does not match this legacy wording, hence its
  reported 0 hits — the controller should not read that as “all answers
  replaced”.
- `source.original_question_no` is missing the “(f)” suffix on ea202211,
  ea202512, ea202519 (and ea202525 reads “2” for 2(l)) in the shipped
  metadata. Bodies are correct; ids unchanged; left untouched (out of
  scope, would trigger answer work under the touched-question rule).
- No matching local MG for 2020 Paper 2 / 2023 Paper 1 / 2024 Paper 2
  (inventory above): authored rubrics/answers for touched questions in
  those papers are derived from the printed assessment bullets and
  excerpts, not from a marking guide.

## What was NOT checked

- Papers/MGs for years or papers outside the shipped 75 (e.g. 2020 Paper 1
  questions, 2023/2024 Paper 2 / Paper 1 questions present only as MGs, the
  non-banked alternatives in 2025 Paper 2 beyond those shipped) — not
  added, per scope.
- Pixel-level comparison of cropped assets against the printed pages
  beyond visual inspection of the rendered pages and extracted images
  (alt texts were written from those views).
- Whether the `action_required` tag renders/filter as intended in the
  app (controller/frontend scope), and the frontend build/tests
  (not run, see above).
- Classification re-derivation: shipped classifications were preserved
  (builder reported 0 unclassified); nodes were not re-judged.

## Post-repair removal (user decision, 2026-12-13)

Copyright-suppressed visuals necessary to solve the question -> REMOVE
the question. Text-source suppressions stay tagged. Evidence rows above
(lines 102/104).

| Removed id | Reason | Cleanup |
|---|---|---|
| ea202205 | Text 6 Paine photograph suppressed (2022 Stimulus Booklet p.7); necessary visual | Top deleted from 2022 bundle. Its sole `question_stimuli` link removed; its exclusive (non-shared) stimulus `stim-2022-t5` (Falconer text) removed with it — no survivor used it. No parts/assets. |
| ea202523 | Film closing-scene stills/extract suppressed (2025 Paper 2 p.15); necessary visual | Top deleted from 2025 bundle. No `question_stimuli` links, parts, or assets existed. |

Kept tagged (text suppressions, NOT removed): ea202201 (poem text) and
ea202505 (extract text).

Method: pre-removal backup of shipped `.qb` copied to
`work/template-repair/english-advanced/pre-removal-backup-2026-12-13.qb`
(SHA-256 matches shipped pre-removal file) plus pre-edit copies of the
2022/2025 `.qbx` under `pre-removal-qbx-backup/`. Python
unzip/edit/rezip on the two working bundles
(`remove_suppressed.py`), all six year bundles staged into
`frontend/public/templates/hsc/english-advanced/`, scoped rebuild from
`frontend/`: `node scripts/build-template-bundles.mjs
--course=english-advanced --force` -> `6 .qbx -> 1 .qb | 73 questions
(73 nested) | 12 assets | 0 unclassified`.
`python work/template-repair/verify_slug.py english-advanced`:
`tops=73 zip_assets=13 stimuli=30 mcq=0`, `placeholder_hits=0`,
`action_required_tagged=2 ['ea202201', 'ea202505']`. Direct checks:
73 unique tops; ea202205/ea202523 absent from ids and from raw
`course.json` (0 mentions); neighbours (ea202204/ea202206,
ea202522/ea202524/ea202525) intact; 30/30 stimulus links valid, no
dangling refs; 12 assets unchanged. Count 75 -> 73 = 75 - 2 removals.
`copy-hsc-bundles.mjs`, unscoped build, `extract.py`, and frontend
build/tests were NOT run. Rebuilt `.qb` left uncommitted.
