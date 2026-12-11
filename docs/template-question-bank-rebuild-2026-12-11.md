# Quaestio template question-bank rebuild

## Published scope

The shipped set now contains **26 source-backed course templates**, with **4,023 top-level questions**, **1,470 nested parts**, and **333 packaged assets**. This continuation completes the Biology (2017) rebuild and replaces the Design and Technology bank with the final six-paper import.

| Course | HSC years | Questions | Parts | Annual QBX assets | Marks |
|---|---|---:|---:|---:|---:|
| Biology (2017) | 2020–2025 | 201 | 107 | 114 | 600 |
| Design and Technology | 2020–2025 | 87 | 5 | 9 | 240 |

The final shipped files are [Biology (2017)](../frontend/public/templates/hsc/biology-2017/biology-2017.qb) and [Design and Technology](../frontend/public/templates/hsc/design-and-technology/design-and-technology.qb). Asset deduplication by image bytes leaves 113 assets in the Biology bank and nine in Design and Technology.

## Annual question inventories

Each Biology paper totals 100 marks. Each Design and Technology paper totals 40 marks. Strict audits and independent inventory checks confirmed every annual sequence and printed mark total.

| Year | Biology questions | Biology parts | Biology assets | D&T questions | D&T parts | D&T assets |
|---|---:|---:|---:|---:|---:|---:|
| 2020 | 32 | 21 | 13 | 13 | 3 | 1 |
| 2021 | 33 | 13 | 21 | 14 | 2 | 2 |
| 2022 | 32 | 18 | 20 | 15 | 0 | 2 |
| 2023 | 35 | 18 | 23 | 15 | 0 | 1 |
| 2024 | 35 | 19 | 17 | 15 | 0 | 1 |
| 2025 | 34 | 18 | 20 | 15 | 0 | 2 |
| **Total** | **201** | **107** | **114** | **87** | **5** | **9** |

## Validation and source review

All six Biology annual QBX bundles and all six Design and Technology QBX bundles passed their strict course-schema audits with no structural problems. Independent checks confirmed source identifiers, valid tags and difficulty values, MCQ keys, marks, direct syllabus dot points and ancestor chains. The shipped banks report zero unclassified questions.

The Design and Technology exam papers and matching marking guides were reviewed page by page: **115 pages** across the six exam/guide pairs. All **87 questions**, five printed parts, 60 MCQ keys and nine visual assets were checked against the sources. No source or classification issue remains in this course.

The Biology import contains all **201 questions** and **600 marks**. Questions, keys, multipart structure, answers, marking criteria, tags, difficulty values, syllabus classifications and figures were audited. The 2023 bundle’s 23 full-page captures were replaced with visually checked source-PDF crops. Q5 retains all four graph panels and their A–D labels. These figures remain raster assets because the available `stem_figure` presets cannot faithfully represent the data-rich plots and composite biological diagrams. The earlier object-settings support in the canonical STEM diagram auditor remains in place.

The frontend production build and full test suite passed after the two banks were rebuilt.

## Biology source limitations

Nine figures remain unavailable because the supplied and official NESA PDFs replace them with copyright-suppression notices. The questions remain in the bank and carry `action_required`; no unseen artwork or data was guessed.

| Year | Questions with suppressed figures | Missing source material |
|---|---|---|
| 2020 | Q13, Q18 | Q13 diagram; Q18 pedigree |
| 2021 | Q17, Q26, Q33(b) | Q17 mitosis sequence; Q26 zebra photograph; Q33(b) salmon-growth graph |
| 2024 | Q6, Q18, Q19, Q35 | Fruit-fly karyotypes; isolated-population diagram; growth-hormone production diagram; cochlear-implant survey graph |

An authorized unredacted copy or permission to reproduce the figures, with source-credit details, is needed to clear these flags. The official marking guides give answer keys for the affected MCQs but do not supply their missing figures. The Q35 guide describes trends but not all plotted values.

Biology 2022 Q32 is complete as a question, but its classification is low confidence. It tests natural selection, for which the current course schema has no direct syllabus dot point. The question is assigned to the nearest available gene-pool node and tagged `action_required` so the mismatch remains visible.

## Preserved banks

The eight intentionally unchanged banks remain untouched: Physics, Engineering Studies, the four Mathematics templates, Health and Movement Science, and Visual Arts. Health and Movement Science and Visual Arts remain preserved until their source exams are supplied. All eight match the GitHub `main` versions byte-for-byte.

## Import skills

The tracked [`course-import-skills`](../course-import-skills/README.md) directory supplies 28 generated native `.skill` packages, including skills for the two no-source templates. Excluded Physics, Engineering Studies, and Mathematics templates are not included.
