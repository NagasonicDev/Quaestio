# French Extension — template repair log (2026-12-13)

## Scope and sources

- Template slug: `french-extension` (`frontend/public/templates/hsc/french-extension/french-extension.qb`)
- Audit: `work/template-audit/findings/A19.txt` — S1=0, S2=0, S3=24 (every parent),
  S4 overlaps noted separately. S3 placeholder-solution sweep was in scope by
  controller exception; no S1/S2 were present or discovered.
- Skill: `skills/templates/french-extension-question-import.skill`, unzipped to
  `work/template-repair/french-extension/skill/` and followed from that copy
  (`SKILL.md`, `WORKFLOW.md`, `import-schema.json`). `question-schema` concepts
  applied (content slots, part contracts, assets/stimuli, import fields).
- Sources inventoried in `exams/french-extension/` (12 PDFs, nothing else —
  no audio files, no separate stimulus booklets):

  | Year | Paper | Marking guide |
  |---|---|---|
  | 2020 | `2020-hsc-french-extension.pdf` (8 pp.) | `2020-hsc-french-extension-mg.pdf` (6 pp.) |
  | 2021 | `2021-hsc-french-extension.pdf` (8 pp.) | `2021-hsc-french-extension-mg.pdf` (6 pp.) |
  | 2022 | `2022-hsc-french-extension.pdf` (8 pp.) | `2022-hsc-french-extension-mg.pdf` (6 pp.) |
  | 2023 | `2023-hsc-french-extension.pdf` (16 pp.) | `2023-hsc-french-extension-mg.pdf` (7 pp.) |
  | 2024 | `2024-hsc-french-extension.pdf` (16 pp.) | `2024-hsc-french-extension-mg.pdf` (6 pp.) |
  | 2025 | `2025-hsc-french-extension.pdf` (16 pp.) | `2025-hsc-french-extension-mg.pdf` (6 pp.) |

  2023–2025 papers include the answer booklet pages; the question text,
  extracts and Section II prompts are the same printed pages as 2020–2022.

## Working set (imports reconciled vs shipped)

`imports/french-extension/hsc/*.qbx` reconcile to the same 24 question ids as
shipped, but the content does **not** match shipped exactly: shipped questions
carry difficulty 5/6 (imports: 4), expanded node classifications from the
template build (shipped: multiple dot-point codes/names; imports: a single
`HSC-M1`), renamed part fields, and minor body differences (e.g. the imports
retain a copyright credit line in 2022-q2 that shipped dropped).

Per the annex rule for non-matching imports, the working set is therefore the
shipped bank split into per-year bundles in scratch:

- `work/template-repair/french-extension/working/<year>-hsc-french-extension.qbx`
  (2020–2025, 4 questions each), built from
  `frontend/public/templates/hsc/french-extension/french-extension.qb`
  `course.json` as `questions.json = {export_schema_version: 1,
  course_id: "course_french_extension", course_name: "French Extension",
  questions: [...]}`. The shipped `.qb` contains no assets and no stimuli, so
  the byte-identical assets set is empty in every bundle.

Edits were made by Python unzip/edit/rezip of `questions.json` only, preserving
every other member (none besides `questions.json` in the split bundles). No
asset was added, removed or renamed; no question id changed; no question was
removed (final ids identical to shipped 24).

A pre-edit backup of the shipped `.qb` is at
`work/template-repair/french-extension/backup/french-extension.qb.bak`
(SHA-256 `592094910b8383f66619fa38b029c240577bcc39b42f48e18622fab9651f4f15`).

## Marks reconciliation (printed totals)

Every year prints: Section I 25 marks (Part A Question 1 = 15, Part B
Question 2 = 10) and Section II 15 marks, attempting **either** Question 3
**or** Question 4. Printed attempted total = **40 marks/year**. The bank
contains both Section II alternatives (15 each), so the bank sum is
55 marks/year (330 over 6 years) — this is correct and unchanged.

| Year | Q1 parts | Q1 | Q2 | Q3 | Q4 | Bank sum | Attempted |
|---|---|---|---|---|---|---|---|
| 2020 | 3+3+4+5 | 15 | 10 | 15 | 15 | 55 | 40 |
| 2021 | 2+3+4+6 | 15 | 10 | 15 | 15 | 55 | 40 |
| 2022 | 2+3+4+6 | 15 | 10 | 15 | 15 | 55 | 40 |
| 2023 | 3+3+4+5 | 15 | 10 | 15 | 15 | 55 | 40 |
| 2024 | 2+3+4+6 | 15 | 10 | 15 | 15 | 55 | 40 |
| 2025 | 2+3+4+6 | 15 | 10 | 15 | 15 | 55 | 40 |

Part allocations match the MG mapping grids (last MG page each year) and the
printed papers. Part sums were re-verified programmatically after the rebuild
(all Q1 parents equal the sum of immediate parts). There are no MCQs in this
bank (written paper only), so no MCQ keys exist to verify.

## What was wrong

Every top-level question carried a placeholder solution (42 blocks in total):

- Q1 parts (24): `Model response per the HSC marking guidelines for this part.`
  with generic criteria such as "demonstrates a sound understanding of the part".
- Q2 (6): `Model conversation/letter per the HSC marking guidelines.`
- Q3/Q4 (12): `Model response per the HSC marking guidelines.`
- Q1 parents (6): criteria was only `15 marks: total for parts (a)-(d)`.
- Q2–Q4 criteria were compressed paraphrases of the MG bands, not the bands.

## Fixes applied (A19 S3 sweep, per top-level id)

For Q1 (a)–(d), `solution` now holds the MG sample answer transcribed for that
part (including "Answers could include" material where the MG gives it), and
`marking_criteria` holds the MG criteria for that part with the allocation
first. Q1 parent criteria now lists one allocated line per part.

For Q2/Q3/Q4 the MGs publish band criteria only (no sample answer), so
`marking_criteria` now transcribes those bands verbatim (allocation first,
bullets combined with semicolons), and `solution` is a specific indicative
outline built from the printed prompt, its extract and the MG mapping-grid
topic — not a generic placeholder and not presented as an MG sample (none
exists). 2024-q1(d) is the one Q1 part where the MG gives "Answers could
include" bullets with no prose sample; those bullets are the solution.

| Question id | Disposition | Source (MG page = PDF page of `-mg.pdf`) |
|---|---|---|
| french-extension-2020-q1 | Fixed: part solutions + criteria (a) MG p.1, (b) p.2, (c) p.2 incl. eldest-sibling material, (d) p.3 incl. other-scene material. Parent criteria per part. | 2020 MG pp.1–3 |
| french-extension-2020-q2 | Fixed: MG Part B bands (p.4) transcribed; indicative Magalie→Yvonne conversation outline from the printed extract/prompt. | 2020 MG p.4; paper Q2 |
| french-extension-2020-q3 | Fixed: MG Section II bands (p.5); indicative article outline (social differences). Body diacritics restored from paper p.8. | 2020 MG p.5; paper p.8 |
| french-extension-2020-q4 | Fixed: MG Section II bands (p.5); indicative article outline (media-shaped identity, printed wording "formés" kept). Diacritics restored from paper p.8. | 2020 MG p.5; paper p.8 |
| french-extension-2021-q1 | Fixed: part solutions + criteria (a) MG p.1, (b) p.1, (c) p.2, (d) pp.2–3 incl. "Answers could include" bullets. Part quote diacritics restored (préviens, allitération). | 2021 MG pp.1–3 |
| french-extension-2021-q2 | Fixed: MG Part B bands (p.4); indicative Philippe→Magali outline (motivation for employing Driss). | 2021 MG p.4 |
| french-extension-2021-q3 | Fixed: MG Section II bands (p.5); indicative speech outline (positive temperament). Diacritics restored from paper p.7. | 2021 MG p.5; paper p.7 |
| french-extension-2021-q4 | Fixed: MG Section II bands (p.5); indicative speech outline (accepting behaviour/peace). Diacritics restored from paper p.7. | 2021 MG p.5; paper p.7 |
| french-extension-2022-q1 | Fixed: part solutions + criteria (a) MG p.1 (cafe circumstances now in solution), (b) p.1, (c) p.2, (d) p.3. Part quote diacritics restored (être, qu'on pissait). | 2022 MG pp.1–3 |
| french-extension-2022-q2 | Fixed: MG Part B bands (p.4); indicative Driss→Philippe letter outline. | 2022 MG p.4 |
| french-extension-2022-q3 | Fixed: MG Section II bands (p.5); indicative article outline (heroes). Diacritics restored from paper p.8. | 2022 MG p.5; paper p.8 |
| french-extension-2022-q4 | Fixed: MG Section II bands (p.5); indicative article outline (embracing the new). Diacritics restored from paper p.8. | 2022 MG p.5; paper p.8 |
| french-extension-2023-q1 | Fixed: part solutions + criteria (a) MG p.1, (b) p.2 incl. further answers, (c) p.3, (d) p.4 bullets. Part a/c diacritics restored (arrête, Éléonore). | 2023 MG pp.1–4 |
| french-extension-2023-q2 | Fixed: body rebuilt in printed order from paper p.10 (visual check: extract lines re-paired with speakers — Driss/Philippe turns, "Pourquoi ?", stray "i" removed; prompt after extract as printed; credit footer dropped). MG Part B bands (p.5); indicative restaurant-retelling outline. | 2023 paper p.10; MG p.5 |
| french-extension-2023-q3 | Fixed: MG Section II bands (p.6); indicative speech outline (resilience learnt at school). Diacritics restored from paper p.14. | 2023 MG p.6; paper p.14 |
| french-extension-2023-q4 | Fixed: MG Section II bands (p.6); indicative speech outline (digital identity). Diacritics restored from paper p.14. | 2023 MG p.6; paper p.14 |
| french-extension-2024-q1 | Fixed: part solutions + criteria (a) MG p.1, (b) p.1, (c) p.2, (d) p.3 "Answers could include" bullets (no prose sample in MG). Part a diacritics restored (à frapper). | 2024 MG pp.1–3 |
| french-extension-2024-q2 | Fixed: body credit footer dropped (footer only; extract/prompt as printed, paper p.10). MG Part B bands (p.4); indicative Philippe→Yvonne outline covering the gaffe and the subsequent revelation (not in the printed extract — prescribed-film knowledge the paper expects; no stimulus fabricated). | 2024 paper p.10; MG p.4 |
| french-extension-2024-q3 | Fixed: MG Section II bands (p.5); indicative essay outline (family shapes identity). Diacritics restored from paper p.14. | 2024 MG p.5; paper p.14 |
| french-extension-2024-q4 | Fixed: MG Section II bands (p.5); indicative essay outline (self-acceptance). Diacritics restored from paper p.14. | 2024 MG p.5; paper p.14 |
| french-extension-2025-q1 | Fixed: part solutions + criteria (a) MG p.1, (b) p.1, (c) p.2, (d) p.3. Part a/c diacritics restored (Céline, Célébrons). Body line "Céline (céli) bataire (bataire)" verified as printed wordplay on paper pp.2–3 and left verbatim. | 2025 MG pp.1–3; paper pp.2–3 |
| french-extension-2025-q2 | Fixed + action_required: song lyrics are copyright-withheld in the paper itself (p.10: referral line, lyrics URL, and "Due to copyright restrictions, this material cannot be displayed." — quoted verbatim in the body as printed). Tagged `action_required`; lyrics not fabricated. MG Part B bands (p.4); indicative journalist-article outline that does not quote the withheld lyrics. | 2025 paper p.10; MG p.4 |
| french-extension-2025-q3 | Fixed: MG Section II bands (p.5); indicative speech outline (technology changes). Diacritics restored from paper p.14. | 2025 MG p.5; paper p.14 |
| french-extension-2025-q4 | Fixed: MG Section II bands (p.5); indicative speech outline (cultural diversity). Diacritics restored from paper p.14. | 2025 MG p.5; paper p.14 |

Additional A19 items dispositioned:

- `2020-q1-d` "missing other scene": not a stem defect — the shipped stem
  already requires Scene B **and ONE other scene**, and the MG sample (p.3)
  supplies later-scene material. Fixed via the new solution; stem unchanged.
- `2022-q1-a` "missing cafe context": the printed extract starts mid-scene by
  design (prescribed film knowledge); the MG p.1 sample answer now supplies
  the circumstances in the solution. No stimulus added/fabricated.
- `2023-q2`, `2024-q2`, `2025-q2`: see table above.
- S4 "incomplete parent stem" (2023/2024/2025-q1): parent body is the shared
  extract and each part carries its own task (standard multipart structure in
  the skill); verified every part body states its actual task. No change.
- S4 garbled French / stripped diacritics: restored in all 12 Q3/Q4 bodies
  (verbatim from papers) and in the Q1 part quotes listed in the table.
  Extract bodies were already correctly accented.
- S4 garbled text `2025-q1`: printed wordplay verified on paper pp.2–3 (above).
- S4 garbled text `2024-q2` ("Oliver Nakoche"): the paper's credit footer
  itself prints that spelling (paper p.10); the footer was dropped from the
  body per the skill's no-copyright-footer rule rather than "corrected".

No exact duplicate questions exist in the bank (24 unique ids, 24 unique
bodies); nothing was removed. Question ids are unchanged from shipped.

## Pipeline and validation

1. Baseline audits before edits (`skill/scripts/audit_qbx.py --schema
   skill/import-schema.json --all`): imports and the split working set each
   reported only the same 6 legacy problems — Q1 parent bodies over 1200
   characters (extracts belong in the parent body for a single question; the
   audit suggests a stimulus). Logged as REVIEW on untouched legacy; the
   bodies were not restructured.
2. After edits, the same audit on the working set reports exactly the same
   6 legacy problems and no new error (24 tops, 24 parts, 0 assets).
3. Placeholder scan of the edited bundles: 0 hits for the verify patterns and
   for the removed `Model response/conversation per ...` texts and generic
   "of the part" criteria.
4. Staging (all 6 years, 4-digit filenames) into
   `frontend/public/templates/hsc/french-extension/`, then from `frontend/`:
   `node scripts/build-template-bundles.mjs --course=french-extension --force`
   → `6 .qbx -> 1 .qb | 24 questions (48 nested) | 0 assets | 0 unclassified`.
   Staged `.qbx` files were consumed by the build as expected; count == 24,
   so no restore was needed.
5. `python work/template-repair/verify_slug.py french-extension` on the
   rebuilt `.qb`: `tops=24 zip_assets=0 stimuli=0 mcq=0`,
   `placeholder_hits=0`, `action_required_tagged=1 [french-extension-2025-q2]`.
6. Direct spot-check of the rebuilt `course.json`: Q1 part solutions/criteria
   present per MG, 2023-q2 body re-paired, 2025-q2 tag present (and
   `action_required` propagated to course tags by the build), marks/part sums
   verified, ids stable vs shipped, no leaf left without a solution, no
   multipart parent carrying a solution.

Not run (per annex prohibitions): `copy-hsc-bundles.mjs`, the unscoped
template build, `work/template-audit/extract.py`, and the frontend
build/tests. MG pages were read in full via extracted text; papers were
checked by page text plus a rendered-page visual check of 2023-q2 (paper
p.10). Q1 extract pages were verified against the shipped bodies by text, not
re-rendered page images.

## Remaining unresolved items

- `french-extension-2025-q2` remains `action_required`: the Diam's lyrics are
  copyright-withheld in the official paper (p.10 notice quoted in the body).
  The question, its MG criteria and an indicative outline are shipped; the
  lyrics themselves must not be fabricated or reproduced here.
- The 6 Q1 body-length audit REVIEW items above (legacy structure, unchanged).
