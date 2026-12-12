# Enterprise Computing Template Review

- **Bundle:** `frontend/public/templates/hsc/enterprise-computing/enterprise-computing.qb`
- **Review date:** 2026-12-12
- **Scope:** This review inspected and edited only the specified enterprise-computing bundle. No other template bundle, application code, source material, or ZIP member other than `course.json` was changed.

## Summary

The bundle contained 12 top-level questions before review, all from HSC 2025. Nine questions were retained and three unusable source-dependent questions were removed. No safe prose or answer repairs were needed for the retained questions. The final bundle contains 9 top-level questions and 15 recursive question/part nodes.

The removed records could not be made student-usable from the material available in the bundle or checked-in enterprise-computing source paths. Keeping them would expose learners to missing source content, a merged/contradictory prompt, or an unavailable visual stimulus. No question around ID `202018` was present; the bundle IDs are `ec202501` through `ec202512` with the three listed removals.

## Checks performed

1. Read the repository conventions in `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py`.
2. Inspected the target ZIP listing. It contains exactly `course.json` and `README.txt`; no asset files or stimuli are present.
3. Inspected every top-level question and recursively every part for readable stems, command wording, page furniture/OCR artifacts, duplicated headers, answer and solution content, marking criteria, marks, classification metadata, source placeholders, and MCQ structure.
4. Checked enterprise-computing-specific `imports/`, `exams/`, `docs/`, and `temp/` paths for recoverable source material. No matching source/import artifact was found.
5. Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
6. Ran the repository review function against only the target bundle in read-only mode after editing; result: `counts: {}`, `removed: []`.
7. Ran an independent recursive audit after editing covering unique IDs, non-empty leaf stems, answer/solution presence, part-mark sums, criterion mark allocations, classification-array alignment and node-ID validity, quality-rule text defects, placeholders, and MCQ correctness. Result: 15 recursive nodes, 9 unique IDs, 0 problems.
8. Ran `unzip -t frontend/public/templates/hsc/enterprise-computing/enterprise-computing.qb`; result: both members passed and `No errors detected in compressed data`.
9. Confirmed final ZIP members remain `course.json` and `README.txt`; `README.txt` remains present and unchanged. No application build/test was run because application code was explicitly out of scope.

## Changes by question ID

No retained question required content repair. The following question records were removed conservatively:

| Question ID | Reason | Evidence |
|---|---|---|
| `ec202502` | Removed as unusable/incomplete source content | The top-level body is only `. Data science - relational database and SQL (HSC 2025).`; part (a) says to complete dropdowns while referring to the HSC online exam; part (b) merges an unrelated spreadsheet scenario with a SQL extraction task. The supplied solution and criteria address only the SQL fragment, so the intended question and answer cannot be reconstructed defensibly. |
| `ec202510` | Removed because required visual source is unavailable | The record is explicitly based on an employee-performance dashboard image shown in the online exam. Part (b) asks about “the visualisations used in the data dashboard provided”, but no dashboard image or equivalent stimulus exists in the bundle, and the solution introduces visualisation details not present in the question text. |
| `ec202512` | Removed because required stimulus is unavailable | The question instructs the student to view a slideshow and support the response with examples from that stimulus. No slideshow or stimulus is present in the bundle, so examples cannot be answered or assessed reliably without inventing source content. |

The retained question IDs are: `ec202501`, `ec202503`, `ec202504`, `ec202505`, `ec202506`, `ec202507`, `ec202508`, `ec202509`, and `ec202511`.

## Final quality findings

- All retained leaves have non-empty readable stems and usable answer or solution content.
- Multipart retained questions have parent marks equal to the sum of child-part marks.
- All retained marking criteria contain explicit mark allocations consistent with the question/part marks.
- No retained text triggered the repository rules for printed question headers, page furniture, page markers, dot leaders, or exam-paper placeholders.
- No MCQ records remain in this bundle; therefore the exactly-one-correct-option check is vacuous for the final set. The pre-review bundle also contained no MCQs.
- All retained question and part classification arrays are populated, aligned, and reference valid course node IDs.
- Question IDs are unique.
- No unresolved learner-facing blocker remains in the final retained set. The only limitations are the three removed source-dependent records documented above.

## File and packaging result

Only `course.json` was changed inside the target bundle. ZIP packaging preserved the existing `README.txt` member and its bytes. The edited bundle is:

`/home/ubuntu/quaestio/frontend/public/templates/hsc/enterprise-computing/enterprise-computing.qb`

This report is:

`/home/ubuntu/quaestio/docs/template-reviews/13-enterprise-computing.md`
