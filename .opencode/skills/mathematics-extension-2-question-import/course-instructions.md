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
