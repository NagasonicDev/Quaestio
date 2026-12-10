Use the inbuilt vector diagram system whenever the source figure’s geometry and labels are legible enough to reconstruct. Call `stem_figure()` from `scripts/qbx_lib.py` inside the question or stimulus blocks; do not crop or screenshot a reconstructible STEM figure.

```python
from qbx_lib import stem_figure

figure = stem_figure(
    "free_body",
    {"forces": [{"angle": 90, "length": 80, "label": "W"}, {"angle": -90, "length": 80, "label": "N"}]},
    alt_text="A block with weight W downward and normal force N upward.",
)
```

Attach `figure` as a content block in the same way as other `qbx_lib` blocks. The constructor stores a compact `diagram` object; the app renders it as a transparent, background-free SVG object in the question, and no image file or `.qbx` asset packaging is needed.

Supported `figure_type` presets are `triangle`, `vector`, `free_body`, `coordinate_grid`, `circuit`, `wave`, and `custom`. Prefer the smallest settings object that captures the verified source: for example, use `{"a": {"x": 80, "y": 220}, "b": {"x": 400, "y": 220}, "c": {"x": 180, "y": 50}, "a_label": "A", "b_label": "B", "c_label": "C"}` for a triangle, or `{"origin": {"x": 80, "y": 220}, "vector": {"x": 400, "y": 80}, "label": "v"}` for a vector. Use preset-specific settings already supported by `qbx_lib.py`; do not invent properties or silently omit meaningful arrows, labels, axes, components, or values.

Write accurate `alt_text` that describes the visible geometry, labels, directions, and relationships a learner needs to answer the question. Never guess unreadable geometry, values, or labels. If the figure is a photograph, microscope image, shaded/coloured plot, texture-heavy illustration, or otherwise cannot be safely reconstructed as vector geometry, use a packaged asset instead and preserve it with the normal asset block. If the source is incomplete or illegible, tag the question `action_required` and report exactly what needs human review; do not substitute a guessed diagram.
