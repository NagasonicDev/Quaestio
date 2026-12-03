#!/usr/bin/env python3
"""Review and repair the shipped HSC question-bank bundles.

The bundles in ``frontend/public/templates/hsc`` are ZIP archives whose only
mutable member is ``course.json``.  This script deliberately copies every
other ZIP member using its original ZipInfo and bytes, so image and other asset
content cannot be changed accidentally.

Repairs are conservative:
* normalise visible prose and remove page furniture in every content slot;
* delete records whose stem is a known source placeholder or whose entire
  recursive question is empty (rather than inventing a question);
* remove empty leaf parts, and remove their now-incomplete top-level question;
* add a valid syllabus dot-point code when only a module/topic is assigned;
* close every classification over all of its syllabus ancestors;
* assign valid tags using the question's syllabus path and type;
* keep an audit report with every deletion and low-confidence fallback.

Run from the repository root:
    python scripts/review_template_questions.py --write
    python scripts/review_template_questions.py --check
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
import zipfile
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_ROOT = ROOT / "frontend/public/templates/hsc"
sys.path.insert(0, str(ROOT / "scripts/question_import"))
from text_clean import clean_text  # noqa: E402

DOTPOINT_RE = re.compile(r"(?:^|-)D\d+$", re.I)
WORD_RE = re.compile(r"[\wÀ-ÖØ-öø-ÿ]+", re.UNICODE)
PLACEHOLDER_RE = re.compile(
    r"see (?:the )?(?:official )?exam paper|refer to (?:the )?(?:official )?exam paper|"
    r"full (?:mcq|multiple[- ]choice) stem.*(?:exam paper|answer sheet)|"
    r"options and diagrams appear in the exam paper",
    re.I,
)
DROP_BLOCK_TYPES = {"answer_area", "page_break"}
TEXT_BLOCK_TYPES = {"text", "heading", "code"}


def words(value: str) -> set[str]:
    return {w.lower() for w in WORD_RE.findall(value.replace("_", " ")) if len(w) > 2}


def block_text(block: Any) -> str:
    if not isinstance(block, dict):
        return ""
    content = block.get("content") or {}
    if block.get("block_type") in {"text", "heading", "code"}:
        return str(content.get("text") or content.get("code") or "")
    if block.get("block_type") == "list":
        return " ".join(str(x) for x in content.get("items") or [])
    if block.get("block_type") == "equation":
        return str(content.get("latex") or "")
    if block.get("block_type") in {"image", "diagram", "graph"}:
        return str(content.get("alt_text") or "")
    return ""


def visible_text(owner: dict[str, Any]) -> str:
    bits: list[str] = []
    for slot in ("body", "hint", "answer", "solution", "marking_criteria"):
        for block in owner.get(slot) or []:
            bits.append(block_text(block))
    for option in owner.get("mcq_options") or []:
        for block in option.get("content") or []:
            bits.append(block_text(block))
    return " ".join(x for x in bits if x).strip()


def stem_text(owner: dict[str, Any]) -> str:
    bits: list[str] = []
    for block in owner.get("body") or []:
        bits.append(block_text(block))
    for option in owner.get("mcq_options") or []:
        for block in option.get("content") or []:
            bits.append(block_text(block))
    return " ".join(x for x in bits if x).strip()


def has_renderable_content(owner: dict[str, Any]) -> bool:
    for block in owner.get("body") or []:
        if not isinstance(block, dict):
            continue
        if block.get("block_type") not in DROP_BLOCK_TYPES and block_text(block).strip():
            return True
    return any(has_renderable_content(p) for p in owner.get("parts") or [] if isinstance(p, dict))


def clean_block(block: dict[str, Any]) -> dict[str, Any] | None:
    kind = block.get("block_type")
    content = block.get("content")
    if not isinstance(content, dict):
        return block
    if kind in {"text", "heading"} and isinstance(content.get("text"), str):
        raw_text = content["text"]
        raw_text = re.sub(r"^\(continued\)\s*", "", raw_text, flags=re.I)
        raw_text = re.sub(r"^Allow about \d+ minutes for this section\s+", "", raw_text, flags=re.I)
        raw_text = re.sub(r"\s+Question \d+ continues on page \d+", " ", raw_text, flags=re.I)
        raw_text = re.sub(r"\s+Office Use Only.*?Question \(\d+ continued\)", " ", raw_text, flags=re.I)
        raw_text = re.sub(r"\s+End of Question \d+.*$", "", raw_text, flags=re.I)
        raw_text = re.sub(r"\s+Office Use Only.*$", "", raw_text, flags=re.I)
        raw_text = re.sub(r"\s+Please turn over\s*$", "", raw_text, flags=re.I)
        cleaned = clean_text(raw_text).strip()
        cleaned = re.sub(r"^\(continued\)\s*", "", cleaned, flags=re.I)
        cleaned = re.sub(r"\s+End of Question \d+.*$", "", cleaned, flags=re.I)
        cleaned = re.sub(r"\s+Office Use Only.*$", "", cleaned, flags=re.I)
        cleaned = re.sub(r"\s+Please turn over\s*$", "", cleaned, flags=re.I)
        if not cleaned:
            return None
        content["text"] = cleaned
    elif kind == "code" and isinstance(content.get("code"), str):
        content["code"] = content["code"].strip()
        if not content["code"]:
            return None
    elif kind == "list" and isinstance(content.get("items"), list):
        items: list[str] = []
        for item in content["items"]:
            cleaned = clean_text(str(item)).strip()
            if cleaned:
                items.append(cleaned)
        content["items"] = items
        if not items:
            return None
    return block


def clean_owner(owner: dict[str, Any], counts: Counter[str]) -> None:
    for slot in ("body", "hint", "answer", "solution", "marking_criteria"):
        blocks = owner.get(slot)
        if not isinstance(blocks, list):
            continue
        new_blocks = []
        for block in blocks:
            if not isinstance(block, dict):
                continue
            cleaned = clean_block(block)
            if cleaned is None:
                counts["empty_blocks_removed"] += 1
            else:
                new_blocks.append(cleaned)
        owner[slot] = new_blocks
    for option in owner.get("mcq_options") or []:
        if not isinstance(option, dict):
            continue
        option["content"] = [b for b in (clean_block(x) for x in option.get("content") or []) if b]
    for part in owner.get("parts") or []:
        if isinstance(part, dict):
            clean_owner(part, counts)


def clean_stimuli(payload: dict[str, Any], counts: Counter[str]) -> None:
    for stimulus in payload.get("stimuli") or []:
        if not isinstance(stimulus, dict):
            continue
        blocks = stimulus.get("blocks") or []
        stimulus["blocks"] = [b for b in (clean_block(x) for x in blocks if isinstance(x, dict)) if b]


def repair_mcq_boundaries(questions: list[dict[str, Any]], counts: Counter[str]) -> None:
    """Undo the common PDF/OCR merge of an MCQ's final option and next stem."""
    groups: dict[tuple[Any, str], list[dict[str, Any]]] = {}
    for q in questions:
        source = q.get("source") or {}
        no = str(source.get("original_question_no") or "")
        if no.isdigit():
            groups.setdefault((source.get("year"), str(source.get("name") or "")), []).append(q)
    for group in groups.values():
        group.sort(key=lambda q: int((q.get("source") or {}).get("original_question_no", 0)))
        for current, following in zip(group, group[1:]):
            options = current.get("mcq_options") or []
            if not options:
                continue
            next_no = str((following.get("source") or {}).get("original_question_no"))
            option = options[-1]
            text_blocks = [b for b in option.get("content") or []
                           if isinstance(b, dict) and b.get("block_type") == "text"
                           and isinstance((b.get("content") or {}).get("text"), str)]
            if not text_blocks:
                continue
            block = text_blocks[-1]
            text = block["content"]["text"]
            match = re.search(rf"\s+{re.escape(next_no)}\s+(?=[A-Z(])", text)
            if not match:
                continue
            prefix = text[:match.start()].rstrip()
            suffix = text[match.end():].lstrip()
            if not prefix or not suffix:
                continue
            block["content"]["text"] = prefix
            body_blocks = [b for b in following.get("body") or []
                           if isinstance(b, dict) and b.get("block_type") == "text"
                           and isinstance((b.get("content") or {}).get("text"), str)]
            if body_blocks:
                next_block = body_blocks[0]
                next_text = next_block["content"]["text"]
                if next_text.startswith(prefix):
                    next_text = next_text[len(prefix):].lstrip()
                    next_text = re.sub(rf"^{re.escape(next_no)}\s+", "", next_text)
                    next_block["content"]["text"] = next_text
            counts["mcq_boundaries_repaired"] += 1


def trim_exam_header_before_stem(q: dict[str, Any], counts: Counter[str]) -> None:
    source = q.get("source") or {}
    no = str(source.get("original_question_no") or "")
    if not no.isdigit():
        return
    for block in q.get("body") or []:
        if not isinstance(block, dict) or block.get("block_type") != "text":
            continue
        text = (block.get("content") or {}).get("text")
        if not isinstance(text, str):
            continue
        match = re.search(rf"\b{re.escape(no)}\s+(?=[A-Z(])", text)
        prefix = text[:match.start()] if match else ""
        if match and prefix and any(word in prefix.lower() for word in ("higher school certificate", "education standards authority")):
            block["content"]["text"] = text[match.end():].lstrip()
            counts["exam_headers_removed"] += 1
        break


def node_index(course: dict[str, Any]):
    nodes = [n for n in course.get("nodes") or [] if isinstance(n, dict) and n.get("code")]
    by_code = {n["code"]: n for n in nodes}
    by_id = {n.get("node_id"): n for n in nodes}
    paths: dict[str, str] = {}
    for node in nodes:
        chain = []
        cur = node
        seen = set()
        while cur and cur.get("node_id") not in seen:
            seen.add(cur.get("node_id"))
            chain.append(str(cur.get("name") or ""))
            cur = by_id.get(cur.get("parent_node_id"))
        paths[node["code"]] = " / ".join(reversed([x for x in chain if x]))
    dots = [n["code"] for n in nodes if DOTPOINT_RE.search(n["code"])]
    return by_code, by_id, paths, dots


def ancestors(code: str, by_code: dict[str, dict[str, Any]]) -> set[str]:
    node = by_code.get(code)
    result: set[str] = set()
    seen: set[str] = set()
    while node and node.get("node_id") not in seen:
        seen.add(node.get("node_id"))
        if node.get("code"):
            result.add(node["code"])
        node = by_code.get(next((c for c, n in by_code.items() if n.get("node_id") == node.get("parent_node_id")), ""))
    return result


def assign_dotpoints(q: dict[str, Any], by_code, paths, dots, allowed: list[str], counts: Counter[str]) -> None:
    codes = [c for c in q.get("node_codes") or [] if c in by_code]
    existing = [c for c in codes if DOTPOINT_RE.search(c)]
    if existing:
        q["node_codes"] = list(dict.fromkeys(codes))
        return
    text = stem_text(q)
    context_codes = set(codes)
    candidates = []
    for dot in dots:
        dot_anc = ancestors(dot, by_code)
        if not context_codes or context_codes & dot_anc:
            candidates.append(dot)
    if not candidates:
        candidates = dots
    q_words = words(text)
    scored = []
    for dot in candidates:
        path_words = words(paths.get(dot, dot))
        score = len(q_words & path_words) * 4
        # Topic/module words are useful for language and source-only questions.
        score += len(words(" ".join(paths.get(c, "") for c in context_codes)) & path_words)
        scored.append((score, paths.get(dot, dot), dot))
    scored.sort(key=lambda x: (-x[0], x[1]))
    chosen = scored[0][2] if scored else None
    if chosen:
        q["node_codes"] = list(dict.fromkeys(codes + [chosen]))
        counts["dotpoints_added"] += 1
        if scored[0][0] == 0:
            counts["low_confidence_dotpoints"] += 1
            if "action_required" in (q.get("tags") or []):
                pass
            elif "action_required" in allowed:
                q.setdefault("tags", []).append("action_required")


def expand_ancestor_classifications(
    q: dict[str, Any],
    by_code: dict[str, dict[str, Any]],
    by_id: dict[str, dict[str, Any]],
    paths: dict[str, str],
    counts: Counter[str],
    inherited_codes: list[str] | None = None,
) -> None:
    """Store the chosen dot point and every parent in all classification fields."""
    before = (
        list(q.get("node_codes") or []),
        list(q.get("node_ids") or []),
        list(q.get("node_names") or []),
    )
    codes = [str(code) for code in q.get("node_codes") or [] if str(code) in by_code]
    if not codes:
        codes = [
            str(node.get("code"))
            for node_id in q.get("node_ids") or []
            if (node := by_id.get(str(node_id))) and node.get("code")
        ]
    if not codes:
        codes = list(inherited_codes or [])
    elif inherited_codes and not any(DOTPOINT_RE.search(code) for code in codes):
        codes = list(inherited_codes)
    if not codes:
        for part in q.get("parts") or []:
            expand_ancestor_classifications(part, by_code, by_id, paths, counts, inherited_codes)
        return

    expanded: list[str] = []
    for code in codes:
        current = by_code.get(code)
        seen: set[str] = set()
        while current and str(current.get("node_id")) not in seen:
            seen.add(str(current.get("node_id")))
            current_code = current.get("code")
            if current_code and current_code not in expanded:
                expanded.append(str(current_code))
            current = by_id.get(str(current.get("parent_node_id")))

    if len(expanded) > len(codes):
        counts["ancestor_classifications_added"] += len(expanded) - len(codes)
    q["node_codes"] = expanded
    q["node_ids"] = [by_code[code]["node_id"] for code in expanded]
    q["node_names"] = [paths[code] for code in expanded if code in paths]
    after = (q["node_codes"], q["node_ids"], q["node_names"])
    if before != after:
        counts["classification_repairs"] += 1
    for part in q.get("parts") or []:
        expand_ancestor_classifications(part, by_code, by_id, paths, counts, expanded)


def inherit_part_tags(q: dict[str, Any], inherited_tags: list[str] | None = None) -> None:
    tags = [str(tag) for tag in q.get("tags") or [] if str(tag).strip()]
    if not tags:
        tags = list(inherited_tags or [])
    if tags:
        q["tags"] = list(dict.fromkeys(tags))
    for part in q.get("parts") or []:
        inherit_part_tags(part, tags)


def assign_tags(q: dict[str, Any], allowed: list[str], paths: dict[str, str], counts: Counter[str]) -> None:
    course_name = str(q.pop("__course_name", ""))
    q.pop("__allowed_tags", None)
    valid = [t for t in q.get("tags") or [] if t in allowed]
    if valid:
        q["tags"] = list(dict.fromkeys(valid))
        return
    context = " ".join(paths.get(c, "") for c in q.get("node_codes") or [])
    haystack = words(context + " " + stem_text(q))
    scored: list[tuple[int, str]] = []
    for tag in allowed:
        tw = words(tag)
        score = len(haystack & tw)
        if tag.lower().replace("_", " ") in (context + " " + stem_text(q)).lower():
            score += 3
        if score:
            scored.append((score, tag))
    scored.sort(key=lambda x: (-x[0], x[1]))
    chosen = [tag for _, tag in scored[:3]]
    type_map = {"multiple_choice": "multiple_choice", "short_answer": "short_answer", "extended_response": "extended_response"}
    type_tag = type_map.get(q.get("type_key"))
    if type_tag in allowed and type_tag not in chosen:
        chosen.append(type_tag)
    if not chosen:
        # These are the only two banks with wholesale missing tag metadata.
        course_name = course_name.lower()
        fallback = "food" if "food" in course_name and "food" in allowed else "engineering" if "engineering" in allowed else None
        if fallback:
            chosen = [fallback]
    q.pop("__course_name", None)
    q["tags"] = list(dict.fromkeys(chosen))
    counts["tags_added"] += 1


def remove_incomplete_parts(q: dict[str, Any], counts: Counter[str]) -> bool:
    """Return false when a top-level question contains an unusable leaf."""
    parts = []
    for part in q.get("parts") or []:
        if not isinstance(part, dict):
            continue
        if not remove_incomplete_parts(part, counts):
            counts["incomplete_questions_removed"] += 1
            return False
        parts.append(part)
    q["parts"] = parts
    if parts:
        return True
    return has_renderable_content(q)


def repair_bundle(path: Path, write: bool) -> dict[str, Any]:
    counts: Counter[str] = Counter()
    with zipfile.ZipFile(path) as src:
        names = src.namelist()
        if "course.json" not in names:
            raise ValueError(f"{path}: missing course.json")
        payload = json.loads(src.read("course.json"))
        course = payload.get("course") or {}
        by_code, by_id, paths, dots = node_index(course)
        allowed = list(course.get("tags") or [])
        kept = []
        removed: list[dict[str, Any]] = []
        for q in payload.get("questions") or []:
            if not isinstance(q, dict):
                continue
            qid = q.get("question_id")
            for internal_key in ("__allowed_tags", "__course_name"):
                if internal_key in q:
                    q.pop(internal_key, None)
                    counts["internal_metadata_removed"] += 1
            raw = visible_text(q)
            stem = stem_text(q)
            mcq_stub = (
                q.get("type_key") == "multiple_choice"
                and not q.get("mcq_options")
                and not q.get("parts")
                and (not stem or len(stem) < 220)
            )
            if not raw or PLACEHOLDER_RE.search(stem) or mcq_stub:
                removed.append({"question_id": qid, "reason": "missing_or_placeholder_source"})
                counts["questions_removed"] += 1
                continue
            clean_owner(q, counts)
            if not remove_incomplete_parts(q, counts):
                removed.append({"question_id": qid, "reason": "incomplete_recursive_content"})
                counts["questions_removed"] += 1
                continue
            q["node_codes"] = [c for c in q.get("node_codes") or [] if c in by_code]
            q["__course_name"] = course.get("name", "")
            assign_dotpoints(q, by_code, paths, dots, allowed, counts)
            expand_ancestor_classifications(q, by_code, by_id, paths, counts)
            assign_tags(q, allowed, paths, counts)
            inherit_part_tags(q)
            kept.append(q)
        repair_mcq_boundaries(kept, counts)
        for q in kept:
            trim_exam_header_before_stem(q, counts)
        payload["questions"] = kept
        clean_stimuli(payload, counts)
        report = {"bundle": str(path.relative_to(ROOT)), "counts": dict(counts), "removed": removed}
        if write and (counts or removed):
            data = (json.dumps(payload, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
            fd, tmp_name = tempfile.mkstemp(prefix=path.name + ".", dir=path.parent)
            os.close(fd)
            tmp = Path(tmp_name)
            try:
                with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as dst:
                    dst.comment = src.comment
                    for info in src.infolist():
                        dst.writestr(info, data if info.filename == "course.json" else src.read(info))
                os.replace(tmp, path)
            finally:
                if tmp.exists():
                    tmp.unlink()
        return report


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    ap.add_argument("--report", type=Path, default=ROOT / "docs/template-question-review.json")
    args = ap.parse_args(argv)
    reports = []
    changed = False
    for path in sorted(args.root.glob("*/*.qb")):
        report = repair_bundle(path, write=args.write)
        reports.append(report)
        if report["counts"] or report["removed"]:
            changed = True
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(reports, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    totals: Counter[str] = Counter()
    for report in reports:
        totals.update(report["counts"])
    print(json.dumps({"bundles": len(reports), "changed": changed, "totals": dict(totals)}, indent=2))
    return 1 if args.check and changed else 0


if __name__ == "__main__":
    raise SystemExit(main())
