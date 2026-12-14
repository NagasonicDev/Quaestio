# Ancient History (2017) — template repair log (2026-12-13)

Target: `ancient-history-2017` (`frontend/public/templates/hsc/ancient-history-2017/ancient-history-2017.qb`), uncommitted.
Scope: every S1/S2 top-level id in the 2026-12-13 audit (assignments A01+A02): S1 = 36, S2 = 1 (`ah202416`).
No questions removed. Repaired `.qb` rebuilt with the existing pipeline; backup of the pre-repair `.qb`
is at `work/template-repair/ancient-history-2017/backup/ancient-history-2017.qb.before`.

## Working set

`imports/ancient-history-2017/` is empty. The feeding bundles in `imports/ancient-history/hsc/`
(`2020..2025-hsc-ancient-history.qbx`, legacy `course_id course_ancient_history`) reconcile to the
shipped bank on count and ids (42/year, 252 total, same `ahYYYYNNN` ids) but **not exactly**:
classification (`node_codes`/`node_names` — a single broad code per question in the bundles vs the
shipped dot-point sets), `difficulty` and `classification_confidence` differ on all 42 questions in
every year. Per the pipeline annex fallback, the shipped `course.json` was therefore split into
per-year `.qbx` files in scratch (`work/template-repair/ancient-history-2017/staged/`) and repaired
there, preserving shipped classification, difficulty and question ids (`ancient-history-2017-ah*`).
Scratch scripts/output are in `work/template-repair/ancient-history-2017/`.

## Source inventory (`exams/ancient-history/`)

| Year | Paper | Marking guide | Structure / sources |
|---|---|---|---|
| 2020 | `2020-hsc-ancient-history.pdf` (32 pp.) | `2020-hsc-ancient-history-mg.pdf` (17 pp.) | 100 marks: Sec I Q1–4 (25), Sec II Q5–12 options (25 ea), Sec III Q13–22 (25 ea), Sec IV Q23–32 (25 ea, a/b alternatives). Source Booklet appended in same PDF (PDF pp. 29–32): Sources A–E for Sec I; Sources F–M printed inline in Sec II. |
| 2021 | 32 pp. | 17 pp. | Same structure. Booklet PDF pp. 29–32: A–E. Sec II (d) Sources F–M inline, pp. 10–17. |
| 2022 | 28 pp. | 20 pp. | Booklet PDF pp. 25–28: A–F. Sec II (d) Sources G–N inline, pp. 10–17. |
| 2023 | 28 pp. | 20 pp. | Booklet PDF pp. 25–27: A–D. Sec IV Q29(a) interpretation suppressed (p. 21). |
| 2024 | 24 pp. | 18 pp. | Booklet PDF pp. 21–23: A–E. Sec III Q16 Xerxes p. 14: (a) 10, (b) 15. |
| 2025 | 24 pp. | 19 pp. | Booklet PDF pp. 21–24: A–D. |

Every year has a paper + marking guide pair. No separate stimulus booklet files and no audio files
exist (the Source Booklet is appended to each paper PDF). No MCQ in this course/paper format.

## Per-year counts before/after vs printed papers

Top-level questions 42 per year before and after (252 total, 0 removals). Parts (nested):
2020: 54, 2021: 52, 2022: 52, 2023: 54, 2024: 52, 2025: 54 (570 nested incl. tops).
Printed reconciliation (verified on rebuilt data):

- Section I (Q1–4) sums to the printed 25 marks every year:
  2020/2021/2023: 3+4+8+10; 2022/2024: 3+5+7+10; 2025: 3+4+6+12.
- Every Q5–Q42 top is 25 marks (Sections II–IV are "attempt ONE" 25-mark sections; Sec IV a/b
  alternatives are separate 25-mark tops in the bank). Multipart part marks sum to their parent
  totals everywhere (0 mismatches) — including `ah202416` after the fix (10+15=25).
- Assets: 0 before → 20 after (19 JPEG photo/painting crops rendered at 3× from the PDF image
  rects, deduped by bytes — all distinct — plus the 2023 vector map rendered as PNG).
- Stimuli: 0 before → 6 after (long combined booklet texts; see dispositions).

## Disposition table (all S1/S2 ids)

"Fixed" = source attached from the cited paper page (transcribed text/table in body, image asset
in body/part body, or booklet text in a linked stimulus where body+source would exceed the
1200-character body gate). Image crops were each viewed and given a fine alt text.

| Id | Sev | Disposition | Evidence / source page |
|---|---|---|---|
| ah202002 | S1 | fixed | 2020 Source Booklet p. 2 (PDF p. 30), Source A graffito text transcribed into body. |
| ah202003 | S1 | fixed | Booklet p. 2 (PDF p. 30): Source B inscription text (printed spelling "pronconsul" kept verbatim); Source C banquet wall-painting image asset `ah2020_source_c_banquet`. |
| ah202004 | S1 | fixed | Booklet p. 3 (PDF p. 31): Sources D+E texts in stimulus `stim-2020-ah202004` linked to the question. |
| ah202005 | S1 | action_required | 2020 paper p. 10, Source F (plan of Karnak): PDF prints "This material cannot be displayed, due to copyright issues." Question kept, `action_required` tag added; nothing invented. |
| ah202006 | S1 | fixed | Paper p. 11, Source G wall painting (Userhat tomb) image in part (b). |
| ah202007 | S1 | fixed | Paper p. 12, Source H (1 Kings 12:26–30) text transcribed into part (b). |
| ah202008 | S1 | fixed | Paper p. 13, Source I (Behistun/Behistan inscription extract) text into part (b). |
| ah202009 | S1 | fixed | Paper p. 14, Source J (Lessons for Women extract) text into part (b). |
| ah202010 | S1 | fixed | Paper p. 15, Source K (Minoan tomb photograph) image in part (b). |
| ah202011 | S1 | fixed | Paper p. 16, Source L (Pausanias 3.14.8) text into part (b). |
| ah202012 | S1 | fixed | Paper p. 17, Source M (Pausanias 1.1.2) text into part (b). |
| ah202018 | S1 | fixed | Paper p. 21, part (c): full T Martin interpretation restored (was truncated to "These two aspects …"); part (c) marking-criteria text updated to match. |
| ah202020 | S1 | action_required | Paper p. 22, part (c): PDF prints only "This material cannot be displayed, due to copyright issues." — no source text exists in the official PDF. Question kept, `action_required` added. |
| ah202101 | S1 | fixed | 2021 Booklet p. 2 (PDF p. 30), Source A household-shrine (lararium) image. |
| ah202103 | S1 | fixed | Booklet pp. 2–3 (PDF pp. 30–31): Source B visitor-numbers table transcribed as a `table` block (2012–2017, Pompeii/Herculaneum); Source C (NYT extract) in stimulus `stim-2021-ah202103`. |
| ah202104 | S1 | fixed | Booklet pp. 3–4 (PDF pp. 31–32): Source D gladiators fresco image; Source E Herculaneum theatre inscription text. |
| ah202105 | S1 | fixed | Paper p. 10, Source F (musicians, Tomb of Rekhmire) image in part (d); booklet-instruction sentence removed from part (c) stem. |
| ah202106 | S1 | fixed | Paper p. 11, Source G (Opet festival relief drawing) image in part (d); part (c) booklet sentence removed. |
| ah202109 | S1 | fixed | Paper p. 14, Source J (painted cavalryman) image in part (d); part (c) booklet sentence removed. |
| ah202110 | S1 | fixed | Paper p. 15, Source K (Minoan fresco woman) image in part (d); part (c) booklet sentence removed. |
| ah202112 | S1 | fixed | Paper p. 17, Source M (Athenian rowers relief) image in part (d); part (c) booklet sentence removed. |
| ah202201 | S1 | fixed | 2022 Booklet p. 2 (PDF p. 26), Source A (Alexander mosaic) image. |
| ah202202 | S1 | fixed | Booklet p. 2 (PDF p. 26), Source B (Herculaneum fountain courtyard) image. |
| ah202203 | S1 | fixed | Booklet p. 3 (PDF p. 27): Source C Mamia inscription text; Source D fresco of woman with lyre image. |
| ah202204 | S1 | fixed | Booklet p. 4 (PDF p. 28): Sources E (Guardian extract) + F (PSPP paper) texts in stimulus `stim-2022-ah202204`. |
| ah202205 | S1 | fixed | Paper p. 10, Source G (statue of Amenhotep son of Hapu) image in part (d). |
| ah202206 | S1 | fixed | Paper p. 11, Source H (ushabti of Neferrenpet) image in part (d). |
| ah202303 | S1 | fixed | 2023 Booklet p. 2 (PDF p. 26): Sources A (CBC digital Pompeii) + B (Wallace-Hadrill) texts in stimulus `stim-2023-ah202303`. |
| ah202304 | S1 | fixed | Booklet p. 3 (PDF p. 27): Source C map of Pompeii (electoral notices) rendered from vector artwork as PNG asset; Source D inscription text. |
| ah202335 | S1 | action_required | Paper p. 21, Q29(a): interpretation suppressed in official PDF — "Due to copyright restrictions, this material cannot be displayed until permission has been obtained." Question kept, stem cleaned of duplicated option header, `action_required` added. |
| ah202402 | S1 | fixed | 2024 Booklet p. 2 (PDF p. 22), Source A food-stall price list transcribed as `table` (Wine 1½, Cheese 1½, Olive oil 1, Bread 2½, Pork 4 asses; fractions confirmed by rendering the table). |
| ah202403 | S1 | fixed | Booklet pp. 2–3 (PDF pp. 22–23): Source B (Hercules/goddesses fresco) image; Source C (Beard, Pompeii) text. |
| ah202404 | S1 | fixed | Booklet p. 3 (PDF p. 23): Source D (Forum of Pompeii aerial photo) image in body; Source E (Wallace-Hadrill, Herculaneum) text in stimulus `stim-2024-ah202404`. |
| ah202416 | S2 | fixed | Paper p. 14: printed (a) 10, (b) 15 (the "15" at the foot of (b) belongs to Q16; Q17's (b) is separately 15). Parent marks 11→25, part (b) 1→15, part (b) criteria "1 marks"→"15 marks", parent criteria second item likewise, part (b) answer area 2→30 lines. Stray printed "10" removed from parent body. |
| ah202502 | S1 | fixed | 2025 Booklet p. 2 (PDF p. 22), Source A Basilica graffito text. |
| ah202503 | S1 | fixed | Booklet p. 2 (PDF p. 22), Source B (bronze fish hooks) image. |
| ah202504 | S1 | fixed | Booklet pp. 3–4 (PDF pp. 23–24): Source C (CBS DNA extract) text in stimulus `stim-2025-ah202504`; Source D (AI-identified scroll writing) image in body. |

Result: S1 fixed 33, S1 action_required 3 (genuinely copyright-suppressed in the official PDFs),
S2 fixed 1. No removals.

## Validation

- `audit_qbx.py` (course skill schema) on the 6 staged bundles: 19,103 problems, **identical in
  kind and count to a control audit of the unchanged shipped bank split the same way (19,103)** —
  i.e. the repairs introduce zero new audit problems. All remaining problems are pre-existing
  schema/template classification mismatches (skill-schema node numbering `n247…` vs template
  numbering `n186…` for the same codes, some template codes absent from the 1118-node skill
  schema, and `node_names` paths in template numbering). The builder remaps by node code/path to
  template nodes; rebuilt `node_codes` sets and `difficulty` per question are unchanged vs backup
  (0 diffs), 0 unclassified. Logged here as legacy REVIEW items, not introduced by this repair.
- Build: `node scripts/build-template-bundles.mjs --course=ancient-history-2017 --force` (from
  `frontend/`) → `252 questions (570 nested) | 20 assets | 0 unclassified`, staged `.qbx` consumed
  and deleted; only `ancient-history-2017.qb` remains in the template dir.
- Placeholder grep on rebuilt `course.json` question data: `ACTION_REQUIRED`,
  `preserved in packaged`, `not retained`, `must be attached`,
  `Solve the printed mathematical problem`, `Printed subquestion`, `[Figure`,
  `(image in original exam)` — **0 hits** (questions and stimuli; raw file also 0 for
  `ACTION_REQUIRED`). Lowercase `action_required` appears only in `tags[]` on the 3 suppressed
  questions above (builder also propagated it to their parts and into the course tag list).
- Spot checks on rebuilt data: all 37 scoped ids contain their source text/table/stimulus or
  image asset; all 20 referenced assets present in the zip (0 missing, 0 unreferenced); all 6
  stimulus links resolve to rebuilt question and stimulus ids; Section I marks sum to 25/year;
  `ah202416` = 25 (10+15); no multipart sum mismatches bank-wide.

## Unresolved / not fixed

- 3 `action_required` (above): `ah202005` (Source F Karnak plan), `ah202020` part (c) (Tiberius
  Gracchus interpretation), `ah202335` (Second Athenian Confederacy interpretation). In each case
  the official NESA PDF itself suppresses the material for copyright; per spec rule 7 the question
  is kept and flagged, never reconstructed from guesswork. These need a cleared source if NESA
  ever releases one.
- S3 (118 generic "See marking guidelines." essay answers, incl. on some touched questions):
  **not rewritten** — controller scope limited S3 to touched questions and its scoped verification
  grep does not include that string; marking-guide sample-answer transcription for 37 tops was
  judged out of S1/S2 scope. Existing marking criteria (stem restatements on 2021–2025 bundles)
  were left as-is except where marks/stem text changed (`ah202018`c, `ah202335`, `ah202416`).
  This is the largest known carry-over.
- S4 cosmetics left untouched per instructions (parent-body duplication on `ah202205`/`ah202206`,
  duplicated option headers, OCR garble tails). Invalid part ids (`-undefined`) are normalized by
  the builder pipeline as designed; no top-level id changed, so no id-mapping file is needed.
- Transcription notes: booklet texts joined across PDF line-break hyphenation; the 2020 Source B
  inscription reproduces the PDF's printed spelling "pronconsul" verbatim; image credits/copyright
  lines from the booklet were not carried into bodies (source captions only).

## What was NOT checked

- `work/template-audit/extract.py` re-run and frontend build/tests: not run (controller annex —
  centralised; also forbids `copy-hsc-bundles.mjs` and unscoped builds, neither was run).
- Non-scoped questions (all S3/S4-only tops) were not re-proofed page by page; paper pages were
  read for Section I/II sources, the three suppressed items, `ah202416`, and inventory counts.
- Marking-guide sample answers/keys: no MCQ exists in this bank, so no keys to verify; sample
  answers were not transcribed (see S3 above).
- Rendered appearance in the app (stimulus display alongside part (b)/(d) sources, table rendering)
  was not exercised in a browser; verified structurally in the rebuilt bundle only.
- Whether the app injects Pompeii Sources A–E at runtime elsewhere (audit A02 risk note): no such
  runtime injection was found in the bundle/template code paths used here; sources are now in-data.

## Addendum (pass 2, 2026-12-13): boilerplate answers on touched tops

Controller follow-up accepted the S1/S2 fixes but required the S3 boilerplate fix on every top
touched in pass 1. Pass 2 replaced `answer`/`marking_criteria` only (76 leaves in 34 tops);
stems, bodies, assets, stimuli, marks, classification and counts (252 tops) are unchanged —
verified byte-identical bodies/assets/marks/stimuli vs `backup-pass2.qb` (the pass-1 rebuilt
`.qb`, backed up to `work/template-repair/ancient-history-2017/backup-pass2.qb` before staging).
Method per leaf: marking-guide criteria bands transcribed allocation-first into
`marking_criteria`; MG sample answers / "Answers could include" points transcribed into
`answer`. Where an MG publishes no indicative content for that option/part (evidence below),
criteria are the MG shared band descriptors verbatim and the answer is the top-band descriptor
set — no content was invented. For 2020 Section II Options B/C/D/E/H the pre-existing authored
answers were substantive MG-derived summaries, so only criteria were replaced.

Per-id MG citations (`exams/ancient-history/<year>-hsc-ancient-history-mg.pdf`):

| Id | MG citation | Pass-2 treatment |
|---|---|---|
| ah202002 | 2020 MG p. 2, Q2 criteria + sample answer | Retained: bank already carries MG-derived bands/sample (verified against MG); no change. |
| ah202003 | 2020 MG p. 3, Q3 criteria + answers could include | Retained (verified MG-derived); no change. |
| ah202004 | 2020 MG p. 4, Q4 criteria + answers could include | Retained (verified MG-derived); no change. |
| ah202005 | 2020 MG pp. 6–8 (Sec II shared bands a/b/c); Q5(a) sample p. 6; Q5(b) pp. 7, Q5(c) pp. 8–9 bullets | Criteria → shared bands; (a) MG sample already in bank retained; (b)/(c) answers → MG bullets. Source F itself remains copyright-suppressed (pass 1). |
| ah202006 | 2020 MG pp. 6–8 shared Sec II bands only | Evidence-only: MG publishes indicative content only for Options A/F/G (Q5/Q10/Q11, pp. 6–9) — none for Option B. Criteria → shared bands; authored answer retained. |
| ah202007 | 2020 MG pp. 6–8 shared bands only | Evidence-only (Option C, as above); criteria replaced, authored answer retained. |
| ah202008 | 2020 MG pp. 6–8 shared bands only | Evidence-only (Option D); criteria replaced, authored answer retained. |
| ah202009 | 2020 MG pp. 6–8 shared bands only | Evidence-only (Option E); criteria replaced, authored answer retained. |
| ah202010 | 2020 MG pp. 6–8 bands; Q10(a) sample p. 6; Q10(b) p. 7, Q10(c) p. 9 bullets | Criteria → shared bands; (a) sample retained; (b)/(c) answers → MG bullets. |
| ah202011 | 2020 MG pp. 6–8 bands; Q11(a) sample p. 6; Q11(b) p. 8, Q11(c) p. 9 bullets | Criteria → shared bands; (a) sample retained; (b)/(c) answers → MG bullets. |
| ah202012 | 2020 MG pp. 6–8 shared bands only | Evidence-only (Option H); criteria replaced, authored answer retained. |
| ah202018 | 2020 MG p. 10 (Sec III part a bands) + p. 11 (parts b/c bands) | Evidence-only: MG Sec III (pp. 10–11) is shared band tables only, no per-personality indicative content. Criteria → MG bands verbatim; answer → top-band descriptors. |
| ah202020 | 2020 MG pp. 10–11 (as above) | Evidence-only (same evidence); criteria → MG bands, answer → top-band descriptors. Part (c) source remains copyright-suppressed. |
| ah202101 | 2021 MG p. 1, Q1 criteria + sample answer | Full: bands + sample answer transcribed. |
| ah202103 | 2021 MG p. 3, Q3 criteria + answers could include | Full: bands + indicative bullets (both lead-ins kept). |
| ah202104 | 2021 MG p. 4, Q4 criteria + answers could include | Full: bands + indicative bullets. |
| ah202105 | 2021 MG pp. 5–8 Sec II bands a–d; Option A sample p. 5, bullets pp. 6/7/8 | Full per part. |
| ah202106 | 2021 MG pp. 5–8 shared Sec II bands only | Evidence-only: indicative published only for Options A/F/G (pp. 5–9); none for Option B. Criteria → shared bands; answer → top-band descriptors. |
| ah202109 | 2021 MG pp. 5–8 shared bands only | Evidence-only (Option E, same evidence). |
| ah202110 | 2021 MG pp. 5–8 bands; Option F sample p. 5, bullets pp. 6/7/9 | Full per part. |
| ah202112 | 2021 MG pp. 5–8 shared bands only | Evidence-only (Option H, same evidence). |
| ah202201 | 2022 MG p. 1, Q1 criteria + sample answer | Full. |
| ah202202 | 2022 MG p. 2, Q2 criteria + sample answer | Full. |
| ah202203 | 2022 MG p. 3, Q3 criteria + answers could include | Full. |
| ah202204 | 2022 MG p. 4, Q4 criteria + answers could include | Full. |
| ah202205 | 2022 MG pp. 5–8 Sec II bands (a 2m, b 4m, c 7m, d 12m); Option A sample p. 5, answers pp. 6/7/8 | Full per part. |
| ah202206 | 2022 MG pp. 5–8 shared bands only | Evidence-only: indicative only for Options A/F/G (pp. 5–9); none for Option B. Criteria → shared bands; answer → top-band descriptors. |
| ah202303 | 2023 MG p. 3, Q3 criteria + answers could include | Full (Source A/B and for/against groupings kept). |
| ah202304 | 2023 MG p. 4, Q4 criteria + answers could include | Full. |
| ah202335 | 2023 MG pp. 14–15, Sec IV shared band table (21–25 … 1–5) | Evidence-only: MG Sec IV publishes only the shared band table (pp. 14–15) — no per-question indicative content for Q29(a) (outcomes table p. 20). Criteria → MG bands verbatim; answer → top-band descriptors. Interpretation itself remains copyright-suppressed. |
| ah202402 | 2024 MG p. 2, Q2 criteria + sample answer | Full. |
| ah202403 | 2024 MG p. 3, Q3 criteria + answers could include | Full. |
| ah202404 | 2024 MG p. 4, Q4 criteria + answers could include | Full. |
| ah202416 | 2024 MG p. 11 (Sec III part a bands) + p. 12 (part b bands) | Evidence-only: MG Sec III (pp. 11–12) is shared band tables only, no per-personality indicative content. Criteria → MG bands; answer → top-band descriptors. Marks fix from pass 1 unchanged. |
| ah202502 | 2025 MG p. 2, Q2 criteria + sample answer | Full. |
| ah202503 | 2025 MG p. 3, Q3 criteria + sample answer | Full. |
| ah202504 | 2025 MG p. 4, Q4 criteria + answers could include | Full. |

Pass-2 counts: 34 tops changed (76 leaves) = 21 tops with MG indicative/sample content
transcribed into `answer`, 13 evidence-only tops (bands-only MG; criteria replaced, answer =
top-band descriptors or retained substantive 2020 authored answer). Plus ah202002/03/04 verified
already MG-derived and unchanged: 37/37 pass-1 touched tops now boilerplate-free.

Pass-2 validation: staged bundles audit-identical to pass 1 (19,103 pre-existing classification
problems only, zero new); rebuild `252 questions (570 nested) | 20 assets | 0 unclassified`;
`verify_slug.py ancient-history-2017` → tops=252, placeholder_hits=214 (was 240; the 26 cleared
tops are exactly the touched boilerplate tops — all 214 remaining hits are untouched S3 tops),
action_required_tagged=3 (unchanged). Direct inspection of the 37 touched ids in the rebuilt
bank: 0 contain "See marking guidelines".

## Post-repair removal (2026-12-13): ah202005

User decision 2026-12-13: a question whose necessary image/diagram is copyright-suppressed
in the printed paper must be **removed** (text-source suppressions stay tagged). Applied to
this template only, removing exactly 1 top:

- Removed `ah202005` (`ancient-history-2017-ah202005`, 2020 Q5 Section II Option A, parts
  a–c): part (b) requires Source F, the plan of the temple of Karnak, which the official PDF
  (p. 10) suppresses — "This material cannot be displayed, due to copyright issues." It was
  `action_required` above (line 60); the plan itself is a necessary diagram, so the top is
  removed rather than kept tagged. Nothing else was removed: `ah202020` (part (c) text
  interpretation suppressed) and `ah202335` (Q29(a) text interpretation suppressed) are
  text-source suppressions and **stay**, tagged `action_required`.

Method (annex, existing scratch `work/template-repair/ancient-history-2017/`): the current
shipped `.qb` was first copied to `backup/ancient-history-2017.qb.pre-removal`
(also `backup-pre-removal.qb`; SHA-256 `C5C4373A…7CCCE`, matching the pre-removal shipped file;
older backups predate passes 1–2). `staged2/` was verified as the exact source of the shipped
bank (pass-2 answers/criteria match rebuilt data), copied to `staged-removal/`, and the 2020
bundle was python unzip/edit/rezip (`remove_ah202005.py`): the single top deleted,
`question_stimuli` cleaned (1→1 in the 2020 bundle — no entry referenced the removed top),
stimuli kept (the 2020 stimulus `stim-2020-ah202004` is still used by `ah202004`; no stimulus
was exclusive to the removed top), and no assets dropped (the removed top referenced none).
The other five year bundles were staged unchanged. All six year bundles
(`2020-…`–`2025-hsc-ancient-history-2017.qbx`) were staged into
`frontend/public/templates/hsc/ancient-history-2017/` and rebuilt scoped from `frontend/`:
`node scripts/build-template-bundles.mjs --course=ancient-history-2017 --force` →
`251 questions (566 nested) | 20 assets | 0 unclassified`; staged `.qbx` consumed, only
`ancient-history-2017.qb` remains in the template dir. Rebuilt `.qb` left uncommitted.

Counts: tops 252 → **251**, nested 570 → 566 (removed top + its 3 parts), assets 20 → 20,
stimuli 6 → 6.

Validation: `python work/template-repair/verify_slug.py ancient-history-2017` → tops=251,
placeholder_hits=214 (unchanged — the removed top was boilerplate-free after pass 2; all 214
hits remain untouched S3 tops), action_required_tagged=2 (`ah202020`, `ah202335`).
Diff of rebuilt `course.json` vs the pre-removal backup: removed ids exactly
`[ancient-history-2017-ah202005]`, added ids none, all 251 remaining question objects
identical, `stimuli`/`question_stimuli` identical, zip member list identical (23 members);
the only other top-level difference is `exported_at`. `ah202005` occurs nowhere in the
rebuilt dump. Not run (annex-forbidden): `copy-hsc-bundles.mjs`, unscoped build,
`extract.py`, frontend build/tests.
