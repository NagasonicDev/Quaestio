# Mathematics Advanced — template repair log (2026-12-13)

Template: `mathematics-advanced` · Source: `exams/mathematics-advanced/` (2020–2025 paper + marking guide per year, 12 PDFs)
Audit scope: `work/template-audit/findings/A30.txt` (S1 21 / S2 4 distinct tops; S3 3 and S4 39 touched only where the same question was already in scope) plus the S4 whole-paper duplication `adv2021q1–q31 = adv2020q1–q31`.
Output: rebuilt `frontend/public/templates/hsc/mathematics-advanced/mathematics-advanced.qb`, left uncommitted. Before: 188 tops. After: 191 tops (188 − 31 duplicated 2021 copies + 34 real 2021 questions). No other template was touched.

## Skill copy used (mandatory override)

`skills/templates/mathematics-advanced-question-import.skill` (zip) was unzipped to `work/template-repair/mathematics-advanced/skill/` and followed from there: `SKILL.md`, `WORKFLOW.md`, `import-schema.json` (used for `audit_qbx.py --schema`), `nodes.txt`, `course-instructions.md`, `scripts/`. The installed `.opencode/skills` copy was not used.

## Working-set path taken

`imports/mathematics-advanced/hsc/*.qbx` does **not** match the shipped bank (different ids — `ma2020xx` style vs shipped `adv2020qN` — and different count for 2021: 34 vs 31), so per the pipeline annex the shipped `mathematics-advanced.qb` was backed up to `work/template-repair/mathematics-advanced/scratch/backup/mathematics-advanced.qb.orig` and split into per-year `.qbx` bundles in `work/template-repair/mathematics-advanced/scratch/working/`. Those copies were edited (questions.json rewritten in Python; pre-existing asset members preserved byte-identical; new crops added as `assets/<id>.png`), audited, staged into `frontend/public/templates/hsc/mathematics-advanced/` (all six years, year-prefixed filenames), and merged with the scoped builder `node scripts/build-template-bundles.mjs --course=mathematics-advanced --force` from `frontend/`. One mishap, recovered: a first builder run with no staged `.qbx` (wrong working directory) replaced the `.qb` with an empty bank; the scratch backup was restored (verified 188 tops) before the correct staged build (191 tops). The final `.qb` is the verified staged build.

The imports' 2021 bundle was inspected and rejected as a draft: its Q1–Q10 are placeholder stubs ("Full MCQ stem … appear in the exam paper") and Q11–Q34 are raw OCR dumps with no solutions. Real 2021 content was therefore authored directly from the printed paper and marking guide, following the shipped bank's conventions (inline `$…$` maths, `answer` = final result/letter, `solution` = worked steps, list marking criteria with allocation first).

## Per-year reconciliation (printed paper vs rebuilt bank)

Every year prints 100 marks (Section I: 10 × 1 mark; Section II: 90 marks). Rebuilt per-year sums are 100 in all six years (verified on the rebuilt `course.json`), and every multipart parent equals the sum of its immediate parts (verified programmatically).

| Year | Printed questions | Tops before | Tops after | Marks (printed = rebuilt) | New crop assets |
|---|---:|---:|---:|---:|---:|
| 2020 | 31 (Q1–31) | 31 | 31 | 100 = 100 | 11 |
| 2021 | 34 (Q1–34) | 31 (all duplicates of 2020) | 34 (real 2021) | 100 = 100 | 23 |
| 2022 | 32 | 32 | 32 | 100 = 100 | 7 |
| 2023 | 32 | 32 | 32 | 100 = 100 | 0 |
| 2024 | 31 | 31 | 31 | 100 = 100 | 0 |
| 2025 | 31 | 31 | 31 | 100 = 100 | 2 |

2021 detail (transcribed from the printed paper, keys/solutions/criteria from the 2021 marking guide): Section I Q1–Q10 with keys B C D C A D A C B B (MG p.1, each independently solved — see notes below); Section II Q11 (2), Q12 (2+3), Q13 (3), Q14 (2), Q15 (2), Q16 (3), Q17 (1+2+1), Q18 (3), Q19 (3), Q20 (2), Q21 (2), Q22 (1+3), Q23 (4), Q24 (3), Q25 (3), Q26 (2+3), Q27 (2+2+3+1), Q28 (3+2+1), Q29 (2+3), Q30 (2), Q31 (4), Q32 (4), Q33 (2+2+2+2), Q34 (3) = 90. Graph/table/tree/diagram figures for Q4, Q5, Q6, Q7, Q8, Q10, Q12, Q17 (×2), Q18, Q21, Q22, Q24, Q28, Q32, Q33 are cropped assets with fine alt text; graphical MCQ options are descriptive text. Q15's printed integrand is $\sqrt{2x+4}$ (confirmed visually, paper p.13; $\int_{-2}^0\sqrt{2x+4}\,dx = \frac13[4^{3/2}] = \frac83$, matching MG).

## S1/S2 disposition table (every A30 S1/S2 id)

Disposition key: **fixed** = corrected from the source paper/MG (page cited); the 2021 ids were fixed by replacing the duplicated 2020 content at the same question number with the real 2021 question (ids `adv2021qN` retained; `adv2021q32–q34` are new ids for printed Q32–Q34, which the duplicate set lacked).

| question_id | Sev | Disposition | Evidence / fix |
|---|---|---|---|
| adv2020q1 | S1 | fixed | Printed stem (2020 paper p.2) is $y=\sqrt{2x-3}$; shipped stem dropped the square root, leaving no correct option. Stem restored verbatim; key D and options were already correct (MG p.1: D). Independent: $2x-3\ge0 \Rightarrow x\ge\frac32$. |
| adv2021q1 | S1 | fixed (replaced duplicate) | Was a copy of adv2020q1. Real 2021 Q1 (paper p.2): $\sin^2 5x$ equivalent to $1-\cos^2 5x$; key B (MG p.1), independently verified. |
| adv2023q3 | S1 | fixed | Printed stem (2023 paper p.4) is $f(x)=\frac1{\sqrt{1-x}}$; shipped dropped the root. Restored; key A (MG p.1), options unchanged. Independent: $1-x>0 \Rightarrow x<1$. The audit's "no correct option" followed from the shipped transcription, not the print. |
| adv2024q6 | S1 | fixed | Printed stem (2024 paper p.4) is $f(x)=\frac1{\sqrt{x^2-1}}$ with options $[-1,1]$, $(-\infty,-1]\cup[1,\infty)$, $(-1,1)$, $(-\infty,-1)\cup(1,\infty)$; shipped stem/options were garbled ($\infty$ read as 3, root dropped). Restored verbatim; key D (MG p.1). Independent: $x^2-1>0$. |
| adv2020q5 | S1 | fixed | Four parabola panels cropped as assets `adv2020q5a–d` with fine alt text (2020 paper p.4); options rewritten as descriptions of each graph (no bare "Graph A" text). Key C (MG p.1); independently: opens down, axis $x=b/2>0$, y-intercept 1 ⇒ C. |
| adv2020q7 | S1 | fixed | Graph cropped (`adv2020q7_graph`, 2020 paper p.5). Key A (MG p.1); independently: $12 + (12+2\pi) + 0 = 24+2\pi$ (rectangle, rectangle+semicircle of radius 2 above $y=3$, cancelling signed triangle). |
| adv2020q8 | S1 | fixed | Graph cropped (`adv2020q8_graph`, 2020 paper p.6). Key A (MG p.1); independently: increasing, concave down at $x=1$, and $f(1)>f'(1)>0$. |
| adv2020q9 | S1 | fixed | Four normal-curve panels cropped (`adv2020q9a–d`, 2020 paper p.6) with alt text giving each shaded band's bounds against the $\mu\pm\sigma$ ticks; options rewritten descriptively. Key C (MG p.1); independently: region between the 10th percentile ($\approx\mu-1.28\sigma$) and lower quartile ($\approx\mu-0.67\sigma$) is panel C. |
| adv2020q10 | S1 | fixed | $f$/$g$ graphs cropped (`adv2020q10_graph`, 2020 paper p.7). Key D (MG p.1); independently: $h'=0$ when $g(x)\approx0.8$ (twice on $[1,5]$) or $g'(3)=0$ ⇒ 3. |
| adv2021q5 | S1 | fixed (replaced duplicate) | Real 2021 Q5 (paper p.4): graph of $y=10(0.8)^x$; four panels cropped (`adv2021q05a–d`), options descriptive. Key A (MG p.1); independently: decreasing, y-intercept 10. |
| adv2021q7 | S1 | fixed (replaced duplicate) | Real 2021 Q7 (paper p.6): local min at $x=-2$, local max at $x=3$; graph cropped (`adv2021q07_graph`). Key A (MG p.1); independently: $f''(-2)>0$, $f'(3)=0$, $f(0)<0$ ⇒ $f(0)<f'(3)<f''(-2)$. |
| adv2021q8 | S1 | fixed (replaced duplicate) | Real 2021 Q8 (paper p.7): graph cropped (`adv2021q08_graph`). Key C (MG p.1); independently: simple root at negative $x$, triple root at positive $x$, $f(0)>0$ ⇒ $y=(x+1)(2-x)^3$ only. |
| adv2021q9 | S1 | fixed (replaced duplicate) | Real 2021 Q9 (paper p.7, text-only). Key B (MG p.1); independently worked in log notes below (parity gives even $h$). |
| adv2021q10 | S1 | fixed (replaced duplicate) | Real 2021 Q10 (paper p.8): tangent line diagram cropped (`adv2021q10_graph`). Key B (MG p.1); independently verified numerically below. |
| adv2022q7 | S1 | fixed | Printed graph (2022 paper p.5) peaks at the marked point $(\pi/4,\,3/(2\pi))$; the shipped stem misread this as a peak height of $3/(4\pi)$ with base $1/\pi$–$\pi$. Stem restored verbatim, graph cropped (`adv2022q7_graph`). Key C $=\pi/4$ (MG p.1; options $1/\pi$, $3/(2\pi)$, $\pi/4$, $\pi$). Independently: mode is the peak's x-coordinate. |
| adv2022q8 | S1 | fixed | Printed stem (2022 paper p.6): shaded $A$ (above axis on $[0,1]$) area $\frac12$, shaded $B$ (below axis on $[1,2]$) area $\frac32$; graph cropped (`adv2022q8_graph`) so the positions of $A$/$B$ are unambiguous. Key C (MG p.1); independently: even function, $2(\frac12-\frac32)=-2$. |
| adv2022q10 | S1 | fixed | Given $f$/$g$ panels and the four option panels cropped (`adv2022q10_given`, `adv2022q10a–d`, 2022 paper p.7); options rewritten descriptively. Key B (MG p.1); independently: $f\ge0$ forces the negative central lobe (small $f$) plus positive outer branches (large $f$) of panel B only. |
| ma2025q9 (shipped id `ma2025q09`) | S1 | fixed | $f'$ graph cropped (`ma2025q09_graph`, 2025 paper p.7); printed options are half-open intervals $[6.2,6.4)$ etc. (shipped had round brackets). Key B (MG p.1); independently: $f'(1)=2$ from the graph, $f'$ decreasing on $[1,1.1]$ ⇒ $f(1.1)\approx6.19\in[6.0,6.2)$. |
| ma2025q10 | S1 | fixed | $f$ graph cropped (`ma2025q10_graph`, 2025 paper p.8). Key C (MG p.1); independently: $f(e^x)$ stationary iff $e^x$ is a positive stationary $x$-value of $f$ — two of $f$'s three stationary points qualify. |
| adv2020q28 (part a) | S1 | fixed | Printed part (a) (2020 paper p.32): "**Two adults who both work** are chosen at random…" — the shipped stem omitted the sample size. Stem restored verbatim (part b likewise). MG working kept (MG pp.20–21): empirical-rule $P(15<\text{pay}<30)=81.5\%$, answer $1-(0.185)^2=0.965775$. Note: the exact normal value is $\Phi(1)-\Phi(-2)=0.8186$ (→ 0.9671); the MG's empirical-rule approximation is the official expected method and is retained as the marked answer, with the discrepancy recorded here rather than silently "corrected". |
| adv2021q28 | S1 | fixed (replaced duplicate) | Real 2021 Q28 (paper pp.26–27, MG pp.16–17): $f(x)=8-2^x$ shaded region (graph cropped, `adv2021q28_graph`); parts (a) $24-\frac7{\ln2}$ (3), (b) transformed sketch with asymptote $y=-8$ and x-intercept $x=2$ (2), (c) $\frac7{\ln2}-24$ (1), all transcribed from MG sample answers. |
| adv2020q20 | S2 | fixed | Printed stem (2020 paper p.18): velocities recorded **every minute** over 5 minutes; table $t=0,\frac1{60},\dots,\frac5{60}$ hours, $v=60,55,65,68,70,67$ km/h. Shipped stem wrongly stated $t=0,1,2,3,4,5$ **hours** and a garbled solution formula. Stem/table/integral restored verbatim (table as a table block); solution replaced with the MG's (MG p.9): $\frac{5/60}{2\times5}[60+67+2(55+65+68+70)] = \frac{643}{120} \approx 5.4$ km. The shipped answer 5.4 km was correct; the audit's 321.5 km follows from its reading of the shipped (wrong) stem, not the printed table. |
| adv2021q20 | S2 | fixed (replaced duplicate) | Real 2021 Q20 (paper p.17, MG p.9): $y=1$ meets $y=2\sin4x$ on $[0,\pi/4]$ at $x=\pi/24,\,5\pi/24$. Transcribed with MG solution. |
| ma2025q17 (part c) | S2 | fixed | Printed part (c) (2025 paper p.19): balance first below $400 000$. Shipped answer/solution said 84 months. Corrected to the MG's worked answer (2025 MG p.10, rendered and read as the sample answer is an image): $(1.005)^n=748/348$, $n=153.4\ldots$ ⇒ **154 months**. (Also fixed the $\frac{}{(1.005)^n-1}{0.005}$ mangling in part (b)'s solution and restored the parent stem verbatim — same question.) |
| ma2025q26 (parts a/b) | S2 | fixed | Printed formula (2025 paper p.28) is $A(x)=\frac14\left(\sqrt3\,x^2+\frac{(100-3x)^2}{\pi}\right)$; shipped dropped the $\sqrt3$ (and mangled $\frac14$), contradicting its own part (b). Stem, answer and solutions restored from the paper/MG (MG pp.18–19): triangle term $\frac12 x^2\sin60^\circ=\frac{\sqrt3}{4}x^2$; endpoints $2500/\pi\approx796$ (all circle) vs $\approx481$ (all triangle), so the maximum is at $x=0$. |

Plus the S4 umbrella item, none of whose ids survive as duplicates: `adv2021q1–q31` duplicate content **removed** (31 copies) and replaced question-by-question with the real 2021 paper (Q1–Q34), verified against the printed 2021 paper page by page (Section I pp.2–8; Section II pp.10–38). No question was removed for any other reason; no `action_required` tags were needed — every S1/S2 defect traced to transcription or missing figures, not to suppressed/absent source material (rule 7 was checked for each item; none applied).

### Independent-solving notes (disputed/shifted keys)

- **2021 Q9**: $h(-x)=f(g(-x))=f(g(x))=h(x)$ because $g$ is even, so $h$ is even ($f$'s oddness does not enter). Hence $h(-k)=h(k)$ and $h'(-k)=-h'(k)=-m$; tangent at $-k$: $y=-mx+c$. Key B confirmed (initially mis-derived as odd ⇒ C; recomputation confirms MG).
- **2021 Q10**: tangency of $y=mx$ to $y=\cos x$ at $x=a$: $m=-\sin a=\cos a/a$. Numerically $a\approx6.121$ (in $(3\pi/2,2\pi)$), $m\approx0.1612$, $1/a\approx0.1634$, $1/(2\pi)\approx0.1592$, so $\frac1{2\pi}<m<\frac1a$. Key B confirmed.
- **2020 Q20 / Q28a / 2025 Q9**: see table rows — in each case the MG key/answer is retained, the shipped stem or solution (not the key) was the defect, and the independent computation is recorded.

## Validation performed

- `scripts/audit_qbx.py` (unzipped skill copy) with `--schema <bundle import-schema.json> --all` on the six staged bundles: **1131 problems before → 981 after**. All 981 remaining problems are pre-existing legacy classification drift on untouched questions (921 node-id/code pairing, 30 unknown codes, 30 unresolvable node names) caused by the skill schema predating the shipped template's node regeneration (17 codes renamed, 172 shared codes with shifted ids — measured directly). **Zero audit problems reference any touched or new (2021) question** (verified by id search over the audit output); the two problems initially reported on the new adv2021q17 asset declaration were fixed and re-audited clean.
- Scoped builder run: `6 .qbx -> 1 .qb | 191 questions (364 nested) | 91 assets | 0 unclassified`. Top-level count 191 = 188 − 31 documented duplicate removals + 3 net new printed questions (2021 Q32–Q34). Surviving question ids are stable.
- Placeholder grep on all touched/new questions in both the staged bundles and the rebuilt `course.json`: **0 hits** for `ACTION_REQUIRED`, "preserved in packaged", "not retained", "must be attached", "Solve the printed mathematical problem", "Printed subquestion", "[Figure", "See exam paper", bare-letter/graph-letter options, or `\frac`-mangling artefacts (`rac1`/`rac14`); MCQ keys checked against MG keys for every touched/new multiple-choice question (all agree); every referenced asset id resolves to a file in the rebuilt zip (91 asset files).
- Per-year marks on the rebuilt bank: 100/100/100/100/100/100; all parts sum to parents.
- Spot-checked the rebuilt `course.json` directly: option texts, keys, table blocks (2020 Q20, 2021 Q2/Q22/Q25/Q32/Q34), part answers (2025 Q17c = 154 months; Q26 $\sqrt3$ formula), and image blocks/assets for all fixed graph questions.

## What was NOT checked

- Untouched questions (all except the 25 S1/S2 tops and the replaced 2021 set) were not re-verified against their papers; their stems, solutions and legacy full-page `source_page` image assets (2023/2024) were carried over unchanged, per the "fix S3/S4 only where the same question is touched" scope. The 981 legacy classification audit problems above belong to those untouched questions.
- No pixel-level inspection of untouched legacy images; new crops were visually checked via per-year contact sheets (two crops, adv2021q22_diag and adv2021q32_curve, were re-cropped after inspection; adv2021q32_curve also had stray stem text whitened in the crop corner).
- Frontend production build/tests were not run (per instructions; the controller runs those centrally). LaTeX rendering in the app was not exercised — solutions were checked as text against the MGs.
- 2025 MG sample answers for Q17 (a)/(b) are images in the PDF; Q17(c)'s image was rendered and read (154 months), and (a)/(b) were verified algebraically against the shipped solutions, which were already correct apart from the mangled fraction fixed under Q17c.
