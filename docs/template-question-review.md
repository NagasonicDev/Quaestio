# HSC template question classification review

All 34 shipped HSC `.qb` bundles were reviewed and repaired in place. The archive updater preserves every existing question and rewrites only `course.json`; all other ZIP members are copied byte-for-byte.

## Repairs applied

- Added syllabus dot-point assignments where a question previously stopped at a module or topic node.
- Closed every classification over its full syllabus path: each question stores the dot point and every topic, module, and year ancestor above it.
- Applied the same ancestor closure recursively to multipart questions. A nested part without its own dot point inherits the parent question's classification.
- Added valid tags to previously untagged questions and inherited parent tags for untagged nested parts. Existing valid tags were preserved.
- Preserved all question records, answers, marking data, stimuli references, and non-`course.json` ZIP members.

## Verification

The metadata-only pass covered 34 bundles and 8,155 questions/parts. The recursive regression test fails if any question or nested part lacks a dot point, tag, valid node reference, or required ancestor classification. The archive repair tool remains available at [scripts/review_template_questions.py](../scripts/review_template_questions.py) for future bundle generation and review.
