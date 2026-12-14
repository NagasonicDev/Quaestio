# Studies of Religion I (studies-of-religion-1) — template repair log, 2026-12-13

Scope: close every S1/S2 finding for this template from the question audit
(`docs/template-audit-2026-12-13.md`, assignment **A79** in
`work/template-audit/findings/A79.txt`): **S1 = 5, S2 = 0** distinct top-level
questions of 126. The 66 S3 items (mostly boilerplate
"See marking guidelines." solutions on extended responses) are out of scope
except where the same question was touched for S1/S2 — none of the 5 S1
questions carries an S3 item, so no S3 body was rewritten.

## Sources and working set

- Skill copy used: **`skills/templates/studies-of-religion-1-question-import.skill`
  (zip), unzipped to `work/template-repair/studies-of-religion-1/skill/`** and
  followed from there (`SKILL.md`, `WORKFLOW.md`, `import-schema.json`,
  `nodes.txt`, `course-instructions.md`, `scripts/`). The installed
  `.opencode/skills` copy was not used.
- Source material: `exams/studies-of-religion-1/` — 2020–2025 paper +
  marking-guide PDFs, paper-by-paper (extracted page text plus rendered page
  images for every page carrying a touched question).
- Working-set path taken: **split the shipped `.qb`** (controller
  "otherwise" branch). Reconciliation against `imports/studies-of-religion-1/hsc/*.qbx`:
  ids and count match exactly (21/year, 126 total, same order), but content
  does **not** match shipped exactly — `difficulty`, `node_codes`, `node_ids`,
  `node_names` (and part-level inheritance/`classification_confidence`) differ
  on essentially every question, and `sor1_2021_q20` body differs; all bodies/
  answers/options/criteria otherwise agree. The shipped `.qb` was therefore
  split into per-year `.qbx` (`questions.json` =
  `{export_schema_version:1, course_id, course_name, questions}`, no asset
  members — shipped bank has 0 assets/0 stimuli) under
  `work/template-repair/studies-of-religion-1/staged/`, edited there, audited,
  copied into `frontend/public/templates/hsc/studies-of-religion-1/`, and
  rebuilt with `node scripts/build-template-bundles.mjs --course=studies-of-religion-1 --force`
  from `frontend/`. Backup of the original `.qb`:
  `work/template-repair/studies-of-religion-1/backup-original.qb`.

## Disposition of every S1/S2 question (A79)

| question_id | Audit finding | Disposition | Evidence |
|---|---|---|---|
| `sor1_2020_q10` | S1 missing source ("According to the source…", no source attached) | **fixed** | Source is printed in the paper, 2020 paper **p. 4**: Uluru Statement excerpt "We seek constitutional reforms to empower our people and take a rightful place in our own country. When we have power over our destiny our children will flourish. They will walk in two worlds and their culture will be a gift to their country." + attribution "Uluru Statement from the Heart, 2017 National Constitutional Convention". Both blocks inserted into `body` before the stem, transcribed (page image checked). Key **A** retained: MG answer key **p. 1**; independently, "take a rightful place in our own country … culture will be a gift to their country" best supports promoting national unity (A); B/C are absent from the source and D overstates "power over our destiny" as control of the reconciliation process. |
| `sor1_2021_q3` | S1 truncated stem, body was literal `"..."` placeholder; options indistinguishable | **action_required** (rule 7) | Official 2021 paper **p. 2** replaces the statement the stem refers to with a grey box, verbatim: "Due to copyright restrictions, this material cannot be displayed until permission has been obtained." (box sits between the Q3 number and the stem "For Aboriginal people, the above statement reflects the effects of"; confirmed in extracted text coordinates and page image). The `"..."` placeholder body was replaced with the printed stem verbatim; nothing fabricated; `action_required` appended to `tags`. Key **A** (dispossession) retained from MG **p. 1** but **not independently verifiable** without the statement — that is why this is action_required, not fixed. |
| `sor1_2021_q4` | S1 missing source ("this source referring" — Dreaming vs Custodianship/Kinship/Initiation indeterminable) | **action_required** (rule 7) | Official 2021 paper **p. 3**: the source above "To which of the following is this source referring?" is the same verbatim grey copyright box (top of p. 3, between Q4 number and stem; confirmed in coordinates and page image). Printed stem kept verbatim, `action_required` appended to `tags`; no source invented. Key **B** (Dreaming) retained from MG **p. 1**, not independently verifiable without the source. |
| `sor1_2022_q6` | S1 missing stimulus ("expressed in the stimulus"), marked C unverifiable | **action_required** (rule 7) | Official 2022 paper **p. 3**: the stimulus above "Which important aspect of Aboriginal spirituality is expressed in the stimulus?" is the same verbatim grey copyright box (between Q6 number and stem; confirmed in coordinates and page image). Printed stem kept verbatim, `action_required` appended to `tags`; no stimulus invented. Key **C** (Individual identity) retained from MG **p. 1**, not independently verifiable without the stimulus. |
| `sor1_2022_q8` | S1 missing Statements 1–2 (options assert their truth values), marked D unverifiable | **fixed** | Both statements are printed in the paper, 2022 paper **p. 4**, and were inserted into `body` verbatim before "Which of the following is correct?": Statement 1 "Religious traditions do not emphasise the process of Reconciliation as it draws people away from traditional worship."; Statement 2 "The Week of Prayer for Reconciliation is an initiative of faith communities in Australia committed to restoring relationships with Indigenous peoples." Key **D** retained: MG **p. 1**, and independently verified (Statement 1 false, Statement 2 true). |

S2 remaining: **0** (A79 reported none; no S2 rows to disposition).
Removals: **none** — all 5 S1 questions retained (2 fixed, 3 rule-7
action_required). Top-level count 126 → 126.

## Marks and classification

- Per-year top-level marks sum to **190** in both shipped and rebuilt banks
  (2020, 2021, 2022, 2023, 2024, 2025 each 190), which reconciles to the
  printed attempt-one structure: Section I 15 (10×1 + Q11 5) + Section II
  5 alternatives × 15 + Section III 5 alternatives × 20 = 190. Printed paper
  total is 50 marks attempted.
- Parts sum to parent marks everywhere (recursive check on rebuilt
  `course.json`: zero mismatches).
- Classification: build reported **0 unclassified**; rebuilt questions keep
  their shipped `node_codes`/`node_ids`/`node_names` (build script remaps
  them to the frontend template nodes). No question was left unclassified.

## Validation

- **Placeholder grep on the 5 touched questions (rebuilt `course.json`): 0 hits**
  for `ACTION_REQUIRED`, `preserved in packaged`, `not retained`,
  `must be attached`, `See marking guidelines`, and `...`.
  The only `action_required` occurrences are the tolerated `tags[]` values on
  `sor1_2021_q3`, `sor1_2021_q4`, `sor1_2022_q6` (build also adds the tag to
  the course tag list).
- **Pre-stage audit** (`skill/scripts/audit_qbx.py --schema <bundle import-schema.json> --all`
  on the staged bundles): 3,034 problems, **all** in three classification
  kinds — `node_names is not a resolvable node path` (1,340), unknown/other
  node code (1,283), `node_ids[i] is not the id of node_codes[i]` (411).
  A baseline audit of the unedited shipped split under the same schema gives
  the **identical 3,034 problems in the same kinds**, i.e. zero new audit
  problems introduced by this repair. These are pre-existing scheme
  mismatches affecting legacy untouched questions (and, by inheritance, the
  touched ones' unchanged classification fields): the shipped bank's
  classification was generated against the frontend course nodes in
  `frontend/src/lib/courseTemplates.ts` (incl. generated `-D` dot-point
  codes such as `HSC-M1-T2-D4`), which the skill bundle's 374-node
  `import-schema.json` does not contain — not a defect introduced here and
  logged, not silently ignored. (For contrast, the unused `imports/*.qbx`
  working copies audit clean against the skill schema, but using them would
  have replaced the shipped classification/difficulty on all 126 questions.)
- **Rebuild**: `6 .qbx -> 1 .qb | 126 questions (226 nested) | 0 assets |
  0 unclassified`. Top-level count after rebuild equals count before minus
  documented removals (126 − 0).
- **Spot-check of rebuilt `course.json`**: the 5 touched questions carry the
  new bodies/tags above; keys match the marking-guide answer keys
  (2020 Q10=A, 2021 Q3=A/Q4=B, 2022 Q6=C/Q8=D, MG p. 1 each year) and the
  single `is_correct` option in each; options are transcribed text.
  Recursive text comparison (body/hint/answer/solution/criteria/options)
  shows **no text change in any untouched question**; the only other diffs
  are pipeline artefacts of `build-template-bundles.mjs`
  (`review_status` set to approved, `parent_question_id` added on parts).

## What was NOT done / not checked

- The 66 S3 items were **not** repaired (controller scope): the bank still
  contains 125 `See marking guidelines.` solution strings on untouched
  extended-response questions, and S3 `sor1_2024_q9` (Religion 1–4 table with
  no printed row names, 2024 paper p. 4) was left byte-identical.
- MCQs other than the 5 touched questions were not independently re-solved;
  their keys were only confirmed unchanged from shipped (2020–2022 key sets
  printed during verification).
- PDFs were read page-by-page only for pages carrying touched questions
  (2020 p. 4; 2021 pp. 2–3; 2022 pp. 3–4, plus full text extraction of all
  papers/MGs for context) — not a full-bank re-transcription.
- Marking criteria for touched MCQs remain the shipped one-line
  "1 mark: identifies correct option X." (consistent with the MG answer-key
  table, which gives no further rationale for Section I MCQs).
- No frontend build/test was run (controller runs those centrally);
  `extract.py`, an unscoped build, and `copy-hsc-bundles.mjs` were not run.

## Residual risk

The 3 rule-7 questions remain unsolvable as shipped until the suppressed
statement/source/stimulus are obtained with permission — they are tagged
`action_required` so they can be found and either supplied or removed later.
`sor1_2020_q10` key A rests on the MG plus the reading noted above; the
excerpt alone makes A defensible but a marker could argue D — the MG key was
retained per repair rule 5.
