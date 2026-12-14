# Design and Technology — template repair log (2026-12-13)

Slug `design-and-technology`, shipped file
`frontend/public/templates/hsc/design-and-technology/design-and-technology.qb`
(uncommitted). Audit scope: assignment A07 in
`work/template-audit/findings/A07.txt` (87 shipped questions; S1 3, S2 3, S3 2,
S4 1) plus the controller placeholder check on the current bank.

Skills followed: `skills/templates/design-and-technology-question-import.skill`
unzipped to `work/template-repair/design-and-technology/skill/` (`SKILL.md` +
`WORKFLOW.md` are the contract; `import-schema.json` used only via
`scripts/audit_qbx.py --schema`), and `question-schema` concepts (field names
derived from the shipped data and `frontend/scripts/build-template-bundles.mjs`).

## Inventory

Source dir `exams/design-and-technology/` — 12 PDFs, paper + marking-guide
pairs only (no stimulus booklets, audio or other files):

| Year | Paper | MG |
|---|---|---|
| 2020 | `2020-hsc-design-and-technology.pdf` (12 pp.) | `2020-hsc-design-and-technology-mg.pdf` (7 pp.) |
| 2021 | `2021-hsc-design-and-technology.pdf` (16 pp.) | `2021-hsc-design-and-technology-mg.pdf` (6 pp.) |
| 2022 | `2022-hsc-design-and-technology.pdf` (12 pp.) | `2022-hsc-design-and-technology-mg.pdf` (6 pp.) |
| 2023 | `2023-hsc-design-and-technology.pdf` (12 pp.) | `2023-hsc-design-and-technology-mg.pdf` (7 pp.) |
| 2024 | `2024-hsc-design-and-technology.pdf` (12 pp.) | `2024-hsc-design-and-technology-mg.pdf` (7 pp.) |
| 2025 | `2025-hsc-design-and-technology.pdf` (12 pp.) | `2025-hsc-design-and-technology-mg.pdf` (6 pp.) |

Every year has both a paper and a marking guide, so all keys/answers below
come from the MGs and were independently solved where MCQ.

Feeding bundles `imports/design-and-technology/hsc/*.qbx` (6 files) hold the
same 87 question ids (13/14/15/15/15/15) and identical student-facing content
(body, options, answers, criteria, marks, tags) to the shipped bank. They
differ only in classification metadata: the shipped bank carries the builder's
ancestor-expanded `node_ids/node_codes/node_names`, different `difficulty`
values on some questions, and normalised part ids. Per the annex working-set
rule (reconciled imports only if content matches shipped exactly), the
working set is therefore a split of the shipped bank:

- Pipeline path: shipped `course.json` split by `source.year` into per-year
  `.qbx` in `work/template-repair/design-and-technology/bundles/`
  (`2020.qbx` … `2025.qbx`, `questions.json` =
  `{export_schema_version, course_id, course_name, questions, stimuli: [],
  question_stimuli: []}`); original `.qb` backed up at
  `work/template-repair/design-and-technology/backup/design-and-technology.qb.orig`.
  Edits applied by `work/template-repair/design-and-technology/apply_edits.py`
  (unzip `questions.json`, edit, rezip preserving other members; new assets
  added as `assets/<id>.png`, declared in the owning question's `assets[]`
  with bare-id `asset_path` in the image block). Pre-stage audit, then the six
  bundles staged into `frontend/public/templates/hsc/design-and-technology/`
  as `2020.qbx` … `2025.qbx` and rebuilt with
  `node scripts/build-template-bundles.mjs --course=design-and-technology --force`
  from `frontend/` (builder consumes/deletes the staged `.qbx` files; scratch
  copies remain under `work/template-repair/design-and-technology/bundles/`).

## Controller placeholder check (before repair)

`python work/template-repair/verify_slug.py design-and-technology` on the
shipped bank: `tops=87 zip_assets=0 stimuli=0 mcq_keys={'D':17,'A':13,'C':16,'B':14} mcq=60`,
`placeholder_hits=0`, `action_required_tagged=6`
(`dt202109, dt202114, dt202203, dt202213, dt202215, dt202509`). No placeholder
text hits. The six tags are dispositioned below: four removed once assets were
attached (`dt202109`, `dt202509`, `dt202213`, `dt202215`), two removed as
spurious (`dt202114`, `dt202203` — data already inline/named), and three new
tags added on genuinely ambiguous printed MCQs (`dt202008`, `dt202106`,
`dt202302`; skill §7).

## Marks reconciliation

Printed headers extracted from each paper (`Question N (M marks)`), Section I
= 10 × 1 mark every year. Shipped/rebuilt per-year totals are 40 marks each
year, matching the printed structure; the only multipart questions are
2020 Q11 (2+3+4=9) and 2021 Q11 (2+3=5), parts summing to their parents.
Changed questions keep their printed marks (dt202415 = 15, dt202213 = 4,
dt202215 = 15, MCQs = 1).

| Year | Printed written headers | Tops | Marks | Assets added |
|---|---|---|---|---|
| 2020 | Q11 9, Q12 6, Q13 15 | 13 | 40 | 0 |
| 2021 | Q11 5, Q12 4, Q13 6, Q14 15 | 14 | 40 | 1 |
| 2022 | Q11 2, Q12 3, Q13 4, Q14 6, Q15 15 | 15 | 40 | 2 |
| 2023 | Q11 2, Q12 3, Q13 4, Q14 6, Q15 15 | 15 | 40 | 0 |
| 2024 | Q11 2, Q12 3, Q13 4, Q14 6, Q15 15 | 15 | 40 | 0 |
| 2025 | Q11 2, Q12 3, Q13 4, Q14 6, Q15 15 | 15 | 40 | 1 |

## Disposition table — every S1/S2 id in A07

| id | Sev | Disposition | Evidence / change |
|---|---|---|---|
| `dt202109` | S1 | fixed | 2021 paper PDF p.4, Q9 bar graph cropped to `assets/dt202109-graph.png` (alt transcribes all four criteria ratings for W/X/Y/Z), inserted in body between the stem sentences; `action_required` removed; solution added (Y: long-term high + obsolescence low). Key C confirmed against 2021 MG p.1 and independent solve. |
| `dt202509` | S1 | fixed | 2025 paper PDF p.4, Q9 bar graph + KEY box cropped to `assets/dt202509-graph.png` (alt transcribes every bar: cost/price/environment/function/aesthetics for W/X/Y/Z); `action_required` removed; solution added (Z: price 2, env cost 2, function 5, aesthetics 5). Key D confirmed against 2025 MG p.1 and independent solve. |
| `dt202415` | S1 | fixed | 2024 paper pp.8–9, Q15. Printed task sentence ("Assess the role that designers play… Refer to ONE new discovery…", p.9) moved from ANSWER into body after the (verified-complete) discoveries table; ANSWER replaced with the MG 2024 Q15 "Answers could include" toothpaste paragraph (MG pp.5–6). Marks 15, criteria unchanged. |
| `dt202008` | S2 | fixed to MG key + flagged `action_required` | 2020 paper p.3, Q8 verbatim. MG key B retained — independently the only research-specific benefit (capture/store/use real-time data); solution added explaining why B is the keyed capability over general access factors A/C/D. Residual ambiguity in the printed item (A/C/D also contributed in reality) flagged per skill §7; builder requires exactly one correct option. |
| `dt202106` | S2 | fixed to MG key + flagged `action_required` | 2021 paper p.3, Q6 verbatim. MG key C retained (quality product aligned with society's needs = appropriate design solution); solution added. Residual ambiguity (B, considering resource loss, is also arguable) flagged per skill §7. |
| `dt202302` | S2 | fixed — rekeyed B→C + flagged `action_required` | 2023 paper p.2, Q2 verbatim. Shipped key B (Availability) contradicts the 2023 MG p.1 key **C (Sustainability)**; rekeyed (option flags, answer letter, criteria). Solution added: "regrown" is the determining sustainability cue; "inexpensive" is a secondary availability cue, so the printed double cue is flagged per skill §7 with the MG key retained as defensible. |

## S3/S4 and controller-tag dispositions (touched questions only)

| id | Sev | Disposition |
|---|---|---|
| `dt202213` | S3 | fixed — 2022 paper p.7, Q13 bottle drawing cropped to `assets/dt202213-bottles.png` (clear single-use "WATER" bottle vs dark reusable sports bottle, named in alt); meta-text body replaced with the printed stem; `action_required` removed. Answer/criteria were already the MG sample (2022 MG p.3). |
| `dt202215` | S3 | fixed — 2022 paper p.9, Q15 four labelled panels cropped to `assets/dt202215-energy.png` (Wind/Solar/Nuclear/Hydrogen named in alt and body); `action_required` removed. |
| `dt202305` | S4 | fixed — option C "To access the impact…" → "To assess the impact…" (2023 paper p.3 prints "access"; corrected per audit, distractor sense unchanged, key D untouched). |
| `dt202114` | (A07 FP) | tag removed — 2021 paper p.10, Q14 photos are captioned in the body (delivery drone, driverless truck); body rewritten without the dangling "images below" reference so the two systems are named inline. No asset added (decorative photos; task is answerable from the named systems, per A07 false-positive note). |
| `dt202203` | (controller tag) | tag removed + table block — 2022 paper p.2, Q3 2×2 market-demand/manufacturing-cost table transcribed as a `table` block (W high/low, X high/high, Y low/low, Z low/high) replacing the parenthetical inline description; key A confirmed (2022 MG p.1). |

A07 false positives `dt202111` (sketch is candidate output) and `dt202503`
("Gantt chart" is an option label) were verified against the sources and left
untouched. No questions were removed (no exact duplicates exist in the bank;
duplicate-body check on the rebuilt bank: none). All 87 ids stable.

## Validation

- Pre-stage audit `python work/template-repair/design-and-technology/skill/scripts/audit_qbx.py work/template-repair/design-and-technology/bundles --schema work/template-repair/design-and-technology/skill/import-schema.json --all`:
  baseline (unmodified split of shipped) 1,541 problems → after edits 1,535.
  The 6-problem delta is `export_schema_version` (set to 1, matching the
  original imports bundles). All 1,535 remaining problems are the pre-existing
  node-drift class in three kinds (725 unknown node code, 725 unresolvable
  node path, 85 id/code pairing) caused by the skill schema snapshot's
  renumbered node tree vs the live template tree — present verbatim in the
  untouched baseline and logged here as untouched legacy; classifications were
  deliberately not churned. Non-node problems after edits: **0**. The bundle
  builder remapped by code against the live tree and reported
  `0 unclassified`.
- Build: `design-and-technology: 6 .qbx -> 1 .qb | 87 questions (92 nested) | 4 assets | 0 unclassified`. After-count 87 = 87 shipped − 0 removals.
- `python work/template-repair/verify_slug.py design-and-technology` on the rebuilt bank:
  `tops=87 zip_assets=5 stimuli=0 mcq_keys={'D':17,'A':13,'C':17,'B':13} mcq=60`
  (`zip_assets=5` counts the `assets/` directory entry plus the 4 asset files),
  `placeholder_hits=0`, `action_required_tagged=3 ['dt202008','dt202106','dt202302']`.
- Spot-checked rebuilt `course.json` directly: all 4 crops present under
  `assets/` and referenced by bare-id `asset_path` with fine alt text; touched
  MCQ keys match MG p.1 keys (B/C/C-rekeyed/D/A); `dt202415` task now in body
  with a real MG answer; `dt202203` table present as a `table` block; options
  are text throughout; 87 ids identical to shipped.

## Unresolved / flagged

- `dt202008`, `dt202106`, `dt202302` ship with their MG keys, a justifying
  solution, and `action_required` (skill §7: genuinely arguable printed
  items). The ambiguity is in the printed papers themselves, not the import;
  resolving it would require rewriting printed stems/options, which verbatim
  extraction forbids. These are the only remaining S2s (all flagged, none
  silently rekeyed except `dt202302` to the MG key).
- Alt-text values for the 2021 graph are ordinal readings of bar heights
  (the printed chart has no numeric scale); the 2025 graph values are exact
  0–5 readings.

## Not checked

- No re-run of the deterministic audit extractor or a human re-read of the
  76 untouched questions (prohibited by the annex); untouched questions were
  verified only for marks sums, duplicate bodies, placeholder patterns and
  id stability.
- No frontend production build/tests (prohibited by the annex); the scoped
  bundle-builder run above is the only build performed.
- Crops were visually inspected at 300 dpi; embedded-image extraction was not
  used (page-region crops, since the 2021/2025 graphs are vector drawings and
  the 2022 bottle artwork is many small fragments).
