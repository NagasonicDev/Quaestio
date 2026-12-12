# Chinese Continuers (`chinese-continuers`) template quality review

**Bundle reviewed:** `frontend/public/templates/hsc/chinese-continuers/chinese-continuers.qb`  
**Review date:** 2026-12-12  
**Scope:** This review covered only the named bundle. No other template bundle, application code, source material, or ZIP member was edited.

## Result summary

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 78 | 76 |
| Recursive question/part records | 120 | 111 |
| Top-level questions repaired | 3 |  |
| Top-level questions removed | 2 |  |
| MCQ records | 10 | 10 |
| Recursive records with duplicate IDs | 0 | 0 |

The bundle remains ZIP/schema-compatible and all non-`course.json` member bytes were preserved. The ZIP contains `course.json` and `README.txt`; `README.txt` was verified byte-for-byte unchanged after repacking.

## Checks performed

I inspected `course.json` recursively over every top-level question and part for:

- non-empty readable stems and clear command wording;
- OCR/PDF furniture, duplicated printed numbering, merged formatting, page markers, and dot leaders;
- multiple-choice completeness, exactly one keyed correct option, and answer-letter consistency;
- answer/solution availability and explicit source placeholders;
- marks totals for multipart questions;
- marking-criteria presence/content;
- valid node codes, node IDs, node names, and tags;
- duplicate IDs and the requested `202018` area check;
- ZIP integrity and preservation of non-course assets/members.

Repository evidence consulted: `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, `docs/template-quality-report.md`, and `docs/template-import-process.md`. No checked-in Chinese Continuers source artifact was available under the repository’s `imports/` or `exams/` paths.

## Changes by question ID

### Removed as not defensibly usable

- **`cc2022_q9`** — removed in full. Its three reading-response parts had no answer content, each solution was the explicit placeholder `No published model answer; see marking criteria.`, and the marking-criteria blocks were empty. No source/answer artifact was available from which to reconstruct defensible answers or criteria.
- **`cc2022_q10`** — removed in full for the same reason: all four reading-response parts had no answer content, only the `see marking criteria` placeholder, and empty marking-criteria blocks. The question was therefore not a usable answer-bank record and was not repaired by invention.

Removing the top-level records also removed nine recursive records (the two containers plus seven parts), leaving 111 recursive records.

### Repaired recoverable PDF furniture

- **`cc2023_q9`** — removed the leading printed examination header/instructions (`2023`, `HIGHER SCHOOL CERTIFICATE EXAMINATION`, paper number, course name, section/part labels, and answer-booklet instruction) from the reading stimulus. The Chinese stimulus begins immediately afterward; no stimulus wording was invented or changed.
- **`cc2024_q9`** — removed the equivalent leading printed examination header/instructions, leaving the article stimulus beginning with its title line.
- **`cc2025_q9`** — removed the equivalent leading printed examination header/instructions, leaving the Chinese stimulus beginning with the author’s text.

No other question text, answer, solution, option, asset, classification, tag, or source field was changed.

## Findings after repair

- All 10 MCQs have exactly four non-empty options, exactly one `is_correct` option, and an answer block matching the keyed option letter.
- All remaining top-level questions and parts have non-empty body content where a leaf body is required.
- Multipart marks equal the sum of their child-part marks.
- All remaining question IDs are unique. No ID or source record containing `202018` was present.
- All node codes are present in the course graph; node-code/node-ID arrays remain aligned; tags are within the course’s allowed tag list.
- No remaining text block matched the repository’s checked defects for exam-paper placeholders, `see marking criteria`, page furniture, page markers, question-continuation furniture, or dot-leader answer lines.
- The remaining records retain their existing answers/solutions. Generic writing-task solutions such as `No published model answer; written task assessed by criteria.` are retained because they accurately state the absence of a published model answer and are not a fabricated answer.

## Unresolved blockers

1. **Marking criteria are structurally present but empty across the bundle.** The 111 remaining recursive records have empty marking-criteria text blocks (the pre-existing bundle pattern). Rebuilding mark allocations or criterion wording from absent source marking guidelines would require inventing assessment content, so this review does not fabricate it. This remains a content-quality blocker for criteria-level marking, although marks totals, answer/solution availability, and structural validity pass.
2. `scripts/question_import/audit_qbx.py` is an importer audit for `.qbx` bundles with `questions.json` and an explicit import schema; this shipped `.qb` contains `course.json`, so that validator is not directly applicable. Its relevant rules were applied through the shipped-bundle review logic and the final custom recursive audit.

## Validation results

- `python3 scripts/question_import/quality_rules.py` — **passed** (`quality rules self-test OK`).
- Direct read-only invocation of `review_template_questions.repair_bundle(..., write=False)` on the repaired absolute target bundle — **passed with zero pending changes/removals** (`counts: {}`, `removed: []`).
- Final recursive audit — **passed**: 76 top-level questions, 35 parts, 111 recursive records, zero duplicate IDs, zero MCQ defects, zero classification defects, zero mark mismatches, zero placeholders/furniture/dot leaders.
- ZIP integrity (`ZipFile.testzip()`) — **passed**.
- Non-`course.json` ZIP bytes — **preserved and verified** (`README.txt` unchanged).
- The review script’s CLI was also attempted against an isolated `/tmp` copy; its hardcoded repository-root-relative report path caused a `Path.relative_to` invocation error for an external root. This is a tooling-path limitation, not a bundle validation failure; the script’s core read-only function was run successfully on the actual target.
