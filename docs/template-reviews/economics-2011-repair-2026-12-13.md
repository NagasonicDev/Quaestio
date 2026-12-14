# Economics (2011) template repair — 2026-12-13

Course: Economics (2011), shipped slug `economics-2011`
(`frontend/public/templates/hsc/economics-2011/economics-2011.qb`).
Assignment A09 (`work/template-audit/findings/A09.txt`): S1 30, S2 26, S3 47, S4 2.
Scope repaired: every S1/S2 id (56 distinct). S3 untouched except where the same
question was in scope. No commit/push.

## 1. Source inventory (`exams/economics/`, 12 PDFs, nothing else)

| Year | Paper | Pages | Marking guide | Pages |
|---|---|---|---|---|
| 2020 | 2020-hsc-economics.pdf | 28 | 2020-hsc-economics-mg.pdf | 22 |
| 2021 | 2021-hsc-economics.pdf | 24 | 2021-hsc-economics-mg.pdf | 16 |
| 2022 | 2022-hsc-economics.pdf | 24 | 2022-hsc-economics-mg.pdf | 14 |
| 2023 | 2023-hsc-economics.pdf | 28 | 2023-hsc-economics-mg.pdf | 17 |
| 2024 | 2024-hsc-economics.pdf | 24 | 2024-hsc-economics-mg.pdf | 16 |
| 2025 | 2025-hsc-economics.pdf | 28 | 2025-hsc-economics-mg.pdf | 15 |

No stimulus booklets or audio files exist in the source dir. Every year has a
paper + marking guide pair. Printed structure (all years): Section I Q1–20 MCQ
(20 marks), Section II Q21–24 (40 marks), Section III Q25 or Q26 (20 marks),
Section IV Q27 or Q28 (20 marks); printed total 100 marks.

## 2. Working set and pipeline

- Shipped `.qb` verified before repair: **167 top-level questions**
  (2020: 28, 2021: 28, 2022: 28, 2023: 28, 2024: 27, 2025: 28), 0 assets.
- `imports/economics-2011/hsc/*.qbx` also totals 167 but does **not** reconcile
  in content with the shipped bank (e.g. 2023_q1 body there is cover-page text;
  bodies match shipped for only 3–4 of 28 per year). `imports/economics/hsc/*.qbx`
  is closer but still not identical. Per the pipeline annex, the shipped
  `course.json` was therefore split into per-year `.qbx` bundles in scratch
  (`work/template-repair/economics-2011/repaired/`), repaired there, staged
  (all six years) into `frontend/public/templates/hsc/economics-2011/`, and
  rebuilt with `node scripts/build-template-bundles.mjs --course=economics-2011 --force`
  from `frontend/`. Backup of the original `.qb`:
  `work/template-repair/economics-2011/economics-2011.qb.bak`.
- Rebuild result: **167 questions (181 nested), 12 assets, 0 unclassified** —
  count equals before (no removals). Diff vs backup confirms only the 60
  intended questions changed (56 S1/S2 + 2024_q4 extra find + 3 incidental
  text fixes); tags and node_ids are unchanged for every question.
- All work confined to `work/template-repair/economics-2011/`.

## 3. Per-year counts before/after vs printed papers

| Year | Before | After | MCQ (printed 20) | Printed total |
|---|---|---|---|---|
| 2020 | 28 | 28 | 20 (20 marks) | 100 |
| 2021 | 28 | 28 | 20 (20 marks) | 100 |
| 2022 | 28 | 28 | 20 (20 marks) | 100 |
| 2023 | 28 | 28 | 20 (20 marks) | 100 |
| 2024 | 27 | 27 | 20 (20 marks) | 100 |
| 2025 | 28 | 28 | 20 (20 marks) | 100 |

Bank top-level marks sum to 140/year (120 for 2024) because both alternatives
for Sections III/IV (Q25+Q26, Q27+Q28) are banked; the printed 100 applies to
either choice. 2024 ships without Q26 (27 tops) — pre-existing, unchanged.

## 4. Keys: marking guide vs independent solving (all 120 MCQs)

The MG Section I key was taken for every year, then every MCQ was independently
solved from the printed paper. **No case required overriding the MG letter.**
2025_q20 is the one case where the printed options contain no correct
expression at all; it is retained verbatim and tagged `action_required` (§6).
Quantitative checks that
settled keys include: 2020_q6 ToT = 80/160×100 = 50, decreased (B); 2020_q14
$-3.5$bn mirror of $3.5$bn CA surplus, change 14.1 (B); 2020_q18 tariff
5,000 kg × $5 = $50,000 (A); 2021_q11 inflation 8/140 = 5.7% (B); 2021_q17
unemployment 18.4%→16.1%, participation 54.4%→55.0% (A); 2021_q18 BOGS $15bn,
Z = $80bn (D); 2022_q11 CA = 80.5+10.2−63.8−4.3 = $22.6bn (A); 2022_q17 MPC = 320/400 = 0.8,
multiplier 5, ΔI −30 → ΔY −150 → $2250m (B);
2022_q19/20 at $14 domestic price imports = 0, at $12 imports = 20m → gov
revenue +$80m (A), foreign revenue +$160m (C); 2023_q13 NFL = (1200+500) −
(300+200) = $1200bn (D); 2023_q17 contributions Health 20×25=500 greatest (C);
2023_q18 MPC 0.8, multiplier 5, 1100+250 = $1350m (C); 2023_q19 at $5 imports
150−50 = 100k, subsidy to producer price $15 → $10 subsidy (B); 2023_q20 TWI
falls only for USD appreciation (8%) vs JPY depreciation (13%) (D); 2024_q6
9/11 = 82% (D); 2024_q7 MPS 0.4 → MPC 0.6 (C); 2024_q12 exports of goods $60bn
(D); 2024_q18 NFL/GDP 75%→68%, CAB/GDP −2.92%→−2.88% (C); 2024_q20 real growth
3.1%, inflation 9.1% (B); 2025_q7 multiplier 5 → MPC 0.8 (D); 2025_q13 financial
account −$60bn (B); 2025_q15 real growth 0% (A); 2025_q16 NFL 4.8−1.7 = $3.1m
(C); 2025_q18 imports 400→200 units × $20 → decrease $4000 (B); 2025_q19 export
price index 110, then 90×110/100 = 99 (D).

2023 and 2024 Section I stems/options were re-extracted and verified against
the printed papers (not merely re-keyed): 2023 options were shifted by one
question from Q11 onward in the shipped bank (each A-option carried the previous
question's last option or a diagram fragment); all four printed options were
restored per question. 2024 option texts already matched print; keys were wrong.

## 5. Disposition table — every S1/S2 id

Source pages are printed-paper pages (PDF text layer + rendered page images).

### S1 placeholder options (A–C = "Option A/B/C", four rows flattened into D) — fixed by splitting printed rows

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2020_q6 | fixed | Printed p.3 rows 50/Inc, 50/Dec, 200/Inc, 200/Dec; MG B |
| econ2011_2020_q10 | fixed | Printed p.5 table; MG D |
| econ2011_2020_q11 | fixed | Printed p.5 table; MG B |
| econ2011_2020_q14 | fixed | Printed p.6 table; MG B |
| econ2011_2020_q18 | fixed | Printed p.8 table; MG A |
| econ2011_2021_q4 | fixed | Printed p.3 table; MG A |
| econ2011_2021_q12 | fixed | Printed p.5 table; MG D |
| econ2011_2021_q17 | fixed | Printed p.7 table; MG A |
| econ2011_2021_q18 | fixed | Printed p.7 table; MG D |
| econ2011_2025_q3 | fixed | Printed p.2 table (X = low literacy, Y = high life expectancy); MG D |
| econ2011_2025_q14 | fixed | Printed p.6 table; MG A |

### S1 missing diagram data — fixed by cropped asset + fine alt text (§7)

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2020_q9 | fixed | Printed p.4 AD1→AD2 leftward shift; MG C |
| econ2011_2021_q10 | fixed | Printed p.4 business-cycle X→Y falling; MG D (also placeholder options, split) |
| econ2011_2022_q8 | fixed | Printed p.4 AD→AD1 left shift; MG A |
| econ2011_2022_q19 | fixed | Printed p.8 tariff diagram + shared stem restored; MG A |
| econ2011_2022_q20 | fixed | Same asset/shared stem as q19; MG C |
| econ2011_2023_q4 | fixed | Printed p.3 AD1→AD2 at (Y1,P1)→(Y2,P2); MG A |
| econ2011_2024_q11 | fixed | Printed p.5 AS1→AS2 right shift; MG A |
| econ2011_2025_q17 | fixed | Printed p.7 quota graph, X between P2/P3; MG B |
| econ2011_2025_q18 | fixed | Printed p.8 beef tariff graph; MG B |

### S1 shifted/garbled options (2023) — fixed by re-extracting printed options Q11–Q20

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2023_q11 | fixed | Printed p.6 options A–D; MG C (decrease in demand for imports) |
| econ2011_2023_q12 | fixed | Printed p.6 rows; MG D |
| econ2011_2023_q13 | fixed | Printed p.7 options incl. $1200bn; MG D |
| econ2011_2023_q16 | fixed | Printed p.8 options; MG B (buy foreign currency) |
| econ2011_2023_q17 | fixed | Printed p.8 options; MG C |
| econ2011_2023_q18 | fixed | Printed p.9 options; MG C |
| econ2011_2023_q19 | fixed | Printed p.9 options $5/$10/$15/$20; MG B |
| econ2011_2023_q20 | fixed | Printed p.10 currency pairs; MG D |

(q14/q15 were also shifted in the shipped bank — A carried the previous
question's option D — and are fixed with the S2 rows below.)

### S1 no correct option (2025) — q19 fixed; q20 action_required (see §6/addendum)

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2025_q19 | fixed | Printed p.8 rows restored (110/99 = D); MG D |
| econ2011_2025_q20 | action_required | Printed p.9 graph cropped; printed options verbatim (no correct expression in print); MG letter D retained as marking; tagged `action_required` + notes field (see §6 item 1 and addendum) |

### S2 wrong marked answer — fixed to MG key

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2020_q7 | fixed | MG key p.1 "B and C"; bank marks B (credit, capital account) — see §6 |
| econ2011_2022_q7 | fixed | MG key p.1 "B and D"; bank marks B (portfolio investment) — see §6 |
| econ2011_2024_q5 | fixed | Printed p.3, 5% share = portfolio credit; MG D (was A) |

### S2 2023 block keyed A throughout — fixed (full Section I re-extraction)

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2023_q1 | fixed | Printed p.2; MG B (was A) |
| econ2011_2023_q2 | fixed | Printed p.2; MG B (was A) |
| econ2011_2023_q3 | fixed | Printed p.2; MG C (was A) |
| econ2011_2023_q5 | fixed | Printed p.3; MG B (was A) |
| econ2011_2023_q6 | fixed | Printed p.4; MG C (was A) |
| econ2011_2023_q8 | fixed | Printed p.4; MG D (was A) |
| econ2011_2023_q9 | fixed | Printed p.5; MG C (was A) |
| econ2011_2023_q14 | fixed | Printed p.7 options restored (were shifted); MG A |
| econ2011_2023_q15 | fixed | Printed p.7 options restored (were shifted); MG A |

2023_q4 (A), q7 (A), q10 (A) already matched MG and were left keyed A
(q4 also received its diagram crop).

### S2 2024 block keyed A throughout — fixed

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2024_q2 | fixed | Printed p.2; MG C (was A) |
| econ2011_2024_q6 | fixed | Printed p.3; MG D (was A) |
| econ2011_2024_q7 | fixed | Printed p.3; MG C (was A) |
| econ2011_2024_q8 | fixed | Printed p.4; MG B (was A) |
| econ2011_2024_q9 | fixed | Printed p.4; MG D (was A) |
| econ2011_2024_q10 | fixed | Printed p.4; MG B (was A) |
| econ2011_2024_q12 | fixed | Printed p.5; MG D (was A) |
| econ2011_2024_q13 | fixed | Printed p.6; MG C (was A) |
| econ2011_2024_q15 | fixed | Printed p.6; MG B (was A) |
| econ2011_2024_q16 | fixed | Printed p.7; MG D (was A) |
| econ2011_2024_q17 | fixed | Printed p.7; MG C (was A) |
| econ2011_2024_q18 | fixed | Printed p.7; MG C (was A) |
| econ2011_2024_q19 | fixed | Printed p.8; MG D (was A) |
| econ2011_2024_q20 | fixed | Printed p.8; MG B (was A) |

2024_q1 (A), q3 (A), q14 (A) already matched MG; q11 (A) matched MG and
received its diagram crop.

### Extra find beyond the audit list (same defect class, fixed)

| ID | Disposition | Evidence |
|---|---|---|
| econ2011_2024_q4 | fixed | Shipped key A ("Greater competition"); printed p.2 disadvantage of free trade is higher rates of dumping; MG C. Independently solved C. Not in A09 list, fixed during full key verification. |

## 6. Unresolved / flagged items (with source evidence)

1. **2025_q20 — printed options contain no correct expression; retained
   verbatim, tagged `action_required` (controller decision, see addendum).**
   Printed p.9 graph (cropped, §7): at the socially optimal Q2, social cost =
   P2 and private cost = P0, so the Pigouvian per-unit tax is P2 − P0. Printed
   options (2025 paper p.9, verbatim in the bank) are A P0−P1, B P2−P1,
   C P2−P3, D P1−P3 — all except B are negative and none equals P2−P0. The MG
   key (2025 MG p.1) is D. Disposition: option D restored to the exact printed
   text "P1 − P3" (2025 paper p.9); MG letter D kept as the shipped marking
   (the builder requires exactly one correct option); question tagged
   `action_required` in `tags[]` and documented in its `notes` field:
   printed paper contains no correct option; MG keys D ("P1−P3"); independent
   solving expects "P2−P0"; retained verbatim per the repair fidelity rule,
   flagged for upstream. An earlier draft of this repair had altered option D
   to "P2 − P0"; that alteration was reverted on controller instruction
   (verbatim extraction requirement) — see addendum below.
2. **Dual-answer MG keys (bank can mark only one).**
   - 2020_q7: MG p.1 key is "B and C". Bank marks **B** (credit in the capital
     account) — first MG letter, matching the audit's independently solved
     answer. C (debit in the financial account) is not marked.
   - 2022_q7: MG p.1 key is "B and D". Bank marks **B** (portfolio investment —
     buying shares). D (other investment) is not marked.
   The other MG letter remains defensible per the guide; students are shown
   one key. No `action_required` tag was left on these (builder also requires
   exactly one correct option) — recorded here instead.
3. **Strict course audit (`audit_qbx.py` vs skill `import-schema.json`) does
   not pass on split-shipped bundles, before or after repair.** Problem counts
   are identical baseline→repaired in every year (2020: 129, 2021: 105,
   2022: 133, 2023: 71, 2024: 132, 2025: 147) and every problem kind is a
   node classification mismatch between the shipped template's course tree
   (`node_ids`/`node_codes`/`node_names` in the shipped `.qb`) and the skill
   schema's tree (464 nodes). No content, asset, key or placeholder problems
   were introduced. The bundle builder remaps classifications through the
   shipped course tree and reported 0 unclassified. Reclassifying all 167
   questions to the skill schema was out of scope (would change every
   question's shipped classification).
4. **Incidental S4/truncation fixes on otherwise out-of-scope questions**
   (logged, minimal): 2022_q15 scrambled stem restored from printed p.6
   ("Which of the following would most likely cause the non-accelerating
   inflation rate of unemployment (NAIRU) to fall?"); 2025_q9 displaced
   Imports value 50 restored to its table row (printed p.4; injections 160 >
   leakages 130, key C unchanged); 2025_q16 option D "$500" → "$500 000"
   (printed p.7).
5. **Pre-existing gaps left unchanged (out of AUDIT_SCOPE):** 2024 has no
   Q26 top-level question in the shipped bank; all S3 defects (generic/missing
   solutions for Q21–Q28, part-structure flattening in Q21–Q24/Q25–Q28,
   missing stimulus charts for Q25/Q26) remain as shipped. The shipped
   2025_q24 empty-blocks stimulus (`econ2011-2025-q24-section3`) was preserved
   through the rebuild. Controller verification (`verify_slug.py`) records
   five residual S3 placeholder hits in Section II (plus the intentional
   `action_required` tag hit on 2025_q20):
   "see marking guidelines" on `econ2011_2020_q24`, `econ2011_2021_q24`,
   `econ2011_2022_q24`, `econ2011_2023_q24`, `econ2011_2024_q24` (Sections
   II–IV out of scope; expected).

## 7. Figure assets added (12 crops, deduped by content in the builder)

Each crop was rendered from the printed PDF at 300 dpi, read back, and given
alt text transcribing axes, curves and grid readings. Asset id = file stem;
`asset_path` is the bare id.

| Asset | Used by | Source | Alt text summarises |
|---|---|---|---|
| econ2011-2020-q09-ad-shift.png | 2020_q9 | 2020 paper p.4 | AD1 (right) → AD2 (left) |
| econ2011-2021-q10-business-cycle.png | 2021_q10 | 2021 paper p.4 | Peak, X then Y down the falling limb |
| econ2011-2022-q08-ad-shift.png | 2022_q8 | 2022 paper p.4 | AD → AD1 left shift, arrow |
| econ2011-2022-q19-tariff-market.png | 2022_q19, q20 | 2022 paper p.8 | S/D grid readings at $12/$14 |
| econ2011-2023-q04-ad-as.png | 2023_q4 | 2023 paper p.3 | (Y1,P1) → (Y2,P2) |
| econ2011-2023-q11-fx-supply.png | 2023_q11 | 2023 paper p.6 | S1 → S2 left shift |
| econ2011-2023-q16-fixed-rate.png | 2023_q16 | 2023 paper p.8 | D∩S at 0.75, peg at 0.50 |
| econ2011-2023-q19-tshirts.png | 2023_q19 | 2023 paper p.9 | S/D readings at $5 world price |
| econ2011-2024-q11-as-shift.png | 2024_q11 | 2024 paper p.5 | AS1 → AS2 right shift |
| econ2011-2025-q17-quota.png | 2025_q17 | 2025 paper p.7 | P1 autarky, X between P2/P3, P4 world |
| econ2011-2025-q18-beef-tariff.png | 2025_q18 | 2025 paper p.8 | S/D readings at $20/$30 |
| econ2011-2025-q20-externality.png | 2025_q20 | 2025 paper p.9 | Social/private at Q2 (P2/P0), Q3 (P3/P1) |

## 8. Verification performed (scoped)

- Placeholder grep on rebuilt `course.json` (question data, `tags[]` scrubbed):
  `ACTION_REQUIRED`, `preserved in packaged`, `not retained`, `must be
  attached`, `Solve the printed mathematical problem`, `Printed subquestion`,
  `[Figure`, `(image in original exam)` → **zero hits**. Bare "Option A–D"
  option placeholders → **zero**.
- Independently solved MCQ keys vs MG: **zero mismatches** across all 120
  Section I questions (dual keys at 2020_q7/2022_q7 noted in §6).
- Every MCQ has exactly one `is_correct`; `answer` letter agrees.
- Per-year marks: Section I = 20 marks/year, matching printed papers.
- All 12 assets present in the rebuilt `.qb`, referenced, with alt text;
  no image block lacks alt text; no MCQ body has an answer area.
- Rebuilt-vs-backup diff: only the 60 intended questions changed; 167→167.
- `audit_qbx.py` pre-staging: problem counts/kinds identical to the unedited
  split baseline in every year (§6.3) — no new problems introduced.
- Builder: `6 .qbx -> 1 .qb | 167 questions (181 nested) | 12 assets |
  0 unclassified`.
- Controller verifier (`python work/template-repair/verify_slug.py economics-2011`)
  after the addendum rebuild: tops=167; placeholder_hits = the five q24 S3
  hits in §6.5 plus one `action_required` hit on `econ2011_2025_q20` itself
  (the tag working as intended), and `action_required_tagged` lists
  `econ2011_2025_q20`.

## 9. What was NOT checked / not done

- Sections II–IV (Q21–28) were inventoried and marks-summed only; their S3
  defects (solutions, part structure, stimuli) were **not** repaired and the
  printed part allocations were not re-verified page by page for those
  questions. No S3 question was touched except 2022_q15/2025_q9/2025_q16
  text incidents (§6.4), none of which is S3.
- `work/template-audit/extract.py` was **not** re-run (controller annex:
  central only). Candidate-flag confirmation beyond the A09 findings rests on
  the direct paper/MG comparisons in §4–5.
- Frontend production build/tests were **not** run (controller annex).
- Classification validity against the skill `import-schema.json` tree was
  not enforced (§6.3); shipped classifications were preserved verbatim and
  the builder reported 0 unclassified.
- Scratch artefacts (scripts, page renders, crops, baseline splits, backup
  `.qb`) remain under `work/template-repair/economics-2011/`.

## 10. Addendum — controller decision on 2025_q20 (2026-12-13)

The controller reverted this repair's 2025_q20 option-D text correction:
altering printed exam option text is not acceptable under the verbatim
extraction rule, even when documented. Applied in the scratch working set
(`repair.py`) and rebuilt through the annex path (all six years staged,
`--course=economics-2011 --force`, 167 questions):

1. Option D restored to the exact printed text **"P1 − P3"** — 2025 HSC
   Economics paper, p.9, Question 20, option D.
2. MG key letter D kept as the shipped marking (`is_correct` on D).
3. `action_required` added to `tags[]` on `econ2011_2025_q20`.
4. `notes` field on the question records: printed paper contains no correct
   option; MG keys D ("P1−P3"); independent solving expects "P2−P0";
   retained verbatim per repair fidelity rule, flagged for upstream.
5. Log updated: §5 q20 row now `action_required`; §6 item 1 replaced with
   this disposition; §6 item 5 records the five residual q24
   "see marking guidelines" S3 hits (2020–2024_q24, Sections II–IV untouched,
   expected by the controller verifier).
6. `verify_slug.py economics-2011` after rebuild: tops=167;
   placeholder_hits = those five q24 S3s plus a self-hit on the
   `action_required` tag of `econ2011_2025_q20`; `action_required_tagged`
   = [`econ2011_2025_q20`].
