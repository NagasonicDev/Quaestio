import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { esc, num, text, list, resolvePaint, lineEl, arrowEl, label } = await import("../src/lib/stemFigures/shared.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const printPal = stemFigurePalette("print");
const currentColorPal = stemFigurePalette("currentColor");

test("sanitizers escape, bound numbers, truncate text and cap lists", () => {
  assert.equal(esc("<a>"), "&lt;a&gt;");
  assert.equal(num("x", 5, 0, 10), 5);
  assert.equal(num(999, 5, 0, 10), 10);
  assert.ok(text("a".repeat(500), "").length <= 400);
  assert.deepEqual(list([1, 2, 3], 2), [1, 2]);
});

test("resolvePaint remaps pure black/white per palette mode and keeps safe colours", () => {
  assert.equal(resolvePaint("#000", printPal, "ink"), "#000000");
  assert.equal(resolvePaint("#111111", currentColorPal, "ink"), "currentColor");
  assert.equal(resolvePaint("#5b4a8a", printPal, "ink"), "#000000"); // print forces pure black
  assert.equal(resolvePaint("#5b4a8a", currentColorPal, "ink"), "#5b4a8a"); // theme keeps explicit colour
  assert.equal(resolvePaint("#ffffff", currentColorPal, "ink"), "currentColor");
  assert.equal(resolvePaint("#ffffff", printPal, "ink", "fill"), "#ffffff"); // white fill knockout only
  assert.equal(resolvePaint("#ffffff", printPal, "ink"), "#000000"); // white stroke is black in print
  assert.equal(resolvePaint("rgb(0, 0, 0)", currentColorPal, "ink"), "currentColor");
  assert.equal(resolvePaint("rgb(255, 255, 255)", currentColorPal, "ink"), "currentColor");
});

test("arrowEl emits a polygon arrowhead and no markers; print palette is pure black", () => {
  const svg = arrowEl(0, 0, 100, 0, printPal);
  assert.match(svg, /<polygon/);
  assert.doesNotMatch(svg, /marker-end/);
  assert.match(svg, /#000000/);
  assert.doesNotMatch(svg, /#211925/);
  assert.match(lineEl(0, 0, 10, 0, printPal, { opacity: 0.4 }), /opacity="0\.4"/);
});

test("label escapes text and paints with the palette ink", () => {
  const printed = label("<b>", 10, 10, printPal);
  assert.match(printed, /&lt;b&gt;/);
  assert.match(printed, /#000000/);
  assert.doesNotMatch(printed, /#211925/);
  assert.match(label("x", 10, 10, currentColorPal), /currentColor/);
});
