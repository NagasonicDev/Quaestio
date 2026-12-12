# Quaestio template quality review

**Review date:** 12 December 2026  
**Scope:** all 34 shipped HSC `.qb` templates in `frontend/public/templates/hsc/`

Each template was independently audited by a dedicated review agent. The agents inspected the complete recursive question tree, repaired deterministic formatting/metadata defects where the intended content was recoverable, removed records that were demonstrably unusable when no safe source-backed repair existed, and wrote one detailed report per template in this directory.

## Final verification

- 34 bundles parsed successfully as ZIP archives with valid `course.json` files.
- 5,494 top-level questions and 10,775 recursive question/part records remain shipped.
- `scripts/review_template_questions.py --check` reports no pending changes.
- `scripts/question_import/quality_rules.py` self-test passes.
- Frontend lint passes with 0 errors (the existing project emits 55 non-blocking warnings).
- The complete frontend test suite passes.
- The production frontend build passes.

## Notable repair

The reported Biology defect was addressed in `biology-2017.qb`: `biology-2017-bio202018` was removed because one of its options was the source filename `genealogy-database-to-id-suspect-in-double-homicide/`, not a usable answer or diagram. The retained Biology records pass the recursive quality audit, and the bundle no longer contains duplicate multipart IDs or empty/generic MCQ options.

## Source-backed limitations

The reports distinguish content defects from source limitations. Some historical or source-dependent questions could not be reconstructed without official papers, marking guidelines, diagrams, audio, or copyright-restricted extracts. Those cases are documented rather than filled with invented answers. The most significant remaining gaps are empty or source-incomplete bundles for English Standard, Health and Movement Science, and Legal Studies (2009), plus marking-guide or media limitations in several older language, history, hospitality, music, Studies of Religion, Mathematics Extension, and Visual Arts banks.

## Per-template reports

| Template | Detailed report |
| --- | --- |
| Ancient History (2017) | [01](./01-ancient-history-2017.md) |
| Biology (2017) | [02](./02-biology-2017.md) |
| Chemistry (2017) | [03](./03-chemistry-2017.md) |
| Chinese Continuers | [04](./04-chinese-continuers.md) |
| Chinese Extension | [05](./05-chinese-extension.md) |
| Design and Technology | [06](./06-design-and-technology.md) |
| Earth and Environmental Science | [07](./07-earth-environmental-science.md) |
| Economics (2011) | [08](./08-economics-2011.md) |
| Engineering Studies | [09](./09-engineering-studies.md) |
| English Advanced | [10](./10-english-advanced.md) |
| English Extension | [11](./11-english-extension.md) |
| English Standard | [12](./12-english-standard.md) |
| Enterprise Computing | [13](./13-enterprise-computing.md) |
| Food Technology | [14](./14-food-technology.md) |
| French Continuers | [15](./15-french-continuers.md) |
| French Extension | [16](./16-french-extension.md) |
| Geography | [17](./17-geography.md) |
| Health and Movement Science | [18](./18-health-and-movement-science.md) |
| Hospitality | [19](./19-hospitality.md) |
| Industrial Technology | [20](./20-industrial-technology.md) |
| Italian Continuers | [21](./21-italian-continuers.md) |
| Italian Extension | [22](./22-italian-extension.md) |
| Legal Studies (2009) | [23](./23-legal-studies-2009.md) |
| Mathematics Advanced | [24](./24-mathematics-advanced.md) |
| Mathematics Extension 1 | [25](./25-mathematics-extension-1.md) |
| Mathematics Extension 2 | [26](./26-mathematics-extension-2.md) |
| Mathematics Standard | [27](./27-mathematics-standard.md) |
| Modern History (2017) | [28](./28-modern-history-2017.md) |
| Music 1 (2010) | [29](./29-music-1-2010.md) |
| Music 2 (2010) | [30](./30-music-2-2010.md) |
| Physics (2017) | [31](./31-physics-2017.md) |
| Studies of Religion 1 | [32](./32-studies-of-religion-1.md) |
| Studies of Religion 2 | [33](./33-studies-of-religion-2.md) |
| Visual Arts | [34](./34-visual-arts.md) |
