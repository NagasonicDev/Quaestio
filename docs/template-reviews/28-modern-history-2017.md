# Quality review: `modern-history-2017`

- **Bundle reviewed:** `frontend/public/templates/hsc/modern-history-2017/modern-history-2017.qb`
- **Review scope:** only this bundle and its `course.json`; no other template bundle was inspected or edited.
- **Review date:** 2026-12-12
- **Disposition:** blocked; no safe content repair was available from the bundle or checked-in source artifacts.

## Counts

| Measure | Before | After | Result |
|---|---:|---:|---|
| Top-level questions | 125 | 125 | unchanged |
| Nested parts | 10 | 10 | unchanged |
| Total question/part owner records | 135 | 135 | unchanged |
| Repairs | — | 0 | no evidence-backed repair made |
| Removals | — | 0 | no question removed |
| MCQs | 25 | 25 | all structurally valid |
| Empty stems | 0 | 0 | no stem blocker found |
| Empty marking criteria | 135 | 135 | unresolved blocker |

The 125 questions are five sets of 25 for 2014–2018. The ten nested parts are `mh20172014q018/a`, `mh20172014q018/b` through `mh20172018q018/a`, `mh20172018q018/b`.

## Checks performed

1. Read the bundle ZIP and recursively inspected `course.json`, including all top-level questions and nested parts. The ZIP contains exactly `course.json` and `README.txt`; no assets or source files were altered.
2. Ran the repository quality-rule self-test: `python3 scripts/question_import/quality_rules.py` — **passed**.
3. Ran the repository `review_template_questions.py` logic selectively against this single archive in dry-run mode (rather than invoking its all-template root walk). It reported no mechanical cleaning, placeholder removal, incomplete-content removal, classification repair, or other automatic repair candidates.
4. Checked every body/stem for non-empty readable text, printed question headers, page furniture, dot leaders, page markers, source-paper placeholders, and replacement characters. **No hits; 0 empty stems.**
5. Checked all 25 MCQs for four options, exactly one `is_correct` option, and answer-letter agreement. **25/25 passed.**
6. Checked question IDs for duplicates. **No duplicate IDs.**
7. Checked classification codes against the 851 course nodes, tags against the course tag list, and `node_codes`/`node_ids` pairings. **0 metadata defects.**
8. Checked answer and solution presence. Written-response leaves have answer/solution content; multipart question 18 records correctly keep response content on their child parts rather than the container.
9. Checked JSON parse and JSON round-trip. **Passed.**
10. Confirmed the checked-in repository contains no recoverable Modern History paper or marking-guideline artifact for this template (`find imports exams work ...` returned no relevant source path).
11. Recorded archive member SHA-256 values before any possible write. Since no write was performed, the original archive remains byte-for-byte unchanged:
    - `course.json`: `157b57b95fa63fb1b6c8a390a6f6e71d75a745e567ff5df3dad5df4c0fa731ed`
    - `README.txt`: `282e5d1af79fc261c72b2eb15a58847d29496266e1a0e88a20cb9863ed4c4177`

## Changes by question ID

None. The bundle was not repacked because every potential content change would have required inventing marking-guide content not present in the available evidence. No source material was overwritten.

## Removals and reasons

None. The questions have readable stems and usable answer/solution content, and no question met the repository review script's safe-removal conditions (missing/placeholder source or incomplete recursive content). Removing all or part of this otherwise answerable bank solely because its marking criteria are absent would discard recoverable questions without improving evidence quality.

## Unresolved blocker

Every one of the 135 question/part owner records has an empty `marking_criteria` array. This includes all 125 top-level questions and the ten `q018/a` and `q018/b` parts. The repository's strict import audit convention treats missing marking criteria as a defect, and the requested review explicitly requires marking criteria consistent with marks. The source papers/marking guidelines needed to reconstruct those criteria are not available in the checked-in source tree or in the bundle.

It is not safe to synthesize criteria such as generic “award up to N marks” text: that would fabricate assessment guidance and could misrepresent the official standard, especially for 7-, 8-, 10-, 15-, and 25-mark responses. The blocker therefore remains rather than being hidden by a speculative repair.

## Validation result

Structural/content validation passed for stems, MCQs, IDs, classifications, tags, JSON shape, and ZIP preservation. The only detected quality issue is the 135 missing marking-criteria records. No application code, other template bundle, source material, commit, or push was changed.
