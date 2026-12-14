# italian-extension — template repair log 2026-12-13

Scope: every S1/S2 top for `italian-extension` in `docs/template-audit-2026-12-13.md`
(assignment A26, `work/template-audit/findings/A26.txt`, read in full).
A26 counts (distinct tops, worst defect): **24 shipped; S1=11, S2=0, S3=1, S4=2, clean=10**.
Note: the dispatch parenthetical "S3 7" does not match A26.txt; the findings file governs.
Its one S3 top is `2021-hsc-italian-extension02`; the Q1(d) half-impossible parts sit inside
the six S1 Q1 tops, not as separate tops.

Skill followed: `skills/templates/italian-extension-question-import.skill`, unzipped to
`work/template-repair/italian-extension/skill/` (SKILL.md + WORKFLOW.md + import-schema.json
+ scripts/audit_qbx.py). Question-schema concepts applied from the `question-schema` skill
(no field names assumed; schema derived from the bundle/import code).

## Source inventory (`exams/italian-extension/`, recursive)

12 PDFs, nothing else (no stimulus booklet, no audio files):

| Year | Paper | Marking guide |
|---|---|---|
| 2020 | `2020-hsc-italian-extension.pdf` (8 pp.) | `2020-hsc-italian-extension-mg.pdf` (6 pp.) |
| 2021 | `2021-hsc-italian-extension_.pdf` (8 pp.) | `2021-hsc-italian-extension-mg.pdf` (6 pp.) |
| 2022 | `2022-hsc-italian-ext.pdf` (8 pp.) | `2022-hsc-italian-ext-mg.pdf` (6 pp.) |
| 2023 | `2023-hsc-italian-ext.pdf` (8 pp.) | `2023-hsc-italian-ext-mg.pdf` (6 pp.) |
| 2024 | `2024-hsc-italian-ext.pdf` (16 pp., incl. answer booklet) | `2024-hsc-italian-extension-mg.pdf` (6 pp.) |
| 2025 | `2025-hsc-italian-extension.pdf` (16 pp., incl. answer booklet) | `2025-hsc-italian-extension-mg.pdf` (6 pp.) |

Every paper and MG was read page by page (text extracted to
`work/template-repair/italian-extension/pdftext/`). No year lacks a paper or an MG.

Copyright suppression is printed in the papers themselves, every year, for both Q1 and Q2:
no prescribed extract is printed anywhere (exact wording per year in the disposition table).
Rule 7 therefore applies to all Q1/Q2 tops: extract text was **never** fabricated or
reconstructed; questions are kept, the suppression meta-sentence was removed from bodies,
and `action_required` was added to `tags[]` as the only tolerated marker.

## Working-set / pipeline path

`imports/italian-extension/hsc/*.qbx` (6 bundles, 4 tops each) did **not** match the shipped
24 exactly (leading `.` body artifact, different node expansion, Q2 difficulty 5 vs shipped 4),
so per the annex the shipped bank was split:

1. Backup: `frontend/public/templates/hsc/italian-extension/italian-extension.qb` →
   `work/template-repair/italian-extension/backup/italian-extension.qb.orig`.
2. Split shipped `course.json` into per-year bundles
   `work/template-repair/italian-extension/staged/{2020..2025}.qbx`
   (`questions.json` = `{export_schema_version, course_id: course_italian_extension,
   course_name: Italian Extension, questions}`; no assets — shipped bank has 0 assets, 0 stimuli).
3. Python unzip/edit/rezip of `questions.json` only (script:
   `work/template-repair/italian-extension/split_and_edit.py`; edit log:
   `work/template-repair/italian-extension/edit_log.txt`). Other zip members: none to preserve.
4. Pre-stage audit (skill copy):
   `python work/template-repair/italian-extension/skill/scripts/audit_qbx.py <staged>/<year>.qbx --schema work/template-repair/italian-extension/skill/import-schema.json`
   — first pass flagged only `export_schema_version != 1` (shipped value 4 carried into the
   split); set to 1, re-audit: **"No problems" for all 6 bundles**, zero REVIEW items.
5. Staged all six `<year>.qbx` (4-digit year filenames) into
   `frontend/public/templates/hsc/italian-extension/` and rebuilt scoped, from `frontend/`:
   `node scripts/build-template-bundles.mjs --course=italian-extension --force`
   → `italian-extension: 6 .qbx -> 1 .qb | 24 questions (48 nested) | 0 assets | 0 unclassified`.
   Count 24 == shipped 24 (zero removals), staged `.qbx` deleted by the build as designed.
   `copy-hsc-bundles.mjs`, unscoped build, `extract.py` and frontend build/tests were not run.
   Nothing committed; `.qb` left modified/uncommitted.

## Marks reconciliation (per year, all six years identical structure)

Printed paper total **40** = Section I 25 (Q1 15 + Q2 10) + Section II 15 (Q3 **or** Q4).
Bank stores both Section II alternatives, so stored tops sum to 55/yr (selectable 40):

| Top | Stored marks | Printed | Parts |
|---|---|---|---|
| Q1 (`...01`) | 15 | 15 | 2020/21/23: 2+3+4+6 (2023: 3+2+4+6); 2022: 3+3+4+5; 2024/25: 3+3+4+5 — each sums to 15 |
| Q2 (`...02`) | 10 | 10 | — |
| Q3 (`...03`) | 15 | 15 (choice) | — |
| Q4 (`...04`) | 15 (choice) | 15 (choice) | — |

Verified on the rebuilt `course.json`: every Q1 parts-sum == parent marks; no header/body
mark mismatches found against the papers.

## What was changed (touched questions only)

- **Suppression meta-text stripped from bodies** (all Q1/Q2): the importer sentence
  "The prescribed text extract is omitted from the official paper due to copyright
  restrictions…" (plus "answer using the cues printed in each part" on Q1) was removed from
  every Q1/Q2 body. Remaining stems are the paper's own printed stems, verbatim.
  Evidence lives in this log + the `action_required` tag, nowhere in question data.
- **2024/2025 Q1 lead-ins made paper-verbatim**: 2024 → "Read the extract from the novel
  Bianca come il latte, rossa come il sangue and then answer the questions in ENGLISH."
  (paper p.3); 2025 → "Read the extract from the film Il Campione and then answer the
  questions in ENGLISH." + printed "Extract 4" label (paper p.2).
- **2021 Q1(b) transcription error fixed**: shipped read "Mi dovrò vedere e capire chi sono";
  paper (p.3, line 4) and MG (p.1 criteria) read "Mi dovrà vedere e capire chi sono".
  Fixed in part (b) body and in parent + part marking criteria.
- **2025 Q1(a) punctuation**: "500,000. cosa?" → "500,000… cosa?" (paper p.6, line 27).
- **Generic solutions on touched parts replaced with MG content** (9 Q1 parts whose shipped
  solution was a generic "A strong response …" paraphrase — 2020d, 2021d, 2022c, 2022d,
  2023d, 2024c, 2024d, 2025c, 2025d): solution replaced with the MG **sample answer**
  (incl. "Answers could include" points), transcribed from the MG PDFs. Remaining Q1 part
  solutions were already faithful abridgements of the MG samples and were kept.
- **Q2 solutions replaced with MG content**: the MGs publish criteria only for Q2 (no sample
  answer exists). Each Q2 solution now states the MG Part B top-band requirements tied to
  that year's form/characters from the MG mapping grid (diary entry / script of a
  conversation / conversation / diary entry / letter / diary entry), instead of the shared
  template paraphrase.
- **`action_required` tag added** to all six Q1 tops and all six Q2 tops (12 tops).
  The build appends it to the course tag list; it is the only tag added anywhere.

Untouched legacy REVIEW (logged, not changed — out of S1/S2 scope): the 12 Q3/Q4 tops keep
their generic top-band paraphrase solutions ("A strong response presents and develops …");
the MGs give criteria only for Section II, no sample answers. Shipped ancestor-expanded
node lists were retained as-is through the split/rebuild (0 unclassified).

## Disposition — every S1/S2 top in A26 (11 S1, 0 S2)

All 11 are Rule 7 (copyright-omitted prescribed extract in the official paper itself).
No extract is printed in any paper or booklet, so none could be transcribed as a stimulus.

| # | Question id | A26 | Disposition | Suppression evidence (paper) |
|---|---|---|---|---|
| 1 | `2020-hsc-italian-extension01` | S1 | action_required (Rule 7) | "This material cannot be displayed, due to copyright issues." pp.2–3 (extract withheld; parts a–d pp.4–6) |
| 2 | `2021-hsc-italian-extension01` | S1 | action_required (Rule 7) + dovrà fix | "Due to copyright restrictions, this material cannot be displayed until permission has been obtained." p.2 (parts p.3–4) |
| 3 | `2022-hsc-italian-extension01` | S1 | action_required (Rule 7) | Same notice, pp.2–3 (parts pp.3–5) |
| 4 | `2023-hsc-italian-extension01` | S1 | action_required (Rule 7) | Same notice, printed pp.2–3 (parts pp.3–5) |
| 5 | `2024-hsc-italian-extension01` | S1 | action_required (Rule 7) + verbatim lead-in | Same notice, p.3 (Q1 text p.3; parts in booklet pp.6–8) |
| 6 | `2025-hsc-italian-extension01` | S1 | action_required (Rule 7) + verbatim lead-in/ellipsis | "This material cannot be displayed due to copyright issues." pp.2–3, Extract 4 (parts booklet pp.6–8) |
| 7 | `2020-hsc-italian-extension02` | S1 | action_required (Rule 7) | Same notice, p.7 (after the Silvia diary-entry stem) |
| 8 | `2022-hsc-italian-extension02` | S1 | action_required (Rule 7) | Same notice, p.6 (after the Erika/Leo conversation stem) |
| 9 | `2023-hsc-italian-extension02` | S1 | action_required (Rule 7) | Same notice, printed p.6 (after the Leo-after-Niko stem) |
| 10 | `2024-hsc-italian-extension02` | S1 | action_required (Rule 7) | Same notice, p.10 (after the mother-letter stem; text pp.10–12) |
| 11 | `2025-hsc-italian-extension02` | S1 | action_required (Rule 7) | "This material cannot be displayed due to copyright issues." p.10, Extract 6 (after the Christian diary stem) |

Adjacent (not S1/S2, dispositioned for completeness): `2021-hsc-italian-extension02` (A26 S3,
missing extract anchor, paper p.5) was tagged `action_required` and given the same treatment
for consistency — same Rule 7 evidence. Q1(d) parts inside rows 1–6 carry the top-level tag.
S4 grammar items in A26 (2024 `...03`/`...04` "invitato/a … di fare"; 2025 `...02` "ha
incoraggiato di scrivere") are **printed verbatim in the papers** (2024 p.14; 2025 p.10) —
retained unchanged under verbatim extraction; not repaired.

Removals: **none**. Counts before/after: 24 tops → 24 tops; S1 remaining as usable-without-
extract: 0 fixed-by-transcription (none possible), 11 S1 + 1 S3 now explicitly
`action_required` Rule 7; S2 remaining 0.

## Validation

- `audit_qbx.py` (skill copy, bundle schema) on all 6 staged bundles: **No problems** (after
  the export_schema_version staging fix logged above).
- Build: `24 questions (48 nested) | 0 assets | 0 unclassified` (command and output above).
- `python work/template-repair/verify_slug.py italian-extension` (run by me on the rebuilt .qb):
  `tops=24 zip_assets=0 stimuli=0 mcq_keys={} mcq=0`, `placeholder_hits=0`,
  `action_required_tagged=12` (the 12 Q1/Q2 ids listed there).
- Direct spot-checks of rebuilt `course.json`: part sums == parent marks for all Q1s;
  no "omitted from the official" text anywhere; "dovrà" present / "dovrò" absent;
  `action_required` present in each touched top's tags and in course tags.
- Paper-vs-bank stems/marks checked for all 24 tops against the 6 papers; MG criteria/sample
  answers checked for all Q1 parts and Q2/Q3/Q4 bands against the 6 MGs.
- Not run (per annex): frontend build/tests, `extract.py` re-run, `copy-hsc-bundles.mjs`.

## Not checked / risks

- Extract pages were judged from the PDFs' text layers (the suppression notices are printed
  text); pages were not pixel-inspected for a scanned extract image — the notice wording
  ("cannot be displayed") plus absence of any extract text in the text layer on those pages
  is the evidence. If NESA's live-at-exam copies carried the extracts, they are not in
  `exams/` and were not reconstructed.
- Q1 part solutions kept where already MG-faithful were spot-checked against MG samples,
  not re-transcribed word-for-word for every part; the 9 generic ones were replaced verbatim.
- No independent re-solving (no MCQs in this bank; keys N/A). Classification/difficulty
  left as shipped.
- Frontend build/tests not run (annex forbids); install-time behaviour of the new
  `action_required` course tag (auto-appended by the build) not exercised in the app.
