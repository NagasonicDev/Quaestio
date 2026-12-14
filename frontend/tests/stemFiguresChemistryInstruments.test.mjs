import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { CHEMISTRY_INSTRUMENTS_FIGURES } = await import("../src/lib/stemFigures/chemistryInstruments.ts");
const { stemFigurePalette } = await import("../src/lib/stemFigures/palette.ts");

const PRINT = stemFigurePalette("print");
const THEME = stemFigurePalette("currentColor");
const BANNED = ["<pattern", "<clipPath", "<mask", "<filter", "marker-end", "<use", "clip-path"];

function renderDef(def, settings, palette, w = def.width ?? 480, h = def.height ?? 280) {
  return def.render(settings ?? {}, w, h, palette);
}

test("exactly the seven chemistry instrument types are exported", () => {
  assert.deepEqual(
    CHEMISTRY_INSTRUMENTS_FIGURES.map((d) => d.type).sort(),
    [
      "chemistry_gas_syringe",
      "chemistry_length_reading",
      "chemistry_mass_reading",
      "chemistry_ph_reading",
      "chemistry_temperature_reading",
      "chemistry_volume_by_displacement",
      "chemistry_volume_reading",
    ]
  );
  for (const d of CHEMISTRY_INSTRUMENTS_FIGURES) assert.equal(d.subject, "chemistry", d.type);
});

for (const def of CHEMISTRY_INSTRUMENTS_FIGURES) {
  test(`${def.type}: defaults render non-empty in both palettes with pure-black-only print paints`, () => {
    for (const pal of [PRINT, THEME]) {
      const svg = renderDef(def, def.defaults, pal);
      assert.ok(typeof svg === "string" && svg.length > 50, `${def.type} (${pal.mode}) empty render`);
      assert.ok(svg.includes("<"), def.type);
    }
    const printSvg = renderDef(def, def.defaults, PRINT);
    const hexes = [...printSvg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${def.type}: unexpected print hex ${hex}`);
    assert.doesNotMatch(printSvg, /currentColor/, def.type);
    assert.doesNotMatch(printSvg, /stroke="#ffffff"/, `${def.type}: white stroke in print (knockout is fill-only)`);
    assert.doesNotMatch(printSvg, /var\(--stem-cat/, def.type);
    for (const banned of BANNED) assert.ok(!printSvg.includes(banned), `${def.type}: banned ${banned}`);
  });

  test(`${def.type}: theme render has no pure black, {} renders in both palettes`, () => {
    const themeSvg = renderDef(def, def.defaults, THEME);
    assert.doesNotMatch(themeSvg, /#000000|#000\b|#111\b|#111111|\bblack\b/i, def.type);
    for (const banned of BANNED) assert.ok(!themeSvg.includes(banned), `${def.type}: banned ${banned} in theme`);
    for (const pal of [PRINT, THEME]) {
      const svg = renderDef(def, {}, pal);
      assert.ok(svg.length > 50, `${def.type} ({} ${pal.mode}) empty`);
    }
  });

  test(`${def.type}: every text coordinate stays inside the box at default and landscape sizes`, () => {
    for (const [w, h] of [[def.width ?? 480, def.height ?? 280], [480, 280]]) {
      const svg = renderDef(def, def.defaults, PRINT, w, h);
      const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
      const ys = [...svg.matchAll(/<text[^>]*\by="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
      assert.ok(xs.length > 0, `${def.type}: no text at ${w}x${h}`);
      for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= w, `${def.type}: text x=${x} outside 0..${w}`);
      for (const y of ys) assert.ok(Number.isFinite(y) && y >= 0 && y <= h, `${def.type}: text y=${y} outside 0..${h}`);
    }
  });
}

test("all instrument variants render non-empty in both palettes", () => {
  const byType = Object.fromEntries(CHEMISTRY_INSTRUMENTS_FIGURES.map((d) => [d.type, d]));
  const variants = [
    ["chemistry_volume_reading", { instrument: "buret", reading: 12.34, guide: true }],
    ["chemistry_volume_reading", { instrument: "beaker", beaker: "large", reading: 310, view: "whole" }],
    ["chemistry_volume_reading", { instrument: "cylinder", size: "10", view: "magnifier", reading: 4.26 }],
    ["chemistry_volume_by_displacement", { size: "100", object: "rock", before: 52, after: 67.5, view: "both" }],
    ["chemistry_volume_by_displacement", { size: "25", object: "cube", marbles: 3, view: "both" }],
    ["chemistry_volume_by_displacement", { object: "cylinder", view: "both" }],
    ["chemistry_gas_syringe", { setup: "syringe", size: "50", reading: 20, view: "whole" }],
    ["chemistry_gas_syringe", { setup: "setup", size: "50", reading: 49.9, view: "magnifier" }],
    ["chemistry_length_reading", { instrument: "ruler", system: "imperial", length: 3.375, start: 0.5 }],
    ["chemistry_length_reading", { instrument: "ruler", system: "metric", cm: "100", metricMarks: "mm", length: 42.07, start: 10 }],
    ["chemistry_length_reading", { instrument: "caliper", caliper: 23.45, caliperZero: 0.05, jaws: "ball", closeUp: "both" }],
    ["chemistry_length_reading", { instrument: "caliper", caliper: 100, closeUp: "magnifier", leastCount: "0.02" }],
    ["chemistry_length_reading", { instrument: "caliper", caliper: 5, closeUp: "whole", view: "whole" }],
    ["chemistry_length_reading", { instrument: "micrometer", micrometer: 7.38, micrometerZero: -0.02, closeUp: "both" }],
    ["chemistry_length_reading", { instrument: "micrometer", micrometer: 20, closeUp: "magnifier", jaws: "wire" }],
    ["chemistry_mass_reading", { instrument: "digital", decimals: 3, mass: 12.3456, pan: "beaker" }],
    ["chemistry_mass_reading", { instrument: "digital", decimals: 1, mass: 999 }],
    ["chemistry_mass_reading", { instrument: "triple-beam", mass: 610, view: "beams" }],
    ["chemistry_mass_reading", { instrument: "triple-beam", mass: 0.01, object: "rock" }],
    ["chemistry_temperature_reading", { instrument: "glass", unit: "fahrenheit", reading: 98.6 }],
    ["chemistry_temperature_reading", { instrument: "glass", unit: "kelvin", reading: 296.6, view: "magnifier" }],
    ["chemistry_temperature_reading", { instrument: "digital", unit: "kelvin", decimals: 2, reading: 296.65 }],
    ["chemistry_ph_reading", { instrument: "analog", reading: 7.25 }],
    ["chemistry_ph_reading", { instrument: "analog", reading: 0, view: "magnifier" }],
    ["chemistry_ph_reading", { instrument: "paper", reading: 9 }],
    ["chemistry_ph_reading", { instrument: "paper", reading: 14 }],
    ["chemistry_ph_reading", { instrument: "digital", decimals: 1, reading: 4.6 }],
  ];
  for (const [type, patch] of variants) {
    const def = byType[type];
    assert.ok(def, type);
    for (const pal of [PRINT, THEME]) {
      const svg = renderDef(def, { ...def.defaults, ...patch }, pal);
      assert.ok(svg.length > 50, `${type} ${JSON.stringify(patch)} (${pal.mode}) empty`);
      assert.doesNotMatch(svg, /NaN|Infinity/, `${type} ${JSON.stringify(patch)}`);
    }
    const printSvg = renderDef(def, { ...def.defaults, ...patch }, PRINT);
    assert.doesNotMatch(printSvg, /stroke="#ffffff"/, `${type}: white stroke in print (knockout is fill-only)`);
    const hexes = [...printSvg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${type}: unexpected print hex ${hex}`);
  }
});

test("hostile settings produce no NaN/Infinity/exponents and no unescaped markup", () => {
  const hostile = {
    instrument: "__proto__", size: "constructor", beaker: "__proto__", marks: "__proto__", numbers: {},
    unit: [], reading: "1e999", before: Number.NaN, after: Number.POSITIVE_INFINITY, guide: "yes",
    tint: "__proto__", view: "__proto__", beakerView: {}, span: -999, object: "__proto__", marbles: 1e9,
    setup: null, system: {}, cm: "__proto__", inches: [], metricMarks: 42, imperialMarks: {}, read: [],
    length: "x".repeat(5000), start: -1e308, leastCount: "__proto__", caliper: [], caliperZero: "NaN",
    micrometer: {}, micrometerZero: Infinity, closed: 1, jaws: "__proto__", jawsLabel: "<script>alert(1)</script>",
    printed: "no", closeUp: "__proto__", decimals: 999, pan: "__proto__", mass: -Infinity,
    titleMode: "text", title: "<script>alert(1)</script>", answerKey: true,
    beforeCaption: "<b>Before</b>", afterCaption: "<img src=x onerror=1>",
  };
  for (const def of CHEMISTRY_INSTRUMENTS_FIGURES) {
    for (const pal of [PRINT, THEME]) {
      const svg = renderDef(def, { ...def.defaults, ...hostile }, pal);
      assert.ok(svg.length > 50, `${def.type} (${pal.mode}) empty under hostile settings`);
      assert.doesNotMatch(svg, /NaN|Infinity/, def.type);
      assert.doesNotMatch(svg, /\d(?:\.\d+)?e[+-]\d+/i, `${def.type}: exponent notation`);
      assert.doesNotMatch(svg, /<script>/, def.type);
      assert.doesNotMatch(svg, /<img[\s>]/, def.type);
    }
    const printSvg = renderDef(def, { ...def.defaults, ...hostile }, PRINT);
    const hexes = [...printSvg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${def.type}: unexpected print hex ${hex} under hostile settings`);
  }
});

test("title and answer key appear (escaped) only when switched on", () => {
  const def = CHEMISTRY_INSTRUMENTS_FIGURES.find((d) => d.type === "chemistry_volume_reading");
  const plain = renderDef(def, def.defaults, PRINT);
  assert.doesNotMatch(plain, />Reading:/);
  const withKey = renderDef(def, { ...def.defaults, answerKey: true, titleMode: "text", title: "My <Title>" }, PRINT);
  assert.match(withKey, />Reading: 43\.6 mL</);
  assert.match(withKey, /My &lt;Title&gt;/);
  assert.doesNotMatch(withKey, /<Title>/);
});
