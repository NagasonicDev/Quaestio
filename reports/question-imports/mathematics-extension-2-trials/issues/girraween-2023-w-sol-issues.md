# Girraween 2023 Mathematics Extension 2 — import issues

- **Out-of-syllabus exclusions:** None. All 16 questions and their marked subparts map to current assessed syllabus nodes; no question or subpart was omitted.
- **Action required (1):** Q1 prints the same answer, $-1$, for both choices B and D. Both choice slots are retained; D is annotated “printed duplicate of B” so the duplicate is transparent, and Q1 is tagged `action_required`. The worked answer confirms C ($-i$).
- **Mark splits and answer corrections:** None. Printed question/part marks were preserved, and numeric results were independently checked against the included solutions. No source correction was needed.
- **Source gaps and limitations:** None identified after inspecting the complete 34-page PDF, including its answer key and worked solutions. Q6’s 3D helix and Q15(c)’s detailed construction use inspected source crops; the legible Q8 and Q15(b) force figures are reconstructed as `stem_figure` vectors.
- **Tooling note:** The supplied audit initially treated documented assetless `stem_figure` diagrams as missing image assets. Its diagram check was made vector-aware in `audit_qbx.py`, consistent with the documented constructor and schema; the final independent audit then passed with no problems.
