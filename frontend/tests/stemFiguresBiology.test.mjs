import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { BIOLOGY_FIGURES } = await import("../src/lib/stemFigures/biology.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "biology_population_growth",
  "biology_punnett_square",
  "biology_pedigree",
  "biology_cladogram",
  "biology_predator_prey",
  "biology_enzyme_activity",
  "biology_dna_protein_synthesis",
  "biology_photosynthesis_rate",
  "biology_osmosis",
  "biology_gel_electrophoresis",
  "biology_micropipette_reading",
];
const byType = new Map(BIOLOGY_FIGURES.map((d) => [d.type, d]));

test("biology catalogue is exactly the 11 live types", () => {
  assert.deepEqual(BIOLOGY_FIGURES.map((d) => d.type).sort(), [...TYPES].sort());
  for (const d of BIOLOGY_FIGURES) {
    assert.equal(d.subject, "biology", d.type);
    assert.ok(d.label && d.label.length > 0, d.type);
    assert.ok(d.defaults && typeof d.defaults === "object", d.type);
    assert.equal(typeof d.render, "function", d.type);
  }
});

const render = (def, settings, mode) =>
  def.render(settings, def.width ?? 480, def.height ?? 280, stemFigurePalette(mode));
const BANNED = ["<pattern", "<clipPath", "marker-end", "<mask", "<filter", "<use"];

for (const t of TYPES) {
  const def = byType.get(t);
  test(`${t} renders non-empty from defaults and {} in print mode, pure black only`, () => {
    for (const settings of [def.defaults, {}]) {
      const svg = render(def, settings, "print");
      assert.ok(typeof svg === "string" && svg.length > 0, t);
      const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
      for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
      // Print contract: white survives only as a FILL knockout — every stroke is black or none.
      const strokes = [...svg.matchAll(/stroke="([^"]*)"/g)].map((m) => m[1].toLowerCase());
      for (const st of strokes) assert.ok(st === "#000000" || st === "none", `${t}: unexpected stroke ${st}`);
      assert.doesNotMatch(svg, /stroke:\s*#ffffff/i, `${t}: white stroke via style`);
      assert.doesNotMatch(svg, /currentColor/);
      assert.doesNotMatch(svg, /var\(--stem-cat/);
      for (const banned of BANNED) assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${t}: banned ${banned}`);
      assert.doesNotMatch(svg, /NaN|Infinity/);
    }
  });

  test(`${t} renders non-empty from defaults and {} in theme mode, no pure black`, () => {
    for (const settings of [def.defaults, {}]) {
      const svg = render(def, settings, "currentColor");
      assert.ok(typeof svg === "string" && svg.length > 0, t);
      assert.doesNotMatch(svg, /#000|#111|black/i, t);
      assert.doesNotMatch(svg, /stroke="#ffffff"/i, `${t}: white stroke in theme`);
      assert.doesNotMatch(svg, /stroke:\s*#ffffff/i, `${t}: white stroke via style in theme`);
      assert.doesNotMatch(svg, /NaN|Infinity/);
      for (const banned of BANNED) assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${t}: banned ${banned}`);
    }
  });
}

test("variant renders that used white halo strokes keep print strokes black/none", () => {
  const variants = [
    ["biology_predator_prey", { data: "census", peaks: true, lag: true, cycle: true }],
    ["biology_predator_prey", { view: "phase", data: "census" }],
    ["biology_predator_prey", { view: "phase" }],
    ["biology_photosynthesis_rate", { points: "on", letters: true }],
    ["biology_photosynthesis_rate", { points: "only", graph: "temperature", letters: true }],
    ["biology_photosynthesis_rate", { graph: "gases", points: "on" }],
    ["biology_osmosis", { scene: "beaker" }],
    ["biology_osmosis", { scene: "utube" }],
    ["biology_osmosis", { scene: "plant", view: "both" }],
    ["biology_enzyme_activity", { graph: "substrate", show1: true, show2: true, show3: true, markKm: true }],
  ];
  for (const [t, extra] of variants) {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, { ...def.defaults, ...extra }, mode);
      assert.ok(svg.length > 0, `${t} variant ${mode}`);
      const strokes = [...svg.matchAll(/stroke="([^"]*)"/g)].map((m) => m[1].toLowerCase());
      if (mode === "print") for (const st of strokes) assert.ok(st === "#000000" || st === "none", `${t}: unexpected stroke ${st}`);
      assert.doesNotMatch(svg, /stroke="#ffffff"/i, `${t} variant ${mode}`);
      assert.doesNotMatch(svg, /stroke:\s*#ffffff/i, `${t} variant ${mode}`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} variant ${mode}`);
    }
  }
});

test("pedigree default family is deterministic across renders", () => {
  const def = byType.get("biology_pedigree");
  const a = render(def, def.defaults, "print");
  const b = render(def, def.defaults, "print");
  assert.equal(a, b);
});

test("hostile settings are escaped and stay finite for every biology type", () => {
  const hostile = JSON.parse(`{
    "__proto__": "<script>alert(1)</script>",
    "constructor": "<script>alert(2)</script>",
    "title": "<script>alert(3)</script>",
    "titleMode": "text",
    "xTitle": "<script>alert(4)</script>",
    "yTitle": "<script>alert(5)</script>",
    "xTitleMode": "text",
    "yTitleMode": "text",
    "y2Title": "<script>alert(6)</script>",
    "pxTitle": "<script>alert(7)</script>",
    "pyTitle": "<script>alert(8)</script>",
    "seq": "<script>alert(9)</script>TTTT",
    "parents": "<script>alert(10)</script>",
    "names": "<script>alert(11)</script>:x",
    "preyName": "<script>alert(12)</script>",
    "predatorName": "<script>alert(13)</script>",
    "name1": "<script>alert(14)</script>",
    "name2": "<script>alert(15)</script>",
    "name3": "<script>alert(16)</script>",
    "show1": true, "show2": true, "show3": true,
    "organism": "<script>alert(17)</script>",
    "family": "<script>alert(18)</script>",
    "membrane": "<script>alert(19)</script>",
    "question": "<script>alert(20)</script>",
    "codingName": "<script>alert(21)</script>",
    "n0": 1e308, "r": 1e308, "k": 1e308, "lag": 1e308, "span": 1e308,
    "prey": 1e308, "predators": 1e308, "alpha": 1e308, "beta": 1e308, "gamma": 1e308, "delta": 1e308,
    "period": 1e308, "volume": 1e308, "km": 1e308, "strength": 1e308, "seed": 1e308,
    "in1": 1e308, "out1": 1e308, "in2": 1e308, "out2": 1e308, "in3": 1e308, "out3": 1e308,
    "xFrom": "1e308", "xTo": "1e308", "xStep": "1e308", "yFrom": "1e308", "yTo": "1e308", "yStep": "1e308",
    "y2From": "1e308", "y2To": "1e308", "y2Step": "1e308",
    "blanks": 1e308, "mistakes": 1e308, "generations": 1e308,
    "mode": "__proto__", "model": "__proto__", "graph": "__proto__", "graphs": "__proto__",
    "cross": "__proto__", "dominance": "__proto__", "enzyme1": "__proto__", "enzyme2": "constructor",
    "gel": "__proto__", "scene": "__proto__", "style": "__proto__", "letter": "__proto__",
    "shade": "__proto__", "size1": "__proto__", "shade1": "__proto__", "charge1": "__proto__",
    "answerKey": true
  }`);
  hostile.lanes = Array.from({ length: 1000 }, (_, i) => ({ type: "sample", id: i + 1, label: "<script>x</script>", bands: "1e308, <script>y</script>".repeat(50) }));
  hostile.tree = { trait: "<script>z</script>", children: Array.from({ length: 600 }, () => ({ name: "<script>w</script>" })) };
  for (const t of TYPES) {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, { ...def.defaults, ...hostile }, mode);
      assert.ok(typeof svg === "string" && svg.length > 0, `${t} ${mode}`);
      assert.doesNotMatch(svg, /<script/i, `${t} ${mode}: unescaped markup`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} ${mode}`);
      assert.doesNotMatch(svg, /\d(?:\.\d+)?e[+-]\d+/i, `${t} ${mode}: exponent leaked`);
    }
  }
});
