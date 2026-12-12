# Food Technology template review

**Bundle reviewed:** `frontend/public/templates/hsc/food-technology/food-technology.qb`

**Review date:** 2026-12-12

## Result

The bundle is usable as shipped. No question content required a defensible repair, and no question was removed. The bundle remains unchanged.

| Measure | Before | After |
| --- | ---: | ---: |
| Top-level questions | 168 | 168 |
| Multiple-choice questions | 120 | 120 |
| Short-answer questions | 30 | 30 |
| Extended-response questions | 18 | 18 |
| Recursive parts | 92 | 92 |
| Repairs | 0 | 0 |
| Removed questions | 0 | 0 |

The question IDs span 2020–2025 for the annual multiple-choice sets, with the written-response records retained under their existing IDs. No question ID or source record containing `202018` was present, so there was no special-case record to repair.

## Checks performed

The audit was restricted to the single specified bundle. No other template bundle was inspected or edited, and no source material was overwritten.

- Parsed `course.json` from the ZIP and confirmed the expected members are present: `course.json` and `README.txt`.
- Confirmed ZIP integrity with `ZipFile.testzip()` and successfully re-parsed the JSON.
- Audited all 168 top-level questions and all 92 recursive parts.
- Checked every stem/body for empty or unreadable content, incomplete command wording, printed question headers, PDF page furniture, dot leaders, page markers, OCR-style formatting defects, and source placeholders such as references to the exam paper.
- Checked all 120 MCQs for four non-empty options, exactly one `is_correct` option, and an answer letter matching that option.
- Checked written-response leaves for answer or solution content and marking criteria. Checked multipart mark totals against the sum of child-part marks.
- Checked classification codes against the course node set and tags against the course tag set.
- Checked for duplicate question IDs and reviewed source numbering around the requested `202018` pattern.
- Ran the repository reviewer directly on the absolute path using `scripts/review_template_questions.py` in read-only mode. It returned `counts: {}` and `removed: []`.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Confirmed the final/read-only bundle parse reports 168 questions and the same two ZIP members.

## Changes by question ID

None. The repository reviewer found no safe, evidence-based repair to apply. The source text, answer content, MCQ options, marking criteria, classifications, question IDs, and all ZIP members were left unchanged.

## Removals

None. Every audited question and part had renderable question content and did not match the repository's removal conditions for empty or placeholder source material.

## Unresolved blockers

None identified in this bundle. No fabricated answer, option, marking guide, classification, or scientific claim was needed.

## Validation results

- ZIP integrity: passed.
- JSON parsing: passed.
- Focused recursive content audit: passed with zero findings.
- MCQ integrity audit: passed with zero findings.
- Answer/solution and marking-criteria presence audit: passed with zero findings.
- Marks-versus-parts audit: passed with zero findings.
- Classification and tag audit: passed with zero findings.
- `scripts/review_template_questions.py` targeted read-only review: passed; zero proposed changes and zero removals.
- `scripts/question_import/quality_rules.py`: passed.

The repository had unrelated pre-existing modifications in other HSC bundles when this review began. They were not inspected, edited, staged, committed, or pushed as part of this review.
