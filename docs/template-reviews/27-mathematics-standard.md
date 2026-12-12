# Mathematics-standard template review

**Template:** `mathematics-standard`

**Bundle:** `frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb`

**Review date:** 2026-12-12

## Result

The bundle is usable as shipped. No question or part required a safe content repair, and no question was removed. The bundle remains unchanged because the available content already passes the repository’s repair and quality checks. I did not invent or alter any stem, option, answer, solution, marking guide, classification, or asset.

## Checks performed

- Read `course.json` from the target ZIP and recursively inspected all 418 top-level questions and 715 question/part objects.
- Checked that stems and commands have readable, non-empty content, including the body and MCQ option content.
- Checked for PDF page furniture, OCR/PDF merges, duplicated question headers, dot leaders, page markers, and broken formatting using `quality_rules.py` and the repository review logic.
- Checked for source placeholders such as “see exam paper”, “refer to the exam paper”, and missing MCQ stems/options.
- Checked all 150 multiple-choice questions for four options, exactly one `is_correct` option, and an answer letter matching that option.
- Checked answer and solution content for written-response leaves and marking criteria presence for every recursive object.
- Checked multipart mark totals against the sum of child-part marks and rejected multipart parent answer/solution leakage.
- Checked node codes, node IDs, and classification metadata against the course node graph. The bundle contains 421 course nodes and 15 allowed tags.
- Checked question ID uniqueness, including the question IDs around the requested 2020 question 18/20 area.
- Checked ZIP integrity, JSON parsing, member uniqueness, referenced assets, and asset resolution. The archive has 197 unique members and 374 referenced image/diagram/graph assets, with no unresolved references.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran Python compilation for `review_template_questions.py`, `audit_qbx.py`, `quality_rules.py`, and `text_clean.py`; result: passed.
- Ran `scripts/review_template_questions.py --write` against an isolated repository-local copy containing only this bundle; result: `changed: false`, no repair counts, and no removals. The isolated copy retained all 197 ZIP members and the same `course.json` SHA-256 as the source bundle.
- Ran a final ZIP `testzip()` integrity check; result: `None` (no corrupt member).

## Counts

| Measure | Before | After |
| --- | ---: | ---: |
| Top-level questions | 418 | 418 |
| Recursive question/part objects | 715 | 715 |
| Multiple-choice questions | 150 | 150 |
| Short-answer questions | 225 | 225 |
| Extended-response questions | 43 | 43 |
| ZIP members | 197 | 197 |
| Question removals | 0 | 0 |
| Question repairs | 0 | 0 |

## Changes by question ID

None. The repository review tool found no conservative repair to apply. The shipped bundle was not overwritten.

The targeted 2020 records were present and passed the checks:

- `ms12020std118`
- `ms12020std120`
- `ms22020std218`
- `ms22020std220`

## Removals

None. No question met the repository’s removal conditions for empty, placeholder-only, or incomplete recursive content.

## Unresolved blockers

None identified in this bundle. The earlier repository-wide quality report describes placeholder issues in historical mathematics-standard bundles, but this shipped `mathematics-standard.qb` was audited directly and contains no such placeholder defect.

## Validation outcome

The bundle passes the targeted content audit, repository review tool, quality-rule self-test, Python compilation checks, JSON parsing, question-ID uniqueness check, recursive mark/answer/criteria checks, classification checks, asset-resolution checks, and ZIP integrity validation. No commit or push was performed.
