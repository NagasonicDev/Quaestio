# Import issues — fort-st-2025-w-sol.pdf

## Excluded out-of-syllabus material

- **Question 10 (entire question):** asks for a necessary-and-sufficient condition on an arbitrary function from an integral identity involving reflected arguments. This does not map to an assessed current Mathematics Extension 2 syllabus node. No part was imported. No other question or subpart was excluded; all retained question marks and printed nesting were preserved.

## Action required / source inconsistencies

Three retained top-level questions are tagged `action_required`:

1. **Question 12(b):** as printed, the claim that \(\phi=2z/(z^2+|z|^2)\) is real for every \(z\ne0\) is incomplete: for nonzero purely imaginary \(z\), the denominator is zero and \(\phi\) is undefined. The question wording is retained; the imported answer explains the valid domain and the exception. Source correction should specify that the denominator is nonzero (equivalently, \(z\) is not purely imaginary).
2. **Question 12 marks:** the question page and its printed subpart allocations total **16 marks**, while the solutions/marking material labels Question 12 as **14 marks**. The bundle preserves the question-page total and its subpart marks (3 + 3 + 3 + 7 = 16); the discrepancy is flagged for source review.
3. **Question 15(b)(i):** the printed quotient \((1+w)/(1-w)\) is undefined when \(w=1\), but the prompt does not exclude that value. The printed wording is retained and the answer states the identity for \(w\ne1\), noting the exceptional case. Source correction should add that restriction.
4. **Question 16(b):** the prompt does not specify the sign of \(n\). The claimed inequality is false for negative \(n\); for example, \(n=-1, r=101, s=t=11/10\) satisfies the product condition but violates the conclusion. The exact prompt is retained; the solution supplies this counterexample and proves the result under the likely intended additional assumption \(n>0\). Source correction should specify the domain of \(n\).

These are four follow-up issues affecting three questions (Q12, Q15 and Q16). No mark split was inferred: all printed question/subpart marks were retained. Where the source supplied no complete worked solution, answers were independently derived and checked.

## Figure and processing notes

Five inspected, packaged source crops are used for the qualitative complex-plane plot (Q5), spatial curve (Q9), square/circle construction (Q14(b)), multi-point vector geometry (Q15(c)), and tetrahedron (Q16(a)(ii)). These diagrams combine plotted positions, labelled points, circles or three-dimensional edge topology not represented faithfully by the available standard `stem_figure` presets. Crops contain the relevant diagram only; surrounding prompt text and page furniture were excluded. No other known limitations.

The complete supplied 66-page PDF, including worked solutions and marking material, was inspected. Final bundle validation: `audit_qbx.py` passed with no problems; `check_conventions.py` reported 0 errors and 0 warnings.
