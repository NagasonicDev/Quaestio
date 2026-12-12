# English Standard Template Review

**Bundle reviewed:** `frontend/public/templates/hsc/english-standard/english-standard.qb`  
**Review date:** 2026-12-12  
**Scope:** Only the specified English Standard `.qb` bundle was inspected or edited. No other template bundle, application code, source material, commit, or push was changed.

## Result

The bundle originally contained 55 top-level extended-response questions (2020–2025). Every question had a readable prompt and valid-looking course classification, but none had marking criteria. Every question also used the non-answer placeholder `See HSC marking guidelines.` and the generic solution placeholder `Compose a coherent, evidence-based response addressing the question.`. No checked-in English Standard source/import artifact was available to reconstruct marking guidelines or defensible model answers. Retaining these records would expose learners to questions without usable answers/solutions or marking guidance.

Accordingly, all 55 records were removed conservatively. No content was invented. The resulting bundle contains zero questions; the course metadata and `README.txt` remain present.

## Checks performed

- Inspected the ZIP manifest and extracted only this bundle’s `course.json` and `README.txt`.
- Read and followed the repository conventions in `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, `docs/template-quality-report.md`, and `docs/template-import-process.md`.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Audited every top-level question and recursive part for readable stems, command wording, PDF/page furniture, OCR/formatting defects, duplicated question numbering, source placeholders, answer/solution usability, marking criteria, marks, classifications, and MCQ structure.
- Checked for the requested question-ID neighborhood: no ID containing `202018` was present. Biology-style malformed records were not present in this English Standard bundle.
- Checked repository locations for English Standard-named source/import artifacts; none were found that could safely supply missing answers or marking criteria.
- Ran the existing review logic in read-only mode against the target bundle after repacking; it reported `counts: {}` and `removed: []` (no further mechanical repairs pending).
- `audit_qbx.py` was not directly applicable: it audits `.qbx` bundles with `questions.json` and an import schema, whereas this shipped artifact is a `.qb` ZIP with `course.json`. Its relevant structural rules were applied in a focused `.qb` audit instead.

## Before/after counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 55 | 0 |
| Recursive parts | 4 part records under 3 multipart questions | 0 |
| Multiple-choice questions | 0 | 0 |
| Questions with usable answer/solution content | 0 | 0 |
| Questions with marking criteria | 0 | 0 |
| Question removals | 0 | 55 |
| Content repairs | 0 | 0 |

The four parts were under `es202111`, `es202211`, and `es202413`; they were removed with their parent records because the parent questions were unusable as complete learner items.

## Changes and removals by question ID

No safe content repair was possible, so no question was rewritten. The following IDs were removed. Each had the same decisive defects: placeholder answer, generic non-solution, and missing marking criteria.

### 2020

`es202001`, `es202002`, `es202003`, `es202004`, `es202005`, `es202006`, `es202007`, `es202008`, `es202009`, `es202010`, `es202011`

### 2021

`es202101`, `es202102`, `es202103`, `es202104`, `es202105`, `es202106`, `es202107`, `es202108`, `es202109`, `es202110`, `es202111`

### 2022

`es202201`, `es202202`, `es202203`, `es202204`, `es202205`, `es202206`, `es202207`, `es202208`, `es202209`, `es202210`, `es202211`

### 2023

`es202301`, `es202302`, `es202303`, `es202304`, `es202305`, `es202306`

### 2024

`es202401`, `es202402`, `es202403`, `es202404`, `es202405`, `es202406`, `es202407`, `es202408`, `es202409`, `es202410`, `es202411`, `es202412`, `es202413`

### 2025

`es202501`, `es202502`, `es202503`

## ZIP and schema preservation

The bundle was repacked only to update `course.json`. ZIP member names remain `course.json` and `README.txt`. The `README.txt` bytes were verified unchanged before/after. `course.json` remains valid JSON, `questions` is an empty list, and `question_stimuli` is an empty list. No asset members existed to preserve.

## Validation results

- ZIP integrity (`ZipFile.testzip()`): **PASS**.
- JSON parsing and `python3 -m json.tool`: **PASS**.
- Required ZIP member set and preserved README bytes: **PASS**.
- Duplicate question IDs after removal: **PASS; none**.
- Placeholder/page-furniture/MCQ checks after removal: **PASS; none present**.
- Existing review logic, read-only target-only invocation: **PASS; no pending changes**.
- No application code or other template bundle was inspected or modified.

## Remaining blocker

The shipped English Standard bundle has no learner-usable answer keys or marking criteria and no checked-in source artifact from which they can be recovered. Restoring usable questions requires obtaining the corresponding official/authored marking guidelines and rebuilding the records through the normal import workflow. The empty bundle is therefore intentional and is the safe result of this audit, not a fabricated substitute for missing source content.
