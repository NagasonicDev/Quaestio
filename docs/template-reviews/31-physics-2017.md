# Physics (2017) Template Quality Review

- **Template:** `physics-2017`
- **Bundle reviewed:** `frontend/public/templates/hsc/physics-2017/physics-2017.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the specified `physics-2017.qb` bundle was inspected or edited. No application code, source material, or other template bundle was changed.

## Baseline and final counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 849 | 846 |
| Recursive question/part objects | 1,825 | 1,822 |
| Multiple-choice questions | 455 | 452 |
| Unique recursive question IDs | 1,825 | 1,822 |
| Questions removed | — | 3 |
| Questions repaired in place | — | 0 |

All non-`course.json` ZIP members were preserved byte-for-byte, including the asset files and ZIP member list. The bundle remains JSON/schema-compatible and retains the original course ID `physics-2017`.

## Checks performed

1. Inspected the ZIP member inventory and extracted only this bundle's `course.json` for analysis.
2. Recursively audited every top-level question and part for visible stems, nested structure, question IDs, classifications, MCQ options, keyed answers, answer/solution content, marking criteria, and image references.
3. Checked for empty leaf stems, duplicated IDs, printed question headers, page furniture, page markers, dot leaders, OCR-style source placeholders, and “see/refer to exam paper” language.
4. Checked every classification code/ID pairing against the course graph and checked every referenced image/diagram/graph asset against the ZIP and its metadata.
5. Checked all remaining MCQs for exactly four options, exactly one correct option, and answer-letter agreement with the keyed option.
6. Paid particular attention to Biology-style placeholder patterns and searched the target data for `202018`; no such ID/text occurrence was present. No checked-in physics source artifact was available for reconstructing missing MCQ options.
7. Ran `scripts/review_template_questions.py --check` on an isolated copy containing only this target bundle; it reported `changed: false` and no proposed removals/repairs after the edit.
8. Ran `scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
9. Ran an independent final JSON/ZIP integrity audit: 1,822 recursive objects, 1,822 unique IDs, no empty stems, no placeholders, no invalid classifications, no missing referenced assets, no malformed remaining MCQs, and marking criteria present on all audited objects.

## Changes

No in-place prose, answer, solution, marking-criteria, classification, or asset repairs were made. There was no trustworthy checked-in source from which to invent or reconstruct missing scientific content.

The following three top-level questions were removed because each had only three MCQ options rather than the required four. Their missing option could not be recovered defensibly from the bundle or available repository evidence:

- `EUSU6T` — 2023 HSC Physics, original question 12; options were `$W$`, `$W/2$`, and `$2W$`, with option B keyed correct, but no fourth option.
- `Z9FFDR` — 2024 HSC Physics, original question 14; options were `$8\lambda$`, `$\lambda/2$`, and `$2\lambda$`, with option B keyed correct, but no fourth option.
- `F6GF5E` — 2025 HSC Physics, original question 17; the option table/diagram and three direction labels were present, but option D was absent.

Removing these records avoids exposing learners to incomplete MCQs and does not fabricate an answer or option. All referenced assets for retained questions remain in the ZIP unchanged.

## Removals and unresolved blockers

The three removals above are the only content removals. No retained question or part has an empty visible stem, duplicate ID, invalid classification, missing referenced asset, exam-paper placeholder, or malformed MCQ option set. Composite parent records whose own answer arrays are empty were retained where their recursive child parts contain the actual prompts, answer/solution content, and marking criteria.

`audit_qbx.py` was attempted as an additional validator, but it is not applicable to this shipped `.qb` format: it expects a `questions.json` member and a schema path that is not present by default in this repository. It therefore failed before auditing with the repository tooling error `schema not found: .../scripts/import-schema.json`; this is a validator-format/tooling limitation, not a reported defect in the repaired bundle. The shipped-template review script, quality-rule self-test, independent recursive audit, JSON parse, ZIP integrity check, and byte-preservation check all passed.

## Result

The repaired bundle is conservative and learner-safe: 846 usable top-level questions remain, with no detected structural/content blockers under the applicable shipped-template checks. No commit or push was performed.
