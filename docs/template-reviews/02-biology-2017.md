# Biology 2017 template quality review

## Scope

Reviewed only `/home/ubuntu/quaestio/frontend/public/templates/hsc/biology-2017/biology-2017.qb`. The ZIP contained `course.json` and `README.txt`; no other bundle, application code, source paper, marking-guideline artifact, or Biology import artifact was inspected or changed. `README.txt` remained byte-identical (SHA-256 `bf6a0f9c1ef23d361cfca583d41a1866a15dca417feaf49f700aef08a31531af`).

The attached snapshot contained **201 top-level questions and 219 recursive question/part records**. The audit retained **151 top-level questions and 169 recursive records**, including 18 multipart parts, before the newer source-backed GitHub version was reconciled.

## Checks performed

- Read and applied the repository conventions in `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, `docs/template-quality-report.md`, and `docs/template-import-process.md`.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran the repository reviewer directly against this bundle in preview mode before writing and again after writing. Final result: zero proposed changes and zero removals.
- Recursively checked every retained top-level question and part for non-empty readable stems, answer/solution content, marking criteria, marks/part totals, MCQ option completeness, exactly one correct option, answer-letter alignment, valid node codes/tags, unique IDs, correct parent links, and absence of quality-rule text defects.
- Checked for source placeholders, generic unreconstructed MCQ options, filename/image placeholders, copied question headers, page furniture, dot leaders, page markers, and malformed formatting in text/heading blocks.
- Focused specifically on IDs around `202018`; `biology-2017-bio202018` had an option containing the filename `genealogy-database-to-id-suspect-in-double-homicide/` rather than answer content and was removed.
- Repacked only after JSON validation. ZIP member names remained `course.json` and `README.txt`; non-`course.json` bytes were preserved.

## Repairs

### Deterministic part-ID repairs: 18 parts

The source bundle used the duplicate ID `biology-2017-undefined` for multipart parts. These IDs were recoverable from their parent question ID and part label, so they were changed as follows; each part also received its correct `parent_question_id`:

- `biology-2017-qhsc202522`: parts `a`, `b` → `biology-2017-qhsc202522-part-a`, `biology-2017-qhsc202522-part-b`
- `biology-2017-qhsc202524`: parts `a`, `b` → `biology-2017-qhsc202524-part-a`, `biology-2017-qhsc202524-part-b`
- `biology-2017-qhsc202528`: parts `a`, `b`, `c` → `biology-2017-qhsc202528-part-a`, `biology-2017-qhsc202528-part-b`, `biology-2017-qhsc202528-part-c`
- `biology-2017-qhsc202529`: parts `a`, `b` → `biology-2017-qhsc202529-part-a`, `biology-2017-qhsc202529-part-b`
- `biology-2017-qhsc202530`: parts `a`, `b` → `biology-2017-qhsc202530-part-a`, `biology-2017-qhsc202530-part-b`
- `biology-2017-qhsc202531`: parts `a`, `b` → `biology-2017-qhsc202531-part-a`, `biology-2017-qhsc202531-part-b`
- `biology-2017-qhsc202533`: parts `a`, `b`, `c` → `biology-2017-qhsc202533-part-a`, `biology-2017-qhsc202533-part-b`, `biology-2017-qhsc202533-part-c`
- `biology-2017-qhsc202534`: parts `a`, `b` → `biology-2017-qhsc202534-part-a`, `biology-2017-qhsc202534-part-b`

No question text, answer, solution, marks, or scientific content was invented or altered.

## Removals

A total of **50 top-level questions** were removed because retaining them would expose a learner to an unusable record and no checked-in source was available for safe reconstruction.

### Empty-stem MCQs: 9

`biology-2017-bio202009`, `biology-2017-bio202010`, `biology-2017-bio202101`, `biology-2017-bio202103`, `biology-2017-bio202106`, `biology-2017-bio202201`, `biology-2017-bio202209`, `biology-2017-bio202217`, and `biology-2017-bio202301` had empty stems. Although their options and keyed answers existed, there was no recoverable question wording in the bundle and no Biology source artifact in the repository.

### Generic/unreconstructed option MCQs: 40

The following had four options represented only by `Option A`–`Option D` or diagram labels, without the actual option content or diagrams: `biology-2017-bio202005`, `biology-2017-bio202007`, `biology-2017-bio202011`, `biology-2017-bio202013`, `biology-2017-bio202014`, `biology-2017-bio202015`, `biology-2017-bio202019`, `biology-2017-bio202020`, `biology-2017-bio202102`, `biology-2017-bio202113`, `biology-2017-bio202118`, `biology-2017-bio202212`, `biology-2017-bio202219`, `biology-2017-bio202220`, `biology-2017-bio202302`, `biology-2017-bio202303`, `biology-2017-bio202304`, `biology-2017-bio202305`, `biology-2017-bio202306`, `biology-2017-bio202307`, `biology-2017-bio202309`, `biology-2017-bio202311`, `biology-2017-bio202312`, `biology-2017-bio202314`, `biology-2017-bio202315`, `biology-2017-bio202317`, `biology-2017-bio202318`, `biology-2017-bio202320`, `biology-2017-bio202404`, `biology-2017-bio202405`, `biology-2017-bio202408`, `biology-2017-bio202415`, `biology-2017-bio202418`, `biology-2017-bio202420`, `biology-2017-qhsc202503`, `biology-2017-qhsc202507`, `biology-2017-qhsc202509`, `biology-2017-qhsc202513`, `biology-2017-qhsc202514`, and `biology-2017-qhsc202518`.

### Filename-placeholder MCQ: 1

`biology-2017-bio202018` was removed because its fourth option contained `D genealogy-database-to-id-suspect-in-double-homicide/`, a source filename placeholder, rather than the option/diagram needed to answer the question. This was the explicitly reviewed 202018-area defect.

## Attached-snapshot validation results

- Final top-level questions: **151** (before: 201).
- Final recursive records: **169** (before: 219).
- Repaired questions/records: **18 parts** with deterministic IDs and parent links.
- Removed top-level questions: **50**.
- Final reviewer preview: counts `{}` and removals `[]`.
- Final recursive quality audit: **0 problems**.
- Final recursive IDs: **169 unique IDs**, no duplicates.
- Empty stems: **0**.
- MCQs: all retained MCQs have four non-empty options, exactly one correct option, and answer text matching the correct letter.
- Marking criteria: present for every retained question/part; marks and multipart totals consistent.
- Classification: all retained node codes and tags valid; multipart parent links valid.
- Source placeholders/generic options: **0 retained**.
- ZIP validation: readable ZIP, valid JSON, preserved `README.txt` bytes; no assets existed in the source ZIP to validate.

## Remaining blockers and caveat

No blocker remains for the retained shipped questions. The only unresolved source limitation is historical: no checked-in Biology source papers or diagrams were available to reconstruct the 50 removed records safely. They should be re-imported only when authoritative source papers/marking guides and required diagrams/options are available; this review deliberately did not fabricate them.

## GitHub main reconciliation

The attached workspace was behind the requested GitHub repository. During the final normal merge, GitHub main restored `biology-2017-bio202018`, but inspection showed that its body and fourth option still contained the filename placeholder `genealogy-database-to-id-suspect-in-double-homicide/`. Because that content remained unusable and no authoritative answer choices or diagram were available, the final audit removed the record again rather than exposing it to learners. The snapshot counts and removal list above describe the original attached version; the final merged bundle has one additional safe removal and is summarized in the index.
