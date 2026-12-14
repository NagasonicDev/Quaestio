import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { MATHEMATICS_GEOMETRY_FIGURES } = await import("../src/lib/stemFigures/mathematicsGeometry.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "mathematics_triangle",
  "mathematics_rectangle",
  "mathematics_parallelogram",
  "mathematics_trapezoid",
  "mathematics_kite",
  "mathematics_regular_polygon",
  "mathematics_angles",
  "mathematics_parallel_lines",
  "mathematics_congruent_triangles",
  "mathematics_similar_figures",
  "mathematics_triangle_centers",
  "mathematics_segment_addition",
  "mathematics_circle",
  "mathematics_unit_circle",
  "mathematics_polar_graph",
];

const byType = new Map(MATHEMATICS_GEOMETRY_FIGURES.map((d) => [d.type, d]));
const printPal = stemFigurePalette("print");
const themePal = stemFigurePalette("currentColor");
const sizeOf = (def) => [def.width ?? 480, def.height ?? 280];

test("registry lists exactly the fifteen maths-geometry types", () => {
  assert.deepEqual(MATHEMATICS_GEOMETRY_FIGURES.map((d) => d.type), TYPES);
  for (const def of MATHEMATICS_GEOMETRY_FIGURES) {
    assert.equal(def.subject, "mathematics", def.type);
    assert.ok(def.label && !/Generator$/.test(def.label), `${def.type}: label ${def.label}`);
    assert.ok(def.defaults && typeof def.defaults === "object", def.type);
    assert.equal(typeof def.render, "function", def.type);
  }
  assert.equal(byType.get("mathematics_unit_circle").width, byType.get("mathematics_unit_circle").height);
  assert.equal(byType.get("mathematics_polar_graph").width, byType.get("mathematics_polar_graph").height);
});

for (const t of TYPES) {
  test(`${t} renders non-empty print svg from defaults and {} with pure-black paints only`, () => {
    const def = byType.get(t);
    const [w, h] = sizeOf(def);
    for (const settings of [def.defaults, {}]) {
      const svg = def.render(settings, w, h, printPal);
      assert.ok(typeof svg === "string" && svg.length > 20, `${t}: empty render`);
      const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
      for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
      assert.doesNotMatch(svg, /currentColor/, t);
      assert.doesNotMatch(svg, /var\(--stem-cat/, t);
      for (const banned of ["<pattern", "<clipPath", "<clipPath", "marker-end", "<mask", "<filter", "<use"]) {
        assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${t}: banned ${banned}`);
      }
    }
  });

  test(`${t} renders theme svg with no pure black, from defaults and {}`, () => {
    const def = byType.get(t);
    const [w, h] = sizeOf(def);
    for (const settings of [def.defaults, {}]) {
      const svg = def.render(settings, w, h, themePal);
      assert.ok(svg.length > 20, t);
      assert.doesNotMatch(svg, /#000|#111|black/i, t);
    }
  });

  test(`${t} default render keeps text x within the authored width`, () => {
    const def = byType.get(t);
    const [w, h] = sizeOf(def);
    const svg = def.render(def.defaults, w, h, printPal);
    const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= w, `${t}: text x=${x} outside 0..${w}`);
    const ys = [...svg.matchAll(/<text[^>]*\by="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    for (const y of ys) assert.ok(Number.isFinite(y) && y >= 0 && y <= h, `${t}: text y=${y} outside 0..${h}`);
  });
}

test("hostile merged settings produce no NaN/Infinity/exponent numbers and escaped labels", () => {
  const hostile = {
    nameA: "<script>alert(1)</script>", nameB: "__proto__", nameC: "constructor",
    A: "1e999", B: "__proto__", C: "999999999", AB: "1e999", BC: "-5", CA: "0",
    a1: "1e999", a2: "__proto__", s12: "999999", s31: "0",
    size: "1e999", n: 99999, dir: "__proto__", dist: "1e999", radius: "1e999",
    theta: "__proto__", x: "1e999", y: "__proto__",
    kind: "__proto__", base: "constructor", sizeBy: "__proto__", labelSize: "__proto__",
    BCText: "<script>x</script>", ABText: "<b>bold</b>", AText: "1e999",
    ALabel: "__proto__", ABLabel: "constructor", sideLabel: "__proto__",
    rotate: 1e12, turn: -1e12, round: 999, arrows: 999, ticks: 999,
    moved: "__proto__:1e999,999999;vA:999,999",
    unit: "<script>", note: "<script>note</script>",
    rays: [{ id: "__proto__", direction: "1e999", twoSided: "yes" }, { id: "r2", direction: "__proto__" }],
    parallels: [{ id: "p1", name: "<script>", angle: "1e999" }],
    transversals: [{ id: "t1", name: "__proto__", angle: "__proto__", pos: 1e999 }],
    points: [{ id: "p1", name: "<script>", dir: "1e999", dist: "__proto__" }, { name: "__proto__", dot: "x" }],
    lines: [{ id: "l1", kind: "__proto__", a: "__proto__", b: "constructor" }],
    angles: { "__proto__": { label: "__proto__", text: "<script>" } },
    arcs: { "__proto__": { label: "__proto__" } },
    parts: [{ label: "<script>2x+1</script>", mode: "__proto__", ticks: 999, size: "1e999" }],
    spans: [{ from: 999, to: -999, label: "<script>", mode: "blank" }],
    equations: [{ text: "r=<script>cos(theta)</script>", color: "__proto__", line: "__proto__" }, "1e999", null, 42],
    switched: ["__proto__", "c999999", 42],
    cross: 999, crossAngle: 1e999,
  };
  for (const t of TYPES) {
    const def = byType.get(t);
    const [w, h] = sizeOf(def);
    const merged = { ...structuredClone(def.defaults), ...hostile };
    for (const pal of [printPal, themePal]) {
      const svg = def.render(merged, w, h, pal);
      assert.ok(svg.length > 0, t);
      assert.doesNotMatch(svg, /NaN|Infinity/, t);
      assert.doesNotMatch(svg, /<script>/, `${t}: unescaped script`);
      const attrNums = [...svg.matchAll(/="([^"]*)"/g)].map((m) => m[1]).filter((v) => /^[-\d.eE+]+$/.test(v));
      for (const v of attrNums) assert.doesNotMatch(v, /e[+-]?\d+/i, `${t}: exponent attr ${v}`);
      const xs = [...svg.matchAll(/\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
      for (const x of xs) assert.ok(Number.isFinite(x), `${t}: non-finite x`);
    }
  }
});

test("__proto__ settings keys render cleanly and do not pollute Object.prototype", () => {
  const protoKeysBefore = Object.getOwnPropertyNames(Object.prototype).sort();
  const payload = JSON.parse(
    `{
      "__proto__": { "polluted": "yes-alpha" },
      "constructor": { "polluted": "yes-beta" },
      "moved": "__proto__:1,2;constructor:3,4;prototype:5,6",
      "angles": {
        "__proto__": { "label": "measure", "text": "<script>x</script>", "mark": "1", "polluted": "yes-gamma" },
        "constructor": { "label": "text", "text": "x", "polluted": "yes-delta" }
      },
      "points": { "__proto__": "PWNED", "constructor": "PWNED2" },
      "marks": { "__proto__": "PWNED", "l1.l3": "E" },
      "arcs": { "__proto__": { "label": "degrees", "polluted": "yes-epsilon" } },
      "faces": { "__proto__": 1 }
    }`
  );
  for (const t of TYPES) {
    const def = byType.get(t);
    const [w, h] = sizeOf(def);
    const settings = { ...structuredClone(def.defaults), ...payload };
    for (const pal of [printPal, themePal]) {
      let svg;
      assert.doesNotThrow(() => { svg = def.render(settings, w, h, pal); }, t);
      assert.ok(svg.length > 0, t);
      assert.doesNotMatch(svg, /NaN|Infinity|<script>/, t);
      if (pal.mode === "print") {
        const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
        for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
      } else {
        assert.doesNotMatch(svg, /#000|#111|black/i, t);
      }
    }
  }
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  assert.deepEqual(Object.getOwnPropertyNames(Object.prototype).sort(), protoKeysBefore);
});

test("defaults render a labelled figure (triangle BC text x, segment span text)", () => {
  const tri = byType.get("mathematics_triangle");
  const [tw, th] = sizeOf(tri);
  assert.match(tri.render(tri.defaults, tw, th, printPal), />x</);
  const seg = byType.get("mathematics_segment_addition");
  const [sw, sh] = sizeOf(seg);
  assert.match(seg.render(seg.defaults, sw, sh, printPal), />27</);
});
