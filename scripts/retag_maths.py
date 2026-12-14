"""Rewrite tags + syllabus nodes for top-level questions in maths .qb templates.

Modes:
  digest   Render every top-level question (stem/parts/criteria/solution
           snippets) into ~45k-char chunks under work/maths-retag/chunks/,
           per-course dot lists, and manifest.json.
  apply    --decisions <jsonl> [--dry-run]
           Decisions: {question_id, topic_tags[], dots[], topics[],
           confidence, reason}. Rewrites tags/node_ids/node_codes/
           node_names/classification_confidence on top-level questions
           only; rewrites only course.json inside each .qb zip.

Root cause this replaces: previous classification was single-dot and
promoted questions inherited a wrong parent classification.
"""
from __future__ import annotations

import argparse
import copy
import json
import sys
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE_DIR = ROOT / "frontend" / "public" / "templates" / "hsc"
WORK = ROOT / "work" / "maths-retag"
COURSES = [
    "mathematics-advanced",
    "mathematics-standard",
    "mathematics-extension-1",
    "mathematics-extension-2",
]
TYPE_TAGS = {"multiple_choice", "short_answer", "extended_response"}
TEXT_SLOTS = ("body", "hint", "answer", "solution", "marking_criteria")
CHUNK_CHARS = 45_000
MAX_CHAINS = 3


def qb_path(course: str) -> Path:
    return TEMPLATE_DIR / course / f"{course}.qb"


def block_text(block: dict) -> str:
    content = block.get("content") or {}
    if block.get("block_type") in ("image", "graph", "diagram"):
        label = content.get("alt_text") or content.get("asset_path") or "figure"
        return f"[IMAGE {label}]"
    if isinstance(content.get("text"), str):
        return content["text"]
    if isinstance(content.get("items"), list):
        return "; ".join(str(i) for i in content["items"] if isinstance(i, str))
    return ""


def slot_text(blocks, limit: int) -> str:
    text = " ".join(block_text(b) for b in blocks or []).strip()
    text = " ".join(text.split())
    return text[:limit]


def render_part(part: dict, depth: int, lines: list[str]) -> None:
    label = part.get("part_label") or "?"
    lines.append(f"{'  ' * depth}- ({label}) [{part.get('marks')}m] "
                 f"{slot_text(part.get('body'), 320)}")
    crit = slot_text(part.get("marking_criteria"), 180)
    if crit:
        lines.append(f"{'  ' * depth}  criteria: {crit}")
    sol = slot_text(part.get("solution"), 220)
    if sol:
        lines.append(f"{'  ' * depth}  solution: {sol}")
    for sub in part.get("parts") or []:
        render_part(sub, depth + 1, lines)


def render_question(q: dict) -> str:
    lines = [
        f"### {q['question_id']}  type={q.get('type_key')} marks={q.get('marks')}",
        f"stem: {slot_text(q.get('body'), 550) or '(none)'}",
    ]
    crit = slot_text(q.get("marking_criteria"), 300)
    if crit:
        lines.append(f"criteria: {crit}")
    sol = slot_text(q.get("solution"), 350)
    if sol:
        lines.append(f"solution: {sol}")
    for part in q.get("parts") or []:
        render_part(part, 1, lines)
    return "\n".join(lines) + "\n"


def load_course(course: str):
    with zipfile.ZipFile(qb_path(course)) as zf:
        payload = json.loads(zf.read("course.json").decode("utf-8"))
    return payload


def node_maps(payload: dict):
    nodes = {n["node_id"]: n for n in payload["course"]["nodes"]}
    by_code = {n["code"]: n for n in nodes.values()}
    return nodes, by_code


def chain_for(code: str, nodes_by_id: dict, by_code: dict) -> list[dict]:
    """Deepest-first list root-ward: [node, parent, ..., root]."""
    node = by_code[code]
    chain = []
    seen = set()
    while node is not None and node["node_id"] not in seen:
        seen.add(node["node_id"])
        chain.append(node)
        pid = node.get("parent_node_id")
        node = nodes_by_id.get(pid) if pid else None
    return chain


def full_path_name(node: dict, nodes_by_id: dict) -> str:
    names = []
    seen = set()
    cur = node
    while cur is not None and cur["node_id"] not in seen:
        seen.add(cur["node_id"])
        names.append(cur["name"])
        pid = cur.get("parent_node_id")
        cur = nodes_by_id.get(pid) if pid else None
    return " / ".join(reversed(names))


def cmd_digest() -> int:
    chunks_dir = WORK / "chunks"
    chunks_dir.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict[str, str]] = {}
    for course in COURSES:
        payload = load_course(course)
        nodes, by_code = node_maps(payload)
        # Dot list file: dot code + full path, topic codes for fallback.
        topic_codes = sorted(
            n["code"] for n in nodes.values()
            if "-D" not in n["code"] and n["code"] != "HSC")
        lines = [f"# {course} syllabus dot points\n"]
        current_topic = None
        for code in sorted(by_code):
            if "-D" not in code:
                continue
            node = by_code[code]
            topic_name = full_path_name(
                nodes[node["parent_node_id"]], nodes) if node.get("parent_node_id") else ""
            if topic_name != current_topic:
                current_topic = topic_name
                lines.append(f"\n## {topic_name}")
            lines.append(f"- {code} — {node['name']}")
        lines.append("\n# Topic codes (use when no dot fits)\n")
        for code in topic_codes:
            lines.append(f"- {code} — {full_path_name(by_code[code], nodes)}")
        (WORK / f"dots-{course}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

        topic_tags = [t for t in payload["course"]["tags"] if t not in TYPE_TAGS]
        header = (
            f"# Retag chunks: {course}\n"
            f"Topic tag vocabulary (pick 1-3): {', '.join(topic_tags)}\n"
            f"The type tag ({', '.join(sorted(TYPE_TAGS))}) is added automatically; "
            f"do not include it.\n"
            f"Dot codes and topic codes: work/maths-retag/dots-{course}.md\n\n")
        manifest[course] = {}
        chunk_lines: list[str] = [header]
        chunk_len = len(header)
        idx = 0
        for q in payload["questions"]:
            manifest[course][q["question_id"]] = q.get("type_key") or ""
            rendered = render_question(q)
            if chunk_len + len(rendered) > CHUNK_CHARS and len(chunk_lines) > 1:
                idx += 1
                (chunks_dir / f"{course}-{idx:02d}.md").write_text(
                    "".join(chunk_lines), encoding="utf-8")
                chunk_lines = [header]
                chunk_len = len(header)
            chunk_lines.append("## " + rendered)
            chunk_len += len(rendered) + 3
        if len(chunk_lines) > 1:
            idx += 1
            (chunks_dir / f"{course}-{idx:02d}.md").write_text(
                "".join(chunk_lines), encoding="utf-8")
        print(course, "questions:", len(manifest[course]), "chunks:", idx)
    (WORK / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=0), encoding="utf-8")
    return 0


def apply_course(payload: dict, decisions: dict[str, dict], report: dict) -> None:
    course_id = payload["course"]["course_id"]
    nodes, by_code = node_maps(payload)
    topic_vocab = {t for t in payload["course"]["tags"] if t not in TYPE_TAGS}
    dot_codes = {c for c in by_code if "-D" in c}
    topic_codes = {c for c in by_code if "-D" not in c and c != "HSC"}
    applied = 0
    for q in payload["questions"]:
        d = decisions.get(q["question_id"])
        if d is None:
            report["missing"].append(q["question_id"])
            continue
        tags = [t for t in d.get("topic_tags") or [] if t in topic_vocab]
        dropped = [t for t in d.get("topic_tags") or [] if t not in topic_vocab]
        if dropped:
            report["invalid"].append(
                {"question_id": q["question_id"], "issue": f"tags dropped: {dropped}"})
        type_tag = q.get("type_key") or ""
        q["tags"] = ([type_tag] if type_tag else []) + [t for t in tags if t != type_tag]
        codes = []
        for collection, valid, kind in (
                (d.get("dots") or [], dot_codes, "dot"),
                (d.get("topics") or [], topic_codes, "topic")):
            for code in collection:
                if code in valid and code not in codes:
                    codes.append(code)
                else:
                    report["invalid"].append(
                        {"question_id": q["question_id"],
                         "issue": f"{kind} rejected: {code}"})
        codes = codes[:MAX_CHAINS]
        ids: list[str] = []
        names: list[str] = []
        out_codes: list[str] = []
        for code in codes:
            for node in chain_for(code, nodes, by_code):
                if node["node_id"] in ids:
                    continue
                ids.append(node["node_id"])
                out_codes.append(node["code"])
                names.append(full_path_name(node, nodes))
        q["node_ids"] = ids
        q["node_codes"] = out_codes
        q["node_names"] = names
        conf = d.get("confidence")
        q["classification_confidence"] = conf if conf in ("high", "medium", "low") else "medium"
        applied += 1
        report["confidence"][course_id][q["classification_confidence"]] += 1
    report["applied"][course_id] = applied


def rewrite_zip(course: str, payload: dict) -> None:
    path = qb_path(course)
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with zipfile.ZipFile(path) as zin:
        entries = [(info, zin.read(info.filename)) for info in zin.infolist()]
    with zipfile.ZipFile(path, "w") as zout:
        for info, data in entries:
            if info.filename == "course.json":
                data = raw
            new_info = copy.copy(info)
            new_info.compress_type = info.compress_type
            zout.writestr(new_info, data)


def cmd_apply(decisions_path: Path, dry_run: bool) -> int:
    decisions: dict[str, dict] = {}
    dupes = []
    for line in decisions_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        d = json.loads(line)
        qid = d["question_id"]
        if qid in decisions:
            dupes.append(qid)
        decisions[qid] = d
    report: dict = {
        "dry_run": dry_run,
        "applied": {},
        "confidence": {c: Counter() for c in COURSES},
        "missing": [],
        "invalid": [],
        "duplicate_decisions": dupes,
    }
    for course in COURSES:
        payload = load_course(course)
        apply_course(payload, decisions, report)
        if not dry_run:
            rewrite_zip(course, payload)
    report["confidence"] = {k: dict(v) for k, v in report["confidence"].items()}
    report["missing_count"] = len(report["missing"])
    (WORK / "retag-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print("dry-run" if dry_run else "applied:", report["applied"])
    print("confidence:", report["confidence"])
    print("missing:", report["missing_count"], "invalid:", len(report["invalid"]),
          "dupes:", len(dupes))
    for item in report["invalid"][:15]:
        print("  invalid:", item)
    return 1 if report["invalid"] or dupes else 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="mode", required=True)
    sub.add_parser("digest")
    p_apply = sub.add_parser("apply")
    p_apply.add_argument("--decisions", required=True, type=Path)
    p_apply.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.mode == "digest":
        return cmd_digest()
    return cmd_apply(args.decisions, args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
