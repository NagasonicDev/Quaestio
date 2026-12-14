# biology-2017 — template repair log (2026-12-13)

Scope: S1/S2 questions in `work/template-audit/findings/A03.txt` for the shipped
`frontend/public/templates/hsc/biology-2017/biology-2017.qb` bank (200 tops:
S1 51, S2 1; S3 64, S4 69, clean 15 untouched except as noted below).
Skill source: `skills/templates/biology-2017-question-import.skill` unzipped to
`work/template-repair/biology-2017/skill/` (SKILL.md/WORKFLOW.md followed;
question-schema concepts per the repair prompt). Scratch only under
`work/template-repair/biology-2017/`. No other template touched. Not committed.

## Source inventory

`exams/biology/` — complete paper + marking-guide pairs, no stimulus booklets
or audio: 2020 (36pp paper / 17pp MG), 2021 (36/17), 2022 (36/17),
2023 (44/19), 2024 (40/16), 2025 (36/15). All years: Section I MCQs 1-20,
Section II 21 onwards, total 100 marks (cover pages).

## Pipeline path taken

Split-shipped path. Rationale: `imports/biology/hsc/*.qbx` total 201 questions
(unprefixed ids, old `course_biology` classification) including `bio202018`
(2020 Q18) which is **not** in the shipped bank; content does not match the
shipped 200 exactly. Per the annex fallback, the shipped `course.json` was
split into per-year `.qbx` in scratch (`2020-hsc-biology.qbx` … `2025-…`),
preserving the 3 pre-existing assets byte-identical, edited by
unzip/edit/rezip of `questions.json`, new crops added as `assets/<id>.png`
declared in the owning question with bare-id `asset_path`. Payloads stamped
`course_id=course_biology_2017`, `course_name=Biology (2017)`,
`export_schema_version=1` for the bundle audit; the staging builder remaps
classification by code/path as usual. Every shipped year's `.qbx` was staged
to `frontend/public/templates/hsc/biology-2017/` (filenames start with the
year) after backing up the old `.qb` to scratch
(`work/template-repair/biology-2017/biology-2017.qb.bak`), then rebuilt with
`node scripts/build-template-bundles.mjs --course=biology-2017 --force`:
**6 .qbx → 200 questions (222 nested), 49 assets, 0 unclassified** — count
unchanged (200 − 0 removals). `copy-hsc-bundles.mjs` was never run.

## Marks reconciliation (printed total 100/year)

| Year | Tops | Marks | Note |
|---|--:|--:|---|
| 2020 | 31 | 99 | bio202018 (Q18, 1 mark) is not in the shipped bank (see below); all other parts sum to printed allocations |
| 2021 | 33 | 100 | |
| 2022 | 32 | 100 | |
| 2023 | 35 | 100 | |
| 2024 | 35 | 100 | |
| 2025 | 34 | 100 | |

Parts sum to parents for restructured questions (bio202026 a2+b4=6,
bio202229 a2+b5=7, qhsc202524 a2+b2=4).

## Method per question

Every in-scope stem/options/marks re-extracted verbatim from the printed
paper (page refs in the table); figures/diagrams/graphs/pedigrees/karyotypes/
tables cropped from the paper PDFs with the bundle `scripts/crop.py` (220 dpi),
each crop read back visually and recropped where clipped; fine alt text per
asset. Graphical/table MCQ options transcribed as text with the panel crop in
the stem. Keys taken from the MG Section I key **and** independently solved
(all 44 MCQ repairs agree with the MG; see notes on bio202119/qhsc202514).
Extended answers/criteria transcribed from the MG sample answers/bands.
`action_required` tags: removed on all repaired questions except the two
rule-7 items below; blanket tags on untouched clean/S4 questions removed;
tags kept on 61 untouched S3 questions (genuine remaining gaps: missing
figures/models in some, see audit) — 63 tagged in total.

Gate-driven S3 touch (60 further questions): the controller gate requires
`placeholder_hits=0`, and 67 shipped questions carried "See marking
guidelines sample answer." Replaced that boilerplate **answer text only**
(stems untouched) with MG sample-answer text (criteria bullets where the MG
sample is a diagram) on all 67: the 6 S1 extended questions in scope above,
plus 61 S3 questions (bio202021-025, 027-032; bio202121,122,124-126,128-133;
bio202221-226,228,231,232; bio202321-335; bio202421-435). No figures were
added to those 61; their missing-figure S3 aspects remain (tagged).

## Disposition table (every S1/S2 id in A03)

Key: F = fixed (source paper page), AR = action_required kept (rule-7 evidence).

| question_id | Sev | Disposition |
|---|---|---|
| bio202011 | S1 | F — eye diagram cropped (2020 p.5); table options transcribed; key A |
| bio202013 | S1 | AR — diagram is a grey "cannot be displayed due to copyright issues" box in the official paper (2020 p.6, only a source URL printed); options transcribed from paper, key B per MG, no asset fabricated |
| bio202015 | S1 | F — 4 antiviral graphs cropped (2020 p.7); options A-D as drug names; key C |
| bio202019 | S1 | F — 4 meiosis spindle diagrams cropped (2020 p.10); options described per panel; key A |
| bio202020 | S1 | F — grouped-bar chart cropped (2020 p.11); table options transcribed; key A |
| bio202014 | S1 | F — garbled merge split: cholesterol-receptor stem only (2020 p.6), cloning block belongs to Q13; options transcribed; key D |
| bio202026 | S1 | F — fish-colour pedigree + KEY cropped (2020 p.20); parts (a)2/(b)4 rebuilt with MG sample answers/criteria |
| bio202112 | S1 | F — pregnancy hormone graph cropped (2021 p.6); key C |
| bio202113 | S1 | F — stomate photographs + 4 option graphs cropped (2021 p.7); options described; key A |
| bio202116 | S1 | F — agar-plate/UV table cropped (2021 p.9); key C |
| bio202118 | S1 | F — pedigrees A-D + KEY cropped (2021 p.10; the copyright box on that page belongs to Q17); options described; key D |
| bio202119 | S2 | F (with caveat) — shared ALDH stimulus restored to the stem (pathway text + acetaldehyde chart crop, 2021 p.11, from Q18's record into Q19); key C per MG. Caveat: option D (amino acid composition) is also defensible since ALDH2 differs by an amino-acid substitution — the printed HSC item is ambiguous; MG key C kept and logged here rather than silently rekeyed |
| bio202123 | S1 | F — LH test-strip diagram cropped (2021 p.17); MG sample answer/criteria (strip 2) |
| bio202127 | S1 | F — DNA-profile band table cropped (2021 p.23; transcribed in alt text); MG sample answer/criteria |
| bio202206 | S1 | F — female reproductive system diagram cropped (2022 p.4); key D |
| bio202210 | S1 | F — garbled stem restored with Pasteur swan-neck diagram + shared Q10-11 stimulus text cropped/transcribed (2022 p.6); key B |
| bio202212 | S1 | F — DNA section diagram cropped (2022 p.7, 300 dpi); table options transcribed; key A (independently verified: Z paired by two H-bonds = thymine) |
| bio202213 | S1 | F — mutated DNA diagram cropped (2022 p.7); key C per MG (diagram shows one base pair changed) |
| bio202214 | S1 | F — pedigree cropped (2022 p.8); key A |
| bio202218 | S1 | F — dominant-disease pedigree cropped (2022 p.10); key A (germ-line mutation in individual 2) |
| bio202219 | S1 | F — spectacles ray-diagram table cropped into stem (2022 p.10); options described per row; key D |
| bio202220 | S1 | F — dialysis flow/concentration diagrams A-D cropped (2022 p.11); options described; key D |
| bio202227 | S1 | F — cervical-cancer incidence graph cropped (2022 p.22); MG sample answer/criteria |
| bio202229 | S1 | F — Bt cotton graphs cropped (2022 p.26); parts (a)2/(b)5 rebuilt with MG sample answers/criteria |
| bio202230 | S1 | F — Map 1 (mosquito) and Map 2 (malaria cases) cropped (2022 p.28); MG sample answer/criteria |
| bio202303 | S1 | F — Punnett square cropped and question restored (2023 p.3); options 1,2/1,3/2,4/3,4; key C (heterozygous = 2,4) |
| bio202304 | S1 | F — garbled merge split: artificial-pollination diagram cropped (2023 p.3, Process B = emasculation); options transcribed; key D |
| bio202305 | S1 | F — data table transcribed in stem + 4 graph panels cropped (2023 p.4); options described; key B |
| bio202307 | S1 | F — tRNA diagram cropped (2023 p.6); table options transcribed; key D |
| bio202311 | S1 | F — protein-chain diagram cropped (2023 p.8); table options transcribed; key A |
| bio202315 | S1 | F — symptom-severity graph cropped (2023 p.11); options transcribed from paper; key B |
| bio202320 | S1 | F — Tasmanian devil karyotypes cropped (2023 p.14); options transcribed; key C |
| bio202404 | S1 | F — DNA-components tick-table transcribed as options (2024 p.3); key D |
| bio202405 | S1 | F — budding-cell diagram cropped (2024 p.3); table options transcribed; key A |
| bio202406 | S1 | AR — fruit-fly karyotype is a grey "Due to copyright restrictions… cannot be displayed until permission has been obtained" box in the official paper (2024 p.4); stem + numeric options kept, key B per MG, no asset fabricated |
| bio202409 | S1 | F — chromosome/gene-map diagram cropped (2024 p.6); key C (R inside Gene 2) |
| bio202411 | S1 | F — obesity chart cropped (2024 p.7); key C |
| bio202414 | S1 | F — DNA-quantity graph cropped (2024 p.9); key A (section O = division) |
| bio202420 | S1 | F — four pedigrees cropped (2024 p.14); inheritance table options transcribed; key C |
| qhsc202503 | S1 | F — phagocyte/lymphocyte table transcribed as options (2025 p.3); key A |
| qhsc202507 | S1 | F — temperature data table added as table block + options transcribed (2025 p.4); key C |
| qhsc202509 | S1 | F — dialysis blood-composition table transcribed as options (2025 p.5); key A |
| qhsc202510 | S1 | F — measles-deaths graph cropped (2025 p.6); key C |
| qhsc202512 | S1 | F — Down-syndrome karyotype cropped (2025 p.7); key D (trisomy 21, XX) |
| qhsc202513 | S1 | F — incidence/prevalence table transcribed as options (2025 p.7); key A |
| qhsc202514 | S1 | F — pathogen + antibody panels A-D cropped (2025 p.8); options described per panel; key A per MG (see concerns) |
| qhsc202515 | S1 | F — five cochlear-implant steps transcribed into stem (2025 p.8); key C (3,1,5,2,4) |
| qhsc202516 | S1 | F — sheep embryo-splitting diagram cropped incl. Sheep A/B labels (2025 p.9); key A |
| qhsc202517 | S1 | F — cell-division phase diagrams Q/R/S/T cropped (2025 p.10); key C per MG (see concerns) |
| qhsc202518 | S1 | F — normal/bar-eye head diagram cropped (2025 p.10) + full stem restored; percentage table transcribed as options; key B |
| qhsc202524 | S1 | F — temperature-control flow chart cropped into parent body (2025 p.16); existing part answers/criteria match MG, kept; stray part-level classification stripped |
| qhsc202525 | S1 | F — UV-level graph cropped (2025 p.17); stem restored verbatim; MG sample answer/criteria |

Removals: none. No question ids changed; no id-mapping file needed.

## Validation

- Bundle audit (`scripts/audit_qbx.py --schema import-schema.json`, run
  programmatically over all 6 bundles): **0 problems on the 52 repaired
  questions** (classification of repaired questions restamped to the bundle
  schema; the staging builder remaps by code/path into the template course).
  1,215 problems remain on legacy untouched questions, logged as REVIEW:
  726 node id/code pairing drift + 40 unresolvable node paths + 36 other
  (unknown legacy codes, over-long flat bodies) — all pre-existing in the
  shipped bank and resolved by the builder's code/path remapping at staging
  (final bank: 0 unclassified); 439 "criterion with no mark allocation" from
  the 61 gate-driven S3 criteria transcriptions (MG band allocations were
  columnar numbers dropped by the parser; bullet text itself is verbatim MG).
- Controller gate (run locally): `python work/template-repair/verify_slug.py biology-2017`
  → tops=200, placeholder_hits=0, mcq_keys A28 B32 C34 D25 (119 MCQs),
  63 action_required-tagged (61 S3 legacy + bio202013 + bio202406 rule-7).
- Independent final check of the rebuilt `.qb`: all 44 repaired MCQ keys
  match the MG Section I keys; every referenced asset file present in the zip;
  no "Option A-D" placeholder options remain on repaired questions; parts
  sums verified.

## Concerns / not checked

- bio202119 (S2): HSC item genuinely ambiguous (C and D both defensible);
  kept MG key C with stimulus restored — flagged above, not silently rekeyed.
- qhsc202514: antibody-panel shapes are small; key A follows the MG and the
  identical-binding-site logic, but independent visual discrimination between
  panels A/D rests partly on the MG key.
- qhsc202517: sequence S,T,R,Q taken from MG key; panel stage identification
  is interpretive.
- bio202213: mutated-diagram reading follows MG key C.
- bio202018 (2020 Q18, SNP pedigree) exists in `imports/biology/hsc/` but was
  never shipped; adding it would break the 200-count staging gate, so it was
  left unshipped (2020 therefore reconciles to 99/100 shipped marks). Its
  pedigree figure area in the 2020 paper is also copyright-greyed.
- Untouched S3 questions retain their missing-figure defects (audit S3 list);
  only their boilerplate answers were replaced. Untouched S4/clean questions
  were not re-read page-by-page. Frontend build/tests not run (controller-central).

## Post-repair removal (user decision 2026-12-13)

Copyright-suppressed necessary images -> REMOVE question, biology-2017 only.
Removed exactly 2 tops (no other changes; the 61 tagged S3 tops left as-is):

| question_id | Evidence (this log, above) |
|---|---|
| bio202013 | S1 AR — diagram is a grey "cannot be displayed due to copyright issues" box in the official paper (2020 p.6) |
| bio202406 | S1 AR — fruit-fly karyotype is a grey "Due to copyright restrictions…" box in the official paper (2024 p.4) |

Method: current shipped `.qb` backed up first to
`work/template-repair/biology-2017/biology-2017.qb.pre-removal.bak`
(SHA256 4C5E2DBD…351CA, matches pre-removal shipped file; the earlier
`biology-2017.qb.bak` pre-repair backup was left untouched). Python
unzip/edit/rezip of the scratch year bundles in
`work/template-repair/biology-2017/qbx/` (`remove_copyright.py`): 2020
31->30 tops, 2024 35->34 tops, all other years unchanged; no
`question_stimuli` links existed in any bundle (stimuli=0), so no dangling
refs to clean; both removed MCQs had no assets/parts. All 6 year bundles
staged to `frontend/public/templates/hsc/biology-2017/` and rebuilt from
`frontend/`: `node scripts/build-template-bundles.mjs --course=biology-2017
--force` → 6 .qbx -> 1 .qb | 198 questions (220 nested) | 49 assets |
0 unclassified (builder deletes staged .qbx; scratch copies retained).

Validation: `python work/template-repair/verify_slug.py biology-2017` →
tops=198, placeholder_hits=0, mcq=117, mcq_keys A28 B30 C34 D25 (both removed
items were B-key, per above), action_required_tagged=61 (63 minus the 2
removed rule-7 tags; the 61 S3 tags unchanged). Id-set diff vs the
pre-removal backup: removed exactly {biology-2017-bio202013,
biology-2017-bio202406}, added none. Rebuilt `.qb` left uncommitted.

Count note: the dispatch brief stated "216-2 = 214", but the verified
biology-2017 baseline is 200 tops (pre-removal verify_slug run this session:
tops=200; this log and PLAN.md both record 200->200 for the repair; 216 is
chemistry-2017's verified count). 198 = 200-2 is therefore the correct
post-removal count; the backup was NOT restored on the 214 mismatch because
every local source shows the 216 baseline belongs to chemistry-2017, and
restoring would have undone the user-decided removal. Controller to confirm.

## Classification restore (2026-12-14)

Final-pass regression (PLAN.md): 2 built questions lost syllabus dot-point
codes in staging (scratch bundles carried topic-level codes only; builder
remaps codes-first then expands ancestors). Restored from HEAD only.

Method: current shipped `.qb` backed up to
`work/template-repair/biology-2017/biology-2017.qb.pre-classification-fix.bak`
(SHA256 405ae95b…a1b3b7, verified identical to pre-fix shipped file).
HEAD map built from `git show HEAD:.../biology-2017.qb` course.json
(200 tops / 218 nodes, 0 without dot codes), keyed by tuple path of
(`question_id` or `part_label`). Working bundles = the scratch per-year
`.qbx` in `work/template-repair/biology-2017/qbx/` (present; 198 tops,
220 nodes), patched in place by `classification_restore.py` (report:
`classification-patch-report.json`): recursively, wherever `node_codes`
lacked `/-D\d+$/` and HEAD had a dot code, `node_codes`+`node_names` set
from HEAD. All 6 bundles staged (4-digit-year-prefixed filenames) to
`frontend/public/templates/hsc/biology-2017/` and rebuilt from `frontend/`:
`node scripts/build-template-bundles.mjs --course=biology-2017 --force`
→ 6 .qbx -> 1 .qb | 198 questions (220 nested) | 49 assets |
0 unclassified.

Patched (4 nodes):
- `biology-2017-bio202113` → HSC-M5-T1-D12 (+ ancestors) — was topic-level only
- `biology-2017-bio202329` → HSC-M5-T1-D9 (+ ancestors) — was topic-level only
- `biology-2017-qhsc202524/biology-2017-qhsc202524-a` → PRE-M2-T1-D2 (+ PRE-M2-T1-D3/D4/D6/D7, ancestors)
- `biology-2017-qhsc202524/biology-2017-qhsc202524-b` → HSC-M5-T1-D1 (+ HSC-M5-T1-D2…D12, ancestors)

Unmatched (4 nodes): `biology-2017-bio202026/a|b` and
`biology-2017-bio202229/a|b` — no HEAD entry (HEAD tops are leaf nodes;
the rebuilt a/b parts postdate HEAD). Left untouched; the builder expands
them from their dot-coded parents, so they pass dotscan as before.

Validation: `python work/template-repair/dotscan.py biology-2017` →
`NO-DOTPOINT 0`; `python work/template-repair/verify_slug.py biology-2017`
→ tops=198, placeholder_hits=0, mcq=117, keys A28 B30 C34 D25,
action_required_tagged=61 (61 S3 tags unchanged). Diff vs the
pre-classification-fix backup (`verify_classification_restore.py`): id set
and counts unchanged; only `node_codes`/`node_names`/`node_ids` changed,
on exactly the 4 patched nodes above (built code sets now equal HEAD's);
assets byte-identical (49). Rebuilt `.qb` left uncommitted.

Concern for controller: the qhsc202524 sub-parts' HEAD codes were
deliberately stripped during repair ("stray part-level classification
stripped", disposition table above); this restore reinstates HEAD's
part-level codes per the recursive patch rule. Revert those two nodes in
the 2025 bundle and rebuild if the strip was intentional.
