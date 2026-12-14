# Mathematics: split unrelated parts into separate questions

Date: 2026-12-14
Status: approved goal, in progress (scan → apply → verify)

## Why

NSW Mathematics exams group parts under one printed question number for
paper layout, not because the parts depend on each other. Early questions
in particular are grab-bags: (a) is coordinate geometry, (b) is
differentiation, (c) is indices, (d) is integration, (e) is an inequality —
a common stem that is just “answer these”. In Quaestio that whole group is
one stored question with nested parts whose classification, tags and
difficulty are silently dropped (parts carry no classification of their
own; only the parent is tagged). One parent classification must cover
several unrelated topics, so tagging is necessarily wrong, and practice /
test generation can only ever serve the whole grab-bag at once.

Goal: every part that is **not related** to its siblings becomes its own
top-level question in the four shipped mathematics templates, cleanly
separated — no part letters, no “part (a)” references — so the follow-up
re-tagging pass can classify each question accurately on its own topic.

## Scope

In scope (the shipped templates; these are the bundles users install):

| Template | File | Top-level | With parts |
|---|---|---:|---:|
| Mathematics Advanced | `frontend/public/templates/hsc/mathematics-advanced/mathematics-advanced.qb` | 191 | 69 |
| Mathematics Standard | `frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb` | 364 | 118 |
| Mathematics Extension 1 | `frontend/public/templates/hsc/mathematics-extension-1/mathematics-extension-1.qb` | 997 | 336 |
| Mathematics Extension 2 | `frontend/public/templates/hsc/mathematics-extension-2/mathematics-extension-2.qb` | 1555 | 678 |

Counts above are pre-split. Each `.qb` is a zip whose `course.json`
carries `questions`; applying the split edits that file in place inside
the zip and leaves every asset entry byte-identical.

Out of scope:

- Re-tagging / reclassification itself. Promoted questions temporarily
  inherit the parent’s node codes, tags and difficulty and are marked
  `classification_confidence: "low"` so the later re-tag pass can find
  them. (A parent’s tags are the only fallback available; inventing a
  new classification during the split would mix two passes.)
- Non-mathematics templates.
- The staged `.qbx` sources under `imports/mathematics-*/hsc/`. They are
  a partial official rebuild with different ids (`ma2020…` vs shipped
  `adv2020…`); rebuilding the shipped bundles from them would lose the
  trial/solved-paper questions that make up most of Extension 1/2
  (e.g. 913 of 997 Ext 1 questions). **Risk recorded:** a future rebuild
  from those `.qbx` files would revert the official-paper subset; the
  split must be re-applied (or the `.qbx` sources split) at that point.
- Changing marks, solutions, marking criteria content, figures or
  wording beyond removing part-letter artefacts (below).

## What counts as “unrelated” (the split rule)

Decisions are made per **immediate part of a top-level question**
(label path such as `a`, `d`). A part’s own subtree (its `i`/`ii`
subparts) travels with it: subparts that genuinely build on the part
stay nested under the promoted question. Only if a part is a mere
container (“For $12\cos\theta+16\sin\theta$:”) whose subparts are
unrelated to *each other* may the decision instead promote its subparts.

Promote a part to a separate top-level question only when **all** hold:

1. **No data dependency.** It does not need the parent stem’s figure,
   graph, table, diagram, data set or defined variables — or those can
   be copied into its body verbatim and it then stands alone (a shared
   diagram copied in full is allowed; a result/answer from a sibling is
   not).
2. **No sequential dependency.** It does not use, extend or refer to
   another part’s result (“hence”, “using your answer to (b)”, “from
   the graph in (a)”, “the function $P$ in part (c)”). Any such wording
   means keep it with that sibling group.
3. **Self-contained assessment.** Its body, solution and marking
   criteria make sense with no knowledge of the other parts. The
   parent’s remaining “answer the following” framing is not content.

Keep nested when in doubt. The expensive error is splitting a genuine
sequence (the student cannot answer (b) without (a)); leaving a
grab-bag alone only defers a tagging inaccuracy. Related subgroups stay
together as a reduced multipart question: e.g. parts (a)–(c) share one
fish-population table and stay, while an unrelated (d) leaves.

Worked examples from the templates:

- Ext 1 grab-bag: (a) divide $AB$ in ratio $3{:}2$, (b) differentiate
  $\log_e(x^3+1)$, (c) simplify indices, (d) evaluate an integral,
  (e) solve an inequality → **split all five**.
- Standard: “Consider the triangle shown. (a) Find $q$. (b) Find $x$.”
  → **keep** (one diagram, one topic).
- Advanced tanks (shared two-tank stem; (b) reuses the (a) scenario,
  (c) asks when total volume is 1000 L) → **keep**.

## What a promoted question looks like

Mechanical, script-applied rules (no hand-edited bundles):

- New top-level entry copied from the part; `parts` keeps the part’s own
  genuine subparts, otherwise `[]`.
- `part_label` removed. Body/solution/criteria text scrubbed of
  part-letter artefacts: leading `(a)` / `a)` markers, “in part (b)”,
  “from part (a)” and similar remnants deleted or neutralised. If
  scrubbing would require inventing content, the part was dependent —
  do not split it. A promoted question must contain **no** “a)”, “(b)”
  style reference to its old siblings (genuine mathematical uses such
  as point labels $A$, $B$ are not part letters).
- Parent stem blocks are copied into the promoted body only when the
  part genuinely needs that context (shared diagram/table sentence);
  a generic “Evaluate the following” framing is dropped.
- `question_id`: derived from the parent id plus the label
  (`adv2020q11` + `b` → `adv2020q11-b`), de-duplicated; never collides
  with an existing id. `parent_question_id: null`.
  `source.original_question_no` is preserved (it records the printed
  paper), plus the source name/year/institution.
- `marks` unchanged. The parent (if any parts remain) keeps
  `marks` = sum of remaining immediate parts, and its marking criteria
  are rebuilt to one line per remaining child. If no parts remain, the
  parent entry is removed (all parts promoted). If exactly the parent
  stem was the question and one part remains with the stem, the parent
  stays multipart only if it still has ≥2 related parts; a single
  remaining part is promoted too and the stem copied as needed.
- Classification/tags/difficulty/type inherited from the parent;
  `classification_confidence` set to `"low"` (re-tag pending).
  `type_key` from the part if present, else the parent’s. An MCQ part
  (options present) is always promoted with its options — MCQs must
  never be parts.
- Assets declared on the part stay on it; assets declared only on the
  parent but referenced from the part’s blocks are copied to the
  promoted question’s `assets` (bytes live once in the zip).
- Order: promoted questions take the parent’s position, in printed
  part order, before/after any reduced parent according to the first
  remaining part’s position.

## Course skill generator instruction

A dedicated agent adds this same rule to the shared generator workflow
(`scripts/question_import/WORKFLOW.md`, which `scripts/skill_render.py`
embeds in every generated course skill) so future imports split
unrelated mathematics parts at capture time: strengthen §5 (Parts) with
the dependency test above, the no-part-letter requirement for separated
questions, and a guardrail phrase in `skill_render.py`’s
`REQUIRED_WORKFLOW_GUARDRAILS` so the generator refuses to drop the
rule. Existing courses are not re-rendered by this change.

## Approaches considered

1. **Decision pass + deterministic apply script (chosen).** Subagents
   judge related/unrelated per part from a text digest; a script
   applies only mechanical promotion/scrubbing. Splits are auditable
   per part, reversible from git, and never hand-edit a zip.
2. Rebuild templates from `imports/mathematics-*/hsc/*.qbx`.
   Rejected: loses most Extension 1/2 questions and the ids diverge.
3. Keep multipart shape, just multi-tag the parent. Rejected: parts
   still cannot be practised, served or tagged individually — the
   actual user problem.

## Parallel scan plan (max 8 agents at a time)

1. This document.
2. Extract a compact text digest of every top-level question that has
   parts (parent stem, each part’s label/marks/body/subparts, criteria)
   per course, chunked into files of ~50 questions under
   `work/maths-split/`.
3. Scan agents (batched, ≤8 concurrent) read one chunk each and write a
   decisions file: per question, per immediate part — `split` or
   `keep`, with a one-line reason (dependency / none). One agent in the
   first batch updates the course skill generator instead of scanning.
4. Apply script promotes split parts across all four `.qb` files.
5. Verify (below), then record outcomes in this document.

## Verification

- Marks conservation: for every original question, sum of leaf marks
  before = sum after; reduced parents’ marks = sum of remaining parts.
- Ids: all top-level ids unique; promoted ids follow the derivation
  rule; no promoted question retains a `part_label`.
- Artefact scan: no promoted body/solution/criteria matches a leading
  part marker or “part (a|b|…)” reference.
- Assets: every `asset_path` referenced still exists in the zip;
  asset entry count/bytes unchanged.
- Bundle validation: each rebuilt `.qb` re-opens, `course.json` parses,
  question counts match the apply report, and the template validator’s
  rules (positive integer marks, MCQ exactly one correct option) hold
  for every node.
- `python scripts/question_import/quality_rules.py` self-test and
  `scripts/test_skill_render.py` still pass; `skill_render.py --check`
  on one mathematics skill shows the new workflow text is picked up.

## Risks

- Semantic judgement calls on borderline parts (same diagram, different
  skill — e.g. triangle parts (a) find side, (b) find angle). Rule:
  shared diagram alone does not force keeping *unless* a part needs the
  other’s result; agents must state the dependency explicitly.
- The `.qbx` rebuild divergence noted under Scope.
- Promoted questions temporarily carry the parent’s (possibly wrong)
  classification until re-tagging; `"low"` confidence flags them.

## Outcomes (2026-12-14)

Scan: 28 parallel agents (max 8 concurrent) + 1 generator agent.
1,201 multipart questions reviewed; 3,497 decisions (3,376 split,
26 split_subparts, 92 keep, 10 need_stem) validated against the
manifest with 0 invalid / 0 duplicate. Manual fixes before apply:
3 keep→split flips, 3 added stem-copy splits, 2 unsplits where a
kept part depended on a split sibling, need_stem on 22 stem-bound
sole-remaining keeps; final decisions file has 35 need_stem rows.

Applied to the four shipped `.qb` files (only `course.json` changed
in each zip; all other entries byte-identical):

| Course | Top-level before | after | Promoted |
|---|---|---|---|
| Advanced | 191 | 192 | 12 |
| Standard | 364 | 368 | 8 |
| Extension 1 | 997 | 2,011 | 1,364 |
| Extension 2 | 1,555 | 3,070 | 2,146 |

Totals: 3,463 splits, 25 split_subparts, 31 reduced parents,
929 dissolved parents, 527 untouched multipart parts.

Verification (independent re-read vs pre-apply backup):
- Leaf marks conserved exactly in all four courses
  (600 / 950 / 5,380 / 10,303); apply report marks_mismatches [].
- 0 duplicate ids; 0 top-level part_label; 0 promoted bodies with
  leading part artefacts (double-marker bodies like "(a) (i) …"
  fixed by looping the strip).
- Zip integrity clean; entry sets identical; unresolved asset refs
  unchanged (27 pre-existing in Extension 2, 0 new).
- Tests: `test_skill_render.py` ok; frontend `test:templates` (11),
  `test:template-classifications` (4), `test:question-ids` (6),
  `test:import-ids` (2), `test:schema` (5) pass; `npm run build`
  passes. Full frontend suite not run.

Generator: WORKFLOW.md §5 now teaches the unrelated-parts rule;
`skill_render.py` guardrail phrase "unrelated parts" enforced by
test. Generated course skills not regenerated (stale until next
skill generation run).

Pre-existing source gaps found (not caused by this change; figures
missing in the shipped `.qb` data itself):
me1-baulkham-hills-2013-11(d) graph, me1-north-sydney-boys-2018-14(d)
shaded area, abbotsleigh202513(d) vertices, q15-4(c) tetrahedron
placement, q14-9(d)(i) limit expression, me1-ascham-2021-13(c)
hexagon diagram.

Next step remains the deferred re-tagging pass over the 3,530
promoted questions (`classification_confidence = "low"`).

## Outcomes: re-tagging pass (2026-12-14)

All 5,641 top-level maths questions reclassified from scratch by
23 scan agents plus a 14-agent forced-dot follow-up: topic tags
(1-3 from each course vocabulary, type tag prepended by the apply
script) and syllabus nodes with 1-3 dot chains per question
(multiple dot points allowed; 1,319 questions carry more than one).
Final confidence: high 2,976 / medium 1,710 / low 955.
97 questions tagged `action_required` (broken/garbled as stored).

969 questions had no fitting dot in their course tree (mainly:
no circle-geometry dot in Extension 1/2, no SHM, graph
sketching/transformations, Extension 2 volumes/conics, Advanced/
Standard regression). The shipped-template invariant
(`frontend/tests/templateClassifications.test.mjs`) requires a dot
point on every question, so these received a forced best-fit dot
under their chosen topic — mostly low confidence, treat as
placeholders pending a nodes-tree fix upstream.

Verification: apply report 0 invalid / 0 missing; independent
verify vs pre-retag backup ALL OK (only tags/node_*/
classification_confidence changed, only course.json in each zip);
frontend test:templates (11), test:template-classifications (4),
test:question-ids (6), test:schema (5) pass; npm run build passes.

Skipped: part-level tags/nodes inside retained multipart questions
were not rewritten (top-level carries browsing classification);
full frontend suite not run. Tool: `scripts/retag_maths.py`;
work products under `work/maths-retag/`.
