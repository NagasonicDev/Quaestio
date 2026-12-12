# Quaestio HSC Template Review — Earth and Environmental Science

- **Template:** `earth-environmental-science`
- **Bundle:** `frontend/public/templates/hsc/earth-environmental-science/earth-environmental-science.qb`
- **Review date:** 2026-12-12
- **Scope:** Only the target bundle was inspected and edited. No other template bundle, application code, source material, commit, or push was changed.

## Checks performed

The audit inspected the ZIP member list and `course.json`, then recursively checked every retained top-level question and part for:

- non-empty stems and readable command wording;
- printed question-number headers, page furniture, OCR/page-marker merges, dot leaders, and source placeholders;
- MCQ option count, exactly-one-correct-option integrity, and answer-letter consistency;
- answer/solution availability and marking criteria;
- marks and recursive part structure;
- valid node classifications, node ID/code alignment, and allowed tags;
- duplicate question IDs; and
- ZIP/JSON readability and preservation of non-`course.json` members.

Repository evidence used: `scripts/review_template_questions.py`, `scripts/question_import/audit_qbx.py`, `scripts/question_import/quality_rules.py`, `scripts/question_import/text_clean.py`, `docs/template-quality-report.md`, and `docs/template-import-process.md`. The prescribed `quality_rules.py` self-test passed. The single-bundle invocation of the review logic reported no further proposed changes after repair.

## Counts

| Measure | Before | After |
|---|---:|---:|
| Top-level questions | 208 | 203 |
| Unique top-level question IDs | 208 | 203 |
| Retained question/part quality problems found by final recursive audit | 0 after repair | 0 |
| Non-course ZIP members changed | — | 0 |

## Repairs

### `ees202018`

The source conversion had placed the four answer choices for the Miocene-temperature question into the preceding question’s final option, leaving `ees202018` typed as a short-answer record with no options. The adjacent OCR text contained all four choices and the existing answer/criteria identified option B. The question was therefore conservatively converted to a schema-compatible multiple-choice record with these recovered choices:

- A — Dendrochronology
- B — Pollen grains in sedimentary rocks (**correct**)
- C — Aboriginal rock art sites showing now-extinct species
- D — Ice cores containing gas bubbles and oxygen isotopes

The existing answer `B`, one-mark allocation, criteria (`1 mark: correct option B.`), classification, and source identity were preserved. The `short_answer` tag was changed to `multiple_choice` to match the repaired type.

## Removals

Five questions were removed because retaining them would expose a learner to an unusable or materially incomplete question, and the missing content could not be defensibly invented from the bundle:

- **`ees202017`** — the essential pie-chart option/diagram content was OCR-corrupted and could not be reconstructed.
- **`ees202019`** — table-row options were OCR-corrupted and merged with the following question; no defensible option reconstruction was available.
- **`ees202020`** — the question depended on a missing sulfur-dioxide graph and had no recoverable options.
- **`ees202120`** — the required map/answer table was absent and the OCR text was not a usable prompt.
- **`ees202420`** — the required abalone scale diagram was absent, so the legal-size question could not be answered defensibly.

No answer, marking guide, scientific fact, option, or diagram was fabricated.

## Validation results

- `python3 scripts/question_import/quality_rules.py` — **passed** (`quality rules self-test OK`).
- Target-only invocation of `review_template_questions.py` repair logic in dry-run mode — **passed**, no remaining changes or removals proposed.
- Final recursive content audit — **passed**: 203 questions, 203 unique IDs, no empty stems, no detected placeholders/furniture, no MCQ count/correctness/answer mismatches, no missing criteria, no missing written-response answer/solution, no invalid tags/classifications, and no duplicate IDs.
- ZIP integrity — **passed** (`ZipFile.testzip()` returned `null`); `course.json` parses as JSON and contains 203 questions.
- Non-`course.json` preservation — **passed**. `README.txt`, `assets/`, and `assets/asset_2e4899da3fbc.png` compare byte-for-byte equal to the repository’s original bundle members.
- `audit_qbx.py` was reviewed as the repository’s strict `.qbx` validator, but it accepts `.qbx`/`questions.json` input rather than this shipped `.qb`/`course.json` format; it was not applicable directly to this archive.

## Unresolved blockers

None were detected by the final retained-question audit. The five removals above are recorded rather than hidden; their absent source visuals/OCR merges remain source-recovery work if those questions are to be restored later.
