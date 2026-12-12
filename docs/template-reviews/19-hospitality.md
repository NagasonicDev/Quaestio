# Hospitality template review

- **Template:** `hospitality`
- **Bundle:** `frontend/public/templates/hsc/hospitality/hospitality.qb`
- **Review scope:** this bundle only; no other template bundle or application code was inspected or changed.
- **Disposition:** completed with documented content blockers

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 228 | 226 |
| Recursive question/part objects | 341* | 339 |
| Multiple-choice questions | 155 | 155 |
| Short-answer questions | 55 | 55 |
| Extended-response questions | 18 | 16 |
| Removed questions | 0 | 2 |
| Retained questions with safe content repair | 0 | 0 |

\*The pre-repair recursive object count is inferred from the two removed empty top-level records having no usable parts; the post-repair count was directly measured by recursive traversal.

## Checks performed

1. Read the repository conventions in `docs/template-quality-report.md` and `docs/template-import-process.md`.
2. Read and used the logic/conventions from `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, and `scripts/question_import/audit_qbx.py`.
3. Inspected the ZIP member list and `course.json` only for the hospitality bundle. The bundle contains `course.json` and `README.txt`; there are no image assets.
4. Recursively checked every retained top-level question and part for non-empty readable stems, command wording, PDF/OCR furniture, duplicated question-number artifacts, placeholders, answer/solution or answer-area usability, marking criteria, MCQ option completeness and exactly-one-correct-answer rules, marks-to-parts consistency, and classification code/ID pairing.
5. Checked question IDs around `202018`; no such ID or source marker occurs in this hospitality bundle.
6. Ran `python3 scripts/question_import/quality_rules.py`: **passed** (`quality rules self-test OK`).
7. Ran the repository review script in an isolated hospitality-only mirror with `--write`, then reran it with `--check`: **passed**, with `changed: false` after the repair pass.
8. Ran final ZIP integrity and recursive validation on the shipped bundle: `ZipFile.testzip()` passed; 226 questions and 339 recursive objects were checked; zero residual structural/content issues were reported.
9. Confirmed preservation of the non-JSON member: `README.txt` SHA-256 remained `e5ea45252fd7b3954fddd85aef4207fef5e77f247f62a9ec1ce2d8dce44094cc`.

## Changes by question ID

No retained question had a defensible evidence-backed text or answer repair available, so no retained question content was rewritten. The repository repair pass made the following removals:

- `hosp2025fb_q22` — removed because the top-level record was empty and had no usable body, parts, answer, solution, or other renderable question content. Retaining it would expose a learner to an unusable question.
- `hosp2025ko_q22` — removed for the same reason: empty/incomplete recursive content with no recoverable stem or answer structure.

No answer, solution, MCQ option, marking guide, scientific fact, or mathematical fact was invented. No source material was overwritten.

## Remaining blockers

Nineteen retained written-response records have no model `answer` or `solution` block, but each has a non-empty question stem, a usable `answer_area`, and marking criteria. They are therefore usable as student questions and were retained, but a teacher-facing model answer/solution cannot be reconstructed defensibly from this bundle alone:

`hosp2020fb_q20`, `hosp2020fb_q21`, `hosp2020ko_q20`, `hosp2020ko_q21`, `hosp2021fb_q18`, `hosp2021fb_q19`, `hosp2021ko_q18`, `hosp2021ko_q19`, `hosp2022fb_q16`, `hosp2022fb_q17`, `hosp2023fb_q16`, `hosp2023fb_q18`, `hosp2023fb_q19`, `hosp2023ko_q19`, `hosp2024fb_q20`, `hosp2024ko_q20`, `hosp2025fb_q17`, `hosp2025fb_q21`, and `hosp2025ko_q21`.

Resolving these blockers requires the corresponding official marking guidelines or other checked-in source material. Fabricating model answers would violate the conservative repair requirement.

## Validation summary

- Before: 228 top-level questions.
- After: 226 top-level questions.
- Repaired retained questions: 0.
- Removed questions: 2.
- Residual automated structural/content defects: 0.
- MCQs: all retained MCQs have complete options, exactly one `is_correct` option, and matching answer letters.
- Classification: all retained question/part objects have valid node codes with matching node IDs.
- Marks: all multipart question totals equal their part marks.
- ZIP: valid and readable; non-`course.json` bytes preserved.
