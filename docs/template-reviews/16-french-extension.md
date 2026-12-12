# French Extension Template Quality Review

**Bundle:** `frontend/public/templates/hsc/french-extension/french-extension.qb`  
**Review date:** 2026-12-12  
**Scope:** Only the specified French Extension `.qb` bundle was inspected and edited. No other template bundle, application code, source material, commit, or push was changed.

## Result

Pass with one conservative content repair. The bundle contains 24 top-level questions and 24 nested parts (48 question/part records total). It contains no multiple-choice questions, so MCQ option/cardinality checks were not applicable. No questions were removed.

## Checks performed

- Listed the ZIP and confirmed it contains only `course.json` and `README.txt`.
- Parsed `course.json` and recursively inspected all top-level questions and parts for non-empty stems, readable command wording, answer/solution presence, criteria allocations, marks totals, duplicate IDs, classifications, tags, source placeholders, page furniture, and malformed formatting.
- Ran `scripts/question_import/quality_rules.py` self-test: passed.
- Ran `scripts/review_template_questions.py` against a temporary copy containing only this bundle: no automatic changes, removals, or low-confidence repairs reported before editing; the repaired copy was also checked separately for no pending changes.
- Repacked with original ZIP metadata and bytes for all non-`course.json` members; verified `README.txt` SHA-256 unchanged (`c612f8d49bc744705f459ae6371297de70e322a7eb138ba06c21ec2980c38f4f`).
- Ran `unzip -t`: passed; reparsed the resulting JSON successfully.

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 24 | 24 |
| Nested parts | 24 | 24 |
| Total question/part records | 48 | 48 |
| Removed questions | 0 | 0 |
| Repaired questions | 0 | 1 |

## Change by question ID

- **`french-extension-2023-q2`** — repaired a recoverable OCR line merge in the embedded extract: `Pourquo ?` followed by a separate `i` became `Pourquoi ?`. No wording was invented; the intended French spelling is directly recoverable from the split token and surrounding dialogue.

## Validation findings

- Recursive structural audit after repair: **0 problems**. All 24 leaves have a non-empty body and answer/solution content; all 48 records have criteria with numeric mark allocations; all parent mark totals equal the sum of child marks; node codes pair with valid node IDs; tags are valid; IDs are unique.
- Source-placeholder scan for “see exam paper”, “refer to the official exam paper”, and “options and diagrams appear in the exam paper”: **0 hits**.
- Page-furniture/OCR scan: no detected PDF furniture or duplicated question-number headers. The repaired OCR merge was the only confirmed malformed text requiring intervention.
- MCQ validation: not applicable; `type_key == multiple_choice` count is 0.

## Unresolved blocker

- **`french-extension-2025-q2`** includes a prescribed-song prompt for Diam’s “Ma France à moi” and states that the first four lines cannot be displayed because of copyright restrictions, with a public reference URL. This is not the prohibited “see exam paper” placeholder, and the question stem itself is complete, but the referenced lyric source is unavailable inside the bundle. The lyrics were not fabricated or removed; retain this as a source-access caveat for future licensed/source-material work.

## Removals

None. Every question was defensibly usable from the available bundle content, and no safe evidence-supported removal was warranted.
