---
name: mathematics-extension-2-question-import
description: Convert exam papers, worksheets and assessments for Mathematics Extension 2 into this question bank's import format. Use when digitising Mathematics Extension 2 source documents, extracting questions with figures, equations, tables and marking guides, classifying them to the course curriculum nodes, or auditing and repairing an existing question bundle. Returns a validated .qbx bundle plus a list of unresolved source issues. Only valid for the Mathematics Extension 2 course.
---

# Mathematics Extension 2 — document-to-question import

Turns source documents into import-ready `.qbx` bundles for **Mathematics Extension 2
only**. Node ids, types, tags and difficulty levels are course-specific and
will not resolve against another course, so never reuse another course's skill.

## Read this first

**`WORKFLOW.md` in this bundle is the contract.** Read it in full before
writing any question data. It covers the full command pipeline, what the
importer keeps and silently discards, extraction and notation rules,
marking-guide format, parts, content blocks, multiple choice, assets, and the
final review. This file only carries what is specific to Mathematics Extension 2.

`import-schema.json` is a **machine reference** — never read it into context,
it lists all 23 nodes. Search it with `scripts/index_nodes.py`, or
`grep` `nodes.txt`.

## Non-negotiables

The mistakes below survive every review because nothing errors on them. Every
row is enforced by `scripts/audit_qbx.py`.

| | |
|---|---|
| `difficulty` | **Required.** Any defined level — a missing or `null` value is rejected. |
| `marks` | **Required on the top-level question.** Without it the question is invisible to the Test Generator. |
| Parts | Preserve every printed level as a nested `parts` array: `b` contains `ii` for printed `(b)(ii)`. Never flatten labels into `b(ii)`. |
| Multiple choice | **Never a part.** Options on a part are dropped. Emit a nested MCQ as its own top-level question with the stem repeated. |
| `marks` | At every level, each container total must equal the sum of its immediate parts. Read printed allocations; never assume an even split. |
| Marking guide | Every question **and every part**. Write the allocation **first**: `"2 marks: …"`, never `"2 marks for …"` — the parser leaves a stray `for` in the criteria column. |
| Answer | Every leaf part needs an `answer` or a `solution`; multipart containers hold neither. A partless `extended_response` needs one too. If no rubric was published, write the rubric yourself. |
| Classification | On the **parent**, never on a part. Always `node_ids` + the matching full path in `node_names` (separator `" / "`); `node_codes` only when every selected node has a code. |
| Body | Never empty, on a parent or a part. |
| Page copy | Transcribe the question, not the page. No printed `Question N` header, `– 3 –` page number, `Please turn over`, `BLANK PAGE`, `Do NOT write in this area`, barcode/centre-number box or copyright footer. |
| Answer space | Every written-response leaf ends with `answer_area` — two lines per mark, minimum two. No dot leaders (`.....`) and no "answer on the lines below" filler. |
| Source only | Never put `See exam paper`, "refer to the exam paper" or a description of missing content in a body. Extract the real text; if it is genuinely unavailable, tag `action_required` and report it. |
| Source ledger | Before writing JSON, ledger every printed question and part with its exact stem, shared context, marks, options, figures/tables and solution location. Reconcile the ledger one-to-one with the final recursive tree. |
| Shared stems | Put every printed lead-in and definition on the nearest common parent. A leaf such as "Find all roots of $P(z)$" is invalid unless the same ancestor chain visibly defines $P(z)$ and all needed conditions. |
| Real questions | Every leaf must be an actual printed prompt. Never emit answer-only records, headings, summaries, bookkeeping nodes, or newly invented questions. |
| Notation safety | Use raw strings or doubled backslashes for LaTeX in Python. Scan decoded JSON for every control character below U+0020 except newline, tab and carriage return; any hit is a hard failure. |
| Stimuli | Shared or long source text goes in `stimuli` + `question_stimuli`, never copied into each question body. A body over 1200 characters of text fails the gate. Each link must name a question and a stimulus in the same bundle. |
| Empty bundle | Never deliver a bundle with zero questions. If the paper has no extractable questions, deliver nothing and report why. |
| Unknown values | Never invent a type, tag, difficulty level, block type or node — each one either rejects the question or renders nothing at all. |

## STEM diagrams

Use the inbuilt vector diagram system whenever the source figure’s geometry and labels are legible enough to reconstruct. Call `stem_figure()` from `scripts/qbx_lib.py` inside the question or stimulus blocks; do not crop or screenshot a reconstructible STEM figure.

```python
from qbx_lib import stem_figure

figure = stem_figure(
    "free_body",
    {"forces": [{"angle": 90, "length": 80, "label": "W"}, {"angle": -90, "length": 80, "label": "N"}]},
    alt_text="A block with weight W downward and normal force N upward.",
)
```

Attach `figure` as a content block in the same way as other `qbx_lib` blocks. The constructor stores a compact `diagram` object; the app renders it as a transparent, background-free SVG object in the question, and no image file or `.qbx` asset packaging is needed.

Supported `figure_type` presets are `triangle`, `vector`, `free_body`, `coordinate_grid`, `circuit`, `wave`, and `custom`. Prefer the smallest settings object that captures the verified source: for example, use `{"a": {"x": 80, "y": 220}, "b": {"x": 400, "y": 220}, "c": {"x": 180, "y": 50}, "a_label": "A", "b_label": "B", "c_label": "C"}` for a triangle, or `{"origin": {"x": 80, "y": 220}, "vector": {"x": 400, "y": 80}, "label": "v"}` for a vector. Use preset-specific settings already supported by `qbx_lib.py`; do not invent properties or silently omit meaningful arrows, labels, axes, components, or values.

Write accurate `alt_text` that describes the visible geometry, labels, directions, and relationships a learner needs to answer the question. Never guess unreadable geometry, values, or labels. If the figure is a photograph, microscope image, shaded/coloured plot, texture-heavy illustration, or otherwise cannot be safely reconstructed as vector geometry, use a packaged asset instead and preserve it with the normal asset block. If the source is incomplete or illegible, tag the question `action_required` and report exactly what needs human review; do not substitute a guessed diagram.

`notes` is **dropped on import**. To flag a gap for follow-up, tag the question
`action_required` and report it in your delivery summary.

## This course's valid values

| | |
|---|---|
| `course_id` | `mathematics-extension-2` |
| `course_name` | `Mathematics Extension 2` |
| valid `type_key` | `multiple_choice`, `short_answer`, `extended_response` |
| difficulty levels | `1` = Band 1, `2` = Band 2, `3` = Band 3, `4` = Band 4, `5` = Band 5, `6` = Band 6 |
| valid `tags` | `proof`, `complex_numbers`, `vectors`, `integration`, `mechanics`, `calculus`, `algebraic_manipulation`, `graphing`, `problem_solving`, `modelling`, `derivation`, `rigorous_argument`, `short_answer`, `extended_response`, `multiple_choice`, `action_required` |
| multiple nodes per question | allowed |
| nodes | 23 |

Put **both** `course_id` and `course_name` in the output file. If a previous
import of this course regenerated its node ids, the importer re-matches on
`course_name`, node codes and node paths — which is why those must be correct.

## Commands

```sh
python scripts/index_nodes.py --schema import-schema.json --search "topic"
python scripts/prep_paper.py exam.pdf --out work/pages
python scripts/extract_figures.py exam.pdf --out work/figures
python scripts/crop.py exam.pdf --page 1 --name q1_figure --rect 50,100,500,400
python scripts/build_qbx.py spec.json -o output.qbx --assets work/assets
python scripts/repair_multipart_solutions.py output.qbx
python scripts/dedupe_bodies.py output-fixed.qbx --write
python scripts/audit_qbx.py output-fixed.qbx --schema import-schema.json
python scripts/check_scheme_bundle.py --exam output-fixed.qbx --mg mg.qbx
```

Build with `qbx_lib` constructors rather than hand-rolled block dicts. Resolve
every build error and every `REVIEW` warning; a warning is still a defect. The
audit is the authority — do not deliver a bundle it reports problems for.

## Classification rules for Mathematics Extension 2

- Classify to the most specific node the question actually tests. If nothing
  matches closely, take the nearest valid node, set
  `classification_confidence: "low"`, and tag `action_required` — never invent a
  node and never leave `node_ids` empty, because unclassified questions fall
  into an "unclassified" bucket in practice sessions and test generation.
- Always include the matching full path in `node_names`, separator `" / "`, plus
  `node_ids`, and `node_codes` only when the node has a non-null code.
- List several nodes when the question genuinely spans them, in most-specific-first order.

---

## Course structure, nodes and marking rules

## Source and classification rules

These source documents are Mathematics Extension 2 school assessment and trial examination papers. Preserve every printed question, subpart, mark allocation, equation, table, solution, and marking-guide detail word-for-word wherever the source is legible. Remove only page furniture identified by WORKFLOW.md. Never summarise a printed prompt or replace a figure with a prose description when the figure can be represented or packaged faithfully.

Use the canonical institution names below for every paper from that school, regardless of how the PDF capitalises, abbreviates, or spaces the name. The year is the only varying part of the school identity in `source` metadata:

- `Abbotsleigh`
- `Ascham School`
- `Barker College`
- `Baulkham Hills High School`
- `North Sydney Boys High School`

Set `source.year` to the printed assessment year. Set `source.institution` to exactly one canonical name above. Set `source.name` to the printed paper/assessment name without the school name or year when that distinction is clear; otherwise use `Mathematics Extension 2 Trial Examination`. Keep `source.original_question_no` exactly as printed, including letters or composite labels where applicable.

Classify each question to the most specific Mathematics Extension 2 node tested by its mathematics. Prefer the topic node over its module or year root. Use multiple nodes only when a single printed question genuinely tests distinct syllabus topics. Use `classification_confidence: "low"` and the `action_required` tag only when the source is genuinely illegible or the classification cannot be resolved without guessing.

Use `multiple_choice` for questions with printed choices, `short_answer` for concise calculations or demonstrations, and `extended_response` for multi-step proofs, derivations, modelling, or mechanics solutions. Use the mathematics tags that accurately describe the question, plus `short_answer`, `extended_response`, or `multiple_choice` as appropriate. Keep all tags within the skill's valid list.

## Figures and mathematical presentation

Use `stem_figure()` for reconstructible geometric figures, vector diagrams, coordinate diagrams, mechanics/free-body figures, and other supported STEM geometry. Use the exact labels, directions, points, axes, and values visible in the paper. Use an asset-backed figure when the source is a scan, shaded plot, dense diagram, or cannot be faithfully reconstructed. Never invent unreadable labels or measurements. Preserve mathematical notation using the WORKFLOW.md equation and inline-math rules, including upright units and explicit multiplication.

Solutions must be taken from the supplied worked-solution pages when present. If a paper has no worked solution for a question, derive a mathematically correct solution and mark that as an unresolved source issue in the agent report; do not fabricate a claim that it was printed. Every question and part must have marking criteria with allocations first, and every written-response leaf must end in an answer area as required by WORKFLOW.md.
