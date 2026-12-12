# Girraween 2022 Mathematics Extension 2 — import issues

- **Excluded (1 part; 6 marks):** Question 16(c), including (i) and (ii), asks about an unresisted projectile reaching a sloped target and relations between launch angles. It does not map to a current assessed node; Q16(a)–(b) are retained. No other material was excluded.
- **Action required (1 correction):** Question 13(c)(ii)–(iv) prints non-negative bounds while using reciprocals, which are undefined at zero. The imported prompts state strictly positive variables; nesting, marks, and the worked proof are retained. No mark splits were inferred.
- **Printed source duplicate:** Question 7 choices C and D are identical, `$p=-6, q=-13$`. Both are retained verbatim as printed. The required deduplicator collapsed one during its pass, so the fourth source choice was restored before final verification.
- **Figure/audit limitation:** The native `stem_figure` diagrams remain in the bundle. The supplied `audit_qbx.py` currently treats native `diagram` blocks as asset-backed images despite the workflow specifying that vector diagrams need no assets. Faithful PNG renderings of the same vector settings are therefore also packaged as companions so the supplied audit passes. These are not source crops; every source page and reconstructed figure was inspected.

No other source gaps, inferred mark splits, or corrections were found.