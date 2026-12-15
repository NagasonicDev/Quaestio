import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { normalizeStemFigure, stemFigureSvg, stemFigureTypeOptions } = await import("../src/lib/stemFigures.ts");

test("normalizes compact settings into bounded transparent SVG", () => {
  const svg = stemFigureSvg({ figure_type: "triangle", settings: { width: 99999, height: 1 }, alt_text: "Triangle" });
  assert.match(svg, /viewBox="0 0 1600 80"/);
  assert.doesNotMatch(svg, /<rect[^>]+fill="white"/i);
  assert.match(svg, /aria-label="Triangle"/);
});

test("renders representative physics and custom figures", () => {
  const body = stemFigureSvg({ figure_type: "free_body", settings: { forces: [{ angle: -90, length: 80, label: "N" }] }, alt_text: "block" });
  assert.match(body, /<polygon/);
  assert.doesNotMatch(body, /marker-end/);
  const custom = stemFigureSvg({ figure_type: "custom", settings: { elements: [{ type: "text", x: 10, y: 20, text: "<unsafe>" }] } });
  assert.match(custom, /&lt;unsafe&gt;/);
  assert.doesNotMatch(custom, /<unsafe>/);
});

test("default print mode paints pure black with no theme tokens", () => {
  const svg = stemFigureSvg({ figure_type: "triangle" });
  assert.match(svg, /#000000/);
  assert.doesNotMatch(svg, /#111/);
  assert.doesNotMatch(svg, /currentColor/);
  assert.doesNotMatch(svg, /var\(--stem-cat/);
  assert.doesNotMatch(svg, /<defs/);
});

test("currentColor mode uses theme ink", () => {
  const svg = stemFigureSvg({ figure_type: "triangle" }, { mode: "currentColor" });
  assert.match(svg, /currentColor/);
  assert.doesNotMatch(svg, /#000000/);
});

test("custom primitive with from/to renders a line", () => {
  const svg = stemFigureSvg({ figure_type: "custom", settings: { elements: [{ type: "line", from: { x: 1, y: 2 }, to: { x: 3, y: 4 } }] } });
  assert.match(svg, /<line x1="1" y1="2" x2="3" y2="4"/);
});

test("mathematics_circle angle shade paints a sector only when shade is set", () => {
  const base = {
    points: [
      { id: "p1", name: "", dir: "25", dist: "1" },
      { id: "p2", name: "", dir: "335", dist: "1" },
    ],
    lines: [
      { id: "l1", kind: "join", a: "o", b: "p1", label: "none", text: "" },
      { id: "l2", kind: "join", a: "o", b: "p2", label: "none", text: "" },
    ],
  };
  const shaded = stemFigureSvg({ figure_type: "mathematics_circle", settings: { ...base, angles: { "o@l2+~l1+": { label: "none", text: "", mark: "none", shade: 1 } } } });
  const plain = stemFigureSvg({ figure_type: "mathematics_circle", settings: { ...base, angles: { "o@l2+~l1+": { label: "none", text: "", mark: "none", shade: 0 } } } });
  assert.match(shaded, /<path d="M[\d.]+,[\d.]+ L[\d.]+,[\d.]+ A[\d.]+,[\d.]+ 0 0 0 [\d.]+,[\d.]+ Z"[^>]*fill-opacity="0\.14"/);
  assert.doesNotMatch(plain, /fill-opacity="0\.14"/);
});

test("mathematics_circle segment shade fills the chord-arc region only when segments are set", () => {
  const base = {
    points: [
      { id: "p1", name: "X", dir: "180", dist: "1" },
      { id: "p2", name: "Z", dir: "0", dist: "1" },
      { id: "p3", name: "Y", dir: "60", dist: "1" },
    ],
    lines: [
      { id: "l1", kind: "join", a: "p1", b: "p3", label: "none", text: "" },
      { id: "l2", kind: "join", a: "p3", b: "p2", label: "none", text: "" },
    ],
  };
  const shaded = stemFigureSvg({ figure_type: "mathematics_circle", settings: { ...base, segments: [{ a: "p1", b: "p3", mid: 120, shade: 1 }, { a: "p3", b: "p2", mid: 30, shade: 1 }] } });
  const plain = stemFigureSvg({ figure_type: "mathematics_circle", settings: base });
  assert.equal((shaded.match(/fill-opacity="0\.14"/g) || []).length, 2);
  assert.match(shaded, /<path d="M[\d.]+,[\d.]+(?: L[\d.]+,[\d.]+)+Z"[^>]*fill-opacity="0\.14"[^>]*stroke="none"/);
  assert.doesNotMatch(plain, /fill-opacity="0\.14"/);
  assert.doesNotMatch(shaded, /NaN|undefined/);
});

test("normalization clamps small dimensions and defaults to 480x280", () => {
  const clamped = normalizeStemFigure({ figure_type: "triangle", settings: { width: 100, height: 60 } });
  assert.equal(clamped.width, 120);
  assert.equal(clamped.height, 80);
  const defaults = normalizeStemFigure({ figure_type: "triangle" });
  assert.equal(defaults.width, 480);
  assert.equal(defaults.height, 280);
});

test("hostile settings cannot leak colours, script, huge numbers or NaN into any type", () => {
  const hostile = {
    color: "#ff0000", fill: "#ffffff", stroke: "rgb(0,0,0)",
    label: "<script>alert(1)</script>" + "x".repeat(5000),
    a_label: "<img src=x onerror=alert(1)>", dynamicLabel: "<b>boom</b>",
    elements: [
      { type: "circle", cx: 1e308, cy: -1e308, r: 5, fill: "#ffffff", color: "red", label: "<svg onload=alert(1)>" },
      { type: "rect", x: 1e308, y: 0, width: 1e308, height: 10, color: "#00ff00" },
      { type: "text", x: 10, y: 10, text: "<script>alert(1)</script>", color: "#123456" },
    ],
    forces: [{ angle: 1e308, length: 1e308, label: "<script>x</script>" }],
  };
  for (const { type } of stemFigureTypeOptions()) {
    const printed = stemFigureSvg({ figure_type: type, settings: hostile });
    assert.doesNotMatch(printed, /#ff0000|#00ff00|#123456|rgb\(|hsl\(/i, `${type} print paints`);
    assert.doesNotMatch(printed, /<script|<img|<svg onload/i, `${type} print markup`);
    assert.doesNotMatch(printed, /NaN|Infinity|\d+e\+/i, `${type} print numbers`);
    const themed = stemFigureSvg({ figure_type: type, settings: hostile }, { mode: "currentColor" });
    assert.doesNotMatch(themed, /#000000|#111111|rgb\(0|black/i, `${type} theme paints`);
    assert.doesNotMatch(themed, /NaN|Infinity|\d+e\+/i, `${type} theme numbers`);
  }
});

test("coordinate grid bounded region between curve and axis fills only the bounded part", () => {
  const base = { xFrom: "0", xTo: "3", xStep: "1", yFrom: "0", yTo: "5", yStep: "1" };
  const hatched = stemFigureSvg({ figure_type: "mathematics_coordinate_grid", settings: { ...base, equations: [{ text: "y<=x^2, y>=0, x>=0, x<=2", fill: "hatch" }] }, alt_text: "bounded" });
  assert.match(hatched, /opacity="0\.06"/, "hatched bounded region polygon");
  assert.doesNotMatch(hatched, /NaN|Infinity/);
  const lens = stemFigureSvg({ figure_type: "mathematics_coordinate_grid", settings: { ...base, equations: [{ text: "y<=x^2, y>=x", fill: "tint" }] }, alt_text: "lens" });
  assert.match(lens, /opacity="0\.16"/, "lens between curve and line polygon");
  assert.doesNotMatch(lens, /NaN|Infinity/);
  const plain = stemFigureSvg({ figure_type: "mathematics_coordinate_grid", settings: { ...base, equations: [{ text: "y=x^2" }] }, alt_text: "plain curve" });
  assert.doesNotMatch(plain, /opacity="0\.(06|16)"/, "plain curve has no region fill");
});

test("normalization defaults unknown types to custom and preserves captions", () => {
  const figure = normalizeStemFigure({ figure_type: "not-a-preset", caption: "A figure" });
  assert.equal(figure.figure_type, "custom");
  assert.equal(figure.caption, "A figure");
  assert.equal(figure.width, 480);
});
