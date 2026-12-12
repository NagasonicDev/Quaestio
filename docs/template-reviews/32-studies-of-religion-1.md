# Quality review: studies-of-religion-1

**Bundle reviewed:** `frontend/public/templates/hsc/studies-of-religion-1/studies-of-religion-1.qb`

**Review date:** 2026-12-12

## Result

The bundle contains 126 top-level questions and 226 recursive question/part nodes. No content was changed and no question was removed. The bundle is structurally usable at the leaf-question level, but 35 written-question records have solution blocks containing only `See marking guidelines.` The corresponding marking-guideline source is not present in the permitted repository scope. Replacing those with invented subject content would be unsafe, so those records remain reported as blockers.

The ten empty-body nodes are composite containers, not answerable leaves. They are the `a` containers in `sor1_2020_q12`–`sor1_2020_q16` and `sor1_2024_q12`–`sor1_2024_q16`; each has child parts carrying the actual prompts. No leaf question has an empty stem.

## Checks performed

- Read only the specified `.qb` bundle. No other template bundle was inspected or edited.
- Listed ZIP members and checked that the bundle contains `course.json` and `README.txt`.
- Recursively inspected every top-level question and part for readable body text, answer/solution content, marking criteria, command wording, and composite/leaf structure.
- Checked for common PDF/OCR defects using the repository conventions in `scripts/question_import/quality_rules.py` and `scripts/question_import/text_clean.py`: printed question headers, page markers, dot leaders, page furniture, `Please turn over`, `Office use only`, `End of paper`, and exam-paper/source placeholders.
- Checked all 60 MCQs for four non-empty options, exactly one `is_correct` option, and answer-letter agreement with the marked option.
- Checked recursive `node_codes`, `node_ids`, and `node_names` lengths and verified every code-to-node-ID pairing against the course node graph.
- Checked marking-criteria presence on all 226 recursive nodes. All nodes have criteria blocks with content.
- Checked multipart mark totals where applicable. No mark-total mismatch was found.
- Checked the special question-ID area requested by the task. The bundle uses IDs such as `sor1_2020_q18`; no separate literal `202018` ID was present. The `sor1_2020_q18` question has a non-empty stem, answer, solution, and criteria.
- Ran `python3 scripts/question_import/quality_rules.py`; result: `quality rules self-test OK`.
- Ran the existing reviewer directly against this single bundle in read-only mode via `repair_bundle(..., write=False)`; result: zero proposed repairs and zero removals.
- Confirmed that the non-JSON member `README.txt` was not rewritten. SHA-256 before/after audit snapshot: `916bcaa8e770a96ccda76518d1d97f2b952c2745d288e2c91d490b6cef608c26`.

The repository's `audit_qbx.py` targets `.qbx` import bundles and requires a separate import schema. This shipped `.qb` bundle has the `course.json` course-template schema rather than that `.qbx` input shape, so that validator was not applied as if it were a `.qbx` file.

## Counts

| Measure | Before | After |
| --- | ---: | ---: |
| Top-level questions | 126 | 126 |
| Recursive question/part nodes | 226 | 226 |
| Answerable leaf parts | 186 | 186 |
| Multiple-choice questions | 60 | 60 |
| Questions with four non-empty MCQ options and one correct answer | 60 | 60 |
| Leaf questions with empty stems | 0 | 0 |
| Leaf questions without answer or solution content | 0 | 0 |
| Nodes with missing marking criteria | 0 | 0 |
| Invalid node-code/node-ID pairings | 0 | 0 |
| PDF/OCR furniture defects found by the audit | 0 | 0 |
| Repairs | 0 | 0 |
| Removals | 0 | 0 |

## Changes by question ID

None. The existing reviewer proposed no safe normalization, classification, boundary, or deletion change for this bundle. The ZIP was therefore left byte-for-byte unchanged.

## Removals and reasons

None. Every recursive leaf had a non-empty stem and answer/solution content. Removing the written questions because their solutions refer to the marking guidelines would discard otherwise usable prompts and answers without source evidence for a replacement. The empty-body nodes are composite containers with usable child parts and were retained.

## Unresolved blockers

1. **35 written-question solution placeholders:** written questions across the six years include a solution block whose text is only `See marking guidelines.` The bundle has short answer summaries for these questions and criteria blocks, but the actual marking-guide content is not embedded. A learner can see the question and a concise answer direction, but cannot use the solution block as a substantive worked solution. The missing marking-guideline source must be supplied before these solutions can be repaired defensibly.
2. **No source artifacts available in scope:** a restricted search for studies-of-religion-1 source/import artifacts found none. No answer, marking guide, option, or scientific/historical fact was fabricated.

## Validation conclusion

The bundle passes the available repository quality-rule self-test and the single-bundle reviewer dry run. Structural, MCQ, classification, marking-criteria, recursive-leaf, and furniture checks found no repairable defect. Delivery status is **audit complete with unresolved source-evidence blockers** because the 35 generic marking-guide references cannot be expanded safely from the bundle alone.
