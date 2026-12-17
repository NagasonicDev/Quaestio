"""Remove printed page furniture from question text.

The bundles were converted from PDFs, so question bodies still carry the
paper's typography: dot leaders, ``Question N (M marks)`` headers, page
markers and writing-booklet instructions. ``clean_text`` strips those while
leaving genuine lines (labels, options, prose) untouched.

``clean_text`` may return ``""`` when a block held nothing but furniture. The
caller (the bundle walk) keeps the original block in that case -- an empty
text block would fail validation.
"""

from __future__ import annotations

import re

# Dot leaders: any run long enough to be a printed rule, not an ellipsis.
_DOT_RUN = re.compile(r"\.{5,}")

# "Question 3 (4 marks)" and the placeholder spelling
# "Question 1 (1 mark), Section I, 2020 HSC Mathematics Standard 1. ..."
_QUESTION_HEADER = re.compile(
    r"^\s*Question\s+\d+\b"
    r"(?:\s*\(\s*\d+(?:\.\d+)?\s*marks?\s*\))?"
    r"(?:\s*,\s*Section\s+[IVXLC]+\b\.?)?",
    re.IGNORECASE,
)

# Every pattern is matched against a whole (whitespace-normalised) line.
# Beyond the required set below, the variants here are whole-line running
# headers / page-navigation instructions seen in the converted papers; none of
# them can contain question text.
_FURNITURE = [re.compile(p, re.IGNORECASE) for p in (
    r"=+\s*PAGE\b.*",
    r"[–—−-]\s*\d+\s*[–—−-]",
    r"Please turn over\.?",
    r"BLANK PAGE\.?",
    r"End of paper\.?",
    r"End of (?:Question\s+\d+|Section\s+[IVX]+)\.?",
    r"^(?:©|@)\s*\d{4}\s*NSW Education Standards Authority\.?$",
    r"^NSW Education Standards Authority\.?$",
    r"^(?:.*\s)?(?:Student|Centre) Number\s*:?\.?$",
    r"^Office Use Only\b.*",
    r"Question attempted\b.*",
    r"If you use this space\b.*",
    r"If you (?:need|require|have used)\b.*(?:space|booklet|lines|page).*",
    r"(?:Extra\s+)?writing booklets? are available\.?",
    r"Answer (?:the question|parts?\b).*Writing Booklet.*",
    r"of the question on pages?\b.*Writing Booklet.*",
    r"Attempt Questions?\b.*",
    r"Allow about\b.*",
    r"You may now proceed to Section\b.*",
    r".*\(\s*continued\s*\)\.?",
    r".*\bcontinues? on page\s+\d+\s*\.?",
    r"Section\s+[IVX]+\.?",
    r"\d+(?:\.\d+)?\s*marks?\.?",
    r"[•·▪]",
    r"_{3,}",
    r"Page\s+\d+\b.*",
)] + [
    # Printed furniture is upper-case; "Do not write more than 400 words." is
    # genuine question text, so this one is deliberately case-sensitive.
    re.compile(r"Do NOT write in (?:this|the) (?:area|space|booklet)\b.*"),
]

# Printed furniture is short. A merged PDF line can hold an entire extended
# response, so never let a keyword match swallow a long line of question text.
_MAX_FURNITURE_LEN = 200

# Commands whose `\` + first letter was decoded as a Python escape in a
# non-raw importer string: `\frac` -> FF/LF + "rac", `\alpha` -> BEL +
# "lpha", `\theta` -> TAB + "heta". Restoring them BEFORE splitlines()
# stops clean_text from baking the corruption in (FF/VT/CR/LF are line
# boundaries there, and TAB collapses to a space). Mirrors the suffix
# tables in scripts/repair_template_latex.py; keep the two in step.
_CONTROL_SUFFIX = {
    "rac": "frac", "lpha": "alpha", "ngle": "angle", "pprox": "approx", "rg": "arg",
    "eta": "beta", "ar": "bar", "egin": "begin", "inom": "binom", "athbf": "mathbf",
    "oldsymbol": "boldsymbol", "orall": "forall", "ec": "vec", "ho": "rho", "u": "nu",
    "abla": "nabla", "eq": "neq", "ot": "not", "otin": "notin", "ert": "vert",
    "ightarrow": "rightarrow", "ight": "right", "arphi": "varphi",
    "arepsilon": "varepsilon", "aromething": "varnothing", "e": "ne", "eg": "neg",
}
_TAB_SUFFIX = {
    "heta": "theta", "an": "tan", "imes": "times", "riangle": "triangle",
    "ext": "text", "o": "to", "frac": "tfrac",
}
# LF is an ordinary line break in source text, so only unambiguous
# fragments (length >= 2) are restored after it.
_LF_SUFFIX = {k: v for k, v in _CONTROL_SUFFIX.items() if len(k) >= 2}


def _restore_fragments(text: str) -> str:
    def sub_control(m: re.Match) -> str:
        cmd = _CONTROL_SUFFIX.get(m.group(1))
        return "\\" + cmd if cmd else m.group(0)

    def sub_lf(m: re.Match) -> str:
        cmd = _LF_SUFFIX.get(m.group(1))
        return "\\" + cmd if cmd else m.group(0)

    def sub_tab(m: re.Match) -> str:
        cmd = _TAB_SUFFIX.get(m.group(1))
        return "\\" + cmd if cmd else m.group(0)

    text = re.sub(r"[\x07\x08\x0b\x0c\r]([A-Za-z]+)", sub_control, text)
    text = re.sub(r"\t([A-Za-z]+)", sub_tab, text)
    text = re.sub(r"(?<=[^\n])\n([A-Za-z]+)", sub_lf, text)
    return text


def _is_furniture(line: str) -> bool:
    if len(line) > _MAX_FURNITURE_LEN:
        return False
    return any(p.fullmatch(line) for p in _FURNITURE)


def clean_text(text: str) -> str:
    """Strip printed furniture from one text block.

    Returns ``""`` when nothing genuine is left; callers decide whether to keep
    the original block.
    """
    if not isinstance(text, str):
        return text
    # Undo decoded-escape damage (\frac -> FF + "rac") before splitlines()
    # can turn the control character into a permanent line break.
    text = _restore_fragments(text)
    # Replace leaders before splitting so "Name: ....." becomes "Name: ".
    text = _DOT_RUN.sub(" ", text)
    lines = []
    for raw in text.splitlines():
        line = re.sub(r"[ \t\u00a0]+", " ", raw).strip()
        # Merged PDFs can stack several headers on one line; strip until the
        # line stops changing so a second clean is a no-op.
        while True:
            stripped = _QUESTION_HEADER.sub("", line).lstrip(" ,;:").strip()
            if stripped == line:
                break
            line = stripped
        if not line or _is_furniture(line):
            continue
        lines.append(line)
    return "\n".join(lines)
