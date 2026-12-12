# Import issues — James Ruse 2019 Trial HSC Mathematics Extension 2

## Import result

The bundle contains 7 top-level questions and 22 nested parts (49 retained marks). Included: Q6, Q9, Q11, Q12(b)(iii), Q13(c), Q15(a)(i)–(iii) and (c), and Q16(a), (b)(i)–(ii), and (c)(ii)–(iii). All retained leaves have complete answers, worked solutions, marking criteria, and required answer areas; each retained question is classified to current node ID(s), code(s), and exact syllabus path(s) in the bundle.

## Excluded out-of-syllabus material — 25 parts/questions

- **Q2** — rotating object/radius calculation; uniform circular motion is not an assessed current node.
- **Q3** — implicit differentiation and tangent slope; the tested differentiation content is outside the current assessed nodes.
- **Q4** — quartic-root power sums/Newton-sum algebra; no current node covers this topic.
- **Q5** — conic equation and eccentricity; conics are outside the current assessed nodes.
- **Q7** — selecting letters with repeated letters; combinatorics is outside the current assessed nodes.
- **Q8** — tangent geometry for touching circles; not a current assessed node.
- **Q10** — qualitative growth/concavity from a derivative defined by an integral; this accumulation-function/FTC application is not a current assessed node.
- **Q12(a)(i)–(iv)** — function transformations, derivatives, and sketches based on the supplied graph; these tested graph/calculus topics are outside the current assessed nodes.
- **Q12(b)(i)** — sketching the square-root and reciprocal-root functions; no applicable current node.
- **Q12(b)(ii)** — deriving a volume-of-revolution integral by cylindrical shells; the shell method is not a current assessed node. Its printed integral is retained as given context for the assessed evaluation in (b)(iii).
- **Q13(a)(i)–(ii)** — transformed cubic-root polynomial and root-condition algebra; no applicable current node.
- **Q13(b)(i)–(iii)** — hyperbola sketch, asymptotes, directrices, and auxiliary-circle geometry; conic material is outside the current assessed nodes.
- **Q14(a)** — exponential equation with exactly one solution; not an assessed current node.
- **Q14(b)(i)–(iv)** — circular-motion forces and subsequent projectile motion; these mechanics applications are outside the current assessed nodes.
- **Q15(b)** — arrangements of six people among rooms; combinatorics is outside the current assessed nodes.
- **Q16(c)(i)** — trapezoidal-rule approximation; numerical integration by this rule is not an assessed current node.

Q13(c) is retained and uses the source’s printed direction of slicing: horizontal slices parallel to the x-axis, giving square side \(e^y-e\) in magnitude and volume \(\int_0^1(e-e^y)^2\,dy=(4e-e^2-1)/2\). The result was checked against the supplied worked solution.

## Action-required source issues / clarifications — 2

1. **Q1 (not imported; current-topic source defect):** the distance from \(z\) to \(-\bar z\) is \(|z-(-\bar z)|=|z+\bar z|=2|\operatorname{Re}z|\). Option A gives \(2\operatorname{Re}(z)\) without an absolute value, and none of the printed options is correct for unrestricted complex \(z\). The item was excluded rather than silently changing the stem or answer choices. Source repair is needed before it can be imported.
2. **Q16(c)(iii):** the source’s strict inequality fails at \(n=1\). The retained standalone wording makes the implied domain \(n\ge2\) explicit; the proof uses strict concavity of \(\ln x\), trapezoid lower bounds on each unit interval, and the exact integral from part (ii). This is a domain clarification, not a mark split.

No retained marks were inferred or redistributed: all kept subpart marks are printed in the source, and composite totals were rebuilt from those retained marks. No other source gaps or corrections were identified.

## Figure and validation notes

The source’s hand-drawn 3-D square-cross-section diagram for Q13(c) was not faithfully representable by a simple vector preset. A tight crop was therefore used as the last-resort figure format; it was inspected after cropping, preserves the complete labelled diagram, excludes page furniture, and is packaged in the bundle. All PDF question pages and included worked-solution/marking pages were reviewed. Final ZIP integrity check passed; `audit_qbx.py` reported no problems and `check_conventions.py` reported 0 errors and 0 warnings.
