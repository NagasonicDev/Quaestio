import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { PHYSICS_FIGURES } = await import("../src/lib/stemFigures/physics.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const TYPES = [
  "physics_free_body_diagram",
  "physics_vector_diagram",
  "physics_inclined_plane",
  "physics_pulley",
  "physics_projectile_motion",
  "physics_motion_graphs",
  "physics_motion_map",
  "physics_spring_scale",
  "physics_length_reading",
  "physics_waves",
  "physics_circuit_diagram",
  "physics_ray_diagram",
  "physics_electric_and_magnetic_fields",
  "physics_circular_motion",
  "physics_roller_coaster",
  "physics_lever",
  "physics_torque",
  "physics_pendulum",
  "physics_spring",
];

const byType = new Map(PHYSICS_FIGURES.map((d) => [d.type, d]));
const BANNED = ["<pattern", "<clipPath", "<mask", "<filter", "marker-end", "<use"];

function render(def, settings, mode) {
  const pal = stemFigurePalette(mode);
  return def.render(settings, def.width ?? 480, def.height ?? 280, pal);
}

test("physics catalogue has exactly the 19 expected types", () => {
  assert.deepEqual(PHYSICS_FIGURES.map((d) => d.type), TYPES);
  for (const d of PHYSICS_FIGURES) {
    assert.equal(d.subject, "physics", d.type);
    assert.ok(d.label && !d.label.endsWith("Generator"), d.type);
    assert.ok(d.defaults && typeof d.defaults === "object", d.type);
  }
});

for (const t of TYPES) {
  test(`${t} renders non-empty print svg from defaults with pure-black paints only`, () => {
    const def = byType.get(t);
    assert.ok(def, t);
    const svg = render(def, def.defaults, "print");
    assert.ok(svg.length > 20, t);
    assert.doesNotMatch(svg, /<svg/);
    const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
    assert.doesNotMatch(svg, /currentColor/, t);
    assert.doesNotMatch(svg, /var\(--stem-cat/, t);
    for (const banned of BANNED) assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), t);
  });

  test(`${t} renders theme svg with no pure black`, () => {
    const def = byType.get(t);
    const svg = render(def, def.defaults, "currentColor");
    assert.ok(svg.length > 20, t);
    assert.doesNotMatch(svg, /#000|#111|black/i, t);
  });

  test(`${t} renders from empty settings under both palettes`, () => {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, {}, mode);
      assert.ok(svg.length > 20, `${t} ${mode}`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} ${mode}`);
    }
  });

  test(`${t} keeps every text x within the viewBox width at defaults`, () => {
    const def = byType.get(t);
    const vw = def.width ?? 480;
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, def.defaults, mode);
      const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((mm) => Number(mm[1]));
      for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= vw, `${t} ${mode}: text x=${x} outside 0..${vw}`);
    }
  });
}

test("setup variants render non-empty without NaN under both palettes", () => {
  const lbl = (text) => ({ mode: "text", text });
  const VARIANTS = {
    physics_free_body_diagram: { body: "cart", forces: [{ angle: 30, length: 1.5, label: lbl("F"), arc: true, parts: true }], velocity: true, acceleration: true, notation: "arrow", color: true },
    physics_vector_diagram: { resultant: "solid", axes: true, grid: false, color: true, vectors: [{ magnitude: 2, angle: 40, label: lbl("A"), arc: true, parts: true }] },
    physics_inclined_plane: { angle: 55, surface: "rough", gravity: true, normal: true, friction: "up", tension: true, contact: true, objects: [{ label: lbl("m"), kind: "cart", size: 1 }, { label: lbl("m"), kind: "ball", size: 0.8 }], joined: "touching", lengthMark: true, heightMark: true, velocity: "down", acceleration: "down", applied: "up" },
    physics_pulley: { setup: "ramp", angle: 40, surface: "rough", tension: true, gravity: true, normal: true, friction: "toward", acceleration: "forward", color: true },
    physics_projectile_motion: { start: "cliff", angle: 0, positions: 4, letters: true, components: true, gravity: true, heightMark: true, rangeMark: true, cliffMark: true, object: "dot" },
    physics_motion_graphs: { graphs: "all", letters: true, tangent: true, styles: true, color: true, ranges: true, numbers: false },
    physics_motion_map: { labels: "times", acceleration: true, displacement: true, origin: true, answerKey: true, dt: "0.5" },
    physics_spring_scale: { capacity: "1", units: "both", zero: 0.05, hanging: "masses", masses: 5, view: "magnifier", answerKey: true, color: false },
    physics_length_reading: { instrument: "micrometer", micrometerZero: 0.03, jaws: "ball", answerKey: true },
    physics_circuit_diagram: { arrangement: "parallel", switch: "open", ammeter: true, voltmeter: "2", symbols: "iec", polarity: true, loads: [{ kind: "bulb", name: lbl(""), value: lbl("6 Omega") }, { kind: "resistor", name: lbl("R"), value: lbl("3 Omega") }] },
    physics_ray_diagram: { element: "plane", shown: "complete", doMark: true, diMark: true, hoMark: true, hiMark: true, scale: true, answerKey: true },
    physics_electric_and_magnetic_fields: { setup: "magnet", lines: "more", arrows: false, color: true },
    physics_circular_motion: { setup: "vertical", held: "hill", points: "all", forces: true, pointLabels: true, radius: "diameter", angularSpeed: true },
    physics_roller_coaster: { loopAt: 2, objectKind: "cart", object: "ball", objectOnLoop: true, velocity: "forward", points: [{ height: 30, rough: true }, { height: 5 }, { height: 20, rough: true }, { height: 8 }] },
    physics_lever: { class: "3", loadShown: "arrow", loadUnit: "kg", answerKey: true },
    physics_torque: { support: "wall", cable: true, supportForces: true, lengthMark: true, loads: [{ kind: "resting", position: 0.4, value: 5, shape: "ball" }, { kind: "up", position: 0.8, value: 2 }] },
    physics_pendulum: { picture: "one", forces: "components", side: "left" },
    physics_spring: { orientation: "horizontal", picture: "positions", stretch: 0.3, coils: "loops", motionArrows: "both" },
    physics_waves: { wave: "both", crestLabel: lbl("crest"), troughLabel: lbl("trough"), compressionLabel: lbl("compression") },
  };
  const EXTRA = {
    physics_pulley: [{ setup: "table" }, { setup: "tackle", strands: 4 }, { setup: "atwood", lower: "b", objects: [{ label: lbl("m_1"), gravityLabel: lbl("m_1 g"), kind: "block", size: 1 }, { label: lbl("m_2"), gravityLabel: lbl("m_2 g"), kind: "block", size: 1 }, { label: lbl("m_3"), gravityLabel: lbl("m_3 g"), kind: "block", size: 0.7 }] }],
    physics_length_reading: [{ instrument: "caliper", caliperZero: -0.1, jaws: "wire", closeUp: "magnifier", answerKey: true }, { system: "imperial", object: "marbles", marbles: 2, start: 1.5 }, { instrument: "ruler", object: "rock" }],
    physics_ray_diagram: [{ element: "diverging" }, { element: "concave", lensStyle: "symbol" }, { element: "convex", shown: "setup" }, { element: "converging", distance: 5 }],
    physics_electric_and_magnetic_fields: [{ setup: "charge", sign: "-" }, { setup: "like", sign: "-" }, { setup: "plates", lines: "fewer" }, { setup: "wire", current: "in" }],
    physics_circular_motion: [{ setup: "top", around: "turntable", inner: true, positions: 6, pointLabels: true, angularSpeed: true, angleMark: true, radius: "radius" }, { setup: "conical", components: true, velocityInto: "in", angularSpeed: true, radius: "diameter" }, { setup: "vertical", held: "loop", direction: "cw" }],
    physics_spring: [{ orientation: "hanging", picture: "one", springs: "3p", object: "masses", appliedForce: true, equilibriumLine: true }, { orientation: "horizontal", picture: "beforeAfter", springs: "2s", object: "ball", lengthMark: true }],
    physics_waves: [{ wave: "longitudinal", axes: false }, { xAxis: "time", amplitude: 2, period: 1.5 }, { wave: "transverse", axes: false, cycles: 0.5 }],
    physics_motion_graphs: [{ graphs: "vt", segments: [{ kind: "back", speed: 3, duration: 2 }, { kind: "slower", speed: 0, duration: 5 }] }],
    physics_motion_map: [{ labels: "ends", segments: [{ kind: "forward", speed: 2, duration: 3 }, { kind: "back", speed: 1, duration: 2 }] }],
    physics_torque: [{ support: "two", supportForces: true, loads: [{ kind: "hanging", position: 0.25, value: 4 }] }],
    physics_lever: [{ class: "2", loadUnit: "lb" }],
    physics_roller_coaster: [{ loopAt: 1, objectAt: 3, velocity: "back", mirror: true }],
    physics_pendulum: [{ picture: "swing", velocity: true, pointLabels: true, angle: 60 }],
    physics_inclined_plane: [{ angle: 8, gravity: true, applied: "down", joined: "touching", objects: [{ label: lbl("m"), kind: "block", size: 1 }, { label: lbl("m"), kind: "block", size: 1 }] }],
  };
  for (const t of TYPES) {
    const def = byType.get(t);
    const cases = [VARIANTS[t] ?? {}, ...(EXTRA[t] ?? [])];
    for (const variant of cases) {
      for (const mode of ["print", "currentColor"]) {
        const svg = render(def, { ...def.defaults, ...variant }, mode);
        assert.ok(svg.length > 20, `${t} ${JSON.stringify(variant).slice(0, 80)} ${mode}`);
        assert.doesNotMatch(svg, /NaN|Infinity/, `${t} variant ${mode}`);
      }
    }
  }
});

test("hostile settings produce no NaN/Infinity/exponents and escaped labels", () => {
  const hostileLabel = { mode: "text", text: "<script>alert(1)</script>" };
  const hostile = {
    __proto__: { polluted: true },
    constructor: "x",
    body: "__proto__", bodySize: 1e21, notation: "__proto__", from: "__proto__",
    angle: 1e21, length: -1e21, magnitude: Number.NaN, speed: Infinity, duration: -Infinity,
    setup: "__proto__", element: "constructor", instrument: "__proto__", capacity: "constructor",
    class: "__proto__", support: "__proto__", wave: "__proto__", graphs: "__proto__", labels: "__proto__",
    force: 1e21, zero: -1e21, caliper: 1e21, caliperZero: Infinity, micrometer: -1e21,
    effortArm: 1e21, loadArm: -1e21, load: Infinity, lengthValue: 1e21, start: -1e21,
    label: hostileLabel, name: hostileLabel, objectLabel: hostileLabel, title: hostileLabel,
    dLabel: "<b>x</b>", velocityLabel: hostileLabel, gravityLabel: hostileLabel,
    forces: Array.from({ length: 600 }, () => ({ angle: 1e21, length: Infinity, label: hostileLabel })),
    vectors: [{ magnitude: Infinity, angle: -1e21, label: hostileLabel }],
    objects: [{ label: hostileLabel, size: Infinity }],
    loads: [{ kind: "__proto__", position: Infinity, value: 1e21, label: hostileLabel }],
    segments: [{ kind: "__proto__", speed: Infinity, duration: NaN, dir: "__proto__" }],
    points: [{ height: Infinity, label: hostileLabel, heightLabel: hostileLabel }],
    schedule: "__proto__;<script>",
    xFrom: "not-a-number", xTo: "-Infinity", xStep: "0",
    yFrom: "__proto__", yTo: "1e21", yStep: "-1",
    tFrom: -1e21, tTo: Infinity, tStep: 0,
    mirror: "yes", color: "yes", grid: 1e21, amplitudes: Infinity,
  };
  for (const t of TYPES) {
    const def = byType.get(t);
    for (const mode of ["print", "currentColor"]) {
      const svg = render(def, { ...def.defaults, ...hostile }, mode);
      assert.ok(svg.length > 20, `${t} ${mode}`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${t} ${mode}`);
      assert.doesNotMatch(svg, /\d[eE][+-]?\d/, `${t} ${mode}: exponent notation`);
      assert.doesNotMatch(svg, /<script/, `${t} ${mode}: unescaped script`);
      assert.doesNotMatch(svg, /<b>x<\/b>/, `${t} ${mode}: unescaped html`);
    }
    // Themes must never leak pure black even under hostile colours.
    const themed = render(def, { ...def.defaults, ...hostile }, "currentColor");
    assert.doesNotMatch(themed, /#000|#111/i, `${t} theme hostile`);
  }
  assert.equal({}.polluted, undefined);
});

test("object prototype is not polluted by hostile enum lookups", () => {
  assert.equal(Object.prototype.polluted, undefined);
  assert.equal(Object.prototype.x, undefined);
});
