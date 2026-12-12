# Template review: ancient-history-2017

**Bundle reviewed:** `frontend/public/templates/hsc/ancient-history-2017/ancient-history-2017.qb`

**Scope:** Only the specified shipped bundle was inspected and edited. Only `course.json` was changed. `README.txt` and all other ZIP members were preserved byte-for-byte. No application code, source material, other template bundle, commit, or push was changed.

## Outcome

The bundle contains 252 top-level questions and 318 recursive parts (570 question/part records total). The bundle remains structurally usable after repairing malformed recursive part IDs. No questions were removed: all question stems and parts contain recoverable, readable prompts, and there was no evidence-based reason to delete them.

The remaining blocker is answer/solution completeness inherited from the source import: 434 recursive records contain the literal answer text `See marking guidelines.`. No checked-in marking-guide content was available in this bundle or the relevant repository source locations, so answers or solutions were not invented and the questions were not removed merely to conceal the source gap.

## Changes by question ID

### Recursive part IDs repaired: 318

Every recursive part originally had the duplicate ID `ancient-history-2017-undefined`. Each was replaced deterministically using its parent question ID and printed part label:

- `ancient-history-2017-ah202005/part1` → `ancient-history-2017-ah202005-a`
- `ancient-history-2017-ah202005/part2` → `ancient-history-2017-ah202005-b`
- `ancient-history-2017-ah202005/part3` → `ancient-history-2017-ah202005-c`
- The same rule was applied to all 318 parts, including the records around `ancient-history-2017-ah202018`.

The repair is structural only and does not alter the part prompt, marks, criteria, classification, assets, or answer text. Labels observed were `a` (108), `b` (108), `c` (78), and `d` (24). The generated IDs are unique and non-empty.

### No other content repairs

The repository’s conservative `review_template_questions.py` logic was run against this bundle in check mode and proposed no additional changes or removals. No safe correction was available for answer text that points to absent marking guidelines.

### Removals

None. `removed_questions = 0`. All 252 top-level questions have non-empty stems; all 318 parts have non-empty stems. Removing the questions would discard recoverable exam prompts without a defensible content-based reason.

## Checks performed

The following checks were run against this bundle only:

1. **ZIP and JSON integrity:** `zipfile.testzip()` passed (`None`), and `course.json` parsed successfully after repacking.
2. **ZIP-member preservation:** `README.txt` SHA-256 remained `d3738abd5feb755868bdfaa61f60bc516a6e2b295a85dc7c5a5a7ccbd819e780`; no non-`course.json` member was rewritten in content.
3. **Repository review conventions:** `scripts/review_template_questions.py` was loaded and its single-bundle `repair_bundle(..., write=False)` check returned empty repair counts and no removals after the ID repair.
4. **Shared quality rules:** `scripts/question_import/quality_rules.py` self-test passed.
5. **Recursive IDs:** 570 records were traversed; duplicate IDs: 0; IDs ending in `undefined`: 0.
6. **Stems and wording:** 0 empty stems. The quality rules found 0 copied printed question headers, page markers, page-furniture lines, dot-leader answer lines, or exam-paper placeholders in text-bearing fields. No duplicated question-number pattern was found in the focused scan, including around IDs `ah202017`–`ah202019`.
7. **MCQs:** 0 MCQ records were present, so the exactly-one-correct-option check is vacuously satisfied; there were no incomplete option sets to repair.
8. **Answer/solution and criteria presence:** 0 records lacked marking criteria. The unresolved source gap is 434 literal `See marking guidelines.` answer fields; no source marking guide was available for safe reconstruction.
9. **Marks:** 0 multipart records had a parent mark total different from the sum of their parts.
10. **Classification and schema-facing structure:** Existing classification metadata was retained; the repository review check reported no classification repair or invalid-text issue. Part labels remained valid single components.
11. **Asset scope:** The bundle contains only `course.json` and `README.txt`; no asset bytes were present to alter or repair.

## Remaining blockers

- **Missing marking-guide content:** 434 recursive records still use `See marking guidelines.` as answer content. The marking criteria arrays are present, but the actual model answers/solutions are not included. Replacing this text would require a checked-in or otherwise authoritative marking guide; fabricating historical answers would violate the repair constraints.
- **MCQ coverage:** This bundle contains no MCQs, so no MCQ option defect exists to fix. If a later source import adds MCQs, they require the standard exactly-one-correct-option and answer-letter audit.

## Final counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 252 | 252 |
| Recursive records | 570 | 570 |
| Parts | 318 | 318 |
| Duplicate/undefined recursive IDs | 318 affected records | 0 |
| Repaired questions/records | — | 318 part IDs repaired |
| Removed top-level questions | — | 0 |
| Empty stems | 0 | 0 |
| Quality-rule text defects | 0 detected | 0 |
| Mark-sum mismatches | 0 | 0 |
| MCQ records | 0 | 0 |
| Answer fields saying `See marking guidelines.` | 434 | 434 |

**Status:** Completed with one documented source-content blocker.
