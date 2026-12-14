# Chinese Continuers — template repair log (2026-12-13)

Scope: every S1/S2 top-level question for `chinese-continuers` in
`docs/template-audit-2026-12-13.md` / `work/template-audit/findings/A05.txt`
(S1 = 48, S2 = 0; S3 = 8 and S4 = 2 are out of scope except where a touched
question required it, noted below).

Skill followed: `skills/templates/chinese-continuers-question-import.skill`
unzipped to `work/template-repair/chinese-continuers/skill/` (SKILL.md +
WORKFLOW.md read in full; audit with that copy's `scripts/audit_qbx.py` and
`import-schema.json`), plus the `question-schema` concepts. Chinese text was
copied character-for-character from the PDF text layer / page renders; no
Chinese characters were altered.

## 1. Source inventory (incl. audio search)

`exams/chinese-continuers/` contains exactly 12 files, nothing else
(recursive listing; no audio, stimulus booklet, or other non-PDF file exists):

| Year | Paper | Pages | Marking guide | Pages |
|---|---|---|---|---|
| 2020 | 2020-hsc-chinese-continuers.pdf | 12 | 2020-hsc-chinese-continuers-mg.pdf | 10 |
| 2021 | 2021-hsc-chinese-continuers.pdf | 20 | 2021-hsc-chinese-continuers-mg.pdf | 12 |
| 2022 | 2022-hsc-chinese-continuers.pdf | 16 | 2022-hsc-chinese-continuers-mg.pdf | 12 |
| 2023 | 2023-hsc-chinese-continuers.pdf | 16 | 2023-hsc-chinese-continuers-mg.pdf | 12 |
| 2024 | 2024-hsc-chinese-continuers.pdf | 16 | 2024-hsc-chinese-continuers-mg.pdf | 12 |
| 2025 | 2025-hsc-chinese-continuers.pdf | 16 | 2025-hsc-chinese-continuers-mg.pdf | 12 |

Every year has both a paper and a marking guide. No year is missing either.

Audio/script search (performed on the full text layer of all 12 PDFs):
Section I in every paper is headed "Section I — Listening and Responding"
with the printed instruction "You will hear EIGHT texts. Each text will be
read twice." The papers print only the question stems (and, for four table
items, the response table — see §4). The marking guides contain criteria and
sample answers only. The only other "Section I — Listening and Responding"
headings in the marking guides are the end-of-guide Mapping Grids (topic /
syllabus-outcome tables, e.g. 2020 MG Mapping Grid "Tourism and hospitality —
face-to-face conversation"), not transcripts. A case-insensitive search for
listening/transcript/script/audio/recording across all 12 PDFs returns only
those instructions, mapping-grid rows, and Section II/III mentions. Embedded
image count is 0 on every Section I paper page in all six years (checked with
PyMuPDF `get_images()`). Conclusion: no listening script or transcript exists
anywhere in the source for any of the 48 Section I questions; Rule 7 applies
to all 48. No transcript or translation was fabricated.

## 2. Pipeline path and working set

Feeding bundles are `imports/chinese-continuers/hsc/<year>-hsc-chinese-continuers.qbx`
(13 tops each, 78 total; ids `cc<year>_q1`–`q13`; marks match shipped).
Reconciliation against the shipped `frontend/public/templates/hsc/chinese-continuers/chinese-continuers.qb`
(78 tops, `course.json`, no assets, no stimuli): body/hint/answer/solution/
criteria/MCQ/marks/tags content matches shipped for all 78 tops except
`cc2024_q10` body, where the imports bundle ends with the extra line
"End of Question 10 text" that shipped does not have. Difficulty differs on
37 tops and node ids/codes/names differ throughout (shipped values are the
`build-template-bundles.mjs` remap + ancestor expansion). Because the imports
bundles do not match shipped exactly, the working set is the split-shipped
set per annex:

- `work/template-repair/chinese-continuers/bundles/<year>-hsc-chinese-continuers.qbx`
  (questions.json = {export_schema_version: 1, course_id: course_chinese_continuers,
  course_name: Chinese Continuers, questions: [...]} split from shipped
  `course.json` by year; shipped had no assets and no stimuli, so no asset
  members). All scratch work stayed under `work/template-repair/chinese-continuers/`.
- Backup of the original shipped file (before staging):
  `work/template-repair/chinese-continuers/backup/chinese-continuers.qb.orig`
  (50,317 bytes, sha256 prefix `1ae2b9805edaeb01`, identical to the original).

Pre-stage audit (`skill/scripts/audit_qbx.py --schema skill/import-schema.json`):
split-shipped baseline = 8 problems (6× `export_schema_version != 1` from my
split value 4, fixed to 1; 2× page furniture `HIGHER SCHOOL CERTIFICATE
EXAMINATION` in cc2022_q9/cc2023_q9 bodies, fixed by stripping the printed
header block — §4). The feeding imports bundles show the same 2 furniture
problems and nothing else. After edits the audit is clean (see §7).

## 3. Marks reconciliation (all years)

Printed totals are identical in structure every year: total 80 = Section I 25
(Q1–Q8) + Section II 40 (Part A 25: Q9 10 + Q10 15, except 2024 Q9 9 + Q10 16;
Part B 15: Q11) + Section III 15 (Q12 5 + Q13 10). Verified programmatically:
per-year top marks sum to 80 (2020–2025), Section I sums to 25 each year, and
every multipart parent equals the sum of its immediate parts (Q9/Q10 in all
six years; no mismatches). No mark allocations were changed.

## 4. Non-audio defects fixed on touched S1 questions

All 48 Section I questions were touched (tag, §5). Subordinate non-audio
defects found by page-by-page comparison of paper + MG against shipped data
were fixed in the bundles before staging:

- Printed response tables transcribed into the body as `table` blocks
  (render-verified against the paper page; stems otherwise unchanged):
  - `cc2021_q2` (2021 paper p.2): columns Product advertised / (blank);
    rows Where to purchase / (blank), Price / (blank).
  - `cc2022_q1` (2022 paper p.2): Cat | Description; Fur | (blank);
    Personality | (blank).
  - `cc2024_q1` (2024 paper p.2): Activity | Location; (blank) | Gymnasium;
    Swimming lesson | (blank).
  - `cc2025_q1` (2025 paper p.2): caption "Fangfang's Saturday schedule:" +
    Time | Activity; 6:00 am – 8:00 am | (blank); 10:00 am – 11:00 am |
    Piano lesson; Afternoon | (blank).
  The tables are response frames to be completed from the audio; adding them
  fixes the missing-table defect but the questions remain audio-dependent.
- `cc2021_q4` stem lead-in restored verbatim from the printed paper
  (2021 paper p.3): body now reads "What is the purpose of this announcement?
  To tell students to" so the fragment options complete the sentence.
- Truncated or divergent shipped answers replaced with the marking guide's
  sample answer verbatim (17 questions; MG page = PDF page of the -mg.pdf):
  cc2020_q8 (MG p.3, examples restored), cc2021_q5 (MG p.2), cc2021_q6
  (MG p.3), cc2021_q7 (MG p.3), cc2021_q8 (MG p.4; shipped benefits differed
  from MG), cc2022_q4 (MG p.2, final sister clause), cc2022_q5 (MG p.3),
  cc2022_q6 (MG p.3, incl. "Answers could include" points), cc2022_q7
  (MG p.4), cc2022_q8 (MG p.4), cc2023_q7 (MG p.3), cc2023_q8 (MG p.4),
  cc2024_q7 (MG p.3), cc2024_q8 (MG p.4), cc2025_q5 (MG p.3, incl.
  "Answers could include" points), cc2025_q7 (MG p.4; the two dollar amounts
  are written as "10 dollars"/"50 dollars" so the pair of `$` signs cannot be
  parsed as a maths span — the only wording deviation), cc2025_q8 (MG p.4,
  incl. "Answers could include" point).
- Garbled-character scan of all 48 shipped Section I questions (replacement
  characters, mojibake, repeated words, dot leaders): no hits. Section I
  stems/answers are English and clean; the A05 S4 garbles are in cc2020_q11
  and cc2023_q10 (untouched, §6).
- `cc2025_q6` visual flag checked: 2025 paper p.4 prints only the stem; the
  advertisement is heard, not printed (0 embedded images). No asset exists to
  attach; already covered by the audio tag.

Additionally, because the audit flagged page furniture in two Q9 bodies, the
printed header block (exam title / centre number / section header / "Read
both texts…" line) was stripped from the bodies of cc2022_q9, cc2023_q9,
cc2024_q9 and cc2025_q9 (S3 tops; stimulus text untouched). cc2022_q9 was
thereby touched, so its three parts' boilerplate solutions
("No published model answer; see marking criteria.") were replaced with the
MG sample answers verbatim (2022 MG pp.5–6; 七夕 characters taken from the
paper text layer, not the MG's compatibility-variant glyph).

## 5. MCQ key verification (independent check vs marking guides)

Without the audio, the options cannot be re-solved from content; the check
performed is (a) shipped key vs MG key, and (b) shipped option texts vs the
printed paper options. All six agree; no keys were changed.

| Question | Printed paper | MG key (Sample answer) | Shipped key | Options vs paper |
|---|---|---|---|---|
| cc2020_q3 | 2020 paper p.2 | B (2020 MG p.1) | B | identical |
| cc2021_q4 | 2021 paper p.3 | C (2021 MG p.2) | C | identical (fragments) |
| cc2022_q2 | 2022 paper p.2 | A (2022 MG p.1) | A | identical |
| cc2023_q2 | 2023 paper p.2 | B (2023 MG p.1) | B | identical |
| cc2024_q2 | 2024 paper p.2 | D (2024 MG p.1) | D | identical |
| cc2025_q2 | 2025 paper p.2 | C (2025 MG p.1) | C | identical |

Rebuilt key distribution: A=1, B=2, C=2, D=1 (6 MCQs) — sane, no all-one-letter skew.

## 6. Disposition of every S1/S2 id in A05 (48 ids; S2 = none)

Every Section I question keeps its printed stem, marks, criteria and (fixed)
answer/key, and carries the `action_required` tag because the listening audio
/ script exists nowhere in the source (§1 evidence). "Subordinate fix" notes
the non-audio defect repaired on that id in §4. Paper pages are PDF pages of
`<year>-hsc-chinese-continuers.pdf`; MG pages are of the -mg.pdf.

| id | Disposition | Evidence / subordinate fix |
|---|---|---|
| cc2020_q1 | action_required (audio absent) | Stem paper p.2; answer/criteria MG p.1 |
| cc2020_q2 | action_required (audio absent) | Stem paper p.2; MG p.1 |
| cc2020_q3 | action_required (audio absent) | MCQ key B verified §5; paper p.2, MG p.1 |
| cc2020_q4 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2020_q5 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2020_q6 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2020_q7 | action_required (audio absent) | Paper p.4; MG p.3 |
| cc2020_q8 | action_required (audio absent) + answer fixed | Answer restored MG p.3 (examples/statistic) |
| cc2021_q1 | action_required (audio absent) | Paper p.2; MG p.1 |
| cc2021_q2 | action_required (audio absent) + table fixed | Printed table added, paper p.2 (render) |
| cc2021_q3 | action_required (audio absent) | Paper p.2; MG p.2 |
| cc2021_q4 | action_required (audio absent) + stem fixed | Key C verified §5; lead-in restored, paper p.3 |
| cc2021_q5 | action_required (audio absent) + answer fixed | Restored MG p.2 |
| cc2021_q6 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2021_q7 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2021_q8 | action_required (audio absent) + answer fixed | Restored MG p.4 (render-checked) |
| cc2022_q1 | action_required (audio absent) + table fixed | Printed table added, paper p.2 (render) |
| cc2022_q2 | action_required (audio absent) | MCQ key A verified §5; paper p.2, MG p.1 |
| cc2022_q3 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2022_q4 | action_required (audio absent) + answer fixed | Restored MG p.2 |
| cc2022_q5 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2022_q6 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2022_q7 | action_required (audio absent) + answer fixed | Restored MG p.4 |
| cc2022_q8 | action_required (audio absent) + answer fixed | Restored MG p.4 |
| cc2023_q1 | action_required (audio absent) | Paper p.2; MG p.1 |
| cc2023_q2 | action_required (audio absent) | MCQ key B verified §5; paper p.2, MG p.1 |
| cc2023_q3 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2023_q4 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2023_q5 | action_required (audio absent) | Paper p.4; MG p.2 |
| cc2023_q6 | action_required (audio absent) | Paper p.4; MG p.3 |
| cc2023_q7 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2023_q8 | action_required (audio absent) + answer fixed | Restored MG p.4 |
| cc2024_q1 | action_required (audio absent) + table fixed | Printed table added, paper p.2 (render) |
| cc2024_q2 | action_required (audio absent) | MCQ key D verified §5; paper p.2, MG p.1 |
| cc2024_q3 | action_required (audio absent) | Paper p.2; MG p.2 |
| cc2024_q4 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2024_q5 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2024_q6 | action_required (audio absent) | Paper p.3; MG p.3 |
| cc2024_q7 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2024_q8 | action_required (audio absent) + answer fixed | Restored MG p.4 |
| cc2025_q1 | action_required (audio absent) + table fixed | Printed table added, paper p.2 (render) |
| cc2025_q2 | action_required (audio absent) | MCQ key C verified §5; paper p.2, MG p.1 |
| cc2025_q3 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2025_q4 | action_required (audio absent) | Paper p.3; MG p.2 |
| cc2025_q5 | action_required (audio absent) + answer fixed | Restored MG p.3 |
| cc2025_q6 | action_required (audio absent) | Paper p.4 stem only; no printed advertisement (0 images) |
| cc2025_q7 | action_required (audio absent) + answer fixed | Restored MG p.4 (amounts as words, §4) |
| cc2025_q8 | action_required (audio absent) + answer fixed | Restored MG p.4 |

No S1/S2 id was removed; no exact duplicates exist in this bank (13 distinct
printed questions per year; the shared Q11–Q13 rubrics flagged as candidate
duplicates in A05 are the printed boilerplate instructions for different
tasks, correctly kept).

Untouched legacy (REVIEW, out of S1/S2 scope, not modified):
- cc2022_q10 parts (a)–(d): solutions still read "No published model answer;
  see marking criteria." (A05 S3). The 2022 MG does publish sample answers
  for these parts; restoring them is a future S3 pass.
- A05 S3 incomplete answers on untouched tops (cc2021_q9-a wrong premise,
  cc2023_q9-c, cc2024_q9-c, cc2024_q10-d, cc2025_q9-c, cc2025_q10-c/d) and
  S4 items (cc2020_q11 word spacing, cc2023_q10 stray punctuation) were not
  changed.
- Q11–Q13 solutions read in part "No published model answer; written task
  assessed by criteria." with full MG criteria present; A05 classifies this
  as by-design, not a defect. Untouched.

## 7. Staging, rebuild and validation

Staging (danger handled per annex): original `.qb` backed up first (§2);
all six edited bundles staged into
`frontend/public/templates/hsc/chinese-continuers/` with 4-digit-year
filenames, then from `frontend/`:
`node scripts/build-template-bundles.mjs --course=chinese-continuers --force`
→ "6 .qbx -> 1 .qb | 78 questions (120 nested) | 0 assets | 0 unclassified".
Count 78 = shipped 78 − 0 documented removals. The script deleted the staged
`.qbx` files as designed; only the rebuilt `chinese-continuers.qb` remains
(uncommitted). `copy-hsc-bundles.mjs`, unscoped builds, `extract.py` and the
frontend build/tests were not run.

Validation results:
- `audit_qbx.py` (skill copy, skill schema) on the six edited bundles before
  staging: "No problems in the 6 audited bundle(s)" (78 tops, 42 parts,
  0 assets).
- `python work/template-repair/verify_slug.py chinese-continuers` on the
  rebuilt `.qb`: `tops=78 zip_assets=0 stimuli=0 mcq_keys={'B': 2, 'C': 2,
  'A': 1, 'D': 1} mcq=6`, `placeholder_hits=0`, `action_required_tagged=48`
  (exactly cc2020_q1–cc2025_q8).
- Spot-checked rebuilt `course.json` directly: the four printed tables are
  present as table blocks in cc2021_q2/cc2022_q1/cc2024_q1/cc2025_q1;
  cc2021_q4 stem carries the lead-in; cc2022_q9 body starts at the stimulus
  (奶奶：) with MG answers on parts (a)–(c); cc2021_q8 and cc2025_q7 carry the
  restored MG sample answers; per-year marks 80×6; all part sums match.
- Changed-top diff vs the original shipped bank: 52 tops (48 Section I tags,
  17 of them also answer, 4 of them also table body, cc2021_q4 also stem;
  plus cc2022_q9/cc2023_q9/cc2024_q9/cc2025_q9 body furniture strip, and
  cc2022_q9 part answers). All ids stable; no id mapping needed.

Not checked: the MCQ contents could not be independently re-solved (no audio
exists to solve from — verification is MG-key agreement plus printed-option
transcription, §5); Chinese stimulus texts in untouched Section II/III bodies
were not proofread character-by-character (only furniture lines were removed
from four Q9 bodies, stimulus characters untouched); page renders were made
for the four table pages, 2025 paper p.4 and 2021 MG p.4, other pages were
checked via the PDF text layer.
