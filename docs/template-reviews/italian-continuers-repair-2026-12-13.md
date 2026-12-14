# Italian Continuers — template repair log (2026-12-13)

Template slug: `italian-continuers` · Shipped file: `frontend/public/templates/hsc/italian-continuers/italian-continuers.qb` (rebuilt, uncommitted)
Audit: `docs/template-audit-2026-12-13.md` + `work/template-audit/findings/A25.txt` (82 shipped; S1 52 issue lines, S3 4, sound 26)
Skills followed: `skills/templates/italian-continuers-question-import.skill` unzipped to `work/template-repair/italian-continuers/skill/` (SKILL.md + WORKFLOW.md contract + import-schema.json); question-schema concepts per WORKFLOW §§2,5-9.

## Source inventory (exams/italian-continuers/, recursive)

18 PDFs, no other files, **no audio files** (no mp3/wav/m4a or any non-PDF):

| Year | Paper | Marking guide | Transcript (Section I script) |
|---|---|---|---|
| 2020 | 2020-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |
| 2021 | 2021-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |
| 2022 | 2022-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |
| 2023 | 2023-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |
| 2024 | 2024-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |
| 2025 | 2025-hsc-italian-continuers.pdf | ...-mg.pdf | ...-transcript.pdf |

Rule 7 consequence: because a printed transcript exists for every year and every Section I question, **no listening question is blocked on audio** — transcripts were attached verbatim as linked stimuli (never fabricated). Every Section I question in the shipped bank has a transcript segment (2020: Q1-8, 2021: Q1-8, 2022: Q1-7, 2023: Q1-7, 2024: Q1-8, 2025: Q1-8; familiarisation texts excluded, they have no question).

## Pipeline path / working set

- Reconciled `imports/italian-continuers/hsc/*.qbx` (83 tops: 15/14/13/13/14/14) vs shipped 82: **not an exact content match** — imports additionally contain `ic2025_q6`; body differs on 10 writing tops; parts differ on 15 tops; difficulty/node expansion differs throughout. Per annex, the working set is therefore the shipped bank split per year.
- Split: shipped `course.json` → `work/template-repair/italian-continuers/staged-original/{2020..2025}-hsc-italian-continuers.qbx` (`questions.json` only; shipped bank has no assets). Backup of pre-repair .qb: `work/template-repair/italian-continuers/backup-italian-continuers.qb`.
- Edits (python unzip/edit/rezip, other members untouched; no assets exist to preserve): `work/template-repair/italian-continuers/apply_edits.py` → `work/template-repair/italian-continuers/staged-fixed/*.qbx` (final staged copies; same files were copied to `frontend/public/templates/hsc/italian-continuers/` for the build and consumed by it).
- Pre-stage audit: `python work/template-repair/italian-continuers/skill/scripts/audit_qbx.py work/template-repair/italian-continuers/staged-fixed --schema work/template-repair/italian-continuers/skill/import-schema.json --all` → 82 tops, 50 parts, 0 assets; **13 problems, all the pre-existing legacy long-body pattern** (reading passages kept inline in parent bodies, identical ids/chars to the unedited imports baseline of 13; listed under Residual REVIEW). All other errors resolved (incl. 3 MCQ-part answer_area hits found and fixed during pre-stage).
- Staging/build (scoped only): copied the six 4-digit-year `.qbx` into `frontend/public/templates/hsc/italian-continuers/`, then from `frontend/`: `node scripts/build-template-bundles.mjs --course=italian-continuers --force` → `6 .qbx -> 1 .qb | 82 questions (132 nested) | 0 assets | 0 unclassified`. Count == 82 − 0 removals. `copy-hsc-bundles.mjs`, unscoped build, extract.py and frontend build/tests were **not** run.
- Controller check: `python work/template-repair/verify_slug.py italian-continuers` →
  `tops=82 zip_assets=0 stimuli=45 mcq_keys={'A': 2, 'D': 1, 'B': 2, 'C': 1} mcq=6`, `placeholder_hits=0`, `action_required_tagged=0`.

## Marks reconciliation (printed paper per year: total 80)

All years: Section I 25 + Section II Part A 25 + Part B 15 + Section III 15 (Q12 5 + Q13 10) = **80**. Bank tops sum to 90 in 2020-2024 because both Q13 alternatives (a) and (b) at 10 marks are stored as separate tops (printed attempt-one-of-two); this is the shipped design, unchanged. Parts sum to parent for every multipart question (verified programmatically on the rebuilt .qb: 0 mismatches).

| Year | Tops | Marks (tops sum) | Section I printed check |
|---|---|---|---|
| 2020 | 15 | 90 (2+3+3+3+4+1+4+5=25; Q9 10 incl. split MCQ top q9c; Q10 15; Q11 15; Q12 5; Q13 10×2) | Q1-8 = 25 ✓ |
| 2021 | 14 | 90 (2+2+3+4+3+1+5+5=25; Q9 10; Q10 15; Q11 15; Q12 5; Q13 10×2) | Q1-8 = 25 ✓ |
| 2022 | 13 | 90 (2+3+3+1+4+5+7=25; Q8 10; Q9 15; Q10 15; Q11 5; Q12 10×2) | Q1-7 = 25 ✓ |
| 2023 | 13 | 90 (2+3+3+4+4+3+6=25; Q8 10; Q9 15; Q10 15; Q11 5; Q12 10×2) | Q1-7 = 25 ✓ |
| 2024 | 14 | 90 (2+3+3+3+1+4+4+5=25; Q9 11; Q10 14; Q11 15; Q12 5; Q13 10×2) | Q1-8 = 25 ✓ |
| 2025 | 13 | **86** (2+3+3+3+4+1+5=21; Q9 10; Q10 15; Q11 15; Q12 5; Q13 10×2) | Q1-8 printed = 25; shipped bank has no Q6 (see Known omission) |

## What was changed (summary)

- **Listening stimuli (45):** verbatim transcript segment per Section I question attached as a linked stimulus (`stim-ic{year}-q{n}`, title “{year} HSC Italian Continuers — Section I listening transcript, Question {n}”) linked via `question_stimuli` to the owning top (multipart parents for 2022 Q7 / 2023 Q7). Speaker labels retained; `[Sound of a beep]`-type printed annotations retained. No transcript text was written or translated by the repair.
- **Placeholder stems replaced verbatim** from the printed papers for every 2021-2025 listening top and every placeholder reading part; 2020 stems were already verbatim and kept.
- **Boilerplate answers/criteria replaced:** every “See marking guidelines.” on touched questions replaced with the MG sample answer (verbatim, line-joined) and MG criteria (allocation-first). 2020 answers/criteria already matched the MG and were kept.
- **Hidden MCQs converted to structured multiple_choice** (same top ids): `ic2021_q6` (D), `ic2022_q4` (B), `ic2024_q5` (C), `ic2025_q7` (B) — options transcribed as text from the paper, keys = MG keys, each independently re-solved from the transcript and confirmed as the only defensible option. Plus pre-existing structured MCQs verified: `ic2020_q6` (A), `ic2020_q9c` (A, independently verified — “collo di bottiglia” hinders focus; A25 false-positive note concurred). Key distribution A2 B2 C1 D1.
- **Printed MCQ parts kept as parts** (top count/ids unchanged; options transcribed as text lines in the part body, answer = key letter, trailing answer_area retained for the audit gate): `ic2022_q9` part (d) key C, `ic2023_q7` part (b) key D, `ic2024_q9` part (c) key B — each key = MG and independently verified. (Skill-preferred split into separate MCQ tops following the `ic2020_q9c` precedent was not done because the annex count rule requires 82 − removals tops; flagged in Concerns.)
- **`ic2021_q7` flattened:** printed Q7 is one 5-mark question with no parts; the shipped invented parts (a)2/(b)3 placeholders were removed (nested ids `ic2021_q7-a/b` gone; top id/stable marks unchanged), stem/answer/criteria now the printed/MG single question.
- **ic2020_q3 table:** “(event)” placeholders removed; printed Tuesday-events table kept with blank time labels; events supplied by the attached transcript.
- **Writing prompts corrected to the printed paper where the shipped prompt was from a different year** (found during page-by-page reconciliation; same ids/marks/criteria): `ic2021_q12`, `ic2021_q13a`, `ic2021_q13b`, `ic2023_q11`. Untouched writing prompts (2020 Q11-13, 2022 Q10-12, 2023 Q10, 2024 Q11-13, 2025 Q11-13) were checked against their papers and match.
- **`ic2021_q11` instruction sentence** restored verbatim (see disposition table).
- No assets: the papers contain no figures/graphs/photos requiring crops (forms/posters/tables are text and were transcribed as text); shipped bank had 0 assets and remains 0.

## Disposition table (every A25 S1/S2 id, plus the 4 S3 ids)

Count: S1 52 issue ids + S3 4 ids = 56 rows. fixed-from-script (listening): 45 tops. fixed (reading/writing): 7 tops. partially fixed (printed design): 1 (`ic2021_q11`, S3). action_required (rule 7): **0**. Removed: **0 tops** (only invented nested parts `ic2021_q7-a/b`).

| ID | Severity (A25) | Defect (A25) | Disposition | Evidence |
|---|---|---|---|---|
| ID | Severity (A25) | Defect (A25) | Disposition | Evidence |
|---|---|---|---|---|
| ic2020_q1 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q2 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q4 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q5 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q7 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q8 | S1 | listening stimulus missing | fixed-from-script | 2020 transcript Qn segment attached as linked stimulus stim-ic2020-qn (verbatim); printed stem and MG-matching answer/criteria kept |
| ic2020_q6 | S1 | MCQ missing stimulus, key unverifiable | fixed-from-script | Transcript Q6 attached (stim-ic2020-q6); key A independently verified against transcript (Gianni: under-18s show maturity/ideas and should have a voice) and MG Q6 key A |
| ic2020_q3 | S1 | placeholder stimulus events '(event)' in body table | fixed-from-script | Body table placeholders removed; printed table kept (10 am filled, 12/3/6 pm blank labels as printed p.3); transcript Q3 attached (stim-ic2020-q3) supplies guided tour / treasure hunt / cinema-language presentation; shipped answer matches MG Q3 sample |
| ic2021_q1 | S1 | listening stimulus missing; answer 'See marking guidelines' | fixed-from-script | Transcript Q1 attached (stim-ic2021-q1); printed stem kept; answer and marking criteria replaced with 2021 MG Q1 sample/criteria verbatim |
| ic2021_q2 | S1 | listening stimulus missing; answer 'See marking guidelines' | fixed-from-script | Transcript Q2 attached (stim-ic2021-q2); printed stem kept; answer and marking criteria replaced with 2021 MG Q2 sample/criteria verbatim |
| ic2021_q3 | S1 | listening stimulus missing; answer 'See marking guidelines' | fixed-from-script | Transcript Q3 attached (stim-ic2021-q3); printed stem kept; answer and marking criteria replaced with 2021 MG Q3 sample/criteria verbatim |
| ic2021_q4 | S1 | listening stimulus missing; answer 'See marking guidelines' | fixed-from-script | Transcript Q4 attached (stim-ic2021-q4); printed stem kept; answer and marking criteria replaced with 2021 MG Q4 sample/criteria verbatim |
| ic2021_q5 | S1 | listening stimulus missing; answer 'See marking guidelines' | fixed-from-script | Transcript Q5 attached (stim-ic2021-q5); printed stem kept; answer and marking criteria replaced with 2021 MG Q5 sample/criteria verbatim |
| ic2021_q6 | S1 | placeholder descriptor only, no question/audio | fixed-from-script + converted to MCQ | Printed Q6 is MCQ (paper p.5): stem/options transcribed verbatim, key D = MG Q6 and independently verified (Liliana wants to relax/escape, rejects crowded Surfers/windsurf); transcript Q6 attached (stim-ic2021-q6) |
| ic2021_q7 | S1 | placeholder descriptor only (incl. invented parts a/b) | fixed-from-script, parts flattened | Printed Q7 is a single 5-mark question (no parts): stem verbatim, MG Q7 sample answer/criteria, transcript Q7 attached (stim-ic2021-q7); invented parts ic2021_q7-a/b removed (nested ids only, top id stable) |
| ic2021_q8 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim; MG Q8 sample answer/criteria; transcript Q8 attached (stim-ic2021-q8) |
| ic2022_q1 | S1 | placeholder descriptor only, no question/audio/transcript | fixed-from-script | Printed stem verbatim (paper Section I Q1); MG Q1 sample answer/criteria; transcript Q1 attached (stim-ic2022-q1) |
| ic2022_q2 | S1 | placeholder descriptor only, no question/audio/transcript | fixed-from-script | Printed stem verbatim (paper Section I Q2); MG Q2 sample answer/criteria; transcript Q2 attached (stim-ic2022-q2) |
| ic2022_q3 | S1 | placeholder descriptor only, no question/audio/transcript | fixed-from-script | Printed stem verbatim (paper Section I Q3); MG Q3 sample answer/criteria; transcript Q3 attached (stim-ic2022-q3) |
| ic2022_q5 | S1 | placeholder descriptor only, no question/audio/transcript | fixed-from-script | Printed stem verbatim (paper Section I Q5); MG Q5 sample answer/criteria; transcript Q5 attached (stim-ic2022-q5) |
| ic2022_q6 | S1 | placeholder descriptor only, no question/audio/transcript | fixed-from-script | Printed stem verbatim (paper Section I Q6); MG Q6 sample answer/criteria; transcript Q6 attached (stim-ic2022-q6) |
| ic2022_q4 | S1 | placeholder descriptor only | fixed-from-script + converted to MCQ | Printed Q4 is MCQ: stem/options verbatim, key B = MG Q4 and independently verified (Marco insists on studying, tells Tina to go without him); transcript Q4 attached (stim-ic2022-q4) |
| ic2022_q7 | S1 | placeholder descriptor only (parent + parts a/b) | fixed-from-script | Parent body context line (interview with Alinta); parts (a) 2m/(b) 5m stems verbatim; MG Q7(a)/(b) answers/criteria; transcript Q7 attached to parent (stim-ic2022-q7) |
| ic2023_q1 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q1); MG Q1 sample answer/criteria; transcript Q1 attached (stim-ic2023-q1) |
| ic2023_q2 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q2); MG Q2 sample answer/criteria; transcript Q2 attached (stim-ic2023-q2) |
| ic2023_q4 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q4); MG Q4 sample answer/criteria; transcript Q4 attached (stim-ic2023-q4) |
| ic2023_q5 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q5); MG Q5 sample answer/criteria; transcript Q5 attached (stim-ic2023-q5) |
| ic2023_q6 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q6); MG Q6 sample answer/criteria; transcript Q6 attached (stim-ic2023-q6) |
| ic2023_q3 | S1 | placeholder descriptor only | fixed-from-script | Printed poster-fill stem + poster labels as printed (p.3); MG Q3 table answer; transcript Q3 attached (stim-ic2023-q3) |
| ic2023_q7 | S1 | placeholder descriptor only (parent + parts a/b incl. q7-a/b) | fixed-from-script (part b MCQ kept as part) | Part (a) stem/answer/criteria verbatim from paper/MG; part (b) is printed MCQ: stem + options A-D transcribed in part body, key D = MG Q7(b) and independently verified (Matteo exasperated at ultimatum); transcript Q7 attached to parent (stim-ic2023-q7) |
| ic2024_q1 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q1); MG Q1 sample answer/criteria; transcript Q1 attached (stim-ic2024-q1) |
| ic2024_q3 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q3); MG Q3 sample answer/criteria; transcript Q3 attached (stim-ic2024-q3) |
| ic2024_q4 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q4); MG Q4 sample answer/criteria; transcript Q4 attached (stim-ic2024-q4) |
| ic2024_q6 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q6); MG Q6 sample answer/criteria; transcript Q6 attached (stim-ic2024-q6) |
| ic2024_q7 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q7); MG Q7 sample answer/criteria; transcript Q7 attached (stim-ic2024-q7) |
| ic2024_q8 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q8); MG Q8 sample answer/criteria; transcript Q8 attached (stim-ic2024-q8) |
| ic2024_q2 | S1 | placeholder descriptor only | fixed-from-script | Printed form stem + given fields as printed (p.2); completed-form answer from MG Q2; transcript Q2 attached (stim-ic2024-q2). Note: printed form phone 0912 345 678 kept in stem; MG sample answer prints 0412 345 678 (used in answer) |
| ic2024_q5 | S1 | placeholder descriptor only | fixed-from-script + converted to MCQ | Printed Q5 is MCQ: stem/options verbatim, key C = MG Q5 and independently verified (customer facing expensive engine quote seeks second opinion); transcript Q5 attached (stim-ic2024-q5) |
| ic2025_q1 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q1); MG Q1 sample answer/criteria; transcript Q1 attached (stim-ic2025-q1) |
| ic2025_q2 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q2); MG Q2 sample answer/criteria; transcript Q2 attached (stim-ic2025-q2) |
| ic2025_q4 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q4); MG Q4 sample answer/criteria; transcript Q4 attached (stim-ic2025-q4) |
| ic2025_q8 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim (paper Section I Q8); MG Q8 sample answer/criteria; transcript Q8 attached (stim-ic2025-q8) |
| ic2025_q3 | S1 | placeholder descriptor only | fixed-from-script | Printed table stem + row labels as printed (p.3); MG Q3 completed-table answer; transcript Q3 attached (stim-ic2025-q3) |
| ic2025_q5 | S1 | placeholder descriptor only | fixed-from-script | Printed stem verbatim; MG Q5 sample answer/criteria; transcript Q5 attached (stim-ic2025-q5) |
| ic2025_q7 | S1 | placeholder descriptor only | fixed-from-script + converted to MCQ | Printed Q7 is MCQ (shipped wrongly as short_answer): stem/options verbatim, key B = MG Q7 and independently verified (camera found but gift receipt proof missing); transcript Q7 attached (stim-ic2025-q7) |
| ic2022_q9 | S1 | passage inline but part questions placeholders (all parts) | fixed | Passage kept inline as shipped; parts (a)(b)(c)(e) stems verbatim from answer booklet (paper pp.15-16), answers/criteria from MG Q9(a)-(e); printed MCQ part (d) kept as part with stem+options A-D in body, key C = MG Q9(d) independently verified (products may be made overseas) |
| ic2023_q8 | S1 | passage inline but part questions placeholders | fixed | Passage kept; parts (a)(b)(c) stems verbatim (answer booklet pp.2-3), answers/criteria from MG Q8(a)-(c) (b/c answers as lists as in MG) |
| ic2023_q9 | S1 | passage inline but parts placeholders; passage said truncated at 'EMILIO' | fixed (passage complete as printed) | Page image checked (paper p.8): EMILIO is the signature closing Marianna's preceding post, not a heading for missing text — passage order intro/Angela/opera/Gianluca/dementia/Marianna/earbuds/Emilio is complete as printed; printed stems (b) Gianluca/metafora, (c) Marianna/Rosetta, (d) Emilio's parents and MG Q9 samples all use this signature attribution. Parts (a)-(e) stems verbatim, answers/criteria from MG |
| ic2024_q9 | S1 | passage inline but part questions placeholders | fixed | Passage kept; parts (a)(b)(d) stems verbatim (answer booklet pp.2-3), answers/criteria MG Q9(a)(b)(d); printed MCQ part (c) kept as part with stem+options in body, key B = MG Q9(c) independently verified (Irene liked the French family) |
| ic2024_q10 | S1 | passage inline but part questions placeholders | fixed | Passage kept; parts (a)-(d) stems verbatim (answer booklet pp.5-6), answers/criteria from MG Q10(a)-(d) |
| ic2023_q12a | S1 | truncated extended prompt, duplicate options | fixed | Body replaced with printed Q12(a) verbatim (paper p.11: advice article for Year 10 students) |
| ic2023_q12b | S1 | truncated extended prompt, duplicate options | fixed | Body replaced with printed Q12(b) verbatim (paper p.11: local newspaper article evaluating a public-interest event) — no longer identical to 12a |
| ic2021_q11 | S3 | missing presupposed content (Email 3 replies to unwritten Email 2; Email 2 content missing) | partially fixed; residual is printed design | Printed instruction sentence restored verbatim (paper p.10: 'Emails 1 and 3 are from Adri. Read both emails carefully...'); paper itself prints Email 2 blank ('Write this email in a writing booklet') and Email 3 presupposes the student-authored Email 2 — that inference is the set task, stimulus emails 1+3 present, MG criteria present; no source content exists to restore and nothing fabricated |
| ic2022_q8 | S3 | answer missing only ('See marking guidelines') | fixed | Parts (a)-(c) answers and criteria replaced with MG Q8(a)-(c) verbatim; stems/passage already printed-correct |
| ic2025_q9 | S3 | answer missing only | fixed | Parts (a)-(c) answers/criteria replaced with MG Q9(a)-(c) verbatim |
| ic2025_q10 | S3 | answer missing only | fixed | Parts (a)-(d) answers/criteria replaced with MG Q10(a)-(d) verbatim (b as list as in MG) |

## Additional fixes found during reconciliation (not in A25)

- `ic2021_q6`, `ic2022_q4`, `ic2024_q5`, `ic2025_q7`: shipped as short_answer placeholders; printed as MCQs — converted (see above).
- `ic2022_q9` part (d), `ic2023_q7` part (b), `ic2024_q9` part (c): printed MCQs shipped as placeholder short-answer parts — stem+options+key now present in the part body (see above).
- `ic2021_q12`, `ic2021_q13a`, `ic2021_q13b`, `ic2023_q11`: shipped writing prompts did not match the printed papers for those years (tasks from another year); bodies replaced verbatim with the printed prompts. A25 had counted these tops sound; paper cross-check shows they were wrong-prompt defects, now fixed at the same ids/marks.
- `ic2021_q7`: shipped parts (a)/(b) do not exist in print; flattened (see above).

## Known omission not restored: ic2025_q6

The shipped bank has no `ic2025_q6` (A25 notes the q5→q7 gap). The printed 2025 paper Q6 (4 marks, “Compare the speakers’ views.”, p.4), its transcript segment (Melissa vs Alessandro on gym membership) and MG Q6 sample answer all exist, and `imports/italian-continuers/hsc/2025-*.qbx` contains a placeholder `ic2025_q6`. It was **not** added because the annex staging rule requires the rebuilt count to equal 82 − documented removals (82 tops, 0 removals), and it is not an A25 S1/S2 id. Consequence: 2025 Section I in the shipped bank totals 21/25 printed marks. Restoring it (= 83 tops) needs a controller decision; the parsed transcript segment is preserved in `work/template-repair/italian-continuers/transcripts.json` (2025 Q6) for that fix.

## Residual REVIEW (legacy, untouched by this repair)

- Pre-stage `audit_qbx.py` reports exactly 13 problems, all “body copies N characters of text; long source text belongs in a stimulus” on reading-passage parents whose bodies were already inline in the shipped bank (unchanged text): ic2020_q9 (1770), ic2020_q9c (1846), ic2020_q10 (2183), ic2021_q9 (1662), ic2021_q10 (2417), ic2022_q8 (1855), ic2022_q9 (2419), ic2023_q8 (1893), ic2023_q9 (2189), ic2024_q9 (1718), ic2024_q10 (2081), ic2025_q9 (1804), ic2025_q10 (2063). Identical set to the unedited imports baseline; moving passages to stimuli bank-wide was out of scope (smallest-diff; passages are complete and correctly ordered as printed).
- Writing tops keep SOLUTION “No sample answer provided; assess against the above criteria.” — A25 explicitly did not count these, and the MGs publish criteria bands only for writing (no sample answers exist to transcribe).
- Multipart parent marking_criteria remain the shipped single-line form (e.g. “10 marks: responds to all parts of Question 9.”) on reading parents; allocations are correct and audit-clean.
- Some shipped part-level classifications inherit Year 11 (PRE-*) node paths on HSC questions (pre-existing pipeline expansion artefact in the shipped data, e.g. ic2022_q9-a); codes/ids/names are mutually consistent and classifications resolve (0 unclassified), but topic accuracy of parts was not re-audited.

## Verification performed

- Pre-stage skill audit (above): no errors beyond the 13 legacy long-body REVIEW items.
- Placeholder scan of rebuilt questions+stimuli: 0 hits for ACTION_REQUIRED / “See marking guidelines” / “see YYYY HSC paper” / “(event)” / “audio not available” / “preserved in packaged” / “not retained” / “must be attached” / “(image in original exam)”; no `(see ...` stems remain; no `action_required` tags (none needed — all rule-7 material was resolvable from transcripts).
- `verify_slug.py italian-continuers`: tops=82, stimuli=45, placeholder_hits=0, action_required_tagged=0, mcq=6 with keys A2 B2 C1 D1.
- Rebuilt .qb spot-checks vs backup: top ids identical set and order (82); nested ids 132 (only `ic2021_q7-a/b` removed); 45 stimuli and 45 links all resolve; parts-sum mismatches 0; sampled converted MCQs, MCQ parts, flattened ic2021_q7, fixed writing prompts and a sample stimulus (stim-ic2025-q7) inspected in the staged bundles.
- Marks: parts sum to parents everywhere; per-year totals reconciled above.
- MCQ keys independently re-solved from transcripts/passages for ic2020_q6, ic2020_q9c, ic2021_q6, ic2022_q4, ic2022_q9(d), ic2023_q7(b), ic2024_q5, ic2024_q9(c), ic2025_q7 — all agree with the MG keys; no key disagreements found.

## Not checked

- Frontend production build/tests (forbidden by annex for this repair) and in-app rendering of stimuli/links (verified structurally in the .qb only).
- Pixel-level inspection of figures: none exist in these papers (text-only sections; the 2023 Q9 page was rendered and read to resolve the EMILIO attribution).
- Oral examination (not part of this bank/papers’ written sections) and part-level topic classification accuracy (see Residual REVIEW).
- `ic2025_q6` content beyond confirming its existence in paper/transcript/MG/imports (not restored, see above).
