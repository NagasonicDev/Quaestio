# STEM Figures reference notes

Reference: https://github.com/teacherdotdev/stem-figures (Apache-2.0 code license; the reference project dedicates its own figure contributions and examples to CC0 1.0).

The reference standard that informs Quaestio's inbuilt diagrams is:

- Figures are generated from settings and geometry, not pasted screenshots.
- The output is a self-contained SVG with a real `viewBox`, explicit line/shape/text primitives, accessible labels, and crisp scaling for print.
- Physics defaults to black line art that remains legible in monochrome; colour is optional and never the only distinction.
- Labels are part of the figure object and are positioned near the geometry rather than baked into a raster crop.
- A figure has no dependency on the surrounding page layout; it can be copied, printed, or embedded in another document.
- Generator settings are compact and serialisable, so a paper-import agent can describe a diagram as JSON instead of spending tokens on image extraction, OCR, or base64 assets.

Quaestio intentionally omits the reference app's white `FigureFrame` background because imported question figures must be transparent and sit directly in the question flow. Legacy `diagram` blocks with `asset_path` continue to render as images; a vector `diagram` block is identified by `figure_type` and contains only serialisable settings.
