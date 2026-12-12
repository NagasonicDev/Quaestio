# Chemistry 2017 template review

- Bundle: `/home/ubuntu/quaestio/frontend/public/templates/hsc/chemistry-2017/chemistry-2017.qb`
- Review date: 2026-12-12

## Checks performed

- Inspected ZIP members and `course.json`; only `course.json` was eligible for modification.
- Recursively counted top-level questions, parts, leaves, duplicate IDs, MCQ option counts/correctness, stems, answers, solutions, marking criteria, tags, node classifications, and source-placeholder/furniture patterns.
- Applied the repository conventions in `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py`; reviewed `docs/template-quality-report.md` and `docs/template-import-process.md`.
- Checked the question-ID area around `chemistry-2017-chem202018`; it is retained and passes the MCQ gates.
- Searched the repository for chemistry-2017 source artifacts; no checked-in marking guide or source extraction was available to reconstruct missing answers/options.
- Repacked using original `ZipInfo` entries and bytes for every member except `course.json`; SHA-256/CRC/size comparison passed for all non-course members.

## Counts

- Before: 216 top-level questions; 282 recursive question/part objects; 120 MCQs; 66 objects with the duplicate ID `chemistry-2017-undefined`.
- After: 76 top-level questions; all retained records are standalone MCQs with four non-empty options and exactly one correct option.
- Repaired questions: 0. No answer, option, scientific fact, or marking guide was invented.
- Removed questions: 140 top-level records.

## Changes by question ID

- Retained 76 standalone MCQs after conservative usability checks. No content repair was applied.
- `chemistry-2017-chem202018` was explicitly audited and retained unchanged: four options, one correct answer, readable command wording, and valid classification metadata.
- Removed records are listed below by reason; each removal is a top-level question ID.

### MCQ has 3 options, not four; source option cannot be safely reconstructed

`chemistry-2017-chem202409`, `chemistry-2017-chem202515`

### MCQ option is only a source placeholder (“Option A/B/etc.”), with diagram unavailable

`chemistry-2017-chem202009`, `chemistry-2017-chem202019`, `chemistry-2017-chem202108`, `chemistry-2017-chem202109`, `chemistry-2017-chem202110`, `chemistry-2017-chem202112`, `chemistry-2017-chem202120`, `chemistry-2017-chem202204`, `chemistry-2017-chem202208`, `chemistry-2017-chem202209`, `chemistry-2017-chem202210`, `chemistry-2017-chem202211`, `chemistry-2017-chem202212`, `chemistry-2017-chem202218`, `chemistry-2017-chem202307`, `chemistry-2017-chem202309`, `chemistry-2017-chem202311`, `chemistry-2017-chem202312`, `chemistry-2017-chem202313`, `chemistry-2017-chem202315`, `chemistry-2017-chem202316`, `chemistry-2017-chem202318`, `chemistry-2017-chem202319`, `chemistry-2017-chem202320`, `chemistry-2017-chem202401`, `chemistry-2017-chem202402`, `chemistry-2017-chem202404`, `chemistry-2017-chem202407`, `chemistry-2017-chem202411`, `chemistry-2017-chem202415`, `chemistry-2017-chem202416`, `chemistry-2017-chem202419`, `chemistry-2017-chem202502`, `chemistry-2017-chem202504`, `chemistry-2017-chem202505`, `chemistry-2017-chem202507`, `chemistry-2017-chem202512`, `chemistry-2017-chem202517`

### MCQ stem is too short/fragmented to be a usable question

`chemistry-2017-chem202003`, `chemistry-2017-chem202310`, `chemistry-2017-chem202314`, `chemistry-2017-chem202317`

### duplicate/undefined recursive question IDs and incomplete multipart answer records

`chemistry-2017-chem202024`, `chemistry-2017-chem202026`, `chemistry-2017-chem202027`, `chemistry-2017-chem202033`, `chemistry-2017-chem202121`, `chemistry-2017-chem202123`, `chemistry-2017-chem202126`, `chemistry-2017-chem202127`, `chemistry-2017-chem202133`, `chemistry-2017-chem202223`, `chemistry-2017-chem202226`, `chemistry-2017-chem202227`, `chemistry-2017-chem202228`, `chemistry-2017-chem202229`, `chemistry-2017-chem202231`, `chemistry-2017-chem202232`, `chemistry-2017-chem202325`, `chemistry-2017-chem202326`, `chemistry-2017-chem202328`, `chemistry-2017-chem202333`, `chemistry-2017-chem202424`, `chemistry-2017-chem202426`, `chemistry-2017-chem202433`, `chemistry-2017-chem202524`, `chemistry-2017-chem202526`, `chemistry-2017-chem202527`, `chemistry-2017-chem202528`, `chemistry-2017-chem202530`, `chemistry-2017-chem202531`, `chemistry-2017-chem202534`

### written-response answer/solution is absent or only a source-dependent placeholder (“See marking guidelines”); no checked-in marking guide permits safe reconstruction

`chemistry-2017-chem202021`, `chemistry-2017-chem202022`, `chemistry-2017-chem202023`, `chemistry-2017-chem202025`, `chemistry-2017-chem202028`, `chemistry-2017-chem202029`, `chemistry-2017-chem202030`, `chemistry-2017-chem202031`, `chemistry-2017-chem202032`, `chemistry-2017-chem202034`, `chemistry-2017-chem202035`, `chemistry-2017-chem202036`, `chemistry-2017-chem202122`, `chemistry-2017-chem202124`, `chemistry-2017-chem202125`, `chemistry-2017-chem202128`, `chemistry-2017-chem202129`, `chemistry-2017-chem202130`, `chemistry-2017-chem202131`, `chemistry-2017-chem202132`, `chemistry-2017-chem202134`, `chemistry-2017-chem202135`, `chemistry-2017-chem202136`, `chemistry-2017-chem202221`, `chemistry-2017-chem202222`, `chemistry-2017-chem202224`, `chemistry-2017-chem202225`, `chemistry-2017-chem202230`, `chemistry-2017-chem202233`, `chemistry-2017-chem202234`, `chemistry-2017-chem202235`, `chemistry-2017-chem202236`, `chemistry-2017-chem202321`, `chemistry-2017-chem202322`, `chemistry-2017-chem202323`, `chemistry-2017-chem202324`, `chemistry-2017-chem202327`, `chemistry-2017-chem202329`, `chemistry-2017-chem202330`, `chemistry-2017-chem202331`, `chemistry-2017-chem202332`, `chemistry-2017-chem202334`, `chemistry-2017-chem202335`, `chemistry-2017-chem202336`, `chemistry-2017-chem202421`, `chemistry-2017-chem202422`, `chemistry-2017-chem202423`, `chemistry-2017-chem202425`, `chemistry-2017-chem202427`, `chemistry-2017-chem202428`, `chemistry-2017-chem202429`, `chemistry-2017-chem202430`, `chemistry-2017-chem202431`, `chemistry-2017-chem202432`, `chemistry-2017-chem202434`, `chemistry-2017-chem202435`, `chemistry-2017-chem202436`, `chemistry-2017-chem202521`, `chemistry-2017-chem202522`, `chemistry-2017-chem202523`, `chemistry-2017-chem202525`, `chemistry-2017-chem202529`, `chemistry-2017-chem202532`, `chemistry-2017-chem202533`, `chemistry-2017-chem202535`, `chemistry-2017-chem202536`

## Validation results

- Archive opened successfully as a ZIP after repacking.
- `course.json` parses as UTF-8 JSON and retains the expected top-level structure.
- Retained questions: unique IDs; type `multiple_choice`; exactly four options; exactly one `is_correct`; non-empty stem and option text; answer letter matches the correct option; non-empty marking criteria with mark allocation; valid node code/ID/name alignment; valid tags.
- No retained question contains `see exam paper`, `refer to exam paper`, `options and diagrams appear in the exam paper`, or obvious page-furniture markers.
- Non-course member byte preservation: passed.

## Unresolved blockers

- The original bundle’s written-response records have no usable answer/solution content (many say only “See marking guidelines” or have empty answer/solution slots), and multipart records contain repeated `chemistry-2017-undefined` IDs. Reconstructing them requires the original 2017 HSC Chemistry paper and marking guidelines, which are not present in the repository; they were removed rather than fabricated.
- Several MCQs depend on diagrams/structures that were flattened to placeholders such as “Option A” or have incomplete option sets; those were removed because the missing source images/options cannot be safely inferred.
- The shipped source remains materially incomplete until authoritative 2017 source material is supplied and re-imported.
