import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { CHEMISTRY_GRAPHS_FIGURES } = await import("../src/lib/stemFigures/chemistryGraphs.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "chemistry_titration_curve",
  "chemistry_heating_cooling_curve",
  "chemistry_phase_diagram",
  "chemistry_potential_energy_diagram",
  "chemistry_bond_energy_curve",
  "chemistry_equilibrium_graph",
  "chemistry_half_life_graph",
  "chemistry_rate_law_graphs",
];

const byType = new Map(CHEMISTRY_GRAPHS_FIGURES.map((d) => [d.type, d]));
const BANNED = ["<pattern", "<clipPath", "marker-end", "<mask", "<filter", "<use"];

for (const t of TYPES) {
  const def = byType.get(t);
  test(`${t} is registered for chemistry with defaults`, () => {
    assert.ok(def, t);
    assert.equal(def.subject, "chemistry");
    assert.ok(typeof def.label === "string" && def.label.length > 0);
    assert.ok(def.defaults && typeof def.defaults === "object");
  });

  for (const mode of ["print", "currentColor"]) {
    test(`${t} renders non-empty from defaults and {} in ${mode} mode`, () => {
      const palette = stemFigurePalette(mode);
      for (const settings of [def.defaults, {}]) {
        const inner = def.render(settings, 480, 280, palette);
        assert.ok(typeof inner === "string" && inner.trim().length > 0, `${t}/${mode}`);
        assert.ok(!inner.includes("<svg"), `${t}/${mode}: inner svg only`);
        for (const banned of BANNED) assert.doesNotMatch(inner, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${t}/${mode}: ${banned}`);
      }
    });
  }

  test(`${t} print output uses only pure-black/white hex paints`, () => {
    const inner = def.render(def.defaults, 480, 280, stemFigurePalette("print"));
    const hexes = [...inner.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
    assert.doesNotMatch(inner, /currentColor/);
    assert.doesNotMatch(inner, /var\(--stem-cat/);
    const innerEmpty = def.render({}, 480, 280, stemFigurePalette("print"));
    const hexesEmpty = [...innerEmpty.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexesEmpty) assert.ok(hex === "#000000" || hex === "#ffffff", `${t} {}: unexpected hex ${hex}`);
  });

  test(`${t} theme output has no pure black`, () => {
    const inner = def.render(def.defaults, 480, 280, stemFigurePalette("currentColor"));
    assert.doesNotMatch(inner, /#000|#111|black/i);
    const innerEmpty = def.render({}, 480, 280, stemFigurePalette("currentColor"));
    assert.doesNotMatch(innerEmpty, /#000|#111|black/i);
  });
}

test("tiny valid values render without exponent notation", () => {
  const phase = byType.get("chemistry_phase_diagram");
  const inner = phase.render({ ...phase.defaults, substance: "custom", tripleP: 1e-7, tripleT: 1e-7 }, 480, 280, stemFigurePalette("print"));
  assert.doesNotMatch(inner, /\d[eE][+-]?\d/);
  assert.match(inner, /0\.0000001 atm/);
  assert.match(inner, /0\.0000001 °C/);
  const texts = [...inner.matchAll(/>([^<]*)</g)].map((m) => m[1]).join(" ");
  assert.doesNotMatch(texts, /e[+-]?\d+/);

  const titr = byType.get("chemistry_titration_curve");
  const inner2 = titr.render({ ...titr.defaults, xFrom: "0", xTo: "0.000005", xStep: "0.0000001" }, 480, 280, stemFigurePalette("currentColor"));
  assert.doesNotMatch(inner2, /\d[eE][+-]?\d/);
});

test("hostile settings produce no NaN/Infinity/exponents under either palette", () => {
  const hostile = {
    source: "__proto__", analyte: "constructor", substance: "__proto__", direction: "constructor",
    reaction: "__proto__", iso1: "constructor", quantity: "__proto__", order: "9", graphs: "__proto__",
    style: "__proto__", axes: "__proto__", tUnit: "__proto__", pUnit: "constructor", lengthUnit: "__proto__",
    unit: "__proto__", xUnit: "__proto__", concUnit: "__proto__", timeUnit: "__proto__",
    eqMark: "__proto__", halfMark: "constructor", segmentLabels: "__proto__", pointLabels: "__proto__",
    regions: "__proto__", points: "__proto__", curves: "__proto__", normalPoints: "__proto__",
    eaLabel: "__proto__", dhLabel: "constructor", guideLabels: "__proto__", noise: "__proto__",
    s1Kind: "__proto__", s2Kind: "constructor", s3Kind: "__proto__",
    look: "numeric", labelSize: "__proto__", color: "__proto__", catColor: "constructor",
    analyteM: Number.NaN, analyteMl: Infinity, titrantM: -Infinity, pKa: "1e999", pKb: null,
    startPH: "__proto__", eqMl: -5, eqPH: 999, endPH: -999,
    startT: "x", endT: null, mp: NaN, bp: Infinity, mass: -1, rate: 0, solidW: -10, meltW: "x",
    tripleT: "x", tripleP: -1, critT: 0, critP: 0, nmp: null, nbp: NaN, shuffle: "x",
    levels: "__proto__", catTs: Infinity,
    length1: "x", energy1: -1, length2: null, energy2: NaN, count: 999,
    start1: -1, start2: "x", start3: null, k: Infinity, established: 0,
    s1At: -5, s1Species: 99, s1Amount: 0, s2At: Infinity, s2Amount: -1, s3Amount: NaN,
    half1: 0, half2: -1, half3: Infinity, start: -5, guides: 999,
    a0: 0, seed: -1,
    xFrom: "1e999", xTo: "-5", xStep: "0", yFrom: "__proto__", yTo: "1e-999", yStep: "-2",
    xEvery: 999, yEvery: -1, minor: "__proto__",
    eqLabel: "<script>alert(1)</script>", dLabel: "<b>x</b>", name: "<img onerror=x>",
    species: "<b>A</b>", s1Text: "<script>x</script>", title: "<b>t</b>",
    xTitle: "<i>x</i>", yTitle: "<i>y</i>", uncatName: "<b>u</b>", catName: "<b>c</b>",
  };
  for (const t of TYPES) {
    const known = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const palette = stemFigurePalette(mode);
      for (const settings of [{ ...known.defaults, ...hostile }, hostile]) {
        const inner = known.render(settings, 480, 280, palette);
        assert.ok(inner.trim().length > 0, `${t}/${mode}`);
        assert.doesNotMatch(inner, /NaN|Infinity/, `${t}/${mode}`);
        assert.doesNotMatch(inner, /\d[eE][+-]?\d/, `${t}/${mode}: exponent`);
        assert.doesNotMatch(inner, /<script/i, `${t}/${mode}: unescaped script`);
      }
    }
  }
});

test("default renders keep every text x within the box width", () => {
  for (const t of TYPES) {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const inner = def.render(def.defaults, 480, 280, stemFigurePalette(mode));
      const xs = [...inner.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
      assert.ok(xs.length > 0, `${t}/${mode}: no text`);
      for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= 480, `${t}/${mode}: text x=${x} outside 0..480`);
    }
  }
});
