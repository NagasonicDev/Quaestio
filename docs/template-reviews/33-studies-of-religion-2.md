# Quality review: studies-of-religion-2

**Bundle reviewed:** `frontend/public/templates/hsc/studies-of-religion-2/studies-of-religion-2.qb`

**Review date:** 2026-12-12

## Result

The bundle contains 188 top-level questions and 288 recursive question/part nodes. Five multipart practice-question parts had a duplicated bullet marker (`• •`) in their visible stem. Those markers were reduced to one bullet. No question was removed.

The remaining blocker is source-dependent: 138 written-question solution blocks contain only `See marking guidelines.` The bundle includes concise answer-direction text and marking-criteria blocks, but it does not include the substantive marking-guide solutions. No permitted source or import artifact was available to expand those references safely. No answer, option, marking guide, or subject fact was invented.

## Checks performed

- Read and edited only the specified `.qb` bundle. No other template bundle was inspected or edited.
- Listed ZIP members and checked that `course.json` and `README.txt` are present.
- Recursively inspected every top-level question and part for readable stems, command wording, answer and solution content, marking criteria, marks, classification metadata, and composite/leaf structure.
- Checked the repository conventions in `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, `docs/template-quality-report.md`, and `docs/template-import-process.md`.
- Checked for printed question headers, page markers, dot leaders, page furniture, continuation text, `Please turn over`, `Office use only`, `End of paper`, OCR boundary merges, duplicated bullets, and exam-paper/source placeholders.
- Checked all 110 MCQs for four options, non-empty option text, exactly one `is_correct` option, and answer-letter agreement.
- Checked all 288 recursive nodes for marking criteria and mark allocations.
- Checked multipart mark totals against the sum of child marks.
- Checked recursive classification codes, IDs, and names against the embedded course node graph.
- Checked top-level question IDs for missing values and duplicates.
- Checked the requested ID area. No literal `202018` ID or record was present.
- Searched the permitted repository locations for subject-specific `studies-of-religion-2`/`sor2` import or source artifacts. None were available.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran the existing reviewer directly against this single bundle in read-only mode via `repair_bundle(..., write=False)` after repair; result: zero proposed repairs and zero removals.
- Ran `python3 -m py_compile scripts/review_template_questions.py scripts/question_import/audit_qbx.py`; result: passed.
- Ran ZIP integrity validation with `ZipFile.testzip()`; result: passed.
- Confirmed that `README.txt` was preserved byte-for-byte. Its SHA-256 is `7504f9b14c92e04ae2cc9552dd446c4dfeba59a18956ba08b509793b6d9fcc94` before and after repair.
- Did not run `audit_qbx.py` as a delivery validator because it targets `.qbx` import bundles with `questions.json` and a separate import schema. This shipped `.qb` bundle uses `course.json` and an embedded course graph.

## Counts

| Measure | Before | After |
| --- | ---: | ---: |
| Top-level questions | 188 | 188 |
| Recursive question/part nodes | 288 | 288 |
| Answerable leaf parts | 248 | 248 |
| Multiple-choice questions | 110 | 110 |
| MCQs with four non-empty options and one correct answer | 110 | 110 |
| Leaf questions with empty stems | 0 | 0 |
| Leaf questions without answer or solution content | 0 | 0 |
| Nodes with missing marking criteria | 0 | 0 |
| Criteria items without mark allocations | 0 | 0 |
| Multipart mark-total mismatches | 0 | 0 |
| Invalid or duplicate top-level question IDs | 0 | 0 |
| Exam-paper/source placeholders in stems | 0 | 0 |
| Duplicated bullet defects | 5 | 0 |
| Written solutions equal to `See marking guidelines.` | 138 | 138 |
| Repairs | 0 | 5 affected parts |
| Removals | 0 | 0 |

## Changes by question ID

The changes were formatting-only and affected the `b` part of each listed top-level question. Each occurrence of the duplicated marker `• •` was changed to `•`.

- `sor2_2024_q23/b` — Buddhism practice prompt.
- `sor2_2024_q24/b` — Christianity practice prompt.
- `sor2_2024_q25/b` — Hinduism practice prompt.
- `sor2_2024_q26/b` — Islam practice prompt.
- `sor2_2024_q27/b` — Judaism practice prompt.

The bundle's question IDs, answers, solutions, marking criteria, marks, classifications, options, and non-JSON ZIP member were otherwise unchanged.

## Removals and reasons

None. Every recursive leaf has a non-empty stem and answer or solution content. The empty answer/solution fields on composite containers are intentional; their child parts carry the answerable prompts. Removing the written questions solely because their solution block refers to the marking guidelines would discard usable prompts, concise answer directions, and embedded criteria without source evidence for a defensible replacement.

## Unresolved blockers

1. **138 written-question solution placeholders:** written-question solution blocks contain only `See marking guidelines.`. The bundle has answer-direction text and criteria, but not the substantive marking-guide content. The official marking-guide source must be supplied before these solutions can be expanded safely.
2. **No source artifacts in scope:** no subject-specific source or import artifact was available in the permitted repository locations. This prevents safe reconstruction of the missing marking-guide solutions.

## Validation conclusion

The repaired bundle passes ZIP integrity, JSON parsing, recursive stem/answer/criteria/marks checks, MCQ checks, classification checks, the repository quality-rule self-test, and the single-bundle reviewer dry run. The bundle is audit-complete with unresolved source-evidence blockers because the 138 generic marking-guide references cannot be expanded without the missing marking-guide source.
