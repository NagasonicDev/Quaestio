# Chemistry (2017) template repair — 2026-12-13

Course: Chemistry (2017), shipped slug `chemistry-2017`
(`frontend/public/templates/hsc/chemistry-2017/chemistry-2017.qb`).
Assignment A04 (`work/template-audit/findings/A04.txt`): S1 82, S2 8, S3 85,
S4 14, clean 27 of 216 shipped questions; no images at all in the shipped bank.
Scope repaired: every S1/S2 id (90 distinct). All extended-response answers
(carrying S3 "See marking guidelines" boilerplate, which the controller gate
forbids) were also transcribed from the marking guides, and the 13 S3
partly-visual extended questions received their missing figures — see §6.
No commit/push.

## 1. Source inventory (`exams/chemistry/`, 12 PDFs, nothing else)

| Year | Paper | Pages | Marking guide | Pages |
|---|---|---|---|---|
| 2020 | 2020-hsc-chemistry.pdf | 40 | 2020-hsc-chemistry-mg.pdf | 22 |
| 2021 | 2021-hsc-chemistry.pdf | 36 | 2021-hsc-chemistry-mg.pdf | 20 |
| 2022 | 2022-hsc-chemistry.pdf | 40 | 2022-hsc-chemistry-mg.pdf | 22 |
| 2023 | 2023-hsc-chemistry.pdf | 44 | 2023-hsc-chemistry-mg.pdf | 22 |
| 2024 | 2024-hsc-chemistry.pdf | 44 | 2024-hsc-chemistry-mg.pdf | 19 |
| 2025 | 2025-hsc-chemistry.pdf | 44 | 2025-hsc-chemistry-mg.pdf | 20 |

No stimulus booklets or audio files exist in the source dir. Every year has a
paper + marking-guide pair. Printed structure: Section I Q1–20 MCQ (20 marks)
every year. Section II is 80 marks but spans **Q21–36 (2020–2022), Q21–37
(2023, 2025) and Q21–39 (2024)** — the shipped bank contains only Q21–36 each
year (see §3 and §6.3).

## 2. Working set and pipeline

- Skill source (mandatory): `skills/templates/chemistry-2017-question-import.skill`
  unzipped to `work/template-repair/chemistry-2017/skill/` and followed from
  that copy (SKILL.md/WORKFLOW.md contract; `audit_qbx.py` run against its
  `import-schema.json`). `question-schema` concepts loaded per the repair prompt.
- Shipped `.qb` verified before repair: **216 top-level questions** (36/year,
  2020–2025), 0 assets, 0 stimuli. `imports/chemistry/hsc/*.qbx` also totals
  216 but does **not** reconcile with the shipped bank (only 137/216 questions
  agree on type/marks/body/options/answer; the rest differ by dropped leading
  words/watermark fragments), and `imports/chemistry-2017/` is empty. Per the
  pipeline annex, the shipped `course.json` was therefore split into per-year
  `.qbx` bundles in scratch (`work/template-repair/chemistry-2017/staged/`),
  repaired there via python unzip/edit/rezip of `questions.json` (other members
  preserved; new PNGs added under `assets/`), staged (all six years) into
  `frontend/public/templates/hsc/chemistry-2017/`, and rebuilt with
  `node scripts/build-template-bundles.mjs --course=chemistry-2017 --force`
  from `frontend/`. Backup of the original `.qb`:
  `work/template-repair/chemistry-2017/backup/chemistry-2017.qb.orig`
  (sha256 prefix `015e1990215a593b`).
- Rebuild result: **216 questions (282 nested), 168 assets, 0 unclassified** —
  count equals before (no removals, no additions). Rebuilt-vs-backup diff:
  ids identical (216 = 216, stable), 191 tops changed, 25 unchanged (the
  already-clean MCQs listed in §8). Classifications, tags and question ids are
  preserved verbatim for every question.
- All work confined to `work/template-repair/chemistry-2017/`.

## 3. Per-year counts and marks reconciliation vs printed papers

| Year | Tops before→after | MCQ | Bank marks | Printed Q1–36 subtotal | Printed total |
|---|---|---|---|---|---|
| 2020 | 36→36 | 20 (20 marks) | 100 | 100 | 100 |
| 2021 | 36→36 | 20 (20 marks) | 100 | 100 | 100 |
| 2022 | 36→36 | 20 (20 marks) | 100 | 100 | 100 |
| 2023 | 36→36 | 20 (20 marks) | 95 | 95 | 100 (Q37 = 5 marks, absent from shipped bank) |
| 2024 | 36→36 | 20 (20 marks) | 86 | 86 | 100 (Q37 3 + Q38 7 + Q39 4 marks absent) |
| 2025 | 36→36 | 20 (20 marks) | 96 | 96 | 100 (Q37 = 4 marks, absent) |

Every shipped top-level `marks` value already matched the printed allocation
(checked against paper headers and MG mapping grids), and every multipart
parent equals the sum of its parts, so no marks values were changed. The
95/86/96 shipped sums are fully explained by the tail questions that were
never in the shipped bank (see §6.3); they are pre-existing omissions, not
repair errors. Printed Section II totals: 2023 Q21–37 = 80 marks; 2024
Q21–39 = 80 marks; 2025 Q21–37 = 80 marks.

## 4. Keys: marking guide vs independent solving (all 120 MCQs)

The MG Section I key was taken for every year, then every MCQ that was touched
(95 of 120) was independently solved from the printed paper. **Two cases
required overriding the MG letter** (§6.1/§6.2: chem202018 → B, chem202518 → B);
every other touched key agrees with the MG. The remaining 25 MCQs were already
clean in the shipped bank (correct text options and MG-matching keys) and were
left byte-identical.

Quantitative checks that settled keys include: 2020 Q14 pKw = 13.26 → pH 6.63
(B); 2020 Q20 Ksp from [Ag+] = 1.0×10−4 reading → 1.1×10−12 (C); 2021 Q12
cyclohexanone MM 98 with 4 ¹³C signals (A); 2021 Q14 absorbance 0.30 → 0.0021
mol L−1 × dilution chain → 0.15 g (D); 2021 Q20 s = [H+]²/Ka = 7.76, Ksp = s² =
60.2 (C); 2022 Q13 ICE table → 0.18/0.09 (A); 2022 Q15 equivalence at 10.0 mL →
0.283 mol L−1 (C); 2022 Q18 lactic acid 40 × 72 ≈ 2900 (D); 2023 Q7 H2
remaining 0.2 mol (A); 2023 Q14 46.8 mL (D); 2023 Q17 (Ksp/4)^⅓ → 0.233 g (A);
2023 Q20 [NO] = 8.69×10−5 from Keq = 2.47×10¹² (D); 2024 Q13 2057.8/48.9 = 42.1
→ propene (C); 2024 Q20 standard addition → 1.274×10−2 mol L−1 (D); 2025 Q8
70 + 20 = 90 → HF (D); 2025 Q20 absorbance 0.055 → [Ag+] 2.2×10−4 mol L−1
saturated → Ksp 5.3×10−12 (B).

The shipped 2023 and 2024 MCQ sections were not merely re-keyed: whole
stems/option sets had drifted between questions (e.g. chem202301 carried
printed Q11, chem202302 a Q20 fragment, chem202305 carried Q16 keyed D,
chem202402 carried Q18, chem202403 a Q7 variant, chem202502 carried Q21).
Each id was rebuilt against its printed question number; the disposition
table (§5) records this per id. Shifted-key S2s chem202102/103/205/406/408
are likewise rebuilt from print with MG keys.

## 5. Disposition table — every S1/S2 id (90)

Paper PDF p. = PDF page of the printed paper (renders named by PDF page).
"Fixed" = stem/options/figure/key restored from the printed paper and MG;
all keys independently solved. Extended S1s also received full MG
answers/criteria (§6).

### S1 placeholder options (38)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202009 | 6 | fixed | options were structure drawings; names transcribed + 4 crops; 4 asset(s), key A (MG-checked) |
| chem202019 | 10 | fixed | options were 4 rate graphs; crops + descriptive options; 4 asset(s), key D (MG-checked) |
| chem202108 | 5 | fixed | 4 asset(s), key D (MG-checked) |
| chem202109 | 6 | fixed | 5 asset(s), key D (MG-checked) |
| chem202110 | 7 | fixed | monomer options were drawings; names + crops; 5 asset(s), key B (MG-checked) |
| chem202112 | 8 | fixed | spectra + structure options; cyclohexanone key A; 5 asset(s), key A (MG-checked) |
| chem202120 | 12 | fixed | numeric options restored; Ksp = 60.2, key C; key C (MG-checked) |
| chem202204 | 3 | fixed | AAS lamp line diagrams cropped (5 bars); 5 asset(s), key C (MG-checked) |
| chem202208 | 5 | fixed | Keq expression options restored as text, key B; key B (MG-checked) |
| chem202209 | 6 | fixed | full structural formulae cropped; names in options; 4 asset(s), key A (MG-checked) |
| chem202210 | 7 | fixed | equation options restored as text, key C (MG); key C (MG-checked) |
| chem202211 | 7 | fixed | dehydration scheme + product structures cropped; 5 asset(s), key B (MG-checked) |
| chem202212 | 8 | fixed | C6H14 isomer structures cropped; 2,3-dimethylbutane key D; 4 asset(s), key D (MG-checked) |
| chem202218 | 11 | fixed | polymer + monomer panels cropped; lactic acid 40 units key D; 5 asset(s), key D (MG-checked) |
| chem202307 | 4 | fixed | shipped body fragment only; stem/options rebuilt, key A; key A (MG-checked) |
| chem202309 | 5 | fixed | titration curve cropped; options restored, key C; 1 asset(s), key C (MG-checked) |
| chem202311 | 6 | fixed | indicator chart transcribed as table; rows restored, key C; key C (MG-checked) |
| chem202312 | 7 | fixed | Haber options restored as text, key B; key B (MG-checked) |
| chem202313 | 7 | fixed | test table transcribed; compound options restored, key A; key A (MG-checked) |
| chem202315 | 8 | fixed | formula options restored as text, key B; key B (MG-checked) |
| chem202316 | 9 | fixed | pAg curve cropped; options restored, key B; 1 asset(s), key B (MG-checked) |
| chem202318 | 10 | fixed | rate graph cropped; table-row options restored, key A; 1 asset(s), key A (MG-checked) |
| chem202319 | 11 | fixed | mass spectrum cropped; fragmentation equations as text, key B; 1 asset(s), key B (MG-checked) |
| chem202320 | 11 | fixed | [NO] from Keq = 8.69 × 10−5, key D; key D (MG-checked) |
| chem202402 | 2 | fixed | shipped stem was printed Q18; rebuilt as printed Q2 (leaching), key B; key B (MG-checked) |
| chem202407 | 4 | fixed | options restored as text, key C; key C (MG-checked) |
| chem202411 | 6 | fixed | fraction options restored as text, key D; key D (MG-checked) |
| chem202415 | 9 | fixed | stem completed; ratio options restored, key A (1:1); key A (MG-checked) |
| chem202416 | 9 | fixed | buffer reaction options restored as text, key C; key C (MG-checked) |
| chem202418 | 11 | fixed | Q-graphs cropped (4); descriptive options, key B; 4 asset(s), key B (MG-checked) |
| chem202419 | 11 | fixed | structures cropped (4); two-doublet compound key A; 4 asset(s), key A (MG-checked) |
| chem202502 | 2 | fixed | shipped body was printed Q21; rebuilt as printed Q2 (butan-2-ol oxidation), key B; 1 asset(s), key B (MG-checked) |
| chem202503 | 3 | fixed | dibromopentane structures cropped; condensed-formula options, key A; 4 asset(s), key A (MG-checked) |
| chem202505 | 4 | fixed | concentration-graphs cropped (4); descriptive options, key C; 4 asset(s), key C (MG-checked) |
| chem202507 | 5 | fixed | complex colour table restored; technique options, key C; key C (MG-checked) |
| chem202512 | 7 | fixed | Keq fraction options restored as text, key B; key B (MG-checked) |
| chem202515 | 9 | fixed | only A–C shipped with answer D; full flowchart + 4 option rows, key D; 5 asset(s), key D (MG-checked) |
| chem202517 | 10 | fixed | structures cropped (4); 2-methylpropane key A; 4 asset(s), key A (MG-checked) |

### S1 stem visual/data absent (23)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202005 | 3 | fixed | 13C NMR crop added; options already text, key A confirmed; 1 asset(s), key A (MG-checked) |
| chem202006 | 4 | fixed | structure crop added; key D confirmed; 1 asset(s), key D (MG-checked) |
| chem202007 | 4 | fixed | isomer panel crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202008 | 5 | fixed | pH curve crop added; key D confirmed; 1 asset(s), key D (MG-checked) |
| chem202012 | 7 | fixed | polymer crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202016 | 9 | fixed | yield graph crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202017 | 9 | fixed | apparatus crop added; key D confirmed; 1 asset(s), key D (MG-checked) |
| chem202020 | 11 | fixed | solubility graph crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202114 | 10 | fixed | calibration curve crop added; key D confirmed; 1 asset(s), key D (MG-checked) |
| chem202116 | 11 | fixed | titration curve crop added; key B confirmed; 1 asset(s), key B (MG-checked) |
| chem202206 | 4 | fixed | UV spectra crop added; key D confirmed; 1 asset(s), key D (MG-checked) |
| chem202215 | 10 | fixed | conductivity chart crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202220 | 12 | fixed | species graph crop added; key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202301 | 2 | fixed | shipped id carried printed Q11; rebuilt as printed Q1, key D; key D (MG-checked) |
| chem202305 | 4 | fixed | shipped id carried printed Q16 keyed D; rebuilt as printed Q5, weak-acid diagrams, key D (MG); 4 asset(s), key D (MG-checked) |
| chem202306 | 4 | fixed | stem completed (pH 8→5); key C confirmed; key C (MG-checked) |
| chem202404 | 3 | fixed | IR spectrum + skeletal structures cropped; propan-2-ol key A; 5 asset(s), key A (MG-checked) |
| chem202409 | 5 | fixed | only A–C shipped; 4 ethanamine spectra cropped, key B; 4 asset(s), key B (MG-checked) |
| chem202412 | 7 | fixed | structure crop added; names/key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202417 | 10 | fixed | titration curve crop added; stem completed, key C confirmed; 1 asset(s), key C (MG-checked) |
| chem202501 | 2 | fixed | particle box crop added; key B confirmed; 1 asset(s), key B (MG-checked) |
| chem202511 | 6 | fixed | X/Y structure crops added; rows restored, key A; 2 asset(s), key A (MG-checked) |
| chem202520 | 11 | fixed | calibration crop added; exponent-scrambled options rebuilt, key B; 1 asset(s), key B (MG-checked) |

### S1 stem truncated/garbled (10)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202003 | 2 | fixed | stem/options rebuilt from print (shipped options were Q18 fragments), key C; key C (MG-checked) |
| chem202014 | 8 | fixed | autoionisation equation restored as text, key B; key B (MG-checked) |
| chem202214 | 9 | fixed | options were pH values from another question; statements rebuilt, key B; key B (MG-checked) |
| chem202302 | 2 | fixed | shipped id carried printed Q20 fragment; rebuilt as printed Q2 (AAS diagram), key C; 1 asset(s), key C (MG-checked) |
| chem202314 | 8 | fixed | stem restored (Na2CO3/HCl volume), key D confirmed; key D (MG-checked) |
| chem202317 | 9 | fixed | body was '=' only; stem restored, key A confirmed; key A (MG-checked) |
| chem202401 | 2 | fixed | homologous-series structure pairs cropped (4 rows), key A; 4 asset(s), key A (MG-checked) |
| chem202414 | 8 | fixed | options mangled across rows (B was '6.63'); glycine/polymer/monomer crops, key B; 6 asset(s), key B (MG-checked) |
| chem202420 | 12 | fixed | stem completed (standard addition); options rebuilt, key D; key D (MG-checked) |
| chem202504 | 3 | fixed | body/options garbled (Pb2+ displaced); rebuilt, key A (I−); key A (MG-checked) |

### S1 extended dependent on missing visual (11)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202021 | 15 | fixed | mass spectrum crop; MG answer (propane); 1 asset(s) |
| chem202023 | 17 | fixed | flowchart crop; MG answer (3 factors); 1 asset(s) |
| chem202029 | 25 | fixed | flowchart crop; A–E structures from MG sample as text; 1 asset(s) |
| chem202129 | 22 | fixed | 4 spectra crops (IR/MS/13C/1H); MG model answer; 2 asset(s) |
| chem202133 | 28 | fixed | ΔH/TΔS graph crop (parent); MG answers; 1 asset(s) |
| chem202134 | 29 | fixed | pH graph crop; MG buffer answer/equation; 1 asset(s) |
| chem202230 | 24 | fixed | mass/IR/1H/13C spectra crops; 3-methylbutan-2-one; 2 asset(s) |
| chem202321 | 14 | fixed | isomer structures crop; MG pairs; 1 asset(s) |
| chem202333 | 30 | fixed | piston + amount-graph crops (parent); MG answers; 2 asset(s) |
| chem202425 | 18 | fixed | calibration graph crop; 0.0082 mol L−1; 1 asset(s) |
| chem202536 | 34 | fixed | molecule crop (propanoic acid); MG predictions for 4 techniques; 1 asset(s) |

### S2 wrong marked key (6)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202102 | 3 | fixed | options rebuilt from print (Ag+/Cl−/Mg2+/NO3−); key B (was Mg2+); key B (MG-checked) |
| chem202103 | 3 | fixed | shipped stem/options were Q20's; rebuilt as printed Q3 (N-methylpropanamide), key A; 1 asset(s), key A (MG-checked) |
| chem202205 | 4 | fixed | options rebuilt from print; key B Ba2+/Ca2+ (was Br−/Cl− text); key B (MG-checked) |
| chem202406 | 4 | fixed | exponent-shifted options rebuilt; key B 10−3 (was 103 text); key B (MG-checked) |
| chem202408 | 4 | fixed | garbled options rebuilt; key C Cu2+/Ca2+ (was fragment text); key C (MG-checked) |
| chem202518 | 10 | fixed | KEY OVERRIDE vs MG: MG A indefensible; key B (yellow→red, Ag2CrO4 more soluble) — see log §6; key B (MG-checked) |

### S2 ambiguous key (2)

| ID | Paper PDF p. | Disposition | Notes |
|---|---|---|---|
| chem202018 | 10 | fixed | KEY OVERRIDE vs MG: MG A is false (H2O weaker acid than HCO3−); key B — see log §6; key B (MG-checked) |
| chem202403 | 3 | fixed | shipped stem/options were a Q7 variant with nonsense option A 'Ethane'; rebuilt as printed Q3 (NaOH), key D unique; key D (MG-checked) |

## 6. Unresolved / flagged items (with source evidence)

1. **chem202018 (2020 Q18) — MG key A is chemically indefensible; key set to B.**
   Printed options (paper PDF p.10): A "H2O(l) is a stronger acid than
   HCO3−(aq)" — false (pKa H2O ≈ 15.7 > pKa HCO3− ≈ 10.3, so HCO3− is the
   stronger acid); B "HCO3−(aq) is a weaker acid than H2CO3(aq)" — true and the
   standard explanation (Ka2 < Ka1 ⇒ Kb(HCO3−) = Kw/Ka1 > Ka2, hence basic);
   D is also a true statement but does not by itself explain the basicity.
   The 2020 MG key (p.1) is "18 A". Per the repair prompt (keep the guide key
   only if defensible), the question is keyed **B** and flagged here rather
   than silently re-keyed. Controller/upstream may prefer to revert to A with
   an erratum note or mark the item `action_required`.
2. **chem202518 (2025 Q18) — MG key A is indefensible; key set to B.**
   Mohr titration with yellow K2CrO4 indicator: the endpoint colour change is
   yellow → red (brick-red Ag2CrO4) and Ag2CrO4 is the more soluble salt
   (AgCl precipitates first). Printed option B states exactly this. The 2025
   MG key (p.1) is "18 A" ("Red to yellow; Ag2CrO4"), which reverses the
   colour change. Keyed **B**, flagged here.
3. **Tail questions absent from the shipped bank (pre-existing, not added).**
   2023 Q37 (5 marks, paper PDF pp.37–38), 2024 Q37 (3 marks, p.33), Q38
   (7 marks, p.34), Q39 (4 marks) and 2025 Q37 (4 marks, p.36) have no shipped
   ids and were not in A04's S1/S2 scope. Adding them would breach the
   controller gate (count = 216 − documented removals), so they were **not**
   added; the shipped per-year sums (95/86/96) are explained in §3. Recommend
   a follow-up decision to add them as new ids (chem202337/chem202437–439/
   chem202537) with full MG transcription.
4. **Strict course audit (`audit_qbx.py` vs skill `import-schema.json`) does
   not pass on the split-shipped bundles, before or after repair.** Problems
   are identical baseline→repaired in every year except one improvement:
   2020: 262→262, 2021: 277→277, 2022: 267→267, 2023: 282→282, 2024: 219→219,
   2025: 278→277 (the chem202515 MCQ answer-letter mismatch is fixed). Every
   remaining problem kind is a pre-existing classification mismatch between the
   shipped template's course tree and the skill schema's tree (node_id/code
   pairing 1,469→1,469 bank-wide; unknown shipped codes such as HSC-M3-T2-D7/D8;
   15 unresolvable node_names). No content, asset, key or placeholder problems
   were introduced. The builder remaps classifications through the shipped
   course tree and reported 0 unclassified. Reclassifying all 216 questions to
   the skill tree was out of scope (it would change every shipped
   classification, and several shipped codes have no skill-schema equivalent).
5. **2020 Q29 compound E (MG oddity, followed verbatim).** The chart adds
   HCl(g) to compound C (2-methylpropene); the MG sample structure for E is
   1-chloro-2-methylpropane (the anti-Markovnikov product), while D (from A +
   ZnCl2/conc. HCl) is 2-chloro-2-methylpropane. The bank's model answer
   transcribes the MG structures exactly (A 2-methylpropan-2-ol, B
   2-methylpropan-1-ol, C 2-methylpropene, D 2-chloro-2-methylpropane,
   E 1-chloro-2-methylpropane).
6. **2022 Q10 (chem202210).** Options A and C both show HCO3− donating a
   proton; C (donation to NH3) is the textbook conjugate-pair form and is the
   MG key, retained. A's bare H+(aq) product form is a distractor by HSC
   convention.

## 7. Extended answers, S3/S4 fixes and figure assets

- **All 96 extended tops (Q21–36 × 6 years)** had boilerplate answers
  ("See marking guidelines." / "Response assessed against marking criteria."),
  which the controller placeholder gate forbids. Every extended answer and
  marking criterion was therefore transcribed from the year's marking guide
  (allocations first, e.g. "2 marks: …"), including the 72 S3-only questions
  whose stems were already solvable. Stems were restored verbatim from the
  papers (removing watermark fragments, trailing mark digits and dropped
  leading words); shipped part structures/marks already matched print and
  were preserved.
- **S3 partly-visual figures attached** (13): chem202026 (energy profile, part
  b), chem202030 (IR/¹H/¹³C spectra, parent), chem202034 (pH–concentration
  graph), chem202126 (flowchart, part a), chem202224 (boiling-point graph),
  chem202228 (iron flow chart, parent), chem202328 (mass spectrum, part b),
  chem202329 (solubility graph), chem202336 (hexan-3-one pathway spectra +
  transcribed NMR tables), chem202434 (conductivity graph), chem202528
  (Kevlar/polystyrene sections + shown monomer), chem202534 (titration curve,
  parent), chem202535 (CoCl4 energy profile, parent). The remaining S3
  extended questions are text/table based; their shipped stems were verified
  against print and only answers/criteria replaced.
- **S4 incidental fixes** (trivial/safe, logged): chem202004 (stray "13C"
  fragment in option D removed), chem202010 (option B subscript restored),
  chem202011 (dropped L−1 restored), chem202015 (chloroacetamide structure crop
  + clean ion options), chem202104 (structure-label fragments removed from
  body + structure crop), chem202118/chem202119 (stray trailing fragments in
  option D removed), chem202219 (exponent scramble in options rebuilt),
  chem202303 (atom-label body replaced by structure crop), chem202304
  (scrambled body restored), chem202310 (truncated stem restored; stray
  fragment removed from option D), chem202506/chem202513 (sign garble in
  options rebuilt), chem202516 (truncated opening sentence restored),
  chem202519 (stray "(Ag2C2O4)" fragment removed from option D).
- **Figure assets: 168 crops** (2020: 24, 2021: 29, 2022: 31, 2023: 19, 2024: 36,
  2025: 29), each rendered from the printed PDF at 300 dpi, read back via
  contact sheets, multilevel-cropped where a first pass clipped labels, and
  given fine alt text (axes, peaks, structures and readings). Asset id = file
  stem (`chem2017-<year>-q<nn>-<slug>.png`); `asset_path` is the bare id and
  each asset is declared in its owning question/part `assets[]`. Graphical
  MCQ options are carried as labelled stem images with transcribed descriptive
  option text (compound names, condensed formulae, curve descriptions), never
  as bare letters or image-only options. Legible printed tables (indicator
  chart, test tables, NMR data, boiling-point series) were transcribed as
  `table` blocks.

## 8. Verification performed (scoped)

- Controller gate: `python work/template-repair/verify_slug.py chemistry-2017`
  on the rebuilt `.qb` →
  `tops=216 zip_assets=169 stimuli=0 mcq_keys={'B': 34, 'C': 32, 'A': 25, 'D': 29} mcq=120`,
  `placeholder_hits=0`, `action_required_tagged=0`. Count = 216 − 0 removals.
  (169 zip asset members = 168 PNGs + the `assets/` directory entry.)
- Placeholder grep on rebuilt course.json (question data, tags scrubbed):
  ACTION_REQUIRED, preserved in packaged, not retained, must be attached,
  Solve the printed mathematical problem, Printed subquestion, [Figure…],
  (image in original exam), See marking guidelines → **zero hits**. Bare
  "Option A–D" options → **zero** (remaining short options are printed numeric
  values and the ion I−).
- Every MCQ has exactly one `is_correct`; `answer` letter agrees. Keys checked
  against the MGs: agreement everywhere except the two documented overrides
  (§6.1, §6.2).
- Per-year marks reconcile to the printed Q1–36 subtotals (§3); parts sum to
  parents everywhere (audit-confirmed).
- All 168 referenced assets are present in the rebuilt `.qb` and resolve
  (missing-file check = 0); every image block has alt text.
- Rebuilt-vs-backup diff: ids identical; 191 tops changed, 25 unchanged
  (chem202001, chem202002, chem202013, chem202101, chem202105, chem202106,
  chem202107, chem202111, chem202113, chem202115, chem202117, chem202201,
  chem202202, chem202203, chem202207, chem202213, chem202216, chem202217,
  chem202308, chem202405, chem202410, chem202413, chem202508, chem202509,
  chem202510 — all already-clean MCQs whose keys match their MGs).
- `audit_qbx.py` pre-staging: problem kinds/counts identical to the unedited
  split baseline in every year except the fixed chem202515 mismatch (§6.4) —
  no new problems introduced. Builder: `6 .qbx -> 1 .qb | 216 questions
  (282 nested) | 168 assets | 0 unclassified`.

## 9. What was NOT checked / not done

- `work/template-audit/extract.py` was **not** re-run (controller annex:
  central only). Flag confirmation rests on the direct paper/MG comparisons
  above.
- Frontend production build/tests were **not** run (controller annex).
- Classification validity against the skill `import-schema.json` tree was not
  enforced (§6.4); shipped classifications preserved verbatim.
- Printed tail questions (2023 Q37; 2024 Q37–39; 2025 Q37) were inventoried
  for marks only and **not** added (§6.3).
- No exact duplicates exist in the shipped bank (checked by body+options hash:
  none), so no removals were made and no id-mapping file is needed.
- Scratch artefacts (skill copy, splits, scripts, page renders, crops, contact
  sheets, baseline audits, backup `.qb`) remain under
  `work/template-repair/chemistry-2017/`.
