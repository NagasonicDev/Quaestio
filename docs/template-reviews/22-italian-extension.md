# Italian Extension Template Quality Review

- **Template:** `italian-extension`
- **Bundle reviewed:** `frontend/public/templates/hsc/italian-extension/italian-extension.qb`
- **Review date:** 2026-12-12
- **Disposition:** No content repair or removal was defensible or necessary. The shipped bundle was not modified.

## Scope and evidence

This review was restricted to the single Italian Extension bundle named above. I inspected the bundle's `course.json` and `README.txt` members, and used the repository conventions and tooling in:

- `scripts/review_template_questions.py`
- `scripts/question_import/audit_qbx.py`
- `scripts/question_import/quality_rules.py`
- `scripts/question_import/text_clean.py`
- `docs/template-quality-report.md`
- `docs/template-import-process.md`

No Italian Extension source/import artifacts were present under the repository's `imports/`, `exams/`, `work/`, or `.opencode/skills/` paths. No other template bundle was inspected or changed.

## Counts and structural inventory

| Measure | Before | After | Notes |
|---|---:|---:|---|
| Top-level questions | 24 | 24 | 2020–2025, four questions per year |
| Recursive parts | 24 | 24 | Each text-analysis question has parts (a)–(d) |
| Recursive leaf questions/parts | 42 | 42 | All leaves have substantive prompts |
| Questions repaired | 0 | — | No safe repair indicated |
| Questions removed | 0 | — | No unusable record found |
| MCQs | 0 | 0 | No MCQ option/correct-answer audit was applicable |
| Stimuli | 0 | 0 | No stimulus records in the bundle |
| `202018`-style IDs | 0 | 0 | No question ID containing `202018` was present |

The 24 top-level IDs are the expected year/question sequence:
`2020-hsc-italian-extension01` through `04`, the corresponding `2021`, `2022`, `2023`, `2024`, and `2025` IDs.

## Checks performed

### Question usability and prose

- Recursively inspected every top-level question and part.
- Confirmed every leaf has a non-empty readable prompt with a clear command, question, or writing task.
- Checked body, answer, solution, and marking-criteria text for PDF furniture, copied question headers, page markers, dot leaders, OCR/page merges, duplicated question numbering, and broken formatting.
- Checked for source placeholders including `see exam paper`, `refer to exam paper`, and `options and diagrams appear in the exam paper`.
- No such defect was found.
- The text-analysis questions explicitly disclose that prescribed extracts are omitted for copyright reasons and provide usable cue-based prompts; this is source context, not an instruction to consult an unavailable exam paper.

### Answers, solutions, and marking

- All 42 recursive leaves contain solution content.
- Composite top-level questions intentionally keep answer/solution content on their parts; their 24 part sets contain the usable model solutions.
- All 48 audited marking-criteria blocks contain explicit mark allocations.
- Composite marks equal the sum of their child-part marks.
- No leaf lacks both answer and solution content.

### Classification and metadata

- Checked node-code, node-ID, and node-name arrays recursively against the course node graph.
- Checked classification-array lengths and valid tags against the course metadata.
- No invalid or missing classification metadata was found.
- No duplicate top-level question IDs were found; part records correctly use part labels without independent question IDs in this export schema.

### MCQ-specific checks

There are no `multiple_choice` records, so the exactly-one-correct-option and answer-letter checks are vacuously not applicable. No MCQ options were invented or altered.

### Repository review tooling

- Ran the exact `repair_bundle(..., write=False)` logic from `scripts/review_template_questions.py` against the absolute shipped bundle path: `counts: {}`, `removed: []`.
- The script's full `--root ... --check` wrapper could not be used with a temporary outside-repository root because its report path calculation requires paths under the repository root; the direct read-only engine invocation succeeded and did not write the bundle.
- `scripts/question_import/audit_qbx.py` targets the older `questions.json`/`.qbx` format and is not schema-compatible with this shipped `course.json`/`.qb` bundle, so it was not used as a pass/fail validator for this artifact.
- `scripts/question_import/quality_rules.py` and `scripts/question_import/text_clean.py` were reviewed and their relevant checks were applied by the repository review engine and the strict bundle-local audit.

### Strict bundle-local validation

A temporary read-only recursive checker validated:

- JSON parsing and ZIP readability;
- 24 top-level questions, 24 recursive parts, and 42 leaves;
- non-empty leaf stems;
- marks equal to child sums for composites;
- valid node codes, node IDs, classification-array lengths, and tags;
- 48 allocated marking-criteria entries;
- 42 leaf solutions and no leaf without answer/solution content;
- no source placeholders or page furniture;
- no MCQ integrity violations;
- no duplicate non-null question IDs;
- preservation of the ZIP member inventory and non-JSON asset/member bytes.

Result: **exit 0, zero issues**.

### ZIP preservation

The bundle contains exactly two members: `course.json` and `README.txt`. Since no repair was needed, the shipped archive was left byte-for-byte untouched. Baseline SHA-256 hashes recorded during review were:

- `course.json`: `9b7adaee1efdd63f65f2cdc8543768a1f7d1792fcc668b7919a57a79c8ac8554`
- `README.txt`: `290f1b200ff2ce671a9ca2bb2b57b93268e2e3949e584414fd3c714af0ea147`

## Changes by question ID

None. Every question ID and every recursive part was retained unchanged. No answer, solution, marking criterion, option, classification, tag, or asset byte was changed.

## Removals and reasons

None. No record met the repository review script's missing/placeholder-source or incomplete-recursive-content removal criteria. Removing any question would have been unjustified because all prompts and model solutions are usable from the shipped content.

## Unresolved blockers and limitations

1. The prescribed literary/film extracts are not included in the bundle because the content states they are omitted for copyright reasons. This limits independent verification against the full source extract, but the learner-facing prompts, cues, model solutions, and marking criteria are present and do not direct the learner to an unavailable paper.
2. No checked-in Italian Extension source/import artifacts were available for cross-source comparison. No repair was attempted because there was no recoverable evidence requiring one.

There are no remaining structural or learner-usability blockers identified in the bundle itself.
