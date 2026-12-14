# Studies of Religion II — template repair log (2026-12-13)

Template slug: `studies-of-religion-2`
Shipped file rebuilt (uncommitted): `frontend/public/templates/hsc/studies-of-religion-2/studies-of-religion-2.qb`
Audit assignment: A80 (`work/template-audit/findings/A80.txt`) — S1 11 / S2 1 / S3 78 / S4 2, clean 96, 188 tops read.
Repair spec: `docs/template-repair-prompt.md`. Audit summary: `docs/template-audit-2026-12-13.md`.

## Skill copy used (controller override)

Authority used: `skills/templates/studies-of-religion-2-question-import.skill` (zip), unzipped to
`work/template-repair/studies-of-religion-2/skill/` and followed from there (`SKILL.md`, `WORKFLOW.md`,
`import-schema.json`, `nodes.txt`, `course-instructions.md`, `scripts/`). The installed
`.opencode/skills` copy was not relied on.

## Source material inventoried

`exams/studies-of-religion-2/`: paper + marking guide (MG) pairs for 2020–2025, 12 PDFs total
(papers 20 pp. each; MGs 23–34 pp.). No stimulus booklets or audio files exist in the dir.
Every target page was read as extracted text **and** as a rendered page image; poster, brochure
and diagram crops were read back after cutting.

## Working-set path taken

Imports (`imports/studies-of-religion-2/hsc/*.qbx`) do **not** match the shipped bank:
imports hold 198 tops (33/year × 6), shipped holds 188 — `sor2_2023_q12`…`q21` exist in imports
and in the 2023 paper but are absent from the shipped `.qb`. Shipped classification/difficulty
were also expanded by the template build, so (per pipeline annex) the shipped
`course.json` was split into per-year `.qbx` in
`work/template-repair/studies-of-religion-2/staged/` on that basis; backup of the pre-rebuild
shipped file is at `work/template-repair/studies-of-religion-2/backup/studies-of-religion-2.qb.orig`.
No questions were added or removed; count stays 188.

Observed out-of-scope anomaly (not in A80 S1/S2, not restored, to preserve shipped count and
classification scheme): 2023 Part B MCQs Q12–Q21 are missing from the shipped bank (2023 bank
marks therefore 215, not 225; see marks table). They exist in `imports/` and the 2023 paper.

## Disposition table — every A80 S1/S2 question_id

All 12 are 1-mark MCQs. Keys below are from the MG and were independently re-solved
(except the three copyright-withheld items, which are unverifiable by construction).
Options were transcribed as text in the shipped bank and verified verbatim against the papers;
no option text needed changing. No S3 item overlaps these 12 (A80 S3 = Q11/Q22/Q23–Q33 pattern),
so no S3 fixes were in scope on touched questions.

| question_id | Severity | Disposition | Evidence (paper / MG page) | Fix applied |
|---|---|---|---|---|
| `sor2_2020_q10` | S1 missing source | **fixed** | Paper p.4: Uluru Statement quote + attribution printed above stem. MG p.1 key A. | Body now carries the full printed source verbatim before the stem. Independent solve: "empower our people… take a rightful place in our own country… culture will be a gift to their country" → promoting national unity (A), best fit. |
| `sor2_2020_q13` | S1 missing poster | **fixed** | Paper p.7 poster image: crown + "KEEP CALM AND COLLECT MEMORIES, NOT THINGS!", © Keep Calm Network Ltd below. MG p.3 (Part B key) B. | Cropped poster from paper p.7 (`assets/sor2_2020_q13_poster.png`, 496×646) attached to the question with alt text transcribing the poster; stem follows. Independent solve: "not things" → emptiness of materialism (B). |
| `sor2_2020_q18` | S1 truncated dialogue | **fixed** | Paper p.9 full Charlie/Robin dialogue in box. MG p.3 key D. | Body restored verbatim incl. both Robin lines; stray "…" removed. Independent solve: Charlie agnostic (God propositions meaningful though unprovable), Robin humanist (truth via human reason) → D. |
| `sor2_2020_q21` | S2 truncated quote, ambiguous | **fixed** | Paper p.10 full statement + attribution + stem. MG p.3 key B. | Body restored verbatim (full sentences incl. "the system is not working… climate change", attribution, printed stem). Independent solve: restored context frames the critique as collective/systemic responsibility → B is best fit; C (decline of materialism) is the closest distractor but the statement makes no societal-decline claim. Key B retained per MG. |
| `sor2_2021_q3` | S1 missing stem/source | **action_required** | Paper p.2: grey box "Due to copyright restrictions, this material cannot be displayed until permission has been obtained." replaces the statement; stem "For Aboriginal people, the above statement reflects the effects of" printed below it. MG p.1 key A (unverifiable without the statement). | Stem transcribed verbatim (shipped "…" removed); `action_required` added to `tags[]`; nothing fabricated. |
| `sor2_2021_q4` | S1 missing source | **action_required** | Paper p.3 top: same copyright grey box replaces the source; stem "To which of the following is this source referring?" printed below. MG p.1 key B (unverifiable). | Stem kept verbatim; `action_required` added to `tags[]`; nothing fabricated. |
| `sor2_2021_q12` | S1 missing brochure | **fixed** | Paper p.7 brochure box over Q12–Q13: "Welcome to the Resort of Illumination", candle + yoga photos, four activity lines. MG p.3 key D. | Brochure attached as shared stimulus `stim-sor2-2021-brochure-resort-of-illumination` (instruction line, heading, cropped brochure image `assets/sor2_2021_q12_brochure.png`, intro text + activity list), linked to Q12 and Q13. Independent solve: spiritual guidance/meditation/divine → spiritual and personal fulfilment (D). |
| `sor2_2021_q13` | S1 missing brochure activities | **fixed** | Same brochure, paper p.7. MG p.3 key A. | Same shared stimulus linked to Q13; body is the verbatim stem. Independent solve: activities are practices of new religious expressions → insight into them (A). |
| `sor2_2022_q6` | S1 missing stimulus | **action_required** | Paper p.3: same copyright grey box replaces the stimulus; stem "Which important aspect of Aboriginal spirituality is expressed in the stimulus?" below it. MG p.1 key C (unverifiable). | Stem kept verbatim; `action_required` added to `tags[]`; nothing fabricated. |
| `sor2_2022_q8` | S1 statements 1–2 absent | **fixed** | Paper p.4: Statement 1 (traditions do not emphasise Reconciliation…) and Statement 2 (Week of Prayer for Reconciliation…) printed above stem. MG p.1 key D. | Both statements restored verbatim into body before the stem. Independent solve: St1 false, St2 true → D. |
| `sor2_2025_q17` | S1 missing diagram/labels | **fixed** | Paper p.8 Venn diagram: overlapping circles Monotheism / Polytheism, grey intersection labelled ×. MG p.4 (Part B key) D. | Cropped diagram from paper p.8 (`assets/sor2_2025_q17_diagram.png`, 605×377) attached with alt text naming both circles and the shaded × intersection; lead sentence and stem (incl. "labelled ‘×’", dropped in shipped) restored verbatim around it. Independent solve: commonality = belief in the supernatural (D). |
| `sor2_2025_q18` | S1 missing conversation | **fixed** | Paper p.9 Alex/Cam dialogue in box + stem. MG p.4 key A. | Full dialogue restored verbatim into body; stray trailing "…" removed. Independent solve: Cam unsure, open to something out there, nothing proves it → agnostic (A). |

S1/S2 remaining after repair: **3 action_required** (`sor2_2021_q3`, `sor2_2021_q4`, `sor2_2022_q6` —
genuinely copyright-suppressed in the official source PDFs; keys retained from MG, material not
fabricated), **0 unfixed, 0 removed**. Removals: none, so no id changes.

## Marks reconciliation (per year)

Printed structure every year (cover, p.1): total 100 = Section I 30 (Part A Q1–11 = 15,
Part B Q12–22 = 15) + Section II attempt TWO of Q23–27 (30) + Section III attempt ONE of
Q28–32 (20) + Section IV Q33 (20). The bank holds all alternatives, so bank marks/year =
30 + 5×15 + 5×20 + 20 = **225**, except shipped 2023 = **215** (Q12–Q21 absent in shipped, see above).

| Year | Tops (bank) | Bank marks | Printed section marks check |
|---|---:|---:|---|
| 2020 | 33 | 225 | Sec I 30, Sec II 75 bank / 30 attempted, Sec III 100 bank / 20 attempted, Sec IV 20 → candidate total 100 ✓ |
| 2021 | 33 | 225 | same ✓ |
| 2022 | 33 | 225 | same ✓ |
| 2023 | 23 | 215 | same structure; Part B bank short by Q12–Q21 (10 MCQs) — shipped anomaly, out of A80 scope |
| 2024 | 33 | 225 | same ✓ |
| 2025 | 33 | 225 | same ✓ |

Parts sum to parent: verified on the rebuilt bundle (0 mismatches) and by the audit script
(no marks problems in baseline or staged). No marks were changed.

## Validation performed

- **Pre-stage audit** (`skill/scripts/audit_qbx.py --schema skill/import-schema.json --all`) on
  unedited shipped splits (baseline) and on staged repaired bundles:
  baseline 3,767 problems → staged 3,767 problems, **delta 0 new / 0 removed** (per-bundle sets
  compared programmatically). Every problem in both sets is a classification pairing/name/code
  mismatch against the skill schema node universe (1,451 unknown template codes, 1,451
  unresolvable template node paths, 865 code↔id pair mismatches): the shipped bank's
  classification was generated against the template node tree in `courseTemplates.ts`
  (446 codes, 144 overlapping the skill schema's 452), so this is pre-existing legacy divergence,
  logged here not silently ignored. All 231 problems mentioning the 12 touched questions are of
  this same legacy classification kind (unchanged from baseline); there are **no** asset, image,
  criteria, marks, answer-area or MCQ-key problems on touched questions. Classification authority
  for the shipped bundle is the template build (below), which reported 0 unclassified.
- **Placeholder grep** on the 12 touched questions + the new stimulus (staged and rebuilt):
  0 hits for `ACTION_REQUIRED` prose, "preserved in packaged", "not retained", "must be attached",
  bracketed production notes, "See marking guidelines", or "..." ellipses. The only
  `action_required` occurrence is the `tags[]` value on the 3 copyright-withheld questions
  (build added it to course tags as designed). The printed "…" ellipsis in `sor2_2020_q21` is
  verbatim source text, not a placeholder.
- **Build**: `node scripts/build-template-bundles.mjs --course=studies-of-religion-2 --force`
  (from `frontend/`, after backing up the shipped `.qb` to scratch and staging all six per-year
  `.qbx`): `6 .qbx -> 1 .qb | 188 questions (288 nested) | 3 assets | 0 unclassified`.
  Top-level count 188 = before (188) − removals (0) ✓. Staged `.qbx` files were consumed by the build.
- **Rebuilt-bundle spot-check**: all 12 target keys match MG (answer letter and the single
  `is_correct` option agree); 3 asset files present in zip (`sor2_2020_q13_poster.png`,
  `sor2_2021_q12_brochure.png`, `sor2_2025_q17_diagram.png`); 1 stimulus with 2 links present;
  0 unclassified; parts sums clean. Untouched questions: no text-slot changes vs backup
  (only build-script `review_status` normalisation inside Q23–Q27 parts).
- Frontier builds/tests were **not** run (per pipeline annex; controller runs centrally).
  `scripts/copy-hsc-bundles.mjs`, unscoped builds, `work/template-audit/extract.py` were not run.

## What was NOT checked / residual risks

- The 176 untouched questions were not re-read against the papers (A80/S3 scope untouched;
  S3 boilerplate answers on Q11/Q22/Q23–Q33 remain as shipped, per scope rule 5).
- 2023 Q12–Q21 absence in shipped (above) — flagged, deliberately not restored here.
- Crop fidelity was checked by reading each PNG back (no clipping/stray furniture); embedded
  raster bytes were not pixel-compared against original XObjects (poster/diagram are vector
  renders from the page, brochure photos are the embedded rasters rendered in place).
- App-side rendering of a stimulus containing an image block was not exercised in the frontend
  (no frontend build run, per annex); the brochure text is fully transcribed in the stimulus
  blocks, so Q12/Q13 remain answerable even if the stimulus image does not render.
- `sor2_2020_q21`: B retained as best fit after restoring the full printed statement; C remains
  a close distractor. If the controller judges it still genuinely ambiguous, the one-line remedy
  is adding `action_required` to its `tags[]` (key/body unchanged).
- The three `action_required` questions remain unsolvable as shipped until NESA copyright
  permission for the withheld statement/source/stimulus is obtained; keys are MG-accurate but
  unverifiable from the shipped data.
