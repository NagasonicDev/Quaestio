# Geography HSC Template Review

- **Template:** `frontend/public/templates/hsc/geography/geography.qb`
- **Review date:** 2026-12-12
- **Scope:** This review inspected only the geography bundle named above. No other template bundle, application code, source material, or ZIP member besides `course.json` was edited.

## Checks performed

1. Inspected the ZIP member list and confirmed the bundle contains `course.json` and `README.txt`; the non-JSON member was preserved byte-for-byte when repacking.
2. Parsed `course.json` and recursively inspected all top-level questions and parts for readable stems, command wording, empty leaves, answer/solution content, marking criteria, marks totals, MCQ option completeness, exactly one correct option, answer-letter agreement, duplicate IDs, and classification array consistency.
3. Reviewed the special area around question IDs `geo202018` and neighbouring 2020 records. `geo202018` and its parts have readable stems, usable solutions, marking criteria, and consistent marks/classification metadata.
4. Searched visible content for source placeholders (`see exam paper`, `options and diagrams appear in the exam paper`, and equivalent sample-answer placeholders), PDF furniture, copied question headers, dot leaders, and broken formatting. Stimulus references such as “Source D on page 2” were retained because they are valid question instructions rather than page furniture.
5. Ran `python3 scripts/question_import/quality_rules.py` — **passed** (`quality rules self-test OK`).
6. Ran `scripts/review_template_questions.py --check` against an isolated in-repository copy of the repaired geography bundle — **passed** with no proposed changes or automatic removals (`changed: false`, `bundles: 1`).
7. Ran `unzip -t frontend/public/templates/hsc/geography/geography.qb` — **passed**; both ZIP members tested OK.
8. Ran a final geography-only structural audit — **passed**: 155 questions, no duplicate IDs, no empty leaf bodies, no placeholder text, no invalid classification lengths, no multipart marks mismatches, no MCQ option/correct-count defects, and no MCQ answer-letter mismatches.

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 162 | 155 |
| Repaired questions | 0 | — |
| Removed questions | 0 | 7 |
| ZIP members | 2 | 2 |

No conservative text repair was necessary: the repository repair pass proposed no safe mechanical changes for this bundle.

## Removals

The following records were removed because retaining them would expose a learner to unusable or internally contradictory content, and no checked-in geography source artifact was available from which to reconstruct them safely:

- `geo202025`, `geo202026`, `geo202027`: each had an otherwise usable-looking extended-response stem but its only solution was “Sample answer per marking guidelines”, with no usable answer or substantive solution content.
- `geo202425`, `geo202426`, `geo202427`: same issue; each had only the non-answer placeholder “Sample answer per marking guidelines”.
- `geo202515`: the MCQ marked option B as correct, but its solution explicitly stated that 10 am or 2 pm could be accepted and that the answer key listed B or C. This cannot defensibly satisfy the required exactly-one-correct-answer rule without the original stimulus/source evidence.

## Changes by question ID

There were no content or metadata repairs. The only changes were the seven removals listed above. All remaining question IDs, stems, options, answers, solutions, marking criteria, classifications, and non-JSON ZIP members were retained.

## Unresolved blockers

None for the shipped post-review bundle. The original source papers/marking guides were not present in the repository for this task, so the seven removals could not be reconstructed without fabrication; they are documented above rather than silently repaired. Remaining references to stimulus-booklet sources are explicit learner-facing instructions and are accompanied by usable textual question content in the bundle.

## Validation results

- ZIP integrity: **passed**.
- Quality-rule self-test: **passed**.
- Targeted template review check: **passed; no pending changes**.
- Final recursive geography audit: **passed with zero errors**.
