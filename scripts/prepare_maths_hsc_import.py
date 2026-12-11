"""Prepare the four official maths HSC import skills.

The source papers are intentionally not embedded in the repository. This
helper derives each course's machine schema from the shipped template bundle,
creates an ignored local skill directory for import workers, and renders the
shared course skill contract. It is safe to rerun after a template bundle is
updated.

    python scripts/prepare_maths_hsc_import.py
    python scripts/prepare_maths_hsc_import.py --check
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
COURSES = (
    "mathematics-advanced",
    "mathematics-extension-1",
    "mathematics-extension-2",
    "mathematics-standard",
)
SKILL_ROOT = REPO / ".opencode" / "skills"
IMPORT_ROOT = REPO / "imports"
WORK_ROOT = REPO / "work" / "maths-hsc"


def read_course(course_id: str) -> dict:
    bundle = REPO / "frontend" / "public" / "templates" / "hsc" / course_id / f"{course_id}.qb"
    if not bundle.exists():
        raise SystemExit(f"missing shipped template bundle: {bundle}")
    with zipfile.ZipFile(bundle) as archive:
        try:
            payload = json.loads(archive.read("course.json"))
            return payload["course"]
        except (KeyError, json.JSONDecodeError) as exc:
            raise SystemExit(f"invalid course bundle {bundle}: {exc}") from exc


def instructions(course: dict) -> str:
    course_id = course["course_id"]
    name = course["name"]
    return f"""# {name} import rules

## Source scope

This skill is for official NSW Education Standards Authority HSC examination
papers and their marking guidelines only. The current rebuild covers 2020–2025.
Set `source.institution` to `HSC`, `source.year` to the paper year, and keep the
printed question number in `source.original_question_no`. Do not use this skill
for school trial papers; those belong in the separate `imports/{course_id}/trial/`
namespace and must not be merged into an official HSC bundle by accident.

## Paper structure

Read the entire question paper and matching marking guideline before authoring
JSON. The 10 Section I questions are complete multiple-choice questions: copy
the full stem, every printed option in order, preserve diagrams/tables as
verified content, set exactly one `is_correct` option from the marking-guide key,
and set the answer to the corresponding letter. Never replace a stem with “see
the exam paper” and never turn an MCQ into a written-response placeholder.

Section II questions must preserve the printed hierarchy. A question with
`(a)`, `(b)` and `(b)(i)` is one top-level question with nested parts; keep the
shared stem on the nearest parent, put each leaf prompt on its own part, and put
the leaf answer, solution, marking criteria and answer area on that leaf. Parent
marks equal the sum of immediate child marks. Do not flatten labels such as
`b(ii)` or split one printed question into unrelated top-level questions.

## Mathematical content

Use `equation` blocks for displayed mathematics and single `$...$` inline maths
inside prose, lists, tables and MCQ options. Preserve fractions, vectors,
complex numbers, calculus notation, units, interval notation and matrices with
readable LaTeX; do not leave PDF extraction artefacts such as missing radicals,
subscripts or Greek symbols. Verify every extracted formula against the rendered
page. Use the marking guideline's sample answer as the solution and its criteria
as the marking guide, not as a substitute for the question prompt.

## Figures and classification

Use `stem_figure()` for a figure whose geometry, labels and values can be
reconstructed faithfully: graphs, triangles, coordinate geometry, vectors,
complex-plane diagrams, mechanics diagrams, networks, probability trees and
similar mathematical linework. Use a verified packaged asset when the original
figure is information-dense or cannot be reconstructed without guessing, and
add `action_required` only when a source detail genuinely remains unresolved.
Never describe a missing figure in place of the figure.

Classify the parent to the most specific valid node code in `nodes.txt`; parts
inherit the parent classification. Prefer the HSC module/topic or syllabus
dot-point node that the question actually tests, not a generic “problem solving”
node. Add a second node only when the question genuinely tests two distinct
syllabus areas. Use the exact full node path in `node_names` and keep
`node_codes`/`node_ids` paired.

## Course identity

The output must use `course_id: {course_id}` and `course_name: {name}`. Valid
question types, tags, difficulty levels and node codes are defined by
`import-schema.json`; do not invent values. Use `multiple_choice` for Section I,
`short_answer` for concise Section II responses, and `extended_response` when
the marking guideline expects a sustained multi-step solution.
"""


def expected_files(skill_dir: Path) -> list[Path]:
    return [
        skill_dir / "import-schema.json",
        skill_dir / "course-instructions.md",
        skill_dir / "SKILL.md",
        skill_dir / "WORKFLOW.md",
        skill_dir / "nodes.txt",
    ]


def prepare_course(course_id: str, check: bool) -> None:
    course = read_course(course_id)
    skill_dir = SKILL_ROOT / f"{course_id}-question-import"
    skill_dir.mkdir(parents=True, exist_ok=True)

    rows = [
        {
            "node_id": node["node_id"],
            "code": node.get("code"),
            "name": node["name"],
            "level_index": node.get("level_index", 0),
        }
        for node in course.get("nodes", [])
    ]
    schema = {
        "course_id": course["course_id"],
        "course_name": course["name"],
        "node_path_separator": " / ",
        "valid_type_keys": course.get("question_types", []),
        "valid_difficulty_levels": course.get("difficulty_levels", []),
        "valid_tags": course.get("tags", []),
        "allow_multi_classification": True,
        "valid_node_ids": rows,
    }
    authored = {
        skill_dir / "import-schema.json": json.dumps(schema, indent=2, ensure_ascii=False) + "\n",
        skill_dir / "course-instructions.md": instructions(course).rstrip() + "\n",
    }
    if check:
        for path, expected in authored.items():
            if not path.exists() or path.read_text(encoding="utf-8") != expected:
                raise SystemExit(f"STALE {path.relative_to(REPO)}")
    else:
        for path, content in authored.items():
            path.write_text(content, encoding="utf-8")

    (IMPORT_ROOT / course_id / "hsc").mkdir(parents=True, exist_ok=True)
    (IMPORT_ROOT / course_id / "trial").mkdir(parents=True, exist_ok=True)
    (WORK_ROOT / course_id).mkdir(parents=True, exist_ok=True)


def render(check: bool) -> None:
    args = [sys.executable, str(REPO / "scripts" / "skill_render.py")]
    if check:
        args.append("--check")
    args.extend(str(SKILL_ROOT / f"{course_id}-question-import") for course_id in COURSES)
    subprocess.run(args, cwd=REPO, check=True)


def sync_skills() -> None:
    args = [sys.executable, str(REPO / "scripts" / "build_skill.py"), "--sync"]
    args.extend(f"--course={course_id}" for course_id in COURSES)
    subprocess.run(args, cwd=REPO, check=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if authored/generated skill files are stale")
    args = parser.parse_args()
    for course_id in COURSES:
        prepare_course(course_id, args.check)
    render(args.check)
    if not args.check:
        sync_skills()
    print(f"Prepared {len(COURSES)} maths HSC course skills and official/trial import roots.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
