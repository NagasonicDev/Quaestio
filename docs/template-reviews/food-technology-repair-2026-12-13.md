# Food Technology — template repair log (2026-12-13)

Audit assignment A17 (`work/template-audit/findings/A17.txt`): 168 shipped
questions, S1=0, S2=0, S3=9, S4=5. Scope per annex: fix every confirmed defect
(S3/S4 included, given near-clean status and zero S1/S2). Skill followed:
`skills/templates/food-technology-question-import.skill`, unzipped to
`work/template-repair/food-technology/skill/` (SKILL.md, WORKFLOW.md,
course-instructions.md, import-schema.json, scripts/audit_qbx.py), plus
question-schema concepts.

## Source inventory (`exams/food-technology/`)

Recursive inventory: exactly 12 PDFs, nothing else (no stimulus booklets,
no audio files).

| Year | Paper | Marking guide |
|---|---|---|
| 2020 | `2020-hsc-food-technology.pdf` (34 pp) | `2020-hsc-food-technology-mg.pdf` (13 pp) |
| 2021 | `2021-hsc-food-technology.pdf` (34 pp) | `2021-hsc-food-technology-mg.pdf` (16 pp) |
| 2022 | `2022-hsc-food-technology.pdf` (34 pp) | `2022-hsc-food-technology-mg.pdf` (14 pp) |
| 2023 | `2023-hsc-food-technology.pdf` (34 pp) | `2023-hsc-food-technology-mg.pdf` (14 pp) |
| 2024 | `2024-hsc-food-technology.pdf` (34 pp) | `2024-hsc-food-technology-mg.pdf` (13 pp) |
| 2025 | `2025-hsc-food-technology.pdf` (34 pp) | `2025-hsc-food-technology-mg.pdf` (14 pp) |

Every year has a complete paper/MG pair. Raster image count in all 12 PDFs
is **0** (verified with PyMuPDF `get_images`): all tables/lists/diagram
contents are vector text, fully transcribed in the bank as text blocks, so
zero assets in the shipped bundle is correct and no crops were needed.

## Reconciliation and pipeline path

- Shipped: `frontend/public/templates/hsc/food-technology/food-technology.qb`
  (168 top-level questions, 28/year, 0 assets, 0 stimuli).
- `imports/food-technology/hsc/*.qbx` (6 bundles × 28 = 168) carry question
  **text** (body/answer/solution/criteria/MCQ options), marks, types, parts
  and keys **identical** to shipped for all 168 ids (programmatic diff: zero
  text/marks/key differences). Metadata diverges: imports have empty
  `tags`, single node per question, uniform difficulty on most MCQs and
  empty `source` on the 48 written-response questions, whereas shipped
  carries enriched tags/difficulty/node lists/source.
- Working set therefore (annex fallback + hospitality/design-and-technology
  precedent): shipped `course.json` split by year into per-year `.qbx`
  (`2020.qbx` … `2025.qbx`, `questions.json` only) in scratch
  `work/template-repair/food-technology/orig/` (pristine) →
  `work/template-repair/food-technology/work3/` (edited). Backup of the
  pre-repair `.qb`: `work/template-repair/food-technology/backup/food-technology-orig.qb`.
  A first rebuild from the imports bundles was discarded: it changed tags on
  168/168 and difficulty on 144/168 questions (metadata churn of clean
  content). The shipped-split rebuild preserves tags/difficulty/node_ids/
  node_codes on 168/168 (only builder-standard `review_status: approved`).
- Staging: all six edited year bundles copied into
  `frontend/public/templates/hsc/food-technology/` and rebuilt with
  `node scripts/build-template-bundles.mjs --course=food-technology --force`
  from `frontend/`: **168 questions (260 nested), 0 assets, 0 unclassified**.
  Staged `.qbx` files were consumed by the builder (expected).
- Pre-stage audit (`skill/scripts/audit_qbx.py --schema skill/import-schema.json`):
  imports bundles audit clean (0 problems). Shipped-split bundles (baseline
  and after edits) report **1,781 problems, identical count/classes before
  and after** — all pre-existing node-drift legacy of the shipped export
  format vs the skill schema snapshot (883× `node_ids[i] is not the id of
  node_codes[i]`, 446× `node_names` path mismatches, 452× other incl.
  `export_schema_version != 1` and codes absent from the stale snapshot).
  Not churned: the builder remaps by code/name against the live template
  tree and reported 0 unclassified. No new problem class was introduced by
  the edits (edited imports-format copies separately audit clean, 0 problems).

## Marks reconciliation

Printed paper each year: Section I 20×1 = 20, Section II 50 (Q21–26),
Section III Q27 = 15, Section IV Q28 = 15 → **100 marks/year**.
Bank per-year top-level marks sum: 2020=100, 2021=100, 2022=100, 2023=100,
2024=100, 2025=100 (before and after). Per-question printed headers read
from each paper match bank parent marks for all 48 written questions;
parts sum to parent for every multipart question (programmatic check,
0 mismatches before/after).

## Verification performed on all 168

- Stems/options vs papers: normalised 5-word-shingle containment of every
  body/part/option in its paper text. All MCQ stems and all 432 MCQ options
  score 1.00; all written-response part stems score 1.00 except the items
  dispositioned below (invented parent lead-ins `"Answer the following
  questions about …"` score 0 by design — no printed lead-in exists on those
  papers; retained as clean topic sentences, not placeholders).
- MCQ keys: parsed all six MG Section I answer keys and compared to bank
  `is_correct`/answer field (119/120 agree) and independently solved all
  120 MCQs from stem+options (one disagreement, dispositioned below).
- Answers/criteria: every written-response part read against its paper stem
  and MG criteria/sample answer. Unflagged written answers are concrete
  compressions of MG samples and were left untouched.
- Duplicates: hash of full normalised question text (body+parts+options)
  finds **no exact duplicates** in the bank.
- Placeholders: `python work/template-repair/verify_slug.py food-technology`
  run before editing (0 hits, 0 tagged) and after rebuild (below).
- Assets: 0 required (0 raster images in sources; diagram/table contents
  fully transcribed as text).

## Disposition table — A17 items

### S3 placeholder/tautological answers — fixed from MG samples

| Id | Disposition |
|---|---|
| 2020hsc21(a) | Fixed. Answer was the tautology "The sector to which the named organisation belongs." Replaced with MG sample: "Answer will depend on which organisation has been named. Local bakery X belongs to the Food Retail sector of the AFI as it sells food items to consumers." Part (b) answer also completed to the full MG sample (busy lifestyles, ready-to-reheat meals) and criteria aligned to MG top band. MG 2020 p.2 (criteria/sample blocks disentangled by content). |
| 2021hsc21(b) | Fixed. Answer was "List strengths, weaknesses, opportunities and threats…". Replaced with MG SWOT sample (S: successful existing product/strong image; W: new equipment/materials, staff training; O: new market for generic version; T: competitors already selling their version). Criteria aligned to MG top band. |
| 2025hsc27(b) | Fixed. Answer restated the task. Replaced with MG SWOT sample tied to the scenario (existing ice-cream equipment/no retraining; expensive/scarce native plants; nationwide distribution/receptive market; new-equipment investment risk). Parts (a) (lecithin emulsifier/thickener) and (c) (4 Ps marketing plan) also expanded from MG points while touching the question. |

### S3 answers omitting a required example — fixed from MG samples

| Id | Disposition |
|---|---|
| 2022hsc22(c) | Fixed. Stem requires examples; answer now gives MG sample (perishable meat frozen before resale to a restaurant; secondary/tertiary packaging for eggs; refrigerated direct-to-consumer distribution). Part (b) also replaced (was generic "liability or food safety legislation…") with MG sample naming Food Act 2003 (NSW) and the Food Standards Code. |
| 2023hsc26(a) | Fixed. Answer now compares penetration vs competitive pricing with the MG ice-cream example. Part (b) expanded with MG sample (production costs/breakeven; competitive soft-drink pricing; flexibility/end-of-lifespan sale or bundling). Criteria aligned to MG top bands ("detailed comparison… applying relevant examples"; "comprehensive explanation of three factors…"). |
| 2023hsc27(c) | Fixed. Answer now names a perishable food and processes per MG sample (milk: UHT at 140°C ~2 s in sterile packaging; milk powder via spray drying to ~3% moisture). Parts (a)/(b) answers also completed from MG samples; garbled parent body fixed (see S4). |
| 2024hsc23(d) | Fixed. Stem requires a relevant example; answer now uses the MG sample (quality management/HACCP contamination-point control) with the example applied to frozen vegetables during freezing. Criteria aligned to MG top band including "provides a relevant example". |
| 2024hsc25 | Fixed. Answer now gives MG examples (protein supplements for muscle building/repair; electrolyte powders/drinks) plus MG caveats (sugar/additive intake, cost, debate vs balanced diet, misuse toxicity). |
| 2025hsc26 | Fixed. Answer now explains two+ sectors with MG examples: processing/manufacturing (plant-based patties/mince/sausages, extrusion), food retail (supermarkets stocking ranges and own brands), agriculture (soybean production, seaweed/algae exploration). Criteria aligned to MG top band. |

### S4 dangling stimuli / flattened tables — fixed by transcription

| Id | Disposition |
|---|---|
| 2022hsc25 | Fixed. Diet list was summarised as a parenthetical in part (a) while the parent said "provided below" with nothing below. Full printed diet now transcribed into the parent body (Breakfast/Lunch/Dinner/Snacks/Beverage, verbatim from 2022 paper p.16); part (a) parenthetical removed; part (c) answer/criteria completed from MG sample (accurate claims, ethical responsibility, 'natural/healthy/lite' wording). Parts (a)/(b) answers retained (concrete, MG-consistent). |
| 2023hsc17 | Fixed. Printed Benefit/Risk table (2023 paper) was flattened into run-on options and the stem retained table headers "Benefit Risk". Stem fragment removed; each option relabelled "Benefit: … Risk: …" with all cell text preserved verbatim. Key C unchanged (matches MG; independently verified: B's "genes modified" is a risk of GM not organic, A/D benefit-risk pairs are not valid). |
| 2025hsc23 | Fixed. "A breakfast meal plan is shown" flattened into part (b) run-on and parent carried the response-field fragment "Name of group." Plan now presented in full in part (b) body (porridge/toast/coffee contents verbatim, 2025 paper p.13) followed by the justify stem; parent fragment removed; part (b) answer expanded from MG sample modifications with justifications (berries replacing brown sugar; milk fruit smoothie replacing coffee; plus other MG-suggested modifications). |

### S4 garbled stems — fixed

| Id | Disposition |
|---|---|
| 2021hsc24(b) | Fixed. Response-field label "Fruit or vegetable:" (printed fill-in line, 2021 paper) appended to the stem removed; stem now ends at "named fruit or vegetable." |
| 2023hsc27 | Fixed. Parent body "Food retail fresh produce availability and preservation." (garbled noun phrase, no printed lead-in exists) replaced with a clean lead-in sentence naming parts (a)–(c). |
| 2025hsc11 | Retained verbatim — confirmed false alarm as a *bank* defect. The paper itself prints option C "A food allergy causes an autoimmune response in the body" (2025 paper). Transcription is exact; key C is the only defensible option (A: allergy can be detectable/sensitisation from infancy — not the intended true statement; B/D false). "Autoimmune" is NESA's imprecise wording; altering option text would break verbatim transcription. No edit; logged here. |

### Audit false positive — confirmed, no change

| Id | Disposition |
|---|---|
| 2025hsc25 (duplicate_stem flag vs 2022hsc26) | Rejected, confirmed. The only shared text is the invented parent lead-in "Answer the following questions about food preservation." Parts, marks (4+5 vs 4+4) and answers differ entirely. Full-text hash duplicate scan: no exact duplicates in bank. Unchanged. |

## Newly found defects (not in A17) — fixed

| Id | Severity | Defect | Fix |
|---|---|---|---|
| 2020hsc12 | S2 | Wrong MCQ key: bank keyed D, MG keys **C** (2020 MG p.1). Stem/options transcription is verbatim (containment 1.00). Independent solve: A contains fruit picker (agriculture), B contains agronomist (agriculture); D contains product demonstrator (a retail-sector role); C's graphic designer/market researcher/production-line worker are all manufacturer-side roles — MG key C is defensible and is the only fully sector-consistent list. | `is_correct` moved D→C; answer field and criteria updated to C. Key distribution after rebuild: A27 B30 C34 D29. |
| 2021hsc26 | S4 | Stem truncated by a printed line-break: "provide consumer with quality assurance" (paper splits "consumer/s" across lines; the only other such split in all six papers is 2020 Q24(c), which the bank already renders correctly as "Australian"). | Stem corrected to "provide consumers with". |
| 2025hsc21 | S4 | Parent body trailing response-field fragment "Name of organisation." (same class as flagged 2021hsc24). | Fragment removed. |
| 2020hsc25(c) | S4 | Part body trailing response-field fragment "Name of disorder." | Fragment removed. |
| 2024hsc20 | — | Suspected degree-symbol mojibake investigated: **false alarm**. Options contain correct U+00B0 "°" in UTF-8 (console rendering artifact only). | No change. |

## Clean questions (151 untouched)

The remaining 151 questions (including all other MCQs and the unflagged
written-response questions) were verified clean against paper + MG:
stems/options verbatim, keys matching MG and independently defensible,
answers concrete and consistent with MG samples/criteria, marks and part
sums correct, no placeholders, no exact duplicates. Their text is
byte-identical to the shipped baseline in the rebuilt `.qb` (programmatic
diff: text changes confined to the 17 questions above).

## Validation

- `python work/template-repair/verify_slug.py food-technology` (run myself,
  after rebuild): `tops=168 zip_assets=0 stimuli=0 mcq_keys={'A': 27, 'D': 29, 'B': 30, 'C': 34} mcq=120`, `placeholder_hits=0`, `action_required_tagged=0`.
- Builder: `168 questions (260 nested) | 0 assets | 0 unclassified`.
- Rebuilt-vs-baseline diff: ids identical (168), per-year marks 100×6,
  text changed only on the 17 dispositioned questions; tags/difficulty/
  node_ids/node_codes unchanged on 168/168.
- Audit gate: shipped-split bundles 1,781 pre-existing node-drift problems
  (unchanged count/classes, logged above); imports-format edited copies
  audit clean (0 problems).
- Not run: frontend production build/tests (forbidden by annex for this
  repair task); in-app rendering of the rebuilt bank.

Counts: 168 before → **168 after** (0 removals). Defects fixed: S2×1,
S3×9, S4×5 (audit) + S4×3 newly found; 1 audit item retained verbatim with
evidence (2025hsc11), 1 audit false positive confirmed (2025hsc25 dup flag).
`.qb` left uncommitted.
