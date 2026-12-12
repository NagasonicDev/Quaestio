# English Extension Template Quality Review

- **Template:** `english-extension`
- **Bundle:** `frontend/public/templates/hsc/english-extension/english-extension.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the specified shipped bundle was inspected or modified. No source material was overwritten, and no other template bundle was inspected or edited.

## Summary

The bundle contained 20 top-level extended-response questions covering 2020–2025. All question stems were present and readable, with usable answer areas, valid classifications, substantive mark-band criteria, and correct multipart mark totals. There were no MCQs in this bundle, so the MCQ option/correct-answer check was not applicable.

Every answer field originally contained the unusable placeholder `See HSC marking guidelines.` and every corresponding solution field was empty. Because these are open-ended English responses, a single factual model answer cannot be safely invented. The placeholder was therefore replaced with explicit guidance that there is no single model answer and that responses must address the task and satisfy the existing criteria. A short solution note was added, directing assessment to the existing mark bands and required form. This is a conservative repair based on the question type and the criteria already present in the bundle; it does not invent a textual interpretation, marking allocation, or source fact.

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 20 | 20 |
| Recursive question/part records | 22 | 22 |
| Repaired top-level questions | — | 20 |
| Repaired recursive records | — | 21 |
| Removed top-level questions | 0 | 0 |
| MCQ questions | 0 | 0 |
| 2024 multipart questions | 1 | 1 |

The 21 repaired records comprise 19 ordinary top-level records, 1 top-level 2024 question with two repaired parts, and 1 additional ordinary top-level record; equivalently, 20 distinct top-level questions were touched and both 2024 parts were repaired. No question was removed.

## Checks performed

1. Inspected the ZIP members and `course.json` structure. The archive contains `course.json` and `README.txt`; `course.json` parses successfully and has 20 questions, no stimuli, and no question-stimulus links.
2. Recursively reviewed every top-level question and part for non-empty stems, readable command wording, question numbering, PDF furniture, OCR merges, duplicated numbering, broken formatting, answer areas, answer/solution content, marking criteria, marks, and classification metadata.
3. Checked for source placeholders including exam-paper references, missing MCQ options, and other unusable source-dependent wording. No exam-paper placeholder remained in any stem, answer, or solution after repair.
4. Checked the `202018` ID area explicitly. No IDs around `202018` are present; the bundle uses IDs `ee2020_*` through `ee2025_*`.
5. Checked for Biology-style malformed structures. None are present; all records are English Extension extended responses.
6. Verified classifications recursively against the course node table. All node codes are valid, node IDs match their codes, and node names are present as valid paths.
7. Verified the 2024 multipart question: parent marks are 25 and child marks are 15 + 10; both parts have stems, answer areas, answers, solutions, and part-specific criteria.
8. Verified marking criteria are present and usable. Criteria contain mark allocations/bands consistent with the question marks, including 25-mark bands and the 2024 15-mark and 10-mark bands.
9. Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
10. Ran the repository `scripts/review_template_questions.py --check` against an in-repository temporary copy containing only this bundle; result: `bundles: 1`, `changed: false`, empty counts, and no removals.
11. Ran an independent recursive JSON/ZIP validation: `ZipFile.testzip()` returned clean; JSON parsed; 20 IDs were unique; no empty leaf stems, missing answer/solution content, placeholders, mark-total mismatches, missing criteria, invalid node codes, or node-code/node-ID mismatches were found.
12. Verified non-`course.json` ZIP member bytes by SHA-256 before and after repacking. `README.txt` bytes were unchanged. The archive remained readable after repacking.

## Changes by question ID

For each ID below, the answer block was changed from `See HSC marking guidelines.` to:

> No single model answer applies to this open-ended response. A valid response should address the task and meet the marking criteria below.

A solution block was added:

> Assess the response against the mark bands in the marking criteria. Credit relevant, supported interpretations and clear control of the required form; there is no single correct response.

Changed top-level question IDs:

- `ee2020_q1`
- `ee2020_q2`
- `ee2021_q1`
- `ee2021_q2a`
- `ee2021_q2b`
- `ee2021_q2c`
- `ee2021_q2d`
- `ee2021_q2e`
- `ee2022_q1`
- `ee2022_q2`
- `ee2023_q1`
- `ee2023_q2a`
- `ee2023_q2b`
- `ee2023_q2c`
- `ee2023_q2d`
- `ee2023_q2e`
- `ee2024_q1/a`
- `ee2024_q1/b`
- `ee2024_q2`
- `ee2025_q1`
- `ee2025_q2`

No stem, source extract, classification, mark value, marking criterion, asset, or non-`course.json` ZIP member was changed.

## Removals

None. Every question had a recoverable, readable prompt and answer area. Removing these records would unnecessarily discard usable assessment material; the only defect was the generic answer placeholder, which was safely repaired without inventing a model response.

## Unresolved blockers and caveats

- No unresolved content blocker remains for the shipped bundle after repair.
- The repository reviewer raises no issues on the scoped bundle. Its `--root` path handling requires an absolute in-repository staging path; an attempted external `/tmp` staging invocation failed before auditing because of that tool path bug. The successful in-repository scoped invocation is the authoritative reviewer result.
- No official marking-guideline source artifact was available in the checked-in English Extension source locations. The report therefore does not claim to reproduce official model answers; it preserves the existing criteria and uses generic open-response guidance only.

## Validation result

**PASS.** The repaired bundle is readable, schema-compatible with its existing structure, preserves non-course asset bytes, contains 20 usable top-level questions, and passes the strongest applicable repository reviewer and quality checks run for this single bundle.
