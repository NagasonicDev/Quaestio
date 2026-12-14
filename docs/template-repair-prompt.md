# Prompt: repair a shipped template bank from the source exam PDFs in `exams/`

Copy the block below into an agent session in this repo, filling the bracketed
variables. One template per run. The audit that motivates it is
`docs/template-audit-2026-12-13.md`; per-question detail is in
`work/template-audit/findings/` (gitignored — if absent, regenerate by
re-running `work/template-audit/extract.py` + `compact.py`, or work from the
report's per-template sections).

Source layout (verified): `exams/<course>/<year>-hsc-<course>.pdf` (exam
paper) and `exams/<course>/<year>-hsc-<course>-mg.pdf` (marking guide) per
course directory. Directory names are the *old* course names — resolve the
shipped slug via `frontend/src/lib/courseTemplates.ts` (e.g. `exams/physics/`
feeds slug `physics-2017`, `exams/ancient-history/` feeds
`ancient-history-2017`). `health-and-movement-science` and `visual-arts`
have **no** source dir: they cannot be repaired this way — say so and stop.

---

```text
You are repairing ONE shipped Quaestio template bank from its original HSC
source papers. Work in this repo (D:\quaestio). Do not commit or push.

TARGET
- Course: [COURSE_NAME]
- Shipped template slug: [SLUG]  (file: frontend/public/templates/hsc/[SLUG]/[SLUG].qb)
- Source dir: exams/[EXAMS_DIR]/   (papers <year>-hsc-*.pdf + marking guides <year>-hsc-*-mg.pdf)
- Years in scope: [YEARS, e.g. 2020-2025]
- Audit scope: [SEVERITY_SCOPE, e.g. all S1/S2 in docs/template-audit-2026-12-13.md for this template]

FIRST: load the `question-schema` skill and the per-course import skill
(`[COURSE]-question-import`, e.g. `geography-question-import` — see
course-import-skills/). Follow both for schema, bundle format and validation.
Read the audit section for [SLUG] in docs/template-audit-2026-12-13.md and the
matching work/template-audit/findings/ files before touching anything.

REPAIR WORKFLOW
1. INVENTORY the source dir: list every PDF, and check for anything beyond
   paper/marking-guide pairs (stimulus booklets, audio files). Record what
   exists per year. If a year has a paper but no marking guide (or vice
   versa), note it — keys/answers then come only from your own solving and
   must be flagged in the log.
2. For each year, review the paper AND marking guide page by page (the
   upstream rebuild standard: every page checked, not sampled). Extract
   EVERY question, part and printed mark allocation verbatim.
3. FIGURES/GRAPHS/TABLES/DIAGRAMS/MAPS/PHOTOS: crop each from the source PDF
   as an image asset, dedupe assets by image bytes, attach to the question,
   and link via stimuli where the paper uses a stimulus booklet or shared
   source. Every stem reference ('shown below', 'Source B', 'the diagram')
   must resolve to an attached asset, a linked stimulus, or data fully
   transcribed in the body. Describe each crop in alt text finely enough to
   use without seeing the image.
4. MCQ OPTIONS: transcribe option text as text. Bare letters ('A','B','C','D'),
   '(image in original exam)' placeholders and full-page scans as options are
   defects — replace with transcribed text plus cropped option images where
   the option itself is graphical.
5. KEYS: take the marked-correct option from the marking guide, then
   INDEPENDENTLY SOLVE every MCQ and confirm the guide's key is the only
   defensible option. If the guide key and your solution disagree, keep the
   guide key only if defensible; otherwise flag the question in the repair
   log (do not silently invent a new key).
6. ANSWERS/SOLUTIONS: transcribe real answers, worked solutions and marking
   criteria from the -mg.pdf. 'See marking guidelines', band-descriptor
   paraphrases and tautological restatements of the stem are NOT acceptable
   replacements — if the guide genuinely contains no more, use the guide's
   criteria verbatim and log it.
7. LISTENING/AUDIO (language courses): the PDFs contain no audio. If no audio
   files exist in the source dir, you cannot fabricate transcripts: mark
   every affected question `action_required`, keep the stem and key from the
   guide, and list them in the log as blocked on audio. Same rule for
   copyright-suppressed extracts/figures (e.g. withheld prescribed texts,
   'Awaiting Copyright' placeholders in official PDFs): keep the question,
   set `action_required`, log the suppression — NEVER guess unseen artwork,
   data, dialogue or transcripts (upstream precedent:
   docs/template-question-bank-rebuild-2026-12-11.md, Biology limitations).

HARD RULES (the audit failures this repair must not reproduce)
- No placeholder text anywhere in question data: grep the rebuilt bundle for
  ACTION_REQUIRED, 'preserved in packaged', 'not retained', 'must be
  attached', 'Solve the printed mathematical problem', 'Printed
  subquestion', bracketed '[Figure ...]' notes, production meta-text in
  stems ('printed figure preserved...', 'Title Composer', topic fields).
  Zero hits required; the only tolerated ACTION_REQUIRED is the
  `action_required` flag on genuinely suppressed material (rule 7).
- No stub stems: every part's actual task must be in the stem, not only in
  the ANSWER/SOLUTION. No worked solutions leaked into stems.
- Marks: per-year question marks must sum to the printed paper total, and
  parts must sum to the question total. Fix header/body mismatches from the
  printed paper.
- Duplicates: within the bank, remove exact duplicate questions (incl.
  Std1=Std2-style cross-paper duplicates and whole units repeated under a
  different school name) — or keep one copy and log the removal. Keep
  surviving question_ids stable; if any id changes, ship an id-mapping file.
- Classification: keep/assign syllabus nodes, tags and difficulty per the
  course schema (strict course-schema audit must pass with zero structural
  problems and zero unclassified questions, as upstream rebuilds achieved).
- Rebuild with the existing pipeline (frontend/scripts/build-template-bundles.mjs
  and related scripts) — do not hand-edit the .qb zip; output must land at
  frontend/public/templates/hsc/[SLUG]/[SLUG].qb.

VERIFICATION (all required before declaring done)
1. Re-run work/template-audit/extract.py (+ compact.py + make_assignments.py
   scoped to this template) and confirm the deterministic candidate flags
   for [SLUG] are resolved or explained as false positives.
2. DISPOSITION TABLE: every S1/S2 question id for [SLUG] in the audit gets a
   row: fixed (source page ref) / removed (reason) / action_required
   (evidence: suppression notice or missing audio). No id left undecided.
3. Spot-check the rebuilt course.json directly: sampled figures actually
   present as assets, keys match the marking guides, options are text.
4. Run the project's build/tests (frontend production build) and report the
   result.

OUTPUT
- The repaired frontend/public/templates/hsc/[SLUG]/[SLUG].qb (uncommitted).
- A repair log at docs/template-reviews/[SLUG]-repair-2026-12-13.md:
  per-year question/part/mark/asset counts reconciled against the printed
  papers, disposition table from step 2, unresolved action_required items
  with the exact source evidence, and anything you could not source.
- Final message: counts before/after (questions, S1/S2 remaining), what was
  removed and why, validation results, and what you did NOT check.
```

---

## Usage notes

- **One template per run.** The defects are course-specific (e.g. geography's
  missing stimulus booklet is fixed by linking `stimuli` from the source
  paper's source pages; music needs audio that may not exist in `exams/`).
- **Cheapest first wins:** the audit's priority order is music-1-2010 /
  music-2-2010 and health-and-movement-science (whole template unusable),
  then geography/ancient-history/modern-history (missing stimuli), then the
  scan-imported maths trials (placeholder papers), then physics-2017
  re-extraction.
- **Parallelism:** if you want speed, run up to 6 instances on *different*
  templates concurrently; never two agents on the same template (shared
  build pipeline and zip output).
- If `exams/[EXAMS_DIR]/` lacks a marking guide for a year, keys come from
  independent solving only — the log must say so per question.
