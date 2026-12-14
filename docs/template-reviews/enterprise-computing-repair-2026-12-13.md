# Enterprise Computing template repair — 2026-12-13

Scope note: this bank is tiny (12 top-level questions). Per controller instruction,
fixing the S3 defects in the same questions as the S1/S2 scope is in-scope here
and was done. No questions were removed.

## Inventory (step 1)

Recursive inventory of sources:

- `exams/enterprise-computing/` contains exactly two PDFs, no other years,
  stimulus booklets or audio files:
  - `2025-hsc-enterprise-computing.pdf` (11 pp) — despite the filename this is
    **"Enterprise Computing HSC 2025 – sample full mark responses"**, not the
    exam paper. It prints Q14, Q16, Q17, Q18, Q19, Q21, Q22 (part (b) only),
    Q23, Q24, Q25 each followed by a sample response. It omits Q15, Q20 and
    Q22(a) entirely.
  - `2025-hsc-enterprise-computing-mg.pdf` (18 pp) — 2025 HSC Marking
    Guidelines for Q1–Q25 plus mapping grid (p18).
- `imports/enterprise-computing/hsc/2025-hsc-enterprise-computing.qbx` — 1
  bundle, 12 questions (Q14–25), reconciles to the shipped bank (12 top-level).
  Used as the working set; a repaired copy was built in
  `work/template-repair/enterprise-computing/` and staged into
  `frontend/public/templates/hsc/enterprise-computing/` for the scoped build.
  Pre-build `.qb` backed up to `work/template-repair/enterprise-computing/backup-before.qb`.

Consequence: Q15, Q20 and Q22(a) have **no question-paper page in local
sources** (the sample-responses PDF omits them). Their stems were reconstructed
only from evidence in the marking guide (criteria + sample answers + answer
diagrams) and the shipped stem fragments corroborated by those guides; this
is flagged per question below. The actual 2025 HSC question paper PDF is not
in this repo (checked recursively).

## Counts reconciled against printed totals

Bank scope is Q14–Q25 only (Section II style extended/short responses).
Q1–Q13 were never shipped in this bank and were not added (out of scope).

| Year | Before (top-level) | After (top-level) | Parts | Marks before | Marks after | Printed/MG total |
|---|---|---|---|---|---|---|
| 2025 (Q14–25) | 12 | 12 | 10 | 63 | 63 | 63 (MG mapping grid p18: 3+2+4+4+4+3+3+4+3+3+5+2+3+3+4+5+8) |

Marks anomaly logged: sample-responses p3 header reads "Question 17 (8 marks)"
but its parts are 3+3 and the MG grid gives 6; bank kept 6 (3+3). Part marks
sum to container marks at every level (audit_qbx clean).

Assets before: 0. After: 2 (both MG sample-answer crops, see below).

## Disposition table (audit A16: S1 1, S2 0 top-level [ec202502-b subsumed], S3 3, S4 3)

| Question id | Severity | Disposition | Evidence / source page |
|---|---|---|---|
| ec202502 (Q15 a+b) | S1 (b S2 subsumed) | **Fixed** (no question removed; no `action_required` tag needed) | See detail below. MG p6 answer diagram + sample SQL. No paper page exists locally (sample-responses PDF omits Q15). |
| ec202510 (Q23 a/b) | S3 | **action_required retained** (rule-7 analogue: material exists only in the online exam) | Sample-responses p9: "(The data dashboard can be viewed on the 2025 Enterprise Computing HSC online exam.)" Dashboard image not in any local PDF; never invented. Stem cleaned of online-exam meta-text; solutions replaced with MG p15 sample answers verbatim. |
| ec202512 (Q25) | S3 | **action_required retained** (same rule) | Sample-responses p11: "(The slideshow can be viewed on the 2025 Enterprise Computing HSC online exam.)" Slideshow unseen; stem kept as printed text; answer replaced with MG p17 sample answer verbatim; production meta ("Stimulus (slideshow) not included offline…") removed from solution. |
| ec202505 (Q18) | S3 | **Fixed** | Setup transcribed into body (columns A–G, rows 3–7, lookup table A10:B12 Small 200/Medium 250/Large 300) from sample-responses p4 Sample 1 screenshots; answer formulas transcribed from the Sample 1 "Student input" screenshot (=VLOOKUP(C3,$A$10:$B$12,2); =IF(E3>=7,"20","0"); =IF(F3=20,D3*E3*0.8,D3*E3), copied down), cross-checked against MG p10 criteria. Worked example 200×7×0.8=1120 matches screenshot output. |
| ec202502, ec202503, ec202504, ec202509, ec202510 (S4) | S4 | **Fixed** | Garbled parent bodies (". Data science – relational database and SQL (HSC 2025)." etc.) replaced with the printed shared scenarios (sample-responses pp2, 3, 8, 9; Q15 schema from MG p6). Part bodies reduced to the printed part task only. |
| ec202508 (Q21) | clean (visual flag false positive, confirmed) | Improved | Facts fully inline in stem (confirmed). Solution now carries the MG p13 sample DFD as a cropped image asset (`ec202508_dfd`) with fine alt text, plus a full transcription of entities/processes/store/flows read from that diagram. |
| ec202501 (Q14), ec202503 (Q16), ec202504 (Q17), ec202506 (Q19), ec202507 (Q20), ec202509 (Q22), ec202511 (Q24) | clean / S4 parents | Improved (solutions) | "Model response…" meta solutions replaced with MG sample answers verbatim (MG pp5, 7–9, 12, 14, 16). Q19 answer additionally carries the MG p11 sample registration-screen crop (`ec202506_ui`) with alt text describing every labelled feature. Q20 has no paper page (sample-responses PDF omits it); stem corroborated by MG p12 criteria/sample, answer verbatim from MG. |

### ec202502 (Q15) detail — the S1

- Part (a) dropdowns: the MG answer is **present as an image** (MG p6), not
  blank — completed diagram shows Customers.CustID PK, Sales.SaleID PK,
  Sales.CustID FK, Sales.ProdID FK, Products.ProdID PK, and 1–∞ relationships
  Customers–Sales and Products–Sales. The interactive dropdown format cannot
  be reproduced in a text bank, so the task was converted (same precedent as
  the shipped Q18 spreadsheet conversion) to: identify each table's PK, the
  Sales FKs, and the two relationships — with the full schema transcribed in
  the parent body (Customers: CustID, FirstN, LastN, Email, Phone; Sales:
  SaleID, CustID, ProdID, SaleDate, Quantity, TotalCost; Products: ProdID,
  ProdN, Category, Price, Quantity), read directly from the MG p6 diagram.
  Nothing was invented; the unseen element that remains is only the original
  paper's exact stem wording (no paper page locally).
- Part (b): the spliced car-rental spreadsheet preamble (duplicated Q18 stem)
  was removed. Stem now asks for product name (ProdN), sale date (SaleDate),
  total cost (TotalCost) and customer last name (LastN) for Electronics sales
  before 17-01-2025 ordered by sale date ascending — field order matches the
  MG sample SELECT order, so the order contradiction flagged in the audit is
  gone, and ProdN/LastN now resolve to the transcribed schema. Solution is
  the MG p6 sample SQL verbatim (only spacing normalised: "ORDER BY").
  The date literal '17-01-2025' is reproduced verbatim from the MG; the
  leading 17 makes the DD-MM-YYYY reading unambiguous.
- Independent check: every element of the stem (joins, Category filter,
  SaleDate bound, ascending order, selected columns) appears in the MG
  sample query; no guide/solution disagreement found.

## Verification (scoped, per controller annex)

- `scripts/audit_qbx.py` on the repaired `.qbx` (course `import-schema.json`):
  **clean** — 12 top-level, 10 parts, 2 assets, no problems (baseline import
  bundle was also clean; defects were content meta-text, not structure).
- Scoped build: `node scripts/build-template-bundles.mjs --course=enterprise-computing --force`
  from `frontend/` → `enterprise-computing: 1 .qbx -> 1 .qb | 12 questions
  (22 nested) | 2 assets | 0 unclassified`. Staged `.qbx` deleted by the
  builder as designed. Count after (12) = before (12) − removals (0). ✓
- Placeholder grep on rebuilt `course.json` question data (ACTION_REQUIRED as
  text, 'preserved in packaged', 'not retained', 'must be attached',
  'Solve the printed mathematical problem', 'Printed subquestion', '[Figure',
  '(image in original exam)', plus 'Model response', online-exam meta phrases):
  **zero hits**. Only tolerated `action_required` occurrences are the tags on
  ec202510 and ec202512 (genuinely online-only dashboard/slideshow).
- Spot-checked rebuilt `course.json` directly: Q15 schema table + SQL, Q18
  setup table + formulas, both image assets present in the zip and referenced
  (`assets/ec202506_ui.png`, `assets/ec202508_dfd.png`), keys/solutions match
  MG samples, marks sum 63 with parts summing at every level.

## Unresolved (action_required, with exact evidence)

1. **ec202510 (Q23)** — data dashboard exists only in the 2025 HSC online
   exam (sample-responses p9 notice quoted above). Part (b) refers to
   "the visualisations used in the data dashboard provided". Stem and MG
   sample answers kept; dashboard image **not** invented or approximated.
   Unblock requires the dashboard image from the online exam.
2. **ec202512 (Q25)** — slideshow exists only in the 2025 HSC online exam
   (sample-responses p11 notice quoted above). Stem kept as printed; MG
   sample answer (which cites finance/healthcare examples) transcribed.
   Unblock requires the slideshow content to verify the stimulus examples.

## What was NOT checked

- The actual 2025 HSC question paper PDF is not in this repo; Q15, Q20 and
  Q22(a) stems could not be verified verbatim against paper pages (reconstructed
  from MG/shipped evidence only, flagged above). Any other year's paper: none exist locally.
- Q1–Q13 (MCQ etc.) are absent from the shipped bank by design/scope; their
  absence was noted, not repaired.
- `work/template-audit/extract.py` re-run and frontend production build/tests
  were **not** run (controller annex reserves these centrally); verification
  above is the scoped substitute (audit_qbx + scoped build + placeholder grep
  + direct course.json inspection).
- Classification node assignments were left as in the import bundle (scoped
  build reported 0 unclassified); nodes were not re-derived.
- The Q23 dashboard and Q25 slideshow were not viewed (unavailable offline);
  MG sample answers describing them were transcribed as-is.
