# James Ruse 2010 Mathematics Extension 2 — import issues

Imported only current-syllabus content from `james-ruse-2010-w-sol.pdf`. The bundle contains 8 top-level question groupings, 29 retained written-response leaves, 68 retained marks, and one packaged figure. No retained mark split was inferred; after out-of-syllabus omissions, composite totals were rebuilt from the remaining printed allocations.

## Excluded material

Excluded 24 labelled out-of-syllabus parts/sections carrying 52 marks (including one unmarked contextual subpart):

- **Question 2(b)(i)–(ii)** — rational-function graph sketch and horizontal-level root-count task; no matching current assessed graphing node. **Question 2(c)(i)–(ii)** — circular banked-track/centripetal-motion forces; circular dynamics are outside the current straight-line mechanics nodes.
- **Question 3(b)(i)–(ii)** — Vieta/root-transform polynomial tasks with no close current assessed node. **Question 3(c)(i)–(vi)** — ellipse/auxiliary-circle tangents and coordinate geometry, not mapped to a current node.
- **Question 4(c)(i)–(iii)** — Euclidean circle-tangency and sine-rule geometry, outside the current complex-number/vector geometry nodes.
- **Question 7(b)(i)–(vii)** — rotated hyperbolas, asymptotes, tangents and square proof, with no matching current assessed node; part (iv) is an unmarked contextual statement for later parts.
- **Question 8(a)(i)–(ii)** — string-and-mass circular-motion mechanics, outside the current assessed mechanics nodes.
- **Question 8(b)(i)** — explaining the sphere/frustum chord and sloping-side dimensions is pure geometry with no current node. The dimensions obtained there are supplied as context for retained integration parts (ii)–(iii).

All other printed subparts were retained and classified to current syllabus nodes; no complete question number was discarded because each remaining group has at least one assessed part.

## Source clarifications requiring review

Three question groups carry the `action_required` tag:

1. **Question 5(a)(ii):** the source does not state the domain of `n`. The imported result is stated for `n > -1` (and therefore covers the likely intended non-negative-integer case); confirm the intended domain.
2. **Question 6(b)(i):** the source defines `I_n` for `n = 0, 1, 2, ...`, while the recurrence contains `I_{n-1}`. The prompt was clarified to prove it for `n ≥ 1`; confirm that this is the intended range.
3. **Question 8(b)(iii):** the printed prompt does not explicitly state the integration interval. The included worked solution uses `R/2 ≤ x ≤ R`; that interval was used to re-derive the final volume and should be confirmed against the intended geometry.

## Figure and validation

The Question 8(b) cross-section is included as an inspected crop from the source page. It was not recreated as a vector because the sphere-inside-frustum section, slice, and construction lines cannot be represented faithfully by the documented vector presets. No other source figures were needed for retained questions. Numeric results were re-derived and checked against the included solutions.

The final `.qbx` opens as a ZIP. `audit_qbx.py` reports no problems, and `check_conventions.py` reports **0 errors and 0 warnings**.
