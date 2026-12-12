# Quality review — mathematics-extension-2

## Scope

Reviewed only `frontend/public/templates/hsc/mathematics-extension-2/mathematics-extension-2.qb`. The ZIP contained `course.json`, 14 PNG assets, an assets directory, and `README.txt`; all non-`course.json` member bytes and the member set were preserved.

## Counts

- Before: 96 top-level questions (16 each for 2020–2025).
- After: 94 top-level questions.
- Removed: 2 top-level questions.
- Repaired: 67 question records were affected by safe mechanical cleaning/restoration (including 58 records/parts with OCR control-character substitutions, 9 duplicated 2023 MCQ stems, source/editorial phrase cleanup, and repository cleaner changes); 30 generic solution boilerplate blocks were removed because they were not solutions.
- No question ID containing `202018` was present.

## Checks performed

1. Read and applied the repository conventions in `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, and `scripts/question_import/audit_qbx.py`.
2. Ran `python3 scripts/question_import/quality_rules.py` successfully and compiled the review/audit helpers.
3. Audited every top-level question and recursive part for readable stems, command wording, page furniture, duplicated printed numbers/options, OCR control characters, placeholders, answer/solution presence, marking criteria, marks, MCQ option completeness and exactly-one-correct-answer, classifications, tags, and duplicate IDs.
4. Ran the focused final validator: 94 questions, 50 MCQs, 16 ZIP members, zero structural/content problems; all MCQs have four non-empty options, exactly one correct option, and matching answer letters; classifications/tags are valid; recursive marks sum; no control characters or exam-paper/source placeholders remain.
5. Ran ZIP integrity testing (`ZipFile.testzip`) successfully.
6. Verified every non-`course.json` ZIP member byte is unchanged against the committed original.
7. Re-ran the single-bundle review logic in read-only mode after repair; it is idempotent (`counts={}`, `removed=[]`).

## Changes by question ID

- `q01`, `q07`, `q11/a`, `q11/b`, `q11/d`, `q11/e`, `q11/f`, `q12/a`, `q12/c`, `q12/d`, `q12/e`, `q14/iii`, `q14/iv`, `q15/b`, `q15/c`, `q16/a`, and corresponding affected 2024/2025 recursive parts: restored deterministic OCR substitutions such as form-feed `frac`, backspace `binom`/`bar`, bell `angle`/`arg`, and substitute-character `lambda`.
- `2023-hsc-mathematics-extension-2-q01` through `q09`: removed the duplicated printed question number and printed A–D option transcription from the body, retaining the clean `mcq_options` records.
- 2022, 2023, 2024, and 2025 records with source/editorial wording: removed non-question “Official source…” wording and answer-key boilerplate. Thirty generic “The correct option…” solution blocks were removed; answer letters and correct-option metadata remain.
- All records: applied the repository’s conservative text cleaner; five empty furniture-only blocks were removed.

## Removals and reasons

- `me2202112`: removed because recursive leaf parts `b/i`, `b/ii`, `e/i`, and `e/iii` lacked `marking_criteria`; no checked-in marking guide or source artifact exists from which criteria could be reconstructed safely.
- `me2202115`: removed because recursive leaf part `b/ii` lacked `marking_criteria`; no checked-in marking guide or source artifact exists from which criteria could be reconstructed safely.

Removal was preferred to exposing learners to otherwise answerable questions with incomplete marking guidance. No answers, options, scientific facts, or marking allocations were invented.

## Unresolved blockers

No structural blockers remain in the shipped bundle after the two removals. The source/import artifact directory has no mathematics-extension-2 source or marking-guideline files, so the removed marking criteria could not be recovered. The 30 removed MCQ solution blocks were generic boilerplate rather than usable worked solutions; the questions retain usable stems, options, answer letters, and marking criteria, but no source evidence permitted safe replacement with worked explanations.

## Validation result

PASS for the repaired archive under the focused template audit: JSON parses, ZIP integrity passes, non-course assets are byte-identical, all remaining questions have valid metadata and recursive structure, and no detected placeholder/OCR/furniture defects remain.
