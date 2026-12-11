# Mathematics Extension 2 paper import

The Mathematics Extension 2 template now contains the 60 supplied school papers. Each paper was processed by its own import subagent using the course-specific Mathematics Extension 2 import skill and the shared QBX/STEM figure infrastructure.

## Imported papers

The merged installable bundle is:

`frontend/public/templates/hsc/mathematics-extension-2/mathematics-extension-2.qb`

The final bundle contains **896 top-level questions**, **3,119 nested parts** (**4,015 total recursive question nodes**) and **198 packaged assets**. The source papers cover 2010–2026 and use these canonical institution names:

- Abbotsleigh
- Ascham School
- Barker College
- Baulkham Hills High School
- North Sydney Boys High School

The merger removed all intermediate `.qbx` files from the shipped template directory. The final bundle is 16,370,286 bytes and is a readable ZIP archive.

The repaired 2026 Baulkham Hills polynomial question is represented recursively: Question 12 contains part (a), whose printed stem defines `P(z)=z^4-8z^3+pz^2+qz-80` and gives the root `3+i`; nested part (a)(i) then asks to find all roots of `P(z)`. The stem is no longer an orphaned “Find all roots of P(z)” record.

## Figures and source assets

Reconstructible diagrams were represented with the course import pipeline’s STEM figure support where the source geometry could be recovered faithfully. Source-page or raster assets were retained where a vector reconstruction would have changed the printed figure, labels, handwriting, or three-dimensional appearance. The merged bundle contains 198 packaged assets, and the final asset-reference check found no missing referenced files.

## Validation and repairs

The final archive was checked for ZIP readability, JSON parsing, 60-paper source coverage, canonical institution names, year coverage, positive marks, recursive parent/child mark totals, MCQ answer-key consistency, missing asset references, empty leaf bodies, placeholder stems, and raw control-character corruption. The final raw-string scan found no remaining control characters.

During final validation, escaped-LaTeX corruption introduced by JSON control escapes was repaired in the shipped archive without changing mathematical content. This included malformed representations of `\\frac`, `\\alpha`, `\\beta`, `\\vec`, `\\begin`, `\\arg`, `\\prime`, `\\forall`, `\\angle`, `\\arccos`, `\\bar`, and `\\approx`.

Three source-format repairs were required because the shipped validator accepts only positive integer marks. The Ascham 2015 question 15(a)(i) zero-mark diagram-copy instruction was moved into the parent while the scored proof parts were retained. The 2011 North Sydney Boys question 3(d) diagram-copy instruction was retained with the diagram while the scored proof was normalised to the printed four marks. The 2016 North Sydney Boys question 15(c)(i) diagram-copy instruction was moved into its scored parent because the source assigns that instruction zero marks. Printed wording was not intentionally changed by these repairs.

The merger completed with 0 unclassified questions. The shipped template directory contains no intermediate `.qbx` files.

## Structural and source-review caveats

Some printed questions are grouping containers whose prompt is carried entirely by their child parts; 56 such composite containers have no standalone body text, but their child parts contain the printed prompts and remain recursively structured. No leaf question was left with an empty body, and the repaired Baulkham Hills shared stem is present at the nearest common parent.

The bundle retains `action_required` tags for 87 top-level records where the supplied source scan or figure/solution material needs human review. Those flags are source-fidelity caveats, not invented question content; inherited tags appear on their nested parts as required by the importer. Several worked-solution sections are handwritten, faint, or image-only. Where individual intermediate strokes or symbols were not reliably legible, the source reports retain the recoverable method and mathematical result rather than claiming a verbatim transcription of unreadable handwriting.
