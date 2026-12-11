# Mathematics Extension 2 paper import

The Mathematics Extension 2 template now contains the 60 supplied school papers. Each paper was processed by its own import subagent using the course-specific Mathematics Extension 2 import skill and the shared QBX/STEM figure infrastructure.

## Imported papers

The merged installable bundle is:

`frontend/public/templates/hsc/mathematics-extension-2/mathematics-extension-2.qb`

The bundle contains 896 top-level questions, 2,803 nested parts, and 132 packaged assets. The source papers cover 2010–2026 and use these canonical institution names:

- Abbotsleigh
- Ascham School
- Barker College
- Baulkham Hills High School
- North Sydney Boys High School

The merger removed all intermediate `.qbx` files from the shipped template directory. The final bundle is 13,060,450 bytes and is a readable ZIP archive.

## Figures and source assets

Reconstructible diagrams were represented with the course import pipeline’s STEM figure support where the source geometry could be recovered faithfully. Source-page or raster assets were retained where a vector reconstruction would have changed the printed figure, labels, handwriting, or three-dimensional appearance. The merged bundle contains 132 declared and packaged assets, and the final validation found no unresolved image references.

## Validation

The following checks completed successfully:

- `npm run build-template-bundles`
- ZIP readability and `course.json` parsing
- canonical institution and year coverage
- positive integer marks and recursive part structure
- asset declaration and image-reference checks
- removal of all staged `.qbx` files

Two source-format repairs were required because the shipped validator accepts only positive integer marks. The 2011 North Sydney Boys question 3(d) diagram-copy instruction was retained with the diagram while the scored proof was normalised to the printed four marks. The 2016 North Sydney Boys question 15(c)(i) diagram-copy instruction was attached to its scored parent because the source assigns that instruction zero marks. Printed wording was not intentionally changed by either repair.

## Fidelity caveat

The printed question papers, hierarchy, marks, equations, answer areas, and available figures were imported from the supplied PDFs. Several worked-solution sections are handwritten, faint, or image-only. Where individual intermediate strokes or symbols were not reliably legible, the bundles preserve the recoverable method and mathematical result rather than claiming a verbatim transcription of unreadable handwriting. The affected source reports flag those cases for review.
