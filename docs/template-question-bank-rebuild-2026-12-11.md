# Quaestio template question-bank rebuild

## Published scope

Twenty-five source-backed course banks were rebuilt from the supplied exam papers. The new banks contain 3,822 top-level questions, 1,363 multipart entries, and 220 packaged assets. The 25 course-specific rebuilds are the `.qb` files changed in this commit.

The rebuilt banks passed strict `.qbx` audits. The final `.qb` checks found no missing top-level tags, difficulty values, marks, source identifiers, syllabus dot-point classifications, or classification ancestors. Frontend production build and the full frontend test suite both passed.

The vector STEM diagram handling fix is included in the canonical question-import auditor. It accepts supported diagram presets with object settings and alt text without requiring a raster asset path.

## Source-fidelity limits

The Design and Technology continuation restores the reported figure gaps and passes its strict audit. It did not visually inspect every page for additional unreported figures; full source-fidelity review remains incomplete. Other course-specific source restrictions and low-confidence judgments are recorded in their import and remediation reports.

## Preserved banks

The six excluded templates—Physics, Engineering Studies, and the four Mathematics templates—remain unchanged. Health and Movement Science and Visual Arts also remain unchanged because their source exams were not supplied. All eight banks match the GitHub `main` versions byte-for-byte.

## Biology remains incomplete

Biology (2017) was not rebuilt into the shipped bank. The supplied 2020–2025 papers contain 201 questions: 120 multiple-choice and 81 written-response. The available bundles cover 110 multiple-choice questions and omit 10 MCQs plus all 81 written-response questions. The written-response structure and figures were not verified sufficiently for a safe import, so the pre-existing Biology bank was left untouched rather than replaced with a partial bank.

The six partial Biology bundles pass strict schema audits, but that does not make them source-complete. Their inventory, audit output, and issue report remain in the task workspace.

## Import skills

The tracked [`course-import-skills`](../course-import-skills/README.md) directory supplies 28 generated native `.skill` packages, including skills for the two no-source templates. Excluded Physics, Engineering Studies, and Mathematics templates are not included.
