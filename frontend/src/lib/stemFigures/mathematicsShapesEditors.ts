// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, finite, hatchSegsPoly, isShadableFill, label, list, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type V = [number, number];
type V3 = [number, number, number];
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;

// ---- small vector helpers (upstream shapes/vec.ts, y down) ----
const add = (p: V, q: V): V => [p[0] + q[0], p[1] + q[1]];
const sub = (p: V, q: V): V => [p[0] - q[0], p[1] - q[1]];
const mul = (p: V, k: number): V => [p[0] * k, p[1] * k];
const dot = (p: V, q: V) => p[0] * q[0] + p[1] * q[1];
const cross = (p: V, q: V) => p[0] * q[1] - p[1] * q[0];
const len = (p: V) => Math.hypot(p[0], p[1]);
const unit = (p: V): V => mul(p, 1 / (len(p) || 1));
const perp = (p: V): V => [-p[1], p[0]];
const add3 = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const sub3 = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const mul3 = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];
const dot3 = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross3 = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const len3 = (p: V3) => Math.hypot(p[0], p[1], p[2]);
const unit3 = (p: V3): V3 => mul3(p, 1 / (len3(p) || 1));

// ---- sanitising helpers (shared.ts backed, prototype-safe) ----
const fmt = (n: number) => String(Number(clamp(finite(n, 0), -10000, 10000).toFixed(2)));
const r1 = (n: number) => Number(clamp(finite(n, 0), -10000, 10000).toFixed(1));
const strOf = (v: unknown, fallback: string, max = 400): string =>
  typeof v === "string" ? v.slice(0, max) : typeof v === "number" && Number.isFinite(v) ? String(v) : fallback;
const boolOf = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const intOf = (v: unknown, fallback: number, lo: number, hi: number) =>
  clamp(Math.round(finite(v, fallback)), lo, hi);
const numOf = (v: unknown, fallback: number, lo: number, hi: number) => clamp(finite(v, fallback), lo, hi);
const vecArrOf = (v: unknown, fx: number, fy: number): V =>
  Array.isArray(v) && v.length >= 2 ? [numOf(v[0], fx, -5000, 5000), numOf(v[1], fy, -5000, 5000)] : [fx, fy];
// Records from settings are read through a Map so "__proto__"/"constructor" keys stay inert data.
const recMap = (v: unknown): Map<string, unknown> => {
  const out = new Map<string, unknown>();
  if (v && typeof v === "object" && !Array.isArray(v))
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) out.set(k.slice(0, 400), val);
  return out;
};
const LABEL_SIZE_SCALE: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };
const labelScaleOf = (v: unknown) => LABEL_SIZE_SCALE[oneOf(v, ["small", "medium", "large"], "medium")] ?? 1;

const paintChunk = (kind: "fill" | "stroke", paint: string) =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const strokeChunk = (paint: string, width: number, dash?: string, opacity?: number) =>
  `${paintChunk("stroke", paint)} stroke-width="${fmt(clamp(finite(width, 2), 0.3, 12))}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opacity != null ? ` opacity="${fmt(clamp(finite(opacity, 1), 0, 1))}"` : ""}`;
const fillChunk = (paint: string, opacity?: number) =>
  `${paintChunk("fill", paint)}${opacity != null ? ` fill-opacity="${fmt(clamp(finite(opacity, 1), 0, 1))}"` : ""}`;

function lineStr(a: V, b: V, pal: StemFigurePalette, o: { paint?: string; width?: number; dash?: string; opacity?: number } = {}): string {
  const paint = o.paint ?? pal.ink;
  return `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" ${strokeChunk(paint, o.width ?? 2, o.dash, o.opacity)} />`;
}
function polylineStr(pts: V[], pal: StemFigurePalette, o: { paint?: string; width?: number; dash?: string; opacity?: number; fill?: string; fillOpacity?: number; closed?: boolean } = {}): string {
  if (pts.length < 2) return "";
  const paint = o.paint ?? pal.ink;
  const ptsStr = pts.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(" ");
  if (o.fill) {
    const shaded = isShadableFill(pal, o.fill);
    const body = `<polygon points="${ptsStr}" ${fillChunk(shaded ? "none" : o.fill, shaded ? undefined : o.fillOpacity)} ${strokeChunk(paint, o.width ?? 2, o.dash, o.opacity)} />`;
    if (!shaded) return body;
    return body + hatchSegsPoly(pts.map((p) => ({ x: p[0], y: p[1] }))).map(([x1, y1, x2, y2]) => lineStr([x1, y1], [x2, y2], pal, { width: 1.1, opacity: 0.85 })).join("");
  }
  const tag = o.closed ? "polygon" : "polyline";
  return `<${tag} points="${ptsStr}" fill="none" ${strokeChunk(paint, o.width ?? 2, o.dash, o.opacity)} />`;
}
function dotStr(p: V, r: number, pal: StemFigurePalette, paint?: string): string {
  return `<circle cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="${fmt(clamp(finite(r, 3), 0.5, 12))}" ${fillChunk(paint ?? pal.ink)} stroke="none" />`;
}
function arrowHead(tip: V, from: V, pal: StemFigurePalette, size = 11, paint?: string): string {
  const u = unit(sub(tip, from));
  const base = sub(tip, mul(u, size));
  const n = perp(u);
  const pts = `${fmt(tip[0])},${fmt(tip[1])} ${fmt(base[0] - n[0] * size * 0.42)},${fmt(base[1] - n[1] * size * 0.42)} ${fmt(base[0] + n[0] * size * 0.42)},${fmt(base[1] + n[1] * size * 0.42)}`;
  return `<polygon points="${pts}" ${fillChunk(paint ?? pal.ink)} stroke="none" />`;
}
const textW = (t: string, fs: number) => t.length * fs * 0.56 + 4;
function textEl(t: string, x: number, y: number, pal: StemFigurePalette, o: { size?: number; anchor?: string; paint?: string } = {}): string {
  if (!t) return "";
  return label(t, x, y, pal, { anchor: o.anchor ?? "middle", size: o.size ?? 16, color: o.paint });
}

// Fit intrinsic points into the authored box (letterboxed, centred), like upstream crop + Quaestio box.
function fitInto(pts: V[], W: number, H: number, margin = 10): { at: (p: V) => V; k: number } {
  const clean = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!clean.length) return { at: (p) => [clamp(p[0], 0, W), clamp(p[1], 0, H)], k: 1 };
  const xs = clean.map((p) => p[0]), ys = clean.map((p) => p[1]);
  const bw = Math.max(...xs) - Math.min(...xs) || 1, bh = Math.max(...ys) - Math.min(...ys) || 1;
  const k = Math.min((W - 2 * margin) / bw, (H - 2 * margin) / bh);
  const ox = (W - bw * k) / 2 - Math.min(...xs) * k, oy = (H - bh * k) / 2 - Math.min(...ys) * k;
  return { at: (p) => [p[0] * k + ox, p[1] * k + oy], k };
}
const boxPts = (pts: V[], pad = 12): V[] => {
  if (!pts.length) return [[0, 0], [100, 100]];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [[Math.min(...xs) - pad, Math.min(...ys) - pad], [Math.max(...xs) + pad, Math.max(...ys) + pad]];
};

// ---- safe measure parser: numbers, fractions, sqrt, pi, + - * / ( ), implicit multiplication. Never eval.
function parseMeasureRaw(input: string): number | null {
  const src = input.slice(0, 400).replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/−/g, "-").replace(/\s+/g, "");
  if (!src) return null;
  let pos = 0;
  const peek = () => src[pos] ?? "";
  function parseExpr(): number {
    let v = parseTerm();
    while (peek() === "+" || peek() === "-") { const op = src[pos++]; const r = parseTerm(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function parseTerm(): number {
    let v = parseFactor();
    for (;;) {
      if (peek() === "*" || peek() === "/") { const op = src[pos++]; const r = parseFactor(); v = op === "*" ? v * r : v / r; }
      else if (peek() && /[0-9.(s]/.test(peek()) && !src.startsWith("sqrt", pos) || (peek() && /[0-9.(]/.test(peek()))) v *= parseFactor();
      else break;
    }
    return v;
  }
  function parseFactor(): number {
    if (peek() === "-") { pos++; return -parseFactor(); }
    if (peek() === "+") { pos++; return parseFactor(); }
    let v = parsePrimary();
    if (peek() === "^") { pos++; v = Math.pow(v, parseFactor()); }
    return v;
  }
  function parsePrimary(): number {
    if (src.startsWith("sqrt", pos)) {
      pos += 4;
      if (peek() === "(") { pos++; const v = parseExpr(); if (peek() !== ")") throw 0; pos++; return Math.sqrt(v); }
      if (peek() === "2") { pos++; return Math.SQRT2; }
      return Math.sqrt(Math.abs(parsePrimary()));
    }
    if (src.startsWith("pi", pos)) { pos += 2; return Math.PI; }
    if (peek() === "(") { pos++; const v = parseExpr(); if (peek() !== ")") throw 0; pos++; return v; }
    const m = /^\d+(?:\.\d+)?(?:e[+-]?\d+)?/i.exec(src.slice(pos));
    if (!m) throw 0;
    pos += m[0].length;
    return Number(m[0]);
  }
  try {
    const v = parseExpr();
    if (pos !== src.length || !Number.isFinite(v) || Math.abs(v) > 1e9) return null;
    return v;
  } catch { return null; }
}
const parseMeasure = (v: unknown, fallback: number): number => {
  const parsed = typeof v === "number" ? (Number.isFinite(v) ? v : null) : parseMeasureRaw(String(v ?? ""));
  return parsed !== null && parsed > 0 && parsed <= 1e6 ? parsed : fallback;
};
const measureGiven = (v: unknown): number | null => {
  const parsed = typeof v === "number" ? (Number.isFinite(v) ? v : null) : parseMeasureRaw(String(v ?? ""));
  return parsed !== null && parsed > 0 && parsed <= 1e6 ? parsed : null;
};
// Display a stored measure the way upstream writes math (plain approximation, escaped at render).
const prettyMeasure = (t: string) => t.replace(/sqrt\(/g, "√(").replace(/sqrt/g, "√").replace(/pi/g, "π");
const roundTo = (v: number, places: number) => String(Number(clamp(finite(v, 0), -1e9, 1e9).toFixed(clamp(Math.round(finite(places, 1)), 0, 6))));
// upstream moved offsets: "length:4,-6;vC:0,3"
const movedMap = (v: unknown): Map<string, V> => {
  const out = new Map<string, V>();
  for (const item of strOf(v, "", 400).split(";")) {
    const m = /^([A-Za-z]+):(-?[\d.]+),(-?[\d.]+)$/.exec(item.trim());
    if (m) out.set(m[1], [clamp(Number(m[2]), -1000, 1000), clamp(Number(m[3]), -1000, 1000)]);
  }
  return out;
};

// ---- 3D shape settings (upstream generators/3d-shape/settings.ts, verbatim defaults) ----
const SHAPE_PARTS = ["length", "width", "triBase", "triHeight", "side", "radius", "height", "lean", "edge", "slant", "hyp", "apothem"] as const;
const SHAPE_MEASURES = ["length", "width", "triBase", "triHeight", "side", "radius", "height", "lean", "edge", "slant"] as const;
const LABEL_MODES = ["auto", "measure", "text", "none"] as const;
const SIDE_COUNTS = [3, 4, 5, 6, 7, 8] as const;
function shapeDefaults(kind: string): Record<string, unknown> {
  const opening: Record<string, unknown> = kind === "cylinder" || kind === "cone" || kind === "sphere" ? { shape: kind } : kind === "pyramid" ? { shape: "pyramid", length: "6", width: "6" } : {};
  const d: Record<string, unknown> = {
    shape: "prism", base: "rectangle", sides: 6, length: "5", width: "3", triBase: "6", triHeight: "4", side: "4", radius: "3", height: "4", lean: "2", edge: "", slant: "",
    pose: "auto", oblique: false, leanTo: "right", depth: "right", diameter: false, bowl: false, hidden: true, showHeight: true, square: true, names: false, nameList: "", unit: "cm", round: 1, moved: "", labelSize: "medium", ...opening,
  };
  for (const k of SHAPE_PARTS) { d[`${k}Label`] = "auto"; d[`${k}Text`] = ""; }
  return d;
}
type CleanShape = {
  d: Record<string, unknown>; shape: string; base: string; sides: number; pose: string; leanTo: string; depth: string;
  diameter: boolean; bowl: boolean; hidden: boolean; showHeight: boolean; square: boolean; names: boolean; oblique: boolean;
  nameList: string; unit: string; round: number; labelSize: string;
  text: Record<string, string>; labelMode: Record<string, string>; labelText: Record<string, string>; moved: Map<string, V>;
};
function cleanShape(s: S, kind: string): CleanShape {
  const d = shapeDefaults(kind);
  const shapes = kind === "sphere" ? ["sphere", "hemisphere"] : [kind];
  const shape = oneOf(s.shape, shapes, String(d.shape));
  const bases = kind === "pyramid" ? ["rectangle", "regular"] : ["rectangle", "right", "isosceles", "regular"];
  const textRec: Record<string, string> = {}, labelMode: Record<string, string> = {}, labelText: Record<string, string> = {};
  for (const k of SHAPE_MEASURES) textRec[k] = strOf(s[k], String(d[k] ?? ""));
  for (const k of SHAPE_PARTS) {
    labelMode[k] = oneOf(s[`${k}Label`], LABEL_MODES, "auto");
    labelText[k] = strOf(s[`${k}Text`], "");
  }
  return {
    d, shape, base: oneOf(s.base, bases, "rectangle"), sides: SIDE_COUNTS.includes(Math.round(numOf(s.sides, 6, 1, 20)) as (typeof SIDE_COUNTS)[number]) ? Math.round(numOf(s.sides, 6, 1, 20)) : 6,
    pose: oneOf(s.pose, ["auto", "stand", "lie"], "auto"), leanTo: oneOf(s.leanTo, ["right", "left"], "right"), depth: oneOf(s.depth, ["right", "left"], "right"),
    diameter: boolOf(s.diameter, false), bowl: boolOf(s.bowl, false), hidden: boolOf(s.hidden, true), showHeight: boolOf(s.showHeight, true),
    square: boolOf(s.square, true), names: boolOf(s.names, false), oblique: boolOf(s.oblique, false), nameList: strOf(s.nameList, ""), unit: strOf(s.unit, "cm"),
    round: [0, 1, 2].includes(Math.round(numOf(s.round, 1, 0, 10))) ? Math.round(numOf(s.round, 1, 0, 10)) : 1, labelSize: oneOf(s.labelSize, ["small", "medium", "large"], "medium"),
    text: textRec, labelMode, labelText, moved: movedMap(s.moved),
  };
}
type ShapeForm = { shape: string; base: string; sides: number; lie: boolean; oblique: boolean; parts: string[] };
type ShapeSolved = { form: ShapeForm; values: Record<string, number>; given: Record<string, number | null> };
function solveShape(c: CleanShape, d: Record<string, unknown>): ShapeSolved {
  const shape = c.shape, base = c.base;
  const isTri = base === "right" || base === "isosceles";
  const lie = shape === "prism" && base !== "rectangle" && (c.pose === "lie" || (c.pose === "auto" && isTri));
  const canLean = shape !== "sphere" && shape !== "hemisphere";
  const oblique = canLean && c.oblique && !lie;
  const parts: string[] = [];
  if (shape === "prism" || shape === "pyramid") {
    if (base === "rectangle") parts.push("length", "width");
    else if (base === "regular") parts.push("side", "apothem");
    else if (shape === "prism") parts.push("triBase", "triHeight", "hyp");
  }
  if (shape === "cylinder" || shape === "cone" || shape === "sphere" || shape === "hemisphere") parts.push("radius");
  if (canLean) parts.push("height");
  if (oblique) parts.push("lean");
  if (oblique && (shape === "prism" || shape === "cylinder")) parts.push("edge");
  if (!oblique && (shape === "pyramid" || shape === "cone")) parts.push("slant");
  const form: ShapeForm = { shape, base, sides: c.sides, lie, oblique, parts };
  const given: Record<string, number | null> = {}, values: Record<string, number> = {};
  for (const k of SHAPE_MEASURES) {
    given[k] = parts.includes(k) ? measureGiven(c.text[k]) : null;
    values[k] = given[k] ?? parseMeasure(d[k], 1);
  }
  if (base === "right") values.hyp = Math.hypot(values.triBase, values.triHeight);
  if (base === "isosceles") values.hyp = Math.hypot(values.triBase / 2, values.triHeight);
  if (parts.includes("apothem")) values.apothem = values.side / (2 * Math.tan(Math.PI / form.sides));
  if (oblique && (shape === "prism" || shape === "cylinder")) {
    const eGiven = measureGiven(c.text.edge);
    if (eGiven !== null && given.height === null && given.lean !== null) values.height = Math.sqrt(Math.max(0.0025, eGiven * eGiven - given.lean * given.lean));
    else if (eGiven !== null && given.lean === null && given.height !== null) values.lean = Math.sqrt(Math.max(0.0025, eGiven * eGiven - given.height * given.height));
    values.edge = eGiven ?? Math.hypot(values.height, values.lean);
  }
  const rTrue = c.diameter ? values.radius / 2 : values.radius;
  if ((shape === "pyramid" || shape === "cone") && !oblique) {
    const slGiven = measureGiven(c.text.slant);
    const inner = shape === "cone" ? rTrue : base === "regular" ? values.apothem ?? 1 : values.width / 2;
    if (slGiven !== null && given.height === null) values.height = Math.sqrt(Math.max(0.05, slGiven * slGiven - inner * inner));
    values.slant = slGiven ?? Math.hypot(values.height, inner);
  }
  given.hyp = parts.includes("hyp") ? values.hyp ?? null : null;
  given.apothem = parts.includes("apothem") ? values.apothem ?? null : null;
  if (parts.includes("hyp") && given.hyp === null) given.hyp = values.hyp ?? null;
  return { form, values, given };
}
// ---- 3D shape layout: upstream 2D oblique projection (never WebGL), sampled arcs ----
type RawEdge = { a: V; b: V; hidden: boolean };
type RawArc = { pts: V[]; hidden: boolean };
type RawLabel = { text: string; x: number; y: number; size: number; anchor: string };
type ShapeRaw = { edges: RawEdge[]; arcs: RawArc[]; extras: { a: V; b: V; dashed: boolean }[]; squares: V[][]; dots: V[]; labels: RawLabel[]; points: V[]; fs: number };
const FIT_W = 420, FIT_H = 300, PAD12 = 12, SQUARE12 = 12, DEPTH_K = 0.5, SLOPE_K = Math.SQRT1_2;
const add3v = add3, sub3v = sub3;
function basePolygon3(base: string, sides: number, v: Record<string, number>): V[] {
  if (base === "rectangle") return [[0, 0], [v.length, 0], [v.length, v.width], [0, v.width]];
  if (base === "right") return [[0, 0], [v.triBase, 0], [0, v.triHeight]];
  if (base === "isosceles") return [[0, 0], [v.triBase, 0], [v.triBase / 2, v.triHeight]];
  const R = v.side / (2 * Math.sin(Math.PI / sides));
  return Array.from({ length: sides }, (_, i) => {
    const a = -Math.PI / 2 - Math.PI / sides + (i * 2 * Math.PI) / sides;
    return [R * Math.cos(a), R * Math.sin(a)] as V;
  });
}
function normal3(ps: V3[]): V3 {
  const n: V3 = [0, 0, 0];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  return n;
}
const mid3v = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
const avg3v = (ps: V3[]): V3 => ps.reduce((t, p) => add3v(t, p), [0, 0, 0] as V3).map((c) => c / Math.max(1, ps.length)) as V3;
const letterOf = (i: number) => String.fromCharCode(65 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26)) : "");

function buildShapeRaw(c: CleanShape, solved: ShapeSolved): ShapeRaw {
  const { form, values: v, given } = solved;
  const FS = 20 * labelScaleOf(c.labelSize);
  const NAME_FS = 21 * labelScaleOf(c.labelSize);
  const dir = c.depth === "right" ? 1 : -1;
  const ld = c.leanTo === "right" ? 1 : -1;
  const lean = form.oblique ? v.lean * ld : 0;
  const round = !(form.shape === "prism" || form.shape === "pyramid");
  const flat = ([x, y, z]: V3): V => (round ? [x, -(y + z * DEPTH_K * SLOPE_K)] : [x + dir * z * DEPTH_K * SLOPE_K, -(y + z * DEPTH_K * SLOPE_K)]);
  const view: V3 = [-dir * DEPTH_K * SLOPE_K, -DEPTH_K * SLOPE_K, 1];
  let corners: V3[] = [], faces: number[][] = [], bottomCount = 0;
  const circles: { c: V3; r: number }[] = [];
  let apex: V3 | null = null;
  let sphereObj: { c: V3; r: number } | null = null;
  const r = form.parts.includes("radius") ? (c.diameter ? v.radius / 2 : v.radius) : 0;
  if (!round) {
    const base = basePolygon3(form.base, form.sides, v);
    const n = base.length; bottomCount = n;
    if (form.shape === "prism") {
      corners = form.lie ? [...base.map(([u, w]): V3 => [u, w, 0]), ...base.map(([u, w]): V3 => [u, w, v.height])]
        : [...base.map(([u, w]): V3 => [u, 0, w]), ...base.map(([u, w]): V3 => [u + lean, v.height, w])];
      faces = [base.map((_, i) => i), base.map((_, i) => n + i), ...base.map((_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])];
    } else {
      const cen = avg3v(base.map(([u, w]): V3 => [u, 0, w]));
      apex = [cen[0] + lean, v.height, cen[2]];
      corners = [...base.map(([u, w]): V3 => [u, 0, w]), apex];
      faces = [base.map((_, i) => i), ...base.map((_, i) => [i, (i + 1) % n, n])];
    }
  } else if (form.shape === "cylinder") circles.push({ c: [0, 0, 0], r }, { c: [lean, v.height, 0], r });
  else if (form.shape === "cone") { circles.push({ c: [0, 0, 0], r }); apex = [lean, v.height, 0]; }
  else { sphereObj = { c: [0, 0, 0], r }; circles.push({ c: [0, 0, 0], r }); }
  const ryOf = (rad: number) => rad * DEPTH_K * SLOPE_K;
  const rawPoints: V[] = corners.map(flat);
  if (apex) rawPoints.push(flat(apex));
  for (const ci of circles) { const m = flat(ci.c); rawPoints.push([m[0] - ci.r, m[1] - ryOf(ci.r)], [m[0] + ci.r, m[1] + ryOf(ci.r)]); }
  if (sphereObj) {
    const m = flat(sphereObj.c);
    const up = form.shape === "hemisphere" && c.bowl ? 0 : sphereObj.r;
    const down = form.shape === "hemisphere" && !c.bowl ? ryOf(sphereObj.r) : sphereObj.r;
    rawPoints.push([m[0] - sphereObj.r, m[1] - up], [m[0] + sphereObj.r, m[1] + down]);
  }
  if (form.oblique) {
    const tops = form.shape === "prism" ? corners.slice(bottomCount) : form.shape === "cylinder" ? [circles[1].c] : [apex!];
    for (const p of tops) rawPoints.push(flat([p[0], 0, p[2]]));
  }
  const xs0 = rawPoints.map((p) => p[0]), ys0 = rawPoints.map((p) => p[1]);
  const scaleF = Math.min(FIT_W / (Math.max(...xs0) - Math.min(...xs0) || 1), FIT_H / (Math.max(...ys0) - Math.min(...ys0) || 1));
  const [x0, y0] = [Math.min(...xs0), Math.min(...ys0)];
  const at = (p: V3): V => { const [x, y] = flat(p); return [(x - x0) * scaleF, (y - y0) * scaleF]; };
  const edges: RawEdge[] = [], arcs: RawArc[] = [], extras: { a: V; b: V; dashed: boolean }[] = [], squares: V[][] = [], dots: V[] = [], outline: V[] = [];
  const pts = corners.map(at);
  if (!round && corners.length) {
    const centroid3 = avg3v(corners);
    const facing = faces.map((f) => {
      const nrm = normal3(f.map((i) => corners[i]));
      const out = dot3(nrm, sub3v(avg3v(f.map((i) => corners[i])), centroid3)) < 0 ? -1 : 1;
      return out * dot3(nrm, view) < 0;
    });
    const seen = new Map<string, boolean>();
    faces.forEach((f, fi) => f.forEach((a, k) => {
      const b = f[(k + 1) % f.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      seen.set(key, (seen.get(key) ?? false) || facing[fi]);
    }));
    for (const [key2, visible] of seen) {
      const [a, b] = key2.split("-").map(Number);
      if (pts[a] && pts[b]) edges.push({ a: pts[a], b: pts[b], hidden: !visible });
    }
    outline.push(...pts);
  }
  const oval = (cc: V3, rad: number) => ({ m: at(cc), rx: rad * scaleF, ry: ryOf(rad) * scaleF });
  const onOval = (o: { m: V; rx: number; ry: number }, phi: number): V => [o.m[0] + o.rx * Math.cos(phi), o.m[1] + o.ry * Math.sin(phi)];
  const arcPts = (o: { m: V; rx: number; ry: number }, from: number, to: number, hidden: boolean) => {
    let t1 = to; while (t1 <= from) t1 += 2 * Math.PI;
    const steps = Math.max(8, Math.ceil(((t1 - from) / Math.PI) * 8));
    const pp: V[] = [];
    for (let i = 0; i <= steps; i++) pp.push(onOval(o, from + ((t1 - from) * i) / steps));
    outline.push(...pp);
    arcs.push({ pts: pp, hidden });
  };
  const ovals = circles.map((cc) => oval(cc.c, cc.r));
  if (form.shape === "cylinder" && ovals.length === 2) {
    const [lo, hi] = ovals;
    const T = sub(hi.m, lo.m);
    const phi = Math.atan2(-T[0] / Math.max(lo.rx, 1e-9), T[1] / Math.max(lo.ry, 1e-9));
    for (const f of [phi, phi + Math.PI]) edges.push({ a: onOval(lo, f), b: onOval(hi, f), hidden: false });
    const middleP = onOval(lo, phi + Math.PI / 2);
    const backFirst = dot(sub(middleP, lo.m), T) > 0;
    arcPts(lo, phi, phi + Math.PI, backFirst);
    arcPts(lo, phi + Math.PI, phi + 2 * Math.PI, !backFirst);
    arcPts(hi, 0, Math.PI, false); arcPts(hi, Math.PI, 2 * Math.PI, false);
  } else if (form.shape === "cone" && ovals.length && apex) {
    const o = ovals[0]; const tip = at(apex);
    const q: V = [(tip[0] - o.m[0]) / Math.max(o.rx, 1e-9), (tip[1] - o.m[1]) / Math.max(o.ry, 1e-9)];
    const ql = len(q);
    if (ql <= 1) { arcPts(o, 0, Math.PI, false); arcPts(o, Math.PI, 2 * Math.PI, false); }
    else {
      const toward = Math.atan2(q[1], q[0]); const spread = Math.acos(Math.min(1, 1 / ql));
      for (const f of [toward - spread, toward + spread]) edges.push({ a: tip, b: onOval(o, f), hidden: false });
      arcPts(o, toward - spread, toward + spread, true);
      arcPts(o, toward + spread, toward - spread + 2 * Math.PI, false);
    }
    outline.push(tip);
  } else if (sphereObj && ovals.length) {
    const o = ovals[0]; const R = o.rx;
    const circleOval = { m: o.m, rx: R, ry: R };
    if (form.shape === "sphere") { arcPts(circleOval, 0, Math.PI, false); arcPts(circleOval, Math.PI, 2 * Math.PI, false); arcPts(o, 0, Math.PI, false); arcPts(o, Math.PI, 2 * Math.PI, true); }
    else if (!c.bowl) { arcPts(circleOval, Math.PI, 2 * Math.PI, false); arcPts(o, 0, Math.PI, false); arcPts(o, Math.PI, 2 * Math.PI, true); }
    else { arcPts(circleOval, 0, Math.PI, false); arcPts(o, 0, Math.PI, false); arcPts(o, Math.PI, 2 * Math.PI, false); }
  }
  // labels (simplified placer: beside the segment, away from the frame centre; moved offsets honoured)
  const labels: RawLabel[] = [];
  const unitText = c.unit.trim() ? ` ${c.unit.trim()}` : "";
  const contentOf = (k: string): string | null => {
    if (!form.parts.includes(k)) return null;
    let mode = c.labelMode[k] ?? "auto";
    if (mode === "auto") mode = given[k] != null ? "measure" : "none";
    if (mode === "text") { const t = c.labelText[k] ?? ""; return t.trim() ? t.slice(0, 400) : null; }
    if (mode !== "measure") return null;
    const txt = given[k] != null && c.text[k] ? prettyMeasure(c.text[k]) : roundTo(v[k] ?? 0, c.round);
    return txt + unitText;
  };
  const shownPart = (k: string) => contentOf(k) !== null;
  const frameCenter: V = outline.length ? [(Math.min(...outline.map((p) => p[0])) + Math.max(...outline.map((p) => p[0]))) / 2, (Math.min(...outline.map((p) => p[1])) + Math.max(...outline.map((p) => p[1]))) / 2] : at([0, 0, 0]);
  const reachApprox = (t: string, n: V, size: number) => (textW(t, size) / 2) * Math.abs(n[0]) + (size * 0.6) * Math.abs(n[1]);
  function labelOn(k: string, a: V, b: V, side?: V) {
    const txt = contentOf(k); if (!txt) return;
    const t = unit(sub(b, a));
    const m = add(a, mul(sub(b, a), 0.5));
    let n = perp(t);
    const want = side ?? sub(m, frameCenter);
    if (dot(n, want) < 0) n = mul(n, -1);
    let pos = add(m, mul(n, 6 + reachApprox(txt, n, FS)));
    const off = c.moved.get(k);
    if (off) pos = add(pos, add(mul(t, off[0]), mul(n, off[1])));
    labels.push({ text: txt, x: pos[0], y: pos[1], size: FS, anchor: "middle" });
  }
  const squareAt = (foot: V, t1: V, t2: V) => {
    if (!c.square) return;
    const u1 = unit(sub(t1, foot)), u2 = unit(sub(t2, foot));
    const q = Math.min(SQUARE12, 0.4 * len(sub(t1, foot)), 0.4 * len(sub(t2, foot)));
    if (q > 0.5) squares.push([add(foot, mul(u1, q)), add(foot, add(mul(u1, q), mul(u2, q))), add(foot, mul(u2, q))]);
  };
  const DOWN: V = [0, 1], UP: V = [0, -1], SIDE: V = [dir, 0], OTHER_SIDE: V = [-dir, 0];
  const nB = bottomCount;
  function dropHeight(top: V3, from: V3, labelSide: V) {
    if (!c.showHeight) return;
    const foot3: V3 = [top[0], 0, top[2]];
    const [tp, fp, bp] = [at(top), at(foot3), at(from)];
    extras.push({ a: fp, b: tp, dashed: true }); outline.push(fp);
    const overhangs = form.oblique && Math.abs(top[0] - from[0]) > 1e-9;
    if (overhangs) { extras.push({ a: bp, b: fp, dashed: true }); squareAt(fp, tp, bp); }
    labelOn("height", fp, tp, labelSide);
    if (overhangs) labelOn("lean", bp, fp, DOWN);
  }
  const widthEdge = (): [V, V] => {
    const right = (dir === 1) !== (form.oblique && ld === dir);
    return right ? [pts[1], pts[2]] : [pts[0], pts[3]];
  };
  if (form.shape === "prism" && pts.length >= 2 * nB && nB >= 3) {
    const B = (i: number) => pts[i], T = (i: number) => pts[nB + i];
    const near = dir === 1 ? 0 : 1;
    if (form.base === "rectangle") { labelOn("length", B(0), B(1), DOWN); if (pts[3]) labelOn("width", ...widthEdge()); }
    else if (form.base === "regular") {
      labelOn("side", B(0), B(1), DOWN);
      if (shownPart("apothem")) {
        const face = form.lie ? corners.slice(0, nB) : corners.slice(nB);
        const cen = at(avg3v(face));
        const e = form.lie ? mul(add(B(0), B(1)), 0.5) : mul(add(T(0), T(1)), 0.5);
        extras.push({ a: cen, b: e, dashed: false }); dots.push(cen);
        squareAt(e, cen, form.lie ? B(1) : T(1));
        labelOn("apothem", cen, e, form.lie ? SIDE : UP);
      }
    } else {
      labelOn("triBase", B(0), B(1), DOWN);
      if (form.base === "right") { labelOn("triHeight", B(0), B(2), form.lie ? [-1, 0] : undefined); if (form.lie) squareAt(B(0), B(1), B(2)); }
      else if (shownPart("triHeight")) {
        const foot = mul(add(B(0), B(1)), 0.5);
        extras.push({ a: foot, b: B(2), dashed: true }); squareAt(foot, B(2), B(1));
        labelOn("triHeight", foot, B(2), form.lie ? [-1, 0] : OTHER_SIDE);
      }
      if (pts[2]) labelOn("hyp", B(1), B(2));
    }
    if (form.lie) { const far = dir === 1 ? 1 : 0; if (pts[nB + far]) labelOn("height", B(far), pts[nB + far]); }
    else if (!form.oblique) labelOn("height", B(near), T(near), OTHER_SIDE);
    else {
      const k2 = ld === 1 ? 1 : 0;
      dropHeight(corners[nB + k2], corners[k2], [ld, 0]);
      const outF = (i: number) => ld * (B(i)[0] + T(i)[0]);
      let j = 0; for (let i = 1; i < nB; i++) if (outF(i) > outF(j) + 1e-6) j = i;
      if (j === k2) labelOn("edge", B(j), T(j), [-ld, 0]); else labelOn("edge", B(j), T(j), [ld, 0]);
    }
  } else if (form.shape === "pyramid" && pts.length > nB) {
    const B = (i: number) => pts[i];
    if (form.base === "rectangle") { labelOn("length", B(0), B(1), DOWN); labelOn("width", ...widthEdge()); }
    else labelOn("side", B(0), B(1), DOWN);
    const c3 = avg3v(corners.slice(0, nB));
    const cen = at(c3);
    const frontMid = mul(add(B(0), B(1)), 0.5);
    if (shownPart("apothem")) { extras.push({ a: cen, b: frontMid, dashed: true }); squareAt(frontMid, cen, B(1)); labelOn("apothem", cen, frontMid, OTHER_SIDE); }
    if (!form.oblique) {
      if (c.showHeight) { extras.push({ a: cen, b: pts[nB], dashed: true }); squareAt(cen, pts[nB], frontMid); labelOn("height", cen, pts[nB], OTHER_SIDE); }
      if (shownPart("slant")) { extras.push({ a: frontMid, b: pts[nB], dashed: true }); squareAt(frontMid, pts[nB], B(1)); labelOn("slant", frontMid, pts[nB], SIDE); }
    } else dropHeight(apex!, c3, [ld, 0]);
  } else if (form.shape === "cylinder" || form.shape === "cone" || sphereObj) {
    const o = form.shape === "cylinder" ? ovals[1] : ovals[0];
    if (o) {
      const toward = form.oblique ? -ld : 1;
      const rim: V = [o.m[0] + toward * o.rx, o.m[1]];
      const start: V = c.diameter ? [o.m[0] - toward * o.rx, o.m[1]] : o.m;
      if (shownPart("radius")) {
        extras.push({ a: start, b: rim, dashed: form.shape === "cone" });
        if (!c.diameter) dots.push(o.m);
        labelOn("radius", start, rim, form.shape === "cone" && !form.oblique ? DOWN : UP);
      }
      if (form.shape === "cylinder" && ovals.length === 2) {
        const [lo, hi] = ovals;
        if (!form.oblique) labelOn("height", [lo.m[0] + lo.rx, lo.m[1]], [hi.m[0] + hi.rx, hi.m[1]], [1, 0]);
        else {
          dropHeight(circles[1].c, circles[0].c, [ld, 0]);
          const sideEdges = edges.filter((e) => !e.hidden);
          if (sideEdges.length >= 2) {
            const outer = ld * (sideEdges[0].a[0] + sideEdges[0].b[0]) > ld * (sideEdges[1].a[0] + sideEdges[1].b[0]) ? sideEdges[0] : sideEdges[1];
            labelOn("edge", outer.a, outer.b, [ld, 0]);
          }
        }
      } else if (form.shape === "cone" && apex) {
        const tip = at(apex);
        if (!form.oblique) {
          if (c.showHeight) { extras.push({ a: o.m, b: tip, dashed: true }); squareAt(o.m, tip, rim); labelOn("height", o.m, tip, [-1, 0]); }
          const vis = edges.filter((e) => !e.hidden);
          if (vis.length) { const rightE = vis.reduce((best, e) => (e.b[0] > best.b[0] ? e : best), vis[0]); labelOn("slant", rightE.b, rightE.a, [1, 0]); }
        } else dropHeight(apex, [0, 0, 0], [ld, 0]);
      }
    }
  }
  if (c.names && !round) {
    const typed = c.nameList.split(/\s+/).filter(Boolean);
    corners.forEach((_, i) => {
      const name = typed[i] && typed[i] !== "_" ? typed[i].slice(0, 400) : letterOf(i);
      let out = unit(sub(pts[i], frameCenter));
      if (!len(sub(pts[i], frameCenter))) out = UP;
      let pos = add(pts[i], mul(out, 7 + reachApprox(name, out, NAME_FS)));
      const off = c.moved.get(`v${letterOf(i)}`);
      if (off) pos = add(pos, add(mul(out, off[1]), mul(perp(out), off[0])));
      labels.push({ text: name, x: pos[0], y: pos[1], size: NAME_FS, anchor: "middle" });
    });
  }
  const points: V[] = [...outline, ...extras.flatMap((e) => [e.a, e.b])];
  for (const l of labels) points.push([l.x - textW(l.text, l.size) / 2, l.y - l.size / 2], [l.x + textW(l.text, l.size) / 2, l.y + l.size / 2]);
  return { edges: c.hidden ? edges : edges.filter((e) => !e.hidden), arcs: c.hidden ? arcs : arcs.filter((a) => !a.hidden), extras, squares, dots, labels, points, fs: FS };
}
function renderShapeRaw(raw: ShapeRaw, W: number, H: number, pal: StemFigurePalette): string {
  const { at, k } = fitInto(boxPts(raw.points, PAD12), W, H, 8);
  const lw = clamp(2.2 * k, 1, 4), hw = clamp(1.4 * k, 0.6, 2.4);
  let out = "";
  for (const e of raw.edges) if (e.hidden) out += lineStr(at(e.a), at(e.b), pal, { width: hw, dash: "6 5" });
  for (const a of raw.arcs) if (a.hidden) out += polylineStr(a.pts.map(at), pal, { width: hw, dash: "6 5" });
  for (const e of raw.extras) out += lineStr(at(e.a), at(e.b), pal, { width: hw, dash: e.dashed ? "6 5" : undefined });
  for (const sq of raw.squares) out += polylineStr(sq.map(at), pal, { width: hw });
  for (const e of raw.edges) if (!e.hidden) out += lineStr(at(e.a), at(e.b), pal, { width: lw });
  for (const a of raw.arcs) if (!a.hidden) out += polylineStr(a.pts.map(at), pal, { width: lw });
  for (const d of raw.dots) out += dotStr(at(d), clamp(3 * k, 1.2, 5), pal);
  for (const l of raw.labels) { const p = at([l.x, l.y]); out += textEl(l.text, p[0], p[1] + clamp(l.size * k, 8, 30) * 0.35, pal, { size: clamp(l.size * k, 8, 30), anchor: l.anchor }); }
  return out;
}
const shapeRenderer = (kind: string): Render => (s, W, H, pal) => {
  const w = numOf(W, 480, 40, 2000), h = numOf(H, 340, 40, 2000);
  const c = cleanShape(s ?? {}, kind);
  return renderShapeRaw(buildShapeRaw(c, solveShape(c, c.d)), w, h, pal);
};
// ---- Net (upstream generators/net): unfold faces, folds/cuts, tabs, labels, solid beside ----
const NET_PARTS = ["length", "width", "triBase", "triHeight", "side", "radius", "height", "slant", "hyp", "apothem", "slantW", "circ", "angle"] as const;
const NET_MEASURES = ["length", "width", "triBase", "triHeight", "side", "radius", "height", "slant"] as const;
const NET_SHOWN = new Set(["hyp", "slantW", "slant"]);
const CUBE_NETS: [number, number][][] = [
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]],
];
function foldCube(cells: [number, number][]): string[][] | null {
  const cornersOfC = ([cc, rr]: [number, number]): [number, number][] => [[cc, rr], [cc + 1, rr], [cc + 1, rr + 1], [cc, rr + 1]];
  const atMap = new Map(cells.map((cell, i) => [cell.join(","), i]));
  const placed: ({ corners: V3[]; inward: V3 } | null)[] = cells.map(() => null);
  placed[0] = { corners: cornersOfC(cells[0]).map(([x, y]): V3 => [x - cells[0][0], y - cells[0][1], 0]), inward: [0, 0, 1] };
  const queue = [0];
  const SIDES: [number, number, [number, number], [number, number]][] = [[0, -1, [0, 1], [3, 2]], [1, 0, [1, 2], [0, 3]], [0, 1, [3, 2], [0, 1]], [-1, 0, [0, 3], [1, 2]]];
  while (queue.length) {
    const i = queue.shift()!;
    const here = placed[i]!;
    for (const [dc, dr, shared, away] of SIDES) {
      const j = atMap.get(`${cells[i][0] + dc},${cells[i][1] + dr}`);
      if (j === undefined || placed[j]) continue;
      const toward = sub3v(here.corners[shared[0]], here.corners[away[0]]);
      const corners: V3[] = [] as unknown as V3[];
      const theirs = cornersOfC(cells[j]), mine = cornersOfC(cells[i]);
      theirs.forEach(([x, y], k) => { const same = mine.findIndex(([u, v]) => u === x && v === y); if (same >= 0) corners[k] = here.corners[same]; });
      theirs.forEach(([x, y], k) => {
        if (corners[k]) return;
        const back = theirs.findIndex(([u, v]) => u === x - dc && v === y - dr);
        corners[k] = add3v(corners[back], here.inward);
      });
      placed[j] = { corners, inward: [-toward[0], -toward[1], -toward[2]] };
      queue.push(j);
    }
  }
  if (placed.some((p) => !p)) return null;
  const facesSet = new Set(placed.map((p) => p!.corners.map((c) => c.map((x) => Math.round(x)).join(",")).sort().join(" ")));
  if (facesSet.size !== cells.length) return null;
  return placed.map((p) => p!.corners.map((c) => c.map((x) => Math.round(x)).join(",")));
}
type NetFace = { kind: "poly"; pts: V[]; ids: string[] } | { kind: "circle"; c: V; r: number } | { kind: "sector"; apex: V; r: number; from: number; to: number };
type NetInner = { part: string; a: V; b: V; face: number; square: boolean; dot: boolean; dashed: boolean };
const netEdgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const faceArea = (f: NetFace): number => {
  if (f.kind === "circle") return Math.PI * f.r * f.r;
  if (f.kind === "sector") return (f.r * f.r * (f.to - f.from)) / 2;
  return Math.abs(f.pts.reduce((t, p, i) => t + cross(p, f.pts[(i + 1) % f.pts.length]), 0)) / 2;
};
const faceMiddle = (f: NetFace): V => {
  if (f.kind === "circle") return f.c;
  if (f.kind === "sector") { const m = (f.from + f.to) / 2; return add(f.apex, [Math.cos(m) * f.r * 0.62, Math.sin(m) * f.r * 0.62]); }
  return mul(f.pts.reduce((t, p) => add(t, p), [0, 0] as V), 1 / Math.max(1, f.pts.length));
};
function netDefaults(): Record<string, unknown> {
  const d: Record<string, unknown> = {
    shape: "prism", base: "rectangle", sides: 6, cubeNet: 1, length: "5", width: "3", triBase: "6", triHeight: "4", side: "4", radius: "3", height: "4", slant: "",
    diameter: false, fold: "dashed", tabs: false, shade: false, faceText: "none", square: true, showShape: false, unit: "cm", round: 1, moved: "", labelSize: "medium",
  };
  for (const k of NET_PARTS) { d[`${k}Label`] = NET_SHOWN.has(k) ? "measure" : "auto"; d[`${k}Text`] = ""; }
  return d;
}
type CleanNet = {
  d: Record<string, unknown>; shape: string; base: string; sides: number; cubeNet: number; diameter: boolean;
  fold: string; tabs: boolean; shade: boolean; faceText: string; square: boolean; showShape: boolean;
  unit: string; round: number; labelSize: string; text: Record<string, string>; labelMode: Record<string, string>; labelText: Record<string, string>; moved: Map<string, V>;
};
function cleanNet(s: S): CleanNet {
  const d = netDefaults();
  const shape = oneOf(s.shape, ["cube", "prism", "pyramid", "cylinder", "cone"], "prism");
  const bases = shape === "pyramid" ? ["rectangle", "regular"] : ["rectangle", "right", "isosceles", "regular"];
  const textRec: Record<string, string> = {}, labelMode: Record<string, string> = {}, labelText: Record<string, string> = {};
  for (const k of NET_MEASURES) textRec[k] = strOf(s[k], String(d[k] ?? ""));
  for (const k of NET_PARTS) { labelMode[k] = oneOf(s[`${k}Label`], LABEL_MODES, String(d[`${k}Label`])); labelText[k] = strOf(s[`${k}Text`], ""); }
  const cn = Math.round(numOf(s.cubeNet, 1, 1, 11));
  return {
    d, shape, base: oneOf(s.base, bases, "rectangle"), sides: SIDE_COUNTS.includes(Math.round(numOf(s.sides, 6, 1, 20)) as (typeof SIDE_COUNTS)[number]) ? Math.round(numOf(s.sides, 6, 1, 20)) : 6,
    cubeNet: cn >= 1 && cn <= 11 ? cn : 1, diameter: boolOf(s.diameter, false), fold: oneOf(s.fold, ["dashed", "solid"], "dashed"),
    tabs: boolOf(s.tabs, false), shade: boolOf(s.shade, false), faceText: oneOf(s.faceText, ["none", "names", "areas", "both"], "none"),
    square: boolOf(s.square, true), showShape: boolOf(s.showShape, false), unit: strOf(s.unit, "cm"),
    round: [0, 1, 2].includes(Math.round(numOf(s.round, 1, 0, 10))) ? Math.round(numOf(s.round, 1, 0, 10)) : 1,
    labelSize: oneOf(s.labelSize, ["small", "medium", "large"], "medium"), text: textRec, labelMode, labelText, moved: movedMap(s.moved),
  };
}
type NetSolved = { values: Record<string, number>; given: Record<string, number | null>; parts: string[] };
function solveNet(c: CleanNet): NetSolved {
  const d = c.d;
  const values: Record<string, number> = {}, given: Record<string, number | null> = {};
  for (const k of NET_MEASURES) { given[k] = measureGiven(c.text[k]); values[k] = given[k] ?? parseMeasure(d[k], 1); }
  const base = c.base;
  if (base === "right") values.hyp = Math.hypot(values.triBase, values.triHeight);
  if (base === "isosceles") values.hyp = Math.hypot(values.triBase / 2, values.triHeight);
  if (base === "regular") values.apothem = values.side / (2 * Math.tan(Math.PI / c.sides));
  const rTrue = c.diameter ? values.radius / 2 : values.radius;
  values.circ = 2 * Math.PI * rTrue;
  if (c.shape === "pyramid") {
    const inner = base === "regular" ? values.apothem ?? 1 : values.width / 2;
    const innerW = base === "regular" ? values.apothem ?? 1 : values.length / 2;
    const sl = given.slant;
    if (sl !== null && given.height === null) values.height = Math.sqrt(Math.max(0.05, sl * sl - inner * inner));
    values.slant = sl ?? Math.hypot(values.height, inner);
    values.slantW = Math.hypot(values.height, innerW);
  }
  if (c.shape === "cone") {
    const sl = given.slant ?? Math.hypot(values.height, rTrue);
    values.slant = Math.max(sl, rTrue * 1.02);
    if (given.slant !== null && given.height === null) values.height = Math.sqrt(Math.max(0.05, values.slant * values.slant - rTrue * rTrue));
    values.angle = (2 * Math.PI * rTrue) / values.slant;
  }
  const parts: string[] = [];
  if (c.shape === "cube") parts.push("side");
  else if (c.shape === "prism") { if (base === "rectangle") parts.push("length", "width", "height"); else if (base === "regular") parts.push("side", "apothem", "height"); else parts.push("triBase", "triHeight", "hyp", "height"); }
  else if (c.shape === "pyramid") { if (base === "regular") parts.push("side", "apothem", "slant", "slantW"); else parts.push("length", "width", "slant", "slantW"); }
  else if (c.shape === "cylinder") parts.push("radius", "height", "circ");
  else if (c.shape === "cone") parts.push("radius", "slant", "angle");
  for (const k of ["hyp", "apothem", "slantW", "circ", "angle"]) given[k] = parts.includes(k) ? (values[k] ?? null) : null;
  return { values, given, parts };
}
function netBasePolygon(c: CleanNet, v: Record<string, number>): V[] {
  if (c.base === "rectangle") return [[0, 0], [v.length, 0], [v.length, v.width], [0, v.width]];
  if (c.base === "right") return [[0, 0], [v.triBase, 0], [0, v.triHeight]];
  if (c.base === "isosceles") return [[0, 0], [v.triBase, 0], [v.triBase / 2, v.triHeight]];
  const R = v.side / (2 * Math.sin(Math.PI / c.sides));
  return Array.from({ length: c.sides }, (_, i) => { const a = -Math.PI / 2 - Math.PI / c.sides + (i * 2 * Math.PI) / c.sides; return [R * Math.cos(a), R * Math.sin(a)] as V; });
}
function placeOnPoly(poly: V[], j: number, a: V, b: V, side: V): V[] {
  const p = poly[j], q = poly[(j + 1) % poly.length];
  const turn = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]);
  const [cs, sn] = [Math.cos(turn), Math.sin(turn)];
  let out = poly.map((x): V => { const dd = sub(x, p); return add(a, [dd[0] * cs - dd[1] * sn, dd[0] * sn + dd[1] * cs]); });
  const t = unit(sub(b, a));
  const cen = faceMiddle({ kind: "poly", pts: out, ids: [] });
  if (dot(sub(cen, a), side) - dot(sub(cen, a), t) * dot(t, side) < 0) {
    const nn = perp(t);
    out = out.map((x) => sub(x, mul(nn, 2 * dot(sub(x, a), nn))));
  }
  return out;
}
type Unfolded = { faces: NetFace[]; edges: { a: V; b: V; key: string; face: number; fold: boolean }[]; edgeParts: Map<string, string>; inner: NetInner[]; rightAngles: [V, V, V][] };
function unfoldNet(c: CleanNet, solved: NetSolved): Unfolded {
  const v = solved.values;
  const faces: NetFace[] = [], edgeParts = new Map<string, string>(), inner: NetInner[] = [], rightAngles: [V, V, V][] = [];
  const straight: { a: V; b: V; key: string; face: number }[] = [];
  const basePartsOf = (): string[] => c.base === "rectangle" ? ["length", "width", "length", "width"] : c.base === "right" ? ["triBase", "hyp", "triHeight"] : c.base === "isosceles" ? ["triBase", "hyp", "hyp"] : Array.from({ length: c.sides }, () => "side");
  if (c.shape === "cube") {
    const e = v.side;
    const cells = CUBE_NETS[c.cubeNet - 1];
    const named = foldCube(cells);
    cells.forEach((cell, i) => faces.push({ kind: "poly", pts: [[cell[0] * e, cell[1] * e], [(cell[0] + 1) * e, cell[1] * e], [(cell[0] + 1) * e, (cell[1] + 1) * e], [cell[0] * e, (cell[1] + 1) * e]], ids: named ? named[i] : cell.map(String) }));
    if (named) for (const f of named) f.forEach((a, k) => edgeParts.set(netEdgeKey(a, f[(k + 1) % 4]), "side"));
  } else if (c.shape === "prism") {
    const base = netBasePolygon(c, v);
    const n = base.length, parts = basePartsOf(), h = v.height;
    const L = (j: number) => len(sub(base[(j + 1) % n], base[j]));
    const mIdx = Math.floor((n - 1) / 2);
    const order = Array.from({ length: n }, (_, i) => (((i - mIdx) % n) + n) % n);
    let x = 0; let capAt: [V, V] = [[0, 0], [0, 0]];
    order.forEach((j, i) => {
      const k = (j + 1) % n;
      faces.push({ kind: "poly", pts: [[x, 0], [x + L(j), 0], [x + L(j), h], [x, h]], ids: [`t${j}`, `t${k}`, `b${k}`, `b${j}`] });
      if (i === mIdx) capAt = [[x, 0], [x + L(j), 0]];
      x += L(j);
    });
    const top = placeOnPoly(base, 0, capAt[0], capAt[1], [0, -1]);
    const bottom = placeOnPoly(base, 0, add(capAt[0], [0, h]), add(capAt[1], [0, h]), [0, 1]);
    faces.push({ kind: "poly", pts: top, ids: base.map((_, i) => `t${i}`) });
    faces.push({ kind: "poly", pts: bottom, ids: base.map((_, i) => `b${i}`) });
    parts.forEach((p, j) => { const k = (j + 1) % n; edgeParts.set(netEdgeKey(`t${j}`, `t${k}`), p); edgeParts.set(netEdgeKey(`b${j}`, `b${k}`), p); edgeParts.set(netEdgeKey(`t${j}`, `b${j}`), "height"); });
    const topFace = faces.length - 2;
    if (c.base === "isosceles") inner.push({ part: "triHeight", a: mul(add(top[0], top[1]), 0.5), b: top[2], face: topFace, square: true, dot: false, dashed: true });
    if (c.base === "right") rightAngles.push([top[0], top[1], top[2]], [bottom[0], bottom[1], bottom[2]]);
    if (c.base === "regular") {
      const cen = faceMiddle({ kind: "poly", pts: top, ids: [] });
      let far = 0;
      top.forEach((_, i) => { if (mul(add(top[i], top[(i + 1) % n]), 0.5)[1] < mul(add(top[far], top[(far + 1) % n]), 0.5)[1] - 1e-6) far = i; });
      inner.push({ part: "apothem", a: cen, b: mul(add(top[far], top[(far + 1) % n]), 0.5), face: topFace, square: true, dot: true, dashed: false });
    }
  } else if (c.shape === "pyramid") {
    const base = netBasePolygon(c, v).map(([x, y]): V => [x, -y]);
    const n = base.length, parts = basePartsOf();
    const cen = faceMiddle({ kind: "poly", pts: base, ids: [] });
    faces.push({ kind: "poly", pts: base, ids: base.map((_, i) => `b${i}`) });
    base.forEach((p, j) => {
      const q = base[(j + 1) % n], midp = mul(add(p, q), 0.5);
      let out = perp(unit(sub(q, p)));
      if (dot(out, sub(midp, cen)) < 0) out = mul(out, -1);
      const dd = dot(sub(midp, cen), out);
      const slant = Math.hypot(v.height, dd);
      const tip = add(midp, mul(out, slant));
      faces.push({ kind: "poly", pts: [p, q, tip], ids: [`b${j}`, `b${(j + 1) % n}`, "apex"] });
      edgeParts.set(netEdgeKey(`b${j}`, `b${(j + 1) % n}`), parts[j]);
      if (j === 0 || (j === 1 && c.base === "rectangle")) inner.push({ part: j === 0 ? "slant" : "slantW", a: midp, b: tip, face: faces.length - 1, square: true, dot: false, dashed: true });
    });
  } else if (c.shape === "cylinder") {
    const rr = c.diameter ? v.radius / 2 : v.radius, circ = v.circ, h = v.height;
    faces.push({ kind: "poly", pts: [[0, 0], [circ, 0], [circ, h], [0, h]], ids: ["top", "top", "bottom", "bottom"] });
    faces.push({ kind: "circle", c: [circ / 2, -rr], r: rr }, { kind: "circle", c: [circ / 2, h + rr], r: rr });
    edgeParts.set(netEdgeKey("top", "bottom"), "height");
    edgeParts.set(netEdgeKey("top", "top"), "circ");
    edgeParts.set(netEdgeKey("bottom", "bottom"), "circ");
    const o: V = [circ / 2, -rr];
    inner.push({ part: "radius", a: c.diameter ? [o[0] - rr, o[1]] : o, b: [o[0] + rr, o[1]], face: 1, square: false, dot: !c.diameter, dashed: false });
  } else {
    const rr = c.diameter ? v.radius / 2 : v.radius, sl = v.slant;
    const theta = Math.min((2 * Math.PI * rr) / sl, 2 * Math.PI * 0.999);
    const [from, to] = [Math.PI / 2 - theta / 2, Math.PI / 2 + theta / 2];
    faces.push({ kind: "sector", apex: [0, 0], r: sl, from, to });
    faces.push({ kind: "circle", c: [0, sl + rr], r: rr });
    for (const t of [to, from]) straight.push({ a: [0, 0], b: [Math.cos(t) * sl, Math.sin(t) * sl], key: netEdgeKey("apex", "rim"), face: 0 });
    edgeParts.set(netEdgeKey("apex", "rim"), "slant");
    const o: V = [0, sl + rr];
    inner.push({ part: "radius", a: c.diameter ? [o[0] - rr, o[1]] : o, b: [o[0] + rr, o[1]], face: 1, square: false, dot: !c.diameter, dashed: false });
  }
  const all = [...straight];
  faces.forEach((f, fi) => { if (f.kind !== "poly") return; f.pts.forEach((p, k) => all.push({ a: p, b: f.pts[(k + 1) % f.pts.length], key: netEdgeKey(f.ids[k], f.ids[(k + 1) % f.ids.length]), face: fi })); });
  const nearP = (p: V, q: V) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  const edges = all.map((e) => ({ ...e, fold: all.some((o) => o !== e && o.key === e.key && o.face !== e.face && ((nearP(o.a, e.a) && nearP(o.b, e.b)) || (nearP(o.a, e.b) && nearP(o.b, e.a)))) }));
  return { faces, edges, edgeParts, inner, rightAngles };
}
const netRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 520, 40, 2000), h = numOf(H, 400, 40, 2000);
  const c = cleanNet(s ?? {});
  const solved = solveNet(c);
  const v = solved.values;
  const net = unfoldNet(c, solved);
  const FS = 20 * labelScaleOf(c.labelSize);
  // scale to upstream fit box
  const FACE_PTS = 24;
  const facePoints = (f: NetFace): V[] => f.kind === "poly" ? f.pts : f.kind === "circle" ? [[f.c[0] - f.r, f.c[1] - f.r], [f.c[0] + f.r, f.c[1] + f.r]] : Array.from({ length: 17 }, (_, i) => { const a = f.from + ((f.to - f.from) * i) / 16; return add(f.apex, [Math.cos(a) * f.r, Math.sin(a) * f.r]) as V; });
  const rawPts = net.faces.flatMap(facePoints);
  const xsR = rawPts.map((p) => p[0]), ysR = rawPts.map((p) => p[1]);
  const scaleN = Math.min(480 / (Math.max(...xsR) - Math.min(...xsR) || 1), 360 / (Math.max(...ysR) - Math.min(...ysR) || 1));
  const atN = (p: V): V => [r1(p[0] * scaleN), r1(p[1] * scaleN)];
  const sectionPts: V[] = rawPts.map(atN);
  const unitText = c.unit.trim() ? ` ${c.unit.trim()}` : "";
  const contentOf = (k: string): string | null => {
    if (!solved.parts.includes(k)) return null;
    let mode = c.labelMode[k] ?? "auto";
    if (mode === "auto") mode = solved.given[k] != null ? "measure" : "none";
    if (mode === "text") { const t = c.labelText[k] ?? ""; return t.trim() ? t.slice(0, 400) : null; }
    if (mode !== "measure") return null;
    if (k === "angle") return roundTo(v.angle ?? 0, c.round) + "°";
    const txt = solved.given[k] != null && c.text[k as keyof typeof c.text] ? prettyMeasure(c.text[k] ?? "") : roundTo(v[k] ?? 0, c.round);
    return txt + (k === "circ" ? unitText : unitText);
  };
  type Lab = { text: string; x: V; size: number };
  const labels: Lab[] = [];
  const squares: V[][] = [];
  const squareAt = (foot: V, t1: V, t2: V) => {
    if (!c.square) return;
    const u1 = unit(sub(t1, foot)), u2 = unit(sub(t2, foot));
    const q = Math.min(11, 0.35 * len(sub(t1, foot)), 0.35 * len(sub(t2, foot)));
    if (q > 0.5) squares.push([atN(add(foot, mul(u1, q))), atN(add(foot, add(mul(u1, q), mul(u2, q)))), atN(add(foot, mul(u2, q)))]);
  };
  for (const [cc, p, q] of net.rightAngles) squareAt(cc, p, q);
  const reachA = (t: string, n: V, size: number) => (textW(t, size) / 2) * Math.abs(n[0]) + (size * 0.6) * Math.abs(n[1]);
  const labelBeside = (k: string, txt: string, a: V, b: V, toward: V, alongF = 0.5) => {
    const A = atN(a), B = atN(b);
    const t = unit(sub(B, A));
    const mp = add(A, mul(sub(B, A), alongF));
    let nn = perp(t);
    if (dot(nn, toward) < 0) nn = mul(nn, -1);
    let pos = add(mp, mul(nn, (6 + reachA(txt, nn, FS) * scaleN) * 1 + 2));
    pos = add(mp, mul(nn, 6 * scaleN + reachA(txt, nn, FS)));
    const off = c.moved.get(k);
    if (off) pos = add(pos, add(mul(t, off[0]), mul(nn, off[1])));
    labels.push({ text: txt, x: pos, size: FS });
  };
  // face names / areas
  if (c.faceText !== "none") {
    const areaUnit = c.unit.trim() === "units" ? " square units" : c.unit.trim() ? ` ${c.unit.trim()}²` : "";
    const nameOfFace = (fi: number): string => {
      const f = net.faces[fi];
      if (f.kind === "poly") {
        if (c.shape === "cube") return letterOf(fi);
        return letterOf(fi);
      }
      return c.shape === "cone" ? (fi === 0 ? "A" : "B") : letterOf(fi);
    };
    net.faces.forEach((f, fi) => {
      const partsTxt: string[] = [];
      if (c.faceText === "names" || c.faceText === "both") partsTxt.push(nameOfFace(fi));
      if (c.faceText === "areas" || c.faceText === "both") partsTxt.push(roundTo(faceArea(f), c.round) + areaUnit);
      const m = atN(faceMiddle(f));
      partsTxt.forEach((t, i) => labels.push({ text: t, x: [m[0], m[1] + (i - (partsTxt.length - 1) / 2) * FS * 1.15], size: FS * (i ? 0.9 : 1) }));
    });
  }
  // edge measures: best cut edge per part (down/left/up/right preference, upstream score)
  const usedKeys = new Set<string>();
  for (const k of ["length", "width", "triBase", "triHeight", "hyp", "side", "height", "slant", "circ"]) {
    const txt = contentOf(k);
    if (!txt || net.inner.some((i) => i.part === k)) continue;
    const cands = net.edges.filter((e) => net.edgeParts.get(e.key) === k && !usedKeys.has(e.key));
    if (!cands.length) continue;
    const score = (e: (typeof cands)[number]) => {
      if (e.fold) return -100;
      const f = net.faces[e.face];
      const nn = unit(perp(sub(e.b, e.a)));
      const outw = dot(nn, sub(mul(add(e.a, e.b), 0.5), faceMiddle(f))) < 0 ? mul(nn, -1) : nn;
      const midp = mul(add(e.a, e.b), 0.5);
      if (outw[1] > 0.7) return 40 + midp[1] * 1e-3;
      if (outw[0] < -0.7) return 30 - midp[0] * 1e-3;
      if (outw[1] < -0.7) return 20 - midp[1] * 1e-3;
      return 10 + midp[0] * 1e-3;
    };
    const best = cands.reduce((b2, e) => (score(e) > score(b2) + 1e-9 ? e : b2));
    for (const e of net.edges) if (e.key === best.key) usedKeys.add(e.key);
    const f = net.faces[best.face];
    if (!best.fold) {
      const midp = mul(add(best.a, best.b), 0.5);
      let nn = unit(perp(sub(best.b, best.a)));
      if (dot(nn, sub(midp, faceMiddle(f))) < 0) nn = mul(nn, -1);
      labelBeside(k, txt, best.a, best.b, nn, k === "circ" ? (best.a[0] < best.b[0] ? 0.2 : 0.8) : 0.5);
    } else {
      const midp = mul(add(best.a, best.b), 0.5);
      labelBeside(k, txt, best.a, best.b, sub(faceMiddle(f), midp));
    }
  }
  const extrasDraw: { a: V; b: V; dashed: boolean }[] = [];
  const dotsDraw: V[] = [];
  for (const line of net.inner) {
    const txt = contentOf(line.part);
    extrasDraw.push({ a: atN(line.a), b: atN(line.b), dashed: line.dashed });
    if (line.dot) dotsDraw.push(atN(line.a));
    if (line.square && c.square) {
      const f = net.faces[line.face];
      if (f.kind === "poly") {
        const foot = line.part === "apothem" ? line.b : line.a;
        const other = line.part === "apothem" ? line.a : line.b;
        const sideP = f.pts.map(atN).find((p) => Math.abs(dot(unit(sub(p, atN(foot))), unit(sub(atN(other), atN(foot))))) < 0.05 && len(sub(p, atN(foot))) > 1);
        if (sideP) squareAt(foot, other, sub(atN(foot), atN(other)).length ? add(foot, sub(sideP, atN(foot))) : other);
      }
    }
    if (txt) {
      const A = atN(line.a), B = atN(line.b);
      const t = unit(sub(B, A));
      const innerSide: V = line.part !== "radius" && Math.abs(t[1]) > 0.5 ? [1, 0] : [0, -1];
      labelBeside(line.part, txt, line.a, line.b, innerSide, line.part === "slant" || line.part === "slantW" ? 0.32 : 0.5);
    }
  }
  // cone sector angle
  let angleArc: V[] = [];
  if (c.shape === "cone") {
    const txt = contentOf("angle");
    const f = net.faces[0];
    if (txt && f.kind === "sector") {
      const tip = atN(f.apex);
      const R = Math.min(28, f.r * scaleN * 0.25);
      angleArc = Array.from({ length: 13 }, (_, i) => { const a = f.from + ((f.to - f.from) * i) / 12; return add(tip, [Math.cos(a) * R, Math.sin(a) * R]) as V; });
      labels.push({ text: txt, x: [tip[0], tip[1] + R + FS * 0.9], size: FS });
    }
  }
  // glue tabs (simplified trapezoids on glued cut edges; upstream checks face overlap)
  const tabsDraw: V[][] = [];
  if (c.tabs) {
    const counts = new Map<string, number>();
    for (const e of net.edges) if (!e.fold) counts.set(e.key, (counts.get(e.key) ?? 0) + 1);
    for (const e of net.edges) {
      if (e.fold || (counts.get(e.key) ?? 0) < 2) continue;
      const f = net.faces[e.face];
      const midp = mul(add(e.a, e.b), 0.5);
      let nn = unit(perp(sub(e.b, e.a)));
      if (dot(nn, sub(midp, faceMiddle(f))) < 0) nn = mul(nn, -1);
      const t = unit(sub(e.b, e.a));
      const dep = Math.min(0.3 * len(sub(e.b, e.a)), 2);
      const quad = [e.a, e.b, add(e.b, add(mul(nn, dep), mul(t, -len(sub(e.b, e.a)) * 0.15))), add(e.a, add(mul(nn, dep), mul(t, len(sub(e.b, e.a)) * 0.15)))];
      tabsDraw.push(quad.map(atN));
    }
  }
  // shade groups by rounded area
  const shadeGroups = new Map<string, number>();
  const facePaint = (f: NetFace, _fi: number): string | null => {
    if (!c.shade) return null;
    const key = `${f.kind}:${faceArea(f).toFixed(3)}`;
    if (!shadeGroups.has(key)) shadeGroups.set(key, shadeGroups.size);
    return seriesPaint(pal, shadeGroups.get(key) ?? 0);
  };
  void facePaint;
  // 3D solid beside the net
  let solidRaw: ShapeRaw | null = null;
  let solidTr: (p: V) => V = (p) => p;
  const solidPoints: V[] = [];
  if (c.showShape) {
    const kind3 = c.shape === "cube" ? "prism" : c.shape;
    const base3 = shapeDefaults(kind3);
    const inp: S = { ...base3 };
    for (const k of SHAPE_PARTS) inp[`${k}Label`] = "none";
    inp.base = c.shape === "cube" ? "rectangle" : c.base;
    inp.sides = c.sides;
    inp.length = c.shape === "cube" ? String(v.side) : String(v.length);
    inp.width = c.shape === "cube" ? String(v.side) : String(v.width);
    inp.height = c.shape === "cube" ? String(v.side) : String(v.height);
    inp.triBase = String(v.triBase); inp.triHeight = String(v.triHeight); inp.side = String(v.side);
    inp.radius = String(v.radius); inp.slant = String(v.slant ?? ""); inp.diameter = c.diameter;
    inp.oblique = false; inp.pose = "auto"; inp.showHeight = false; inp.square = false; inp.names = false; inp.labelSize = c.labelSize;
    const cc = cleanShape(inp, kind3);
    const raw3 = buildShapeRaw(cc, solveShape(cc, cc.d));
    const netXs = sectionPts.map((p) => p[0]), netYs = sectionPts.map((p) => p[1]);
    const nMaxX = Math.max(...netXs), nMinY = Math.min(...netYs), nMaxY = Math.max(...netYs);
    const netH = nMaxY - nMinY;
    const fPts = boxPts(raw3.points, 0);
    const fw = Math.max(...fPts.map((p) => p[0])) - Math.min(...fPts.map((p) => p[0])) || 1;
    const fh = Math.max(...fPts.map((p) => p[1])) - Math.min(...fPts.map((p) => p[1])) || 1;
    const k2 = Math.min((netH * 0.6) / fh, (480 * 0.45) / fw, 1);
    const fx0 = Math.min(...fPts.map((p) => p[0])), fy0 = Math.min(...fPts.map((p) => p[1]));
    const sx = nMaxX + 40, sy = nMinY + (netH - fh * k2) / 2;
    const tr = (p: V): V => [(p[0] - fx0) * k2 + sx, (p[1] - fy0) * k2 + sy];
    solidTr = tr; solidRaw = raw3;
    solidPoints.push(tr([fx0, fy0]), tr([fx0 + fw, fy0 + fh]));
  }
  const framePts: V[] = [...sectionPts, ...extrasDraw.flatMap((e) => [e.a, e.b]), ...solidPoints];
  for (const l of labels) framePts.push([l.x[0] - textW(l.text, l.size) / 2, l.x[1] - l.size / 2], [l.x[0] + textW(l.text, l.size) / 2, l.x[1] + l.size / 2]);
  for (const t of tabsDraw) framePts.push(...t);
  const { at, k: fitK } = fitInto(boxPts(framePts, PAD12), w, h, 8);
  let out = "";
  for (const t of tabsDraw) out += polylineStr(t.map(at), pal, { width: 1.4, fill: pal.mode === "print" ? "#ffffff" : seriesPaint(pal, 3), fillOpacity: pal.mode === "print" ? undefined : 0.18, closed: true });
  net.faces.forEach((f, fi) => {
    const fillP = facePaint(f, fi);
    const fillAttrs = fillP ? `${fillChunk(fillP, pal.mode === "print" ? 0 : 0.18)}` : `fill="none"`;
    if (f.kind === "poly") out += `<polygon points="${f.pts.map(atN).map((p) => { const q = at(p); return `${fmt(q[0])},${fmt(q[1])}`; }).join(" ")}" ${fillAttrs} stroke="none" />`;
    else if (f.kind === "circle") { const cen = at(atN(f.c)); out += `<circle cx="${fmt(cen[0])}" cy="${fmt(cen[1])}" r="${fmt(f.r * scaleN * fitK)}" ${fillAttrs} stroke="none" />`; }
    else if (fillP) {
      const ptsS = [atN(f.apex), ...Array.from({ length: FACE_PTS + 1 }, (_, i) => { const a = f.from + ((f.to - f.from) * i) / FACE_PTS; return atN(add(f.apex, [Math.cos(a) * f.r, Math.sin(a) * f.r])); })];
      out += `<polygon points="${ptsS.map((p) => { const q = at(p); return `${fmt(q[0])},${fmt(q[1])}`; }).join(" ")}" ${fillChunk(fillP, pal.mode === "print" ? 0 : 0.18)} stroke="none" />`;
    }
  });
  const foldDash = c.fold === "dashed" ? "6 5" : undefined;
  const drawnEdges = new Set<string>();
  for (const e of net.edges) {
    const A = at(atN(e.a)), B = at(atN(e.b));
    const key = `${fmt(A[0])},${fmt(A[1])}|${fmt(B[0])},${fmt(B[1])}|${e.fold ? "f" : "c"}`;
    const revKey = `${fmt(B[0])},${fmt(B[1])}|${fmt(A[0])},${fmt(A[1])}|${e.fold ? "f" : "c"}`;
    if (drawnEdges.has(key) || drawnEdges.has(revKey)) continue;
    drawnEdges.add(key);
    out += lineStr(A, B, pal, { width: e.fold ? 1.4 : 2.2, dash: e.fold ? foldDash : undefined });
  }
  // circle / sector outlines
  net.faces.forEach((f) => {
    if (f.kind === "circle") { const cen = at(atN(f.c)); out += `<circle cx="${fmt(cen[0])}" cy="${fmt(cen[1])}" r="${fmt(f.r * scaleN * fitK)}" fill="none" ${strokeChunk(pal.ink, 2.2)} />`; }
    if (f.kind === "sector") {
      const ptsS = Array.from({ length: FACE_PTS + 1 }, (_, i) => { const a = f.from + ((f.to - f.from) * i) / FACE_PTS; return at(atN(add(f.apex, [Math.cos(a) * f.r, Math.sin(a) * f.r]))); });
      const apexP = at(atN(f.apex));
      out += polylineStr([apexP, ...ptsS, apexP], pal, { width: 2.2 });
    }
  });
  for (const e of extrasDraw) out += lineStr(at(e.a), at(e.b), pal, { width: 1.3, dash: e.dashed ? "6 5" : undefined });
  for (const sq of squares) out += polylineStr(sq.map(at), pal, { width: 1.3 });
  if (angleArc.length) out += polylineStr(angleArc.map(at), pal, { width: 1.4 });
  for (const d of dotsDraw) out += dotStr(at(d), clamp(3 * fitK, 1.2, 5), pal);
  if (solidRaw) {
    for (const e of solidRaw.edges) out += lineStr(at(solidTr(e.a)), at(solidTr(e.b)), pal, { width: e.hidden ? 1.2 : 1.8, dash: e.hidden ? "6 5" : undefined });
    for (const a of solidRaw.arcs) out += polylineStr(a.pts.map((p) => at(solidTr(p))), pal, { width: a.hidden ? 1.2 : 1.8, dash: a.hidden ? "6 5" : undefined });
  }
  for (const l of labels) { const p = at(l.x); out += textEl(l.text, p[0], p[1] + clamp(l.size * fitK, 8, 26) * 0.35, pal, { size: clamp(l.size * fitK, 8, 26) }); }
  return out;
};
// ---- Unit cubes (upstream generators/unit-cubes) ----
const UC_DEFAULTS: Record<string, unknown> = { length: 4, width: 3, height: 3, labels: "count", blank: "", missing: "line", fill: "all", layers: 1, column: true, highlight: false, unit: "cm", labelSize: "medium" };
const ucRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 480, 40, 2000), h = numOf(H, 340, 40, 2000);
  const src: S = s ?? {};
  // old per-edge label settings (upstream fromOldLabels)
  let labelsMode = oneOf(src.labels, ["count", "length", "none"], "");
  let blankStr = strOf(src.blank, "");
  if (src.labels === undefined && ["lengthLabel", "widthLabel", "heightLabel"].some((k) => src[k] !== undefined)) {
    const old = ["length", "width", "height"].map((k) => String(src[`${k}Label`] ?? "count"));
    labelsMode = (["length", "count", "none"] as const).find((m) => old.includes(m)) ?? "count";
    blankStr = ["length", "width", "height"].filter((_, i) => old[i] === "blank").join(",");
  }
  if (!labelsMode) labelsMode = "count";
  const sizeOf = (v: unknown, fb: number) => { const n = Math.round(numOf(v, fb, -100, 100)); return n >= 1 && n <= 10 ? n : fb; };
  const L = sizeOf(src.length, 4), Wid = sizeOf(src.width, 3), Hei = sizeOf(src.height, 3);
  const fill = oneOf(src.fill, ["all", "layers", "edges"], "all");
  const layersN = Math.min(sizeOf(src.layers, 1), Hei);
  const column = boolOf(src.column, true), highlight = boolOf(src.highlight, false);
  const unitName = oneOf(src.unit, ["cm", "m", "mm", "in", "ft", "yd", "units"], "cm");
  const missing = oneOf(src.missing, ["line", "question"], "line");
  const FS = 20 * labelScaleOf(src.labelSize);
  const blankList = ["length", "width", "height"].filter((k) => blankStr.split(",").map((v) => v.trim()).includes(k));
  type Cell = [number, number, number];
  const counted = ([i, j, k]: Cell) => j === 0 && k === 0 || j === 0 && i === L - 1 || i === 0 && k === 0;
  const cells: Cell[] = [];
  for (let k = Wid - 1; k >= 0; k--) for (let j = 0; j < Hei; j++) for (let i = 0; i < L; i++) {
    const cell: Cell = [i, j, k];
    if (fill === "all" || (fill === "layers" && (j < layersN || (column && i === 0 && k === 0))) || (fill === "edges" && counted(cell))) cells.push(cell);
  }
  const has = new Set(cells.map((c) => c.join(",")));
  const filled = (i: number, j: number, k: number) => has.has(`${i},${j},${k}`);
  const DEPTHU = 0.5 * Math.SQRT1_2;
  const flatU = ([x, y, z]: V3): V => [x + z * DEPTHU, -(y + z * DEPTHU)];
  const scaleU = Math.min(FIT_W / (L + Wid * DEPTHU), FIT_H / (Hei + Wid * DEPTHU));
  const atU = (p: V3): V => { const [x, y] = flatU(p); return [r1(x * scaleU), r1((y + Hei + Wid * DEPTHU) * scaleU)]; };
  type FaceU = { pts: V[]; side: "front" | "top" | "side"; tint: boolean };
  const faces: FaceU[] = [];
  for (const [i, j, k] of cells) {
    const tint = highlight && counted([i, j, k]);
    if (!filled(i, j, k - 1)) faces.push({ side: "front", tint, pts: [[i, j, k], [i + 1, j, k], [i + 1, j + 1, k], [i, j + 1, k]].map((p) => atU(p as V3)) });
    if (!filled(i, j + 1, k)) faces.push({ side: "top", tint, pts: [[i, j + 1, k], [i + 1, j + 1, k], [i + 1, j + 1, k + 1], [i, j + 1, k + 1]].map((p) => atU(p as V3)) });
    if (!filled(i + 1, j, k)) faces.push({ side: "side", tint, pts: [[i + 1, j, k], [i + 1, j, k + 1], [i + 1, j + 1, k + 1], [i + 1, j + 1, k]].map((p) => atU(p as V3)) });
  }
  const corners3: V3[] = [];
  for (const x of [0, L]) for (const y of [0, Hei]) for (const z of [0, Wid]) corners3.push([x, y, z]);
  type BE = { a: V; b: V; hidden: boolean };
  const boxEdges: BE[] = [];
  corners3.forEach((p, a) => corners3.forEach((q, b) => {
    if (b <= a || p.filter((vv, nn) => vv !== q[nn]).length !== 1) return;
    const hidden = [p, q].some(([x, y, z]) => x === 0 && y === 0 && z === Wid);
    if (!(hidden && fill === "all")) boxEdges.push({ a: atU(p), b: atU(q), hidden });
  }));
  const unitOf = (n: number) => (unitName === "units" && n === 1 ? "unit" : unitName);
  const edgeText = (k: string, n: number): string | null => {
    if (blankList.includes(k)) return missing === "question" ? "?" : "";
    if (labelsMode === "count") return `${n} ${n === 1 ? "cube" : "cubes"}`;
    if (labelsMode === "length") return `${n} ${unitOf(n)}`;
    return null;
  };
  type LabU = { text: string; x: V; blank?: V[] };
  const labs: LabU[] = [];
  const labelOnU = (k: string, a: V, b: V, side: V) => {
    const n = k === "length" ? L : k === "width" ? Wid : Hei;
    const txt = edgeText(k, n);
    if (txt === null) return;
    const t = unit(sub(b, a));
    const mp = mul(add(a, b), 0.5);
    let nn = perp(t);
    if (dot(nn, side) < 0) nn = mul(nn, -1);
    if (txt === "") {
      const bw = FS * 1.3;
      labs.push({ text: "", blank: [add(mp, mul(nn, 8)), add(add(mp, mul(nn, 8)), mul(t, bw))] as unknown as V[], x: mp });
      // blank line centred below: store endpoints directly
      labs[labs.length - 1].blank = [add(mp, add(mul(nn, 10), mul(t, -bw))), add(mp, add(mul(nn, 10), mul(t, bw)))];
    } else {
      const pos = add(mp, mul(nn, 8 + (FS * 0.6) * Math.abs(nn[1]) + textW(txt, FS) * 0.5 * Math.abs(nn[0])));
      labs.push({ text: txt, x: pos });
    }
  };
  labelOnU("length", atU([0, 0, 0]), atU([L, 0, 0]), [0, 1]);
  // width: right of the right-bottom edge running back (upstream placement)
  {
    const n = Wid;
    const txt = edgeText("width", n);
    if (txt !== null) {
      const a = atU([L, 0, 0]), b = atU([L, 0, Wid]);
      if (txt === "") {
        const mp = mul(add(a, b), 0.5);
        labs.push({ text: "", x: mp, blank: [[mp[0] + 14, mp[1] - FS], [mp[0] + 14 + FS * 2.4, mp[1] - FS]] });
      } else {
        const mp = mul(add(a, b), 0.5);
        const rise = Math.min(FS * 0.45, Math.max(0, (a[1] - b[1]) / 2));
        labs.push({ text: txt, x: [mp[0] + textW(txt, FS) / 2 + rise + 6, mp[1]] });
      }
    }
  }
  labelOnU("height", atU([0, 0, 0]), atU([0, Hei, 0]), [-1, 0]);
  const framePts: V[] = [...corners3.map(atU)];
  for (const f of faces) framePts.push(...f.pts);
  for (const l of labs) {
    if (l.blank) framePts.push(...l.blank);
    else framePts.push([l.x[0] - textW(l.text, FS) / 2, l.x[1] - FS / 2], [l.x[0] + textW(l.text, FS) / 2, l.x[1] + FS / 2]);
  }
  const { at, k: fitK } = fitInto(boxPts(framePts, PAD12), w, h, 8);
  const sidePaint = (side: string, tint: boolean): string => {
    if (pal.mode === "print") return "#ffffff";
    return tint ? seriesPaint(pal, 3) : seriesPaint(pal, side === "front" ? 4 : side === "top" ? 5 : 2);
  };
  const sideOpacity = (side: string, tint: boolean) => pal.mode === "print" ? 1 : tint ? 0.4 : side === "front" ? 0.1 : side === "top" ? 0.18 : 0.28;
  let out = "";
  for (const e of boxEdges) if (e.hidden) out += lineStr(at(e.a), at(e.b), pal, { width: clamp(1.6 * fitK, 0.6, 2.4), dash: "6 5" });
  for (const f of faces) out += polylineStr(f.pts.map(at), pal, { width: clamp(1.3 * fitK, 0.5, 2.2), fill: sidePaint(f.side, f.tint), fillOpacity: sideOpacity(f.side, f.tint) });
  for (const e of boxEdges) if (!e.hidden) out += lineStr(at(e.a), at(e.b), pal, { width: clamp(2.2 * fitK, 0.8, 3.4) });
  for (const l of labs) {
    if (l.blank) out += lineStr(at(l.blank[0]), at(l.blank[1]), pal, { width: clamp(1.5 * fitK, 0.6, 2.4) });
    else { const p = at(l.x); out += textEl(l.text, p[0], p[1] + clamp(FS * fitK, 8, 26) * 0.35, pal, { size: clamp(FS * fitK, 8, 26) }); }
  }
  return out;
};
// ---- Composite shape editor (upstream editors/composite-shape): pieces joined side to side, static render ----
type PieceT = { id: string; kind: string; mount: { parent: string; side: number; from: number; to: number } | null; at: V; frame?: { u: V; out: V }; width: number; depth: number; tip: number; shade: number; locks: string[] };
type PlacedT = { piece: PieceT; a: V; b: V; u: V; out: V; corners: V[]; sides: [V, V][]; arc: { c: V; r: number; lo: number; hi: number } | null; turn: 1 | -1 };
type CSEdge = { kind: "line"; key: string; p: V; q: V } | { kind: "arc"; key: string; p: V; q: V; c: V; r: number; start: number; sweep: number; piece: string };
type CSCorner = { key: string; at: V; angle: number | null; inDir: V; outDir: V };
const CS_KINDS = ["rectangle", "triangle", "semicircle", "quarter"];
const CS_EPS = 1e-6;
const csNear = (p: V, q: V) => Math.abs(p[0] - q[0]) < CS_EPS && Math.abs(p[1] - q[1]) < CS_EPS;
function cleanPieces(v: unknown): PieceT[] {
  const out: PieceT[] = [];
  const seen = new Set<string>();
  for (const q of list(v, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    const kind = oneOf(r.kind, CS_KINDS, "");
    if (!kind || typeof r.id !== "string" || !r.id) continue;
    const id = r.id.slice(0, 64);
    if (seen.has(id)) continue;
    seen.add(id);
    let mount: PieceT["mount"] = null;
    const mrec = r.mount && typeof r.mount === "object" ? (r.mount as Record<string, unknown>) : null;
    if (mrec && typeof mrec.parent === "string" && mrec.parent) {
      mount = { parent: mrec.parent.slice(0, 64), side: intOf(mrec.side, 0, 0, 20), from: numOf(mrec.from, 0, -2000, 2000), to: numOf(mrec.to, 1, -2000, 2000) };
    }
    const frameRec = r.frame && typeof r.frame === "object" ? (r.frame as Record<string, unknown>) : null;
    const frame = !mount && frameRec ? { u: unit(vecArrOf(frameRec.u, 1, 0)), out: unit(vecArrOf(frameRec.out, 0, -1)) } : undefined;
    const width = numOf(r.width, 1, 0.05, 2000);
    out.push({
      id, kind, mount, at: vecArrOf(r.at, 0, 0), ...(frame ? { frame } : {}),
      width, depth: numOf(r.depth, kind === "semicircle" ? width / 2 : 3, -2000, 2000), tip: numOf(r.tip, width / 2, -2000, 2000),
      shade: [0, 1, 2, 3, 4].includes(Math.round(numOf(r.shade, 0, 0, 10))) ? Math.round(numOf(r.shade, 0, 0, 10)) : 0,
      locks: list(r.locks, 8).map((x) => oneOf(x, ["A", "B", "C", "a", "b", "c"], "")).filter(Boolean),
    });
  }
  return out;
}
function placePieceCS(piece: PieceT, a: V, b: V, out: V): PlacedT {
  const u = unit(sub(b, a));
  const W = len(sub(b, a));
  const top = (sv: number) => add(add(a, mul(u, sv)), mul(out, piece.depth));
  let corners: V[], sides: [V, V][] | null = null;
  let arc: PlacedT["arc"] = null;
  if (piece.kind === "rectangle") corners = [a, b, top(W), top(0)];
  else if (piece.kind === "triangle") corners = [a, b, top(piece.tip)];
  else if (piece.kind === "quarter") {
    const atStart = piece.tip < W / 2;
    const t = add(atStart ? a : b, mul(out, W));
    corners = [a, b, t];
    sides = atStart ? [[a, b], [t, a]] : [[a, b], [b, t]];
    arc = atStart ? { c: a, r: W, lo: 90, hi: 180 } : { c: b, r: W, lo: 0, hi: 90 };
  } else { corners = [a, b]; arc = { c: mul(add(a, b), 0.5), r: W / 2, lo: 0, hi: 180 }; }
  sides ??= (piece.kind === "semicircle" ? [[a, b]] : corners.map((p, i) => [p, corners[(i + 1) % corners.length]])) as [V, V][];
  return { piece, a, b, u, out, corners, sides, arc, turn: cross(u, out) > 0 ? 1 : -1 };
}
function placeAllCS(pieces: PieceT[]): Map<string, PlacedT> {
  const placed = new Map<string, PlacedT>();
  const pending = [...pieces];
  for (let guard = 0; pending.length && guard < pieces.length + 1; guard++) {
    for (let i = 0; i < pending.length; i++) {
      const p = pending[i];
      let atP: PlacedT | null = null;
      if (!p.mount) {
        const u = p.frame?.u ?? [1, 0] as V, out = p.frame?.out ?? [0, -1] as V;
        atP = placePieceCS(p, p.at, add(p.at, mul(u, p.width)), out);
      } else {
        const parent = placed.get(p.mount.parent);
        if (!parent) continue;
        const side = parent.sides[p.mount.side];
        if (!side) { pending.splice(i--, 1); continue; }
        const d = unit(sub(side[1], side[0]));
        atP = placePieceCS(p, add(side[0], mul(d, p.mount.from)), add(side[0], mul(d, p.mount.to)), mul(perp(d), -parent.turn));
      }
      placed.set(p.id, atP);
      pending.splice(i--, 1);
    }
  }
  return placed;
}
const onArcCS = (pl: PlacedT, deg: number): V => {
  const th = (deg * Math.PI) / 180;
  const arc = pl.arc!;
  return add(arc.c, add(mul(pl.u, -Math.cos(th) * arc.r), mul(pl.out, Math.sin(th) * arc.r)));
};
function arcPointsCS(e: Extract<CSEdge, { kind: "arc" }>, steps: number): V[] {
  return Array.from({ length: steps + 1 }, (_, i) => { const th = e.start + (e.sweep * i) / steps; return [e.c[0] + e.r * Math.cos(th), e.c[1] + e.r * Math.sin(th)] as V; });
}
function outlineCS(pieces: PieceT[], splits: V[] = []): { placed: Map<string, PlacedT>; loops: CSEdge[][]; corners: CSCorner[] } {
  const placed = placeAllCS(pieces);
  type Seg = { piece: string; side: number; p: V; q: V; reversed: boolean };
  const segs: Seg[] = [];
  for (const pl of placed.values()) pl.sides.forEach(([p, q], side) => segs.push(pl.turn === 1 ? { piece: pl.piece.id, side, p, q, reversed: false } : { piece: pl.piece.id, side, p: q, q: p, reversed: true }));
  type Stretch = { key: string; p: V; q: V };
  const stretches: Stretch[] = [];
  for (const sg of segs) {
    const d = sub(sg.q, sg.p), L = len(d), du = unit(d);
    const cut: [number, number][] = [];
    for (const o of segs) {
      if (o.piece === sg.piece) continue;
      if (Math.abs(cross(du, sub(o.p, sg.p))) > CS_EPS || Math.abs(cross(du, sub(o.q, sg.p))) > CS_EPS) continue;
      const [t1, t2] = [dot(sub(o.p, sg.p), du), dot(sub(o.q, sg.p), du)].sort((x, y) => x - y);
      const lo = Math.max(0, t1), hi = Math.min(L, t2);
      if (hi - lo > CS_EPS) cut.push([lo, hi]);
    }
    cut.sort((x, y) => x[0] - y[0]);
    const keep: [number, number][] = [];
    let at0 = 0;
    for (const [lo, hi] of cut) { if (lo - at0 > CS_EPS) keep.push([at0, lo]); at0 = Math.max(at0, hi); }
    if (L - at0 > CS_EPS) keep.push([at0, L]);
    const own = keep.map(([lo, hi]) => (sg.reversed ? [L - hi, L - lo] : [lo, hi]) as [number, number]).sort((x, y) => x[0] - y[0]);
    for (const [lo, hi] of keep) {
      const ownFrom = sg.reversed ? L - hi : lo;
      const nn = own.findIndex(([x]) => Math.abs(x - ownFrom) < CS_EPS);
      stretches.push({ key: `${sg.piece}:${sg.side}#${nn}`, p: add(sg.p, mul(du, lo)), q: add(sg.p, mul(du, hi)) });
    }
  }
  const onSeg = (p: V, a: V, b: V) => {
    const d = sub(b, a), ll = len(d);
    if (ll < CS_EPS) return csNear(p, a);
    const t = dot(sub(p, a), d) / (ll * ll);
    return t > 1e-6 && t < 1 - 1e-6 && Math.abs(cross(d, sub(p, a))) / ll < CS_EPS;
  };
  const raw: CSEdge[] = [];
  for (const st of stretches) {
    const d = unit(sub(st.q, st.p));
    const cuts = splits.filter((sp) => onSeg(sp, st.p, st.q) && !csNear(sp, st.p) && !csNear(sp, st.q)).map((sp) => dot(sub(sp, st.p), d)).sort((x, y) => x - y);
    const ts = [0, ...cuts, len(sub(st.q, st.p))];
    for (let i = 0; i + 1 < ts.length; i++) raw.push({ kind: "line", key: i ? `${st.key}/${i}` : st.key, p: add(st.p, mul(d, ts[i])), q: add(st.p, mul(d, ts[i + 1])) });
  }
  for (const pl of placed.values()) {
    if (!pl.arc) continue;
    const [hiAt, loAt] = [onArcCS(pl, pl.arc.hi), onArcCS(pl, pl.arc.lo)];
    const [p, q] = pl.turn === 1 ? [hiAt, loAt] : [loAt, hiAt];
    const start = Math.atan2(p[1] - pl.arc.c[1], p[0] - pl.arc.c[0]);
    const midAt = sub(onArcCS(pl, (pl.arc.lo + pl.arc.hi) / 2), pl.arc.c);
    const midA = Math.atan2(midAt[1], midAt[0]);
    let sweep = 2 * (midA - start);
    sweep = Math.atan2(Math.sin(sweep / 2), Math.cos(sweep / 2)) * 2;
    raw.push({ kind: "arc", key: `${pl.piece.id}:arc`, p, q, c: pl.arc.c, r: pl.arc.r, start, sweep, piece: pl.piece.id });
  }
  const joinStraight = (loop: CSEdge[]): CSEdge[] => {
    const same = (a: CSEdge, b: CSEdge) => a.kind === "line" && b.kind === "line" && Math.abs(cross(unit(sub(a.q, a.p)), unit(sub(b.q, b.p)))) < CS_EPS && dot(sub(a.q, a.p), sub(b.q, b.p)) > 0 && !splits.some((sp) => csNear(sp, a.q));
    const outL: CSEdge[] = [];
    for (const e of loop) {
      const last = outL[outL.length - 1];
      if (last && same(last, e) && last.kind === "line" && e.kind === "line") outL[outL.length - 1] = { ...last, q: e.q };
      else outL.push(e);
    }
    if (outL.length > 1 && same(outL[outL.length - 1], outL[0])) {
      const first = outL.shift()!;
      const last = outL[outL.length - 1];
      if (last.kind === "line" && first.kind === "line") outL[outL.length - 1] = { ...last, q: first.q };
    }
    return outL;
  };
  const used = new Set<CSEdge>();
  const loops: CSEdge[][] = [];
  for (const first of raw) {
    if (used.has(first)) continue;
    const loop: CSEdge[] = [];
    let e: CSEdge | undefined = first;
    let guard = 0;
    while (e && !used.has(e) && guard++ < raw.length + 2) {
      used.add(e); loop.push(e);
      const end: V = e.q;
      e = raw.find((n) => !used.has(n) && csNear(n.p, end));
    }
    if (loop.length) loops.push(joinStraight(loop));
  }
  const arcDir = (e: Extract<CSEdge, { kind: "arc" }>, atE: 0 | 1): V => { const th = e.start + e.sweep * atE; return mul([-Math.sin(th), Math.cos(th)], Math.sign(e.sweep)); };
  const corners: CSCorner[] = [];
  for (const loop of loops) {
    loop.forEach((e, i) => {
      const prev = loop[(i + loop.length - 1) % loop.length];
      const inDir = prev.kind === "line" ? unit(sub(prev.q, prev.p)) : arcDir(prev, 1);
      const outDir = e.kind === "line" ? unit(sub(e.q, e.p)) : arcDir(e, 0);
      const straight = prev.kind === "line" && e.kind === "line";
      const turnBy = Math.atan2(cross(inDir, outDir), dot(inDir, outDir));
      let angle = straight ? 180 - (turnBy * 180) / Math.PI : null;
      if (angle !== null && Math.abs(angle - 180) < 1e-6) angle = 180;
      corners.push({ key: e.key, at: e.p, angle, inDir, outDir });
    });
  }
  return { placed, loops, corners };
}
function turnedPiecesCS(pieces: PieceT[], deg: number): PieceT[] {
  if (!deg) return pieces;
  const placed = placeAllCS(pieces);
  const pts: V[] = [...placed.values()].flatMap((pl) => pl.corners);
  if (!pts.length) return pieces;
  const mid: V = [(Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2, (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) / 2];
  const th = (deg * Math.PI) / 180;
  const trn = ([x, y]: V): V => [x * Math.cos(th) + y * Math.sin(th), -x * Math.sin(th) + y * Math.cos(th)];
  return pieces.map((p) => {
    if (p.mount) return p;
    const u0 = p.frame?.u ?? [1, 0] as V, o0 = p.frame?.out ?? [0, -1] as V;
    return { ...p, at: add(mid, trn(sub(p.at, mid))), frame: { u: trn(u0), out: trn(o0) } };
  });
}
function csPointAt(placed: Map<string, PlacedT>, pt: unknown, depth = 0): V | null {
  if (!pt || typeof pt !== "object" || depth > 12) return null;
  const r = pt as Record<string, unknown>;
  const pl = typeof r.piece === "string" ? placed.get(r.piece.slice(0, 64)) : undefined;
  if (r.at === "corner") { const cIdx = intOf(r.corner, -1, -1, 20); return pl && pl.corners[cIdx] ? pl.corners[cIdx] : null; }
  if (r.at === "spot") { if (!pl) return null; return add(add(pl.a, mul(pl.u, numOf(r.s, 0, -2000, 2000))), mul(pl.out, numOf(r.t, 0, -2000, 2000))); }
  if (r.at === "arc") return pl?.arc ? onArcCS(pl, numOf(r.deg, 0, -360, 360)) : null;
  if (r.at === "mid") { const p = csPointAt(placed, r.p, depth + 1), q = csPointAt(placed, r.q, depth + 1); return p && q ? mul(add(p, q), 0.5) : null; }
  if (r.at === "foot") {
    const f = csPointAt(placed, r.from, depth + 1), p = csPointAt(placed, r.p, depth + 1), q = csPointAt(placed, r.q, depth + 1);
    if (!f || !p || !q || csNear(p, q)) return null;
    const d = unit(sub(q, p));
    return add(p, mul(d, dot(sub(f, p), d)));
  }
  if (r.at === "cross") {
    const aArr = Array.isArray(r.a) ? r.a : [], bArr = Array.isArray(r.b) ? r.b : [];
    const [p1, p2] = [csPointAt(placed, aArr[0], depth + 1), csPointAt(placed, aArr[1], depth + 1)];
    const [q1, q2] = [csPointAt(placed, bArr[0], depth + 1), csPointAt(placed, bArr[1], depth + 1)];
    if (!p1 || !p2 || !q1 || !q2) return null;
    const rr = sub(p2, p1), ss = sub(q2, q1), den = cross(rr, ss);
    if (Math.abs(den) < CS_EPS) return null;
    return add(p1, mul(rr, cross(sub(q1, p1), ss) / den));
  }
  return null;
}
const csLineEnds = (placed: Map<string, PlacedT>, l: Record<string, unknown>): [V, V] | null => {
  const p = csPointAt(placed, l.a), q = csPointAt(placed, l.b);
  return p && q ? [p, q] : null;
};
function compositeDefaults(): Record<string, unknown> {
  const pieces: Record<string, unknown>[] = [
    { id: "p1", kind: "rectangle", mount: null, at: [0, 0], width: 8, depth: 3, tip: 4, shade: 0, locks: [] },
    { id: "p2", kind: "rectangle", mount: { parent: "p1", side: 2, from: 5, to: 8 }, at: [0, 0], width: 3, depth: 4, tip: 1.5, shade: 0, locks: [] },
  ];
  const clean = cleanPieces(pieces);
  const o = outlineCS(clean);
  const sides: Record<string, unknown> = {};
  for (const e of o.loops[0] ?? []) sides[e.key] = { label: "measure", text: "", ticks: 0, arrows: 0 };
  return { pieces, sides, angles: {}, points: {}, lines: [], semis: {}, moved: {}, unit: "m", round: 1, angleRound: 0, turn: 0 };
}
const CS_STYLES = ["solid", "dashed", "dotted", "hidden"] as const;
const CS_WEIGHTS: Record<string, number> = { thin: 0.6, regular: 1, thick: 1.7 };
const compositeRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 480, 40, 2000), h = numOf(H, 320, 40, 2000);
  const src: S = s ?? {};
  let pieces = cleanPieces(src.pieces);
  const turnDeg = intOf(src.turn, 0, -180, 180);
  if (turnDeg) pieces = turnedPiecesCS(pieces, turnDeg);
  const sidesMap = recMap(src.sides), anglesMap = recMap(src.angles), pointsMap = recMap(src.points), semisMap = recMap(src.semis);
  const movedRaw = recMap(src.moved);
  const movedOf = (key: string): V => {
    const v = movedRaw.get(key);
    return Array.isArray(v) && v.length >= 2 ? [numOf(v[0], 0, -1000, 1000), numOf(v[1], 0, -1000, 1000)] : [0, 0];
  };
  const unitName = strOf(src.unit, "").trim();
  const unitText = unitName ? ` ${unitName}` : "";
  const roundP = [0, 1, 2].includes(Math.round(numOf(src.round, 1, 0, 10))) ? Math.round(numOf(src.round, 1, 0, 10)) : 1;
  const angleRound = [0, 1, 2].includes(Math.round(numOf(src.angleRound, 0, 0, 10))) ? Math.round(numOf(src.angleRound, 0, 0, 10)) : 0;
  const coneStyle = (v: unknown) => {
    const r = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
    return {
      label: oneOf(r.label, ["none", "measure", "text"], "none"), text: strOf(r.text, ""),
      ticks: intOf(r.ticks, 0, 0, 3), arrows: intOf(r.arrows, 0, 0, 3),
      style: oneOf(r.style, CS_STYLES, "solid"), weight: CS_WEIGHTS[oneOf(r.weight, ["thin", "regular", "thick"], "regular")] ?? 1,
    };
  };
  const placed0 = placeAllCS(pieces);
  type LineT = { id: string; a: unknown; b: unknown; style: string; weight: number; label: string; text: string; ticks: number; right: boolean; rayA: string | null; rayB: string | null };
  const linesIn: LineT[] = [];
  for (const q of list(src.lines, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id) continue;
    const ray = r.ray && typeof r.ray === "object" ? (r.ray as Record<string, unknown>) : {};
    const capOf = (v: unknown): string | null => (typeof v === "string" && ["triangle", "line", "circle"].includes(v.slice(0, 20)) ? v.slice(0, 20) : null);
    linesIn.push({
      id: r.id.slice(0, 64), a: r.a, b: r.b, style: oneOf(r.style, CS_STYLES, "dashed"),
      weight: CS_WEIGHTS[oneOf(r.weight, ["thin", "regular", "thick"], "regular")] ?? 1,
      label: oneOf(r.label, ["none", "measure", "text"], "none"), text: strOf(r.text, ""), ticks: intOf(r.ticks, 0, 0, 3),
      right: r.right !== false, rayA: capOf(ray.a), rayB: capOf(ray.b),
    });
  }
  const endsById = new Map<string, [V, V]>();
  for (const l of linesIn) { const e = csLineEnds(placed0, { a: l.a, b: l.b }); if (e) endsById.set(l.id, e); }
  const splits = linesIn.flatMap((l) => endsById.get(l.id) ?? []);
  const o = outlineCS(pieces, splits);
  const placed = o.placed;
  // fit scale (upstream fitScale: 420x300, max 60)
  const fitPts: V[] = [];
  for (const loop of o.loops) for (const e of loop) fitPts.push(...(e.kind === "line" ? [e.p, e.q] : arcPointsCS(e, 16)));
  let kU = 60;
  if (fitPts.length) {
    const bw = Math.max(...fitPts.map((p) => p[0])) - Math.min(...fitPts.map((p) => p[0])) || 1;
    const bh = Math.max(...fitPts.map((p) => p[1])) - Math.min(...fitPts.map((p) => p[1])) || 1;
    kU = Math.min(420 / bw, 300 / bh, 60);
  }
  const px = (p: V): V => mul(p, kU);
  const FS = 20;
  type LabC = { text: string; x: V; anchor: string };
  const labelsC: LabC[] = [];
  const placeLab = (part: string, txt: string, center: V, along: V, across: V) => {
    if (!txt) return;
    const off = movedOf(part);
    const pos = add(center, add(mul(along, off[0]), mul(across, off[1])));
    labelsC.push({ text: txt, x: pos, anchor: "middle" });
  };
  const lengthText = (mode: string, txt: string, lenShape: number) => mode === "text" ? txt : mode === "measure" ? roundTo(lenShape, roundP) + unitText : null;
  const reachPage = (txt: string, n: V) => (textW(txt, FS) / 2) * Math.abs(n[0]) + (FS * 0.6) * Math.abs(n[1]);
  // pieces boundary in page coords (for fills / hatching)
  const pieceBoundary = (pl: PlacedT): V[] => {
    if (pl.arc) {
      const pts = Array.from({ length: 25 }, (_, i) => px(onArcCS(pl, pl.arc!.hi - ((pl.arc!.hi - pl.arc!.lo) * i) / 24)));
      if (pl.piece.kind === "quarter") pts.push(px(pl.arc.c));
      return pts;
    }
    return pl.corners.map(px);
  };
  // Page-space accumulators (shape units x kU); remapped into the authored box at the end.
  let edgesStr = "", marksStr = "", linesStrOut = "", headsStr = "", dotsStr = "", wedgesStr = "";
  const ticksDraw: [V, V][] = [];
  const chevrons: V[][] = [];
  const squaresDraw: V[][] = [];
  const dashOfStyle = (st: string) => st === "dashed" ? "6 5" : st === "dotted" ? "1.5 4" : undefined;
  const edgeStyleOf = (e: CSEdge) => coneStyle(sidesMap.get(e.kind === "line" ? e.key : `${e.piece}:arc`));
  // side ticks / arrows / labels + outline
  for (const loop of o.loops) {
    const styled = loop.some((e) => { const s2 = edgeStyleOf(e); return s2.style !== "solid" || s2.weight !== 1; });
    if (!styled) {
      // one closed path (arc edges sampled)
      const ptsPath: V[] = [];
      for (const e of loop) {
        if (e.kind === "line") { if (!ptsPath.length) ptsPath.push(px(e.p)); ptsPath.push(px(e.q)); }
        else ptsPath.push(...arcPointsCS(e, 24).slice(ptsPath.length ? 1 : 0).map(px));
      }
      edgesStr += polylineStr(ptsPath, pal, { width: 2.2, closed: true });
    } else {
      for (const e of loop) {
        const s2 = edgeStyleOf(e);
        if (s2.style === "hidden") continue;
        const ptsE = e.kind === "line" ? [px(e.p), px(e.q)] : arcPointsCS(e, 24).map(px);
        edgesStr += polylineStr(ptsE, pal, { width: 2.2 * s2.weight, dash: dashOfStyle(s2.style) });
      }
    }
    for (const e of loop) {
      if (e.kind === "arc") {
        const semiRaw = semisMap.get(e.piece);
        const semi = semiRaw && typeof semiRaw === "object" ? (semiRaw as Record<string, unknown>) : {};
        const arcText = strOf(semi.arcText, "").trim();
        const pl = placed.get(e.piece);
        if (arcText && pl?.arc) {
          const away = unit(sub(onArcCS(pl, (pl.arc.lo + pl.arc.hi) / 2), pl.arc.c));
          const topP = px(add(pl.arc.c, mul(away, pl.arc.r)));
          placeLab(`c:${e.piece}`, arcText, add(topP, mul(away, 6 + reachPage(arcText, away))), perp(away), away);
        }
        continue;
      }
      const s2 = coneStyle(sidesMap.get(e.key));
      const pP = px(e.p), qP = px(e.q);
      const t = unit(sub(qP, pP));
      const nrm = mul(perp(t), -1);
      const midP = mul(add(pP, qP), 0.5);
      const both = s2.ticks && s2.arrows;
      const tickMid = both ? add(midP, mul(t, -(s2.ticks * 5) / 2 - 4)) : midP;
      for (let i = 0; i < s2.ticks; i++) {
        const cc2 = add(tickMid, mul(t, (i - (s2.ticks - 1) / 2) * 5));
        ticksDraw.push([add(cc2, mul(nrm, -3.5)), add(cc2, mul(nrm, 3.5))]);
      }
      const arrowMid = both ? add(midP, mul(t, (s2.arrows * 6) / 2 + 4)) : midP;
      const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1);
      for (let i = 0; i < s2.arrows; i++) {
        const cc2 = add(arrowMid, mul(way, (i - (s2.arrows - 1) / 2) * 12));
        chevrons.push([add(cc2, add(mul(way, -4), mul(nrm, 4.5))), add(cc2, mul(way, 2.5)), add(cc2, add(mul(way, -4), mul(nrm, -4.5)))]);
      }
      const txt = lengthText(s2.label, s2.text, len(sub(e.q, e.p)));
      if (txt) placeLab(`s:${e.key}`, txt, add(midP, mul(nrm, (s2.ticks || s2.arrows ? 13 : 6) + reachPage(txt, nrm))), t, nrm);
    }
  }
  // extra lines
  for (const l of linesIn) {
    const e = endsById.get(l.id);
    if (!e) continue;
    const [p0, q0] = e;
    const pP = px(p0), qP = px(q0);
    if (l.style !== "hidden") {
      let aP = pP, bP = qP;
      const extend = (endP: V, otherP: V, cap: string | null): V => {
        if (!cap) return endP;
        const d = unit(sub(endP, otherP));
        const tip = add(endP, mul(d, 40));
        if (cap === "circle") dotsStr += dotStr(tip, 3.2, pal);
        return tip;
      };
      aP = extend(pP, qP, l.rayA);
      bP = extend(qP, pP, l.rayB);
      // explicit ray heads
      const headAt = (endP: V, otherP: V, cap: string | null) => {
        if (!cap) return;
        const d = unit(sub(endP, otherP));
        const tip = add(endP, mul(d, 40));
        const nrm = perp(d);
        if (cap === "triangle") headsStr += `<polygon points="${fmt(tip[0])},${fmt(tip[1])} ${fmt(tip[0] - d[0] * 12 - nrm[0] * 5.5)},${fmt(tip[1] - d[1] * 12 - nrm[1] * 5.5)} ${fmt(tip[0] - d[0] * 12 + nrm[0] * 5.5)},${fmt(tip[1] - d[1] * 12 + nrm[1] * 5.5)}" ${fillChunk(pal.ink)} stroke="none" />`;
        else if (cap === "line") headsStr += polylineStr([add(tip, add(mul(d, -11), mul(nrm, 5))), tip, add(tip, add(mul(d, -11), mul(nrm, -5)))], pal, { width: 1.8 });
      };
      headAt(pP, qP, l.rayA); headAt(qP, pP, l.rayB);
      if (l.rayA === "triangle" || l.rayB === "triangle") { /* line stops under heads: keep full, heads drawn over */ }
      linesStrOut += lineStr(aP, bP, pal, { width: (l.style === "dotted" ? 2.4 : 1.8) * l.weight, dash: dashOfStyle(l.style) });
    }
    // right-angle square at a foot end
    const footInfo = (pt: unknown): { foot: V; p: V; q: V; top: V } | null => {
      if (!pt || typeof pt !== "object") return null;
      const r = pt as Record<string, unknown>;
      if (r.at !== "foot") return null;
      const f = csPointAt(placed, pt), pp = csPointAt(placed, r.p), qq = csPointAt(placed, r.q);
      if (!f || !pp || !qq) return null;
      const otherEnd = pt === l.a ? q0 : p0;
      return { foot: f, p: pp, q: qq, top: otherEnd };
    };
    if (l.right) {
      for (const cand of [footInfo(l.a), footInfo(l.b)]) {
        if (!cand) continue;
        const fP = px(cand.foot);
        const along = unit(sub(px(cand.q), fP));
        const alongUse = dot(unit(sub(px(cand.p), fP)), along) > 0 && len(sub(px(cand.top), fP)) > 0 ? along : unit(sub(px(cand.p), fP));
        const up = unit(sub(px(cand.top), fP));
        squaresDraw.push([add(fP, mul(up, 13)), add(fP, add(mul(up, 13), mul(alongUse, 13))), add(fP, mul(alongUse, 13))]);
      }
    }
    const t = unit(sub(qP, pP));
    let nrm = perp(t);
    if (nrm[1] > 1e-9 || (Math.abs(nrm[1]) <= 1e-9 && nrm[0] < 0)) nrm = mul(nrm, -1);
    const midP = mul(add(pP, qP), 0.5);
    for (let i = 0; i < l.ticks; i++) {
      const cc2 = add(midP, mul(t, (i - (l.ticks - 1) / 2) * 5));
      ticksDraw.push([add(cc2, mul(nrm, -3.5)), add(cc2, mul(nrm, 3.5))]);
    }
    const txt = lengthText(l.label, l.text, len(sub(q0, p0)));
    if (txt) placeLab(`l:${l.id}`, txt, add(midP, mul(nrm, (l.ticks ? 13 : 6) + reachPage(txt, nrm))), t, nrm);
  }
  // semicircle radii / centres
  for (const [id, semiRaw] of semisMap) {
    const pl = placed.get(id);
    if (!pl?.arc) continue;
    const semi = semiRaw && typeof semiRaw === "object" ? (semiRaw as Record<string, unknown>) : {};
    const cen = px(pl.arc.c);
    if (semi.radius === true) {
      const topP = px(onArcCS(pl, (pl.arc.lo + pl.arc.hi) / 2));
      linesStrOut += lineStr(cen, topP, pal, { width: 1.8 });
      const along = unit(sub(topP, cen));
      const beside = perp(along);
      const mode = oneOf(semi.radiusLabel, ["none", "measure", "text"], "measure");
      const txt = lengthText(mode, strOf(semi.radiusText, "r"), pl.arc.r);
      if (txt) placeLab(`r:${id}`, txt, add(mul(add(cen, topP), 0.5), mul(beside, 6 + reachPage(txt, beside))), along, beside);
    }
    if (typeof semi.center === "string") {
      dotsStr += dotStr(cen, 3.2, pal);
      const cname = semi.center.slice(0, 400).trim();
      if (cname) {
        const down = mul(pl.out, -1);
        placeLab(`o:${id}`, cname, add(cen, mul(down, 7 + reachPage(cname, down))), down, perp(down));
      }
    }
  }
  // angles at outline corners (+ exterior)
  const rotate2 = (dv: V, rad: number): V => [dv[0] * Math.cos(rad) - dv[1] * Math.sin(rad), dv[0] * Math.sin(rad) + dv[1] * Math.cos(rad)];
  const drawAngleCS = (key: string, atP: V, dirA: V, dirB: V, deg: number, room: number) => {
    const raw = anglesMap.get(key);
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const mode = oneOf(r.label, ["none", "measure", "text"], "none");
    const mark = oneOf(r.mark, ["none", "1", "2", "3", "right"], "none");
    const shadeN = [0, 1, 2, 3, 4].includes(Math.round(numOf(r.shade, 0, 0, 10))) ? Math.round(numOf(r.shade, 0, 0, 10)) : 0;
    const signed = Math.atan2(cross(dirA, dirB), dot(dirA, dirB));
    const sweep = deg > 180 ? signed - Math.sign(signed || 1) * 2 * Math.PI : signed;
    const radiusW = clamp(Math.min(34, room), 6, 34);
    if (shadeN) {
      const ptsW: V[] = [atP];
      for (let i = 0; i <= 12; i++) ptsW.push(add(atP, mul(rotate2(dirA, (sweep * i) / 12), radiusW)));
      wedgesStr += polylineStr(ptsW, pal, { width: 0.5, fill: seriesPaint(pal, shadeN - 1), fillOpacity: pal.mode === "print" ? 0 : 0.3, closed: true });
    }
    const drawArcAt = (rad: number) => {
      const ptsA: V[] = [];
      for (let i = 0; i <= 16; i++) ptsA.push(add(atP, mul(rotate2(dirA, (sweep * i) / 16), rad)));
      marksStr += polylineStr(ptsA, pal, { width: 1.6 });
    };
    if (mark === "right" && Math.abs(deg - 90) < 1e-4) {
      const sq = clamp(Math.min(13, room), 4, 13);
      const u1 = rotate2(dirA, 0), u2 = dirB;
      squaresDraw.push([add(atP, mul(u1, sq)), add(atP, add(mul(u1, sq), mul(unit(u2), sq))), add(atP, mul(unit(u2), sq))]);
    } else if (mark === "1" || mark === "2" || mark === "3") {
      const cnt = Number(mark);
      const baseR = clamp(Math.min(22, room), 5, 22);
      for (let i = 0; i < cnt; i++) drawArcAt(baseR - i * 5);
    }
    const txt = mode === "text" ? strOf(r.text, "") : mode === "measure" ? roundTo(deg, angleRound) + "°" : null;
    if (txt) {
      const bis = rotate2(dirA, sweep / 2);
      const outer = clamp(Math.min(22, room), 5, 22) + 5 + reachPage(txt, bis);
      placeLab(`a:${key}`, txt, add(atP, mul(bis, outer)), bis, perp(bis));
    }
  };
  for (const loop of o.loops) {
    loop.forEach((e, i) => {
      const corner = o.corners.find((c) => c.key === e.key);
      if (!corner) return;
      const atP = px(corner.at);
      const prev = loop[(i + loop.length - 1) % loop.length];
      const edgeLenOf = (ee: CSEdge) => (ee.kind === "line" ? len(sub(ee.q, ee.p)) : ee.r) * kU;
      const room = 0.4 * Math.min(edgeLenOf(e), edgeLenOf(prev));
      if (corner.angle !== null && corner.angle < 179.999) {
        const extKey = `${corner.key}|ext`;
        const extRaw = anglesMap.get(extKey);
        const er = extRaw && typeof extRaw === "object" ? (extRaw as Record<string, unknown>) : null;
        const extActive = er && (oneOf(er.label, ["none", "measure", "text"], "none") !== "none" || oneOf(er.mark, ["none", "1", "2", "3", "right"], "none") !== "none" || numOf(er.shade, 0, 0, 4) > 0);
        if (extActive) {
          const reachOut = Math.max(46, Math.min(64, 0.6 * edgeLenOf(prev)));
          linesStrOut += lineStr(atP, add(atP, mul(corner.inDir, reachOut)), pal, { width: 1.6, dash: "6 5" });
        }
        drawAngleCS(extKey, atP, corner.inDir, corner.outDir, 180 - corner.angle, room);
        drawAngleCS(corner.key, atP, mul(corner.inDir, -1), corner.outDir, corner.angle, room);
      } else if (corner.angle !== null) {
        drawAngleCS(corner.key, atP, mul(corner.inDir, -1), corner.outDir, corner.angle, room);
      }
      const pname = pointsMap.get(corner.key);
      if (typeof pname === "string") {
        dotsStr += dotStr(atP, 3.4, pal);
        const nm = pname.slice(0, 400).trim();
        if (nm) {
          let away = add(corner.inDir, mul(corner.outDir, -1));
          away = len(away) < 1e-6 ? mul(perp(corner.outDir), -1) : unit(away);
          if (corner.angle !== null && corner.angle > 180) away = mul(away, -1);
          placeLab(`v:${corner.key}`, nm, add(atP, mul(away, 7 + reachPage(nm, away))), away, perp(away));
        }
      }
    });
  }
  // interior point names at extra-line ends
  const allLoopPts = fitPts.map(px);
  const shapeCentre: V = allLoopPts.length ? [ (Math.min(...allLoopPts.map((p) => p[0])) + Math.max(...allLoopPts.map((p) => p[0]))) / 2, (Math.min(...allLoopPts.map((p) => p[1])) + Math.max(...allLoopPts.map((p) => p[1]))) / 2 ] : [0, 0];
  for (const l of linesIn) {
    const e = endsById.get(l.id);
    if (!e) continue;
    e.forEach((endP, j) => {
      const key = `e:${l.id}:${j ? "b" : "a"}`;
      const pname = pointsMap.get(key);
      if (typeof pname !== "string") return;
      const atP = px(endP);
      dotsStr += dotStr(atP, 3.4, pal);
      const nm = pname.slice(0, 400).trim();
      if (nm) {
        let away = unit(sub(atP, shapeCentre));
        if (!len(sub(atP, shapeCentre))) away = [0, -1];
        placeLab(`v:${key}`, nm, add(atP, mul(away, 7 + reachPage(nm, away))), away, perp(away));
      }
    });
  }
  const framePts: V[] = [...allLoopPts];
  for (const l of labelsC) framePts.push([l.x[0] - textW(l.text, FS) / 2, l.x[1] - FS / 2], [l.x[0] + textW(l.text, FS) / 2, l.x[1] + FS / 2]);
  const { at, k: fitK } = fitInto(boxPts(framePts, 14), w, h, 8);
  const fsFinal = clamp(FS * fitK, 8, 28);
  let out = "";
  for (const pl of placed.values()) {
    if (!pl.piece.shade) continue;
    const bnd = pieceBoundary(pl).map(at);
    const paint = seriesPaint(pal, pl.piece.shade - 1);
    if (pal.mode === "print") out += polylineStr(bnd, pal, { width: 0.6, fill: "#ffffff", closed: true });
    else out += polylineStr(bnd, pal, { width: 0.6, fill: paint, fillOpacity: 0.3, closed: true });
  }
  // print hatching in final coords
  if (pal.mode === "print") {
    for (const pl of placed.values()) {
      if (!pl.piece.shade) continue;
      const bnd = pieceBoundary(pl).map(at);
      const xs = bnd.map((p) => p[0]), ys = bnd.map((p) => p[1]);
      const mn = Math.min(...xs) + Math.min(...ys), mx = Math.max(...xs) + Math.max(...ys);
      for (let cc = Math.ceil(mn / 11) * 11; cc <= mx; cc += 11) {
        const hits: V[] = [];
        for (let i = 0; i < bnd.length; i++) {
          const a = bnd[i], b2 = bnd[(i + 1) % bnd.length];
          const da = a[0] + a[1] - cc, db = b2[0] + b2[1] - cc;
          if (da === 0 && db === 0) continue;
          if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) { const t = da / (da - db); hits.push([a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t]); }
        }
        hits.sort((p, q) => p[0] - q[0]);
        for (let i = 0; i + 1 < hits.length; i += 2) if (len(sub(hits[i + 1], hits[i])) > 3) out += lineStr(hits[i], hits[i + 1], pal, { width: 0.9, opacity: 0.55 });
      }
    }
  }
  // Page-space accumulators are remapped into final coords with the same affine fit.
  const txOf = (() => {
    const p00 = at([0, 0]);
    return { tx: p00[0], ty: p00[1] };
  })();
  const remapCoords = (str: string): string => {
    const tr = (x: number, y: number): string => `${fmt(x * fitK + txOf.tx)},${fmt(y * fitK + txOf.ty)}`;
    let s2 = str.replace(/points="([^"]*)"/g, (_m, ptsStr: string) => {
      const nums = ptsStr.trim().split(/[\s,]+/).filter(Boolean).map(Number);
      const pp: string[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pp.push(tr(nums[i], nums[i + 1]));
      return `points="${pp.join(" ")}"`;
    });
    s2 = s2.replace(/x1="(-?[\d.]+)" y1="(-?[\d.]+)" x2="(-?[\d.]+)" y2="(-?[\d.]+)"/g, (_m, a: string, b: string, c2: string, d2: string) => `x1="${fmt(Number(a) * fitK + txOf.tx)}" y1="${fmt(Number(b) * fitK + txOf.ty)}" x2="${fmt(Number(c2) * fitK + txOf.tx)}" y2="${fmt(Number(d2) * fitK + txOf.ty)}"`);
    s2 = s2.replace(/cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="(-?[\d.]+)"/g, (_m, a: string, b: string, rr: string) => `cx="${fmt(Number(a) * fitK + txOf.tx)}" cy="${fmt(Number(b) * fitK + txOf.ty)}" r="${fmt(Number(rr) * fitK)}"`);
    // stroke widths and dash scale roughly with fitK for lines: leave widths (already sized in page units ~2) — scale via clamp below is skipped.
    return s2;
  };
  out += remapCoords(wedgesStr) + remapCoords(linesStrOut) + remapCoords(edgesStr) + remapCoords(marksStr) + remapCoords(headsStr) + remapCoords(dotsStr);
  for (const [a, b] of ticksDraw) out += lineStr(at(a), at(b), pal, { width: 1.6 });
  for (const ch of chevrons) out += polylineStr(ch.map(at), pal, { width: 1.6 });
  for (const sq of squaresDraw) out += polylineStr(sq.map(at), pal, { width: 1.4 });
  for (const l of labelsC) { const p = at(l.x); out += textEl(l.text, p[0], p[1] + fsFinal * 0.35, pal, { size: fsFinal }); }
  if (!out.trim()) out = polylineStr([[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], pal, { paint: pal.muted, width: 1.4, dash: "6 5", closed: true });
  return out;
};
// ---- Composite 3D editor (upstream editors/composite-3d): pieces in space, static 2D projection ----
// Simplification: upstream drawFigure cuts every feature and probes the whole solid per bit;
// here each feature segment is classified by its face normals and buried-in-another-piece test.
type C3Piece = { id: string; kind: string; cut: boolean; size: Record<string, number>; triangle: string; turn: number; through: boolean; on: { parent: string; faceAxis: number; faceSign: number; align: [string, string]; offset: [number, number] } | null; linesOn: Set<string> };
const C3_KINDS = ["box", "prism", "cylinder", "halfCylinder", "cone", "pyramid", "sphere", "hemisphere"];
const C3_CUT = ["box", "prism", "cylinder", "halfCylinder", "cone", "pyramid", "hemisphere"];
const C3_DEFAULT_SIZES: Record<string, Record<string, number>> = { box: { length: 4, width: 3, height: 2 }, prism: { base: 4, height: 2, length: 3 }, cylinder: { radius: 2, height: 4 }, halfCylinder: { radius: 2, length: 4 }, cone: { radius: 2, height: 4 }, pyramid: { base: 4, height: 3 }, sphere: { radius: 2 }, hemisphere: { radius: 2 } };
const C3_SIZE_FIELDS: Record<string, string[]> = { box: ["length", "width", "height"], prism: ["base", "height", "length"], cylinder: ["radius", "height"], halfCylinder: ["radius", "length"], cone: ["radius", "height"], pyramid: ["base", "height"], sphere: ["radius"], hemisphere: ["radius"] };
const mulRotC = (a: number[], b: number[]): number[] => { const out: number[] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return out; };
const applyRotC = (m: number[], p: V3): V3 => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
const QUARTER_C: Record<string, number[]> = { spin: [0, 0, -1, 0, 1, 0, 1, 0, 0], tip: [1, 0, 0, 0, 0, -1, 0, 1, 0], roll: [0, -1, 0, 1, 0, 0, 0, 0, 1] };
const C3_ROTATIONS: number[][] = (() => {
  const out: number[][] = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
  const seen = new Set([out[0].join(",")]);
  for (let i = 0; i < out.length; i++) for (const q of Object.values(QUARTER_C)) {
    const m = mulRotC(q, out[i]);
    if (!seen.has(m.join(","))) { seen.add(m.join(",")); out.push(m); }
  }
  return out;
})();
const rotOf = (idx: number) => C3_ROTATIONS[idx] ?? C3_ROTATIONS[0];
const c3Extent = (p: C3Piece): V3 => {
  const s = (k: string) => p.size[k] ?? C3_DEFAULT_SIZES[p.kind]?.[k] ?? 1;
  switch (p.kind) {
    case "box": return [s("length"), s("height"), s("width")];
    case "prism": return [s("base"), s("height"), s("length")];
    case "cylinder": case "cone": return [2 * s("radius"), s("height"), 2 * s("radius")];
    case "halfCylinder": return [2 * s("radius"), s("radius"), s("length")];
    case "pyramid": return [s("base"), s("height"), s("base")];
    case "sphere": return [2 * s("radius"), 2 * s("radius"), 2 * s("radius")];
    case "hemisphere": return [2 * s("radius"), s("radius"), 2 * s("radius")];
    default: return [1, 1, 1];
  }
};
type C3Placed = { piece: C3Piece; rot: number[]; ext: V3; center: V3; min: V3; max: V3 };
const c3ToSpace = (pl: C3Placed, p: V3): V3 => add3(applyRotC(pl.rot, sub3(p, mul3(pl.ext, 0.5))), pl.center);
const c3DirSpace = (pl: C3Placed, n: V3): V3 => applyRotC(pl.rot, n);
function cleanC3Pieces(v: unknown): C3Piece[] {
  const out: C3Piece[] = [];
  const placedIds = new Set<string>();
  for (const q of list(v, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    const kind = oneOf(r.kind, C3_KINDS, "");
    if (!kind || typeof r.id !== "string" || !r.id) continue;
    const id = r.id.slice(0, 64);
    if (placedIds.has(id)) continue;
    const cut = r.cut === true && C3_CUT.includes(kind);
    const size: Record<string, number> = {};
    const sizeRec = r.size && typeof r.size === "object" ? (r.size as Record<string, unknown>) : {};
    for (const k of C3_SIZE_FIELDS[kind] ?? []) size[k] = clamp(finite(sizeRec[k], C3_DEFAULT_SIZES[kind]?.[k] ?? 1), 0.1, 1000);
    let on: C3Piece["on"] = null;
    const onRec = r.on && typeof r.on === "object" ? (r.on as Record<string, unknown>) : null;
    if (onRec && typeof onRec.parent === "string") {
      const parentId = onRec.parent.slice(0, 64);
      const fRec = onRec.face && typeof onRec.face === "object" ? (onRec.face as Record<string, unknown>) : null;
      const fAxis = intOf(fRec?.axis, -1, -1, 3), fSign = intOf(fRec?.sign, 0, -2, 2);
      const parentOk = out.some((p) => p.id === parentId && !p.cut);
      if (!parentOk || ![0, 1, 2].includes(fAxis) || ![1, -1].includes(fSign)) continue;
      const alignArr = Array.isArray(onRec.align) ? onRec.align : [];
      const alignOf = (x: unknown) => oneOf(x, ["middle", "start", "end"], "middle");
      const offArr = Array.isArray(onRec.offset) ? onRec.offset : [];
      on = { parent: parentId, faceAxis: fAxis, faceSign: fSign, align: [alignOf(alignArr[0]), alignOf(alignArr[1])], offset: [numOf(offArr[0], 0, -2000, 2000), numOf(offArr[1], 0, -2000, 2000)] };
    } else if (out.length) continue;
    if (cut && !on) continue;
    const linesRec = r.lines && typeof r.lines === "object" ? (r.lines as Record<string, unknown>) : {};
    const linesOn = new Set(["height", "radius", "diameter", "slant"].filter((k) => linesRec[k] === true));
    out.push({ id, kind, cut, size, triangle: r.triangle === "right" ? "right" : "isosceles", turn: Number.isInteger(r.turn) && C3_ROTATIONS[numOf(r.turn, -1, -1, 30)] ? Math.round(numOf(r.turn, 0, 0, 23)) : 0, through: r.through === true, on, linesOn });
    placedIds.add(id);
  }
  return out;
}
function c3OwnFlatFaces(p: C3Piece): { axis: number; sign: number }[] {
  const all = [0, 1, 2].flatMap((axis) => [1, -1].map((sign) => ({ axis, sign })));
  switch (p.kind) {
    case "box": return all;
    case "prism": return [{ axis: 1, sign: -1 }, { axis: 2, sign: 1 }, { axis: 2, sign: -1 }, ...(p.triangle === "right" ? [{ axis: 0, sign: -1 }] : [])];
    case "cylinder": return [{ axis: 1, sign: 1 }, { axis: 1, sign: -1 }];
    case "halfCylinder": return [{ axis: 1, sign: -1 }, { axis: 2, sign: 1 }, { axis: 2, sign: -1 }];
    case "cone": case "pyramid": case "hemisphere": return [{ axis: 1, sign: -1 }];
    default: return [];
  }
}
const c3FaceAxes = (axis: number): [number, number] => (axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1]);
function placeAllC3(pieces: C3Piece[]): Map<string, C3Placed> {
  const out = new Map<string, C3Placed>();
  for (const piece of pieces) {
    const own = c3Extent(piece);
    const rot = rotOf(piece.turn);
    const halfOf = (): V3 => { const hh = applyRotC(rot, [own[0] / 2, own[1] / 2, own[2] / 2]); return [Math.abs(hh[0]), Math.abs(hh[1]), Math.abs(hh[2])]; };
    const made = (ext: V3, center: V3, half: V3): C3Placed => ({ piece, rot, ext, center, min: [center[0] - half[0], center[1] - half[1], center[2] - half[2]], max: [center[0] + half[0], center[1] + half[1], center[2] + half[2]] });
    if (!piece.on) {
      const half = halfOf();
      out.set(piece.id, made(own, [0, half[1], 0], half));
      continue;
    }
    const parent = out.get(piece.on.parent);
    if (!parent || parent.piece.cut) continue;
    const ext: V3 = [...own];
    const halfRaw = (() => { const hh = applyRotC(rot, [ext[0] / 2, ext[1] / 2, ext[2] / 2]); return [Math.abs(hh[0]), Math.abs(hh[1]), Math.abs(hh[2])] as V3; })();
    if (piece.cut) {
      const a = piece.on.faceAxis;
      const thick = parent.max[a] - parent.min[a];
      const ia = [0, 1, 2].find((i) => rot[a * 3 + i] !== 0) ?? a;
      const canThrough = (piece.kind === "box" || piece.kind === "cylinder") && c3OwnFlatFaces(parent.piece).some((f) => f.axis === a && f.sign === piece.on!.faceSign) && c3OwnFlatFaces(parent.piece).some((f) => f.axis === a && f.sign === -piece.on!.faceSign);
      ext[ia] = piece.through && canThrough ? thick : Math.min(ext[ia], thick);
    }
    const half = (() => { const hh = applyRotC(rot, [ext[0] / 2, ext[1] / 2, ext[2] / 2]); return [Math.abs(hh[0]), Math.abs(hh[1]), Math.abs(hh[2])] as V3; })();
    void halfRaw;
    const center: V3 = [0, 0, 0];
    const a = piece.on.faceAxis;
    center[a] = piece.on.faceSign > 0 ? (piece.cut ? parent.max[a] - half[a] : parent.max[a] + half[a]) : (piece.cut ? parent.min[a] + half[a] : parent.min[a] - half[a]);
    c3FaceAxes(a).forEach((u, i) => {
      const o = piece.on!.offset[i] ?? 0;
      const al = piece.on!.align[i];
      center[u] = al === "start" ? parent.min[u] + half[u] + o : al === "end" ? parent.max[u] - half[u] - o : (parent.min[u] + parent.max[u]) / 2 + o;
    });
    out.set(piece.id, made(ext, center, half));
  }
  return out;
}
type C3View = { style: string; yaw: number; pitch: number; corner: number; orient: number; side: string; from: string; angle: number | "auto" };
type C3Clean = {
  pieces: C3Piece[]; labels: Map<string, { mode: string; text: string; style?: string }>; moved: Map<string, V>;
  unit: string; hidden: boolean; seams: boolean; cubes: boolean; view: C3View; labelStyle: string;
  overall: Set<string>; unseen: Map<string, boolean>; labelSize: string;
};
function cleanC3Figure(s: S): C3Clean {
  const pieces = cleanC3Pieces(s.pieces);
  const labels = new Map<string, { mode: string; text: string; style?: string }>();
  for (const [k, v] of recMap(s.labels)) {
    if (!v || typeof v !== "object") continue;
    const r = v as Record<string, unknown>;
    const mode = oneOf(r.mode, ["none", "measure", "text"], "");
    if (!mode) continue;
    labels.set(k, { mode, text: strOf(r.text, ""), ...(r.style === "beside" || r.style === "dimension" ? { style: r.style as string } : {}) });
  }
  const moved = new Map<string, V>();
  for (const [k, v] of recMap(s.moved)) if (Array.isArray(v) && v.length >= 2) moved.set(k, [numOf(v[0], 0, -1000, 1000), numOf(v[1], 0, -1000, 1000)]);
  const vRec = s.view && typeof s.view === "object" ? (s.view as Record<string, unknown>) : {};
  const angle = vRec.angle === "auto" ? "auto" : clamp(finite(vRec.angle, 45), 30, 90);
  const view: C3View = {
    style: oneOf(vRec.style, ["front", "corner", "camera"], "front"),
    yaw: clamp(((finite(vRec.yaw, 35) + 180) % 360 + 360) % 360 - 180, -180, 180),
    pitch: clamp(finite(vRec.pitch, 28), -89, 89),
    corner: clamp(finite(vRec.corner, 35), 15, 75),
    orient: Number.isInteger(vRec.orient) && Number(vRec.orient) >= 0 && Number(vRec.orient) < 24 ? Number(vRec.orient) : 0,
    side: vRec.side === "left" ? "left" : "right", from: vRec.from === "below" ? "below" : "above", angle,
  };
  const overall = new Set(["height", "width", "depth"].filter((k) => {
    const r = s.overall && typeof s.overall === "object" ? (s.overall as Record<string, unknown>) : {};
    return r[k] === true;
  }));
  const unseen = new Map<string, boolean>();
  for (const [k, v] of recMap(s.unseen)) if (typeof v === "boolean") unseen.set(k, v);
  return {
    pieces, labels, moved, unit: strOf(s.unit, "").slice(0, 12), hidden: boolOf(s.hidden, true), seams: boolOf(s.seams, false), cubes: boolOf(s.cubes, false),
    view, labelStyle: s.labelStyle === "dimension" ? "dimension" : "beside", overall, unseen, labelSize: oneOf(s.labelSize, ["small", "medium", "large"], "medium"),
  };
}
const c3AllRound = (pieces: C3Piece[]) => pieces.length > 0 && pieces.every((p) => p.kind === "sphere" || (["cylinder", "cone", "hemisphere"].includes(p.kind) && rotOf(p.turn)[4] !== 0));
function c3ViewOf(f: C3Clean) {
  let rot = [...rotOf(f.view.orient)];
  const sgn = f.view.side === "right" ? 1 : -1;
  const vsgn = f.view.from === "above" ? 1 : -1;
  let dx = 0, dy = 0;
  if (f.view.style === "corner" || f.view.style === "camera") {
    const camera = f.view.style === "camera";
    const yaw = ((camera ? f.view.yaw : sgn * f.view.corner) * Math.PI) / 180;
    const pitch = (-(camera ? f.view.pitch : vsgn * 28) * Math.PI) / 180;
    const ry = [Math.cos(yaw), 0, Math.sin(yaw), 0, 1, 0, -Math.sin(yaw), 0, Math.cos(yaw)];
    const rx = [1, 0, 0, 0, Math.cos(pitch), -Math.sin(pitch), 0, Math.sin(pitch), Math.cos(pitch)];
    rot = mulRotC(rx, mulRotC(ry, rot));
  } else {
    const angDeg = f.view.angle === "auto" ? (c3AllRound(f.pieces) ? 90 : 45) : f.view.angle;
    const a = (angDeg * Math.PI) / 180;
    dx = Math.abs(Math.cos(a)) < 1e-9 ? 0 : sgn * 0.5 * Math.cos(a);
    dy = vsgn * 0.5 * Math.sin(a);
  }
  const back = [rot[0], rot[3], rot[6], rot[1], rot[4], rot[7], rot[2], rot[5], rot[8]];
  const flat = (p: V3): V => { const q = applyRotC(rot, p); return [q[0] + dx * q[2], -(q[1] + dy * q[2])]; };
  const V3v = applyRotC(back, [dx, dy, -1]);
  return { flat, V: V3v, rot };
}
type C3Feature = { piece: string; index: number; kind: string; pts: V3[]; closed: boolean; normals: V3[][] };
function c3Features(pl: C3Placed, Vv: V3): C3Feature[] {
  const feats: C3Feature[] = [];
  const [ex, ey, ez] = pl.ext;
  const sp = (p: V3): V3 => c3ToSpace(pl, p);
  const sn = (n: V3): V3 => c3DirSpace(pl, n);
  let idx = 0;
  const addEdge = (a: V3, b: V3, normalsOwn: V3[]) => { feats.push({ piece: pl.piece.id, index: idx++, kind: "edge", pts: [sp(a), sp(b)], closed: false, normals: normalsOwn.map((n) => [sn(n), sn(n)]) }); };
  const edgesFromFaces = (cornersOwn: V3[], faces: { idxs: number[]; n: V3 }[]) => {
    const map = new Map<string, { a: V3; b: V3; ns: V3[] }>();
    for (const f of faces) f.idxs.forEach((ci, k) => {
      const cj = f.idxs[(k + 1) % f.idxs.length];
      const key = ci < cj ? `${ci}-${cj}` : `${cj}-${ci}`;
      const cur = map.get(key) ?? { a: cornersOwn[ci], b: cornersOwn[cj], ns: [] };
      cur.ns.push(f.n);
      map.set(key, cur);
    });
    for (const e of map.values()) addEdge(e.a, e.b, e.ns);
  };
  const ringOwn = (r: number, cx: number, y: number, cz: number, nSeg = 28): V3[] =>
    Array.from({ length: nSeg }, (_, i) => { const a = (i / nSeg) * 2 * Math.PI; return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as V3; });
  const addRim = (ring: V3[], endNormalOwn: V3, radialOf: (p: V3) => V3) => {
    const pts = ring.map(sp);
    const normals = ring.map((p) => [sn(endNormalOwn), sn(radialOf(p))]);
    feats.push({ piece: pl.piece.id, index: idx++, kind: "rim", pts, closed: true, normals });
  };
  const kind = pl.piece.kind;
  if (kind === "box") {
    const cs: V3[] = [[0, 0, 0], [ex, 0, 0], [ex, ey, 0], [0, ey, 0], [0, 0, ez], [ex, 0, ez], [ex, ey, ez], [0, ey, ez]];
    edgesFromFaces(cs, [
      { idxs: [0, 1, 5, 4], n: [0, -1, 0] }, { idxs: [3, 2, 6, 7], n: [0, 1, 0] }, { idxs: [0, 3, 2, 1], n: [0, 0, -1] },
      { idxs: [4, 5, 6, 7], n: [0, 0, 1] }, { idxs: [0, 4, 7, 3], n: [-1, 0, 0] }, { idxs: [1, 2, 6, 5], n: [1, 0, 0] },
    ]);
  } else if (kind === "prism") {
    const tri: [number, number][] = pl.piece.triangle === "right" ? [[0, 0], [ex, 0], [0, ey]] : [[0, 0], [ex, 0], [ex / 2, ey]];
    const cs: V3[] = [...tri.map(([x, y]): V3 => [x, y, 0]), ...tri.map(([x, y]): V3 => [x, y, ez])];
    const sideN: V3[] = tri.map((_, i) => {
      const a = tri[i], b = tri[(i + 1) % 3];
      const d: V = [b[0] - a[0], b[1] - a[1]];
      const n2 = unit([d[1], -d[0]]);
      const cen: V = [(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3];
      const midE: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const flip = dot(n2, sub(midE, cen)) < 0 ? -1 : 1;
      return [n2[0] * flip, n2[1] * flip, 0] as V3;
    });
    edgesFromFaces(cs, [
      { idxs: [0, 1, 2], n: [0, 0, -1] }, { idxs: [3, 4, 5], n: [0, 0, 1] },
      ...sideN.map((n, i) => ({ idxs: [i, (i + 1) % 3, 3 + ((i + 1) % 3), 3 + i], n })),
    ]);
  } else if (kind === "pyramid") {
    const apexO: V3 = [ex / 2, ey, ez / 2];
    const cs: V3[] = [[0, 0, 0], [ex, 0, 0], [ex, 0, ez], [0, 0, ez], apexO];
    const facesP: { idxs: number[]; n: V3 }[] = [{ idxs: [0, 1, 2, 3], n: [0, -1, 0] }];
    for (let i = 0; i < 4; i++) {
      let n = unit3(normal3([cs[i], cs[(i + 1) % 4], apexO]));
      const cen = avg3v(cs);
      if (dot3(n, sub3(mid3v(cs[i], apexO), cen)) < 0) n = mul3(n, -1);
      facesP.push({ idxs: [i, (i + 1) % 4, 4], n });
    }
    edgesFromFaces(cs, facesP);
  } else if (kind === "cylinder") {
    const r = ex / 2;
    const bot = ringOwn(r, r, 0, r), top = ringOwn(r, r, ey, r);
    const radial = (p: V3): V3 => unit3([p[0] - r, 0, p[2] - r]);
    addRim(bot, [0, -1, 0], radial);
    addRim(top, [0, 1, 0], radial);
    // silhouette generators: radial . V = 0 crossings (own-frame radial turned to space)
    for (let i = 0; i < bot.length; i++) {
      const j = (i + 1) % bot.length;
      const d0 = dot3(sn(radial(bot[i])), Vv), d1 = dot3(sn(radial(bot[j])), Vv);
      if ((d0 <= 0 && d1 > 0) || (d0 > 0 && d1 <= 0)) {
        const t = Math.abs(d0) < 1e-12 ? 0 : d0 / (d0 - d1);
        const bp = add3(bot[i], mul3(sub3(bot[j], bot[i]), t));
        addEdge(bp, [bp[0], ey, bp[2]], [radial(bp)]);
      }
    }
  } else if (kind === "cone") {
    const r = ex / 2;
    const apexO: V3 = [r, ey, r];
    const bot = ringOwn(r, r, 0, r);
    const sideNormal = (p: V3): V3 => unit3([p[0] - r, (r * r) / Math.max(ey, 1e-9), p[2] - r]);
    addRim(bot, [0, -1, 0], (p) => unit3([p[0] - r, 0, p[2] - r]));
    for (let i = 0; i < bot.length; i++) {
      const j = (i + 1) % bot.length;
      const d0 = dot3(sn(sideNormal(bot[i])), Vv), d1 = dot3(sn(sideNormal(bot[j])), Vv);
      if ((d0 <= 0 && d1 > 0) || (d0 > 0 && d1 <= 0)) {
        const t = Math.abs(d0) < 1e-12 ? 0 : d0 / (d0 - d1);
        const bp = add3(bot[i], mul3(sub3(bot[j], bot[i]), t));
        addEdge(apexO, bp, [sideNormal(bp)]);
      }
    }
  } else if (kind === "halfCylinder") {
    const r = ex / 2;
    const halfRing = (z: number): V3[] => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [r + r * Math.cos(a), r * Math.sin(a), z] as V3; });
    const radialH = (p: V3): V3 => unit3([p[0] - r, p[1], 0]);
    for (const [z, en] of [[0, [0, 0, -1] as V3], [ez, [0, 0, 1] as V3]] as Array<[number, V3]>) {
      const ring = halfRing(z);
      feats.push({ piece: pl.piece.id, index: idx++, kind: "rim", pts: ring.map(sp), closed: false, normals: ring.map((p) => [sn(en), sn(radialH(p))]) });
      addEdge([0, 0, z], [ex, 0, z], [[0, -1, 0], en]);
    }
    addEdge([0, 0, 0], [0, 0, ez], [[0, -1, 0], [-1, 0, 0]]);
    addEdge([ex, 0, 0], [ex, 0, ez], [[0, -1, 0], [1, 0, 0]]);
    const ring = halfRing(0);
    for (let i = 0; i + 1 < ring.length; i++) {
      const d0 = dot3(sn(radialH(ring[i])), Vv), d1 = dot3(sn(radialH(ring[i + 1])), Vv);
      if ((d0 <= 0 && d1 > 0) || (d0 > 0 && d1 <= 0)) {
        const t = Math.abs(d0) < 1e-12 ? 0 : d0 / (d0 - d1);
        const bp = add3(ring[i], mul3(sub3(ring[i + 1], ring[i]), t));
        addEdge([bp[0], bp[1], 0], [bp[0], bp[1], ez], [radialH(bp)]);
      }
    }
  } else if (kind === "sphere") {
    const r = ex / 2;
    const cenS = sp([r, r, r]);
    let uAxis = unit3(cross3(Vv, [0, 1, 0]));
    if (len3(uAxis) < 1e-6) uAxis = unit3(cross3(Vv, [1, 0, 0]));
    const wAxis = unit3(cross3(Vv, uAxis));
    const pts = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * Math.PI; return add3(cenS, add3(mul3(uAxis, Math.cos(a) * r), mul3(wAxis, Math.sin(a) * r))) as V3; });
    feats.push({ piece: pl.piece.id, index: idx++, kind: "outline", pts, closed: true, normals: pts.map(() => [Vv]) });
  } else if (kind === "hemisphere") {
    const r = ex / 2;
    const bot = ringOwn(r, r, 0, r);
    const radial = (p: V3): V3 => unit3([p[0] - r, p[1], p[2] - r]);
    addRim(bot, [0, -1, 0], radial);
    const cenS = sp([r, 0, r]);
    const yAxisS = sn([0, 1, 0]);
    let uAxis = unit3(cross3(Vv, [0, 1, 0]));
    if (len3(uAxis) < 1e-6) uAxis = unit3(cross3(Vv, [1, 0, 0]));
    const wAxis = unit3(cross3(Vv, uAxis));
    const all = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return add3(cenS, add3(mul3(uAxis, Math.cos(a) * r), mul3(wAxis, Math.sin(a) * r))) as V3; });
    // longest contiguous run with own-y >= 0 (dot with yAxisS)
    let bestRun: V3[] = [];
    let curRun: V3[] = [];
    for (let rep = 0; rep < 2; rep++) {
      for (const p of all) {
        if (dot3(sub3(p, cenS), yAxisS) >= -1e-9) curRun.push(p);
        else { if (curRun.length > bestRun.length) bestRun = curRun; curRun = []; }
      }
    }
    if (curRun.length > bestRun.length) bestRun = curRun;
    if (bestRun.length > 2) feats.push({ piece: pl.piece.id, index: idx++, kind: "outline", pts: bestRun, closed: false, normals: bestRun.map(() => [Vv]) });
  }
  return feats;
}
type C3Run = { look: "line" | "hidden" | "grid"; pts: V[]; key: string };
type C3Labelable = { key: string; a: V; b: V; measure: number; hidden: boolean; name: string; outer: boolean; length: boolean; dimension?: boolean; square?: boolean };
function c3Draw(f: C3Clean) {
  const placed = placeAllC3(f.pieces);
  const view = c3ViewOf(f);
  const Vv = view.V;
  const flat = view.flat;
  const allCorners: V3[] = [];
  for (const pl of placed.values()) {
    allCorners.push(pl.min, pl.max);
  }
  const rawFlat = allCorners.map(flat);
  const bw0 = rawFlat.length ? Math.max(...rawFlat.map((p) => p[0])) - Math.min(...rawFlat.map((p) => p[0])) : 1;
  const bh0 = rawFlat.length ? Math.max(...rawFlat.map((p) => p[1])) - Math.min(...rawFlat.map((p) => p[1])) : 1;
  const kU = Math.min(420 / (bw0 || 1), 300 / (bh0 || 1));
  const atP = (p: V3): V => mul(flat(p), kU);
  let size3 = 1;
  if (allCorners.length) size3 = Math.max(...[0, 1, 2].map((i) => Math.max(...allCorners.map((p) => p[i])) - Math.min(...allCorners.map((p) => p[i])))) || 1;
  const step3 = size3 / 150;
  const insideOther = (p: V3, ownerId: string): boolean => {
    for (const pl of placed.values()) {
      if (pl.piece.id === ownerId || pl.piece.cut) continue;
      const q = add3(applyRotC([pl.rot[0], pl.rot[3], pl.rot[6], pl.rot[1], pl.rot[4], pl.rot[7], pl.rot[2], pl.rot[5], pl.rot[8]], sub3(p, pl.center)), mul3(pl.ext, 0.5));
      const eps = size3 * 1e-4;
      if (q[0] > eps && q[1] > eps && q[2] > eps && q[0] < pl.ext[0] - eps && q[1] < pl.ext[1] - eps && q[2] < pl.ext[2] - eps) return true;
    }
    return false;
  };
  const feats: C3Feature[] = [];
  for (const pl of placed.values()) feats.push(...c3Features(pl, Vv));
  // unit-cube grid lines for box pieces
  if (f.cubes && f.pieces.length && f.pieces.every((p) => p.kind === "box" && ["length", "width", "height"].every((k) => Number.isInteger(p.size[k] ?? 0)))) {
    for (const pl of placed.values()) {
      const [ex, ey, ez] = pl.ext;
      const facesG: { axis: number; level: number; n: V3 }[] = [
        { axis: 1, level: 0, n: [0, -1, 0] }, { axis: 1, level: ey, n: [0, 1, 0] }, { axis: 2, level: 0, n: [0, 0, -1] },
        { axis: 2, level: ez, n: [0, 0, 1] }, { axis: 0, level: 0, n: [-1, 0, 0] }, { axis: 0, level: ex, n: [1, 0, 0] },
      ];
      for (const fg of facesG) {
        const [u, vv] = c3FaceAxes(fg.axis);
        const extU = pl.ext[u], extV = pl.ext[vv];
        const mk = (aOwn: V3, bOwn: V3) => feats.push({ piece: pl.piece.id, index: -1, kind: "grid", pts: [c3ToSpace(pl, aOwn), c3ToSpace(pl, bOwn)], closed: false, normals: [[c3DirSpace(pl, fg.n)], [c3DirSpace(pl, fg.n)]] });
        for (let i = 1; i < Math.round(extU); i++) { const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; a[fg.axis] = fg.level; a[u] = i; a[vv] = 0; b[fg.axis] = fg.level; b[u] = i; b[vv] = extV; mk(a, b); }
        for (let i = 1; i < Math.round(extV); i++) { const a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; a[fg.axis] = fg.level; a[vv] = i; a[u] = 0; b[fg.axis] = fg.level; b[vv] = i; b[u] = extU; mk(a, b); }
      }
    }
  }
  const runs: C3Run[] = [];
  const labelables: C3Labelable[] = [];
  for (const feat of feats) {
    const pl = placed.get(feat.piece)!;
    const cut = pl.piece.cut;
    const ptsSeq = feat.closed ? [...feat.pts, feat.pts[0]] : feat.pts;
    const normSeq = feat.closed ? [...feat.normals, feat.normals[0]] : feat.normals;
    // classify whole edge for labelables from its midpoint
    let curRun: C3Run | null = null;
    let prevPt: V3 | null = null;
    let prevLook: string | null = null;
    const pushPt = (p3: V3, look: "line" | "hidden" | "grid") => {
      const pP = atP(p3);
      if (curRun && prevLook === look) curRun.pts.push(pP);
      else { curRun = { look, pts: [pP], key: `h:${feat.piece}:${feat.kind}:${feat.index}` }; prevLook = look; if (look !== "hidden" || (f.hidden && f.unseen.get(curRun.key) !== true)) runs.push(curRun); }
    };
    const segTotal = ptsSeq.length - 1;
    let visCount = 0, totCount = 0;
    for (let si = 0; si < segTotal; si++) {
      const a3 = ptsSeq[si], b3 = ptsSeq[si + 1];
      const ns = normSeq[si] ?? normSeq[0] ?? [];
      const Lseg = len3(sub3(b3, a3));
      const nSub = clamp(Math.ceil(Lseg / Math.max(step3, 1e-9)), 1, 20);
      for (let j = 0; j < nSub; j++) {
        const m3 = add3(a3, mul3(sub3(b3, a3), (j + 0.5) / nSub));
        const buried = !cut && insideOther(m3, feat.piece);
        const visible = !buried && ns.some((n) => dot3(n, Vv) * (cut ? -1 : 1) > 1e-9);
        if (j === 0 && si === Math.floor(segTotal / 2)) { /* midpoint approx tracked below */ }
        totCount++; if (visible) visCount++;
        const look: "line" | "hidden" | "grid" = feat.kind === "grid" ? (visible ? "grid" : "hidden") : visible ? "line" : "hidden";
        if (buried) { curRun = null; prevLook = null; prevPt = null; continue; }
        if (feat.kind === "grid" && !visible) { curRun = null; prevLook = null; continue; }
        const pa = add3(a3, mul3(sub3(b3, a3), j / nSub));
        const pb = add3(a3, mul3(sub3(b3, a3), (j + 1) / nSub));
        if (!curRun || prevLook !== look || !prevPt) { curRun = { look, pts: [atP(pa), atP(pb)], key: `h:${feat.piece}:${feat.kind}:${feat.index}` }; prevLook = look; if (look !== "hidden" || (f.hidden && f.unseen.get(curRun.key) !== true)) runs.push(curRun); }
        else curRun.pts.push(atP(pb));
        prevPt = pb;
      }
    }
    void pushPt;
    if (feat.kind === "edge" && feat.pts.length === 2) {
      const mid3 = mul3(add3(feat.pts[0], feat.pts[1]), 0.5);
      const nsMid = feat.normals[0] ?? [];
      const visMid = !insideOther(mid3, feat.piece) && nsMid.some((n) => dot3(n, Vv) * (cut ? -1 : 1) > 1e-9);
      const aP = atP(feat.pts[0]), bP = atP(feat.pts[1]);
      const d3 = unit(sub(bP, aP));
      const squareEdge = [Math.abs(d3[0]), Math.abs(d3[1])].some((v) => Math.abs(v - 1) < 1e-6) || Math.abs(Math.abs(d3[0]) - 1) < 1e-6;
      labelables.push({ key: `e:${feat.piece}#${feat.index}`, a: aP, b: bP, measure: len3(sub3(feat.pts[1], feat.pts[0])), hidden: !visMid, name: "Edge", outer: !visMid ? false : true, length: true, square: squareEdge });
    }
  }
  // extras: height / radius / diameter / slant lines per piece
  type ExtraC = { a: V; b: V; dashed: boolean };
  const extras: ExtraC[] = [];
  const squaresC: V[][] = [];
  const LINES_FOR: Record<string, string[]> = { box: [], prism: ["height"], cylinder: ["height", "radius", "diameter"], halfCylinder: ["radius", "diameter"], cone: ["height", "radius", "diameter", "slant"], pyramid: ["height", "slant"], sphere: ["radius", "diameter"], hemisphere: ["radius", "diameter"] };
  const acrossRing = (ringSpace: V3[]): [V3, V3] => {
    let best: [V3, V3] = [ringSpace[0], ringSpace[ringSpace.length >> 1]];
    let bestD = -1;
    const half = ringSpace.length >> 1;
    for (let i = 0; i < half; i++) {
      const d = len(sub(flat(ringSpace[i]), flat(ringSpace[i + half])));
      if (d > bestD) { bestD = d; best = [ringSpace[i], ringSpace[i + half]]; }
    }
    return flat(best[0])[0] <= flat(best[1])[0] ? best : [best[1], best[0]];
  };
  for (const pl of placed.values()) {
    const [ex, ey, ez] = pl.ext;
    const own = (p: V3) => c3ToSpace(pl, p);
    for (const kindL of LINES_FOR[pl.piece.kind] ?? []) {
      if (!pl.piece.linesOn.has(kindL)) continue;
      let line: { a: V3; b: V3; draw: boolean; dashed: boolean; square?: V3[] } | null = null;
      const r = ex / 2;
      if (pl.piece.kind === "prism" && kindL === "height") {
        const triX = pl.piece.triangle === "right" ? 0 : ex / 2;
        const zOwn = dot3(c3DirSpace(pl, [0, 0, 1]), Vv) > 0 ? ez : 0;
        const sqE = Math.max(ex, ey, ez) * 0.07;
        line = { a: own([triX, 0, zOwn]), b: own([triX, ey, zOwn]), draw: pl.piece.triangle !== "right", dashed: false, square: pl.piece.triangle === "right" ? undefined : [own([triX + sqE, 0, zOwn]), own([triX + sqE, ey * Math.min(1, sqE / Math.max(ey, 1e-9)), zOwn]), own([triX, sqE, zOwn])] };
      } else if (pl.piece.kind === "halfCylinder" && (kindL === "radius" || kindL === "diameter")) {
        const zOwn = dot3(c3DirSpace(pl, [0, 0, 1]), Vv) > 0 ? ez : 0;
        if (kindL === "radius") line = { a: own([r, 0, zOwn]), b: own([r + r * Math.SQRT1_2, r * Math.SQRT1_2, zOwn]), draw: true, dashed: false };
        else line = { a: own([0, 0, zOwn]), b: own([ex, 0, zOwn]), draw: false, dashed: false };
      } else if (["cylinder", "cone", "hemisphere", "sphere"].includes(pl.piece.kind)) {
        const ringPts = (yOwn: number): V3[] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI; return own([r + r * Math.cos(a), yOwn, r + r * Math.sin(a)]); });
        if (kindL === "radius" || kindL === "diameter") {
          let ringS = ringPts(pl.piece.kind === "sphere" ? r : 0);
          if (pl.piece.kind === "cylinder") {
            const axisUp = c3DirSpace(pl, [0, 1, 0]);
            ringS = dot3(axisUp, Vv) > 0 ? ringPts(ey) : ringPts(0);
          }
          const cen = avg3v(ringS);
          const [pa, pb] = acrossRing(ringS);
          line = kindL === "radius" ? { a: cen, b: pb, draw: true, dashed: false } : { a: pa, b: pb, draw: true, dashed: false };
        } else if (kindL === "height" && pl.piece.kind === "cylinder") {
          const bot = ringPts(0);
          const rightP = bot.reduce((best, p) => (flat(p)[0] > flat(best)[0] ? p : best), bot[0]);
          const upVec = sub3(own([r, ey, r]), own([r, 0, r]));
          line = { a: rightP, b: add3(rightP, upVec), draw: false, dashed: false };
        } else if (pl.piece.kind === "cone" && kindL === "height") {
          const cen = own([r, 0, r]), ap = own([r, ey, r]);
          const rimR = ringPts(0).reduce((best, p) => (flat(p)[0] > flat(best)[0] ? p : best), ringPts(0)[0]);
          const sqE = Math.max(ex, ey, ez) * 0.07;
          const u1 = unit3(sub3(rimR, cen)), u2 = unit3(sub3(ap, cen));
          line = { a: cen, b: ap, draw: true, dashed: true, square: [add3(cen, mul3(u1, sqE)), add3(add3(cen, mul3(u1, sqE)), mul3(u2, sqE)), add3(cen, mul3(u2, sqE))] };
        } else if (pl.piece.kind === "cone" && kindL === "slant") {
          const bot = ringPts(0);
          const rightP = bot.reduce((best, p) => (flat(p)[0] > flat(best)[0] ? p : best), bot[0]);
          line = { a: rightP, b: own([r, ey, r]), draw: false, dashed: false };
        }
      } else if (pl.piece.kind === "pyramid") {
        const cen = own([ex / 2, 0, ez / 2]), ap = own([ex / 2, ey, ez / 2]);
        if (kindL === "height") {
          const mids: V3[] = [own([ex / 2, 0, 0]), own([ex, 0, ez / 2]), own([ex / 2, 0, ez]), own([0, 0, ez / 2])];
          const front = mids.reduce((best, p) => (dot3(sub3(p, cen), Vv) > dot3(sub3(best, cen), Vv) ? p : best), mids[0]);
          const sqE = Math.max(ex, ey, ez) * 0.07;
          const u1 = unit3(sub3(front, cen)), u2 = unit3(sub3(ap, cen));
          line = { a: cen, b: ap, draw: true, dashed: true, square: [add3(cen, mul3(u1, sqE)), add3(add3(cen, mul3(u1, sqE)), mul3(u2, sqE)), add3(cen, mul3(u2, sqE))] };
        } else if (kindL === "slant") {
          const mids: V3[] = [own([ex / 2, 0, 0]), own([ex, 0, ez / 2]), own([ex / 2, 0, ez]), own([0, 0, ez / 2])];
          const front = mids.reduce((best, p) => (dot3(sub3(p, cen), Vv) > dot3(sub3(best, cen), Vv) ? p : best), mids[0]);
          line = { a: front, b: ap, draw: true, dashed: false };
        }
      }
      if (!line) continue;
      const aP = atP(line.a), bP = atP(line.b);
      if (line.draw) extras.push({ a: aP, b: bP, dashed: line.dashed });
      if (line.square) squaresC.push(line.square.map(atP));
      const namesL: Record<string, string> = { height: "Height", radius: "Radius", diameter: "Diameter", slant: "Slant height" };
      labelables.push({ key: `${pl.piece.id}:${kindL}`, a: aP, b: bP, measure: len3(sub3(line.b, line.a)), hidden: line.dashed, name: namesL[kindL] ?? kindL, outer: false, length: kindL !== "radius" });
    }
  }
  // overall measures
  if (placed.size) {
    const added = [...placed.values()].filter((p) => !p.piece.cut);
    if (added.length) {
      const lo: V3 = [0, 1, 2].map((i) => Math.min(...added.map((p) => p.min[i]))) as V3;
      const hi: V3 = [0, 1, 2].map((i) => Math.max(...added.map((p) => p.max[i]))) as V3;
      const corner = (x: number, y: number, z: number): V3 => [x ? hi[0] : lo[0], y ? hi[1] : lo[1], z ? hi[2] : lo[2]];
      const opts: [string, number, string][] = [["height", 1, "Overall height"], ["width", 0, "Overall width"], ["depth", 2, "Overall depth"]];
      for (const [nm, axis, title] of opts) {
        if (!f.overall.has(nm)) continue;
        const options: [V3, V3][] = [];
        for (const u of [0, 1]) for (const w2 of [0, 1]) {
          const pick = (end: number): V3 => { const ix = [0, 0, 0]; ix[axis] = end; const others = [0, 1, 2].filter((i) => i !== axis); ix[others[0]] = u; ix[others[1]] = w2; return corner(ix[0], ix[1], ix[2]); };
          options.push([pick(0), pick(1)]);
        }
        const score = ([a3, b3]: [V3, V3]) => { const m = mul(add(atP(a3), atP(b3)), 0.5); return axis === 1 ? m[0] : m[1] + (axis === 2 ? m[0] * 0.01 : 0); };
        const [a3, b3] = options.reduce((best, o) => (score(o) > score(best) ? o : best), options[0]);
        labelables.push({ key: `all:${nm}`, a: atP(a3), b: atP(b3), measure: hi[axis] - lo[axis], hidden: false, name: title, outer: true, length: true, dimension: true });
      }
    }
  }
  return { placed, runs, extras, squares: squaresC, labelables, atP, flat, kU, size3 };
}
const c3MeasureText = (x: number) => String(Number(clamp(finite(x, 0), -1e9, 1e9).toFixed(2)));
function c3MeasureEdges(f: C3Clean): Record<string, unknown> {
  const d = c3Draw({ ...f, labels: new Map() });
  const out: Record<string, unknown> = {};
  const seen = new Set<string>();
  const mid = (e: C3Labelable) => mul(add(e.a, e.b), 0.5);
  const edges = d.labelables.filter((e) => e.key.startsWith("e:") && !e.hidden && e.square)
    .sort((a, b) => Number(b.outer) - Number(a.outer) || Math.round(mid(b)[1] - mid(a)[1]) || mid(b)[0] - mid(a)[0]);
  for (const e of edges) {
    const dir = unit(sub(e.b, e.a));
    const sig = `${Math.abs(dir[0]).toFixed(2)},${Math.abs(dir[1]).toFixed(2)}:${c3MeasureText(e.measure)}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out[e.key] = { mode: "measure", text: "" };
  }
  return out;
}
function composite3DDefaults(): Record<string, unknown> {
  const pieces = [
    { id: "p1", kind: "box", cut: false, size: { length: 8, width: 4, height: 3 }, triangle: "isosceles", turn: 0, through: false, on: null, lines: {} },
    { id: "p2", kind: "box", cut: false, size: { length: 3, width: 4, height: 4 }, triangle: "isosceles", turn: 0, through: false, on: { parent: "p1", face: { axis: 1, sign: 1 }, align: ["start", "middle"], offset: [0, 0] }, lines: {} },
  ];
  const fig: S = { pieces, labels: {}, moved: {}, unit: "cm", hidden: true, seams: false, cubes: false, view: { style: "front", yaw: 35, pitch: 28, corner: 35, orient: 0, side: "right", from: "above", angle: "auto" }, labelStyle: "beside", overall: {}, unseen: {} };
  const clean = cleanC3Figure(fig);
  return { ...fig, labels: c3MeasureEdges(clean) };
}
const composite3DRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 480, 40, 2000), h = numOf(H, 340, 40, 2000);
  const clean = cleanC3Figure(s ?? {});
  const d = c3Draw(clean);
  const FS = 20 * labelScaleOf(clean.labelSize);
  const unitText = clean.unit.trim() ? ` ${clean.unit.trim()}` : "";
  const centre: V = d.runs.length ? [ (Math.min(...d.runs.flatMap((r) => r.pts).map((p) => p[0])) + Math.max(...d.runs.flatMap((r) => r.pts).map((p) => p[0]))) / 2, (Math.min(...d.runs.flatMap((r) => r.pts).map((p) => p[1])) + Math.max(...d.runs.flatMap((r) => r.pts).map((p) => p[1]))) / 2 ] : [0, 0];
  type Lab3 = { text: string; x: V; size: number };
  const labs: Lab3[] = [];
  const dimSegs: [V, V][] = [];
  const dimArrows: V[][] = [];
  for (const part of d.labelables) {
    const lab = clean.labels.get(part.key);
    if (!lab || lab.mode === "none") continue;
    const txt = lab.mode === "text" ? lab.text.slice(0, 400) : c3MeasureText(part.measure) + unitText;
    if (!txt) continue;
    const t = unit(sub(part.b, part.a));
    let m = mul(add(part.a, part.b), 0.5);
    let nn = perp(t);
    if (dot(nn, sub(m, centre)) < 0) nn = mul(nn, -1);
    const off = clean.moved.get(part.key) ?? [0, 0] as V;
    const reachA = (tt: string, nd: V) => (textW(tt, FS) / 2) * Math.abs(nd[0]) + (FS * 0.6) * Math.abs(nd[1]);
    const style = part.dimension ? "dimension" : (lab.style ?? clean.labelStyle);
    const Llen = len(sub(part.b, part.a));
    if (style === "dimension" && part.length && Llen > 1) {
      const offAmt = 16 + off[1];
      const a2 = add(part.a, mul(nn, offAmt)), b2 = add(part.b, mul(nn, offAmt));
      const cpos = add(add(m, mul(nn, offAmt)), mul(t, off[0]));
      const gap = reachA(txt, t) + 4;
      const alongPos = dot(sub(cpos, a2), t);
      if (alongPos - gap > 0) dimSegs.push([a2, add(a2, mul(t, alongPos - gap))]);
      if (Llen - alongPos - gap > 0) dimSegs.push([add(a2, mul(t, alongPos + gap)), b2]);
      for (const [q, inward] of [[a2, t], [b2, mul(t, -1)]] as const) {
        dimSegs.push([sub(q, mul(nn, 6)), add(q, mul(nn, 6))]);
        dimArrows.push([q, add(add(q, mul(inward, 9)), mul(nn, 3.5)), add(add(q, mul(inward, 9)), mul(nn, -3.5))]);
      }
      labs.push({ text: txt, x: cpos, size: FS });
      continue;
    }
    const pos0 = add(m, mul(nn, 6 + reachA(txt, nn)));
    const pos = add(pos0, add(mul(t, off[0]), mul(nn, off[1])));
    labs.push({ text: txt, x: pos, size: FS });
    void m;
  }
  const framePts: V[] = [...d.runs.flatMap((r) => r.pts), ...d.extras.flatMap((e) => [e.a, e.b]), ...dimSegs.flatMap((e) => [e[0], e[1]])];
  for (const l of labs) framePts.push([l.x[0] - textW(l.text, FS) / 2, l.x[1] - FS], [l.x[0] + textW(l.text, FS) / 2, l.x[1] + FS]);
  if (!framePts.length) framePts.push([0, 0], [100, 80]);
  const { at, k: fitK } = fitInto(boxPts(framePts, 12), w, h, 8);
  let out = "";
  for (const r of d.runs) {
    if (r.look === "hidden") out += polylineStr(r.pts.map(at), pal, { width: clamp(1.4 * fitK, 0.5, 2.2), dash: "6 5", opacity: 0.85 });
    else if (r.look === "grid") out += polylineStr(r.pts.map(at), pal, { paint: pal.muted, width: clamp(1.1 * fitK, 0.5, 1.8), opacity: 0.7 });
  }
  for (const e of d.extras) out += lineStr(at(e.a), at(e.b), pal, { width: clamp(1.4 * fitK, 0.5, 2.2), dash: e.dashed ? "6 5" : undefined });
  for (const sq of d.squares) out += polylineStr(sq.map(at), pal, { width: clamp(1.2 * fitK, 0.5, 2) });
  for (const seg of dimSegs) out += lineStr(at(seg[0]), at(seg[1]), pal, { width: clamp(1.2 * fitK, 0.5, 2) });
  for (const r of d.runs) if (r.look === "line") out += polylineStr(r.pts.map(at), pal, { width: clamp(2.1 * fitK, 0.8, 3.4) });
  for (const tri of dimArrows) out += `<polygon points="${tri.map((p) => { const q = at(p); return `${fmt(q[0])},${fmt(q[1])}`; }).join(" ")}" ${fillChunk(pal.ink)} stroke="none" />`;
  for (const l of labs) { const p = at(l.x); out += textEl(l.text, p[0], p[1] + clamp(FS * fitK, 8, 26) * 0.35, pal, { size: clamp(FS * fitK, 8, 26) }); }
  if (!out.trim()) out = polylineStr([[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], pal, { paint: pal.muted, width: 1.4, dash: "6 5", closed: true });
  return out;
};
// ---- Transformations editor (upstream editors/transformations): grid + preimage + composed steps ----
const GRID_DEF_T: Record<string, unknown> = {
  xFrom: "-10", xTo: "10", xStep: "1", yFrom: "-10", yTo: "10", yStep: "1", xEvery: 1, yEvery: 1,
  title: "", titleMode: "none", xTitle: "", xTitleMode: "none", yTitle: "", yTitleMode: "none",
  xLabel: "x", xLabelMode: "text", yLabel: "y", yLabelMode: "text",
  xStartCap: "triangle", xEndCap: "triangle", yStartCap: "triangle", yEndCap: "triangle", minor: 0, gridlines: "standard", labelSize: "medium",
};
const signedParse = (v: unknown, fb: number): number => {
  const parsed = typeof v === "number" ? (Number.isFinite(v) ? v : null) : parseMeasureRaw(String(v ?? ""));
  return parsed !== null && Math.abs(parsed) <= 1e6 ? parsed : fb;
};
const axisFmt = (v: number) => String(Number(clamp(finite(v, 0), -1e9, 1e9).toFixed(6)));
type PtT = { x: number; y: number };
const cleanPtT = (v: unknown): PtT => {
  const r = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return { x: numOf(r.x, 0, -2000, 2000), y: numOf(r.y, 0, -2000, 2000) };
};
type LookT = { color: string; line: string; width: string };
const COLOR_LIST = ["black", "blue", "red", "green", "purple", "orange", "pink", "brown", "yellow", "gray"];
const paintForColor = (pal: StemFigurePalette, color: string): string => {
  if (color === "black") return pal.ink;
  const idx = COLOR_LIST.indexOf(color);
  return seriesPaint(pal, idx > 0 ? idx - 1 : 0);
};
const THICK_T: Record<string, number> = { thin: 0.6, medium: 1, thick: 1.6 };
function cleanLookT(v: unknown, fb: LookT): LookT {
  const r = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return {
    color: oneOf(r.color, COLOR_LIST, fb.color),
    line: oneOf(r.line, ["solid", "dashed", "dotted"], fb.line),
    width: oneOf(r.width, ["thin", "medium", "thick"], fb.width),
  };
}
const IMAGE_LOOKS_T: LookT[] = [
  { color: "blue", line: "dashed", width: "medium" }, { color: "red", line: "dotted", width: "medium" },
  { color: "green", line: "dashed", width: "medium" }, { color: "purple", line: "dotted", width: "medium" },
  { color: "orange", line: "dashed", width: "medium" },
];
type StepT =
  | { kind: "translation"; dx: number; dy: number }
  | { kind: "reflection"; line: { kind: string; c: number; slope: number; b: number } }
  | { kind: "rotation"; degrees: number; direction: string; center: PtT }
  | { kind: "dilation"; factor: number; center: PtT };
function applyStepT(step: StepT, p: PtT): PtT {
  const cleanN = (v: number) => { const n = Number(clamp(finite(v, 0), -1e9, 1e9).toFixed(9)); return Object.is(n, -0) ? 0 : n; };
  switch (step.kind) {
    case "translation": return { x: cleanN(p.x + step.dx), y: cleanN(p.y + step.dy) };
    case "reflection": {
      const ln = step.line;
      if (ln.kind === "vertical") return { x: cleanN(2 * ln.c - p.x), y: cleanN(p.y) };
      if (ln.kind === "horizontal") return { x: cleanN(p.x), y: cleanN(2 * ln.c - p.y) };
      return ln.slope === 1 ? { x: cleanN(p.y - ln.b), y: cleanN(p.x + ln.b) } : { x: cleanN(ln.b - p.y), y: cleanN(ln.b - p.x) };
    }
    case "rotation": {
      const quarters = (((step.direction === "ccw" ? step.degrees : 360 - step.degrees) / 90) % 4 + 4) % 4;
      let dx = p.x - step.center.x, dy = p.y - step.center.y;
      for (let k = 0; k < quarters; k++) { const t = dx; dx = -dy; dy = t; }
      return { x: cleanN(step.center.x + dx), y: cleanN(step.center.y + dy) };
    }
    case "dilation": return { x: cleanN(step.center.x + step.factor * (p.x - step.center.x)), y: cleanN(step.center.y + step.factor * (p.y - step.center.y)) };
  }
}
const primedName = (label: string, n: number): string => {
  if (!label) return "";
  const m = /^(.*?)((?:′|″|‴|')*)$/.exec(label)!;
  const had = [...m[2]].reduce((sum, ch) => sum + (ch === "″" ? 2 : ch === "‴" ? 3 : 1), 0);
  const total = had + n;
  const PRIMES = ["", "′", "″", "‴"];
  return m[1] + (PRIMES[total] ?? "′".repeat(Math.min(total, 12)));
};
function transformationsDefaults(): Record<string, unknown> {
  return {
    grid: { ...GRID_DEF_T },
    vertices: [{ x: -7, y: 2 }, { x: -2, y: 3 }, { x: -6, y: 7 }],
    names: ["A", "B", "C"], closed: true,
    look: { color: "black", line: "solid", width: "medium" }, ink: "color",
    steps: [{ id: "s1", step: { kind: "reflection", line: { kind: "vertical", c: 0 } }, look: { ...IMAGE_LOOKS_T[0] }, shown: true }],
    show: { preimage: true, images: true, between: true, lines: true, centers: true, arrows: true, labels: true, coords: false },
    moved: {},
  };
}
const transformationsRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 520, 80, 2000), h = numOf(H, 520, 80, 2000);
  const src: S = s ?? {};
  const gRec = src.grid && typeof src.grid === "object" ? (src.grid as Record<string, unknown>) : {};
  const axisOf = (pre: string) => {
    const fb = GRID_DEF_T[`${pre}From`], fbTo = GRID_DEF_T[`${pre}To`];
    let from = signedParse(gRec[`${pre}From`], Number(fb)), to = signedParse(gRec[`${pre}To`], Number(fbTo)), step = signedParse(gRec[`${pre}Step`], 1);
    if (!(to > from)) { from = Number(fb); to = Number(fbTo); }
    if (!(step > 0)) step = 1;
    let blocks = Math.ceil((to - from) / step - 1e-9);
    if (blocks > 50) { step *= Math.ceil(blocks / 50); blocks = Math.ceil((to - from) / step - 1e-9); }
    if (blocks < 1) blocks = 1;
    return { from, to: from + blocks * step, step, blocks };
  };
  const ax = axisOf("x"), ay = axisOf("y");
  const everyX = intOf(gRec.xEvery, 1, 1, 10), everyY = intOf(gRec.yEvery, 1, 1, 10);
  const minor = intOf(gRec.minor, 0, 0, 4);
  const gridlines = oneOf(gRec.gridlines, ["none", "light", "standard", "bold"], "standard");
  const gridFs = clamp(Math.min(w, h) / 30, 10, 18) * labelScaleOf(gRec.labelSize);
  // vertices (upstream tidy: finite numeric points only, at most 10)
  const vertsRaw = Array.isArray(src.vertices) ? src.vertices.slice(0, 10) : [];
  const vertices: PtT[] = [];
  for (const v of vertsRaw) {
    if (!v || typeof v !== "object") continue;
    const r = v as Record<string, unknown>;
    if (typeof r.x !== "number" || typeof r.y !== "number" || !Number.isFinite(r.x) || !Number.isFinite(r.y)) continue;
    vertices.push({ x: clamp(r.x, -2000, 2000), y: clamp(r.y, -2000, 2000) });
  }
  const namesArr = Array.isArray(src.names) ? src.names : [];
  const names = vertices.map((_, i) => {
    const nv = namesArr[i];
    return typeof nv === "string" ? nv.slice(0, 400) : String.fromCharCode(65 + (i % 26));
  });
  const closed = vertices.length >= 3 && src.closed === true;
  const preLook = cleanLookT(src.look, { color: "black", line: "solid", width: "medium" });
  const inkMode = src.ink === "bw" ? "bw" : "color";
  type EntryT = { id: string; step: StepT; look: LookT; shown: boolean };
  const entries: EntryT[] = [];
  for (const q of list(src.steps, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    const st = r.step && typeof r.step === "object" ? (r.step as Record<string, unknown>) : {};
    let step: StepT | null = null;
    if (st.kind === "translation") step = { kind: "translation", dx: numOf(st.dx, 0, -2000, 2000), dy: numOf(st.dy, 0, -2000, 2000) };
    else if (st.kind === "reflection") {
      const ln = st.line && typeof st.line === "object" ? (st.line as Record<string, unknown>) : {};
      const line = ln.kind === "horizontal" ? { kind: "horizontal", c: numOf(ln.c, 0, -2000, 2000), slope: 1, b: 0 }
        : ln.kind === "diagonal" ? { kind: "diagonal", c: 0, slope: ln.slope === -1 ? -1 : 1, b: numOf(ln.b, 0, -2000, 2000) }
        : { kind: "vertical", c: numOf(ln.c, 0, -2000, 2000), slope: 1, b: 0 };
      step = { kind: "reflection", line };
    } else if (st.kind === "rotation") {
      const degs = [90, 180, 270].includes(numOf(st.degrees, 90, 0, 720)) ? numOf(st.degrees, 90, 0, 720) : 90;
      step = { kind: "rotation", degrees: degs, direction: st.direction === "cw" ? "cw" : "ccw", center: cleanPtT(st.center) };
    } else if (st.kind === "dilation") {
      const fac = typeof st.factor === "number" && Number.isFinite(st.factor) && st.factor > 0 ? clamp(st.factor, 0.01, 100) : 2;
      step = { kind: "dilation", factor: fac, center: cleanPtT(st.center) };
    }
    if (!step) continue;
    entries.push({ id: typeof r.id === "string" && r.id ? r.id.slice(0, 64) : `s${entries.length + 1}`, step, look: cleanLookT(r.look, IMAGE_LOOKS_T[entries.length % IMAGE_LOOKS_T.length]), shown: r.shown !== false });
  }
  const showDef = { preimage: true, images: true, between: true, lines: true, centers: true, arrows: true, labels: true, coords: false };
  const showRec = src.show && typeof src.show === "object" ? (src.show as Record<string, unknown>) : {};
  const show = Object.fromEntries(Object.keys(showDef).map((k) => [k, typeof showRec[k] === "boolean" ? showRec[k] : showDef[k as keyof typeof showDef]])) as typeof showDef;
  const movedMapT = new Map<string, PtT>();
  for (const [k, v] of recMap(src.moved)) {
    if (v && typeof v === "object") { const r = v as Record<string, unknown>; if (typeof r.dx === "number" && typeof r.dy === "number" && Number.isFinite(r.dx) && Number.isFinite(r.dy)) movedMapT.set(k, { x: clamp(r.dx, -2000, 2000), y: clamp(r.dy, -2000, 2000) }); }
  }
  // shapes: preimage + cumulative images
  type ShapeT = { key: string; pts: PtT[]; names: string[]; look: LookT; closed: boolean };
  const shapes: ShapeT[] = [{ key: "pre", pts: vertices, names, look: preLook, closed }];
  if (vertices.length) {
    let lastPts = vertices;
    let lastNames = names;
    for (const e of entries) {
      lastPts = lastPts.map((p) => applyStepT(e.step, p));
      lastNames = lastNames.map((n) => primedName(n, 1));
      shapes.push({ key: e.id, pts: lastPts, names: [...lastNames], look: e.look, closed });
    }
  }
  const drawnKeys = new Set<string>();
  const shownShapes = shapes.filter((shp, i) => {
    if (i === 0) { if (show.preimage) drawnKeys.add(shp.key); return show.preimage; }
    const entry = entries[i - 1];
    const ok = show.images && entry.shown && (show.between || i === shapes.length - 1);
    if (ok) drawnKeys.add(shp.key);
    return ok;
  });
  // plot box
  const L = clamp(w * 0.11, 30, 64), Rr = clamp(w * 0.07, 16, 44), T = clamp(h * 0.09, 20, 44), B = clamp(h * 0.15, 30, 64);
  const plotW = Math.max(40, w - L - Rr), plotH = Math.max(40, h - T - B);
  const px = (p: PtT): V => [L + ((p.x - ax.from) / (ax.to - ax.from || 1)) * plotW, T + plotH - ((p.y - ay.from) / (ay.to - ay.from || 1)) * plotH];
  const box = { x0: ax.from, x1: ax.to, y0: ay.from, y1: ay.to };
  const inBox = (p: PtT) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const clipSeg = (a: PtT, b: PtT): [PtT, PtT] | null => {
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dy = b.y - a.y;
    const ps = [-dx, dx, -dy, dy], qs = [a.x - box.x0, box.x1 - a.x, a.y - box.y0, box.y1 - a.y];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(ps[i]) < 1e-15) { if (qs[i] < 0) return null; }
      else { const rr = qs[i] / ps[i]; if (ps[i] < 0) { if (rr > t1) return null; if (rr > t0) t0 = rr; } else { if (rr < t0) return null; if (rr < t1) t1 = rr; } }
    }
    return [{ x: a.x + dx * t0, y: a.y + dy * t0 }, { x: a.x + dx * t1, y: a.y + dy * t1 }];
  };
  let out = "";
  // gridlines
  if (gridlines !== "none") {
    const op = gridlines === "light" ? 0.3 : gridlines === "bold" ? 0.65 : 0.45;
    const gw = gridlines === "bold" ? 1.1 : 0.8;
    const minorOp = op * 0.55;
    for (let k = 0; k <= ax.blocks; k++) {
      const X = L + (k / ax.blocks) * plotW;
      out += `<line x1="${fmt(X)}" y1="${fmt(T)}" x2="${fmt(X)}" y2="${fmt(T + plotH)}" ${strokeChunk(pal.muted, gw, undefined, pal.mode === "print" ? op : op)} />`;
      if (minor > 0) for (let m2 = 1; m2 <= minor; m2++) { const Xm = L + ((k + m2 / (minor + 1)) / ax.blocks) * plotW; if (Xm < L + plotW) out += `<line x1="${fmt(Xm)}" y1="${fmt(T)}" x2="${fmt(Xm)}" y2="${fmt(T + plotH)}" ${strokeChunk(pal.muted, 0.6, undefined, minorOp)} />`; }
    }
    for (let k = 0; k <= ay.blocks; k++) {
      const Y = T + plotH - (k / ay.blocks) * plotH;
      out += `<line x1="${fmt(L)}" y1="${fmt(Y)}" x2="${fmt(L + plotW)}" y2="${fmt(Y)}" ${strokeChunk(pal.muted, gw, undefined, op)} />`;
      if (minor > 0) for (let m2 = 1; m2 <= minor; m2++) { const Ym = T + plotH - ((k + m2 / (minor + 1)) / ay.blocks) * plotH; if (Ym > T) out += `<line x1="${fmt(L)}" y1="${fmt(Ym)}" x2="${fmt(L + plotW)}" y2="${fmt(Ym)}" ${strokeChunk(pal.muted, 0.6, undefined, minorOp)} />`; }
    }
  }
  // axes
  const xAxisInside = ay.from <= 0 && ay.to >= 0;
  const yAxisInside = ax.from <= 0 && ax.to >= 0;
  const axisX: V = [L, xAxisInside ? px({ x: 0, y: 0 })[1] : T + plotH];
  const axisY: V = [yAxisInside ? px({ x: 0, y: 0 })[0] : L, T];
  const capOf = (k: string) => oneOf(gRec[k], ["none", "triangle", "arrow", "bar", "circle", "square", "line"], "triangle");
  // x axis line + caps
  out += lineStr([L, axisX[1]], [L + plotW, axisX[1]], pal, { width: 1.8 });
  if (capOf("xEndCap") !== "none") out += arrowHead([L + plotW + 10, axisX[1]], [L + plotW, axisX[1]], pal, 11);
  if (capOf("xStartCap") !== "none") out += arrowHead([L - 10, axisX[1]], [L, axisX[1]], pal, 11);
  out += lineStr([axisY[0], T + plotH], [axisY[0], T], pal, { width: 1.8 });
  if (capOf("yEndCap") !== "none") out += arrowHead([axisY[0], T - 10], [axisY[0], T], pal, 11);
  if (capOf("yStartCap") !== "none") out += arrowHead([axisY[0], T + plotH + 10], [axisY[0], T + plotH], pal, 11);
  // tick numbers
  const tickFs = gridFs * 0.85;
  for (let k = 0; k * everyX <= ax.blocks && k <= 60; k++) {
    const val = ax.from + k * everyX * ax.step;
    const X = L + ((val - ax.from) / (ax.to - ax.from || 1)) * plotW;
    out += textEl(axisFmt(val), X, (xAxisInside ? axisX[1] + 16 : T + plotH + 16), pal, { size: tickFs });
  }
  for (let k = 0; k * everyY <= ay.blocks && k <= 60; k++) {
    const val = ay.from + k * everyY * ay.step;
    const Y = T + plotH - ((val - ay.from) / (ay.to - ay.from || 1)) * plotH;
    out += textEl(axisFmt(val), Math.max(axisY[0] - 7, 14), Y + tickFs * 0.35, pal, { size: tickFs, anchor: "end" });
  }
  // axis end labels + titles (text / blank line / none)
  const drawAxisWord = (modeKey: string, textKey: string, fbText: string, x: number, y: number, anchor: string) => {
    const mode = oneOf(gRec[modeKey], ["text", "blank", "none"], String(GRID_DEF_T[modeKey] ?? "none"));
    const txt = strOf(gRec[textKey], fbText);
    if (mode === "text" && txt) out += textEl(txt, x, y, pal, { size: gridFs, anchor });
    else if (mode === "blank") out += lineStr([x - 23, y - 3], [x + 23, y - 3], pal, { width: 1.4 });
  };
  drawAxisWord("xLabelMode", "xLabel", "x", Math.min(L + plotW + 14, w - 8), axisX[1] + gridFs * 0.35, "middle");
  drawAxisWord("yLabelMode", "yLabel", "y", axisY[0], Math.max(T - 12, gridFs), "middle");
  drawAxisWord("titleMode", "title", "", w / 2, Math.max(T - 10, gridFs), "middle");
  drawAxisWord("xTitleMode", "xTitle", "", w / 2, h - 8, "middle");
  drawAxisWord("yTitleMode", "yTitle", "", Math.max(axisY[0] - 26, 24), Math.max(T - 12, gridFs), "middle");
  // reflection lines, translation arrows (under shapes), centres
  if (vertices.length) {
    entries.forEach((entry, i) => {
      if (!entry.shown) return;
      const paint = paintForColor(pal, entry.look.color);
      const step = entry.step;
      if (step.kind === "reflection" && show.lines) {
        const ln = step.line;
        animateLine: {
          let a2: PtT, b2: PtT;
          if (ln.kind === "vertical") { a2 = { x: ln.c, y: box.y0 }; b2 = { x: ln.c, y: box.y1 }; }
          else if (ln.kind === "horizontal") { a2 = { x: box.x0, y: ln.c }; b2 = { x: box.x1, y: ln.c }; }
          else { a2 = { x: box.x0, y: ln.slope * box.x0 + ln.b }; b2 = { x: box.x1, y: ln.slope * box.x1 + ln.b }; }
          const clipped = clipSeg(a2, b2);
          if (!clipped) break animateLine;
          const A = px(clipped[0]), Bp = px(clipped[1]);
          const inset = (fromP: V, toP: V): V => { const d = unit(sub(toP, fromP)); return add(toP, mul(d, -10)); };
          const aIn = inset(Bp, A), bIn = inset(A, Bp);
          out += lineStr(aIn, bIn, pal, { paint, width: 2.4, dash: "10 6" });
          out += arrowHead(A, Bp, pal, 10, paint);
          out += arrowHead(Bp, A, pal, 10, paint);
        }
      } else if ((step.kind === "rotation" || step.kind === "dilation") && show.centers) {
        const cen = px(step.center);
        if (inBox(step.center)) {
          out += `<circle cx="${fmt(cen[0])}" cy="${fmt(cen[1])}" r="5" fill="none" ${strokeChunk(paint, 2.2)} />`;
          out += dotStr(cen, 1.8, pal, paint);
        }
      } else if (step.kind === "translation" && show.arrows && drawnKeys.has(entry.id)) {
        const fromP = shapes[i]?.pts[0], toP = shapes[i + 1]?.pts[0];
        if (fromP && toP && !(fromP.x === toP.x && fromP.y === toP.y) && inBox(fromP) && inBox(toP)) {
          const A = px(fromP), Bp = px(toP);
          const lenAB = len(sub(Bp, A));
          if (lenAB >= 18) {
            const d = unit(sub(Bp, A));
            const startP = add(A, mul(d, 7));
            const tipP = add(Bp, mul(d, -6));
            out += lineStr(startP, tipP, pal, { paint, width: 2 });
            out += arrowHead(tipP, startP, pal, 11, paint);
          }
        }
      }
    });
  }
  // shapes (clipped manually to the plot box; no clipPath)
  const dashFor = (look: LookT) => {
    const sz = (1 + (THICK_T[look.width] ?? 1)) / 2;
    return look.line === "dashed" ? `${fmt(9 * sz)} ${fmt(6 * sz)}` : look.line === "dotted" ? `0.01 ${fmt(6 * sz)}` : undefined;
  };
  for (const shp of shownShapes) {
    const paint = paintForColor(pal, shp.look.color);
    const kw = THICK_T[shp.look.width] ?? 1;
    const widthS = shp.look.line === "dotted" ? 3.2 * kw : 2.5 * kw;
    const segs: [PtT, PtT][] = [];
    for (let i = 0; i + 1 < shp.pts.length; i++) segs.push([shp.pts[i], shp.pts[i + 1]]);
    if (shp.closed && shp.pts.length >= 3) segs.push([shp.pts[shp.pts.length - 1], shp.pts[0]]);
    for (const [a2, b2] of segs) {
      const clipped = clipSeg(a2, b2);
      if (clipped) out += `<line x1="${fmt(px(clipped[0])[0])}" y1="${fmt(px(clipped[0])[1])}" x2="${fmt(px(clipped[1])[0])}" y2="${fmt(px(clipped[1])[1])}" ${strokeChunk(paint, widthS, dashFor(shp.look))} stroke-linecap="${attr(shp.look.line === "dotted" ? "round" : "butt")}" />`;
    }
    const dotR = 4.5 * ((1 + kw) / 2);
    for (const p of shp.pts) if (inBox(p)) out += dotStr(px(p), dotR, pal, paint);
  }
  // point labels
  if ((show.labels || show.coords) && vertices.length) {
    const fs = gridFs;
    const nameFs = fs * 1.2;
    for (const shp of shownShapes) {
      const paint = paintForColor(pal, shp.look.color);
      const ptsPx = shp.pts.map(px);
      if (!ptsPx.length) continue;
      const midC: PtT = shp.pts.reduce((m, p) => ({ x: m.x + p.x / shp.pts.length, y: m.y + p.y / shp.pts.length }), { x: 0, y: 0 });
      shp.pts.forEach((vPt, k) => {
        if (!inBox(vPt)) return;
        const nm = show.labels ? (shp.names[k] ?? "") : "";
        const coords = show.coords ? `(${axisFmt(vPt.x)}, ${axisFmt(vPt.y)})` : "";
        if (!nm && !coords) return;
        const atP = ptsPx[k];
        let outD: V = sub(atP, px(midC));
        if (len(outD) < 1) outD = [1, -1];
        const widthTxt = textW(nm, nameFs) + textW(coords, fs);
        const GAP = 12;
        const spots: { x: number; y: number; anchor: string; facing: number }[] = [];
        for (let kk = 0; kk < 8; kk++) {
          const a = (kk * Math.PI) / 4;
          const cx = Math.cos(a), cy = Math.sin(a);
          const anchor = cx > 0.3 ? "start" : cx < -0.3 ? "end" : "middle";
          spots.push({ x: atP[0] + cx * GAP, y: atP[1] + cy * (GAP + nameFs * 0.45) + nameFs * 0.35, anchor, facing: len(outD) ? (cx * outD[0] + cy * outD[1]) / len(outD) : 0 });
        }
        spots.sort((a2, b2) => b2.facing - a2.facing);
        const fits = (spot: (typeof spots)[number]) => {
          const x0 = spot.anchor === "start" ? spot.x : spot.anchor === "end" ? spot.x - widthTxt : spot.x - widthTxt / 2;
          return x0 >= L - 4 && x0 + widthTxt <= L + plotW + 4 && spot.y >= T - 4 && spot.y <= T + plotH + 14;
        };
        const spot = spots.find(fits) ?? spots[0];
        const mv = movedMapT.get(`${shp.key}:${k}`);
        const lx = clamp(spot.x + (mv?.x ?? 0), 4, w - 4), ly = clamp(spot.y + (mv ? -mv.y : 0), 10, h - 4);
        const fillAttr = paint.startsWith("var(") ? `style="fill:${attr(paint)}"` : `fill="${attr(paint)}"`;
        out += `<text x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="${attr(spot.anchor)}" ${fillAttr} font-size="${fmt(nameFs)}">${nm ? `<tspan font-family="Georgia, serif" font-style="italic" font-weight="bold">${esc(nm)}</tspan>` : ""}${coords ? `<tspan font-family="Arial, sans-serif" font-size="${fmt(fs)}">${esc(coords)}</tspan>` : ""}</text>`;
      });
    }
  }
  void inkMode;
  return out;
};
// ---- Network diagram editor (upstream editors/network-diagram): vertices + weighted/bowed edges, loops ----
type NV = { id: string; name: string; x: number; y: number };
type NE = { id: string; a: string; b: string; weight: string; direction: string; highlight: boolean; dashed: boolean };
function networkDefaults(): Record<string, unknown> {
  const towns: Record<string, [number, number]> = { A: [170, 300], B: [370, 130], C: [370, 470], D: [610, 130], E: [610, 470], F: [800, 300] };
  const vertices = Object.entries(towns).map(([name, [x, y]], i) => ({ id: `v${i + 1}`, name, x, y }));
  const idOf = (n: string) => vertices.find((v) => v.name === n)!.id;
  const edges = ["AB 7", "*AC 5", "*BC 4", "BD 8", "CD 9", "*CE 6", "*DE 3", "*DF 5", "EF 8"].map((text, i) => {
    const [pair, weight = ""] = text.split(" ");
    const flags = pair.replace(/[A-Z]/g, "");
    const [a, b] = pair.replace(/[^A-Z]/g, "").split("");
    return { id: `e${i + 1}`, a: idOf(a), b: idOf(b), weight, direction: "both", highlight: flags.includes("*"), dashed: flags.includes("~") };
  });
  return { vertices, edges };
}
const networkRender: Render = (s, W, H, pal) => {
  const w = numOf(W, 560, 40, 2000), h = numOf(H, 350, 40, 2000);
  const src: S = s ?? {};
  const vertices: NV[] = [];
  const vIds = new Set<string>();
  for (const q of list(src.vertices, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || vIds.has(r.id.slice(0, 64))) continue;
    if (typeof r.x !== "number" || typeof r.y !== "number" || !Number.isFinite(r.x) || !Number.isFinite(r.y)) continue;
    vIds.add(r.id.slice(0, 64));
    vertices.push({ id: r.id.slice(0, 64), name: strOf(r.name, "").slice(0, 12), x: Math.round(clamp(r.x, 24, 960 - 24)), y: Math.round(clamp(r.y, 24, 600 - 24)) });
  }
  const edges: NE[] = [];
  const eIds = new Set<string>();
  for (const q of list(src.edges, 512)) {
    if (!q || typeof q !== "object") continue;
    const r = q as Record<string, unknown>;
    if (typeof r.id !== "string" || !r.id || eIds.has(r.id.slice(0, 64))) continue;
    if (typeof r.a !== "string" || typeof r.b !== "string" || !vIds.has(r.a.slice(0, 64)) || !vIds.has(r.b.slice(0, 64))) continue;
    eIds.add(r.id.slice(0, 64));
    edges.push({ id: r.id.slice(0, 64), a: r.a.slice(0, 64), b: r.b.slice(0, 64), weight: strOf(r.weight, ""), direction: oneOf(r.direction, ["both", "forward", "back"], "both"), highlight: r.highlight === true, dashed: r.dashed === true });
  }
  const FS = 20 * labelScaleOf(src.labelSize);
  const atMap = new Map(vertices.map((v) => [v.id, [v.x, v.y] as V]));
  const bez = (pts: V[], t: number): V => {
    let ps = pts;
    while (ps.length > 1) ps = ps.slice(1).map((q, i) => add(mul(ps[i], 1 - t), mul(q, t)));
    return ps[0];
  };
  const sampleCurve = (ctrl: V[], n = 24): V[] => Array.from({ length: n + 1 }, (_, i) => bez(ctrl, i / n));
  const curves = new Map<string, V[]>();
  const curveCtrl = new Map<string, V[]>();
  const bows = new Map<string, V>();
  const leaving = new Map<string, V[]>(vertices.map((v) => [v.id, []]));
  const groups = new Map<string, { lo: string; hi: string; es: NE[] }>();
  for (const e of edges) {
    if (e.a === e.b) continue;
    const lo = e.a < e.b ? e.a : e.b, hi = e.a < e.b ? e.b : e.a;
    const key = `${lo}${hi}`;
    const g = groups.get(key) ?? { lo, hi, es: [] };
    g.es.push(e);
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    const p = atMap.get(g.lo)!, q = atMap.get(g.hi)!;
    const lengthE = len(sub(q, p));
    const nrm = lengthE > 0 ? perp(unit(sub(q, p))) : [0, -1] as V;
    const spread = Math.min(40, (0.7 * lengthE) / Math.max(1, g.es.length - 1));
    g.es.forEach((e, i) => {
      const bow = (i - (g.es.length - 1) / 2) * spread;
      const ctrlPt = add(mul(add(p, q), 0.5), mul(nrm, 2 * bow));
      const [a2, b2] = [atMap.get(e.a)!, atMap.get(e.b)!];
      const ctrl: V[] = Math.abs(bow) < 0.01 ? [a2, b2] : [a2, ctrlPt, b2];
      curveCtrl.set(e.id, ctrl);
      curves.set(e.id, sampleCurve(ctrl));
      bows.set(e.id, mul(nrm, Math.sign(bow)));
      leaving.get(e.a)!.push(unit(sub(ctrl[1], a2)));
      leaving.get(e.b)!.push(unit(sub(ctrl[ctrl.length - 2], b2)));
    });
  }
  const loopDirs = new Map<string, V>();
  const turn2 = (dv: V, a: number): V => [dv[0] * Math.cos(a) - dv[1] * Math.sin(a), dv[0] * Math.sin(a) + dv[1] * Math.cos(a)];
  for (const v of vertices) {
    const loops = edges.filter((e) => e.a === v.id && e.b === v.id);
    if (!loops.length) continue;
    const p = atMap.get(v.id)!;
    const angles = (leaving.get(v.id) ?? []).filter((dv) => len(dv) > 0).map((dv) => Math.atan2(dv[1], dv[0])).sort((x, y) => x - y);
    const gaps = angles.length ? angles.map((t, i) => ({ start: t, width: i + 1 < angles.length ? angles[i + 1] - t : angles[0] + 2 * Math.PI - t, loops: 0 })) : [{ start: -Math.PI / 2, width: 2 * Math.PI, loops: 0 }];
    const aroundAll = !angles.length;
    const slotOf = (g: (typeof gaps)[number], k: number, c: number) => g.start + (aroundAll ? (k * g.width) / c : ((k + 0.5) * g.width) / c);
    const offBoard = (t: number) => { const far = add(p, [Math.cos(t) * 64, Math.sin(t) * 64]); return far[0] < 0 || far[1] < 0 || far[0] > 960 || far[1] > 600; };
    for (let k = 0; k < loops.length; k++) {
      let best = gaps[0], bestScore = -Infinity;
      for (const g of gaps) {
        const c = g.loops + 1;
        const off = Array.from({ length: c }, (_, i) => slotOf(g, i, c)).some(offBoard);
        const score = g.width / c - (off ? 0.5 : 0);
        if (score > bestScore + 1e-9) { best = g; bestScore = score; }
      }
      best.loops++;
    }
    let nextI = 0;
    for (const g of gaps) {
      const open = Math.max((25 * Math.PI) / 180, Math.min((50 * Math.PI) / 180, g.width / Math.max(1, g.loops) / 2 - (10 * Math.PI) / 180));
      for (let i = 0; i < g.loops; i++) {
        const e = loops[nextI++];
        const tA = slotOf(g, i, g.loops);
        const dv = [Math.cos(tA), Math.sin(tA)] as V;
        loopDirs.set(e.id, dv);
        const lft = turn2(dv, -open), rgt = turn2(dv, open);
        const RCH = 80;
        const ctrl: V[] = e.direction === "back" ? [p, add(p, mul(rgt, RCH)), add(p, mul(lft, RCH)), p] : [p, add(p, mul(lft, RCH)), add(p, mul(rgt, RCH)), p];
        curveCtrl.set(e.id, ctrl);
        curves.set(e.id, sampleCurve(ctrl));
        leaving.get(v.id)!.push(lft, rgt, dv);
      }
    }
  }
  // label collision helpers (simplified upstream placement)
  type Rect = { x0: number; y0: number; x1: number; y1: number };
  const segHitsRect = (p: V, q: V, r: Rect): boolean => {
    const dv = sub(q, p);
    let t0 = 0, t1 = 1;
    const sides: [number, number][] = [[-dv[0], p[0] - r.x0], [dv[0], r.x1 - p[0]], [-dv[1], p[1] - r.y0], [dv[1], r.y1 - p[1]]];
    for (const [pk, qk] of sides) {
      if (pk === 0) { if (qk < 0) return false; }
      else { const t = qk / pk; if (pk < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 > t1) return false; }
    }
    return true;
  };
  const allSegs: { p: V; q: V; half: number }[] = [];
  for (const e of edges) {
    const pts = curves.get(e.id) ?? [];
    const hw = (e.highlight ? 5 : 2) / 2;
    for (let i = 1; i < pts.length; i++) allSegs.push({ p: pts[i - 1], q: pts[i], half: hw });
  }
  const placedRects: Rect[] = [];
  const rectAtC = (txt: string, cpos: V): Rect => { const hh = FS * 1.15; const ww = textW(txt, FS); return { x0: cpos[0] - ww / 2, y0: cpos[1] - hh / 2, x1: cpos[0] + ww / 2, y1: cpos[1] + hh / 2 }; };
  const growR = (r: Rect, by: number): Rect => ({ x0: r.x0 - by, y0: r.y0 - by, x1: r.x1 + by, y1: r.y1 + by });
  const loopPolys: V[][] = edges.filter((e) => e.a === e.b).map((e) => curves.get(e.id) ?? []);
  const insidePoly = (qq: V, poly: V[]) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > qq[1] !== b[1] > qq[1] && qq[0] < ((b[0] - a[0]) * (qq[1] - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd; } return odd; };
  const hitsCount = (r: Rect, segs: typeof allSegs, dots: V[]): number => {
    let cnt = 0;
    const midC: V = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
    for (const poly of loopPolys) if (insidePoly(midC, poly)) cnt++;
    for (const sg of segs) { if (segHitsRect(sg.p, sg.q, growR(r, sg.half + 1))) { cnt++; if (cnt > 3) return cnt; } }
    for (const dv of dots) { const dx = Math.max(r.x0 - dv[0], 0, dv[0] - r.x1), dy = Math.max(r.y0 - dv[1], 0, dv[1] - r.y1); if (Math.hypot(dx, dy) < 7) cnt++; }
    for (const pr of placedRects) if (r.x0 < pr.x1 && pr.x0 < r.x1 && r.y0 < pr.y1 && pr.y0 < r.y1) cnt++;
    return cnt;
  };
  type LabN = { text: string; x: V };
  const labsN: LabN[] = [];
  const gapFS = FS * 0.25;
  const DOT_R = 5;
  for (const v of vertices) {
    const txt = v.name.trim();
    if (!txt) continue;
    const p: V = [v.x, v.y];
    const outDirs = (leaving.get(v.id) ?? []).filter((dv) => len(dv) > 0);
    const near = 80 + 3 * FS + textW(txt, FS);
    const nearSegs = allSegs.filter((sg) => (Math.abs(sg.p[0] - p[0]) < near && Math.abs(sg.p[1] - p[1]) < near) || (Math.abs(sg.q[0] - p[0]) < near && Math.abs(sg.q[1] - p[1]) < near));
    const nearDots = vertices.filter((u) => u.id !== v.id && Math.abs(u.x - p[0]) < near && Math.abs(u.y - p[1]) < near).map((u) => [u.x, u.y] as V);
    let best: { c: V; cost: number } | null = null;
    const reachD = (dv: V) => (textW(txt, FS) / 2) * Math.abs(dv[0]) + (FS * 0.6) * Math.abs(dv[1]);
    for (const further of [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3]) {
      for (let kk = 0; kk < 16; kk++) {
        const tA = -Math.PI / 2 + (kk * Math.PI) / 8;
        const dv: V = [Math.cos(tA), Math.sin(tA)];
        const cpos = add(p, mul(dv, DOT_R + gapFS + reachD(dv) + further * FS));
        const clear = outDirs.length ? Math.min(...outDirs.map((e2) => Math.acos(clamp(dot(dv, e2), -1, 1)))) : Math.PI;
        const cost = hitsCount(rectAtC(txt, cpos), nearSegs, [p, ...nearDots]) * 1000 - clear * 20 + kk * 0.02 + further * 40;
        if (!best || cost < best.cost) best = { c: cpos, cost };
      }
      if (best && hitsCount(rectAtC(txt, best.c), nearSegs, [p, ...nearDots]) === 0) break;
    }
    if (best) { placedRects.push(rectAtC(txt, best.c)); labsN.push({ text: txt, x: best.c }); }
  }
  const middleN: V = vertices.length ? mul(vertices.reduce<V>((acc, v) => add(acc, [v.x, v.y]), [0, 0] as V), 1 / vertices.length) : [0, 0] as V;
  for (const e of edges) {
    const txt = e.weight.trim();
    if (!txt) continue;
    const best2 = { c: null as V | null, cost: Infinity };
    const reachD2 = (dv: V) => (textW(txt, FS) / 2) * Math.abs(dv[0]) + (FS * 0.6) * Math.abs(dv[1]);
    if (e.a === e.b) {
      const p = atMap.get(e.a)!;
      const pts = curves.get(e.id) ?? [];
      for (const [kIdx, off] of [0, -0.35, 0.35, -0.7, 0.7].entries()) {
        const dv = turn2(loopDirs.get(e.id) ?? [0, -1], off);
        const outDist = Math.max(0, ...pts.map((qq) => dot(sub(qq, p), dv))) + 2.5 + gapFS + reachD2(dv);
        const cpos = add(p, mul(dv, outDist));
        const cost = hitsCount(rectAtC(txt, cpos), allSegs, vertices.map((v) => [v.x, v.y] as V)) * 1000 + kIdx;
        if (cost < best2.cost) { best2.c = cpos; best2.cost = cost; }
      }
    } else {
      const ctrl = curveCtrl.get(e.id)!;
      const halfW = (e.highlight ? 5 : 2) / 2;
      const bow = bows.get(e.id) ?? [0, 0] as V;
      for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) {
        const ptC = bez(ctrl, t);
        const tan = unit(sub(bez(ctrl, Math.min(1, t + 1e-3)), bez(ctrl, Math.max(0, t - 1e-3))));
        const nrm = perp(tan);
        const offD = reachD2(nrm) + halfW + gapFS;
        for (const side of [1, -1]) {
          const cpos = add(ptC, mul(nrm, side * offD));
          const away = len(bow) > 0 ? bow : sub(ptC, middleN);
          const outward = dot(mul(nrm, side), away) >= 0;
          const cost = hitsCount(rectAtC(txt, cpos), allSegs, vertices.map((v) => [v.x, v.y] as V)) * 1000 + Math.abs(t - 0.5) * 10 + (outward ? 0 : 0.5);
          if (cost < best2.cost) { best2.c = cpos; best2.cost = cost; }
        }
      }
    }
    if (best2.c) { placedRects.push(rectAtC(txt, best2.c)); labsN.push({ text: txt, x: best2.c }); }
  }
  // arrowheads + shown curves (trimmed at the head)
  const trimFromEnd = (pts: V[], dist: number): V[] => {
    if (dist <= 0 || pts.length < 2) return pts;
    let remaining = dist;
    const outPts: V[] = [];
    let acc: V[] = [];
    for (let i = pts.length - 1; i >= 1; i--) {
      const segLen = len(sub(pts[i], pts[i - 1]));
      if (remaining <= segLen) {
        const t = segLen > 0 ? remaining / segLen : 0;
        acc.push(add(pts[i], mul(sub(pts[i - 1], pts[i]), t)));
        break;
      }
      remaining -= segLen;
      acc.push(pts[i - 1]);
      if (i === 1) acc.push(pts[0]);
    }
    void outPts;
    return [...pts.slice(0, Math.max(1, pts.length - acc.length + 1)), acc[acc.length - 1]].filter((p, i, arr) => i === 0 || len(sub(p, arr[i - 1])) > 1e-9);
  };
  type DrawnE = { pts: V[]; width: number; dashed: boolean; head?: V[] };
  const drawnEdges: DrawnE[] = [];
  for (const e of edges) {
    const whole = curves.get(e.id) ?? [];
    if (whole.length < 2) continue;
    let run = whole;
    if (e.direction === "back" && e.a !== e.b) run = [...whole].reverse();
    let shown = run;
    let head: V[] | undefined;
    if (e.direction !== "both") {
      const scaleH = e.highlight ? 1.3 : 1;
      const totalLen = run.slice(1).reduce((acc, p, i) => acc + len(sub(p, run[i])), 0);
      if (e.a === e.b || totalLen > 2 * DOT_R + 14 * scaleH) {
        const tipDist = DOT_R;
        const backDist = DOT_R + 14 * scaleH;
        const tipPt = trimFromEnd(run, tipDist).at(-1)!;
        const backPt = trimFromEnd(run, backDist).at(-1)!;
        const nrmH = perp(unit(sub(tipPt, backPt)));
        head = [tipPt, add(backPt, mul(nrmH, 6 * scaleH)), sub(backPt, mul(nrmH, 6 * scaleH))];
        shown = trimFromEnd(run, backDist - 14 * scaleH * 0.15);
      }
    }
    drawnEdges.push({ pts: shown, width: e.highlight ? 5 : 2, dashed: e.dashed, head });
  }
  const cropPts: V[] = [];
  for (const v of vertices) cropPts.push([v.x - DOT_R, v.y - DOT_R], [v.x + DOT_R, v.y + DOT_R]);
  for (const de of drawnEdges) { cropPts.push(...de.pts); if (de.head) cropPts.push(...de.head); }
  for (const l of labsN) cropPts.push([l.x[0] - textW(l.text, FS) / 2, l.x[1] - FS * 0.6], [l.x[0] + textW(l.text, FS) / 2, l.x[1] + FS * 0.6]);
  if (!cropPts.length) cropPts.push([0, 0], [960, 600]);
  const { at, k: fitK } = fitInto(boxPts(cropPts, 8), w, h, 6);
  let out = "";
  const dashN = `${fmt(Math.max(2, 10 * fitK))} ${fmt(Math.max(1.5, 7 * fitK))}`;
  for (const de of drawnEdges) out += polylineStr(de.pts.map(at), pal, { width: clamp(de.width * fitK, 0.8, 6), dash: de.dashed ? dashN : undefined });
  for (const de of drawnEdges) if (de.head) out += `<polygon points="${de.head.map((p) => { const q = at(p); return `${fmt(q[0])},${fmt(q[1])}`; }).join(" ")}" ${fillChunk(pal.ink)} stroke="none" />`;
  for (const v of vertices) out += dotStr(at([v.x, v.y]), clamp(DOT_R * fitK, 1.8, 7), pal);
  for (const l of labsN) { const p = at(l.x); out += textEl(l.text, p[0], p[1] + clamp(FS * fitK, 8, 26) * 0.35, pal, { size: clamp(FS * fitK, 8, 26) }); }
  if (!out.trim()) out = polylineStr([[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], pal, { paint: pal.muted, width: 1.4, dash: "6 5", closed: true });
  return out;
};

// ---- registry entries for this chunk ----
const mathsDef = (type: string, label: string, defaults: Record<string, unknown>, render: Render, width = 480, height = 340): StemFigureRendererDef => ({ type, subject: "mathematics", label, defaults, width, height, render });
export const MATHEMATICS_SHAPES_EDITORS_FIGURES: StemFigureRendererDef[] = [
  mathsDef("mathematics_composite_shape", "Composite shape", compositeDefaults(), compositeRender, 480, 320),
  mathsDef("mathematics_composite_3d_shape", "Composite 3D shape", composite3DDefaults(), composite3DRender),
  mathsDef("mathematics_transformations", "Transformations", transformationsDefaults(), transformationsRender, 520, 520),
  mathsDef("mathematics_network_diagram", "Network diagram", networkDefaults(), networkRender, 560, 350),
  mathsDef("mathematics_unit_cubes", "Unit cubes", { ...UC_DEFAULTS }, ucRender),
  mathsDef("mathematics_prism", "Prism", shapeDefaults("prism"), shapeRenderer("prism")),
  mathsDef("mathematics_cylinder", "Cylinder", shapeDefaults("cylinder"), shapeRenderer("cylinder")),
  mathsDef("mathematics_pyramid", "Pyramid", shapeDefaults("pyramid"), shapeRenderer("pyramid")),
  mathsDef("mathematics_cone", "Cone", shapeDefaults("cone"), shapeRenderer("cone")),
  mathsDef("mathematics_net", "Net", netDefaults(), netRender, 520, 400),
  mathsDef("mathematics_sphere", "Sphere", shapeDefaults("sphere"), shapeRenderer("sphere")),
];








