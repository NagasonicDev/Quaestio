#!/usr/bin/env python3
"""Assign canonical question ids to the shipped HSC template bundles.

Templates are built by merging per-year `.qbx` files
(`frontend/scripts/build-template-bundles.mjs`), which does not go through
the app's import path, so personalized ids (``ea202101``,
``mathematics-extension-2-q0001``) used to ship verbatim. This script is the
template-side equivalent of the importer: every question and part whose id
is missing, not already a canonical 6-character id (A-Z0-9, at least one
letter and one digit), or duplicated within the bundle gets a fresh one
from `qbx_lib.claim_question_id`; canonical unused ids are kept.
`parent_question_id` and `question_stimuli` links are rewritten to match.
Every other ZIP member is copied with its original ZipInfo and bytes.

Run from the repository root:
    python scripts/assign_template_question_ids.py --check   # report only
    python scripts/assign_template_question_ids.py --write   # rewrite in place
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
import zipfile
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_ROOT = ROOT / "frontend/public/templates/hsc"
sys.path.insert(0, str(ROOT / "scripts/question_import"))
from qbx_lib import claim_question_id, is_valid_question_id  # noqa: E402


def assign_ids(payload: dict[str, Any], counts: Counter[str]) -> None:
    used: set[str] = set()
    id_map: dict[str, str] = {}

    def walk(q: dict[str, Any], parent_id: str | None) -> None:
        old_id = q.get("question_id")
        raw_id = str(old_id or "").strip()
        new_id = claim_question_id(raw_id, used)
        if raw_id and new_id != raw_id:
            id_map.setdefault(raw_id, new_id)
        if new_id != old_id:
            counts["ids_assigned"] += 1
        else:
            counts["ids_kept"] += 1
        if q.get("parent_question_id") != parent_id:
            counts["parent_links_repaired"] += 1
        q["question_id"] = new_id
        q["parent_question_id"] = parent_id
        for part in q.get("parts") or []:
            if isinstance(part, dict):
                walk(part, new_id)

    for q in payload.get("questions") or []:
        if isinstance(q, dict):
            walk(q, None)

    for link in payload.get("question_stimuli") or []:
        if not isinstance(link, dict):
            continue
        authored = str(link.get("question_id") or "").strip()
        if authored in id_map:
            link["question_id"] = id_map[authored]
            counts["stimulus_links_remapped"] += 1
        elif authored not in used:
            counts["stimulus_links_unmapped"] += 1

    if not all(is_valid_question_id(qid) for qid in used):
        raise ValueError("internal error: non-canonical question id assigned")


def process_bundle(path: Path, write: bool) -> dict[str, Any]:
    counts: Counter[str] = Counter()
    # Read every member up front and close src before replacing: Windows
    # refuses os.replace over a file that is still open.
    with zipfile.ZipFile(path) as src:
        if "course.json" not in src.namelist():
            raise ValueError(f"{path}: missing course.json")
        payload = json.loads(src.read("course.json"))
        members = [(info, src.read(info.filename)) for info in src.infolist()]
        comment = src.comment
    assign_ids(payload, counts)
    changed = any(counts[k] for k in
                  ("ids_assigned", "parent_links_repaired", "stimulus_links_remapped"))
    if write and changed:
        data = (json.dumps(payload, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
        fd, tmp_name = tempfile.mkstemp(prefix=path.name + ".", dir=path.parent)
        os.close(fd)
        tmp = Path(tmp_name)
        try:
            with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as dst:
                dst.comment = comment
                for info, blob in members:
                    dst.writestr(info, data if info.filename == "course.json" else blob)
            os.replace(tmp, path)
        finally:
            if tmp.exists():
                tmp.unlink()
    return {"bundle": str(path.relative_to(ROOT)), "changed": changed,
            "counts": dict(counts)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    ap.add_argument("--report", type=Path, default=ROOT / "docs/template-question-ids.json")
    args = ap.parse_args(argv)
    reports = []
    changed = False
    for path in sorted(args.root.glob("*/*.qb")):
        report = process_bundle(path, write=args.write)
        reports.append(report)
        changed = changed or report["changed"]
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(reports, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    totals: Counter[str] = Counter()
    for report in reports:
        totals.update(report["counts"])
    print(json.dumps({"bundles": len(reports), "changed": changed, "totals": dict(totals)}, indent=2))
    return 1 if args.check and changed else 0


if __name__ == "__main__":
    raise SystemExit(main())
