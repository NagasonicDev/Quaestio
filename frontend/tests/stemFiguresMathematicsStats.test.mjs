import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { MATHEMATICS_STATS_FIGURES } = await import("../src/lib/stemFigures/mathematicsStats.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const printPal = stemFigurePalette("print");
const themePal = stemFigurePalette("currentColor");
const BANNED = ["<pattern", "<clipPath", "<mask", "<filter", "<use", "marker-end", "marker-start"];

function render(def, settings, pal) {
  return def.render(settings, def.width ?? 480, def.height ?? 280, pal);
}

for (const def of MATHEMATICS_STATS_FIGURES) {
  test(`${def.type}: defaults and {} render non-empty under both palettes`, () => {
    assert.equal(def.subject, "mathematics", def.type);
    assert.ok(!/Generator$/.test(def.label), def.type);
    for (const pal of [printPal, themePal]) {
      for (const settings of [def.defaults, {}]) {
        const svg = render(def, settings, pal);
        assert.ok(typeof svg === "string" && svg.trim().length > 40, `${def.type}: empty render`);
        assert.ok(!svg.includes("<svg"), `${def.type}: renderer must return inner markup only`);
      }
    }
  });

  test(`${def.type}: print mode uses only #000000/#ffffff paints, no banned features`, () => {
    for (const settings of [def.defaults, {}]) {
      const svg = render(def, settings, printPal);
      const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
      for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${def.type}: unexpected hex ${hex}`);
      assert.doesNotMatch(svg, /currentColor/, def.type);
      assert.doesNotMatch(svg, /var\(--stem-cat/, def.type);
      for (const banned of BANNED) assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${def.type}: ${banned}`);
    }
  });

  test(`${def.type}: theme mode contains no pure black`, () => {
    for (const settings of [def.defaults, {}]) {
      const svg = render(def, settings, themePal);
      assert.doesNotMatch(svg, /#000000|#000\b|#111\b|black/i, def.type);
    }
  });

  test(`${def.type}: default render keeps text x inside the box`, () => {
    const svg = render(def, def.defaults, printPal);
    const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= (def.width ?? 480), `${def.type}: text x=${x}`);
  });
}

test("hostile settings produce no NaN/Infinity/exponents and no script markup", () => {
  const hostile = {
    rows: Array.from({ length: 600 }, (_, i) => ({
      name: `<script>alert(${i})</script>`,
      cells: [{ value: "1e308", error: "__proto__" }, { value: "NaN", error: "Infinity" }],
      text: "1e308,__proto__,<script>",
      outcomes: ["<b>H</b>", "1e308"],
      probs: [["1e308", "__proto__"]],
    })),
    data: "<script>alert(1)</script>,1e308,NaN,Infinity,__proto__;".repeat(40),
    data2: "1e308;1e-308;<script>",
    columns: Array.from({ length: 600 }, (_, i) => `<script>${i}</script>`),
    fills: Array.from({ length: 600 }, () => "__proto__"),
    sectorLabels: Array.from({ length: 600 }, () => "__proto__"),
    regions: Array.from({ length: 600 }, () => ({
      kind: "__proto__", by: "area", a: "1e308", b: "Infinity", area: "percent", bounds: "z", fill: "__proto__",
    })),
    marks: Array.from({ length: 600 }, () => ({ at: "1e308", label: "__proto__", text: "<script>x</script>" })),
    readings: Array.from({ length: 600 }, () => ({ kind: "percentile", at: "1e308", show: "value" })),
    stages: Array.from({ length: 40 }, () => ({
      title: "<script>t</script>", outcomes: Array.from({ length: 40 }, () => "1e308"), same: false,
      probs: Array.from({ length: 40 }, () => Array.from({ length: 40 }, () => "1e308")),
    })),
    values: [{ a: 1 }, "<script>5</script>", "1e308"],
    shaded: Array.from({ length: 600 }, () => "__proto__"),
    blanks: ["p1e308", "__proto__"],
    mean: "1e308", sd: "1e308", ticks: "1e308,Infinity,__proto__",
    from: "1e308", to: "-1e308", step: "0", xFrom: "1e308", xTo: "-1e308", xStep: "-1",
    yFrom: "1e308", yTo: "Infinity", yStep: "0", binStart: "1e308", binWidth: "1e-308",
    lowest: "1e308", total: "1e308", grand: "1e308", rowTotals: ["1e308"], columnTotals: ["__proto__"],
    title: "<script>alert(1)</script>", titleMode: "__proto__", axisTitle: "<script>x</script>",
    xTitle: "<img src=x onerror=alert(1)>", yTitle: "';DROP TABLE--",
    categoryTitle: "<script>c</script>", valueTitle: "<script>v</script>",
    columnTitle: "<script>ct</script>", rowTitle: "<script>rt</script>",
    name: "<script>n</script>", name2: "<script>n2</script>", nameA: "<script>A</script>",
    startCap: "__proto__", endCap: "constructor", labelSize: "__proto__",
    look: "__proto__", fill: "__proto__", shade: "__proto__", gridStyle: "__proto__",
    every: 1e308, xEvery: "Infinity", yEvery: null, places: 1e308, reach: 1e308,
    keyValue: "1e308,__proto__", keyUnit: "<script>u</script>", errorNote: "<script>e</script>",
    universeList: "1-999999999", listA: "1e308,__proto__", listB: "<script>",
    line: "y=1e308x+__proto__", boxCount: "1e308",
  };
  for (const def of MATHEMATICS_STATS_FIGURES) {
    for (const pal of [printPal, themePal]) {
      for (const settings of [{ ...def.defaults, ...hostile }, hostile, {}]) {
        const svg = render(def, settings, pal);
        assert.ok(svg.trim().length > 0, def.type);
        assert.doesNotMatch(svg, /<script/i, def.type);
        assert.doesNotMatch(svg, /NaN|Infinity/, def.type);
        const noText = svg.replace(/<text[^>]*>[\s\S]*?<\/text>/g, "");
        assert.doesNotMatch(noText, /\d(?:\.\d+)?e[+-]?\d/i, `${def.type}: exponent in numeric output`);
        assert.doesNotMatch(noText, /NaN|Infinity/, def.type);
      }
    }
  }
});

test("mathematics stats catalogue has exactly the twelve expected types", () => {
  assert.deepEqual(
    MATHEMATICS_STATS_FIGURES.map((d) => d.type).sort(),
    [
      "mathematics_bar_graph",
      "mathematics_box_plot",
      "mathematics_cumulative_frequency",
      "mathematics_dot_plot",
      "mathematics_histogram",
      "mathematics_normal_curve",
      "mathematics_pie_chart",
      "mathematics_scatter_plot",
      "mathematics_stem_and_leaf",
      "mathematics_tree_diagram",
      "mathematics_two_way_table",
      "mathematics_venn_diagram",
    ].sort(),
  );
});
