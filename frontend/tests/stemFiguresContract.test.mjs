// Central contract test for every registered stem-figure type (reviewer
// MAJOR-4/5): registry uniqueness + generated-JSON sync, print-mode paint
// purity split by stroke vs fill, theme-mode no pure black, no exponent
// notation, DOCX-safe subset, and all element coordinates inside the
// viewBox at defaults (transform-aware for grouped content).
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith(".") &&
      !context.parentURL?.includes("node_modules") &&
      !/\.[cm]?[jt]sx?$/.test(specifier) &&
      !specifier.endsWith(".css") &&
      !specifier.endsWith(".json")
    ) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
    return next(url, context);
  },
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { stemFigureSvg, stemFigureDefaults, stemFigureTypeOptions } = await import("../src/lib/stemFigures.ts");

const TYPES = stemFigureTypeOptions().map((o) => o.type);

test("registry has 128 unique types synced with stem_figure_types.json", () => {
  assert.equal(TYPES.length, 128);
  assert.equal(new Set(TYPES).size, 128);
  const json = JSON.parse(
    readFileSync(new URL("../../scripts/question_import/stem_figure_types.json", import.meta.url), "utf8"),
  );
  const jsonTypes = (json.types ?? []).map((t) => t.type).sort();
  assert.deepEqual([...TYPES].sort(), jsonTypes);
});

function paintsOf(svg, kind) {
  const re = new RegExp(`(?:${kind}\\s*=|${kind}:)\\s*"?(#[0-9a-fA-F]{3,8}|none|currentColor|var\\([^)]*\\)|[a-zA-Z]+)`, "g");
  return [...svg.matchAll(re)].map((m) => m[1]);
}

function parseTransform(tf) {
  // Compose translate()/scale() occurrences left-to-right.
  let tx = 0, ty = 0, sx = 1, sy = 1;
  for (const m of tf.matchAll(/(translate|scale)\(([^)]*)\)/g)) {
    const args = m[2].split(/[\s,]+/).filter(Boolean).map(Number);
    if (m[1] === "translate") {
      tx += sx * (args[0] ?? 0);
      ty += sy * (args[1] ?? 0);
    } else {
      sx *= args[0] ?? 1;
      sy *= args[1] ?? args[0] ?? 1;
    }
  }
  return { tx, ty, sx, sy };
}

function outOfBounds(svg) {
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  assert.ok(vb, "svg has a viewBox");
  const W = Number(vb[1]);
  const H = Number(vb[2]);
  const TOL = 2;
  const bad = [];
  let stack = [{ tx: 0, ty: 0, sx: 1, sy: 1 }];
  const cur = () => stack[stack.length - 1];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*")*)>/g)) {
    const [, slash, tag, attrs] = m;
    if (tag === "g") {
      if (slash) {
        if (stack.length > 1) stack.pop();
      } else {
        const tf = attrs.match(/transform="([^"]*)"/)?.[1] ?? "";
        const p = cur();
        const l = parseTransform(tf);
        stack.push({ tx: p.tx + p.sx * l.tx, ty: p.ty + p.sy * l.ty, sx: p.sx * l.sx, sy: p.sy * l.sy });
      }
      continue;
    }
    if (slash || tag === "svg") continue;
    const { tx, ty, sx, sy } = cur();
    const num = (name) => {
      const v = attrs.match(new RegExp(`\\b${name}="(-?[\\d.]+)"`))?.[1];
      return v === undefined ? undefined : Number(v);
    };
    const checkX = (v) => v !== undefined && (v * sx + tx < -TOL || v * sx + tx > W + TOL);
    const checkY = (v) => v !== undefined && (v * sy + ty < -TOL || v * sy + ty > H + TOL);
    for (const name of ["x", "x1", "x2", "cx"]) if (checkX(num(name))) bad.push(`${tag}.${name}=${num(name)}`);
    for (const name of ["y", "y1", "y2", "cy"]) if (checkY(num(name))) bad.push(`${tag}.${name}=${num(name)}`);
    const pts = attrs.match(/\bpoints="([^"]*)"/)?.[1];
    if (pts) {
      const nums = pts.trim().split(/[\s,]+/).filter(Boolean).map(Number);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        if (checkX(nums[i]) || checkY(nums[i + 1])) bad.push(`${tag}.points@${nums[i]},${nums[i + 1]}`);
      }
    }
  }
  return bad;
}

test("every type at defaults: print paints pure black, theme no pure black, in-bounds, DOCX-safe, no exponents", () => {
  for (const type of TYPES) {
    const content = { figure_type: type, settings: stemFigureDefaults(type) };
    const print = stemFigureSvg(content);
    const theme = stemFigureSvg(content, { mode: "currentColor" });

    for (const s of paintsOf(print, "stroke")) {
      assert.ok(s === "#000000" || s === "none", `${type}: print stroke paint ${s}`);
    }
    for (const f of paintsOf(print, "fill")) {
      assert.ok(f === "#000000" || f === "#ffffff" || f === "none", `${type}: print fill paint ${f}`);
    }
    assert.ok(!/#000000|#111111|rgb\(0|black/i.test(theme.replace(/#ffffff/gi, "")), `${type}: theme pure black`);
    for (const svg of [print, theme]) {
      assert.ok(!/<(defs|clipPath|mask|filter|marker|use|pattern)\b/.test(svg), `${type}: DOCX-unsafe element`);
      assert.ok(!svg.includes("url(#"), `${type}: url(# reference`);
      const stripped = svg.replace(/#[0-9a-fA-F]{3,8}/g, "");
      assert.ok(!/\d[eE][+-]?\d/.test(stripped), `${type}: exponent notation`);
      assert.deepEqual(outOfBounds(svg), [], `${type}: out-of-bounds coordinates`);
    }
  }
});
