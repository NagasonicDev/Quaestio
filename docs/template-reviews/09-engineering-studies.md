# Engineering Studies template quality review

- **Template:** `engineering-studies`
- **Bundle:** `frontend/public/templates/hsc/engineering-studies/engineering-studies.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the engineering-studies bundle was inspected or changed. No application code, other template bundle, source artifact, commit, or push was changed.

## Result summary

The bundle was audited recursively and conservatively repaired by removing records whose learner-facing content was irretrievably absent and explicitly deferred to the source exam paper. No question text, answer, marking guide, option, or scientific/mathematical fact was invented.

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 265 | 253 |
| Recursive question/part owners | 413 | 391 |
| Multiple-choice owners | 220 | 208 |
| Unique recursive question IDs | 413 | 391 |
| Non-`course.json` ZIP members | 155 | 155 |

- **Top-level question records removed:** 12
- **Nested parts removed:** 10
- **Question-content repairs:** 0 (no safe prose/content repair was available)
- **Remaining blockers:** None detected by the targeted post-repair audit. The removed records remain dependent on obtaining the original paper artwork/text if they are to be restored in a future source-backed import.

## Checks performed

The following checks were run against this bundle:

1. Inspected the ZIP member list and parsed `course.json`.
2. Read and followed the repository conventions in `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, and `scripts/question_import/audit_qbx.py` usage/documentation.
3. Ran `scripts/review_template_questions.py --check` against an isolated temporary copy containing only this bundle. Result: exit 0, `changed: false`, no pending repairs.
4. Ran `python3 scripts/question_import/quality_rules.py`. Result: `quality rules self-test OK`, exit 0.
5. Recursively checked every remaining question and part for a non-empty stem, source-paper placeholders, page furniture/OCR-style markers, duplicate IDs, valid node IDs, valid tags, MCQ option count, non-empty option content, and exactly one correct MCQ option. Result: 391 owners checked; no targeted issues.
6. Verified JSON parsing after repacking.
7. Compared SHA-256 hashes of all non-`course.json` ZIP members before and after. All 155 non-course members were byte-identical.
8. Specifically searched for question IDs or content referring to `202018`; none were present.

## Changes and removals by question ID

### Removed top-level MCQs

Each of these questions had four option records, but every option was the literal placeholder `Option content preserved in source exam paper.`. The diagrams/text needed to answer them were not recoverable from the bundle, so retaining them would expose a learner to an unusable MCQ.

- `3B5LZ9`
- `NYOL3I`
- `B9V8CW`
- `8YON1S`
- `X5ACZR`
- `9NIBYZ`
- `BHMED3`
- `E56AAG`
- `R53T8S`
- `AK82HW`
- `6VRTYG`
- `P44F6R`

### Removed nested parts

Each part below had a stem equivalent to `Question text preserved in source exam paper; see official HSC exam paper.`, an answer equivalent to `See official HSC marking guidelines.`, and no usable solution. Their one-line marking criteria also deferred to the marking guidelines. They were removed from the listed parent while the parent and its other usable parts were retained.

| Part ID | Parent ID | Reason |
|---|---|---|
| `GKV24P` | `BG767X` | Source-paper question and marking content absent |
| `3E4DFG` | `NNUQ8S` | Source-paper question and marking content absent |
| `53MUUZ` | `7172QP` | Source-paper question and marking content absent |
| `B9PBHD` | `3XNNY7` | Source-paper question and marking content absent |
| `4PPWIH` | `KIS00Q` | Source-paper question and marking content absent |
| `GEJON1` | `KIS00Q` | Source-paper question and marking content absent |
| `CK0YC3` | `D8TV9M` | Source-paper question and marking content absent |
| `8IOYJL` | `8XO66Q` | Source-paper question and marking content absent |
| `PH39Y2` | `L9Y3WR` | Source-paper question and marking content absent |
| `2U1IT7` | `9WWN0N` | Source-paper question and marking content absent |

## Notes on potentially malformed content

The audit found no `202018` IDs or references. One MCQ (`81D35E`) initially appeared to have empty options to a simplistic text-only scan, but its four options are valid equation blocks with LaTeX content and exactly one keyed answer; it was retained. Equation blocks were therefore included as renderable option content in the final audit.

The bundle contains some internal `notes` fields discussing source limitations or verification history. These are not learner-facing stems/options/answers and were not rewritten because doing so would alter review provenance rather than repair question content. No remaining learner-facing question or option contains the targeted `see exam paper`, `question text preserved in source exam paper`, or equivalent source-placeholder wording.

## Validation results

- `review_template_questions.py --check` on isolated engineering-studies copy: **pass** (exit 0; no changes pending).
- `quality_rules.py` self-test: **pass**.
- Final recursive targeted audit: **pass**; 391 owners, 208 MCQs, zero empty stems, zero targeted source placeholders, zero targeted page-furniture markers, zero invalid node IDs, zero invalid tags, zero non-four-option MCQs, zero MCQs with zero or multiple correct answers, and zero empty option contents.
- Post-repack JSON parse: **pass**.
- Non-`course.json` asset/member byte preservation: **pass**, 155/155 members unchanged.

No unresolved learner-facing blocker remains in the shipped bundle after the conservative removals. Restoration of the 22 removed records would require the missing original exam text/diagrams and marking content as authoritative source material.
