# Engineering Studies template repair — 2026-12-13

Target: `frontend/public/templates/hsc/engineering-studies/engineering-studies.qb` (rebuilt, uncommitted)
Audit assignments: A10, A11, A12 (`work/template-audit/findings/A10.txt`–`A12.txt`, summarised in `docs/template-audit-2026-12-13.md`)
Status: **S1/S2 repaired except 2 copyright-suppressed items kept `action_required`. No questions removed (253 → 253).**

## Skill source and pipeline path

- Skill (mandatory copy followed): `skills/templates/engineering-studies-question-import.skill` unzipped to
  `work/template-repair/engineering-studies/skill/` (`SKILL.md`, `WORKFLOW.md`, `import-schema.json`, `scripts/audit_qbx.py`, `scripts/crop.py` read in full).
  Also loaded the `question-schema` skill concepts (block types, asset pairing by bare id, parts carry no answer/solution on containers).
- Working set: **shipped-split path**. `imports/engineering-studies/hsc/*.qbx` (11 bundles, 276 tops) do **not** match the shipped 253:
  shipped is a strict subset (0 shipped-only ids; 23 import-only ids — see mapping below) and common ids differ in
  classification fields (`node_ids/node_codes/node_names` on all 253, `tags` on 140, `difficulty` on 127, `parts` on 43).
  The shipped `course.json` was therefore split into per-year `.qbx` bundles in `work/template-repair/engineering-studies/staged/`
  (`2015-hsc-engineering-studies.qbx` … `2025-…`, `questions.json` = `{export_schema_version:1, course_id, course_name, questions}`, stimuli carried in the 2015 bundle),
  with the 153 shipped asset files distributed byte-identical to their owning year (10 unreferenced files assigned to their import-owner year; the formulae-sheet stimulus asset to 2015).
  Pre-repair backup: `work/template-repair/engineering-studies/backup-before.qb`.
- Edits were made by unzipping/rezipping each staged `questions.json` (other members preserved) and adding cropped PNGs under `assets/<asset_id>.png`,
  declared in the owning question/part `assets[]` with the image block's `asset_path` set to the bare asset id. Figures were cropped from the printed papers
  with PyMuPDF at 200–220 dpi (auto-crop between stem and options for Section I, block-coordinate manual rects for Section II and failures), each crop read back and checked in montages.
- Pre-staging gate: `python work/template-repair/engineering-studies/skill/scripts/audit_qbx.py work/template-repair/engineering-studies/staged --schema work/template-repair/engineering-studies/skill/import-schema.json`
  (before: 10 problems; after: 5 problems, all untouched-legacy REVIEW — see below).
- Staging/rebuild (annex): staged copies in `frontend/public/templates/hsc/engineering-studies/` (11 files, filenames start with 4-digit year), then
  `node scripts/build-template-bundles.mjs --course=engineering-studies --force` from `frontend/`.
  Builder output: `11 .qbx -> 1 .qb | 253 questions (406 nested) | 226 assets | 0 unclassified`. Staged copies in `frontend/` were deleted by the builder as designed; the scratch `staged/` copies remain.
  `copy-hsc-bundles.mjs` was **not** run. Count check: **253 = 253 − 0 removals** ✓.

## Source inventory and year mapping

`exams/engineering-studies/` is nested and does **not** contain the shipped years:

| Location | Contents |
|---|---|
| `exams/engineering-studies/hsc/` | 2001–2014 HSC papers (`hsc-engineering-studies-<year>-qp-*.pdf`) + marking guides (`-ms-*.pdf`), 28 PDFs. **No shipped questions come from these years.** |
| `exams/engineering-studies/prelim/` | 10 preliminary/trial PDFs (2014–2025, various schools). Not shipped; not used. |
| `imports/engineering-studies/hsc/` | 11 `.qbx` bundles, 2015–2025 (276 tops). |
| **Shipped bank** | **2015–2025 HSC, 253 tops** (20 MCQs/yr in Section I plus a subset of Section II; see marks table). |

Because no 2015–2025 paper/marking-guide PDFs exist locally, the official NESA HSC exam packs for 2015–2025
(exam paper + marking guidelines per year, plus the 2017 Section II sample-answer booklet) were downloaded from
`nsw.gov.au/education-and-training/nesa/curriculum/hsc-exam-papers/engineering-studies/<year>` into
`work/template-repair/engineering-studies/sources-nesa/` (23 PDFs) and used as the printed sources. Every touched question was located
page-by-page in its printed paper (Section I Q1–Q20; Section II Q21–Q27) and its marking guide (Section I answer key p.1 of each MG; Section II sample answers/criteria by question/part).
No unshipped years were added. `source.original_question_no` in the shipped bank is `1` on essentially every question (import artefact); printed question numbers below were re-derived from the papers and are recorded in the disposition table — stored values were left unchanged except on rebuilt parts (ids are stable; no top-level id changed).

### Imports (276) vs shipped (253) mapping

- 23 import-only tops are **not** in the shipped bank and were not staged: 12 Section I MCQs with placeholder options
  (`3B5LZ9, NYOL3I, B9V8CW, 8YON1S, X5ACZR, 9NIBYZ, BHMED3, E56AAG, R53T8S, AK82HW, 6VRTYG, P44F6R`) removed by the conservative
  2026-12-12 review (`docs/template-reviews/09-engineering-studies.md`), and 11 Section II extended/short questions from 2015–2018
  (`V7FI5F, TWSD7Q, 5IPBYP, 9YZ6AO, OXL456, 31OKCQ, 7V3PT8, LN2FHP, P4KQ62, 83T0MK, YRTE4M`) whose import parts are stub/empty and which were never shipped.
  Their 10 asset files remain in the shipped zip unreferenced and were preserved byte-identical through this repair.
- That prior review also removed 10 nested stub parts (`GKV24P` ex-`BG767X`, `3E4DFG` ex-`NNUQ8S`, `53MUUZ` ex-`7172QP`, `B9PBHD` ex-`3XNNY7`, `4PPWIH`/`GEJON1` ex-`KIS00Q`, `CK0YC3`-series ex-`D8TV9M`, `8IOYJL` ex-`8XO66Q`, `PH39Y2` ex-`L9Y3WR`, `2U1IT7` ex-`9WWN0N` — ids as listed in that review).
  Parts belonging to S1/S2 tops (`3XNNY7` a, `D8TV9M` d, `KIS00Q` a/b, `8XO66Q` c) were restored from the printed paper + MG in this repair (new part ids `E21A00/E21AI0/E21AII`, `E24D00/E24DI0/E24DII`, `E22A00/E22AI0/E22AII/E22B00/E22BI0/E22BII`, `E26C00/E26CI0/E26CII`). The S3 tops' missing parts were left as REVIEW (below).

## Per-year marks reconciliation (printed paper = 100 marks every year: Section I 20×1 + Section II 80)

| Year | Printed | Imports (.qbx) | Shipped before | Rebuilt after | Gap explained |
|---|---:|---:|---:|---:|---|
| 2015 | 100 | 27 tops / 100 | 23 / 52 | 23 / 52 | 4 Section II questions (48 marks) in imports only, never shipped |
| 2016 | 100 | 27 / 100 | 23 / 52 | 23 / 52 | 4 Section II questions (48) imports-only |
| 2017 | 100 | 24 / 63 | 22 / 39 | 22 / 39 | Import bundle itself partial (37 marks never imported); 2 further Section II questions (24) imports-only/not shipped |
| 2018 | 100 | 23 / 55 | 22 / 43 | 22 / 43 | Import partial (45 never imported); 1 Section II question (12) imports-only |
| 2019 | 100 | 23 / 56 | 23 / 56 | 23 / 56 | Import partial (44 never imported); shipped = imports |
| 2020 | 100 | 27 / 100 | 25 / 98 | 25 / 98 | 2 placeholder MCQs removed pre-shipping (−2) |
| 2021 | 100 | 27 / 100 | 24 / 97 | 24 / 97 | 3 placeholder MCQs removed pre-shipping (−3) |
| 2022 | 100 | 22 / 43 | 20 / 41 | 20 / 41 | Import partial (57 never imported); 2 placeholder MCQs removed (−2) |
| 2023 | 100 | 27 / 100 | 26 / 99 | 26 / 99 | 1 placeholder MCQ removed pre-shipping (−1) |
| 2024 | 100 | 27 / 100 | 25 / 98 | 25 / 98 | 2 placeholder MCQs removed pre-shipping (−2) |
| 2025 | 100 | 22 / 43 | 20 / 41 | 20 / 41 | Import partial (57 never imported); 2 placeholder MCQs removed (−2) |

Top-level `marks` are unchanged by this repair (no top gained/lost marks). Parts now sum to their parent on every touched/restored question
(`3XNNY7` 5+3+3=11, `D8TV9M` 2+2+3+5=12, `KIS00Q` 5+6=11, `8XO66Q` 2+3+6=11, containers nested likewise).
Five untouched S3 tops still have missing parts and therefore do not sum — logged as REVIEW below, not altered.

## Reconciliation of audit overlaps (A10/A11/A12)

No question id appears in two assignments. `5YRMHH` is listed in A12 as both S1 (missing diagram) and S2 (key/solution conflict) — counted once here as an S1 top with its S2 defect fixed.
Six audit ids are **parts, not top-level questions**: `BCF0UZ` (part c of `NFJZU5`), `YC40L5` (part b of `8XO66Q`), `PCR47H` + `5EK0FZ` (parts b/c of `2589AY`), `8364Y4` (part c of `WGEUO3`), `DRC954` (part c of `K2ZETE`).
Dispositions below are given per audit id, fixed at the parent/top level where applicable. A11's "(13q)" multipart list enumerates 12 ids plus `KIS00Q` = 13 items (S1 distinct = 52 = 3 + 23 + 12 + 1 + 13 across A10/A11/A12 as listed).

## Disposition table — every S1/S2 id (63 ids: 52 S1 + 11 S2)

Source refs are printed paper/MG locations in the NESA PDFs (`work/template-repair/engineering-studies/sources-nesa/`).
"Figure" = cropped from the printed paper, attached in the owning body (MCQ stem or part body), fine alt text written from the crop.

### S1 — A10

| ID | Printed ref | Disposition |
|---|---|---|
| `1YPV4Z` | 2015 Q14, paper p.7; MG key Q14=C | **Fixed.** Spark-plug figure cropped and attached; misleading stem sentence ("M is the terminal that carries…") removed and printed stem restored; `action_required` tag and pattern-bearing notes removed. Key C retained (MG + independent solve: ceramic insulator needs resistivity + temperature stability). |
| `S32BTT` | 2017 Q5, paper p.3 | **`action_required` (kept).** Printed paper itself contains only the box "This material cannot be displayed, due to copyright issues." — no brass photomicrograph exists to crop. Bracketed "[Figure unavailable…]" placeholder text removed from the body; tag retained as the sole evidence marker. Key C (equiaxed) per MG Q5. |
| `6EL45O` | 2017 Q13, paper p.6 | **`action_required` (kept).** Same copyright box in the printed paper ("This material cannot be displayed, due to copyright issues.") — no Allen truss photograph exists to crop. Placeholder text removed; tag retained. Key D per MG Q13. |

### S1 — A11 multiple-choice (23), all figures cropped, keys re-verified against MG Section I key by printed Qn + independent solve

| ID | Printed ref | Disposition |
|---|---|---|
| `KLE8P6` | 2020 Q4, p.3 | Fixed. Windmill figure attached; dropped printed sentence restored to stem ("A mass of 80 grams is lifted a distance of 200 mm… What is the work done…?"). Key A (MG Q4=A). |
| `69L5FE` | 2020 Q11, p.6 | Fixed. Lamp/cable diagram (70°/50°, 5 m) attached. Key B (MG Q11=B). |
| `BZ24JZ` | 2020 Q14, p.7 | Fixed. Inclined-plane free-body diagram (W, P at φ, N, θ) attached. Key A (MG Q14=A). |
| `6UA6JR` | 2020 Q17, p.9 | Fixed. Stanchion photograph + Front/Side orthogonal drawing attached as one figure. Key B (MG Q17=B). |
| `VB5XD4` | 2020 Q18, p.10 | Fixed. Microstructures A→B diagram attached. Key D (MG Q18=D). |
| `QJ1OI0` | 2021 Q7, p.5 | Fixed. Truss joint diagram (Members 1/2/3, 200 kN) attached (manual rect). Key A (MG Q7=A). |
| `G03061` | 2021 Q8, p.6 | Fixed. Gear diagram (80T driving / 25T driven) attached. Key A (MG Q8=A). |
| `32FY3W` | 2021 Q10, p.7 | Fixed. Compression-moulding diagram attached. Key D (MG Q10=D). |
| `9NLA3Y` | 2021 Q12, p.8 | Fixed. Stress–strain diagram with 0.2% offset construction attached. Key C (MG Q12=C). |
| `4PCNS4` | 2021 Q14, p.9 | Fixed. I-beam pictorial (3000; 160; 30/140/30; 65/30/65) attached. Key B (MG Q14=B). |
| `N8WK20` | 2021 Q16, p.10 | Fixed. Two-transistor circuit diagram attached. Key A (MG Q16=A, OR). |
| `A1GCKU` | 2021 Q18, p.11 | Fixed. Scooter circuit (18 V; 2Ω+1Ω ∥ 3Ω; ammeter) attached. Key C (MG Q18=C). |
| `EEM9RX` | 2021 Q19, p.11 | Fixed. TO SCALE simply-supported beam with inclined F attached (manual rect). Key B (MG Q19=B, 14°). |
| `6YTR3P` | 2022 Q16, p.6 | Fixed. Diode circuit (12 V; 10Ω, 22Ω) attached. Key A (MG Q16=A). |
| `F4HXXN` | 2022 Q19, p.8 | Fixed. Compound gear train (15T/45T/15T/60T) attached. Key A (MG Q19=A). |
| `MI1U0N` | 2023 Q4, p.3 | Fixed. Four AS 1100 line types table-row attached (manual rect). Key C (MG Q4=C). |
| `LBU59N` | 2023 Q17, p.7 | Fixed. Three sectioned hole features (1/2/3) attached. Key C (MG Q17=C). |
| `WL86NJ` | 2023 Q19, p.9 | Fixed. Loaded truss diagram (A pin, D roller, force at C) attached. Key C (MG Q19=C, BE redundant). |
| `X64FGT` | 2023 Q20, p.10 | Fixed. Transition duct Top/Front views (1–a) attached. Key A (MG Q20=A, 69°). |
| `098L9I` | 2024 Q2, p.3 | Fixed. Load–extension curve (A/B/C/D) attached. Key D (MG Q2=D). |
| `2Z8L3J` | 2024 Q6, p.5 | Fixed. Shear-force diagram attached. Key D (MG Q6=D). |
| `HGG0PD` | 2024 Q7, p.6 | Fixed **and re-keyed C→A.** Cable cross-sections attached; independent solve (1 coaxial braided, 2 fibre-optic strands, 3 stranded high-voltage, 4 twisted pairs) agrees with MG key Q7=A, not the shipped C. Solution/marking rewritten. |
| `0SQQ2C` | 2024 Q8, p.6 | Fixed. Tapered-tube diagram (gauges A/B, low/high velocity) attached. Key B (MG Q8=B). |

### S1 — A11 multipart (12) + `KIS00Q`

| ID (printed Q) | Disposition |
|---|---|
| `F3DTJV` (2020 Q25) | Fixed. Rivet section (Metal A/B) into part b; Warren truss diagram (1.2 kN, 20 kN, 3 kN; A roller, B pin; member C) into part c. Part-c solution rewritten from MG Q25(c) working (ΣM_B → R_A=15.80 kN↑; joint ΣF_y → C=6.24 kN tension); the shipped solution's spurious "R_B=1128.5 kN" line removed. Answer (already correct) retained. |
| `R1TFFN` (2020 Q21) | Fixed. Logic circuit (AND A/B, OR C/D, final NOR→Z) into part b; Encabulator orthographic views + title block into part c. Shipped solution retained — it correctly records the MG note (MG p.3: printed NOR intended as NAND, full marks either way; with the printed NOR, Z=0 for all B,C). |
| `DRV5SE` (2020 Q26) | Fixed. Four figures attached: concrete-pad photo (a), yoke/turnbuckle photo (b), pin/axial-load photo (c), exploded pictorial with dimensions (d). |
| `RL2BUQ` (2020 Q27) | Fixed. Toggle-switch orthographic views (top/front/side, dims, arrow A) into part b. |
| `6X6OFW` (2021 Q22) | Fixed. Baseplate pictorial + given front/side views + dashed TOP VIEW box into part a; slope diagram (27.8 m / 250 m, A→B) into part d. Part c battery values verified against paper (0.078 W printed) — shipped working retained. |
| `27MTRI` (2021 Q24) | Fixed. Exploded drive-mechanism pictorial and the following-page partially sectioned assembly drawing (SCALE 1:1, arrow direction) both into part d. |
| `3XNNY7` (2022 Q21) | Fixed. Older/contemporary bus photographs into parent body; master-link pictorial (b) + orthogonal views on following page (b, p.13); pulley-system diagram (c). **Part (a) restored** (container 5 = (i) 2 toughened-glass manufacture + (ii) 3 curved-windscreen process) with MG Q21(a) sample answers/criteria. |
| `F0FS7M` (2022 Q22) | Fixed. Smart-watch photograph into parent body; orthogonal top/side views (SCALE 1:1, arrow A) into part d. False-positive "must be attached" phrase in part-c solution reworded ("must be linked"). |
| `431J6V` (2023 Q21) | Fixed. Wing-rib orthogonal views (aerofoil profile, two lightening holes, arrow) into part c. |
| `D8TV9M` (2023 Q24) | Fixed. Welded-component pictorial + partially completed microstructure diagram (Heat-affected zone) into part b; roller-coaster profile (A 55 m, B h) into part c with leaked working removed from its body. **Part (d) restored** (5 = (i) 2 NAND purpose + (ii) 3 truth table) with logic schematic on p.26, printed truth-table template (p.27) as the part body table, MG Q24(d) completed table as the answer. |
| `MK39MF` (2023 Q26) | Fixed. Bogie plate pictorial (10; 15; R30×2; 112) into part a; loaded truss diagram (82.5 kN @63°, 73.2 kN @60°, 1.1 t car, 12.5 t centre of mass, 2.5 kN wind) into part c. |
| `P2ZR8Y` (2023 Q27) | Fixed. Three figures into part b: pictorial portion (brackets/wheel/Front), exploded pictorial (nut→M40×4 bolt with dims), and given SECTION A–A + PARTIAL LEFT VIEW at SCALE 1:2 (p.37). |
| `KIS00Q` (2023 Q22) | Fixed — **whole question rebuilt** (was an empty parent). Part (a) restored ((i) 2 CCA replacement reasons, (ii) 3 justified weather-exposed material; MG Q22(a) samples/criteria). Part (b) restored ((i) 3 reactions R_L=440 N↑, R_R=860 N↑ with MG working, (ii) 3 SF/BM diagrams with ordinates: SF +440/−10/−860 N, BM max 880 N·m under child) with playground-structure diagram (2 m+2 m+1 m; 45 kg child, 85 kg adult) in the part-b container body. |

### S1 — A12 (9 MCQ + 3 multipart tops / 4 part ids)

| ID | Printed ref | Disposition |
|---|---|---|
| `1SSGUZ` | 2024 Q16, p.9 | Fixed. I-beam pictorial (LOAD; A/B/C/D dimensions) attached (manual rect); printed lead-in restored ("The load is then increased"). Key D (MG Q16=D). |
| `F0Q1CD` | 2024 Q20, p.11 | Fixed. 75×300 cross-section attached; printed data sentence restored (M=200 kN·m, I=168.75×10⁻⁶ m⁴). Key A (MG Q20=A). |
| `4CDDLR` | 2025 Q1, p.2 | Fixed. Turbofan inlet diagram attached. Key C (MG Q1=C). |
| `J4GZRL` | 2025 Q2, p.2 | Fixed. Grain-flow engine-part image attached. Key B (MG Q2=B). |
| `8F7DIA` | 2025 Q9, p.6 | Fixed. Aircraft-ascent diagram (angles a/b/c/d, flight path, horizon) attached (manual rect). Key D (MG Q9=D). |
| `0AST2Q` | 2025 Q13, p.8 | Fixed. Microstructure table top row (α/Pearlite; graphite flakes; Pearlite; Fe₃C/Pearlite) attached (manual rect). Key D (MG Q13=D). |
| `TC5MAE` | 2025 Q15, p.9 | Fixed. Data/carrier/modulated waveform strips attached. Key D (MG Q15=D, frequency-shift keying). |
| `1FEGK5` | 2025 Q19, p.11 | Fixed. Three orthographic views (top fan polygon, two triangles, end view) attached (manual rect). Key B (MG Q19=B). |
| `5YRMHH` | 2025 Q16, p.10 | Fixed (S1+S2). Simply-supported beam with point load at A attached. Key **A retained** (MG Q16=A); shipped solution (arguing B/max-max) and marking rewritten: BM maximum under the load, SF at its minimum (sign-change/discontinuity) at A. |
| `PCR47H` (part b of `2589AY`, 2024 Q22) | Fixed. Circuit diagram attached (12 V; 10 Ω series; 20 Ω ∥ 25 Ω). **Solution corrected**: shipped working wrongly paralleled all three resistors (and mis-added); correct working 20∥25=11.11 Ω, +10 = 21.11 Ω, I=0.57 A (final current coincidentally unchanged). |
| `5EK0FZ` (part c of `2589AY`) | Fixed. Drawn-to-scale truss attached (AB 250 N(C) @60°, 200 N at B, 150 N @30° at D, A pin/E roller). |
| `8364Y4` (part c of `WGEUO3`, 2024 Q23) | Fixed. Wi-fi router orthogonal drawing (Top/front/side, arrow, projection symbol) attached. |
| `DRC954` (part c of `K2ZETE`, 2024 Q27) | Fixed. Exploded towbar-hitch pictorial (dims, FRONT VIEW) into part c; hitch/pin pictorial also attached to part a (same stem figure). |

### S2 (11 ids)

| ID | Printed ref | Disposition |
|---|---|---|
| `98PMFW` | 2015 Q18, p.10 | **Key fixed A→B** (MG Q18=B; independent solve: controlled porosity is the oil reservoir for a self-lubricating bearing + near-net-shape low waste). Option flags, answer, solution and marking rewritten accordingly. |
| `BCF0UZ` (part c of `NFJZU5`, 2015 Q25) | MG Q25(c) sample working | **Ratio fixed.** Answer/solution now L=344.7 N, D=60.8 N, **L:D = 5.67:1**. (The MG sample answer as extracted prints the ratio inverted against its own cos/sin lines; the corrected order follows the MG's own working.) Existing wind-tunnel asset retained. |
| `8GT7G6` | 2019 Q18, p.9 | Marking fixed: was "48 J", now option A 12 J (400 N × 0.030 m average-force work), matching the shipped key A and MG Q18=A. Independent solve agrees. |
| `8NGQNP` | 2019 Q13, p.6 | Marking fixed: was "0.80", now option B 0.75 (MA = η·VR, VR=1, η=0.75), matching key B and MG Q13=B. Pre-existing `action_required` tag removed (figure was already present). |
| `232Q2J` | 2019 Q14, p.7 | Marking fixed: was "AM audio", now FM audio / MP2-or-MP4 video (option A), matching key A and MG Q14=A (Australian PAL sound carrier is FM). |
| `U17Z4K` | 2020 Q6, p.4 | Key D **verified** (MG Q6=D, potentiometer). Solution expanded to state why the single variable-resistor component is the intended answer over diode/capacitor/transistor. Audit ambiguity noted in log; MG-intended key retained per repair rule 5 (defensible, not silently re-keyed). |
| `R09BS9` | 2021 Q13, p.8 | Key A **verified** (MG Q13=A). Solution now states the implicit condition explicitly (identical aircraft, same speed/configuration/angle of attack → lift and drag scale with air density, hence less at 10 000 m). Printed paper has no diagram and states no AoA condition — audit ambiguity logged; MG key retained. |
| `TV8SNX` | 2022 Q9, p.4 | Key A **verified** (MG Q9=A, rapid prototyping). Option C ("models can be intricate") is a capability, not an advantage — shipped solution already argues this; retained unchanged. |
| `TDJH53` | 2023 Q16, p.7 | Fixed. Aircraft-climb diagram (6°, Mass 3T) attached; leaked incorrect working ("W=3×9.81… L=11D=33.8") removed from body. Key A retained (MG Q16=A; solution's g=10 basis matches the printed option values). |
| `A93VD0` (part d `T7H9JM`, 2023 Q25) | Paper p.29; MG Q25(d) | **Recomputed.** Ladder diagram attached (8 m at 60° to ground against smooth wall); leaked cancelling-cosines working removed from body; answer/solution corrected: R_wall = W·cos60°/(2·sin60°) = 33.9 N, N=117.6 N, **μ_min = 0.29** (was 0.50). |
| `YC40L5` (part b of `8XO66Q`, 2024 Q26) | Paper p.33; MG Q26(b) | Fixed. Encoding now defined in the stem ("Use 1 to represent a condition being met (acceptable level), 0 for below acceptable"), making the NOR truth table (110/100/010/001) unambiguous. **Part (c) of the same top also restored** (see S3 below). |

### S3/S4 fixed only where touched or trivially safe

| ID | Disposition |
|---|---|
| `8XO66Q` part c (S3, parent of S2 `YC40L5`) | **Restored**: container (6) with (i) 1 mark free-body diagram and (ii) 5 marks SF/BM diagrams across the wingspan, aircraft drawing (25 kg centre, 4×1.5 kg engines, lift at 1.5 m from tips, 3 m half-span) attached to the container body; MG Q26(c) criteria and computed ordinates (SF −14.7/+137.2/+122.5/−122.5/−137.2/+14.7/0 N; BM max ≈183 N·m at centre) as answer/solution. Parent-marking "1 marks" grammar normalised. |
| `672MLR` (S4 leak) | Leaked solution line removed from body (all data are in the stem text). Key D unchanged (MG 2023 Q6=D). |
| `QUGK63` (S4 leak) | Leaked MA working removed from body; rail-switch lever figure cropped from 2023 Q12 (p.5) and attached — without it the dimensions existed only in the leak. Key D unchanged (MG Q12=D). |
| `JNV9IW` (S4 missing pin diagram) | Bogie-pin figure cropped from 2023 Q10 (p.4; pin Ød through plates t, opposing P) and attached. Key C unchanged (MG Q10=C). |
| `476JHF` (S4, part b of `Z79D0E`) | g-inconsistency fixed: answer/solution rewritten consistently at g=9.8 → max pilot/passenger mass **219 kg** (was a mixed g=10/g=9.8 196.5 kg). |
| `4AQ9Q8` (S4) | Marking text fixed D/180 Ω → **C / 138 Ω** (matches shipped key C, solution, independent solve, and MG 2025 Q18=C). Body/options untouched. |

### Untouched S3/S4 — logged REVIEW, not altered (out of S1/S2 scope)

- Missing-part S3 tops whose parts now cause the only remaining `audit_qbx` problems (marks do not sum): `BG767X` (2020, part b steering missing, 11≠6), `NNUQ8S` (2021, part b bolted decking missing, 11≠5), `7172QP` (2021, part b truss missing, 12≠4), `L9Y3WR` (2025, part c bolted connection missing, 11≠5), `9WWN0N` (2025, part c winch/slipway missing, 12≠4).
- S3 referred-diagram parts: `T405OW` part d (DC motor circuit), `SXT52N` part d (4G/5G spectrum), `I375JH` (pier images), `G7XZF2` (orthogonal drawing/title block); S3 model-drawing answers `91YDL9, 7OZ8RZ, SQIJN0` (A10).
- S4 cosmetics: `YF58J7, QS9JXT, X6ISNO` flattened tables, `OI2AZF` option labels, `6M9J2M` marking description, `BMSNV5` parent stem (A10).
- 32 other pre-existing `action_required` tags (2015–2019 legacy) and the 3 remaining placeholder-pattern hits in untouched questions' `notes` (`65XPDJ, KHW45G, F1U59H`) were left untouched.

## Validation

- `audit_qbx.py` on staged bundles: **before** 10 problems (8 marks-sum incl. the 4 now-restored S1/S2 tops + KIS00Q empty ×2); **after** 5 problems, all in the untouched REVIEW list above. No errors on any touched question.
- Builder: `253 questions (406 nested) | 226 assets | 0 unclassified` (command above, scoped `--course=engineering-studies --force`).
- `python work/template-repair/verify_slug.py engineering-studies` (run by me on the rebuilt `.qb`):
  before: `tops=253 zip_assets=154 … placeholder_hits=10 action_required_tagged=36`;
  after: `tops=253 zip_assets=227 stimuli=1 mcq_keys={A:45,B:51,C:60,D:52} mcq=208 placeholder_hits=3 action_required_tagged=34`.
  The 3 remaining hits are the untouched legacy notes listed above; the 2 remaining *newly-relevant* tags are `S32BTT`/`6EL45O` (copyright evidence). MCQ key distribution movement is exactly the two key fixes (98PMFW A→B, HGG0PD C→A).
- Asset preservation: all **153 original asset files are present byte-identical** in the rebuilt zip (SHA-256 checked vs backup); 73 new cropped assets added (226 total unique files); every image-block `asset_path` in the rebuilt bank resolves to a zip file (0 unresolved); stimuli count preserved (1, formulae sheet).
- Spot checks on rebuilt `course.json`: restored part trees/marks (`3XNNY7, D8TV9M, KIS00Q, 8XO66Q`), image counts on every touched top, keys for `98PMFW/HGG0PD/8GT7G6/8NGQNP/232Q2J`, and no placeholder-pattern hits on any touched question (checked pre-build on staged bundles and post-build via verify_slug).
- Independent MCQ solving: every touched MCQ was solved independently and checked against the MG Section I key by printed question number (all match after the two key fixes above; `BCF0UZ` MG ratio inversion and `5YRMHH` discontinuity noted where they occur).

## Unresolved `action_required` (evidence)

- `S32BTT` (2017 Q5 brass microstructure) and `6EL45O` (2017 Q13 Allen truss): the official 2017 paper (NESA PDF, pp.3 and 6) prints only
  "This material cannot be displayed, due to copyright issues." No image exists in the source to crop or substitute. Questions kept with clean stems, MG keys, and the `action_required` tag as the only marker. If licensed images are later obtained, attach them and drop the tag.

## Not checked / risks

- Frontend production build and app tests were **not** run (annex forbids them; builder validation + verify_slug + audit_qbx are the gates used).
- Figure crops were verified by reading montage contact sheets and the full-page/relevant-page renders, not by pixel-diffing against NESA originals; a few Section II crops retain printed page borders/text-line edges (cosmetic only).
- Alt texts were written from the crops I viewed; drawings described from shipped solutions were cross-checked against the crops where both exist (notably `6UA6JR`, `X64FGT`, `EEM9RX` scaled-figure readings, which rest on the printed drawing scale).
- `R09BS9` and `U17Z4K` retain MG keys for questions with a defensible-but-unstated assumption (see disposition); a teacher edit could remove the ambiguity but that would depart from the printed paper/MG.
- Untouched REVIEW items above (5 missing-part S3 tops, S3 diagram parts, 32 legacy tags) remain exactly as shipped.

## Post-repair removal (2026-12-13)

User decision: a question whose necessary image/diagram is copyright-suppressed in the printed paper is removed. Applied to `S32BTT` (2017 Q5 brass photomicrograph) and `6EL45O` (2017 Q13 Allen truss photograph) — the two grey-box keeps in the disposition table above. No other question was removed; all other pre-existing legacy `action_required` tags are unchanged.

- Backup: shipped `.qb` copied to `work/template-repair/engineering-studies/backup-pre-removal-2026-12-13.qb` (14,533,945 bytes, SHA-256 `33C73D1D…C1FEA9E70B994CC13018B1DF816`) before any edit; pre-removal staged 2017 bundle kept as `staged-2017-pre-removal.qbx.bak`.
- Both ids were top-level MCQ singletons with no parts, no assets and no stimulus links, so removal was a filter of the two tops in the staged 2017 bundle (22 → 20 tops); no dangling references remained (verified: neither id occurs in the rebuilt `course.json`).
- All 11 year bundles restaged into the template dir and rebuilt scoped: `node scripts/build-template-bundles.mjs --course=engineering-studies --force` → `251 questions (404 nested) | 226 assets | 0 unclassified`.
- `verify_slug.py engineering-studies` after: `tops=251 zip_assets=227 stimuli=1 mcq_keys={A:45,B:51,C:59,D:51} mcq=206 placeholder_hits=3 action_required_tagged=32`. Movement vs pre-removal (253 tops, mcq=208, keys C:60/D:52, tagged=34) is exactly the two removed questions; the 3 placeholder hits are the same untouched legacy notes. All 216 asset references in the rebuilt bank resolve to zip files (0 missing).
- Rebuilt `.qb` left uncommitted.
