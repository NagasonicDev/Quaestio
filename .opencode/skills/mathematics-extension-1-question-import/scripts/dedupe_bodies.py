#!/usr/bin/env python3
"""Remove duplicate questions, answer blocks and identical MCQ options.

Usage:
    python scripts/dedupe_bodies.py <bundle.qb|bundle.qbx|course.json|questions.json>
    python scripts/dedupe_bodies.py <input> --write
    python scripts/dedupe_bodies.py <input> --out clean.qbx
    python scripts/dedupe_bodies.py <input> --check
    python scripts/dedupe_bodies.py --self-test

By default the input is left alone and a `<name>-deduped<ext>` copy is written,
matching repair_multipart_solutions.py. `--write` replaces the input in place;
`--check` reports only and exits 1 when duplicates or unrepaired MCQ options
are found.

Whole questions that are identical apart from ids are collapsed to the first
copy, including their parts. Every answer section is cleaned - body, hint,
answer, solution and marking criteria - and identical sibling parts collapse.
Blocks are compared by `block_type` plus `content`, ignoring block ids, slots
and positions. Images, diagrams and graphs are compared by their asset bytes
(not alt text), so the same picture imported twice under different asset ids
collapses too. Adjacent copies, immediately repeated runs (A,B,A,B) and later
copies of the same picture in one section collapse to one copy. Identical MCQ
options collapse to the first copy, keeping the correct answer. When the result
would have fewer than three choices the question is reported and left
unchanged: that pattern comes from a flattened table, so deleting would leave a
two-choice question and hide the source defect.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
import zipfile
from pathlib import Path

JSON_NAMES = ("course.json", "questions.json")
MEDIA_TYPES = frozenset({"image", "diagram", "graph"})
SLOTS = ("body", "hint", "answer", "solution", "marking_criteria")
FINGERPRINT_SLOTS = ("body", "answer", "solution", "marking_criteria")


def block_key(block: dict, asset_key=None) -> str:
    content = block.get("content") or {}
    path = content.get("asset_path")
    if block.get("block_type") in MEDIA_TYPES and isinstance(path, str) and path:
        ident = asset_key(path) if asset_key else path
        return json.dumps(["media", ident, content.get("caption")],
                          sort_keys=True, ensure_ascii=False)
    return json.dumps(
        [block.get("block_type", ""), content],
        sort_keys=True,
        ensure_ascii=False,
    )


def dedupe_blocks(blocks: list[dict], asset_key=None) -> tuple[list[dict], int]:
    """Collapse duplicates, including any repeated picture in one body."""
    if len(blocks) < 2:
        return blocks, 0
    out = list(blocks)
    removed = 0
    i = 0
    while i + 1 < len(out):
        matched = 0
        for run in range((len(out) - i) // 2, 0, -1):
            if all(block_key(out[i + k], asset_key) == block_key(out[i + run + k], asset_key)
                   for k in range(run)):
                matched = run
                break
        if matched:
            del out[i + matched:i + 2 * matched]
            removed += matched
        else:
            i += 1
    seen_media = set()
    i = 0
    while i < len(out):
        if out[i].get("block_type") in MEDIA_TYPES:
            key = block_key(out[i], asset_key)
            if key in seen_media:
                del out[i]
                removed += 1
                continue
            seen_media.add(key)
        i += 1
    if not removed:
        return blocks, 0
    return [dict(block, position=index) for index, block in enumerate(out)], removed


def dedupe_options(options: list[dict], asset_key=None) -> tuple[list[dict], int, str | None]:
    """Collapse identical options; refuse to leave fewer than three choices."""
    if len(options) < 2:
        return options, 0, None
    kept: list[dict] = []
    index_by_key: dict[str, int] = {}
    removed = 0
    for option in options:
        key = json.dumps(
            [block_key(block, asset_key) for block in option.get("content") or []],
            ensure_ascii=False,
        )
        if key not in index_by_key:
            index_by_key[key] = len(kept)
            kept.append(dict(option))
        else:
            removed += 1
            if option.get("is_correct"):
                kept[index_by_key[key]]["is_correct"] = True
    if not removed:
        return options, 0, None
    if len(kept) < 3:
        return options, 0, f"would leave {len(kept)} choice(s)"
    return [dict(option, position=index) for index, option in enumerate(kept)], removed, None


def question_label(question: dict) -> str:
    source = question.get("source") or {}
    return str(source.get("original_question_no") or question.get("question_id") or "?")


def question_fingerprint(question: dict, asset_key=None) -> str:
    """Content identity: ignores ids, positions, timestamps and source metadata."""
    options = [
        [
            [block_key(block, asset_key) for block in option.get("content") or []],
            bool(option.get("is_correct")),
        ]
        for option in question.get("mcq_options") or []
    ]
    return json.dumps(
        [
            question.get("type_key"),
            question.get("difficulty"),
            question.get("marks"),
            question.get("part_label"),
            *[
                [block_key(block, asset_key) for block in question.get(slot) or []]
                for slot in FINGERPRINT_SLOTS
            ],
            options,
            [
                [part.get("part_label"), question_fingerprint(part, asset_key)]
                for part in question.get("parts") or []
            ],
        ],
        sort_keys=True,
        ensure_ascii=False,
    )


def dedupe_questions(questions: list[dict], asset_key=None) -> tuple[list[dict], list[dict]]:
    """Drop later exact copies of a question, keeping the first."""
    seen = set()
    kept = []
    removed = []
    for question in questions:
        key = question_fingerprint(question, asset_key)
        if key in seen:
            removed.append(question)
            continue
        seen.add(key)
        kept.append(question)
    return kept, removed


def dedupe_question(question: dict, path: str, findings: dict, asset_key=None) -> None:
    for slot in SLOTS:
        blocks = question.get(slot)
        if isinstance(blocks, list):
            cleaned, removed = dedupe_blocks(blocks, asset_key)
            if removed:
                question[slot] = cleaned
                findings["blocks"].append((f"{path}/{slot}" if slot != "body" else path, removed))

    options = question.get("mcq_options")
    if isinstance(options, list):
        cleaned, removed, skipped = dedupe_options(options, asset_key)
        if removed:
            question["mcq_options"] = cleaned
            findings["options"].append((path, removed))
        elif skipped:
            findings["skipped"].append((path, skipped))

    parts = question.get("parts")
    if isinstance(parts, list):
        for part in parts:
            label = part.get("part_label") or part.get("question_id") or "?"
            dedupe_question(part, f"{path}/{label}", findings, asset_key)
        unique, removed = dedupe_questions(parts, asset_key)
        if removed:
            question["parts"] = unique
            findings["parts"].append((path, len(removed)))


def load(path: Path):
    """Return (payload, zip entries, json entry name, asset_key)."""
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            entries = [(info, archive.read(info.filename)) for info in archive.infolist()]
        for name in JSON_NAMES:
            for info, data in entries:
                if info.filename == name:
                    by_name = {info.filename: data for info, data in entries}
                    asset_names = {}
                    for info in (entry[0] for entry in entries):
                        if info.is_dir() or not info.filename.startswith("assets/"):
                            continue
                        base = info.filename.rsplit("/", 1)[-1]
                        asset_names[base.rsplit(".", 1)[0]] = info.filename
                    cache: dict[str, str] = {}

                    def asset_key(asset_path: str) -> str:
                        if asset_path not in cache:
                            entry_name = asset_names.get(asset_path)
                            cache[asset_path] = (
                                hashlib.sha256(by_name[entry_name]).hexdigest()
                                if entry_name else asset_path
                            )
                        return cache[asset_path]

                    return json.loads(data), entries, name, asset_key
        raise SystemExit(f"no course.json or questions.json inside {path}")
    return json.loads(path.read_text(encoding="utf-8-sig")), None, None, None


def write(path: Path, payload: dict, entries, json_name: str | None) -> None:
    tmp = path.with_name(path.name + ".tmp")
    if entries is None:
        tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    else:
        new_json = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        with zipfile.ZipFile(tmp, "w") as target:
            for info, data in entries:
                target.writestr(info, new_json if info.filename == json_name else data)
    # Windows can hold a freshly written archive briefly (indexer/antivirus).
    for attempt in range(4):
        try:
            tmp.replace(path)
            return
        except PermissionError:
            if attempt == 3:
                raise
            time.sleep(0.5)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("input", nargs="?", type=Path, help="bundle or JSON file to clean")
    parser.add_argument("--write", action="store_true", help="replace the input in place")
    parser.add_argument("--out", type=Path, help="write a copy to this path")
    parser.add_argument("--check", action="store_true", help="report only; exit 1 when anything is found")
    parser.add_argument("--self-test", action="store_true", help="run built-in checks and exit")
    args = parser.parse_args()

    if args.self_test:
        return self_test()
    if not args.input:
        parser.error("an input file is required unless --self-test is used")

    payload, entries, json_name, asset_key = load(args.input)
    if not isinstance(payload.get("questions"), list):
        raise SystemExit(f"{args.input} has no questions array")

    findings = {"blocks": [], "options": [], "parts": [], "questions": [], "skipped": []}
    for question in payload["questions"]:
        dedupe_question(question, "Q" + question_label(question), findings, asset_key)
    unique_questions, removed_questions = dedupe_questions(payload["questions"], asset_key)
    if removed_questions:
        findings["questions"] = [question_label(question) for question in removed_questions]
        payload["questions"] = unique_questions

    for path, count in findings["blocks"]:
        print(f"{path}: removed {count} duplicate block(s)")
    for path, count in findings["options"]:
        print(f"{path}: removed {count} duplicate option(s)")
    for path, count in findings["parts"]:
        print(f"{path}: removed {count} duplicate part(s)")
    for label in findings["questions"]:
        print(f"Q{label}: removed a duplicate question")
    for path, reason in findings["skipped"]:
        print(f"{path}: options NOT deduped ({reason}) - fix the source table or options")
    removed_blocks = sum(count for _, count in findings["blocks"])
    removed_options = sum(count for _, count in findings["options"])
    removed_parts = sum(count for _, count in findings["parts"])
    removed_total_questions = len(findings["questions"])
    touched = len({path for path, _ in findings["blocks"]}
                  | {path for path, _ in findings["options"]}
                  | {path for path, _ in findings["parts"]}) + removed_total_questions
    print(f"Removed {removed_total_questions} duplicate question(s), {removed_parts} duplicate "
          f"part(s), {removed_blocks} duplicate block(s) and {removed_options} duplicate "
          f"option(s) from {touched} question(s); {len(findings['skipped'])} unrepaired.")
    found = (removed_blocks or removed_options or removed_parts or removed_total_questions
             or findings["skipped"])

    if args.check:
        return 1 if found else 0
    if args.out and args.write:
        parser.error("choose either --out or --write, not both")
    output = args.input if args.write else (args.out or args.input.with_name(
        args.input.stem + "-deduped" + args.input.suffix))
    write(output, payload, entries, json_name)
    print(f"Wrote {output}")
    return 0


def self_test() -> int:
    text = lambda value: {"block_type": "text", "content": {"text": value}}

    blocks, removed = dedupe_blocks([text("A"), text("B"), text("B"), text("C")])
    assert [block["content"]["text"] for block in blocks] == ["A", "B", "C"] and removed == 1
    assert [block["position"] for block in blocks] == [0, 1, 2]

    blocks, removed = dedupe_blocks([text("A"), text("B"), text("A"), text("B")])
    assert [block["content"]["text"] for block in blocks] == ["A", "B"] and removed == 2

    blocks, removed = dedupe_blocks([text("A"), text("A"), text("A")])
    assert len(blocks) == 1 and removed == 2

    image = lambda path, alt, caption=None: {
        "block_type": "image",
        "content": {"asset_path": path, "alt_text": alt, "caption": caption},
    }
    blocks, removed = dedupe_blocks([
        text("A"), image("asset_1", "first"), text("B"), image("asset_1", "second"),
    ])
    assert [block["block_type"] for block in blocks] == ["text", "image", "text"] and removed == 1
    assert [block["position"] for block in blocks] == [0, 1, 2]

    different = [image("asset_1", "one"), image("asset_2", "two")]
    blocks, removed = dedupe_blocks(different)
    assert blocks is different and removed == 0

    captioned = [image("asset_1", "one", "before"), image("asset_1", "one", "after")]
    blocks, removed = dedupe_blocks(captioned)
    assert blocks is captioned and removed == 0

    blocks, removed = dedupe_blocks(
        [image("asset_a", "one"), image("asset_b", "two")],
        lambda path: "asset_a" if path == "asset_b" else path,
    )
    assert len(blocks) == 1 and blocks[0]["content"]["asset_path"] == "asset_a" and removed == 1

    options, removed, skipped = dedupe_options([
        {"content": [text("A")], "is_correct": False},
        {"content": [text("B")], "is_correct": False},
        {"content": [text("C")], "is_correct": False},
        {"content": [text("A")], "is_correct": True},
    ])
    assert len(options) == 3 and removed == 1 and skipped is None
    assert options[0]["is_correct"] is True and options[2]["position"] == 2

    original = [{"content": [text("A")]}, {"content": [text("A")]}]
    options, removed, skipped = dedupe_options(original)
    assert options is original and removed == 0 and skipped is not None

    original = [{"content": [text("A")]}, {"content": [text("B")]},
                {"content": [text("A")]}, {"content": [text("B")]}]
    options, removed, skipped = dedupe_options(original)
    assert options is original and removed == 0 and "2 choice" in skipped

    question = {"body": [text("stem"), text("stem")], "parts": [{"body": [text("p"), text("p")]}]}
    findings = {"blocks": [], "options": [], "parts": [], "questions": [], "skipped": []}
    dedupe_question(question, "Q1", findings)
    assert len(question["body"]) == 1 and len(question["parts"][0]["body"]) == 1
    assert len(findings["blocks"]) == 2

    question = {
        "body": [text("stem")],
        "answer": [text("4"), text("4")],
        "solution": [text("because"), text("because")],
        "marking_criteria": [text("1 mark"), text("1 mark")],
    }
    findings = {"blocks": [], "options": [], "parts": [], "questions": [], "skipped": []}
    dedupe_question(question, "Q2", findings)
    assert question["answer"] == [dict(text("4"), position=0)]
    assert question["solution"] == [dict(text("because"), position=0)]
    assert question["marking_criteria"] == [dict(text("1 mark"), position=0)]
    assert len(findings["blocks"]) == 3

    part = lambda label: {"part_label": label, "body": [text("same")], "marks": 1}
    question = {"body": [text("stem")], "parts": [part("a"), part("a"), part("b")]}
    findings = {"blocks": [], "options": [], "parts": [], "questions": [], "skipped": []}
    dedupe_question(question, "Q3", findings)
    assert len(question["parts"]) == 2 and findings["parts"] == [("Q3", 1)]

    original = [
        {"question_id": "q1", "type_key": "short_answer", "marks": 2, "body": [text("same")]},
        {"question_id": "q2", "type_key": "short_answer", "marks": 2, "body": [text("same")]},
        {"question_id": "q3", "type_key": "short_answer", "marks": 3, "body": [text("same")]},
    ]
    kept, removed = dedupe_questions(original)
    assert [q["question_id"] for q in kept] == ["q1", "q3"] and len(removed) == 1
    print("self-test passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
