# Chinese Extension template review

**Bundle reviewed:** `frontend/public/templates/hsc/chinese-extension/chinese-extension.qb`  
**Scope:** This review was limited to the specified bundle. No other template bundle, application code, or source material was inspected or changed.

## Outcome

The bundle contained 24 top-level questions before review. Twelve questions were safe to retain: the 2020–2025 Section II writing prompts have readable bilingual stems, explicit audience/purpose/task instructions, usable generic solution guidance, marking criteria, valid marks, and valid classification metadata.

Twelve questions were removed because their required film extract is explicitly absent from the bundle and identified in each stem as “withheld from the printed paper due to copyright restrictions.” Retaining these questions would expose a student to extract-dependent tasks that cannot be answered from the shipped bundle. No answer, marking guide, film content, or other factual material was invented.

| Measure | Result |
|---|---:|
| Top-level questions before | 24 |
| Top-level questions after | 12 |
| Questions safely repaired in place | 0 |
| Questions removed | 12 |
| Recursive parts before | 25 |
| Recursive parts after | 0 |
| MCQs before/after | 0 / 0 |
| ZIP members before/after | `course.json`, `README.txt` / same |

## Checks performed

- Read the bundle ZIP directory and confirmed it contains only `course.json` and `README.txt`.
- Parsed `course.json` as UTF-8 JSON and inspected every top-level question and recursive part.
- Checked stems for non-empty readable content, command wording, OCR/PDF page furniture, duplicated question numbering, broken formatting, and obvious merged text.
- Checked question types, marks, recursive part mark totals, answer/solution availability, marking-criteria presence, and source metadata.
- Checked classification `node_codes` against the course node graph and verified each `node_code`/`node_id` pairing; checked tags against the course tag list.
- Checked for MCQ option defects; the bundle contains no MCQs.
- Checked for prohibited source placeholders including exam-paper and marking-guide references. No such placeholder remains in the retained questions.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran the existing `scripts/review_template_questions.py` repair logic in dry-run mode against this exact absolute bundle path; result: empty `counts` and empty `removed` lists, so no further automatic repair was proposed.
- Ran ZIP integrity validation with `ZipFile.testzip()` and reparsed the resulting JSON; result: pass.
- Verified the non-`course.json` member bytes, including `README.txt`, were preserved byte-for-byte during repackaging.
- Confirmed no question IDs around `202018` are present; no such ID required special handling.

## Changes by question ID

No retained question content was rewritten. The only content change was removal of the following unusable extract-dependent questions:

- `ce202001` — 2020 Question 1 composite; all four parts depend on the withheld Young Style extract.
- `ce202002` — 2020 Question 2; depends on the withheld Young Style extract.
- `ce202101` — 2021 Question 1 composite; all four parts depend on the withheld extract.
- `ce202102` — 2021 Question 2; depends on the withheld extract.
- `ce202201` — 2022 Question 1 composite; all four parts depend on the withheld extract.
- `ce202202` — 2022 Question 2; depends on the withheld extract.
- `ce202301` — 2023 Question 1 composite; all four parts depend on the withheld extract.
- `ce202302` — 2023 Question 2; depends on the withheld extract.
- `ce202401` — 2024 Question 1 composite; all four parts depend on the withheld extract.
- `ce202402` — 2024 Question 2; depends on the withheld extract.
- `ce202501` — 2025 Question 1 composite; all five parts depend on the withheld extract.
- `ce202502` — 2025 Question 2; depends on the withheld extract.

The removed Question 1 parts also contained the literal solution placeholder “Published sample answer: see the marking guide for this part.” Since all such parts belonged to the removed extract-dependent composites, no placeholder solution text remains in the shipped bundle. Historical committed versions were inspected for this exact bundle and confirmed that the existing marking criteria were already present; they did not provide the missing film extract or sample answers.

## Retained questions

The retained IDs are `ce202003`, `ce202004`, `ce202103`, `ce202104`, `ce202203`, `ce202204`, `ce202303`, `ce202304`, `ce202403`, `ce202404`, `ce202503`, and `ce202504`. These are writing tasks with recoverable Chinese and English instructions, generic but usable solution guidance, criteria with mark bands consistent with 10- or 15-mark allocations, valid syllabus classifications, and valid tags.

## Unresolved blockers

The source film extracts and detailed published sample answers/marking guides for the removed extract-dependent questions are not present in the bundle or checked-in Chinese Extension-specific source artifacts. Restoring those questions requires obtaining and packaging permissible source material and/or the official marking guides. The removed questions are therefore intentionally not represented in the shipped bundle rather than being repaired speculatively.

No unresolved blocker remains for the 12 retained questions under the checks above.

## Validation result

**PASS** for the repaired bundle: valid ZIP, valid JSON, preserved non-course ZIP member bytes, no retained empty stems, no invalid classifications or tags, no marks mismatches, no prohibited placeholders, no MCQs with option defects, repository quality-rule self-test passed, and existing review-tool dry-run reported no additional changes.
