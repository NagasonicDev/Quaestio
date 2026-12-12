# Italian Continuers template review

- **Template:** `italian-continuers`
- **Bundle:** `frontend/public/templates/hsc/italian-continuers/italian-continuers.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the specified shipped bundle was inspected and edited. No application code, other template bundle, source material, commit, or push was changed.

## Result summary

The bundle contained **82** top-level questions before review. **37** usable questions remain. **No question content was repaired** because no checked-in Italian Continuers source paper or import artifact was available from which to reconstruct missing prompts, answers, or marking guidance. **45 questions were removed** conservatively because retaining them would expose a learner to an unusable record: either the stem/part was a descriptor that explicitly referred to the missing exam paper, or the only answer was `See marking guidelines.` with no answer or solution content.

The retained records have non-empty stems, usable answer/solution content, marking criteria, consistent recursive marks, valid classifications and tags, and no detected source placeholders. The ZIP was repacked by changing only `course.json`; the single non-course member (`README.txt`) is byte-identical to the repository HEAD copy.

## Checks performed

1. Inspected the ZIP member list and decoded `course.json`; verified the bundle remained a valid ZIP (`ZipFile.testzip()` returned `None`).
2. Recursively audited every retained top-level question and part for readable stems, command/question wording, empty leaves, answer/solution availability, marking criteria, and marks equal to the sum of child parts.
3. Checked for exam-paper/source placeholders, including `see ... exam paper`, `refer to ... paper`, `options and diagrams appear in the exam paper`, and answer-only `See marking guidelines.` text.
4. Checked all MCQs for complete options, exactly one `is_correct` option, and answer-letter consistency. The retained bundle contains two MCQs; both pass.
5. Checked question ID uniqueness and recursively checked node-code/node-ID pairings, valid course tags, and non-empty classifications. All pass.
6. Ran `scripts.review_template_questions.py` logic scoped to this bundle in check mode after the edit; it reported no further proposed changes (`counts: {}`, `removed: []`). The repository script was not run over the wider template tree, respecting the requested scope.
7. Compared SHA-256 hashes of every non-`course.json` ZIP member with the original bundle from `HEAD`; all non-course members are unchanged.
8. Reviewed the repository’s `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py` conventions. `audit_qbx.py` is for `.qbx` bundles with `questions.json` and an import schema, so it is not directly applicable to this shipped `.qb` bundle; the equivalent recursive checks were run against its `course.json` schema.

## Changes by question ID

### Repairs

No question-level content repairs were made. This is intentional: the available bundle did not contain enough evidence to safely invent or reconstruct missing listening prompts, answers, MCQ options, or marking guidance. No source text was overwritten.

### Removals: answer unavailable

These questions had a clear-looking prompt but their only answer content was `See marking guidelines.`; no actual answer or solution was present, and no source artifact was available to recover one:

- `ic2021_q1`
- `ic2021_q2`
- `ic2021_q3`
- `ic2021_q4`
- `ic2021_q5`
- `ic2022_q8`
- `ic2025_q9`
- `ic2025_q10`

### Removals: missing exam-paper stem or part

These records contained a question or recursive part whose usable prompt was replaced by a descriptor such as `(see YYYY HSC paper)` or `... question (see YYYY HSC paper)`. The relevant source paper was not present in the repository, so reconstruction was not defensible:

- `ic2021_q6`, `ic2021_q7`, `ic2021_q8`
- `ic2022_q1`, `ic2022_q2`, `ic2022_q3`, `ic2022_q4`, `ic2022_q5`, `ic2022_q6`, `ic2022_q7`, `ic2022_q9`
- `ic2023_q1`, `ic2023_q2`, `ic2023_q3`, `ic2023_q4`, `ic2023_q5`, `ic2023_q6`, `ic2023_q7`, `ic2023_q8`, `ic2023_q9`
- `ic2024_q1`, `ic2024_q2`, `ic2024_q3`, `ic2024_q4`, `ic2024_q5`, `ic2024_q6`, `ic2024_q7`, `ic2024_q8`, `ic2024_q9`, `ic2024_q10`
- `ic2025_q1`, `ic2025_q2`, `ic2025_q3`, `ic2025_q4`, `ic2025_q5`, `ic2025_q7`, `ic2025_q8`

For multipart records, the whole top-level question was removed rather than leaving a parent with unusable or incomplete parts.

## Before/after counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 82 | 37 |
| Removed questions | — | 45 |
| Repaired questions | — | 0 |
| Retained recursive question/part objects | 134 | validated with no errors |
| MCQs with exactly one correct option | checked | 2 / 2 pass |
| Duplicate question IDs | none reported after edit | 0 |
| Placeholder findings in retained content | present before | 0 |
| Classification/tag findings | 0 in retained records | 0 |

## Validation results

- ZIP integrity: **PASS** (`testzip() == None`).
- JSON decoding/schema-compatible structure: **PASS**.
- Recursive stem/answer/solution/criteria/marks audit: **PASS**, 0 errors.
- MCQ option/correct-answer audit: **PASS**, 2 MCQs, exactly one correct answer each.
- Classification and tag audit: **PASS**, 0 errors across 74 course nodes and retained question/part objects.
- Scoped `review_template_questions.py` check: **PASS**, no further changes proposed.
- Non-`course.json` ZIP byte preservation: **PASS**, 1/1 member unchanged.

## Remaining blockers

1. The removed listening and reading records cannot be restored from the current repository because the corresponding official Italian Continuers papers and marking guidelines are absent. Re-adding them requires a trustworthy source extraction; no content was fabricated.
2. No question IDs containing `202018` were present in this bundle, so there was no such record to repair or remove.

The shipped bundle is left in a learner-safe state: retained questions are usable and the unrecoverable source-dependent records are absent rather than presented as incomplete exercises.
