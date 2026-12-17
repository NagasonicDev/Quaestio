#!/usr/bin/env python3
"""Repair LaTeX corrupted by decoded Python escapes in the template bundles.

Import-time agent scripts wrote LaTeX in non-raw Python strings, so
`\\frac`, `\\alpha`, `\\theta`, ... lost their backslash+first letter to a
control character (formfeed, BEL, tab, ...). A later one-off repair then
inserted the correct command before the orphaned fragment instead of
replacing it (`\\fracrac`, `\\tanec` for `\\vec`). This script mirrors the
runtime repair in `frontend/src/lib/mathText.ts` (`repairMath`) so the
stored template data itself is clean, and converts the handful of equation
blocks that actually contain prose into text blocks.

Run from the repository root:
    python scripts/repair_template_latex.py --check   # report only
    python scripts/repair_template_latex.py --write   # rewrite in place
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

CORRUPT_WORDS = {
    "fracrac": "frac", "anglengle": "angle", "ngle": "angle", "alphalpha": "alpha",
    "anglelpha": "alpha", "alphangle": "angle", "argngle": "angle", "alpharg": "arg",
    "argrg": "arg", "barar": "bar", "tanec": "vec", "tanheta": "theta", "pprox": "approx",
    "gerac": "ge\\frac", "pmrac": "pm\\frac", "intrac": "int\\frac", "argpprox": "approx",
    "thet": "theta",
}
CONTROL_SUFFIX = {
    "rac": "frac", "lpha": "alpha", "ngle": "angle", "pprox": "approx", "rg": "arg",
    "eta": "beta", "ar": "bar", "egin": "begin", "inom": "binom", "athbf": "mathbf",
    "oldsymbol": "boldsymbol", "orall": "forall", "ec": "vec", "ho": "rho", "u": "nu",
    "abla": "nabla", "eq": "neq", "ot": "not", "otin": "notin", "ert": "vert",
    "ightarrow": "rightarrow", "ight": "right", "arphi": "varphi",
    "arepsilon": "varepsilon", "aromething": "varnothing", "e": "ne", "eg": "neg",
}
TAB_SUFFIX = {
    "heta": "theta", "an": "tan", "imes": "times", "riangle": "triangle",
    "ext": "text", "o": "to", "frac": "tfrac",
}
BARE_SUFFIX = {
    "rac": "frac", "heta": "theta", "lpha": "alpha", "ngle": "angle", "pprox": "approx",
    "imes": "times", "riangle": "triangle", "egin": "begin", "inom": "binom",
    "athbf": "mathbf", "ext": "text", "ight": "right", "eft": "left",
    "ightarrow": "rightarrow", "eftarrow": "leftarrow",
}
BARE_GREEK = {
    "alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "nu",
    "xi", "pi", "rho", "sigma", "tau", "phi", "omega",
}
BARE_TRIG = {
    "sin", "cos", "tan", "sec", "csc", "cot", "sinh", "cosh", "tanh", "ln", "log", "exp",
}
TEXT_COMMANDS = {
    "mathrm", "text", "operatorname", "mathbf", "mathit", "textbf", "textit", "textsf", "texttt",
}
MATRIX_ENVS = {
    "pmatrix", "bmatrix", "vmatrix", "Vmatrix", "matrix", "smallmatrix", "array",
    "cases", "aligned", "align", "gathered", "split",
}
ARG_COMMANDS = {"frac", "dfrac", "tfrac", "sqrt", "binom", "mathbf", "mathrm", "text",
                "vec", "overrightarrow", "hat", "bar", "underline"}

SPAN_RE = re.compile(
    r"(?<!\\)\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\[\s\S]|[^$\\])+?)\$"
)

# Exact substring fixes where the generic rules cannot recover intent.
OVERRIDES: dict[str, list[tuple[str, str]]] = {
    "X7KB03": [(r"$4\D\delta x/(4+x^2)$", r"$4\Delta x/(4+x^2)$"),
               (r"is a\approximately", "is approximately")],
    "K2EVGE": [(r"$\a\alpha\alpha=", r"$\alpha=")],
    "GXECB6": [(r"$\fracrac$/|$an^{-1}$", r"\fracrac/an^{-1}")],
    "RZ5MGE": [(r"$S_n=\frac{1}{{3^3}+\frac{1}{{4^3}+\cdots+\frac{1}{{n^3}=\sum_{k=3}^n\frac{1}{{k^3}$",
                r"$S_n=\frac{1}{3^3}+\frac{1}{4^3}+\cdots+\frac{1}{n^3}=\sum_{k=3}^n\frac{1}{k^3}$"),
               (r"$S_n<\frac{1}{{12}$", r"$S_n<\frac{1}{12}$")],
    "F818XG": [("$P prime of x=3x^2-10x+8$", "$P'(x)=3x^2-10x+8$"),
               ("$P prime of alpha=0$", r"$P'(\alpha)=0$")],
    "LV2KFQ": [(r"$\angle TAC=\angle ABC\).", r"$\angle TAC=\angle ABC$.")],
    "0FGCSJ": [(r"$\n$\frac{4!4!}{8!}$", r"$\frac{4!4!}{8!}$"),
               (r"$$\frac{4!4!}{8!}$", r"$\frac{4!4!}{8!}$")],
    # Currency-table spans lost their line breaks on the first pass; the
    # newline guard in _repair_spans keeps the restored form stable.
    "H9C6E4": [(r"-4\mathbf$ j.", r"-4\mathbf j$$.")],
    "3NH5G9": [(r"$-4\mathbf i+6\mathbf$", r"$-4\mathbf i+6\mathbf j$")],
    "W93WSU": [(r"interpr\betation", "interpretation")],
    "Z9K9N8": [(r"$\right-a\angled tria\angle$", "right-angled triangle"),
               (r"$\right-a\angled$", "right-angled"),
               (r"$\right-a\angle$", "right-angled"),
               (r"tria\angle", "triangle")],
    "P3NS56": [(r"$2\Die$", "$2$")],
    "6N9BSY": [(r"$$\text{gradient} \approx \frac{3.91}$ - 1.22}{(11.8 - 6.9)} $= \frac{2.69}{4.9} =$",
                r"$\text{gradient} \approx \frac{3.91-1.22}{11.8-6.9} = \frac{2.69}{4.9} =$")],
    "05A70D": [(r"$$\text{gradient} = \frac{\Delta V}{\Delta f} \approx \frac{2.6}$ - 1.3}{(7.0 - " + "\u2026",
                r"$\text{gradient} = \frac{\Delta V}{\Delta f} \approx \frac{2.6-1.3}{7.0-\cdots}$ " + "\u2026")],
    "8LKKNG": [(r"\frac{4\pi^{2}}$", r"\frac{4\pi^{2} r^{3}}{G}$$")],
    "ZU8WDS": [(r"\frac{\ln}", r"\frac{\ln2}{T_{1/2}}")],
    "7WI70E": [("$0.95$1.00\n500\u2013999\n$0.80$0.85\n1000+",
                "$0.95\n$1.00\n500\u2013999\n$0.80\n$0.85\n1000+"),
               ("$0.75$0.70\nPrint finish\nGloss\n$0.10$0.15\nMatte\n$0$0\nDesign services\nOwn design\n$0$0\nCustom design\n$40$60",
                "$0.75\n$0.70\nPrint finish\nGloss\n$0.10\n$0.15\nMatte\n$0\n$0\nDesign services\nOwn design\n$0\n$0\nCustom design\n$40\n$60")],
}

SKIP_KEYS = {
    "question_id", "parent_question_id", "asset_path", "id", "code", "node_code",
    "course_id", "type_key", "source", "latex",
}


def _is_letter(ch: str) -> bool:
    return ch.isascii() and ch.isalpha()


def _skip_brace_group(s: str, pos: int) -> int:
    if pos >= len(s) or s[pos] != "{":
        return pos
    depth = 0
    for i in range(pos, len(s)):
        if s[i] == "{":
            depth += 1
        elif s[i] == "}":
            depth -= 1
            if depth == 0:
                return i + 1
    return pos


def repair_math(source: str) -> str:
    """Python mirror of `repairMath` in frontend/src/lib/mathText.ts."""
    out = ""
    last_command = ""
    suppressed = 0
    brace_stack: list[bool] = []
    env_stack: list[str] = []

    def in_matrix() -> bool:
        return any(e in MATRIX_ENVS for e in env_stack)

    def read_run(pos: int) -> tuple[str, int]:
        end = pos
        while end < len(source) and _is_letter(source[end]):
            end += 1
        return source[pos:end], end

    i = 0
    while i < len(source):
        ch = source[i]
        code = ord(ch)
        if (code <= 0x08 or code in (0x0B, 0x0C) or 0x0E <= code <= 0x1F or code == 0x7F
                or ch in ("\n", "\r")):
            run, _ = read_run(i + 1)
            hit = CONTROL_SUFFIX.get(run) if suppressed == 0 else None
            if hit:
                out += "\\" + hit
                last_command = hit
                i += 1 + len(run)
            else:
                i += 1
            continue
        if ch == "\t":
            run, _ = read_run(i + 1)
            hit = TAB_SUFFIX.get(run) if suppressed == 0 else None
            if hit:
                out += "\\" + hit
                last_command = hit
                i += 1 + len(run)
            else:
                i += 1
            continue
        if ch == " " and suppressed == 0:
            spaces_end = i
            while spaces_end < len(source) and source[spaces_end] == " ":
                spaces_end += 1
            run, _ = read_run(spaces_end)
            hit = TAB_SUFFIX.get(run)
            if hit:
                if out and not out.endswith(" "):
                    out += " "
                out += "\\" + hit
                last_command = hit
                i = spaces_end + len(run)
                continue
        if _is_letter(ch):
            run, end = read_run(i)
            prev = out[-1] if out else ""
            boundary = prev == "" or bool(re.match(r"[\s=+\-*/(<\[{,;:.}^)\d]", prev))
            if suppressed > 0:
                out += run
            elif run == "binomnk":
                out += "\\binom{n}{k}"
                last_command = "binom"
                pos = end
                for _g in range(2):
                    after = _skip_brace_group(source, pos)
                    if after != pos:
                        pos = after
                    else:
                        break
                i = pos
                continue
            elif len(run) > 5 and run.endswith("right") and end < len(source) and source[end] == ")":
                out += run[:-5] + "\\right"
            elif len(run) > 4 and run.endswith("left") and end < len(source) and source[end] in ")]":
                out += run[:-4] + "\\left"
            elif run == "right" and prev in "})":
                out += "\\right"
            elif run == "left" and prev in "(=":
                out += "\\left"
            elif run in BARE_SUFFIX and boundary:
                out += "\\" + BARE_SUFFIX[run]
            elif (run == "eta" and prev == "," and (end >= len(source) or source[end] in ",+}")):
                out += "\\beta"
            elif run in ("rg", "arg") and end < len(source) and source[end] == "(" and boundary:
                out += "\\arg"
            elif run in BARE_GREEK and boundary:
                out += "\\" + run
            elif run in BARE_TRIG and boundary:
                out += "\\" + run
            else:
                out += run
            i = end
            continue
        if ch == "\\":
            run_end = i
            while run_end < len(source) and source[run_end] == "\\":
                run_end += 1
            count = run_end - i
            if count >= 2:
                if re.match(r"(?:end|begin)\{", source[run_end:]):
                    i += count - 1
                elif in_matrix():
                    out += "\\\\"
                    i = run_end
                else:
                    i += count - 1
                continue
            nxt = source[i + 1] if i + 1 < len(source) else ""
            if not nxt:
                i += 1
                continue
            if _is_letter(nxt):
                word, end = read_run(i + 1)
                if word == "f":
                    if end < len(source) and source[end] == "=":
                        rest = source[end + 1:]
                        if out.strip() == "" and re.match(r"\\[dt]?frac\{d\}", rest):
                            out += "f"
                            i = end
                        else:
                            i = end + 1
                    else:
                        i = end
                    continue
                if word == "binomnk":
                    out += "\\binom{n}{k}"
                    last_command = "binom"
                    pos = end
                    for _g in range(2):
                        after = _skip_brace_group(source, pos)
                        if after != pos:
                            pos = after
                        else:
                            break
                    i = pos
                    continue
                if re.match(r"n[A-Z]", word):
                    out += "\n" + word[1:]
                    i = end
                    continue
                if in_matrix() and len(word) == 1 and word not in ("i", "j"):
                    out += "\\\\" + word
                    i = end
                    continue
                if len(word) == 1 and word not in ("i", "j", "o"):
                    i = end
                    continue
                mapped = CORRUPT_WORDS.get(word)
                if (mapped or word) in ARG_COMMANDS and end >= len(source):
                    i = end
                    continue
                if word == "frac" and out.endswith("\\frac"):
                    i = end
                    continue
                emit = mapped or word
                out += "\\" + emit
                last_command = emit.split("\\")[-1]
                i = end
                continue
            if nxt == "'":
                out += "'"
                i += 2
                continue
            if nxt in "()[]":
                i += 2
                continue
            if in_matrix() and nxt in "0123456789+-":
                out += "\\\\" + nxt
                i += 2
                continue
            out += "\\" + nxt
            i += 2
            continue
        if ch == "{":
            is_text_arg = last_command in TEXT_COMMANDS
            brace_stack.append(is_text_arg)
            if is_text_arg:
                suppressed += 1
            if last_command in ("begin", "end"):
                m = re.match(r"\{([A-Za-z*]+)\}", source[i:])
                if m:
                    if last_command == "begin":
                        env_stack.append(m.group(1))
                    elif env_stack:
                        env_stack.pop()
            out += ch
            i += 1
            continue
        if ch == "}":
            if brace_stack and brace_stack.pop():
                suppressed -= 1
            out += ch
            i += 1
            continue
        if ch == "#" and out.strip() == "":
            i += 1
            continue
        if ch == "%":
            out += "\\%"
            i += 1
            continue
        out += ch
        i += 1
    if re.search(r"\\(?:frac|dfrac|tfrac)\{[^{}]*\}$", out):
        out += "{}"
    lefts = len(re.findall(r"\\left(?![A-Za-z])", out))
    rights = len(re.findall(r"\\right(?![A-Za-z])", out))
    if lefts > rights:
        out += "\\right." * (lefts - rights)
    fixed = ""
    depth = 0
    j = 0
    while j < len(out):
        c = out[j]
        if c == "\\":
            fixed += c + (out[j + 1] if j + 1 < len(out) else "")
            j += 2
            continue
        if c == "{":
            depth += 1
        elif c == "}":
            if depth == 0:
                j += 1
                continue
            depth -= 1
        fixed += c
        j += 1
    return fixed + "}" * depth


def looks_like_prose_span(content: str) -> bool:
    if re.search(r"[\\^_]", content):
        return False
    # A fully-mangled span has no backslash left, only control characters
    # and fragments ("lpha" x3 reads as prose words) - never prose.
    if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", content):
        return False
    if re.search(r"(?:\n| )(?:rac|heta|imes|riangle|lpha|ngle|pprox)(?![A-Za-z])", content):
        return False
    return len(re.findall(r"[A-Za-z]{4,}", content)) >= 3


def looks_like_standalone(text: str) -> bool:
    trimmed = text.strip()
    if not trimmed or "$" in trimmed:
        return False
    if not re.search(r"\\[A-Za-z]+", trimmed):
        return False
    if "=" not in trimmed and not re.search(
            r"\\(?:frac|dfrac|tfrac|sqrt|approx|times|cdot|left)(?![A-Za-z])", trimmed):
        return False
    leftover = re.sub(r"\\(?:[A-Za-z]+|[^A-Za-z])", "", trimmed)
    leftover = re.sub(r"[{}\s0-9A-Za-z+\-*/^_=().,[\]]", "", leftover)
    return len(leftover) == 0


def _strip_braced_args(text: str) -> str:
    stripped = text
    while True:
        new = re.sub(r"\\[A-Za-z]+\{[^{}]*\}", "", stripped)
        if new == stripped:
            return stripped
        stripped = new


def _standalone_wrap(text: str) -> str | None:
    if "**" in text:
        return None
    if "\\" not in text and not re.search(r"[\x07\x08\x0b\x0c]", text):
        return None
    repaired = repair_math(text)
    if not looks_like_standalone(repaired):
        return None
    if re.search(r"[A-Za-z]{4,}", re.sub(r"\\[A-Za-z]+", "", _strip_braced_args(repaired))):
        return None
    return "$" + repaired + "$"


_TRIG_TOKEN = re.compile(r"-?(?:sinh?|cosh?|tanh?|sec|csc|cot|ln|log|exp)")


def _wrap_bare_runs(text: str) -> str:
    """Wrap bare-LaTeX runs inside otherwise plain text (`Require \\int_0^k sin x dx=1; hence ...`)."""
    if "**" in text or "\\" not in text:
        return text
    tokens = re.findall(r"\S+|\s+", text)

    def core(tok: str) -> str:
        return tok.strip(".;,")

    def starts_run(tok: str) -> bool:
        c = core(tok)
        return "\\" in c or "=" in c or "^" in c

    def continues_run(tok: str) -> bool:
        c = core(tok)
        return starts_run(tok) or bool(_TRIG_TOKEN.fullmatch(c))

    out: list[str] = []
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok.isspace() or not starts_run(tok):
            out.append(tok)
            i += 1
            continue
        # Collect a run of mathy tokens, bridging short letter tokens that
        # are followed by another mathy token (the `x` in `sin x dx=1`).
        run_idx = [i]
        j = i + 1
        while j < len(tokens):
            if tokens[j].isspace():
                j += 1
                continue
            if continues_run(tokens[j]):
                run_idx.append(j)
                j += 1
                continue
            # Bridge token: keep it only if a mathy token follows it.
            k = j + 1
            while k < len(tokens) and tokens[k].isspace():
                k += 1
            if k < len(tokens) and continues_run(tokens[k]) and len(core(tokens[j])) <= 2:
                run_idx.append(j)
                j += 1
                continue
            break
        last = run_idx[-1]
        trailing = ""
        while last > i and not core(tokens[last]):
            trailing = tokens[last] + trailing
            last = run_idx[-2]
            run_idx.pop()
        run_text = "".join(tokens[i:last + 1])
        c = run_text.rstrip()
        suffix = run_text[len(c):]
        trimmed = c
        while trimmed and trimmed[-1] in ".;,":
            suffix = trimmed[-1] + suffix
            trimmed = trimmed[:-1]
        if "=" in trimmed or re.search(r"\\[A-Za-z]+", trimmed):
            out.append("$" + repair_math(trimmed) + "$" + suffix + trailing)
        else:
            out.append(run_text)
        i = last + 1
    return "".join(out)


def _repair_spans(text: str) -> str:
    parts: list[str] = []
    last = 0
    for m in SPAN_RE.finditer(text):
        parts.append(text[last:m.start()])
        content = m.group(1) or m.group(2) or m.group(3) or m.group(4) or ""
        repaired = repair_math(content)
        # Currency/prose dollars and plain amounts split across lines are
        # not maths: a newline with no command or brace is a line break,
        # unless it is followed by a mangled-command fragment.
        lf_fragment = any(m.group(1) in CONTROL_SUFFIX
                          for m in re.finditer(r"\n([A-Za-z]+)", content))
        plain_newline = ("\n" in content and "\\" not in content
                         and "{" not in content and not lf_fragment)
        if (m.group(4) is not None and looks_like_prose_span(content)) or plain_newline:
            parts.append(m.group(0))
        elif repaired == "":
            pass  # span held only corruption debris (e.g. a lone newline)
        elif m.group(1) is not None:
            parts.append("$$" + repaired + "$$")
        elif m.group(2) is not None:
            parts.append("\\[" + repaired + "\\]")
        elif m.group(3) is not None:
            parts.append("\\(" + repaired + "\\)")
        else:
            parts.append("$" + repaired + "$")
        last = m.end()
    parts.append(text[last:])
    return "".join(parts)


def repair_text(text: str) -> str:
    if not SPAN_RE.search(text):
        wrapped = _standalone_wrap(text)
        if wrapped is not None:
            return wrapped
        return _wrap_bare_runs(text)
    return _repair_spans(text)


def _convert_equation_to_text(block: dict, new_text: str, counts: Counter) -> None:
    content = block.get("content") or {}
    content.pop("latex", None)
    content["text"] = new_text
    block["content"] = content
    block["block_type"] = "text"
    counts["equation_to_text"] += 1


def repair_latex_field(block: dict, counts: Counter) -> None:
    content = block.get("content") or {}
    latex = content.get("latex")
    if not isinstance(latex, str):
        return
    stripped = latex.strip()
    if "$" in stripped:
        # Prose (or partially wrapped maths) stored as an equation.
        _convert_equation_to_text(block, repair_text(latex), counts)
        return
    if "\\" not in latex and len(re.findall(r"[A-Za-z]{4,}", latex)) >= 3:
        _convert_equation_to_text(block, latex, counts)
        return
    repaired = re.sub(r"(?<!\\)\$", "", repair_math(stripped))
    if repaired != latex:
        content["latex"] = repaired
        counts["equation_latex"] += 1


def fix_string(key: str, value: str, qid: str | None, counts: Counter,
               suspicious: list, in_settings: bool = False) -> str:
    original = value
    for old, new in OVERRIDES.get(qid or "", []):
        if old in value:
            value = value.replace(old, new)
            counts["overrides"] += 1
    if key == "alt_text":
        value = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value)
    elif key != "latex":
        # Figure settings carry labels with maths spans but no prose
        # wrapping decisions: repair the spans, touch nothing else.
        value = _repair_spans(value) if (in_settings and SPAN_RE.search(value)) else (
            value if in_settings else repair_text(value))
    if value != original:
        counts["strings_changed"] += 1
    elif ("\\" in value and "$" not in value and "\\(" not in value and "\\[" not in value
            and key not in ("latex", "alt_text") and not in_settings):
        suspicious.append({"qid": qid, "key": key, "text": value[:200]})
    return value


def walk(node: Any, qid: str | None, counts: Counter, suspicious: list,
         in_settings: bool = False) -> None:
    if isinstance(node, dict):
        if isinstance(node.get("question_id"), str):
            qid = node["question_id"]
        if node.get("block_type") == "equation":
            repair_latex_field(node, counts)
        for key in list(node.keys()):
            if key in SKIP_KEYS:
                continue
            value = node[key]
            child_settings = in_settings or key == "settings"
            if isinstance(value, str):
                node[key] = fix_string(key, value, qid, counts, suspicious, child_settings)
            else:
                walk(value, qid, counts, suspicious, child_settings)
    elif isinstance(node, list):
        kept = []
        for item in node:
            # Lone-backslash text blocks are line-break artifacts from the
            # import; they carry no content and render as a stray `\`.
            content_val = item.get("content") if isinstance(item, dict) else None
            text_val = content_val.get("text") if isinstance(content_val, dict) else None
            if (isinstance(item, dict) and item.get("block_type") in ("text", "heading")
                    and isinstance(text_val, str) and text_val.strip() == "\\"):
                counts["lone_backslash_blocks_removed"] += 1
                continue
            kept.append(item)
        node[:] = kept
        for idx, item in enumerate(node):
            if isinstance(item, str):
                node[idx] = fix_string("items", item, qid, counts, suspicious, in_settings)
            else:
                walk(item, qid, counts, suspicious, in_settings)


def process_bundle(path: Path, write: bool) -> dict[str, Any]:
    counts: Counter[str] = Counter()
    suspicious: list = []
    with zipfile.ZipFile(path) as src:
        if "course.json" not in src.namelist():
            raise ValueError(f"{path}: missing course.json")
        payload = json.loads(src.read("course.json"))
        members = [(info, src.read(info.filename)) for info in src.infolist()]
        comment = src.comment
    before = (json.dumps(payload, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    walk(payload, None, counts, suspicious)
    changed = bool(counts.get("strings_changed") or counts.get("equation_latex")
                   or counts.get("equation_to_text") or counts.get("lone_backslash_blocks_removed"))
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
            "counts": dict(counts), "suspicious": suspicious[:50],
            "suspicious_count": len(suspicious)}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    ap.add_argument("--report", type=Path, default=ROOT / "docs/latex-repair-report.json")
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
    print(json.dumps({"bundles": len(reports), "changed": changed, "totals": dict(totals),
                      "suspicious": sum(r["suspicious_count"] for r in reports)}, indent=2))
    return 1 if args.check and changed else 0


if __name__ == "__main__":
    raise SystemExit(main())
