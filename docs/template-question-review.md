# HSC template question review

All 34 shipped HSC `.qb` bundles were reviewed and repaired in place. The repair tool is [scripts/review_template_questions.py](../scripts/review_template_questions.py); it is intentionally idempotent and rewrites only `course.json` inside each archive.

## Repairs applied

- Added 346 syllabus dot-point assignments to questions that previously stopped at a module or topic node. Existing valid dot-point assignments were preserved.
- Closed every valid classification over its full syllabus path: each question stores the dot point first, followed by its topic, module, and year ancestors. Nested parts inherit the parent question's classification and tags when they do not have a dot-point assignment of their own.
- Added valid tags to 320 previously untagged questions. Existing valid tags were preserved and invalid tags were discarded.
- Removed page furniture and empty text blocks, including 64 leading exam headers and repeated continuation/office-use furniture.
- Repaired 102 OCR boundary merges in which an MCQ's final option contained the next question's stem and the next question repeated the option.
- Removed 258 records whose source content was not present or was only a placeholder. This includes the 186 Legal Studies placeholder records, the Mathematics Advanced records without a recoverable MCQ stem/options, and incomplete engineering records. The individual IDs and reasons are in [template-question-removals.json](template-question-removals.json). No stems, answers, diagrams, or marking data were invented.
- Preserved all 1,189 non-`course.json` ZIP members byte-for-byte, including bundled assets.

## Source-gap policy

A source-gap record is not a usable practice question. It has therefore been removed from the shipped question bank rather than displayed as “see the official exam paper” with generic options. The Legal Studies template consequently has no questions until the original exam papers are supplied and transcribed; this is preferable to presenting misleading content. The existing empty Health and Movement Science template remains empty for the same source-data reason.

Blank parent bodies that retain non-empty nested parts are intentional multipart structures: the rendered question is carried by the parts. A top-level record was removed only when its complete recursive content was empty, placeholder-only, or contained an unusable leaf.

## Verification

The repair pass is idempotent (`--check` returns clean after a write). A post-repair audit was run across every bundle. Non-JSON ZIP members were compared against the original Git blobs and had no mismatches. `frontend/tests/templateClassifications.test.mjs` checks all 34 bundles recursively and fails if a question lacks a dot point, tag, or required ancestor classification.
