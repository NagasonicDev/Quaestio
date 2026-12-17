# Document-to-Question Workflow

This is the single source of truth for turning a source document (exam paper,
worksheet, assessment) into this question bank's import format. It is
course-agnostic: **course-specific values — valid `type_key`s, tags, difficulty
levels and node codes — always come from that course's own `import-schema.json`
and its course section. Never reuse another course's values.**

The tools in `scripts/` work with any course whose `import-schema.json` sits
beside this file. Work in a directory containing the source paper, the course
skill, and `scripts/`.

---

## 1. Steps

1. **Read the whole document first**, including the marking guide. Before
   creating any question data, make a source ledger containing one row for every
   printed top-level question and every printed part: source page(s), printed
   label, exact stem/context, marks, options, figures/tables, and answer/solution
   location. The ledger is the completeness checklist; do not create a question
   from a summary, answer key, or filename alone.
2. **Index the nodes**, then search before classifying:
   `python scripts/index_nodes.py --schema import-schema.json --search "topic"`.
3. **Render and inspect figures** for PDFs: `prep_paper.py`, `extract_figures.py`, `crop.py`. Inspect every page and crop by hand when an asset is genuinely needed —
   automated detection merges panels, clips axis labels, misses figures and
   picks up page furniture. Treat every crop as a candidate until you have read
   the PNG back.
4. **Write one JSON spec** using the constructors in `scripts/qbx_lib.py` (see
   §10). Use only values from `import-schema.json`. Serialize through Python's
   JSON tools or the constructors; never allow decoded strings to contain
   control characters below U+0020 except newline, tab and carriage return.
5. **Build the bundle**: `python scripts/build_qbx.py spec.json -o output.qbx
   --assets work/assets`. Resolve every build error and every REVIEW item.
6. **Repair part answers**:
   `python scripts/repair_multipart_solutions.py output.qbx`. This moves
   parent-level answers and solutions onto the parts they match — including
   splitting part-labelled answer text — and clears duplicate parent copies.
   Review its assignments and use the repaired copy for every later step.
7. **Remove duplicates**: `python scripts/dedupe_bodies.py output-fixed.qbx
   --write`. It deletes duplicate whole questions, identical sibling parts,
   duplicate blocks in every answer section (body, hint, answer, solution,
   marking criteria) and identical MCQ options. A question whose every option
   is identical is reported, not silently collapsed - that means a table was
   flattened into each option and the source needs fixing.
8. **Audit**: `python scripts/audit_qbx.py output-fixed.qbx --schema
   import-schema.json`. The audit is the authority. Do not deliver a bundle it
   reports problems for.
9. **Cross-check the marking scheme** if one was prepared:
   `python scripts/check_scheme_bundle.py --exam output-fixed.qbx --mg mg.qbx`.
10. **Deliver** the finished `.qbx` plus a short list of unresolved source
    issues. The person uploads it; never import it yourself.

### Required source-ledger gate

Before building, reconcile the source ledger against the JSON spec. Every ledger
row must map to exactly one top-level question or recursively nested part, in
printed order. A printed shared stem belongs on the nearest common parent and
must be present in the rendered parent hierarchy; a child prompt such as “Find
all roots of $P(z)$” is invalid unless the same question tree visibly defines
$P(z)$ and all other symbols, conditions, figures and tables needed by that
leaf. Do not use a placeholder, a summary, “see the paper”, or a newly invented
question to make the counts match. If text is unreadable, preserve the legible
surrounding text, tag `action_required`, and record the exact source gap.

Render or recursively print every final question tree and inspect it against
the ledger. This catches orphaned stems, parent context stranded in a sibling,
flattened `(b)(ii)` labels, duplicate answer-only records, and composite
containers whose children do not carry their actual printed prompts.

```sh
python scripts/index_nodes.py --schema import-schema.json --search "photoelectric"
python scripts/prep_paper.py exam.pdf --out work/pages
python scripts/extract_figures.py exam.pdf --out work/figures
python scripts/crop.py exam.pdf --page 1 --name q1_figure --rect 50,100,500,400
python scripts/build_qbx.py spec.json -o output.qbx --assets work/assets
python scripts/repair_multipart_solutions.py output.qbx
python scripts/dedupe_bodies.py output-fixed.qbx --write
python scripts/audit_qbx.py output-fixed.qbx --schema import-schema.json
```

---

## 2. What the importer keeps, and what it throws away

Half of all import mistakes are fields that parse cleanly and are then
discarded without any warning. Read this before writing anything.

### Kept, and visible on screen

| Field | Requirement |
|---|---|
| `type_key` | Must be one of the course's valid types. Unknown value ⇒ question rejected. |
| `difficulty` | **Required.** If the course defines any difficulty level, a missing or `null` value is rejected outright. |
| `marks` | **Required on the top-level question.** The Test Generator only considers questions whose top-level `marks` is set. |
| `node_ids` / `node_codes` / `node_names` | Tried in that order: exact id → code → full `" / "` path → a bare name that is unique across the course. An ambiguous bare name is a hard error. |
| `tags` | Every tag must exist in the course's tag list; one unknown tag rejects the question. |
| `body`, `hint`, `answer`, `solution`, `marking_criteria` | The only five content slots. Any other slot name is stored and never rendered. |
| `mcq_options` | Top-level questions only — see §7. |
| `assets` + image blocks | The asset bytes must be inside the bundle — see §8. |
| `stimuli`, `question_stimuli` | Optional `questions.json` arrays, stored and linked on import — see **Stimuli** below. |
| `source` | `name`, `year`, `institution`, `original_question_no`. Always include `original_question_no`. |
| `classification_confidence` | `high` / `medium` / `low`; drives review workflows. |
| `part_label`, `marks`, `body`, `hint`, `answer`, `solution`, `marking_criteria`, `parts`, `assets` on a part | The per-part contract — see §5. |

### Silently discarded

| Field | What to do instead |
|---|---|
| `question_id` | **Never author it** — omit it on every question and part. The builder assigns a random 6-character id (`A-Z0-9`, at least one letter and one digit); anything authored is discarded and replaced. At import, only a canonical-format id that is unused in this database is kept. |
| `review_status` | Hardcoded to `approved`. Do not ask for `pending_review` — any other value makes the question invisible everywhere. |
| `notes` | **Dropped.** To flag a gap for follow-up, tag the question `action_required` and say what is needed in a field a reviewer actually reads. |
| `created_at`, `updated_at`, `export_schema_version`, `includes`, `exported_at` | Set by the app. |

**Dropped on every part**, at every depth: `difficulty`,
`node_ids`/`node_codes`/`node_names`, `tags`, `source`, `notes`,
`classification_confidence`, `mcq_options`, `assets`, `review_status`.

Consequences:

- Put `difficulty`, classification, tags and `source` on the **parent**, not
  the part.
- **Never make a part a multiple-choice question** — its options are dropped.
  An MCQ nested inside a multipart question must be emitted as its own top-level
  question with the shared stem repeated in its `body`.
- A part's own `type_key` *is* honoured, so a part may narrow the parent's type;
  leave it out unless it really is a different type.

### Stored but never exported

- `hint` blocks never reach a printed PDF or DOCX paper. Still worth writing —
  the app shows them — but never put anything there that must reach paper.

### Course identity

`course_id` must match the target course, or `course_name` must match so the
importer can remap by name and node codes. Always include `course_name`. If a
previous import of this course regenerated its node ids, the importer re-matches
on **code and full path** — which is why both must be correct.

### Stimuli

A stimulus is content stored once and linked to several questions (Course
Settings → Stimuli). A bundle may carry two optional top-level arrays in
`questions.json`: `stimuli` holds the shared content, `question_stimuli` pairs a
question with a stimulus.

```json
"stimuli": [
  {
    "stimulus_id": "stim-2021-t1",
    "title": "Text 1 — Nonfiction extract",
    "blocks": [{ "block_type": "text", "content": { "text": "..." } }]
  }
],
"question_stimuli": [
  { "question_id": "K7X2P9", "stimulus_id": "stim-2021-t1" }
]
```

Each stimulus takes a `stimulus_id`, an optional `title` and `blocks` in the
normal block format. Each link names a `question_id` and a `stimulus_id`.
`stimulus_id` is authored by you. A link's `question_id` names the question by
the placeholder id written in your spec (never author a real id — see above);
the builder assigns the real random id and rewrites the link to match, and the
importer maps the builder's ids to the ids it actually creates. If you inject
links into a built bundle afterwards, name the assigned ids read back from it. A stimulus is skipped with a
warning when its `stimulus_id` is missing or duplicated, or its `blocks` are
missing, empty or malformed. A link naming a question or stimulus that was not
imported is skipped and counted in one warning; a link repeating an
already-imported pair is collapsed silently. None of this rejects a question.

The generic builder writes neither array: `qbx_lib.build` and
`scripts/question_import/build_qbx.py` emit only `export_schema_version`,
`course_id`, `course_name` and `questions`. A spec that uses stimuli must inject
`stimuli` and `question_stimuli` into `questions.json` after building (the
English Paper 1 rebuild does this), or the importer sees no stimuli.

Use a stimulus only when the *same* content serves **two or more top-level
questions** — never across the parts of one question, whose shared stem belongs in
the parent `body`. Otherwise keep the content in the question `body`. The one
exception is a long text extract or other large passage that would overwhelm a
single question's body; **images never qualify** — an image stays with its
question.

Omit both arrays when nothing is shared; the bundle then imports exactly as it
did before, with all content in question bodies.

---

## 3. Extraction rules

1. Keep the printed question number as `source.original_question_no` only. It
   never drives display order.
2. Extract text, equations, figures, tables and lists in source order.
3. **Format all mathematical notation for rendering.** Standalone maths → an
   `equation` block. Maths inside prose, list items, table cells or MCQ options
   → single `$…$`, e.g. `$v = 3.0\times10^{8}\,\mathrm{m/s}$`. Never leave
   `10^8`, and never use a bare `x` for multiplication. Inside `text`, `heading`
   and `list` items only *single* `$…$` works: `$$…$$` and `\[…\]` render as
   literal characters. Set units upright with `\,\mathrm{…}`.
   In Python, never write a single backslash before an escape-prone letter in a
   normal string (for example `"\frac"` or `"\alpha"`): Python can turn it into
   a control character. Use raw strings or doubled backslashes, then scan the
   decoded JSON for every character below U+0020 except newline, tab and
   carriage return. A non-empty control-character scan is a hard failure.
4. If the paper's allocation needs manual attention, or a figure could not be
   extracted, tag that question `action_required` — and only then. Never invent
   tags, never rename an existing one, never add it to a clean question.
5. Never invent a course node. If nothing matches, take the closest valid node,
   set `classification_confidence: "low"` and tag `action_required`.

---

## 4. Marking guides — required, and never an exemplar

Every question **and every part** carries a non-empty `marking_criteria`.

- Use the paper's own rubric when it has one, reworded into the block format.
- **If the paper gives none, write one yourself** from the prompt, its `marks`,
  difficulty and topic: what a response must demonstrate to earn each mark. A
  3-mark question might earn `1 mark: correctly identifies X`, `1 mark: uses the
  correct method`, `1 mark: correct final answer with correct units`.
- It is a marker's checklist, **not** a model answer. Worked reasoning belongs
  in `solution`.
- Format the rubric as a `list` block, one item per mark or band, and **put the
  allocation first, followed by a colon**: `"2 marks: sets up the correct
  equation"`. Accepted: `1 mark:`, `2 marks:`, `1.5 marks:`, `1-2 marks:`,
  `1–2 marks:`, `1 or 2 marks:`, `1 to 2 marks:`, `1/2 marks:`, or a trailing
  `… (2 marks)` / `… [1-2 marks]`.
  **Never write `"2 marks for …"`** — the parser consumes `2 marks` and leaves a
  stray leading `for` in the criteria column.
- An item the parser cannot read renders an **empty marks cell**. Never emit
  vague criteria such as `method` with no allocation.
- Only `list` blocks and non-blank `text` blocks become table rows. `equation`,
  `table`, `image`, `function` and `answer_area` blocks fall below the table as
  supplementary content — so the rubric itself must always be a `list`.
- Parent `marks` must equal the sum of its immediate parts. Re-check against the
  paper and any mark scheme before resolving a mismatch. Never silently change a
  printed allocation; flag it for review instead.

---

## 5. Parts — preserve every printed level

Represent the printed hierarchy recursively. For `26(b)(ii)`, create a `b`
part whose own `parts` contains an `ii` part. Do not flatten it to a sibling
labelled `b(ii)` or promote it to a separate top-level question. Keep siblings
in printed order and use one label component per level (`b`, then `ii`).

```json
{
  "part_label": "b",
  "marks": 5,
  "body": [{"block_type": "text", "content": {"text": "Shared part (b) prompt or context."}}],
  "hint": [], "answer": [], "solution": [],
  "marking_criteria": [{"block_type": "list", "content": {"items": [
    "3 marks: part (i) - ...", "2 marks: part (ii) - ..."
  ]}}],
  "assets": [],
  "parts": [
    {"part_label": "i", "marks": 3, "body": [...], "hint": [],
     "answer": [...], "solution": [...], "marking_criteria": [...],
     "assets": [], "parts": []},
    {"part_label": "ii", "marks": 2, "body": [...], "hint": [],
     "answer": [...], "solution": [...], "marking_criteria": [...],
     "assets": [], "parts": []}
  ]
}
```

- Apply this structure to every depth. Each container's `marks` must equal the
  sum of its immediate children, including the top-level question. Infer a
  split only when the paper gives none; report that inference and tag the
  question `action_required`.
- Put shared context and figures on the nearest parent that all affected
  children share. A parent or composite part may have its own prompt/context,
  but it carries no `answer` or `solution`; store those on the appropriate leaf.
- At every level, add one parent marking-criteria line per immediate child,
  naming that child and what it asks. Each leaf carries its own answer,
  solution, criteria, and answer space as appropriate. Part criteria must be
  present at every level.
- Keep each part's assets on the part whose body or answer references them.
- A composite parent body may contain the lead-in for its children. Give every
  leaf its actual prompt; restate data when a later leaf needs it but the
  shared parent context is too distant or ambiguous.
- A composite parent may have an empty body **only** when the paper prints no
  shared lead-in at that level. It is never acceptable to leave a parent empty
  because extraction was incomplete. Every leaf must be a real printed prompt,
  not an answer, heading, summary, or bookkeeping record.
- Add a trailing `answer_area` block to each written-response leaf, with
  `content.lines` = two lines per mark (round up, minimum 1). Skip it on
  multiple-choice questions and where the paper already supplies an answer
  space.
- When answer keys or solution documents label work by part, follow the full
  hierarchy and put each section on its matching leaf. Do not leave combined
  part-labelled work on a parent.

### Unrelated parts become separate top-level questions

In HSC Mathematics, unrelated parts that are self-contained — no shared stem
data or figure they need, no sequential dependency on the parent or earlier
parts, no "hence" / "using part (a)" chaining, grab-bag lists of different
topics/techniques — must be emitted as separate top-level questions, not
nested parts, because each assesses a different topic and must be
classified/tagged separately. Promoted parts keep their subparts unless those
subparts are themselves unrelated; related parts stay nested (a part that
needs the shared figure stays with it, or the figure is restated on the part).
Promoted questions carry no part artefacts: no part label and no "(a)" /
"part (b)" wording in body/criteria. When in doubt, keep parts nested.

---

## 6. Content blocks

Every slot and every MCQ option `content` accepts exactly these twelve
`block_type` values. **An unrecognised `block_type` renders as nothing at all,
with no error anywhere** — the only protection is using these names verbatim.

| `block_type` | `content` keys | Notes |
|---|---|---|
| `text` | `text` | Inline maths in single `$…$`. |
| `heading` | `text` | `level` is stored but ignored; every heading renders the same size. |
| `equation` | `latex`, `display` (bool) | Bare LaTeX; `$…$`/`$$…$$` wrappers are stripped automatically. `align` is unsupported — use `aligned`, `array`, `cases`, `pmatrix`. |
| `image`, `graph` | `asset_path`, `alt_text`, `caption` | Asset-backed figure; `asset_path` is the bare asset id (§8). |
| `diagram` | `figure_type`, `settings`, `alt_text`, `caption` **or** legacy asset keys | Prefer a transparent vector STEM figure object whenever the geometry is reconstructible; legacy asset-backed diagrams remain valid. |
| `function` | `expression`, `x_min`, `x_max`, `y_min`, `y_max`, `x_label`, `y_label` | `expression` is the **right-hand side in maths notation, not LaTeX** (e.g. `x^2 - 3*x + 2`, max 160 chars). Bounds must be finite, increasing, and span at most 1e6. |
| `table` | `columns` (string[]), `rows` (string[][]) | Row length must match `columns`. Without `columns` the block renders nothing. |
| `list` | `items` (string[]), `ordered` (bool) | |
| `code` | `code` | `language` is stored but never rendered. |
| `answer_area` | `lines` (number) | Must be a JSON number; a string makes the block invisible. |
| `page_break` | `{}` | A real page break in PDF/DOCX, a rule on screen. |

---

## 7. Multiple-choice questions

- Stem in `body`; choices in `mcq_options` — **never** in a body list.
- Each option is `{"content": [<blocks>], "is_correct": <bool>}`, in printed
  order. Labels A, B, C… are implicit from array order: never write them, never
  truncate after D.
- Emit exactly one non-empty option per printed choice. Never merge choices,
  never drop a choice the OCR missed, never move choices into the stem. For
  table-based choices, keep the table in the stem and give each option its own
  choice.
- **Option content must be `text`/`equation` only.** The PDF and DOCX exporters
  flatten option blocks to a single string, so an `image`, `table` or `function`
  inside an option is silently dropped from printed papers.
- Determine the answer from the paper, any key, and by solving it yourself. Mark
  exactly one `is_correct: true` and set `answer` to that printed letter. A
  missing key does not mean the answer is unknown. Only when the question is
  genuinely ambiguous: no correct option, empty `answer`, `action_required`.
- MCQs must not have parts and must not be nested inside a multipart question
  (§2).

---

## 8. Diagrams, images and assets

### Vector STEM diagrams (preferred for reconstructible figures)

Use `stem_figure()` for geometry that can be described faithfully as a small
parameter object. The renderer produces a standalone transparent SVG with no
white background. Supported presets are `triangle`, `vector`, `free_body`,
`coordinate_grid`, `circuit`, `wave`, and `custom`. Presets accept compact
settings such as points, labels, force arrays, axis labels, amplitude/cycles,
or custom primitive elements. Put a concise `alt_text` on every figure.

```python
from qbx_lib import stem_figure

body = [
    stem_figure("free_body", {
        "center": {"x": 240, "y": 140},
        "forces": [
            {"angle": -90, "length": 90, "label": "N"},
            {"angle": 90, "length": 90, "label": "mg"},
        ],
    }, alt_text="A block with normal force upward and weight downward"),
]
```

Do not use a vector preset to guess unreadable or information-dense source
artwork. If geometry, labels, or data cannot be verified from the paper, keep
the source figure as a packaged asset, add accurate alt text, and tag the
question `action_required` when the source itself is incomplete. A vector
diagram has no `assets` entry and does not require a `.qbx` bundle by itself.

### Asset-backed figures

- Keep the `image`/`diagram`/`graph` block where the figure appears and package
  the bytes as `assets/<asset_id>.<ext>` inside the `.qbx`. **The file name stem
  must equal the asset id** used in `content.asset_path` and in the owning
  question's `assets` array — that is how the importer pairs them.
- `asset_path` takes the bare id only: no path, no `data:`, no base64.
- Declare the asset on the exact question or part that owns the block, with
  concise `alt_text` and an optional `caption`. A referenced asset missing from
  the bundle renders as a broken image.
- Keep each MCQ option's figure separate when the paper presents separate panels.
- Preserve data tables as `table` blocks when the contents are legible.
- Use a `function` block for a single explicit function instead of rasterising
  its graph.
- If a figure genuinely cannot be extracted, leave the block out, keep the
  surrounding text intact, and tag the question `action_required`. A description
  does not substitute for an available source figure.

---

## 9. Output format

`import.json` for a text-only import; a `.qbx` bundle whenever any image is
used. `scripts/build_qbx.py` builds the bundle and stamps the assets.

```json
{
  "course_id": "<the target course's id>",
  "course_name": "<the target course's name>",
  "questions": [
    {
      "type_key": "<a valid type from import-schema.json>",
      "difficulty": 3,
      "marks": 3,
      "node_ids": ["<valid node_id>"],
      "node_codes": ["<matching code>"],
      "node_names": ["<matching full path>"],
      "tags": [],
      "body": [
        {"block_type": "text", "content": {"text": "..."}},
        {"block_type": "equation", "content": {"latex": "x^2 - 5x + 6 = 0", "display": true}}
      ],
      "hint": [{"block_type": "text", "content": {"text": "A progressive hint, if useful."}}],
      "answer": [{"block_type": "text", "content": {"text": "..."}}],
      "solution": [],
      "marking_criteria": [
        {"block_type": "list", "content": {"ordered": false, "items": [
          "1 mark: correctly extracts the coefficients",
          "1 mark: applies the quadratic formula correctly",
          "1 mark: correct final answer"
        ]}}
      ],
      "classification_confidence": "high",
      "source": {"name": "Trial Examination", "year": 2025, "original_question_no": "17"}
    }
  ]
}
```

Always include `course_name`. Always include valid `node_ids` **and** matching
full-path `node_names` (separator `" / "`); include `node_codes` only when every
selected node has a non-null code. Never invent a code or leave a `null` in an
array. Code and path are what let the importer re-match classifications after a
re-import regenerates node ids.

**Do not read `import-schema.json` into context** — it lists every node. Search
it instead:

```sh
python scripts/index_nodes.py --schema import-schema.json --search "waves"
```

`nodes.txt`, when present, is the same tree flattened to `code | full path` for
grepping. Valid `type_key` values, tags, the difficulty range and the node list
are in this skill's course section.

---

## 10. Working with `qbx_lib`

`scripts/qbx_lib.py` is the only place that knows how to build these blocks
correctly. Use its constructors rather than hand-rolling dictionaries:

`text(s)`, `heading(s, level=2)`, `equation(latex, display=True)`,
`function_graph(expression, x_min, x_max, y_min, y_max, …)`,
`table(columns, rows, caption=None)`, `ulist(items)`, `olist(items)`,
`code(language, src)`, `answer_area(lines)`, `answer_lines(marks)`,
`image(asset_id, alt_text, block_type="image", caption=None)`,
`stem_figure(figure_type, settings=None, alt_text=None, caption=None)`, `page_break()`,
`criteria(items)` (wraps a `list` block), `mcq_option(blocks, correct=False)`,
`answer_letter(letter)`.

`validate_question()` checks a spec against the course schema and reports
build **errors** (must fix) separately from **REVIEW** warnings (a warning is
still a defect — resolve it before delivering). `build_qbx.py` prints both.

---

## 11. Quality gate

These defects parse cleanly but make a question unusable. `audit_qbx.py` treats
every one as a problem; do not deliver a bundle it rejects.

| Defect | Required output |
|---|---|
| Printed page furniture | Transcribe only the question. Remove `Question N (M marks)` headers, `– 3 –` page numbers, `===== PAGE 3 =====`, `Please turn over`, `BLANK PAGE`, `Do NOT write in this area`, office-use boxes, centre/student numbers and copyright footers. |
| Dot leaders | Remove `.....` runs. Replace the printed answer space with one trailing `answer_area` block: `answer_lines(marks)` (two lines per mark, minimum two). |
| Placeholder body | Never write "See exam paper", "refer to the exam paper" or a summary of missing content. Extract the actual text; if it is genuinely unavailable, tag `action_required` and report the source gap. |
| Missing answer space | Every written-response leaf, including each part, ends with `answer_area`. MCQ has none. |
| Shared or long source text | Put it in top-level `stimuli`, link with `question_stimuli`; never repeat it in each question body. Both arrays are validated and passed through by `qbx_lib.build()`. A body with more than 1200 characters of text fails the gate. |
| Empty bundle | A bundle with zero questions is a failure, not a draft. Report the reason instead. |

Run the gate on every finished bundle:

```sh
python scripts/audit_qbx.py output.qbx --schema import-schema.json
```

The same rules live in `scripts/quality_rules.py`, which the builder, the audit
and the skill generator all use. If a rule is wrong, fix it there — do not work
around it by hand.

---

## 12. Final review

Before delivering, parse the finished JSON and confirm:

- No empty `text`, `heading`, `equation`, `list` item or MCQ option.
- No copied printed header, page furniture or dot leaders; every written leaf has `answer_area`; no body points at "the exam paper".
- Every printed MCQ choice present, in order, exactly one correct, answer letter
  agreeing with that option.
- A marking guide with allocated criteria on every question **and every part**.
- Parent `marks` equal to the sum of its immediate parts.
- No empty parent or part `body`; no answer or solution left on a multipart
  parent; no part left without an answer or solution.
- Every referenced asset actually present in the bundle under `assets/`.
- Every `question_stimuli` link names a question and a stimulus present in the
  same bundle.
- Genuine institution names preserved as the paper gives them — never inferred
  from a course, exam type or year.
- Every printed question accounted for; printed marks checked against the paper
  and mark scheme.
- The source ledger reconciles one-to-one with the final recursive tree; every
  shared symbol, condition, table and figure needed by a leaf is visible in its
  ancestor chain or deliberately restated on that leaf.
- A decoded-string control-character scan is empty, and backslash commands
  render as intended after a fresh parse of the built QBX (especially `\\frac`,
  `\\sqrt`, `\\alpha`, `\\beta`, `\\vec`, `\\begin`, `\\arg`, `\\prime`,
  `\\forall`, `\\angle`, `\\bar` and `\\approx`).
- `scripts/audit_qbx.py` clean on the final bundle.

For a set of papers, build each bundle independently, then run one audit over
the output directory. Use `--max-year` or `--only` only when intentionally
scoping the audit; by default it checks every `.qbx` in the target.

Deliver the finished bundle **and a concise list of any unresolved source
issues** — an unresolved source issue is a legitimate deliverable; an
unreported one is a defect.
