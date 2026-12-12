# Girraween 2021 Mathematics Extension 2 paper — issue report

## Excluded out-of-syllabus material

- **Question 14(c)(ii)–(iii):** omitted; these parts extend the box problem to externally driven horizontal motion with nonlinear resistance, which does not map to the supplied current assessed nodes. Current-syllabus force resolution in Q14(c)(i) is retained. (2 excluded subparts.)
- **Question 16(a)(i)–(iv):** the complete inverse-square gravitational-motion part is omitted because it does not map to the supplied current assessed nodes. (4 excluded subparts.)

**Excluded count: 6 numbered subparts.** No retained question includes these excluded tasks.

## Action-required findings

- **Q13 — printed marks mismatch:** the heading states 15 marks, while the printed subpart allocations add to 16 (2 + 3 + 2 + 4 + 1 + 2 + 2). The imported parent total is set to 16 to preserve every printed subpart mark and satisfy the required nested-mark sum; this is flagged `action_required`.
- **Q13(e)(iii) — domain correction:** the source says the trigonometric inequality holds for all real angles, although `csc` and `sec` are undefined at multiples of `π/2`. The retained prompt restricts the claim to angles where both sides are defined; this is flagged `action_required`.
- **Q14(a)(ii) — answer correction:** the supplied handwritten solution states a maximum speed of 25 m/s, but its derived relation is `v² = 9(25 − x²)`, giving `v_max = 15 m/s` at `x=0`. The imported answer and solution use 15 m/s; this is flagged `action_required`.

**Action-required count: 2 question records (Q13 and Q14).** No missing source values or inferred mark splits remain.

## Limitations

The PDF provides worked solutions but no separate formal marking rubric; concise criteria were authored from the printed marks and checked against the worked solutions. No source figure crops were used: legible diagrams were reconstructed as STEM vectors, with packaged renderings of those vectors for QBX asset compatibility. No unresolved source gaps or other limitations were identified.

## Validation

The bundle contains 16 retained top-level questions (55 nested parts) and 6 figure assets. The independent QBX audit reported no problems; `check_conventions.py` reported 0 errors and 0 warnings. The bundle was also verified as a readable ZIP archive.
