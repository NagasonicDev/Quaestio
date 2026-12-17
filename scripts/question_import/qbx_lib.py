"""Shared helpers for building course question-bank import bundles.

Everything in here is deliberately dependency-light (stdlib + PyMuPDF/PIL where
needed) so it can be dropped into a scratch directory and run.

The single most important thing this module encodes is the *real* on-disk
format, which the prose in SKILL.md only describes loosely:

    block       = {"block_type": <type>, "content": {...}}
    mcq option  = {"content": [<blocks>], "is_correct": bool}   # A/B/C/D implicit
    answer      = [<blocks>]   # for MCQ, one text block holding the letter
    part        = {"part_label", "marks", "body", "marking_criteria",
                   "hint", "answer", "solution", "assets", "parts"}

Authors should use the block constructors below rather than hand-writing dicts;
they are what keeps 2000+ questions structurally consistent.
"""

from __future__ import annotations

import json
import os
import re
import secrets
import sys
import unicodedata
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

from quality_rules import (MAX_BODY_CHARS, body_char_count, has_answer_area,
                           text_problems)

# --------------------------------------------------------------------------
# Course schema
# --------------------------------------------------------------------------

SKILL_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SCHEMA = SKILL_DIR / "import-schema.json"

TEXT_BLOCKS = {"text", "heading", "equation", "list", "code", "answer_area",
               "table", "image", "diagram", "graph", "function", "page_break"}

# Question ids are never authored: the builder assigns a random 6-character
# id (A-Z0-9, at least one letter and one digit). Mirrors
# frontend/src/lib/id.ts (newQuestionId / claimQuestionId / isValidQuestionId).
_QUESTION_ID_RE = re.compile(r"^[A-Z0-9]{6}$")
_QID_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
_QID_DIGITS = "0123456789"
_QID_CHARS = _QID_LETTERS + _QID_DIGITS
_qid_rng = secrets.SystemRandom()


def is_valid_question_id(value) -> bool:
    return (isinstance(value, str) and bool(_QUESTION_ID_RE.match(value))
            and any(c.isalpha() for c in value)
            and any(c.isdigit() for c in value))


def new_question_id(used=None) -> str:
    while True:
        chars = ([_qid_rng.choice(_QID_LETTERS), _qid_rng.choice(_QID_DIGITS)]
                 + [_qid_rng.choice(_QID_CHARS) for _ in range(4)])
        _qid_rng.shuffle(chars)
        qid = "".join(chars)
        if used is None or qid not in used:
            return qid


def claim_question_id(preferred, used: set) -> str:
    """Keep `preferred` only when already canonical and unused, else assign."""
    candidate = str(preferred or "").strip()
    qid = (candidate if is_valid_question_id(candidate) and candidate not in used
           else new_question_id(used))
    used.add(qid)
    return qid

_LEGACY_STEM_FIGURE_TYPES = {"triangle", "vector", "free_body",
                             "coordinate_grid", "circuit", "wave", "custom"}
_stem_figure_types_cache = None


def stem_figure_types() -> set:
    """Allowed STEM figure types, from generated stem_figure_types.json.

    Falls back to the legacy 7 types if the file is missing or unreadable.
    """
    global _stem_figure_types_cache
    if _stem_figure_types_cache is not None:
        return set(_stem_figure_types_cache)
    types = set(_LEGACY_STEM_FIGURE_TYPES)
    try:
        p = Path(__file__).resolve().parent / "stem_figure_types.json"
        with open(p, encoding="utf-8") as fh:
            entries = json.load(fh).get("types") or []
        loaded = {e["type"] for e in entries
                  if isinstance(e, dict) and isinstance(e.get("type"), str)}
        if loaded:
            types |= loaded
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    _stem_figure_types_cache = types
    return set(types)


class SpecError(Exception):
    """A structural problem that must be fixed before the bundle is delivered."""


def enable_utf8_stdout() -> None:
    """Node names and exam text contain U+2212, U+00B2 etc.

    Without this, every script dies on the Windows cp1252 console the moment
    it prints a node name. Call it first thing in main().
    """
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass


def load_schema(path=None) -> dict:
    p = Path(path) if path else DEFAULT_SCHEMA
    if not p.exists():
        raise SpecError(f"schema not found: {p}")
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)


class NodeIndex:
    """Bidirectional lookups over the course's node table.

    The recurring bug this exists to prevent: a question carrying a
    ``node_code`` whose paired ``node_id`` names a *different* node. Node ids
    can be regenerated, so use a stable code or full path when configured.
    When neither exists, retain the valid node id and report that limitation.
    """

    def __init__(self, schema: dict):
        self.sep = schema.get("node_path_separator") or " / "
        self.code_to_id: dict[str, str] = {}
        self.id_to_code: dict[str, str] = {}
        self.id_to_name: dict[str, str] = {}
        self.code_to_name: dict[str, str] = {}
        self.code_to_path: dict[str, str] = {}
        self.id_to_path: dict[str, str] = {}
        self.path_to_id: dict[str, str] = {}
        self.all_names: list[str] = []
        stack: list[str] = []
        rows = schema.get("valid_node_ids", [])
        for row in rows:
            nid, code = row["node_id"], row.get("code")
            # Rows are pre-order DFS with a level_index, so a node's full path is
            # `level_index` ancestors back. An explicit `path` wins when present;
            # otherwise rebuild it here. Rebuilding is the default because a
            # stored path can disagree with the separator the app actually uses,
            # and a mismatched path is silently unresolvable (it falls back to a
            # bare-name match, which is a hard error for a duplicated leaf name).
            level = row.get("level_index")
            if row.get("path"):
                full = row["path"]
            elif isinstance(level, int):
                ancestors = stack[:level]
                stack[:] = ancestors + [row["name"]]
                full = self.sep.join(stack)
            else:
                stack[:] = [row["name"]]
                full = row["name"]
            self.id_to_name[nid] = row["name"]
            self.id_to_path[nid] = full
            self.path_to_id[full] = nid
            if code:
                self.code_to_id[code] = nid
                self.id_to_code[nid] = code
                self.code_to_name[code] = row["name"]
                self.code_to_path[code] = full
            if row["name"] not in self.all_names:
                self.all_names.append(row["name"])
        # Integrity: a duplicated code would silently shadow a node.
        coded = sum(1 for r in rows if r.get("code"))
        if len(self.code_to_id) != coded:
            raise SpecError(f"schema has duplicate node codes "
                             f"({coded} coded nodes, {len(self.code_to_id)} "
                             f"distinct codes)")

    def __len__(self):
        return len(self.code_to_id)

    def id_for(self, code: str) -> str:
        try:
            return self.code_to_id[code]
        except KeyError:
            raise SpecError(
                f"unknown node code {code!r}. Use one of: "
                f"{sorted(self.code_to_id)[:8]} ... ({len(self.code_to_id)} total)"
            ) from None

    def code_for(self, node_id: str) -> str:
        try:
            return self.id_to_code[node_id]
        except KeyError:
            raise SpecError(f"unknown node_id {node_id!r}") from None

    def has_code(self, node_id: str) -> bool:
        return node_id in self.id_to_code

    def search(self, needle: str, limit: int = 25) -> list[tuple[str, str]]:
        """Fuzzy-ish search over node names/paths -- your first move when unsure."""
        n = needle.lower()
        exact, starts, contains = [], [], []
        for code, name in self.code_to_name.items():
            low = name.lower()
            if low == n:
                exact.append((code, name))
            elif low.startswith(n):
                starts.append((code, name))
            elif n in low:
                contains.append((code, name))
        return (exact + starts + contains)[:limit]

    def module_of(self, code: str) -> str:
        """'M5-T2-12' -> 'M5' (or 'M5-T2' when the tree has no deeper code)."""
        return "-".join(code.split("-")[:2]) if code.count("-") >= 2 else code

    def write_nodelist(self, out_path) -> None:
        """`code | node_id | path` -- the same shape used by past conversions."""
        lines = [f"{c} | {i} | {self.code_to_path.get(c, '')}"
                 for c, i in sorted(self.code_to_id.items())]
        Path(out_path).write_text("\n".join(lines) + "\n", encoding="utf-8")


# --------------------------------------------------------------------------
# Block constructors -- the only sanctioned way to build content
# --------------------------------------------------------------------------

def text(s: str) -> dict:
    return {"block_type": "text", "content": {"text": s}}


def heading(s: str, level: int = 2) -> dict:
    return {"block_type": "heading", "content": {"text": s, "level": level}}


def equation(latex: str, display: bool = True) -> dict:
    return {"block_type": "equation", "content": {"latex": latex, "display": display}}


def function_graph(expression: str, x_min: float, x_max: float,
                   y_min: float, y_max: float, x_label: str = "x",
                   y_label: str = "y", caption: str | None = None) -> dict:
    """A rendered single-variable function graph; expression is the RHS only."""
    content = {"expression": expression, "x_min": x_min, "x_max": x_max,
               "y_min": y_min, "y_max": y_max, "x_label": x_label,
               "y_label": y_label}
    if caption:
        content["caption"] = caption
    return {"block_type": "function", "content": content}


def table(columns, rows, caption: str | None = None) -> dict:
    c = {"columns": [str(x) for x in columns], "rows": [[("" if v is None else str(v)) for v in r] for r in rows]}
    if caption:
        c["caption"] = caption
    return {"block_type": "table", "content": c}


def ulist(items, caption: str | None = None) -> dict:
    c = {"ordered": False, "items": [str(i) for i in items]}
    if caption:
        c["caption"] = caption
    return {"block_type": "list", "content": c}


def olist(items, caption: str | None = None) -> dict:
    c = {"ordered": True, "items": [str(i) for i in items]}
    if caption:
        c["caption"] = caption
    return {"block_type": "list", "content": c}


def code(language: str, src: str) -> dict:
    return {"block_type": "code", "content": {"language": language, "code": src}}


def answer_area(lines: int) -> dict:
    return {"block_type": "answer_area", "content": {"lines": int(lines)}}


def answer_lines(marks: float) -> int:
    """Two ruled lines per mark, at least one -- the app's answer-space rule."""
    return max(1, -(-int(round(marks * 2)) // 2) * 2 if marks else 2)


def image(asset_id: str, alt_text: str, block_type: str = "image",
          caption: str | None = None) -> dict:
    c = {"asset_path": asset_id, "alt_text": alt_text}
    if caption:
        c["caption"] = caption
    return {"block_type": block_type, "content": c}


def stem_figure(figure_type: str, settings: dict | None = None,
                alt_text: str | None = None, caption: str | None = None) -> dict:
    """Build a transparent, serialisable STEM vector figure.

    ``settings`` is intentionally passed through as compact JSON. The app's
    renderer normalises bounds and renders it as standalone SVG; no asset entry
    is needed. Use this for reconstructible geometry, not for a source figure
    whose visual data cannot be represented faithfully by the supported presets.
    """
    if not isinstance(figure_type, str) or not figure_type.strip():
        raise SpecError("stem_figure needs a non-empty figure_type")
    content = {"figure_type": figure_type, "settings": dict(settings or {})}
    if alt_text:
        content["alt_text"] = str(alt_text)
    if caption:
        content["caption"] = str(caption)
    return {"block_type": "diagram", "content": content}


def page_break() -> dict:
    return {"block_type": "page_break", "content": {}}


def criteria(items) -> list:
    """marking_criteria as a single `list` block, one item per mark.

    Every item must already carry its allocation (see SKILL.md); build_qbx
    checks that and audit_qbx enforces it.
    """
    return [ulist(items)]


def mcq_option(blocks, correct: bool = False, label: str | None = None,
               alt_text: str | None = None) -> dict:
    o = {"content": list(blocks), "is_correct": bool(correct)}
    if label:
        o["label"] = label
    if alt_text:
        o["alt_text"] = alt_text
    return o


def answer_letter(letter: str) -> list:
    return [text(letter)]


# --------------------------------------------------------------------------
# Answer-area handling
# --------------------------------------------------------------------------

def ensure_answer_areas(q: dict) -> None:
    """Append answer_area blocks to every leaf part / partless written question.

    Idempotent. Skips MCQ, parents that own parts, and parts that already end
    with an answer_area (the paper may print a specific answer space).
    """
    if q.get("type_key") == "multiple_choice":
        return
    parts = q.get("parts") or []
    if parts:
        for p in parts:
            ensure_answer_areas(p)
        return
    body = q.setdefault("body", [])
    if any(b.get("block_type") == "answer_area" for b in body):
        return
    if not body:
        return
    body.append(answer_area(answer_lines(q.get("marks", 1))))


# --------------------------------------------------------------------------
# Validation
# --------------------------------------------------------------------------

# Accepts every allocation spelling that shows up in real mark schemes:
#   "1 mark: ...", "1-2 marks: ...", "1–2 marks: ...", "... (2 marks)",
#   "6 marks for ...", "1.5 marks: ...", "marks: 4"
# A bare "1 mark" is only an allocation when the word "mark" is not the head
# of a noun ("the mark scheme", "marks awarded"), hence the word boundary on
# the following token.
_NUM = r"\d+(?:\.\d+)?"
_BAND = rf"{_NUM}(?:\s*[-–—]\s*{_NUM})?"
_NOT_MARK_NOUN = r"(?!ed\b|ing\b|scheme)"
_ALLOC_RE = re.compile(
    rf"\(\s*({_BAND})\s*marks?\s*\)"      # ... (2 marks)
    rf"|^({_BAND})\s*marks?\b"            # 1-2 marks: ...
    rf"|\b({_BAND})\s*marks?\s*for\b"     # 1 mark for ...
    rf"|\b({_BAND})\s*marks?{_NOT_MARK_NOUN}\b"   # bare "1 mark"
    rf"|\bmarks?\s*:?\s*({_BAND})\b",     # marks: 2
    re.I)

MIME = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
        ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml"}


@dataclass
class Report:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def err(self, msg: str) -> None:
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)


def _allocations(item: str) -> list[float]:
    out = []
    for m in _ALLOC_RE.finditer(item):
        for raw in m.groups():
            if not raw:
                continue
            for piece in re.split(r"[-–—]", raw):
                try:
                    out.append(float(piece))
                except ValueError:
                    pass
            break
    return out


def collect_blocks(obj: dict):
    """Yield (owner, blocks) for an object and every nested part, recursively."""
    yield obj
    for p in obj.get("parts") or []:
        yield from collect_blocks(p)


def validate_question(q: dict, *, nodes: NodeIndex, schema: dict,
                      course_id: str, rep: Report, qid: str) -> None:
    """Append every structural problem found in `q` to `rep`. Never raises."""
    where = qid or q.get("question_id") or "<no id>"

    # -- scalar fields ----------------------------------------------------
    if q.get("type_key") not in schema["valid_type_keys"]:
        rep.err(f"{where}: type_key {q.get('type_key')!r} not in "
                f"{schema['valid_type_keys']}")
    d = q.get("difficulty")
    valid_difficulties = {row["level"] for row in schema.get("valid_difficulty_levels", [])}
    if d not in valid_difficulties:
        rep.err(f"{where}: difficulty {d!r} is not in the course levels {sorted(valid_difficulties)}")
    m = q.get("marks")
    if not isinstance(m, (int, float)) or m <= 0:
        rep.err(f"{where}: marks {m!r} must be a positive number")
    for t in q.get("tags") or []:
        if t not in schema["valid_tags"]:
            rep.err(f"{where}: tag {t!r} not in VALID TAGS")
    if q.get("classification_confidence") not in ("high", "medium", "low"):
        rep.warn(f"{where}: classification_confidence "
                 f"{q.get('classification_confidence')!r} -- use high/medium/low")
    if q.get("course_id") != course_id:
        rep.err(f"{where}: course_id {q.get('course_id')!r} != {course_id!r}")

    src = q.get("source") or {}
    if src.get("name") is not None and not str(src.get("name")).strip():
        rep.err(f"{where}: source.name must be non-empty when provided")
    inst = src.get("institution")
    low = str(inst or "").lower()
    if low and any(bad in low for bad in (
            "trial", "exam", "year", "paper", "board",
            "prelim", "final")):
        rep.warn(f"{where}: source.institution {inst!r} looks like an exam type "
                 f"rather than a school name -- keep only the institution's own "
                 f"name here and put the rest in source.name")

    if max(len(q.get("node_codes") or []), len(q.get("node_names") or []),
           len(q.get("node_ids") or [])) > 1 and not schema.get(
            "allow_multi_classification", True):
        rep.err(f"{where}: multiple nodes not allowed by the course schema")

    for obj in collect_blocks(q):
        label = obj.get("part_label")
        w = where + (f"/{label}" if label else "")
        parts = obj.get("parts") or []

        # -- node pairing -------------------------------------------------
        # Only the top-level question is required to classify. Parts inherit
        # the parent's nodes, but if a part DOES declare its own, the id and
        # the code must describe the same node -- a mismatch here is the
        # defect a top-level-only check can never see.
        codes = list(obj.get("node_codes") or [])
        ids = list(obj.get("node_ids") or [])
        for i, nm in enumerate(obj.get("node_names") or []):
            if nm in nodes.path_to_id:
                continue
            # A node_names entry the importer cannot resolve as a path is the
            # separator bug: it falls back to a bare-name match, which silently
            # picks the wrong node when the leaf name is duplicated elsewhere in
            # the course. Catch it here instead of shipping it.
            if nm in nodes.all_names:
                rep.warn(f"{w}: node_names[{i}]={str(nm)[:70]!r} resolves only as a "
                         f"bare name -- use the full path (join the names with "
                         f"{nodes.sep!r}) so it cannot collide with a same-named "
                         f"node elsewhere in the course")
            else:
                hint = (f" It looks like a full path: join the names with "
                        f"{nodes.sep!r}."
                        if ("/" in str(nm) or ">" in str(nm)) else "")
                rep.err(f"{w}: node_names[{i}]={str(nm)[:70]!r} is neither a node "
                        f"path nor a known node name.{hint}")
        if not codes and not ids:
            if obj is q:
                rep.err(f"{w}: no node_codes / node_ids")
        else:
            for i, c in enumerate(codes):
                try:
                    want = nodes.id_for(c)
                except SpecError as e:
                    rep.err(f"{w}: {e}")
                    continue
                if i < len(ids) and ids[i] != want:
                    rep.err(f"{w}: node_codes[{i}]={c} pairs with "
                            f"node_ids[{i}]={ids[i]}, but {c} is {want} "
                            f"({nodes.code_to_name.get(c, '?')}) -- the two "
                            f"lists must describe the same nodes in the same order")
            if ids and not codes:
                for i in ids:
                    if not nodes.has_code(i):
                        continue
                    try:
                        rep.warn(f"{w}: node_codes missing for node_id {i!r} "
                                 f"({nodes.code_for(i)})")
                    except SpecError as e:
                        rep.err(f"{w}: {e}")

        # -- body / blocks / assets ---------------------------------------
        owner_assets: dict[str, dict] = {
            a["asset_id"]: a for a in obj.get("assets") or []}

        body = obj.get("body")
        if not isinstance(body, list):
            rep.err(f"{w}: body must be a list of blocks, got {type(body).__name__}")
            body = []
        all_blocks = list(body)
        for o in obj.get("mcq_options") or []:
            all_blocks += o.get("content") or []
        for f in ("hint", "answer", "solution", "marking_criteria"):
            all_blocks += obj.get(f) or []
        if not body:
            if parts:
                rep.warn(f"{w}: empty body -- a parent question or container part "
                         f"must carry the shared stem / section title / lead-in, "
                         f"even if the paper prints none")
            else:
                rep.err(f"{w}: empty body on a leaf object -- it will render blank")

        for b in all_blocks:
            bt = b.get("block_type")
            if bt not in TEXT_BLOCKS:
                rep.err(f"{w}: unknown block_type {bt!r}")
                continue
            c = b.get("content") or {}
            if bt in ("text", "heading"):
                text = str(c.get("text", ""))
                if not text.strip():
                    rep.err(f"{w}: empty {bt} block")
                else:
                    for problem in text_problems(text):
                        rep.err(f"{w}: {problem} -- copy the question text only, "
                                f"not the printed page")
            elif bt == "equation":
                if not str(c.get("latex", "")).strip():
                    rep.err(f"{w}: empty equation block")
            elif bt == "list":
                if not c.get("items"):
                    rep.err(f"{w}: list block with no items")
                for it in c.get("items") or []:
                    if not str(it).strip():
                        rep.err(f"{w}: empty list item")
            elif bt == "code":
                if not str(c.get("code", "")).strip():
                    rep.err(f"{w}: empty code block")
            elif bt == "function":
                expression = str(c.get("expression", "")).strip()
                bounds = [c.get(k) for k in ("x_min", "x_max", "y_min", "y_max")]
                try:
                    x_min, x_max, y_min, y_max = [float(v) for v in bounds]
                    valid_bounds = (x_min < x_max and y_min < y_max and
                                    x_max - x_min <= 1e6 and y_max - y_min <= 1e6)
                except (TypeError, ValueError):
                    valid_bounds = False
                if not expression or len(expression) > 160:
                    rep.err(f"{w}: function block needs an expression of 1–160 characters")
                if not valid_bounds:
                    rep.err(f"{w}: function block needs finite ordered x/y bounds with each range at most 1e6")
            elif bt == "table":
                cols, rows = table_shape(c)
                if not cols:
                    rep.err(f"{w}: table block is not renderable -- it needs a "
                            f"list header under 'columns' (or 'headers') and a "
                            f"list of equal-length lists under 'rows'; "
                            f"populate it from the paper or replace it with a "
                            f"list block")
                else:
                    for r in rows:
                        if len(r) != len(cols):
                            rep.err(f"{w}: table row has {len(r)} cells, "
                                    f"header has {len(cols)}")
            elif bt in ("image", "diagram", "graph"):
                if bt == "diagram" and c.get("figure_type"):
                    allowed = stem_figure_types()
                    if c.get("figure_type") not in allowed:
                        rep.err(f"{w}: unknown STEM figure type {c.get('figure_type')!r}")
                    if not isinstance(c.get("settings", {}), dict):
                        rep.err(f"{w}: STEM diagram settings must be an object")
                    if not c.get("alt_text"):
                        rep.warn(f"{w}: vector diagram has no alt_text; add a concise description")
                else:
                    ap = c.get("asset_path")
                    if not ap:
                        rep.err(f"{w}: image block with no content.asset_path")
                    elif not c.get("alt_text"):
                        rep.err(f"{w}: image {ap} has no alt_text")
                    if ap and ap not in owner_assets:
                        rep.err(f"{w}: image {ap!r} is not declared in this "
                                f"object's assets array")

        if body_char_count(body) > MAX_BODY_CHARS:
            rep.err(f"{w}: body has {body_char_count(body)} characters of text "
                    f"(max {MAX_BODY_CHARS}) -- move the shared/long source text "
                    f"into a stimulus instead of copying the page")

        if (not parts and obj.get("type_key") != "multiple_choice"
                and body and not has_answer_area(body)):
            rep.err(f"{w}: written-response leaf has no answer_area -- add "
                    f"answer_area(answer_lines(marks)) as the last body block")

        for a in obj.get("assets") or []:
            used = any((bl.get("content") or {}).get("asset_path") == a["asset_id"]
                       for bl in all_blocks)
            if not used:
                rep.warn(f"{w}: asset {a['asset_id']!r} is declared but never "
                         f"referenced by an image block")

        # -- marks --------------------------------------------------------
        if parts:
            total = sum(p.get("marks", 0) or 0 for p in parts)
            if abs(total - (obj.get("marks") or 0)) > 1e-6:
                rep.err(f"{w}: marks {obj.get('marks')} != sum of immediate "
                        f"parts {total} (nested parts must sum at EVERY level)")
            labels = [p.get("part_label") for p in parts]
            if len(labels) != len(set(labels)):
                rep.err(f"{w}: duplicate part_label among {labels}")
            for lab in labels:
                if not isinstance(lab, str) or not re.fullmatch(
                        r"\(?[A-Za-z0-9]+\)?", lab):
                    rep.err(f"{w}: part_label {lab!r} must be one label component; "
                            f"put deeper printed labels in that part's own parts array")

        # -- marking criteria ---------------------------------------------
        crit = obj.get("marking_criteria")
        if not crit:
            rep.err(f"{w}: no marking_criteria (required at every level)")
        else:
            items = _criteria_items(crit)
            if not items:
                rep.err(f"{w}: marking_criteria contains no list/text items")
            for it in items:
                if not _allocations(it):
                    rep.err(f"{w}: marking criterion with no mark allocation: "
                            f"{it[:70]!r} -- prefix it '1 mark: ...'")

        # -- partless extended response needs an answer --------------------
        if not parts and obj.get("type_key") == "extended_response":
            if not (obj.get("answer") or obj.get("solution")):
                rep.err(f"{w}: partless extended_response has neither answer "
                        f"nor solution -- solve it from the paper or take it "
                        f"from the mark scheme")

    # -- MCQ ---------------------------------------------------------------
    if q.get("type_key") == "multiple_choice":
        opts = q.get("mcq_options") or []
        if len(opts) < 2:
            rep.err(f"{where}: multiple_choice needs at least 2 options")
        correct = [i for i, o in enumerate(opts) if o.get("is_correct")]
        if len(correct) != 1:
            rep.err(f"{where}: {len(correct)} options marked is_correct, need exactly 1")
        else:
            letter = chr(ord("A") + correct[0])
            got = "".join(str(x) for x in _flatten_text(q.get("answer") or [])).strip()
            if got.upper() != letter:
                rep.err(f"{where}: answer says {got!r} but the correct option is "
                        f"{letter}")
        for i, o in enumerate(opts):
            if not o.get("content"):
                rep.err(f"{where}: option {chr(ord('A') + i)} has no content")
            for bl in o.get("content") or []:
                if bl.get("block_type") in ("image", "diagram", "graph"):
                    ap = (bl.get("content") or {}).get("asset_path")
                    if ap not in owner_assets:
                        rep.err(f"{where}: option {chr(ord('A') + i)} image "
                                f"{ap!r} not declared in assets")
        if q.get("parts"):
            rep.err(f"{where}: multiple_choice must not have parts")


def _flatten_text(blocks) -> list[str]:
    out = []
    for b in blocks or []:
        c = b.get("content") or {}
        if b.get("block_type") in ("text", "heading"):
            out.append(str(c.get("text", "")))
    return out


def table_shape(content: dict) -> tuple[list, list]:
    """Return (header, rows) for a table block.

    The corpus contains two spellings: `columns` (what the app's own exports
    emit) and `headers` (used by some conversions). Both are accepted; what
    matters is that the header is a list of strings and every row is a list
    of the same length. Returns ([], []) when the block is unusable.
    """
    head = content.get("columns")
    if head is None:
        head = content.get("headers")
    rows = content.get("rows")
    if not isinstance(head, list) or not head:
        return [], []
    if not isinstance(rows, list) or not rows:
        return [], []
    if not all(isinstance(r, list) for r in rows):
        return [], []      # transposed / scalar rows: not renderable
    return [str(h) for h in head], rows


def _criteria_items(crit) -> list[str]:
    items = []
    for b in crit or []:
        c = b.get("content") or {}
        if b.get("block_type") == "list":
            items += [str(i) for i in c.get("items") or []]
        elif b.get("block_type") in ("text", "heading"):
            if str(c.get("text", "")).strip():
                items.append(str(c["text"]))
    return items


# --------------------------------------------------------------------------
# Normalisation + bundle writing
# --------------------------------------------------------------------------

def sync_nodes(q: dict, nodes: NodeIndex, rep: Report | None = None,
               where: str = "") -> None:
    """Reconcile node_ids and node_codes.

    When they disagree about the same position, DO NOT pick a winner
    silently. The historical record shows both fields going wrong: sometimes
    a stale node_id was paired with the right code, sometimes the code was
    mistyped while the id was right. Deciding which one the author meant
    requires reading the question, so this reports the conflict and leaves
    the code in place (codes are the durable, human-readable half) for a human
    or a follow-up pass to confirm.
    """
    codes = list(q.get("node_codes") or [])
    ids = list(q.get("node_ids") or [])
    names = list(q.get("node_names") or [])
    if codes and ids:
        if len(codes) != len(ids):
            if rep:
                rep.warn(f"{where}: {len(codes)} node_codes but {len(ids)} "
                         f"node_ids -- the lists must describe the same nodes "
                         f"in the same order; rebuilt node_ids from the codes")
        for i, (c, nid) in enumerate(zip(codes, ids)):
            try:
                want = nodes.id_for(c)
            except SpecError:
                continue
            if nid != want:
                msg = (f"{where}: node_codes[{i}]={c} does not match "
                       f"node_ids[{i}]={nid} (that code is {want}, "
                       f"'{nodes.code_to_name.get(c, '?')}') -- kept the code; "
                       f"confirm the question belongs to it")
                if rep:
                    rep.warn(msg)
    if codes:
        q["node_ids"] = [nodes.id_for(c) for c in codes]
        q["node_names"] = [nodes.id_to_path[nid] for nid in q["node_ids"]]
        # Codes win, but a node_names entry that does not match the code it sits
        # beside is a signal something is misread -- usually a path joined with
        # the wrong separator. Say so instead of silently overwriting it.
        for i, (nm, nid) in enumerate(zip(names, q["node_ids"])):
            if nm and nm != nodes.id_to_path[nid]:
                msg = (f"{where}: node_names[{i}]={str(nm)[:60]!r} is not the full "
                       f"path of {codes[i]!r} ({nodes.id_to_path[nid]!r}) -- "
                       f"paths join every ancestor name with {nodes.sep!r}")
                if rep:
                    (rep.warn if nm in nodes.all_names else rep.err)(msg)
        return
    if names:
        missing = [n for n in names if n not in nodes.path_to_id]
        if missing:
            raise SpecError(
                f"{where}: node_names entry {missing[0]!r} is not a node path. "
                f"Paths join every ancestor name with {nodes.sep!r} -- run "
                f"index_nodes.py --search to get the exact path. (A bare leaf "
                f"name is not enough when the course repeats it.)"
            )
        q["node_ids"] = [nodes.path_to_id[name] for name in names]
        if all(nodes.has_code(i) for i in q["node_ids"]):
            q["node_codes"] = [nodes.code_for(i) for i in q["node_ids"]]
        else:
            q.pop("node_codes", None)
        q["node_names"] = [nodes.id_to_path[i] for i in q["node_ids"]]
        return
    if ids:
        for node_id in ids:
            if node_id not in nodes.id_to_path:
                raise SpecError(f"unknown node_id {node_id!r}")
        q["node_names"] = [nodes.id_to_path[i] for i in ids]
        if all(nodes.has_code(i) for i in ids):
            q["node_codes"] = [nodes.code_for(i) for i in ids]
        else:
            q.pop("node_codes", None)


def png_size(path: Path) -> tuple[int | None, int | None]:
    try:
        from PIL import Image
    except ImportError:
        return (None, None)
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        return (None, None)


def stamp_assets(q: dict, assets_dir: Path, rep: Report, where: str) -> None:
    """Collect assets recursively and fill in the derived fields.

    * Recursion matters: a figure that belongs to part (b) must be written to
      the ZIP *and* declared in part (b)'s own `assets` array.
    * `file_path` is the bare asset_id, `content.asset_path` is the same, and
      the file lives at `<assets_dir>/<asset_id>.<ext>` and
      `assets/<asset_id>.<ext>` in the ZIP.
    """
    # Each object owns the assets referenced by ITS OWN body, options, answer,
    # solution and marking_criteria. Mark-scheme sample answers legitimately
    # contain figures (a model graph, an annotated diagram) -- scanning only
    # `body` silently drops those files from the ZIP.
    #
    # Do NOT scan descendant parts: a part's assets belong to the part. Letting
    # a parent claim them too duplicates the ZIP entry.
    for obj in collect_blocks(q):
        blocks = list(obj.get("body") or [])
        for o in obj.get("mcq_options") or []:
            blocks += o.get("content") or []
        for f in ("hint", "answer", "solution", "marking_criteria"):
            blocks += obj.get(f) or []
        want = []
        for b in blocks:
            if b.get("block_type") in ("image", "diagram", "graph"):
                ap = (b.get("content") or {}).get("asset_path")
                if ap and ap not in want:
                    want.append(ap)
        declared = {a["asset_id"]: a for a in obj.get("assets") or []}
        out = []
        for aid in want:
            src = None
            for ext in MIME:
                cand = assets_dir / f"{aid}{ext}"
                if cand.exists():
                    src = cand
                    break
            if src is None:
                rep.err(f"{where}: asset {aid!r} referenced by an image block is "
                        f"not on disk in {assets_dir}")
                continue
            a = dict(declared.get(aid) or {})
            a["asset_id"] = aid
            a["file_path"] = aid
            a["mime_type"] = MIME[src.suffix.lower()]
            w, h = png_size(src) if src.suffix.lower() == ".png" else (None, None)
            if w:
                a["width"], a["height"] = w, h
            a.setdefault("caption", None)
            a.setdefault("alt_text", "")
            if src.suffix.lower() == ".svg":
                a.pop("width", None)
                a.pop("height", None)
            out.append(a)
            declared[aid] = a
        obj["assets"] = out


def normalise(q: dict, *, nodes: NodeIndex, schema: dict, course_id: str,
              course_name: str, id_prefix: str | None, assets_dir: Path,
              rep: Report, index: int, seen_ids: set[str],
              parent_id: str | None = None,
              parent_source: dict | None = None,
              id_map: dict | None = None) -> dict:
    q = dict(q)
    raw_id = str(q.get("question_id") or "").strip()
    # Authored ids are local labels only (e.g. for stimulus links): anything
    # that is not already a canonical, unused id is replaced. `id_prefix` is
    # accepted for caller compatibility and ignored.
    qid = claim_question_id(raw_id, seen_ids)
    if raw_id and qid != raw_id and id_map is not None:
        id_map.setdefault(raw_id, qid)
    q["question_id"] = qid
    q["course_id"] = course_id
    q["course_name"] = q.get("course_name") or course_name
    q["parent_question_id"] = parent_id
    q.setdefault("part_label", None)
    q.setdefault("notes", None)
    q.setdefault("review_status", "imported")
    levels = schema.get("valid_difficulty_levels", [])
    default_difficulty = levels[0]["level"] if levels else 1
    q.setdefault("difficulty", default_difficulty)
    q.setdefault("tags", [])
    q.setdefault("hint", [])
    q.setdefault("answer", [])
    q.setdefault("solution", [])
    q.setdefault("marking_criteria", [])
    q.setdefault("assets", [])
    q.setdefault("mcq_options", [])
    q.setdefault("parts", [])
    source = dict(parent_source or {})
    source.update(q.get("source") or {})
    q["source"] = source
    q.pop("body_text_hint", None)

    parts = []
    for part_index, part in enumerate(q.get("parts") or [], start=1):
        if isinstance(part, dict):
            parts.append(normalise(part, nodes=nodes, schema=schema,
                                   course_id=course_id, course_name=course_name,
                                   id_prefix=id_prefix, assets_dir=assets_dir,
                                   rep=rep, index=part_index, seen_ids=seen_ids,
                                   parent_id=qid, parent_source=source,
                                   id_map=id_map))
    q["parts"] = parts

    sync_nodes(q, nodes, rep, qid)
    ensure_answer_areas(q)
    stamp_assets(q, assets_dir, rep, qid)
    validate_question(q, nodes=nodes, schema=schema, course_id=course_id,
                      rep=rep, qid=qid)
    return q


def _stimuli_payload(spec: dict, question_ids: set[str],
                     rep: Report, id_map: dict | None = None) -> tuple[list, list]:
    """Validate authored stimuli and links, returning the payload arrays.

    Link question_ids name the ids authored in the spec; `id_map` rewrites
    them to the builder-assigned ids.
    """
    stimuli = spec.get("stimuli") or []
    links = spec.get("question_stimuli") or []
    if not isinstance(stimuli, list):
        rep.err("stimuli must be a list")
        stimuli = []
    if not isinstance(links, list):
        rep.err("question_stimuli must be a list")
        links = []

    seen: set[str] = set()
    for i, s in enumerate(stimuli, start=1):
        if not isinstance(s, dict):
            rep.err(f"stimuli[{i}]: must be an object")
            continue
        sid = s.get("stimulus_id")
        if not isinstance(sid, str) or not sid.strip():
            rep.err(f"stimuli[{i}]: stimulus_id must be a non-empty string")
            continue
        if sid in seen:
            rep.err(f"stimuli[{i}]: duplicate stimulus_id {sid!r}")
        seen.add(sid)
        if "title" in s and s["title"] is not None and not isinstance(s["title"], str):
            rep.err(f"stimulus {sid}: title must be a string")
        blocks = s.get("blocks")
        if not isinstance(blocks, list) or not blocks:
            rep.err(f"stimulus {sid}: blocks must be a non-empty list")
            continue
        for j, b in enumerate(blocks, start=1):
            if not isinstance(b, dict) or b.get("block_type") not in TEXT_BLOCKS:
                rep.err(f"stimulus {sid} block {j}: unknown block_type")
                continue
            if b["block_type"] in ("image", "diagram", "graph"):
                rep.err(f"stimulus {sid} block {j}: images are not supported in "
                        f"stimuli -- keep the figure with its question")
            if b["block_type"] in ("text", "heading"):
                for problem in text_problems((b.get("content") or {}).get("text")):
                    rep.err(f"stimulus {sid} block {j}: {problem}")

    pairs: set[tuple[str, str]] = set()
    mapped_links = []
    for i, link in enumerate(links, start=1):
        if not isinstance(link, dict):
            rep.err(f"question_stimuli[{i}]: must be an object")
            continue
        qid = str(link.get("question_id") or "").strip()
        mapped = (id_map or {}).get(qid, qid)
        sid = str(link.get("stimulus_id") or "").strip()
        if mapped not in question_ids:
            rep.err(f"question_stimuli[{i}]: unknown question_id {qid!r}")
        if sid not in seen:
            rep.err(f"question_stimuli[{i}]: unknown stimulus_id {sid!r}")
        if (mapped, sid) in pairs:
            rep.err(f"question_stimuli[{i}]: duplicate link {mapped!r} -> {sid!r}")
        pairs.add((mapped, sid))
        mapped_links.append({**link, "question_id": mapped} if mapped != qid else link)
    return stimuli, mapped_links


def build(spec: dict, out_path, *, schema=None, assets_dir=None,
          id_prefix=None, course_id=None) -> tuple[Path, Report]:
    """spec -> validated .qbx bundle. Returns (path, report)."""
    schema = schema or load_schema()
    nodes = NodeIndex(schema)
    course_id = course_id or schema["course_id"]
    course_name = spec.get("course_name") or schema.get("course_name")
    out_path = Path(out_path)
    assets_dir = Path(assets_dir) if assets_dir else out_path.parent / "assets"

    rep = Report()
    seen: set[str] = set()
    id_map: dict[str, str] = {}
    questions = []
    for i, raw in enumerate(spec.get("questions") or [], start=1):
        questions.append(normalise(raw, nodes=nodes, schema=schema,
                                   course_id=course_id, course_name=course_name,
                                   id_prefix=id_prefix or spec.get("id_prefix"),
                                   assets_dir=assets_dir, rep=rep, index=i,
                                   seen_ids=seen, id_map=id_map))

    question_ids = {obj.get("question_id") for q in questions
                    for obj in collect_blocks(q) if obj.get("question_id")}
    stimuli, links = _stimuli_payload(spec, question_ids, rep, id_map)

    if rep.errors:
        return out_path, rep

    payload = {
        "export_schema_version": 1,
        "course_id": course_id,
        "course_name": course_name,
        "questions": questions,
    }
    if stimuli or links:
        payload["stimuli"] = stimuli
        payload["question_stimuli"] = links
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("questions.json", json.dumps(payload, ensure_ascii=False,
                                                indent=2))
        written: set[str] = set()
        for obj in [x for q in questions for x in collect_blocks(q)]:
            for a in obj.get("assets") or []:
                aid = a["asset_id"]
                if aid in written:
                    continue
                for ext in MIME:
                    src = assets_dir / f"{aid}{ext}"
                    if src.exists():
                        z.write(src, f"assets/{aid}{ext}")
                        written.add(aid)
                        break
    return out_path, rep


# --------------------------------------------------------------------------
# Small text helpers
# --------------------------------------------------------------------------

def norm_ws(s: str) -> str:
    s = unicodedata.normalize("NFKC", s or "")
    return re.sub(r"[ \t]+", " ", s).strip()


def join_answer(blocks) -> str:
    return norm_ws(" ".join(_flatten_text(blocks)))


def read_pages_text(pages_dir) -> dict[int, str]:
    """Load prep_paper.py's `pNNN.txt` output into {page: text}."""
    out = {}
    for p in sorted(Path(pages_dir).glob("p*.txt")):
        try:
            out[int(p.stem[1:])] = p.read_text(encoding="utf-8", errors="replace")
        except ValueError:
            continue
    return out
