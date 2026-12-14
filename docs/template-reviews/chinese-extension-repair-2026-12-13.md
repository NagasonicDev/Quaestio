# chinese-extension — template repair log (2026-12-13)

Audit assignment A06 (`work/template-audit/findings/A06.txt`): 24 shipped
questions; S1 = 11 distinct tops (Q1 every year + Q2 in 2020/2021/2022/2023/2025),
S3 pattern = boilerplate Q1 part solutions (25 parts), S3 = ce202402,
S4 = ce202403. S2 = 0.

## Skill followed

`skills/templates/chinese-extension-question-import.skill`, unzipped to
`work/template-repair/chinese-extension/skill/` (SKILL.md + WORKFLOW.md +
import-schema.json + scripts/, incl. `scripts/audit_qbx.py` used for the
pre-stage/post-edit audits below), plus `question-schema` concepts
(slots kept by the importer, parts contract, tags/nodes on parent,
allocation-first criteria).

## Source inventory (`exams/chinese-extension/`, recursive)

12 PDFs, nothing else (no stimulus booklet, no audio files):

| Year | Paper | Marking guide |
|---|---|---|
| 2020 | `2020-hsc-chinese-extension.pdf` (8 pp) | `2020-hsc-chinese-extension-mg.pdf` (5 pp) |
| 2021 | `2021-hsc-chinese-extension.pdf` (8 pp) | `2021-hsc-chinese-extension-mg.pdf` (6 pp) |
| 2022 | `2022-hsc-chinese-extension.pdf` (8 pp) | `2022-hsc-chinese-extension-mg.pdf` (6 pp) |
| 2023 | `2023-hsc-chinese-extension.pdf` (8 pp, p.8 blank) | `2023-hsc-chinese-extension-mg.pdf` (6 pp) |
| 2024 | `2024-hsc-chinese-extension.pdf` (8 pp, p.8 blank) | `2024-hsc-chinese-extension-mg.pdf` (6 pp) |
| 2025 | `2025-hsc-chinese-extension.pdf` (8 pp) | `2025-hsc-chinese-extension-mg.pdf` (6 pp) |

Every paper and MG was read page by page (text extracted to
`work/template-repair/chinese-extension/pdftext/`; suspect Chinese strings
also verified on rendered page images). Printed structure is identical
every year: Section I Part A Q1 (15 marks), Part B Q2 (10 marks);
Section II Q3 or Q4 (15 marks, attempt either); printed total 40.

## Working set and pipeline path

- `imports/chinese-extension/hsc/{2020..2025}-hsc-chinese-extension.qbx`
  (4 tops each) reconciled against shipped
  `frontend/public/templates/hsc/chinese-extension/chinese-extension.qb`:
  all 24 questions are **substantively identical** (body/hint/answer/
  solution/marking_criteria/marks/tags/source/assets/parts, compared
  programmatically). The only shipped-vs-import differences are build
  artefacts (expanded `node_*` lists, part-level fields added by
  `build-template-bundles.mjs`), so the imports `.qbx` files are the
  working set. Log path: `work/template-repair/chinese-extension/staged/`.
- Copies edited in scratch only (`edit_bundles.py`: unzip `questions.json`,
  edit, rezip preserving other members — bundles contain only
  `questions.json`; no assets exist). `imports/` was not modified.
- Pre-stage audit (skill copy):
  `python work/template-repair/chinese-extension/skill/scripts/audit_qbx.py work/template-repair/chinese-extension/staged --schema work/template-repair/chinese-extension/skill/import-schema.json --all`
  → clean before edits (24 tops, 25 parts, 0 assets, no problems).
- Staged edited `.qbx` (all six years, backup of previous shipped `.qb`
  at `work/template-repair/chinese-extension/backup/chinese-extension.qb.bak`)
  into `frontend/public/templates/hsc/chinese-extension/` and rebuilt:
  `node scripts/build-template-bundles.mjs --course=chinese-extension --force`
  (from `frontend/`) → `6 .qbx -> 1 .qb | 24 questions (49 nested) | 0 assets | 0 unclassified`.
  Staged `.qbx` files were deleted by the build as designed; count 24 ==
  shipped 24 − 0 removals.
- Post-edit audit of staged bundles: clean (same command/output shape).
- `python work/template-repair/verify_slug.py chinese-extension` on the
  rebuilt `.qb`: `tops=24, zip_assets=0, stimuli=0, placeholder_hits=0,
  action_required_tagged=12` (ce202001, ce202002, ce202101, ce202102,
  ce202201, ce202202, ce202301, ce202302, ce202401, ce202402, ce202501,
  ce202502).
- `.qb` is uncommitted. No `copy-hsc-bundles.mjs`, no unscoped build, no
  frontend build/tests were run (per annex).

## Marks reconciliation (per year, all six years)

Printed paper total **40** = Q1 15 + Q2 10 + either Q3 or Q4 15.
The bank stores **both** Q3 and Q4 alternatives as separate tops, so the
bank's per-year counted sum is 55 (15+10+15+15) — this matches the
shipped bank and is not a marks error.

Part sums verified against the printed papers and MG mapping grids:
2020–2024 Q1: (a)2+(b)3+(c)4+(d)6 = 15; 2025 Q1: (a)2+(b)2+(c)3+(d)3+(e)5 = 15.
Q2 = 10, Q3/Q4 = 15 each, every year. No marks were changed.
Per-year counts in rebuilt bank: 4 tops/year, 24 total; 25 Q1 parts;
0 assets, 0 stimuli (the film extracts are withheld — see rule 7 below;
there is no stimulus to link).

## What was changed (61 edits, all on Q1/Q2 tops)

1. **Q1 part solutions (25 parts)**: placeholder
   `Published sample answer: see the marking guide for this part.` replaced
   with the MG **Sample answer** transcribed verbatim for that part.
   Film content in a solution is only what the MG itself prints.
2. **Q1 parent marking criteria**: the meta line (“responses … assessed
   according to the printed marking guidelines”) replaced with one
   allocation-first line per part (marks + part stem).
3. **Q1 part criteria** aligned to MG wording where the bank had
   truncated/altered a band descriptor:
   ce202101-a (quote, see below), ce202201-b (2-mark descriptor completed),
   ce202201-d, ce202301-b, ce202301-c (4-mark band is “thorough”, not
   “perceptive”), ce202301-d, ce202401-c (4-mark “thorough”), ce202401-d,
   ce202501-a (“Explains why…”), ce202501-b (“Explains how…”),
   ce202501-e (band order perceptive/thorough/sound/some).
   All other Q1 part criteria already matched the MG and were kept.
4. **ce202101-a stem fix (new defect found)**: bank stem and criteria
   quoted ‘学生我也想进焦，但是根本进不去啊’, which appears in no source.
   Printed paper (2021 paper p.4, verified on the rendered page) and the
   MG sample answer both give ‘你拿什么复习呢’. Stem and criteria now
   read: “Why does Jia Di say ‘你拿什么复习呢’?”
5. **Q2 solutions**: generic invented “strong response” text replaced.
   2020/2021/2022/2023/2025 MGs print band criteria only (no sample
   answer), so the solution now restates those MG bands verbatim
   (allocation-labelled), with no invented film content.
   ce202402 (2024) MG p.4 prints “Answers could include:” with seven
   bullets — transcribed as the solution (text + list block).
   Q2 `marking_criteria` (already the MG bands, allocation-first) kept.
6. **Body meta-text removed** from all 12 Q1/Q2 tops: the invented block
   “The film extract that accompanies this question is withheld from the
   printed paper due to copyright restrictions.” was deleted. Bodies now
   contain only the printed stem text. The suppression evidence is
   quoted in the disposition table below, and each top remains tagged
   `action_required` (tags unchanged).

Untouched: all Q3/Q4 tops (audit-sound except ce202403 below), all stems
(other than ce202101-a), all marks, tags, classifications, ids.
No exact duplicates exist (verified; the audit's `duplicate_stem` flags
on Q1 parents are the identical printed instruction line — parts differ
by year, false positive confirmed). No removals.

## Rule 7 — withheld film extracts (applies to every Q1 and Q2)

The prescribed film is *Young Style*. In every official paper the extract
is replaced by a copyright box; nothing of the film is printed anywhere
in paper or MG beyond quoted lines in stems and the MG sample answers.
No film content has been fabricated or reconstructed. Each Q1/Q2 top is
kept with its printed stem, tagged `action_required`, and is **not
usable standalone** until the prescribed extract is supplied from a
licensed source.

Suppression evidence (quoted) and locations:

| Year | Q1 evidence | Q2 evidence |
|---|---|---|
| 2020 | Paper p.2 (Scene A) and p.3 (Scenes B, C): “This material cannot be displayed, due to copyright issues.” | Paper p.7: same box |
| 2021 | Paper p.2 and p.3: “Due to copyright restrictions, this material cannot be displayed until permission has been obtained.” | Paper p.7: same box |
| 2022 | Paper p.2 and p.3: same wording as 2021 | Paper p.7: same box |
| 2023 | Paper p.2 and p.3: same wording | Paper p.6: same box |
| 2024 | Paper p.2 and p.3: same wording | Paper p.6: same box |
| 2025 | Paper p.2 and p.3: same wording | Paper p.7: same box |

## Disposition table — every A06 S1/S2 id (11 tops)

| ID | Audit defect | Disposition |
|---|---|---|
| ce202001 | S1 withheld film extract, all parts | **`action_required` (rule 7, kept)** — evidence above (2020 paper pp.2–3). Secondary defects fixed: parts (a)–(d) solutions = MG sample answers (MG pp.1–2; parts printed paper pp.4,4,5,6); parent criteria per-part; body meta removed. |
| ce202002 | S1 withheld extract (aunty diary; Ranran's mother's decision) | **`action_required` (rule 7, kept)** — evidence above (2020 paper p.7). Solution replaced with MG band criteria (MG p.3; MG prints no sample answer); body meta removed. |
| ce202101 | S1 withheld extract, all parts | **`action_required` (rule 7, kept)** — evidence above (2021 paper pp.2–3). Fixed: (a) stem/criteria quote corrected to printed ‘你拿什么复习呢’ (paper p.4); (a)–(d) solutions = MG sample answers (MG pp.1–3); parent criteria per-part; body meta removed. |
| ce202102 | S1 withheld extract (Huang Jingjing letter to Ju Ran) | **`action_required` (rule 7, kept)** — evidence above (2021 paper p.7). Solution = MG band criteria (MG p.4); body meta removed. |
| ce202201 | S1 withheld extract, all parts | **`action_required` (rule 7, kept)** — evidence above (2022 paper pp.2–3). Fixed: (a)–(d) solutions = MG sample answers (MG pp.1–3); (b)/(d) criteria aligned to MG; parent criteria per-part; body meta removed. |
| ce202202 | S1 withheld extract (Ms Sa email re Ju Ran's speech) | **`action_required` (rule 7, kept)** — evidence above (2022 paper p.7). Solution = MG band criteria (MG p.4); body meta removed. |
| ce202301 | S1 withheld extract, all parts | **`action_required` (rule 7, kept)** — evidence above (2023 paper pp.2–3). Fixed: (a)–(d) solutions = MG sample answers (MG pp.1–3); (b)/(c)/(d) criteria aligned to MG; parent criteria per-part; body meta removed. |
| ce202302 | S1 withheld extract (Qi Mingzhi diary) | **`action_required` (rule 7, kept)** — evidence above (2023 paper p.6). Solution = MG band criteria (MG p.4); body meta removed. |
| ce202401 | S1 withheld extract, all parts | **`action_required` (rule 7, kept)** — evidence above (2024 paper pp.2–3). Fixed: (a)–(d) solutions = MG sample answers (MG pp.1–3); (c)/(d) criteria aligned to MG; parent criteria per-part; body meta removed. |
| ce202501 | S1 withheld extract, all parts incl. Extract 2 in (e) | **`action_required` (rule 7, kept)** — evidence above (2025 paper pp.2–3; Extract 2 likewise not printed). Fixed: (a)–(e) solutions = MG sample answers (MG pp.1–3); (a)/(b)/(e) criteria aligned to MG; parent criteria per-part; body meta removed. |
| ce202502 | S1 withheld extract (Ju Ran speech five years later) | **`action_required` (rule 7, kept)** — evidence above (2025 paper p.7). Solution = MG band criteria (MG p.4); body meta removed. |

### Non-S1/S2 A06 items also dispositioned

| ID | Audit defect | Disposition |
|---|---|---|
| Q1 parts ce202001-a..d, ce202101-a..d, ce202201-a..d, ce202301-a..d, ce202401-a..d, ce202501-a..e (25 parts) | S3 placeholder solutions | **Fixed** — MG sample answer per part (page refs in table above); placeholder count now 0. Parts remain under their `action_required` parents (rule 7). |
| ce202402 | S3 partly missing extract trigger (“After hearing what Ms Sa said in class…”) | **`action_required` (rule 7, kept)** — extract box 2024 paper p.6 (evidence above). Characters/form/topics are printed, so a generic Gaokao conversation is writable, but Ms Sa's class words and any extract reference are absent. Solution replaced with MG “Answers could include” bullets (MG p.4); body meta removed. Tag retained. |
| ce202403 | S4 garbled Chinese (“考试是衡量一个人理解的最好方法”, missing 的/能力) | **Kept verbatim — false positive against the bank.** The garble is in the official paper itself (2024 paper p.7, verified on the rendered page: “考试是衡量一个人理解的最好方法”); the bank matches the printed text exactly, and the printed English gloss (“measure one's understanding”) is clear. Changing it would falsify the source. No edit made. |

## Counts before/after

- Tops: 24 → 24 (0 removals). Q1 parts: 25 → 25. Assets 0, stimuli 0.
- S1 tops: 11 → **11 remaining, all rule-7 `action_required`** (6×Q1 +
  5×Q2); 0 S1 tops cleared outright, because the prescribed film extract
  is copyright-withheld in every source PDF and cannot be supplied.
  Secondary S1 defects on those tops are fixed (25 placeholder solutions,
  2021a wrong quote, Q2 generic solutions, parent meta criteria, body
  meta-text).
- Placeholder-pattern hits (verify_slug): 0 before and after by regex,
  but the semantic placeholders the regex misses (“see the marking
  guide for this part”, withheld-meta body blocks) are now removed.
- `action_required` tagged tops: 12 (the 11 S1 + ce202402 S3), unchanged.

Note on rebuilt `.qb` size (30,929 → 17,270 bytes): the current build
script remaps the imports' topic-level node codes to the template tree
and adds ancestors only; the previous shipped file carried much larger
expanded node lists from an earlier build. Build reported
0 unclassified. Question content is unaffected.

## Not checked / residual risk

- Frontend production build and template tests were **not** run (annex
  forbids; controller runs them).
- Source verification used the PDFs' text layer page-by-page for all six
  years, plus rendered-page images for the two suspect Chinese strings
  (2021 paper p.4, 2024 paper p.7). Remaining pages were not re-rendered;
  Chinese characters in stems/criteria were cross-checked paper↔MG text.
- Q3/Q4 tops (audit-sound) were spot-checked against the papers read in
  full (stems/topics/marks agree) but their existing generic solutions
  and criteria were left byte-identical to the imports, per scope.
- Q1/Q2 tops remain unusable in practice until a licensed *Young Style*
  extract can be attached; the `action_required` tags are the mechanism
  relied on to surface that.

## Classification restore (2026-12-14)

Final-pass regression: the rebuilt bank above lost syllabus dot-point
codes on all 49 nodes (24 tops + 25 parts) — the staged bundles carried
topic-level `node_codes` only, and the builder remaps codes-first then
expands ancestors, so no dot point survived. HEAD's shipped bundle had
dot codes everywhere (HEAD scan = 0 lacking).

- Backup: pre-fix shipped `.qb` copied byte-identical (sha256
  `174a47116fe188d5dd5b48de07dcf172e72c6a4746fb4aabc869bb6f929ab9f5`) to
  `work/template-repair/chinese-extension/pre-classification-fix/chinese-extension.qb`.
- HEAD map: `git show HEAD:frontend/public/templates/hsc/chinese-extension/chinese-extension.qb`
  → `course.json` recursive walk, 49 entries (24 tops). Path key uses
  `part_label or question_id`: HEAD parts carry both
  (`question_id=ce202001-a`, `part_label=a`) while scratch parts carry
  only `part_label`, so a `question_id`-first key patches only the 24
  tops; with the corrected key the 25 parts patch too.
- Working bundles: scratch `work/template-repair/chinese-extension/staged/`
  six year bundles (2020–2025, `questions.json` only, no assets) were
  present, so no split of the current shipped bank was needed. Patched
  recursively (`classification_restore.py`) wherever `node_codes` lacked
  `/-D\d+$/` and HEAD had a dot code: set `node_codes` + `node_names`
  from HEAD. **Patched 49 (24 tops + 25 parts), unmatched 0.**
- Staged all six (4-digit-year-prefixed) into
  `frontend/public/templates/hsc/chinese-extension/` and rebuilt from
  `frontend/`: `node scripts/build-template-bundles.mjs --course=chinese-extension --force`
  → `6 .qbx -> 1 .qb | 24 questions (49 nested) | 0 assets | 0 unclassified | 28745 bytes`.
  The builder deleted the staged `.qbx` files as designed; the patched
  scratch bundles remain under `staged/`.
- Verification on the rebuilt `.qb`:
  - tops unchanged: 24 (49 nested nodes);
  - `python work/template-repair/verify_slug.py chinese-extension` →
    `tops=24, placeholder_hits=0, action_required_tagged=12`;
  - dot-scan (`dot_scan.py`, same logic as the prescribed `python -c`
    scan — PowerShell quoting broke the inline form): `NO-DOTPOINT: 0 []`;
  - extra check: rebuilt `node_codes` match HEAD exactly on all 49
    paths (0 mismatches).
- Rebuilt `.qb` is uncommitted. No `copy-hsc-bundles.mjs`, no unscoped
  build, no `extract.py`, no frontend build/tests were run (per annex);
  controller to run `test:template-classifications`.
