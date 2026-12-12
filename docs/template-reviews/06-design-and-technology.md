# Quaestio HSC template review — Design and Technology

- **Template:** `design-and-technology`
- **Bundle reviewed:** `frontend/public/templates/hsc/design-and-technology/design-and-technology.qb`
- **Review date:** 2026-12-12
- **Disposition:** Pass; no content changes were justified or made.

## Scope and preservation

This review was limited to the single authorized bundle named above. No other template bundle, application code, source material, or ZIP member was inspected for editing. The bundle contains `course.json` and `README.txt`; there are no image/assets members. The SHA-256 of the non-`course.json` member (`README.txt`) was recorded during validation as `0e293b67d2e2f70d1383f1d6a91a3626b07e430fdc842a25358a96adb979c968`. The bundle was not repacked because the audit found no safe repair to apply.

## Checks performed

The following checks were performed against `course.json` and its complete recursive question/part tree:

1. Counted and inventoried all top-level questions and recursive parts: 87 top-level questions and 92 question objects including parts, covering 2020–2025.
2. Checked every stem/body and MCQ option for non-empty readable text, command/question wording, embedded printed question headers, duplicated/merged numbering, page furniture, dot leaders, page markers, OCR-style formatting defects, and source placeholders including “see exam paper” and “options and diagrams appear in the exam paper”. No matches were found.
3. Checked all 60 MCQs for four populated options, exactly one `is_correct` option, and answer text matching the correct option letter. All passed.
4. Checked every written-response leaf for answer or solution content, every object for marking criteria, and every multipart parent for marks equal to the sum of child marks. All passed. The two apparent parent-level answer gaps (`dt202011` and `dt202111`) are valid multipart structures: answers, answer areas, and marking criteria are present on parts (a)–(c) and (a)–(b), respectively.
5. Checked question IDs for uniqueness and specifically searched for IDs around `202018`; no such ID is present. IDs are unique (`dt202001`–`dt202515` for the supplied years/questions).
6. Checked classification metadata recursively: node codes resolve to the course node list, top-level questions have classification, and the existing node-code/node-ID metadata is present. No invalid node code was found.
7. Ran repository `quality_rules.self_test()` successfully.
8. Compiled the relevant repository scripts (`review_template_questions.py`, `audit_qbx.py`, `quality_rules.py`, and `text_clean.py`) successfully and confirmed the review script is callable.
9. Ran the existing review logic in dry-run mode directly on this bundle. Result: `counts: {}` and `removed: []`; therefore it proposed no normalization, classification, tag, deletion, or other repair.
10. Verified the ZIP member inventory and confirmed that no non-`course.json` member was changed. The bundle was not rewritten.

The repository `audit_qbx.py` was reviewed as the strongest structural audit convention, but it is an importer audit for `.qbx` bundles containing `questions.json`, whereas this shipped `.qb` uses `course.json`; it is not directly runnable against this bundle without changing the artifact format. Its applicable recursive checks were reproduced for this shipped schema.

## Changes by question ID

None. No question ID was repaired.

## Removals

None. No question was removed.

## Unresolved blockers

None identified. No source placeholder, missing answer/solution, invalid MCQ, broken marking allocation, unusable stem, classification defect, or malformed page furniture remains in the authorized bundle under the checks above.

## Validation results

- Recursive content audit: **PASS** — 0 problems across 87 top-level questions / 92 recursive objects.
- MCQ audit: **PASS** — 60/60 have exactly four options, exactly one correct option, and matching answer letters.
- Written-response audit: **PASS** — all leaves have answer/solution content and marking criteria; multipart marks reconcile.
- Quality-rule self-test: **PASS**.
- Script compilation/help smoke test: **PASS**.
- Existing review logic dry-run: **PASS / no proposed changes** (`counts={}`, `removed=[]`).
- Embedded defect scan: **PASS** — no printed question-header matches, page furniture, dot leaders, page markers, or prohibited source placeholders.
- ZIP preservation: **PASS** — no repack performed; `README.txt` remained unchanged. (Recorded SHA-256: `0e293b67d2e2f70d1383f1d6a91a3626b07e430fdc842a25358a96adb979c968`.)

## Before/after summary

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 87 | 87 |
| Recursive question/part objects | 92 | 92 |
| Repaired questions | 0 | 0 |
| Removed questions | 0 | 0 |
| Remaining blockers | 0 | 0 |
