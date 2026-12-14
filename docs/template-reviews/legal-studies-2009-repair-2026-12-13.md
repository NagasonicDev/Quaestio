# Repair log — legal-studies-2009 (2026-12-13)

Template slug: `legal-studies-2009` · Shipped file rebuilt:
`frontend/public/templates/hsc/legal-studies-2009/legal-studies-2009.qb` (uncommitted)

## Skill copy and working-set path taken

- **Skill copy used (mandatory override):** `skills/templates/legal-studies-2009-question-import.skill`
  unzipped to `work/template-repair/legal-studies-2009/skill/`; followed that copy's
  `SKILL.md`, `WORKFLOW.md`, `import-schema.json`, `nodes.txt`, `course-instructions.md`,
  `scripts/` throughout. The installed `.opencode/skills` copy was not used.
- **Working-set path taken:** `imports/legal-studies-2009/hsc/*.qbx` are empty stubs
  (`questions: []`, 224–1798 bytes), so they do **not** match the shipped bank. Per the
  fallback instruction, the shipped `legal-studies-2009.qb` `course.json` (609 top-level
  questions) was split into 16 per-year `.qbx` bundles in scratch
  (`work/template-repair/legal-studies-2009/staged/`), edited there, validated, staged into
  `frontend/public/templates/hsc/legal-studies-2009/`, and rebuilt with the scoped build
  command. Pre-rebuild backup: `work/template-repair/legal-studies-2009/shipped-backup/legal-studies-2009.qb`.
- **Source material:** `exams/legal-studies/` — 16 years (2010–2025), paper + marking
  guide pairs (32 PDFs). Every touched question was checked against the rendered paper
  page (visual inspection, not text extraction alone) and the MG Section I answer key.

## Counts and marks reconciliation

| Year | Tops (before = after) | MCQ | Short | Extended | Sum of top marks in bank | Printed attainable total |
|---|---|---|---|---|---|---|
| 2010 | 33 | 15 | 2 | 16 | 450 | 100 |
| 2011 | 39 | 20 | 4 | 15 | 400 | 100 |
| 2012 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2013 | 39 | 20 | 4 | 15 | 400 | 100 |
| 2014 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2015 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2016 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2017 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2018 | 39 | 20 | 3 | 15 | 400 | 100 |
| 2019 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2020 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2021 | 39 | 20 | 4 | 15 | 400 | 100 |
| 2022 | 39 | 20 | 4 | 15 | 400 | 100 |
| 2023 | 39 | 20 | 4 | 15 | 400 | 100 |
| 2024 | 38 | 20 | 3 | 15 | 400 | 100 |
| 2025 | 38 | 20 | 3 | 15 | 400 | 100 |
| **Total** | **609** | | | | | |

Printed structure (2011–2025): Section I 20 MCQ = 20; Section II Q21–24 = 15 and Q25 = 15;
Section III attempt two option questions × 25 = 50; total 100. The bank contains **all**
option questions as alternatives (7 options × 2 × 25 = 350), hence bank top-marks sum of
400 per year (450 in 2010, whose structure is 15 MCQ + Q16 (10) + Q17 (25) + two-of-eight
option essays = 100 attainable, all eight stored). No marks were changed by this repair:
per-year sums and per-question marks/parts are byte-equivalent to the shipped bank
(verified programmatically, 0 diffs). Parts sum to parents everywhere (audit clean on
this check). No question was removed; surviving ids are unchanged (609 before, 609 after).

## S1/S2 disposition table (A27, A28, A29 — every S1/S2 id)

Audit totals for this template: S1 17, S2 5, S3 221 (boilerplate essays, out of scope).

### S1 — shared stimulus buried in previous question's option D: FIXED via linked stimulus (16)

Each scenario was moved out of the host question's option D into a proper shared
`stimuli` entry in that year's `.qbx`, linked with `question_stimuli` to every follower
(per the skill's stimuli rule). Host option D was restored to its printed short text.
Scenario wording was verified on the rendered paper page **and** cross-checked verbatim
against the shipped host-D appendix strings. Keys below are from the MG Section I key
(p.1 in every year) and were independently re-solved; all match the shipped keys.

| Question | Disposition | Source evidence |
|---|---|---|
| ls201105, ls201106, ls201107, ls201108 | fixed — linked stimulus `ls2011-q5-8-stimulus` | 2011 paper p.3 ("Use the following information to answer Questions 5–8" + boxed Alex/Dale/Shane scenario); MG p.1: Q5=A, Q6=B, Q7=B, Q8=C; host ls201104 D restored to "Retribution" |
| ls201209, ls201210, ls201211 | fixed — linked stimulus `ls2012-q9-11-stimulus` | 2012 paper p.4 (Jordan/Darcy/Ariel boxed scenario); MG p.1: Q9=A, Q10=B, Q11=C; host ls201208 D restored to "local, state and federal governments." |
| ls201216, ls201217, ls201218 | fixed — linked stimulus `ls2012-q16-18-stimulus` | 2012 paper p.6 (Kim/Ashley, both 14, spray-paint boxed scenario; printed intro has no trailing period — scenario text transcribed as printed); MG p.1: Q16=C, Q17=C, Q18=D; host ls201215 D restored to "No conviction recorded" |
| ls201403, ls201404 | fixed — linked stimulus `ls2014-q3-4-stimulus` | 2014 paper p.2 ("Andrew illegally downloaded music from the internet."); MG p.1: Q3=C, Q4=C; host ls201402 D restored to "Supreme Court" |
| ls201419, ls201420 | fixed — linked stimulus `ls2014-q19-20-stimulus` | 2014 paper p.6 (Judy substantial-impairment boxed scenario); MG p.1: Q19=D, Q20=C; host ls201418 D restored to printed text; ls201420 D also had the next-section header truncated (see trivial fixes) |
| ls202004, ls202005 | fixed — linked stimulus `ls2020-q4-5-stimulus` | 2020 paper p.3 (Jordan/Terry plan to burn down abandoned building); MG p.1: Q4=C, Q5=D; host ls202003 D restored to "Ratio decidendi" |

### S1 — copyright-suppressed stimulus: ACTION_REQUIRED (1)

| Question | Disposition | Source evidence |
|---|---|---|
| ls201424 | action_required — kept, tagged `action_required`; speech **not** fabricated | 2014 paper p.13: grey box printed "Awaiting copyright" in place of the Debus Second Reading Speech extract (heading "THE HONOURABLE ROBERT DEBUS, ATTORNEY-GENERAL, Second Reading Speech, Law Enforcement (Powers and Responsibilities) Bill 2002 (NSW), 17 September 2002" and the stem "To what extent does the criminal in vestigation process balance the rights of victims, suspects and society? In your answer, refer to the above statement." are printed). The suppression token "Awaiting copyright" was removed from the student-facing body (printed heading + stem kept verbatim, including the printed "in vestigation" spacing). Boilerplate solution replaced with MG-derived content; marking criteria rewritten cleanly from 2014 MG p.4 Q24 bands (13–15 / 10–12 / 7–9 / 4–6 / 1–3); the old trailing page-furniture criterion item was dropped. |

### S2 — wrong/ambiguous marked answers (5)

All five keys below are the MG keys (verified on MG p.1 each year). Where the printed
wording is genuinely ambiguous or defective, the question is kept verbatim, tagged
`action_required`, and the solution records the defect — no correction was invented
(audit-closure rule 3). The import format requires exactly one correct option, so the
MG key is retained as the flagged option in each case.

| Question | Disposition | Source evidence |
|---|---|---|
| ls201315 | action_required — B ("in custody") and C ("on remand") are both literally true as printed; C retained as MG key | 2013 paper p.5 Q15; MG p.1 Q15=C. Solution now states both readings and the MG key. |
| ls201512 | action_required — C ("Probation") also defensible for a 14-year-old first conviction; D retained as MG key | 2015 paper p.5 Q12; MG p.1 Q12=D. Solution now states the ambiguity and the MG key. |
| ls201718 | action_required — printed defect: self-defence is a complete defence (cf. ls201511, 2015 Q11=C), so no listed option is a partial defence; D retained verbatim as MG key | 2017 paper p.6 Q18; MG p.1 Q18=D. Solution records the defect. |
| ls201809 | action_required (already tagged) — all four answers accepted by MG; A retained as the single flagged option the format requires | 2018 paper p.4 Q9; MG p.1: Q9 "No best answer*", "*All four answers were accepted as correct." Production meta-text about "canonical representation" removed from the solution. |
| ls201819 | action_required (already tagged) — B and D both accepted by MG; B retained as flagged option | 2018 paper Q19; MG p.1: Q19 "B and D*", "*Both B and D were accepted as correct." Meta-text removed from the solution. |

**S1/S2 remaining undispositioned: 0.** Of the 22, 16 are fixed outright; 6 remain
flagged `action_required` by design (1 copyright-suppressed essay, 3 printed-ambiguous/
defective MCQs, 2 MG multiple-accepted MCQs). No S1/S2 question was removed.

## Trivially-safe S3/S4 fixes applied alongside (not a wholesale S3 sweep)

- **Exam-header truncation (16 questions):** `ls201015`, `ls201120`, `ls201220`,
  `ls201320`, `ls201420`, `ls201520`, `ls201620`, `ls201720`, `ls201820`, `ls201920`,
  `ls202020`, `ls202120`, `ls202220`, `ls202320`, `ls202420`, `ls202520` — option D (the
  last MCQ of each paper) carried an appended next-section header
  ("20XX HIGHER SCHOOL CERTIFICATE EXAMINATION Legal Studies 30 marks … Part A …").
  Option D was truncated at the header marker to its printed text; where the solution
  carried the same appendix (ls201720, ls202120, ls202220, ls202320, ls202520) it was
  truncated to the correct-option text. Each truncated D is a short complete option.
- **ls202516 (2025 Q16, audit S3):** flattened table options re-sliced to the printed
  row pairings on the 2025 paper p.5 (A Corrective Services NSW / deciding security
  classifications for offenders — MG p.1 Q16=A, key unchanged); stray body fragment
  removed.

All other S3 boilerplate essay solutions (≈220) and remaining S4 items were left
untouched, per scope. Host questions ls201104/ls201208/ls201215/ls201402/ls201418/
ls202003 were touched only to remove the appended scenario that caused the S1s.

## Validation performed

1. **Skill audit (`scripts/audit_qbx.py --schema import-schema.json --all`) on all 16
   staged per-year bundles:** 13,782 problems, **all** in three legacy node-classification
   kinds (`node_names` not resolvable in the skill schema: 5,356; unknown node code:
   5,276; node_id/node_code pairing: 3,150). Programmatic classification confirms
   **zero non-node problems** anywhere (no empty bodies, marks mismatches, MCQ-key,
   criteria-allocation, answer-area, asset, or stimulus-link problems), and zero
   non-node problems on any touched question. The node mismatches are pre-existing:
   shipped `node_ids`/`node_codes` were generated against the frontend template node
   numbering, which differs from the skill schema's numbering; the build pipeline
   remaps by code/path/id and reported **0 unclassified**, and an untouched question
   (ls201001) round-trips byte-identical through the rebuild. Logged here rather than
   silently ignored; reclassifying 609 legacy questions against the skill schema is
   out of scope for this repair.
2. **Placeholder grep on touched questions (staged and rebuilt): 0 hits** for
   `ACTION_REQUIRED` (prose), `preserved in packaged`, `not retained`, `must be attached`,
   `[Figure`, `See marking guidelines`, `Awaiting copyright`,
   `HIGHER SCHOOL CERTIFIC`, `canonical representation`, boilerplate solution opener.
   The only `action_required` occurrences on touched questions are the `tags[]` values
   listed above.
3. **Scoped build:** `node scripts/build-template-bundles.mjs --course=legal-studies-2009 --force`
   (from `frontend/`) → `16 .qbx -> 1 .qb | 609 questions (615 nested) | 0 assets |
   0 unclassified`. Top-level count 609 = before (609) − removals (0). Staged `.qbx`
   files were consumed by the build as designed; backup retained in scratch.
4. **Rebuilt `course.json` spot-checks:** 609 tops; 6 stimuli + 16 `question_stimuli`
   links present with the texts above; all 28 touched-MCQ keys match the MG keys;
   host option-D texts exact; options are transcribed text; per-year mark sums equal
   the shipped bank; `course` object identical to shipped. Diff against the shipped
   backup: exactly 29 question objects differ, all within the touched set (the 15
   other touched followers differ only by their new stimulus link, which lives outside
   the question object); no untouched question changed.
5. **Not run:** `copy-hsc-bundles.mjs`, any unscoped build, `work/template-audit/extract.py`,
   and any frontend build/test (controller runs those centrally, per instructions).

## What was NOT checked

- The ≈220 S3 boilerplate essay solutions (out of scope; only ls201424's was replaced
  because that question was touched for S1). Students will still see generic solutions
  on untouched essays.
- Remaining S4 items not listed above (e.g. ls201324/ls201423/ls201522 polluted bodies,
  ls201510/ls201608/ls201722 garbled text, ls202512 flattened table), except where a
  question was already touched.
- Classification quality beyond the build's 0-unclassified result: the legacy
  node-id/code mismatch against the skill schema (item 1 above) was characterised,
  not repaired.
- In-browser rendering of the new stimuli (Practice "View stimulus" button, Quiz,
  generated tests): verified by code inspection (`PracticeFlow.tsx`, `Quiz.tsx`,
  `examHtml.ts` all render linked stimuli) and by the audit's stimulus-link validation,
  but no browser session was run.
- No figures exist in the touched source pages (text-only papers, visually confirmed);
  the bank ships 0 assets before and after.
