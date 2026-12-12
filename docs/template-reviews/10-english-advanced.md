# English Advanced Template Quality Review

- **Template:** `english-advanced`
- **Bundle:** `frontend/public/templates/hsc/english-advanced/english-advanced.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the specified shipped bundle. No other template bundle, application code, source material, commit, or push was inspected or changed.

## Counts and outcome

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 75 | 75 |
| Recursive parts | 0 | 0 |
| Multiple-choice questions | 0 | 0 |
| Extended-response questions | 75 | 75 |
| Removed questions | 0 | 0 |
| Repaired questions | — | 2 |

**Status:** Completed with one unresolved source-content blocker. The bundle remains structurally valid and usable as a question/response practice bank, but its answer fields are not fully usable as answer content because they all contain a marking-guide reference rather than question-specific guidance.

## Checks performed

1. Read and followed the repository conventions in `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py`.
2. Inspected the ZIP member list and `course.json` only for the specified bundle. Members are `course.json` and `README.txt`; no asset members are present.
3. Parsed `course.json` successfully and recursively checked every top-level question and part for:
   - non-empty, readable stems and command wording;
   - PDF/OCR furniture, printed question headers, page markers, dot leaders, and common source placeholders;
   - answer and solution presence;
   - marking criteria presence and mark allocation;
   - question IDs, duplicate IDs, question types, and recursive structure;
   - node-code/node-ID pairing, classification lengths, and valid node codes;
   - MCQ option completeness and exactly-one-correct-answer logic where applicable;
   - parent/part mark totals.
4. Specifically searched for Biology-style malformed structures and IDs around `202018`. No Biology-style records are present in this English Advanced bundle, and no `202018` question ID or source reference is present.
5. Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
6. Ran `python3 scripts/review_template_questions.py --check` against a temporary link containing only this bundle; result: exit code 0, one bundle, `changed: false`, no removals, and no reported counts.
7. Re-ran the custom recursive audit after repair: `ISSUE_COUNT 0`, no duplicate IDs, no classification invariant errors, and no MCQ invariant errors.
8. Ran ZIP integrity and JSON parsing checks: `testzip None`; `course.json` parses successfully; ZIP members remain `course.json` and `README.txt`.
9. Verified the unchanged non-course member: `README.txt` SHA-256 remains `3de612e1e39ffb521371a4f...` (full hash recorded during validation as `3de612e1e39ffb521371a4ff167dae5d18bf77faaffe8e605eec9af706ecfea4`).
10. Python compilation of the relevant audit/review utilities passed.

## Repairs by question ID

### `ea202526`

The body explicitly states a `12` mark imaginative-writing task, but the imported record had `marks: 20` and a criterion beginning `20 marks`. Changed only:

- `marks`: `20` → `12`
- marking criterion: `12 marks: demonstrates detailed, well-organised and accurate response addressing all criteria.`

This is directly recoverable from the bundled question text and does not invent content.

### `ea202527`

The body explicitly states an `8` mark explanation task, but the imported record had `marks: 20` and a criterion beginning `20 marks`. Changed only:

- `marks`: `20` → `8`
- marking criterion: `8 marks: demonstrates detailed, well-organised and accurate response addressing all criteria.`

This is directly recoverable from the bundled question text and does not invent content.

## Removals

No questions were removed. Every question has a non-empty stem, answer area, solution content, marking criteria, and valid classification metadata. Removing any question would discard recoverable question content rather than address a structurally unusable record.

## Remaining blocker

All 75 questions have the answer text `See HSC marking guidelines.`. This is not a question-specific answer and is not sufficient as a standalone learner-facing answer. The bundle contains no marking-guideline source or question-specific model answers from which a defensible replacement can be produced. The existing solution text is generic (`Compose a coherent, evidence-based response addressing the question.`), and the existing criteria are generic one-line criteria; expanding either into question-specific answers or a detailed marking guide would require inventing content. Accordingly, the placeholder was left unchanged and reported rather than fabricated.

This blocker affects answer usability, but not stem readability, command wording, classifications, structural schema, mark totals, or ZIP integrity. No other unresolved defects were found by the checks above.

## Validation results

- Recursive content audit: **pass**, 0 detected issues.
- Repository review script (`review_template_questions.py --check`): **pass**, exit 0; no changes/removals proposed.
- Quality-rule self-test: **pass**.
- ZIP integrity (`ZipFile.testzip()`): **pass**.
- JSON parse: **pass**.
- Classification/ID/mark invariants: **pass**.
- Non-course ZIP member preservation: **pass**.
- `audit_qbx.py`: not applicable to this shipped `.qb` format; it requires an import `.qbx` bundle containing `questions.json` and an import schema. The equivalent shipped-bundle review and recursive checks above were run instead.
