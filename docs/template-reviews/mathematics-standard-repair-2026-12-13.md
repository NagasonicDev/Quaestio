# Mathematics Standard template repair — 2026-12-13

- Template: `mathematics-standard` (`frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb`)
- Audit scope closed: every S1/S2 question_id in assignments A62 (`work/template-audit/findings/A62.txt`) and A63 (`A63.txt`), summarised in `docs/template-audit-2026-12-13.md` (mathematics-standard row).
- Skill copy used (controller override): `skills/templates/mathematics-standard-question-import.skill` unzipped to `work/template-repair/mathematics-standard/skill/`; followed that copy's `SKILL.md`, `WORKFLOW.md`, `import-schema.json` (374 nodes), `course-instructions.md`, and `scripts/audit_qbx.py`. The installed `.opencode/skills` copy was not used.
- Source material: `exams/mathematics-standard/` — 12 papers (2020-2025, Standard 1 and Standard 2) plus 12 marking guides (2025 Std1/Std2 MGs under the `2025-hsc-maths-standard-*-mg.pdf` names). Paper and MG were read page by page for every touched question; all 150 MCQ keys were re-checked against the MG Section I answer keys and the S1 MCQs were also solved independently.

## Working set taken

`imports/mathematics-standard/hsc/*.qbx` exists (6 yearly bundles, 418 questions, no assets) but its question_ids (`ms12020q01` style) match **none** of the shipped ids, so per the assignment rule the shipped `.qb` was split instead: `frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb` (418 tops) was split into per-year `.qbx` working bundles in `work/template-repair/mathematics-standard/scratch/working/` (backup of the shipped file: `work/template-repair/mathematics-standard/scratch/backup-418.qb`). All editing was done on those copies in `work/template-repair/mathematics-standard/scratch/`; the rebuilt bundle was produced by staging the six repaired year bundles and running `node scripts/build-template-bundles.mjs --course=mathematics-standard --force` from `frontend/`. The rebuilt `.qb` is left uncommitted.

## Headline changes

1. **150 MCQs with no transcribed options (audit headline).** In the shipped bank most option text was in fact present, but 78 MCQs carried a full-page scan in the body, 9 had bare-letter options, and ~21 had generic "Graph/Network/Scatterplot A-D" options whose content existed only in the page image. Now: text-only MCQs have no body image and fully transcribed text/equation options; the 20 graphical-option MCQs (18 surviving after dedupe) have per-option cropped panel images with fine alt text (`assets/<qid>-optA..D.png`, declared in the owning question's `assets[]`, image blocks in `mcq_options`). Every MCQ key was compared with the MG answer key: exactly one mismatch was found and fixed (see `ms12022std105` below). S1 MCQs were additionally solved independently.
2. **Full-page images removed bank-wide.** All 194 shipped page/`p##`/`page_page_*` assets were removed. Figures, graphs, networks, maps, tables-as-figures and drawing grids that a question actually needs were re-cropped from the vector source PDFs (question-segment drawing clusters, contact-sheet reviewed), 254 assets in the rebuilt bundle, each with alt text describing its content (axes, values, edge weights, shapes). Text/table figures are transcribed as text or `table` blocks where cleaner (stem-and-leaf plot, Pia marks table, spreadsheet/annuity/tax tables).
3. **Std1=Std2 duplicates.** All 55 audit pairs were verified against the printed papers (segment text from both PDFs). 54 are genuinely identical printed questions (same stem, data, options/parts and marks; bank wording differences were importer paraphrases). The Std2 copy of each was removed (surviving Std1 ids unchanged). One pair is genuinely distinct and was kept in both papers: `ms12025std115` (Std1 Q15, 8 marks, statistical-investigation parts) vs `2025std2q25` (Std2 Q25, 6 marks, different stem and parts).
4. **Production placeholder text removed.** Zero hits in the rebuilt bundle for `ACTION_REQUIRED`, "preserved in packaged", "not retained", "must be attached", "Solve the printed", "Printed subquestion", bracketed `[Figure …]`, "Verified rendered/source …" (audited by grep over `course.json`: all zero; question data contains no `action_required` tag either — no source material in this course is suppressed/absent, so rule 7 was never triggered).
5. **Classification re-stamped to the skill schema.** Shipped `node_codes`/`node_ids`/`node_names` triples were mutually inconsistent against the skill bundle's 374-node schema (baseline audit: 4,983 problems in the 2020 bundle alone, all classification-format). Triples were rebuilt from the schema (codes filtered to schema codes, ids and full paths from `NodeIndex`); every surviving question retains at least one code. The template itself has 421 nodes (90 template-only codes, 43 schema-only codes not in the template) — the builder remapped the filtered codes by code/path and reported **0 unclassified**.
6. **Key correction found during verification (not in A62/A63 S1/S2 lists):** `ms12022std105` was keyed A ($6); MG 2022 Std1 key Q5 = C and independent solving (scale factor 1.5, $x = 1.5 \times 12 = 18$) confirms C. Key, answer letter and solution fixed.

## Per-paper reconciliation (printed totals vs shipped bank)

Printed totals: Standard 1 = 80 marks/year, Standard 2 = 100 marks/year, every year 2020-2025. The shipped bank matched before repair. After removing the duplicate Std2 copies, each Std2 year's shipped marks = printed total − removed-duplicate marks (Std1 papers are complete):

| Paper | Tops before | Removal ids (Std2 copies) | Removed marks | Tops after | Marks after | Printed total |
|---|---|---|---|---|---|---|
| 2020 Std1 | 30 | — | 0 | 30 | 80 | 80 |
| 2020 Std2 | 37 | ms22020std202, 203, 204, 209, 210, 216, 218, 220, 224 | 20 | 28 | 80 | 100 |
| 2021 Std1 | 30 | — | 0 | 30 | 80 | 80 |
| 2021 Std2 | 41 | ms22021std202, 204, 206, 209, 218, 220, 223, 225, 234 | 21 | 32 | 79 | 100 |
| 2022 Std1 | 32 | — | 0 | 32 | 80 | 80 |
| 2022 Std2 | 38 | ms2202std27, 28, 211, 216, 220, 221, 223, 226 | 21 | 30 | 79 | 100 |
| 2023 Std1 | 31 | — | 0 | 31 | 80 | 80 |
| 2023 Std2 | 38 | ms22023std201, 204, 206, 211, 217, 219, 221, 227, 228 | 23 | 29 | 77 | 100 |
| 2024 Std1 | 32 | — | 0 | 32 | 80 | 80 |
| 2024 Std2 | 41 | std2_2024_q4, q6, q7, q16, q17, q18, q23, q25, q29, q33 | 25 | 31 | 75 | 100 |
| 2025 Std1 | 28 | — | 0 | 28 | 80 | 80 |
| 2025 Std2 | 40 | 2025std2q1, q3, q8, q9, q16, q27, q30, q33, q36 | 20 | 31 | 80 | 100 |

Parts sum to parent marks for every multipart question (verified programmatically; no mismatches). Total: 418 → 364 tops (−54 documented removals), 127 MCQs remain.

## S1/S2 disposition table (A62 + A63)

| question_id | Sev | Disposition | Evidence / source |
|---|---|---|---|
| ms22021std201 | S1 (A62) | fixed | 2021 Std2 paper p.2: four shape panels cropped per-option (square 8 cm, rectangle 11×3 cm, equilateral triangle 10 cm, trapezium 3/9/4 cm). Perimeters 32/28/30/20 → A. MG 2021 Std2 Section I key Q1 = A. Production sentence removed from stem. |
| ms22021std202 | S1 (A62) | removed | Exact printed duplicate: 2021 Std1 Q3 = 2021 Std2 Q2 (identical stem, diagram and options in both PDFs). Std2 copy removed; survivor `ms12021std103` kept with its network crop. |
| ms22021std203 | S1 (A62) | fixed | 2021 Std2 paper p.3 stem-and-leaf plot transcribed as text (0\|6 8; 1\|2 4 5; 2\|1 5 5 9; 3\|5). Mode 25 → C, MG key Q3 = C. |
| ms22021std207 | S1 (A62) | fixed | 2021 Std2 paper p.5: daily-downloads bar chart cropped into stem; four cumulative graphs cropped per-option. Cumulative shape (near zero, steepest mid-period, flattening ≈780) → C. MG key Q7 = C. |
| ms22021std210 | S1 (A62) | fixed | 2021 Std2 paper p.6: four exponential graph panels cropped per-option. $y=10(0.8)^x$ decreasing, y-intercept 10 → A. MG key Q10 = A. |
| ms22021std212 | S1 (A62) | fixed | 2021 Std2 paper p.8: shaded land graph cropped into stem (ordinates (0,1.2), (6,2), (12,1.4)). Two trapezoidal applications: 9.6+10.2 = 19.8 → B. MG key Q12 = B. |
| ms22021std214 | S1 (A62) | fixed | 2021 Std2 paper p.9: bearing diagram cropped (B is 25° below east from A). Reverse bearing 115°+180° = 295° → D. MG key Q14 = D. |
| ms12021std126 | S1 (A62) | fixed | 2021 Std1 paper p.25: small/large similar-shape diagrams cropped into stem (small: 16 cm wide, 9 cm overall, triangle height 2.5 cm). MG p.14 sample answer 279 cm² transcribed (24×9.75 + ½×24×3.75); generic bank solution and criteria replaced. |
| ms22021std223 | S1 (A62) | removed | Exact printed duplicate: 2021 Std1 Q17 = 2021 Std2 Q23 (identical towns network, parts (a)/(b) Queentown→Underwood). Std2 copy removed; survivor `ms12021std117` already had the correct verbatim parts and now carries the towns-network crop. |
| ms22021std228 | S1 (A62) | fixed | 2021 Std2 paper p.24: regression scatter/grid cropped into parent stem. Part (a) verbatim, answer $y=2+3.2x$ (MG p.10). Part (b) wrong bank task ("correlation if outlier removed") replaced with printed task (sixth point (10, 45): gradient increases, MG p.10). |
| ms22021std236 | S1 (A62) | fixed | 2021 Std2 paper p.37: project network (tasks A–K durations) cropped into parent stem. Parts (a)–(c) restored verbatim incl. task X float (MG pp.15–16: 40 min; A–C–D–E–G–J–K; float 1 min). |
| ms22020std218-b | S2 (A62, subpart of ms22020std218) | removed (with top) | Top `ms22020std218` is the Std2 copy of printed 2020 Std1 Q21 (`ms12020std121`), verified identical in both papers incl. part (b) (vertex K, AK = 12, CK = 10). Removed; survivor part (b) stem restored verbatim on `ms12020std121`, with original-network crop on the parent and revised-network crop on part (b). Note on the audit claim: the value 24 is correct — K's cheapest incident edge is CK = 10, so the revised MST is 14+10 = 24, exactly the MG sample answer (2020 Std2 MG p.3); the defect was the bank's paraphrased stem ("an additional edge of weight 10"), now verbatim. |
| ms22021std221 | S2 (A62) | fixed | 2021 Std2 paper p.17: bank stem garbled the monthly interest (18.75 is month-1 interest, not an annual amount; solution divided by 12 as well). Stem restored verbatim with the 6-month spreadsheet transcribed as a table block and month-7 row blank. MG p.4: rate 0.15%, interest $23.44, final balance $16,147.64. |
| ms22021std227 | S2 (A62) | fixed | 2021 Std2 paper p.23: bank stem had corrupted data (TV A 180 W, prices swapped). Printed data restored as a table block (A: $900, 176 W; B: $921.90, 160 W; 25c/kWh; 3 h/day). Answers per MG p.9: saving $4.38, payback 5 years. (The audit's $5.48/4 years follows from the bank's corrupted 180 W stem, not the printed paper.) |
| ms22021std241 | S2 (A62) | fixed | 2021 Std2 paper p.43: Tables 1 and 2 transcribed verbatim — Table 2's `1.05m`/`1.1s` are pronumeral multiples of the female mean/SD ($m$, $s$), not "1.05 m / 1.1 s" as the bank stem read. Blank normal curve cropped into stem for labelling. MG p.20 solution transcribed (σ = 4.8, μ = 165.4; male 173.67/5.28; 178.95 cm). |
| std2_2024_q5 | S1 (A63) | fixed | 2024 Std2 paper p.4: Pia marks/means/SDs table transcribed as a table block (was absent). z-scores: English 2.0, History 1.44, Mathematics 0.9, Science 0.47 → English. MG 2024 Std2 key Q5 = A. Stray answer_area removed from the MCQ. |
| ms12025std102 | S1 (A63) | fixed | 2025 Std1 paper p.2: four distance–time graph panels cropped per-option. Rise–flat–fall → B. MG 2025 Std1 key Q2 = B. |
| ms12025std103 | S1 (A63) | fixed | 2025 Std1 paper p.3: network diagram cropped into stem (vertices A–F). Degrees counted from diagram: B has degree 4 → B. MG key Q3 = B. (Std2 twin `2025std2q1` removed as duplicate.) |
| ms12025std106 | S1 (A63) | fixed | 2025 Std1 paper p.5: weighted towns network cropped into stem. Kruskal selection 4, 5, 5, 6, 9 → largest MST edge 9 → C. MG key Q6 = C. |
| ms12025std107 | S1 (A63) | fixed | 2025 Std1 paper p.5: die net cropped into stem (two faces show 2 dots of six faces). $P(2)=2/6=1/3$ → C. MG key Q7 = C. Mangled `rac{1}{}` option LaTeX replaced with `$\frac{1}{6}$` etc. |
| ms12025std108 | S1 (A63) | fixed | 2025 Std1 paper p.6: frequency histogram cropped into stem; four spinner circles cropped per-option. Frequencies ≈ Red 25 / White 50 / Green 10 / Yellow 15 match Spinner A. MG key Q8 = A. |
| ms12025std120 | S1 (A63) | fixed | 2025 Std1 paper pp.20–21: park map (grid, duck pond, scale bar 10 m, points A/B/C) cropped into parent stem. Parts (a)–(c) verbatim; MG p.9 answers 75 m / 106 m / 225° with garbled solution text replaced. |
| ms12023std116 | S2 (A63) | fixed | 2023 Std1 paper p.16: bank stem invented a tower/"distance x" task. Printed stem restored verbatim (120 m cliff, angle of depression 18°, boat) with cliff diagram cropped (single image; bank had the page image twice). MG p.8: $x = 120\tan72° \approx 369$ m. |
| ms22023std235 | S2 (A63) | fixed (+ missing ANSWER) | 2023 Std2 paper p.32 diagram shows side **AC = 12 m** (left side), angle A = 60°, B = 25° — the bank stem's "AB = 12 m" was wrong. Stem restored verbatim ("The diagram shows triangle ABC…") with triangle crop; bank's AB claim removed rather than relabelled. MG p.20 solution retained with LaTeX repaired: BC = 24.59 m, area = ½·12·24.59·sin95° ≈ **147 m²** (answer added). The audit's alternative 26.5 m² follows from the bank's mislabelled stem, not the printed diagram. |
| ms22023std238 | S2 (A63) | fixed (+ missing ANSWER) | 2023 Std2 paper p.35: z-table transcribed as a table block, normal-curve diagram cropped, koala stem verbatim. MG p.23 sample answer: 36.72, printed as "= 36 (accept 37 as well)". Bank now gives **37** by standard rounding of 36.72, with the MG proportion/probability steps transcribed. |
| std2_2024_q20 | S2 (A63) | fixed | 2024 Std2 paper p.14: annuity future-value table transcribed in full as a table block (was a page image; bank stem truncated mid-sentence). Parts (a)/(b) verbatim; MG p.5 worked solutions added: (a) $200 × 10.0266 = $2005.32; (b) $r=2\%$, $n=6$, $4500/6.4343 \approx 699.37 \to \$700$. Timing note: the printed table is the annuity-due table (period-1 factor $1+r$) and MG applies it directly; the audit's ordinary-annuity alternative ($710) was noted but the MG/table convention is authoritative for this paper. |
| std2_2024_q34 | S2 (A63) | fixed | 2024 Std2 paper p.28: container diagram cropped, stem restored verbatim. MG p.15 recomputed independently: sphere (2 hemispheres) ≈1661.9 cm² + cylinder (length 46 cm) ≈3323.8 cm² = 4985.7 cm² = **0.5 m²** to 1 d.p. The audit's 0.7 m² was not sustained against the MG arithmetic; the bank defect was the tautological solution and "$0.5 m^2" formatting, both replaced. |
| ms12025std124 | S2 (A63) | fixed | 2025 Std1 paper p.25 verbatim stem restored (sale price, $50 transfer, stamp duty $3 per $100 or part). Answer corrected **$769.63 → $835.31** (stamp duty $726; borrowed $24,976; interest $5,095.104; total $30,071.104 ÷ 36), matching the bank's own solution arithmetic and MG 2025 Std1 p.12 criteria. |
| 2025std2q33 | S2 (A63) | removed | Exact printed duplicate of `ms12025std124` (2025 Std2 Q33, paper p.29 = 2025 Std1 Q24, paper p.25, verified identical). Removed; survivor's answer fixed as above. (Its bank answer $770.62 was wrong for the same reason.) |
| 2025std2q35 | S2 (A63) | fixed | 2025 Std2 paper p.31: triangle PTA diagram cropped, stem verbatim. Bank solution was internally inconsistent (T = 144° yet P = 36°; TA = 43.05 m). MG p.17 method transcribed: angle at A = 36° (alternate angles), sin θ/75 = sin36°/51 → θ ≈ 60°, obtuse supplement ∠PTA = 120°, ∠TPA = 24°, TA = 51/sin36° × sin24° ≈ **35.29 m**. Answer replaced. |

No S1/S2 id is left as `action_required`: every item was either fixed from the printed paper/MG or removed as a verified exact duplicate. No material is suppressed in the source PDFs for this course.

## Other changes while touched (S3/S4 scope rule)

- `ms12022std105` key corrected A → C (see above; MG key + independent solve). It was an S4 page-image item in A62.
- `ms22023std203` (bees scatterplot, was S4 page-image-only): stem figure cropped and alt written; previously dropped by the generic usage rule, restored after review.
- `ms12020std102` (box plots) and `ms12020std106` (blood-pressure chart): essential stem figures restored as crops (generic usage rule had dropped them).
- `ms12025std105` (baker cost/revenue graph): graph crop restored alongside the transcribed equations already in the bank stem.
- `std2_2024_q21` (A63 S3, spreadsheet absent): printed spreadsheet transcribed as a table block in the parent stem (month 1 row given, month 2 blank), parts kept; answers verified ($5591.80 → $5593.64).
- `ms12023std105` (credit-card statement table was page-image only): statement transcribed as a table block.
- `ms12020std116`, `ms22021std206`, `ms22023std236`, `std2_2024_q24`: formula-only "crops" dropped — the formulas are already in the bank stems as text/equations (verified); no figure is needed.
- `std2_2024_q20`, `std2_2024_q5`: table crops dropped in favour of transcribed table blocks.
- Duplicate-removal survivors that were S1/S2 in their Std2 form (`ms12021std117`, `ms12020std121`) received the crops/verbatim stems their twins needed.

## Validation

- `scripts/audit_qbx.py --schema <skill import-schema.json>` on each staged year bundle: **clean (exit 0) for all 6 years** (62/58/38… assets per bundle; see staged counts in the build log below). Baseline shipped bundles had thousands of classification-format problems per year; those are resolved by the schema re-stamp described above.
- Build: `node scripts/build-template-bundles.mjs --course=mathematics-standard --force` from `frontend/` → `6 .qbx -> 1 .qb | 364 questions (628 nested) | 254 assets | 0 unclassified`. Top-level count 364 = 418 − 54 documented removals, as required.
- Placeholder grep over the rebuilt `course.json`: 0 hits for every banned phrase (list in the verification script output; `action_required` appears nowhere, including tags).
- Rebuilt-bundle spot checks: sampled figures present as assets and referenced (254 asset references, all resolve in the zip, no unreferenced assets except the zip directory entry); panel options are images with alt text; keys match MG (all 150 original MCQs compared; 1 correction); per-paper marks reconcile as tabled above; part marks sum to parents everywhere.
- All 214 automatically-usable stem crops and all panel crops were contact-sheet reviewed (28 sheets); alt texts were written from those views plus PDF text labels. Items needing crops beyond drawing clusters (stem-and-leaf plot, die net labels) are transcribed in text.

## What was NOT checked

- Non-MCQ bank solutions outside the S1/S2 set were not re-derived question-by-question; they were left as shipped where the audit rated them S3/S4 (including remaining legacy LaTeX garbles such as lost `\times`/`\frac` initials in untouched questions, and generic "correct option is X" MCQ solutions where the MG gives only the key letter). Per the assignment scope, S3/S4 were fixed only on touched questions or where trivially safe.
- Crops were reviewed on contact sheets, not pixel-inspected at full resolution for every asset; a few panel crops retain small slivers of neighbouring panels at their edges (cosmetic only — content is complete and legible).
- The skill schema (374 nodes) and the live template (421 nodes) have diverged; classification was re-stamped to the schema as instructed by the pipeline annex, which drops template-only codes finer than the schema for some questions (builder ancestor expansion still applies). Zero questions ended unclassified.
- No frontend build/tests were run (per assignment annex, the controller runs those centrally). The `.qb` is left uncommitted at `frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb`.

## Classification restore (2026-12-14)

Final-pass regression: 14 top-level questions carried topic/module-level
node_codes only (no syllabus dot point, `/-D\d+$/`). Restored from HEAD.

- Backup of pre-fix shipped .qb:
  `work/template-repair/mathematics-standard/mathematics-standard-pre-classification-fix.qb` (10,830,292 bytes).
- HEAD map: `git show HEAD:frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb`
  extracted binary-safely (Python subprocess; PowerShell redirection corrupts the zip),
  recursive walk of course.json, key = tuple path of (question_id or part_label),
  value = (node_codes, node_names). 715 entries, 0 without a dot code in HEAD.
- Working bundles: `work/template-repair/mathematics-standard/scratch/staged/*.qbx`
  (the set that produced the shipped 364-top bank; `scratch/working/` is the pre-removal 418 set).
  Patched copies in `work/template-repair/mathematics-standard/classification-restore/patched/`;
  only questions.json changed, all asset bytes byte-identical (sha256-checked), and a
  strip-node-fields deep-equality assert passed per bundle.
- Patched: 22 nodes (14 tops + 8 parts that carried their own topic-level codes and
  previously inherited a parent dot code from the builder). Unmatched: 0.
  Tops: ms12020std128, ms22020std207, ms22020std212, ms22020std237, ms12022std109,
  ms2202std212, ms2202std225, ms2202std235, ms22023std203, ms22023std205,
  ms22023std208, ms22023std225, std2_2024_q28, ms12025std122.
  Parts: ms22020std219-a, ms22020std227-a, ms22020std234-a, ms22020std234-b,
  ms22021std238-a, ms22023std224-a, ms22023std232-b, ms22023std234-b.
- Rebuild (from frontend/):
  `node scripts/build-template-bundles.mjs --course=mathematics-standard --force`
  -> `6 .qbx -> 1 .qb | 364 questions (628 nested) | 254 assets | 0 unclassified | 10831343 bytes`.
  Staged .qbx consumed by the builder; none left in the template dir.
- Verification: tops unchanged at 364 (order preserved);
  `python work/template-repair/verify_slug.py mathematics-standard` -> placeholder_hits=0,
  action_required_tagged=0, MCQ keys A33/B31/C31/D32;
  dot-scan (equivalent script form of the prescribed one-liner;
  `classification-restore/dotscan.py`) -> NO-DOTPOINT: 0.
  Diff vs backup: exactly the 22 patched nodes differ, in node_codes/node_names/node_ids
  only; course, stimuli, question order and all 254 asset bytes identical.
- Note: one mis-staged builder run initially produced an empty .qb (wrong relative
  staging path from the frontend workdir); it was immediately overwritten by the
  correct scoped rebuild above and the result verified against the backup as described.
  Shipped path: `frontend/public/templates/hsc/mathematics-standard/mathematics-standard.qb`
  (uncommitted, per assignment).
