# Template review 34 — Visual Arts

**Bundle audited:** `frontend/public/templates/hsc/visual-arts/visual-arts.qb`  
**Audit date:** 2026-12-12  
**Scope:** This review inspected only the Visual Arts bundle named above. No other template bundle, application code, source material, or ZIP member was edited.

## Executive result

The bundle contains 54 top-level questions, all extended-response questions from the 2020–2025 HSC Visual Arts examinations. The question prompts are readable and usable as writing tasks: every question has a non-empty command/stem, an answer area, marks, and marking criteria. The recursive question tree has no parts.

No safe content repair was possible. Every question uses the generic answer label `Extended written response (marks as printed).`; 18 questions additionally use the generic solution notice `Sample answer not bundled; refer to the HSC marking guidelines for YEAR Visual Arts.` and the other 36 have no solution content. No Visual Arts paper, marking guideline, or richer checked-in source artifact exists in the repository, and Git history contains no earlier richer version of this bundle. Replacing these fields would require inventing learner answers or marking guidance. The questions were therefore retained rather than fabricated or removed: the prompts, answer areas, and criteria remain defensible student practice questions, while the missing sample-answer/solution material is reported as an unresolved blocker.

The `.qb` archive was not rewritten. This preserves `course.json` and `README.txt` bytes exactly, and avoids changing content without source evidence.

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 54 | 54 |
| Recursive question records | 54 | 54 |
| Nested parts | 0 | 0 |
| MCQs | 0 | 0 |
| Extended responses | 54 | 54 |
| Empty stems | 0 | 0 |
| Missing answer areas | 0 | 0 |
| Missing marking criteria | 0 | 0 |
| Duplicate question IDs | 0 | 0 |
| Invalid tags | 0 | 0 |
| Invalid node codes | 0 | 0 |
| Node code/ID mismatches | 0 | 0 |
| Generic answer labels | 54 | 54 |
| Generic marking-guideline solution notices | 18 | 18 |
| Empty solutions | 36 | 36 |
| Safe question repairs | 0 | 0 |
| Question removals | 0 | 0 |

## Checks performed

1. Read the repository conventions in `docs/template-quality-report.md` and `docs/template-import-process.md`.
2. Read and applied the relevant logic in `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, and `scripts/question_import/audit_qbx.py`.
3. Enumerated ZIP members and verified that the archive contains only `course.json` and `README.txt`; `zipfile.testzip()` returned `None`.
4. Parsed `course.json` successfully (`export_schema_version: 4`; `course_id: course_visual_arts`; `course_name: Visual Arts`).
5. Recursively audited all question records and content slots for empty stems, command wording, page furniture, printed headers, dot leaders, page markers, OCR-style merges, placeholders, duplicated IDs, broken blocks, and malformed nested parts.
6. Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
7. Ran the quality-rule `text_problems` scan across body, answer, solution, marking criteria, and option blocks; result: `0` text problems.
8. Ran the existing review logic directly against the absolute target path in dry-run mode; result: `counts: {}` and `removed: []`.
9. Checked all 54 IDs for uniqueness; all are unique and follow the expected `vaYYYYNN` pattern. No IDs around `202018` are present; the target has questions 1–9 for each year 2020–2025.
10. Checked all classification metadata against the bundle’s own 106-node course graph and allowed tags. All node codes, node IDs, node names, and tags are valid and paired consistently.
11. Checked marks and marking criteria. All questions have criteria with mark bands consistent with their printed marks (5, 7/8, 12, or 25), and no criterion lacks a mark allocation.
12. Checked answer areas. All 54 extended-response records contain an `answer_area` block; there are no parts whose marks or answer content need repair.
13. Checked MCQ structure. There are no MCQs to repair; therefore no missing options or multiple-correct-answer defect exists.
14. Checked source availability and Git history. No Visual Arts import/source directory, exam paper, marking guideline, or richer prior bundle content was available; the bundle history contains only classification/difficulty/template commits and no usable sample answers.
15. Checked source/asset references. There are no bundled image assets or stimuli. Plate descriptions explicitly disclose that the original printed images are not bundled; this is a source limitation, not an invented image claim.

## Changes by question ID

None. All IDs `va202001`–`va202009`, `va202101`–`va202109`, `va202201`–`va202209`, `va202301`–`va202309`, `va202401`–`va202409`, and `va202501`–`va202509` remain byte-for-byte unchanged because no defensible answer or solution text could be reconstructed from available evidence.

## Removals and reasons

None. Each retained record has a complete, readable art-question stem, marks, an answer area, and marking criteria. Removing all 54 would discard usable practice prompts without resolving the missing source evidence. No question met the repository’s safe-removal conditions for an empty, placeholder-only, malformed, or otherwise non-renderable question.

## Unresolved blockers

- **54 questions:** the `answer` field is a generic response-type label rather than a model answer or answer guidance.
- **18 questions:** the `solution` field explicitly says a sample answer is not bundled and refers to HSC marking guidelines that are not present in the bundle or repository.
- **36 questions:** the `solution` field is empty.
- **All 54 plate-based questions (questions 1–3 in each year):** the original plate images are not bundled. The stems retain textual artwork descriptions and explicitly disclose the missing images, so this is a documented source limitation rather than a fabricated visual reference.

These blockers require authoritative HSC marking guidelines and, for plate questions, permitted plate images or an approved replacement source. They must not be filled by inference.

## Validation results

- ZIP integrity: **passed** (`testzip() == None`).
- JSON parsing: **passed**.
- Repository quality-rules self-test: **passed**.
- Repository text-problem scan: **passed; 0 findings**.
- Existing review-template dry-run: **passed with no proposed changes or removals**.
- Recursive structural audit: **passed** for IDs, stems, answer areas, classifications, tags, marks, criteria, and block shape.
- Bundle content change: **none**; archive members and bytes were preserved.

## Final disposition

**Status: audited with unresolved source-content blockers; no safe repair performed.** The bundle was deliberately left unchanged rather than fabricating answer keys, sample solutions, MCQ content, or visual material.
