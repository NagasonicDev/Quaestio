# Visual Arts template repair — 2026-12-13

Scope: close every S1/S2 finding for shipped slug `visual-arts` from
`work/template-audit/findings/A81.txt` (54 top-level questions; S1 18, S2 0,
S3 36). Audit summary: `docs/template-audit-2026-12-13.md` (visual-arts row:
"S1 18, S3 36 — Plate images not bundled; no model answers").
Repair spec: `docs/template-repair-prompt.md`.

Output: `frontend/public/templates/hsc/visual-arts/visual-arts.qb` rebuilt,
uncommitted. Before: 54 tops, 0 assets, 20,748 bytes. After: 54 tops,
41 asset files, 10,107,608 bytes. No questions removed.

## Skill copy used and deviations

- **Skill copy (controller override):** `skills/templates/visual-arts-question-import.skill`
  (zip), unzipped to `work/template-repair/visual-arts/skill/` and followed
  from there (`SKILL.md`, `WORKFLOW.md`, `import-schema.json`, `nodes.txt`,
  `course-instructions.md`, `scripts/` including `audit_qbx.py`, `crop.py`,
  `qbx_lib.py`, `quality_rules.py`). The installed `.opencode/skills` copy was
  not used or compared.
- **Deviation from the repair prompt's `exams/` convention:** there is no
  `exams/visual-arts/` directory. Per controller instruction the source of
  truth was `imports/visual-arts/hsc/` — per year 2020-2025: exam paper PDF,
  marking guide (MG) PDF, `spec.json`, and a per-year `.qbx`. Exam and MG PDFs
  were read page by page (text extracted per page; every Plates Booklet page
  also rendered and read back).

## Working set reconciled

`imports/visual-arts/hsc/<year>-hsc-visual-arts.qbx` (9 questions/year,
`vaYYYY01`..`vaYYYY09`) vs the shipped `.qb` `course.json` (54 tops):
identical question ids, order and count in every year, and identical
body/answer/solution/marking_criteria/marks/tags/source content. Differences
were confined to classification fields (`difficulty`, `node_ids`,
`node_codes`, `node_names`, sometimes `classification_confidence`), which the
template builder re-derives by expanding the single imported node code to its
ancestors. Per the task rule ("if imports content matches shipped exactly
(ids + count), edit copies of those"), **copies of the per-year imports `.qbx`
were edited** (unzip -> edit `questions.json` -> rezip with new
`assets/<id>.jpg` members; no other zip members existed to preserve). The
pre-repair shipped `.qb` was backed up to
`work/template-repair/visual-arts/backup/visual-arts.qb.orig` before staging;
staged bundles remain in `work/template-repair/visual-arts/staged/`.

## What was wrong (A81) and what changed

All 18 S1 questions are Section I Q1-Q3 of each year (all
`extended_response`, no parts, no MCQs). Each shipped body ended with the
production note "Note: the original HSC paper included a printed image(s) of
the plate(s); the image is not bundled here…", carried only a caption text
block, had `assets=[]`, an `answer` of "Extended written response (marks as
printed).", a `solution` of "Sample answer not bundled; refer to the HSC
marking guidelines…", and templated marking criteria whose mark bands did not
match the MG (e.g. shipped 2020 Q1 bands 5 / 3-4 / 2-2 / 1-1 vs MG 5 / 3-4 /
2 / 1).

For each of the 18 touched questions:

- **Plates cropped from the printed paper** and attached as JPEG assets
  (page-clip renders at 200 dpi from the embedded image bbox / plate frame
  rect, capped at 1400 px wide, quality 84), declared in the question's
  `assets[]` with `file_path == asset_id == bare id` (e.g. `va2020_plate1`),
  referenced by an `image` block whose `asset_path` is the bare id, with fine
  `alt_text` (artist/title/year/medium as printed, plus a visual description
  of the plate as rendered). Every crop was read back on contact sheets
  (`work/template-repair/visual-arts/contact1.jpg`, `contact2.jpg`) — none
  blank or wrong-region.
- **Production note removed** from every touched body (also removes the
  "(Images withheld from PDF due to copyright.)" tail originally appended to
  the 2024 Q2 caption; see rule-7 row below).
- **Captions** kept as body text, corrected/extended to the printed Plates
  Booklet captions where the shipped caption was truncated (2020 Q3 splits
  6(a)/6(b); 2021 Q3 Silo Art Trail and Wellington Street text; 2022 Q3
  Ashevak note and Camp Dogs carver list; 2023 Q3 per-plate captions and
  Extinction Studies/Ice Watch printed text, compressed only to stay under
  the 1200-char body gate; 2024 Q2 printed intro text; 2025 Q3 Plate 6
  printed explanatory text verbatim).
- **`marking_criteria`** replaced with the MG criteria bands transcribed
  verbatim (allocation first), reconstructed from the two-column MG tables
  by word coordinates and spot-checked against a rendered MG page.
- **`solution`** now holds the MG's own substantive content transcribed
  verbatim: the "Sample answer" paragraphs where the MG prints one (all Q1s)
  and/or the "Answers could include" bullet list with its printed subheads;
  **`answer` set to `[]`** (audit requires answer *or* solution on a
  partless extended response; the app renders the solution section).
  The generic "Extended written response…" answer and the
  "Sample answer not bundled…" solution are gone from all 18.
- Marks, stems, tags (except va202402, below), classification and ids
  unchanged. Stems were verified verbatim against the exam PDFs.

Plate-specific handling:

- **2022 Q1 (Plate 1) and Q3 (Plate 6)** are printed as tiled images; the
  crop rect is the whole plate frame, which renders as one assembled plate.
- **2022 Q3 Plate 5 (Lascaux)** is printed as "left part" (Plates Booklet
  p.4) and "right part" (p.5) across facing pages; attached as two verbatim
  part crops (`va2022_plate5_left`, `va2022_plate5_right`) rather than a
  stitched panorama.
- **2024 Q3 Plate 6 (Kubo Shunman)** is placed rotated in the PDF; the clip
  renders it upright (verified on the contact sheet).
- **2023 MG Q3 criteria** print "…in the Plates" (no plate range) in bands
  2-4 (MG p.4, confirmed on a page render). Kept verbatim as a source defect,
  not silently corrected.

## Disposition table — every S1/S2 question_id from A81

S2 = none in A81 (`S1=18, S2=0`). "Fixed" = plates attached + MG criteria and
sample/answers transcribed + production note removed, with source pages
cited. Page numbers are PDF pages of the source files in
`imports/visual-arts/hsc/`.

| question_id | Disposition | Evidence (source paper / MG page) |
|---|---|---|
| va202001 | fixed | Exam p.2 (Q1, 5 marks); Plate 1 Plates Booklet p.1 = exam p.11 (Skoglund, *Revenge of the Goldfish*). MG p.1: criteria 5/3-4/2/1, sample answer + answers. Asset `va2020_plate1`. |
| va202002 | fixed | Exam p.4 (Q2, 7 marks); Plates 2-3 booklet pp.2-3 = exam pp.12-13 (Drysdale). MG p.2: criteria 7/6/4-5/2-3/1, answers. Assets `va2020_plate2/3`. |
| va202003 | fixed | Exam p.6 (Q3, 13 marks); Plates 4, 5, 6(a), 6(b) booklet pp.4-7 = exam pp.14-17. MG p.3: criteria 12-13/9-11/6-8/3-5/1-2, answers. Assets `va2020_plate4/5/6a/6b`. |
| va202101 | fixed | Exam p.2 (Q1, 5 marks); Plates 1-2 booklet p.1 = exam p.11 (Bauer). MG p.1: criteria 5/3-4/2/1, sample answer. Assets `va2021_plate1/2`. |
| va202102 | fixed | Exam p.4 (Q2, 8 marks); Plates 3-4 booklet pp.2-3 = exam pp.12-13 (McRae, Gilson). MG p.2. Assets `va2021_plate3/4`. |
| va202103 | fixed | Exam p.6 (Q3, 12 marks); Plates 5-7 booklet pp.4-5 = exam pp.14-15 (Adnate). MG p.3. Assets `va2021_plate5/6/7`. |
| va202201 | fixed | Exam p.2 (Q1, 5 marks); Plate 1 booklet p.1 = exam p.11 (Proctor, *The Swing*). MG p.1 (+answers p.2 top): criteria 5/3-4/2/1, sample answer. Asset `va2022_plate1`. |
| va202202 | fixed | Exam p.4 (Q2, 8 marks); Plates 2-4 booklet pp.2-3 = exam pp.12-13 (Murinsel). MG p.2. Assets `va2022_plate2/3/4`. |
| va202203 | fixed | Exam p.6 (Q3, 12 marks); Plate 5 (left/right parts) booklet pp.4-5 = exam pp.14-15, Plate 6 booklet p.6 = exam p.16, Plate 7 booklet p.7 = exam p.17. MG pp.3-4. Assets `va2022_plate5_left/right`, `va2022_plate6/7`. |
| va202301 | fixed | Exam p.2 (Q1, 5 marks); Plate 1 booklet p.1 = exam p.11 (Ringgold). MG pp.1-2: criteria + sample answer + answers. Asset `va2023_plate1`. |
| va202302 | fixed | Exam p.4 (Q2, 8 marks); Plates 2-3 booklet pp.2-3 = exam pp.12-13 (Courbet, Abdullah). MG p.3. Assets `va2023_plate2/3`. |
| va202303 | fixed | Exam p.6 (Q3, 12 marks); Plates 4-8 booklet pp.4-6 = exam pp.14-16 (Rickard, Eliasson/Rosing). MG pp.4-5. Assets `va2023_plate4-8`. |
| va202401 | fixed | Exam p.2 (Q1, 5 marks); Plate 1 booklet p.1 = exam p.15 (Spowers, *The Plough*). MG p.1: criteria 5/3-4/2/1, sample answer. Asset `va2024_plate1`. |
| va202402 | **action_required** (rule 7) | Exam p.4 (Q2, 8 marks); Plates 2-4 booklet pp.2-3 = exam pp.16-17 are grey boxes reading "Due to copyright restrictions, this material cannot be displayed until permission has been obtained." — those pages contain no image XObjects at all. Kept the question with stem, printed intro text and plate captions, transcribed MG criteria (p.2) and answers into `solution`, tagged `action_required`. No image fabricated or substituted. Student still cannot see Plates 2-4 until permission/assets are supplied. |
| va202403 | fixed | Exam p.6 (Q3, 12 marks); Plates 5-7 booklet pp.4-6 = exam pp.18-20 (Renoir, Shunman, Kowch). MG pp.3-4. Assets `va2024_plate5/6/7`. |
| va202501 | fixed | Exam p.2 (Q1, 5 marks); Plate 1 booklet p.1 = exam p.15 (Rego, *The Dance*). MG pp.1-2: criteria + sample answer + answers. Asset `va2025_plate1`. |
| va202502 | fixed | Exam p.4 (Q2, 8 marks); Plates 2-3 booklet pp.2-3 = exam pp.16-17 (Amin, Cartier-Bresson). MG pp.3-4. Assets `va2025_plate2/3`. |
| va202503 | fixed | Exam p.6 (Q3, 12 marks); Plates 4-7 booklet pp.4-5 = exam pp.18-19 (Seed Cathedral). MG p.5. Assets `va2025_plate4/5/6/7`. |

Secondary S3 on the same 18 ("Sample answer not bundled…"): fixed on every
row above by the transcribed `solution`. Secondary S4 on the same 18
(production note in stem): removed on every row.

**Remaining S1/S2 after repair:** S2 0. S1: 17 fixed; 1 remains as
`action_required` (va202402, Plates 2-4 genuinely withheld in the official
PDF — rule 7). No question removed; no id changed.

## Marks reconciliation (per year, vs printed papers)

Section I is attempted in full; Section II candidates attempt ONE of Q4-Q9,
so the printed paper total (50) is Section I 25 + one Section II answer 25.
The bank stores all six Section II alternatives at 25 marks each.

| Year | Q1 | Q2 | Q3 | Section I sum | Q4-Q9 each | Assets added |
|---|---:|---:|---:|---:|---:|---:|
| 2020 | 5 | 7 | 13 | 25 | 25 | 7 |
| 2021 | 5 | 8 | 12 | 25 | 25 | 7 |
| 2022 | 5 | 8 | 12 | 25 | 25 | 8 |
| 2023 | 5 | 8 | 12 | 25 | 25 | 8 |
| 2024 | 5 | 8 | 12 | 25 | 25 | 4 |
| 2025 | 5 | 8 | 12 | 25 | 25 | 7 |

Criteria band maxima/minima match each question's marks, and every band
sequence is contiguous 1..marks (verified programmatically).

## Duplicates and classification

- No exact-duplicate bodies within or across years (checked on normalised
  body text); nothing removed, all ids stable.
- Classification unchanged from the imports bundles (one node per question);
  the builder expanded ancestors. Built bundle reports **0 unclassified**;
  `audit_qbx.py` node code/id pairing passes on every staged bundle.

## Validation performed

- `scripts/audit_qbx.py` (from the unzipped skill copy) with
  `--schema work/template-repair/visual-arts/skill/import-schema.json` on the
  six staged bundles: **54 tops, 41 assets, no problems**. (Baseline imports
  bundles were also audit-clean, e.g. 2020 individually.)
- Placeholder grep on all 18 touched questions in the staged bundles and in
  the rebuilt `course.json`: **0 hits** for `ACTION_REQUIRED` (uppercase),
  `preserved in packaged`, `not bundled`, `not retained`, `must be attached`,
  `Sample answer not bundled`, `refer to the HSC marking guidelines`,
  `See marking guidelines`, `Extended written response (marks as printed)`,
  `Images withheld…`, `[Plate…]`. The only `action_required` occurrence is
  the single lowercase `tags[]` value on va202402 (rule 7).
- Build (the only build run): from `frontend/`,
  `node scripts/build-template-bundles.mjs --course=visual-arts --force`
  -> `visual-arts: 6 .qbx -> 1 .qb | 54 questions (54 nested) | 41 assets |
  0 unclassified | 10107608 bytes`. Top-level count after (54) equals before
  (54) minus documented removals (0), so the backup was not restored.
  The builder added `action_required` to the course tag list.
- Rebuilt `.qb` spot-check: 54 questions with unchanged ids/order; all 41
  image-block refs resolve to files in the zip and match each question's
  `assets[]` declarations; 0 unclassified; criteria bands and transcribed
  solutions present as staged. Staged `.qbx` copies in the frontend template
  dir were consumed/deleted by the builder as designed.

## Out of scope / not changed

- The 36 S3 questions Q4-Q9 per year (`vaYYYY04`-`09`) were **not touched**
  (gate 5): they still carry the generic "Extended written response
  (25 marks)." answer with templated criteria. They are self-contained essay
  prompts, answerable from studied artworks.
- Scratch work lives only in `work/template-repair/visual-arts/` (skill copy,
  text dumps, renders, crops, contact sheets, staged bundles, scripts,
  backup). No other template's files were touched by this repair.

## What was NOT checked

- Frontend production build/tests and app rendering (controller runs those
  centrally; per instructions no frontend build/test, no
  `copy-hsc-bundles.mjs`, no unscoped build, no `work/template-audit/extract.py`
  were run).
- Copyright/licensing clearance for shipping the cropped plates: crops are
  taken from the official papers (printed credit lines are retained in
  captions); whether redistribution is permitted was not assessed.
- Pixel-perfect colour fidelity of JPEG crops, and whether the app surfaces
  `solution` (now holding the sample/answers content, `answer` empty) under
  the expected UI heading for extended responses.
- The installed `.opencode/skills` copy was not diffed against the zip copy.
- `spec.json` files in `imports/visual-arts/hsc/` were not used (the `.qbx`
  working set was authoritative); MCQ independent solving was not applicable
  (no MCQs in this template).

## Post-repair removal — 2026-12-13

User decision (2026-12-13): questions whose necessary image/diagram is
copyright-suppressed in the printed paper must be removed (visual-arts only,
this removal). Removed exactly 1 top-level id: `va202402` (2024 Q2) — Plates
2-4 are grey copyright boxes in the official plates booklet with no image
XObjects (evidence above, disposition row for `va202402`). Nothing else removed.

- **Pre-removal backup:** current shipped `visual-arts.qb` (10,107,608 bytes)
  copied to `work/template-repair/visual-arts/backup/visual-arts.qb.pre-removal`
  before any edit.
- **Edit:** `python work/template-repair/visual-arts/remove_va202402.py`
  unzipped/rezipped the staged year bundles in
  `work/template-repair/visual-arts/staged/`; only `2024-hsc-visual-arts.qbx`
  contained `va202402` (9 -> 8 questions; staged total 54 -> 53). In the bundle
  format there are no top-level `stimuli`/`question_stimuli` entries (shipped
  bundle counts 0/0), `va202402` had `assets=[]`, `parts=[]`, no children, and
  its id occurred only once (its own record) — so no dangling
  `question_stimuli` refs to clean, no shared stimuli to keep, and no orphan
  asset members to drop (all 41 plate assets belong to survivors).
- **Restage + rebuild:** all 6 year bundles (2020-2025, 4-digit-year-prefixed)
  staged into `frontend/public/templates/hsc/visual-arts/`, then from
  `frontend/`: `node scripts/build-template-bundles.mjs --course=visual-arts --force`
  -> `visual-arts: 6 .qbx -> 1 .qb | 53 questions (53 nested) | 41 assets |
  0 unclassified | 10106908 bytes`. Staged `.qbx` copies were consumed by the
  builder as designed; rebuilt `.qb` left uncommitted.
- **Verification:** `python work/template-repair/verify_slug.py visual-arts`
  -> `tops=53 zip_assets=42 stimuli=0 mcq_keys={} mcq=0`,
  `placeholder_hits=0`, `action_required_tagged=0` (va202402 was the only
  tagged question). Tops 53 = 54 - 1 documented removal, so the backup was
  not restored. Spot-check of rebuilt `course.json`: `va202402` absent
  (0 occurrences), 2024 ids are `va202401, va202403-va202409`, 41 asset
  members, `stimuli`/`question_stimuli` 0/0. No `copy-hsc-bundles.mjs`,
  unscoped build, `extract.py`, or frontend build/tests were run.

## Classification restore (2026-12-14)

Final-pass regression (`work/template-repair/PLAN.md`, regression note):
the repaired bundle shipped topic-level `node_codes` only — all 53
questions lacked a syllabus dot-point code (`/-D\d+$/`), whereas HEAD's
shipped bundle had dot codes on all 54. Cause: the staged bundles carried
only the single topic-level code and the builder expands ancestors
(`build-template-bundles.mjs` remap/expand), so dot points were never
restored. Restore patched codes from HEAD only; no content changed.

- **Pre-fix backup:** current shipped `visual-arts.qb` (sha256
  `6f1801e73196f3436ab3e373d9fb622df5484751aaf106fcc0af3e3f7fb4ccb5`)
  copied to `work/template-repair/visual-arts/backup/visual-arts.qb.pre-classification-fix`
  before any edit (hash-verified equal to the shipped file).
- **HEAD map:** `git show HEAD:frontend/public/templates/hsc/visual-arts/visual-arts.qb`
  `course.json` walked recursively, key = tuple path of
  (`question_id` or `part_label`), value = (`node_codes`, `node_names`):
  54 entries, all 54 with a dot code. Script:
  `work/template-repair/visual-arts/classification_restore.py`.
- **Working bundles:** the scratch staged bundles in
  `work/template-repair/visual-arts/staged/` (6 year bundles, 53 tops —
  `va202402` removal above intact), patched in place. All other zip
  members (`assets/*`) carried over byte-identical.
- **Patch:** recursively, wherever `node_codes` lacked a `/-D\d+$/` code
  and HEAD had one for the same path, `node_codes`+`node_names` were set
  from HEAD. **Patched 53, unmatched 0** (every staged top lacked a dot
  code and matched a HEAD entry with one; no parts exist in this bank, so
  all 53 nodes are top-level). `va202402` is not in the staged set and
  stays removed.
- **Rebuild:** all 6 bundles (4-digit-year-prefixed) staged into
  `frontend/public/templates/hsc/visual-arts/`, then from `frontend/`:
  `node scripts/build-template-bundles.mjs --course=visual-arts --force`
  -> `visual-arts: 6 .qbx -> 1 .qb | 53 questions (53 nested) | 41 assets |
  0 unclassified | 10112433 bytes`. Staged `.qbx` copies consumed by the
  builder as designed; rebuilt `.qb` left uncommitted.
- **Verification:** tops unchanged at 53 (53 = pre-restore 53, so the
  backup was not restored); `python work/template-repair/verify_slug.py visual-arts`
  -> `tops=53 zip_assets=42 stimuli=0 mcq_keys={} mcq=0`,
  `placeholder_hits=0`, `action_required_tagged=0`; dot-scan
  (`NO-DOTPOINT: 0 []`) over every recursive node; and an exact
  comparison against HEAD shows all 53 surviving questions' `node_codes`
  (and `node_names`) identical to HEAD, `va202402` still absent. No
  `copy-hsc-bundles.mjs`, unscoped build, `extract.py`, frontend
  build/tests, or hand-edited `.qb`.
