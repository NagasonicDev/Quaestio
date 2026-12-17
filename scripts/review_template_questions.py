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
from qbx_lib import claim_question_id  # noqa: E402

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
CLASSIFICATION_STOP_WORDS = {
    "about", "after", "also", "answer", "answers", "assess", "both", "calculate",
    "complete", "consider", "describe", "determine", "does", "draw", "effect",
    "explain", "find", "following", "given", "how", "identify", "include", "including",
    "information", "into", "name", "one", "outline", "part", "provide", "provided",
    "question", "reference", "relevant", "response", "same", "show", "shown", "sketch",
    "state", "support", "that", "their", "these", "this", "two", "use", "using", "ways",
    "what", "when", "where", "which", "why", "with", "write", "your",
}


def words(value: str) -> set[str]:
    return {w.lower() for w in WORD_RE.findall(value.replace("_", " ")) if len(w) > 2}


def classification_words(value: str) -> set[str]:
    return words(value) - CLASSIFICATION_STOP_WORDS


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
    path_to_code = {path: code for code, path in paths.items()}
    chains: dict[str, list[str]] = {}
    for code in by_code:
        chain: list[str] = []
        current = by_code.get(code)
        seen: set[str] = set()
        while current and str(current.get("node_id")) not in seen:
            seen.add(str(current.get("node_id")))
            if current.get("code"):
                chain.append(str(current["code"]))
            current = by_id.get(current.get("parent_node_id"))
        chains[code] = chain
    return by_code, by_id, paths, dots, path_to_code, chains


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


def valid_classification_codes(
    q: dict[str, Any],
    by_code: dict[str, dict[str, Any]],
    by_id: dict[str, dict[str, Any]],
    path_to_code: dict[str, str],
) -> list[str]:
    codes: list[str] = []
    for code in q.get("node_codes") or []:
        if str(code) in by_code and str(code) not in codes:
            codes.append(str(code))
    if not codes:
        for node_id in q.get("node_ids") or []:
            node = by_id.get(str(node_id))
            if node and node.get("code") and node["code"] not in codes:
                codes.append(str(node["code"]))
    if not codes:
        for name in q.get("node_names") or []:
            code = path_to_code.get(str(name))
            if code and code not in codes:
                codes.append(code)
    return codes


def select_dotpoints(
    q: dict[str, Any],
    codes: list[str],
    by_code: dict[str, dict[str, Any]],
    paths: dict[str, str],
    dots: list[str],
    chains: dict[str, list[str]],
    inherited_dots: list[str] | None = None,
) -> tuple[list[str], bool, str]:
    """Choose dot points from the record's own context and visible stem.

    Existing dot points are retained when their path vocabulary supports the
    stem.  Topic/module context is used to repair a stale dot point from the
    wrong year or sibling branch.  A no-vocabulary match is deliberately
    marked low-confidence in the audit report instead of being silent.
    """
    own_dots = [code for code in codes if DOTPOINT_RE.search(code)]
    context = [code for code in codes if code in by_code and not DOTPOINT_RE.search(code)]
    if not context and inherited_dots:
        context = list(inherited_dots)
    candidates: list[str] = []
    contextual_dots = [
        dot for dot in dots
        if not context or any(code in chains.get(dot, []) for code in context)
    ]
    for code in own_dots + contextual_dots:
        if code not in candidates:
            candidates.append(code)

    context_rank = {code: index for index, code in enumerate(context)}
    stem_tokens = classification_words(stem_text(q))
    scored: list[tuple[int, int, int, str]] = []
    for dot in candidates:
        chain = chains.get(dot, [])
        text_score = len(stem_tokens & classification_words(paths.get(dot, dot)))
        matching_context = [context_rank[c] for c in chain if c in context_rank]
        context_score = (1000 - min(matching_context)) if matching_context else 0
        existing_score = 1 if dot in own_dots else 0
        scored.append((text_score, context_score, existing_score, dot))

    positive = [row for row in scored if row[0] > 0]
    if positive:
        best_text = max(row[0] for row in positive)
        selected = [row[3] for row in positive if row[0] >= max(1, best_text - 1)]
        selected = list(dict.fromkeys(selected))
        # Studies of Religion has several mutually exclusive topic branches
        # under the same module. Shared words such as "religious tradition"
        # can otherwise make a question look relevant to sibling branches.
        # Keep the strongest branch, but retain all selected dot points within
        # that branch when the stem genuinely supports more than one.
        for module_code in ("PRE-M2", "HSC-M2", "HSC-M1"):
            module = by_code.get(module_code)
            if not module:
                continue
            module_id = module.get("node_id")
            branch_rows: dict[str, list[tuple[int, int, int, str]]] = {}
            for row in scored:
                if row[3] not in selected:
                    continue
                branch = next(
                    (code for code in chains.get(row[3], [])
                     if by_code.get(code, {}).get("parent_node_id") == module_id),
                    None,
                )
                if branch:
                    branch_rows.setdefault(branch, []).append(row)
            if len(branch_rows) > 1:
                winning_branch = max(
                    branch_rows,
                    key=lambda branch: max((row[0], row[1], row[2]) for row in branch_rows[branch]),
                )
                selected = [
                    dot for dot in selected
                    if any(row[3] == dot for row in branch_rows[winning_branch])
                ]
        return selected, False, "stem vocabulary matched syllabus path"

    contextual = [row for row in scored if row[1] > 0]
    if contextual:
        best_context = max(row[1] for row in contextual)
        preferred = [row for row in contextual if row[1] == best_context]
        preferred.sort(key=lambda row: (-row[2], dots.index(row[3]) if row[3] in dots else len(dots)))
        return [preferred[0][3]], True, "no distinctive stem vocabulary; selected the most specific existing syllabus branch"

    if inherited_dots:
        return [inherited_dots[0]], True, "no local syllabus context; inherited the parent dot point"
    if own_dots:
        return [own_dots[0]], True, "no resolvable syllabus context; retained the first existing dot point"
    return [], True, "no dot point candidate"


def classify_recursive(
    q: dict[str, Any],
    by_code: dict[str, dict[str, Any]],
    by_id: dict[str, dict[str, Any]],
    paths: dict[str, str],
    path_to_code: dict[str, str],
    dots: list[str],
    chains: dict[str, list[str]],
    counts: Counter[str],
    low_confidence: list[dict[str, Any]],
    inherited_dots: list[str] | None = None,
) -> None:
    before = (
        list(q.get("node_codes") or []),
        list(q.get("node_ids") or []),
        list(q.get("node_names") or []),
    )
    codes = valid_classification_codes(q, by_code, by_id, path_to_code)
    if q.get("classification_confidence") == "low":
        retained_dots = [code for code in codes if DOTPOINT_RE.search(code)]
        if retained_dots:
            for part in q.get("parts") or []:
                if isinstance(part, dict):
                    classify_recursive(part, by_code, by_id, paths, path_to_code,
                                       dots, chains, counts, low_confidence, retained_dots)
            return
    raw_ids = list(q.get("node_ids") or [])
    raw_names = list(q.get("node_names") or [])
    if len(raw_ids) != len(before[0]) or len(raw_names) != len(before[0]):
        counts["classification_arrays_inconsistent"] += 1
    own_dots = [code for code in codes if DOTPOINT_RE.search(code)]
    if not own_dots and not inherited_dots:
        counts["classification_without_dotpoint"] += 1
    if own_dots:
        closure = {ancestor for dot in own_dots for ancestor in chains.get(dot, [])}
        unrelated = [code for code in codes if code not in closure]
        if unrelated:
            counts["unrelated_classifications_detected"] += 1
        for dot in own_dots:
            chain = chains.get(dot, [])
            for ancestor in chain:
                if ancestor not in codes:
                    counts["missing_ancestor_classifications"] += 1
                    break
    selected, low, reason = select_dotpoints(q, codes, by_code, paths, dots, chains, inherited_dots)
    if not selected and inherited_dots:
        selected = list(inherited_dots)
    expanded: list[str] = []
    for code in selected:
        for ancestor in chains.get(code, []):
            if ancestor not in expanded:
                expanded.append(ancestor)
    if expanded:
        q["node_codes"] = expanded
        q["node_ids"] = [by_code[code]["node_id"] for code in expanded]
        q["node_names"] = [paths[code] for code in expanded]
    after = (q.get("node_codes"), q.get("node_ids"), q.get("node_names"))
    if before != after:
        counts["classification_repairs"] += 1
        counts["classification_repairs_parts" if q.get("parent_question_id") else "classification_repairs_top"] += 1
        if any(DOTPOINT_RE.search(code) for code in before[0]) and set(before[0]) != set(expanded):
            counts["unrelated_classifications_removed"] += len(set(before[0]) - set(expanded))
    if low:
        counts["low_confidence_classifications"] += 1
        q["classification_confidence"] = "low"
        low_confidence.append({
            "question_id": q.get("question_id"),
            "part_label": q.get("part_label"),
            "reason": reason,
        })
    elif before != after and q.get("classification_confidence") not in {"high", "medium"}:
        q["classification_confidence"] = "medium"
    for part in q.get("parts") or []:
        if isinstance(part, dict):
            classify_recursive(part, by_code, by_id, paths, path_to_code, dots, chains, counts, low_confidence, selected)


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


def inferred_source(
    q: dict[str, Any],
    current: dict[str, Any] | None,
    course: dict[str, Any],
    source_id: str | None = None,
) -> dict[str, Any]:
    source = dict(current or {})
    # Infer from the authored id when given: the assigned id is random, so
    # year/question-number patterns in it would be false positives.
    qid = source_id if source_id is not None else str(q.get("question_id") or "")
    name = str(source.get("name") or "").strip()
    year = source.get("year")
    if not year:
        match = re.search(r"(?:^|[^0-9])(20\d{2})(?:[^0-9]|$)", name)
        if not match:
            match = re.search(r"20\d{2}", qid)
        if match:
            year = int(match.group(0))
    if not name:
        name = f"{year} HSC {course.get('name', 'HSC examination')}" if year else str(course.get("name") or "HSC examination")
    original = source.get("original_question_no")
    if not original:
        match = re.search(r"(?:q|hsc)(\d+)$", qid, re.I)
        if match:
            original = match.group(1)
    if name:
        source["name"] = name
    if year:
        source["year"] = year
    if original:
        source["original_question_no"] = str(original)
    source.setdefault("institution", "HSC")
    return source


def repair_question_identity(
    q: dict[str, Any],
    parent: dict[str, Any] | None,
    course: dict[str, Any],
    used_ids: set[str],
    counts: Counter[str],
    top_index: int,
    part_index: int = 0,
    id_map: dict[str, str] | None = None,
) -> None:
    old_id = q.get("question_id")
    raw_id = str(old_id or "").strip()
    # Keep an authored id only when it is already canonical and unused;
    # anything else (missing, personalized, duplicate) gets a fresh one.
    candidate = claim_question_id(raw_id, used_ids)
    if candidate != old_id:
        counts["question_ids_repaired"] += 1
    if raw_id and candidate != raw_id and id_map is not None:
        id_map.setdefault(raw_id, candidate)
    q["question_id"] = candidate

    if parent is not None:
        wanted_parent = parent.get("question_id")
        if q.get("parent_question_id") != wanted_parent:
            counts["parent_links_repaired"] += 1
        q["parent_question_id"] = wanted_parent
        inherited = inferred_source(parent, parent.get("source"), course)
        original_source = q.get("source")
        source = dict(inferred_source(q, original_source, course, source_id=raw_id))
        for key, value in inherited.items():
            if not source.get(key):
                source[key] = value
        if source != original_source:
            counts["source_metadata_repaired"] += 1
        q["source"] = source
    else:
        source = inferred_source(q, q.get("source"), course, source_id=raw_id)
        if source != q.get("source"):
            counts["source_metadata_repaired"] += 1
        q["source"] = source

    for index, part in enumerate(q.get("parts") or [], start=1):
        if isinstance(part, dict):
            repair_question_identity(part, q, course, used_ids, counts, top_index, index,
                                     id_map=id_map)


def repair_bundle(path: Path, write: bool) -> dict[str, Any]:
    counts: Counter[str] = Counter()
    with zipfile.ZipFile(path) as src:
        names = src.namelist()
        if "course.json" not in names:
            raise ValueError(f"{path}: missing course.json")
        payload = json.loads(src.read("course.json"))
        course = payload.get("course") or {}
        by_code, by_id, paths, dots, path_to_code, chains = node_index(course)
        allowed = list(course.get("tags") or [])
        kept = []
        removed: list[dict[str, Any]] = []
        low_confidence: list[dict[str, Any]] = []
        before_questions = [q for q in payload.get("questions") or [] if isinstance(q, dict)]

        def count_recursive(items: list[dict[str, Any]]) -> int:
            total = 0
            for item in items:
                total += 1
                total += count_recursive([p for p in item.get("parts") or [] if isinstance(p, dict)])
            return total

        before_recursive = count_recursive(before_questions)
        used_ids: set[str] = set()
        id_map: dict[str, str] = {}
        for top_index, q in enumerate(payload.get("questions") or [], start=1):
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
            repair_question_identity(q, None, course, used_ids, counts, top_index,
                                     id_map=id_map)
            classify_recursive(q, by_code, by_id, paths, path_to_code, dots, chains, counts, low_confidence)
            assign_tags(q, allowed, paths, counts)
            inherit_part_tags(q)
            kept.append(q)
        repair_mcq_boundaries(kept, counts)
        for q in kept:
            trim_exam_header_before_stem(q, counts)
        payload["questions"] = kept
        for link in payload.get("question_stimuli") or []:
            if isinstance(link, dict):
                authored = str(link.get("question_id") or "").strip()
                if authored in id_map:
                    link["question_id"] = id_map[authored]
                    counts["stimulus_links_remapped"] += 1
        clean_stimuli(payload, counts)
        after_recursive = count_recursive(kept)
        report = {
            "bundle": str(path.relative_to(ROOT)),
            "before": {"top_level_questions": len(before_questions), "recursive_records": before_recursive},
            "after": {"top_level_questions": len(kept), "recursive_records": after_recursive},
            "affected_top_level_questions": counts.get("classification_repairs_top", 0),
            "affected_recursive_parts": counts.get("classification_repairs_parts", 0),
            "missing_or_invalid_classification_patterns": {
                key: value for key, value in counts.items()
                if key in {
                    "classification_without_dotpoint",
                    "missing_ancestor_classifications",
                    "unrelated_classifications_detected",
                    "classification_arrays_inconsistent",
                    "unknown_classification_nodes",
                }
            },
            "schema_mismatches": [],
            "low_confidence_classifications": low_confidence,
            "counts": dict(counts),
            "removed": removed,
        }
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
