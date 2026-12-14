import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { MATHEMATICS_CORE_FIGURES } = await import("../src/lib/stemFigures/mathematicsCore.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "mathematics_coordinate_grid",
  "mathematics_number_line",
  "mathematics_double_number_line",
  "mathematics_tape_diagram",
  "mathematics_table_of_values",
  "mathematics_mapping_diagram",
  "mathematics_length_reading",
  "mathematics_protractor",
];

const printPal = stemFigurePalette("print");
const themePal = stemFigurePalette("currentColor");
const BANNED = ["<pattern", "<clipPath", "<mask", "<filter", "<use", "marker-end", "marker-start"];

function assertCommon(svg, t) {
  assert.ok(typeof svg === "string" && svg.length > 0, `${t}: empty output`);
  assert.doesNotMatch(svg, /NaN|Infinity/, `${t}: non-finite token`);
  assert.doesNotMatch(svg, /\d(?:\.\d+)?e[+-]\d/i, `${t}: exponent number`);
  for (const banned of BANNED) assert.ok(!svg.includes(banned), `${t}: banned feature ${banned}`);
}

test("maths-core catalogue is exactly the eight expected types", () => {
  assert.deepEqual(MATHEMATICS_CORE_FIGURES.map((d) => d.type).sort(), [...TYPES].sort());
  for (const def of MATHEMATICS_CORE_FIGURES) {
    assert.equal(def.subject, "mathematics", def.type);
    assert.ok(!/Generator$/.test(def.label), `${def.type}: label ends with Generator`);
  }
});

for (const def of MATHEMATICS_CORE_FIGURES) {
  const t = def.type;
  const w = def.width ?? 480;
  const h = def.height ?? 280;

  test(`${t} renders defaults in print palette with pure-black paints only`, () => {
    const svg = def.render(def.defaults, w, h, printPal);
    assertCommon(svg, t);
    const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
    assert.doesNotMatch(svg, /currentColor/, t);
    assert.doesNotMatch(svg, /var\(--stem-cat/, t);
  });

  test(`${t} renders defaults in theme palette with no pure black`, () => {
    const svg = def.render(def.defaults, w, h, themePal);
    assertCommon(svg, t);
    assert.doesNotMatch(svg, /#000|#111|black/i, t);
  });

  test(`${t} renders from empty settings under both palettes`, () => {
    for (const pal of [printPal, themePal]) {
      const svg = def.render({}, w, h, pal);
      assertCommon(svg, t);
    }
  });

  test(`${t} renders bounded markup at the default authored box`, () => {
    const svg = def.render(def.defaults, 480, 280, printPal);
    assertCommon(svg, t);
  });
}

test("hostile merged settings stay finite for every maths-core type", () => {
  const hostile = {
    from: "1e308", to: "1e308", step: "1e308",
    xFrom: "1e308", xTo: "1e308", xStep: "0",
    yFrom: "-1e308", yTo: "1e308", yStep: "1e-308",
    length: 1e308, start: 1e308, angle: 1e308, intervals: 1e308,
    labelSize: "__proto__", gridlines: "__proto__", markStyle: "__proto__",
    startCap: "__proto__", endCap: "constructor", cap: "__proto__",
    title: "<script>alert(1)</script>", xLabel: "<img src=x onerror=alert(1)>",
    caption: "<script>alert(1)</script>", inputTitle: "<b>x</b>",
    rule: "y=<script>alert(1)</script>", list: "1e308,1e308",
    equations: Array.from({ length: 600 }, () => ({ text: "y=<script>1e308</script>", color: "__proto__", line: "constructor", arrows: "__proto__" })),
    tapes: Array.from({ length: 600 }, () => ({ name: "<script>x</script>", group: 1e308, parts: Array.from({ length: 600 }, () => ({ label: "1e308", mode: "__proto__", shade: "constructor" })) })),
    braces: Array.from({ length: 600 }, () => ({ side: "__proto__", tape: 1e308, from: -1e308, to: 1e308, label: "<script>x</script>", mode: "__proto__", style: "constructor", shade: "__proto__" })),
    sizes: Array.from({ length: 600 }, () => ({ label: "__proto__", size: "1e308" })),
    lines: Array.from({ length: 600 }, () => ({ label: "<script>x</script>", start: "1e308", step: "0", format: "__proto__", shows: "__proto__" })),
    marked: [1e308, "__proto__", -1],
    rows: Array.from({ length: 600 }, () => ({ name: "<script>x</script>", cells: [{ value: "1e308", error: "" }] })),
    blanks: ["x999", "__proto__"],
    inputs: "<script>1</script>,2,3", outputs: "4,5,6",
    arrows: [{ from: "__proto__", to: "constructor" }],
    p1: "<script>", text1: "<script>alert(1)</script>",
  };
  for (const def of MATHEMATICS_CORE_FIGURES) {
    for (const pal of [printPal, themePal]) {
      let svg;
      assert.doesNotThrow(() => { svg = def.render({ ...def.defaults, ...hostile }, def.width ?? 480, def.height ?? 280, pal); }, def.type);
      assertCommon(svg, def.type);
      assert.doesNotMatch(svg, /<script/i, `${def.type}: unescaped script`);
    }
  }
});
