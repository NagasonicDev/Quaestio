#!/usr/bin/env python3
"""Add nearest valid dot-point classifications to composite imported questions."""
from __future__ import annotations

import json
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
IMPORT_DIR = REPO / "imports" / "mathematics-extension-1"
MANIFEST = IMPORT_DIR / "selected-bundle-manifest.json"
COURSE_QB = REPO / "frontend" / "public" / "templates" / "hsc" / "mathematics-extension-1" / "mathematics-extension-1.qb"

# The questions are mixed-topic composites. Each code is the nearest valid
# dot-point branch represented by the dominant visible mathematics.
REPAIRS = {
    "me1-ascham-2012-11": "PRE-M2-T1-D12",   # polynomial roots and coefficients
    "me1-ascham-2012-13": "HSC-M5-T4-D16",   # differential-equation modelling
    "me1-ascham-2012-14": "HSC-M2-T6-D2",    # projectile motion
    "me1-baulkham-hills-2015-9": "HSC-M4-T1-D7",  # inverse-trigonometric derivative
    "me1-baulkham-hills-2015-11": "HSC-M4-T2-D1",  # integration in a mixed response
    "me1-fort-street-2016-1": "HSC-M4-T1-D4",  # derivative of an inverse function
    "me1-fort-street-2016-3": "HSC-M4-T2-D2",  # substitution integration
    "me1-fort-street-2016-4": "HSC-M4-T2-D3",  # trigonometric integration identity
    "me1-fort-street-2016-10": "HSC-M2-T5-D10",  # simple harmonic motion
    "me1-fort-street-2016-11": "HSC-M4-T2-D1",  # definite integration in a mixed response
    "me1-fort-street-2016-12": "PRE-M3-T3-D1",  # trigonometric equations in a mixed response
    "me1-fort-street-2016-13": "HSC-M5-T4-D16",  # differential-equation modelling
    "me1-fort-street-2016-14": "HSC-M2-T5-D10",  # simple harmonic motion / motion
    "me1-fort-st-2022-14": "HSC-M2-T5-D10",  # vector/motion composite
}


def read_course_nodes() -> tuple[dict[str, dict], dict[str, dict], dict[str, str]]:
    with zipfile.ZipFile(COURSE_QB) as archive:
        data = json.loads(archive.read("course.json"))
    nodes: list[dict] = []

    def walk(items: list[dict]) -> None:
        for node in items:
            nodes.append(node)
            walk(node.get("children") or [])

    walk(data["course"]["nodes"])
    by_id = {node["node_id"]: node for node in nodes}
    by_code = {node["code"]: node for node in nodes if node.get("code")}

    def full_path(node: dict) -> str:
        chain = []
        seen: set[str] = set()
        current = node
        while current and current["node_id"] not in seen:
            seen.add(current["node_id"])
            chain.append(current["name"])
            current = by_id.get(current.get("parent_node_id"))
        return " / ".join(reversed(chain))

    return by_code, by_id, {node_id: full_path(node) for node_id, node in by_id.items()}


def rewrite(path: Path, by_code: dict[str, dict], by_id: dict[str, dict], paths: dict[str, str]) -> int:
    temp = path.with_suffix(path.suffix + ".tmp")
    changed = 0
    with zipfile.ZipFile(path) as source, zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED) as target:
        payload = json.loads(source.read("questions.json"))
        for question in payload.get("questions") or []:
            qid = question.get("question_id")
            code = REPAIRS.get(qid)
            if not code:
                continue
            node = by_code[code]
            chain = []
            current = node
            while current:
                chain.append(current)
                parent_id = current.get("parent_node_id")
                current = by_id.get(parent_id) if isinstance(parent_id, str) else None
            question["node_codes"] = [n["code"] for n in chain]
            question["node_ids"] = [n["node_id"] for n in chain]
            question["node_names"] = [paths[n["node_id"]] for n in chain]
            changed += 1
        for info in source.infolist():
            data = json.dumps(payload, ensure_ascii=False).encode() if info.filename == "questions.json" else source.read(info.filename)
            target.writestr(info, data)
    temp.replace(path)
    return changed


def main() -> int:
    by_code, by_id, paths = read_course_nodes()
    rows = json.loads(MANIFEST.read_text())
    total = 0
    for row in rows:
        source = Path(row["selected_bundle"])
        changed = rewrite(source, by_code, by_id, paths)
        if changed:
            print(f"{source.name}: repaired {changed} classifications")
            total += changed
    if total != len(REPAIRS):
        raise SystemExit(f"repaired {total} questions, expected {len(REPAIRS)}")
    print(f"repaired {total} composite-question classifications")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
