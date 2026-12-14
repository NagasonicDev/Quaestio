"""Split unrelated parts of multipart mathematics questions into top-level questions.

Design: docs/design/mathematics-unrelated-parts-split.md

Two modes:

    # Render per-course markdown digests of every multipart top-level
    # question, chunked for parallel human/LLM judgement, plus a manifest.
    python scripts/split_maths_unrelated_parts.py digest

    # Apply a decisions file (JSONL, one part per line) to the shipped
    # .qb templates. Only course.json inside each zip is rewritten;
    # asset entries are copied byte-identical.
    python scripts/split_maths_unrelated_parts.py apply \
        --decisions work/maths-split/decisions.jsonl [--dry-run]

Decision line:
    {"question_id": "...", "part": "a", "action": "split"|"keep"|"split_subparts",
     "need_stem": false, "reason": "one-line dependency judgement"}
Missing decisions default to "keep" and are reported.
"""
from __future__ import annotations

import argparse
import copy
import json
import re
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
COURSES = (
    "mathematics-advanced",
    "mathematics-standard",
    "mathematics-extension-1",
    "mathematics-extension-2",
)
WORK = REPO / "work" / "maths-split"
CHUNK_CHARS = 45_000

TEXT_SLOTS = ("body", "hint", "answer", "solution", "marking_criteria")


def qb_path(course: str) -> Path:
    return REPO / "frontend" / "public" / "templates" / "hsc" / course / f"{course}.qb"


def block_text(block: dict) -> str:
    content = block.get("content") or {}
    kind = block.get("block_type")
    if kind in ("text", "heading"):
        return str(content.get("text") or "")
    if kind == "equation":
        return str(content.get("text") or content.get("latex") or "[equation]")
    if kind == "list":
        return "; ".join(str(i) for i in content.get("items") or [])
    if kind == "table":
        return "[table]"
    if kind in ("image", "diagram"):
        return f"[{'image' if kind == 'image' else 'diagram'}: {content.get('asset_path') or content.get('figure_type') or ''}]"
    if kind == "answer_area":
        return "[answer area]"
    if kind == "function":
        return "[function]"
    text = content.get("text") or ""
    return str(text) if text else f"[{kind}]"


def slot_text(blocks) -> str:
    return " ".join(t for t in (block_text(b) for b in blocks or []) if t.strip()).strip()


def render_part(part: dict, depth: int, lines: list[str]) -> None:
    indent = "  " * depth
    label = part.get("part_label") or "?"
    lines.append(f"{indent}- ({label}) marks={part.get('marks')} type={part.get('type_key')}")
    body = slot_text(part.get("body"))
    if body:
        lines.append(f"{indent}  body: {body[:700]}")
    crit = slot_text(part.get("marking_criteria"))
    if crit:
        lines.append(f"{indent}  criteria: {crit[:300]}")
    sol = slot_text(part.get("solution"))
    if sol:
        lines.append(f"{indent}  solution[:300]: {sol[:300]}")
    for sub in part.get("parts") or []:
        render_part(sub, depth + 1, lines)


def render_question(q: dict) -> str:
    src = q.get("source") or {}
    lines = [
        f"### {q.get('question_id')} | source={src.get('name')} "
        f"orig_no={src.get('original_question_no')} year={src.get('year')} "
        f"marks={q.get('marks')} type={q.get('type_key')} tags={q.get('tags')}",
        f"stem: {slot_text(q.get('body'))[:700] or '(none)'}",
    ]
    for part in q.get("parts") or []:
        render_part(part, 0, lines)
    return "\n".join(lines) + "\n"


def cmd_digest() -> int:
    chunks_dir = WORK / "chunks"
    chunks_dir.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for course in COURSES:
        with zipfile.ZipFile(qb_path(course)) as z:
            payload = json.loads(z.read("course.json"))
        multi = [q for q in payload["questions"] if q.get("parts")]
        parts_manifest = {
            q["question_id"]: [p.get("part_label") for p in q.get("parts") or []]
            for q in multi
        }
        manifest[course] = parts_manifest
        chunks: list[list[str]] = []
        current: list[str] = []
        size = 0
        for q in multi:
            rendered = render_question(q)
            if current and size + len(rendered) > CHUNK_CHARS:
                chunks.append(current)
                current, size = [], 0
            current.append(rendered)
            size += len(rendered)
        if current:
            chunks.append(current)
        for i, chunk in enumerate(chunks, 1):
            name = f"{course}-{i:02d}.md"
            digest = f"# {course} multipart questions, chunk {i}/{len(chunks)}\n\n" + "\n".join(chunk)
            (chunks_dir / name).write_text(digest, encoding="utf-8")
            print(name, len(chunk), "questions")
        print(course, "multipart:", len(multi), "chunks:", len(chunks))
    (WORK / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    return 0


# --- apply -----------------------------------------------------------------

_LEADING_MARKER = re.compile(r"^\s*\(?\s*[a-z]{1,3}\s*\)?\s*[\.\):]\s*")
_PART_REF = re.compile(
    r"(?i)(?:\s*[-–—,]?\s*|\s+)(?:in|from|using|see|as\s+in|refer\s+to)\s+"
    r"part\s*\(?\s*(?:[a-z]|[ivx]{1,3})\s*\)?",
)
_PART_REF_BARE = re.compile(r"(?i)\bpart\s*(?:\(\s*(?:[a-z]|[ivx]{1,3})\s*\)|[a-z]|[ivx]{1,3})\b\s*")
_SPACES = re.compile(r"[ \t]{2,}")


def scrub_text(text: str, labels: set[str]) -> str:
    """Remove part-letter artefacts from one text string. Returns cleaned text."""
    out = text
    for _ in range(3):  # bodies can carry double markers, e.g. "(a) (i) ..."
        stripped = out.lstrip()
        m = _LEADING_MARKER.match(stripped)
        if m and stripped[: m.end()].strip().lower().strip("(.) :") in labels or (
            m and re.fullmatch(r"\(?[a-z]{1,3}\)?", stripped[: m.end()].strip().strip(". :").lower())
        ):
            out = stripped[m.end():]
        else:
            break
    out = _PART_REF.sub("", out)
    out = _PART_REF_BARE.sub("", out)
    out = _SPACES.sub(" ", out).strip()
    out = re.sub(r"\s+([,.;])", r"\1", out)
    return out


def scrub_blocks(blocks, labels: set[str], log: list[str]) -> list:
    out = []
    for block in blocks or []:
        block = copy.deepcopy(block)
        content = block.get("content") or {}
        if isinstance(content.get("text"), str):
            new = scrub_text(content["text"], labels)
            if new != content["text"]:
                log.append(f"{content['text'][:120]!r} -> {new[:120]!r}")
            content["text"] = new
        if isinstance(content.get("items"), list):
            items = []
            for item in content["items"]:
                if isinstance(item, str):
                    new = scrub_text(item, labels)
                    if new != item:
                        log.append(f"{item[:120]!r} -> {new[:120]!r}")
                    items.append(new)
                else:
                    items.append(item)
            content["items"] = items
        out.append(block)
    return out


def collect_asset_paths(node: dict) -> set[str]:
    paths: set[str] = set()
    stack = [node]
    while stack:
        cur = stack.pop()
        for slot in TEXT_SLOTS:
            for block in cur.get(slot) or []:
                p = (block.get("content") or {}).get("asset_path")
                if p:
                    paths.add(str(p))
        stack.extend(cur.get("parts") or [])
    return paths


def leaf_marks_mismatch(*args):  # pragma: no cover - placeholder guard
    return None


def promote(part: dict, parent: dict, label_path: str, need_stem: bool,
            used_ids: set[str], root_labels: set[str], log: list[str]) -> dict:
    """Build a top-level question dict from a part subtree."""
    new = copy.deepcopy(part)
    new.pop("part_label", None)
    # Identity
    base = re.sub(r"[^A-Za-z0-9-]", "-", f"{parent['question_id']}-{label_path}")
    base = re.sub(r"-+", "-", base).strip("-")
    candidate, n = base, 2
    while candidate in used_ids and candidate != part.get("question_id"):
        candidate = f"{base}-{n}"
        n += 1
    new["question_id"] = candidate
    used_ids.add(candidate)
    new["parent_question_id"] = None
    # Inherited top-level fields (parts drop these on plain import)
    for key in ("difficulty", "tags", "node_ids", "node_codes", "node_names"):
        if not new.get(key) and parent.get(key):
            new[key] = copy.deepcopy(parent[key])
    if not new.get("type_key"):
        new["type_key"] = parent.get("type_key")
    if not new.get("source"):
        new["source"] = copy.deepcopy(parent.get("source") or {})
    new["classification_confidence"] = "low"  # re-tag pass pending
    new["review_status"] = "approved"
    new.setdefault("mcq_options", parent.get("mcq_options") if part.get("type_key") == "multiple_choice" else [])
    new.setdefault("hint", [])
    new.setdefault("answer", [])
    new.setdefault("assets", [])
    new.setdefault("parts", [])
    # Stem context genuinely needed by this part
    if need_stem and parent.get("body"):
        new["body"] = copy.deepcopy(parent["body"]) + list(new.get("body") or [])
    # Scrub part-letter artefacts from this node's own slots (not subparts:
    # a genuine multipart promoted question keeps referring to its parts)
    for slot in TEXT_SLOTS:
        if slot == "marking_criteria" and new.get("parts"):
            continue  # aggregated criteria legitimately name retained subparts
        if new.get(slot):
            new[slot] = scrub_blocks(new[slot], root_labels, log)
    # Assets: keep own; add parent assets referenced from this subtree
    own_ids = {str(a.get("asset_id")) for a in new.get("assets") or []}
    referenced = collect_asset_paths(part)
    if need_stem and parent.get("body"):  # stem body copied above; its assets travel too
        for block in parent["body"]:
            p = (block.get("content") or {}).get("asset_path")
            if p:
                referenced.add(str(p))
    for asset in parent.get("assets") or []:
        aid = str(asset.get("asset_id") or "")
        fp = str(asset.get("file_path") or "")
        if aid not in own_ids and (aid in referenced or fp in referenced):
            new["assets"].append(copy.deepcopy(asset))
            own_ids.add(aid)
    return new


def rebuild_parent_criteria(parent: dict, remaining: list[dict]) -> list:
    lines = []
    for part in remaining:
        label = part.get("part_label")
        first = slot_text(part.get("body"))[:110].rstrip()
        lines.append(f"{part.get('marks') or 1} mark{'s' if (part.get('marks') or 1) != 1 else ''}: "
                     f"part ({label}) - {first}")
    return [{"block_type": "list", "content": {"items": lines}}]


def apply_decisions(payload: dict, decisions: dict[str, dict], report: dict) -> list:
    questions = payload["questions"]
    used_ids: set[str] = set()
    for q in questions:  # reserve every id that exists anywhere in the tree
        stack = [q]
        while stack:
            cur = stack.pop()
            if cur.get("question_id"):
                used_ids.add(str(cur["question_id"]))
            stack.extend(cur.get("parts") or [])

    def leaf_marks(node: dict) -> int:
        parts = node.get("parts") or []
        if not parts:
            return int(node.get("marks") or 0)
        return sum(leaf_marks(p) for p in parts)

    out: list[dict] = []
    for q in questions:
        if not q.get("parts"):
            out.append(q)
            continue
        qid = q["question_id"]
        original_leaf = leaf_marks(q)
        remaining: list[dict] = []
        promoted: list[tuple[int, dict]] = []  # (printed order index, question)
        scrub_log: list[str] = []
        root_labels = {str(p.get("part_label")).lower() for p in q["parts"]}
        for idx, part in enumerate(q["parts"]):
            label = str(part.get("part_label"))
            decision = decisions.get((qid, label))
            if decision is None:
                report["missing_decisions"].append(f"{qid} ({label})")
                decision = {"action": "keep"}
            action = decision.get("action", "keep")
            part_leaf = leaf_marks(part)
            if action == "split" or part.get("type_key") == "multiple_choice" and part.get("mcq_options"):
                promoted.append((idx, promote(part, q, label, bool(decision.get("need_stem")),
                                               used_ids, root_labels, scrub_log)))
                report["split"].append({"question_id": qid, "part": label,
                                        "new_id": promoted[-1][1]["question_id"],
                                        "reason": decision.get("reason", "")})
            elif action == "split_subparts" and part.get("parts"):
                for sidx, sub in enumerate(part["parts"]):
                    sublabel = f"{label}-{sub.get('part_label')}"
                    promoted.append((idx + sidx * 0.01,
                                     promote(sub, part, sublabel, bool(decision.get("need_stem")),
                                             used_ids, root_labels, scrub_log)))
                    report["split"].append({"question_id": qid, "part": sublabel,
                                            "new_id": promoted[-1][1]["question_id"],
                                            "reason": decision.get("reason", "")})
                report["split_subparts"].append(f"{qid} ({label})")
            else:
                remaining.append(part)
        # A parent left with exactly one remaining part is a wrapper around
        # a single question: promote it too (stem copied when needed by
        # that part's decision, else its own body context travels with it).
        if len(remaining) == 1 and promoted:
            only = remaining[0]
            label = str(only.get("part_label"))
            decision = decisions.get((qid, label)) or {}
            promoted.append((len(q["parts"]), promote(only, q, label,
                                                       bool(decision.get("need_stem")),
                                                       used_ids, root_labels, scrub_log)))
            report["split"].append({"question_id": qid, "part": label,
                                    "new_id": promoted[-1][1]["question_id"],
                                    "reason": "sole remaining part after splits"})
            remaining = []
        promoted.sort(key=lambda t: t[0])
        if scrub_log:
            report["scrubs"].append({"question_id": qid, "changes": scrub_log})
        new_leaves = sum(leaf_marks(p) for _, p in promoted)
        if remaining and promoted:
            parent_copy = copy.deepcopy(q)
            parent_copy["parts"] = remaining
            parent_copy["marks"] = sum(int(p.get("marks") or 0) for p in remaining)
            # Parent criteria aggregated over removed parts would mislead;
            # rebuild one line per remaining child.
            parent_copy["marking_criteria"] = rebuild_parent_criteria(parent_copy, remaining)
            new_leaves += leaf_marks(parent_copy)
            # Promoted questions sit at the parent's slot in printed order;
            # the reduced parent goes where its first remaining part was.
            first_remaining_idx = q["parts"].index(remaining[0])
            inserted = False
            for order_idx, new_q in promoted:
                if not inserted and order_idx > first_remaining_idx:
                    out.append(parent_copy)
                    inserted = True
                out.append(new_q)
            if not inserted:
                out.append(parent_copy)
            report["reduced_parents"].append(qid)
        elif remaining:  # nothing promoted: leave the question byte-identical
            new_leaves += leaf_marks(q)
            out.append(q)
        else:
            out.extend(new_q for _, new_q in promoted)
            report["dissolved_parents"].append(qid)
        if new_leaves != original_leaf:
            report["marks_mismatches"].append(
                {"question_id": qid, "before": original_leaf, "after": new_leaves})
    return out


def cmd_apply(decisions_path: Path, dry_run: bool) -> int:
    decisions: dict[tuple[str, str], dict] = {}
    for line in decisions_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        row = json.loads(line)
        decisions[(str(row["question_id"]), str(row["part"]))] = row
    report: dict = {"split": [], "split_subparts": [], "reduced_parents": [],
                    "dissolved_parents": [], "missing_decisions": [],
                    "marks_mismatches": [], "scrubs": [], "courses": {}}
    for course in COURSES:
        path = qb_path(course)
        with zipfile.ZipFile(path) as z:
            entries = [(info, z.read(info.filename)) for info in z.infolist()]
        payload = json.loads(dict((i.filename, d) for i, d in entries)["course.json"])
        before_top = len(payload["questions"])
        payload["questions"] = apply_decisions(payload, decisions, report)
        after_top = len(payload["questions"])
        report["courses"][course] = {"before": before_top, "after": after_top}
        print(course, before_top, "->", after_top)
        if not dry_run:
            tmp = path.with_suffix(".qb.tmp")
            with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
                for info, data in entries:
                    if info.filename == "course.json":
                        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
                    z.writestr(info.filename, data)
            tmp.replace(path)
    (WORK / "apply-report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False),
                                            encoding="utf-8")
    print("splits:", len(report["split"]), "subpart-splits:", len(report["split_subparts"]),
          "reduced:", len(report["reduced_parents"]), "dissolved:", len(report["dissolved_parents"]))
    print("missing decisions:", len(report["missing_decisions"]))
    print("marks mismatches:", report["marks_mismatches"])
    return 1 if report["marks_mismatches"] else 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("digest")
    apply_p = sub.add_parser("apply")
    apply_p.add_argument("--decisions", type=Path,
                         default=WORK / "decisions.jsonl")
    apply_p.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    if args.cmd == "digest":
        return cmd_digest()
    return cmd_apply(args.decisions, args.dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
