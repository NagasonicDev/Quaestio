# French Continuers template repair — 2026-12-13

Target: `frontend/public/templates/hsc/french-continuers/french-continuers.qb` (rebuilt, uncommitted)
Audit assignment: A18 (`docs/template-audit-2026-12-13.md`, `work/template-audit/findings/A18.txt` — 84 tops read: S1 48, S2 0, S3 24, clean 12)
Status: **partial** — every S1 item verified verbatim against paper/marking guide and tagged `action_required` for missing listening audio (Rule 7); no non-audio defects were found on the 48 touched questions, and no questions were removed or textually changed. Count before = after = 84.

Skills followed: `work/template-repair/french-continuers/skill/` (unzipped copy of `skills/templates/french-continuers-question-import.skill`: `SKILL.md`, `WORKFLOW.md`, `course-instructions.md`, `nodes.txt`, `import-schema.json`, `scripts/`) plus the `question-schema` skill concepts. All scratch work is under `work/template-repair/french-continuers/`.

## Pipeline path taken

- **Working set: shipped-split path.** `imports/french-continuers/hsc/*.qbx` (6 files, 14 questions each, 84 total — same ids as shipped) were reconciled against the shipped bank first. Core content (`body`/`hint`/`answer`/`solution`/`marking_criteria`/`mcq_options`/`marks`/`type_key`/`tags`/`source`/`assets`, parts recursively) is identical for 72 questions; the 12 reading parents differ only in builder-added part `type_key`/`tags`. But the bundles do **not** match shipped exactly: `node_ids`/`node_codes`/`node_names` differ on all 84 (imports carry a single topic-level code; shipped carries builder-expanded dot-point + ancestors), `difficulty` differs on 52 (imports default to 3; shipped holds curated values), `classification_confidence` differs on 37. Per the annex condition, the shipped `course.json` was therefore split into per-year bundles in `work/template-repair/french-continuers/staged/` (`questions.json` = `{course_id, course_name, questions, stimuli: [], question_stimuli: []}`; shipped zip members were `course.json` + `README.txt` only, 0 assets, so there were no asset bytes to preserve), edited there, with `export_schema_version: 1` added to each payload.
- Backup of the pre-repair `.qb`: `work/template-repair/french-continuers/backup-before.qb` (55,193 bytes).
- Rebuild: all six staged years copied to `frontend/public/templates/hsc/french-continuers/` as `2020-hsc-french-continuers.qbx` … `2025-…qbx`, then `node scripts/build-template-bundles.mjs --course=french-continuers --force` from `frontend/` (builder deleted the staged `.qbx` after merging, as designed; scratch copies remain in `staged/`). Output: `french-continuers: 6 .qbx -> 1 .qb | 84 questions (128 nested) | 0 assets | 0 unclassified | 49521 bytes`. Count 84 = shipped 84 − 0 removals, so no restore was needed.
- `copy-hsc-bundles.mjs`, unscoped builds, `extract.py` and frontend build/tests were not run (forbidden by annex; controller runs centrally).

## Source inventory (`exams/french-continuers/`, recursive)

12 PDFs and nothing else (extensions: 12 × `.pdf`, 0 audio, 0 other):

| Year | Paper | Marking guide |
|---|---|---|
| 2020 | `2020-hsc-french-continuers.pdf` (16 pp.) | `2020-hsc-french-continuers-mg.pdf` (11 pp.) |
| 2021 | `2021-hsc-french-continuers.pdf` (16 pp.) | `2021-hsc-french-continuers-mg.pdf` (11 pp.) |
| 2022 | `2022-hsc-french-continuers.pdf` (16 pp.) | `2022-hsc-french-continuers-mg.pdf` (11 pp.) |
| 2023 | `2023-hsc-french-continuers.pdf` (20 pp.) | `2023-hsc-french-continuers-mg.pdf` (12 pp.) |
| 2024 | `2024-hsc-french-continuers.pdf` (26 pp.) | `2024-hsc-french-continuers-mg.pdf` (12 pp.) |
| 2025 | `2025-hsc-french-continuers.pdf` (18 pp.) | `2025-hsc-french-continuers-mg.pdf` (11 pp.) |

- **Audio search result: negative.** No `.mp3/.wav/.m4a/.ogg/.aac/.flac` anywhere under `exams/french-continuers/`. No stimulus booklets exist.
- **No embedded images anywhere:** all 12 PDFs contain 0 embedded raster images (PyMuPDF `get_images` per page), so there are no figures/forms to crop; the three printed listening forms (`fc2021_q2` customer rewards card, `fc2022_q3` visitor feedback form, `fc2024_q1` telephone message) are text, and their fields are already in the shipped bodies (dot-leader answer blanks correctly replaced by `answer_area`).
- **No printed listening script in any paper or marking guide.** Text search across extracted PDF text: `transcript` = 0 hits in all 12 files; `script` hits are only the words "description/descriptive" or writing-task wording ("Write the script of your speech") and the 2022/2025 MG mapping tables' text-type labels ("script of an interview/speech" for Section II reading texts). Each paper's Section I instructions state the texts were played, e.g. 2020/2021/2023/2024/2025: "You will hear EIGHT texts. Each text will be read twice…", 2022: "You will hear SEVEN texts…" (Q7 has parts (a)+(b) on one text). The Section I pages of every paper print only the questions (plus the three forms above). The marking guides contain only criteria tables and sample answers for Section I — no listening texts. Rule 7 therefore applies to all 48 S1 questions: keep stem/key/answer from the guide, tag `action_required`, never fabricate a transcript.

## Per-year reconciliation (printed paper vs bank, before and after)

Printed total every year: **80 marks** = Section I 25 + Section II 40 (Part A 25 + Part B 15) + Section III 15 (Q12 5 marks + ONE of Q13(a)/(b) at 10 marks). The bank stores both Q13 alternatives as separate tops (pre-existing shipped design, ids kept stable), so bank top-marks sum to 90/year while the printed total counts the either/or pair once. 2022 numbering differs (Section I = Q1–Q7 with Q7 = 1+5 marks; reading = Q8/Q9; writing = Q10/Q11/Q12a/b).

| Year | Listening bank tops (marks) | Reading bank tops (marks, parts) | Writing bank tops (marks) | Bank tops sum | Printed total |
|---|---|---|---|---|---|
| 2020 | 8 (25) | 2 (11 = 2+4+5; 14 = 2+3+4+5) | 4 (15+5+10+10) | 90 | 80 |
| 2021 | 8 (25) | 2 (11 = 2+2+3+4; 14 = 2+3+4+5) | 4 (15+5+10+10) | 90 | 80 |
| 2022 | 8 (25; Q7 printed 6 = q7a 1 + q7b 5) | 2 (11 = 2+2+3+4; 14 = 2+3+4+5) | 4 (15+5+10+10) | 90 | 80 |
| 2023 | 8 (25) | 2 (11 = 2+4+5; 14 = 2+3+4+5) | 4 (15+5+10+10) | 90 | 80 |
| 2024 | 8 (25) | 2 (11 = 3+3+5; 14 = 2+3+3+6) | 4 (15+5+10+10) | 90 | 80 |
| 2025 | 8 (25) | 2 (10 = 3+3+4; 15 = 2+3+4+6) | 4 (15+5+10+10) | 90 | 80 |

Tops before = after = 84 (14/year: 54 `short_answer`, 24 `extended_response`, 6 `multiple_choice`); nested total 128 (84 + 44 parts) matches A18's read count. Every parent's marks equal the sum of its immediate parts (verified programmatically on the rebuilt bundle; no mismatches). Every printed per-question mark allocation for Section I matches the shipped `marks` (checked against each paper's printed headers).

## Verification of the 48 touched (S1) questions

Each Section I question was checked page-by-page against its paper and marking guide:

- **Stems:** verbatim substrings of the printed stems for 45/48 (normalised whitespace/punctuation match against extracted paper text); the 3 form questions (`fc2021_q2`, `fc2022_q3`, `fc2024_q1`) match the printed form fields, with dot leaders omitted per skill rules. No stub stems: every stem carries its full task (the listening text itself is the only missing element).
- **MCQ options (6):** all 24 options verbatim in the printed papers, printed order A–D, exactly one `is_correct`, answer letter agreeing. Keys cross-checked against the marking guides: `fc2020_q5` A (MG p. 2, "Identifies the correct answer: A"), `fc2021_q4` B (MG p. 2 sample "B"), `fc2022_q7a` D (MG p. 4 sample "D"), `fc2023_q5` B (MG p. 2 sample "B"), `fc2024_q5` B (MG p. 2 sample "B"), `fc2025_q6` B (MG p. 3 sample "B"). **Independent solving of these MCQs was not possible** — each depends on the played text, which does not exist in the repo — so keys are verified against the marking guides only, and every MCQ is `action_required` for the same audio reason.
- **Answers:** shipped `answer` blocks match the guides' sample answers (or "Answers could include" bullets, already incorporated with their qualifiers, e.g. `fc2021_q8`, `fc2024_q8`) for all 42 short-answer items. Nothing was truncated or paraphrased beyond bullet-to-prose joining already present in the shipped bank.
- **Marking criteria:** shipped criteria items match the guides' criteria bands with allocations first ("N marks: …"), descending from the printed maximum, for all 48.
- **Boilerplate on touched questions:** none found — no `See marking guidelines`, no `No sample answer…` (that text exists only on the untouched S3 writing questions), no meta-text in any touched body. No text changes were therefore needed; the only edit to each touched question is appending the `action_required` tag.
- **Duplicates:** no exact duplicate questions exist (body+answer). The two generic duplicate stems flagged deterministically — `fc2022_q4` ("Summarise the speaker's main points.", same stem as `fc2020_q4`) and `fc2025_q6` ("What is the purpose of this announcement?", same stem as `fc2022_q2`) — are A18 false positives for removal: different listening texts, answers and keys. A18's TPs `fc2021_q8`/`fc2024_q4` are both advertisement-listening items already in the S1 set; neither is an exact duplicate of any other top. Nothing removed.

## Repairs made

1. **Added `action_required` tag to all 48 S1 tops** (the complete Section I of 2020–2025). No other tags, types, difficulties, classifications, marks or content changed. The builder additionally appended `action_required` to the course tag list.
2. **No other repairs were required** — see verification above. In particular no listening transcript was attached or invented (none exists in source), and no stem/answer/key text was altered.

Removals: **none.**

## Disposition table (A18 scope: S1 48, S2 0)

Every row: **action_required (missing listening audio, Rule 7)** — evidence: `exams/french-continuers/` contains only the 12 PDFs inventoried above; the paper's Section I pages print questions only ("You will hear EIGHT/SEVEN texts… read twice"); the marking guide prints criteria + sample answer only. Stems/marks/answers/criteria verified verbatim against the cited paper/MG pages; MCQ rows additionally key-verified against the MG. "Fixed" applies to no row — the S1 defect itself is unfixable from source.

| Question id | Disposition | Paper p. | MG p. | Verification note |
|---|---|---|---|---|
| fc2020_q1 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2020_q2 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2020_q3 | action_required (audio) | 2 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2020_q4 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample (2 bullets), criteria verbatim |
| fc2020_q5 | action_required (audio) | 3 | 2 | MCQ options verbatim; key A = MG criteria |
| fc2020_q6 | action_required (audio) | 3 | 3 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2020_q7 | action_required (audio) | 5 | 3 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2020_q8 | action_required (audio) | 6 | 4 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2021_q1 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2021_q2 | action_required (audio) | 2 | 1 | Printed rewards-card form fields in body; sample answer verbatim |
| fc2021_q3 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2021_q4 | action_required (audio) | 3 | 2 | MCQ options verbatim; key B = MG sample |
| fc2021_q5 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2021_q6 | action_required (audio) | 5 | 3 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2021_q7 | action_required (audio) | 5 | 3 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2021_q8 | action_required (audio) | 6 | 4 | Stem, 5 marks; MG "Answers could include" bullets in answer; criteria verbatim |
| fc2022_q1 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2022_q2 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2022_q3 | action_required (audio) | 3 | 2 | Printed visitor-feedback form in body; MG sample + "Answer could include" in answer |
| fc2022_q4 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample (2 bullets), criteria verbatim; generic stem also = fc2020_q4, different text (kept) |
| fc2022_q5 | action_required (audio) | 4 | 3 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2022_q6 | action_required (audio) | 5 | 3 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2022_q7a | action_required (audio) | 6 | 4 | MCQ (printed Q7a, 1 of 6 marks) options verbatim; key D = MG sample |
| fc2022_q7b | action_required (audio) | 6 | 4 | Stem, 5 marks, sample answer, criteria verbatim (same played text as q7a) |
| fc2023_q1 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2023_q2 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2023_q3 | action_required (audio) | 2 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2023_q4 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2023_q5 | action_required (audio) | 3 | 2 | MCQ options verbatim; key B = MG sample |
| fc2023_q6 | action_required (audio) | 3 | 3 | Stem, 4 marks, MG sample bullets in answer; criteria verbatim |
| fc2023_q7 | action_required (audio) | 4 | 3 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2023_q8 | action_required (audio) | 4 | 4 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2024_q1 | action_required (audio) | 2 | 1 | Printed telephone-message form in body; MG sample completion in answer |
| fc2024_q2 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2024_q3 | action_required (audio) | 3 | 2 | Stem, 3 marks, MG sample (2 bullets); criteria verbatim |
| fc2024_q4 | action_required (audio) | 3 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2024_q5 | action_required (audio) | 3 | 2 | MCQ (French options) verbatim; key B = MG sample |
| fc2024_q6 | action_required (audio) | 4 | 3 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2024_q7 | action_required (audio) | 4 | 3 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2024_q8 | action_required (audio) | 5 | 4 | Stem, 5 marks; MG sample + "Answers could include" bullets in answer |
| fc2025_q1 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2025_q2 | action_required (audio) | 2 | 1 | Stem, 2 marks, sample answer, criteria verbatim |
| fc2025_q3 | action_required (audio) | 2 | 2 | Stem, 3 marks, sample answer, criteria verbatim |
| fc2025_q4 | action_required (audio) | 3 | 2 | Stem, 3 marks, MG sample bullets in answer; criteria verbatim |
| fc2025_q5 | action_required (audio) | 3 | 2 | Stem, 4 marks, sample answer, criteria verbatim |
| fc2025_q6 | action_required (audio) | 3 | 3 | MCQ options verbatim; key B = MG sample; generic stem also = fc2022_q2, different text (kept) |
| fc2025_q7 | action_required (audio) | 4 | 3 | Stem, 5 marks, sample answer, criteria verbatim |
| fc2025_q8 | action_required (audio) | 4 | 3 | Stem, 5 marks, sample answer, criteria verbatim |

S2 (0 ids in A18): none to disposition.

## Unresolved `action_required` items (exact evidence)

All 48 questions need their played listening text, which does not exist in the repo:

- `exams/french-continuers/` = 12 PDFs only (inventory above); zero audio files, zero other files.
- Every paper's Section I prints questions only under instructions such as "You will hear EIGHT texts. Each text will be read twice…" (2022: SEVEN texts, Q7 split (a)/(b)). No paper or marking guide prints the texts (0 `transcript` hits; MGs give criteria + sample answers only).
- Sample answers/criteria name the audio content (e.g. `fc2020_q7` answer quotes the advertisement's "It's fabulous, isn't it?") but are not a substitute for the texts, and no transcript was fabricated from them.
- To unblock: supply the official NESA listening recordings for 2020–2025 Section I (47 texts: eight per year except seven in 2022, whose played Q7 text serves both fc2022_q7a and fc2022_q7b) and attach/link them per question; remove `action_required` question by question. The stems/answers/keys above are otherwise complete and verified, so attachment is the only remaining step.

## Residual issues (not in S1/S2 scope; untouched, logged)

- **S3 writing questions (24 tops):** `fc2020_q11/q12/q13a/q13b` … `fc2025_q11/q12/q13a/q13b` carry solution text "No sample answer provided; assess against the above criteria." The marking guides publish criteria bands only for Section II Part B / Section III — text search confirms 0 sample answers after the Part B marker in any year's MG (all "Sample answer" occurrences belong to Section I + Section II Part A) — so there is no verbatim MG sample answer to substitute; the shipped `marking_criteria` already carry the guides' bands. Left unchanged as untouched S3 (verify_slug does not pattern-match this phrase; count in rebuilt bundle = 24).
- **Clean reading parents (12):** Q9/Q10 tops (2022: Q8/Q9) untouched except builder `review_status` normalisation (see validation). Their long French reading texts sit in parent `body` (see REVIEW below).
- **Pre-stage audit REVIEWs (untouched legacy, shipped-split bundles vs skill schema):** `audit_qbx.py --schema skill/import-schema.json` on the staged bundles reports, per year, only classification-pairing and long-body items — 2020: 25 node-id pairings + 4 other; 2021: 24 + 4; 2022: 30 + 3; 2023: 41 + 6; 2024: 29 + 2 other + 2 node-name paths; 2025: 56 + 8 other + 7 node-name paths. These are builder-remap artefacts: shipped `node_ids` are live-template ids (`french-continuers-nXX`, offset from skill-schema numbering), shipped codes include dot-points absent from the skill schema (`PRE/HSC-M3-T1-D5`, `…-M3-T2-D7`), and reading parents' bodies exceed 1200 chars (1,334–2,565). The same long-body items are the only findings (2/year, 3 in 2022) when auditing the repo `imports/` bundles, whose node fields match the skill schema but whose topic-only codes would downgrade shipped dot-point classification on rebuild. Content checks (empty body/answer, marks sums, MCQ structure, assets) produced **no** findings on either working set. Logged as REVIEW; classifications left byte-identical to shipped (builder: 0 unclassified).
- Legacy `classification_confidence: low` values on some tops were left as shipped.

## Validation results

- Pre-stage `audit_qbx.py` (skill copy, skill schema) on staged bundles: see REVIEW counts above; the one resolvable error (`export_schema_version != 1` per year) was fixed in staging. No content problems.
- Builder: `french-continuers: 6 .qbx -> 1 .qb | 84 questions (128 nested) | 0 assets | 0 unclassified | 49521 bytes`.
- `python work/template-repair/verify_slug.py french-continuers` (run by agent on the rebuilt `.qb`): `tops=84 zip_assets=0 stimuli=0 mcq_keys={'A': 1, 'B': 4, 'D': 1} mcq=6`, `placeholder_hits=0`, `action_required_tagged=48` (fc2020_q1…fc2025_q8 Section I ids).
- Post-build diff vs `backup-before.qb` (deep compare): question ids/order identical (84); the **only** differences are `tags` (+`action_required`) on the 48 S1 tops, `review_status` `imported`→`approved` on all tops/parts (builder `approve()`), `action_required` appended to course tags, and `exported_at`. After stripping `review_status` and the expected tag change, content is byte-identical to shipped (0 nontrivial diffs) — i.e. difficulty, classifications, marks, stems, answers, criteria, MCQ options/keys all preserved.
- Placeholder greps on rebuilt question data: `ACTION_REQUIRED`, `preserved in packaged`, `not retained`, `must be attached`, `Solve the printed mathematical problem`, `Printed subquestion`, `[Figure…]`, `(image in original exam)`, `See marking guidelines`, `audio not available`, `See exam paper` = **0 hits** (only tolerated hit class is the `action_required` tag value itself). `No sample answer` = 24 hits, all on untouched S3 writing tops (above).
- Marks: parts sum to parent for all 44 parts (programmatic check, no mismatches); Section I = 25/year; printed-total reconciliation in table above.
- `.qb` left uncommitted (`git status`: `M frontend/public/templates/hsc/french-continuers/french-continuers.qb`); staged frontend `.qbx` consumed by builder as designed.

## What was NOT checked

- Frontend production build/tests and `work/template-audit/extract.py` re-run — forbidden by the annex (controller runs centrally). Verification was scoped to scratch, the builder, `audit_qbx.py` and direct `course.json` inspection.
- The listening audio itself (does not exist in-repo) and its licensing; MCQ keys could therefore be verified against the marking guides only, not by independent solving.
- Page-by-page re-verification of the 12 clean reading parents and 24 S3 writing questions (out of S1/S2 scope; reading/writing stems were inventoried for marks and structure only).
- Syllabus-node semantic correctness beyond the builder remap (0 unclassified; pre-existing classifications preserved byte-for-byte).
- `check_scheme_bundle.py` cross-check (no separate marking-scheme bundle prepared; criteria/answers checked directly against the MG PDFs).
