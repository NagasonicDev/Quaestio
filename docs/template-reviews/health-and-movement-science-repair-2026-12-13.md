# Health and Movement Science — template repair log (LOG-ONLY, 2026-12-13)

**Result: no repair performed, because no source material exists in-repo to
transcribe from. Nothing was fabricated and the shipped `.qb` was NOT
modified.** This log proves the absence exhaustively; populating the bank
requires the user to supply official source papers (see "Recommended next
step"). Scope obeyed: no `.qb` edit/rebuild, no `.qbx` staged, no
`build-template-bundles.mjs` / `copy-hsc-bundles.mjs` /
`work/template-audit/extract.py` / frontend build or test run, no commit.
Scratch only under `work/template-repair/health-and-movement-science/`
(skill extraction + `inventory.py`).

- Target slug: `health-and-movement-science`
- Shipped bundle: `frontend/public/templates/hsc/health-and-movement-science/health-and-movement-science.qb`
- Shipped questions: **0** (before and after — unchanged)
- Audit assignment: **none** — verified below; there are no S1/S2 question
  ids to disposition.

## What the governing docs already say

- `docs/template-repair-prompt.md` lines 15–16: "`health-and-movement-science`
  and `visual-arts` have **no** source dir: they cannot be repaired this way —
  say so and stop." Lines 130–131 list it among "whole template unusable".
  Expected source layout (lines 10–13) is
  `exams/<course>/<year>-hsc-<course>.pdf` + `...-mg.pdf`.
- `docs/template-audit-2026-12-13.md`:
  - lines 59–60 (controller verification): "`health-and-movement-science`:
    `questions=0` confirmed — the shipped template is empty."
  - line 88 (per-template table): `q=0, assets=0, stimuli=0, flags=0` —
    "**Empty template shipped**".
  - lines 307–311 ("Empty template"): ships with **0 questions** (verified),
    listed on the site; "Either populate it or remove it from
    `COURSE_TEMPLATES`."
  - lines 357–358: priority item "health-and-movement-science (empty)".

## Assignment check (audit)

`work/template-audit/assignments.json` parsed directly: **81 assignments**
(A01–A81), 33 distinct templates. **No entry has
`template == "health-and-movement-science"`** (health-like match: `[]`).
Consistent with a 0-question bundle: nothing was rendered for per-question
review. The rendered artefact that does exist,
`work/template-audit/rendered/health-and-movement-science.txt`, is a single
header line: `questions=0 assets_in_zip=0 stimuli=0`.

## Evidence table — every location checked

| Path / search | Found? | Detail |
|---|---|---|
| `frontend/public/templates/hsc/health-and-movement-science/health-and-movement-science.qb` | **Found (empty)** | 11,425 bytes; SHA-256 `5b3db404c65d2b39c3c3ccac53fef64d73c98b0721417c78f25cb65f4b527278` — identical to the hash recorded in the prior review (`docs/template-reviews/18-health-and-movement-science.md` line 33). Zip members exactly `course.json`, `README.txt`; `testzip` OK. `git status --porcelain` for this path: clean (unmodified). |
| Shipped `course.json` inside the `.qb` | **Structure present, zero content** | See "Shipped bundle state" below. `questions=0`, `stimuli=0`, `question_stimuli=0`, assets `0`. |
| `frontend/src/lib/courseTemplates.ts` lines 2376–2399 | Found (listing only) | Template `health-and-movement-science` / "Health and Movement Science", NSW Stage 6 (NESA), `version_year: "2023"`, hierarchy Year → Focus area → Topic → Syllabus Dot points, full node tree in code. This is the site listing the audit says to populate or remove; it contains no questions. |
| `skills/templates/health-and-movement-science-question-import.skill` | **Found (present)** | Unzipped to `work/template-repair/health-and-movement-science/skill/` (17 members, see below). Contains schema/workflow only — **no source papers, no exams/imports path, no years covered**. |
| `course-import-skills/` (glob `*health*`) | Not found as dir | The course skill lives under `skills/templates/` (above) and is listed in `course-import-skills/README.md` line 22. README line 35 states explicitly: skills include Health and Movement Science "even though source papers were not supplied for those courses and their banks remain unchanged." |
| `exams/` (directory listing, 43 subdirs) | **Not found** | Subdirs are: agriculture, ancient-history, biology, business-studies, chemistry, chinese-beginners, chinese-continuers, chinese-extension, community-and-family-studies, dance, design-and-technology, drama, earth-environmental-science, economics, engineering-studies, english-advanced, english-eald, english-extension, english-standard, english-studies, enterprise-computing, food-technology, french-beginners, french-continuers, french-extension, geography, hospitality, industrial-technology, investigating-science, italian-beginners, italian-continuers, italian-extension, legal-studies, mathematics-advanced, mathematics-extension-1, mathematics-extension-2, mathematics-standard, modern-history, music-1, music-2, physics, studies-of-religion-1, studies-of-religion-2. No health/movement/HMS/PDHPE variant. Checks `exams/health-and-movement-science/`, `exams/health-movement/`, `exams/hms/`, `exams/pdhpe/` all absent. |
| `imports/health-and-movement-science/` | **Dir exists, EMPTY** | Directory is present (so the controller's "no `.qbx` source" is the precise claim) but contains **0 entries** — no `.qbx`, no spec, nothing. Variant dirs `imports/health-movement/`, `imports/hms/`, `imports/health_and_movement/`, `imports/health-and-movement/`, `imports/pdhpe/` all absent. |
| Repo-wide `*.qbx` (recursive, excl. `.git`/`node_modules`) | 749 files, **0 health** | All belong to other courses (e.g. `imports/agriculture/hsc/2020-hsc-agriculture.qbx` …). Filtered by path containing health/movement/hms/pdhpe: **0**. Filtered to under `imports/health-and-movement-science/`: **0**. (Glob tool initially reported none because it does not surface these; the recursive shell walk is authoritative.) |
| Repo-wide `*-qp-*` files | 27 files, **0 health** | Only `exams/engineering-studies/hsc/hsc-engineering-studies-2001-qp-*.pdf` … `2014-…` (14) and `exams/physics/hsc-physics-2001-qp-*.pdf` … `2013-…` (13). |
| Repo-wide `*-ms-*` files | 27 files, **0 health** | Same two courses/years as the `-qp-` set (marking schemes). |
| Repo-wide PDFs with health/movement/hms in filename | **0** | No exam paper or marking-guide PDF for this course exists anywhere in-repo under any name variant checked. |
| Repo-wide filenames containing health/movement/hms/pdhpe (any extension) | 8 hits, **none a question source** | (1) `docs/template-reviews/18-health-and-movement-science.md` (prior review, §below); (2) `frontend/public/templates/hsc/health-and-movement-science/health-and-movement-science.qb` (the shipped empty bundle); (3) `frontend/dist/templates/hsc/health-and-movement-science/health-and-movement-science.qb` (build copy, also 0 questions, 11,535 bytes, SHA-256 `759f0e6d…`); (4) `temp/backup/templates/health-and-movement-science/health-and-movement-science.qb` (backup copy, identical to the dist copy / also 0 questions); (5) `reports/difficulty/health-and-movement-science.json` (`question_count: 0`); (6) `skills/templates/health-and-movement-science-question-import.skill` (skill bundle, §below); (7) `syllabus/health-and-movement-science-2023.docx` (NESA syllabus document, 53,563 bytes — `word/document.xml` header identifies it as the NSW Education Standards Authority *Health and Movement Science 11–12 (2023)* syllabus, not an exam paper or marking guide; it is the source of the node tree, not of questions); (8) `work/template-audit/rendered/health-and-movement-science.txt` (header-only, above). |
| Text grep `Health and Movement Science \| health-and-movement-science \| health-movement` (repo) | Corroborating docs only | `docs/template-audit-2026-12-13.md` (above); `docs/template-repair-prompt.md` lines 15, 131; `docs/template-quality-report.md` line 37 ("`health-and-movement-science`: all six years" under "Empty bundles"), line 40: "These need source extraction; normalisation cannot create content."; `docs/template-question-bank-rebuild-2026-12-11.md` line 54: HMS and Visual Arts "remain preserved until their source exams are supplied"; `docs/template-question-review.md` line 17: "The existing empty Health and Movement Science template remains empty for the same source-data reason."; `docs/hsc-import-wave-plan.md` line 90 (Wave 08 planning list only — no source pointer); `course-import-skills/README.md` line 35 (above). One false positive: `HMS` in `frontend/src/lib/syllabusDotPoints.ts` matches "HMS Bounty" (history syllabus text) — unrelated, checked and dismissed. |
| `docs/template-reviews/18-health-and-movement-science.md` | Found (prior review) | Independent earlier review reaching the same conclusion: 0 questions, 267 syllabus nodes / 8 tags / 3 types present, `questions`/`stimuli`/`question_stimuli` empty, "no official or checked-in … source questions … are available in the repository", bundle not rewritten, SHA-256 `5b3db404…` (matches current, above). |
| `reports/difficulty/health-and-movement-science.json` | Found (zero record) | `question_count: 0`, `changed_question_ids: []`, `unresolved_ids: []` — confirms there is no hidden question set elsewhere in the difficulty pipeline. |

## Shipped bundle state (`course.json` unzipped and parsed)

Structure is fully present; content is entirely absent — exactly the
"structurally valid, learner-unusable" state the prior review describes:

- Zip: 2 members (`course.json`, `README.txt`), integrity OK, no `assets/`.
- `export_schema_version: 4`, `exported_at: 2026-11-07T00:46:25.152Z`.
- `course.course_id: "health-and-movement-science"`,
  `name: "Health and Movement Science"`, `version_year: "2023"`,
  `curriculum: "NSW Stage 6 (NESA)"`, description "NSW Health and Movement
  Science 11–12 (2023). Current course replacing PDHPE, with depth studies
  and a Year 11 collaborative investigation."
- Hierarchy: Year (required) → Focus area → Topic → Syllabus Dot points.
- Difficulty: Bands 1–6. Question types: `multiple_choice`,
  `short_answer`, `extended_response`. Tags (8): `health`, `movement`,
  `performance`, `training`, `research`, `depth_study`,
  `collaborative_investigation`, `extended_response`. Glossary: 37 terms.
- **Nodes: 267 total** (flat list in `course.nodes`): level 0 = 2
  (`PRE` Year 11, `HSC` Year 12), level 1 = 7 focus areas
  (Year 11: Health for individuals and communities; The body and mind in
  motion; Depth studies; Collaborative investigation — Year 12: Health in
  an Australian and global context; Training for improved performance;
  Depth studies), level 2 = 20 topics, level 3 = 238 syllabus dot points.
- **Content arrays: `questions: []` (0), `stimuli: []` (0),
  `question_stimuli: []` (0), `drawing_notebooks: []` (0), `learning: null`.**
  `includes` claims `course_structure` and `questions` true but
  `images`/`stimuli`/`question_stimuli` false — consistent with an exported
  empty shell.
- `README.txt` in the bundle is the generic "Quaestio course bundle"
  notice; it contains no questions or source references.

## Skill-bundle pointers (what the bundle says)

Unzipped `skills/templates/health-and-movement-science-question-import.skill`
→ `work/template-repair/health-and-movement-science/skill/` (scratch only).
Members (17): `SKILL.md`, `WORKFLOW.md`, `import-schema.json`, `nodes.txt`,
`course-instructions.md`, and `scripts/` (`audit_qbx.py`, `build_qbx.py`,
`check_scheme_bundle.py`, `crop.py`, `dedupe_bodies.py`,
`extract_figures.py`, `index_nodes.py`, `prep_paper.py`, `qbx_lib.py`,
`quality_rules.py`, `repair_multipart_solutions.py`, `text_clean.py`).

- `SKILL.md`: course-specific import skill for HMS only; `course_id:
  course_health_and_movement_science` (note: underscore form; the shipped
  bundle's `course_id` is hyphenated `health-and-movement-science`, and the
  skill says the importer re-matches on `course_name`/codes/paths),
  267 nodes, valid types/tags/difficulty (Bands 1–6) as listed above, and a
  generic command pipeline (`prep_paper.py exam.pdf …`,
  `build_qbx.py spec.json -o output.qbx …`, `audit_qbx.py …`). Hard rule
  (line 44): "Never deliver a bundle with zero questions."
- `course-instructions.md` (7 lines): classify to generated node ids only,
  valid tags, "Institution is always HSC". Nothing else.
- `WORKFLOW.md`: the generic document-to-question contract (extraction,
  parts, marking-criteria, MCQ, assets, audit gate). Example years
  2021/2025 appear only as illustrative snippets.
- **Pointer search across the extracted bundle: `exams/` = 0 hits,
  `imports/` = 0 hits; no year coverage, no source-directory, no paper
  list.** The bundle tells a future importer *how* to build a `.qbx` from
  supplied papers; it does not supply, locate, or enumerate any papers.
  It is ready to use once the user provides sources — it is not itself a
  source.

## Validation

```
$ python work/template-repair/verify_slug.py health-and-movement-science
health-and-movement-science: tops=0 zip_assets=0 stimuli=0 mcq_keys={} mcq=0
  placeholder_hits=0 []
  action_required_tagged=0 []
```

Vacuously clean (no questions to flag), confirming shipped count 0.
Bundle integrity additionally verified directly: zip parses,
`testzip()` OK, SHA-256 unchanged at
`5b3db404c65d2b39c3c3ccac53fef64d73c98b0721417c78f25cb65f4b527278`
(same value recorded by the prior review), and
`git status --porcelain -- frontend/public/templates/hsc/health-and-movement-science/`
is empty. No frontend build/test was run (out of scope for a log-only task
on an unchanged empty bundle).

## Disposition

There are no question ids to disposition (0 shipped questions, no audit
assignment). No question was fixed, removed, or tagged `action_required` —
the whole template is the single unresolved item, blocked on missing
source material, per `docs/template-repair-prompt.md` lines 15–16.

## Conclusion

**No Health and Movement Science source material exists in this repository
in any form** — no `exams/` source directory (any spelling variant), no
`.qbx` import bundle (the `imports/health-and-movement-science/` directory
exists but is empty), no exam or marking-guide PDF under any
health/movement/HMS/PDHPE filename, and no `-qp-`/`-ms-` files. The shipped
template is a valid empty course shell (267-node 2023 syllabus structure,
no questions/stimuli/assets). **The bank therefore cannot be repaired by
transcription, and nothing was fabricated to fill it. The `.qb` was not
modified.**

## Recommended next step for the user (out of scope here)

Pick one, as the audit already framed it (populate or remove):

1. **Supply official sources, then commission a from-scratch import.**
   Provide the HSC Health and Movement Science exam papers *and* marking
   guidelines (course began 2023 replacing PDHPE — supply whichever
   official years are available) into a new `exams/health-and-movement-science/`
   source dir (paper `<year>-hsc-*.pdf`, marking guide `…-mg.pdf` per the
   repair-prompt layout), then run a separate import task using the skill
   bundle at `skills/templates/health-and-movement-science-question-import.skill`
   (its `WORKFLOW.md` pipeline: prep/extract → transcribe every question,
   part and mark → crop figures → `build_qbx.py` → `audit_qbx.py` clean →
   rebuild the `.qb`). That is a full import, not this log-only task.
2. **Or remove the empty template** from `COURSE_TEMPLATES`
   (`frontend/src/lib/courseTemplates.ts`, lines 2376–2399) and delete the
   shipped `.qb`, as `docs/template-audit-2026-12-13.md` lines 309–311
   recommends, until option 1 is resourced.

Until one of those happens, the site lists a course with a complete
syllabus tree and zero practice questions.

## What was NOT done / not checked

- No transcription, `.qbx` staging, bundle rebuild, or frontend
  build/test (explicitly out of scope; the bundle is unchanged, so there
  was nothing to build against).
- PDF *contents* were not text-searched page-by-page repo-wide; the search
  was filename/path-based (`*-qp-*`, `*-ms-*`, health/movement/HMS/PDHPE
  names) plus full-text grep of the repo's text files for the course name.
  A misnamed HMS paper filed under an unrelated filename in a
  non-text-searchable location would not be caught by this — but every
  `exams/` course directory (43) and every `imports/` directory (55) was
  listed by name, and no unlabelled course directory exists in either tree.
- The two other `.qb` copies (`frontend/dist/…`, `temp/backup/…`) were
  counted and hashed (both also 0 questions) but not otherwise diffed
  against the shipped bundle.
