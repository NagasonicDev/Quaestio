# HSC template question-bank audit — production site templates

Date: 2026-12-13 · Branch/commit: `main` @ `4f0e0b3` (after `git pull --ff-only`, 91 commits)
Scope: the 34 templates actually listed on the site (`COURSE_TEMPLATES` in
`frontend/src/lib/courseTemplates.ts`) and shipped as
`frontend/public/templates/hsc/<slug>/<slug>.qb` — **8,141 questions**.
Every shipped `.qb` was audited. Per-question detail is in
`work/template-audit/findings/A01.txt` … `A81.txt` (plus `b` files, see
“Reconciliation” below) generated during this audit; those files are the
authoritative qid-level record behind the headlines summarised here.

## Method

1. **Deterministic pass** (`work/template-audit/extract.py`): every question
   (including sub-parts, MCQ options, assets, linked stimuli) rendered to
   text; 2,298 candidate flags (missing-asset references, empty
   answers, placeholder stubs, duplicate stems, MCQ structural problems,
   marks/letter mismatches…). Keyword flags are *candidates only* — across
   the audit they had a high false-positive rate (e.g. “table below” where
   the table is flattened inline). Zero flags of type
   `asset_file_missing_from_zip`: whenever an image block exists, its file
   is in the `.qb`. Missing-diagram defects are questions that reference a
   figure/passage/audio but carry no image/stimulus at all.
2. **Per-question read** (81 assignments): read-only reviewer subagents
   (max 6 in parallel) read *every* question individually — stem sense,
   solvability, independently re-solved MCQs and checked the marked
   correct answer, verified required images/passages/audio are present
   (`[IMAGE]`/`[GRAPH]` block, ASSETS, linked STIMULUS, or data fully
   inline), confirmed/rejected each deterministic flag by reading.
3. **Controller spot-verification** against `course.json` in the shipped
   zips (below). Subagent maths/physics judgements were spot-checked, not
   re-derived en masse (see Limitations).

Severity: **S1** unsolvable as shipped · **S2** wrong or ambiguous marked
answer · **S3** partly answerable, or answer/model missing only ·
**S4** cosmetic. Counts are distinct top-level questions by worst defect,
unless stated.

### Verification performed by the controller

- **hospitality**: correct-answer distribution across all 155 MCQs is
  **A = 155/155**. The systematic all-A keying is confirmed in the shipped
  data; assignment A21 independently solved the questions and found
  86 wrong keys + 11 ambiguous (of 97 S2 lines).
- **economics-2011**: distribution A=59, B=21, C=20, D=20. Not all-A
  overall, but consistent with A09’s per-question finding that the whole
  2023 and 2024 MCQ sections (plus 2020_q7, 2022_q7, 2024_q5) are marked
  with the wrong option.
- **Placeholder papers confirmed by grep** in the rendered
  mathematics-extension-2 bank: all 16 HSC 2020 MCQs
  (`me2202001`–`me2202016`) read “Solve the printed mathematical problem
  using relevant reasoning and calculations.”; the bh2013 paper
  (q1–q16) is `ACTION_REQUIRED: transcribe…` throughout stems, options
  and solutions.
- **physics-2017**: zip contains 901 image assets. Sampled S1 questions
  `46U98H`, `DI19HW`, `OSIG1G` genuinely have `assets=[]`; `UX0VG0` has
  4 image assets but empty alt/text (the “directions absent” part of its
  S1 stands; the images themselves are attached).
- **health-and-movement-science**: `questions=0` confirmed — the shipped
  template is empty.
- **mathematics-standard**: 150 MCQs have no transcribed option text at
  all (options exist only as page images / bare letters).

## Per-template results

`q` = questions in shipped `.qb`; `assets`/`stimuli` from `course.json`;
`flags` = deterministic candidates (not confirmed defects).

| Template | q | assets | stimuli | flags | Headline (distinct tops) | Verdict |
|---|--:|--:|--:|--:|---|---|
| ancient-history-2017 | 252 | 0 | 0 | 6 | S1 36, S2 1, S3 118 | Sources A–E/M absent for nearly all source questions |
| biology-2017 | 200 | 6 | 0 | 103 | S1 51, S2 1, S3 64, S4 69, clean 15 | Diagrams/pedigrees/graphs mostly absent |
| chemistry-2017 | 216 | 0 | 0 | 86 | S1 82, S2 8, S3 85, S4 14, clean 27 | No images at all; placeholder options; shifted keys |
| chinese-continuers | 78 | 0 | 0 | 14 | S1 48, S3 8, S4 2 | All Section I listening audio absent |
| chinese-extension | 24 | 0 | 0 | 20 | S1 11, S3 1 (+Q1 solutions), S4 1 | Withheld film extract Q1/Q2 every year |
| design-and-technology | 87 | 0 | 0 | 7 | S1 3, S2 3, S3 2, S4 1 | Near-clean |
| earth-environmental-science | 203 | 3 | 1 | 41 | S1 95, S2 1, S3 4, S4 12, clean 91 | Worst truncation: 74 stems cut mid-sentence |
| economics-2011 | 167 | 0 | 1 | 84 | S1 30, S2 26, S3 47 (issue counts) | 2023/2024 keys systematically wrong |
| engineering-studies | 253 | 307 | 1 | 67 | S1 ≈52, S2 ≈11, S3 ≈12, S4 ≈11 | Figure-dependent items mostly figure-less |
| english-advanced | 75 | 0 | 34 | 8 | S1 9, S3 6, S4 8, clean 52 | Linked stimuli work; 4 copyright-notice stimuli empty |
| english-extension | 20 | 0 | 0 | 5 | S4 7 only | Cleanest template |
| english-standard | 55 | 0 | 0 | 14 | S1 6, S3 49 | Boilerplate “See marking guidelines” solutions |
| enterprise-computing | 12 | 0 | 0 | 1 | S1 1, S3 3, clean 5 | Small; online-exam references absent |
| food-technology | 168 | 0 | 0 | 2 | S3 9, S4 5 | Near-clean |
| french-continuers | 84 | 0 | 0 | 8 | S1 48, S3 24, clean 12 | Section I listening absent every year |
| french-extension | 24 | 0 | 0 | 14 | S3 24 (template-wide) | Extracts inline (good); placeholder solutions |
| geography | 162 | 0 | 2 | 29 | S1 101, S3 17, S4 4, clean 39 | Stimulus-booklet sources never attached |
| health-and-movement-science | 0 | 0 | 0 | 0 | — | **Empty template shipped** |
| hospitality | 228 | 0 | 0 | 80 | S1 16, S2 97, S3 25, S4 22, clean 68 | All 155 MCQ keys marked A (verified) |
| industrial-technology | 574 | 4 | 0 | 70 | S1 ≈116, S2 ≈2, S3 ≈11, S4 ≈34 | “(image in original exam)” placeholder options |
| italian-continuers | 82 | 0 | 0 | 7 | S1 ≈40 tops (52 issue lines), S3 4, sound 26 | Listening absent; 2021–25 stems are placeholders |
| italian-extension | 24 | 0 | 0 | 32 | S1 11, S3 7, S4 2, clean 10 | Omitted prescribed extract (copyright) |
| legal-studies-2009 | 609 | 0 | 0 | 11 | S1 17, S2 5, S3 221, S4 33 | Stems intact; ~220 essay answers are boilerplate |
| mathematics-advanced | 188 | 97 | 0 | 65 | S1 21, S2 4, S3 3, S4 39 | No-correct-option MCQs; 2021 = duplicate of 2020 |
| mathematics-extension-1 | 999 | 415 | 1 | 528 | S1 ≈188, S2 ≈251 (see breakdown) | Split by source — see maths section |
| mathematics-extension-2 | 1,556 | 695 | 0 | 641 | S1 ≈214 tops, S2 ≈350 (see breakdown) | Split by source — see maths section |
| mathematics-standard | 418 | 389 | 0 | 42 | S1 18, S2 12, S3 19, S4 ≈135, clean 234 | Page-image options; Std1=Std2 duplicates |
| modern-history-2017 | 125 | 0 | 0 | 5 | S1 29, S2 1, S3 95 | All Section I sources absent; generic essay answers |
| music-1-2010 | 24 | 0 | 0 | 23 | S1 24 (all) | No audio shipped at all |
| music-2-2010 | 20 | 0 | 0 | 36 | S1 16, S3 4 | No audio/scores shipped |
| physics-2017 | 846 | 1,801* | 0 | 155 | S1 63, S2 39, S3 52, S4 54, clean 606 | Import artefacts: stub stems, bracketed placeholders |
| studies-of-religion-1 | 126 | 0 | 0 | 44 | S1 5, S3 66, clean 55 | Missing sources x5; boilerplate answers x65 |
| studies-of-religion-2 | 188 | 0 | 0 | 50 | S1 11, S2 1, S3 78, S4 2, clean 96 | Missing sources; boilerplate answers x78 |
| visual-arts | 54 | 0 | 0 | 0 | S1 18, S3 36 | Plate images not bundled; no model answers |

\* 1,801 asset references in `course.json`; 901 distinct image entries in the zip.
Totals: **8,141 questions**; roughly **1,370 S1** and **700+ S2** top-level
questions (distinct-by-worst-defect per assignment; maths double returns
reconciled preferring the later return — see below). Deterministic flags
(2,298) overlap these categories and were confirmed/rejected per question.

## Findings by category (source for all: `frontend/public/templates/hsc/<slug>/<slug>.qb`)

### 1. Required stimulus missing — the largest S1 class

- **Listening audio / transcripts (languages + music):**
  chinese-continuers Section I Q1–Q8 ×6 years (48 S1, e.g. all
  `cc20xx_q1`–`q8`); french-continuers Section I ×6 years (48 S1);
  italian-continuers listening (2020 stems without dialogue; 2021–2025
  are descriptor placeholders such as “see 2021 HSC paper” with no stem
  at all); music-1-2010 **24/24** (every stem needs a played excerpt,
  `assets=0`); music-2-2010 16/20 tops (excerpts/scores absent,
  `m2_2010_201501`…`201903`, plus `m2_2010_201904` incomplete).
- **Source booklets never attached (history/geography):** geography is
  the worst case — **101 of 162** questions depend on stimulus-booklet
  Sources A–O / photos / maps / graphs that exist only as descriptions
  inside solutions (e.g. `geo202411` ambiguous plus answer/solution
  mismatches `geo202205`, `geo202221`, `geo202506`, `geo202513`,
  `geo202515`). ancient-history-2017: named Sources A–M absent
  (`ah202002`…; caption-only Sources F–M `ah202005`–`ah202012`;
  `ah202402`–`ah202404`, `ah202502`–`ah202504`; `ah202335`).
  modern-history-2017: all 40 Section I questions (`mh20172014q001`–
  `q008` … `mh20172018q001`–`q008`) lack Sources A–E/photos.
- **Diagrams/graphs/photos essential to the answer:**
  biology-2017 labelled diagrams, pedigrees, meiosis/karyotype figures
  and graph curves (51 S1 — e.g. `bio202011`, `bio202018`,
  `bio202015`, `bio202116`, `bio202123`; 2025 series `qhsc202512/515/517`
  unflagged by keywords but read-confirmed);
  chemistry-2017 spectra/graphs/structures with **zero** `[IMAGE]`
  markers in the whole bank (82 S1);
  earth-environmental-science 13 visual-dependent MCQs;
  engineering-studies 23 missing-diagram MCQs + 13 missing drawing/view
  parts (A11) and 13 more (A12: `1SSGUZ`, `F0Q1CD`, `4CDDLR`, `J4GZRL`,
  `8F7DIA`, `0AST2Q`, `TC5MAE`, `1FEGK5`, `5YRMHH`, `PCR47H`, `5EK0FZ`,
  `8364Y4`, `DRC954`);
  industrial-technology 32 image-identification MCQs + 13
  figure-dependent short answers (A22), 22 + 9 (A23);
  visual-arts plate images (18 S1, captions only — `va202001`–`va202503`
  Q1–Q3 each year);
  italian-extension/chinese-extension prescribed extracts withheld for
  copyright (11 S1 each: `ce202001`/`ce202002` series;
  `2020-hsc-italian-extension01/02` series);
  studies-of-religion-1/2 missing sources/stimuli (5 + 11 S1 — e.g.
  `sor1_2020_q10`, `sor1_2022_q8`, `sor2_2020_q18`, `sor2_2025_q18`);
  english-advanced 4 copyright-notice stimuli (`ea202201/205/505/523`)
  + 5 missing screenshots.

### 2. Placeholder / transcription-incomplete imports (S1 by construction)

- mathematics-extension-2 HSC 2020 MCQs `me2202001`–`me2202016`:
  body is literally “Solve the printed mathematical problem…” — no
  stem, data or options (grep-confirmed, 16 hits).
- mathematics-extension-2 bh2013 paper q1–q16 and nsb18q13–q16:
  `ACTION_REQUIRED: transcribe…` / “Printed subquestion…” placeholders
  in stems, options and solutions (grep-confirmed).
- physics-2017 **stub stems**: sub-tasks exist only in ANSWER/SOLUTION
  (e.g. A67: 14 subparts — `R7C5ZB`, `291M81`, `1RMUGN`, …; A68:
  `X5Y4ZC`, `YVE52Q`, …; A75: 18 leaves — `5U2INX`, `55XW0K`, …;
  A71 heading-only stems `4PVW2C`, `G2BEUB`, `1U8C7F`, …) and bracketed
  student-facing placeholders stored as question text
  (“[Figure not available…must be attached]”, “Awaiting copyright” —
  e.g. `DI19HW`, `42PJD9`, `8WJF3K`, `1V8X6K`, `G8FDBH`).
- hospitality: 12 MCQs whose table options were destroyed into
  `(option)` placeholders (`hosp2020fb_q8` family); engineering-studies:
  `[Figure unavailable…]` options (e.g. `S32BTT`, `6EL45O`);
  industrial-technology: 20 MCQs with “(image in original exam)”
  options (A22, incl. `elec202207` stem “The f”, `multi202203` “Only 1”);
  mathematics-standard: 150 MCQs with no transcribed option text;
  italian-continuers 2021–2025 listening stems absent entirely.

### 3. Wrong or ambiguous marked answers (S2)

- **hospitality — systematic:** all 155 MCQs marked A; A21 found
  86 with a different correct option (e.g. `bs`-style errors are
  economics; hospitality examples in A21) + 11 ambiguous. Verified
  distributionally (155/155 A).
- **economics-2011 — systematic by year:** entire 2023 (`q1,2,3,5,6,8,9,
  14,15`) and 2024 (`q2,6,7,8,9,10,12,13,15,16,17,18,19,20`) MCQ sections
  marked A-wrong, plus `2020_q7`, `2022_q7`, `2024_q5`; `2025_q19/q20`
  have no correct option; 2023 option lists are shifted by one question.
- **mathematics school trials (ext1/ext2):** dozens of wrong keys,
  no-correct-option MCQs and wrong extended answers (see breakdown;
  e.g. ext2 A45b S2=50 lines; A46 S2=38). HSC-year questions are
  mostly clean by contrast.
- **chemistry-2017:** 8 S2 — shifted keys `chem202102/103/205/406/408/518`,
  ambiguous `chem202018/403`.
- **physics-2017:** alt-text contradicts key/SOL in a recurring set
  (`7HR15I`, `7JSX11`, `ZXC277`, `7R6TFY`, `YF6G8M`, `818YUW`, `2JMW74`,
  `94YCQ2`, `C251VX`, `GK4VDU`, `WKUO0I` A78/A77) — if the images are
  correct, the alts are wrong; either way one is. Plus wrong-physics
  model answers (`3SLBU2` direction reversal, `DW7HWU-a(i)` Vt
  direction, `9ANDMP` J/kWh 30× error, `RMCSY9`, `OV6G1Q`).
- **mathematics-advanced:** `adv2020q1`/`adv2021q1`/`adv2023q3`/
  `adv2024q6` domain MCQs offer no correct option; wrong worked answers
  `adv2020q20` (321.5 km, not 5.4), `ma2025q17-c` (n=154), `ma2025q26`.
- Singletons worth fixing individually are listed per template in the
  findings files (e.g. design-and-technology `dt202008/dt202106/dt202302`
  ambiguous; ancient-history-2017 `ah202416` part-b marks=1 for 15;
  biology-2017 `bio202119` two defensible).

### 4. Missing or boilerplate answers (S3, question itself solvable)

Template-wide generic solutions (“See marking guidelines”, band
descriptors, tautological restatements of the task):
legal-studies-2009 ≈221 tops (incl. 101 consecutive essays
`ls201725`…`ls202325`); modern-history-2017 80 essay tops;
studies-of-religion-1 65, studies-of-religion-2 78 (138 leaves);
english-standard 49; french-extension 24 (every parent);
french-continuers writing models 24; biology-2017 extended answers 64;
chemistry-2017 85; ancient-history-2017 118; visual-arts 36
(`va202004`–`va202509` Q4–Q9, ANSWER only “Extended written response
(25 marks).”); chinese-extension Q1 solutions (25 parts);
economics-2011 generic q24s; food-technology 9 (placeholder/tautological
or example-omitting models); mathematics-standard 9 missing-ANSWER
tops in A63 (`ms22023std218/223/228/230/233/236/237`,
`ms12025std111/112`). Counting caveat: if the app treats these pointers
as acceptable filler, most S3s above collapse to “answer support
missing” rather than defective questions — but students get no model,
criteria or worked answer.

### 5. Truncated / garbled stems

- **earth-environmental-science is the worst template:** 74 extended
  stems cut mid-sentence (A08 S1=95 incl. 5 bare-letter answers;
  `ees202414` stimulus only inside `ees202413`).
- mathematics-extension-2 A47 S3 group: bodies that are only an
  equation with no task, task inferable only from the solution
  (`sol02-c-i`, `sol03-a-i`, …); A45/A52 “references absent ‘printed’
  material” pattern (`q12-9`…`q16-9` tops).
- Garbled OCR/encoding throughout older imports (e.g. biology-2017
  `ÔÇô` artefacts; chinese templates pre-pull had extensive OCR garble —
  deleted upstream, see baseline note).

### 6. Duplicates

- mathematics-standard: **Std1 = Std2 near-identical pairs** — A62
  ≈30 pairs (2020/2021/2022), A63 ≈28 more (2023 ×9, 2024 ×10, 2025 ×9+;
  full id lists in findings/A62.txt, A63.txt).
- mathematics-advanced: `adv2021q1`–`q31` are exact duplicates of
  `adv2020q1`–`q31` (q23/q24 order swapped).
- mathematics-extension-1: entire paper duplicated under two school
  names (`me1-baulkham-hills-2012-1..14` = `me1-north-sydney-boys-2012-q1..q14`);
  cross-paper repeats (`north-2013-2` = `baulkham-2014-4`, etc.).
- mathematics-extension-2: `jr1205` = `barker2024-q3` exact duplicate;
  industrial-technology cross-year exact repeats (`multi202205` =
  `multi202011`, `elec202202` = `elec202011`); hospitality exact
  FB/KO stream duplicates (22 S4 lines in A21).

### 7. Cosmetics (S4, systemic)

Production meta-text stored in student-facing fields (“printed figure
preserved in packaged source-page asset” — 15 maths-standard stems;
“Answer this part of the question.” physics parents ×8+; editorial
notes in solutions); wrong `src` metadata (physics `2ME0ZB`, `CHPAQ7`,
`XHO9KX`, `GW20Q2`; ancient-history-2017 part ids
`ancient-history-2017-undefined` on 212 parts); flattened/scrambled
tables (data present but alignment lost — industrial-technology,
engineering); duplicated sentences; unclosed LaTeX in ANSWER fields
(ext2 with-solutions series); shared-stimulus scenarios buried in the
previous question’s option D (legal-studies-2009: 15 MCQs, e.g.
`ls201105`–`ls201108` scenario only in `ls201104`-D — counted S1 there
because the scenario is missing from the question itself).

## Mathematics: results are source-dependent, not template-wide

The three maths templates mix sub-banks of very different provenance.
Aggregating by template alone would mislead remediation:

- **Sound sub-banks (“with-solutions” papers):** Fort Street, Girraween
  and James Ruse with-solutions papers in ext1/ext2 (assignments
  A53–A61) are near-clean: A53 S4-only (13 cosmetic, 58/71 clean —
  every key independently verified), A54 5 flawed of 66, A57 1 S2 of
  61, A58 S1=S2=S3=0 (8 S4 of 58), A59 S4-only, A60 1 S1 + 4 S2 of 65,
  A61 1 S1 + 2 S2 of 45; Girraween ext1-style papers in A55/A56 similar.
  Defects are cosmetic: unclosed LaTeX, duplicate distractors,
  missing domain qualifiers, leaked editorial meta.
- **Defective sub-banks (scan-imported school trials):** ext1
  assignments A32–A41 and ext2 A42–A52 (Abbotsleigh/Ascham/Baulkham/
  Fort/North/Ruse scan papers without solutions transcribed) run
  40–70% defective per assignment: missing diagrams/data, false given
  identities, no-correct-option MCQs, dozens of wrong keys and wrong
  extended answers, garbled LaTeX from lost command initials
  (`\frac`→`rac`… — partly a render artefact, counted only where the
  maths itself is wrong). Plus the placeholder papers in §2.
- **mathematics-standard:** HSC papers with page-image assets — most
  questions usable, but 150 MCQs have no transcribed options and
  Std1/Std2 duplicate pairs inflate the bank; worked keys are mostly
  right where text exists (A62/A63 S2 = 12 tops).
- **mathematics-advanced:** modern HSC years mostly sound; defects are
  the 2020/2021 no-correct-option domain MCQs, 13 missing-graph MCQs,
  the 2021=2020 duplication, and a few wrong worked answers.

Recommendation: quarantine/re-key the scan-imported ext1/ext2 trial
papers as a block (re-transcribe from source PDFs with solutions), and
keep/repair the with-solutions series in place.

## Empty template

`health-and-movement-science.qb` ships with **0 questions** (verified).
It is listed on the site. Either populate it or remove it from
`COURSE_TEMPLATES`.

## Reconciliation of double returns

Eight assignments returned twice with conflicting counts (A36, A38,
A39, A40, A41, A44, A45, A49). Both versions are preserved
(`findings/Axx.txt` + `Axxb.txt`); this report follows the **later /
larger-read return** (A36 106q, A38 107q, A39b 110q, A40b 103q,
A41b 32q, A44b 91q, A45b 101q, A49b 86q) and flags the discrepancy
where it changes a headline. Readers aggregating counts should use
exactly one version per assignment.

## Pre-pull baseline (superseded scope)

Before the pull to `4f0e0b3`, this audit ran against the then-local
checkout (`9d563f4`, 54 templates / 8,700 questions); those findings are
preserved in `work/template-audit/findings-prepull-9d563f4/`. Upstream
has since deleted 20 templates (incl. agriculture — as the user had
intended; removal confirmed in the pull) and repaired/rebuilt the
remaining banks. This report covers only the current 34. The pre-pull
pass already showed the same dominant classes (missing sources/audio,
placeholder options in engineering-studies, mathematics-advanced stubs
— the last of which upstream has since rebuilt with real stems/assets);
per-template pre/post deltas are not itemised here.

## Limitations

- Images were judged by presence + alt text, **not pixel-inspected**
  en masse. Physics “alt contradicts key” S2s assume the stored alt is
  what students see; if the images are right, fix alts, not keys.
  Conversely, image-only MCQs with present assets were accepted where
  text/alt determines the key.
- S3 counts of generic “See marking guidelines” answers per question;
  whether that is a defect depends on app behaviour (pointer vs filler).
- Subagent maths/physics judgements were spot-verified (distributions,
  placeholder greps, asset checks), not independently re-derived for
  every question.
- Chunk LaTeX escape garbling (`\frac`→`rac` etc.) is a rendering
  artefact of the audit tooling; subagents were instructed to restore
  it mentally and count only unrecoverable/wrong mathematics.
- Findings files live under `work/` (gitignored) and will not ship with
  the repo; regenerate with `work/template-audit/extract.py` +
  `compact.py` + `make_assignments.py` if needed.

## Priority recommendations

1. **Fix or remove the worst students:** music-1-2010 / music-2-2010
   (no audio — unusable), health-and-movement-science (empty),
   geography source booklets (attach stimuli or drop Section I MCQs),
   hospitality + economics-2011 keys (re-key from marking guidelines;
   both verified systematically wrong).
2. **Attach missing stimuli where licensing allows** (history sources,
   biology/chemistry/economics diagrams, visual-arts plates — note
   several are explicitly copyright-withheld; those questions should be
   removed or replaced, not left as caption-only stubs).
3. **Rebuild the scan-imported maths trial papers** (ext1/ext2
   A31–A52 range) from source PDFs; delete the placeholder papers
   (`me2202001`–`2016`, bh2013, nsb18q13–16) until transcribed.
4. **Physics:** re-extract stub-stem questions from source PDFs
   (tasks + figures into stems), strip bracketed production notes from
   student text, fix alt texts that contradict keys.
5. **Answers:** replace template-wide boilerplate solutions with real
   marking criteria/models (legal-2009, modern-history-2017,
   religion-1/-2, english-standard, french-extension) or explicitly
   mark those questions “no model answer” in the UI.
6. **Dedupe:** mathematics-standard Std1/Std2 pairs, advanced
   2021=2020, ext1 whole-paper duplicate; tag shared stems by paper.
7. **Transcribe options as text** wherever only page images carry them
   (mathematics-standard 150 MCQs, hospitality page assets) so keys are
   verifiable and accessible.
