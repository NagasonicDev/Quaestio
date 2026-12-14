# Hospitality template repair — 2026-12-13

Course: Hospitality (`hospitality`). Shipped bundle rebuilt at `frontend/public/templates/hsc/hospitality/hospitality.qb` (uncommitted).
Audit assignment A21 (`docs/template-audit-2026-12-13.md`, `work/template-audit/findings/A21.txt`).

## Method / pipeline path taken

- Scratch only in `work/template-repair/hospitality/` (backup of shipped bundle: `hospitality.qb.bak`; extracted paper/MG page text in `pages/`; page renders in `render/`; figure crops in `assets_crop/`). No other template touched by this repair.
- Per-year `.qbx` in `imports/hospitality/hsc/` total **271** questions (2020:45, 2021:46, 2022:46, 2023:46, 2024:43, 2025:45) vs shipped **228** — they do **not** reconcile exactly (43 ids in imports are absent from shipped: 42 Kitchen Operations duplicates of Food and Beverage questions in the same year, plus `hosp2022fb_q22`). Per pipeline annex, the shipped `.qb` `course.json` was therefore split into per-year `.qbx` files in scratch (`{year}-hsc-hospitality.qbx`, `questions.json` only, no shipped assets existed — shipped bundle had `includes.images=false` and zero assets), repaired there, staged into `frontend/public/templates/hsc/hospitality/`, and rebuilt with `node scripts/build-template-bundles.mjs --course=hospitality --force` from `frontend/`.
- Incident note: an initial build was run before staging (relative-path error from the wrong working directory) and replaced the bundle with an empty one; the pre-repair backup was immediately restored (verified 228 questions) and the build was then re-run correctly with all six year files staged. Final bundle verified below (212 questions).

## Source inventory (`exams/hospitality/`, 24 PDFs, no stimulus booklets or audio)

- 2020: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- 2021: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- 2022: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- 2023: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- 2024: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- 2025: Food and Beverage paper + marking guide; Kitchen Operations and Cookery paper + marking guide (file names in `exams/hospitality/`; 2022–2025 papers are the large-print `vet` papers, MGs all present). Every paper prints Total marks: 80 (Section I 15 + Section II 35 + Section III 15 + Section IV 15), verified on page 1 of all 12 papers.
- Marking guides: `*-mg.pdf` for all 12 papers. Section I answer key is page 1 of each MG (Q1–15); keys were parsed from page 1 and cross-checked against the rendered page for the table/image questions.
- `imports/hospitality/hsc/`: six per-year `.qbx` (271 questions total, see above). Used only for inventory/reconciliation; repairs were applied to the split of the shipped bundle per annex.

## Counts before/after vs printed totals

Printed total per paper = 80 marks. Shipped baseline already omitted many Kitchen Operations questions that duplicate Food and Beverage questions in the same year (the 271→228 imports→shipped reduction above), so Kitchen Operations stream sums are below 80 before this repair; this repair removes a further 16 exact duplicates (below). Pre-existing Food and Beverage shortfalls in shipped (2022 Section III Q22 absent; 2024 Q12/Q23 absent) are not S1/S2 ids in the shipped bank and were not restored (out of annex scope: after-count must equal before − documented removals).

| Stream-paper | Before n | Before marks | After n | After marks | Printed |
|---|---:|---:|---:|---:|---:|
| 2020fb | 23 | 80 | 23 | 80 | 80 |
| 2020ko | 16 | 53 | 13 | 43 | 80 |
| 2021fb | 23 | 80 | 23 | 80 | 80 |
| 2021ko | 18 | 55 | 13 | 47 | 80 |
| 2022fb | 22 | 62 | 22 | 62 | 80 |
| 2022ko | 12 | 30 | 12 | 30 | 80 |
| 2023fb | 23 | 80 | 23 | 80 | 80 |
| 2023ko | 16 | 47 | 13 | 44 | 80 |
| 2024fb | 21 | 73 | 21 | 73 | 80 |
| 2024ko | 16 | 47 | 13 | 44 | 80 |
| 2025fb | 23 | 80 | 23 | 80 | 80 |
| 2025ko | 15 | 44 | 13 | 42 | 80 |
| **Total (12 papers)** | **228** | **731** | **212** | **705** | **960** |

Removed marks: 14 one-mark MCQs + `hosp2021ko_q16` (4) + `hosp2020ko_q17` (8) = 26 marks, all exact duplicates retained once under the Food and Beverage id.

## MCQ key distribution

- Before: `A 155 / B 0 / C 0 / D 0` (all 155 MCQs keyed A).
- After (141 surviving MCQs, all keyed per marking guide after independent solving): `A 38 / B 36 / C 33 / D 34`. Programmatic check on the rebuilt `course.json`: every surviving MCQ’s single correct option equals its marking-guide key (0 mismatches); shipped option order was also verified against the printed papers for all non-table MCQs (only footer-garbage tails differed, now cleaned).

## What was fixed

1. **Re-keyed every MCQ** (141 survivors): `is_correct`, `answer` letter and marking criteria (`1 mark: identifies the correct option.`) set from the MG Section I key (MG p.1 per paper), after independently solving each question from its stem/options (and from the printed page for table/image items). Where the audit letter differed from the MG (2020 Kitchen Q7: audit C peanut oil vs MG D canola oil; 2024 Food and Beverage Q13: audit C texturise vs MG D distribute crema), the MG key was retained as defensible and the question flagged `action_required` (see Flagged).
2. **Rebuilt the 12 destroyed table-option MCQs** from the rendered paper pages (see S1 table below): full table transcribed as a `table` block in the body, each row’s choice given as its own text option (`Column: value; Column: value`). Destroyed `(option)` placeholders removed (0 remaining).
3. **Cropped and attached 6 figure assets** (300 dpi page crops, alt text written from the crop): `hosp2020fb_q8_coffee_cups` (labelled coffee-cup diagrams), `hosp2021fb_q4_equipment` (zester + beverage strainer), `hosp2021ko_q4_utensils` (zester + mandolin), `hosp2021fb_q11_menu` (menu card), `hosp2023fb_q5_glassware` (highball + martini glasses), `hosp2025ko_q7_cuts` (three precision-cut panels). Each is declared in the question `assets[]` with bare-id `asset_path` in an `image` block.
4. **Cleaned page-footer garbage appended to MCQ option D** (and any in MCQ bodies) on every touched MCQ: answer-booklet headers, `HIGHER SCHOOL CERTIFICATE EXAMINATION`, centre/barcode numbers and `2658x` codes truncated/stripped. Also removed OCR garbage from rebuilt stems (`two coffe e cups`, `M e n u`).
5. **Deduped exact Food/KO duplicates** (16 removals, table below): Kitchen Operations copy removed, Food and Beverage copy survives with its id unchanged. All other surviving ids unchanged; no ids added.

## Removals (exact duplicates, KO copy removed)

| Removed id | Surviving id | Reason |
|---|---|---|
| `hosp2020ko_q9` | `hosp2020fb_q9` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2020ko_q13` | `hosp2020fb_q13` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2020ko_q17` | `hosp2020fb_q17` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2021ko_q5` | `hosp2021fb_q5` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2021ko_q6` | `hosp2021fb_q6` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2021ko_q11` | `hosp2021fb_q11` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2021ko_q15` | `hosp2021fb_q15` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2021ko_q16` | `hosp2021fb_q16` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2023ko_q9` | `hosp2023fb_q9` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2023ko_q13` | `hosp2023fb_q13` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2023ko_q15` | `hosp2023fb_q15` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2024ko_q8` | `hosp2024fb_q8` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2024ko_q11` | `hosp2024fb_q11` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2024ko_q15` | `hosp2024fb_q15` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2025ko_q11` | `hosp2025fb_q11` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |
| `hosp2025ko_q12` | `hosp2025fb_q12` | Exact duplicate (same stem, options/parts and marks; only footer codes differed) in the same year’s other stream paper |

Note on near-duplicates retained: `hosp2024fb_q2` / `hosp2024ko_q2` (rotated menu) differ in printed wording (`every week` vs `each week`) and are not exact duplicates; both retained, each keyed per its own MG (both B).

## Disposition table — S1 (16)

| id | Disposition | New key / evidence |
|---|---|---|
| `hosp2020fb_q8` | fixed | Key B (MG). table + coffee-cup diagram rebuilt; asset hosp2020fb_q8_coffee_cups; source 2020 Food and Beverage paper p.4. Independently confirmed from diagram/table. |
| `hosp2021fb_q4` | fixed | Key A (MG). table + equipment drawings rebuilt; asset hosp2021fb_q4_equipment; source 2021 Food and Beverage paper p.3. Independently confirmed from diagram/table. |
| `hosp2021ko_q4` | fixed | Key A (MG). table + utensil drawings rebuilt; asset hosp2021ko_q4_utensils; source 2021 Kitchen Operations and Cookery paper p.3. Independently confirmed from diagram/table. |
| `hosp2023ko_q12` | fixed | Key B (MG). table rebuilt (cutting-board colours); source 2023 Kitchen Operations and Cookery paper p.5. Independently confirmed from diagram/table. |
| `hosp2024fb_q14` | fixed | Key D (MG). table rebuilt; 3:1 of 700 mL = 525/175 mL; source 2024 Food and Beverage paper p.6. Independently confirmed from diagram/table. |
| `hosp2024ko_q3` | fixed | Key A (MG). table rebuilt (garnish/sauce); source 2024 Kitchen Operations and Cookery paper p.2. Independently confirmed from diagram/table. |
| `hosp2024ko_q12` | fixed | Key C (MG). table rebuilt (steak/chips/gravy equipment); source 2024 Kitchen Operations and Cookery paper p.4. Independently confirmed from diagram/table. |
| `hosp2024ko_q13` | fixed | Key A (MG). table rebuilt (stewing/poaching/steaming foods); source 2024 Kitchen Operations and Cookery paper p.5. Independently confirmed from diagram/table. |
| `hosp2025fb_q4` | fixed | Key D (MG). table rebuilt (mocktail measuring equipment); source 2025 Food and Beverage paper p.2. Independently confirmed from diagram/table. |
| `hosp2025fb_q10` | fixed | Key C (MG). table rebuilt (Arabica/Robusta); source 2025 Food and Beverage paper p.4. Independently confirmed from diagram/table. |
| `hosp2025fb_q14` | fixed | Key A (MG). table rebuilt (act/regulation/code/standard); source 2025 Food and Beverage paper p.5. Independently confirmed from diagram/table. |
| `hosp2025ko_q7` | fixed | Key B (MG). table + precision-cut panels rebuilt; asset hosp2025ko_q7_cuts; source 2025 Kitchen Operations and Cookery paper p.3. Independently confirmed from diagram/table. |
| `hosp2021fb_q11` | fixed | Key D (MG). menu image cropped and attached; asset hosp2021fb_q11_menu (fixed-price 2/3-course menu = table d’hôte); source 2021 Food and Beverage paper p.5. |
| `hosp2023fb_q5` | fixed | Key A (MG). glassware diagram cropped and attached; asset hosp2023fb_q5_glassware (tall tumbler + conical martini glass); source 2023 Food and Beverage paper p.3. |
| `hosp2021ko_q11` | removed | removed — exact duplicate of hosp2021fb_q11 |
| `hosp2021fb_q13` | action_required | action_required — printed paper (2021 Food and Beverage p.6) options are Fish/Cream/Potatoes/Canned tomatoes: no poultry option exists in the source; MG key B (Cream) retained and flagged, not silently replaced |

## Disposition table — S2 wrong key (86)

| id | Disposition | New key (MG p.1) |
|---|---|---|
| `hosp2020fb_q1` | fixed — rekeyed A→B | B |
| `hosp2020fb_q3` | fixed — rekeyed A→D | D |
| `hosp2020fb_q4` | fixed — rekeyed A→B | B |
| `hosp2020fb_q5` | fixed — rekeyed A→C | C |
| `hosp2020fb_q6` | fixed — rekeyed A→D | D |
| `hosp2020fb_q10` | fixed — rekeyed A→B | B |
| `hosp2020fb_q11` | fixed — rekeyed A→C | C |
| `hosp2020fb_q12` | fixed — rekeyed A→D | D |
| `hosp2020fb_q13` | fixed — rekeyed A→C | C |
| `hosp2020fb_q15` | fixed — rekeyed A→C | C |
| `hosp2020ko_q2` | fixed — rekeyed A→C | C |
| `hosp2020ko_q7` | fixed — rekeyed A→D + `action_required` (flagged below) | D |
| `hosp2020ko_q10` | fixed — rekeyed A→B | B |
| `hosp2020ko_q11` | fixed — rekeyed A→D | D |
| `hosp2020ko_q12` | fixed — rekeyed A→B | B |
| `hosp2020ko_q13` | removed — exact duplicate of `hosp2020fb_q13` | (survivor keyed C) |
| `hosp2021fb_q3` | fixed — rekeyed A→C | C |
| `hosp2021fb_q5` | fixed — rekeyed A→D | D |
| `hosp2021fb_q7` | fixed — rekeyed A→D | D |
| `hosp2021fb_q8` | fixed — rekeyed A→D | D |
| `hosp2021fb_q9` | fixed — rekeyed A→B | B |
| `hosp2021fb_q10` | fixed — rekeyed A→D | D |
| `hosp2021fb_q12` | fixed — rekeyed A→C | C |
| `hosp2021fb_q14` | fixed — rekeyed A→C | C |
| `hosp2021ko_q5` | removed — exact duplicate of `hosp2021fb_q5` | (survivor keyed D) |
| `hosp2021ko_q7` | fixed — rekeyed A→C | C |
| `hosp2021ko_q8` | fixed — rekeyed A→D | D |
| `hosp2021ko_q9` | fixed — rekeyed A→D | D |
| `hosp2022fb_q3` | fixed — rekeyed A→B | B |
| `hosp2022fb_q4` | fixed — rekeyed A→D | D |
| `hosp2022fb_q5` | fixed — rekeyed A→C | C |
| `hosp2022fb_q7` | fixed — rekeyed A→B | B |
| `hosp2022fb_q9` | fixed — rekeyed A→C | C |
| `hosp2022fb_q11` | fixed — rekeyed A→D | D |
| `hosp2022fb_q12` | fixed — rekeyed A→C | C |
| `hosp2022fb_q15` | fixed — rekeyed A→B | B |
| `hosp2022ko_q3` | fixed — rekeyed A→D | D |
| `hosp2022ko_q6` | fixed — rekeyed A→B | B |
| `hosp2022ko_q7` | fixed — rekeyed A→D | D |
| `hosp2022ko_q9` | fixed — rekeyed A→C | C |
| `hosp2023fb_q1` | fixed — rekeyed A→C | C |
| `hosp2023fb_q2` | fixed — rekeyed A→C | C |
| `hosp2023fb_q3` | fixed — rekeyed A→B | B |
| `hosp2023fb_q4` | fixed — rekeyed A→D | D |
| `hosp2023fb_q6` | fixed — rekeyed A→C | C |
| `hosp2023fb_q9` | fixed — rekeyed A→C | C |
| `hosp2023fb_q11` | fixed — rekeyed A→D | D |
| `hosp2023fb_q14` | fixed — rekeyed A→B | B |
| `hosp2023ko_q1` | fixed — rekeyed A→D | D |
| `hosp2023ko_q3` | fixed — rekeyed A→D | D |
| `hosp2023ko_q5` | fixed — rekeyed A→C | C |
| `hosp2023ko_q7` | fixed — rekeyed A→B | B |
| `hosp2023ko_q9` | removed — exact duplicate of `hosp2023fb_q9` | (survivor keyed C) |
| `hosp2023ko_q14` | fixed — rekeyed A→B | B |
| `hosp2024fb_q2` | fixed — rekeyed A→B | B |
| `hosp2024fb_q4` | fixed — rekeyed A→D | D |
| `hosp2024fb_q5` | fixed — rekeyed A→B | B |
| `hosp2024fb_q8` | fixed — rekeyed A→B | B |
| `hosp2024fb_q9` | fixed — rekeyed A→D | D |
| `hosp2024fb_q10` | fixed — rekeyed A→B | B |
| `hosp2024fb_q11` | fixed — rekeyed A→C | C |
| `hosp2024fb_q13` | fixed — rekeyed A→D + `action_required` (flagged below) | D |
| `hosp2024ko_q2` | fixed — rekeyed A→B | B |
| `hosp2024ko_q4` | fixed — rekeyed A→B | B |
| `hosp2024ko_q5` | fixed — rekeyed A→D | D |
| `hosp2024ko_q6` | fixed — rekeyed A→C | C |
| `hosp2024ko_q8` | removed — exact duplicate of `hosp2024fb_q8` | (survivor keyed B) |
| `hosp2024ko_q10` | fixed — rekeyed A→B | B |
| `hosp2024ko_q11` | removed — exact duplicate of `hosp2024fb_q11` | (survivor keyed C) |
| `hosp2025fb_q1` | fixed — rekeyed A→C | C |
| `hosp2025fb_q5` | fixed — rekeyed A→B | B |
| `hosp2025fb_q6` | fixed — rekeyed A→C | C |
| `hosp2025fb_q7` | fixed — rekeyed A→C | C |
| `hosp2025fb_q8` | fixed — rekeyed A→D | D |
| `hosp2025fb_q9` | fixed — rekeyed A→B | B |
| `hosp2025fb_q11` | fixed — rekeyed A→B | B |
| `hosp2025fb_q12` | fixed — rekeyed A→D | D |
| `hosp2025fb_q13` | fixed — rekeyed A→B | B |
| `hosp2025fb_q15` | fixed — rekeyed A→B | B |
| `hosp2025ko_q2` | fixed — rekeyed A→B | B |
| `hosp2025ko_q3` | fixed — rekeyed A→D | D |
| `hosp2025ko_q4` | fixed — rekeyed A→C | C |
| `hosp2025ko_q6` | fixed — rekeyed A→C | C |
| `hosp2025ko_q11` | removed — exact duplicate of `hosp2025fb_q11` | (survivor keyed B) |
| `hosp2025ko_q12` | removed — exact duplicate of `hosp2025fb_q12` | (survivor keyed D) |
| `hosp2025ko_q15` | fixed — rekeyed A→D | D |

## Disposition table — S2 ambiguous (11)

| id | Disposition | New key (MG p.1) |
|---|---|---|
| `hosp2020ko_q14` | fixed — rekeyed to MG key, flagged `action_required` | A |
| `hosp2021fb_q15` | fixed — rekeyed to MG key, flagged `action_required` | D |
| `hosp2021ko_q15` | removed — exact duplicate of `hosp2021fb_q15` | (survivor keyed D) |
| `hosp2022fb_q13` | fixed — rekeyed to MG key, flagged `action_required` | D |
| `hosp2022fb_q14` | fixed — rekeyed to MG key, flagged `action_required` | B |
| `hosp2022ko_q12` | fixed — rekeyed to MG key, flagged `action_required` | B |
| `hosp2023fb_q7` | fixed — rekeyed to MG key, flagged `action_required` | D |
| `hosp2024fb_q1` | fixed — rekeyed to MG key, flagged `action_required` | B |
| `hosp2024fb_q15` | fixed — rekeyed to MG key, flagged `action_required` | C |
| `hosp2024ko_q15` | removed — exact duplicate of `hosp2024fb_q15` | (survivor keyed C) |
| `hosp2025ko_q8` | fixed — rekeyed to MG key, flagged `action_required` | C |

## Additional wrong keys found beyond the audit S2 list (rekeyed the same way)

Eight shipped MCQs are non-A in their MGs but were not enumerated in A21’s S2 lists (all independently solved; MG keys confirmed except where flagged): `hosp2020fb_q7` (B, flagged), `hosp2020fb_q9` (C, flagged), `hosp2020ko_q9` (C — removed as duplicate of `hosp2020fb_q9`), `hosp2021ko_q10` (B, jardinière 20×4×4 mm), `hosp2022fb_q1` (D, flagged), `hosp2022fb_q2` (C, flagged), `hosp2022ko_q8` (C, jardinière dimensions), `hosp2023fb_q12` (C, long macchiato double shot). All other surviving MCQs already had the MG key A and are unchanged in letter (criteria/footer cleanup only where applicable).

## Flagged `action_required` (16 survivors; MG key retained, exactly one correct option shipped because the bundle builder requires it)

- `hosp2020fb_q7` (key B): Linen service to a café: MG key B (Internal). Independent reading leans External for an off-site supplier; MG key retained as defensible in syllabus usage, flagged.
- `hosp2020fb_q9` (key C): Food-poisoning immediate response: MG key C (NSW Food Authority) retained; Local council (A) also arguable for first inspection, flagged.
- `hosp2020ko_q14` (key A): Blind baking: MG key A (apple pie) retained; New York cheesecake crust (D) is also commonly blind-baked, flagged.
- `hosp2020ko_q7` (key D): Deep-frying fat: MG key D (canola oil) retained; peanut oil (C, audit’s letter) is also a high-smoke-point frying oil, flagged.
- `hosp2021fb_q13` (key B): Campylobacter (S1): printed options Fish/Cream/Potatoes/Canned tomatoes (2021 FB paper p.6) contain no poultry; MG key B retained, flagged as a defective printed item.
- `hosp2021fb_q15` (key D): Occupational licensing list: MG key D retained (food safety/RSA/gaming are the hospitality occupational licences); flagged per audit ambiguity note. Footer garbage in option D cleaned.
- `hosp2022fb_q1` (key D): Hand-washing legal requirement: MG key D (designated sink in kitchen) retained; non-hand-operated taps (A) also appear in food-premises requirements, flagged.
- `hosp2022fb_q13` (key D): Interrelationship between sectors: MG key D (RSL + hotel package) retained; hotel promoting tourist attractions (A) also spans sectors, flagged.
- `hosp2022fb_q14` (key B): HACCP control measure: MG key B (purchasing from approved supplier) retained as the intended preventive control, flagged per audit.
- `hosp2022fb_q2` (key C): Steamed-milk coffee styles: MG key C (flat white + mocha) retained; mocha + latte (A) also use steamed milk in general usage, flagged.
- `hosp2022ko_q12` (key B): Blanc roux sauces: MG key B (mornay/cream/béchamel) retained — technically unique (velouté in A is blond-roux based); flagged per audit.
- `hosp2023fb_q7` (key D): “Covers”: MG key D (guests served per service period) retained; seats in restaurant (A) is the other common industry usage, flagged.
- `hosp2024fb_q1` (key B): Refrigerated range: MG key B (0–5°C) retained as the taught range, flagged per audit.
- `hosp2024fb_q13` (key D): Swirling milk coffee: MG key D (distribute the crema) retained; texturise (C, audit’s letter) also arguable, flagged.
- `hosp2024fb_q15` (key C): Risk hierarchy order: MG key C retained as best sequence; flagged per audit. Footer garbage in option D cleaned.
- `hosp2025ko_q8` (key C): Sanitising planetary-mixer attachments: MG key C (hot rinse ≥80°C) retained as the heat-sanitise statement, flagged per audit.

## Validation

- Pre-staging `scripts/question_import/audit_qbx.py` (skill schema `.opencode/skills/hospitality-question-import/import-schema.json`) on each repaired year bundle, baseline (unmodified split of shipped) vs after. **Non-node problems: 1–4 per year before → 0 after in every year** (fixed: MCQ criterion allocation `mark:` → `1 mark:`, MCQ option-D page furniture, bundle `export_schema_version`). All remaining audit problems are the pre-existing node-drift class present verbatim in the shipped baseline: shipped classifications use the live template node tree (426 nodes, codes/ids regenerated) whereas the skill schema snapshot renumbers 20 dot-point codes and 149 ids, so `node_ids[i] is not the id of node_codes[i]`, `unknown node code` (14 codes used) and some `node_names` path mismatches fire against the stale snapshot. Classifications were deliberately not churned: the bundle builder remaps by code/name against the template tree and reported `0 unclassified`.
- Build (from `frontend/`): `hospitality: 6 .qbx -> 1 .qb | 212 questions (321 nested) | 6 assets | 0 unclassified`. After-count 212 = 228 − 16 documented removals ✓.
- Placeholder grep on rebuilt `course.json` question data (excluding `tags[]`): `ACTION_REQUIRED`, `preserved in packaged`, `not retained`, `must be attached`, `Solve the printed mathematical problem`, `Printed subquestion`, `[Figure`, `(image in original exam)`, `(option)` — **0 hits each**.
- Spot checks on rebuilt bundle: all surviving MCQ keys programmatically equal MG p.1 keys (0 mismatches); 12 rebuilt tables present as `table` blocks with text options; 6 image assets present under `assets/` and referenced by bare-id `asset_path`; surviving question ids identical to shipped minus the 16 removals (no added/renamed ids).

## Not checked / out of scope

- S3 items (missing leaf answers, wrong composite marks, truncated model answers) and S4 items (page-footer garbage and flattened tables in untouched short/extended-response questions, e.g. Q18/Q21/Q22 composites): not repaired except where the same question was rekeyed/deduped (MCQ footer cleanup, `hosp2020ko_q17`/`hosp2021ko_q16` removals).
- Questions absent from the shipped baseline but present in printed papers/imports (e.g. `hosp2022fb_q22`, `hosp2024fb_q12`, `hosp2024fb_q23`, and the 43 imports-only ids): not restored — restoring would break the annex count rule (after = before − removals) and they are not S1/S2 ids in the shipped bank.
- Node classification renumbering drift between the skill schema snapshot and the live template tree (see Validation): pre-existing, untouched.
- Frontend production build/tests and `work/template-audit/extract.py` rerun: not run (controller annex reserves these centrally / forbids them in-session). No audio/listening content exists in Hospitality.
- Independent solving was done from shipped stems/options plus printed-page renders for table/image items and a programmatic shipped-vs-paper option-order check; Section II–IV model answers were not re-transcribed (out of S1/S2 scope).

## Unresolved

- The 16 `action_required` items above (incl. the defective Campylobacter printed item, `hosp2021fb_q13`). Keys ship as the marking-guide keys (exactly one correct option, as the builder requires); a human reviewer should decide whether to retire or rewrite those items.
- Pre-existing shipped gaps vs printed totals (2022 and 2024 Food and Beverage, and Kitchen Operations duplicate omissions) remain as documented in the counts table.
