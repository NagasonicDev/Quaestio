#!/usr/bin/env python3
"""Normalise source leaf marks to the integer contract required by app imports.

The paper bundles preserve any printed fractional allocation in their marking
criteria; this changes only the machine-readable marks field so the app's
positive-integer validator can import the bundles.
"""
from __future__ import annotations

import json
import shutil
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
MANIFEST = REPO / "imports" / "mathematics-extension-1" / "selected-bundle-manifest.json"
STAGE = REPO / "frontend" / "public" / "templates" / "hsc" / "mathematics-extension-1"

# (staged filename, (printed question number, nested part path)): replacement marks
REPAIRS = {
    "2012-abbotsleigh.qbx": {(14, "b/i"): 1, (14, "b/ii"): 1, (14, "b/iii"): 2},
    "2013-baulkham-hills-high-school.qbx": {(12, "c/i"): 1, (12, "c/iii"): 1},
    "2015-north-sydney-boys-high-school.qbx": {(12, "d/i"): 1, (12, "d/iii"): 2},
    "2018-north-sydney-boys-high-school.qbx": {
        (12, "b/i"): 1, (12, "b/ii"): 2, (13, "a/i"): 1, (13, "a/ii"): 1, (13, "a/iv"): 2,
    },
}


def mutate(payload: dict, replacements: dict[tuple[int, str], int]) -> int:
    changed = 0

    def walk(q: dict, question_no: int, path: str) -> None:
        nonlocal changed
        key = (question_no, path)
        if key in replacements:
            q["marks"] = replacements[key]
            changed += 1
        for part in q.get("parts") or []:
            label = part.get("part_label")
            walk(part, question_no, f"{path}/{label}" if path else str(label))

    for question_no, q in enumerate(payload.get("questions") or [], 1):
        walk(q, question_no, "")
    return changed


def rewrite(path: Path, replacements: dict[tuple[int, str], int]) -> int:
    temp = path.with_suffix(path.suffix + ".tmp")
    with zipfile.ZipFile(path) as source, zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED) as target:
        payload = json.loads(source.read("questions.json"))
        changed = mutate(payload, replacements)
        for info in source.infolist():
            data = json.dumps(payload, ensure_ascii=False).encode() if info.filename == "questions.json" else source.read(info.filename)
            target.writestr(info, data)
    temp.replace(path)
    return changed


def main() -> int:
    rows = json.loads(MANIFEST.read_text())
    by_staged = {Path(row["staged_bundle"]).name: Path(row["selected_bundle"]) for row in rows}
    total = 0
    for staged_name, replacements in REPAIRS.items():
        source = by_staged[staged_name]
        staged = STAGE / staged_name
        for path in (source, staged):
            changed = rewrite(path, replacements)
            if changed != len(replacements):
                raise SystemExit(f"{path}: changed {changed}, expected {len(replacements)}")
            total += changed
        print(f"{staged_name}: repaired {len(replacements)} leaf marks in source and staged bundles")
    print(f"repaired {total} fields across source/staged copies")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
