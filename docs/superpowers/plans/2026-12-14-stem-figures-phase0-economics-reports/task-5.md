# Task 5 report: Python registry generation

## Files changed

- Created `frontend/scripts/generate-stem-figure-types.mjs`
  - Copies the `registerHooks` block from `frontend/tests/stemFigures.test.mjs:5-10`.
  - Imports `../src/lib/stemFigures.ts`; uses `stemFigureTypeOptions()` for registry order and `stemFigureDefaults(type).settings` for each type's `defaults`.
  - Resolves repo root from the script location (`../..`), writes `scripts/question_import/stem_figure_types.json` as `{"types":[{"type":...,"subject":...,"label":...,"defaults":{...}}]}`, and rewrites the guide catalogue between `<!-- stem-figure-types:start -->` / `<!-- stem-figure-types:end -->` (table `type | subject | defaults`, JSON pipes escaped as `\|`; the defaults cell is the default-settings example per type).
  - Prints the type count.
- Created (generated) `scripts/question_import/stem_figure_types.json`
- Modified `scripts/question_import/qbx_lib.py`
  - Added cached `stem_figure_types()` loader after the top imports/constants, reading `stem_figure_types.json` beside the module via `Path(__file__).resolve().parent`, falling back to the legacy 7-type set if the file is missing/unreadable/empty.
  - Validator line ~543 (now `allowed = stem_figure_types()`); `stem_figure()` emitter unchanged.
- Modified `scripts/question_import/audit_qbx.py`
  - Same loader duplicated (matching the existing duplication pattern), validator now uses `allowed = stem_figure_types()`.
- Modified `scripts/question_import/STEM_DIAGRAM_GUIDE.md`
  - Replaced the "only 7 presets" sentence with a pointer to the generated catalogue, and added the generated catalogue between the markers.

Did not touch `frontend/src/lib/stemFigures/*` or `frontend/package.json`. Did not run the full npm test/build, and did not commit.

## Script output

Ran from `frontend` workdir: `node scripts/generate-stem-figure-types.mjs`

```
Wrote 7 stem figure types to D:\quaestio\scripts\question_import\stem_figure_types.json and updated D:\quaestio\scripts\question_import\STEM_DIAGRAM_GUIDE.md
```

Count: **7** (legacy types only; Economics types land in parallel Task 6 and were not yet in the registry — expected, controller reruns at integration). A second run produced the identical output/count (idempotent markers rewrite).

Guide region verified by reading the file: the marker-delimited table lists all 7 legacy types with `{"width":480,"height":280}` defaults, and the surrounding prose (alt-text paragraph after the end marker) is intact.

## Python check (plan Step 4), verbatim

Command:

```
python -c "import sys; sys.path.insert(0,'scripts/question_import'); import qbx_lib; print('economics_supply_demand' in qbx_lib.stem_figure_types())"
```

Output:

```
False
```

This is the expected pre-Task-6 result: `economics_supply_demand` is not yet in the registry, so it is not in the generated JSON. Legacy types are present — an additional sorted check printed:

```
['circuit', 'coordinate_grid', 'custom', 'free_body', 'triangle', 'vector', 'wave']
```

Controller: rerun `node scripts/generate-stem-figure-types.mjs` (from `frontend`) after Task 6 merges, then this check should print `True`.

## Fallback behaviour

Both loaders (`qbx_lib.stem_figure_types`, `audit_qbx.stem_figure_types`) are cached per process (`_stem_figure_types_cache`) and return a copy of the cached set. On missing/unreadable/invalid/empty JSON they fall back to the legacy 7-type set `{"triangle","vector","free_body","coordinate_grid","circuit","wave","custom"}`.

Verified without touching the repo JSON: copied `qbx_lib.py`, `audit_qbx.py`, and `quality_rules.py` to a temp directory with no `stem_figure_types.json` beside them and imported both loaders; each printed:

```
['circuit', 'coordinate_grid', 'custom', 'free_body', 'triangle', 'vector', 'wave']
```

## Concerns

- Economics types absent until Task 6 merges (by design for this wave): JSON/guide contain the 7 legacy types only; controller must rerun the generator at integration (Task 7) so `economics_supply_demand` appears and the Step 4 check flips to `True`.
- Legacy `defaults` in the JSON/guide are `{"width":480,"height":280}` because the facade's `stemFigureDefaults()` merges registry defaults (`{}` for legacy) with width/height. Economics entries will similarly carry width/height alongside the verbatim upstream settings.
- Pipe escaping (`|` -> `\|`) is implemented but unexercised by the current legacy defaults (no pipes in them); it will matter only if an Economics default string contains `|`.
- Loader result is cached for the life of the Python process, so a long-lived importer would not pick up a regenerated JSON without restarting; import/audit scripts are short-lived, so this is acceptable.
- Pre-existing quirk left untouched: the guide's first paragraph says `scripts/qbx_lib.py` whereas the module lives at `scripts/question_import/qbx_lib.py`.
