# English Extension template repair — 2026-12-13

Slug `english-extension`. Audit scope: assignment A14
(`work/template-audit/findings/A14.txt`): 20 shipped questions, S1 0, S2 0,
S3 0, S4 7 (bullets covering 9 id-instances, dispositioned below).
Independent verification against source found the bank is a clean *structure*
(all stems present, marks correct, criteria present) but not clean in
content: one missing extract chunk, eight criteria sets taken from the wrong
year or paraphrased, and the generic pointer answer on every leaf. All are
fixed below; nothing was removed (20 tops before and after).

Skill followed: `skills/templates/english-extension-question-import.skill`
unzipped to `work/template-repair/english-extension/skill/` — its `SKILL.md`,
`WORKFLOW.md` and `import-schema.json` (audit with that schema) were the
contract, with the `question-schema` concepts in WORKFLOW §2–§9. Note: the
bundle's `course-instructions.md` contains erroneous Ancient History text
(`course_ancient_history`, "979 nodes"); it was not used for nodes — the
SKILL.md course values (`course_english_extension`, 64 nodes) and the schema
were used instead.

## Inventory (step 1) — `exams/english-extension/` (12 PDFs, no other files)

| File | Pp | What it is |
|---|---:|---|
| 2020-hsc-english-extension.pdf | 12 | Paper: S I Q1 25 (Texts 1–3, pp.2–5) + S II Q2 25 (p.6) + prescribed lists pp.7–11 |
| 2020-hsc-english-extension-mg.pdf | 3 | MG: Q1 bands p.1, Q2 bands p.2, mapping grid p.3. No sample answers |
| 2021-hsc-english-extension.pdf | 12 | Paper: Q1 Text 1 pp.2–4; Q2(a)–(e) alternatives pp.6–10, each followed by its prescribed list |
| 2021-hsc-english-extension-mg.pdf | 3 | MG: Q1 p.1, Q2(a)–(e) p.2, grid p.3. No sample answers |
| 2022-hsc-english-extension.pdf | 12 | Paper: Q1 Texts 1–3 pp.3–5; Q2 p.6; prescribed lists pp.7–11 |
| 2022-hsc-english-extension-mg.pdf | 3 | MG: Q1 p.1, Q2 p.2, grid p.3. No sample answers |
| 2023-hsc-english-extension.pdf | 16 | Paper: Q1 p.2; Q2(a)–(e) stimulus questions pp.4, 6, 8, 10, 12 (prescribed lists on following pages) |
| 2023-hsc-english-extension-mg.pdf | 3 | MG: Q1 p.1, Q2(a)–(e) p.2, grid p.3. No sample answers |
| 2024-hsc-english-extension.pdf | 8 | Paper: Q1 extract + (a)15/(b)10 p.2; Q2 p.3; prescribed lists pp.4–8 |
| 2024-hsc-english-extension-mg.pdf | 4 | MG: Q1(a) p.1, Q1(b) p.2, Q2 p.3, grid p.4. No sample answers |
| 2025-hsc-english-extension.pdf | 12 | Paper: Q1 Text 1 pp.2–3; Q2 Text 2 + stem p.4; prescribed lists pp.5–9 |
| 2025-hsc-english-extension-mg.pdf | 3 | MG: Q1 p.1, Q2 p.2, grid p.3. No sample answers |

No separate stimulus booklets, audio files or embedded images exist (0
embedded images in every PDF by extraction count; no listening component).
Every MG contains only band criteria + mapping grid — there is no published
sample/model answer in any year, which is why the replacement answers below
are authored indicative content tied only to the printed task/stimulus and
the MG bands, never presented as MG verbatim and never inventing
prescribed-text content.

Pages rendered and viewed: 2021 paper p.4, 2023 paper pp.8/10/12, 2024
paper p.2, 2025 paper p.3. All other pages were verified against the PDF
text layer (whole-paper token diff per question, §Verification).

## Working set reconciliation

`imports/english-extension/hsc/*.qbx` = 20 questions (2020:2, 2021:6, 2022:2,
2023:6, 2024:2, 2025:2), no assets — same ids, bodies, answers, criteria
and marks as shipped. They do **not** match shipped exactly: shipped carries
builder-expanded classifications (more nodes, incl. ancestors), difficulty
5–6 (imports: 4 throughout), `source.institution: HSC`, and builder fields
on ee2024_q1's parts (`question_id ee2024_q1-a/b`, part nodes/tags/source).
Using the imports would downgrade difficulty/classification on rebuild, so
per the annex else-branch the working set is a split of shipped:
`frontend/public/templates/hsc/english-extension/english-extension.qb`
`course.json` → per-year bundles in `work/template-repair/english-extension/working/`
(`2020-…` … `2025-hsc-english-extension.qbx`, `questions.json` =
{export_schema_version, course_id, course_name, questions}, no shipped
assets to preserve; README.txt is builder-generated). Pre-build `.qb` backed
up to `work/template-repair/english-extension/backup-before.qb` (SHA-256
`0dd81d4ed8cb5f4c6c7ec3310cef73ac7ed30bb9c594ebb1dba8e432ef7aca60`,
22,690 bytes). Split bundles' `export_schema_version` set to 1 (the imports /
skill-audit value; the builder stamps the shipped version itself).

## Marks reconciliation

Every top is 25 marks as printed. Candidate total is 50 per year
(Section I 25 + Section II 25); bank sums exceed 50 only where Q2
alternatives are banked as separate tops (attempt one).

| Year | Tops before→after | Bank marks | Printed total | Reconciliation |
|---|---:|---:|---:|---|
| 2020 | 2→2 | 50 | 50 (Q1 25 + Q2 25) | Exact |
| 2021 | 6→6 | 150 | 50 (Q1 25 + one of Q2(a)–(e) 25) | Q1 + five banked Q2 alternatives ×25 |
| 2022 | 2→2 | 50 | 50 | Exact |
| 2023 | 6→6 | 150 | 50 (Q1 25 + one of Q2(a)–(e) 25) | Q1 + five banked Q2 alternatives ×25 |
| 2024 | 2→2 | 50 | 50 (Q1 (a)15+(b)10=25, Q2 25) | Exact; parts sum to parent ✓ |
| 2025 | 2→2 | 50 | 50 | Exact |

Only one multipart question exists: ee2024_q1, parts (a) 15 + (b) 10 = 25.
No marks were changed. No exact duplicate bodies (checked pre- and
post-stage); all 20 question_ids stable, in shipped order.

## Disposition — every A14 item

| # | A14 id(s) / finding | Disposition | Evidence |
|---|---|---|---|
| 1 | ee2023_q2e S4 truncated stem opening ("Stimulus / is a challenging word", "Wild" dropped) | **Fixed** — stimulus now opens `“Wild” is a challenging word.` | 2023 paper p.12 (render viewed) |
| 2 | ee2023_q2c S4 truncated attribution "Reprinted by" | **Fixed** — completed: `Reprinted by permission of Writers House LLC acting as agent for the author` | 2023 paper p.8 (render viewed) |
| 3 | ee2023_q2d, ee2023_q2e S4 misplaced footnote "*" after gloss | **Fixed** — `* rumination / deep considered thought`; `* semantically treacherous / problematic to define` | 2023 paper pp.10, 12 (renders viewed) |
| 4 | ee2024_q1 S4 unresolved footnote marker "chips are down*" | **Fixed** — gloss added: `* when the chips are down / when forced to choose` | 2024 paper p.2 footnote (render viewed) |
| 5 | ee2025_q1 S4 split footnote gloss "qualia of our / subjectivity…" | **Fixed** — `[2] qualia of our consciousnesses / subjectivity of our thoughts` | 2025 paper p.3 (render viewed) |
| 6 | ee2021_q1 S4 stale print page ref ("pages 3-4") | **Fixed** — `Read Text 1 on pages 3-4.` removed; extract is inline complete (see also defect 10) | 2021 paper p.2 task; extract pp.3–4 inline |
| 7 | ee2022_q1 S4 stale print page ref ("pages 4-5") | **Fixed** — `Read Texts 1, 2 and 3 on pages 4-5.` removed | 2022 paper p.3 task; texts pp.4–5 inline |
| 8 | ee2025_q1 S4 stale print page ref ("page 3") | **Fixed** — `Read Text 1 on page 3.` removed | 2025 paper p.2 task; Text 1 p.3 inline |
| FP1 | Visual flags ee2023_q2a–e (prose inline in BODY) | **FP confirmed, no restructure** — extracts/stimuli are inline in the shipped bodies by template design; retained. (Skill audit body-length items logged REVIEW, §Unresolved.) | 2023 paper pp.4/6/8/10/12 |
| FP2 | Elective prescribed-text references by design | **FP confirmed, retained** — Q2 stems reference texts "you have studied"; the printed prescribed lists after each Q2 are reference matter, not embedded (A14 design). | Papers: 2020 pp.7–11, 2021 pp.6–10, 2022 pp.7–11, 2023 pp.5/7/9/11/13, 2024 pp.4–8, 2025 pp.5–9 |
| FP3 | "See HSC marking guidelines" expected, MARKING rubric present | **Rejected as FP for the answer field** — see defects 9–11. Rubric *presence* is correct; rubric *accuracy* is not (wrong-year bands on 8 tops). | MGs per year (table below) |

Remaining after repair: **S1 0, S2 0, S3 0, S4 0** (all A14 S4 items fixed;
FP items confirmed). Defects 10–11 below are additional findings from the
independent verification required by the annex, not in A14.

## Additional defects found independently (beyond A14)

9. **Pointer answers on every leaf (21 leaves).** Every leaf answer field
   was `See HSC marking guidelines.` (19 partless tops + ee2024_q1 parts
   a/b). The controller `verify_slug.py` pattern is the
   contiguous phrase "See marking guidelines", which does **not** match
   "See **HSC** marking guidelines" — its pre-repair run reported
   `placeholder_hits=0` (verified by me before editing). Per the annex hard
   rule (zero `marking guidelines` pointer text in any wording), every leaf
   answer was replaced with a question-specific authored indicative answer
   (tied only to the printed task/stimulus ideas actually in the body and
   to the MG band demands; no prescribed-text content invented) and a short
   authored `solution` directing credit against the bands. MGs publish no
   sample answers in any year (inventory above), so none is claimed
   verbatim. Post-repair broad grep of the rebuilt `course.json` for
   `marking guidelines` (any wording) = **0 hits**; `ACTION_REQUIRED` text = 0.
10. **ee2021_q1 missing second half of Text 1.** Shipped body ended at
    "…the story I think will be liked." The printed Text 1 continues on
    paper p.4 with four more vows, the communion/Goya passage, the
    storyteller/listener passage, and both footnotes — absent in shipped
    (token diff: ~380 tokens; render viewed). **Fixed** by inserting the
    p.4 continuation verbatim (incl. `* communion`, `** Goya` glosses and
    the printed permission line) before the task sentence.
11. **Wrong-year / paraphrased criteria (8 tops).** Shipped criteria were
    not the year's MG bands: ee2021_q1 and ee2021_q2a–e and ee2022_q2
    carried the **2020** Q2/Q1-style bands ("insightful discussion of the
    statement in light of their study of Literary Homelands/…"), and
    ee2022_q1 carried an invented paraphrase ("sophisticated imaginative
    response using common ideas…"). **Fixed** with each year's MG bands
    verbatim (allocation-first). Minor truncations in ee2020_q2,
    ee2023_q2a–e, ee2024_q2 and ee2025_q2 (dropped elective-list tails /
    "in light of their elective" clauses) were likewise completed to MG
    verbatim. ee2024_q1 parts (a)/(b) criteria already matched MG2024
    pp.1–2 verbatim and were left unchanged; ee2023_q1 / ee2025_q1 already
    matched their MGs substantively (replaced with the same verbatim text).

## Per-question verification (all 20)

Stem = body vs paper (text-layer token diff for every question; renders
where noted). Criteria = marking_criteria vs that year's MG. Marks as
printed. "Authored A/S" = indicative answer + solution (defect 9).

| Id | Stem verified vs paper | Criteria vs MG | Marks | Notes |
|---|---|---|---:|---|
| ee2020_q1 | Texts 1–3 + task verbatim, pp.2–5 (diff: furniture + Text-3 permission end-line only) | MG p.1 Q1 verbatim (defect 11 minor) | 25 | Authored A/S |
| ee2020_q2 | Stem verbatim p.6 | MG p.2 Q2 verbatim (elective list all bands) | 25 | Authored A/S |
| ee2021_q1 | Text 1 pp.3–4 — **p.4 was missing, inserted verbatim (render)**; stale ref removed | MG p.1 Q1 verbatim (was wrong bands) | 25 | Authored A/S |
| ee2021_q2a | Stem verbatim p.6 (Literary Homelands) | MG p.2 Q2(a)–(e) verbatim (was 2020 bands) | 25 | Authored A/S |
| ee2021_q2b | Stem verbatim p.7 (Worlds of Upheaval) | MG p.2 verbatim | 25 | Authored A/S |
| ee2021_q2c | Stem verbatim p.8 (Reimagined Worlds) | MG p.2 verbatim | 25 | Authored A/S |
| ee2021_q2d | Stem verbatim p.9 (Literary Mindscapes) | MG p.2 verbatim | 25 | Authored A/S |
| ee2021_q2e | Stem verbatim p.10 (Intersecting Worlds) | MG p.2 verbatim | 25 | Authored A/S |
| ee2022_q1 | Texts 1–3 + task verbatim pp.3–5 (diff: permission end-lines only); stale ref removed | MG p.1 Q1 verbatim (was paraphrase) | 25 | Authored A/S |
| ee2022_q2 | Stem verbatim p.6 | MG p.2 Q2 verbatim (was 2020 bands) | 25 | Authored A/S |
| ee2023_q1 | Stem verbatim p.2 | MG p.1 Q1 (already verbatim) | 25 | Authored A/S |
| ee2023_q2a | Stimulus verbatim p.4 (permission lines after box omitted, no dangling text) | MG p.2 Q2(a)–(e) verbatim (elective list completed) | 25 | Authored A/S |
| ee2023_q2b | Stimulus verbatim p.6 | MG p.2 verbatim | 25 | Authored A/S |
| ee2023_q2c | Stimulus verbatim p.8 (render); attribution completed | MG p.2 verbatim | 25 | Authored A/S |
| ee2023_q2d | Stimulus verbatim p.10 (render); footnote order fixed | MG p.2 verbatim | 25 | Authored A/S |
| ee2023_q2e | Stimulus verbatim p.12 (render); opening + footnote fixed | MG p.2 verbatim | 25 | Authored A/S |
| ee2024_q1 | Extract verbatim p.2 (render); footnote gloss added; parts (a)/(b) verbatim | Parts: MG pp.1–2 already verbatim, unchanged; parent summary lines unchanged | 25 = 15+10 | Authored A/S on parts only; parent container holds no answer/solution |
| ee2024_q2 | Stem verbatim p.3 | MG p.3 Q2 verbatim (clauses completed) | 25 | Authored A/S |
| ee2025_q1 | Text 1 verbatim pp.2–3 (render p.3); gloss joined; stale ref removed | MG p.1 Q1 (already verbatim) | 25 | Authored A/S |
| ee2025_q2 | Text 2 + task verbatim p.4 (permission end-lines omitted) | MG p.2 Q2 verbatim (tails completed) | 25 | Authored A/S |

Task-before-text ordering in the papers (2020/2021/2022/2025 Q1, 2025 Q2)
is retained as shipped (task after the inline extracts); `answer_area`
blocks are present on every leaf (parent ee2024_q1 carries none, its parts
do). No assets exist or were needed (all stimuli are printed text).

## Pipeline and validation

1. Pre-stage audit (`skill/scripts/audit_qbx.py --schema skill/import-schema.json --all`
   on the split working set): baseline **17 problems** = 6×
   `export_schema_version` (split metadata, fixed to the imports value 1) +
   11× body-over-1200 (below). After edits: **11 problems, all body-length**.
2. Review items (legacy, bodies not restructured): the 11 extract-bearing
   bodies over the skill's 1,200-char gate — ee2020_q1 (5,558), ee2021_q1
   (4,572 after inserting the missing p.4 text), ee2022_q1 (3,496),
   ee2023_q2a–e (2,468 / 2,581 / 2,347 / 2,380 / 2,286), ee2024_q1 (1,588),
   ee2025_q1 (2,668), ee2025_q2 (1,627). These are single-question extracts
   that belong in the question body under the shipped template design;
   A14 classifies inline prose for ee2023_q2a–e as FP, and the same REVIEW
   disposition was used for the identical pattern in french-extension.
   Logged as REVIEW on untouched body structure; no other audit errors.
3. Staging (all 6 years, 4-digit filenames) into
   `frontend/public/templates/hsc/english-extension/`, backup taken first,
   then from `frontend/`:
   `node scripts/build-template-bundles.mjs --course=english-extension --force`
   → `english-extension: 6 .qbx -> 1 .qb | 20 questions (22 nested) | 0 assets | 0 unclassified`.
   Staged `.qbx` deleted by the builder as designed. Count after (20) =
   before (20) − removals (0); no restore needed.
4. `python work/template-repair/verify_slug.py english-extension` (run by me
   on the rebuilt `.qb`):
   `tops=20 zip_assets=0 stimuli=0 mcq_keys={} mcq=0`,
   `placeholder_hits=0`, `action_required_tagged=0`. (Its pattern misses the
   "See HSC marking guidelines" variant — see defect 9 — hence check 5.)
5. Direct rebuilt-`course.json` checks: testzip OK; ids identical (set and
   order) to backup; broad placeholder grep over all question data
   (`marking guidelines` any wording, `ACTION_REQUIRED`, `See HSC`,
   "preserved in packaged", "not retained", "must be attached",
   "Printed subquestion", `[Figure…]`, "(image in original exam)",
   refer-to-printed…; tags exempt) = **0 hits**; no `on page(s) N` refs
   remain; every leaf has answer + solution; ee2024_q1 parent correctly
   holds neither; marks and the 15+10 part sum verified; no exact duplicate
   bodies; all A14 fixes present in the rebuilt file (2021 continuation,
   Writers House attribution, both 2023 footnote orders, Wild opening,
   chips-are-down gloss, joined qualia gloss, 2021/2022 verbatim criteria).
6. Pre-stage working-bundle checks: broad placeholder grep 0 hits; exact
   duplicate bodies none; ids stable vs backup.

Not run (per annex prohibitions): `copy-hsc-bundles.mjs`, unscoped builds,
`work/template-audit/extract.py`, frontend build/tests. The rebuilt
`english-extension.qb` is left uncommitted.

## Unresolved / REVIEW

- **11 body-length audit items** (above): inline single-question extracts
  over the skill's 1,200-char stimulus gate. Bodies were not restructured
  to `stimuli` (A14 FP for ee2023_q2a–e; shipped template design). If the
  controller prefers stimuli for these, it is a mechanical move of the
  extract blocks into per-question stimuli — text already verified verbatim.
- **Authored answers are indicative, not MG sample answers** — no MG in
  2020–2025 publishes one. They use only the printed task, the inline
  extract/stimulus ideas, and the MG band demands; elective-essay answers
  deliberately do not assert content of prescribed texts (not printed in
  the papers). Prescribed-text lists printed in the papers remain
  unembedded (FP2 above).
- Permission/copyright footer lines after some extracts remain omitted as
  shipped where they were already absent (no dangling fragments remain;
  the two A14 dangling cases are completed/fixed).

## What was NOT checked

- App-side rendering of the rebuilt bank (answers/solutions display,
  ee2024_q1 part grouping) — builder passthrough only; frontend
  build/tests were not run (annex reserves them).
- Classification/difficulty re-judgement: shipped values preserved
  (builder: 0 unclassified); nodes were not re-derived.
- Pixel-level checks beyond the five rendered pages listed in the
  inventory; other extracts were verified by full text-layer token diff
  against shipped bodies, which is what caught the 2021 truncation.
- Years/papers outside 2020–2025 English Extension 1 (none exist in the
  source dir — inventory is complete at 12 PDFs).
