"""Focused regression tests for the course skill renderer."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skill_render import render_skill_markdown, skill_substitutions  # noqa: E402


def test_generated_skill_teaches_vector_diagrams() -> None:
    markdown = render_skill_markdown(skill_substitutions(
        course_name="Demo Physics",
        course_id="demo-physics",
        question_types=["short_answer"],
        difficulty_levels=[{"level": 1, "label": "Introductory"}],
        tags=["mechanics"],
        allow_multi_classification=True,
        node_rows=[{"name": "Mechanics", "level_index": 0}],
        instructions_markdown="Use the Demo Physics syllabus.",
    ))
    assert "stem_figure()" in markdown
    assert "free_body" in markdown
    for preset in ("triangle", "vector", "coordinate_grid", "circuit", "wave", "custom"):
        assert preset in markdown
    assert '"forces":' in markdown
    assert "accurate `alt_text`" in markdown
    assert "packaged asset" in markdown
    assert "action_required" in markdown
    for phrase in (
        "source ledger",
        "shared stem",
        "control character",
        "recursive tree",
        "Find all roots of $P(z)$",
    ):
        assert phrase.lower() in markdown.lower(), phrase
    assert "{{STEM_DIAGRAM_GUIDE}}" not in markdown
    assert not any(line.startswith("{{") for line in markdown.splitlines())


def test_shared_guide_is_present_and_non_empty() -> None:
    from skill_render import COMMON_SKILL_DIR, STEM_GUIDE_NAME, stem_diagram_guide

    guide_path = COMMON_SKILL_DIR / STEM_GUIDE_NAME
    assert guide_path.is_file()
    assert stem_diagram_guide().strip() == guide_path.read_text(encoding="utf-8").strip()


def test_workflow_keeps_import_guardrails() -> None:
    from skill_render import workflow_text

    workflow = workflow_text().lower()
    for phrase in ("source ledger", "shared stem", "control characters", "recursive tree", "unrelated parts"):
        assert phrase in workflow, phrase


if __name__ == "__main__":
    test_generated_skill_teaches_vector_diagrams()
    test_shared_guide_is_present_and_non_empty()
    test_workflow_keeps_import_guardrails()
    print("ok skill renderer tests")
