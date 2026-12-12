# Industrial Technology template quality review

**Bundle:** `frontend/public/templates/hsc/industrial-technology/industrial-technology.qb`  
**Scope:** Only the specified shipped bundle was inspected and edited. `course.json` was the only changed ZIP member; `README.txt` and ZIP member bytes were preserved.

## Result

The bundle went from **574** top-level questions to **319**. No question content was safely repairable from the bundle for the defects found, so the content-repair count is **0**. **255** unusable top-level questions were removed. The remaining 319 questions are usable MCQs with complete options, one correct answer, answer content, marking criteria, readable stems, valid classifications, and consistent marks.

## Checks performed

- Read and followed the repository conventions in `docs/template-quality-report.md`, `docs/template-import-process.md`, `scripts/review_template_questions.py`, `scripts/question_import/quality_rules.py`, and `scripts/question_import/text_clean.py`.
- Inspected the ZIP member list before and after editing. The bundle contains `course.json` and `README.txt`.
- Audited every top-level question and recursively walked parts for readable stems, command wording, empty content, page furniture, OCR/header issues, duplicate IDs, answer/solution presence, marking criteria, mark totals, MCQ option completeness, exactly-one-correct-option integrity, answer-letter consistency, and classification code/id/name validity.
- Searched for exam-paper, original-image, and source-marking-guideline placeholders.
- Ran the repository reviewer in write mode on this exact bundle, then reran it in check mode. The final check reported no pending changes.
- Ran `unzip -t` successfully and compiled the relevant review/audit Python scripts with `python3 -m py_compile`.
- `audit_qbx.py` was reviewed but not applied because it requires the separate `.qbx`/`questions.json` schema, while this shipped `.qb` bundle uses `course.json`; applying it would be a schema mismatch rather than a meaningful validation.

## Changes by question ID

- **Repository reviewer removals (4):** `elec202008`, `elec202009`, `elec202010`, `timber202103`. Each had an empty stem and only image-dependent option placeholders. The reviewer removed the empty body block and then removed the incomplete question.
- **Source-marking-guideline placeholder removals (216):** The following IDs had marking criteria containing only “see source marking guidelines” and no usable answer or solution content:
  - auto202011, auto202012, auto202013, auto202014, auto202015, auto202016, elec202011, elec202012, elec202013, elec202014, elec202015, elec202016, graph202011, graph202012, graph202013, graph202014, graph202015, graph202016, metal202011, metal202012, metal202013, metal202014, metal202015, metal202016, multi202011, multi202012, multi202013, multi202014, multi202015, multi202016, timber202011, timber202012, timber202013, timber202014, timber202015, timber202016, auto202111, auto202112, auto202113, auto202114, auto202115, auto202116, elec202111, elec202112, elec202113, elec202114, elec202115, elec202116, graph202111, graph202112, graph202113, graph202114, graph202115, graph202116, metal202111, metal202112, metal202113, metal202114, metal202115, metal202116, multi202111, multi202112, multi202113, multi202114, multi202115, multi202116, timber202111, timber202112, timber202113, timber202114, timber202115, timber202116, auto202211, auto202212, auto202213, auto202214, auto202215, auto202216, elec202211, elec202212, elec202213, elec202214, elec202215, elec202216, graph202210, graph202211, graph202212, graph202213, graph202214, graph202215, metal202211, metal202212, metal202213, metal202214, metal202215, metal202216, multi202211, multi202212, multi202213, multi202214, multi202215, multi202216, timber202211, timber202212, timber202213, timber202214, timber202215, timber202216, auto202311, auto202312, auto202313, auto202314, auto202315, auto202316, elec202310, elec202311, elec202312, elec202313, elec202314, elec202315, graph202310, graph202311, graph202312, graph202313, graph202314, graph202315, metal202311, metal202312, metal202313, metal202314, metal202315, metal202316, multi202311, multi202312, multi202313, multi202314, multi202315, multi202316, timber202311, timber202312, timber202313, timber202314, timber202315, timber202316, auto202411, auto202412, auto202413, auto202414, auto202415, auto202416, elec202411, elec202412, elec202413, elec202414, elec202415, elec202416, graph202411, graph202412, graph202413, graph202414, graph202415, graph202416, metal202411, metal202412, metal202413, metal202414, metal202415, metal202416, multi202411, multi202412, multi202413, multi202414, multi202415, multi202416, timber202411, timber202412, timber202413, timber202414, timber202415, timber202416, auto202511, auto202512, auto202513, auto202514, auto202515, auto202516, elec202511, elec202512, elec202513, elec202514, elec202515, elec202516, graph202511, graph202512, graph202513, graph202514, graph202515, graph202516, metal202511, metal202512, metal202513, metal202514, metal202515, metal202516, multi202511, multi202512, multi202513, multi202514, multi202515, multi202516, timber202511, timber202512, timber202513, timber202514, timber202515, timber202516
- **Image-dependent MCQ placeholder removals (35):** The following IDs had one or more options represented only as “image in original exam” and therefore lacked complete options:
  - elec202005, elec202006, graph202003, multi202010, timber202006, timber202010, elec202109, graph202105, multi202101, timber202102, timber202107, auto202204, auto202207, elec202206, elec202207, graph202204, graph202205, metal202206, multi202202, multi202203, elec202309, graph202301, graph202304, metal202305, auto202409, elec202402, elec202405, elec202408, graph202406, graph202410, auto202505, graph202501, graph202510, metal202505, metal202506

The two placeholder-removal groups are disjoint. Together with the four initial reviewer removals they account for all 255 removals. No answer, option, marking guide, scientific fact, or diagram was invented.

## Removals and reasons

Every removal is recorded above by question ID. The reasons are limited to two evidence-backed classes: (1) source marking-guide placeholders with no usable answer/solution content, and (2) missing original-exam images represented by placeholder options. The four empty-stem records were also in the second class and were removed by the repository reviewer as incomplete recursive content.

## Final validation results

| Check | Result |
| --- | --- |
| Top-level questions | 574 before; 319 after |
| Remaining recursive parts | 0 |
| Question IDs | Unique: True |
| Remaining types | {'multiple_choice': 319} |
| Remaining source years | {'2020': 51, '2021': 54, '2022': 51, '2023': 54, '2024': 54, '2025': 55} |
| Custom recursive quality audit | 0 issues |
| Reviewer check mode | No pending changes (`counts={}`, `removed=[]`) |
| ZIP integrity | `unzip -t` passed |
| Non-course member preservation | `README.txt` SHA-256 unchanged: True |
| JSON compatibility | `course.json` parses successfully; existing schema shape retained |

## Remaining blockers

No remaining learner-facing blockers were found in the retained questions. The removed records remain unavailable for future restoration without the original exam diagrams and/or official marking guidelines; restoring them requires source extraction, not safe text repair. No question ID containing `202018` was present in the audited input.

