# Health and Movement Science template review

## Result

The shipped bundle contains no questions. It is structurally a valid course bundle, but it is not learner-usable as a question bank because no question content has been imported. No content was invented, and the bundle was not rewritten.

- **Bundle:** `frontend/public/templates/hsc/health-and-movement-science/health-and-movement-science.qb`
- **Questions before:** 0
- **Questions after:** 0
- **Top-level questions repaired:** 0
- **Top-level questions removed:** 0
- **Parts audited:** 0
- **Remaining blocker:** the bundle needs official Health and Movement Science source papers and marking guidelines, followed by question extraction and import.

## Evidence reviewed

I inspected the bundle's `course.json` and `README.txt`. The archive contains only `course.json` and `README.txt`; it has no question assets. The JSON reports 267 syllabus nodes, 8 tags, and 3 question types, but its `questions`, `stimuli`, and `question_stimuli` arrays are all empty.

The repository's subject-specific import directories and exam-source locations contain no Health and Movement Science import bundles or source PDFs. The existing subject difficulty record reports `question_count: 0`, with no changed or unresolved question IDs. The repository-wide template quality report independently lists Health and Movement Science among the empty bundles awaiting source extraction.

## Checks performed

- Read the repository conventions in `docs/template-quality-report.md` and `docs/template-import-process.md`.
- Inspected `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py`.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Compiled the relevant reviewer and validator modules with `python3 -m py_compile`; result: passed.
- Ran `scripts/review_template_questions.py --check` against an isolated in-repository copy of this bundle only; result: `bundles: 1`, `changed: false`, empty totals, and no removals.
- Ran a direct recursive JSON audit over question and part records; result: 0 questions, 0 issues, 0 stimuli, and 0 stimulus links.
- Checked ZIP integrity with `ZipFile.testzip()`; result: `OK`.
- Confirmed the archive contains exactly the expected two members: `course.json` and `README.txt`.
- Confirmed the JSON parses and has `export_schema_version: 4`, course ID `health-and-movement-science`, and course name `Health and Movement Science`.
- Confirmed there are no MCQs, written-response leaves, marking criteria, answers, solutions, placeholders, OCR merges, page furniture, duplicate question numbers, malformed Biology-style questions, or question IDs around `202018` to inspect. These checks are vacuous because the question array is empty.
- Confirmed the shipped bundle was not modified. Its SHA-256 before and after review is `5b3db404c65d2b39c3c3ccac53fef64d73c98b0721417c78f25cb65f4b527278`.

## Changes by question ID

None. There are no question IDs in the bundle. No `course.json` changes were necessary, so the archive was not repacked.

## Removals and reasons

None. There are no question records to remove.

## Unresolved blocker

The bundle cannot be made usable from the available evidence. The course graph is present, but no official or checked-in Health and Movement Science source questions, options, answers, solutions, marking criteria, or stimuli are available in the repository. Adding any question content would require inventing source text or answers. The next import pass should obtain the relevant official HSC papers and marking guidelines, create source-backed question records, and run the subject import audit before repackaging.

## Validation summary

| Validation | Result |
| --- | --- |
| JSON parse and required top-level arrays | Passed; arrays are present and empty |
| ZIP integrity | Passed |
| Repository quality-rules self-test | Passed |
| Reviewer check on isolated bundle | Passed; no proposed changes |
| Direct recursive learner-usability audit | Passed with zero records to assess |
| Asset/member preservation | Passed; no asset members and target archive unchanged |
| Full learner-content completeness | Blocked by empty question array |
