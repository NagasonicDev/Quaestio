import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { MATHEMATICS_SHAPES_EDITORS_FIGURES } = await import("../src/lib/stemFigures/mathematicsShapesEditors.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "mathematics_composite_shape",
  "mathematics_composite_3d_shape",
  "mathematics_transformations",
  "mathematics_network_diagram",
  "mathematics_unit_cubes",
  "mathematics_prism",
  "mathematics_cylinder",
  "mathematics_pyramid",
  "mathematics_cone",
  "mathematics_net",
  "mathematics_sphere",
];
const BANNED = ["<pattern", "<clipPath", "<mask", "<filter", "<marker", "marker-end", "<use"];

test("exports exactly the maths shapes/editors catalogue entries", () => {
  assert.deepEqual(MATHEMATICS_SHAPES_EDITORS_FIGURES.map((d) => d.type), TYPES);
  for (const def of MATHEMATICS_SHAPES_EDITORS_FIGURES) {
    assert.equal(def.subject, "mathematics", def.type);
    assert.ok(def.label && def.label.length > 0, def.type);
    assert.equal(typeof def.render, "function", def.type);
    assert.ok(def.defaults && typeof def.defaults === "object", def.type);
  }
});

for (const def of MATHEMATICS_SHAPES_EDITORS_FIGURES) {
  for (const [name, mode, settings] of [
    ["defaults-print", "print", def.defaults],
    ["defaults-theme", "currentColor", def.defaults],
    ["empty-print", "print", {}],
    ["empty-theme", "currentColor", {}],
  ]) {
    test(`${def.type} ${name} renders non-empty inner svg`, () => {
      const inner = def.render(settings, def.width ?? 480, def.height ?? 340, stemFigurePalette(mode));
      assert.equal(typeof inner, "string", def.type);
      assert.ok(inner.trim().length > 0, `${def.type} ${name} empty`);
      assert.doesNotMatch(inner, /<svg\b/, def.type);
    });
  }

  test(`${def.type} print output is pure-black paints only with no banned features`, () => {
    const inner = def.render(def.defaults, def.width ?? 480, def.height ?? 340, stemFigurePalette("print"));
    const hexes = [...inner.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${def.type}: unexpected hex ${hex}`);
    assert.doesNotMatch(inner, /currentColor/, def.type);
    assert.doesNotMatch(inner, /var\(--stem-cat/, def.type);
    for (const banned of BANNED) assert.ok(!inner.includes(banned), `${def.type}: banned ${banned}`);
  });

  test(`${def.type} theme output has no pure black`, () => {
    const inner = def.render(def.defaults, def.width ?? 480, def.height ?? 340, stemFigurePalette("currentColor"));
    assert.doesNotMatch(inner, /#000|#111|black/i, def.type);
  });
}

test("hostile settings produce no NaN/Infinity/exponents and no unescaped script", () => {
  const hostileProto = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1}}');
  const hugePieces = Array.from({ length: 600 }, (_, i) => ({
    id: `p${i}`, kind: "rectangle", mount: null, at: [1e308, -1e308], width: 1e308, depth: 5, tip: 1, shade: 99, locks: ["__proto__"],
  }));
  const hostile = {
    ...hostileProto,
    unit: "<script>alert(1)</script>",
    nameList: "<script>x</script> A B",
    moved: "__proto__:999999999,-999999999;length:1e308,1e308",
    length: "1e308", width: "-5", height: "0", radius: "3sqrt(2)", triBase: "__proto__", side: "<script>",
    labelMode: "__proto__",
    lengthLabel: "measure", lengthText: "<script>boom</script>",
    sides: hostileProto, angles: hostileProto, points: hostileProto, labels: hostileProto, unseen: hostileProto,
    vertices: [{ x: 1e308, y: -1e308 }, { x: 0, y: 0 }, null, { x: "__proto__", y: 1 }],
    names: ["<script>A</script>", "__proto__"],
    steps: [
      { id: "s", step: { kind: "dilation", factor: 1e308, center: { x: 1e308, y: 0 } }, look: { color: "__proto__", line: "dotted", width: "thick" }, shown: true },
      { id: "t", step: { kind: "reflection", line: { kind: "diagonal", slope: 1, b: 1e308 } }, look: {}, shown: true },
      { id: "u", step: { kind: "rotation", degrees: 999, direction: "__proto__", center: { x: 0, y: 0 } }, look: {}, shown: true },
      { id: "v", step: { kind: "translation", dx: 1e308, dy: -1e308 }, look: {}, shown: true },
    ],
    grid: { xFrom: "-1e308", xTo: "1e308", xStep: "0", yFrom: "<script>", yTo: "10", yStep: "1e308", title: "<script>t</script>", xLabel: "<script>x</script>" },
    pieces: hugePieces,
    lines: [{ id: "l1", a: { at: "corner", piece: "__proto__", corner: 0 }, b: { at: "spot", piece: "p0", s: 1e308, t: 0 }, style: "solid", label: "measure", text: "<script>", ticks: 99, right: true, ray: { a: "triangle", b: null } }],
    edges: [{ id: "e1", a: "v1", b: "v2", weight: "<script>9</script>", direction: "__proto__", highlight: true, dashed: true }, { id: "e2", a: "__proto__", b: "v1", weight: "1e308", direction: "forward", highlight: false, dashed: false }],
    show: { preimage: true, images: true, between: true, lines: true, centers: true, arrows: true, labels: true, coords: true },
  };
  for (const def of MATHEMATICS_SHAPES_EDITORS_FIGURES) {
    for (const mode of ["print", "currentColor"]) {
      const settings = { ...def.defaults, ...hostile };
      const inner = def.render(settings, def.width ?? 480, def.height ?? 340, stemFigurePalette(mode));
      assert.ok(inner.trim().length > 0, `${def.type} ${mode} empty under hostile settings`);
      assert.doesNotMatch(inner, /NaN|Infinity/, `${def.type} ${mode}`);
      assert.doesNotMatch(inner, /\d[eE][+-]?\d/, `${def.type} ${mode}: exponent-like number`);
      assert.ok(!inner.includes("<script"), `${def.type} ${mode}: unescaped script`);
    }
  }
  assert.equal({}.polluted, undefined, "Object.prototype polluted");
});

test("all coordinates stay finite under hostile settings at a small box", () => {
  for (const def of MATHEMATICS_SHAPES_EDITORS_FIGURES) {
    const inner = def.render({ ...def.defaults, length: "1e308", vertices: [{ x: 1e308, y: 1e308 }] }, 120, 80, stemFigurePalette("print"));
    const nums = [...inner.matchAll(/-?[\d.]+/g)].map((m) => Number(m[0]));
    for (const num of nums) assert.ok(Number.isFinite(num), `${def.type}: non-finite number`);
  }
});
