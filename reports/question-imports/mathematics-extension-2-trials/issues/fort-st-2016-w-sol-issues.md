# Fort Street 2016 Mathematics Extension 2 — import issues

## Outcome

The bundle retains 11 top-level questions (38 nested parts) and 69 of the paper’s 100 marks. Nine printed question/subquestion units (31 marks) were excluded because their assessed content does not map to the supplied current syllabus nodes. Parent and part marks were rebuilt from the retained printed marks; no mark splits were inferred.

## Excluded out-of-syllabus material

- **Question 2 (1 mark):** hyperbola vertex/conic geometry; no matching current assessed node.
- **Question 7 (1 mark):** implicit differentiation of a curve; this is not a current assessed objective in the supplied node set.
- **Question 9 (1 mark):** tangent/circle-angle geometry; no matching current assessed node.
- **Question 10 (1 mark):** conic eccentricity and hyperbola properties; no matching current assessed node.
- **Question 12(c) (2 marks):** forming a polynomial for reciprocal roots is a general root transformation, not the supplied current objective on complex-conjugate roots.
- **Question 13(a) (9 marks):** graphing a function, its absolute value, and its logarithm; no matching current assessed node.
- **Question 13(b) (6 marks):** ellipse/hyperbola and normal geometry; no matching current assessed node.
- **Question 16(a) (8 marks):** projectile motion without resistance; no matching current assessed node.
- **Question 16(b)(i) (2 marks):** deriving a regular-polygon cross-sectional area from geometry; no matching current assessed node. The stated area formula is supplied as data for retained parts (ii)–(iii), so their integration and limiting argument remain self-contained.

## Action required and source limitations

- **One action-required item (Question 11(a)(ii)):** the supplied worked solution omits absolute-value bars on the logarithms. The imported antiderivative is written with absolute values, valid on intervals excluding the poles; Question 11 is tagged `action_required` for human confirmation of this domain-safe notation.
- No source gaps or inferred mark splits affect retained questions. Apart from the correction above, retained answers were independently re-derived and checked against the source solutions.
- **Excluded source issue (not imported):** Question 16(a)(iii) says the base is hit “only if” the launch speed equals \(\sqrt{gx}\). In the stated projectile model, for a suitable angle the threshold is \(v\ge\sqrt{gx}\), with equality the limiting single-angle case. Question 16(a) was excluded as out of syllabus, so this statement was not imported.
- The retained 3D polygonal-dome diagram is included as a tightly inspected source crop because a faithful vector reconstruction was not practical. The falling-particle force diagram was reconstructed as a `stem_figure` vector; a matching generated rendering is also packaged for compatibility with the audit checker.

## Validation

The final `.qbx` exists and opens as a ZIP archive. `audit_qbx.py` reported **0 problems**; `check_conventions.py` reported **0 errors and 0 warnings**. The bundle contains 11 questions and 2 figure assets.
