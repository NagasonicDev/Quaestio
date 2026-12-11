#!/usr/bin/env python3
"""Select one final QBX per supplied paper and stage it for template merging."""
from __future__ import annotations

import json
import re
import shutil
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
IMPORT_DIR = REPO / "imports" / "mathematics-extension-1"
MANIFEST = IMPORT_DIR / "paper-manifest.json"
STAGE_DIR = REPO / "frontend" / "public" / "templates" / "hsc" / "mathematics-extension-1"

CANONICAL = {
    "north-sydney-boys": "North Sydney Boys High School",
    "fort-st": "Fort Street High School",
    "baulkham-hills": "Baulkham Hills High School",
    "ascham": "Ascham School",
    "abbotsleigh": "Abbotsleigh",
}


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def payload(path: Path) -> dict:
    with zipfile.ZipFile(path) as archive:
        return json.loads(archive.read("questions.json"))


def source_key(path: Path) -> tuple[str, int] | None:
    questions = payload(path).get("questions") or []
    if not questions:
        return None
    source = questions[0].get("source") or {}
    institution = source.get("institution")
    year = source.get("year")
    if not isinstance(institution, str) or not isinstance(year, int):
        return None
    return institution, year


def candidate_rank(path: Path) -> tuple[int, int, str]:
    # Repaired outputs are preferred; the final tie-breaker is deterministic.
    repaired = 0 if path.name.endswith("-fixed.qbx") else 1
    in_expected_dir = 0 if path.parent == IMPORT_DIR else 1
    return repaired, in_expected_dir, path.name


def main() -> int:
    manifest = json.loads(MANIFEST.read_text())
    expected: dict[tuple[str, int], str] = {}
    for row in manifest:
        filename = row["filename"]
        match = re.match(r"([a-z0-9-]+)-(?P<year>20\d{2})-", filename.lower())
        if not match:
            raise SystemExit(f"cannot infer institution/year from {filename}")
        prefix = match.group(1)
        expected[(CANONICAL[prefix], int(match.group("year")))] = filename

    candidates: dict[tuple[str, int], list[Path]] = {}
    for directory in (IMPORT_DIR, IMPORT_DIR.parent):
        for path in directory.glob("*.qbx"):
            if path.name.startswith("0000-"):
                continue
            try:
                key = source_key(path)
            except (OSError, KeyError, json.JSONDecodeError, zipfile.BadZipFile):
                continue
            if key:
                candidates.setdefault(key, []).append(path)

    missing = sorted(set(expected) - set(candidates))
    if missing:
        raise SystemExit("missing candidates: " + ", ".join(map(str, missing)))

    STAGE_DIR.mkdir(parents=True, exist_ok=True)
    for old in STAGE_DIR.glob("*.qbx"):
        old.unlink()
    shutil.copy2(IMPORT_DIR / "0000-existing-template.qbx", STAGE_DIR / "0000-existing-template.qbx")

    selected: list[dict[str, str | int]] = []
    for key, source_filename in sorted(expected.items(), key=lambda item: (item[0][0], item[0][1])):
        source = sorted(candidates[key], key=candidate_rank)[0]
        institution, year = key
        target = STAGE_DIR / f"{year:04d}-{slug(institution)}.qbx"
        shutil.copy2(source, target)
        selected.append({
            "institution": institution,
            "year": year,
            "source_paper": source_filename,
            "selected_bundle": str(source),
            "staged_bundle": str(target),
        })

    (IMPORT_DIR / "selected-bundle-manifest.json").write_text(json.dumps(selected, indent=2) + "\n")
    print(f"staged {len(selected)} paper bundles plus the existing template bundle")
    for row in selected:
        print(f"{row['institution']} {row['year']}: {Path(str(row['selected_bundle'])).name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
