---
name: mathematics-extension-1-question-import
description: Convert exam papers, worksheets and assessments for Mathematics Extension 1 into this question bank's import format. Use when digitising Mathematics Extension 1 source documents, extracting questions with figures, equations, tables and marking guides, classifying them to the course curriculum nodes, or auditing and repairing an existing question bundle. Returns a validated .qbx bundle plus a list of unresolved source issues. Only valid for the Mathematics Extension 1 course.
---

# Mathematics Extension 1 — document-to-question import

Turns source documents into import-ready `.qbx` bundles for **Mathematics Extension 1
only**. Node ids, types, tags and difficulty levels are course-specific and
will not resolve against another course, so never reuse another course's skill.

## Read this first

**`WORKFLOW.md` in this bundle is the contract.** Read it in full before
writing any question data. It covers the full command pipeline, what the
importer keeps and silently discards, extraction and notation rules,
marking-guide format, parts, content blocks, multiple choice, assets, and the
final review. This file only carries what is specific to Mathematics Extension 1.

`import-schema.json` is a **machine reference** — never read it into context,
it lists all 269 nodes. Search it with `scripts/index_nodes.py`, or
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
| `course_id` | `mathematics-extension-1` |
| `course_name` | `Mathematics Extension 1` |
| valid `type_key` | `multiple_choice`, `short_answer`, `extended_response` |
| difficulty levels | `1` = Band 1, `2` = Band 2, `3` = Band 3, `4` = Band 4, `5` = Band 5, `6` = Band 6 |
| valid `tags` | `action_required`, `algebraic_manipulation`, `binomial`, `calculation`, `calculus`, `combinatorics`, `distributions`, `extended_response`, `graphing`, `modelling`, `multiple_choice`, `problem_solving`, `proof`, `short_answer`, `trigonometry`, `vectors` |
| multiple nodes per question | allowed |
| nodes | 269 |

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

## Classification rules for Mathematics Extension 1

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

## Course identity and source naming

This skill targets the shipped **Mathematics Extension 1** template only:
`course_id` is `mathematics-extension-1`, `course_name` is `Mathematics Extension 1`,
and the hierarchy is `Year / Module / Topic / Syllabus Dot points`. Use the
course's node codes from `nodes.txt` and `import-schema.json`; do not invent a
node or reuse Mathematics Advanced, Mathematics Standard, or Mathematics
Extension 2 classifications.

The supplied documents are solved school assessment papers. Use these exact,
canonical institution names in every question's `source.institution`; the same
school must have the same spelling for all years:

- `North Sydney Boys High School`
- `Fort Street High School`
- `Baulkham Hills High School`
- `Ascham School`
- `Abbotsleigh`

Set `source.year` to the four-digit paper year and preserve the printed question
number in `source.original_question_no`. Use `source.name` as
`Mathematics Extension 1 solved paper` for every paper. Question IDs must be
unique across all papers; use a stable prefix such as `me1-north-sydney-boys-2010`
plus the printed question number. Do not encode the school or year in the
institution field in any other way, and do not use `HSC`, `trial`, `exam`, or a
year as the institution name.

## Exact transcription and solved-paper handling

Read the entire PDF before authoring: question paper pages, answer pages, and
worked solutions. Transcribe every question, sub-question, instruction, table,
choice, answer, solution step, mark allocation, and visible mathematical label
word-for-word. Remove only page furniture: running headers, printed page
numbers, `Please turn over`, `BLANK PAGE`, barcode/centre-number boxes,
copyright/footer text, and blank answer-line furniture. Preserve punctuation,
capitalisation, notation, units, brackets, choice order, and printed part
hierarchy. Do not paraphrase a prompt or replace a worked solution with a
summary. If the PDF's text layer is mangled, inspect rendered page images and
use the visible source.

Represent a printed composite such as Question 7 parts (a), (b)(i) and (b)(ii)
as nested `parts`; the parent and every container part must have criteria and
marks equal to the sum of its immediate children. Put each leaf's answer and
worked solution on that leaf. A parent may carry shared context and a verified
figure but no answer or solution. Multiple-choice questions are top-level
questions, never parts. Use the paper's mark scheme where printed; when a
solved paper has no explicit marking criteria, write a concise per-mark marker
checklist from the visible prompt and solution, with each line starting with its
allocation.

## Classification and difficulty

Classify each question to the most specific syllabus dot point that it actually
tests, followed by its ancestors in most-specific-first order. Include matching
`node_codes`, `node_ids`, and full `node_names` paths. Prefer a single coherent
branch; list multiple nodes only when the question genuinely spans distinct
syllabus points. Use `classification_confidence: "low"` and the `action_required`
tag only where the source or classification is genuinely uncertain. Use the
six course difficulty levels as an editorial estimate of mathematical demand:
1 is direct recall or one-step routine work, 2 is routine application, 3 is
multi-step application, 4 is substantial reasoning or unfamiliar context, 5 is
complex multi-concept work, and 6 is the most demanding proof, modelling, or
extended reasoning in the paper. Keep the classification and difficulty on the
parent question; parts inherit them.

Use only these course tags where appropriate: `calculation`, `proof`,
`algebraic_manipulation`, `graphing`, `problem_solving`, `modelling`, `vectors`,
`calculus`, `trigonometry`, `combinatorics`, `binomial`, `distributions`,
`short_answer`, `extended_response`, `multiple_choice`, and
`action_required`. Add tags that describe the actual mathematics and response
format; do not add every possible tag.

## Figures, tables, and mathematical notation

Use `$...$` for inline mathematics in prose, lists, table cells, and options;
use `equation()` for standalone displayed mathematics. Preserve the source's
meaning while using the import contract's renderable LaTeX notation. A figure
that is clearly reconstructible from geometry must use `stem_figure()` with the
smallest accurate settings and a precise `alt_text`; use `triangle`, `vector`,
`free_body`, `coordinate_grid`, `circuit`, `wave`, or `custom` only with
properties supported by the STEM diagram guide and renderer. A graph or
figure whose exact geometry, labels, shading, scale, or visual information
cannot be reconstructed safely must be a verified packaged image asset, cropped
from the source and read back before use. Never guess a missing label or value.
If a source figure remains illegible or a crop cannot be verified, use
`action_required` and report the exact question/figure in the subtask result.

Run the full bundle pipeline for this paper: build, repair multipart solutions,
dedupe, and audit against this skill's schema. A paper bundle is not complete
until `audit_qbx.py` is clean. Write the finished bundle to the exact path
provided by the parent task and return its counts plus unresolved source issues.
