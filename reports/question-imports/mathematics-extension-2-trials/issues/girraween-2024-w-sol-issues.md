# Import issues — Girraween 2024 Mathematics Extension 2

Bundle: `/home/ubuntu/mathe2_import/output/girraween-2024-w-sol.qbx`

## Excluded out-of-syllabus material (1 subpart)

- **Question 16(b)(i), 1 mark:** excluded. It asks students to plot sample values and sketch the scalar function \(y=\sqrt{16-x^2}\sin(\pi x/2)\). No current assessed node covers graphing this arbitrary scalar function. The adjacent three-dimensional parametric spiral in Q16(b)(ii) is retained and mapped with the vector-curve and sphere nodes.

## Action required (1 item)

- **Question 13(c)(ii):** the source states that “the square root of an irrational number is also irrational” without specifying a positive real radicand. The imported wording specifies a **positive real irrational number**, the condition needed for the real-valued statement and its proof. This is flagged `action_required` on Q13 for reviewer confirmation.

## Inferred criteria and resolved corrections

- The source contains worked solutions and printed marks, but no detailed point-by-point marking guide. Internal marking criteria were reconstructed from those solutions for **29 multi-mark written-response leaves**. Printed marks and nesting were preserved; no parent mark splits were inferred or changed.
- The Q6 multiple-choice key is **B**, confirmed by re-deriving the half-plane and checking the included worked solution.
- All retained numeric results were re-derived and checked against the included solutions. No other source gaps were identified.

## Figures and limitations

- Reconstructible retained figures use editable `stem_figure` vectors with packaged SVG companions. Q16(b)(ii)’s dense three-dimensional spherical-spiral illustration is an inspected, packaged crop because a vector reconstruction would not faithfully preserve its projected shading and spiral path. The crop excludes page furniture.
- No other figure or source limitations were identified.

## Validation

The final `.qbx` exists and opens as a ZIP. Independent `audit_qbx.py` and `check_conventions.py` runs passed: **0 audit problems, 0 convention errors, 0 warnings**. The bundle contains one paper, 16 top-level questions, 99 retained marks, and 6 packaged assets.