# Legal Studies (2009) template review

**Bundle:** `frontend/public/templates/hsc/legal-studies-2009/legal-studies-2009.qb`  
**Review date:** 2026-12-12  
**Reviewer scope:** This review inspected only the specified `legal-studies-2009` bundle and legal-studies-2009-specific repository history or source paths. No other template bundle was inspected or edited.

## Result

The shipped bundle contains zero questions. It is a valid ZIP with `course.json` and `README.txt`, and its JSON is parseable and structurally consistent with an empty course question set. No content repair is safe because no current question data or checked-in source artifact exists from which to reconstruct learner-usable stems, options, answers, solutions, or marking criteria.

The bundle was left unchanged. No ZIP members were repacked, no asset bytes were changed, and no source material was overwritten.

| Measure | Before | After |
| --- | ---: | ---: |
| Top-level questions | 0 | 0 |
| Recursive parts | 0 | 0 |
| Repaired questions | 0 | 0 |
| Removed current questions | 0 | 0 |
| Stimuli | 0 | 0 |
| MCQs | 0 | 0 |

## Checks performed

- Read the target ZIP member list and verified that it contains only `course.json` and `README.txt`.
- Parsed `course.json` and checked the course ID (`legal-studies-2009`), required top-level arrays, and export schema version (`4`).
- Confirmed that `questions`, `stimuli`, and `question_stimuli` are empty lists.
- Ran the repository `review_template_questions.py` repair logic directly against the target bundle in read-only mode. It reported no changes and no removals for the current bundle.
- Ran `scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran Python JSON parsing and `python -m json.tool`; both passed.
- Ran ZIP integrity testing with `ZipFile.testzip()`; passed.
- Verified the ZIP member order and member bytes. The recorded SHA-256 values are `course.json`: `5b38fc06ee150cb8739d99e369859f2870aede9cdd426aa5dc03197681edb25c`; `README.txt`: `448991046d63ca611343cee5954f980647838800cf4e85fd32405c2523a0e9bd`.
- Checked for legal-studies-2009-specific files under `imports/`, `exams/`, `work/`, and `.opencode/`; none were present.
- Checked the target bundle's own Git history for recoverable content. The current and three later revisions contain zero questions. The older `584dff2` revision contains 186 records, but those records are not usable source content, as described below.
- Checked for IDs or content around `202018`; none were present. Biology-style malformed-question checks were not applicable because this legal-studies bundle has no question records.

## Historical content rejected

The only recoverable historical question set is the target bundle at commit `584dff2`. It contains 186 records across 2020–2025: 120 multiple-choice questions, 18 short-answer questions, and 48 extended-response questions. The repository review logic classifies all 186 as `missing_or_placeholder_source`.

The historical records use bodies such as “Multiple-choice question 1 from the 2020 HSC Legal Studies (2009) examination (see official exam paper).” They do not contain the actual question stems. The MCQ records contain answer letters but no usable option sets. The written-response records likewise point to the official paper rather than providing a student-facing prompt. Restoring these records would expose learners to unusable questions and would require inventing stems, options, answers, solutions, or marking guidance. They were therefore not restored.

Historical IDs rejected by year were `ls09_2020_q01`–`ls09_2020_q31`, `ls09_2021_q01`–`ls09_2021_q31`, `ls09_2022_q01`–`ls09_2022_q31`, `ls09_2023_q01`–`ls09_2023_q31`, `ls09_2024_q01`–`ls09_2024_q31`, and `ls09_2025_q01`–`ls09_2025_q31`. These are not removals from the current shipped bundle; the current bundle already contains none of them.

## Changes by question ID

None. The current bundle has no question IDs, so no question or part could be repaired without fabricating content.

## Removals

No current question was removed (`removed_questions: 0`). The 186 historical records were not imported because each is a source placeholder and lacks the underlying exam content. The repository review logic independently confirms that retaining them would result in 186 placeholder removals.

## Unresolved blocker

The template is empty and has no checked-in legal-studies-2009 paper or marking-guideline source. A future content import must provide the official question papers and marking guidelines, then reconstruct and validate each stem, MCQ option set, unique correct answer, answer/solution, marks, marking criteria, and classification metadata before adding questions to this shipped bundle.

## Validation summary

All available target-only structural checks passed for the unchanged empty bundle. The quality review cannot pass the learner-usability goal because there are no questions to audit and no source from which to safely create them. The bundle remains a valid empty course container rather than a usable question bank.
