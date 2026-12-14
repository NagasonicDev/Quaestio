import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !context.parentURL?.includes("node_modules") && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { stemFigureSvg, stemFigureDefaults } = await import("../src/lib/stemFigures.ts");

const TYPES = [
  "economics_ad_as",
  "economics_business_cycle",
  "economics_cost_revenue_curves",
  "economics_money_markets",
  "economics_phillips_curve",
  "economics_production_possibilities",
  "economics_supply_demand",
];

for (const t of TYPES) {
  test(`${t} renders bounded print svg with pure-black paints only`, () => {
    const svg = stemFigureSvg({ figure_type: t, settings: stemFigureDefaults(t).settings });
    assert.ok(svg.startsWith("<svg"), t);
    assert.match(svg, /viewBox="0 0 \d+ \d+"/);
    const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) assert.ok(hex === "#000000" || hex === "#ffffff", `${t}: unexpected hex ${hex}`);
    assert.doesNotMatch(svg, /currentColor/);
    assert.doesNotMatch(svg, /var\(--stem-cat/);
    for (const banned of ["<pattern", "<clipPath", "marker-end", "<mask", "<filter", "<use"]) {
      assert.doesNotMatch(svg, new RegExp(banned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
  });

  test(`${t} renders theme svg with no pure black`, () => {
    const svg = stemFigureSvg({ figure_type: t, settings: stemFigureDefaults(t).settings }, { mode: "currentColor" });
    assert.ok(svg.startsWith("<svg"), t);
    assert.doesNotMatch(svg, /#000|#111|black/i);
  });

  test(`${t} renders from empty settings without crashing`, () => {
    const svg = stemFigureSvg({ figure_type: t, settings: {} });
    assert.ok(svg.startsWith("<svg"), t);
    assert.match(svg, /viewBox/);
  });
}

test("hostile settings produce no NaN/Infinity for any economics type", () => {
  const hostile = {
    size: "__proto__", demandSize: "__proto__", supplySize: "constructor", adSize: "__proto__",
    srasSize: "__proto__", lrasSize: "__proto__", gapSize: "__proto__", shiftSize: "__proto__",
    labelSize: "__proto__", look: "numeric", movement: "along", u2: 0, pi2: 6, longRun: true,
    dLabel: "<b>x</b>", schedule: "__proto__;__proto__",
  };
  for (const t of TYPES) {
    for (const opts of [undefined, { mode: "currentColor" }]) {
      const svg = stemFigureSvg({ figure_type: t, settings: { ...stemFigureDefaults(t).settings, ...hostile } }, opts);
      assert.ok(svg.startsWith("<svg"), t);
      assert.doesNotMatch(svg, /NaN|Infinity/, t);
    }
  }
});

test("default economics renders keep every text x within the viewBox width", () => {
  for (const t of TYPES) {
    const svg = stemFigureSvg({ figure_type: t, settings: stemFigureDefaults(t).settings });
    const m = svg.match(/viewBox="0 0 (\d+) \d+"/);
    assert.ok(m, t);
    const vw = Number(m[1]);
    const xs = [...svg.matchAll(/<text[^>]*\bx="(-?[\d.]+)"/g)].map((mm) => Number(mm[1]));
    assert.ok(xs.length > 0, t);
    for (const x of xs) assert.ok(Number.isFinite(x) && x >= 0 && x <= vw, `${t}: text x=${x} outside 0..${vw}`);
  }
});

test("supply-demand blank label mode hides dLabel text", () => {
  // Field/enum copied from upstream supply-demand/settings.ts: labels({ dLabel: 'D' }) -> dLabel + dLabelMode ('blank' from TITLE_MODES)
  const labelled = stemFigureSvg({ figure_type: "economics_supply_demand", settings: stemFigureDefaults("economics_supply_demand").settings });
  assert.match(labelled, />D</);
  const blankSettings = { ...stemFigureDefaults("economics_supply_demand").settings, dLabelMode: "blank" };
  const blank = stemFigureSvg({ figure_type: "economics_supply_demand", settings: blankSettings });
  assert.doesNotMatch(blank, />D</);
});
