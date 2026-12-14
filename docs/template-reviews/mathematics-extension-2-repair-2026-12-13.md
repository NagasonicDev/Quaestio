# Mathematics Extension 2 — template repair log (2026-12-13)

**Status: PARTIAL.** This pass closes every S1/S2 finding in assignments
A54–A61, the HSC 2020–2025 block and both named placeholder papers in A42
(HSC 2020) / A47 (bh2013) / A51 (nsb18q13–16), plus the one exact-duplicate
pair. The remaining scan-imported trial defects in A42 (Abbotsleigh tail) and
A43–A52 are **not** repaired in this pass and are listed explicitly below
(§6) — they are not silently dropped. Their source PDFs do exist in
`exams/mathematics-extension-2/*-w-sol.pdf`, so they are *remaining work*,
not rule-7 suppressed material.

- Slug / shipped file: `mathematics-extension-2` —
  `frontend/public/templates/hsc/mathematics-extension-2/mathematics-extension-2.qb`
  (rebuilt, uncommitted)
- Counts: **1556 → 1555 top-level questions** (1 documented removal, §5).
  Answer-key/marks/asset checks in §7. Nested objects 6837, assets 386 files,
  0 unclassified in the rebuilt bank.
- Audit accounting (findings A42–A61 header distinct-top counts):
  S1/S2 tops in scope ≈ **570** (A42 57, A43 49, A44b 56, A45b 64, A46 65,
  A47 45, A48 63, A49b 40, A50 41, A51 38, A52 33, A54 3, A55 4, A56 3,
  A57 1, A60 5, A61 3; A53/A58/A59 have no S1/S2). The audit summary headline
  (≈214 S1 / ≈350 S2) differs slightly due to subpart-vs-top counting
  (notably A49b). **Fixed 93, removed 1, remaining 477** (see §6).

## 1. Skill authority used (bundle, not installed copy)

Used **only** the bundle skill unzipped to
`work/template-repair/mathematics-extension-2/skill/` from
`skills/templates/mathematics-extension-2-question-import.skill`
(SKILL.md, WORKFLOW.md, import-schema.json, nodes.txt,
course-instructions.md, scripts/). The installed
`.opencode/skills/mathematics-extension-2-question-import` copy was **not** used.

Material differences relied on:

1. **Nodes.** Bundle `import-schema.json` (45,091 bytes) lists **169**
   syllabus dot-point nodes and `nodes.txt` (32,950 bytes) gives their full
   paths. The installed copy has only 23 topic-level nodes (3,771-byte schema,
   1,748-byte nodes.txt). All classification in staged bundles is therefore
   bundle dot-point classification (ids + full `" / "` paths).
2. **course_id.** Bundle schema id is `course_mathematics_extension_2`;
   installed schema says `mathematics-extension-2`. Staged bundles use the
   bundle id.
3. **Tags.** Bundle `valid_tags` does **not** list `action_required`
   (15 tags); the installed schema adds it. No question repaired here was
   tagged `action_required` (no rule-7 suppressed material was found in the
   touched set).
4. **Bundle vs shipped (TS template) node numbering differs materially.**
   The shipped bank's node ids come from `courseTemplates.ts` dot-point
   expansion, which numbers the same 169 nodes differently: bundle
   `HSC-M4-D1…D5` (trigonometric-product identities) are TS
   `HSC-M1-T1-D13…D17`, TS `HSC-M4-D1…D11` are bundle `HSC-M4-D6…D16`, and
   111 other codes share the code but a different numeric id. Staged bundles
   therefore carry bundle `node_ids` + bundle full-path `node_names` with
   `node_codes: []`, so `build-template-bundles.mjs` (which remaps by code
   first, then by full path, then by path suffix) resolves classifications
   by name against TS paths instead of mis-mapping M4 codes by code.
   Measured on a baseline rebuild of the unedited split: the only
   classification loss is the 5 TS trig dotpoints (`HSC-M1-T1-D13…D17`) on
   57 tops, which retain topic/module classification; 0 unclassified.
5. Bundle `scripts/audit_qbx.py` was run per staged bundle with
   `--schema <bundle import-schema.json>` (see §7). The bundle
   `export_schema_version` is 1; staged bundles use 1 (shipped `.qb` uses the
   frontend export version 4, stamped by the build script).

## 2. Working set and pipeline (path taken)

`imports/mathematics-extension-2/hsc/` contains only the six HSC bundles
2020–2025 (96 questions), which do **not** match the shipped 1556-top bank,
so per the assignment the shipped `.qb` was split: `course.json` questions
were grouped by `source.year` into 17 per-year scratch bundles
`work/template-repair/mathematics-extension-2/staged/<year>-mathematics-extension-2.qbx`
(2010–2026; assets carried by `asset_path`, bytes preserved; classification
transformed TS→bundle as in §1.4). Pristine backup:
`work/template-repair/mathematics-extension-2/backup-mathematics-extension-2.qb`.
Edits were made only in scratch (`transplant.py`, `fix_bh2013.py`,
`fix_nsb18.py`, `fix_withsol.py`), each staged bundle was audited with the
bundle audit (§7), then **all 17** bundles were staged into
`frontend/public/templates/hsc/mathematics-extension-2/` and rebuilt with
`node scripts/build-template-bundles.mjs --course=mathematics-extension-2 --force`
(from `frontend/`): `17 .qbx -> 1 .qb | 1555 questions (6837 nested) |
386 assets | 0 unclassified`. Top-level count equals 1556 − 1 documented
removal (§5). No other template was touched; `copy-hsc-bundles.mjs`, unscoped
builds, `extract.py` and frontend builds/tests were not run (controller runs
those centrally, per annex).

Note: question order in the rebuilt bank is year-file order (the build
consumes sorted `.qbx` files); question ids are unchanged except the one
removal in §5.

## 3. Fixed — HSC 2020–2025 (A42 HSC block; 96 tops transplanted, 52 of them S1/S2-flagged)

Shipped HSC tops differed materially from the clean imports bundles
(e.g. shipped 2020 Q1–16 were one-line placeholders with no options/parts;
shipped 2021–2025 bodies/keys/answers carried the A42 defects). Each shipped
HSC top was therefore replaced with its imports counterpart (same printed
question), **keeping the shipped top-level `question_id`** for stability
(2022 shipped `q01…q16`, 2023/2024 shipped
`2023-hsc-mathematics-extension-2-q01…`, 2025 shipped `me22025q1…`).
Imports part ids were regenerated under the shipped top id where they were
absent; imports assets were renamed `hsc<year>_<id>` to avoid collisions,
declared on their owning question/part, and included in the staged bundle.
2023 extended questions (imports are flattened there) were **hybrid-split**:
the shipped nested part skeleton (labels/marks, verified against the printed
paper) was kept and filled with the imports bodies/solutions/criteria split
by part, with imports diagrams attached to their owning parts; shipped
generic top-level "Official source figure" images were dropped.

Verification: imports MCQ keys match the official marking-guide answer keys
(`exams/mathematics-extension-2/<year>-hsc-…-mg.pdf` p.1) for every year —
2020 `BBCADADBCB`, 2021 `BABCDADDBC`, 2022 `ADBCCADBDC`, 2023 `CDBCABADDB`,
2024 `DCABDACABD`, 2025 `DBCBABDACD`.
Per-year marks sum to the printed 100 in all six years (final bank).
A42 S1/S2 HSC tops closed: 2020 `me2202001…me2202016` (16); 2021
`me2202101, me2202107, me2202111, me2202113, me2202114, me2202115,
me2202116` (7); 2022 `q02, q06, q08, q09, q13, q15, q16` (7);
2023 `…-q04, -q07, -q10, -q12, -q13, -q14, -q15, -q16` (8);
2024 `…-q02, -q08, -q10, -q11, -q12, -q13, -q14, -q16` (8);
2025 `me22025q8, me22025q10, me22025q11, me22025q14, me22025q15,
me22025q16` (6). Total 52. (The other 44 HSC tops were also transplanted;
they were not S1/S2-flagged. 2023 Q11 generic-answer S3s are also cured by
the hybrid fill.)

## 4. Fixed — placeholder papers and with-solutions S1/S2 (41 tops)

### 4a. bh2013 (`bh2013-q1…q16`, A47 S1) — re-transcribed from `baulkham-hills-2013-w-sol.pdf`

Paper pp.2–10 and handwritten worked solutions (PDF pp.12–19; MCQ key list
on solution p.12) were read page by page (rendered pages). Independently
solved MCQs agree with the key list: **1A 2C 3C 4B 5B 6C 7B 8A 9C 10D**
(shipped placeholder keys were wrong on Q2, Q3, Q5, Q6, Q7, Q9, Q10; shipped
Q7/Q8 stems also had wrong polynomials, corrected to printed
$x^{3}-3x+4=0$ and $x^{3}-4x^{2}+9x-10=0$ with root $1+2i$).
Q11a was restructured to the printed nested (i) 1 + (ii) 2 marks.
Figures cropped and read back: Q4 circle (paper p.3), Q13c two circles
(p.7), Q15c parabolas (p.9), each attached to its owning part with fine alt
text. Classification set to specific bundle nodes (conic/permutation topics
in this old-syllabus paper have no bundle dotpoint; nearest topic nodes used
and confidence is implicit in the node choice — no `action_required` added).
Marks: Section I 10×1 + Q11–16 15 each = 100; parts sum to parents.

### 4b. nsb18 (`nsb18q13…q16` A51 S1; `nsb18q1/q2` A51 S2)

From `north-sydney-boys-2018-w-sol.pdf` (typed paper pp.7–11 read as page
images; handwritten solutions PDF pp.21–32 read for Q13–16; Section I answer
sheet PDF p.12). Q1 stem corrected to printed
$\overline{(i/z)}$ with $z=\sqrt3+i$, key **B** $(1-i\sqrt3)/4$
(shipped stem garbled, key C wrong); Q2 key corrected to **A** $1/\sqrt2$.
Q13: f(x) graph, two-circles diagram cropped (paper pp.7–8); Q14a
hyperbola/parabola diagram and Q14b parallelogram diagram cropped (p.9);
Q13a sketch answers describe the worked sketches (PDF p.21); Q13b volume
$126\pi^{2}$; Q14a locus $y=-2x^{2}/a$ with $x>0$ or $x<(-ac^{2}/2)^{1/3}$;
Q14b(iv) $\omega+z=-1+3/\sqrt2+i(\sqrt3+3/\sqrt2)$; Q15b(ii) body exponent
corrected to $(1+x^{2})^{5/2}$, value
$\frac{67\sqrt2+15\ln(1+\sqrt2)}{48}$; Q16a parts relabelled to printed
(i)–(viii) (shipped numeric labels replaced). Shipped skeleton marks were
retained except where printed marks differed only by the unmarked
"copy diagram" instruction (Q13c(iii): shipped 1 mark retained; printed
paper marks ii=2, iii=2 with (i) unmarked — total for (c) remains 4).

### 4c. With-solutions series S1/S2 (A54–A61; 19 tops)

| Top id | Fix (source checked in named w-sol PDF unless stated) |
|---|---|
| fort-st-2019-w-sol-fortst201906 | Option A corrected to $a=g-\frac{k}{m}v^{2}$ (all printed options were force-like after $a$); solution rewritten. |
| fort-st-2023-w-sol-q08 | Stem narrowed with $\operatorname{Re}z\ne0$, $\operatorname{Im}z\ne0$, $|z|\ne1$ so D (trapezium) is uniquely correct; solution completed. |
| fort-st-2023-w-sol-q15 (c-ii/iii/iv) | Printed stem verified (r₁ base $\mathbf i+2\mathbf k$); shipped solutions had used base $(0,1,2)$. c-ii values corrected ($\lambda=6,\mu=14$); c-iii vector corrected to $(q-2p-2,\ q-3p+4,\ 3q+p-1)^T$; c-iv solved: $p=101/150, q=16/75$, $|AB|=47/\sqrt{150}$. |
| fort-st-2025-w-sol-fortst2025q12 (b) | Stem amended with $\operatorname{Re}(z)\ne0$ (printed $ze^{i\theta}$ denominator vanishes for purely imaginary $z$); answer/solution cleaned ($\phi=1/(r\cos\theta)$). |
| fort-st-2025-w-sol-fortst2025q16 (b) | Stem amended with "$n$ a positive integer" (printed claim false without it, e.g. $n=-1,\ r=101,\ s=t=11/10$); proof completed via AM-GM expansion. |
| fort-st-2026-w-sol-fortst202615 (c-ii) | Answer corrected: shipped $\sec^{8}$ evaluated as $\sec^{4}$; correct $\operatorname{Re}=768\sqrt2-1088$ (a=768, b=−1088). |
| fort-st-2026-w-sol-fortst202611 (d-ii) | Stem: "parallel to $\mathbf i+\mathbf j+\mathbf k$" → "in the same direction as $\mathbf i+\mathbf j+\mathbf k$ (a positive scalar multiple)", fixing d-ii/d-iii ambiguity. |
| girraween-2017-w-sol-q09 (b-ii) | Body RHS corrected: $\cos(\pi/12)=(\sqrt2+\sqrt3)/(2\sqrt2)$ (>1, impossible) → $\sqrt{2+\sqrt3}/2$. |
| girraween-2015-w-sol-girraween2015_q8 | Two correct options (B shells/washers equivalent): option C amended $4\pi\to2\pi$ so B is unique; solution meta removed. |
| girraween-2015-w-sol-girraween2015_q11 (b) | Container misreference "part (a)(i)" removed (printed: (b)(i) $(x+iy)^2=7-24i$, (ii) "Hence solve $2z^2+6z+(1+12i)=0$"); b-ii second root corrected $-3+3i/2\to-7/2+3i/2$. |
| girraween-2020-w-sol-q07 | Option D "Any of the above can happen" (literally true existentially) replaced with false universal $a^{2}+b^{2}>2ab$; B uniquely universally true. |
| james-ruse-2022-w-sol-q04 | Printed displacement–time graph cropped from `james-ruse-2022-w-sol.pdf` p.3 and attached (replacing the bare `[function:]` block) with fine alt text (amplitude 4, zeros at 0.5/1.5, min −4 at t=1, max at t=2). Key C verified. |
| james-ruse-2018-w-sol-q02 | Stem amended "non-real root $\omega\ne1$" ($\omega=1$ gives $-1/16$, not offered); solution completed: denominators $\omega,-\omega^{2}$, value $\omega+\omega^{2}=-1$ (A). Printed expression verified in source PDF p.2. |
| james-ruse-2020-w-sol-jamesruse202010 (c-ii) | Area formula corrected (dimensionally wrong scalar−vector): $\lVert\mathbf u\rVert^{2}\mathbf v-(\mathbf v\!\cdot\!\mathbf u)\mathbf u$ over $\lVert\mathbf u\rVert$, in stem target, answer and solution. |
| james-ruse-2020-w-sol-jamesruse202011 (c-ii) | Stem restricted to $k\ge2$ (at $k=1$: $S_1=1$, $1+\ln1=1$, strict inequality false); answer/solution completed. |
| james-ruse-2023-w-sol-jr2023_q08 | Correct option text corrected to period $2\pi/|b|$ (printed $2\pi/b$ strict-correct only for $b>0$; stem allows $b<0$). |
| james-ruse-2023-w-sol-jr2023_q15 (c-i/c-ii) | c-i stem now specifies $C$ beyond $B$ on ray $AB$ → $z_3=4z_2-3z_1$; c-ii stem now states the target $k$ formula explicitly and the missing conditions ($D$ on ray $OB$, $z_4=kz_2$); solution completed by dot-product expansion (verified algebra). |
| james-ruse-2026-w-sol-jamesruse2026wsol07 | Key corrected A→C (situation 4 makes implication true); self-contradictory shipped solution replaced. |
| james-ruse-2026-w-sol-jamesruse2026wsol04 | Overlapping options repaired: A amended to "Parallelogram but not a rhombus" so rhombus (C) is uniquely the specific type; solution cleaned. |

No `action_required` dispositions were needed in §3–4: all touched material
was present and legible in the named source PDFs. (Printed-source defects
that made a stem false — fort2025q12b/q16b, jr2023q15c, girr2015q8 options —
were repaired by the minimal stem/option amendments noted above and logged
here; the underlying printed defects are recorded in the table.)

## 5. Removed (1)

- `james-ruse-2012-w-sol-jr1205` removed as an exact duplicate of
  `barker2024-q3` (identical stem, option set and correct value
  $p=-2,q=4$; option order differs). Surviving id `barker2024-q3` is stable
  and was not S1/S2-flagged in A46. Count 1556→1555 is solely this removal
  (A59 S4 duplicate).

## 6. Remaining S1/S2 (477 tops) — explicit list, partial pass

Disposition for every top below: **remaining — not yet repaired in this
pass** (source PDFs exist in `exams/mathematics-extension-2/`; no rule-7
suppression evidence was found for this set, and none was tagged
`action_required`). Findings files use compressed shorthand (bare `q##`,
`trial-q##`, `sol##`, subpart suffixes) that collides across papers, so to
avoid mis-mapping, each assignment's S1/S2 id tokens are reproduced
**verbatim** from its preferred findings file (A44b/A45b/A49b where a `b`
return exists, per the audit reconciliation). Tokens already fixed above
(HSC/bh2013/nsb18/with-solutions) are annotated in the per-assignment
headers; all other tokens remain.

Per-assignment remaining counts (header distinct tops − fixed):
A42: 5 (Abbotsleigh 2010/2011 tail: `abbotsleigh201001-d-ii`,
`abbotsleigh201002-a-ii`, `abbotsleigh201005-c-ii/c-iv`,
`abbotsleigh201101-a/b`, `abbotsleigh201102-d`) ·
A43: 49 · A44b: 56 · A45b: 64 · A46: 65 · A47: 29 (45−16 bh2013) ·
A48: 63 · A49b: 40 · A50: 41 · A51: 32 (38−6 nsb18) · A52: 33 ·
A53–A61: 0 S1/S2 remaining (A53/A58/A59 S4-only; A59 duplicate removed in §5).

### Verbatim S1/S2 lines from findings (preferred return per assignment)


#### A42 (A42.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 placeholder stems: me2202001-me2202016 all BODY 'Solve the printed mathematical problem using relevant reasoning and calculations', generic ANSWER/SOL — no stem/data/options anywhere. Replace with full HSC 2020 stems.`
- `S1 missing diagram/data/undefined: me2202101 (cube diagram), me2202113-a/c-ii (supplied plane, regions A/B), me2202115-a-i/a-ii (false premise xy<=(x+y)/2; e.g. 100<=10), me2202116-b (times unspecified, derivation wrong), q09 (N undefined), 2023-q12-c (friction/mass absent), 2023-q13-c (no initial conditions), 2023-q14-b/c-i/c-ii (amplitudes/phases/v1 undefined), 2023-q15-b-ii (identity unstated), q15-c (curve unspecified), 2023-q16-c (x,y,z,w undefined), 2024-q12-a/b/d/e (vectors/integrand/equation/points absent), 2024-q14-d (faulty argument absent), q14-e-iii (T undefined), 2024-q16-a/b-i/b-ii (two-intersection premise inconsistent; w=e^{2pii/9} not cube root of unity), me22025q8 (v(x) graph absent), me22025q14-c-iii/b-i (c undefined; initial x unstated)`
- `S2 wrong keys/answers (detail in return): me2202107 D->A clockwise; me2202111-d-i/d-ii sqrt(-i) wrong; me2202113-b (~-1133 vs 52433), c-ii ratio 1:3 false (~1:4.55), d-i/d-ii range [0,8], t~0.58; me2202114-a (ln3/4), b-ii (v~4.18), c-ii (cos=sqrt((5+sqrt5)/8)); q02 (Line 1 already false), q06 (no defensible option), q08 (velocity options use position), q13-b (false recurrence), q15-c (1+pi/3-sqrt3), q15-d (invalid step), q16-a (b~-4.24); 2023-q04 (no correct option), q07 D->A, q10 D->B; 2024-q02 C->A quantifier order, q08 A->D e^{-bar z}, q10 (2/sqrt5 not offered), q11-b-i/e-i/e-ii (chunk e matches sqrt3+i not 3+i), q13-a-i/a-ii (6p^2+8p+125; sqrt(367/3)); me22025q10 malformed binom D, q11-f (5/4 arcsin), q15-b (8sqrt3 pi^2/3), q16-b (10/k^2 log coeff), q16-c-iii (D0-1); abbotsleigh201001-d-ii sign, 201002-a-ii sign, 201005-c-ii/c-iv, 201101-a/b coefficients, 201102-d (2048/3)`

#### A43 (A43.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 false givens/claims/contradictory stems: abbotsleigh201105 (false given identity sum=n vs 1; V wrong 256pi/3), abbotsleigh201107 (sqrt(2-x) with domain [0,4]/range/area 8/3 contradict), abbotsleigh201613 (wrong roots 2+-sqrt17/2 vs 2+-sqrt3/2; false directrices/P/tan targets), abbotsleigh201615 (OR perp RC false, counterexample), abbotsleigh201616 (solid/dam undefined; wrong range formula), trial-q11 (w^7+64w=0 false; sqrt{...} placeholder), trial-q14 (false recurrence I_n=6n/(2n+1)I_{n-1}; wrong integral/area), trial-q15 (inequality false without positivity), trial-q16 (H_80 in (16,17) false ~4.97; wrong value), abbotsleigh202314 (same false recurrence; wrong area), abbotsleigh202315 (area (p-q)^4/12 false, true ^3; undefined M,N,C; vertex is minimum), abbotsleigh202415 (false recurrence; integral 11/15 < pi/4 impossible), abbotsleigh202413 (recurrence missing; wrong domain/vector), abbotsleigh202512 (z^3 targets false: true -8; simplification never 2)`
- `S1 no correct MCQ option: abbotsleigh201601 (sqrt7/4 absent), 201604 (circle eq absent), 201607 (A=B identical, both wrong), trial-q10 (e^{i pi/8} absent), abbotsleigh202404 (integral options all wrong as printed), 202405 (min arg -36.87deg absent), 202406 (OC=OA+OB absent), 20253 (z^5 angle 5pi/4 absent; SOL 5pi/4=19pi/12 false)`
- `S1 missing stimulus/images: abbotsleigh201603 (diagrams A/B absent), trial-q03 (A,B coords absent, [action_required]), trial-q05 (Argand a-g absent), trial-q08 (stem/options mismatch + card images absent), abbotsleigh202307 (Venn absent), abbotsleigh20255/20256/20258 (diagram/statement/graphs absent, NO !!FLAGS), abbotsleigh202416 (u,X,second object undefined)`
- `S2 wrong keys: trial-q01 (A=-1 opt B), trial-q04 (3-9i opt A), abbotsleigh202301 (Neither opt D), abbotsleigh202401 (converse B), abbotsleigh202402 (cosec B); abbotsleigh201602/201605 (two correct options)`
- `S2 wrong answers: abbotsleigh201103, 201104 (a=4,b=-18), 201106 (ln2/pi), 201611 (modulus sqrt10), 201612 (endpoints pi/2), trial-q13, abbotsleigh202311 (zw=8+i), 202411 (3,-2 coeffs), 202412 (pi/4->sqrt2/2; omega,z; height 6), 202513 (integral; radii 3,4 dist 7), 202514 (a=-49)`

#### A44 (A44b.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 missing definitions/diagrams/data: abbotsleigh202516b-ii/iii (Y/X/x undefined), ascham2011-q2 (f graph absent + false premise), ascham2011-q3-e (triangle BOA no diagram/definitions; c false identity), ascham2011-q8 (plane data M/B/V/U/A absent, sine inequality unstated, false equality), q2/q3/q5/q6/q8/q9/q10-2 (2014 MCQ options literally A:A B:B C:C D:D), q15-2c-i (identity/hint unstated), q12-3d (f graph absent), ascham2016_1/3/6/7 (graph/conic absent, placeholder options), ascham2016_5 (incoherent stem, garbled option), ascham2016_12 (undefined v,w,p,q,r; wrong rhombus), ascham2016_15 (semi-ellipse/cross-sections undefined), ascham2019_1/3/9/10 (hyperbola/graph absent), ascham2019_14c (configuration undefined), ascham2019_15 (R,S,T,F,W undefined + negative volume)`
- `S2 wrong keys/answers (detail in return): q01-2b case analysis (a=-b gives -1/2), q04-2 volume 2240pi^2 not 3584pi/3, q05-2a families, q06-2b pi/sqrt3 -> 2pi/(3sqrt3), q07-2a false identity cot^2-tan^2, ascham2011-q1 partial fractions A=-1,B=1,C=2, q4a p=5,q=8, q5 volume 4pi^2 + arcsin sign, q6b-ii positivity missing, q7 x_R=c(1+t^2)/t + b-ii answer absent, q12-2c locus rays, q14-2a-i slice (80pi/3), q16-2a family, q08-3 no correct (5/2), q11-3 zwbar=-12-5i, q12-3c A=7/2,B=-3,C=3, q13-3 directrices +-16/sqrt7, AC.BD=9, q15-3b polynomial 576x^3-148x^2+29x-1, ascham2016_8 marked integral=pi/8 all false, _9 y'=1/2 (D), _10 domain all reals (D), _13b asymptotes x=1,x=5, _14 primitivity missing, _16c-iv Newton wrong, ascham2019_8 pi/6 absent, _11 A=2/9,C=7/9 + d arctan form, _12 real part 0 / product 2, _13 volume 2pi^2-4pi/3, _16 recurrence sign + p4=137/6, ascham2020q1 duplicate correct A=D marked B, ascham2020q5 +-8sqrt3 absent`

#### A45 (A45b.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1: ascham2020q13-a (lines absent), ascham2021ext213-b-ii (underspecified l2 + wrong intersection), ascham202202 (no domain/options mismatch), ascham202205 (Graph A-D absent), ascham202207 (roots-of-unity graph absent), ascham202210 (v-t graph absent), ascham202215-b (false SHM premise + wrong answers), ascham202313-c (forces 'as shown' absent), ascham202315-d (lines absent), ascham202410 (all options satisfy ODE, no ICs), ascham202415-a-ii (printed sum absent), ascham202516-c (false/garbled premise), barker2014q2 (source graph absent), barker2014q5 (diagrams absent)`
- `S2 wrong keys: ascham2021ext201 B, 202 C, 203 (no strictly correct), 204 A, 208 A, 209 A, 210 C; ascham202201 A, 202204 C, 202208 B (-1), 202209 C, 202304 (no correct 0), 202307 D, 202308 A tan (integral diverges), 202309/202310 (duplicate correct options), 202401 D, 202404 B, 202407 C, 202408 (no correct option), ascham202507 B`
- `S2 wrong answers (detail in return): ascham2020q12-c (-1,3), q13-a-iii, q15-a-iii/d, q16-a; 2021ext211-b/d, 212-c, 213-b-i, 214-b-ii, 216-c-iii; 202211-b, 211-d-i, 213-a-i, 214-b/c, 215-b already S1, 216-a/b-ii/c-i; 202311-a/c-ii/d-iii, 312-c, 313-d, 314-c (+pi/7), 315-c, 316-a/c-ii; 202411-a-ii (+32768), b (18pi), 412-d-i; 202414-a/b (maximum not minimum), 415-b (period 12h, centre 5m), 416-c-i; 202511-c/e-ii (k=61), 512-c modulus, 513-a-iii, 514-a-ii (counterexample), 514-b (foot (1,-5,2)), 514-c-iii roots, 515-d recurrence false, 516-b-ii false inequality; barker2014q8/q9 (no correct option), q12-b/d-ii, q13-a/d, q15-c-iv`

#### A46 (A46.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 no correct option: barker201504, barker201509 (13 absent), barker202004, barker202007, barker202304, q05-4, q08-4 (arguments pi/8+kpi/2 absent)`
- `S1 false statement/identity/false recurrence/wrong model: barker201513 (c answer + d false), barker202011 (divergent integral), barker202015 (false recurrence, R4 cross product), barker202214 (show-claim false), barker202311, barker202312, barker202313, barker202316, barker2024-q13 (wrong resistance model)`
- `S1 missing statement/data/diagram: barker2014q16 (b-ii 'printed inequality' absent), barker202016 (c-i inequality + formulas absent), barker202104 (Argand diagram), barker202116 (finite-sum formula/bound absent), barker202309 (curve option diagrams), barker2024-q10 (integrals absent), barker2024-q11-b (equation absent), barker2024-q14 (b-ii/iii inequalities absent), barker2024-q15 (a-i/a-ii printed expression/integral absent), barker2024-q16 (c-iv identity absent)`
- `S1 underdetermined: barker202114 (D location unstated, ANSWER 'continue...')`
- `S2 wrong keys: barker201502 (A), barker201505 (9 vs marked 3), barker201508 (C b=16), barker201510 (A), barker202001 (C -(a x b)), barker202003 (D), barker202005 (D m=-3,n=2), barker202008 (A 3 roots), barker202107 (B 1), barker202201 (C), barker202202 (A), barker202203 (B 3x+2y=36), barker202204 (C centre 4-4i), barker202205 (D 2sqrt3 pi), barker202206 (A x+1/4cos2x), barker202207 (D sqrt294), barker202303 (B), barker2024-q6 (C direction only), q01-4 (D -4pi/7), q10-4 (B integral 0.5)`
- `S2 wrong/ambiguous answers: barker201511, barker201512 (pi/(6sqrt3)), barker201514, barker201515 (8pi/3), barker201516 (12:33pm), barker202012, barker202108 (ambiguous 2theta assignment), barker202111, barker202112, barker202211, barker202212, barker202213 (beta w missing), barker202216, barker202314, barker202315, barker2024-q4 (SOL describes C, marked A), barker2024-q8 (marked D, SOL says C), barker2024-q12 (lambda=mu=15/8, nu=5/8)`

#### A47 (A47.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 ACTION_REQUIRED placeholders entire paper: bh2013-q1..q10 (stems 'printed...', options 'ACTION_REQUIRED: transcribe...', solutions ACTION_REQUIRED), bh2013-q11 (printed expressions absent), bh2013-q12/q13/q14/q15/q16 (printed integral/identity/curves absent; exception q12-d-i ANGLE=120 solvable)`
- `S1 missing graph: bh2014q7 ('graph shown below', options 'graph shown in source figure', no IMAGE)`
- `S2 wrong keys: bh2014q5 (B; correct D pi x/4), bh2014q10 (C 8; correct B n=7)`
- `S2 wrong answers/solutions (subparts, detail in return): q11-4-c-ii, q11-4-d (false irrational claim n=cuberoot2), q12-4-a-v, q12-4-b-i/ii, q12-4-c (false target), q13-4-b-ii (pi/8-1/4), q13-4-c-ii, q14-4-a-iv (~1134m), q14-4-c; baulkham-hills-2010-w-sol01-b, sol03-b-iv ((3/2,+-1)), sol04-a-ii/b-ii, sol05-b-i, sol06-c-ii/iii (V=6pi), sol08-a-iii/c; bh2011-q1-d, q2-c-ii/d-i/d-ii, q3-b-i/b-ii/c-ii (400pi)/d, q4-a-i/iii/v (e=2), q4-b-i/ii (V=38pi), q4-c (garbled), q5-b-iii/b-iv, q6-c-ii, q7-a-i (=3)/b-i (false identity)/b-ii (2/((n+1)(n+2)))/c (Vmax), q8-c (false angle proof); bhhs201211-a (stem/SOL mismatch sqrt)/d, bhhs201213-a-ii, bhhs201215-a-ii/c-i, bhhs201216-c-iii (range a<=pi/2); bh2014q11-d-i/ii (A=1,B=0,C=-1), q12-d-ii (1080), q14-d-iii (1/4+3pi/32)`

#### A48 (A48.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1: bh2014q16 (post-parachute law absent; height 902.5 not 899.5; poly x^3-18x-30), bh2015q3 (Argand diagram absent, statement options), bh2015q6 (underdetermined, no option has stationary y=-8), bh2015q11 (false |z/w|=13/4, wrong root/answers, false tan identity), bh2015q12 (wrong answers 1+sqrt3, 1/(2sqrt7); graph absent; harmonic series diverges), bh2015q13 (ellipse P fails, inconsistent relations, V formulas conflict; correct int=2-5/e), bh2015q14 (false eq root claim, 'printed diagram' absent, missing premise), bh2015q15 (diagrams absent, wrong answers/integrals), bh2015q16 (wrong count 1215 not 270, false recurrence, unfinished answer), bhh2017q4/q5/q7/q10 (diagram placeholder options), baulkham_hills_201613 (I_n=1057/768 parity backwards/impossible), bhh2017q14 (missing diagram, false cannot-be-square claim: p=1 gives square), bhh2017q15 (false claim, correct integral 10pi not 5pi), bhh2017q16 (game rules missing), bh2018q12 (graph absent, wrong poly/antiderivative), bh2018q15 (graph absent, placeholder proof), bh2014q15 (midpoint undefined, locus fails), q02-5/q06-5/q07-5 (graph/diagram placeholder options), q14-5 (graph absent, volume 160/3 not 53/3), q04-6 (diagram absent, z quadrant unspecified)`
- `S2 wrong keys: bh2015q7 (9 not 21, opt A), bh2015q8 (int(4-x^2) opt A), bh2015q9 (B=C identical, both correct), baulkham_hills_201601-201610 placeholder Option A-D image/scan stems (keys unverifiable; 201605 washer wrong, 201608 impossible premise, 201609 contradictory), bhh2017q1 (no correct option; modulus 2^2017 non-real), bhh2017q3 (marked D can be true; intended B), bhh2017q6 (fraction ~0.670 not 3/4, no option), bh2018q7 (gradient -10 opt D not -5/4), bh2018q8 (const direction opt C), bh2018q10 (30 not 42, opt B), q09-4 (washer pi(28+6pi), no option)`
- `S2 wrong answers: baulkham_hills_201611 (b (1+i)/2; e V=pi/2), 201612 (Q=(2ct,0); locus fails), 201614 (tan54 ratio; area coeff), 201615 (count 4896 not 1440; D total ~1.10km not 1.7km), 201616 (a-i dy/dx false at theta=0.5), bhh2017q11 (wz, partial fractions a=0,b=c=8/3, |z| ranges), bhh2017q12 (coeff 1/(2sqrt2); root poly false; rhombus conds insufficient), bh2018q11 (imag coeff sign, arg [2pi/3,pi], max|z|=3), bh2018q13 (V=88pi/15; frustum 685/3), bh2018q14 (I5=1+1/2ln2), bh2018q16 (distance R(ln2-1/2)/k; binomial -2; trig classes), q11-5 (no such n), q13-5 (x=c(t^2+1)/t), q15-5 (inconsistent I_n definition), q11-6 (C=-3), q12-6 (least dist 2), q13-6 (theta set; integral pi/9; prism unverifiable), q14-6 (t=(u/g)(pi/4))`

#### A49 (A49b.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 missing asset: baulkhamhills202405, 202406, 202407 (Diagram A-D / forces 'as shown', no [IMAGE]/ASSETS; no defensible key)`
- `S2 wrong keys: bh2023q6 (B; correct C ~45.3deg), bh2023q7 (D; correct C 1-2w,1-2w^2), baulkhamhills202408 (C and D both must hold, D marked), baulkhamhills202410 (n=1,3,4 all non-SHM, marked 3), bh202501 (B contrapositive), bh202502 (D -1/[k(1+v)]), bh202503 (C 11pi/12), bh202504 (C -p^2 i), bh202506 (no option; cos2theta~0.147), bh202507 (C integrand; pole at u=1, no finite correct), bh202509 (D tan=mg/F)`
- `S2 wrong answers/solutions: q15-6 (stem coeff wrong, proof false as written), q16-6-a-iii (828.428), bh2022_11-d-ii, bh2022_13 (arg range, ln), bh2022_16-a (cos^-1(2/(5x))+C), bh2023q11 (a=3,b=2,c=0; n=6), bh2023q12-b-ii (pi/6+sqrt3/4), bh2023q13-c (incoherent condition, wrong A), bh2023q15-b-iii (sqrt5), bh2023q16 (false b-ii, wrong c-ii), baulkhamhills202411 (powers/SHM wrong), 202414 (AM-GM triple (0,1/2,3/2)), bh202511 (d antiderivative, c-i sign), bh202513 (s~30.15; roots 2-3i,1+-4i), bh202514-b-ii (4sqrt3), bh202515 (sphere points (3,4,0),(-4,3,0); d x/(1+lnx)), bh2026_q11 (roots 1+2i,-2i; marks 15 vs sum 14), bh2026_q12 (a=e^2,e^-3; 20cm), bh2026_q13-b-ii (12+pi/28), bh2026_q14-c (identity off by x; coeff 1/(2n)), bh2026_q15 (false |x|<=1/2 claim; diagram absent), bh2026_q16 (integral ~1.108; C wrong), northsydneyboys201001 (all sub-answers wrong), 201002 (graph absent; no x-intercepts), 201003 (x=4,y=10; circle 1/4; false identity), 201004 (false parallel claim; wrong interval)`

#### A50 (A50.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 missing diagram/stimulus: northsydneyboys201006-c (ellipse axes 'as shown'), 201206 (Argand centre diagram), nsbhs201506 (shaded Argand area), nsb2014q7 (area to slice undefined), nsb201314-b (region to rotate undefined), nsbhs201514-c (slice diagram), nsbhs201516-c (In/Jn 'defined in the paper' absent, self-contradictory recurrence)`
- `S1 false statement/no correct option: northsydneyboys201007-c (sum < target false, equality; missing answer), 201008 (wrong normal eq, missing N coords), nsb201106 (false t1t2=2, wrong locus/volume 6pi), northsydneyboys201203 (triple root 1/2 not in options), nsb201309 (integral options none match), nsbhs201507 (free x in option), nsbhs201508 (no correct antiderivative), nsbhs201514-b (volume 16pi(2sqrt2-1) not 192pi)`
- `S2 wrong keys: northsydneyboys201205 (C), 201207 (B), nsb201302 (D y=x+1), nsb201307 (D), nsbhs201502 (p<0 only necessary), nsbhs201503 (singular integral), nsb201604 (D directrices), nsb201301 (duplicate correct A=C=25)`
- `S2 wrong answers (detail in return): northsydneyboys201005 (a=13,b=-24 etc), nsb201101-201105, 201107, northsydneyboys201212, nsb201312/313/315, nsbhs201511/512/513/515, nsb201611/612/613/614`

#### A51 (A51.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 placeholder papers: nsb18q13, nsb18q14, nsb18q15, nsb18q16 ('Printed subquestion a/b/c', 'Show the stated identity...', answers 'Correct result as printed in the worked solution.'; undefined points/In/polynomial; nsb18q16-b-ii false without conditions)`
- `S1 other: nsb201615 (a-iv formula absent; a-iii evaluations wrong), nsb18q12 (wrong omega -3/2+3i/2; e unsolvable quartic roots claim), nsb2021trial05 (Argand diagram absent, theta undefined; B/C indistinguishable)`
- `S2 wrong keys/no correct option: q09-6 (128pi/15 absent), q16-7 (false inequality counterexample), nsb18q1 (no option), nsb18q2 (A 1/sqrt2), nsb2019q14 (point (2,2) off curve), nsb20-q9 (-1/(x-1) absent), nsb2021trial04 (a^2+b^2>=1), nsb2021trial08 (A z<omega), nsb2021trial10 (no tangent option), north-sydney-boys-202206 (B a), 202207 (no tangent sphere), 202209 (C sqrt70)`
- `S2 wrong answers (detail in return): q08-7 (point off curve), q11-7 (false identity, +1 needed), nsb18q8 (stem normal wrong), nsb18q11 (b/c/e), nsb2019q11 (b/c/d), nsb2019q12 (b y=1; e V), nsb2019q16 (T4 sign; F undefined), nsb20-q11 (a/c/d), nsb20-q13 (z4; sums sample points), nsb20-q14 (false limit), nsb20-q16 (factor-4 definition/recurrence mismatch, I5 missing), nsb2021trial11 (a/b/c), nsb2021trial12 (a/b/d/e), nsb2021trial13 (impossible a-iii; inconsistent b), nsb2021trial15 (time 2ln2/(3k)), nsb2021trial16 (wrong antiderivative), north-sydney-boys-202211 (sign), 202212 (lambda=-2), 202213 (d pi/12; e sign)`

#### A52 (A52.txt) — S1/S2 lines (remaining except annotated fixed tokens)
- `S1 missing printed material (10 tops): q12-9/q13-9/q14-9/q15-9/q16-9 subparts reference absent 'printed' limits/integrals/recurrences/vertices/inequalities/two-particle trajectories/decay coefficient (most of q12-9..q16-9 MCQ/parts unusable); nsb2024q15-b-ii/b-iv (products/Wallis inequality absent), nsb2024q16-b-ii (D,E,F,G 'as defined in the paper' absent); q05-9 (Argand diagram absent + no correct option sqrt3|z2|), q06-9 (statements 1-4 absent)`
- `S1 false claims/no correct option: north-sydney-boys-202215-b-iii/b-iv (6pi vs 16+3pi), nsb2023q9 (roots -1 double, 1+-i sqrt3 not listed), nsb2023q13-bi/bii (false identity + divergent integral), nsb2023q13-ci (sum = -alpha^3 != 0), nsb2024q13-c-i/c-ii/c-iii (false v^2; no time), q09-8 (angle 24.1deg absent)`
- `S2 wrong keys: nsb2023q2 (D -p+iq), nsb2023q3 (A neither), nsb2024q2 (B), q01-9 (A 3i-2), q07-9 (D); q04-9 ambiguous (A and C both false statements)`
- `S2 wrong answers/solutions (detail in return): nsb2023q11-i/ii/b/c, q12-b/cii, q14-cii/dii, q15-bii, q16-b; nsb2024q11-b/c, q12-a-i/a-ii/c-iii, q13-a-ii/b-ii, q15-a-i/a-iii, q16-a-i..a-iv; q11-8-d/e, q12-8-b-ii/c-i/c-ii, q13-8-a-i, q14-8-c-iv, q15-8-b-ii; q11-9-a-i/a-ii/a-iii/e, q12-9-a-i/c, q13-9-c, q16-9-c-ii`

## 7. Validation performed

- **Bundle audit** (`scripts/audit_qbx.py --schema <bundle import-schema.json>`)
  run on every staged bundle before staging. Final per-bundle problem
  counts are identical to the pre-edit split baseline except 2021
  (5 → 0, cured by the HSC transplant): 2010 0, 2011 0, 2012 3, 2013 2,
  2014 4, 2015 6, 2016 2, 2017 0, 2018 1, 2019 1, 2020 0, 2021 0, 2022 2,
  2023 2, 2024 0, 2025 0, 2026 8 (31 total). All 31 remaining problems are
  the same pre-existing legacy kind on **untouched** questions — "image
  block with no asset_path" (James Ruse 2012–2016/2018/2019/2022/2026 and
  Girraween 2023 `gira23q08`, `gira23q15/b`) — logged here per the annex
  (legacy REVIEW-equivalent), not introduced by this repair; no touched
  question appears in any audit problem line. Touched questions are
  audit-clean.
- **Placeholder grep on touched questions = 0** for `ACTION_REQUIRED`,
  `Solve the printed mathematical problem`, `Printed subquestion`,
  `preserved in packaged`, `must be attached`, `not retained`, bracketed
  `[Figure …]`, and stub stems. Whole-bank final counts: `ACTION_REQUIRED`
  1 (single legacy occurrence in untouched `ascham202409`),
  `Solve the printed…` 0, `Printed subquestion` 0, others 0.
- **Keys vs marking guides:** HSC 2020–2025 MCQ keys verified against MG
  p.1 answer-key tables (all 60 match); bh2013 keys independently solved
  and matched to the solution key list; nsb18 Q1/Q2 verified against the
  printed answer sheet; with-solutions patched keys/values recomputed
  independently (see §4c).
- **Marks:** HSC years sum to printed 100 each; bh2013 10 + 6×15 = 100;
  nsb18 Section I 10 + Section II 6×15 = 100; zero parent/parts mark-sum
  mismatches in the final bank.
- **Assets:** every `asset_path` in the rebuilt bank resolves to a zip
  member (0 missing); every new crop listed in §3/§4 was read back after
  cropping (bh2013 Q4/Q13c/Q15c, nsb18 Q13a/Q13c/Q14a/Q14b, jr2022 Q4).
- **Build:** `node scripts/build-template-bundles.mjs
  --course=mathematics-extension-2 --force` → 1555 tops, 0 unclassified
  (see §2). A baseline rebuild of the unedited split was run first to
  de-risk the pipeline (1556 tops, 0 unclassified), then the backup was
  restored before the real staging.
- **Not checked:** frontend production build/tests (controller runs
  centrally per annex — not run here); pixel inspection of legacy untouched
  images (presence/alt only, as in the audit); S3/S4 defects except where
  the same question was touched for S1/S2 (e.g. HSC transplants also cure
  some S3s in passing); page-by-page re-reading of the A43–A52 scan-trial
  sources (the remaining work in §6); imports HSC part bodies beyond
  key/mark/structure verification and sampled comparison against the
  printed papers (full re-transcription of HSC papers was not repeated —
  the imports bundles are the upstream rebuild and were validated as above).
- **Risk note:** HSC 2023 hybrid parts derive from the flattened imports
  bundle; segmentation was printed per-part and audited (§3), but a
  controller spot-check of Q11–16 part bodies against
  `2023-hsc-mathematics-extension-2.pdf` is recommended. Classification
  for old-syllabus topics with no bundle dotpoint (conics, permutations in
  bh2013/nsb18 questions) uses nearest topic nodes (§4a).

## 8. Round 2 (2026-12-14) — A42 tail + A43-A52 completed

**Status: COMPLETE.** Every remaining S1/S2 top from section 6 (A42 Abbotsleigh tail and A43-A52) was dispositioned paper-by-paper from the printed PDFs in `exams/mathematics-extension-2/` (verbatim stems/options where shipped text was garbled, figure crops attached as assets, keys from official solutions/marking where present else independently solved). Staged bundles were re-audited (per-year problem counts identical to the section 7 legacy baseline: 2010 0, 2011 0, 2012 3, 2013 2, 2014 4, 2015 6, 2016 2, 2017 0, 2018 1, 2019 1, 2020 0, 2021 0, 2022 2, 2023 2, 2024 0, 2025 0, 2026 8; 31 total, all pre-existing on untouched questions). Placeholder grep on all touched questions = 0. All 17 bundles were staged and rebuilt scoped (`node scripts/build-template-bundles.mjs --course=mathematics-extension-2 --force` from `frontend/`): **17 .qbx -> 1 .qb | 1555 questions (6836 nested) | 488 assets | 0 unclassified**. The pre-rebuild shipped `.qb` was backed up to `work/template-repair/mathematics-extension-2/backup-round2-prebuild.qb`; the rebuilt `.qb` is uncommitted.

- **Removals in round 2: none** (no exact duplicates found among the remaining set; total stays 1555 = 1556 - 1 round-1 removal).
- **Counts note:** `r2_dispositions.json` holds 485 dispositions, every id verified present in the staged bundles. Section 6 count of 477 was the header distinct-top estimate (the log itself notes subpart-vs-top counting variance and findings-token collisions); enumeration resolved every findings token to a staged top id per paper, which yielded 485 tops. No `action_required` tags were used (bundle schema lacks the tag; no suppressed sources found).
- **Printed-source defects** (false claims, missing options, garbled shipped transcriptions) were handled per case below: printed wording restored where the shipped transcription was garbled; where the printed paper itself is defective, the shipped/official key is retained as the intended answer where defensible and the defect is documented in the solution text.
- **Disposition-text reconstruction:** mid-pass, `r2_dispositions.json` was truncated by a cp1252 encoding error; BH2018-BH2026 texts were re-recorded verbatim and b1-b38 texts (Abbotsleigh/Ascham/Barker/BH2010-2017 batches) were reconstructed from the batch fix scripts and the working summary (some early-batch texts are therefore summary-level rather than verbatim). Backup: `r2_dispositions.json.bak`.
- **Not checked:** frontend production build/tests (controller runs centrally); pixel inspection of legacy untouched images.

### Round-2 dispositions (485)

#### ----

- `nsb18q11` — fixed: (a) sin^-1((x-1)/2) verified; (b) corrected shipped -13/6+ln2 -> ln2-7/3 (division (x-1)(2x^2+2x-2)-1, evaluate -1..0); (c) corrected shipped log form -> sqrt2 tan^-1((t+1)/sqrt2) via t=tan(x/2) denominator t^2+2t+3=(t+1)^2+2; (d) e^{-x}(-cos2x+2sin2x)/5 verified by coefficients A=-1/5,B=2/5; (e) corrected shipped a=2,b=4,c=2 -> a=1,b=6,c=1 (cover-ups x=-4 gives b=6, x=2 gives c=1) and integral ln|x+4|-6/(x+4)-ln|2-x|+C
- `nsb18q12` — fixed: (a) |z|=2 and conj(z)/z=cis(-2pi/3) verified; (b) locus completed: x^2+y^2=9 excluding (0,3) where quotient undefined; (c) corrected shipped omega=-1-i -> (-3+3i)/2 (substitute 1-i: omega(1-i)=3i); (d) e=sqrt7/4, foci (0,+-sqrt7), directrices y=+-16/sqrt7 verified with sketch features; (e) body corrected to four roots alpha,beta,gamma,delta, transformed equation x^4-9x^3-15x^2-7x-1=0 derived via Vieta power sums (sum r=9, sum rr=-15, sum rrr=7, prod=-1)
- `nsb18q8` — fixed: stem constant corrected shipped cp^3 -> printed cp^4 (paper p.4), options transcribed; key D verified: substituting Q gives (q-p)(p^3q+1)=0, other intersection p^3q=-1
- `nsb20-q11` — fixed: (a-i) corrected shipped garbled Cartesian -> 8i ((2+2i sqrt3)(sqrt3+i) with real parts cancelling); (a-ii) corrected shipped 'inconsistent' -> printed assertion TRUE: z/omega=omega (omega^2=z verified by division (4sqrt3+4i)/4); (b) integral verified; (c-i) principal root 1+3i verified; (c-ii) corrected shipped roots 1,(1+i)/2 -> 1+i,(1-i)/2 (discriminant -8+6i root 1+3i from (i)); (d-i) corrected shipped c=4 -> c=2 (x=2 cover-up 8c=16; a=2,b=4 verified); (d-ii) corrected shipped -4ln|2-x| -> -2ln|2-x| following c=2; (e-i) perpendicular verified; (e-ii) corrected shipped |u|^2=13 -> 17 (w=u+v=(3,4,-1), |w|^2=26=17+9)
- `nsb20-q13` — fixed: (a) region description completed with boundary inclusions (sector |arg|<=pi/4... rays included, Re<4 strict, disc exterior |z-2-2i|>=2); (b-i) rotation by omega^2, omega^4 verified; (b-ii) corrected shipped z4=-3+2i -> (3+2sqrt3)+(2-3sqrt3)i (parallelogram diagonal midpoint z4=z1+z3-z2 with explicit z2,z3 Cartesian forms); (c-i) pi/2 verified (unit semicircle); (c-ii/iii) corrected shipped summands missing factor 2 -> (2/n) sum sqrt((2r/n)(2-2r/n)) right endpoints and left-endpoint analogue; (c-iv) pi/8 verified via x=2t substitution linking to (c-i) (shipped algebra garbled)
- `nsb20-q14` — fixed: (a-i) derivation completed (velocities/displacements for A and B, catch-up algebra giving printed log form; factors multiply to e^{-kT}); (a-ii) displacement formula derivation completed via tau substitution; (a-iii) PRINTED CLAIM INCORRECT documented: displacement equality forces e^{-kT}=(g-ku)/g exactly (tangential catch), so T=-(1/k)ln(1-ku/g) > u/g since -ln(1-x)>x - printed 'no more than u/g' reverses the inequality; (b-i) induction completed (characteristic roots e^{+-ix}, constants A=1/2,B=3/2 from n=0,1); (b-ii) PRINTED LIMIT CLAIM FALSE documented: ratio oscillates (equal-modulus exponentials, neither dominates; e.g. x=pi/2 periodic) - limit exists only at x=0
- `nsb20-q16` — fixed: definition corrected shipped spurious factor 4 -> printed I_n=int_0^{pi/4}(1+tanx)^n dx (paper p.10); (i) recurrence proved via identity (1+t)^n-2(1+t)^{n-1}+2(1+t)^{n-2}=(1+t)^{n-2}sec^2x integrated giving (2^{n-1}-1)/(n-1); (ii) corrected shipped unevaluated/wrong constant -> I_5=137/12-pi-2ln2 by iterating from I_0,I_1; (iii) four-step recurrence verified by double substitution (telescoping to -4I_{n-4}); (iv) I_5 recomputed same value; (v) u=pi/4-x transformation verified (1+tan(pi/4-u)=2/(1+tanu)); (vi) integral = I_5/32 evaluated
- `nsb20-q9` — fixed: stem corrected shipped upper limit 2 -> printed x^2 (paper p.3), options transcribed; key corrected A(-x/(x^2-1))->C(1/(x+1)): FTC gives 2x/(x^2-1)-1/(x-1)=(x-1)/(x^2-1)=1/(x+1)
- `q01-2` — fixed (batch b12, Ascham2010): verified against printed paper/official solutions, answers and working completed where garbled
- `q01-4` — fixed (batch b31, Barker2025): key corrected to D (-4pi/7) by independent solution
- `q01-9` — fixed: stem corrected shipped z-w -> printed z-wbar (paper p.2, handwritten sol confirms C); key C retained: (1+2i)-(3+i)=-2+i. Auditor A verdict used bar-less shipped stem
- `q02-5` — fixed: graph cropped (paper p.2) attached, printed options transcribed; key B x|y|=1 verified (x>0 branches y=+-1/x only)
- `q04-2` — fixed (batch b12, Ascham2010): verified against printed paper/official solutions, answers and working completed where garbled
- `q04-6` — fixed: diagram block cropped (paper p.3: z in 4th quadrant, options A-D quadrants) attached with quadrant text options; key C verified (-conj(z) = -a+ib lies in 3rd quadrant for z=a+ib, a>0>b)
- `q04-9` — fixed: option A corrected shipped a^2<b^2 -> printed a^5<b^5 (true, odd power monotone); key C retained as only false printed statement (cos not increasing on R); forall garble cleaned
- `q05-2` — fixed (batch b12, Ascham2010): verified against printed paper/official solutions, answers and working completed where garbled
- `q05-4` — fixed (batch b31, Barker2025): key corrected to B; printed options restored
- `q05-9` — fixed: stem corrected shipped |z1|=2|z2|, angle pi/3 -> printed |z2|=2|z1|, angle AOB=2pi/3 (paper p.4); diagram cropped and attached; options restored in z1; key A verified z2=2e^{2ipi/3}z1=(-1+isqrt3)z1 so AB=(-2+isqrt3)z1. Auditor no-correct-option verdict used garbled shipped stem
- `q06-2` — fixed (batch b12, Ascham2010): verified against printed paper/official solutions, answers and working completed where garbled
- `q06-5` — fixed: stem restored to printed damped-SHM wording, four graphs cropped (paper p.4) attached with text options; key A verified (x(0)=1, oscillates either side, envelope +-e^{-gamma t})
- `q06-9` — fixed: stem restored with printed Statements 1-4 (absent shipped); converse=3 (Belgium=>Antwerp), negation=4 (Antwerp and not Belgium); key D retained
- `q07-2` — fixed (batch b12, Ascham2010): verified against printed paper/official solutions, answers and working completed where garbled
- `q07-5` — fixed: four Argand diagrams cropped (paper p.5) attached with text options; key D verified (ray arg=pi/4 plus opposite ray beyond -2-2i, open circles at O and -2-2i)
- `q07-9` — fixed: key corrected B->D: printed point (1,i/4) (shipped (1,i) garbled) and diagram cropped (paper p.5); |z-i|=Im(z)+1 gives x^2=4y vertex origin through (1,1/4); other options fail vertex/point checks
- `q08-3` — fixed (batch b14, Ascham2015): verified/completed vs printed paper and official solutions
- `q08-4` — fixed (batch b31, Barker2025): key corrected to A (e^{ipi/4}, denominator conj(z) restored)
- `q08-7` — fixed: options transcribed (paper p.5); key B (-1) retained as intended formal implicit-differentiation value BUT printed defect documented: point (1,-1) does not satisfy sqrt(yx^2+xy^2)=3 (LHS=0 there); formal derivative -(y^2+2xy)/(x^2+2xy) at (1,-1) is -1
- `q09-4` — fixed: stem ellipse corrected shipped (x-1)^2/9+y^2/4=1 -> printed (x-1)^2+y^2/4=1, diagram cropped (paper p.6) attached, printed integral options transcribed; key C verified via washers pi[(1+s)^2-(1-s)^2]=2pi sqrt(4-y^2), s=(1/2)sqrt(4-y^2) (shipped solution used wrong ellipse)
- `q09-6` — fixed: stem corrected shipped (region y=x vs 2sqrt(x) shells, wrong value 27pi/2) -> printed horn: cross-sections perpendicular to x-axis between y=sqrt(x) and y=2sqrt(x) are circles, diameter sqrt(x), options transcribed (paper p.5); key D verified (V=int_0^4 pi x/4 dx = 2pi)
- `q09-7` — fixed: key B (area of triangle OPQ) retained and verified against printed paper p.4: radicand = |p|^2|q|^2 sin^2 POQ; options garble (triangle) cleaned, solution expanded via dot product. Shipped key was already B
- `q10-2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q10-4` — fixed (batch b31, Barker2025): key corrected to D
- `q11-3` — fixed (batch b14, Ascham2015): verified/completed vs printed paper and official solutions
- `q11-4` — fixed (batch b31, Barker2025): all [image:sol_pNN] placeholder solutions replaced with text; (a-i) 1/conj(z); (c-ii) -(1/2)tan^-1((x+1)/2); (d) sqrt(n) statement; orphan sol_p* assets cleared
- `q11-5` — fixed: (b) stems corrected shipped 3+i -> printed sqrt3+i in body and subparts (answers 2cis(pi/6), n=6 were right for sqrt3+i); (d) stem corrected missing sqrt -> integral dx/sqrt(1-4x-x^2), answer sin^-1((x+2)/sqrt5)+C verified by completing square; (a) 1+7i, (c) a=1 b=2 c=1 and log integral, (e) pi/(3 sqrt3) verified with full working (paper p.8)
- `q11-6` — fixed: empty answer fields filled on all leaves; sector diagram cropped (paper p.7: P arg pi/4, Q arg pi/3 on outer arc) attached; (b-ii) Q corrected shipped 2+2sqrt3 i (modulus 4) -> 4sqrt2 cis(pi/3) = 2sqrt2+2sqrt6 i; (c-i) C corrected shipped -2 -> -3 (cover-up at x=-2: -75=25C) with B=3; (c-ii) integral corrected shipped +ln|x+2| -> -1/(x-3)+3ln|x-3|-3ln|x+2|+C; (d-ii) skew proof completed with inconsistent coordinates (-69/7 vs 9/7); frac garbles cleaned
- `q11-7` — fixed: (a) (15+8i)/17 verified; (b) sin^-1(x-1)+C verified; (c-i) a=-2,b=7,c=2,d=-3 verified by coefficient equations; (c-ii) integral verified with garbled 'an^-1' cleaned to tan^-1; (d-i) factorisation proof completed; (d-ii) statement clarified = -1 form via divide by omega^2 and regrouping conjugate pairs; (d-iii) cos(2pi/5)=(sqrt5-1)/4 verified via X^2+X-1=0 positive root; (e) 27pi/2 verified via shells int_0^3 x[(x+1)-(x-1)^2]
- `q11-8` — fixed: (a) contrapositive + integer proof verified; (b) -xcosx+sinx verified; (c) P(2i)=0, quadratics (x^2+4)(x^2-2x+4) and linear factors verified; (d) corrected shipped p=0,4 -> p=-2 only: cos=(1-p)/(sqrt2 sqrt((p-2)^2+2))=1/2 squares to p^2=4, p=2 extraneous (cos -1/2); (e) corrected shipped 8/3 -> 58/15 via u=secx giving int_1^2(u^4-u^2)du
- `q11-9` — fixed: (a-i) stem corrected shipped u-times-v -> printed proj_v u = (-1/3,-2/3,5/3) (u=(3,-4,1),v=(1,2,-5), dot -10/30); (a-ii) |u|=sqrt26 (shipped 39 wrong); (a-iii) distance 2sqrt51/3 via |u-proj| (uxv=(18,16,10)); (a-iv) area sqrt170; (b) stem corrected shipped |z-2|<=2 -> printed |z-zbar|<=2 (strip |Im|<=1) intersect arg wedge described; (c) contrapositive verified; (d) contradiction completed (24>=25 false; shipped garbled); (e) corrected shipped 5/2ln-(1/2)tan^-1 -> (3/2)ln+(2/sqrt3)tan^-1((x+1)/sqrt3); (f) stem corrected shipped int0^ln2 1/(1+e^x) -> printed int0^1 x^3sqrt(1-x^2)=2/15 via u=1-x^2
- `q12-2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q12-3` — fixed (batch b14, Ascham2015): (c) shipped partial-fractions solution verified correct as printed (audit shorthand had suggested error); remaining parts completed
- `q12-4` — fixed (batch b31, Barker2025): placeholder solutions replaced with text; tide window [14/3,28/3]h; (b) a=1,b=4 roots 2+-4i,3+-8i; (c) 3^x hypothesis completed
- `q12-6` — fixed: answers filled; (b-ii) least |z-w| corrected shipped sqrt41-3 -> 2 (centre distance 5 minus radii 2+1); contrapositive wording tidied, contraposition proof completed (parity of squares), SHM parts verified (amplitude sqrt17, max speed 2sqrt17)
- `q12-8` — fixed: (a-i) t=150 verified; (a-ii) answer 47deg retained, working corrected: at t=150 horizontal (25,50) distance 25sqrt5 (shipped 50sqrt2 wrong; tan alpha=60/(25sqrt5)); (a-iii) t=60 via period of horizontal circle (shipped sol incoherent meta removed); (a-iv) v.a=0 verified; (a-v) speed 2.65 verified; (b-i) omega^2=2omega-4 verified; (b-ii) corrected shipped 64 -> 4096 ((omega^2)^6=omega^12=(-8)^4); (c-i) factorization corrected shipped (a-b)(a+b)(a^2-bc) -> (a+bc)(a-bc)^2/(ab^3c) via numerator grouping; (c-ii) corrected shipped a=b=c -> equality iff a=bc (counterexample a=4,b=c=2)
- `q12-9` — fixed: (a) diagram cropped/attached; (a-i) corrected shipped k=3/16 -> ln2/2 (ln(v/4)=-kx test roll); (a-ii) corrected vague shipped -> v0=8 m/s (path 5m+3m at alpha=60deg, ln(v0/0.5)=4ln2); (b) stem corrected shipped (z-zbar)/(z-2)=-1 -> printed w=(z-i)/(z-2) purely imaginary: circle (x-1)^2+(y-1/2)^2=5/4 excl z=2; (c) corrected shipped n=2 -> n=12, z^12=-64 (z=sqrt2 e^{-ipi/12}); (d) stem corrected shipped t=0/v=4 -> printed xdot=0 at x=4: speed at x=2 is 6sqrt3 (energy v^2+9x^2=144); (e) exact roots 1/2+-i sqrt3/2 and -1/4+-i sqrt15/4 via divide z^2, 2c^2-c-1=0 for c=z+z^-1
- `q13-3` — fixed (batch b14, Ascham2015): verified/completed vs printed paper and official solutions
- `q13-4` — fixed (batch b31, Barker2025): placeholder solutions replaced with text; (b-ii) pi/8; (c-ii) turning points +-sqrt2 derived
- `q13-5` — fixed: (a) circle diagram cropped (paper p.10) attached, tangent-length perimeter proof completed (perimeter CA+CB); (b) region diagram cropped (p.10), shell formula and volume 6pi ln(9/5) verified; (c-i) P corrected shipped (2c/t,0) -> (2ct,0) from tangent x+t^2y=2ct; (c-iii) x_R corrected shipped c(t^2+1)/t^2 -> c(t^2+1)/t; normal and PR=QR isosceles proof completed with correct coordinates
- `q13-6` — fixed: (a) solutions corrected shipped pi/6,5pi/6,-5pi/6,-pi/6 -> pi/6,pi/3,-2pi/3,-5pi/6 (sin2theta=sqrt3/2 on (-2pi,2pi]); (b) integral corrected shipped 2pi/(3sqrt3) -> pi/9 via t=tan(x/2) giving (2/3)tan^-1(1/sqrt3); (c) log integral verified; (d) prism diagram cropped (paper p.10) attached, E=(0,4,8) line AE verified, V=(2,2,4) found, (d-ii) face angle corrected shipped cos^-1(4/sqrt17) approx 14deg -> cos^-1(1/sqrt5) approx 63deg via face normal (16,0,8)
- `q13-8` — fixed: (a-i) stem corrected shipped x^2(x^2-1) -> printed x^2(x-1) (paper p.8), integral ln|(x-1)/x|+1/x verified (shipped ans/sol decomposition matched printed form); (a-ii) cosec integral ln|tan(theta/2)| via t=tan(theta/2), garbled stem cleaned; (b) container restored printed definitions A=w, C=z (absent shipped); centres derived P=w(1-i)/2 etc, (b-i) PR=z+iw verified, (b-ii) corrected shipped z-iw -> -w+iz=i(z+iw) (unit-square check: shipped gives 0), (b-iii) square via equal perpendicular bisecting diagonals (midpoints (w+z)/2), shipped dot-product claim replaced; (c) sphere-line points (4,0,5),(1,1,1) via lambda=-1,-2 verified
- `q13-9` — fixed: (a-i) substitution proof completed (shipped sol unrelated); (a-ii) stem corrected indefinite -> printed definite pi/6..pi/3 integral of 1/(1+sqrt(tanx)) = pi/12 via symmetry pairing; (b) mod4 proof completed; (c) stem corrected shipped (x+1)/(x^2+8x+12) -> printed (x^2+1)/(x^4+8x^2+12), partial fractions -1/4/(x^2+2)+5/4/(x^2+6) arctan result; (d) stem+diagram restored printed P on OE ratio m:n (shipped P on AB wrong), diagram cropped/attached: (d-i) OP=m/(m+n)(a+b+c); (d-ii) FY:YE=(m-n):n via equating BP-line and FE-line coefficients (s=(m-n)/m)
- `q14-2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q14-4` — fixed (batch b31, Barker2025): placeholder solutions replaced with text; (a-iv) 1134m; (c) x(t)=(3/sqrt2)tan(3sqrt2 t+tan^-1(sqrt2/3)) derived
- `q14-5` — fixed: (a) graph cropped (paper p.12: asymptote y=2, roots +-5, min (0,-4)) attached, reciprocal/squared/implicit sketch descriptions completed with asymptotes, intercepts and ranges; (b) air-resistance derivations T, dx/dv and U=kH+gT verified; (c) cap/slice diagrams cropped (paper p.13) attached, slice area 16-4(2-sqrt(4-y))^2 verified, volume corrected shipped 53/3 -> 160/3 (integral -32+256/3)
- `q14-6` — fixed: answers filled, garbles cleaned; (a-ii) fourth-root solution rewritten cleanly (omega/(omega-1) for omega=-1,+-i giving 1/2, (1+-i)/2); (b-i) time corrected shipped (u/g)ln2 -> pi*u/(4g) for quadratic resistance g(1+v^2/u^2) (tan^-1 integral), (b-ii) height u^2 ln2/(2g) verified; (c) reduction I_n=(sqrt2-(n-1)I_{n-2})/n and squeeze to 0 verified
- `q14-8` — fixed: (a-i) v^2=x^4+2x^2+1 verified; (a-ii) x=tan t garble cleaned; (b) parallelepiped with OA=a,OC=b,OD=c: F=a+b+c, E=a+c, midpoints OF=CE=(a+b+c)/2, M/N midpoint same (diagram asset retained); (c-i/ii/iii) HM-GM-AM-QM chain proofs completed; (c-iv) stem restored printed <=(1/2)(1/x+1/y+1/z), proof via 1/(x+y)<=(1/4)(1/x+1/y) from xy<=((x+y)/2)^2 summed cyclically (shipped sol coefficient path wrong)
- `q14-9` — fixed: (a) cross (-2,-4,4) magnitude 6 scaled to (-1,-2,2) length 3; (b) stem restored printed brake (1/5)M and parachute (1/90)Mv^2 (absent shipped): (b-i) decel 1/5 for 10s gives 740m at 73m/s; (b-ii) stage2 w=v^2 ODE dw/dx+w/45=-2/5 gives further 45ln(5347/18) approx 256m, total 996m nearest metre; (c) trajectories restored printed, collision at t=1 point (2,2,2) (component equations common root); (d-i) limit pi/2 via arctan a; (d-ii) stem corrected shipped r=(1-e^2)/(1+ecos) integral -> printed I=int_0^pi dtheta/(1+ecos theta)=pi/sqrt(1-e^2) via t=tan(theta/2)
- `q15-2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q15-3` — fixed (batch b14, Ascham2015): verified/completed vs printed paper and official solutions
- `q15-5` — fixed: (a) banked-road cross-section diagrams cropped (paper p.14) attached, no-friction speed sqrt(5000 tan2deg) approx 13.21 m/s and friction 2252.6 N at 20 m/s verified; (b) tan(A+pi/2)=-cot A and induction tan((2n+1)pi/4)=(-1)^n solutions de-garbled and completed; (c) container definition corrected shipped x^n/(x+1) -> printed x^n/sqrt(x+1), (c-ii) corrected shipped RHS integral x^{n-1}dx -> integral x^{n-1}sqrt(x+1)dx, reduction formula and I_2=(14sqrt2-16)/15 verified
- `q15-6` — fixed: mojibake cleaned; (c-ii) tangency proof completed (double root lambda=-b.m gives r.m=0); (d-i) north component corrected shipped sqrt15 t -> 5sqrt15 t (horizontal speed 10sqrt5 at bearing 330deg: east -5sqrt5, north 5sqrt15), (d-ii) |OP|=5(t^2-sqrt5 t+10) and (d-iii) common time sqrt5/2 verified
- `q15-8` — fixed: (a) trapezoidal bound proved correctly: concave sqrtx traps underestimate integral 2/3(n+1)^{3/2} giving sum < (4n+1)sqrt(n+1)/6 (shipped sol vague); (b-i) recurrence In=n/(n+1) I_{n-2} proved via In=I_{n-2}-In/n parts; (b-ii) corrected shipped 8/15 -> 5pi/32 ((5/6)(3/4)(pi/4)); (c-i) speed sqrt(2(F-mg)(1-e^{-h/m})) via w=v^2 ODE verified; (c-ii) inverse-square gR^2/(R+x)^2 shown; (c-iii) escape threshold: 1/2 m v_h^2 >= mgR^2/(R+h) combined with (i) gives excess gR^2/((R+h)(1-e^{-h/m})), stem garble cleaned
- `q15-9` — fixed: (a-i) recurrence stem restored printed I_n=1/(2(n-1))-n/(n-1)I_{n-1}, proof via x^n/(x+1)^2 split + parts eliminating J; (a-ii) I_3=3ln2-2 via I_0=1/2,I_1=ln2-1/2; (b) vertices restored printed P(4,4,3) Q(4,3,-4) R(4,-4,3) S(4,-3,4): centres (7,0,0),(1,0,0) radius sqrt34 (y=0,z=0 from equidistance, (x-4)^2=9); (b-ii) vector spheres |r-c|=sqrt34; (b-iii) chord 6 each sphere (distance 5 from centre to line through P direction i); (c-i) 1/k^3 inequality reciprocal proof; (c-ii) S_n<1/12 telescoping (1/2)[1/((k-1)k)-1/(k(k+1))]
- `q16-2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q16-5` — fixed: (a) Argand diagram cropped (paper p.16) attached and stale top image removed, angle MOK=pi/2 via base angles pi/6 + equilateral pi/3, (a-ii) statement/answer corrected shipped OL=sqrt3 z -> |OL|=sqrt3|z| via sine rule, (a-iii) 3z^2+w^2=0 via w=i sqrt3 z; (b) cosh arc-length identity and length (e-e^-1)/2 verified; (c) double-root relations alpha^{n-1}=-p/n, (p/n)^n+(q/(n-1))^{n-1}=0, alpha=qn/(p(n-1)) derivations completed
- `q16-6` — fixed: answers filled; (a) rectangle-sum bounds verified (right sum underestimates, left sum gives (1-sqrt2)/sqrt(2n) correction), sum_{10^6}^{2*10^6} k^-1/2 = 828.427 verified from bounds; (b) AM-GM induction completed: (i) factoring G_k[lambda^{k+1}-(k+1)lambda+k], (ii) f>=0 via unique minimum at x=1, (iii) induction step explicit
- `q16-7` — fixed: (a-i) proof completed (pairwise a^2+b^2>=2ab summed/halved); (a-ii) PRINTED CLAIM FALSE documented: counterexamples (1,2,3) gives LHS -24 < 33/2 and descending (1.11,1.01,0.01) gives LHS approx 0.43 < 1.71 RHS, so no proof exists as stated (correct Schur positivity noted); (b-i) x>ln(1+x) via f'=x/(1+x) completed; (b-ii) ratio completed; (b-iii) geometric sum 1/6 verified; (b-iv) termwise log bound completed; (b-v) x_n<sqrt(e) via sum<1/2 verified
- `q16-9` — fixed: (a-i) stem restored printed 2/(sqrt(k+1)+sqrtk)<1/sqrtk, proof denominator >2sqrtk; (a-ii) 132<sum<133 via telescoping both directions (4489=67^2, upper 1+132 via 2(sqrt n-sqrt(n-1)), lower 132+last term); (b) stem restored printed ball equations g=10,k=ln2, speed24 at 30deg: (b-i) x(1)=6sqrt3/ln2 approx14.99->15m, y(1) approx4.64m; (b-ii) bar 5+sin(piT/2), flight ~1s arrival height 4.64: kick windows tau in [1.24,2.76]U[5.24,6.76]U[9.24,10.00] from sin<=-0.364 (2dp); (c-i) 1+w+w^2=0 verified; (c-ii) stem corrected shipped z-power sum -> printed binomial sum C(2026,0)+C(2026,3)+...+C(2026,2025)=(2^2026-1)/3 via roots-of-unity filter
- `q2` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset from prior extraction cleared
- `q3` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q5` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q6` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q8` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `q9` — fixed (batch b13, Ascham2014): completed vs printed paper; orphan asset cleared
- `trial-q01` — fixed (batch b3): key B set with working: partial fractions combine to (1+3x)/(1-x^2), so A=-1
- `trial-q03` — fixed (batch b3): key A set: diagram endpoints A=(0,5,20), B=(10,12,0), midpoint (5,8.5,10)
- `trial-q04` — fixed (batch b3): key B set: z^2=-8i, conj(w)=-3-i, z^2-conj(w)=3-7i
- `trial-q05` — fixed (batch b3): key B set: arg(z+i-1)=-pi/4 locus is open ray from 1-i heading down-right at -pi/4 (panel B)
- `trial-q08` — fixed (batch b3): key D set: contrapositive requires turning blue card as well (Wason-style); tiger/yellow cannot falsify
- `trial-q10` — fixed (batch b3): key D set: (e^{ipi/8})^4=i with principal arg pi/8, so principal fourth root of i
- `trial-q11` — fixed (batch b4): stems restored (z=(2-3i)/(1+i) conjugate/power parts, int (1+x)/(4+x^2), w=-sqrt3+i powers, position-vector points A(3,2,9) etc.), answers/solutions completed for all subparts
- `trial-q13` — fixed (batch b4): stems restored incl. int sqrt((5-x)/(5+x)) by rationalising numerator, answers/solutions completed
- `trial-q14` — fixed (batch b4): stems restored incl. trig substitution int dx/(x^2 sqrt(4-x^2)) and vector triangle c=a-b proof, answers/solutions completed
- `trial-q15` — fixed (batch b4): (a) I_n=int_0^{pi/4} tan^n x recurrence I_n+I_{n-2}=1/(n-1) restored and int tan^4 completed; (b) partial fractions 1/[x(pi-2x)] with A=1/pi, integral (2/pi)ln2, substitution u=a+b-x symmetry identity and cos^2 integral completed; (c) (1-a)(1-b)(1-c)>=8abc proof completed
- `trial-q16` — fixed (batch b4): (a) sum_{k=1}^{80} 1/sqrt(k) bounded 16<S<17 via 2/(sqrt(k+1)+sqrt(k))<1/sqrt(k) telescoping; (b) tan4theta formula derived, quartic x^4+4x^3-6x^2-4x+1 roots tan(k pi/16 odd), product =1 via constant term, u=x-1/x reduction to tan(pi/16)-cot(pi/16)=-2-2sqrt2
#### 2010

- `abbotsleigh201001` — fixed (batch b1): (d-ii) integral completed via partial fractions from (i): 1/(x-1)+2ln|(x-2)/(x-1)|+C with full working
- `abbotsleigh201002` — fixed (batch b1): (a-ii) -2iz=-2i(3-i)=-2-6i answer/solution set
- `abbotsleigh201005` — fixed (batch b1): stem hyperbola corrected xy=c -> xy=c^2; (c-i) chord PQ equation x+pqy=c(p+q) derived; (c-ii) p+q=sqrt2(1+pq) from S on chord; (c-iii) tangents intersection R(2cpq/(p+q),2c/(p+q)) derived; (c-iv) x+y=c sqrt2
- `baulkham-hills-2010-w-sol01` — fixed (batch b32, BH2010): shipped body/solution are equation blocks with empty answers; answers and working solutions added, equation bodies preserved
- `baulkham-hills-2010-w-sol03` — fixed (batch b32, BH2010): (b-iv) turning points (3/2,+-1) corrected/completed; answer/solution added to equation-block leaf
- `baulkham-hills-2010-w-sol04` — fixed (batch b32, BH2010): (a) a=11/2,b=3/2; (b-ii) t^3+4t^2+4t-1 polynomial completed
- `baulkham-hills-2010-w-sol05` — fixed (batch b32, BH2010): (b-i) |f| peak description completed; graph crop bh2010-q5b-graph.png attached to Q5b
- `baulkham-hills-2010-w-sol06` — fixed (batch b32, BH2010): (a) volume corrected shipped halved final -> 48sqrt3 pi/5 (setup was right)
- `baulkham-hills-2010-w-sol08` — fixed (batch b32, BH2010): (a-iii) 6-16/e derived/completed
- `northsydneyboys201001` — fixed: (a-i) placeholder replaced: partial fractions 1/3,13/3 give (14/3)ln2; (a-ii) corrected shipped pi/2-1 -> pi/12+sqrt3/2-1 (x sin^-1x+sqrt(1-x^2) parts); (a-iii) corrected shipped 1/3 -> (4/15)a^{5/2} via u=a-x; (b-i) parts proof completed (I_n=e-nI_{n-1}); (b-ii) corrected shipped (6-28e)/625 -> (4e-6)/625 via u=5t and recurrence I_3=4e-6
- `northsydneyboys201002` — fixed: (a) graph cropped (paper p.4) attached; (a-iii) stem corrected shipped f(-x) -> printed y^2=f(x) with two-branch description (defined x>=0, meeting at origin, +-1 at x=1); (a-iv) corrected shipped |f| description -> printed y=f(-x) reflection in y-axis, max (-1,1); (b-i) coefficient derivation completed (denominator (x-1)(x-3), leading 2, f(0)=1 gives c=3, f'(0)=0 gives b=-4); (b-ii) corrected shipped intercepts (2+-sqrt10)/2 -> NO x-intercepts (numerator disc<0), turning points (0,1) local min and (3/2,-2) local max, branch/asymptote description completed
- `northsydneyboys201003` — fixed: (a) corrected shipped x=1,y=7 -> x=4,y=10 ((6+x)+(2x-3)i); (b) locus corrected shipped misread sqrt(Re z) circle centre (1/2,1) -> printed |z-i|=sqrt5 Re(z) (paper p.5): (y-1)^2=4x^2 with x>=0, two rays from (0,1) slopes +-2; (c-ii) stem corrected shipped false identity (z1z2+conj)/(z1z2)=2cos -> printed z1z2^2+1/(z1z2^2)=2cos(theta1+2theta2) proved via modulus-1 reciprocal=conjugate; (d) fourth roots and factorisation verified
- `northsydneyboys201004` — fixed: (a-i) orthogonality completed (gradients -4x/9y and 4x/y, product -16x^2/9y^2=-1 at x^2=9/5,y^2=16/5); (a-ii) circle x^2+y^2=5 verified; (b-i) tangent formula verified; (b-ii) completed properly: ellipse focus sqrt(a^2-b^2) gives sec phi=a/sqrt(a^2-b^2), sin phi=+-b/a, slope=+-1 (parallel y=+-x) and contact x=a^2/sqrt(a^2-b^2) on directrix (printed claim TRUE; earlier audit 'false parallel' used wrong focus); (c) tide interval corrected shipped 7:27-11:38 -> 6:30am to approx 8:45am (h>=0.5 iff cos>=0.4, period 73/6 h)
- `northsydneyboys201005` — fixed: (a-ii) corrected shipped a=9,b=-18 -> a=13,b=-24 (Q(3)=0,Q'(3)=0 solved: 3a+b=15,6a+b=54); (a-iii) corrected shipped (x-3)^2(x^2+1) -> (x-3)^2(x^2+4) by division; (b-i) corrected shipped x^3-16x-100 -> x^3-8x^2+16x-100 (sums 8,16,100); (b-ii) corrected shipped 16 -> 8; (c-i) x^3-12x^2+44x-49=0 derived (roots alpha+3 via sum=3); (c-ii) reciprocal 2x^3-x^2-3x+1=0 derived; (a-i) double-root derivative proof completed
- `northsydneyboys201006` — fixed: (a) shells volume pi(e^2+1)/2 verified with working; (b) astroid base diagram cropped (paper p.7) attached, (b-i) square side 2(1-sqrt(x))^2 derivation completed, (b-ii) 8/15 verified via u=1-sqrt(x); (c) S1 diagram repaired: solid/top/base/cross-section diagrams cropped (paper p.8) attached - base semi-axes 4,3 confirmed as shipped assumed, top radius 2; slice area pi(4-h/10)(3-h/20) and volume 460pi/3 verified
- `northsydneyboys201007` — fixed: (a) trough diagram cropped (paper p.9) attached; (a-i..iii) segment area/volume/differentiation proofs completed (dV/dt=-A dh/dt); (a-iv) constant fall rate completed; (b) placeholder 'human verification required' replaced by solving printed coordinates (paper p.10, diagram cropped): tan theta=1/3, theta approx 18.4deg, t=5sqrt10 approx 15.8s, intercept height 1950 m (g=10, t^2 terms cancel); (c) stem corrected shipped < n^2(n+1)^2/4 -> printed < n^2(n+1)^2 (paper p.10), proved via identity sum r^3=[n(n+1)/2]^2 by induction then quarter bound
- `northsydneyboys201008` — fixed: (a) stem restored to printed towers statement (paper p.11), cos theta=(5cot^2beta-cot^2alpha)/(4cot^2beta) derived via distances d,2d and horizontal separation^2=d^2(5-4cos theta) (answer distributed to a-i leaf after audit parent-answer flag); (b) circle diagram cropped (paper p.11) attached, (b-i) tangent-chord + cyclic supplements proof completed, (b-ii) SPYX cyclic diameter SP verified, (b-iii) angle equality via two cyclic quadrilaterals completed; (c-i) normal corrected shipped ...+c/t-c^3 -> y=t^2x+c/t-ct^3 (normal slope t^2 at P(ct,c/t)); (c-ii) N=(c(t^2+1)/t, same) derived (was placeholder); (c-iii) OP=PN proof completed (PN^2=c^2(t^2+t^-2)=OP^2)
#### 2011

- `abbotsleigh201101` — fixed (batch b1): (a) int (1+x)/(4+x^2) split into 1/2 tan^-1(x/2)+1/2 ln(4+x^2)+C; (b) int dx/(6-x-x^2) by completing square = (1/5)ln|(6+2x)/(4-2x)|+C
- `abbotsleigh201102` — fixed (batch b1): (d) volume by rectangular sections 8(16-x^2) integrated -4..4 = 2048/3 cubic units
- `abbotsleigh201103` — fixed (batch b2): (a-i) z=(2-3i)/(1+i)=-1/2-5i/2 worked; (a-ii) z^3=37/4+55i/4; (b-ii) w^7 by De Moivre compared with -64w
- `abbotsleigh201104` — fixed (batch b2): (a-ii) chord intercepts and AP^2/BQ^2 computed; (a-iii) area between chord and hyperbola yy=c^2/x integrated between x=cp,cq (frac garble repaired); (b-ii) remainder condition gives a=4,b=-18
- `abbotsleigh201105` — fixed (batch b2): (a) two-step induction u_{k+1}=5u_k-6u_{k-1} for u_k=3^k-2^k; (b-i..iii) tangent-chord angle, concyclic L,K,S,Q, isosceles angle chase; (c) given identity at x=1 gives alternating harmonic/binomial sum; (d-ii) shell volume 2pi int_2^6 x(8x-x^2-12)dx=256pi/3
- `abbotsleigh201106` — fixed (batch b2): (a-ii) partial-fractions integral (1/pi)ln(x/(pi-2x)) completed; (a-iv) symmetry x->pi/2-x gives value (1/pi)ln2
- `abbotsleigh201107` — fixed (batch b2): f(x)=sqrt(2-sqrt(x)): domain [0,4], decreasing with range [0,sqrt2] (sign of derivative), area under curve 32sqrt2/15 by u=2-sqrt(x) substitution
- `ascham2011-q1` — fixed (batch b10): verified/restored (see batch patch: answer_area blocks and diagram assets audited clean)
- `ascham2011-q2` — fixed (batch b10): verified/restored (see batch patch: answer_area blocks and diagram assets audited clean)
- `ascham2011-q3` — fixed (batch b10): created missing crop ascham2011-q3e-diagram.png, fixed Q3e body order (stem before diagram), restored dropped answer_area block
- `ascham2011-q4` — fixed (batch b10): verified/restored (see batch patch: answer_area blocks and diagram assets audited clean)
- `ascham2011-q5` — fixed (batch b10): Q5b dropped answer_area block restored; audit clean
- `ascham2011-q6` — fixed (batch b11): printed defect amended minimally - added a,b,c>0 to stem (as printed, inequality false for negative values); proof completed and logged
- `ascham2011-q7` — fixed (batch b11): diagram/x_R details restored from printed paper, solution completed
- `ascham2011-q8` — fixed (batch b11): printed data/diagram restored, solution completed
- `bh2011-q1` — fixed (batch b33, BH2011): (d) log coefficient -2/13 corrected
- `bh2011-q2` — fixed (batch b33, BH2011): (b) 1/w; (c-ii) power 10 = -512+512sqrt3 i; (d) parabola y=(x^2+1)/2 Arg range [pi/4,3pi/4] completed
- `bh2011-q3` — fixed (batch b33, BH2011): (b-i) log_e domain/intercepts; (b-ii) -8; (c) reciprocal curve area 2pi ln(5/3); (d) quartic a=1/4,b=-3 derived
- `bh2011-q4` — fixed (batch b33, BH2011): (a) e=2 directrices +-1; (b) printed ellipses volume 13pi; (c) y=-x substitution completed
- `bh2011-q5` — fixed (batch b33, BH2011): (a-ii) quotient roots; (b-iii) PL=MQ vectors; (b-iv) locus x=-(8/3)y^2; (c) a^x=e^{2x-1} completed
- `bh2011-q6` — fixed (batch b33, BH2011): (c-ii) pi^2/4; (d) reciprocal arcsin integral completed
- `bh2011-q7` — fixed (batch b33, BH2011): (a-i) 3; (b-ii) I_100=1/5151; (c) relation 9V^2=r^2(S^2-pi^2 r^4) derived
- `bh2011-q8` — fixed (batch b33, BH2011): (a) induction difference step; (b-iii) sum 28; (c) directed-angle proof completed
- `nsb201101` — fixed: all five integrals corrected (shipped sols integrated wrong integrands/placeholders): (a) (1/2)ln(9/5) via partial fractions; (b) 12/35 via u=tanx (sec^4 tan^4 -> (1+u^2)u^4); (c) corrected shipped x+2ln|x|-5/x -> (1/2)ln(x^2+2x+5)-(1/2)tan^-1((x+1)/2); (d) ln2 retained with t=tan(x/2) working (denominator 2(1+t)/(1+t^2)); (e) corrected shipped rational-form nonsense -> ln|x-3+sqrt(x^2-6x+8)|+C via (x-3)^2-1. Equation-block bodies preserved
- `nsb201102` — fixed: (a) z corrected shipped (-25+17i)/25 -> -1+i (rationalise (1+7i)(3+4i)/25), |z|=sqrt2, Arg=3pi/4, z^8=16 completed; (b) loci verified (open ray from (-1,-1) at pi/4 excluding endpoint; line x+y=1) with endpoint note; (c) sqrt(-2i)=1-i,-1+i derivation completed; (d) Im(z+1/z)=y(1-1/|z|^2) proof completed; (e) corrected shipped a=-3,b=-1,third root 1 -> a=1,b=-4, roots 1+-i,-3 (product -6 gives third root -3)
- `nsb201103` — fixed: (a-i) multiplicity-drop proof completed (bracket rQ(k)!=0); (a-ii) (x+1)^3(x+2) verified; (b-ii) corrected shipped 16 -> 18 (Newton p3=4*6-5*0-6); (c) corrected shipped y^3-5y^2+8y-4 -> 9y^3-22y^2+20y-8 via alpha=(y-1)/y substitution (Vieta check sum 22/9); (d) diagram cropped (paper p.3) attached, (d-ii) proof completed: OA perp tangent and OX perp BC give cyclic OAXT with diameter OT, angles subtend AT
- `nsb201104` — fixed: graph cropped (paper p.4) attached; sketch descriptions completed from actual graph (min (-2,0), max (0,4), root (2,0)): (i) stem corrected shipped f(x/2) -> printed 1/f(x) reciprocal with asymptotes x=-2 (+inf both sides) and x=2 (sign change), min (0,1/4); (ii) |f| reflection for x>2; (iii) |y|=f(|x|) closed symmetric curve |x|<=2 extremes (0,+-4); (iv) y^2=f(x) branches x<=2 joining at (-2,0) corner and (2,0) vertical tangent, max (0,2); (v) e^{f(x)} min 1 at x=-2, max e^4 at 0, crosses y=1 at x=2; (b) tangent y=2x-1 verified; (c) corrected shipped (-1,2)U(4,inf) -> (-2,-1)U(2,4) by sign chart (denominator -(x-4)(x+1))
- `nsb201105` — fixed: (a-i/ii) intercepts/e=3/5 verified; (a-iii) normal derivation completed (tangent slope -16x1/25y1); (a-iv) NS/NS'=PS/PS' proved by coordinates x_N=9x1/25 with foci (+-3,0) and focus-directrix PS=a-ex1 (signed lengths); (b) volume corrected shipped 108pi -> 216pi (shells 2pi int_0^6 x[9-(x-3)^2]=2pi*108; shipped dropped factor 2); (c) washer derivation completed: radii 2+-sqrt(y), area 8pi sqrt(y), V=128pi/3 verified
- `nsb201106` — fixed: (a) diagram cropped (paper p.6) attached; (a-i) corrected shipped t1t2=2 -> printed t1=2t2 (tangent at B through (ct1,0) gives ct1/t2=2c); (a-ii) midpoint locus xy=9c^2/8 rectangular hyperbola derived (was line under wrong relation); (b-i) corrected shipped x^2-y^2/1=1 -> printed x^2-y^2/3=1 right branch x>=1 (squaring (x-2)^2+y^2=4(x-1/2)^2, sign excludes left branch); (b-ii) corrected shipped arg +-pi/4 -> +-pi/3 (asymptotes y=+-sqrt3 x), |z|>=1 verified; (c-i) intersections (+-2,2) verified; (c-ii) corrected shipped 32pi/3 -> 2pi (width at height y is 2sqrt(2y) since x^2/2<=y binds for y<2; semicircle area pi y integrated 0..2)
- `nsb201107` — fixed: (a-i) equations completed (garble cleaned); (a-ii) corrected shipped tan^-1(3/4)<theta<tan^-1(3) -> tan^-1(8-sqrt39)<theta<tan^-1(8+sqrt39) approx 60.4-86.0deg (trajectory at x=20: 20tan-(5/4)(1+tan^2)>=30 gives tan^2-16tan+25<=0); (b) diagram cropped (paper p.7) attached, rate corrected shipped 3(l1+l2)/h1 -> 3(l1+l2)/l1 cm/h (similar triangles y=(H-h1)(l1+l2)/l1 with y measured above flame level as drawn, dh1/dt=-3); (c) k=2sqrt(e) verified (minimum of e^{2x}/sqrt(x) at x=1/4); (d) corrected shipped fmax=1 -> 2sqrt3 at endpoint x=6 (domain [6,8] from 1-(x-7)^2>=0; f'<0 on (6,8): both terms negative before 7, first dominates after, by squared comparison 9+6u-12u^2-u^4>0)
#### 2012

- `bhhs201211` — fixed (batch b34, BHHS2012): (a) sqrt restored; (c-i) decomposition form; (d) numerator x giving pi ln2/4 derived
- `bhhs201213` — fixed (batch b34, BHHS2012): (a-ii) y^2=f crossing at double root completed
- `bhhs201215` — fixed (batch b34, BHHS2012): (a-ii) volume 96sqrt2/5; (b) game rules restored (q=(1-p^2)/(2-p), k=7/5); (c-i) RHS 2(pq^2 r-1) completed
- `bhhs201216` — fixed (batch b34, BHHS2012): (c-iii) domain a<=pi/2; (c-iv) target t-sqrt(t^2-1) derived
- `northsydneyboys201203` — fixed: options transcribed from paper (p.2); key A (1/2) verified: P=(2x-1)^3(x+3) by expansion/division, triple root 1/2. Auditor claim '1/2 not in options' was mistaken - it is option A
- `northsydneyboys201205` — fixed: options transcribed (paper p.2); shipped key D retained but item DEFECTIVE with no correct option: rotated form u^2-v^2=36 gives foci (6,6),(-6,-6); option C has wrong magnitude 3sqrt2, D wrong sign pair. Correct foci documented in solution (precedent: retain shipped/official key verbatim, flag defect)
- `northsydneyboys201206` — fixed: S1 diagram repaired - Argand disc diagram cropped (paper p.3) attached, options transcribed; key A verified: centre (1,0) radius 2 (Re -1..3) is |z-1|<=2
- `northsydneyboys201207` — fixed: options transcribed (paper p.3); key A verified: partial fractions (1/3)[1/(x-1)-1/(x+2)] gives (1/3)ln|(x-1)/(x+2)|+C. Auditor suggestion of B inverts the ratio and is wrong
- `northsydneyboys201212` — fixed: (a) P(3i)=0 substitution shown, factorisation (x^2+9)(x-4)(x+1) verified/completed; (b) corrected shipped 17 -> -14 (sum gamma^2=-14/9 over (alpha beta gamma)^2=1/9); (c) double root 3 found via Q(3)=Q'(3)=0, quotient x^2+x+1 roots (-1+-i sqrt3)/2 completed; (d) -13 verified via Newton (p3=s1^3-3s1s2+3s3); (e) proof completed for non-zero multiple root (r^3=2a/5, r^2=5b/3a gives 108a^5=3125b^3) with zero-root case noted as printed-claim caveat
#### 2013

- `nsb201301` — fixed: key A (25) verified with printed options transcribed (paper p.2); auditor 'duplicate A=C=25' claim mistaken (C is 5sqrt2 != 25); solution completed z z-bar=|z|^2
- `nsb201302` — fixed: key corrected C('Does not exist')->D(y=x+1): implicit differentiation 2y+2xy'-2x+4y^3y'=0 gives y'=1 at (-1,0); printed options transcribed (paper p.2)
- `nsb201307` — fixed: key corrected A(-2-i,2+i)->D(1-2i,-1+2i): (a+ib)^2=-3-4i gives a^2=1,b^2=4,ab=-2; printed options transcribed (paper p.5)
- `nsb201309` — fixed: key D verified with printed options transcribed (paper p.5): u=tan2x substitution gives (1/2)int_0^{2-sqrt3} u du (tan(pi/12)=2-sqrt3); auditor 'none match' claim mistaken
- `nsb201312` — fixed: (a) corrected shipped (-3+4i)/5 -> (-2+11i)/5 (division omitted in shipped working); (b) 6cis(5pi/6) and n=6 verified (5n divisible by 6); (c) (-1+-i)/2 verified via 2z^2+2z+1=0; (d-i) xy=4 verified (z^2-conj^2=4ixy); (d-ii) locus completed: lower semicircle of circle centre (1,1/2) radius sqrt5/2 through i,2 (endpoints excluded), side selected by sign test arg=+pi/2; (e) z/conj=cis2theta proof and line y=x (t(1+i),t!=0) verified
- `nsb201313` — fixed: (a) stem corrected shipped int(x^2-6x+5)dx -> printed int dx/(x^2-6x+5) (paper p.9), answer (1/4)ln|(x-5)/(x-1)|+C; (b) corrected shipped (2/3)tan^-1(2tan(theta/2)-1) -> (2/sqrt3)tan^-1((2tan(theta/2)-1)/sqrt3) via t=tan(theta/2) completing square t^2-t+1; (c) stem corrected shipped int(1/x^2-1/x^3) -> printed int dx/(x^{1/2}-x^{1/3}) with u^6=x substitution giving 2sqrt(x)+3x^{1/3}+6x^{1/6}+6ln|x^{1/6}-1|+C; (d) definition corrected shipped int x^n(1-x) -> printed I_n=int_0^1(1-sqrt(x))^n dx, identity (i) factored, recurrence (ii) via u=sqrt(x) parts giving I_n=2/((n+1)(n+2)), (iii) 1/I_n=(n+2)!/(n!2!) verified
- `nsb201314` — fixed: (a-i) washer radii verified (outer 5-y^2, inner 1) with slice geometry from printed diagram (paper p.10, shipped figure asset retained); (a-ii) completed shipped unevaluated integral -> 103pi/15 (24y-10y^3/3+y^5/5 from 1 to 2); (b-i) intercepts verified both ellipses; (b-iii) corrected shipped reversed-height shell expression -> union-of-both-ellipses shells V=4pi int_0^a x sqrt(100-25x^2)dx + (4pi/5) int_a^{10} x sqrt(100-x^2)dx with a=5sqrt(2/13) (printed: total area of EACH ellipse revolved, not common area); (c) slice volume 4dx/(4+x^2), V=4tan^-1(a/2), limit 2pi verified (garbled delta text cleaned)
- `nsb201315` — fixed: (a-i) triple zero -3 verified (P=P'=P''=0); (a-ii) corrected shipped C=54 -> C=-54 (P(-3)=54+C=0; shipped sign contradicts its own factorisation); (a-iii) (x+3)^3(x-2) verified by expansion; (b-i) narrowpair corrected shipped x^3-x^2-2x+1 -> x^3-x^2+6x-9 (sums 1,6,9); (b-ii) corrected shipped 1 -> -11 (alpha^4 recurrence via alpha^3=alpha^2-3); (c-i/ii) coefficient identities p=-2C,q=C^2+P+Q,r=-C(P+Q),s=PQ and p^3+8r=4pq verified by factorised expansion; (c-iii) zeroes 5,4,11,-2 verified via C=9,P=20,Q=-22
#### 2014

- `barker2014q11` — fixed (batch b24, Barker2014): solution completed vs printed paper/official solutions
- `barker2014q12` — fixed (batch b24, Barker2014): solution completed vs printed paper/official solutions
- `barker2014q13` — fixed (batch b24, Barker2014): (a) ratio a:b, (d) product b^2/e^2 derived; diagram cropped barker2014-q13c-diagram.png; completions vs paper
- `barker2014q15` — fixed (batch b24, Barker2014): printed details read from paper text layer and completed
- `barker2014q16` — fixed (batch b24, Barker2014): printed details read from paper text layer and completed
- `barker2014q2` — fixed (batch b24, Barker2014): key D verified; graph cropped barker2014-q02-graph.png attached
- `barker2014q5` — fixed (batch b24, Barker2014): key corrected to D (2z^2); diagrams cropped barker2014-q05-diagrams.png
- `barker2014q8` — fixed (batch b24, Barker2014): printed integral restored from paper text
- `barker2014q9` — fixed (batch b24, Barker2014): printed integral restored from paper text
- `bh2014q10` — fixed (batch b35, BH2014): key B (n=7) verified
- `bh2014q11` — fixed (batch b35, BH2014): (d) A=1,B=0,C=-1 partial fractions derived
- `bh2014q12` — fixed (batch b35, BH2014): (b) antiderivative corrected; (c) second tangent y=x-2; (d-ii) volume 1080 (shipped stated 1020 by arithmetic slip; findings auditor value 1080 correct)
- `bh2014q14` — fixed (batch b35, BH2014): (d-iii) 1/4+3pi/32 derived
- `bh2014q15` — fixed (batch b35, BH2014): (b-ii) midpoint locus with correct M/N definitions; (c) angle/sine-rule completions
- `bh2014q16` — fixed (batch b35, BH2014): parachute law restored; height 902.5m, poly x^3-18x-30 derived
- `bh2014q5` — fixed (batch b35, BH2014): key D (integral pi x/4 form) verified/corrected
- `bh2014q7` — fixed (batch b35, BH2014): graphs crop attached, key B (reflection) verified
- `nsb2014q7` — fixed: S1 undefined-area stem repaired: full printed stem (parabola y^2=4ax, vertex, line x=a, rotated about y-axis) restored with diagram cropped (paper p.4) attached and printed options transcribed; key D verified (washer slices outer a inner z^2/4a, area pi(a^2-z^4/16a^2), doubled for both halves)
#### 2015

- `barker201502` — fixed (batch b25, Barker2015): key corrected to A by independent solution vs guide
- `barker201504` — fixed (batch b25, Barker2015): key corrected to B (tan^4 form verified)
- `barker201505` — fixed (batch b25, Barker2015): key corrected to A (value 9 verified)
- `barker201508` — fixed (batch b25, Barker2015): key corrected to C
- `barker201510` — fixed (batch b25, Barker2015): key corrected to A
- `barker201511` — fixed (batch b25, Barker2015): (a-ii) roots 2+i, 1-i/2 derived; remaining parts completed vs paper
- `barker201512` — fixed (batch b25, Barker2015): (b) pi/(6 sqrt3); (c-ii) sqrt integrand restored; (d) boundary-term recurrence with value 2/3-3sqrt3/8 derived
- `barker201513` — fixed (batch b25, Barker2015): (c) squared-roots equation x^4-22x^3+45x^2-28x+4 derived
- `barker201514` — fixed (batch b25, Barker2015): (a-iii) P=(4,3sqrt3); (b-i) denominators a^2,4a^2 restored; (c) diagram cropped barker2015-q14c-diagram.png
- `barker201515` — fixed (batch b25, Barker2015): (a) 32pi/3, (b) 160/3 derived; (c) diagram cropped barker2015-q15c-diagram.png
- `barker201516` — fixed (batch b25, Barker2015): (a-i) |f(|x|)| form; (c) 12:33pm time derived; graph cropped barker2015-q16a-graph.png
- `bh2015q11` — fixed (batch b36, BH2015): (b) w=1-2i (p=+-29); (c) gamma=-1/2; (e) omega=5-i pictured; (f) identity tan^-1(7/17)+2tan^-1(1/5)=pi/4 derived
- `bh2015q12` — fixed (batch b36, BH2015): (b) sqrt integral; (c) graph crop + transformations; (d) doubling bases completed
- `bh2015q13` — fixed (batch b36, BH2015): (a) e=1/2 (a=4,b=2sqrt3); (b) squared conditions A=2,B=4; (c) y=e^x bowl volume pi(e^2-1)/2
- `bh2015q14` — fixed (batch b36, BH2015): (a-ii) quartic roots (1+-i sqrt3)/2,(3+-4i)/5; (b) diagram crop + Simson proofs; (c) locus x=1,y<0
- `bh2015q15` — fixed (batch b36, BH2015): (a) sqrt(x)+sqrt(y)=sqrt(a) area a^2/3; (b) tent 19/12 verified; (c) Rebel terminal g/(2k), time (1/k)ln(3/2); (d) product indexing completed
- `bh2015q16` — fixed (batch b36, BH2015): (a-ii) count 1215; (b) int sqrt(x)(1-x)^n recurrence, I_3 analogue 32/315; (c) solution (1,19,7)
- `bh2015q3` — fixed (batch b36, BH2015): diagrams cropped, key C verified
- `bh2015q6` — fixed (batch b36, BH2015): printed 1/(ax^2+bx+c) form key A retained (shipped key correct for printed form)
- `bh2015q7` — fixed (batch b36, BH2015): cubes sum 21 key C verified
- `bh2015q8` — fixed (batch b36, BH2015): key B verified
- `bh2015q9` — fixed (batch b36, BH2015): key C with printed options restored (note: also touched via b37 patch id list)
- `nsbhs201502` — fixed: key B (p<0) retained as intended answer with printed options transcribed (paper p.2) BUT exact condition documented in solution: three distinct real roots need p<-3/cuberoot(4) (f(-s)=2s^3-1>0); p<0 is necessary not sufficient (auditor point correct, no exact option printed)
- `nsbhs201503` — fixed: stems corrected to printed forms (I: integrals 0..1 of 1/(1+x^n) vs 1/(1+x^{n+1}); II: sqrt(sin) vs sqrt(cos) 0..pi/2), options transcribed (paper p.2); key D verified (I by integrand comparison on (0,1), II by x->pi/2-x symmetry). Shipped stems had wrong limits/forms
- `nsbhs201506` — fixed: S1 diagram repaired: Argand shaded disc cropped (paper p.3) attached, options transcribed; key B verified: |z-1|<=sqrt2 (centre (1,0) through (0,+-1)) and 0<=arg(z+i)<=pi/4 (above Im=-1, below 45deg line through (0,-1))
- `nsbhs201507` — fixed: options transcribed (paper p.3); shipped key C retained as intended structure BUT printed defect documented: every option contains free x instead of sqrt(y) (correct slicing expression pi int_0^1[(2-sqrt(y))^2-1]dy = 5pi/6)
- `nsbhs201508` — fixed: options transcribed (paper p.4); key B verified: int sin^3 = -cosx+cos^3x/3+c via sin(1-cos^2) (auditor 'no correct antiderivative' claim mistaken)
- `nsbhs201511` — fixed: (a) corrected shipped 81/80 -> 15/4 via u=secx (int_1^2 u^3); (b) (1/3)tan^-1((x-4)/3) verified (mojibake cleaned); (c-i) corrected shipped 1+2/(1-x)+(x-1)/(x^2+3) -> 2/(1-x)+(4x+3)/(x^2+3) (A=2,B=4,C=3 by cover-up/coefficients); (c-ii) corrected shipped -> -2ln|1-x|+2ln(x^2+3)+sqrt3 tan^-1(x/sqrt3)+C; (d) placeholder replaced: t=tan(x/2) gives int_{1/sqrt3}^inf dt/t^2 = sqrt3 (improper at pi); (e-i) u=a-x proof written out; (e-ii) pi verified via symmetry 2I=pi*2
- `nsbhs201512` — fixed: (a) sqrt(9-40i)=5-4i,-5+4i verified (a^2=25,b^2=16,ab<0); (b) 2cis(5pi/6) verified; (c-i) corrected shipped circle (x-1/3)^2+y^2=1/9 -> printed 2|z|=3(z+conj) gives y=+-2sqrt2 x, x>=0 rays; (c-ii) sketch corrected accordingly (origin included); (d-i) De Moivre sum verified; (d-ii) placeholder replaced: divide by z^2, w=z+1/z gives 2w^2-w-1=0, w=1/-1/2, roots (1+-i sqrt3)/2 and (-1+-i sqrt15)/4; (e-i) arc description completed (upper arc (4,0)->(0,0) excl endpoints); (e-ii) corrected shipped k=1/2 -> k=2/3 via parametrisation z=2+2e^{iphi} (arg z=phi/2, arg(z-2)=phi, arg(z^2-2z)=3phi/2)
- `nsbhs201513` — fixed: placeholder sketch answers replaced with specific descriptions for f(x)=-(x-3)(x+1) (roots -1,3 max (1,4)): (a-i) f(|x|) even, local maxima 4 at x=+-1, dip (0,3), zeros +-3; (a-ii) 1/f asymptotes x=-1,3, horizontal y=0, local min (1,1/4); (a-iii) e^{f} max e^4 at x=1, =1 at roots, ->0 tails; (a-iv) y^2=f branches on [-1,3] joining at endpoints (vertical tangents), upper max (1,2); (b-i) corrected shipped range [0,pi/2] -> [0,pi/2) (pi/2 not attained as x->-inf), domain x<=0; (b-ii) decreasing sketch from asymptote pi/2 to (0,0) completed; (c) implicit differentiation derivation completed (y'=2 gives y=4-x, points (1,3),(3,1) verified)
- `nsbhs201514` — fixed: (a-i) multiplicity proof completed; (a-ii) (x+2)^3(2x-3) verified by expansion; (b) corrected shipped 192pi -> 16pi(2sqrt2-1) (shells radius x in [0,2], height 6sqrt(1+x^2/4); integral (4/3)(2sqrt2-1) times 12pi); (c) diagram cropped (paper p.8) attached, corrected shipped 16pi -> 32sqrt3/3 (triangle side = chord 2sqrt(4-x^2), area sqrt3(4-x^2) integrated); (d-i) sum of squares -2 verified via Vieta s1=2,s2=3; (d-ii) precisely-two-real-roots proof completed via P'=2(x-1)(2x^2-x+2) sole real critical point x=1 with P(1)=-1 global min
- `nsbhs201515` — fixed: (a-i) chord equation derived (slope -1/pq); (a-ii) tangents x+p^2y=10p, x+q^2y=10q verified; (a-iii) R=(10pq/(p+q),10/(p+q)) verified by solving; (a-iv) locus completed: chord through (15,0) gives p+q=3, locus y=10/3, 0<x<25/3; (b) focal-chord eccentricity derivation completed (collinearity with (ae,0) gives sin(theta-phi)=e(sin theta-sin phi)); (c) induction for T_n=(sqrt2)^{n+2}cos(npi/4) completed (base n=1,2 and step via cos addition identities)
- `nsbhs201516` — fixed: (a) diagram cropped (paper p.10) attached; similarity statement restored to printed form (triangle ABC similar to PQR from equal complex ratio: modulus ratio + included angle, SAS); (b) diagram cropped attached; (b-i) AEFD cyclic proved (TF=TD isosceles + tangent-chord gives exterior angle at F equals interior opposite at A); (b-ii) PBEA cyclic proved via power relations: PE*PF=PA*PD=PB*PC and triangle similarity CFP~CBD giving CE*CA=CF*CD=CB*CP, converse power of point; (c) S1 definitions restored from paper (p.11): I_n=int_0^1(1-x^2)^n dx, J_n=int_0^1 x^2(1-x^2)^n dx (shipped bodies absent/wrong); (c-i) I_n=2nJ_{n-1} by parts; (c-ii) I_n=2n/(2n+1) I_{n-1} via J_{n-1}=I_{n-1}-I_n; (c-iii) J_n=I_n-I_{n+1}=I_n/(2n+3); (c-iv) J_n=2n/(2n+3) J_{n-1}
#### 2016

- `abbotsleigh201601` — fixed (batch b5): key B verified: e^2=1-9/16=7/16, e=sqrt7/4
- `abbotsleigh201602` — fixed (batch b5): key A verified: sinx-sinx cos^2 x = sin^3 x matches option A; C vanishes by odd symmetry
- `abbotsleigh201603` — fixed (batch b5): key D verified: z^2 doubles argument pi/3 -> 2pi/3 at same modulus (unit circle diagram)
- `abbotsleigh201604` — fixed (batch b5): key B verified: centre (2,0) radius 2 gives |z-2|=2 i.e. (z-2)(conj-2)=4
- `abbotsleigh201605` — fixed (batch b5): key D verified: reverse triangle inequality |w|<=|z+w|+|z| always; A/B/C refuted by counterexamples z=1,w=+-1
- `abbotsleigh201607` — fixed (batch b5): key B verified: shell volume at height y, annular area pi(4-(y^2+1)) thickness dy
- `abbotsleigh201611` — fixed (batch b6): (c-i) z1=-1+sqrt3 i modulus-argument stem restored and completed (2 cis(2pi/3))
- `abbotsleigh201612` — fixed (batch b6): graph-transformation sketches completed incl. y=f(|x|) and y=f(x)sin^-1 x with endpoint coordinates
- `abbotsleigh201613` — fixed (batch b6): hyperbola/ellipse part: E eccentricity 1/e and equation x^2/(a^2 e^2)+y^2/b^2=1 shown, intersection P coordinates derived, tangent angle tan alpha = sqrt2(e+1/e) completed
- `abbotsleigh201615` — fixed (batch b6): (a-v) OR=RC vector proof completed
- `abbotsleigh201616` — fixed (batch b6): projectile/keys problem: ground range x=V^2(1+sqrt3)sin2theta/(2g) derived and subparts completed
- `ascham2016_1` — fixed (batch b15, Ascham2016): MCQ key verified against official answer sheet; distractors/stem restored from printed paper
- `ascham2016_10` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_12` — fixed (batch b15, Ascham2016): paper page absent from scan (printed pp.8->10 jump); question reconstructed from official solutions p.2 and restructured (added b-iv, marks 1+2+2+1=6)
- `ascham2016_13` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_14` — fixed (batch b15, Ascham2016): minimal stem amendment only for printed defect - added p!=1 (logged); solution completed
- `ascham2016_15` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_16` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_3` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_5` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_6` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_7` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_8` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `ascham2016_9` — fixed (batch b15, Ascham2016): verified/completed vs printed paper
- `baulkham_hills_201601` — fixed (batch b37, BH2016): MCQ stem/options verified vs printed page + official solutions (answers Q1 B,Q2 C,Q3 A,Q4 A,Q5 D,Q6 C,Q7 D,Q8 A,Q9 B,Q10 C); orphan source_page_* assets cleared; crop bh2016-q01-graph.png attached
- `baulkham_hills_201602` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201603` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201604` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201605` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201606` — fixed (batch b37, BH2016): MCQ verified; crop bh2016-q06-graphs.png attached
- `baulkham_hills_201607` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201608` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201609` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201610` — fixed (batch b37, BH2016): MCQ verified vs printed page + official solutions; printed options transcribed
- `baulkham_hills_201611` — fixed (batch b37, BH2016): (b) (1+i)/2; (e) shells pi/2 derived; empty container bodies repaired, answer areas restored
- `baulkham_hills_201612` — fixed (batch b37, BH2016): (a-i) -p/q; (a-ii) -3q; (b) locus x^3+c^2 y=0; (c) limit -1/10 derived
- `baulkham_hills_201613` — fixed (batch b37, BH2016): (a) graph transformations completed; (b) integral (1/2)ln2; (c) 105pi/768 with n=8
- `baulkham_hills_201614` — fixed (batch b37, BH2016): (a) partial fractions; (b-iii) tan54deg=sqrt((5+2sqrt5)/5); (c) slice area 3sqrt3 x^2/8 volume a^3 sqrt2/12 with diagram crop
- `baulkham_hills_201615` — fixed (batch b37, BH2016): (a) count 4896; (b) diagram crop + coordinate proof KT perpendicular MB; (c) stopping distance approx 1.10km
- `baulkham_hills_201616` — fixed (batch b37, BH2016): (a) y=sin^2 theta induction; (b) identity via u^2+9v^2=0; (c) bounds 3/4<...<17/11; (d) tan telescope infinite sum 3pi/4
- `nsb201604` — fixed: key corrected B(4sqrt5/5)->D(8sqrt5/5): x^2/4-y^2=1 gives a=2,c=sqrt5,e=sqrt5/2, directrices x=+-4/sqrt5 distance 8/sqrt5; options transcribed (paper p.3)
- `nsb201611` — fixed: answers filled on all leaves; (d) corrected shipped (pi+2)/64 -> (pi+1)/64 (x=2tan theta integrand (1/8)cos^2 theta antiderivative (1/16)[theta+(sin2theta)/2]); (e-i) corrected shipped A=1,B=-2,C=2 -> A=2,B=3,C=-2 (x=-2 cover-up C=-2, coefficients); (e-ii) corrected shipped junk -> pi/sqrt3+ln(16/25); (f) corrected shipped 8pi^2(pi+1) -> 8pi^3 (shells 2pi int_0^{2pi} x(2-2cosx)=2pi*4pi^2); (a),(b),(c) verified
- `nsb201612` — fixed: (a-i) corrected shipped e=5/3 -> sqrt41/5 (c=sqrt41, transverse axis b=5); (a-ii) foci/directrices corrected shipped (0,+-3),y=+-25/3 -> (0,+-sqrt41), y=+-25/sqrt41; (a-iii) sketch features updated (asymptotes y=+-5x/4); (b) impossibility proof verified; (c-i) stationary points verified; (c-ii) 1/f description completed (asymptotes x=0 both sides -inf, x=2 endpoint, local max -27/32 at 4/3); (c-iii) corrected shipped curve claim -> only isolated points (0,0),(2,0) on domain since f>=0 only x>=2 or x=0; (d) stationary points (4,2),(-4,-2) verified, answer field set
- `nsb201613` — fixed: (a) region description completed (sector |arg|<=pi/3, Re<=2, outside |z|>=2 disc... boundaries); (b-i) |z|=2 arg pi/6 verified; (b-ii) z^5=-16sqrt3+16i verified; (c) corrected shipped factors -> (x+1)(x^2+16)(x^2-3) over R and (x+1)(x-4i)(x+4i)(x-sqrt3)(x+sqrt3) over C (root -1 then x^4+13x^2-48); (d) sqrt(7+6i sqrt2)=+-(3+i sqrt2) verified (a^2=9,b^2=2,ab>0); (e) right-angle-at-w proof completed (z1-w=iR(z2-w) rotation/scaling)
- `nsb201614` — fixed: (a) diagram cropped (paper p.9) attached replacing undeclared q14-000 asset; (a-i) segment area 8x^2 verified ((2/3)(2x)(6x) Archimedes with VC=3PQ as printed); (a-ii) corrected shipped 32 -> 128/3 (int_{-2}^2 8x^2 dx; shipped y-substitution dropped Jacobian and factor 2); (b-i) (z^2-1)/z=2i sin theta verified; (b-ii) geometric-sum identity verified/completed via (z^10-1)/(2i sin theta); (b-iii) sin10theta/(2sin theta) verified; (c) diagram cropped (paper p.10) attached replacing undeclared q14-001; (c-i) sin theta sin alpha=-a^2/b^2 verified (gradient product -1); (c-ii) gradient -(b^3/a^3)sin alpha derived via implicit differentiation + (i)
- `nsb201615` — fixed: (a-i) antiderivative verified by differentiation; (a-ii) recurrence derivation completed via parts + polynomial division x^{n+1}/(1+x) (checks n=1 gives I_1=1/4); (a-iii) corrected shipped 3I_2=(2/3)ln2+1/18, 4I_3=(1/2)ln2-11/48 -> 3I_2=2ln2-5/6, 4I_3=7/12 (iterating from I_0=2ln2-1); (a-iv) alternating-sum formulas completed via T_n+T_{n-1}=2ln2-1/(n+1) parity induction (matches printed forms paper p.11); (b) induction step completed (base n=2: 9=9; step cancels S_k terms); (c) diagram cropped (paper p.12) attached replacing undeclared q15c asset; (c-ii) O1DCO2 cyclic proved by power of A: AO1*AC=AO2*AD=2 o1.o2 (vector form); (c-iii) PRINTED DEFECT documented: DC perpendicular CO2 does not follow in general (counterexample O1=(0,0)R1=5,O2=(8,0)R2=4 gives DC.CO2!=-0); solution states correct consequence angle DCO2=180-angle DO1O2 from (ii)
#### 2017

- `bhh2017q1` — fixed (batch b38, BH2017): MCQ verified vs official solutions (Q1 C); printed options transcribed
- `bhh2017q10` — fixed (batch b38, BH2017): MCQ key D verified vs official solutions
- `bhh2017q11` — fixed (batch b38, BH2017): (b) wz corrected (sqrt3-1)+(sqrt3+1)i; (d) ranges per official scheme 3/sqrt2<=|z|<3, pi/2<=argz<pi
- `bhh2017q12` — fixed (batch b38, BH2017): (a) coefficient 1/(2sqrt2); (b) graphs crop attached (answer_area restored on container); (c) printed cubic x^3-3x^2+9 sums 9/0; (e) rhombus/square conditions
- `bhh2017q14` — fixed (batch b38, BH2017): (a) partial fractions; (b-iii) tan54deg=sqrt((5+2sqrt5)/5); (c) tetrahedron diagram crop, area 3sqrt3 x^2/8 (answer_area restored)
- `bhh2017q15` — fixed (batch b38, BH2017): (a) count 4896; (b) diagram crop + cyclic/coordinate proofs KT perp MB (answer_area restored); (c) distances approx 1.10km
- `bhh2017q16` — fixed (batch b38, BH2017): (a) y=sin^2 theta induction; (b) identity 10w^2; (c) HT(2) game (i) 3 (ii) 5 (iii) HT(6) <=70 coins certain completed
- `bhh2017q3` — fixed (batch b38, BH2017): MCQ key D retained per official scheme (documented: B also realisable as printed - printed defect noted in solution, no tag)
- `bhh2017q4` — fixed (batch b38, BH2017): MCQ key A verified; graph crop bh2017-q04-graphs.png attached
- `bhh2017q5` — fixed (batch b38, BH2017): MCQ key D verified; diagram crop bh2017-q05-diagram.png attached
- `bhh2017q6` — fixed (batch b38, BH2017): MCQ key B (13/24) verified vs official solutions
- `bhh2017q7` — fixed (batch b38, BH2017): MCQ key C verified; diagrams crop bh2017-q07-diagrams.png attached
#### 2018

- `bh2018q10` — fixed: key corrected C(42)->B(30): total C(9,3)=84 minus 9*C(4,2)=54 semicircle triangles
- `bh2018q11` — fixed: (b-i) imaginary sign corrected shipped (1-sqrt3)/4 -> (sqrt3-1)/4; (b-ii/iii) mod-arg and cos(pi/12) derivations completed; (c-ii) arg range corrected shipped [5pi/6,pi] -> [2pi/3,pi] (tangent half-angle pi/6 about 5pi/6), (c-iii) max|z| corrected sqrt7 -> 3; (d) diagram cropped (paper p.5) attached: midpoint proof completed, locus corrected shipped x^2-y^2=4c^2 -> xy=-3c^2 for A=(3cp,-c/p); (a) verified e=5/4 foci +-5 (paper p.5)
- `bh2018q12` — fixed: (a) graph cropped (paper p.6) attached, y^2=f and f(|x|) descriptions completed; (b) squared-root polynomial corrected shipped x^3-9x-4 -> y^3-6y^2+9y-4 (Vieta sums 6,9,4), cube sum 6 verified; (c-i) antiderivative corrected shipped x+tan^-1(e^x) -> tan^-1(e^x)+(1/2)ln(1+e^2x), (c-ii) pi/4-(1/2)ln2 verified (paper p.6)
- `bh2018q13` — fixed: (a) triangle inequality/parallelogram-rectangle completed; (b) shells volume corrected shipped 23pi/5 -> 88pi/15 about x=3; (c) frustum x(h) corrected shipped 8-h/2 -> 8-2h/5 (slope (8-4)/10), volume corrected shipped 1600/3 -> 740/3 cm^3 (prismatoid cross-check; findings 685/3 is inconsistent with the integral); (d) limit 1/4 verified by rationalisation; (e) circular arrangements 3600 verified (5040-1440) (paper p.7)
- `bh2018q14` — fixed: (a) induction completed via 1/(n+1)^2<1/(n(n+1)); (b) cot recurrence verified, I_5 corrected shipped negative expression -> 1+(1/2)ln2 via I_3=1-(1/2)ln2; (c) F^2+N^2 verified, F:N=6:1 substitution completed, no-friction speed sqrt(3000 tan5deg) approx 16.2 m/s (paper p.8)
- `bh2018q15` — fixed: (a) Simson-line proof distributed to subparts: (i) directed-angle cyclic AFPG equality, (ii) PH perpendicular BC via coordinate/circumcircle verification (shipped generic assertion replaced); (b) integral 1/sqrt2 tan^-1(sqrt2 tan(x/2)) verified; (c) focus-vertex distances a=5/3 or 5/7 verified; (d) graph cropped (paper p.10) attached, ln/reflection/|y| sketch descriptions completed
- `bh2018q16` — fixed: (a) distance corrected shipped R(ln2-1)/k -> R(ln2-1/2)/k via integrating v=R(1-e^{-kt}); (b) binomial sum corrected shipped 1 -> (-1)^n C(2n,n) by coefficient of x^{2n} in (1+x)(1-x^2)^{2n}; (c) printed tan identity (1+k)/(1-k) proved via t=T substitution, solutions corrected shipped pi/12,5pi/12 -> 7pi/12+npi and -pi/4+npi (cos(2x-pi/3)=-sqrt3/2) (paper p.11)
- `bh2018q7` — fixed: key corrected B(-5/4)->D(-10) via implicit differentiation at (2,3)
- `bh2018q8` — fixed: key corrected D->C constant direction only (acceleration (0,e^t))
#### 2019

- `ascham2019_1` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_10` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_11` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_12` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_13` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_14` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_15` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_16` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_3` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_8` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `ascham2019_9` — fixed (batch b16, Ascham2019): verified/completed vs printed paper and official solutions
- `nsb2019q11` — fixed: (a) antiderivative verified; (b) corrected shipped missing term -> ln|x|-(1/2)ln(1+x^2)+1/[2(1+x^2)]+C (partial fractions 1/x-x/(1+x^2)-x/(1+x^2)^2); (c) corrected shipped (6/5)tan^-1(5x-2) -> (sqrt6/5)tan^-1((5x-2)/sqrt6) with (3/10)ln term (complete square 5(x-2/5)^2+6/5); (d-i) corrected shipped x^2/2 -> x^3/3; (d-ii) corrected shipped J-I expression -> x^2 sin2x/2 + x cos2x/2 - sin2x/4 via parts on int x^2 cos2x; (d-iii) I,J solved correctly from (i)+(ii); (e) symmetry proof and pi/4 completed
- `nsb2019q12` — fixed: (a) w=+-（2+i) verified (i+3conj(z)=3+4i=(2+i)^2); (b) corrected shipped y=1/2 -> y=1 (equate squared distances); (c) arg(z^2-9z+18)=3theta+pi/2 verified via z=6cos(theta)cis(theta), z-3=3e^{2itheta}, z-6=6i sin(theta)e^{itheta}; (d-i) S=(sqrt2,0), directrix x=9/sqrt2 verified; (d-ii) QS=(2/9)PM proved directly (both equal sqrt2-2x1/9; ellipse equation not needed); (e-i) shell formula verified; (e-ii) corrected shipped 12pi-18pi ln(5/2) -> 21pi-20pi ln(5/2) (division (3-x)x/(x+2)=(5-x)-10/(x+2))
- `nsb2019q14` — fixed: (a-i) intersections derived via tangent x+p^2y=2cp with xy=-c^2 giving x=cp(1+-sqrt2) (shipped coordinates verified after rationalisation); (a-ii) Q=(-cp,-c/p) verified on both tangents to xy=-c^2; (a-iii) area computed 4sqrt2 c^2 independent of p via cross product (using 1/(1+sqrt2)=sqrt2-1); (b-i) sum identity verified; (b-ii) recurrence verified via parts + (i); (c-i) tangent x+y=6 verified (gradient -1 at (3,3)); (c-ii) corrected shipped (2,2) -> (2 cubert2, 2 cubert4) (y'=0 gives y=x^2/2 then x^3=16; shipped point not on curve)
- `nsb2019q16` — fixed: (i) T3 verified, T4 corrected shipped 16sec^4+8sec^2+2 -> 16sec^4-16sec^2+2 (recurrence arithmetic); (ii) generating function (1-2secZ+Z^2)F=2-2secZ derived by coefficient cancellation; (iii) factorisation over roots alpha,beta verified (sum 2sec, product 1); (iv) partial fractions form completed (distinct roots for x>0); (v) geometric expansion coefficient A/alpha^k+B/beta^k derived; (vi) constants A=B=1 from k=0,1; closed form (sec+tan)^k+(sec-tan)^k = printed reciprocal form since product=1; (vii) limit secx+tanx via dominant root verified
#### 2020

- `ascham2020q1` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q11` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q12` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q13` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q15` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q16` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `ascham2020q5` — fixed (batch b17, Ascham2020): verified/completed vs printed paper and official solutions
- `barker202001` — fixed (batch b26, Barker2020): key corrected to C by independent solution vs guide
- `barker202003` — fixed (batch b26, Barker2020): key corrected to D
- `barker202004` — fixed (batch b26, Barker2020): key corrected to D
- `barker202005` — fixed (batch b26, Barker2020): key corrected to D
- `barker202007` — fixed (batch b26, Barker2020): key corrected to B; sqrt2 restored in option/stem from paper
- `barker202008` — fixed (batch b26, Barker2020): key corrected to B; middle factor restored from paper
- `barker202011` — fixed (batch b26, Barker2020): (b-ii) integral value 4; (d-ii) Arg range [pi/2,5pi/6] derived
- `barker202012` — fixed (batch b26, Barker2020): (a) (1-i)^6=8i roots sqrt3+i,-sqrt3+i,2i derived
- `barker202015` — fixed (batch b26, Barker2020): (b) (1+x^2)^n recurrence restored; (c) 3-D vectors with thirds: cos=-1/sqrt10, area 15, distance 3sqrt5, kite D=(10/3,20/3,16/3)
- `barker202016` — fixed (batch b26, Barker2020): (a) limits 0..pi/2 and 2-cos x restored/completed
#### 2021

- `ascham2021ext201` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext202` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext203` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext204` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext208` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext209` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext210` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext211` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext212` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext213` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext214` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham2021ext216` — fixed (batch b18, Ascham2021): verified/completed vs printed paper and official solutions
- `barker202104` — fixed (batch b27, Barker2021): Q4 ie^{-itheta} key B with cropped option diagrams attached
- `barker202107` — fixed (batch b27, Barker2021): key corrected to B (distance 5)
- `barker202108` — fixed (batch b27, Barker2021): diagram attached, key corrected to A
- `barker202111` — fixed (batch b27, Barker2021): (a-i) z z-bar=29; (a-ii) -17/29+i/29; (d-ii) roots -i,-3+i; (f) k=2/5 derived
- `barker202112` — fixed (batch b27, Barker2021): (b) pi-2; (e) 2ln(5/3) derived
- `barker202113` — fixed (batch b27, Barker2021): area pi/4-1/2, distance 50ln6, times listed/completed vs paper
- `barker202114` — fixed (batch b27, Barker2021): trapezium 9sqrt2, C=(1,1,4), D=(-1,3,2) derived
- `barker202115` — fixed (batch b27, Barker2021): x(t)=2/(e^{3t}-2) derived
- `barker202116` — fixed (batch b27, Barker2021): finite-sum formula restored from printed paper and completed
- `nsb2021trial04` — fixed: key A retained (matches official key answered A on solutions key page) with printed options transcribed (paper p.4); solution documents Cauchy-Schwarz range of a cos+b sin and caution that ellipse-as-line wording is loose (degenerate only if a=b=0 gives point, not line)
- `nsb2021trial05` — fixed: diagram cropped (paper p.4) attached, options transcribed; key B verified: omega at arg theta-pi/2 (clockwise from OP by pi/2, modulus 1) = e^{-i(pi/2-theta)}; matches official key B
- `nsb2021trial08` — fixed: key corrected D(|z|=|omega|)->A(z<omega): z=e^{-pi/4}, omega=e^{pi/4} both real with z<omega; official marking accepts A and C; options transcribed (paper p.5)
- `nsb2021trial10` — fixed: stem l3 direction corrected shipped (1,1,51) -> printed (1,1,1/5) (paper p.6), options transcribed; key C verified (II and III): all candidates parallel l1 (scalar multiples), perpendicularity to l3 (dot x+y+z/5=0) holds only for II,III; matches official key C
- `nsb2021trial11` — fixed: (a) roots corrected shipped 2-i,-1+5i -> 2-3i,-1-i (discriminant 5-12i=(3-2i)^2); (b-i) corrected shipped a=3,b=-1 -> a=5,b=-7/13 (rationalise (3a-5i)(1-2i)/5); (b-ii) corrected shipped z=-3+2i,|z+3|=2 (point outside disc) -> max sqrt(23+4sqrt3) at z=1+(2+sqrt3)i (unconstrained farthest x>1 excluded, boundary x=1 top point); (c) corrected shipped q=1+i -> (1+i)/sqrt2, quotient identified with p+q via (1-i)(p+q)=1+sqrt2+i giving arg 3pi/8 (tan=1+sqrt2)
- `nsb2021trial12` — fixed: (a) B sign corrected shipped +3/8 -> -3/8 (A=3/8,C=1/4), integral corrected -> 1/4-(3/16)ln(25/3); (b) PRINTED CLAIM FALSE documented: parts gives I=2tan^-1(3)-J with J approx 1.71 numeric (Simpson), I approx 0.79, not claimed 2pi/3-ln3 approx 1.00; (c) derivative and integral verified; (d) corrected shipped pi/12+2-1/sqrt3 -> pi/12+sqrt2-1-1/sqrt3 (cos/(1+cos)=1-1/(1+cos), int=tan(theta/2)); (e) corrected shipped k=(p+q)/2p-(p+q)/2(p-q) -> (1/2)[1+((p+q)/(p-q))(1-cos((p-q)pi/(2(p+q))))] via product-to-sum (limit 1/2 at p=q)
- `nsb2021trial13` — fixed: (a-i) collinearity verified (C-A=3(B-A)); (a-ii) projection 5/sqrt2 verified (dot 25/|B| sqrt50); (a-iii) stem direction corrected shipped (1,0,0) -> printed (1,3,0) (paper p.10), values corrected shipped c=9,d=2 -> c=7,d=2 (lambda=-3 from y=3); (b) cube diagram verified against bundle asset q13_cube (coordinates O,A(4,0,0),C(0,4,0),D(0,0,4)): (b-i) corrected shipped PR=2i+4j-2k -> PR=2i+2j+2k (PQ=-2i+2j+4k verified); (b-ii) corrected shipped cos=1/3 -> cos=sqrt2/3 approx 61.9deg (dot 8 on |PR||PQ|=4sqrt18); (b-iii) corrected shipped 8.0 -> 2sqrt14 approx 7.5 (cross (4,-12,8) magnitude 4sqrt14 halved); (c) contrapositive proof completed (exactly-one-odd gives sum odd, both-odd gives product odd)
- `nsb2021trial14` — fixed: (a) discriminant-zero proof completed (quadratic A=(2k-1)^2,B=2(2k-1)(k-2),C=(k-2)^2, disc=0); (b) 5pi/2 verified via substitution x=cos^2+4sin^2 (6 sincos Jacobian); (c) recurrence derived via derivative of x^{n-2}(1+x^3)^8 for n>=3 (boundary 256), n=2 exception noted (255/24 by direct expansion); (d) pulley diagram asset retained, formula verified: movable pulley gives T1=2mu(g+a), M equation (M+4mu)a=(M-4mu)g
- `nsb2021trial15` — fixed: (a-i) never-reach via v=(g/k)(1-e^{-kt}) completed; (a-ii) Karen terminal g/(2k) derived (1-u-2u^2=0 positive root u=1/2) with never-reach argument; (a-iii) (1/k)ln(3/2) verified; (a-iv) corrected shipped (ln2)/(3k) -> (2ln2)/(3k) (partial fractions on (1-2u)(1+u) with u=kv/g); (b-i) equal-ratios lemma proved; (b-ii) cosine-sum identity proved via cos(x+y)=cosS cosz+sinS sinz summed cyclically giving T(cos^2+sin^2)=T
- `nsb2021trial16` — fixed: (a) identity integral 1/2 verified via f(x)+f(1-x) denominator splitting (2+x-x^2=(1+x)(2-x)); (b) ln2 verified via u=1/x symmetry doubling; (c-i) vector equations verified; (c-ii) acute-angle tan formula via det/dot verified; (d-i) derivative cubic q(x) derived explicit form n(1+x^2)+x(x-a)+b(x-a)(1+x²); (d-ii) PRINTED INCONSISTENCY documented: (i) with a=2,n=7,b=4 gives cubic 4x^3+2x-1 integral (x-2)^7 e^{4x}sqrt(1+x^2), shipped quartic numerator 4x^4+x^3-2 cannot arise from (i) (q always cubic)
#### 2022

- `ascham202201` — fixed (batch b19, Ascham2022): verified/completed vs printed paper; where official guide key indefensible, independently derived key used and disagreement logged
- `ascham202202` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202203` — fixed (batch b20, Ascham2021): verified/completed vs printed paper and official solutions
- `ascham202204` — fixed (batch b19, Ascham2022): Q4 guide key D indefensible as printed; independently solved key C used and disagreement logged
- `ascham202205` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202207` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202208` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202209` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202210` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202211` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202212` — fixed (batch b19, Ascham2022): restructured to printed sin^-1 statement plus loci; duplicate a-v part removed (survivor kept)
- `ascham202213` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202214` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202215` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `ascham202216` — fixed (batch b19, Ascham2022): verified/completed vs printed paper and official solutions
- `barker202201` — fixed (batch b28, Barker2022): key corrected to C
- `barker202202` — fixed (batch b28, Barker2022): key corrected to A
- `barker202203` — fixed (batch b28, Barker2022): key corrected to B
- `barker202204` — fixed (batch b28, Barker2022): key corrected to C
- `barker202205` — fixed (batch b28, Barker2022): key corrected to D
- `barker202206` — fixed (batch b28, Barker2022): key corrected to A
- `barker202207` — fixed (batch b28, Barker2022): key corrected to D (sqrt294)
- `barker202211` — fixed (batch b28, Barker2022): (c) angle 27deg; (d-iii) Arg approx 51-76deg; (e) p=8 derived/completed
- `barker202212` — fixed (batch b28, Barker2022): (a) 3sqrt5, projection 2u; (c-i) scale factor 4; (d) times pi/48,5pi/48 derived
- `barker202213` — fixed (batch b28, Barker2022): beta w=1-i sqrt2; gamma m=8,q=2500 derived
- `barker202214` — fixed (batch b28, Barker2022): velocity models restored from printed paper
- `barker202215` — fixed (batch b28, Barker2022): (b-iii) int cos^5 multiple-angle form completed
- `barker202216` — fixed (batch b28, Barker2022): (a-ii) ratio 9:1; (b) reflection (55/7,40/7,32/7); diagram cropped barker2022-q16-diagram.png, orphan asset cleared
- `bh2022_11` — fixed: (d-ii) integral corrected shipped 3ln|x-1|+(3/2)ln(x^2+4)-tan^-1(x/2)+C -> 3ln|x-1|+ln(x^2+4)-(1/2)tan^-1(x/2)+C (integrating (2x-1)/(x^2+4)); decomposition a=3,b=2, parts (a) 1/sqrt13 and w z-bar=1+5i, (b) z^21=-2^20 sqrt2+2^20 sqrt2 i, (c) x^4/4 lnx - x^4/16, (e) 1/6 via (t+3)^2 denominator all verified (paper p.5)
- `bh2022_13` — fixed: (a) Varignon proofs rewritten with position vectors (HE=(B-D)/2, GF=HE); (b) cube-root product 27 verified; (c-ii) arg range corrected shipped min -pi/3 -> pi/3 (tangents from O: pi/2 +- pi/6 on circle centre (0,2) r=1), max 2pi/3 verified; (d-iii) stem corrected shipped ln4 -> printed log_e(5/4) (paper p.8), estimate 0.2231 (4sf) from n=3 bounds 0.223136<ln(5/4)<0.223145 at x=1/4; frac garbles in (d-i/ii) repaired
- `bh2022_16` — fixed: (a) antiderivative corrected shipped 2sqrt(25x^2-4)/5-2cos^-1(2/(5x))+C -> cos^-1(2/(5x))+C via x=(2/5)sec theta (integrand reduces to d theta); (b) Cauchy-Schwarz >=27 verified; (c) Nesbitt proof completed via (a+b+c)sum 1/(b+c)-3 >= 3/2; (d) single stationary point x=c/2, max/min by sign of k(k-1), power-mean inequalities for a!=b verified
- `north-sydney-boys-202206` — fixed: key corrected C(tan^-1 diff)->B(a): f(x)+f(-x)=1 gives 2I=2a (handwritten sol p. solutions confirms B); printed options transcribed, garble cleaned
- `north-sydney-boys-202207` — fixed: stem centre corrected shipped (1,2,4) -> printed (2,1,4) (paper p.5); key corrected B->A: centre (5,7,-2) r=6 at distance 9=3+6 externally tangent; B/C/D distances 3,5,sqrt21 none tangent to r=3 sphere; printed options transcribed
- `north-sydney-boys-202209` — fixed: key corrected B(sqrt30)->C(sqrt70): initial accel -2 so particle moves left to x=-4 after 5m, (1/2)v^2=int_1^-4(2x-4)dx=35; printed options transcribed
- `north-sydney-boys-202211` — fixed: (a-i) other roots 1-2i,-3/2 (conjugate + sum 1/2), (a-ii) k=15 verified by substitution; (b-i) |AB|=sqrt11,|BC|=sqrt34 verified; (b-ii) cos sign corrected shipped +2/sqrt374 -> -2/sqrt374 (BA.BC=-2); (b-iii) area sqrt370/2 verified (cross (-15,12,1)); (c) region disc (3,-1) r3 intersect y>=1 derived; (d) mod-3 squares proof completed; placeholder See-worked-solution answers/solutions replaced
- `north-sydney-boys-202212` — fixed: (a-i) x0=2,v0=2sqrt3; (a-ii) SHM x-3=2sin(2t-pi/6), xddot=-4(x-3); (a-iii) v^2=16-4(x-3)^2; (a-iv) xmax=5, vmax=4; (b) corrected shipped lambda=-8/3 -> -2, point (-3,2,4) (perpendicularity 12+6lambda=0); (c-i) vertices 2i,-sqrt3+-i,-2i,sqrt3-i via e^{ikpi/3}; (c-ii) area 192sqrt3 verified (fourth powers collapse to 3 distinct points 16,-8+-8sqrt3i, equilateral side 16sqrt3); leaf marks set to printed 2,1,2,2,3,2,3
- `north-sydney-boys-202213` — fixed: (a) partial fractions A=1/4,B=-1/4,C=0,D=-1/2 cleaned garble, integral (1/4)ln|(x-1)/(x+1)|-(1/2)tan^-1 x; (b) -x^2cosx+2xsinx+2cosx verified; (c) (1/4)ln3 verified via u=tan(x/2) -> int du/(4-u^2); (d) corrected shipped pi/6+sqrt3/8 -> pi/12+sqrt3/8 (antiderivative (x/2)sqrt(1-x^2)+(1/2)arcsin x at 1/2); (e) stem corrected shipped a=1/(3-sqrt6),b=1/(3+sqrt6) log answer -> printed a=3^{-1/6}, b=3^{1/6}, u=1/x (paper p.9): I=J by reciprocal sub, 2I=int x^2/(1+x^6)=pi/6 via u=x^3, value pi/36
- `north-sydney-boys-202215` — fixed: (a-i) |b|^2+a.c=0 proved (a.b=c.b=0 from OB perp AC, right angle at B expands); (a-ii) angle BFE=pi/2 proved via f=a/2, d=a+c-b, FE=c-b/2 dot FB=-(|b|^2+a.c)/2=0; (b-i) expansion 3x^3-18x^2+36x-18; (b-ii) recurrence via derivative of x^{n-1}sqrt(a^2-x^2) boundary vanishes n>=2; (b-iii) subst t=x-2 gives 3I_3(a=2)+6*(pi/2)=3I_3+3pi shown; (b-iv) corrected shipped 6pi -> 16+3pi (I_1=2, I_3=16/3); leaf marks set to printed 2,3,1,3,4,2; diagram asset retained
#### 2023

- `abbotsleigh202301` — fixed (batch b7): key D verified by counterexamples (z=i refutes both statement 1 and statement 2)
- `abbotsleigh202307` — fixed (batch b7): key B verified: not-A => not-B is contrapositive of B=>A, same Venn panel (B inside A)
- `abbotsleigh202311` — fixed (batch b7): part (a) answer/solution completed to printed form
- `abbotsleigh202314` — fixed (batch b7): I_n=int_0^{sqrt3}(3-x^2)^n reduction completed; set loci A={z:z conj=4}, B={z:|z|=|z-2cis(pi/4)|} with intercepts, region shading Re+Im>=sqrt2 intersect disc completed
- `abbotsleigh202315` — fixed (batch b7): shaded area (1/12)(p-q)^4 shown; rectangle AMNB through local max C area ratio 16/9 to region G shown
- `ascham202304` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202307` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202308` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202309` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202310` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202311` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202312` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202313` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202314` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202315` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `ascham202316` — fixed (batch b21, Ascham2023): verified/completed vs printed paper and official solutions
- `barker202303` — fixed (batch b29, Barker2023): key corrected to B
- `barker202304` — fixed (batch b29, Barker2023): 3-D perpendicular pair key corrected to A
- `barker202309` — fixed (batch b29, Barker2023): upper limit 5pi/4 key corrected to C with cropped diagrams
- `barker202311` — fixed (batch b29, Barker2023): (a) z/w, w^2=2+2sqrt3 i; (b) partial fractions A=2,C=3; (c) bounds 5/6<x<3/2 and cosA=1/8 with triangle crop; (d) curve 1/(1+sinx) giving a=pi/2 with graph crop
- `barker202312` — fixed (batch b29, Barker2023): (b) roots +-i sqrt2; (c-ii) (z3)^2=(z1 i)^2+(z2 i)^2; (d) graph crop stationary (4,25)
- `barker202313` — fixed (batch b29, Barker2023): (a) modulus bars restored; (b) D=(5,4,5) giving B=(3,6,5)/(-1,-2,-3) area 4sqrt17; (c) d=5(ln2+pi/2)
- `barker202314` — fixed (batch b29, Barker2023): (a) k=4; (b) e^{x^2} recurrence a=e/2; (d) fell 1 brick derived
- `barker202315` — fixed (batch b29, Barker2023): (a) |Arg(z+i^3)|=3pi/4 two rays described; (c-iii) h(b+c)^2/(4bc) derived
- `barker202316` — fixed (batch b29, Barker2023): (a) int dx/(1+x^2)^n recurrence 1/2^n, I_3=(8+3pi)/32; (b) sets {1,5,5,5},{1,7,8,8} derived
- `bh2023q11` — fixed: (c-i) corrected shipped a=1,b=4,c=1 -> a=3,b=2,c=0 (x=2 cover-up gives a=3); (c-ii) stem corrected shipped indefinite integral -> printed definite int_3^4 = ln(52/3) verified (3ln2+ln13-ln6); (d) stem corrected shipped z1=2cis(pi/3) -> printed z1=cos(pi/3)+i sin(pi/3) (modulus 1, paper p.5), (d-i) corrected shipped sqrt3 e^{3pi i/4} -> sqrt2 e^{7pi i/12}, (d-ii) corrected shipped n=2 -> n=6 (7n=6+12k); (e-ii) contrapositive proof completed term-by-term for x<0; (a),(b) verified
- `bh2023q12` — fixed: (a) 4-2sqrt3 verified via 2/(1+t)^2 substitution; (b-ii) area corrected shipped pi/12+sqrt3/8 (and inconsistent sol) -> pi/6+sqrt3/4 (triangle sqrt3/2 plus segment sector pi/6 minus sqrt3/4, ray meets circle at sqrt3 cis(pi/6)); (c) section formula, (d) De Moivre sum, (e) parallelogram via equal diagonal midpoints verified
- `bh2023q13` — fixed: (a) exp integral verified; (b) SHM from v^2=16-4(x-1)^2: amplitude 2, centre 1, period pi, time pi/6 to x=2 with v=-2sqrt3 verified; (c) stem restored to printed BDE/EC wording (paper p.7), rectangle diagram cropped and attached replacing stale figure; A corrected shipped (1,5,8) -> (19,-5,12): B=D+s(D-E) on line DE, right angle at C gives 104-26s=0 so s=4, B=(17,1,20), A=B+D-C (rectangle dot checks pass)
- `bh2023q15` — fixed: (a) falling-particle chain verified including logarithmic height relation (antiderivative -v/k-(g/k^2)ln(g-kv)); (a-vi) proof replaced (shipped hint wrong route): kT=-ln(1-u)=u+k^2H/g so T=V0/g+kH/g<1/k+kH/g since V0<g/k; (b-i) bearing 027deg and (b-ii) 42deg verified; (b-iii) shortest distance corrected shipped sqrt(3/2) -> sqrt5 (projection t=2 gives D=(3,9/2,4), DB=(-2,0,1))
- `bh2023q16` — fixed: (a) gamma-integral reduction J_n=nJ_{n-1}, J_n=n! derivations completed; (b-ii) statement corrected shipped false p<=(p/q+q)/2 (counterexample p=100,q=1) -> printed sqrt(p)<=(p/sqrt(q)+sqrt(q))/2 via AM-GM on (p/sqrt(q),sqrt(q)) (paper p.10); (c-i) identity corrected shipped 1/b_r weights -> printed 1/sqrt(b_r) weights, induction step regrouped explicitly; (c-ii) corrected shipped sum a_r/b_r<=sum sqrt(b_r) -> printed sum a_r/sqrt(b_r)<=sum sqrt(b_r) (nonnegative Abel coefficients, A_r<=B_r); (c-iii) completed via sqrt(a_r)<=(a_r/sqrt(b_r)+sqrt(b_r))/2 summed with (ii)
- `bh2023q6` — fixed: key corrected B(42deg)->C(45deg): cos=7/(3 sqrt11) (shipped used |PR|=sqrt14 for PR=(1,-1,3); correct |PR|=sqrt11) giving 45.3deg; printed options transcribed (paper p.3)
- `bh2023q7` — fixed: key corrected D(1+2w,1+2w^2)->C(-1,1-2w,1-2w^2): (x-1)^3=-8 gives x-1=-2,-2w,-2w^2; printed options transcribed (paper p.3)
- `nsb2023q11` — fixed: (i) corrected shipped e^{ipi/2} -> -i=e^{3ipi/2} (ratio i, i^79); (ii) corrected shipped e^{5ipi/3} -> 4e^{2ipi/3} (modulus 2^10/2^8, arg 14pi/3); (b) corrected shipped -ln2+pi/2 -> -(1/2)ln2-pi/4 (partial fractions 1/(x-2)-(x+2)/(x^2+4), F(0)=0, F(-2)=(1/2)ln2+pi/4, numeric verified); (c) corrected shipped +-3+2i -> +-2+3i (3(x^2+y^2)=39, y=3); (d) circle x^2+y^2-6x-8y=0 excl (6,0) verified via Thales, graph described; empty answers filled
- `nsb2023q12` — fixed: (a-i/ii/iii) inequalities proved (pairwise sum; apply to ab,bc,ca giving abc(a+b+c)); (b) F3 j-sign corrected shipped +4j -> -7i+2j+4k (resultant zero); (c-i) sketch/forces + equation xddot=-10-v^2/10 from 5xddot=-50-v^2/2; (c-ii) corrected shipped 1.2s -> tan^-1(6/5)s approx 0.877 (integral dv/(10+v^2/10)); (c-iii) v^2=244e^{-x/5}-100 via w=v^2 ODE verified; (c-iv) 5ln(61/25) verified
- `nsb2023q13` — fixed: (a) 4(n+1) iff proved; (b-i) stem corrected shipped (8-x)/x -> printed sqrt((8-x)/x) (paper p.9), identity (8-x)/sqrt(8x-x^2) shown; (b-ii) stem corrected shipped ((8-x)/x)^2 divergent -> printed integral of sqrt((8-x)/x) 0..2 = 2sqrt3+4pi/3 (split: derivative of sqrt(8x-x^2), then 4 arcsin term); (c-i) PRINTED CLAIM FALSE documented: sum omitting alpha^3 equals -alpha^3 !=0; (c-ii) a=1,b=-2,c=-1 verified (roots 2cos(2kpi/7), cubic x^3+x^2-2x-1); (d) counterexample sqrt2,-sqrt2; (e) contrapositive proof
- `nsb2023q14` — fixed: (a) (1/2)(logx)^2 verified; (b) sqrt15 tangent length verified (|OP|=4); (c-i) recurrence by parts twice verified; (c-ii) corrected shipped pi^3-6pi -> pi^4/16-3pi^2+24 approx 0.48 (iterated parts definite); (d) diagram cropped from paper and stem restored (OP extended to C, AO||CB), (i) m/n=1/2 bisector theorem verified, (ii) corrected shipped (2,1,-3) off-line -> (2,8/3,-2/3) via (2A+B)/3; (e-i) identity proved via conjugate ((1+s)^2-c^2=2s(1+s)); (e-ii) smallest positive theta=pi/5 from w^5=-i, 5theta=pi mod 2pi
- `nsb2023q15` — fixed: (a-i) T=1.87e4 N verified m(g+a); (a-ii) s=1.35m v=1.80 verified; (b-i) speed 6 verified; (b-ii) corrected shipped 4m -> 8m (z=4t at t=2); (b-iii) perpendicular dot 0 verified; (b-iv) t=7,s=4 so Jordan 3s later verified; (c-i) geometric sum 2/(2-e^{itheta}) shown; (c-ii) C=(4-2costheta)/(5-4costheta) by rationalising verified
- `nsb2023q16` — fixed: (a-i) u=a-x proof; (a-ii) pi/8 ln2 verified via tan(pi/4-x) transform pair; (b) corrected shipped 0 -> 16(sqrt2+1): sum APk=8AO, apothem 2/tan(pi/8)=2(sqrt2+1), diagram asset retained; (c-i) sine sketch intercepts/maxima described; (c-ii) derivative via n=2pi/T shown; (c-iii) stem denominator corrected spurious A -> printed VT/(2piD), proof via theta1=arcsin(D/A), cot relation VT/(2piD)
- `nsb2023q2` — fixed: key corrected B(p-iq)->D(-p+iq): conjugating equation equals original at -zbar (even powers same, odd sign flip), so -p+iq must be root; printed options transcribed (paper p.2)
- `nsb2023q3` — fixed: stem corrected shipped u=(0,0,t) -> printed u=(0.6,0,t) (paper p.2); key corrected C->D both: t=-1 gives u=v/5 parallel, t=-0.8 gives |u|=sqrt(0.36+0.64)=1 unit. Auditor neither-verdict used garbled shipped stem
- `nsb2023q9` — fixed: options restored to printed 1+-sqrt5 i / 1+-sqrt3 i forms (shipped surds lost); key B verified: (x+1)^2(x^2-2x+4) factorisation, double root -1, other zeros 1+-i sqrt3
#### 2024

- `abbotsleigh202401` — fixed (batch b8): key B verified as converse (option C is contrapositive)
- `abbotsleigh202402` — fixed (batch b8): stem restored (magnitude of sin theta i+cot theta j+cos theta k); key B cosec theta verified
- `abbotsleigh202404` — fixed (batch b8): stem restored int (2x+1)/sqrt(9-x^2); key C sin^-1(x/3)-2sqrt(9-x^2)+C verified
- `abbotsleigh202405` — fixed (batch b8): stem restored |z-sqrt3+i|=1 min arg; key C via centre arg -pi/6 tangents +-30deg giving range [-pi/3,0]
- `abbotsleigh202406` — fixed (batch b8): stem restored rectangle OACB; key D: OA.OB=0 gives b=2, OC=(1,3,5)
- `abbotsleigh202411` — fixed (batch b8): part (f) answer/solution completed
- `abbotsleigh202412` — fixed (batch b8): definite trig integral int_0^{pi/4}((cot+1)/cosec - sec/(tan+cot)) completed; inclined roof/ground rectangle vector subparts completed
- `abbotsleigh202413` — fixed (batch b8): int ln(x+sqrt(x^2-4)) completed; series u_{r+1}=u_r+1/2^r induction u_n=3-(1/2)^{n-1}... completed; parts (d),(e) completed
- `abbotsleigh202415` — fixed (batch b8): recurrence I_n=(sqrt2)^{n-2}/(n-1)+((n-2)/(n-1))I_{n-2} shown and applied; part (c) subparts completed
- `abbotsleigh202416` — fixed (batch b8): falling object with kv resistance stem restored; subparts (b-iii),(b-iv) completed
- `ascham202401` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202404` — fixed (batch b22, Ascham2024): Q4 official guide value 4omega wrong; independently derived 2omega used and disagreement logged
- `ascham202407` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202408` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202410` — fixed (batch b22, Ascham2024): printed defect documented in solution (all options satisfy ODE, no initial conditions, so no unique option as printed); official key A retained verbatim; no action_required tag (schema lacks it)
- `ascham202411` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202412` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202413` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202414` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202415` — fixed (batch b22, Ascham2024): verified/completed vs printed paper and official solutions
- `ascham202416` — fixed (batch b22, Ascham2024): Q16c official exponent slip corrected to independently derived value; disagreement logged
- `barker2024-q10` — fixed (batch b30, Barker2024): printed J/K/L options restored, key C verified
- `barker2024-q11` — fixed (batch b30, Barker2024): nested-dict top body repaired; (b) r=sqrt2,theta=-3pi/4; (e) x=3cos^2 t centre 3/2
- `barker2024-q12` — fixed (batch b30, Barker2024): nested-dict top body repaired; (a) printed cubic roots +-2sqrt2 i; (c) lambda=mu=15/8,nu=5/8; (d) pulley crop attached
- `barker2024-q13` — fixed (batch b30, Barker2024): nested-dict top body repaired; (a) (1+x)^2 recurrence I_3=3ln2-2; (b) distance sqrt2; (c) quadratic resistance kv^2
- `barker2024-q14` — fixed (batch b30, Barker2024): nested-dict top body repaired; (b) printed AM-GM chain plus added part (vi) (sqrt n)^n<=n!<=((n+1)/2)^n with parent marks 15->18 (printed parts sum 18 despite header); (c) integral 32/5
- `barker2024-q15` — fixed (batch b30, Barker2024): nested-dict top body repaired; (a) (x+1)(x^2-x+1) integral 2pi/(3sqrt3)
- `barker2024-q16` — fixed (batch b30, Barker2024): nested-dict top body repaired; (b-ii) contact (-5/3,13/3,-10/3); (c-iv) sine-sum identity restored
- `barker2024-q4` — fixed (batch b30, Barker2024): graph crop attached, key C verified/corrected vs guide
- `barker2024-q6` — fixed (batch b30, Barker2024): key corrected to C
- `barker2024-q8` — fixed (batch b30, Barker2024): key D retained with corrected arg solution (independently re-derived)
- `baulkhamhills202405` — fixed: S1 missing diagrams repaired - four Argand root diagrams cropped (paper p.3) attached with text options, stem restored to printed quintic z^5+z^2-z+c=0, c real; key B verified (official solution: conjugate pairs eliminate A/D, odd degree needs real root eliminating C)
- `baulkhamhills202406` — fixed: S1 missing diagram repaired - forces diagram cropped (paper p.4: F1 NW, F2 E, F3 SE; angles 150/60/150) attached, printed options transcribed; key B verified by Lami (F1:F2:F3 = sin60:sin150:sin150 = sqrt3:1:1)
- `baulkhamhills202407` — fixed: S1 missing diagrams repaired - four locus diagrams cropped (paper p.4) attached with text options; key C verified (Re omega=0 gives circle centre (-1/2,-1/2) r=sqrt2/2, excluding z=-1 (omega=0) and z=-i (undefined), shown as open circles)
- `baulkhamhills202408` — fixed: stem corrected shipped AB=BC (vector equality) -> printed AB.BC=0 (paper p.5), printed options transcribed; key D verified (AC.BC=|BC|^2 so proj_BC(AC)=BC); no defect in printed item
- `baulkhamhills202410` — fixed: stem corrected shipped x=sin(nt)+sin(2t) -> printed x=2cos(nt)-sin[(2n-1)t], n!=1, options transcribed (paper p.5); key C (n=1/4) verified unique non-SHM: n=1/3 single frequency, n=1/2 sine vanishes, n=0 gives x=2+sin t (SHM about 2)
- `baulkhamhills202411` — fixed: empty answers filled; (c-ii) corrected shipped -128sqrt2+128sqrt2 i -> 256sqrt2-256sqrt2 i (2^9 cis(-9pi/4)=512 cis(-pi/4)); (d) stem restored to printed x-double-dot=-4(x-5) released from rest at x=2 (paper p.7), (d-i) corrected shipped x=2cos3t -> x=5-3cos(2t) (centre 5, amplitude 3, omega 2), greatest speed 6 m/s and period pi s verified; (a),(b) verified
- `baulkhamhills202414` — fixed: wedge diagram cropped (paper p.10) attached to (a); (a) condition tan alpha>m/M verified via a=g(M sin alpha-m cos alpha)/(M+m); (b-ii) equality triple corrected shipped (0,1,3) -> (0,1/2,3/2) (equality in AM-GM: 2^{2y}=2 gives y=1/2), product bound 2^{5+x+y+z} verified; (c-i) sphere impossibility via strict monotonicity of a^6+a^4+a^2 verified, (c-ii) angle bounds completed (dot=3>0 acute; positivity since collinearity would force a=b)
- `nsb2024q11` — fixed: (a) true/false verified; (b) answer corrected shipped -2i,1-sqrt2,-1-sqrt2 -> roots -sqrt2+-sqrt5 plus +-2i via (z^2+4)(z^2+2sqrt2z-3) division, meta hedge removed; (c) corrected shipped garbled -> e^{arctanx}+(1/4)[ln(1+x^2)]^2+arctanx (u=arctanx and u=ln(1+x^2) splits); (d-i) velocity form verified via cos expansions in tanx; (d-ii) maximised x=pi/6 (stationary pi/6,5pi/6, values 2+3sqrt3/2 vs endpoints 2, garble cleaned); (e) exact solutions sqrt(2pi) and (sqrt(1+8pi)-1)/2 via sin factorisation cos(a^2+a/2)=cos(a/2) on [2,3]
- `nsb2024q12` — fixed: (a-i alpha) principal arg cleaned to theta+pi only (theta-pi coterminal non-principal removed); (a-i beta) corrected shipped pi-theta -> -pi-theta principal (reflection in imaginary axis, QIII); (a-ii) corrected shipped 0<a<=3 -> 0<a<3/4 or 2<=a<3: z1z2=(9-2a)+(4a-3)i, sign split at Im=0, quadratic (a-2)(a-3)<=0 on positive side; (b) mod11 proof expanded via 1001=91*11, 99=9*11 giving N=(b+d)-(a+c) mod11; (c-i/ii) derivatives verified; (c-iii) corrected shipped garbled pi/32-1/8 -> 13/15-pi/4 via cot^6=cot^4csc^2-cot^4 and u=cotx integral int_0^1 u^6/(1+u^2)
- `nsb2024q13` — fixed: (a-i) stem corrected spurious 3 -> printed 1/((k-1)k(k+1))>1/k^3, reciprocal proof; (a-ii) corrected shipped garbled -> telescoping (1/2)[1/((k-1)k)-1/(k(k+1))] sum <1/12; (b-i) stem restored, proof via q=p/(p-1) sum=(p^2-p+1)/((p+1)(2p-1)), differences (p-2)^2>=0 and 3(p-1)>0; (b-ii) corrected shipped simplifies-to-1 -> sum=1+(p-2)^2/(p-1)>=1 via 1/(x(x-1)) split; (c) container acceleration corrected shipped 0.01x+64/x^3 -> printed 0.01(x+64/x^3); (c-i) v^2 claim verified integrating with C=0 from x=-4,v^2=3/25; (c-ii) sign via x<0 moving left explained; (c-iii) 26s from u=x^2 integral 5ln((2500+sqrt(2500^2-64))/(16+sqrt192)) approx 25.6
- `nsb2024q15` — fixed: (a-i) corrected shipped duplicated (5,0,-2)x2 -> A(4,1,0) lam2, B(5,0,-2) lam3, C(0,5,8) lam-2; (a-ii) projection computed (-41/30)AB=(-41/30,41/6,41/15) dot -41 |AB|^2=30; (a-iii) corrected shipped garbled formula -> 2sqrt93 approx19.3 (cross (8,-32,20) mag 4sqrt93); (b-i) Wallis recurrence proof completed (n-1)(I_{n-2}-I_n)); (b-ii) printed products restored (shipped garbled); (b-iii) pointwise sin^k>sin^{k+1} verified; (b-iv) printed Wallis chain shown via I_{2n-1}>I_{2n} giving pi/2<P(2n+1)/(2n) and I_{2n}>I_{2n+1} giving P<pi/2 with P=prod (2k)^2/((2k-1)(2k+1))
- `nsb2024q16` — fixed: (a-i) formatting corrected (1/2)e^{ipi/3}; (a-ii) z^2,z^3 De Moivre cleaned; (a-iii) triangle sqrt3/8 verified, quadrilateral corrected shipped 3sqrt3/16 -> 21sqrt3/128 (fan areas sqrt3/8+sqrt3/32+sqrt3/128, closing cross 0); (a-iv) corrected shipped a=r/2,b=r -> a=r/(4-r^2), b=r^2/4 for printed z=(1/2)re^{ipi/n} (geometric fan sum rho=r/2); (b-i) unit-vector bisector verified; (b-ii) printed D,E,F,G definitions restored (shipped 'as defined in paper' absent): with common ratio rho, GF=(xb+rho y c)/(1+rho) and BE:CD=rho gives x|b|=rho y|c| so GF parallel b/|b|+c/|c|
- `nsb2024q2` — fixed: key corrected A->B: parts gives x^ne^ax/a-(n/a)I_{n-1}; stem a!=0 noted, printed options transcribed
#### 2025

- `abbotsleigh202512` — fixed (batch b9): sqrt(z^3)=2sqrt2 i shown; omega-expression remainder simplification (1+omega)^2+(1+omega^2)^2 completed
- `abbotsleigh202513` — fixed (batch b9): z^n-1/z^n=2i sin ntheta shown; sin^5 theta = a sin5theta+b sin3theta+c sin theta constants found; 16 int_0^{pi/2} sin^5 = 16*(8/15) evaluated
- `abbotsleigh202514` — fixed (batch b9): parts (d),(e) answers/solutions completed to printed forms
- `abbotsleigh202515` — fixed (batch b9): S_n=sum tan^-1(1/(2p^2)) induction tan(S_n)=n/(n+1) completed
- `abbotsleigh202516` — fixed (batch b10): verified/applied with batch patch, audit clean
- `abbotsleigh20253` — fixed (batch b9): stem restored z=(sqrt3+i)/(1+i); key D: |z|=sqrt2, arg=-pi/12, z^5=4sqrt2 e^{19pi i/12}
- `abbotsleigh20255` — fixed (batch b9): key A verified: equal arguments give two outward rays on line through -1 and i excluding segment endpoints
- `abbotsleigh20258` — fixed (batch b9): key C verified: projection x=t^2>=0, z=x^3 steep cubic panel
- `ascham202507` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202511` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202512` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202513` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202514` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202515` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `ascham202516` — fixed (batch b23, Ascham2025): verified/completed vs printed paper and official solutions
- `bh202501` — fixed: key corrected C(inverse)->B(contrapositive) with printed options transcribed (paper p.2); placeholder solution replaced with swap-and-negate reasoning
- `bh202502` — fixed: key corrected C(-1/k integral dv/(v+v^2))->D(-1/k integral dv/(1+v)): a=v dv/dx=-k(v+v^2) gives dx/dv=-1/[k(1+v)]; stem completed to printed form, options transcribed (paper p.2)
- `bh202503` — fixed: key corrected A(-11pi/12)->C(11pi/12): numerator arg -5pi/6 minus denominator pi/4 = -13pi/12, principal value 11pi/12; fracrac garble in stem cleaned, options transcribed (paper p.3)
- `bh202504` — fixed: key corrected D(p^2 i)->C(-p^2 i): i^{2n+3}=(i^n)^2 i^3 = -p^2 i; options transcribed (paper p.3)
- `bh202506` — fixed: stem vector b corrected shipped i-4j+3k -> printed i-4j+sqrt3 k (paper p.4); key C verified exactly: a.b=-16, |a|=|b|=sqrt20, cos theta=-4/5, cos2theta=32/25-1=7/25; options transcribed. Note: earlier audit value 0.147 used the misread 3k component
- `bh202507` — fixed: key corrected D->C: u=tan x substitution gives 1/((u-1)(u-2)) = 1/(u-2)-1/(u-1) (option C form); printed defect documented in solution - lower limit u=1 is a pole so the definite integral diverges and no finite value exists (paper p.4)
- `bh202509` — fixed: key corrected C(F/mg)->D(mg/F): T sin alpha=mg, T cos alpha=F (alpha to horizontal); string diagram cropped (paper p.5) attached, options transcribed
- `bh202511` — fixed: (a-ii) verified 0 with corrected intermediate (z^10=-512-512sqrt3 i; shipped equation-sol had -256 typo); (b) 112.65deg verified; (c) Argand diagram cropped (paper p.7) attached, (c-i) w=z cis(pi/3) verified against printed diagram (Q anticlockwise from P, +pi/3 as printed), (c-ii) proof verified; (d) antiderivative corrected shipped (1/sqrt2)ln|(x+1+sqrt2)/(x+1-sqrt2)| -> (1/(2sqrt2))ln|(x-1+sqrt2)/(x-1-sqrt2)| (centre x-1 from completing square 2-(x-1)^2, factor 1/2); (e) vmax=8 verified
- `bh202513` — fixed: (a) truncated stem restored to printed form (P = intersection of AM and BN, paper p.9), P=(4,-4,0) verified via s=4/5,t=3/5; (b) divisibility by factorisation verified; (c-i) 50 ln11 verified; (c-ii) return speed corrected shipped -9.53 -> -30.15 m/s (1-0.001v^2=1/11 gives v^2=10000/11); (d) roots corrected shipped 1+-2i -> 1+-4i (quotient z^2-2z+17, constant check 13*17=221)
- `bh202514` — fixed: (a) z^5=conj(z) solution set verified (0 plus sixth roots of unity); (b-i) csc reduction verified; (b-ii) integral corrected shipped 4sqrt3/3 -> 4sqrt3 (antiderivative -cot csc^2/3-2cot/3 evaluated pi/6..5pi/6 gives 2sqrt3-(-2sqrt3)); (c-i) P=2mk(2e^{5k}-1)/(e^{5k}-1) verified, (c-ii) distance simplified to 5P/(mk)-2/k, (c-iii) terminal P/(mk) verified
- `bh202515` — fixed: (a) induction 3^n>n^3 step completed ((1+1/k)^3<3 for k>=4); (b-i) intersections corrected shipped (72/25,118/25),(18/5,21/5) -> (3,4,0),(-4,3,0) (50lambda^2-50lambda=0 gives lambda=0,1); (b-ii) distance 5/sqrt2 verified; (c) equilateral proof rewritten (a^2-ab+b^2=0 gives a/b=cis(+-pi/3), all sides equal; shipped modulus step was garbled); (d) antiderivative corrected shipped x lnx/(1+lnx) -> x/(1+lnx) (differentiation check)
#### 2026

- `bh2026_q11` — fixed: (a-i) stem/answer corrected shipped z+w/(a+1)+(a+1)i -> printed z+conj(w)=(a+1)+(a-1)i (paper p.6); (a-ii) Arg(zw)=pi/2 verified properly (zw=(a^2+1)i, shipped sol appealed to 'printed solution' circularly); (b) corrected shipped vector a -> printed |a|=2sqrt3; (e) roots corrected shipped (1+-sqrt5)/2 forms (sqrt(-15+8i) mis-evaluated) -> 1+2i, -2i (discriminant (1+4i)^2=-15+8i). Printed marks 1+2+2+2+2+1+2+3=15 reconcile with header (auditor miscount noted)
- `bh2026_q12` — fixed: (b) AM-GM proof rewritten ((a-b)+2ab/(a-b)>=2sqrt(2ab)>2sqrt2; shipped equality claim hand-waved); (c) corrected shipped dot equation -6+2ln^2a+lna=0 -> -6+ln^2a+lna=0 giving a=e^2,e^-3 (t^2+t-6=0); (d) (1/4)tan^-1 2 verified; (e-ii) distance corrected shipped 40cm -> 20cm (period 4s: 16cm + 4cm in first second); (a) factorisation verified
- `bh2026_q13` — fixed: (a) no-double-root proof rewritten (P=120*T5 truncated exponential, P-P' gives alpha^5=0 vs P(0)=120); (b) stem/recurrence/answer corrected shipped integrand (1+x)^{2n}/(1+x^2) -> printed dx/(1+x^2)^n with I_{n+1}=(1/2n)[1/2^n+(2n-1)I_n] (paper p.8), I_3 corrected shipped 3pi/8+16/15 -> 1/4+3pi/32 via I_1=pi/4, I_2=1/4+pi/8; (c) projectile with 5v resistance verified incl ratio (1+125sqrt3):1
- `bh2026_q14` — fixed: (a-ii) proof completed ((a+b)(b+c)(c+a)>=8abc by pairwise AM-GM); (b) quadratic-drag fall verified (v^2=(g/k)(1-e^{-2kx}), VT=sqrt(g/k), half-speed distance (1/2k)ln(4/3)); (c) bodies corrected shipped x^{-2n-1}/(1-x^{-2n}) identity and log antiderivative -> printed 1/[x sqrt(x^{2n}-1)] = x^{-n-1}/sqrt(1-x^{-2n}) (paper p.9), definite integral (1/n)[sin^-1(2^-n)-sin^-1(4^-n)], bound via sin^-1 t>t giving (1/n)(2^n-1)/4^n
- `bh2026_q15` — fixed: (a-ii) v0 corrected shipped 31/8 -> printed sqrt(31/8) (paper p.10): constant 31/8 gives turning points x^2=1/4,31/4 so motion stays in [-1/2,1/2] (shipped value escapes); (b) Argand diagram cropped (paper p.10) attached, (b-i) z=w cis(pi-2theta) proved from isosceles base angles, (b-ii) |z+w|=tan(theta)|z-w| deduced (2r sin theta vs 2r cos theta); (c) prism diagram cropped (paper p.11) attached replacing stale figure, XD perpendicular EF via u.v=m^2/2 cancellation, perimeter inequality via |BX|=sqrt(m^2/4+n^2)
- `bh2026_q16` — fixed: (a) integral corrected shipped sqrt2 -> 2(sqrt(sqrt2+1)-1) approx 1.108 via u=sqrt(secx-tanx) substitution (integrand reduces to -2/u^2); (b) diagram cropped (paper p.12) attached, z_C corrected shipped -35/3-12i (violates |AC|=2|AB|) -> (8sqrt3-41)-12i via 150-degree rotation/scaling of AB=(9sqrt3-8,9); (c) induction verified, z0=(1-i)^n verified, (c-iii) bound proved via exact sum 2^{3n/2} and n!<=n^n with 2sqrt2 n<3n+1


## 9. Round-2 follow-up (controller gate)

Scratch staged bundles reconciled to shipped 1555 tops before edits. Current shipped `.qb` backed up to `work/template-repair/mathematics-extension-2/backup-followup-prebuild.qb` (30393900 bytes; `backup-round2-prebuild.qb` untouched). All 17 bundles re-staged and rebuilt scoped: **17 .qbx -> 1 .qb | 1555 questions (6836 nested) | 488 assets | 0 unclassified** (30393725 bytes). Controller verification: `python work/template-repair/verify_slug.py mathematics-extension-2` -> `tops=1555 zip_assets=489 mcq=877`, **placeholder_hits=0**, `action_required_tagged=77` (pre-existing `tags[]` values only, excluded from hits by the checker; no body/solution meta-text remains under checker patterns). Bundle audits for edited years unchanged vs section 7 baseline (2015: 6 legacy James Ruse image problems; 2021: 0; 2024: 0; 2025: 0; 2026: 8 legacy).

### (1) Touched meta-text (case-insensitive scan, before: 21 hits -> after: 13 residual legacy, 0 touched)

Broader scan patterns: `action_required` (case-insensitive), `must be attached`, `[Figure`, `See the worked solution`, `not retained`, `preserved in packaged`, `Solve the printed`, `Printed subquestion` across body/answer/solution/hint/marking/notes and MCQ options of all 1555 staged tops. Before: 4 hits on touched questions (all BH2015 batch b36, below) + 4 legacy `action_required` blocks (item 2) + 13 legacy `See the worked solution.` answers (residual, below). After: only the 13 residual legacy answers remain; 0 hits on any of the 485 dispositioned questions.

- `bh2015q12-c-i` (2015 bundle) body: before `Sketch y=f(4-x). Figure: source sketch; action_required if a faithful graphic is needed.` -> after `Sketch y=f(4-x).` (meta trailer deleted; graph asset already on parent container `bh2015q12-c`).
- `bh2015q14-b-i` body: before `Show QAMR is cyclic. Figure: source geometry diagram; action_required if a faithful graphic is needed.` -> after `Show QAMR is cyclic.` (diagram asset already on parent `bh2015q14-b`).
- `bh2015q15-c-i` body: before `Using a force diagram, show Cynthia's terminal velocity is g/k m/s. Figure: force diagram may be reconstructed; action_required if source graphic is needed.` -> after `Using a force diagram, show Cynthia's terminal velocity is g/k m/s.` (force diagram is to be drawn by student; no content replaced).
- `bh2015q16-b-i` body: before `Show I_n=2n/(2n+3) I_{n-1}. Equation as printed in source; action_required if the upper limit is ambiguous.` -> after `Show I_n=2n/(2n+3) I_{n-1}.` (definition/limits are in parent container `bh2015q16-b`).

### (2) Legacy meta-text (meta block removed only, no other content change)

- `trial-q06` (2021 bundle) body block 2: before `[action_required: The source PDF contains a rhombus diagram; figure asset requires source-PDF review.]` -> block deleted. Remaining body (block 1) unchanged: rhombus stem text. The referenced diagram remains absent as before; only the meta note was removed.
- `trial-q12` leaf `q12-a-12` (2021) body block 3: before `[action_required: The source PDF contains a region sketch; recreate/attach the source figure if required.]` -> block deleted; stem + answer_area + solution unchanged.
- `trial-q12` leaf `q12-c-14` (2021) body block 3: before `[action_required: The source PDF contains an Argand diagram; recreate/attach the source figure if required.]` -> block deleted; stem + answer_area + solution unchanged.
- `ascham202409` (2024 bundle) body block 2: before `ACTION_REQUIRED: retain the printed tension diagram from the source PDF; diagram not to scale.` -> block deleted. Remaining body (block 1) unchanged: box/two-strings stem with angles theta/alpha. The printed tension diagram remains absent as before; only the meta note was removed.

**Residual legacy hits (documented, left untouched):** `north-sydney-boys-202214` leaves a-i/a-ii/a-iii/b-i/b-ii/b-iii and `north-sydney-boys-202216` leaves a-i/a-ii/b-i/b-ii/b-iii/b-iv/b-v (2022 bundle) have answer `See the worked solution.` with generic solution text. These tops are untouched legacy (A51 S3-level for 202214; not in the 485 dispositioned set and not named in follow-up item 2), the phrase is not a `verify_slug.py` placeholder pattern, and per the fix-only scope they were left as-is. They are the sole residual broader-scan hits (13).

### (3) Option-count anomalies

- `girraween-2026-w-sol-girraween2026q03` and `...q04` (2026 bundle): printed paper (`girraween-2026-w-sol.pdf` printed p.2 / PDF p.4) has **only options A-D** for both questions and **no correct option** (Q3 negation would be `forall x in Z\{0}, 1/x <= x`; Q4 contrapositive `sqrt rational => number rational` is absent). Data A-D match print; the 5th option E is a repair-added exact answer (pre-existing in the shipped bank, key E / checker key `4`). It is **retained** because the bundle audit requires exactly one correct option and removal would leave an unanswerable item; solutions were reworded to state the printed A-D evidence above and that E is repair-added, not printed. Checker therefore still reports `4: 2` in the MCQ key distribution for these two items.
- `q04-8` (2025 bundle, NSB2025 Q4): printed paper (`north-sydney-boys-2025-w-sol.pdf` printed p.3) has options A-D; data had only A-C. **Option D added verbatim** `$\int_1^{1+e^2}(\frac1u-\frac1{u-1})\,du$` (`is_correct=false`); key B unchanged (verified against print and substitution). Now 4 options.

### (4) Reconstructed-disposition spot-check (b1, b12, b24, b38 vs `fix_r2_b*.py` and rebuilt data)

- **b1 (Abbotsleigh 2010/2011, 5 ids): accurate.** Disposition wording matches script answers/working exactly (201001-d-ii partial fractions, 201002-a-ii $-2-6i$, 201005 hyperbola/chord/tangents, 201101 split integral, 201102 volume $2048/3$). No amendment needed.
- **b12 (Ascham2010, q01-2/q04-2/q05-2/q06-2/q07-2): generic boilerplate understated the script.** All five entries read `verified against printed paper/official solutions, answers and working completed where garbled`, while `fix_r2_b12.py` sets specific bodies/answers/solutions and crops 5 diagrams. Entries amended in `r2_dispositions.json` (and superseded here) with per-question specifics: q01-2 log integral + sine-product cases incl. $-1/2$ for $a=-b$; q04-2 life-ring $2240\pi^2$ + diagram, $6-2e$, $t=\pi$; q05-2 corrected trig families + cyclic/bisector proofs + diagram; q06-2 $S_u/S_a$ logs + diagrams + $\pi/(3\sqrt3)$, $\pi^2/(3\sqrt3)$; q07-2 cot identity + chord $ay=b(\cos+\sin)x-ab$ through $(0,-b)$ + diagram. Note some leaves in the script received bodies only (q01-2c/d, q04-2c-i, q05-2b-ii, q06-2a-i/iv/v, q07-2b-iii/iv) - amended texts say so.
- **b24 (Barker2014, 9 ids): two entries understated, one overstated.** q8/q9 dispositions said `printed integral restored` but `fix_r2_b24.py` sets full MCQ options/keys (q8 key D by $u=\pi/4-x$; q9 key A $4\pi/3-\sqrt3$). q11/q12/q15 generic `solution completed` replaced with script specifics (sqrt roots, $n=0$ only proof, partial fractions $A=1/8$ etc., cubic $x^3+26x^2+156x+216$, product $5$). q16 generic wording overstated scope: script touches **only** b-ii (inequality bounds) and d-ii (volume $\pi^3/4-\sqrt2\pi^2/2$); amended accordingly. q2/q5/q13 entries verified accurate (keys D/D, crops `barker2014-q02-graph.png`, `barker2014-q05-diagrams.png`, `barker2014-q13c-diagram.png` present in rebuilt bank).
- **b38 (BH2017, 12 ids): accurate except container answer_area phrasing.** Keys/values/crops in dispositions match `fix_r2_b38.py` and rebuilt data (q1 C, q3 D retained with defect note, q4 A/q5 D/q6 B/q7 C/q10 D with crops, q11 wz/ranges, q12 coefficient/cubic, q14 tan54/tetrahedron, q15 count 4896 + KT proof, q16 induction/identity/HT game). Amendments: q12b/q14c/q15b dispositions claimed `(answer_area restored on container)` - the script replaces container bodies with text+image and sets answer/solution slots via `touch()` without adding an `answer_area` block to those containers (leaf `setleaf` parts do carry `AA()`); audits pass either way. The three `r2_dispositions.json` entries (bhh2017q12/q14/q15) were patched to remove that claim.

`r2_dispositions.json` was updated in place for the amended b12/b24 entries and bh2015 follow-up notes (total remains 485 entries; no ids added/removed). This section supersedes section 8 wording for the items above.


## Classification restore (2026-12-14)

Final-pass regression (`test:template-classifications`): 14 ME2 nodes had
topic-level `node_codes` only in the repaired shipped bundle. Restored from
the HEAD shipped bundle; no question content changed.

- Backup: pre-fix shipped bundle copied to
  `work/template-repair/mathematics-extension-2/backup-pre-classification-fix.qb`
  (existing round backups untouched). Pre-patch copies of the 6 affected
  staged bundles are in `.../staged-pre-classification-fix/`.
- HEAD map: `git show HEAD:.../mathematics-extension-2.qb` course.json,
  recursive walk keyed by tuple path of (`question_id` or `part_label`),
  value (`node_codes`, `node_names`). HEAD: 1556 tops, 0 no-dot-point nodes.
- Working bundles: existing `work/template-repair/mathematics-extension-2/staged/`
  intact (17 `.qbx`, 1555 tops). Note: staged `node_codes` is empty for all
  6836 nodes (classification rides in `node_names`, resolved/inherited by
  the builder), so the patch set is the 14 shipped-effective failures
  (path present in HEAD with a `-D\d+$` code), not every empty-code node;
  a literal all-nodes patch would have overwritten 617 accepted
  classifications that differ from HEAD. Script:
  `classification_restore.py` in the same scratch dir.
- Patched (14, `node_codes`+`node_names` set from HEAD): `abbotsleigh201108`,
  `bh2013-q5`, `bh2013-q6`, `bh2013-q7`, `bh2018q16`, `nsb18q1`, `nsb18q2`,
  `ascham2019_14`, `q03-5`, `nsb2019q16`, `nsb2019q16/nsb2019q16-ii`,
  `nsb2019q16/nsb2019q16-vii`, `nsb2024q5`, `q07-8`.
  Affected bundles: 2011, 2013, 2018, 2019, 2024, 2025.
  Unmatched: none.
- Rebuild: all 17 year-prefixed bundles staged into the template dir, then
  from `frontend/`: `node scripts/build-template-bundles.mjs
  --course=mathematics-extension-2 --force` ->
  `17 .qbx -> 1 .qb | 1555 questions (6836 nested) | 488 assets |
  0 unclassified | 30395724 bytes`. `.qb` left uncommitted.
- Verification (all pass): tops unchanged at 1555;
  `verify_slug.py mathematics-extension-2` placeholder_hits=0;
  dot-point scan `NO-DOTPOINT: 0`; diff vs pre-fix backup shows
  classification changes on exactly the 14 patched nodes and no other
  content change.
