# Mathematics Advanced template review

**Bundle reviewed:** `frontend/public/templates/hsc/mathematics-advanced/mathematics-advanced.qb`  
**Review date:** 2026-12-12  
**Scope:** This review covered only the named Mathematics Advanced bundle. No other template bundle was inspected or edited.

## Result

The bundle remains at **188 top-level questions** and **180 recursive parts**. No question was removed. I repaired recoverable LaTeX/control-character corruption in `course.json`; all non-`course.json` ZIP members and their asset bytes were preserved. The final archive is readable and passes the recursive validation checks below.

## Checks performed

- Loaded and parsed `course.json` from the ZIP and enumerated all 188 questions and all recursive parts.
- Ran `scripts/question_import/quality_rules.py`; its self-test passed.
- Ran `scripts/review_template_questions.py` against an isolated copy of this bundle in dry-run/check logic. It reported no remaining normalisation, placeholder, incomplete-part, classification, tag, or MCQ-boundary repairs.
- Checked every question and part for non-empty readable stems, answer/solution presence at recursive leaves, marking criteria presence, and parent marks equal to the sum of child marks.
- Checked every MCQ for four options, exactly one `is_correct` option, and an answer letter matching that option. The bundle contains 60 MCQs and all passed.
- Checked question-ID uniqueness and duplicate `(year, source, original question number)` combinations. No duplicates were found.
- Checked classification code/ID pairing against the course node graph. All recursive objects passed.
- Checked for source placeholders including `see exam paper`, `refer to exam paper`, and `options and diagrams appear`. None remained.
- Checked for page-furniture phrases, copied question headers, and obvious PDF/OCR residue in the final visible text. No actionable instances remained.
- Checked all text recursively for non-printing characters outside normal line breaks and tabs. Final count: zero.
- Ran ZIP integrity validation with `ZipFile.testzip()`. Result: `None` (no CRC errors).
- Verified that all 50 non-`course.json` ZIP members retained their pre-edit SHA-256 bytes.

## Repair made

The source JSON contained escaped LaTeX commands that had been converted into control characters. These were unambiguous formatting defects, not content changes. I restored the commands in the affected text, option, answer, solution, and marking-criteria strings:

- form-feed + `rac` to `\\frac`;
- bell + `pprox` to `\\approx`;
- bell + `ngle` to `\\angle`;
- backspace + `ar` to `\\bar`;
- carriage-return + `ight` to `\\right`.

The repair touched 78 text fields across 40 top-level question IDs. Affected question IDs were:

`adv2022q5`, `adv2022q6`, `adv2022q12`, `adv2022q13`, `adv2022q15`, `adv2022q16`, `adv2022q17`, `adv2022q18`, `adv2022q20`, `adv2022q23`, `adv2022q28`, `adv2022q30`, `adv2023q17`, `adv2023q18`, `adv2023q20`, `adv2023q22`, `adv2023q32`, `adv2024q5`, `adv2024q6`, `adv2024q22`, `adv2024q24`, `adv2024q27`, `adv2024q29`, `adv2024q30`, `adv2024q31`, `ma2025q05`, `ma2025q07`, `ma2025q11`, `ma2025q12`, `ma2025q15`, `ma2025q16`, `ma2025q17`, `ma2025q18`, `ma2025q19`, `ma2025q22`, `ma2025q25`, `ma2025q26`, `ma2025q27`, `ma2025q28`, `ma2025q29`.

No mathematical answer, option, marking allocation, classification, asset, or source fact was invented or altered.

## Removals

None. The reviewer found no source-placeholder question, empty recursive question, or incomplete leaf that required removal.

## Question ID 202018 check

No question ID or source content containing `202018` was present in this bundle. The complete question-ID and source-number checks found no related malformed record.

## Remaining blockers

None identified after repair. The bundle has no remaining structural, placeholder, MCQ, classification, answer/solution, marking-criteria, or non-printing-character blocker under the checks listed above.

## Final validation summary

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 188 | 188 |
| Recursive parts | 180 | 180 |
| MCQs | 60 | 60 |
| Questions repaired | — | 40 top-level IDs |
| Questions removed | — | 0 |
| Non-printing characters | 92 | 0 |
| Non-`course.json` members changed | — | 0 |
| ZIP integrity errors | — | 0 |
| Reviewer dry-run findings | — | 0 |
