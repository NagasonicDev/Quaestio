import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { stemFigurePalette, STEM_PRINT_INK, STEM_CATEGORICAL_LIGHT, STEM_CATEGORICAL_DARK } = await import("../src/lib/stemFigures/palette.ts");

test("print palette is pure black", () => {
  const palette = stemFigurePalette("print");
  assert.equal(palette.mode, "print");
  assert.equal(STEM_PRINT_INK, "#000000");
  assert.equal(palette.ink, "#000000");
  assert.equal(palette.muted, "#000000");
  assert.equal(palette.accent, "#000000");
  assert.deepEqual(palette.categorical, ["#000000", "#000000", "#000000", "#000000", "#000000", "#000000"]);
});

test("theme categorical constants unchanged", () => {
  assert.deepEqual(STEM_CATEGORICAL_LIGHT, ["#5b4a8a", "#1f7a6d", "#b45309", "#5c7a3a", "#9d4e6e", "#38618c"]);
  assert.deepEqual(STEM_CATEGORICAL_DARK, ["#a78bca", "#5ec2b0", "#e8a04c", "#a3c47a", "#e08bb0", "#7ba7d9"]);
});

test("currentColor palette uses currentColor and stem-cat vars", () => {
  const palette = stemFigurePalette("currentColor");
  assert.equal(palette.mode, "currentColor");
  assert.equal(palette.ink, "currentColor");
  assert.equal(palette.muted, "currentColor");
  assert.equal(palette.accent, "var(--primary)");
  assert.equal(palette.categorical.length, 6);
  for (const value of palette.categorical) {
    assert.match(value, /^var\(--stem-cat-\d\)$/);
  }
  assert.deepEqual(palette.categorical, [
    "var(--stem-cat-1)",
    "var(--stem-cat-2)",
    "var(--stem-cat-3)",
    "var(--stem-cat-4)",
    "var(--stem-cat-5)",
    "var(--stem-cat-6)",
  ]);
});

test("index.css defines --stem-cat-1..6 in both themes", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
  for (let n = 1; n <= 6; n++) {
    const hits = css.match(new RegExp(`--stem-cat-${n}:`, "g")) ?? [];
    assert.ok(hits.length >= 2, `--stem-cat-${n} defined in light and dark`);
  }
});

test("default mode is print and overrides merge last", () => {
  assert.equal(stemFigurePalette().mode, "print");
  const palette = stemFigurePalette("print", { ink: "#111111" });
  assert.equal(palette.ink, "#111111");
  assert.equal(palette.muted, "#000000");
});
