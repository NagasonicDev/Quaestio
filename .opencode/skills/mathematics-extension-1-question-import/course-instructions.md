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
