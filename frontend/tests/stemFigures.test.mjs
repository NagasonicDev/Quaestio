import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { normalizeStemFigure, stemFigureSvg } = await import("../src/lib/stemFigures.ts");

test("normalizes compact settings into bounded transparent SVG", () => {
  const svg = stemFigureSvg({ figure_type: "triangle", settings: { width: 99999, height: 1 }, alt_text: "Triangle" });
  assert.match(svg, /viewBox="0 0 1600 80"/);
  assert.doesNotMatch(svg, /<rect[^>]+fill="white"/i);
  assert.match(svg, /aria-label="Triangle"/);
});

test("renders representative physics and custom figures", () => {
  const body = stemFigureSvg({ figure_type: "free_body", settings: { forces: [{ angle: -90, length: 80, label: "N" }] }, alt_text: "block" });
  assert.match(body, /marker-end="url\(#stem-arrow\)"/);
  const custom = stemFigureSvg({ figure_type: "custom", settings: { elements: [{ type: "text", x: 10, y: 20, text: "<unsafe>" }] } });
  assert.match(custom, /&lt;unsafe&gt;/);
  assert.doesNotMatch(custom, /<unsafe>/);
});

test("normalization defaults unknown types to custom and preserves captions", () => {
  const figure = normalizeStemFigure({ figure_type: "not-a-preset", caption: "A figure" });
  assert.equal(figure.figure_type, "custom");
  assert.equal(figure.caption, "A figure");
  assert.equal(figure.width, 480);
});
