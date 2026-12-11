"""Audit and package the official maths HSC bundles.

Official papers are stored in ``imports/<course>/hsc/``. Trial-paper work has a
separate ``imports/<course>/trial/`` root and is excluded unless
``--include-trial`` is explicitly supplied. The script stages only the selected
source classes into the public template directory, runs the normal template
merger, and leaves the source QBX files untouched.

    python scripts/prepare_maths_hsc_import.py
    python scripts/build_maths_hsc_bundles.py --course mathematics-advanced
    python scripts/build_maths_hsc_bundles.py  # all four courses
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
COURSES = (
    "mathematics-advanced",
    "mathematics-extension-1",
    "mathematics-extension-2",
    "mathematics-standard",
)
OFFICIAL_NAME = re.compile(
    r"^(?:2020|2021|2022|2023|2024|2025)(?:-std[12])?-hsc-(?!.*-fixed\.qbx$).+\.qbx$",
    re.I,
)


def run(command: list[str], *, label: str) -> None:
    print(f"\n== {label} ==")
    subprocess.run(command, cwd=REPO, check=True)


def _walk_questions(questions: list[dict]):
    for question in questions:
        yield question
        yield from _walk_questions(question.get("parts", []))


def normalize_duplicate_ids(files: list[Path]) -> None:
    """Make question IDs unique across a course without changing question data."""
    used: set[str] = set()
    for path in files:
        with zipfile.ZipFile(path) as source:
            payload = json.loads(source.read("questions.json"))
            changed = False
            prefix = path.stem
            for question in _walk_questions(payload.get("questions", [])):
                original = str(question.get("question_id", "")).strip()
                candidate = original
                if candidate in used:
                    candidate = f"{prefix}-{original}"
                    suffix = 2
                    while candidate in used:
                        candidate = f"{prefix}-{original}-{suffix}"
                        suffix += 1
                    question["question_id"] = candidate
                    changed = True
                used.add(candidate)
            if not changed:
                continue
            with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".qbx", delete=False) as temp:
                temp_path = Path(temp.name)
            try:
                with zipfile.ZipFile(temp_path, "w", zipfile.ZIP_DEFLATED) as target:
                    for entry in source.infolist():
                        data = json.dumps(payload, ensure_ascii=False).encode() if entry.filename == "questions.json" else source.read(entry)
                        target.writestr(entry, data)
                temp_path.replace(path)
            finally:
                temp_path.unlink(missing_ok=True)
            print(f"normalized duplicate question IDs in {path.name}")


def qbx_files(course: str, source_class: str) -> list[Path]:
    root = REPO / "imports" / course / source_class
    files = sorted(root.glob("*.qbx")) if root.exists() else []
    if source_class == "hsc":
        bad = [p.name for p in files if not OFFICIAL_NAME.fullmatch(p.name)]
        if bad:
            raise SystemExit(
                f"{course}/hsc contains non-official filenames: {', '.join(bad)}; "
                "keep trial and other source classes separate"
            )
    return files


def audit(course: str, files: list[Path]) -> None:
    if not files:
        raise SystemExit(f"no official HSC QBX files found for {course}")
    normalize_duplicate_ids(files)
    schema = REPO / ".opencode" / "skills" / f"{course}-question-import" / "import-schema.json"
    audit_script = REPO / "scripts" / "question_import" / "audit_qbx.py"
    run(
        [sys.executable, str(audit_script), str(files[0].parent), "--schema", str(schema), "--all"],
        label=f"audit {course} ({len(files)} bundles)",
    )


def stage(course: str, sources: list[Path]) -> Path:
    public_dir = REPO / "frontend" / "public" / "templates" / "hsc" / course
    public_dir.mkdir(parents=True, exist_ok=True)
    # Remove only paper-shaped files that this source class owns. A future
    # trial namespace can use a different filename and remains untouched.
    for old in public_dir.glob("*.qbx"):
        if OFFICIAL_NAME.fullmatch(old.name) or old.name.startswith("trial-"):
            old.unlink()
    for source in sources:
        shutil.copy2(source, public_dir / source.name)
    return public_dir


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--course", action="append", choices=COURSES, dest="courses")
    parser.add_argument(
        "--include-trial",
        action="store_true",
        help="also stage imports/<course>/trial/*.qbx; never needed for official-only rebuilds",
    )
    args = parser.parse_args()
    courses = tuple(args.courses or COURSES)

    for course in courses:
        official = qbx_files(course, "hsc")
        audit(course, official)
        sources = list(official)
        if args.include_trial:
            sources.extend(qbx_files(course, "trial"))
        stage(course, sources)

    course_args = [value for course in courses for value in ("--course", course)]
    run(
        ["node", "frontend/scripts/build-template-bundles.mjs", "--force", *course_args],
        label=f"merge {', '.join(courses)} into public .qb bundles",
    )
    print("\nOfficial maths HSC bundles rebuilt without modifying trial import roots.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
