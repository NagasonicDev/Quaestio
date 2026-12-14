# Modern History (2017) — template repair log (2026-12-13)

Shipped bank: `frontend/public/templates/hsc/modern-history-2017/modern-history-2017.qb`
Audit scope: A64 (`work/template-audit/findings/A64.txt`) — S1 29, S2 1, S3 95.
All 40 Section I questions (q001–q008 × 2014–2018) were in scope: 29 S1, 11 S3
(own-knowledge partly answerable, required source missing). S3 essay tops
(q009–q025, 95) were touched only where the same core question was in scope:
2016 Q18(b).

## 1. Source inventory (step 1)

`exams/modern-history/` — 22 PDFs, paper + marking-guide pairs, no other files
(no separate stimulus booklets/audio; the source booklet is the last pages of
each paper PDF):

| Years present (paper + MG both) | Notes |
|---|---|
| 2014, 2015, 2016, 2017, 2018 | In shipped bank (25 tops each, 125 total) |
| 2020, 2021, 2022, 2023, 2024, 2025 | Papers + MGs present but NOT in shipped bank; out of repair scope, not added |

No 2019 paper exists in the dir. Every shipped year has both a paper and a
marking guide — no year is paper-only or MG-only. Source booklet pages are
inside each paper (2014 pp.15–18, 2015 pp.15–19, 2016 pp.15–18, 2017 pp.15–18,
2018 pp.15–18). 2015 has Sources A–D only (no Source E); all other years A–E.

Copyright-suppressed sources found IN the official PDFs (content genuinely
absent — grey box, not extractable):

| Year / Source | Evidence in paper |
|---|---|
| 2014 Source A (German diary extract, tanks) | Source booklet p.2: grey box “Awaiting copyright” |
| 2014 Source C (Mail Online article, 10 Feb 2012, Graham Smith) | Source booklet p.3: grey box “Awaiting copyright” |
| 2016 Source D (Schütze Emil Amann account) | Source booklet p.3: grey “Awaiting copyright” bars |
| 2016 Source E (HP Willmott, “Armistice with Germany”) | Source booklet p.4: grey “Awaiting copyright” bars |
| 2017 Source E (Paris Peace Conference leaders) | Source booklet p.4: “This material cannot be displayed, due to copyright issues.” (footnote: *avowed – openly declared) |
| 2018 Source C (Punch Magazine cartoon, Nov 1916) | Source booklet p.3: “This material cannot be displayed, due to copyright issues.” |
| 2018 Source E (Simpkins/Jukes/Hickey extract on Spring Offensive) | Source booklet p.4: “This material cannot be displayed, due to copyright issues.” |

Per repair-prompt rule 7 these were NEVER reconstructed/guessed from marking
guides. Dependent questions keep their stem and guide key and carry the
`action_required` tag.

## 2. Working set and pipeline

- Working set: `imports/modern-history-2017/hsc/2014–2018 *.qbx` (5 files).
  Reconciled to shipped bank by question_id: identical 125 ids in identical
  order, identical bodies/answers/marks/keys. Differences vs shipped were
  classification only (imports carry the single authored node; shipped carries
  builder-expanded ancestor node lists) and difficulty on 15 Section I tops.
  Repair was therefore done on scratch copies of the imports
  (`work/template-repair/modern-history-2017/out/*.qbx`), preserving the
  shipped difficulty on the 41 touched tops. The builder re-expanded
  classification on rebuild (now 3–4 nodes/question, 0 unclassified).
- Backup of pre-repair shipped `.qb`:
  `work/template-repair/modern-history-2017/modern-history-2017.qb.bak`.
- Edits made by python zip edit (questions.json edited, assets added), then
  staged all 5 years and rebuilt with
  `node scripts/build-template-bundles.mjs --course=modern-history-2017 --force`
  from `frontend/`. Builder consumed/deleted the staged `.qbx` files.
  Scratch copies of the repaired `.qbx` remain in the `out/` dir above.

## 3. Per-year counts: before / after vs printed paper

Printed structure (all years): Section I 25 marks (Part A Q1–7 = 15,
Part B Q8 = 10); Section II 25 (attempt ONE of Q9–17); Section III 25
(Q18 a 10 + b 15, both parts); Section IV 25 (attempt ONE of Q19–25).
Candidate total = 100. The bank stores the full offered pool, so offered
marks sum to 450/year — this is correct, not a mismatch.

| Year | Tops before→after | Section I marks (printed 25) | Offered-pool marks | Assets before→after | Stimuli/links after |
|---|---|---|---|---|---|
| 2014 | 25 → 25 | 25 ✓ | 450 | 0 → 2 | 3 / 7 |
| 2015 | 25 → 25 | 25 ✓ | 450 | 0 → 4 | 4 / 10 |
| 2016 | 25 → 25 | 25 ✓ | 450 | 0 → 1* | 3 / 7 |
| 2017 | 25 → 25 | 25 ✓ | 450 | 0 → 2 | 4 / 8 |
| 2018 | 25 → 25 | 25 ✓ | 450 | 0 → 1* | 3 / 6 |
| Total | 125 → 125 | | | 0 → 10 distinct assets | 17 stimuli / 38 links |

*2016 and 2018 each contribute 1 asset file to the merged bank but more
image-bearing questions: 2016 poster (`mh2017-2016-source-a`) serves Q1+Q8;
2018 photo (`mh2017-2018-source-a`) serves Q1+Q6. Merged-bank asset count is
10 distinct byte-images (all hashes unique; builder dedupe by bytes retained
all 10).

No questions were removed. Question ids unchanged throughout.

Asset provenance: 9 graphical sources extracted as the embedded raster image
from the source-booklet page (photo/poster/cartoon/diagram/letter), converted
to JPEG (max width 1400px, q82); 2015 Source D bar graph is vector-only in the
PDF, cropped by page-region render at 300 dpi (crop verified visually —
axes/labels intact). Transcribed text sources were taken from the PDF text
layer. Fine alt text was written for every image (full descriptions incl.
poster slogans, graph values 1913–14 ≈4bn … 1917–18 ≈43bn marks, diagram
labels, cartoon details).

Body/display design: graphical sources are image blocks in the question body
(+ declared `assets[]`); text sources are stored once as a linked stimulus
(`stimuli`/`question_stimuli`, one per present source, linked to every
dependent question) and also prepended to the body where the audit's
1200-character body rule allows. 19 questions were “slimmed” to attribution
line + image in body with full transcription only in the linked stimulus
side-panel (audit_qbx requires this): 2014 q005/q006/q008; 2015
q001/q002/q003/q004/q007/q008; 2016 q002/q003/q004/q007/q008; 2017
q003/q007/q008; 2018 q004/q008. In 2015 q007/q008 the body image alt text was
also shortened to the first sentence (full alt retained in the stimulus).

## 4. Disposition table (every S1/S2 id, plus touched S3 Section I ids)

Fixed = required source(s) now present (page refs are source-booklet pages of
that year's paper; keys independently re-checked against the attached source
and the MG answer key — all shipped keys confirmed, no key changed).
action_required = at least one required source is copyright-suppressed in the
official PDF (evidence in §1); present sources are still attached/linked.

### S1 (29)

| id | disposition | evidence / source page |
|---|---|---|
| mh20172014q001 | action_required | Source A suppressed (2014 booklet p.2 grey “Awaiting copyright”). Key D kept from MG. Subordinate “ambiguous options” note resolves only if A is ever licensed. |
| mh20172014q002 | fixed | Source B photo extracted (booklet p.16, Bettmann/CORBIS trench photo + caption in alt). |
| mh20172014q003 | action_required | Source C suppressed (booklet p.3 grey box). Key D kept from MG. |
| mh20172014q005 | fixed | Source D diagram (booklet p.4, embedded image, labels in alt) + Source E diary text transcribed (booklet p.4). Slimmed body; full E text in stimulus. |
| mh20172014q006 | fixed | Source E text (booklet p.4) via stimulus. |
| mh20172014q008 | action_required (was already) | Source C suppressed; Source E attached (booklet p.4). |
| mh20172015q001 | fixed | Source A letter image + transcription (booklet p.2). |
| mh20172015q002 | fixed | Source A letter image + transcription (booklet p.2). |
| mh20172015q003 | fixed | Source B photo + caption text (booklet p.3). “Ambiguous” resolved: caption states Queen Mary appealed for sewing guilds “for the supply of garments” → key B defensible. |
| mh20172015q004 | fixed | Source B photo + caption (booklet p.3). |
| mh20172015q005 | fixed | Source C cartoon image (booklet p.4). |
| mh20172015q006 | fixed | Source D graph crop + data line/alt values (booklet p.5). |
| mh20172015q008 | fixed (action_required tag removed) | Sources A (letter) + C (cartoon) attached (booklet pp.2, 4). |
| mh20172016q001 | fixed | Source A WAAC poster image + slogan (booklet p.2). |
| mh20172016q003 | action_required | Source D suppressed (booklet p.3); Source C text attached (booklet p.3). |
| mh20172016q004 | fixed | Source C text (booklet p.3) via stimulus. |
| mh20172016q005 | action_required | Source D suppressed (booklet p.3 “Awaiting copyright”, Emil Amann). No present source to attach. |
| mh20172016q008 | fixed (action_required tag removed) | Source A poster + Source B text (booklet p.2). |
| mh20172017q001 | fixed | Source A U.S. poster image + slogan (booklet p.2). “Ambiguous” resolved: primary purpose is food-conservation in support of the Allied effort (“Eat less wheat… Defeat the Kaiser”) → D defensible over C (warn-only). |
| mh20172017q002 | fixed | Source B Hindenburg text (booklet p.3) via stimulus. |
| mh20172017q003 | fixed | Sources B + C texts (booklet p.3) via stimulus. “Ambiguous” resolved: C states army “increasingly weakened… forced back to Mons” → C; A (demoralised) is in B only, not evidenced in C. |
| mh20172017q004 | action_required | Source E suppressed (booklet p.4 “cannot be displayed”). Key A kept from MG. |
| mh20172018q001 | fixed | Source A Brooks photo (booklet p.2). “Ambiguous” resolved: soldiers sharing Christmas dinner in shell hole → camaraderie (C); danger is background, not the characteristic shown. |
| mh20172018q002 | fixed | Source B von Armin rations text (booklet p.2) via stimulus. |
| mh20172018q003 | action_required | Source C suppressed (booklet p.3, Punch cartoon). Key D kept from MG. |
| mh20172018q004 | fixed | Source D Hindenburg text (booklet p.4) via stimulus. |
| mh20172018q005 | action_required | Source E suppressed (booklet p.4). Key D kept from MG. |
| mh20172018q008 | action_required (was already) | Source E suppressed; Source D attached (booklet p.4). Subordinate authorship conflation FIXED in answer/solution: “Ludendorff's/Hindenburg's memoirs” → “Field-Marshal Paul von Hindenburg’s autobiography, Out of My Life (1920)”; “Villiers-” → “Villers-Bretonneux”. |

### S2 (1)

| id | disposition | evidence |
|---|---|---|
| mh20172016q018b | fixed | Mismatched generic answer (“own actions vs period”) replaced with an answer/solution aligned to the printed stem (differing perspectives/interpretations → significance) and 2016 MG p.7 Q18(b) band criteria (13–15 … 1–3 marks, allocation-first). Part (a) and other years' Q18 untouched (S3/S4 out of scope). |

### S3 Section I ids touched through shared sources (11)

| id | disposition | evidence |
|---|---|---|
| mh20172014q004 | fixed | Source D diagram (booklet p.4). |
| mh20172014q007 | action_required | Source A suppressed; Source D attached. |
| mh20172015q007 | fixed | Sources C (cartoon) + D (graph) (booklet pp.4–5). |
| mh20172016q002 | fixed | Source B text (booklet p.2). |
| mh20172016q006 | action_required | Source E suppressed (booklet p.4). |
| mh20172016q007 | action_required | Source D suppressed; Source C attached. |
| mh20172017q005 | action_required | Source E suppressed. |
| mh20172017q006 | action_required | Source E suppressed. |
| mh20172017q007 | fixed | Sources C text + D tank photo (booklet pp.3–4). |
| mh20172018q006 | fixed | Source A photo (booklet p.2). |
| mh20172018q007 | action_required | Source C suppressed; Source B attached. |

Result: S1 remaining = 9 (2014 q001/q003/q008, 2016 q003/q005, 2017 q004,
2018 q003/q005/q008); S2 remaining = 0. Total Section I `action_required`
after repair = 15 (9 S1 + 6 of the S3 above), all with documented suppression
evidence. 25 of 40 Section I questions are now fully sourced; the other 15
have every present source attached and only the suppressed source missing.

## 5. Validation performed

- `scripts/question_import/audit_qbx.py` (schema from the course skill dir) on
  the 5 repaired scratch bundles: **clean, no problems** (baseline imports were
  also clean; first repair pass produced 12 “body >1200 chars” problems,
  resolved by the slimming rule in §3, then clean).
- Builder: `5 .qbx -> 1 .qb | 125 questions (135 nested) | 10 assets |
  0 unclassified` — count equals before (125) minus 0 removals.
- Placeholder grep on rebuilt `course.json` question data (ACTION_REQUIRED,
  ‘preserved in packaged’, ‘not retained’, ‘must be attached’, ‘Solve the
  printed mathematical problem’, ‘Printed subquestion’, ‘[Figure’,
  ‘(image in original exam)’): **zero hits** in questions and in stimuli
  (the `action_required` tag on genuinely suppressed questions is the only
  tolerated occurrence).
- Spot-checks on rebuilt bundle: 17 stimuli / 38 links all resolve to real
  questions/stimuli; all 10 asset references resolve to files in the zip, no
  orphan assets; sampled bodies verified (2014q002 photo, 2015 graph alt +
  data, 2016q008 poster+text, 2017q003 B/C stimulus, 2018q008 authorship fix,
  2016q018b new answer); MCQ correct-option indexes identical to the shipped
  bank for every MCQ (keys independently confirmed defensible as noted in §4).
- Per-year Section I marks = 25 = printed; Q18 parts 10+15 = 25 ✓.

## 6. What was NOT checked / limitations

- S3 template-wide generic essay answers for Q9–Q17 and Q19–Q25 (95 tops) and
  other years' Q18 parts: not touched, not re-audited (out of scope per brief).
- 2020–2025 papers in `exams/modern-history/`: inventory only; not added to
  the bank (shipped scope is 2014–2018).
- Sections II–IV question bodies/marks were not re-extracted page-by-page;
  only Section I paper pages, source-booklet pages, and the MG Section I +
  Q18 pages were reviewed against the bank.
- `work/template-audit/extract.py` rerun and frontend build/tests: not run
  (controller annex reserves these centrally).
- 2015 Source A letter transcription was read from the scanned typewritten
  image in the PDF (the source is an embedded image, no text layer); wording
  verified against the image, including “every movement”.
- 2016 Source C wording “would have had to have been a negotiated peace”
  follows the PDF text layer line-break (“had t / have been”); sense-checked.
- Stimulus display: full text for the 19 slimmed questions (§3) is in the
  linked stimulus side-panel rather than inline body text, per the audit
  body's 1200-char rule — confirm the practice/test UI surfaces stimuli
  prominently enough for Section I source questions.

## 6. Post-repair removal (2026-12-13, user decision)

User decision (2026-12-13): questions whose necessary image/diagram is
copyright-suppressed in the printed paper must be REMOVED. Text-source
suppressions stay tagged. Applied to modern-history-2017 only: two 2018
Section I tops depending on Source C (Punch Magazine cartoon, Nov 1916;
suppressed at source booklet p.3, §1 above) were removed.

| id | decision | dependency evidence |
|---|---|---|
| mh20172018q003 | REMOVED | Stem: "What is the main message about British soldiers that is communicated in Source C?" (MCQ, key D). Source C is suppressed; no present source can substitute. |
| mh20172018q007 | REMOVED | Stem: "Use Sources B and C and your own knowledge... Describe the experience of life in the trenches for both Allied and German soldiers." (7 marks). Marking criteria require BOTH sources for full marks; answer/solution: "Source C shows clothing, tools and weapons, structure of trenches and mateship." Source C suppressed. |

Nothing else removed. The other tagged tops (text-source suppressions and
pre-existing essay tags) remain tagged `action_required` unchanged.

Method: pre-removal backup of shipped `.qb` copied to
`work/template-repair/modern-history-2017/modern-history-2017.qb.pre-removal.bak`
(SHA256 verified identical to shipped before edit). Scratch 2018 bundle
(`out/2018-hsc-modern-history-2017.qbx`) edited by python zip
edit/rezip (`remove_source_c.py`): 25 -> 23 questions, `question_stimuli`
6 -> 5 (mh20172018q007 -> mh2017-2018-source-b link dropped; mh20172018q003
had no link). Stimulus `mh2017-2018-source-b` kept (shared with survivor
mh20172018q002). All 5 year bundles staged into
`frontend/public/templates/hsc/modern-history-2017/` and rebuilt with
`node scripts/build-template-bundles.mjs --course=modern-history-2017 --force`
from `frontend/`: "5 .qbx -> 1 .qb | 123 questions (133 nested) | 10 assets |
0 unclassified".

Validation: `python work/template-repair/verify_slug.py modern-history-2017`
-> tops=123 (125 - 2 removals), placeholder_hits=0, stimuli=17,
MCQ 24 (was 25; q003 was the MCQ), action_required_tagged=35 (was 37; both
removed tops were tagged). Removed ids absent from rebuilt course.json; no
dangling `question_stimuli` refs; mh20172018q002 still linked to
mh2017-2018-source-b. Rebuilt `.qb` left uncommitted.

## Classification restore (2026-12-14)

Final-pass regression: 20 question nodes (incl. parts) lost syllabus
dot-point codes in the repair rebuild — staged bundles carried
topic-level `node_codes` only for the Q18 (a/b) and Q23 tops of each
year, and the builder remaps codes-first then expands ancestors
(`build-template-bundles.mjs:152-231`), so no dot point was restored.
HEAD shipped bundle had dot codes everywhere.

- Backup of pre-fix shipped `.qb` (123 tops, SHA256
  `24bbe4f8ed06edba93ee2403283744cbc4639bdecde56a65cdec8ce5fcc6db35`):
  `work/template-repair/modern-history-2017/modern-history-2017.qb.pre-classification-fix.bak`.
- HEAD map: `git show
  HEAD:frontend/public/templates/hsc/modern-history-2017/modern-history-2017.qb`
  `course.json` walked recursively, key = tuple path of
  (`question_id` or `part_label`), value = (`node_codes`, `node_names`).
  HEAD: 125 tops / 135 nodes, 0 duplicates.
- Working bundles: existing scratch
  `work/template-repair/modern-history-2017/out/2014-…2018-hsc-modern-history-2017.qbx`
  (5 bundles, 123 tops / 133 nodes; 2018 bundle is the post-removal one).
- Patch (`patch_classification.py`, report
  `classification-patch-report.json`): recursively, where scratch
  `node_codes` lacked a `/-D\d+$/` code and HEAD had one, set
  `node_codes`+`node_names` from HEAD. **Patched 20, unmatched 0**
  (113 nodes already had dot codes). Patched ids: for each year
  2014/2015/2016/2017/2018, the q018 top, its q018a and q018b parts,
  and q023 (e.g. `mh20172014q018`, `mh20172014q018a`,
  `mh20172014q018b`, `mh20172014q023`). Replaced topic-only
  values were `HSC-M2-T1` / `HSC-M2` (Q18s) and `HSC-M18-T1` (Q23s).
- Staged all 5 bundles (already 4-digit-year-prefixed) into
  `frontend/public/templates/hsc/modern-history-2017/` and rebuilt
  scoped from `frontend/`:
  `node scripts/build-template-bundles.mjs --course=modern-history-2017 --force`
  -> "5 .qbx -> 1 .qb | 123 questions (133 nested) | 10 assets |
  0 unclassified | 2042839 bytes". Rebuilt SHA256
  `513b2a1d658a6f8bb6ccfbc444fc9ce96072f4941db117213a59bbc2dc713dbe`.
  Builder consumed the staged `.qbx` files; scratch copies in `out/`
  retain the patch.
- Validation: tops unchanged at **123**; `python
  work/template-repair/verify_slug.py modern-history-2017` ->
  `placeholder_hits=0`, stimuli=17, MCQ=24 (A6/B6/C5/D7),
  action_required_tagged=35 (unchanged from post-removal);
  dot-point scan of rebuilt `course.json` (recursive, same logic as
  brief) -> **NO-DOTPOINT: 0**. The 20 patched nodes' rebuilt
  `node_codes` match HEAD sets exactly. No other question content
  changed (only `node_codes`/`node_names` in scratch bundles, then
  builder remap/expansion). Rebuilt `.qb` left uncommitted.
- Not checked: frontend `test:template-classifications` / build (per
  brief, controller runs centrally); untouched nodes keep their
  repaired-scratch single-dot classifications (not HEAD's longer
  pre-repair code lists) — dot-scan clean, but exact HEAD code-set
  equality holds only for the 20 patched nodes.
