# Import issues — James Ruse 2013 Mathematics Extension 2

**Bundle:** `james-ruse-2013-w-sol.qbx`  
**Retained:** 9 top-level questions, 42 marks, 20 nested parts.  
**Excluded out-of-syllabus units:** 21 (counted by printed MCQ or leaf subpart; the one omitted component within Q12(b)(ii) is counted separately).  
**Human-review/action-required flags:** 2 questions.  
**Validation:** `audit_qbx.py` passed with no problems; `check_conventions.py` reported 0 errors and 0 warnings.

## Excluded material

- **Q2, Q3, Q4, Q5, Q7 and Q9** (6 MCQs): radical-function graphing; conic vertical tangents and chord-of-contact geometry; cubic-root translation and power sums; and horizontal circular motion in a conical pendulum. These do not map to the supplied current nodes.
- **Q11(c)(i)–(ii)** (2 subparts): cylindrical-shell volume derivation and sealing-ring volume; volumes of revolution are not covered by a supplied current node.
- **Q12(a)** (1 part): graphing the rational function, for which the current node set has no matching general rational-graphing node.
- **Q12(b)(ii), shell-volume component** (1 component): the shell-method derivation and volume interpretation were removed. The exact definite-integral evaluation was retained as a 2-mark part under current partial-fraction integration. The source marking material allocates 2 of the printed 4 marks to the shell setup and 2 to evaluating the integral, so no mark split was inferred.
- **Q12(c)** (1 part): banked-road/circular-motion force calculation, outside the current straight-line mechanics nodes.
- **Q13(b)(i)–(iii)** (3 subparts): polar conic-to-ellipse conversion, axes/foci, and polar area evaluation; no supplied current node covers these topics. **Q13(a)(i)–(iii)** were retained under current definite-integration substitution/algebraic-manipulation nodes.
- **Q14(a)(i)–(ii)** (2 subparts): intersection of conics and volume from semicircular cross-sections, outside the current syllabus nodes.
- **Q15** (1 full question): hyperbola/ellipse tangent geometry, outside the supplied current nodes.
- **Q16(b)(i)–(iv)** (4 subparts): circle-geometry/concyclicity and collinearity proof, not covered by a matching current node. **Q16(a)(i)–(ii)** recurrence integration parts were retained.

## Action required: source corrections

1. **Q1 answer-key conflict:** the supplied key says option A, but 
   \((1+i)^{12}=((1+i)^2)^6=(2i)^6=-64\), which is option B. The imported answer and criterion use B; Q1 is tagged `action_required` for human review.
2. **Q11(a)(ii) endpoint defect:** the printed bounds allow \(\alpha=\pi\), when \(z_1+1=0\), and \(\beta=\pi\), when the quotient is zero and has no argument. The imported statement uses \(-\pi<\alpha,\beta<\pi\), consistent with the included worked argument; Q11 is tagged `action_required` for human review.

No retained mark allocation was inferred, and no source figure gap remains. The Q11(b) complex-plane region and Q14 projectile/wall schematic were reconstructed with `stem_figure` vectors; no raster crop or page furniture was included. Other than the explicit scope exclusions and the two flagged source corrections above, there are no unresolved limitations.