import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { CHEMISTRY_STRUCTURES_FIGURES } = await import("../src/lib/stemFigures/chemistryStructures.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "chemistry_chromatography",
  "chemistry_structure_editor",
  "chemistry_particle_diagram",
  "chemistry_bohr_model",
  "chemistry_nuclide_notation",
  "chemistry_lewis_structures",
  "chemistry_vsepr_shapes",
  "chemistry_dot_and_cross",
  "chemistry_orbital_diagram",
  "chemistry_line_spectrum",
  "chemistry_photoelectron_spectrum",
  "chemistry_mass_spectrum",
  "chemistry_electrochemical_cells",
];

const byType = new Map(CHEMISTRY_STRUCTURES_FIGURES.map((d) => [d.type, d]));
const render = (def, settings, mode) => def.render(settings ?? {}, 480, 280, stemFigurePalette(mode ?? "print"));
const BANNED = ["<pattern", "<clipPath", "marker-end", "<mask", "<filter", "<use"];

test("exports exactly the 13 chemistry-structures types", () => {
  assert.deepEqual([...byType.keys()].sort(), [...TYPES].sort());
  for (const d of CHEMISTRY_STRUCTURES_FIGURES) {
    assert.equal(d.subject, "chemistry", d.type);
    assert.ok(d.label && d.defaults && typeof d.render === "function", d.type);
  }
});

for (const t of TYPES) {
  const def = byType.get(t);
  test(`${t} renders non-empty bounded print svg from defaults`, () => {
    const svg = render(def, def.defaults, "print");
    assert.ok(svg.trim().length > 0, t);
    assert.doesNotMatch(svg, /<svg/, t);
    const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
    assert.doesNotMatch(svg, /currentColor/, t);
    assert.doesNotMatch(svg, /var\(--stem-cat/, t);
    for (const banned of BANNED) {
      assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${t}: banned ${banned}`);
    }
    assert.doesNotMatch(svg, /NaN|Infinity/, t);
  });

  test(`${t} renders theme svg with no pure black from defaults`, () => {
    const svg = render(def, def.defaults, "currentColor");
    assert.ok(svg.trim().length > 0, t);
    assert.doesNotMatch(svg, /#000|#111|black/i, t);
    assert.doesNotMatch(svg, /NaN|Infinity/, t);
  });

  test(`${t} renders from empty settings under both palettes`, () => {
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, {}, mode);
      assert.ok(svg.trim().length > 0, `${t} ${mode}`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} ${mode}`);
    }
  });

  test(`${t} keeps every text x inside the authored width`, () => {
    const svg = render(def, def.defaults, "print");
    const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    assert.ok(xs.length > 0, t);
    for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= 480, `${t}: text x=${x} outside 0..480`);
  });
}

test("hostile settings are escaped and stay finite for every type", () => {
  const bigKind = { count: 1e308, shape: "__proto__", look: { size: "__proto__", shade: "light", charge: "-" }, outer: { size: "s", shade: "white", charge: "" } };
  const hostile = {
    formula: '<script>alert("x")</script>',
    which: "<b>which</b>",
    titleMode: "text",
    title: "<script>alert(1)</script>",
    solvent: "<svg onload=alert(1)>",
    symbol: "<i>X</i>",
    name: "<u>Element</u>",
    samples: Array.from({ length: 100 }, (_, i) => ({ name: `<b>${i}</b>`, spots: [{ color: "__proto__", distance: 1e308 }, { color: "blue", distance: -1e308 }] })),
    front: 1e308,
    particles: Array.from({ length: 600 }, () => ({ ...bigKind })),
    seed: 1e308,
    protons: 1e308, neutrons: -1e308, electrons: [1e308, "__proto__"],
    z: 1e308, mass: 1e308, charge: 1e308,
    rule: "__proto__", shape: "__proto__", bondStyle: "__proto__", scaffold: "__proto__",
    central: "__proto__", changes: '<script>alert(1)</script>',
    layout: "__proto__", state: "__proto__", border: "__proto__",
    style: "__proto__", lonePairs: "__proto__", yaw: 1e308, pitch: -1e308,
    shells: "__proto__", atomShells: "__proto__", chargesMode: "__proto__", edits: "e0x_s0_c0b_<script>",
    order: "__proto__", arrows: "__proto__", orbitals: "__proto__", arrangement: "__proto__",
    symbolMode: "__proto__", extra: 1e308,
    element: "__proto__", isotopes: [{ mass: 1e308, pct: 1e308 }],
    leaveOut: 1e308, voltage: 1e308, left: "__proto__", right: "__proto__", meter: "__proto__", reading: "__proto__",
    from: 1e308, to: -1e308,
    structure: {
      atoms: Array.from({ length: 600 }, (_, i) => ({ id: `a${i}`, element: "__proto__", x: 1e308, y: -1e308 })),
      bonds: [{ id: "b", a: "__proto__", b: "a0", order: 1e308 }],
    },
    view: "__proto__", caption: "<script>alert(2)</script>",
  };
  for (const t of TYPES) {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, { ...def.defaults, ...hostile }, mode);
      assert.ok(svg.trim().length > 0, `${t} ${mode}`);
      assert.doesNotMatch(svg, /<script/, `${t} ${mode}: unescaped markup`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} ${mode}`);
      assert.doesNotMatch(svg, /\d+(?:\.\d+)?[eE][+-]?\d+/, `${t} ${mode}: exponent in output`);
    }
  }
});

test("lewis markup formula is escaped in the fallback text", () => {
  const def = byType.get("chemistry_lewis_structures");
  const svg = render(def, { ...def.defaults, formula: "<b>H2O</b>" }, "print");
  assert.match(svg, /&lt;b&gt;H2O&lt;\/b&gt;/);
  assert.doesNotMatch(svg, /<b>H2O/, "raw markup leaked");
});

test("prototype-key formulas never throw and render clean fallback output", () => {
  for (const t of ["chemistry_lewis_structures", "chemistry_vsepr_shapes", "chemistry_dot_and_cross"]) {
    const def = byType.get(t);
    for (const formula of ["__proto__", "constructor", "toString", "toString ion"]) {
      for (const mode of ["print", "currentColor"]) {
        let svg;
        assert.doesNotThrow(() => { svg = render(def, { ...def.defaults, formula }, mode); }, `${t} ${formula} ${mode}`);
        assert.ok(svg.trim().length > 0, `${t} ${formula} ${mode}`);
        assert.doesNotMatch(svg, /NaN|Infinity|undefined|\[object/, `${t} ${formula} ${mode}`);
      }
    }
  }
  const dc = byType.get("chemistry_dot_and_cross");
  assert.match(render(dc, { ...dc.defaults, formula: "__proto__" }, "print"), /__proto__/);
});

test("mass spectrum tiny custom abundance renders without exponent", () => {
  const def = byType.get("chemistry_mass_spectrum");
  const settings = { ...def.defaults, source: "custom", isotopes: [{ mass: 10, pct: 0.0000001 }, { mass: 11, pct: 99.9999999 }] };
  for (const mode of ["print", "currentColor"]) {
    const svg = render(def, settings, mode);
    assert.doesNotMatch(svg, /\d+(?:\.\d+)?[eE][+-]?\d+/, mode);
    assert.match(svg, /%/, mode);
  }
});

test("chromatography defaults separate into the default spots", () => {
  const def = byType.get("chemistry_chromatography");
  const svg = render(def, def.defaults, "print");
  // three sample lanes on the after paper
  for (const name of ["A", "B", "C"]) assert.match(svg, new RegExp(`>${name}<`));
});
