// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, hatchSegsPoly, label, list, num, oneOf, seriesPaint, text } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = [number, number];
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const RAD = Math.PI / 180;
const LABEL_MODES = ["auto", "measure", "text", "none"] as const;
const LINE_LABEL_MODES = ["measure", "text", "none"] as const;
const LINE_STYLES = ["solid", "dashed", "dotted"] as const;
const MARKS_N = [0, 1, 2, 3];
const ROUNDING = [0, 1, 2];
const LABEL_SIZES = ["small", "medium", "large"] as const;
const LABEL_SCALE: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };
const UNITS_LIST = ["", "cm", "m", "mm", "in", "ft", "yd", "units"] as const;
const CAPS = ["triangle", "line", "circle", "none"] as const;
const ANGLE_LABELS = ["none", "measure", "text"] as const;
const ANGLE_MARKS = ["none", "1", "2", "3", "right"] as const;

// ---- sanitizers (upstream cleanAgainst semantics, via shared.ts) ----
const src = (settings: unknown): S => (settings && typeof settings === "object" ? (settings as S) : {});
const strVal = (v: unknown, fallback: string, max = 400): string => text(v, fallback, max);
const boolVal = (v: unknown, fallback: boolean): boolean =>
  typeof v === "boolean" ? v : v === "1" || v === "true" ? true : v === "0" || v === "false" ? false : fallback;
const labelSizeOf = (v: unknown): string => oneOf(v, LABEL_SIZES, "medium");
const labelScaleOf = (v: unknown): number => LABEL_SCALE[labelSizeOf(v)] ?? 1;
const markVal = (v: unknown, fallback: number): number => {
  const n = Math.round(num(v, fallback, -99, 99));
  return MARKS_N.includes(n) ? n : fallback;
};
const segTickVal = (v: unknown, fallback: number): number => {
  const n = Math.round(num(v, fallback, -99, 99));
  return n === -1 || MARKS_N.includes(n) ? n : fallback;
};
const roundVal = (v: unknown, fallback = 1): number => {
  const n = Math.round(num(v, fallback, -99, 99));
  return ROUNDING.includes(n) ? n : fallback;
};
const clamp180 = (v: unknown, fallback = 0): number => clamp(Math.round(num(v, fallback, -180, 180)), -180, 180);
const modeVal = (v: unknown, fallback: string): string => {
  if (v == null) return fallback;
  return typeof v === "string" && (LABEL_MODES as readonly string[]).includes(v) ? v : fallback === "text" ? "auto" : fallback;
};
const lineModeVal = (v: unknown, fallback: string): string =>
  typeof v === "string" && (LINE_LABEL_MODES as readonly string[]).includes(v) ? v : fallback;
const lineStyleVal = (v: unknown, fallback: string): string => oneOf(v, LINE_STYLES, fallback as (typeof LINE_STYLES)[number]);
const capVal = (v: unknown, fallback: string): string => oneOf(v, CAPS, fallback as (typeof CAPS)[number]);
const angleLabelVal = (v: unknown, fallback = "none"): string => oneOf(v, ANGLE_LABELS, fallback as (typeof ANGLE_LABELS)[number]);
const angleMarkVal = (v: unknown, fallback = "none"): string => oneOf(v, ANGLE_MARKS, fallback as (typeof ANGLE_MARKS)[number]);
const cleanName = (v: unknown, fallback = ""): string => String(v ?? fallback).replace(/[|=]/g, "").slice(0, 4);
const roundTo = (v: number, places: number): string => {
  if (!Number.isFinite(v)) return "0";
  const p = clamp(Math.round(Number.isFinite(places) ? places : 1), 0, 2);
  const c = clamp(v, -1e12, 1e12);
  return String(Number(c.toFixed(p)));
};
const pretty = (t: string): string =>
  String(t ?? "").replace(/sqrt\(([^()]*)\)/g, "√$1").replace(/sqrt/g, "√").replace(/pi/g, "π").replace(/-/g, "−").slice(0, 400);

// ---- pure numeric parser for typed measures ("12", "3sqrt(2)", "5/2", "3pi/2") ----
type Tok = { t: "num" | "id" | "op"; v: string };
function tokenizeNums(raw: string): Tok[] | null {
  const s = raw.replace(/°/g, "").replace(/−/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/");
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = /^\d*\.?\d+|^\d+\./.exec(s.slice(i));
      if (!m) return null;
      out.push({ t: "num", v: m[0] }); i += m[0].length; continue;
    }
    if (/[A-Za-z]/.test(c)) {
      const m = /^[A-Za-z]+/.exec(s.slice(i))!;
      out.push({ t: "id", v: m[0] }); i += m[0].length; continue;
    }
    if ("+-*/^(),π√".includes(c)) { out.push({ t: "op", v: c }); i++; continue; }
    return null;
  }
  return out;
}
export function parseNumberPure(raw: unknown): number | null {
  if (raw == null) return null;
  const st = String(raw);
  if (!st.trim()) return null;
  const toks = tokenizeNums(st.slice(0, 400));
  if (!toks || !toks.length) return null;
  let pos = 0;
  const peek = (): Tok | undefined => toks[pos];
  const startsPrimary = (t: Tok | undefined): boolean => !!t && (t.t === "num" || t.t === "id" || (t.t === "op" && (t.v === "(" || t.v === "√")));
  function expr(): number | null {
    let v = term();
    if (v === null) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && (t.v === "+" || t.v === "-")) { pos++; const r = term(); if (r === null) return null; v = t.v === "+" ? v + r : v - r; }
      else return v;
    }
  }
  function term(): number | null {
    let v = factor();
    if (v === null) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && t.v === "*") { pos++; const r = factor(); if (r === null) return null; v = v * r; }
      else if (t && t.t === "op" && t.v === "/") { pos++; const r = factor(); if (r === null) return null; v = v / r; }
      else if (startsPrimary(t)) { const r = factor(); if (r === null) return null; v = v * r; }
      else return v;
    }
  }
  function factor(): number | null {
    let v = unary();
    if (v === null) return null;
    const t = peek();
    if (t && t.t === "op" && t.v === "^") { pos++; const e = factor(); if (e === null) return null; v = v ** e; }
    return Number.isFinite(v) ? v : null;
  }
  function unary(): number | null {
    const t = peek();
    if (t && t.t === "op" && (t.v === "+" || t.v === "-")) { pos++; const v = unary(); return v === null ? null : t.v === "-" ? -v : v; }
    return primary();
  }
  function primary(): number | null {
    const t = peek();
    if (!t) return null;
    if (t.t === "num") { pos++; const v = Number(t.v); return Number.isFinite(v) ? v : null; }
    if (t.t === "op" && t.v === "√") { pos++; const v = primary(); return v === null || v < 0 ? null : Math.sqrt(v); }
    if (t.t === "op" && t.v === "(") { pos++; const v = expr(); const c = peek(); if (!c || c.v !== ")") return null; pos++; return v; }
    if (t.t === "op" && t.v === "π") { pos++; return Math.PI; }
    if (t.t === "id") {
      const id = t.v.toLowerCase();
      if (id === "pi") { pos++; return Math.PI; }
      if (id === "sqrt") {
        pos++;
        const n = peek();
        if (n && n.v === "(") { pos++; const v = expr(); const c = peek(); if (!c || c.v !== ")") return null; pos++; return v === null || v < 0 ? null : Math.sqrt(v); }
        const v = primary();
        return v === null || v < 0 ? null : Math.sqrt(v);
      }
      return null;
    }
    return null;
  }
  try {
    const v = expr();
    if (v === null || pos !== toks.length || !Number.isFinite(v)) return null;
    return clamp(v, -1e9, 1e9);
  } catch { return null; }
}
const measureOf2 = (v: unknown): number | null => parseNumberPure(v);

// ---- vec helpers on [x,y] ----
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const sub = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const mul = (p: Pt, k: number): Pt => [p[0] * k, p[1] * k];
const dot = (p: Pt, q: Pt): number => p[0] * q[0] + p[1] * q[1];
const cross = (p: Pt, q: Pt): number => p[0] * q[1] - p[1] * q[0];
const len = (p: Pt): number => Math.hypot(p[0], p[1]);
const unit = (p: Pt): Pt => { const l = len(p) || 1; return [p[0] / l, p[1] / l]; };
const perp = (p: Pt): Pt => [-p[1], p[0]];
const midpoint = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const F = (v: number): string => String(Number(clamp(Number.isFinite(v) ? v : 0, -2000, 4000).toFixed(2)));
const angleDegBetween = (u: Pt, v: Pt): number => Math.acos(clamp(dot(unit(u), unit(v)), -1, 1)) / RAD;
const estW = (txt: string, size: number): number => txt.length * size * 0.56 + 4;
const reachEst = (txt: string, size: number, d: Pt): number => (estW(txt, size) / 2) * Math.abs(d[0]) + size * 0.55 * Math.abs(d[1]);

// ---- SVG paint helpers (palette only) ----
const paintChunk = (kind: "fill" | "stroke", paint: string): string =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const dashChunk = (style: string): string => (style === "dashed" ? ` stroke-dasharray="6 5"` : style === "dotted" ? ` stroke-dasharray="1 6"` : "");
const inkOf = (pal: StemFigurePalette): string => pal.ink;
const segP = (a: Pt, b: Pt, paint: string, width = 2, style = "solid", opacity?: number): string =>
  `<line x1="${F(a[0])}" y1="${F(a[1])}" x2="${F(b[0])}" y2="${F(b[1])}" ${paintChunk("stroke", paint)} stroke-width="${F(width)}" stroke-linecap="round"${dashChunk(style)}${opacity != null ? ` opacity="${F(clamp(opacity, 0, 1))}"` : ""} />`;
const polylineP = (pts: Pt[], paint: string, width = 2, style = "solid"): string =>
  pts.length > 1 ? `<polyline points="${pts.map((p) => `${F(p[0])},${F(p[1])}`).join(" ")}" fill="none" ${paintChunk("stroke", paint)} stroke-width="${F(width)}" stroke-linecap="round" stroke-linejoin="round"${dashChunk(style)} />` : "";
const polygonP = (pts: Pt[], fill: string, strokePaint?: string, width = 2): string =>
  pts.length > 2 ? `<polygon points="${pts.map((p) => `${F(p[0])},${F(p[1])}`).join(" ")}" ${paintChunk("fill", fill)}${strokePaint ? ` ${paintChunk("stroke", strokePaint)} stroke-width="${F(width)}" stroke-linejoin="round"` : ` stroke="none"`} />` : "";
const dotP = (c: Pt, r: number, paint: string): string => `<circle cx="${F(c[0])}" cy="${F(c[1])}" r="${F(Math.max(0.2, r))}" ${paintChunk("fill", paint)} stroke="none" />`;
const arcPathPx = (v: Pt, u1: Pt, u2: Pt, r: number): string => {
  const p = add(v, mul(u1, r)), q = add(v, mul(u2, r));
  const sweep = cross(u1, u2) > 0 ? 1 : 0;
  return `M${F(p[0])},${F(p[1])} A${F(r)},${F(r)} 0 0 ${sweep} ${F(q[0])},${F(q[1])}`;
};
const headPoly = (tip: Pt, dir: Pt, headLen: number, halfW: number): Pt[] => {
  const d = unit(dir);
  const base = add(tip, mul(d, -headLen));
  return [add(base, mul(perp(d), halfW)), tip, add(base, mul(perp(d), -halfW))];
};
function textAt(txt: unknown, x: number, y: number, pal: StemFigurePalette, W: number, H: number, opts: { anchor?: string; size?: number; color?: unknown } = {}): string {
  const t = String(txt ?? "");
  if (!t) return "";
  const size = clamp(Number.isFinite(opts.size) ? (opts.size as number) : 16, 8, 40);
  const anchor = opts.anchor ?? "middle";
  const hw = estW(t.slice(0, 400), size) / 2;
  let cx = clamp(Number.isFinite(x) ? x : 0, 0, W);
  if (anchor === "middle") cx = clamp(cx, Math.min(hw + 2, W / 2), Math.max(W - hw - 2, W / 2));
  else if (anchor === "start") cx = clamp(cx, 2, Math.max(2, W - 2));
  else cx = clamp(cx, 2, W - 2);
  const cy = clamp(Number.isFinite(y) ? y : 0, 10, Math.max(10, H - 4));
  return label(t.slice(0, 400), cx, cy, pal, { anchor, size, color: opts.color });
}
const blankAt = (cx: number, cy: number, w: number, pal: StemFigurePalette, W: number, H: number): string => {
  const x1 = clamp(cx - w / 2, 2, W - 2), x2 = clamp(cx + w / 2, 2, W - 2);
  return segP([x1, clamp(cy, 4, H - 4)], [x2, clamp(cy, 4, H - 4)], pal.ink, 1.4);
};
// Fit y-down points into a box (preserve aspect, centred).
function fitMap(pts: Pt[], W: number, H: number, pad = 26): (p: Pt) => Pt {
  const list2 = pts.length ? pts : [[0, 0] as Pt];
  const xs = list2.map((p) => p[0]), ys = list2.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const aw = Math.max(10, W - 2 * pad), ah = Math.max(10, H - 2 * pad);
  const scale = Math.min(aw / Math.max(x1 - x0, 1e-9), ah / Math.max(y1 - y0, 1e-9));
  const ox = (W - (x1 - x0) * scale) / 2 - x0 * scale;
  const oy = (H - (y1 - y0) * scale) / 2 - y0 * scale;
  return (p: Pt): Pt => [p[0] * scale + ox, p[1] * scale + oy];
}
const boxWh = (_settings: S, width: number, height: number): [number, number] => [
  clamp(Number.isFinite(width) ? width : 480, 40, 4000),
  clamp(Number.isFinite(height) ? height : 280, 40, 4000),
];
const readMovedMap = (raw: unknown): Record<string, Pt> => {
  const out: Record<string, Pt> = Object.create(null) as Record<string, Pt>;
  for (const item of String(raw ?? "").slice(0, 400).split(";")) {
    const m = item.match(/^([A-Za-z]+):(-?[\d.]+),(-?[\d.]+)$/);
    if (m) {
      const a = Number(m[2]), b = Number(m[3]);
      if (Number.isFinite(a) && Number.isFinite(b)) out[m[1]] = [clamp(a, -600, 600), clamp(b, -600, 600)];
    }
  }
  return out;
};
const movedOf = (moved: Record<string, Pt>, part: string): Pt => (Object.hasOwn(moved, part) ? (moved[part] ?? [0, 0]) : [0, 0]);

// ---- triangle solver (port of upstream triangle/solve.ts, failure -> null) ----
const TRI_ANGLES = ["A", "B", "C"] as const;
const TRI_SIDES = ["AB", "BC", "CA"] as const;
const OPPOSITE: Record<string, string> = { A: "BC", B: "CA", C: "AB", AB: "C", BC: "A", CA: "B" };
type TriSolved = { angles: Record<string, number>; sides: Record<string, number>; sized: boolean; ambiguous: boolean };
const sinD = (d: number): number => Math.sin(d * RAD);
const acosD = (x: number): number => Math.acos(clamp(x, -1, 1)) / RAD;
const asinD = (x: number): number => Math.asin(clamp(x, -1, 1)) / RAD;
function anglesFromSides(s2: Record<string, number>): Record<string, number> {
  const lenSide: Record<string, number> = { A: s2.BC ?? 1, B: s2.CA ?? 1, C: s2.AB ?? 1 };
  const at = (v: string): number => {
    const others = TRI_ANGLES.filter((x) => x !== v).map((x) => lenSide[x] ?? 1);
    const p = others[0] ?? 1, q = others[1] ?? 1, lv = lenSide[v] ?? 1;
    return acosD((p * p + q * q - lv * lv) / (2 * p * q || 1));
  };
  return { A: at("A"), B: at("B"), C: at("C") };
}
function solveTrianglePure(given: Record<string, number | null>, other = false): TriSolved | null {
  for (const v of TRI_ANGLES) { const g = given[v]; if (g != null && !(g > 0 && g < 180)) return null; }
  for (const s2 of TRI_SIDES) { const g = given[s2]; if (g != null && !(g > 0)) return null; }
  const angs = TRI_ANGLES.filter((v) => given[v] != null);
  const sides = TRI_SIDES.filter((s2) => given[s2] != null);
  if (angs.length < 2 && angs.length + sides.length < 3) return null;
  let angles: Record<string, number>;
  let sized = true;
  let ambiguous = false;
  if (angs.length >= 2) {
    const sum = angs.reduce((t, v) => t + (given[v] ?? 0), 0);
    if (angs.length === 3) {
      if (Math.abs(sum - 180) > 0.5) return null;
      angles = { A: ((given.A ?? 0) * 180) / sum, B: ((given.B ?? 0) * 180) / sum, C: ((given.C ?? 0) * 180) / sum };
    } else {
      if (sum >= 180) return null;
      const missing = TRI_ANGLES.find((v) => !angs.includes(v)) ?? "C";
      angles = { ...(Object.fromEntries(angs.map((v) => [v, given[v]])) as Record<string, number>), [missing]: 180 - sum };
    }
    if (!sides.length) sized = false;
  } else if (sides.length === 3) {
    const sorted = [...TRI_SIDES].sort((a, b) => (given[a] ?? 0) - (given[b] ?? 0));
    if ((given[sorted[0] ?? "AB"] ?? 0) + (given[sorted[1] ?? "BC"] ?? 0) <= (given[sorted[2] ?? "CA"] ?? 0) * (1 + 1e-9)) return null;
    angles = anglesFromSides(given as Record<string, number>);
  } else {
    const v = angs[0] ?? "A";
    const across = OPPOSITE[v] ?? "BC";
    if (given[across] == null) {
      const ps = sides.map((s2) => given[s2] ?? 0);
      const p = ps[0] ?? 0, q = ps[1] ?? 0;
      const a = Math.sqrt(Math.max(0, p * p + q * q - 2 * p * q * Math.cos((given[v] ?? 0) * RAD)));
      angles = anglesFromSides({ ...(given as Record<string, number>), [across]: a });
    } else {
      const a = given[across] ?? 0;
      const bSide = sides.find((s2) => s2 !== across) ?? "AB";
      const b = given[bSide] ?? 0;
      const w = OPPOSITE[bSide] ?? "A";
      const u = TRI_ANGLES.find((x) => x !== v && x !== w) ?? "B";
      const reach = b * sinD(given[v] ?? 0);
      if ((given[v] ?? 0) >= 90 && a <= b * (1 + 1e-9)) return null;
      if (a < reach * (1 - 1e-9)) return null;
      const w1 = asinD(reach / (a || 1));
      const w2 = 180 - w1;
      ambiguous = a < b * (1 - 1e-9) && reach < a * (1 - 1e-9) && (given[v] ?? 0) + w2 < 180;
      const wAngle = ambiguous && other ? w2 : w1;
      angles = { [v]: given[v] ?? 0, [w]: wAngle, [u]: 180 - (given[v] ?? 0) - wAngle };
    }
  }
  const first = sides[0];
  const k = first ? (given[first] ?? 0) / (sinD(angles[OPPOSITE[first] ?? "A"] ?? 60) || 1) : 10 / Math.max(...TRI_ANGLES.map((v) => sinD(angles[v] ?? 60)), 1e-9);
  const lengths = Object.fromEntries(TRI_SIDES.map((s2) => [s2, k * sinD(angles[OPPOSITE[s2] ?? "A"] ?? 60)])) as Record<string, number>;
  for (const s2 of sides) if (Math.abs(lengths[s2] - (given[s2] ?? 0)) > 0.01 * (given[s2] ?? 0)) return null;
  return { angles, sides: lengths, sized, ambiguous };
}
function fallbackTriangle(given: Record<string, number | null>): TriSolved {
  const raw: Record<string, number> = {};
  let sum = 0;
  for (const v of TRI_ANGLES) { const g = given[v]; raw[v] = g != null && g > 4 && g < 176 ? g : 0; sum += raw[v] ?? 0; }
  let angles: Record<string, number>;
  if (sum > 0 && sum < 180 && TRI_ANGLES.filter((v) => (raw[v] ?? 0) > 0).length >= 2) {
    angles = { ...raw };
    const missing = TRI_ANGLES.find((v) => !(raw[v] ?? 0)) ?? "C";
    if (!angles[missing]) angles[missing] = 180 - sum;
  } else if (sum >= 180) {
    angles = { A: ((raw.A ?? 0) * 170) / sum + 3, B: ((raw.B ?? 0) * 170) / sum + 3, C: ((raw.C ?? 0) * 170) / sum + 3 };
  } else angles = { A: 50, B: 60, C: 70 };
  for (const v of TRI_ANGLES) angles[v] = clamp(angles[v] ?? 60, 5, 170);
  const tot = (angles.A ?? 0) + (angles.B ?? 0) + (angles.C ?? 0) || 180;
  for (const v of TRI_ANGLES) angles[v] = ((angles[v] ?? 60) * 180) / tot;
  const firstSide = TRI_SIDES.find((s2) => (given[s2] ?? 0) > 0);
  const baseLen = firstSide ? (given[firstSide] ?? 10) : 10;
  const opp = firstSide ? (OPPOSITE[firstSide] ?? "C") : "C";
  const k = baseLen / (sinD(angles[opp] ?? 60) || 1);
  return { angles, sides: Object.fromEntries(TRI_SIDES.map((s2) => [s2, k * sinD(angles[OPPOSITE[s2] ?? "A"] ?? 60)])) as Record<string, number>, sized: !!firstSide, ambiguous: false };
}
function cornersOfTri(base: string, tri: TriSolved): Record<string, Pt> {
  const b = (TRI_SIDES as readonly string[]).includes(base) ? base : "AB";
  const P = b[0] ?? "A", Q = b[1] ?? "B";
  const R = TRI_ANGLES.find((v) => v !== P && v !== Q) ?? "C";
  const sidePR = TRI_SIDES.find((s2) => s2.includes(P) && s2.includes(R)) ?? "CA";
  const pr = tri.sides[sidePR] ?? 10;
  const aP = tri.angles[P] ?? 60;
  return { [P]: [0, 0], [Q]: [tri.sides[b] ?? 10, 0], [R]: [pr * Math.cos(aP * RAD), pr * Math.sin(aP * RAD)] };
}

// ---- quadrilateral kinds (port of shapes/quadrilateral/kinds.ts) ----
const QCORNERS = ["A", "B", "C", "D"] as const;
const QSIDES = ["AB", "BC", "CD", "DA"] as const;
type KindDef = {
  id: string; givens: string[]; sample: Record<string, string>;
  equal?: Record<string, string>;
  corners: (g: Record<string, number>) => Record<string, Pt> | null;
};
const onBaseQuad = (w: number, h: number, dl: number, dr: number): Record<string, Pt> => ({ A: [0, 0], B: [w, 0], C: [w - dr, h], D: [dl, h] });
const slantedQuad = (a: number, b: number, angle: number): Record<string, Pt> => {
  const D: Pt = [b * Math.cos(angle * RAD), b * Math.sin(angle * RAD)];
  return { A: [0, 0], B: [a, 0], C: [D[0] + a, D[1]], D };
};
const unequalOk = (g: Record<string, number>): boolean => Math.abs((g.AB ?? 0) - (g.CD ?? 0)) >= 1e-9;
const QKINDS: KindDef[] = [
  { id: "square", givens: ["AB"], sample: { AB: "6" }, equal: { BC: "AB", CD: "AB", DA: "AB" },
    corners: (g) => ({ A: [0, 0], B: [g.AB ?? 6, 0], C: [g.AB ?? 6, g.AB ?? 6], D: [0, g.AB ?? 6] }) },
  { id: "rectangle", givens: ["AB", "BC"], sample: { AB: "10", BC: "6" }, equal: { CD: "AB", DA: "BC" },
    corners: (g) => onBaseQuad(g.AB ?? 10, g.BC ?? 6, 0, 0) },
  { id: "parallelogram", givens: ["AB", "DA", "A"], sample: { AB: "10", DA: "6", A: "60" }, equal: { CD: "AB", BC: "DA" },
    corners: (g) => slantedQuad(g.AB ?? 10, g.DA ?? 6, g.A ?? 60) },
  { id: "rhombus", givens: ["AB", "A"], sample: { AB: "8", A: "60" }, equal: { BC: "AB", CD: "AB", DA: "AB" },
    corners: (g) => slantedQuad(g.AB ?? 8, g.AB ?? 8, g.A ?? 60) },
  { id: "trapezoid", givens: ["AB", "CD", "h", "A"], sample: { AB: "12", CD: "7", h: "5", A: "65" },
    corners: (g) => (unequalOk(g) ? onBaseQuad(g.AB ?? 12, g.h ?? 5, (g.h ?? 5) / Math.tan((g.A ?? 65) * RAD), (g.AB ?? 12) - (g.CD ?? 7) - (g.h ?? 5) / Math.tan((g.A ?? 65) * RAD)) : null) },
  { id: "isosceles-trapezoid", givens: ["AB", "CD", "h"], sample: { AB: "12", CD: "6", h: "5" },
    corners: (g) => (unequalOk(g) ? onBaseQuad(g.AB ?? 12, g.h ?? 5, ((g.AB ?? 12) - (g.CD ?? 6)) / 2, ((g.AB ?? 12) - (g.CD ?? 6)) / 2) : null) },
  { id: "right-trapezoid", givens: ["AB", "CD", "DA"], sample: { AB: "12", CD: "7", DA: "5" },
    corners: (g) => (unequalOk(g) ? onBaseQuad(g.AB ?? 12, g.DA ?? 5, 0, (g.AB ?? 12) - (g.CD ?? 7)) : null) },
  { id: "kite", givens: ["AB", "DA", "B"], sample: { AB: "5", DA: "9", B: "100" }, equal: { BC: "AB", CD: "DA" },
    corners: (g) => {
      const half = ((g.B ?? 100) / 2) * RAD;
      const w = (g.AB ?? 5) * Math.sin(half), drop = (g.AB ?? 5) * Math.cos(half);
      if ((g.DA ?? 9) <= w + 1e-9) return null;
      return { A: [w, -drop], B: [0, 0], C: [-w, -drop], D: [0, -drop - Math.sqrt(Math.max(0, (g.DA ?? 9) ** 2 - w ** 2))] };
    } },
];
const kindOfQuad = (id: string): KindDef => QKINDS.find((k) => k.id === id) ?? QKINDS[1] ?? QKINDS[0]!;
function measureQuad(p: Record<string, Pt>): { angles: Record<string, number>; sides: Record<string, number> } {
  const angles: Record<string, number> = {}, sides: Record<string, number> = {};
  QCORNERS.forEach((v, i) => {
    const pv = p[QCORNERS[(i + 3) % 4] ?? "A"] ?? [0, 0], nv = p[QCORNERS[(i + 1) % 4] ?? "B"] ?? [0, 0], cv = p[v] ?? [0, 0];
    const u = sub(pv, cv), w = sub(nv, cv);
    angles[v] = Math.acos(clamp(dot(u, w) / ((len(u) * len(w)) || 1), -1, 1)) / RAD;
    sides[QSIDES[i] ?? "AB"] = len(w);
  });
  return { angles, sides };
}
const QMEASURES = [...QSIDES, ...QCORNERS, "h"] as const;
const QHEIGHTS = ["hD", "hC"] as const;
const QDIAGONALS = ["dAC", "dBD"] as const;
const QBASES = ["", ...QSIDES] as const;
function plainQuad(kind: string): S {
  const k = kindOfQuad(kind);
  const out: S = { kind };
  for (const v of QCORNERS) out[`name${v}`] = v;
  for (const m of QMEASURES) out[m] = k.sample[m] ?? "";
  for (const p of [...QCORNERS, ...QSIDES]) { out[`${p}Label`] = "auto"; out[`${p}Text`] = ""; }
  for (const v of QCORNERS) out[`${v}Arcs`] = 0;
  for (const sd of QSIDES) { out[`${sd}Ticks`] = 0; out[`${sd}Arrows`] = 0; }
  for (const h of QHEIGHTS) {
    const shown = h === "hD" && k.givens.includes("h");
    out[h] = shown; out[`${h}Style`] = "dashed"; out[`${h}Label`] = shown ? "measure" : "none"; out[`${h}Text`] = ""; out[`${h}Foot`] = "";
  }
  for (const d of QDIAGONALS) { out[d] = false; out[`${d}Style`] = "solid"; out[`${d}Label`] = "none"; out[`${d}Text`] = ""; }
  out.cross = ""; out.unit = ""; out.round = 1; out.square = true; out.base = ""; out.flip = false; out.rotate = 0; out.moved = ""; out.labelSize = "medium";
  return out;
}
type QuadFamily = { kinds: string[]; opens: string; opening: S; heights?: boolean; defaults: S };
function quadFamily(kinds: string[], opens: string, opening: S, heights?: boolean): QuadFamily {
  return { kinds, opens, opening, heights, defaults: { ...plainQuad(opens), ...opening, kind: opens } };
}

// ---- shared shape drawing in pixel coords (port semantics of shapes/layout.ts) ----
type LabelSpec = { mode: string; text: string; given: boolean; typed: string };
type LineLabelSpec = { mode: string; text: string; typed?: string };
type HeightSpec = { id: string; from: string; onto: [string, string]; style: string; label: LineLabelSpec; foot: string };
type DiagSpec = { id: string; ends: [string, string]; style: string; label: LineLabelSpec };
type SpokeSpec = { id: string; to: string | [string, string]; style: string; label: LineLabelSpec | null };
interface ShapePxSpec {
  ids: string[]; names: Record<string, string>; P: Record<string, Pt>;
  angles: Record<string, number>; sides: Record<string, number>; sized: boolean;
  labels: Record<string, LabelSpec>; arcs: Record<string, number>; ticks: Record<string, number>;
  arrows?: Record<string, number>; heights?: HeightSpec[]; diagonals?: DiagSpec[];
  crossName?: string; center?: { at: Pt; dot: boolean; name: string } | null; spokes?: SpokeSpec[];
  unit: string; roundPlaces: number; square: boolean; moved: Record<string, Pt>;
  pal: StemFigurePalette; W: number; H: number; labelScale: number;
}
function displayTyped(typed: string, places: number): string {
  if (!/e[+-]?\d+/i.test(typed)) return typed;
  const v = parseNumberPure(typed);
  return v === null ? "" : roundTo(v, places);
}
function labelContent(spec: ShapePxSpec, key: string, value: number, isAngle: boolean): string | null {
  const l = spec.labels[key];
  if (!l) return null;
  let mode = l.mode;
  if (mode === "auto") mode = l.given ? "measure" : "none";
  if (mode === "text") return pretty(l.text).trim() ? pretty(l.text) : null;
  if (mode !== "measure" || (!isAngle && !spec.sized)) return null;
  const unitText = spec.unit.trim() ? ` ${spec.unit.trim().slice(0, 40)}` : "";
  return pretty(displayTyped(l.typed, spec.roundPlaces) || roundTo(value, spec.roundPlaces)) + (isAngle ? "°" : unitText);
}
function lineLabelContent(spec: ShapePxSpec, l: LineLabelSpec, lengthFig: number): string | null {
  if (l.mode === "text") return pretty(l.text).trim() ? pretty(l.text) : null;
  if (l.mode === "measure" && spec.sized) {
    const unitText = spec.unit.trim() ? ` ${spec.unit.trim().slice(0, 40)}` : "";
    return pretty(displayTyped(l.typed ?? "", spec.roundPlaces) || roundTo(lengthFig, spec.roundPlaces)) + unitText;
  }
  return null;
}
function drawShapePx(spec: ShapePxSpec): { svg: string; placed: Array<{ part: string; x: number; y: number }> } {
  const pal = spec.pal, W = spec.W, H = spec.H;
  const ink = inkOf(pal);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * spec.labelScale * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * spec.labelScale * fitK * 1.25, 8, 28);
  const ARC = 24 * fitK, ARC_GAP = 4.5 * fitK, SQUARE = 14 * fitK, TICK = 7 * fitK, TICK_GAP = 5 * fitK, ARROW = 4.5 * fitK, ARROW_W = 5 * fitK, ARROW_GAP = 6 * fitK;
  const ids = spec.ids, n = ids.length;
  const middle: Pt = n ? mul(ids.reduce<Pt>((m, v) => add(m, spec.P[v] ?? [0, 0]), [0, 0]), 1 / n) : [0, 0];
  const out: string[] = [];
  const labelOut: string[] = [];
  const placed: Array<{ part: string; x: number; y: number; txt: string; size: number; along: Pt; across: Pt }> = [];
  const overlaps = (txt: string, size: number, c: Pt): boolean =>
    placed.some((l) => Math.abs(l.x - c[0]) < (estW(l.txt, l.size) + estW(txt, size)) / 2 + 3 && Math.abs(l.y - c[1]) < (l.size + size) / 2 + 2);
  const place = (part: string, txt: string | null, center: Pt, along: Pt, across: Pt, slide = 0, size = FS) => {
    if (!txt) return;
    let c = center;
    for (let k = 1; slide && overlaps(txt, size, c) && k * 8 <= slide; k++) {
      const tries = [add(c, mul(along, k * 8)), add(c, mul(along, -k * 8))].filter((t) => !overlaps(txt, size, t));
      if (tries.length) c = tries[0] ?? c;
    }
    const o = movedOf(spec.moved, part);
    c = add(c, add(mul(along, o[0]), mul(across, o[1])));
    const cx = clamp(c[0], 6, Math.max(6, W - 6)), cy = clamp(c[1], 10, Math.max(10, H - 4));
    placed.push({ part, x: cx, y: cy, txt, size, along, across });
    labelOut.push(textAt(txt, cx, cy + size * 0.35, pal, W, H, { size }));
  };
  const footOf = (from: Pt, a: string, b: string): { t: number; at: Pt } => {
    const pa = spec.P[a] ?? [0, 0], pb = spec.P[b] ?? [0, 0];
    const dir = sub(pb, pa);
    const t = dot(sub(from, pa), dir) / (dot(dir, dir) || 1);
    return { t, at: add(pa, mul(dir, t)) };
  };
  // heights / extensions first (under outline)
  const heightLines: Array<{ from: Pt; to: Pt; style: string }> = [];
  const extensions: Array<[Pt, Pt]> = [];
  const squares: Array<[Pt, Pt, Pt]> = [];
  for (const h of spec.heights ?? []) {
    const v = spec.P[h.from] ?? [0, 0];
    const { t, at: ft } = footOf(v, h.onto[0], h.onto[1]);
    const pa = spec.P[h.onto[0]] ?? [0, 0], pb = spec.P[h.onto[1]] ?? [0, 0];
    const up2 = unit(sub(v, ft));
    let along = unit(t < 0.5 ? sub(pb, ft) : sub(pa, ft));
    if (t < 0) along = unit(sub(pa, ft));
    if (t > 1) along = unit(sub(pb, ft));
    const onCorner = Math.abs(t) < 1e-6 || Math.abs(t - 1) < 1e-6;
    if (!onCorner) {
      heightLines.push({ from: ft, to: v, style: h.style });
      if (t < 0) extensions.push([ft, pa]);
      if (t > 1) extensions.push([ft, pb]);
      if (spec.square) {
        const q = Math.min(12 * fitK, len(sub(v, ft)) * 0.4);
        squares.push([add(ft, mul(along, q)), add(ft, add(mul(along, q), mul(up2, q))), add(ft, mul(up2, q))]);
      }
    }
    const figLen = len(sub(v, ft)) / Math.max(0.05, fitK * 8); // only used when typed empty; kept finite-safe below via typed path
    void figLen;
    const txt = lineHeightLabel(spec, h, v, ft);
    if (txt) {
      const down2 = mul(up2, -1);
      const nearDir = [pa, pb].map((e) => unit(sub(e, v))).sort((p, q) => dot(q, down2) - dot(p, down2))[0] ?? [1, 0];
      let across = perp(up2);
      if (dot(across, nearDir) > 0) across = mul(across, -1);
      const spot = (d: Pt) => add(mul(add(v, ft), 0.5), mul(d, 6 * fitK + reachEst(txt, FS, d)));
      const other = spot(mul(across, -1));
      const rel = sub(other, v);
      const fits = Math.abs(rel[0] * nearDir[1] - rel[1] * nearDir[0]) > reachEst(txt, FS, perp(nearDir)) + 3;
      if (fits && overlaps(txt, FS, spot(across)) && !overlaps(txt, FS, other)) across = mul(across, -1);
      place(h.id, txt, spot(across), up2, across, 0.4 * len(sub(v, ft)));
    }
    if (h.foot.trim()) {
      const down2 = mul(up2, -1);
      place(`f${h.from}`, pretty(h.foot.trim()), add(ft, mul(down2, 7 + reachEst(h.foot.trim(), NAME_FS, down2))), down2, perp(down2), 0, NAME_FS);
    }
  }
  // diagonals
  const diags = spec.diagonals ?? [];
  let crossing: Pt | null = null;
  if (diags.length === 2) {
    const endsPts = diags.map((d) => d.ends.map((e) => spec.P[e] ?? [0, 0]) as [Pt, Pt]);
    const [p1, q1] = endsPts[0] ?? ([[0, 0], [0, 0]] as [Pt, Pt]);
    const [p2, q2] = endsPts[1] ?? ([[0, 0], [0, 0]] as [Pt, Pt]);
    const d1 = sub(q1, p1), d2 = sub(q2, p2);
    const k = cross(d1, d2);
    if (Math.abs(k) > 1e-9) crossing = add(p1, mul(d1, cross(sub(p2, p1), d2) / k));
  }
  for (const d of diags) {
    const p = spec.P[d.ends[0]] ?? [0, 0], q = spec.P[d.ends[1]] ?? [0, 0];
    heightLines.push({ from: p, to: q, style: d.style });
    const txt = lineHeightLabel(spec, { label: d.label, from: d.ends[0], onto: d.ends } as HeightSpec, p, q);
    if (!txt) continue;
    const t = unit(sub(q, p));
    let across = perp(t);
    if (across[1] > 0) across = mul(across, -1);
    const spotBase = mul(add(p, crossing ?? q), 0.5);
    place(d.id, txt, add(spotBase, mul(across, 6 * fitK + reachEst(txt, FS, across))), t, across, 0.4 * len(sub(crossing ?? q, p)));
  }
  if (crossing) {
    const rays = diags.flatMap((d) => d.ends.map((e) => unit(sub(spec.P[e] ?? [0, 0], crossing as Pt))));
    const [a1, , a2] = rays as [Pt, Pt, Pt];
    const right = a1 && a2 ? Math.abs(dot(a1, a2)) < 1e-6 : false;
    if (spec.square && right && a1 && a2) {
      const q = Math.min(12 * fitK, 0.3 * Math.min(...diags.flatMap((d) => d.ends.map((e) => len(sub(spec.P[e] ?? [0, 0], crossing as Pt))))));
      squares.push([add(crossing, mul(a1, q)), add(crossing, add(mul(a1, q), mul(a2, q))), add(crossing, mul(a2, q))]);
    }
    const name = (spec.crossName ?? "").trim();
    if (name) {
      const angleOf = (u: Pt) => Math.atan2(u[1], u[0]);
      const sorted = [...rays].sort((u, w) => angleOf(u) - angleOf(w));
      let bestDir: Pt = [0, 1], bestGap = -1;
      sorted.forEach((u, i) => {
        const w = sorted[(i + 1) % sorted.length] ?? u;
        const gap = (angleOf(w) - angleOf(u) + 2 * Math.PI) % (2 * Math.PI);
        const squaredGap = spec.square && right && ((u === a1 && w === a2) || (u === a2 && w === a1));
        if (!squaredGap && gap > bestGap + 1e-9) { bestGap = gap; bestDir = unit(add(u, w)); }
      });
      place("x", pretty(name), add(crossing, mul(bestDir, 8 + reachEst(name, NAME_FS, bestDir))), bestDir, perp(bestDir), 0, NAME_FS);
    }
  }
  // spokes (needs center)
  const centerPt = spec.center ? spec.center.at : null;
  const spokeEnds: Pt[] = [];
  for (const sp of spec.spokes ?? []) {
    if (!centerPt) break;
    const end = typeof sp.to === "string" ? (spec.P[sp.to] ?? centerPt) : midpoint(spec.P[sp.to[0]] ?? centerPt, spec.P[sp.to[1]] ?? centerPt);
    spokeEnds.push(end);
    heightLines.push({ from: centerPt, to: end, style: sp.style });
    if (typeof sp.to !== "string" && spec.square) {
      const q = Math.min(12 * fitK, 0.4 * len(sub(end, centerPt)));
      const along = unit(sub(spec.P[sp.to[1]] ?? centerPt, end));
      const up2 = unit(sub(centerPt, end));
      squares.push([add(end, mul(along, q)), add(end, add(mul(along, q), mul(up2, q))), add(end, mul(up2, q))]);
    }
    if (sp.label && centerPt) {
      const txt = lineLabelContent(spec, sp.label, len(sub(end, centerPt)));
      if (txt) {
        const t = unit(sub(end, centerPt));
        let across = perp(t);
        const others = (spec.spokes ?? []).map((o) => (typeof o.to === "string" ? (spec.P[o.to] ?? centerPt) : midpoint(spec.P[o.to[0]] ?? centerPt, spec.P[o.to[1]] ?? centerPt))).filter((_, j) => j !== (spec.spokes ?? []).indexOf(sp));
        if (others.length) {
          const away = sub(mul(add(centerPt, end), 0.5), mul(others.reduce<Pt>((m, e) => add(m, e), [0, 0]), 1 / others.length));
          if (dot(across, away) < 0) across = mul(across, -1);
        } else if (across[1] > 0) across = mul(across, -1);
        place(sp.id, txt, add(mul(add(centerPt, end), 0.5), mul(across, 6 * fitK + reachEst(txt, FS, across))), t, across, 0.4 * len(sub(end, centerPt)));
      }
    }
  }
  for (const e of extensions) out.push(segP(e[0], e[1], ink, 1.4, "dashed"));
  for (const l of heightLines) out.push(segP(l.from, l.to, ink, 1.8, l.style));
  // outline
  const outline = ids.map((v) => spec.P[v] ?? [0, 0]);
  if (outline.length > 2) out.push(polylineP([...outline, outline[0] ?? [0, 0]], ink, 2));
  // angles
  const arcSegs: string[] = [];
  ids.forEach((v, i) => {
    const aId = ids[(i + n - 1) % n] ?? v, bId = ids[(i + 1) % n] ?? v;
    const sortedPair = [aId, bId].sort((p, q) => ids.indexOf(p) - ids.indexOf(q));
    const a = sortedPair[0] ?? aId, b = sortedPair[1] ?? bId;
    const pv = spec.P[v] ?? [0, 0];
    const u1 = unit(sub(spec.P[a] ?? pv, pv)), u2 = unit(sub(spec.P[b] ?? pv, pv));
    const bis = unit(add(u1, u2));
    const room = 0.4 * Math.min(len(sub(spec.P[a] ?? pv, pv)), len(sub(spec.P[b] ?? pv, pv)));
    const txt = labelContent(spec, v, spec.angles[v] ?? 0, true);
    const count = spec.arcs[v] ?? 0;
    let outer = 0;
    if (spec.square && Math.abs((spec.angles[v] ?? 0) - 90) < 1e-6) {
      const q = Math.min(SQUARE, room);
      squares.push([add(pv, mul(u1, q)), add(pv, add(mul(u1, q), mul(u2, q))), add(pv, mul(u2, q))]);
      outer = q * Math.SQRT2;
    } else if (txt || count) {
      const r0 = Math.min(ARC, room);
      const cnt = Math.max(1, count);
      for (let k2 = 0; k2 < cnt; k2++) {
        const r = r0 + k2 * ARC_GAP;
        arcSegs.push(arcPathPx(pv, u1, u2, r));
      }
      outer = r0 + (cnt - 1) * ARC_GAP;
    }
    if (txt) {
      let e1 = u1, e2 = u2, spread = (spec.angles[v] ?? 0) * RAD;
      const between = (p: Pt, q: Pt) => Math.acos(clamp(dot(p, q), -1, 1));
      const rays: Pt[] = [
        ...(spec.heights ?? []).filter((h) => h.from === v).map((h) => unit(sub(footOf(pv, h.onto[0], h.onto[1]).at, pv))),
        ...(spec.diagonals ?? []).filter((d) => d.ends.includes(v)).map((d) => unit(sub(spec.P[d.ends[0] === v ? d.ends[1] : d.ends[0]] ?? pv, pv))),
      ].filter((r) => { const w1 = between(u1, r), w2 = between(u2, r); return Math.abs(w1 + w2 - spread) < 1e-6 && Math.min(w1, w2) > 1e-3; })
        .sort((p, q) => between(u1, p) - between(u1, q));
      const edges = [u1, ...rays, u2];
      for (let k2 = 0; rays.length && k2 < edges.length - 1; k2++) {
        const gap = between(edges[k2] ?? u1, edges[k2 + 1] ?? u2);
        if (k2 === 0 || gap >= spread) { e1 = edges[k2] ?? u1; e2 = edges[k2 + 1] ?? u2; spread = gap; }
      }
      const mid = unit(add(e1, e2));
      const halfSin = Math.sin(spread / 2) || 1e-6;
      const toSide = Math.max(...[e1, e2].map((u) => (reachEst(txt, FS, perp(u)) + 3) / halfSin));
      const d = Math.max(outer + 5 + reachEst(txt, FS, mid), toSide);
      place(v, txt, add(pv, mul(mid, d)), mid, perp(mid));
    }
    const name = (spec.names[v] ?? "").trim();
    if (name) {
      const outDir = mul(bis, -1);
      place(`v${v}`, pretty(name), add(pv, mul(outDir, 7 + reachEst(name, NAME_FS, outDir))), outDir, perp(outDir), 0, NAME_FS);
    }
  });
  // sides ticks/arrows/labels
  for (let i = 0; i < n; i++) {
    const from = ids[i] ?? "", to = ids[(i + 1) % n] ?? "";
    const side = `${from}${to}`;
    const p = spec.P[from] ?? [0, 0], q = spec.P[to] ?? [0, 0];
    const mid = midpoint(p, q);
    const t = unit(sub(q, p));
    let nrm = perp(t);
    if (dot(nrm, sub(middle, mid)) > 0) nrm = mul(nrm, -1);
    const count = spec.ticks[side] ?? 0;
    const arrowCount = spec.arrows?.[side] ?? 0;
    const both = !!(count && arrowCount);
    const tickMid = both ? add(mid, mul(t, -(count * TICK_GAP) / 2 - 4 * fitK)) : mid;
    const arrowMid = both ? add(mid, mul(t, (arrowCount * ARROW_GAP) / 2 + 4 * fitK)) : mid;
    for (let k2 = 0; k2 < count; k2++) {
      const c = add(tickMid, mul(t, (k2 - (count - 1) / 2) * TICK_GAP));
      out.push(segP(add(c, mul(nrm, TICK)), add(c, mul(nrm, -TICK)), ink, 1.8));
    }
    const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1);
    for (let k2 = 0; k2 < arrowCount; k2++) {
      const c = add(arrowMid, mul(way, (k2 - (arrowCount - 1) / 2) * ARROW_GAP));
      const tip = add(c, mul(way, ARROW)), back = add(c, mul(way, -ARROW));
      out.push(polygonP([add(back, mul(nrm, ARROW_W)), tip, add(back, mul(nrm, -ARROW_W))], ink));
    }
    const txt = labelContent(spec, side, spec.sides[side] ?? 0, false);
    if (txt) place(side, txt, add(mid, mul(nrm, (count || arrowCount ? TICK + 6 * fitK : 6 * fitK) + reachEst(txt, FS, nrm))), t, nrm, 0.3 * len(sub(q, p)));
  }
  for (const sq of squares) out.push(polylineP(sq, ink, 1.6));
  for (const a of arcSegs) out.push(`<path d="${a}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6 * fitK)}" stroke-linecap="round" />`);
  if (centerPt && spec.center?.dot) out.push(dotP(centerPt, 3.5 * fitK, ink));
  if (centerPt && spec.center) {
    const name = spec.center.name.trim();
    if (name) {
      let dir: Pt = [0, 1];
      if (spokeEnds.length) {
        const angleOf = (u: Pt) => Math.atan2(u[1], u[0]);
        const rays = spokeEnds.map((e) => unit(sub(e, centerPt))).sort((u, w) => angleOf(u) - angleOf(w));
        let widest = -1;
        rays.forEach((u, i) => {
          const w = rays[(i + 1) % rays.length] ?? u;
          const gap = rays.length === 1 ? 2 * Math.PI : (angleOf(w) - angleOf(u) + 2 * Math.PI) % (2 * Math.PI);
          const mid2 = rays.length === 1 ? mul(u, -1) : mul(add(u, w), gap > Math.PI ? -1 : 1);
          if (gap > widest + 1e-9) { widest = gap; dir = len(mid2) < 1e-6 ? perp(u) : unit(mid2); }
        });
      }
      place("o", pretty(name), add(centerPt, mul(dir, 7 + reachEst(name, NAME_FS, dir))), dir, perp(dir), 0, NAME_FS);
    }
  }
  return { svg: out.join("") + labelOut.join(""), placed: placed.map((l) => ({ part: l.part, x: l.x, y: l.y })) };
}
// Height/diagonal label length: use typed when present, else the true length in caller units passed via spec sides? lengthFig supplied by caller through closure below.
function lineHeightLabel(spec: ShapePxSpec, h: { label: LineLabelSpec }, fromPt: Pt, toPt: Pt): string | null {
  void spec;
  if (h.label.mode === "text") return pretty(h.label.text).trim() ? pretty(h.label.text) : null;
  if (h.label.mode !== "measure") return null;
  if (h.label.typed) return pretty(h.label.typed);
  // Fallback: caller sets typed for true lengths (heights/diagonals in shape wrappers); here use pixel length as last resort is avoided by wrappers.
  void fromPt; void toPt;
  return null;
}
function turnedPt(at: Pt, flip: boolean, rotateDeg: number): Pt {
  let x = at[0], y = at[1];
  if (flip) x = -x;
  const turn = rotateDeg * RAD;
  return [x * Math.cos(turn) - y * Math.sin(turn), -(x * Math.sin(turn) + y * Math.cos(turn))];
}
interface ShapeWrapOpts {
  ids: string[]; names: Record<string, string>; corners: Record<string, Pt>;
  angles: Record<string, number>; sides: Record<string, number>; sized: boolean;
  labels: Record<string, LabelSpec>; arcs: Record<string, number>; ticks: Record<string, number>;
  arrows?: Record<string, number>; heights?: HeightSpec[]; diagonals?: DiagSpec[];
  crossName?: string; center?: { at: Pt; dot: boolean; name: string } | null; spokes?: SpokeSpec[];
  fitPts?: Pt[]; unit: string; roundPlaces: number; square: boolean;
  flip: boolean; rotate: number; movedRaw: unknown; labelScale: number;
  pal: StemFigurePalette; W: number; H: number;
  figScale?: number; // figure units per px inverse: px per figure unit, for line lengths (heights/diagonals measured)
}
function shapeWrap(o: ShapeWrapOpts): { svg: string; P: Record<string, Pt>; scale: number; mapPt: (p: Pt) => Pt } {
  const turnedCorners: Record<string, Pt> = {};
  for (const id of o.ids) turnedCorners[id] = turnedPt(o.corners[id] ?? [0, 0], o.flip, o.rotate);
  const extra: Pt[] = (o.fitPts ?? []).map((p) => turnedPt(p, o.flip, o.rotate));
  const centerTurned = o.center ? turnedPt(o.center.at, o.flip, o.rotate) : null;
  const allPts: Pt[] = [...o.ids.map((id) => turnedCorners[id] ?? [0, 0]), ...extra];
  if (centerTurned) allPts.push(centerTurned);
  const pad = clamp(Math.min(o.W, o.H) * 0.1, 16, 34);
  const map0 = fitMap(allPts, o.W, o.H, pad);
  const xs = allPts.map((p) => p[0]), ys = allPts.map((p) => p[1]);
  const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
  const scale = Math.min(Math.max(10, o.W - 2 * pad) / Math.max(spanX, 1e-9), Math.max(10, o.H - 2 * pad) / Math.max(spanY, 1e-9));
  const mapPt = (p: Pt): Pt => map0(turnedPt(p, o.flip, o.rotate));
  const P: Record<string, Pt> = {};
  for (const id of o.ids) P[id] = mapPt(o.corners[id] ?? [0, 0]);
  // Fill typed lengths for heights/diagonals/spokes labelContent fallback: pixel length / scale = figure length.
  const heights = (o.heights ?? []).map((h) => {
    const from = P[h.from] ?? [0, 0];
    const a = P[h.onto[0]] ?? [0, 0], b = P[h.onto[1]] ?? [0, 0];
    const dir = sub(b, a);
    const t = dot(sub(from, a), dir) / (dot(dir, dir) || 1);
    const ft = add(a, mul(dir, t));
    const figLen = len(sub(from, ft)) / (scale || 1);
    return { ...h, label: { ...h.label, typed: h.label.typed || (h.label.mode === "measure" ? roundTo(figLen, o.roundPlaces) + (o.unit.trim() ? ` ${o.unit.trim().slice(0, 40)}` : "") : "") } };
  });
  const diagonals = (o.diagonals ?? []).map((d) => {
    const figLen = len(sub(P[d.ends[1]] ?? [0, 0], P[d.ends[0]] ?? [0, 0])) / (scale || 1);
    return { ...d, label: { ...d.label, typed: d.label.typed || (d.label.mode === "measure" ? roundTo(figLen, o.roundPlaces) + (o.unit.trim() ? ` ${o.unit.trim().slice(0, 40)}` : "") : "") } };
  });
  const spokes = (o.spokes ?? []).map((sp) => {
    if (!sp.label) return sp;
    const cPt: Pt = centerTurned ? map0(centerTurned) : [0, 0];
    const end = typeof sp.to === "string" ? (P[sp.to] ?? cPt) : midpoint(P[sp.to[0]] ?? cPt, P[sp.to[1]] ?? cPt);
    const figLen = len(sub(end, cPt)) / (scale || 1);
    return { ...sp, label: { ...sp.label, typed: sp.label.typed || (sp.label.mode === "measure" ? roundTo(figLen, o.roundPlaces) + (o.unit.trim() ? ` ${o.unit.trim().slice(0, 40)}` : "") : "") } };
  });
  const res = drawShapePx({
    ids: o.ids, names: o.names, P, angles: o.angles, sides: o.sides, sized: o.sized,
    labels: o.labels, arcs: o.arcs, ticks: o.ticks, arrows: o.arrows, heights, diagonals,
    crossName: o.crossName, center: centerTurned ? { at: mapPt(o.center?.at ?? [0, 0]), dot: o.center?.dot ?? false, name: o.center?.name ?? "" } : null,
    spokes, unit: o.unit, roundPlaces: o.roundPlaces, square: o.square, moved: readMovedMap(o.movedRaw),
    pal: o.pal, W: o.W, H: o.H, labelScale: o.labelScale,
  });
  const hatch = o.pal.shaded
    ? hatchSegsPoly(o.ids.map((id) => { const p = P[id] ?? [0, 0]; return { x: p[0], y: p[1] }; }))
        .map(([x1, y1, x2, y2]) => segP([x1, y1], [x2, y2], o.pal.ink, 1.1, "solid", 0.85)).join("")
    : "";
  return { svg: hatch + res.svg, P, scale, mapPt };
}

// ================= Triangle =================
const TRI_HEIGHTS = ["hA", "hB", "hC"] as const;
const triDefaults: S = {
  nameA: "A", nameB: "B", nameC: "C", A: "24", B: "90", C: "", AB: "12", BC: "", CA: "",
  ALabel: "auto", AText: "", BLabel: "auto", BText: "", CLabel: "auto", CText: "",
  ABLabel: "auto", ABText: "", BCLabel: "text", BCText: "x", CALabel: "auto", CAText: "",
  AArcs: 0, BArcs: 0, CArcs: 0, ABTicks: 0, BCTicks: 0, CATicks: 0,
  hA: false, hAStyle: "dashed", hALabel: "none", hAText: "", hAFoot: "",
  hB: false, hBStyle: "dashed", hBLabel: "none", hBText: "", hBFoot: "",
  hC: false, hCStyle: "dashed", hCLabel: "none", hCText: "", hCFoot: "",
  unit: "", round: 1, square: true, base: "AB", flip: false, rotate: 0, other: false, moved: "", labelSize: "medium",
};
function triLabelMode(s: S, key: string, dflt: string): string {
  const v = s[key];
  if (v == null) return dflt;
  return typeof v === "string" && (LABEL_MODES as readonly string[]).includes(v) ? v : "auto";
}
const triRender: Render = (settings, width, height, pal) => {
  const s = src(settings), d = triDefaults;
  const [W, H] = boxWh(s, width, height);
  const given: Record<string, number | null> = {};
  for (const k of [...TRI_ANGLES, ...TRI_SIDES]) {
    const typed = strVal(s[k], String(d[k] ?? ""), 400).trim();
    given[k] = typed ? measureOf2(typed) : null;
  }
  const solved = solveTrianglePure(given, boolVal(s.other, false)) ?? fallbackTriangle(given);
  const corners = cornersOfTri(strVal(s.base, "AB", 10), solved);
  const labels: Record<string, LabelSpec> = {};
  for (const k of [...TRI_ANGLES, ...TRI_SIDES]) {
    const dfltMode = k === "BC" ? "text" : "auto";
    labels[k] = {
      mode: triLabelMode(s, `${k}Label`, dfltMode),
      text: strVal(s[`${k}Text`], k === "BC" ? "x" : "", 400),
      given: given[k] != null,
      typed: given[k] != null ? strVal(s[k], "", 400) : "",
    };
  }
  const heights: HeightSpec[] = TRI_HEIGHTS.filter((h) => boolVal(s[h], false)).map((h) => {
    const v = (h[1] ?? "A") as string;
    return {
      id: h, from: v, onto: (OPPOSITE[v] ?? "BC").split("") as [string, string],
      style: lineStyleVal(s[`${h}Style`], "dashed"),
      label: { mode: lineModeVal(s[`${h}Label`], "none"), text: strVal(s[`${h}Text`], "", 400) },
      foot: strVal(s[`${h}Foot`], "", 400),
    };
  });
  const names: Record<string, string> = {};
  for (const v of TRI_ANGLES) names[v] = strVal(s[`name${v}`], String(d[`name${v}`] ?? v), 4);
  return shapeWrap({
    ids: [...TRI_ANGLES], names, corners, angles: solved.angles, sides: solved.sides, sized: solved.sized,
    labels,
    arcs: Object.fromEntries(TRI_ANGLES.map((v) => [v, markVal(s[`${v}Arcs`], 0)])),
    ticks: Object.fromEntries(TRI_SIDES.map((sd) => [sd, markVal(s[`${sd}Ticks`], 0)])),
    heights, unit: strVal(s.unit, "", 400), roundPlaces: roundVal(s.round, 1), square: boolVal(s.square, true),
    flip: boolVal(s.flip, false), rotate: clamp180(s.rotate, 0), movedRaw: s.moved, labelScale: labelScaleOf(s.labelSize),
    pal, W, H,
  }).svg;
};

// ================= Quadrilaterals =================
function quadRenderFor(fam: QuadFamily): Render {
  return (settings, width, height, pal) => {
    const s = src(settings);
    const [W, H] = boxWh(s, width, height);
    const kind = oneOf(s.kind, fam.kinds, fam.opens);
    const defs = kind === fam.opens ? fam.defaults : plainQuad(kind);
    const kdef = kindOfQuad(kind);
    // measures (only kind givens kept, upstream tidy)
    const givenRaw: Record<string, string> = {};
    const given: Record<string, number | null> = {};
    for (const m of QMEASURES) {
      const raw = kdef.givens.includes(m) ? strVal(s[m], String(defs[m] ?? ""), 400) : "";
      givenRaw[m] = raw;
      given[m] = raw.trim() ? measureOf2(raw) : null;
    }
    let corners: Record<string, Pt> | null = null;
    let valid = true;
    const gv: Record<string, number> = {};
    for (const m of kdef.givens) {
      const v = given[m];
      const isAng = (QCORNERS as readonly string[]).includes(m);
      if (v == null || !(v > 0) || (isAng && v >= 180)) valid = false;
      gv[m] = v ?? 0;
    }
    if (valid) corners = kdef.corners(gv);
    if (!corners) {
      const fb: Record<string, number> = {};
      for (const m of kdef.givens) fb[m] = measureOf2(kdef.sample[m] ?? "1") ?? 1;
      corners = kdef.corners(fb) ?? { A: [0, 0], B: [10, 0], C: [10, 6], D: [0, 6] };
      for (const m of kdef.givens) given[m] = fb[m] ?? 1;
    }
    const meas = measureQuad(corners);
    const typedFor = (m: string): string => (given[m] != null ? strVal(s[m], String(defs[m] ?? ""), 400) : "");
    const labels: Record<string, LabelSpec> = {};
    for (const p of [...QCORNERS, ...QSIDES]) {
      const same = kdef.equal?.[p];
      labels[p] = {
        mode: modeVal(s[`${p}Label`], String(defs[`${p}Label`] ?? "auto")),
        text: strVal(s[`${p}Text`], String(defs[`${p}Text`] ?? ""), 400),
        given: kdef.givens.includes(p),
        typed: typedFor(same ?? p),
      };
    }
    const base = oneOf(s.base, QBASES, String(defs.base ?? "") as (typeof QBASES)[number]);
    let at: Record<string, Pt> = { ...corners };
    if (base) {
      const p0 = corners[base[0] ?? "A"] ?? [0, 0], q0 = corners[base[1] ?? "B"] ?? [0, 0];
      const turn = -Math.atan2(q0[1] - p0[1], q0[0] - p0[0]);
      const [c, sn] = [Math.cos(turn), Math.sin(turn)];
      at = Object.fromEntries(QCORNERS.map((v) => {
        const [x, y] = [ (corners[v] ?? [0, 0])[0] - p0[0], (corners[v] ?? [0, 0])[1] - p0[1] ];
        return [v, [x * c - y * sn, x * sn + y * c] as Pt];
      })) as Record<string, Pt>;
    }
    const forceNoHeights = fam.heights === false;
    const heights: HeightSpec[] = QHEIGHTS.filter((h) => !forceNoHeights && boolVal(s[h], Boolean(defs[h]))).map((h) => ({
      id: h, from: h[1] ?? "D", onto: ["A", "B"] as [string, string],
      style: lineStyleVal(s[`${h}Style`], String(defs[`${h}Style`] ?? "dashed")),
      label: { mode: lineModeVal(s[`${h}Label`], String(defs[`${h}Label`] ?? "none")), text: strVal(s[`${h}Text`], "", 400), typed: typedFor("h") },
      foot: strVal(s[`${h}Foot`], "", 400),
    }));
    const diagonals: DiagSpec[] = QDIAGONALS.filter((dd) => boolVal(s[dd], Boolean(defs[dd]))).map((dd) => ({
      id: dd, ends: [dd[1] ?? "A", dd[2] ?? "C"] as [string, string],
      style: lineStyleVal(s[`${dd}Style`], "solid"),
      label: { mode: lineModeVal(s[`${dd}Label`], String(defs[`${dd}Label`] ?? "none")), text: strVal(s[`${dd}Text`], "", 400) },
    }));
    const names: Record<string, string> = {};
    for (const v of QCORNERS) names[v] = strVal(s[`name${v}`], String(defs[`name${v}`] ?? v), 4);
    return shapeWrap({
      ids: [...QCORNERS], names, corners: at, angles: meas.angles, sides: meas.sides, sized: true,
      labels,
      arcs: Object.fromEntries(QCORNERS.map((v) => [v, markVal(s[`${v}Arcs`], 0)])),
      ticks: Object.fromEntries(QSIDES.map((sd) => [sd, markVal(s[`${sd}Ticks`], Number(defs[`${sd}Ticks`] ?? 0))])),
      arrows: Object.fromEntries(QSIDES.map((sd) => [sd, markVal(s[`${sd}Arrows`], Number(defs[`${sd}Arrows`] ?? 0))])),
      heights, diagonals, crossName: strVal(s.cross, "", 400),
      unit: strVal(s.unit, "", 400), roundPlaces: roundVal(s.round, 1), square: boolVal(s.square, true),
      flip: boolVal(s.flip, false), rotate: clamp180(s.rotate, 0), movedRaw: s.moved, labelScale: labelScaleOf(s.labelSize),
      pal, W, H,
    }).svg;
  };
}
const rectangleFam = quadFamily(["rectangle", "square"], "rectangle", {}, false);
const parallelogramFam = quadFamily(["parallelogram", "rhombus"], "parallelogram", { ABArrows: 1, CDArrows: 1, BCArrows: 2, DAArrows: 2 });
const trapezoidFam = quadFamily(["trapezoid", "isosceles-trapezoid", "right-trapezoid"], "right-trapezoid", { BCLabel: "text", BCText: "x", ABArrows: 1, CDArrows: 1 });
const kiteFam = quadFamily(["kite"], "kite", { ABTicks: 1, BCTicks: 1, CDTicks: 2, DATicks: 2 });

// ================= Regular polygon =================
const regPolyDefaults: S = {
  n: 6, sizeBy: "side", size: "8", sideLabel: "auto", sideText: "", sideTicks: 0,
  angleLabel: "none", angleText: "", angleArcs: 0, letters: false, dot: true, centerName: "",
  apothem: true, apothemStyle: "dashed", apothemLabel: "text", apothemText: "a",
  radius: false, radiusStyle: "dashed", radiusLabel: "none", radiusText: "", radii: false,
  unit: "", round: 1, square: true, rotate: 0, moved: "", labelSize: "medium",
};
const regPolyRender: Render = (settings, width, height, pal) => {
  const s = src(settings);
  const [W, H] = boxWh(s, width, height);
  const n = clamp(Math.round(num(s.n, 6, -99, 99)), 3, 20);
  const sizeBy = oneOf(s.sizeBy, ["side", "radius", "apothem"] as const, "side");
  let v = measureOf2(strVal(s.size, "8", 400));
  if (v == null || v <= 0) v = 8;
  const halfA = Math.PI / n;
  const sideLen = sizeBy === "side" ? v : sizeBy === "radius" ? 2 * v * Math.sin(halfA) : 2 * v * Math.tan(halfA);
  const radius = sideLen / (2 * Math.sin(halfA));
  const interior = (180 * (n - 2)) / n;
  const ids = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
  const step = (2 * Math.PI) / n;
  const start = -Math.PI / 2 - step / 2;
  const corners: Record<string, Pt> = {};
  ids.forEach((id, i) => { corners[id] = [radius * Math.cos(start + i * step), radius * Math.sin(start + i * step)]; });
  const sidesRec: Record<string, number> = {};
  for (let i = 0; i < n; i++) sidesRec[`${ids[i] ?? "A"}${ids[(i + 1) % n] ?? "B"}`] = sideLen;
  const typed = (by: string): string => (sizeBy === by ? strVal(s.size, "8", 400) : "");
  const spokes: SpokeSpec[] = [];
  if (boolVal(s.apothem, true)) spokes.push({ id: "apothem", to: ["A", "B"], style: lineStyleVal(s.apothemStyle, "dashed"), label: { mode: lineModeVal(s.apothemLabel, "text"), text: strVal(s.apothemText, "a", 400), typed: typed("apothem") } });
  if (boolVal(s.radius, false)) spokes.push({ id: "radius", to: "B", style: lineStyleVal(s.radiusStyle, "dashed"), label: { mode: lineModeVal(s.radiusLabel, "none"), text: strVal(s.radiusText, "", 400), typed: typed("radius") } });
  if (boolVal(s.radii, false)) for (const id of ids) if (!(boolVal(s.radius, false) && id === "B")) spokes.push({ id: `r${id}`, to: id, style: lineStyleVal(s.radiusStyle, "dashed"), label: null });
  const labels: Record<string, LabelSpec> = {
    AB: { mode: modeVal(s.sideLabel, "auto"), text: strVal(s.sideText, "", 400), given: sizeBy === "side", typed: typed("side") },
    A: { mode: modeVal(s.angleLabel, "none"), text: strVal(s.angleText, "", 400), given: false, typed: "" },
  };
  const names: Record<string, string> = {};
  for (const id of ids) names[id] = boolVal(s.letters, false) ? id : "";
  return shapeWrap({
    ids, names, corners,
    angles: Object.fromEntries(ids.map((id) => [id, interior])),
    sides: sidesRec, sized: true, labels,
    arcs: Object.fromEntries(ids.map((id) => [id, markVal(s.angleArcs, 0)])),
    ticks: Object.fromEntries(Object.keys(sidesRec).map((sd) => [sd, markVal(s.sideTicks, 0)])),
    center: { at: [0, 0], dot: boolVal(s.dot, true), name: strVal(s.centerName, "", 4) },
    spokes, unit: strVal(s.unit, "", 400), roundPlaces: roundVal(s.round, 1), square: boolVal(s.square, true),
    flip: false, rotate: clamp180(s.rotate, 0), movedRaw: s.moved, labelScale: labelScaleOf(s.labelSize),
    pal, W, H,
  }).svg;
};

// ---- angle marks / sectors in px coords ----
function arcFromToPx(v: Pt, e1: Pt, e2: Pt, r: number, sweep: number, large: boolean): string {
  const p = add(v, mul(unit(e1), r)), q = add(v, mul(unit(e2), r));
  return `M${F(p[0])},${F(p[1])} A${F(r)},${F(r)} 0 ${large ? 1 : 0} ${sweep} ${F(q[0])},${F(q[1])}`;
}
function sectorPx(v: Pt, e1: Pt, e2: Pt, r: number, sweep: number, large: boolean): string {
  const p = add(v, mul(unit(e1), r)), q = add(v, mul(unit(e2), r));
  return `M${F(v[0])},${F(v[1])} L${F(p[0])},${F(p[1])} A${F(r)},${F(r)} 0 ${large ? 1 : 0} ${sweep} ${F(q[0])},${F(q[1])} Z`;
}
function angleMarkPx(v: Pt, e1: Pt, e2: Pt, measure: number, mark: string, sweep: number, large: boolean, fitK: number, pal: StemFigurePalette): { svg: string; outer: number } {
  const ink = inkOf(pal);
  const right = Math.abs(measure - 90) < 1e-4;
  if (mark === "right" && right) {
    const q = 13 * fitK;
    const pts: Pt[] = [add(v, mul(unit(e1), q)), add(v, add(mul(unit(e1), q), mul(unit(e2), q))), add(v, mul(unit(e2), q))];
    return { svg: polylineP(pts, ink, 1.6), outer: q * Math.SQRT2 };
  }
  const count = mark === "right" ? 1 : mark === "1" ? 1 : mark === "2" ? 2 : mark === "3" ? 3 : 0;
  if (!count) return { svg: "", outer: 0 };
  const r0 = 20 * fitK;
  let svg = "";
  for (let i = 0; i < count; i++) svg += `<path d="${arcFromToPx(v, e1, e2, r0 + i * 4.5 * fitK, sweep, large)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`;
  return { svg, outer: r0 + (count - 1) * 4.5 * fitK };
}
const shadeFill = (pal: StemFigurePalette, idx: number): string => (pal.mode === "print" ? pal.ink : seriesPaint(pal, idx));
const validAngleStyle = (raw: unknown): { label: string; text: string; mark: string; shade: number } => {
  const a = raw && typeof raw === "object" ? (raw as S) : {};
  const sh = Math.round(num(a.shade, 0, -9, 99));
  return {
    label: angleLabelVal(a.label, "none"),
    text: strVal(a.text, "", 40),
    mark: angleMarkVal(a.mark, "none"),
    shade: sh >= 0 && sh <= 4 ? sh : 0,
  };
};
const ANGLE_DEFAULT_STYLE = { label: "none", text: "", mark: "none", shade: 0 };

// ================= Angles =================
const anglesDefaults: S = {
  rays: [
    { id: "r1", direction: "0", twoSided: false, startCap: "triangle", endCap: "triangle", style: "solid" },
    { id: "r2", direction: "60", twoSided: false, startCap: "triangle", endCap: "triangle", style: "solid" },
  ],
  angles: { "r1+~r2+": { label: "measure", text: "", mark: "1", shade: 0 } },
  points: {}, turn: 0, round: 1, labelSize: "medium",
};
const anglesRender: Render = (settings, width, height, pal) => {
  const s = src(settings), d = anglesDefaults;
  const [W, H] = boxWh(s, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 28);
  const roundPlaces = roundVal(s.round, 1);
  const turnDeg = clamp180(s.turn, 0);
  // clean rays
  const rawRays = list(s.rays, 6);
  const raySrc = rawRays.length ? rawRays : (d.rays as unknown[]);
  type RayC = { id: string; direction: string; twoSided: boolean; startCap: string; endCap: string; style: string };
  const used = new Set<string>();
  let nextId = 1 + Math.max(1, ...raySrc.map((r) => { const o = r && typeof r === "object" ? (r as S) : {}; const id = /^r\d{1,3}$/.test(String(o.id ?? "")) ? String(o.id) : ""; return Number(id.slice(1)) || 0; }));
  const rays: RayC[] = raySrc.slice(0, 6).map((r, i) => {
    const o = r && typeof r === "object" ? (r as S) : {};
    let id = i === 0 ? "r1" : /^r\d{1,3}$/.test(String(o.id ?? "")) ? String(o.id) : "";
    if (!id || used.has(id) || (i > 0 && id === "r1")) id = `r${nextId++}`;
    used.add(id);
    return {
      id, direction: i === 0 ? "0" : strVal(o.direction, "", 20),
      twoSided: boolVal(o.twoSided, false),
      startCap: capVal(o.startCap, "triangle"), endCap: capVal(o.endCap, "triangle"),
      style: lineStyleVal(o.style, "solid"),
    };
  });
  if (!rays.length) rays.push({ id: "r1", direction: "0", twoSided: false, startCap: "triangle", endCap: "triangle", style: "solid" });
  // points
  const pointsRec: Record<string, string> = Object.create(null) as Record<string, string>;
  const rawPoints = s.points && typeof s.points === "object" ? (s.points as S) : {};
  const byId = new Map(rays.map((r) => [r.id, r]));
  for (const [key, val] of Object.entries(rawPoints).slice(0, 512)) {
    if (!/^(v|r\d+:(start|end))$/.test(key)) continue;
    const [id, end] = key.split(":");
    const ray = id ? byId.get(id) : undefined;
    if (key !== "v" && !(ray && (end === "end" || ray.twoSided))) continue;
    pointsRec[key] = cleanName(val, "");
  }
  // angles styles
  const angleStyles: Record<string, ReturnType<typeof validAngleStyle>> = Object.create(null) as Record<string, ReturnType<typeof validAngleStyle>>;
  const rawAngles = s.angles && typeof s.angles === "object" ? (s.angles as S) : {};
  const halfOk = (h: string): boolean => { const r = byId.get(h.slice(0, -1)); return !!r && (h.endsWith("+") || r.twoSided); };
  for (const [key, val] of Object.entries(rawAngles).slice(0, 512)) {
    if (!/^r\d+[+-]~r\d+[+-]$/.test(key)) continue;
    const sides2 = key.split("~");
    if (sides2[0] === sides2[1] || !sides2.every(halfOk)) continue;
    const st = validAngleStyle(val);
    if (st.label !== "none" || st.mark !== "none" || st.shade || st.text) angleStyles[key] = st;
  }
  // read rays (directions, clashes dropped)
  const around = (deg: number): number => ((deg % 360) + 360) % 360;
  const taken: number[] = [];
  const clash = (deg: number): boolean => taken.some((t) => Math.abs(around(deg - t + 180) - 180) < 1e-6);
  const read: Array<{ ray: RayC; theta: number }> = [];
  for (const ray of rays) {
    let theta: number;
    if (ray.id === "r1") theta = 0;
    else {
      const v2 = measureOf2(ray.direction.trim());
      if (v2 == null || v2 < 0 || v2 >= 360) continue;
      theta = v2;
    }
    if (clash(theta) || (ray.twoSided && clash(theta + 180))) continue;
    taken.push(theta);
    if (ray.twoSided) taken.push(around(theta + 180));
    read.push({ ray, theta });
  }
  if (!read.length) read.push({ ray: rays[0] ?? { id: "r1", direction: "0", twoSided: false, startCap: "triangle", endCap: "triangle", style: "solid" }, theta: 0 });
  const halves = read.flatMap(({ ray, theta }) => [
    { half: `${ray.id}+`, ray, theta },
    ...(ray.twoSided ? [{ half: `${ray.id}-`, ray, theta: around(theta + 180) }] : []),
  ]).sort((a, b) => a.theta - b.theta);
  const turnRad = turnDeg * RAD;
  const toward = (deg: number): Pt => { const a = deg * RAD + turnRad; return [Math.cos(a), -Math.sin(a)]; };
  const unitPts: Pt[] = [[0, 0], ...halves.map((h) => toward(h.theta))];
  const mapF = fitMap(unitPts, W, H, clamp(Math.min(W, H) * 0.11, 18, 36));
  const V = mapF([0, 0]);
  const tipOf = (deg: number): Pt => mapF(toward(deg));
  const gaps = halves.length < 2 ? [] : halves.map((h, i) => {
    const nxt = halves[(i + 1) % halves.length] ?? h;
    const measure = around(nxt.theta - h.theta);
    return { key: `${h.half}~${nxt.half}`, from: h, to: nxt, measure, mid: toward(h.theta + measure / 2) };
  });
  const ink = inkOf(pal);
  const out: string[] = [];
  const placed: Array<{ x: number; y: number; txt: string; size: number }> = [];
  const putText = (txt: string, c: Pt, size: number, anchor = "middle") => {
    if (!txt) return;
    placed.push({ x: c[0], y: c[1], txt, size });
    out.push(textAt(txt, c[0], c[1] + size * 0.35, pal, W, H, { size, anchor }));
  };
  // vertex point first
  if (Object.hasOwn(pointsRec, "v")) {
    out.push(dotP(V, 3.5 * fitK, ink));
    const name = (pointsRec.v ?? "").trim();
    if (name && gaps.length) {
      const free = gaps.filter((g) => (angleStyles[g.key] ?? ANGLE_DEFAULT_STYLE).label === "none");
      const widest = (free.length ? free : gaps).reduce((a, b) => (b.measure > a.measure + 1e-9 ? b : a), gaps[0]!);
      const dirPx = unitPaintDir(widest.mid, turnRad);
      const c = add(V, mul([dirPx[0], dirPx[1]], 8 + reachEst(name, NAME_FS, [dirPx[0], dirPx[1]])));
      putText(pretty(name), c, NAME_FS);
    }
  }
  // angle shades/marks/labels
  for (const g of gaps) {
    const style = angleStyles[g.key] ?? ANGLE_DEFAULT_STYLE;
    const eFrom = toward(g.from.theta), eTo = toward(g.to.theta);
    const radius = 40 * fitK;
    const large = g.measure > 180;
    // px sweep for CCW math gap is 0 (delta_px negative); large when reflex
    if (style.shade) {
      const d = sectorPx(V, eFrom, eTo, radius, 0, large);
      out.push(`<path d="${d}" ${paintChunk("fill", shadeFill(pal, style.shade))} fill-opacity="${pal.mode === "print" ? "0.14" : "0.3"}" stroke="none" />`);
    }
    const mk = angleMarkPx(V, eFrom, eTo, g.measure, style.mark, 0, large, fitK, pal);
    if (mk.svg && style.mark !== "none") out.push(mk.svg);
    // auto right square when mark right handled above; label
    let txt: string | null = null;
    if (style.label === "text") txt = pretty(style.text).trim() ? pretty(style.text) : null;
    else if (style.label === "measure") txt = `${roundTo(g.measure, roundPlaces)}°`;
    if (txt) {
      const midDir = toward(g.from.theta + g.measure / 2);
      const half = g.measure < 180 ? Math.sin((g.measure * RAD) / 2) || 1e-6 : 1;
      const toSide = g.measure < 180 ? Math.max(reachEst(txt, FS, perp(midDir)) + 3) / half : 0;
      let dist = Math.max(mk.outer + 5 + reachEst(txt, FS, midDir), toSide, 12 + reachEst(txt, FS, midDir));
      for (let k2 = 0; k2 < 12; k2++) {
        const c = add(V, mul(midDir, dist));
        if (!placed.some((l) => Math.abs(l.x - c[0]) < (estW(l.txt, l.size) + estW(txt, FS)) / 2 + 3 && Math.abs(l.y - c[1]) < (l.size + FS) / 2 + 2)) break;
        dist += 4;
      }
      putText(txt, add(V, mul(midDir, dist)), FS);
    }
  }
  // segments + caps
  for (const { ray, theta } of read) {
    const back = ray.twoSided ? tipOf(theta + 180) : V;
    const tip = tipOf(theta);
    let a = back, b = tip;
    const endsCfg: Array<[string, Pt, Pt]> = [[ray.twoSided ? ray.startCap : "none", back, tip], [ray.endCap, tip, back]];
    const drawnEnds: Pt[] = [];
    endsCfg.forEach(([cap, tipEnd, fromEnd], idx) => {
      const d = unit(sub(tipEnd, fromEnd));
      const headLen = 12 * fitK, headW = 5.5 * fitK;
      if (cap === "triangle") out.push(polygonP(headPoly(tipEnd, d, headLen, headW), ink));
      else if (cap === "line") out.push(polylineP(headPoly(tipEnd, d, headLen, headW), ink, 2));
      else if (cap === "circle") out.push(dotP(tipEnd, 3.5 * fitK, ink));
      drawnEnds[idx] = cap === "triangle" ? add(tipEnd, mul(d, -headLen * 0.6)) : cap === "line" ? add(tipEnd, mul(d, -1.1)) : tipEnd;
    });
    a = drawnEnds[0] ?? back; b = drawnEnds[1] ?? tip;
    out.push(segP(a, b, ink, 2.2, ray.style));
  }
  // end points
  for (const h of halves) {
    const key = `${h.ray.id}:${h.half.endsWith("+") ? "end" : "start"}`;
    if (!Object.hasOwn(pointsRec, key)) continue;
    const d = toward(h.theta);
    const p = add(V, mul(d, len(sub(tipOf(h.theta), V)) * 0.82));
    out.push(dotP(p, 3.5 * fitK, ink));
    const name = (pointsRec[key] ?? "").trim();
    if (name) {
      const n1 = perp(d);
      const cands = [n1, mul(n1, -1)].map((o) => add(p, mul(o, 8 + reachEst(name, NAME_FS, o))));
      const c = cands.find((cc) => cc[0] >= 6 && cc[0] <= W - 6 && cc[1] >= 10 && cc[1] <= H - 4) ?? cands[0] ?? p;
      putText(pretty(name), c ?? p, NAME_FS);
    }
  }
  return out.join("");
};
function unitPaintDir(midUnit: Pt, _turnRad: number): Pt { return unit(midUnit); }

// ================= Parallel lines =================
const parallelDefaults: S = {
  parallels: [
    { id: "p1", name: "m", startCap: "triangle", endCap: "triangle", arrows: 1, style: "solid" },
    { id: "p2", name: "n", startCap: "triangle", endCap: "triangle", arrows: 1, style: "solid" },
  ],
  transversals: [{ id: "t1", name: "t", startCap: "triangle", endCap: "triangle", arrows: 0, style: "solid", angle: "65", pos: 0 }],
  angles: {}, points: {}, turn: 0, round: 1, labelSize: "medium",
};
const parallelRender: Render = (settings, width, height, pal) => {
  const s = src(settings), d = parallelDefaults;
  const [W, H] = boxWh(s, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 28);
  const roundPlaces = roundVal(s.round, 1);
  const turnDeg = clamp180(s.turn, 0);
  type LineC = { id: string; name: string; startCap: string; endCap: string; arrows: number; style: string; angle?: string; pos?: number };
  const cleanLine = (r: unknown, prefix: string): LineC => {
    const o = r && typeof r === "object" ? (r as S) : {};
    return {
      id: /^p\d{1,3}$/.test(String(o.id ?? "")) && prefix === "p" ? String(o.id) : /^t\d{1,3}$/.test(String(o.id ?? "")) && prefix === "t" ? String(o.id) : "",
      name: cleanName(o.name, ""), startCap: capVal(o.startCap, "triangle"), endCap: capVal(o.endCap, "triangle"),
      arrows: markVal(o.arrows, 0), style: lineStyleVal(o.style, "solid"),
    };
  };
  const withIds = (lines: LineC[], prefix: string): LineC[] => {
    const used2 = new Set<string>();
    let nxt = 1 + Math.max(0, ...lines.map((l) => Number(l.id.slice(1)) || 0));
    return lines.map((l) => { const id = l.id && !used2.has(l.id) ? l.id : `${prefix}${nxt++}`; used2.add(id); return { ...l, id }; });
  };
  let parallels = list(s.parallels, 6).map((r) => cleanLine(r, "p"));
  if (!parallels.length) parallels = list(d.parallels, 6).map((r) => cleanLine(r, "p"));
  const transversals: LineC[] = list(s.transversals, 6).map((r) => {
    const o = r && typeof r === "object" ? (r as S) : {};
    return { ...cleanLine(r, "t"), angle: strVal(o.angle, "", 20), pos: clamp(Math.round(num(o.pos, 0, -20, 20) * 100) / 100, -20, 20) };
  });
  const pars = withIds(parallels, "p");
  const trans = withIds(transversals.length ? transversals : [], "t");
  const allLines = [...pars, ...trans];
  const idSet = new Set(allLines.map((l) => l.id));
  const knownKey = (key: string): boolean => { const ids2 = key.match(/[pt]\d+/g) ?? []; return ids2.length >= 1 && ids2.every((id) => idSet.has(id)); };
  const angleStyles: Record<string, ReturnType<typeof validAngleStyle>> = Object.create(null) as Record<string, ReturnType<typeof validAngleStyle>>;
  const rawAngles = s.angles && typeof s.angles === "object" ? (s.angles as S) : {};
  for (const [key, val] of Object.entries(rawAngles).slice(0, 512)) {
    if (!/^[pt]\d+[+-]~[pt]\d+[+-]$/.test(key) || !knownKey(key)) continue;
    const st = validAngleStyle(val);
    if (st.label !== "none" || st.mark !== "none" || st.shade || st.text) angleStyles[key] = st;
  }
  const pointsRec: Record<string, string> = Object.create(null) as Record<string, string>;
  const rawPoints = s.points && typeof s.points === "object" ? (s.points as S) : {};
  for (const [key, val] of Object.entries(rawPoints).slice(0, 512)) {
    if (!/^([pt]\d+(\.[pt]\d+)+|[pt]\d+:(start|end))$/.test(key) || !knownKey(key)) continue;
    pointsRec[key] = cleanName(val, "");
  }
  // geometry in math coords (y up): parallels y=-j, transversals through (pos,0) at angle
  type Geo = { id: string; kind: "p" | "t"; line: LineC; at: Pt; d: Pt };
  const geos: Geo[] = pars.map((p, j) => ({ id: p.id, kind: "p" as const, line: p, at: [0, -j], d: [1, 0] }));
  for (const t of trans) {
    const v2 = measureOf2((t.angle ?? "").trim());
    if (v2 == null || v2 < 10 || v2 > 170) continue;
    geos.push({ id: t.id, kind: "t", line: t, at: [t.pos ?? 0, 0], d: [Math.cos(v2 * RAD), Math.sin(v2 * RAD)] });
  }
  const Pcount = Math.max(1, pars.length);
  const margin = Pcount > 1 ? 0.9 : 1.3;
  const yLo = -(Pcount - 1) - margin, yHi = margin;
  const found: Array<{ at: Pt; ids: Set<string> }> = [];
  for (let i = 0; i < geos.length; i++) for (let j = i + 1; j < geos.length; j++) {
    const a = geos[i]!, b = geos[j]!;
    const k = cross(a.d, b.d);
    if (Math.abs(k) < 1e-9) continue;
    const at = add(a.at, mul(a.d, cross(sub(b.at, a.at), b.d) / k));
    if (at[1] < yLo + margin * 0.2 || at[1] > yHi - margin * 0.2) continue;
    const same = found.find((c) => len(sub(c.at, at)) < 1e-3);
    if (same) { same.ids.add(a.id); same.ids.add(b.id); } else found.push({ at, ids: new Set([a.id, b.id]) });
  }
  const xsF = found.map((c) => c.at[0]);
  let xLo = xsF.length ? Math.min(...xsF) - 0.9 : -1.5;
  let xHi = xsF.length ? Math.max(...xsF) + 0.9 : 1.5;
  if (xHi - xLo < 3) { const midX = (xLo + xHi) / 2; xLo = midX - 1.5; xHi = midX + 1.5; }
  const endsMap = new Map<string, [number, number]>();
  for (const g of geos) {
    let t0 = -Infinity, t1 = Infinity, inside = true;
    for (const [p, dd, lo, hi] of [[g.at[0], g.d[0], xLo, xHi], [g.at[1], g.d[1], yLo, yHi]] as Array<[number, number, number, number]>) {
      if (Math.abs(dd) < 1e-12) { if (p < lo || p > hi) inside = false; continue; }
      const ab = [(lo - p) / dd, (hi - p) / dd].sort((u, v) => u - v);
      t0 = Math.max(t0, ab[0] ?? t0); t1 = Math.min(t1, ab[1] ?? t1);
    }
    if (inside && t1 > t0) endsMap.set(g.id, [t0, t1]);
  }
  const shown = geos.filter((g) => endsMap.has(g.id));
  const pointOn = (g: Geo, t: number): Pt => add(g.at, mul(g.d, t));
  const turnRad = turnDeg * RAD;
  const dirT = ([x, y]: Pt): Pt => [x * Math.cos(turnRad) - y * Math.sin(turnRad), -(x * Math.sin(turnRad) + y * Math.cos(turnRad))];
  const cornerPts = shown.flatMap((g) => (endsMap.get(g.id) ?? [0, 0]).map((t) => dirT(pointOn(g, t))));
  const mapF = fitMap(cornerPts.length ? cornerPts : [[-1, -1], [1, 1]], W, H, clamp(Math.min(W, H) * 0.11, 18, 36));
  const atPx = (p: Pt): Pt => mapF(dirT(p));
  const byIdG = new Map(shown.map((g) => [g.id, g]));
  type Seg = { id: string; kind: string; from: Pt; to: Pt; style: string; line: LineC };
  const segments: Seg[] = shown.map((g) => {
    const [t0, t1] = endsMap.get(g.id) ?? [0, 0];
    return { id: g.id, kind: g.kind, from: atPx(pointOn(g, t0)), to: atPx(pointOn(g, t1)), style: g.line.style, line: g.line };
  });
  const segById = new Map(segments.map((g) => [g.id, g]));
  const ink = inkOf(pal);
  const out: string[] = [];
  const placed: Array<{ x: number; y: number; txt: string; size: number }> = [];
  const putText = (txt: string, c: Pt, size: number) => {
    if (!txt) return;
    placed.push({ x: c[0], y: c[1], txt, size });
    out.push(textAt(txt, c[0], c[1] + size * 0.35, pal, W, H, { size }));
  };
  const overlapsT = (txt: string, size: number, c: Pt): boolean =>
    placed.some((l) => Math.abs(l.x - c[0]) < (estW(l.txt, l.size) + estW(txt, size)) / 2 + 3 && Math.abs(l.y - c[1]) < (l.size + size) / 2 + 2);
  // crossings with angles (px)
  const angleOfPx = (u: Pt): number => Math.atan2(u[1], u[0]);
  interface CrossC { key: string; v: Pt; ids: string[]; angles: Array<{ key: string; e1: Pt; e2: Pt; measure: number; rays: [string, string] }> }
  const crossings: CrossC[] = found.filter((c) => [...c.ids].every((id) => byIdG.has(id))).map((c) => {
    const v = atPx(c.at);
    const rays = [...c.ids].flatMap((id) => {
      const g = byIdG.get(id)!;
      const way = unit(dirT(g.d));
      return [{ ray: `${id}+`, u: way }, { ray: `${id}-`, u: mul(way, -1) }];
    }).sort((a, b) => angleOfPx(a.u) - angleOfPx(b.u));
    const angles = rays.map((r, i) => {
      const nxt = rays[(i + 1) % rays.length] ?? r;
      const sweep = (angleOfPx(nxt.u) - angleOfPx(r.u) + 2 * Math.PI) % (2 * Math.PI);
      const key = [r.ray, nxt.ray].sort().join("~");
      return { key, e1: r.u, e2: nxt.u, measure: sweep / RAD, rays: [r.ray, nxt.ray] as [string, string] };
    });
    return { key: [...c.ids].sort().join("."), v, ids: [...c.ids], angles };
  });
  const rayRoom = (v: Pt, ray: string): number => {
    const g = segById.get(ray.slice(0, -1));
    if (!g) return 0;
    return len(sub(ray.endsWith("+") ? g.to : g.from, v));
  };
  for (const c of crossings) {
    if (!(c.key in pointsRec)) continue;
    out.push(dotP(c.v, 3.5 * fitK, ink));
    const name = (pointsRec[c.key] ?? "").trim();
    if (!name) continue;
    const free = c.angles.filter((a) => (angleStyles[a.key] ?? ANGLE_DEFAULT_STYLE).label === "none");
    const pool = free.length ? free : c.angles;
    const widest = pool.reduce((a, b) => (b.measure > a.measure + 1e-9 ? b : a), pool[0]!);
    const outDir = unit(add(widest.e1, widest.e2));
    putText(pretty(name), add(c.v, mul(outDir, 8 + reachEst(name, NAME_FS, outDir))), NAME_FS);
  }
  for (const g of segments) {
    const name = g.line.name.trim();
    if (!name) continue;
    const outDir = unit(sub(g.to, g.from));
    putText(pretty(name), add(g.to, mul(outDir, 8 + reachEst(name, NAME_FS, outDir))), NAME_FS);
  }
  for (const c of crossings) {
    for (const a of c.angles) {
      const style = angleStyles[a.key] ?? ANGLE_DEFAULT_STYLE;
      const room = 0.4 * Math.min(...a.rays.map((ray) => Math.max(1, rayRoom(c.v, ray))));
      const radius = Math.max(16 * fitK, Math.min(40 * fitK, room));
      const large = cross(a.e1, a.e2) < 0;
      if (style.shade) out.push(`<path d="${sectorPx(c.v, a.e1, a.e2, radius, 1, large)}" ${paintChunk("fill", shadeFill(pal, style.shade))} fill-opacity="${pal.mode === "print" ? "0.14" : "0.3"}" stroke="none" />`);
      const mk = angleMarkPx(c.v, a.e1, a.e2, a.measure, style.mark, 1, large, fitK, pal);
      if (mk.svg && style.mark !== "none") out.push(mk.svg);
      let txt: string | null = null;
      if (style.label === "text") txt = pretty(style.text).trim() ? pretty(style.text) : null;
      else if (style.label === "measure") txt = `${roundTo(a.measure, roundPlaces)}°`;
      if (txt) {
        const mid = unit(add(a.e1, a.e2));
        const half = Math.sin((Math.min(a.measure, 179) * RAD) / 2) || 1e-6;
        const toSide = Math.max(...[a.e1, a.e2].map((e) => (reachEst(txt, FS, perp(e)) + 3) / half));
        let dist = Math.max(mk.outer + 5 + reachEst(txt, FS, mid), toSide, 12 + reachEst(txt, FS, mid));
        for (let k2 = 0; k2 < 12 && overlapsT(txt, FS, add(c.v, mul(mid, dist))); k2++) dist += 4;
        putText(txt, add(c.v, mul(mid, dist)), FS);
      }
    }
  }
  // segments with caps
  const HEAD = 12 * fitK, HEAD_W = 5.5 * fitK;
  for (const g of segments) {
    const endsCfg: Array<[string, Pt, Pt]> = [[g.line.startCap, g.from, g.to], [g.line.endCap, g.to, g.from]];
    const drawnEnds: Pt[] = [];
    endsCfg.forEach(([cap, tipEnd, fromEnd], idx) => {
      const d = unit(sub(tipEnd, fromEnd));
      if (cap === "triangle") out.push(polygonP(headPoly(tipEnd, d, HEAD, HEAD_W), ink));
      else if (cap === "line") out.push(polylineP(headPoly(tipEnd, d, HEAD, HEAD_W), ink, 2));
      else if (cap === "circle") out.push(dotP(tipEnd, 3.5 * fitK, ink));
      drawnEnds[idx] = cap === "triangle" ? add(tipEnd, mul(d, -HEAD * 0.6)) : cap === "line" ? add(tipEnd, mul(d, -1.1)) : tipEnd;
    });
    out.push(segP(drawnEnds[0] ?? g.from, drawnEnds[1] ?? g.to, ink, 2.2, g.style));
  }
  // parallel arrows
  for (const g of segments) {
    const count = g.line.arrows;
    if (!count) continue;
    const d = unit(sub(g.to, g.from));
    const along = crossings.filter((c) => c.ids.includes(g.id)).map((c) => dot(sub(c.v, g.from), d));
    const segLen = len(sub(g.to, g.from));
    const firstAlong = along.length ? Math.min(...along) : segLen;
    let centerDist = clamp(firstAlong / 2, segLen * 0.12, segLen * 0.88);
    const c0 = add(g.from, mul(d, centerDist));
    const tDir = d[0] < -1e-9 || (Math.abs(d[0]) <= 1e-9 && d[1] < 0) ? mul(d, -1) : d;
    const nrm = perp(tDir);
    for (let i = 0; i < count; i++) {
      const c = add(c0, mul(tDir, (i - (count - 1) / 2) * 6 * fitK));
      const tip = add(c, mul(tDir, 4.5 * fitK)), back = add(c, mul(tDir, -4.5 * fitK));
      out.push(polygonP([add(back, mul(nrm, 5 * fitK)), tip, add(back, mul(nrm, -5 * fitK))], ink));
    }
  }
  // end spots
  for (const g of segments) {
    const d = unit(sub(g.to, g.from));
    const segLen = len(sub(g.to, g.from));
    const along = crossings.filter((c) => c.ids.includes(g.id)).map((c) => dot(sub(c.v, g.from), d));
    const first = along.length ? Math.min(...along) : segLen / 2;
    const last = along.length ? Math.max(...along) : segLen / 2;
    const nearSpots = [
      { key: `${g.id}:start`, t: clamp(first * 0.22, 0, segLen) },
      { key: `${g.id}:end`, t: clamp(segLen - (segLen - last) * 0.22, 0, segLen) },
    ];
    for (const sp of nearSpots) {
      if (!(sp.key in pointsRec)) continue;
      const p = add(g.from, mul(d, sp.t));
      out.push(dotP(p, 3.5 * fitK, ink));
      const name = (pointsRec[sp.key] ?? "").trim();
      if (!name) continue;
      const n1 = perp(d);
      const cands = [n1, mul(n1, -1)].map((o) => add(p, mul(o, 8 + reachEst(name, NAME_FS, o))));
      const c = cands.find((cc) => !overlapsT(name, NAME_FS, cc)) ?? cands[0] ?? p;
      putText(pretty(name), c ?? p, NAME_FS);
    }
  }
  return out.join("");
};

// ================= Congruent triangles =================
const CONG_LAYOUTS = ["separate", "shared", "vertical", "parallel", "parallelogram", "overlap", "right"] as const;
const CONG_PAIRS = ["S12", "S23", "S31", "P", "A1", "A2", "A3"] as const;
const CONG_ARROW_PAIRS = ["S12", "S23", "S31", "P"] as const;
const CONG_MEASURES = ["a1", "a2", "a3", "s12", "s23", "s31"] as const;
const CONG_SLOTS = [1, 2, 3, 4, 5, 6] as const;
const CONG_FREE: Record<string, string[]> = {
  separate: [], right: [], shared: ["S31"], vertical: ["A3"], parallel: ["A1", "A2", "A3"],
  parallelogram: ["S23", "A2", "A3"], overlap: ["A1"],
};
const CONG_TRIANGLES: Record<string, [number[], number[]]> = {
  separate: [[0, 1, 2], [3, 4, 5]], right: [[0, 1, 2], [3, 4, 5]],
  shared: [[0, 1, 2], [0, 3, 2]], vertical: [[0, 1, 2], [4, 3, 2]],
  parallel: [[0, 1, 2], [3, 4, 2]], parallelogram: [[0, 1, 3], [2, 3, 1]],
  overlap: [[0, 1, 3], [0, 2, 4]],
};
const CONG_LAYOUT_DEFAULTS: Record<string, S> = {
  separate: { a1: "50", s12: "7", s31: "5", shortcut: "SAS", copyFlip: true },
  right: { a3: "90", s12: "10", s31: "6", shortcut: "HL", copyTurn: 90 },
  shared: { s12: "5", s23: "6", s31: "9", shortcut: "SSS" },
  vertical: { a3: "55", s23: "5", s31: "6", shortcut: "SAS" },
  parallel: { a1: "30", a2: "100", s12: "6", shortcut: "ASA", S12Arrows: 1 },
  parallelogram: { a1: "65", s12: "8", s31: "5", shortcut: "SAS", S12Arrows: 1, S31Arrows: 2 },
  overlap: { a1: "40", s12: "9", s31: "5", shortcut: "SAS" },
};
function congDefaultsBuild(): S {
  const per: S = {};
  for (const k of CONG_MEASURES) per[k] = "";
  per.shortcut = "SAS"; per.free = false;
  for (const p of CONG_PAIRS) { per[`${p}Marks`] = 0; per[`${p}Label1`] = "none"; per[`${p}Text1`] = ""; per[`${p}Label2`] = "none"; per[`${p}Text2`] = ""; }
  for (const p of CONG_ARROW_PAIRS) per[`${p}Arrows`] = 0;
  per.copyFlip = false; per.copyTurn = 0; per.flip = false; per.rotate = 0; per.moved = "";
  const out: S = { layout: "separate", marks: true, square: true, unit: "", round: 1, note: false, labelSize: "medium", ...per, ...(CONG_LAYOUT_DEFAULTS.separate ?? {}) };
  for (const i of CONG_SLOTS) out[`name${i}`] = "ABCDEF"[i - 1] ?? "";
  return out;
}
const congDefaults: S = congDefaultsBuild();
const SIDE_ROLES: Record<string, [number, number]> = { S12: [0, 1], S23: [1, 2], S31: [2, 0] };
const ANGLE_ROLE: Record<string, number> = { A1: 0, A2: 1, A3: 2 };
type CongPart = { kind: "side"; ends: [number, number]; tri: number | null } | { kind: "angle"; at: number; rays: [number, number]; tri: number | null };
type CongPair = { id: string; kind: string; parts: CongPart[]; parallel: boolean };
const rotatePt = (p: Pt, deg: number): Pt => { const c = Math.cos(deg * RAD), sn = Math.sin(deg * RAD); return [p[0] * c - p[1] * sn, p[0] * sn + p[1] * c]; };
function congAlign(pts: Pt[], i: number, j: number, up = true): Pt[] {
  const turn = -Math.atan2((pts[j] ?? [0, 0])[1] - (pts[i] ?? [0, 0])[1], (pts[j] ?? [0, 0])[0] - (pts[i] ?? [0, 0])[0]) / RAD;
  const out2 = pts.map((p) => rotatePt(sub(p, pts[i] ?? [0, 0]), turn));
  const k = 3 - i - j;
  return ((out2[k] ?? [0, 0])[1] > 0) === up ? out2 : out2.map(([x, y]) => [x, -y] as Pt);
}
function congAim(pts: Pt[], i: number, j: number, dir: Pt, side: number): Pt[] {
  const k = 3 - i - j;
  const middle2 = add(unit(sub(pts[j] ?? [0, 0], pts[i] ?? [0, 0])), unit(sub(pts[k] ?? [0, 0], pts[i] ?? [0, 0])));
  const turn = (Math.atan2(dir[1], dir[0]) - Math.atan2(middle2[1], middle2[0])) / RAD;
  const out2 = pts.map((p) => rotatePt(sub(p, pts[i] ?? [0, 0]), turn));
  if (Math.sign(cross(dir, out2[j] ?? [0, 0])) === side) return out2;
  const d = unit(dir);
  return out2.map((p) => sub(mul(d, 2 * dot(p, d)), p));
}
function congBesides(first: Pt[], flipC: boolean, turnC: number): Pt[] {
  const g = mul(first.reduce<Pt>((m, p) => add(m, p), [0, 0]), 1 / Math.max(1, first.length));
  let second = first.map((p) => { const q = sub(p, g); return rotatePt(flipC ? [-q[0], q[1]] : q, turnC); });
  const bounds = (pts: Pt[]) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])) });
  const a = bounds(first), b = bounds(second);
  const gap = 0.4 * Math.max(a.x1 - a.x0, a.y1 - a.y0);
  const shift: Pt = [a.x1 + gap - b.x0, (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2];
  second = second.map((p) => add(p, shift));
  return second;
}
function congPlacePoints(layout: string, angles: number[], sides: Record<string, number>, copyFlip: boolean, copyTurn: number): Array<Pt | null> {
  const base: Pt[] = [[0, 0], [sides.S12 ?? 7, 0], mul([Math.cos((angles[0] ?? 50) * RAD), Math.sin((angles[0] ?? 50) * RAD)], sides.S31 ?? 5)];
  switch (layout) {
    case "right": { const first = congAlign(base, 2, 0); return [...first, ...congBesides(first, copyFlip, copyTurn), null, null].slice(0, 6); }
    case "shared": { const [a, b, c] = congAlign(base, 0, 2); const bb = b ?? [0, 0]; return [a ?? [0, 0], bb, c ?? [0, 0], [bb[0], -bb[1]], null, null]; }
    case "vertical": { const [a, b, c] = congAim(base, 2, 0, [-1, 0], -1); const aa = a ?? [0, 0], bb = b ?? [0, 0]; return [aa, bb, c ?? [0, 0], mul(bb, -1), mul(aa, -1), null]; }
    case "parallel": { const [a, b, c] = congAlign(base, 0, 1, false); const aa = a ?? [0, 0], bb = b ?? [0, 0], cc = c ?? [0, 0]; return [aa, bb, cc, sub(mul(cc, 2), aa), sub(mul(cc, 2), bb), null]; }
    case "parallelogram": { const [a, b, d] = congAlign(base, 0, 1); const aa = a ?? [0, 0], bb = b ?? [0, 0], dd = d ?? [0, 0]; return [aa, bb, sub(add(bb, dd), aa), dd, null, null]; }
    case "overlap": { const [a, b, d] = congAim(base, 0, 1, [0, -1], -1); const aa = a ?? [0, 0], bb = b ?? [0, 0], dd = d ?? [0, 0]; return [aa, bb, mul(unit(dd), sides.S12 ?? 7), dd, mul(unit(bb), sides.S31 ?? 5), null]; }
    default: return [...base, ...congBesides(base, copyFlip, copyTurn)];
  }
}
function congBuildPairs(layout: string, points: Array<Pt | null>): { tris: [number[], number[]]; pairs: CongPair[] } {
  const tris = CONG_TRIANGLES[layout] ?? CONG_TRIANGLES.separate!;
  const pairs: CongPair[] = [];
  const sameSide = (p: CongPart & { kind: "side" }, q: CongPart & { kind: "side" }): boolean =>
    (p.ends[0] === q.ends[0] && p.ends[1] === q.ends[1]) || (p.ends[0] === q.ends[1] && p.ends[1] === q.ends[0]);
  const sidePair = (id: string, first: CongPart & { kind: "side" }, second: CongPart & { kind: "side" }) => {
    if (sameSide(first, second)) { pairs.push({ id, kind: "side", parts: [{ ...first, tri: null }], parallel: false }); return; }
    const p1 = points[first.ends[0]] ?? [0, 0], q1 = points[first.ends[1]] ?? [0, 0];
    const p2 = points[second.ends[0]] ?? [0, 0], q2 = points[second.ends[1]] ?? [0, 0];
    const d = unit(sub(q1, p1));
    const scale = Math.max(len(sub(q1, p1)), len(sub(q2, p2)), 1e-9);
    const parallel = Math.abs(cross(d, unit(sub(q2, p2)))) < 1e-9 && Math.abs(cross(d, sub(p2, p1))) > 1e-6 * scale;
    pairs.push({ id, kind: "side", parts: [first, second], parallel });
  };
  for (const id of ["S12", "S23", "S31"] as const) {
    const [i, j] = SIDE_ROLES[id] ?? [0, 1];
    if (layout === "overlap" && id === "S12") { sidePair("P", { kind: "side", ends: [4, 1], tri: 0 }, { kind: "side", ends: [3, 2], tri: 1 }); continue; }
    sidePair(id, { kind: "side", ends: [tris[0][i] ?? 0, tris[0][j] ?? 1], tri: 0 }, { kind: "side", ends: [tris[1][i] ?? 3, tris[1][j] ?? 4], tri: 1 });
  }
  const raysOf = (a: Extract<CongPart, { kind: "angle" }>): Pt[] => a.rays.map((r) => unit(sub(points[r] ?? [0, 0], points[a.at] ?? [0, 0])));
  const sameAngle = (p: Extract<CongPart, { kind: "angle" }>, q: Extract<CongPart, { kind: "angle" }>): boolean => {
    if (p.at !== q.at) return false;
    const [u1, u2] = raysOf(p), [w1, w2] = raysOf(q);
    const near = (u: Pt, w: Pt): boolean => len(sub(u, w)) < 1e-9;
    return !!u1 && !!u2 && !!w1 && !!w2 && ((near(u1, w1) && near(u2, w2)) || (near(u1, w2) && near(u2, w1)));
  };
  for (const id of ["A1", "A2", "A3"] as const) {
    const i = ANGLE_ROLE[id] ?? 0;
    const angle = (t: number): Extract<CongPart, { kind: "angle" }> => ({ kind: "angle", at: tris[t ? 1 : 0][i] ?? 0, rays: [tris[t ? 1 : 0][(i + 1) % 3] ?? 0, tris[t ? 1 : 0][(i + 2) % 3] ?? 0], tri: t });
    const [f1, f2] = [angle(0), angle(1)];
    pairs.push({ id, kind: "angle", parts: sameAngle(f1, f2) ? [{ ...f1, tri: null }] : [f1, f2], parallel: false });
  }
  return { tris, pairs };
}
function shortcutMarksPure(shortcut: string, layout: string, rightRole: number | null, markFree: boolean): Record<string, number> {
  const free = CONG_FREE[layout] ?? [];
  const NEXT_TO: Record<string, [string, string]> = { A1: ["S12", "S31"], A2: ["S12", "S23"], A3: ["S23", "S31"] };
  const ACROSS: Record<string, string> = { A1: "S23", A2: "S31", A3: "S12" };
  const ENDS2: Record<string, [string, string]> = { S12: ["A1", "A2"], S23: ["A2", "A3"], S31: ["A3", "A1"] };
  const ANGLE_AT = ["A1", "A2", "A3"];
  let options: string[][] = [];
  if (shortcut === "SSS") options = [["S12", "S23", "S31"]];
  else if (shortcut === "SAS") options = ANGLE_AT.map((a) => [NEXT_TO[a]?.[0] ?? "", a, NEXT_TO[a]?.[1] ?? ""]);
  else if (shortcut === "ASA") options = ["S12", "S23", "S31"].map((sd) => [ENDS2[sd]?.[0] ?? "", sd, ENDS2[sd]?.[1] ?? ""]);
  else if (shortcut === "AAS") options = ["S12", "S23", "S31"].flatMap((between) => { const [a, b] = ENDS2[between] ?? ["A1", "A2"]; return [[a, b, ACROSS[a] ?? ""], [a, b, ACROSS[b] ?? ""]] as string[][]; });
  else if (shortcut === "HL") {
    if (rightRole == null) return {};
    const a = ANGLE_AT[rightRole] ?? "A1";
    options = (NEXT_TO[a] ?? []).map((leg) => [leg, ACROSS[a] ?? ""]);
  } else return {};
  if (layout === "overlap") options = options.filter((use) => !use.includes("S12") || use.includes("S31")).map((use) => use.map((p) => (p === "S12" ? "P" : p)));
  if (!options.length) return {};
  const freeCount = (use: string[]): number => use.filter((p) => free.includes(p)).length;
  const best = options.reduce((a, b) => (freeCount(b) > freeCount(a) ? b : a), options[0] ?? []);
  const marks: Record<string, number> = {};
  let ticks = 0, arcs = 0;
  for (const p of best) {
    const n = p.startsWith("A") ? ++arcs : ++ticks;
    if (markFree || !free.includes(p)) marks[p] = n;
  }
  return marks;
}
const CONG_LETTER: Record<string, string> = { S12: "a", S23: "b", S31: "c", P: "p", A1: "a", A2: "b", A3: "c" };
const CONG_MEASURE_OF: Record<string, string> = { A1: "a1", A2: "a2", A3: "a3", S12: "s12", S23: "s23", S31: "s31" };
const congRender: Render = (settings, width, height, pal) => {
  const s = src(settings), d = congDefaults;
  const [W, H] = boxWh(s, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 28);
  const roundPlaces = roundVal(s.round, 1);
  let layout = oneOf(s.layout, CONG_LAYOUTS, "separate");
  const shortcut = oneOf(s.shortcut, ["SSS", "SAS", "ASA", "AAS", "HL", "custom"] as const, "SAS");
  const given: Record<string, number | null> = {};
  for (const k of CONG_MEASURES) {
    const typed = layout === "right" && k === "a3" ? "90" : strVal(s[k], String(d[k] ?? ""), 400).trim();
    given[k] = typed ? measureOf2(typed) : null;
  }
  const solverGiven: Record<string, number | null> = { A: given.a1 ?? null, B: given.a2 ?? null, C: given.a3 ?? null, AB: given.s12 ?? null, BC: given.s23 ?? null, CA: given.s31 ?? null };
  let solved = solveTrianglePure(solverGiven, false);
  if (!solved) {
    const fb: Record<string, number | null> = { A: 50, B: null, C: null, AB: 7, BC: null, CA: 5 };
    solved = solveTrianglePure(fb, false) ?? fallbackTriangle(fb);
  }
  const shapeAngles = [solved.angles.A ?? 60, solved.angles.B ?? 60, solved.angles.C ?? 60];
  const shapeSides: Record<string, number> = { S12: solved.sides.AB ?? 7, S23: solved.sides.BC ?? 7, S31: solved.sides.CA ?? 5 };
  // layout problems -> fall back to separate placement (figure still drawn)
  if (layout === "overlap" && !(shapeSides.S12 !== undefined && (shapeSides.S31 ?? 0) > 0 && shapeSides.S12 > (shapeSides.S31 ?? 0) * (1 + 1e-9))) layout = "separate";
  if (layout === "right" && Math.abs((shapeAngles[2] ?? 0) - 90) > 1e-6) layout = "separate";
  const copyFlip = boolVal(s.copyFlip, layout === "separate");
  const copyTurn = clamp180(s.copyTurn, 0);
  const ptsMath = congPlacePoints(layout, shapeAngles, shapeSides, copyFlip, copyTurn);
  const { tris, pairs } = congBuildPairs(layout, ptsMath);
  const rightRole = (() => { const i = shapeAngles.findIndex((a) => Math.abs(a - 90) < 1e-6); return i < 0 ? null : i; })();
  const marksOn = boolVal(s.marks, true);
  const freeMark = boolVal(s.free, false);
  const marksMap: Record<string, number> = {};
  for (const p of CONG_PAIRS) marksMap[p] = shortcut === "custom" ? markVal(s[`${p}Marks`], 0) : 0;
  if (shortcut !== "custom") Object.assign(marksMap, shortcutMarksPure(shortcut, layout, rightRole, freeMark));
  if (!marksOn) for (const p of CONG_PAIRS) marksMap[p] = 0;
  // transform + fit
  const flipF = boolVal(s.flip, false), rotF = clamp180(s.rotate, 0);
  const turned = ptsMath.map((p) => (p ? turnedPt(p, flipF, rotF) : null));
  const usedSlots = [...new Set(tris.flat())];
  const fitPts: Pt[] = usedSlots.map((i) => turned[i] ?? [0, 0]);
  const mapF = fitMap(fitPts.length ? fitPts : ([[0, 0], [10, 10]] as Pt[]), W, H, clamp(Math.min(W, H) * 0.11, 18, 38));
  const P: Pt[] = turned.map((p) => (p ? mapF(p) : [0, 0]));
  const middles = tris.map((t) => mul(t.reduce<Pt>((m, i) => add(m, P[i] ?? [0, 0]), [0, 0]), 1 / 3));
  const names = CONG_SLOTS.map((i) => strVal(s[`name${i}`], "ABCDEF"[i - 1] ?? "", 4));
  const ink = inkOf(pal);
  const out: string[] = [];
  const moved = readMovedMap(s.moved);
  const placed: Array<{ x: number; y: number; txt: string; size: number }> = [];
  const putText = (txt: string, c: Pt, along: Pt, across: Pt, part: string, size = FS) => {
    if (!txt) return;
    const o = movedOf(moved, part);
    let cc = add(c, add(mul(along, o[0]), mul(across, o[1])));
    cc = [clamp(cc[0], 6, Math.max(6, W - 6)), clamp(cc[1], 10, Math.max(10, H - 4))];
    placed.push({ x: cc[0], y: cc[1], txt, size });
    out.push(textAt(txt, cc[0], cc[1] + size * 0.35, pal, W, H, { size }));
  };
  const measureOfPart = (part: CongPart): number => {
    if (part.kind === "side") return len(sub(ptsMath[part.ends[1]] ?? [0, 0], ptsMath[part.ends[0]] ?? [0, 0]));
    const u = unit(sub(ptsMath[part.rays[0] ?? 0] ?? [0, 0], ptsMath[part.at] ?? [0, 0]));
    const w = unit(sub(ptsMath[part.rays[1] ?? 0] ?? [0, 0], ptsMath[part.at] ?? [0, 0]));
    return Math.acos(clamp(dot(u, w), -1, 1)) / RAD;
  };
  const contentFor = (pair: CongPair, k: number, part: CongPart): string | null => {
    const t = (k + 1) as 1 | 2;
    const measKey = CONG_MEASURE_OF[pair.id] ?? "";
    const typed = measKey ? strVal(s[measKey], "", 400).trim() : "";
    let mode = modeVal(s[`${pair.id}Label${t}`], "none");
    if (mode === "auto") mode = typed ? "measure" : "none";
    if (mode === "text") { const tx = pretty(strVal(s[`${pair.id}Text${t}`], "", 400)); return tx.trim() ? tx : null; }
    if (mode !== "measure") return null;
    const unitText = strVal(s.unit, "", 400).trim() ? ` ${strVal(s.unit, "", 400).trim().slice(0, 40)}` : "";
    if (part.kind === "angle") return pretty(displayTyped(typed, roundPlaces) || roundTo(measureOfPart(part), roundPlaces)) + "°";
    if (!solved?.sized) return null;
    return pretty(displayTyped(typed, roundPlaces) || roundTo(measureOfPart(part), roundPlaces)) + unitText;
  };
  const partId = (pair: CongPair, k: number): string => `${pair.kind === "side" ? "s" : "a"}${CONG_LETTER[pair.id] ?? "x"}${pair.parts.length === 1 || k === 0 ? "x" : "y"}`;
  // triangle edges (unique)
  const edgeSet = new Set<string>();
  for (const t of tris) for (let i = 0; i < 3; i++) {
    const a = t[i] ?? 0, b = t[(i + 1) % 3] ?? 0;
    const key = [a, b].sort((x, y) => x - y).join("-");
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    out.push(segP(P[a] ?? [0, 0], P[b] ?? [0, 0], ink, 2));
  }
  // angles first (arcs/squares/labels), then sides ticks/labels, then names
  for (const pair of pairs.filter((q) => q.kind === "angle")) {
    const count = marksOn ? (marksMap[pair.id] ?? 0) : 0;
    pair.parts.forEach((part, k) => {
      if (part.kind !== "angle") return;
      const v = P[part.at] ?? [0, 0];
      const u1 = unit(sub(P[part.rays[0] ?? 0] ?? [0, 0], v));
      const u2 = unit(sub(P[part.rays[1] ?? 0] ?? [0, 0], v));
      const size = measureOfPart(part);
      const mid = unit(add(u1, u2));
      const txt = contentFor(pair, k, part);
      let outer = 0;
      const room = 30 * fitK;
      if (marksOn && boolVal(s.square, true) && Math.abs(size - 90) < 1e-6) {
        const q = 14 * fitK;
        out.push(polylineP([add(v, mul(u1, q)), add(v, add(mul(u1, q), mul(u2, q))), add(v, mul(u2, q))], ink, 1.6));
        outer = q * Math.SQRT2;
      } else if (txt || count) {
        const r0 = Math.min(24 * fitK, room);
        const cnt = Math.max(1, count);
        for (let i = 0; i < cnt; i++) out.push(`<path d="${arcPathPx(v, u1, u2, r0 + i * 4.5 * fitK)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
        outer = r0 + (cnt - 1) * 4.5 * fitK;
      } else return;
      if (txt) {
        const halfSin = Math.sin((size * RAD) / 2) || 1e-6;
        const dist = Math.max(outer + 5 + reachEst(txt, FS, mid), ...[u1, u2].map((u) => (reachEst(txt, FS, perp(u)) + 3) / halfSin));
        putText(txt, add(v, mul(mid, dist)), mid, perp(mid), partId(pair, k));
      }
    });
  }
  for (const pair of pairs.filter((q) => q.kind === "side")) {
    const count = marksOn ? (marksMap[pair.id] ?? 0) : 0;
    const arrowCount = marksOn && pair.parallel && (CONG_ARROW_PAIRS as readonly string[]).includes(pair.id) ? markVal(s[`${pair.id}Arrows`], 0) : 0;
    pair.parts.forEach((part, k) => {
      if (part.kind !== "side") return;
      const a = P[part.ends[0]] ?? [0, 0], b = P[part.ends[1]] ?? [0, 0];
      const mid = midpoint(a, b);
      const t = unit(sub(b, a));
      let nrm = perp(t);
      if (part.tri === null) { if (nrm[1] > 0) nrm = mul(nrm, -1); }
      else if (dot(nrm, sub(middles[part.tri] ?? mid, mid)) > 0) nrm = mul(nrm, -1);
      const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1);
      const both = !!(count && arrowCount);
      const tickMid = both ? add(mid, mul(way, -(count * 5 * fitK) / 2 - 4 * fitK)) : mid;
      const arrowMid = both ? add(mid, mul(way, (arrowCount * 6 * fitK) / 2 + 4 * fitK)) : mid;
      for (let i = 0; i < count; i++) {
        const c = add(tickMid, mul(t, (i - (count - 1) / 2) * 5 * fitK));
        out.push(segP(add(c, mul(nrm, 7 * fitK)), add(c, mul(nrm, -7 * fitK)), ink, 1.8));
      }
      for (let i = 0; i < arrowCount; i++) {
        const c = add(arrowMid, mul(way, (i - (arrowCount - 1) / 2) * 6 * fitK));
        const tip = add(c, mul(way, 4.5 * fitK)), back = add(c, mul(way, -4.5 * fitK));
        out.push(polygonP([add(back, mul(nrm, 5 * fitK)), tip, add(back, mul(nrm, -5 * fitK))], ink));
      }
      const txt = contentFor(pair, k, part);
      if (txt) {
        const marked = !!(count || arrowCount);
        putText(txt, add(mid, mul(nrm, (marked ? 13 * fitK : 6 * fitK) + reachEst(txt, FS, nrm))), t, nrm, partId(pair, k));
      }
    });
  }
  for (const slot of usedSlots) {
    const name = (names[slot] ?? "").trim();
    if (!name) continue;
    const v = P[slot] ?? [0, 0];
    const neigh: number[] = [];
    for (const t of tris) if (t.includes(slot)) t.forEach((x) => { if (x !== slot && !neigh.includes(x)) neigh.push(x); });
    const sumDir = neigh.reduce<Pt>((m, x) => add(m, unit(sub(P[x] ?? [0, 0], v))), [0, 0]);
    const outDir: Pt = len(sumDir) > 1e-6 ? mul(unit(sumDir), -1) : [0, 1];
    putText(pretty(name), add(v, mul(outDir, 7 + reachEst(name, NAME_FS, outDir))), outDir, perp(outDir), `v${"abcdef"[slot] ?? "a"}`, NAME_FS);
  }
  if (boolVal(s.note, false)) {
    const note = "Not drawn accurately";
    out.push(textAt(note, W - 8, H - 8, pal, W, H, { anchor: "end", size: FS * 0.8 }));
  }
  void placed;
  return out.join("");
};

// ================= Similar figures =================
const SIM_LAYOUTS = ["side", "nested", "bowtie", "altitude", "shadow", "mirror"] as const;
const SIM_MEASURES = ["A", "B", "C", "D", "AB", "BC", "CA", "CD", "DA", "h", "AD", "BD", "PQ", "PR", "PM"] as const;
type SimLen = { id: string; from: string; to: string; arrows?: boolean; copy?: boolean; match?: string };
type SimAng = { id: string; at: string; from: string; to: string; copy?: boolean; match?: string };
type SimPtPart = { id: string; copy?: boolean; match?: string };
function simPartsOf(layout: string, shape: string, shared = false): { points: SimPtPart[]; lengths: SimLen[]; angles: SimAng[] } {
  if (layout === "side") {
    const n = shape === "triangle" ? 3 : 4;
    const firstIds = ["A", "B", "C", "D"].slice(0, n), copyIds = ["P", "Q", "R", "S"].slice(0, n);
    const fig = (ids: string[], copy: boolean) => ({
      points: ids.map((id) => ({ id, copy, match: copy ? id.replace(/./g, (c) => String.fromCharCode(c.charCodeAt(0) - 15)) : undefined })),
      lengths: ids.map((id, i) => ({ id: `${id}${ids[(i + 1) % n] ?? id}`, from: id, to: ids[(i + 1) % n] ?? id, arrows: n === 4, copy, match: copy ? `${id}${ids[(i + 1) % n] ?? id}`.replace(/./g, (c) => String.fromCharCode(c.charCodeAt(0) - 15)) : undefined })),
      angles: ids.map((id, i) => ({ id, at: id, from: ids[(i + n - 1) % n] ?? id, to: ids[(i + 1) % n] ?? id, copy, match: copy ? String.fromCharCode(id.charCodeAt(0) - 15) : undefined })),
    });
    const a = fig(firstIds, false), b = fig(copyIds, true);
    return { points: [...a.points, ...b.points], lengths: [...a.lengths, ...b.lengths], angles: [...a.angles, ...b.angles] };
  }
  const pt = (id: string, copy = false, match?: string): SimPtPart => ({ id, copy, ...(match ? { match } : {}) });
  if (layout === "nested" || layout === "bowtie") {
    const nested = layout === "nested";
    return {
      points: [pt("A"), pt("B"), pt("C"), pt("D", true, "B"), pt("E", true, "C")],
      lengths: [
        { id: "AB", from: "A", to: "B" }, { id: "BC", from: "B", to: "C", arrows: true }, { id: "CA", from: "C", to: "A" },
        { id: "AD", from: "A", to: "D", copy: true, match: "AB" }, { id: "DE", from: "D", to: "E", arrows: true, copy: true, match: "BC" },
        { id: "AE", from: "A", to: "E", copy: true, match: "CA" },
        ...(nested ? [{ id: "BD", from: "B", to: "D" }, { id: "CE", from: "C", to: "E" }] : []),
      ],
      angles: [
        { id: "aA", at: "A", from: "B", to: "C" }, { id: "aB", at: "B", from: "A", to: "C" }, { id: "aC", at: "C", from: "A", to: "B" },
        ...(nested ? [] : [{ id: "aP", at: "A", from: "D", to: "E", copy: true, match: "aA" }]),
        { id: "aD", at: "D", from: "A", to: "E", copy: true, match: "aB" }, { id: "aE", at: "E", from: "A", to: "D", copy: true, match: "aC" },
      ],
    };
  }
  if (layout === "altitude") {
    return {
      points: [pt("A"), pt("B"), pt("C"), pt("D")],
      lengths: [
        { id: "AD", from: "A", to: "D" }, { id: "BD", from: "D", to: "B" }, { id: "AB", from: "A", to: "B" },
        { id: "CA", from: "C", to: "A" }, { id: "BC", from: "B", to: "C" }, { id: "CD", from: "C", to: "D" },
      ],
      angles: [
        { id: "aA", at: "A", from: "B", to: "C" }, { id: "aB", at: "B", from: "A", to: "C" },
        { id: "aCA", at: "C", from: "A", to: "D" }, { id: "aCB", at: "C", from: "D", to: "B" },
      ],
    };
  }
  if (layout === "shadow") {
    if (shared) {
      return {
        points: [pt("P"), pt("Q"), pt("R"), pt("S", true), pt("T", true)],
        lengths: [
          { id: "PQ", from: "P", to: "Q" }, { id: "PR", from: "P", to: "R" },
          { id: "ST", from: "S", to: "T", copy: true, match: "PQ" }, { id: "SR", from: "S", to: "R", copy: true, match: "PR" },
          { id: "SP", from: "S", to: "P" },
        ],
        angles: [{ id: "aR", at: "R", from: "P", to: "Q" }],
      };
    }
    return {
      points: [pt("P"), pt("Q"), pt("R"), pt("S", true), pt("T", true), pt("U", true)],
      lengths: [
        { id: "PQ", from: "P", to: "Q" }, { id: "PR", from: "P", to: "R" }, { id: "QR", from: "Q", to: "R", arrows: true },
        { id: "ST", from: "S", to: "T", copy: true, match: "PQ" }, { id: "SU", from: "S", to: "U", copy: true, match: "PR" },
        { id: "TU", from: "T", to: "U", arrows: true, copy: true, match: "QR" },
      ],
      angles: [
        { id: "aR", at: "R", from: "P", to: "Q" }, { id: "aU", at: "U", from: "S", to: "T", copy: true, match: "aR" },
      ],
    };
  }
  return {
    points: [pt("P"), pt("Q"), pt("M"), pt("S", true), pt("T", true)],
    lengths: [
      { id: "PQ", from: "P", to: "Q" }, { id: "PM", from: "P", to: "M" },
      { id: "ST", from: "S", to: "T", copy: true, match: "PQ" }, { id: "SM", from: "M", to: "S", copy: true, match: "PM" },
    ],
    angles: [
      { id: "aMQ", at: "M", from: "P", to: "Q" }, { id: "aQ", at: "Q", from: "P", to: "M" },
      { id: "aMT", at: "M", from: "T", to: "S", copy: true, match: "aMQ" }, { id: "aT", at: "T", from: "M", to: "S", copy: true, match: "aQ" },
    ],
  };
}
const SIM_ALL = ((): { points: string[]; lengths: string[]; angles: string[] } => {
  const uniq = (arr: string[]): string[] => [...new Set(arr)];
  const every = (pick: (p: ReturnType<typeof simPartsOf>) => string[]): string[] =>
    uniq((SIM_LAYOUTS as readonly string[]).flatMap((l) => (l === "side" ? ["triangle", "square"] : ["triangle"]).flatMap((sh) => [false, true].flatMap((shared) => pick(simPartsOf(l, sh, shared))))));
  return {
    points: every((p) => p.points.map((x) => x.id)),
    lengths: every((p) => p.lengths.map((x) => x.id)),
    angles: every((p) => p.angles.map((x) => x.id)),
  };
})();
function simBlank(layout: string, shape: string): S {
  const out: S = { layout, shape };
  for (const m of SIM_MEASURES) out[m] = "";
  for (const p of SIM_ALL.points) out[`name${p}`] = "";
  for (const l of SIM_ALL.lengths) { out[`${l}Label`] = "none"; out[`${l}Text`] = ""; out[`${l}Ticks`] = 0; out[`${l}Arrows`] = 0; }
  for (const a of SIM_ALL.angles) { out[`${a}Label`] = "none"; out[`${a}Text`] = ""; out[`${a}Arcs`] = 0; }
  out.k = "2"; out.toScale = true; out.note = "Not drawn to scale"; out.shared = false; out.flip = false; out.rotate = 0;
  out.copyFlip = false; out.copyTurn = 0; out.swap = false; out.rayStyle = "dashed"; out.unit = ""; out.round = 1; out.square = true; out.moved = ""; out.labelSize = "medium";
  return out;
}
function simDefaultsFor(layout: string, shape: string): S {
  const d = simBlank(layout, layout === "side" ? shape : "triangle");
  const names = (pairs: string): S => Object.fromEntries(pairs.split(" ").map((p) => [`name${p[0]}`, p.slice(1)]));
  const measured = (ids: string): S => Object.fromEntries(ids.split(" ").map((id) => [`${id}Label`, "measure"]));
  const unknown = (id: string): S => ({ [`${id}Label`]: "text", [`${id}Text`]: "x" });
  if (layout === "side" && shape === "triangle") {
    return { ...d, ...names("AA BB CC PD QE RF"), AB: "6", BC: "4", CA: "5", k: "3/2", ...measured("AB BC CA PQ QR"), ...unknown("RP"), AArcs: 1, PArcs: 1, BArcs: 2, QArcs: 2 };
  }
  if (layout === "side") {
    const kind = kindOfQuad(shape);
    const sides = kind.givens.filter((m) => m.length === 2);
    const angles = kind.givens.filter((m) => m.length === 1 && m !== "h");
    const COPY_SIDE: Record<string, string> = { AB: "PQ", BC: "QR", CD: "RS", DA: "SP" };
    const copy = (side: string): string => COPY_SIDE[side] ?? "PQ";
    const lastSide = sides[sides.length - 1] ?? "AB";
    return {
      ...d, ...names("AA BB CC DD PE QF RG SH"), ...kind.sample, k: "2",
      ...measured([...sides, ...angles].join(" ")),
      ...(sides.length > 1 ? measured(sides.slice(0, -1).map(copy).join(" ")) : {}),
      ...unknown(copy(lastSide)),
    };
  }
  if (layout === "nested") return { ...d, ...names("AA BB CC DD EE"), AB: "6", BC: "7", CA: "8", k: "3/2", ...measured("AB BD BC"), ...unknown("DE"), BCArrows: 1, DEArrows: 1 };
  if (layout === "bowtie") return { ...d, ...names("AA BB CC DD EE"), AB: "6", BC: "4", CA: "5", k: "3/2", ...measured("AB AD BC"), ...unknown("DE"), BCArrows: 1, DEArrows: 1, aAArcs: 1, aPArcs: 1 };
  if (layout === "altitude") return { ...d, ...names("AA BB CC DD"), AD: "4", BD: "9", ...measured("AD BD"), ...unknown("CD") };
  if (layout === "shadow") return { ...d, PQ: "6", PR: "4", k: "5", unit: "ft", ...measured("PQ PR SU"), ...unknown("ST"), aRArcs: 1, aUArcs: 1 };
  return { ...d, ...names("MM"), PQ: "5", PM: "4", k: "3", unit: "ft", ...measured("PQ PM SM"), ...unknown("ST"), aMQArcs: 1, aMTArcs: 1 };
}
const simDefaults: S = simDefaultsFor("side", "triangle");
const SIM_SHAPES = ["triangle", ...QKINDS.map((k) => k.id)] as const;
const simTriangleFirst = (layout: string, shape: string): boolean =>
  (layout === "side" && shape === "triangle") || layout === "nested" || layout === "bowtie";
function simMeasuresOf(layout: string, shape: string): string[] {
  if (simTriangleFirst(layout, shape)) return ["A", "B", "C", "AB", "BC", "CA"];
  if (layout === "side") return kindOfQuad(shape).givens;
  if (layout === "altitude") return ["AD", "BD"];
  if (layout === "shadow") return ["PQ", "PR"];
  return ["PQ", "PM"];
}
function simTriangleCorners(t: TriSolved, base: string): Record<string, Pt> {
  if (base === "AB") return { A: [0, 0], B: [t.sides.AB ?? 6, 0], C: [(t.sides.CA ?? 5) * Math.cos((t.angles.A ?? 60) * RAD), (t.sides.CA ?? 5) * Math.sin((t.angles.A ?? 60) * RAD)] };
  return { B: [0, 0], C: [t.sides.BC ?? 4, 0], A: [(t.sides.AB ?? 6) * Math.cos((t.angles.B ?? 60) * RAD), (t.sides.AB ?? 6) * Math.sin((t.angles.B ?? 60) * RAD)] };
}
type SimBase = { kind: string; triangle?: TriSolved; corners?: Record<string, Pt>; a?: number; b?: number };
function simPointsOf(layout: string, base: SimBase, k: number, shared = false, notToScale = false): Record<string, Pt> {
  if (layout === "side") {
    const first: Record<string, Pt> = base.kind === "triangle" && base.triangle ? simTriangleCorners(base.triangle, "AB") : base.kind === "quadrilateral" && base.corners ? { ...base.corners } : {};
    const copy: Record<string, Pt> = {};
    for (const [v, p] of Object.entries(first)) copy[String.fromCharCode(v.charCodeAt(0) + 15)] = mul(p, k);
    return { ...first, ...copy };
  }
  if (layout === "nested" || layout === "bowtie") {
    if (base.kind !== "triangle" || !base.triangle) return {};
    const { A, B, C } = simTriangleCorners(base.triangle, "BC");
    const AA = A ?? [0, 0], BB = B ?? [0, 0], CC = C ?? [0, 0];
    const f = layout === "nested" ? k : -k;
    return { A: AA, B: BB, C: CC, D: add(AA, mul(sub(BB, AA), f)), E: add(AA, mul(sub(CC, AA), f)) };
  }
  if (base.kind !== "pair") return {};
  if (layout === "altitude") {
    let p = base.a ?? 4, q = base.b ?? 9;
    if (notToScale) { p = Math.min(p, 2.5 * q); q = Math.min(q, 2.5 * p); }
    if (!(p > 0) || !(q > 0)) { p = 4; q = 9; }
    return { A: [0, 0], D: [p, 0], B: [p + q, 0], C: [p, Math.sqrt(p * q)] };
  }
  const h = base.a ?? 5, dd = base.b ?? 4;
  if (layout === "shadow") {
    if (shared) return { S: [0, 0], T: [0, k * h], R: [k * dd, 0], P: [k * dd - dd, 0], Q: [k * dd - dd, h] };
    const gap = 0.35 * Math.max(dd + k * dd, h, k * h);
    const x = dd + gap;
    return { P: [0, 0], Q: [0, h], R: [dd, 0], S: [x, 0], T: [x, k * h], U: [x + k * dd, 0] };
  }
  return { P: [-dd, 0], Q: [-dd, h], M: [0, 0], S: [k * dd, 0], T: [k * dd, k * h] };
}
const simDrawnFactor = (k: number, toScale: boolean): number => {
  if (toScale || Math.abs(k - 1) < 1e-9) return k;
  return k > 1 ? Math.min(2, Math.max(1.25, k)) : Math.min(0.8, Math.max(0.5, k));
};
const simRender: Render = (settings, width, height, pal) => {
  const sRaw = src(settings);
  const [W, H] = boxWh(sRaw, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 28);
  const layout = oneOf(sRaw.layout, SIM_LAYOUTS, "side");
  const shape = layout === "side" ? oneOf(sRaw.shape, SIM_SHAPES, "triangle") : "triangle";
  const defs = simDefaultsFor(layout, shape);
  const s: S = {};
  for (const [key, dv] of Object.entries(defs)) {
    const rv = sRaw[key];
    if (typeof dv === "boolean") s[key] = boolVal(rv, dv);
    else if (typeof dv === "number") s[key] = num(rv, dv, -1e9, 1e9);
    else s[key] = strVal(rv, String(dv ?? ""), key.startsWith("name") ? 4 : key === "note" ? 60 : 400);
  }
  s.layout = layout; s.shape = shape;
  const roundPlaces = roundVal(s.round, 1);
  const toScale = boolVal(s.toScale, true);
  let kVal = layout === "altitude" ? 1 : (measureOf2(s.k) ?? 0);
  if (layout !== "altitude" && !(kVal > 0)) kVal = measureOf2(defs.k) ?? 2;
  if (!(kVal > 0) || !Number.isFinite(kVal)) kVal = 1;
  kVal = clamp(kVal, 0.01, 100);
  const own = simMeasuresOf(layout, shape);
  const given: Record<string, number | null> = {};
  for (const m of SIM_MEASURES) given[m] = own.includes(m) && String(s[m] ?? "").trim() ? measureOf2(s[m]) : null;
  // base
  let base: SimBase;
  if (simTriangleFirst(layout, shape)) {
    const g2: Record<string, number | null> = { A: given.A ?? null, B: given.B ?? null, C: given.C ?? null, AB: given.AB ?? null, BC: given.BC ?? null, CA: given.CA ?? null };
    const solved = solveTrianglePure(g2, false) ?? solveTrianglePure({ AB: 6, BC: 4, CA: 5 }, false) ?? fallbackTriangle(g2);
    base = { kind: "triangle", triangle: solved };
  } else if (layout === "side") {
    const kind = kindOfQuad(shape);
    let corners: Record<string, Pt> | null = null;
    const gv: Record<string, number> = {};
    let ok = true;
    for (const m of kind.givens) { const v = given[m]; if (v == null || !(v > 0)) ok = false; gv[m] = v ?? 0; }
    if (ok) corners = kind.corners(gv);
    if (!corners) {
      const fb: Record<string, number> = {};
      for (const m of kind.givens) fb[m] = measureOf2(kind.sample[m] ?? "1") ?? 1;
      corners = kind.corners(fb) ?? { A: [0, 0], B: [10, 0], C: [10, 6], D: [0, 6] };
    }
    const meas = measureQuad(corners);
    base = { kind: "quadrilateral", corners, ...{} } as SimBase;
    void meas;
  } else {
    const aDef = layout === "altitude" ? 4 : layout === "shadow" ? 6 : 5;
    const bDef = layout === "altitude" ? 9 : layout === "shadow" ? 4 : 4;
    const a1 = own[0] ? (given[own[0]] ?? aDef) : aDef;
    const b1 = own[1] ? (given[own[1]] ?? bDef) : bDef;
    base = { kind: "pair", a: a1 > 0 ? a1 : aDef, b: b1 > 0 ? b1 : bDef };
  }
  const drawnK = simDrawnFactor(kVal, toScale);
  const shared = boolVal(s.shared, false);
  const parts = simPartsOf(layout, shape, shared);
  // true measures from points at true k
  const ptsTrue = simPointsOf(layout, base, kVal, shared, false);
  const lengthsTrue: Record<string, number> = {};
  for (const l of parts.lengths) {
    const a = ptsTrue[l.from], b = ptsTrue[l.to];
    lengthsTrue[l.id] = a && b ? len(sub(b, a)) : 0;
  }
  const anglesTrue: Record<string, number> = {};
  for (const a of parts.angles) {
    const v = ptsTrue[a.at], p = ptsTrue[a.from], q = ptsTrue[a.to];
    anglesTrue[a.id] = v && p && q ? angleDegBetween(sub(p, v), sub(q, v)) : 0;
  }
  if (base.kind === "triangle" && base.triangle && layout === "side") {
    for (const v of ["A", "B", "C"]) anglesTrue[v] = base.triangle.angles[v] ?? anglesTrue[v] ?? 60;
  }
  const sized = base.kind !== "triangle" || (base.triangle?.sized ?? true);
  const unitText = String(s.unit ?? "").trim() ? ` ${String(s.unit ?? "").trim().slice(0, 40)}` : "";
  const typedForSim = (id: string): string => {
    const typed = (m: string): string => String(s[m] ?? "").trim();
    if (simTriangleFirst(layout, shape)) {
      const angMap: Record<string, string> = { A: "A", B: "B", C: "C", P: "A", Q: "B", R: "C", aA: "A", aB: "B", aC: "C", aP: "A", aD: "B", aE: "C" };
      const am = angMap[id];
      if (am) return typed(am);
      return ["AB", "BC", "CA"].includes(id) ? typed(id) : "";
    }
    if (layout === "side") {
      const kind = kindOfQuad(shape);
      if (id.length === 1) {
        const v = id < "P" ? id : String.fromCharCode(id.charCodeAt(0) - 15);
        return kind.givens.includes(v) ? typed(v) : "";
      }
      if (id >= "P") return "";
      const sourceM = kind.equal?.[id] ?? id;
      return kind.givens.includes(sourceM) ? typed(sourceM) : "";
    }
    const ownMap: Record<string, string[]> = { altitude: ["AD", "BD"], shadow: ["PQ", "PR"], mirror: ["PQ", "PM"] };
    return (ownMap[layout] ?? []).includes(id) ? typed(id) : "";
  };
  const textFor = (id: string, isAngle: boolean): string | null => {
    const mode = String(s[`${id}Label`] ?? "none");
    if (mode === "text") { const tx = pretty(String(s[`${id}Text`] ?? "")); return tx.trim() ? tx : null; }
    if (mode !== "measure") return null;
    const value = isAngle ? anglesTrue[id] : lengthsTrue[id];
    if (value === undefined || (!isAngle && !sized)) return null;
    return pretty(typedForSim(id) || roundTo(value, roundPlaces)) + (isAngle ? "°" : unitText);
  };
  const ink = inkOf(pal);
  const moved = readMovedMap(s.moved);
  const out: string[] = [];
  const placed: Array<{ x: number; y: number; txt: string; size: number }> = [];
  const putText = (txt: string | null, c: Pt, along: Pt, across: Pt, part: string, size = FS) => {
    if (!txt) return;
    const o = movedOf(moved, part);
    let cc = add(c, add(mul(along, o[0]), mul(across, o[1])));
    cc = [clamp(cc[0], 6, Math.max(6, W - 6)), clamp(cc[1], 10, Math.max(10, H - 4))];
    placed.push({ x: cc[0], y: cc[1], txt, size });
    out.push(textAt(txt, cc[0], cc[1] + size * 0.35, pal, W, H, { size }));
  };
  const drawTicksArrows = (mid: Pt, t: Pt, nrm: Pt, ticks: number, arrows: number) => {
    const both = !!(ticks && arrows);
    const tickMid = both ? add(mid, mul(t, -(ticks * 5 * fitK) / 2 - 4 * fitK)) : mid;
    const arrowMid = both ? add(mid, mul(unit(t), (arrows * 6 * fitK) / 2 + 4 * fitK)) : mid;
    for (let i = 0; i < ticks; i++) {
      const c = add(tickMid, mul(t, (i - (ticks - 1) / 2) * 5 * fitK));
      out.push(segP(add(c, mul(nrm, 7 * fitK)), add(c, mul(nrm, -7 * fitK)), ink, 1.8));
    }
    const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1);
    for (let i = 0; i < arrows; i++) {
      const c = add(arrowMid, mul(way, (i - (arrows - 1) / 2) * 6 * fitK));
      const tip = add(c, mul(way, 4.5 * fitK)), back = add(c, mul(way, -4.5 * fitK));
      out.push(polygonP([add(back, mul(nrm, 5 * fitK)), tip, add(back, mul(nrm, -5 * fitK))], ink));
    }
  };
  const drawAnglePart = (atId: string, fromId: string, toId: string, txt: string | null, arcs: number, squareFlag: boolean, P: Record<string, Pt>, part: string) => {
    const v = P[atId] ?? [0, 0];
    const u1 = unit(sub(P[fromId] ?? v, v)), u2 = unit(sub(P[toId] ?? v, v));
    const room = 0.4 * Math.min(len(sub(P[fromId] ?? v, v)), len(sub(P[toId] ?? v, v)));
    let outer = 0;
    if (squareFlag) {
      const q = Math.min(14 * fitK, room);
      out.push(polylineP([add(v, mul(u1, q)), add(v, add(mul(u1, q), mul(u2, q))), add(v, mul(u2, q))], ink, 1.6));
      outer = q * Math.SQRT2;
    } else if (txt || arcs) {
      const r0 = Math.min(24 * fitK, room);
      const cnt = Math.max(1, arcs);
      for (let i = 0; i < cnt; i++) out.push(`<path d="${arcPathPx(v, u1, u2, r0 + i * 4.5 * fitK)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
      outer = r0 + (cnt - 1) * 4.5 * fitK;
    }
    if (txt) {
      const mid = unit(add(u1, u2));
      const halfSin = Math.sin(Math.acos(clamp(dot(u1, u2), -1, 1)) / 2) || 1e-6;
      const toSide = Math.max(...[u1, u2].map((u) => (reachEst(txt, FS, perp(u)) + 3) / halfSin));
      const dist = Math.max(outer + 5 + reachEst(txt, FS, mid), toSide);
      putText(txt, add(v, mul(mid, dist)), mid, perp(mid), part);
    }
  };
  const drawName = (id: string, P: Record<string, Pt>, neighIds: string[]) => {
    const name = String(s[`name${id}`] ?? "").trim();
    if (!name) return;
    const v = P[id] ?? [0, 0];
    const sumDir = neighIds.reduce<Pt>((m, x) => (P[x] ? add(m, unit(sub(P[x] as Pt, v))) : m), [0, 0]);
    const outDir: Pt = len(sumDir) > 1e-6 ? mul(unit(sumDir), -1) : [0, 1];
    putText(pretty(name), add(v, mul(outDir, 7 + reachEst(name, NAME_FS, outDir))), outDir, perp(outDir), `v${id}`, NAME_FS);
  };
  if (layout === "side") {
    const isTri = base.kind === "triangle";
    const firstIds = isTri ? ["A", "B", "C"] : ["A", "B", "C", "D"];
    const copyIds = isTri ? ["P", "Q", "R"] : ["P", "Q", "R", "S"];
    const ptsFirst = simPointsOf("side", base, 1);
    const firstPts = firstIds.map((id) => ptsFirst[id] ?? [0, 0]);
    // copy transform: scale drawnK, optional flip/turn about centroid, placed right with gap, bottoms aligned
    const centroidFirst = mul(firstPts.reduce<Pt>((m, p) => add(m, p), [0, 0]), 1 / Math.max(1, firstPts.length));
    const copyFlip = boolVal(s.copyFlip, false), copyTurn = clamp180(s.copyTurn, 0);
    let copyPts = firstPts.map((p) => {
      const q = mul(sub(p, centroidFirst), drawnK);
      const flipped: Pt = copyFlip ? [-q[0], q[1]] : q;
      return add(rotatePt(flipped, copyTurn), centroidFirst);
    });
    const boundsOf = (pts: Pt[]) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])) });
    const b1 = boundsOf(firstPts), b2 = boundsOf(copyPts);
    const gapU = 0.35 * Math.max(b1.x1 - b1.x0, b1.y1 - b1.y0, 1);
    const shiftCopy: Pt = [b1.x1 + gapU - b2.x0, b1.y0 - b2.y0];
    copyPts = copyPts.map((p) => add(p, shiftCopy));
    const swap = boolVal(s.swap, false);
    // math coords y-up -> px via flip y; fit combined
    const toPxRaw = (p: Pt): Pt => [p[0], -p[1]];
    const combined = [...firstPts, ...copyPts].map(toPxRaw);
    const mapF = fitMap(combined, W, H, clamp(Math.min(W, H) * 0.11, 18, 38));
    const mkP = (ids: string[], pts: Pt[]): Record<string, Pt> => Object.fromEntries(ids.map((id, i) => [id, mapF(toPxRaw(pts[i] ?? [0, 0]))]));
    const order: Array<{ ids: string[]; pts: Pt[] }> = swap ? [{ ids: copyIds, pts: copyPts }, { ids: firstIds, pts: firstPts }] : [{ ids: firstIds, pts: firstPts }, { ids: copyIds, pts: copyPts }];
    // When swapped, positions already left=first; visually swap by mirroring x positions: recompute placement swapping boxes
    let placedOrder = order;
    if (swap) {
      // rebuild: copy on left at first's place, first on right at copy's place (approx by x-translation)
      const leftX0 = b1.x0, rightX0 = b1.x1 + gapU;
      const movePts = (pts: Pt[], fromX0: number, toX0: number): Pt[] => pts.map((p) => [p[0] - fromX0 + toX0, p[1]] as Pt);
      const cLeft = movePts(copyPts, b1.x1 + gapU, leftX0);
      const fRight = movePts(firstPts, b1.x0, rightX0);
      placedOrder = [{ ids: copyIds, pts: cLeft }, { ids: firstIds, pts: fRight }];
      for (const fig of placedOrder) {
        const P = mkP(fig.ids, fig.pts);
        const outline = fig.ids.map((id) => P[id] ?? [0, 0]);
        out.push(polylineP([...outline, outline[0] ?? [0, 0]], ink, 2));
        fig.ids.forEach((id, i) => {
          const prev = fig.ids[(i + fig.ids.length - 1) % fig.ids.length] ?? id, nxt = fig.ids[(i + 1) % fig.ids.length] ?? id;
          const squareFlag = boolVal(s.square, true) && Math.abs((anglesTrue[id] ?? 0) - 90) < 1e-6;
          drawAnglePart(id, prev, nxt, textFor(id, true), markVal(s[`${id}Arcs`], 0), squareFlag, P, id);
        });
        fig.ids.forEach((id, i) => {
          const nxt = fig.ids[(i + 1) % fig.ids.length] ?? id;
          const sideId = `${id}${nxt}`;
          const p = P[id] ?? [0, 0], qq = P[nxt] ?? [0, 0];
          const mid = midpoint(p, qq), t = unit(sub(qq, p));
          let nrm = perp(t);
          const cent = mul(fig.ids.reduce<Pt>((m, x) => add(m, P[x] ?? [0, 0]), [0, 0]), 1 / fig.ids.length);
          if (dot(nrm, sub(cent, mid)) > 0) nrm = mul(nrm, -1);
          drawTicksArrows(mid, t, nrm, markVal(s[`${sideId}Ticks`], 0), isTri ? 0 : markVal(s[`${sideId}Arrows`], 0));
          const txt = textFor(sideId, false);
          if (txt) putText(txt, add(mid, mul(nrm, 13 * fitK + reachEst(txt, FS, nrm))), t, nrm, sideId);
        });
        for (const id of fig.ids) drawName(id, P, fig.ids.filter((x) => x !== id));
      }
      void mapF;
    } else {
      for (const fig of placedOrder) {
        const P = mkP(fig.ids, fig.pts);
        const outline = fig.ids.map((id) => P[id] ?? [0, 0]);
        out.push(polylineP([...outline, outline[0] ?? [0, 0]], ink, 2));
        fig.ids.forEach((id, i) => {
          const prev = fig.ids[(i + fig.ids.length - 1) % fig.ids.length] ?? id, nxt = fig.ids[(i + 1) % fig.ids.length] ?? id;
          const squareFlag = boolVal(s.square, true) && Math.abs((anglesTrue[id] ?? 0) - 90) < 1e-6;
          drawAnglePart(id, prev, nxt, textFor(id, true), markVal(s[`${id}Arcs`], 0), squareFlag, P, id);
        });
        fig.ids.forEach((id, i) => {
          const nxt = fig.ids[(i + 1) % fig.ids.length] ?? id;
          const sideId = `${id}${nxt}`;
          const p = P[id] ?? [0, 0], qq = P[nxt] ?? [0, 0];
          const mid = midpoint(p, qq), t = unit(sub(qq, p));
          let nrm = perp(t);
          const cent = mul(fig.ids.reduce<Pt>((m, x) => add(m, P[x] ?? [0, 0]), [0, 0]), 1 / fig.ids.length);
          if (dot(nrm, sub(cent, mid)) > 0) nrm = mul(nrm, -1);
          drawTicksArrows(mid, t, nrm, markVal(s[`${sideId}Ticks`], 0), isTri ? 0 : markVal(s[`${sideId}Arrows`], 0));
          const txt = textFor(sideId, false);
          if (txt) putText(txt, add(mid, mul(nrm, 13 * fitK + reachEst(txt, FS, nrm))), t, nrm, sideId);
        });
        for (const id of fig.ids) drawName(id, P, fig.ids.filter((x) => x !== id));
      }
    }
  } else {
    const rawPts = simPointsOf(layout, base, drawnK, shared, !toScale);
    const flipF = boolVal(s.flip, false);
    const ground = layout === "shadow" || layout === "mirror";
    const rot = ground ? 0 : clamp180(s.rotate, 0);
    const ptsT: Record<string, Pt> = {};
    for (const [id, p] of Object.entries(rawPts)) {
      const fx: Pt = flipF ? [-p[0], p[1]] : p;
      ptsT[id] = rotatePt(fx, rot);
    }
    let lines: Array<{ from: string; to: string; style?: string }> = [];
    let away: Record<string, Pt> = {};
    const wholes = new Set<string>();
    const squaresList: Array<{ at: string; from: string; to: string }> = [];
    const dotsList: string[] = [];
    const raysStyle = lineStyleVal(s.rayStyle, "dashed");
    const midOf = (a: string, b: string): Pt => midpoint(ptsT[a] ?? [0, 0], ptsT[b] ?? [0, 0]);
    if (layout === "nested") {
      const outBigger = drawnK > 1;
      lines = outBigger ? [{ from: "A", to: "D" }, { from: "A", to: "E" }] : [{ from: "A", to: "B" }, { from: "A", to: "C" }];
      lines.push({ from: "B", to: "C" }, { from: "D", to: "E" });
      for (const w of outBigger ? ["AD", "AE"] : ["AB", "CA"]) wholes.add(w);
      away = { AB: ptsT.C ?? [0, 0], CA: ptsT.B ?? [0, 0], AD: ptsT.E ?? [0, 0], AE: ptsT.D ?? [0, 0], BD: ptsT.C ?? [0, 0], CE: ptsT.B ?? [0, 0], BC: outBigger ? midOf("D", "E") : (ptsT.A ?? [0, 0]), DE: outBigger ? (ptsT.A ?? [0, 0]) : midOf("B", "C") };
    } else if (layout === "bowtie") {
      lines = [{ from: "B", to: "D" }, { from: "C", to: "E" }, { from: "B", to: "C" }, { from: "D", to: "E" }];
      away = { AB: ptsT.C ?? [0, 0], CA: ptsT.B ?? [0, 0], BC: ptsT.A ?? [0, 0], AD: ptsT.E ?? [0, 0], AE: ptsT.D ?? [0, 0], DE: ptsT.A ?? [0, 0] };
    } else if (layout === "altitude") {
      lines = [{ from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "A" }, { from: "C", to: "D" }];
      wholes.add("AB");
      away = { AD: ptsT.C ?? [0, 0], BD: ptsT.C ?? [0, 0], AB: ptsT.C ?? [0, 0], CA: ptsT.B ?? [0, 0], BC: ptsT.A ?? [0, 0], CD: ptsT.B ?? [0, 0] };
      if (boolVal(s.square, true)) squaresList.push({ at: "C", from: "A", to: "B" }, { at: "D", from: "B", to: "C" });
    } else {
      const xsAll = Object.values(ptsT).map((p) => p[0]);
      const lo = Math.min(...xsAll, 0), hi = Math.max(...xsAll, 0);
      const marg = 0.12 * Math.max(hi - lo, 1);
      ptsT.G = [lo - marg, 0]; ptsT.H = [hi + marg, 0];
      lines = [{ from: "G", to: "H" }, { from: "P", to: "Q" }, { from: "S", to: "T" }];
      if (layout === "shadow" && shared) {
        lines.push({ from: drawnK >= 1 ? "T" : "Q", to: "R", style: raysStyle });
        wholes.add("SR");
        away = { PQ: ptsT.R ?? [0, 0], ST: ptsT.R ?? [0, 0], PR: ptsT.Q ?? [0, 0], SP: ptsT.T ?? [0, 0], SR: ptsT.T ?? [0, 0] };
        if (boolVal(s.square, true)) squaresList.push({ at: "P", from: "R", to: "Q" }, { at: "S", from: "R", to: "T" });
      } else if (layout === "shadow") {
        lines.push({ from: "Q", to: "R", style: raysStyle }, { from: "T", to: "U", style: raysStyle });
        away = { PQ: ptsT.R ?? [0, 0], PR: ptsT.Q ?? [0, 0], QR: ptsT.P ?? [0, 0], ST: ptsT.U ?? [0, 0], SU: ptsT.T ?? [0, 0], TU: ptsT.S ?? [0, 0] };
        if (boolVal(s.square, true)) squaresList.push({ at: "P", from: "R", to: "Q" }, { at: "S", from: "U", to: "T" });
      } else {
        lines.push({ from: "Q", to: "M", style: raysStyle }, { from: "M", to: "T", style: raysStyle });
        away = { PQ: ptsT.M ?? [0, 0], PM: ptsT.Q ?? [0, 0], ST: ptsT.M ?? [0, 0], SM: ptsT.T ?? [0, 0] };
        if (boolVal(s.square, true)) squaresList.push({ at: "P", from: "M", to: "Q" }, { at: "S", from: "M", to: "T" });
        dotsList.push("M");
      }
    }
    const pxPts = Object.values(ptsT).map((p): Pt => [p[0], -p[1]]);
    const mapF = fitMap(pxPts.length ? pxPts : [[0, 0], [10, 10]], W, H, clamp(Math.min(W, H) * 0.12, 18, 40));
    const P: Record<string, Pt> = {};
    for (const [id, p] of Object.entries(ptsT)) P[id] = mapF([p[0], -p[1]]);
    for (const l of lines) {
      const a = P[l.from], b = P[l.to];
      if (a && b) out.push(segP(a, b, ink, 2, l.style ?? "solid"));
    }
    for (const sq of squaresList) {
      const v = P[sq.at] ?? [0, 0];
      const u1 = unit(sub(P[sq.from] ?? v, v)), u2 = unit(sub(P[sq.to] ?? v, v));
      const qq = Math.min(12 * fitK, 0.4 * Math.min(len(sub(P[sq.from] ?? v, v)), len(sub(P[sq.to] ?? v, v))));
      out.push(polylineP([add(v, mul(u1, qq)), add(v, add(mul(u1, qq), mul(u2, qq))), add(v, mul(u2, qq))], ink, 1.6));
    }
    for (const l of parts.lengths) {
      const p = P[l.from], qq = P[l.to];
      if (!p || !qq) continue;
      const mid = midpoint(p, qq), t = unit(sub(qq, p));
      let nrm = perp(t);
      const awayPx: Pt = away[l.id] && P[l.from] ? mapF([away[l.id]![0], -away[l.id]![1]]) : mid;
      if (dot(nrm, sub(awayPx, mid)) > 0) nrm = mul(nrm, -1);
      drawTicksArrows(mid, t, nrm, markVal(s[`${l.id}Ticks`], 0), l.arrows ? markVal(s[`${l.id}Arrows`], 0) : 0);
      const txt = textFor(l.id, false);
      if (txt) {
        const extraOff = wholes.has(l.id) ? 16 * fitK : 0;
        putText(txt, add(mid, mul(nrm, 13 * fitK + extraOff + reachEst(txt, FS, nrm))), t, nrm, l.id);
      }
    }
    for (const a of parts.angles) {
      if (!P[a.at] || !P[a.from] || !P[a.to]) continue;
      const squareFlag = boolVal(s.square, true) && Math.abs((anglesTrue[a.id] ?? 0) - 90) < 1e-6;
      drawAnglePart(a.at, a.from, a.to, textFor(a.id, true), markVal(s[`${a.id}Arcs`], 0), squareFlag, P, a.id);
    }
    for (const id of dotsList) if (P[id]) out.push(dotP(P[id] as Pt, 3.5 * fitK, ink));
    for (const p of parts.points) {
      const neigh: string[] = [];
      for (const l of lines) { if (l.from === p.id && !neigh.includes(l.to)) neigh.push(l.to); if (l.to === p.id && !neigh.includes(l.from)) neigh.push(l.from); }
      drawName(p.id, P, neigh);
    }
  }
  if (!toScale && String(s.note ?? "").trim()) {
    const noteTxt = String(s.note).trim().slice(0, 60);
    out.push(textAt(pretty(noteTxt), W / 2, H - 10, pal, W, H, { size: FS * 0.85 }));
  }
  void placed;
  return out.join("");
};

// ================= Triangle centres =================
const CENTER_SEGMENTS = [
  "ABa", "ABb", "BCa", "BCb", "CAa", "CAb", "cA", "cB", "cC", "oAB", "oBC", "oCA", "hA", "hB", "hC", "mAB", "mBC", "mCA",
] as const;
const CENTERS_KINDS = ["circumcenter", "incenter", "centroid", "orthocenter", "midsegment"] as const;
const centerDefaults: S = (() => {
  const out: S = {
    nameA: "A", nameB: "B", nameC: "C", A: "50", B: "70", C: "", AB: "10", BC: "", CA: "",
    pointBC: "D", pointCA: "E", pointAB: "F",
    circumName: "P", inName: "I", centroidName: "G", orthoName: "H",
    center: "circumcenter", reach: "side", midsegment: "AB", circle: false, spokes: false,
    style: "solid", spokeStyle: "dashed", marks: true, unit: "", round: 1, base: "AB",
    flip: false, rotate: 0, other: false, moved: "", noSquares: "", labelSize: "medium",
  };
  for (const k of TRI_SIDES) { out[`${k}Label`] = "none"; out[`${k}Text`] = ""; out[`${k}Ticks`] = 0; }
  for (const k of TRI_ANGLES) { out[`${k}Label`] = "none"; out[`${k}Text`] = ""; out[`${k}Arcs`] = 0; }
  for (const k of CENTER_SEGMENTS) { out[`${k}Label`] = "none"; out[`${k}Text`] = ""; out[`${k}Ticks`] = -1; }
  return out;
})();
const footOnPt = (p: Pt, a: Pt, b: Pt): { at: Pt; t: number } => {
  const d = sub(b, a);
  const t = dot(sub(p, a), d) / (dot(d, d) || 1);
  return { at: add(a, mul(d, t)), t };
};
function circumcenterPt(a: Pt, b: Pt, c: Pt): Pt {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-12) return midpoint(midpoint(a, b), c);
  const qa = dot(a, a), qb = dot(b, b), qc = dot(c, c);
  return [
    (qa * (b[1] - c[1]) + qb * (c[1] - a[1]) + qc * (a[1] - b[1])) / d,
    (qa * (c[0] - b[0]) + qb * (a[0] - c[0]) + qc * (b[0] - a[0])) / d,
  ];
}
const incenterPt = (a: Pt, b: Pt, c: Pt): Pt => {
  const wa = len(sub(b, c)), wb = len(sub(c, a)), wc = len(sub(a, b));
  const tot = wa + wb + wc || 1;
  return mul(add(add(mul(a, wa), mul(b, wb)), mul(c, wc)), 1 / tot);
};
const centroidPt = (a: Pt, b: Pt, c: Pt): Pt => mul(add(add(a, b), c), 1 / 3);
const orthocenterPt = (a: Pt, b: Pt, c: Pt): Pt => sub(add(add(a, b), c), mul(circumcenterPt(a, b, c), 2));
function centerOfPt(kind: string, cornersArr: Pt[]): Pt | null {
  const [a, b, c] = cornersArr as [Pt, Pt, Pt];
  if (!a || !b || !c) return null;
  if (kind === "circumcenter") return circumcenterPt(a, b, c);
  if (kind === "incenter") return incenterPt(a, b, c);
  if (kind === "centroid") return centroidPt(a, b, c);
  if (kind === "orthocenter") return orthocenterPt(a, b, c);
  return null;
}
function exitAlongPt(from: Pt, d: Pt, cornersArr: Pt[]): number {
  let best = Infinity;
  cornersArr.forEach((p, i) => {
    const q = cornersArr[(i + 1) % cornersArr.length] ?? p;
    const e = sub(q, p);
    const k = cross(d, e);
    if (Math.abs(k) < 1e-12) return;
    const w = sub(p, from);
    const t = cross(w, e) / k;
    const u = cross(w, d) / k;
    if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t);
  });
  return best === Infinity ? 0 : best;
}
const centersRender: Render = (settings, width, height, pal) => {
  const s = src(settings), dflt = centerDefaults;
  const [W, H] = boxWh(s, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(s.labelSize) * fitK * 1.25, 8, 28);
  const roundPlaces = roundVal(s.round, 1);
  const kind = oneOf(s.center, CENTERS_KINDS, "circumcenter");
  const reach = oneOf(s.reach, ["side", "center"] as const, "side");
  const midsegmentSel = oneOf(s.midsegment, ["AB", "BC", "CA", "all"] as const, "AB");
  const marksOn = boolVal(s.marks, true);
  const styleLine = lineStyleVal(s.style, "solid");
  const spokeStyle = lineStyleVal(s.spokeStyle, "dashed");
  const given: Record<string, number | null> = {};
  for (const k of [...TRI_ANGLES, ...TRI_SIDES]) {
    const typed = strVal(s[k], String(dflt[k] ?? ""), 400).trim();
    given[k] = typed ? measureOf2(typed) : null;
  }
  const solved = solveTrianglePure(given, boolVal(s.other, false)) ?? fallbackTriangle(given);
  const baseSide = oneOf(s.base, TRI_SIDES, "AB");
  const cornersSpec = cornersOfTri(baseSide, solved);
  const specArr = TRI_ANGLES.map((v) => cornersSpec[v] ?? [0, 0]);
  const specCenter = centerOfPt(kind, specArr);
  const fitPts: Pt[] = [];
  if (specCenter) fitPts.push(specCenter);
  if (boolVal(s.circle, false) && specCenter && (kind === "circumcenter" || kind === "incenter")) {
    const rC = kind === "circumcenter" ? len(sub(specArr[0] ?? [0, 0], specCenter)) : len(sub(footOnPt(specCenter, specArr[0] ?? [0, 0], specArr[1] ?? [0, 0]).at, specCenter));
    for (let i = 0; i < 24; i++) fitPts.push(add(specCenter, [rC * Math.cos((i * Math.PI) / 12), rC * Math.sin((i * Math.PI) / 12)]));
  }
  const centerNameKey: Record<string, string> = { circumcenter: "circumName", incenter: "inName", centroid: "centroidName", orthocenter: "orthoName" };
  const centerName = kind === "midsegment" ? "" : strVal(s[centerNameKey[kind] ?? "circumName"], "", 4).trim();
  const rightAt = TRI_ANGLES.find((v) => Math.abs((solved.angles[v] ?? 0) - 90) < 1e-6) ?? "";
  const cornerName = (v: string): string => {
    const own = strVal(s[`name${v}`], v, 4).trim();
    if (kind !== "orthocenter" || v !== rightAt || !centerName || centerName === own) return own;
    return own ? `${own} = ${centerName}` : centerName;
  };
  const names: Record<string, string> = {};
  for (const v of TRI_ANGLES) names[v] = cornerName(v);
  const endsOf = (side: string): [string, string] => [side[0] ?? "A", side[1] ?? "B"];
  const heights: HeightSpec[] = kind !== "orthocenter" ? [] : TRI_ANGLES.map((v) => {
    const onto = endsOf(OPPOSITE[v] ?? "BC");
    const { t } = footOnPt(cornersSpec[v] ?? [0, 0], cornersSpec[onto[0] ?? "A"] ?? [0, 0], cornersSpec[onto[1] ?? "B"] ?? [0, 0]);
    const onCorner = Math.abs(t) < 1e-6 || Math.abs(t - 1) < 1e-6;
    const segId = `h${v}`;
    return {
      id: segId, from: v, onto, style: styleLine,
      label: { mode: (s[`${segId}Label`] === "auto" ? "none" : lineModeVal(s[`${segId}Label`], "none")), text: strVal(s[`${segId}Text`], "", 400) },
      foot: onCorner ? "" : strVal(s[`point${OPPOSITE[v] ?? "BC"}`], "", 4),
    };
  });
  const midsegments: string[] = kind !== "midsegment" ? [] : midsegmentSel === "all" ? [...TRI_SIDES] : [midsegmentSel];
  const sidesWithPoints: string[] = (() => {
    if (kind === "midsegment") return TRI_SIDES.filter((side) => midsegments.some((m) => m !== side));
    if (kind === "incenter") return boolVal(s.spokes, false) || boolVal(s.circle, false) ? [...TRI_SIDES] : [];
    return [...TRI_SIDES];
  })();
  const segmentsOf = (): string[] => {
    const halves = (sides: string[]): string[] => sides.flatMap((side) => [`${side}a`, `${side}b`]);
    const toCorners = ["cA", "cB", "cC"], toSides = ["oBC", "oCA", "oAB"];
    if (kind === "circumcenter") return [...(boolVal(s.spokes, false) ? toCorners : []), ...toSides, ...halves([...TRI_SIDES])];
    if (kind === "incenter") return [...toCorners, ...(boolVal(s.spokes, false) ? [...toSides, ...halves([...TRI_SIDES])] : [])];
    if (kind === "centroid") return [...toCorners, ...(reach === "side" ? toSides : []), ...halves([...TRI_SIDES])];
    if (kind === "orthocenter") return ["hA", "hB", "hC"];
    return [...midsegments.map((m) => `m${m}`), ...halves(sidesWithPoints)];
  };
  const sidesInParts = TRI_SIDES.filter((side) => segmentsOf().includes(`${side}a`));
  const labels: Record<string, LabelSpec> = {};
  for (const side of TRI_SIDES) {
    labels[side] = {
      mode: modeVal(s[`${side}Label`], "none"), text: strVal(s[`${side}Text`], "", 400),
      given: given[side] != null, typed: given[side] != null ? strVal(s[side], "", 400) : "",
    };
  }
  const wrap = shapeWrap({
    ids: [...TRI_ANGLES], names, corners: cornersSpec, angles: solved.angles, sides: solved.sides, sized: solved.sized,
    labels, arcs: {}, ticks: Object.fromEntries(TRI_SIDES.filter((side) => !sidesInParts.includes(side)).map((side) => [side, markVal(s[`${side}Ticks`], 0)])),
    arrows: marksOn && midsegments.length === 1 ? { [midsegments[0] ?? "AB"]: 1 } : {},
    heights, fitPts, unit: strVal(s.unit, "", 400), roundPlaces, square: marksOn,
    flip: boolVal(s.flip, false), rotate: clamp180(s.rotate, 0), movedRaw: s.moved, labelScale: labelScaleOf(s.labelSize),
    pal, W, H,
  });
  const P = wrap.P;
  const mapPt = wrap.mapPt;
  const ink = inkOf(pal);
  const out: string[] = [wrap.svg];
  const moved = readMovedMap(s.moved);
  const noSquaresSet = new Set(String(s.noSquares ?? "").slice(0, 400).split(",").map((t) => t.trim()).filter((t) => ([...TRI_SIDES, ...TRI_ANGLES] as readonly string[]).includes(t)));
  const squaresDone = new Set<string>();
  const drawSquare = (id: string, corner: Pt, along: Pt, up: Pt, sizePx: number) => {
    if (!marksOn || noSquaresSet.has(id) || squaresDone.has(id)) return;
    squaresDone.add(id);
    const q = clamp(sizePx, 4, 14 * fitK);
    out.push(polylineP([add(corner, mul(along, q)), add(corner, add(mul(along, q), mul(up, q))), add(corner, mul(up, q))], ink, 1.6));
  };
  const tickAtPx = (c: Pt, dir: Pt, count: number) => {
    if (!count) return;
    const nrm = perp(unit(dir));
    for (let i = 0; i < count; i++) {
      const m = add(c, mul(unit(dir), (i - (count - 1) / 2) * 5 * fitK));
      out.push(segP(add(m, mul(nrm, 7 * fitK)), add(m, mul(nrm, -7 * fitK)), ink, 1.8));
    }
  };
  const arrowsAtPx = (c: Pt, dir: Pt, count: number) => {
    if (!count) return;
    const t = unit(dir);
    const way = t[0] > 1e-9 || (Math.abs(t[0]) <= 1e-9 && t[1] > 0) ? t : mul(t, -1);
    const nrm = perp(way);
    for (let i = 0; i < count; i++) {
      const m = add(c, mul(way, (i - (count - 1) / 2) * 6 * fitK));
      const tip = add(m, mul(way, 4.5 * fitK)), back = add(m, mul(way, -4.5 * fitK));
      out.push(polygonP([add(back, mul(nrm, 5 * fitK)), tip, add(back, mul(nrm, -5 * fitK))], ink));
    }
  };
  const segTicksOf = (id: string, autoCount = 0): number => {
    const raw = segTickVal(s[`${id}Ticks`], -1);
    return raw >= 0 ? raw : marksOn ? autoCount : 0;
  };
  const unitText = strVal(s.unit, "", 400).trim() ? ` ${strVal(s.unit, "", 400).trim().slice(0, 40)}` : "";
  const segLabel = (id: string, figLen: number): string | null => {
    const modeRaw = String(s[`${id}Label`] ?? "none");
    const mode = modeRaw === "auto" ? "none" : modeRaw;
    if (mode === "text") { const tx = pretty(strVal(s[`${id}Text`], "", 400)); return tx.trim() ? tx : null; }
    if (mode === "measure" && solved.sized) return pretty(roundTo(figLen, roundPlaces)) + unitText;
    return null;
  };
  const putSegLabel = (id: string, aSpec: Pt, bSpec: Pt, preferDirPx?: Pt) => {
    const txt = segLabel(id, len(sub(bSpec, aSpec)));
    if (!txt) return null;
    const a = mapPt(aSpec), b = mapPt(bSpec);
    const mid = midpoint(a, b);
    const t = unit(sub(b, a));
    let across = perp(t);
    if (preferDirPx && dot(across, preferDirPx) < 0) across = mul(across, -1);
    else if (!preferDirPx && across[1] > 0) across = mul(across, -1);
    const count = segTicksOf(id);
    let c = add(mid, mul(across, (count ? 13 * fitK : 6 * fitK) + reachEst(txt, FS, across)));
    const o = movedOf(moved, id);
    c = add(c, add(mul(t, o[0]), mul(across, o[1])));
    c = [clamp(c[0], 6, Math.max(6, W - 6)), clamp(c[1], 10, Math.max(10, H - 4))];
    out.push(textAt(txt, c[0], c[1] + FS * 0.35, pal, W, H, { size: FS }));
    return across;
  };
  const Opx = specCenter ? mapPt(specCenter) : null;
  const cornersPx = TRI_ANGLES.map((v) => P[v] ?? [0, 0]);
  const pointsOnSpec: Partial<Record<string, Pt>> = {};
  const frameOfSide = (side: string) => {
    const [a, b] = endsOf(side);
    const p = cornersSpec[a] ?? [0, 0], q = cornersSpec[b] ?? [0, 0];
    const t = unit(sub(q, p));
    let outN = perp(t);
    const midSpec = midpoint(p, q);
    const cent = centroidPt(...(specArr as [Pt, Pt, Pt]));
    // outward in spec coords: away from centroid (y-up coords; perp sign handled in px after mapping for labels)
    if (dot(outN, sub(cent, midSpec)) > 0) outN = mul(outN, -1);
    return { p, q, t, out: outN };
  };
  const halvesDraw2 = (side: string, pointSpec: Pt, equal: boolean) => {
    const { p, q } = frameOfSide(side);
    for (const [id, a, b] of [[`${side}a`, p, pointSpec], [`${side}b`, pointSpec, q]] as Array<[string, Pt, Pt]>) {
      const count = segTicksOf(id, equal ? TRI_SIDES.indexOf(side as (typeof TRI_SIDES)[number]) + 1 : 0);
      const pa = mapPt(a), pb = mapPt(b);
      if (count) tickAtPx(midpoint(pa, pb), sub(pb, pa), count);
      const txt = segLabel(id, len(sub(b, a)));
      if (txt) {
        const mid = midpoint(pa, pb);
        const dirPx = unit(sub(pb, pa));
        let nrm = perp(dirPx);
        const centPx = mul(add(add(P.A ?? [0, 0], P.B ?? [0, 0]), P.C ?? [0, 0]), 1 / 3);
        if (dot(nrm, sub(centPx, mid)) > 0) nrm = mul(nrm, -1);
        let c = add(mid, mul(nrm, (count ? 13 * fitK : 6 * fitK) + reachEst(txt, FS, nrm)));
        const o = movedOf(moved, id);
        c = add(c, add(mul(dirPx, o[0]), mul(nrm, o[1])));
        c = [clamp(c[0], 6, Math.max(6, W - 6)), clamp(c[1], 10, Math.max(10, H - 4))];
        out.push(textAt(txt, c[0], c[1] + FS * 0.35, pal, W, H, { size: FS }));
      }
    }
  };
  if (kind === "circumcenter" && specCenter) {
    for (const side of TRI_SIDES) {
      const { p, q, t, out: outN } = frameOfSide(side);
      const M = midpoint(p, q);
      pointsOnSpec[side] = M;
      const nIn = mul(outN, -1);
      const tO = dot(sub(specCenter, M), nIn);
      const span: [number, number] = reach === "side" ? [Math.min(0, tO), Math.max(exitAlongPt(M, nIn, specArr), tO)] : [Math.min(0, tO), Math.max(0, tO)];
      if (span[1] - span[0] > 1e-6) {
        out.push(segP(mapPt(add(M, mul(nIn, span[0]))), mapPt(add(M, mul(nIn, span[1]))), ink, 1.8, styleLine));
        if (marksOn) {
          const cornerPx = mapPt(M);
          const alongPx = unit(sub(mapPt(q), mapPt(p)));
          const upPx = unit(sub(mapPt(add(M, mul(nIn, span[1] > 1e-6 ? 0.01 : -0.01))), cornerPx));
          drawSquare(side, cornerPx, alongPx, upPx, 12 * fitK);
        }
      }
      void t;
    }
    for (const side of TRI_SIDES) if (pointsOnSpec[side]) halvesDraw2(side, pointsOnSpec[side] as Pt, true);
    if (boolVal(s.spokes, false)) for (const v of TRI_ANGLES) out.push(segP(mapPt(specCenter), P[v] ?? [0, 0], ink, 1.6, spokeStyle));
    if (boolVal(s.circle, false)) {
      const rPx = len(sub(P.A ?? [0, 0], mapPt(specCenter)));
      out.push(`<circle cx="${F(mapPt(specCenter)[0])}" cy="${F(mapPt(specCenter)[1])}" r="${F(rPx)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.8)}" />`);
    }
    for (const side of TRI_SIDES) if (pointsOnSpec[side]) putSegLabel(`o${side}`, pointsOnSpec[side] as Pt, specCenter);
    if (boolVal(s.spokes, false)) for (const v of TRI_ANGLES) putSegLabel(`c${v}`, specCenter, cornersSpec[v] ?? [0, 0]);
  }
  if (kind === "incenter" && specCenter) {
    TRI_ANGLES.forEach((v, idx) => {
      const [a, b] = endsOf(OPPOSITE[v] ?? "BC");
      const endSpec = reach === "side" ? (() => { const vp = cornersSpec[v] ?? [0, 0], pp = cornersSpec[a] ?? [0, 0], qq = cornersSpec[b] ?? [0, 0]; const vpLen = len(sub(pp, vp)), vqLen = len(sub(qq, vp)); return add(pp, mul(sub(qq, pp), vpLen / ((vpLen + vqLen) || 1))); })() : specCenter;
      out.push(segP(P[v] ?? [0, 0], mapPt(endSpec), ink, 1.8, styleLine));
      if (marksOn) {
        const vPx = P[v] ?? [0, 0];
        const u1 = unit(sub(P[a] ?? vPx, vPx)), u2 = unit(sub(P[b] ?? vPx, vPx));
        const midDir = unit(sub(mapPt(specCenter), vPx));
        const r0 = Math.min(24 * fitK, 0.4 * Math.min(len(sub(P[a] ?? vPx, vPx)), len(sub(P[b] ?? vPx, vPx)), len(sub(mapPt(specCenter), vPx))));
        const gapRad = Math.min(0.25, 4 / Math.max(r0, 1));
        const turnDir = (u: Pt, ang: number): Pt => rotatePt(u, ang / RAD);
        for (let i = 0; i < idx + 1; i++) {
          const r = r0 + i * 4.5 * fitK;
          const g = Math.min(0.25, 4 / Math.max(r, 1));
          const e1a = turnDir(u1, 0), e1b = turnDir(midDir, -g / RAD * 0); // placeholder, arcs below trimmed toward mid
          void e1a; void e1b;
          // arc u1 -> mid trimmed near mid
          const endA = unit(add(mul(u1, Math.cos(g)), mul(midDir, Math.sin(g))));
          const startB = unit(add(mul(midDir, Math.cos(g)), mul(u2, Math.sin(g))));
          out.push(`<path d="${arcPathPx(vPx, u1, endA, r)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
          out.push(`<path d="${arcPathPx(vPx, startB, u2, r)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
          void gapRad;
        }
      }
    });
    for (const side of TRI_SIDES) {
      const [a, b] = endsOf(side);
      pointsOnSpec[side] = footOnPt(specCenter, cornersSpec[a] ?? [0, 0], cornersSpec[b] ?? [0, 0]).at;
    }
    if (boolVal(s.spokes, false)) {
      for (const side of TRI_SIDES) {
        const T = pointsOnSpec[side] as Pt;
        out.push(segP(mapPt(specCenter), mapPt(T), ink, 1.6, spokeStyle));
        if (marksOn) {
          const cornerPx = mapPt(T);
          const [a, b] = endsOf(side);
          const alongPx = unit(sub(P[b] ?? cornerPx, P[a] ?? cornerPx));
          const upPx = unit(sub(mapPt(specCenter), cornerPx));
          drawSquare(side, cornerPx, alongPx, upPx, 12 * fitK);
        }
      }
    }
    if (boolVal(s.circle, false) && pointsOnSpec.AB) {
      const rPx = len(sub(mapPt(pointsOnSpec.AB as Pt), mapPt(specCenter)));
      out.push(`<circle cx="${F(mapPt(specCenter)[0])}" cy="${F(mapPt(specCenter)[1])}" r="${F(rPx)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.8)}" />`);
    }
    if (boolVal(s.spokes, false)) for (const side of TRI_SIDES) if (pointsOnSpec[side]) halvesDraw2(side, pointsOnSpec[side] as Pt, false);
    for (const v of TRI_ANGLES) putSegLabel(`c${v}`, cornersSpec[v] ?? [0, 0], specCenter);
    if (boolVal(s.spokes, false)) for (const side of TRI_SIDES) if (pointsOnSpec[side]) putSegLabel(`o${side}`, specCenter, pointsOnSpec[side] as Pt);
  }
  if (kind === "centroid" && specCenter) {
    for (const side of TRI_SIDES) {
      const [a, b] = endsOf(side);
      pointsOnSpec[side] = midpoint(cornersSpec[a] ?? [0, 0], cornersSpec[b] ?? [0, 0]);
    }
    for (const v of TRI_ANGLES) {
      const M = pointsOnSpec[OPPOSITE[v] ?? "BC"] as Pt;
      out.push(segP(P[v] ?? [0, 0], mapPt(reach === "side" ? M : specCenter), ink, 1.8, styleLine));
    }
    for (const side of TRI_SIDES) if (pointsOnSpec[side]) halvesDraw2(side, pointsOnSpec[side] as Pt, true);
    for (const v of TRI_ANGLES) {
      const across = putSegLabel(`c${v}`, cornersSpec[v] ?? [0, 0], specCenter);
      if (reach === "side" && pointsOnSpec[OPPOSITE[v] ?? "BC"]) putSegLabel(`o${OPPOSITE[v] ?? "BC"}`, specCenter, pointsOnSpec[OPPOSITE[v] ?? "BC"] as Pt, across ?? undefined);
    }
  }
  if (kind === "orthocenter" && specCenter) {
    for (const v of TRI_ANGLES) {
      const [a, b] = endsOf(OPPOSITE[v] ?? "BC");
      const Fspec = footOnPt(cornersSpec[v] ?? [0, 0], cornersSpec[a] ?? [0, 0], cornersSpec[b] ?? [0, 0]).at;
      pointsOnSpec[OPPOSITE[v] ?? "BC"] = Fspec;
      const segId = `h${v}`;
      const cnt = segTicksOf(segId, 0);
      if (cnt) tickAtPx(midpoint(mapPt(cornersSpec[v] ?? [0, 0]), mapPt(Fspec)), sub(mapPt(Fspec), mapPt(cornersSpec[v] ?? [0, 0])), cnt);
      const dSpec = sub(Fspec, cornersSpec[v] ?? [0, 0]);
      const tH = dot(sub(specCenter, cornersSpec[v] ?? [0, 0]), dSpec) / (dot(dSpec, dSpec) || 1);
      if (tH > 1 + 1e-6) out.push(segP(mapPt(Fspec), mapPt(specCenter), ink, 1.4, "dashed"));
      if (tH < -1e-6) out.push(segP(P[v] ?? [0, 0], mapPt(specCenter), ink, 1.4, "dashed"));
    }
  }
  if (kind === "midsegment") {
    for (const side of sidesWithPoints) {
      const [a, b] = endsOf(side);
      pointsOnSpec[side] = midpoint(cornersSpec[a] ?? [0, 0], cornersSpec[b] ?? [0, 0]);
    }
    for (const side of sidesWithPoints) if (pointsOnSpec[side]) halvesDraw2(side, pointsOnSpec[side] as Pt, true);
    midsegments.forEach((m, idx) => {
      const [a, b] = endsOf(m);
      const third = TRI_ANGLES.find((v) => v !== a && v !== b) ?? "C";
      const pSpec = midpoint(cornersSpec[a] ?? [0, 0], cornersSpec[third] ?? [0, 0]);
      const qSpec = midpoint(cornersSpec[b] ?? [0, 0], cornersSpec[third] ?? [0, 0]);
      out.push(segP(mapPt(pSpec), mapPt(qSpec), ink, 1.8, styleLine));
      if (marksOn) arrowsAtPx(midpoint(mapPt(pSpec), mapPt(qSpec)), sub(mapPt(qSpec), mapPt(pSpec)), idx + 1);
    });
    for (const m of midsegments) {
      const [a, b] = endsOf(m);
      const third = TRI_ANGLES.find((v) => !m.includes(v)) ?? "C";
      const pSpec = midpoint(cornersSpec[a] ?? [0, 0], cornersSpec[third] ?? [0, 0]);
      const qSpec = midpoint(cornersSpec[b] ?? [0, 0], cornersSpec[third] ?? [0, 0]);
      const preferPx = unit(sub(P[third] ?? [0, 0], midpoint(mapPt(pSpec), mapPt(qSpec))));
      putSegLabel(`m${m}`, pSpec, qSpec, preferPx);
    }
  }
  // triangle's own angles (arcs + labels where asked)
  const bisected = kind === "incenter" && marksOn;
  for (const v of TRI_ANGLES) {
    const others = TRI_ANGLES.filter((w) => w !== v);
    const pv = P[v] ?? [0, 0];
    const u1 = unit(sub(P[others[0] ?? "A"] ?? pv, pv)), u2 = unit(sub(P[others[1] ?? "B"] ?? pv, pv));
    const modeRaw = String(s[`${v}Label`] ?? "none");
    const mode = modeRaw === "auto" ? (given[v] != null ? "measure" : "none") : modeRaw;
    let txt: string | null = null;
    if (mode === "text") { const tx = pretty(strVal(s[`${v}Text`], "", 400)); txt = tx.trim() ? tx : null; }
    else if (mode === "measure") txt = pretty(given[v] != null ? strVal(s[v], "", 400) : roundTo(solved.angles[v] ?? 0, roundPlaces)) + "°";
    const right = v === rightAt;
    const squaredHere = right && marksOn && !noSquaresSet.has(v);
    if (squaredHere) drawSquare(v, pv, u1, u2, 12 * fitK);
    const count = right && squaredHere ? 0 : bisected ? 0 : txt ? Math.max(1, markVal(s[`${v}Arcs`], 0)) : markVal(s[`${v}Arcs`], 0);
    const r0 = Math.min(24 * fitK, 0.4 * Math.min(len(sub(P[others[0] ?? "A"] ?? pv, pv)), len(sub(P[others[1] ?? "B"] ?? pv, pv))) || 24 * fitK);
    let outer = squaredHere ? 14 * fitK * Math.SQRT2 : 0;
    if (count) {
      for (let i = 0; i < count; i++) out.push(`<path d="${arcPathPx(pv, u1, u2, r0 + i * 4.5 * fitK)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
      outer = r0 + (count - 1) * 4.5 * fitK;
    }
    if (txt) {
      const mid = unit(add(u1, u2));
      const dist = Math.max(outer + 5 + reachEst(txt, FS, mid), 12 + reachEst(txt, FS, mid));
      let c = add(pv, mul(mid, dist));
      const o = movedOf(moved, v);
      c = add(c, add(mul(mid, o[0]), mul(perp(mid), o[1])));
      c = [clamp(c[0], 6, Math.max(6, W - 6)), clamp(c[1], 10, Math.max(10, H - 4))];
      out.push(textAt(txt, c[0], c[1] + FS * 0.35, pal, W, H, { size: FS }));
    }
  }
  // center dot + name, side point names
  const atCorner = Opx ? cornersPx.some((c) => len(sub(c, Opx)) < 1) : false;
  if (Opx && !atCorner) {
    out.push(dotP(Opx, 3.5 * fitK, ink));
    if (centerName) {
      let c = add(Opx, [0, 14 * fitK]);
      const o = movedOf(moved, "o");
      c = add(c, o);
      c = [clamp(c[0], 6, Math.max(6, W - 6)), clamp(c[1], 10, Math.max(10, H - 4))];
      out.push(textAt(pretty(centerName), c[0], c[1] + NAME_FS * 0.35, pal, W, H, { size: NAME_FS }));
    }
  }
  if (kind !== "orthocenter") {
    const centPx = mul(add(add(P.A ?? [0, 0], P.B ?? [0, 0]), P.C ?? [0, 0]), 1 / 3);
    for (const side of sidesWithPoints) {
      const ptSpec = pointsOnSpec[side];
      if (!ptSpec) continue;
      if (Opx && specCenter && len(sub(ptSpec, specCenter)) < 1e-6) continue;
      const ptName = strVal(s[`point${side}`], "", 4).trim();
      if (!ptName) continue;
      const pp = mapPt(ptSpec);
      const outDir = unit(sub(pp, centPx));
      let c = add(pp, mul(outDir, 7 + reachEst(ptName, NAME_FS, outDir)));
      c = [clamp(c[0], 6, Math.max(6, W - 6)), clamp(c[1], 10, Math.max(10, H - 4))];
      out.push(textAt(pretty(ptName), c[0], c[1] + NAME_FS * 0.35, pal, W, H, { size: NAME_FS }));
    }
  }
  void cornersPx;
  return out.join("");
};

// ================= Segment addition =================
const segDefaults: S = {
  points: [{ name: "A", dot: true }, { name: "B", dot: true }, { name: "C", dot: true }],
  parts: [{ label: "2x+1", mode: "text", ticks: 0, size: "" }, { label: "3x-4", mode: "text", ticks: 0, size: "" }],
  spans: [{ from: 0, to: 2, label: "27", mode: "text" }],
  start: "none", end: "none", cross: -1, crossName: "", crossAngle: 90, crossSquare: true, turn: 0, labelSize: "medium",
};
type LinearExpr = { a: number; b: number; letter: string | null };
function readLinearPure(textRaw: string): LinearExpr | null {
  const src2 = String(textRaw ?? "").replace(/−/g, "-").replace(/[·×]/g, "*").replace(/\s+/g, "");
  if (!src2) return null;
  let i = 0;
  let letter: string | null = null;
  const EPS = 1e-9;
  type L = { a: number; b: number };
  const peekCh = (): string | undefined => src2[i];
  const addL = (p: L, q: L, k = 1): L => ({ a: p.a + k * q.a, b: p.b + k * q.b });
  const mulL = (p: L, q: L): L | null => (Math.abs(p.a) > EPS && Math.abs(q.a) > EPS ? null : { a: p.a * q.b + q.a * p.b, b: p.b * q.b });
  function exprL(): L | null {
    let sign = 1;
    if (peekCh() === "+" || peekCh() === "-") sign = src2[i++] === "-" ? -1 : 1;
    let t = termL();
    if (!t) return null;
    let out = { a: sign * t.a, b: sign * t.b };
    while (peekCh() === "+" || peekCh() === "-") { const k = src2[i++] === "-" ? -1 : 1; t = termL(); if (!t) return null; out = addL(out, t, k); }
    return out;
  }
  function termL(): L | null {
    let out = factorL();
    if (!out) return null;
    for (;;) {
      if (peekCh() === "*") { i++; const f = factorL(); if (!f) return null; out = mulL(out, f); }
      else if (peekCh() === "/") { i++; const f = factorL(); if (!f || Math.abs(f.a) > EPS || Math.abs(f.b) < EPS) return null; out = { a: out.a / f.b, b: out.b / f.b }; }
      else if (peekCh() !== undefined && /[0-9.(\p{L}]/u.test(peekCh() as string)) { const f = factorL(); if (!f) return null; out = mulL(out, f); }
      else return out;
      if (!out) return null;
    }
  }
  function factorL(): L | null {
    const c = peekCh();
    if (c === undefined) return null;
    if (c === "(") { i++; const inner = exprL(); if (!inner || peekCh() !== ")") return null; i++; return inner; }
    if (/[0-9.]/.test(c)) {
      const m = /^\d*\.?\d+|^\d+\./.exec(src2.slice(i));
      if (!m) return null;
      i += m[0].length;
      return { a: 0, b: Number(m[0]) };
    }
    if (/\p{L}/u.test(c) && c !== "π") {
      if (letter && letter !== c) return null;
      letter = c; i++;
      return { a: 1, b: 0 };
    }
    return null;
  }
  const out = exprL();
  if (!out || i !== src2.length) return null;
  return { ...out, letter: Math.abs(out.a) > EPS ? letter : null };
}
const segRender: Render = (settings, width, height, pal) => {
  const sRaw = src(settings);
  const [W, H] = boxWh(sRaw, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(17 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 28);
  const NAMES = "ABCDEFG";
  type SegPt = { name: string; dot: boolean };
  type SegPart = { label: string; mode: string; ticks: number; size: string };
  type SegSpan = { from: number; to: number; label: string; mode: string };
  const rawPoints = list(sRaw.points, 7);
  const pointSrc = rawPoints.length ? rawPoints : (segDefaults.points as SegPt[]);
  const points: SegPt[] = pointSrc.slice(0, 7).map((p) => {
    const o = p && typeof p === "object" ? (p as S) : {};
    return { name: strVal(o.name, "", 4), dot: boolVal(o.dot, true) };
  });
  while (points.length < 2) points.push({ name: NAMES[points.length] ?? "", dot: true });
  const rawParts = list(sRaw.parts, 512);
  const partSrc = rawParts.length ? rawParts : (segDefaults.parts as SegPart[]);
  const parts: SegPart[] = points.slice(1).map((_, idx) => {
    const o = partSrc[idx] && typeof partSrc[idx] === "object" ? (partSrc[idx] as S) : {};
    const mode = oneOf(o.mode, ["text", "blank", "none"] as const, "text");
    return { label: strVal(o.label, "", 40), mode, ticks: clamp(Math.round(num(o.ticks, 0, -9, 99)), 0, 3), size: strVal(o.size, "", 12) };
  });
  const rawSpans = list(sRaw.spans, 512);
  const spanSrc = rawSpans.length ? rawSpans : (segDefaults.spans as SegSpan[]);
  let spans: SegSpan[] = spanSrc.map((sp) => {
    const o = sp && typeof sp === "object" ? (sp as S) : {};
    let from = Math.round(num(o.from, -1, -99, 99)), to = Math.round(num(o.to, -1, -99, 99));
    if (from > to) { const tmp = from; from = to; to = tmp; }
    return { from, to, label: strVal(o.label, "", 40), mode: oneOf(o.mode, ["text", "blank", "none"] as const, "text") };
  }).filter((sp) => sp.from >= 0 && sp.to < points.length && sp.to > sp.from).slice(0, 3);
  const startEnd = oneOf(sRaw.start, ["none", "triangle", "line"] as const, "none");
  const endEnd = oneOf(sRaw.end, ["none", "triangle", "line"] as const, "none");
  let crossIdx = Math.round(num(sRaw.cross, -1, -99, 99));
  if (!(crossIdx >= 0 && crossIdx < points.length)) crossIdx = -1;
  const crossName = strVal(sRaw.crossName, "", 4);
  const crossAngle = clamp(Math.round(num(sRaw.crossAngle, 90, -999, 999)), 20, 160);
  const crossSquare = boolVal(sRaw.crossSquare, true);
  const turnDeg = clamp(Math.round(num(sRaw.turn, 0, -90, 90)), -90, 90);
  // solve lengths (simplified port of solve.ts)
  const givenText = (label: string, mode: string): string => (mode === "text" ? label.trim() : "");
  const partText = parts.map((p) => givenText(p.label, p.mode));
  const spanText = spans.map((sp) => givenText(sp.label, sp.mode));
  const readL = (t: string): LinearExpr | null => (t ? readLinearPure(t) : null);
  const partLin = partText.map(readL);
  const spanLin = spanText.map(readL);
  spans.forEach((sp, k) => { if (sp.to - sp.from === 1 && !partText[sp.from] && spanLin[k]) partLin[sp.from] = spanLin[k] ?? null; });
  const solvedParts: Array<number | null> = parts.map(() => null);
  {
    const EPS = 1e-9;
    const eqs: Array<{ a: number; b: number }> = [];
    spans.forEach((sp, k) => {
      const inside = partLin.slice(sp.from, sp.to);
      const spanL = spanLin[k];
      if (!spanL || inside.some((p) => !p)) return;
      const sum = inside.reduce((t, p) => ({ a: t.a + (p?.a ?? 0), b: t.b + (p?.b ?? 0) }), { a: 0, b: 0 });
      eqs.push({ a: sum.a - spanL.a, b: sum.b - spanL.b });
    });
    for (const ticks of [1, 2, 3]) {
      const same = parts.map((p, k) => (p.ticks === ticks ? k : -1)).filter((k) => k >= 0);
      if (same.length < 2) continue;
      for (const k of same.slice(1)) {
        const p = partLin[same[0] ?? 0], q = partLin[k];
        if (p && q) eqs.push({ a: p.a - q.a, b: p.b - q.b });
      }
    }
    const lettersSet = new Set([...partLin, ...spanLin].map((l) => l?.letter).filter(Boolean));
    let value = 0;
    if (lettersSet.size === 1) {
      const first = eqs.find((e) => Math.abs(e.a) > EPS);
      if (first) value = -first.b / first.a;
    }
    const atVal = (l: LinearExpr | null): number | null => {
      if (!l) return null;
      const v = Math.round((l.a * value + l.b) * 1000) / 1000;
      return Number.isFinite(v) ? v : null;
    };
    partLin.forEach((l, k) => { solvedParts[k] = atVal(l); });
  }
  const sizesRaw = parts.map((p, k) => {
    const typed = measureOf2(p.size);
    if (typed !== null && typed > 0) return typed;
    const v = solvedParts[k];
    return v !== null && v !== undefined && v > 0 ? v : null;
  });
  const knownSizes = sizesRaw.filter((v): v is number => v !== null);
  const fillSize = knownSizes.length ? knownSizes.reduce((a, b) => a + b, 0) / knownSizes.length : 1;
  const sizes0 = sizesRaw.map((v) => v ?? fillSize);
  const mostSize = Math.max(...sizes0, 1e-9);
  const sizes = sizes0.map((v) => Math.max(v, mostSize * 0.2));
  const totalSize = sizes.reduce((a, b) => a + b, 0) || 1;
  const estBoxW = (label: string, mode: string): number => (mode === "blank" ? FS * 2.6 : mode === "text" ? estW(pretty(label), FS) : 0);
  const needScale = Math.max(...sizes.map((v, k) => Math.max(48, estBoxW(partText[k] ?? "", parts[k]?.mode ?? "text") + 16, (parts[k]?.ticks ?? 0) * 5 + 24) / Math.max(v, 1e-9)), 0);
  const lineScaleFig = Math.min(1000 / totalSize, Math.max(420 / totalSize, needScale));
  const atFig: number[] = [0];
  for (const v of sizes) atFig.push((atFig[atFig.length - 1] ?? 0) + v * lineScaleFig);
  const turnRad = turnDeg * RAD;
  const tDir: Pt = [Math.cos(turnRad), -Math.sin(turnRad)];
  const upDir: Pt = [-Math.sin(turnRad), -Math.cos(turnRad)];
  const downDir: Pt = mul(upDir, -1);
  const Pfig = (u: number, v = 0): Pt => add(mul(tDir, u), mul(upDir, v));
  // collect fig points for fitting (line ends, cross ends)
  const EXT = 42, CROSS_LEN = 72;
  const endOff = (cap: string): number => (cap === "none" ? 0 : EXT);
  const figPts: Pt[] = [
    Pfig(-endOff(startEnd)), Pfig((atFig[atFig.length - 1] ?? 0) + endOff(endEnd)),
    ...atFig.map((u) => Pfig(u)),
  ];
  let crossDirFig: Pt | null = null;
  if (crossIdx >= 0) {
    const th = crossAngle * RAD;
    crossDirFig = add(mul(tDir, Math.cos(th)), mul(upDir, Math.sin(th)));
    const c = Pfig(atFig[crossIdx] ?? 0);
    figPts.push(add(c, mul(crossDirFig, CROSS_LEN)), add(c, mul(crossDirFig, -CROSS_LEN)));
  }
  // spans depth approx for fitting: points below
  const spanRowsCount = Math.max(1, spans.length);
  figPts.push(Pfig(0, -(40 + spanRowsCount * 44)), Pfig(atFig[atFig.length - 1] ?? 0, -(40 + spanRowsCount * 44)), Pfig(0, 40));
  const mapF = fitMap(figPts, W, H, clamp(Math.min(W, H) * 0.08, 14, 30));
  const M = (p: Pt): Pt => mapF(p);
  const ink = inkOf(pal);
  const out: string[] = [];
  const HEADLEN = 13 * fitK, HEADW = 6 * fitK;
  const headAt = (tipFig: Pt, dirFig: Pt, filled: boolean) => {
    const tip = M(tipFig);
    const dirPx = unit(sub(M(add(tipFig, dirFig)), tip));
    const hp = headPoly(tip, dirPx, HEADLEN, HEADW);
    out.push(filled ? polygonP(hp, ink) : polylineP(hp, ink, 2));
  };
  // main line
  const tipA = Pfig(-endOff(startEnd)), tipB = Pfig((atFig[atFig.length - 1] ?? 0) + endOff(endEnd));
  const stopPt = (cap: string, tip: Pt, dirAway: Pt): Pt => {
    if (cap !== "triangle") return tip;
    const tipPx = M(tip);
    const dirPx = unit(sub(M(add(tip, dirAway)), tipPx));
    return add(tipPx, mul(dirPx, -HEADLEN * 0.6));
  };
  const mainA = stopPt(startEnd, tipA, mul(tDir, -1));
  const mainB = stopPt(endEnd, tipB, tDir);
  out.push(segP(mainA, mainB, ink, 2.2));
  if (startEnd === "triangle") headAt(tipA, mul(tDir, -1), true);
  else if (startEnd === "line") headAt(tipA, mul(tDir, -1), false);
  if (endEnd === "triangle") headAt(tipB, tDir, true);
  else if (endEnd === "line") headAt(tipB, tDir, false);
  // crossing line
  if (crossIdx >= 0 && crossDirFig) {
    const cFig = Pfig(atFig[crossIdx] ?? 0);
    const hi = add(cFig, mul(crossDirFig, CROSS_LEN)), lo = add(cFig, mul(crossDirFig, -CROSS_LEN));
    const loStop: Pt = (() => { const lp = M(lo); const dp = unit(sub(M(hi), lp)); return add(lp, mul(dp, HEADLEN * 0.6)); })();
    const hiStop: Pt = (() => { const hp = M(hi); const dp = unit(sub(M(lo), hp)); return add(hp, mul(dp, HEADLEN * 0.6)); })();
    out.push(segP(loStop, hiStop, ink, 2));
    headAt(hi, crossDirFig, true);
    headAt(lo, mul(crossDirFig, -1), true);
    if (crossAngle === 90 && crossSquare) {
      const cPx = M(cFig);
      const tPx = unit(sub(M(add(cFig, tDir)), cPx)), uPx = unit(sub(M(add(cFig, upDir)), cPx));
      const q = 12 * fitK;
      out.push(polylineP([add(cPx, mul(tPx, q)), add(cPx, add(mul(tPx, q), mul(uPx, q))), add(cPx, mul(uPx, q))], ink, 1.6));
    }
    if (crossName.trim()) {
      const outDirFig = unit(add(crossDirFig, mul(tDir, -0.35)));
      const at = add(M(hi), mul(unit(sub(M(add(hi, outDirFig)), M(hi))), 6 + reachEst(crossName, NAME_FS, unit(sub(M(add(hi, outDirFig)), M(hi))))));
      out.push(textAt(pretty(crossName.trim()), at[0], at[1] + NAME_FS * 0.35, pal, W, H, { size: NAME_FS }));
    }
  }
  // dots
  points.forEach((p, k) => { if (p.dot) out.push(dotP(M(Pfig(atFig[k] ?? 0)), 4.2 * fitK, ink)); });
  // part ticks + labels above
  parts.forEach((p, k) => {
    const aPx = M(Pfig(atFig[k] ?? 0)), bPx = M(Pfig(atFig[k + 1] ?? 0));
    const midPx = midpoint(aPx, bPx);
    const midU = ((atFig[k] ?? 0) + (atFig[k + 1] ?? 0)) / 2;
    const upPx = unit(sub(M(add(Pfig(midU, 0), upDir)), midPx));
    if (p.ticks) {
      const tPx = unit(sub(bPx, aPx));
      for (let i = 0; i < p.ticks; i++) {
        const c = add(midPx, mul(tPx, (i - (p.ticks - 1) / 2) * 5 * fitK));
        out.push(segP(add(c, mul(upPx, 8 * fitK)), add(c, mul(upPx, -8 * fitK)), ink, 1.8));
      }
    }
    if (p.mode === "blank") {
      const c = add(midPx, mul(upPx, 20 * fitK));
      out.push(blankAt(c[0], c[1], FS * 2.6, pal, W, H));
    } else if (p.mode === "text" && p.label.trim()) {
      const c = add(midPx, mul(upPx, 14 * fitK + reachEst(pretty(p.label), FS, upPx)));
      out.push(textAt(pretty(p.label), c[0], c[1] + FS * 0.35, pal, W, H, { size: FS }));
    }
  });
  // point names below
  let nameDepthPx = 0;
  points.forEach((p, k) => {
    const nm = p.name.trim();
    if (!nm) return;
    const ptPx = M(Pfig(atFig[k] ?? 0));
    let outDir = unit(sub(M(add(Pfig(atFig[k] ?? 0), downDir)), ptPx));
    if (k === crossIdx && crossDirFig) {
      const sideSign = crossAngle <= 90 ? 1 : -1;
      const od = unit(add(downDir, mul(tDir, sideSign * 1.3)));
      outDir = unit(sub(M(add(Pfig(atFig[k] ?? 0), od)), ptPx));
    }
    const dOff = (k === crossIdx ? 12 : 9) * fitK + reachEst(nm, NAME_FS, outDir);
    const c = add(ptPx, mul(outDir, dOff));
    nameDepthPx = Math.max(nameDepthPx, dOff + reachEst(nm, NAME_FS, downDir));
    out.push(textAt(pretty(nm), c[0], c[1] + NAME_FS * 0.35, pal, W, H, { size: NAME_FS }));
  });
  // spans: braces below (rows by shortest first, non-overlapping rows)
  const spanOrder = spans.map((sp, k) => ({ sp, k })).sort((a, b) => (a.sp.to - a.sp.from) - (b.sp.to - b.sp.from) || a.sp.from - b.sp.from);
  const rows: Array<Array<{ sp: SegSpan; k: number }>> = [];
  const rowOfSpan = new Map<number, number>();
  for (const item of spanOrder) {
    let r = rows.findIndex((row) => row.every((o) => item.sp.to <= o.sp.from || item.sp.from >= o.sp.to));
    if (r < 0) r = rows.push([]) - 1;
    (rows[r] ?? []).push(item);
    rowOfSpan.set(item.k, r);
  }
  const crossDepthFig = crossIdx >= 0 ? CROSS_LEN * Math.sin(crossAngle * RAD) + 4 : 0;
  let depthFig = Math.max(36, crossDepthFig) + 10;
  const bracePathPx = (aFig: Pt, bFig: Pt, depthFigBrace: number): string => {
    const along = sub(bFig, aFig);
    const L = len(along);
    const t = unit(along);
    const nrm = downDir;
    const q = Math.min(depthFigBrace / 2, L / 4);
    const h = depthFigBrace / 2;
    const m = midpoint(aFig, bFig);
    const atPt = (base: Pt, u: number, v: number): Pt => add(base, add(mul(t, u), mul(nrm, v)));
    const ptS = (p: Pt): string => { const mp = M(p); return `${F(mp[0])},${F(mp[1])}`; };
    return [
      `M${ptS(aFig)}`,
      `Q${ptS(atPt(aFig, 0, h))} ${ptS(atPt(aFig, q, h))}`,
      `L${ptS(atPt(m, -q, h))}`,
      `Q${ptS(atPt(m, 0, h))} ${ptS(atPt(m, 0, depthFigBrace))}`,
      `Q${ptS(atPt(m, 0, h))} ${ptS(atPt(m, q, h))}`,
      `L${ptS(atPt(bFig, -q, h))}`,
      `Q${ptS(atPt(bFig, 0, h))} ${ptS(bFig)}`,
    ].join(" ");
  };
  for (let r = 0; r < rows.length; r++) {
    let rowDepth = 11;
    for (const { sp, k } of spanOrder) {
      if (rowOfSpan.get(k) !== r) continue;
      const aFig = Pfig(atFig[sp.from] ?? 0, -depthFig);
      const bFig = Pfig(atFig[sp.to] ?? 0, -depthFig);
      out.push(`<path d="${bracePathPx(aFig, bFig, 11)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
      const mode = sp.mode;
      const tipFig = Pfig(((atFig[sp.from] ?? 0) + (atFig[sp.to] ?? 0)) / 2, -depthFig - 11);
      const tipPx = M(tipFig);
      if (mode === "blank") {
        const c = add(tipPx, mul(unit(sub(M(add(tipFig, downDir)), tipPx)), 16 * fitK));
        out.push(blankAt(c[0], c[1], FS * 2.6, pal, W, H));
        rowDepth = Math.max(rowDepth, 11 + 16 * fitK + FS * 0.4);
      } else if (mode === "text" && sp.label.trim()) {
        const dPx = unit(sub(M(add(tipFig, downDir)), tipPx));
        const c = add(tipPx, mul(dPx, 5 + reachEst(pretty(sp.label), FS, dPx)));
        out.push(textAt(pretty(sp.label), c[0], c[1] + FS * 0.35, pal, W, H, { size: FS }));
        rowDepth = Math.max(rowDepth, 11 + 5 + reachEst(pretty(sp.label), FS, dPx) * 2);
      }
    }
    depthFig += (rowDepth / fitK) * 0.6 + 14;
  }
  void nameDepthPx;
  return out.join("");
};

// ================= Circle =================
const circleDefaults: S = {
  points: [
    { id: "p1", name: "A", dir: "210", dist: "1" },
    { id: "p2", name: "B", dir: "330", dist: "1" },
    { id: "p3", name: "C", dir: "100", dist: "1" },
  ],
  lines: [
    { id: "l1", kind: "join", a: "o", b: "p1", side: "left", runA: false, runB: false, capA: "none", capB: "none", style: "solid", label: "none", text: "", ticks: 0, arrows: 0, flip: false, toA: "", toB: "" },
    { id: "l2", kind: "join", a: "o", b: "p2", side: "left", runA: false, runB: false, capA: "none", capB: "none", style: "solid", label: "none", text: "", ticks: 0, arrows: 0, flip: false, toA: "", toB: "" },
    { id: "l3", kind: "join", a: "p3", b: "p1", side: "left", runA: false, runB: false, capA: "none", capB: "none", style: "solid", label: "none", text: "", ticks: 0, arrows: 0, flip: false, toA: "", toB: "" },
    { id: "l4", kind: "join", a: "p3", b: "p2", side: "left", runA: false, runB: false, capA: "none", capB: "none", style: "solid", label: "none", text: "", ticks: 0, arrows: 0, flip: false, toA: "", toB: "" },
  ],
  angles: {
    "o@l1+~l2+": { label: "measure", text: "", mark: "1", shade: 0 },
    "p3@l3+~l4+": { label: "text", text: "x", mark: "1", shade: 0 },
  },
  arcs: {}, faces: {}, marks: {},
  centerName: "O", centerDot: true, dots: true, radius: "6", unit: "cm", round: 1, labelSize: "medium",
};
const CIRCLE_RUN = 0.45, CIRCLE_TANGENT = 0.9;
const circleRender: Render = (settings, width, height, pal) => {
  const sRaw = src(settings), dflt = circleDefaults;
  const [W, H] = boxWh(sRaw, width, height);
  const fitK = clamp(Math.min(W, H) / 300, 0.45, 1.4);
  const FS = clamp(16 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 26);
  const NAME_FS = clamp(17 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 28);
  const roundPlaces = roundVal(sRaw.round, 1);
  type CPoint = { id: string; name: string; dir: string; dist: string };
  type CLine = {
    id: string; kind: string; a: string; b: string; side: string; runA: boolean; runB: boolean;
    capA: string; capB: string; style: string; label: string; text: string; ticks: number; arrows: number; flip: boolean; toA: string; toB: string;
  };
  const withIdsC = <T extends { id: string }>(items: T[], prefix: string): T[] => {
    const used2 = new Set<string>();
    const ok = (id: string): boolean => new RegExp(`^${prefix}\\d{1,3}$`).test(id);
    let nxt = 1 + Math.max(0, ...items.map((x) => (ok(x.id) ? Number(x.id.slice(1)) : 0)));
    return items.map((x) => { const id = ok(x.id) && !used2.has(x.id) ? x.id : `${prefix}${nxt++}`; used2.add(id); return { ...x, id }; });
  };
  const pointsRaw = list(sRaw.points, 12);
  const pointSrc = pointsRaw.length ? pointsRaw : (dflt.points as CPoint[]);
  const points: CPoint[] = withIdsC(pointSrc.slice(0, 12).map((p) => {
    const o = p && typeof p === "object" ? (p as S) : {};
    return { id: String(o.id ?? ""), name: cleanName(o.name, ""), dir: strVal(o.dir, "", 20), dist: strVal(o.dist, "1", 20) };
  }), "p");
  const pointIds = new Set(["o", ...points.map((p) => p.id)]);
  const linesRaw = list(sRaw.lines, 24);
  const lineSrc = linesRaw.length ? linesRaw : (dflt.lines as CLine[]);
  type RawLine = CLine;
  const linesAll: RawLine[] = withIdsC(lineSrc.slice(0, 24).map((l) => {
    const o = l && typeof l === "object" ? (l as S) : {};
    const kind = oneOf(o.kind, ["join", "tangent", "from"] as const, "join");
    return {
      id: String(o.id ?? ""), kind, a: strVal(o.a, "", 400), b: kind === "join" ? strVal(o.b, "", 400) : "",
      side: oneOf(o.side, ["left", "right"] as const, "left"),
      runA: boolVal(o.runA, kind === "tangent"), runB: boolVal(o.runB, kind === "tangent"),
      capA: capVal(o.capA, "none"), capB: capVal(o.capB, "none"),
      style: lineStyleVal(o.style, "solid"), label: angleLabelVal(o.label, "none"), text: strVal(o.text, "", 40),
      ticks: markVal(o.ticks, 0), arrows: markVal(o.arrows, 0), flip: boolVal(o.flip, false),
      toA: /^l\d{1,3}$/.test(String(o.toA ?? "")) ? String(o.toA) : "",
      toB: /^l\d{1,3}$/.test(String(o.toB ?? "")) ? String(o.toB) : "",
    };
  }), "l");
  const isMidKey = (key: string): boolean => key.endsWith(":mid");
  const touchPtOf = (P: Pt, side: string): Pt | null => {
    const dist = len(P);
    if (dist < 1 + 1e-6) return null;
    const turn = Math.acos(clamp(1 / dist, -1, 1)) / RAD;
    const baseDeg = ((Math.atan2(P[1], P[0]) / RAD) % 360 + 360) % 360;
    const deg = baseDeg + (side === "right" ? turn : -turn);
    return [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  };
  const where = new Map<string, Pt>([["o", [0, 0]]]);
  for (const p of points) {
    const dv = measureOf2(p.dir);
    const rv = measureOf2(p.dist);
    if (dv == null || rv == null || rv < 0.1 || rv > 5) continue;
    const deg = ((dv % 360) + 360) % 360;
    where.set(p.id, rv === 1 ? [Math.cos(deg * RAD), Math.sin(deg * RAD)] : mul([Math.cos(deg * RAD), Math.sin(deg * RAD)], rv));
  }
  // touches first
  for (const l of linesAll) {
    if (l.kind !== "from") continue;
    const P = where.get(l.a);
    const T = P ? touchPtOf(P, l.side) : null;
    if (P && T) where.set(`${l.id}:t`, T);
  }
  const touchesSet = new Set(linesAll.filter((l) => l.kind === "from" && pointIds.has(l.a) && l.a !== "o" && where.has(`${l.id}:t`)).map((l) => `${l.id}:t`));
  const midsSet = new Set(linesAll.filter((l) => l.kind === "join" && !isMidKey(l.a) && !isMidKey(l.b) && where.has(l.a) && where.has(l.b)).map((l) => `${l.id}:mid`));
  const placeOk = (key: string): boolean => pointIds.has(key) || touchesSet.has(key) || midsSet.has(key);
  const keptLines = linesAll.filter((l) => {
    if (l.kind === "tangent") return pointIds.has(l.a) && l.a !== "o" && (l.runA || l.runB) && where.has(l.a);
    if (l.kind === "from") return touchesSet.has(`${l.id}:t`);
    return placeOk(l.a) && placeOk(l.b) && l.a !== l.b && where.has(l.a) && where.has(l.b);
  });
  // geometry lines
  type GeoLine = { id: string; line: CLine; P: Pt; d: Pt; length: number; lo: number; hi: number };
  const meetsCircle = (P: Pt, d: Pt): number[] => {
    const b = dot(P, d);
    const disc = b * b - (dot(P, P) - 1);
    if (disc < 1e-12) return [];
    const r = Math.sqrt(disc);
    return [-b - r, -b + r];
  };
  const geoMap = new Map<string, GeoLine>();
  for (const l of keptLines) {
    const P = where.get(l.a);
    if (!P) continue;
    if (l.kind === "from") {
      const T = where.get(`${l.id}:t`);
      if (!T) continue;
      const length = len(sub(T, P));
      geoMap.set(l.id, { id: l.id, line: l, P, d: unit(sub(T, P)), length, lo: l.runA ? -CIRCLE_RUN : 0, hi: length + (l.runB ? CIRCLE_RUN : 0) });
      continue;
    }
    if (l.kind === "tangent") {
      if (Math.abs(len(P) - 1) < 1e-6) geoMap.set(l.id, { id: l.id, line: l, P, d: perp(P), length: 0, lo: l.runA ? -CIRCLE_TANGENT : 0, hi: l.runB ? CIRCLE_TANGENT : 0 });
      continue;
    }
    const Q = where.get(l.b);
    if (!Q || len(sub(Q, P)) < 1e-6) continue;
    const length = len(sub(Q, P));
    const d = unit(sub(Q, P));
    const meets = meetsCircle(P, d);
    const pastA = Math.max(0, ...meets.map((m) => -m).filter((m) => m > 1e-6), 0);
    const pastB = Math.max(0, ...meets.map((m) => m - length).filter((m) => m > 1e-6), 0);
    const lo = l.runA ? -(pastA + CIRCLE_RUN) : 0;
    const hi = length + (l.runB ? pastB + CIRCLE_RUN : 0);
    geoMap.set(l.id, { id: l.id, line: l, P, d, length, lo, hi });
    if (!isMidKey(l.a) && !isMidKey(l.b)) where.set(`${l.id}:mid`, mul(add(P, Q), 0.5));
  }
  // run-to-line ends
  const meetAtPt = (g: GeoLine, other: GeoLine, end: "a" | "b"): number | null => {
    const k = cross(g.d, other.d);
    if (Math.abs(k) < 1e-9) return null;
    const t = cross(sub(other.P, g.P), other.d) / k;
    if (len(add(g.P, mul(g.d, t))) > 6) return null;
    return end === "a" ? (t < -1e-6 ? t : null) : t > g.length + 1e-6 ? t : null;
  };
  for (const g of geoMap.values()) {
    for (const end of ["a", "b"] as const) {
      const otherId = end === "a" ? g.line.toA : g.line.toB;
      const other = otherId ? geoMap.get(otherId) : undefined;
      const run = end === "a" ? g.line.runA : g.line.runB;
      if (other && run) {
        const t = meetAtPt(g, other, end);
        if (t !== null) { if (end === "a") g.lo = t; else g.hi = t; }
      }
    }
  }
  const geoLines = keptLines.map((l) => geoMap.get(l.id)).filter((g): g is GeoLine => !!g);
  // nodes
  type CNode = { key: string; at: Pt; kind: string; onCircle: boolean };
  const nodes: CNode[] = [{ key: "o", at: [0, 0], kind: "center", onCircle: false }];
  const isOnC = (p: Pt): boolean => Math.abs(len(p) - 1) < 1e-6;
  for (const p of points) { const at = where.get(p.id); if (at) nodes.push({ key: p.id, at, kind: "point", onCircle: isOnC(at) }); }
  for (const l of keptLines) { const T = where.get(`${l.id}:t`); if (T && !nodes.some((n) => len(sub(n.at, T)) < 1e-6)) nodes.push({ key: `${l.id}:t`, at: T, kind: "touch", onCircle: true }); }
  const marksRec: Record<string, string> = Object.create(null) as Record<string, string>;
  const rawMarks = sRaw.marks && typeof sRaw.marks === "object" ? (sRaw.marks as S) : {};
  for (const [key, val] of Object.entries(rawMarks).slice(0, 512)) marksRec[key] = cleanName(val, "");
  for (const l of keptLines) {
    const key = `${l.id}:mid`;
    const Mpt = where.get(key);
    const usedMid = key in marksRec || keptLines.some((x) => x.a === key || x.b === key);
    if (Mpt && usedMid && !nodes.some((n) => len(sub(n.at, Mpt)) < 1e-6)) nodes.push({ key, at: Mpt, kind: "mid", onCircle: isOnC(Mpt) });
  }
  const nearNode = (v: Pt): CNode | undefined => nodes.find((n) => len(sub(n.at, v)) < 1e-6);
  const pointAtLine = (g: GeoLine, s2: number): Pt => add(g.P, mul(g.d, s2));
  for (const g of geoLines) {
    if (g.line.kind === "tangent") continue;
    const foundMeets = meetsCircle(g.P, g.d).filter((m) => m > g.lo - 1e-6 && m < g.hi + 1e-6 && !nearNode(pointAtLine(g, m)));
    for (const part of ["a", "m", "b"] as const) {
      const here = foundMeets.filter((m) => (part === "a" ? m < 0 : part === "b" ? m > g.length : m >= 0 && m <= g.length)).sort((x, y) => (part === "a" ? y - x : x - y));
      here.forEach((m, i) => nodes.push({ key: `${g.id}:${part}${i + 1}`, at: pointAtLine(g, m), kind: "meet", onCircle: true }));
    }
  }
  const crossingsC: Array<{ at: Pt; ids: Set<string> }> = [];
  for (let i = 0; i < geoLines.length; i++) for (let j = i + 1; j < geoLines.length; j++) {
    const a = geoLines[i]!, b = geoLines[j]!;
    const k = cross(a.d, b.d);
    if (Math.abs(k) < 1e-9) continue;
    const sa = cross(sub(b.P, a.P), b.d) / k;
    const sb = cross(sub(b.P, a.P), a.d) / k;
    if (sa < a.lo - 1e-6 || sa > a.hi + 1e-6 || sb < b.lo - 1e-6 || sb > b.hi + 1e-6) continue;
    const x = pointAtLine(a, sa);
    if (nearNode(x)) continue;
    const same = crossingsC.find((c) => len(sub(c.at, x)) < 1e-6);
    if (same) { same.ids.add(a.id); same.ids.add(b.id); } else crossingsC.push({ at: x, ids: new Set([a.id, b.id]) });
  }
  for (const c of crossingsC) {
    const key = [...c.ids].sort((x, y) => (parseInt(x.slice(1), 10) || 0) - (parseInt(y.slice(1), 10) || 0)).join(".");
    nodes.push({ key, at: c.at, kind: "crossing", onCircle: false });
  }
  const degOfPt = (u: Pt): number => ((Math.atan2(u[1], u[0]) / RAD) % 360 + 360) % 360;
  type CRay = { ray: string; u: Pt; room: number };
  interface CCorner { node: CNode; rays: CRay[]; angles: Array<{ key: string; node: string; from: CRay; to: CRay; measure: number }> }
  const cornersC: CCorner[] = nodes.map((node) => {
    const allR: CRay[] = [];
    for (const g of geoLines) {
      const v = sub(node.at, g.P);
      if (Math.abs(cross(g.d, v)) > 1e-6) continue;
      const t = dot(v, g.d);
      if (t < g.lo - 1e-6 || t > g.hi + 1e-6) continue;
      if (t < g.hi - 1e-6) allR.push({ ray: `${g.id}+`, u: g.d, room: g.hi - t });
      if (t > g.lo + 1e-6) allR.push({ ray: `${g.id}-`, u: mul(g.d, -1), room: t - g.lo });
    }
    allR.sort((x, y) => (parseInt(x.ray.slice(1), 10) || 0) - (parseInt(y.ray.slice(1), 10) || 0) || (x.ray < y.ray ? -1 : 1));
    const rays: CRay[] = [];
    for (const r of allR) {
      const twin = rays.find((x) => len(sub(x.u, r.u)) < 1e-7);
      if (twin) twin.room = Math.max(twin.room, r.room);
      else rays.push(r);
    }
    rays.sort((x, y) => degOfPt(x.u) - degOfPt(y.u));
    const angles: CCorner["angles"] = [];
    if (rays.length >= 2) {
      rays.forEach((r, i) => {
        const nxt = rays[(i + 1) % rays.length] ?? r;
        const measure = ((degOfPt(nxt.u) - degOfPt(r.u)) % 360 + 360) % 360;
        if (measure < 1e-6 || Math.abs(measure - 180) < 1e-6 || (node.kind !== "center" && measure > 180)) return;
        angles.push({ key: `${node.key}@${r.ray}~${nxt.ray}`, node: node.key, from: r, to: nxt, measure });
      });
    }
    return { node, rays, angles };
  });
  const onCircleNodes = nodes.filter((n) => n.onCircle).map((n) => ({ key: n.key, deg: degOfPt(n.at) })).sort((a, b) => a.deg - b.deg);
  interface CArc { key: string; from: string; to: string; start: number; sweep: number }
  const arcsC: CArc[] = [];
  if (onCircleNodes.length === 1) { const o1 = onCircleNodes[0]!; arcsC.push({ key: `${o1.key}~${o1.key}`, from: o1.key, to: o1.key, start: o1.deg, sweep: 360 }); }
  else onCircleNodes.forEach((n, i) => {
    const nxt = onCircleNodes[(i + 1) % onCircleNodes.length] ?? n;
    const sweep = ((nxt.deg - n.deg) % 360 + 360) % 360;
    if (sweep > 1e-6) arcsC.push({ key: `${n.key}~${nxt.key}`, from: n.key, to: nxt.key, start: n.deg, sweep });
  });
  // angle/arc styles
  const angleStylesC: Record<string, ReturnType<typeof validAngleStyle>> = Object.create(null) as Record<string, ReturnType<typeof validAngleStyle>>;
  const rawAnglesC = sRaw.angles && typeof sRaw.angles === "object" ? (sRaw.angles as S) : dflt.angles as S;
  const lineIdsSet = new Set(keptLines.map((l) => l.id));
  const nodeKeysSet = new Set(nodes.map((n) => n.key));
  for (const [key, val] of Object.entries(rawAnglesC).slice(0, 512)) {
    const idsIn = key.match(/[pl]\d+/g) ?? [];
    if (!idsIn.every((id) => pointIds.has(id) || lineIdsSet.has(id))) continue;
    angleStylesC[key] = validAngleStyle(val);
  }
  type ArcStyleC = { label: string; text: string; ticks: number; draw: string };
  const arcStylesC: Record<string, ArcStyleC> = Object.create(null) as Record<string, ArcStyleC>;
  const rawArcsC = sRaw.arcs && typeof sRaw.arcs === "object" ? (sRaw.arcs as S) : {};
  for (const [key, val] of Object.entries(rawArcsC).slice(0, 512)) {
    const o = val && typeof val === "object" ? (val as S) : {};
    const idsIn = key.match(/[pl]\d+/g) ?? [];
    if (!idsIn.every((id) => pointIds.has(id) || lineIdsSet.has(id) || nodeKeysSet.has(id))) continue;
    arcStylesC[key] = {
      label: oneOf(o.label, ["none", "degrees", "length", "text"] as const, "none"),
      text: strVal(o.text, "", 40), ticks: markVal(o.ticks, 0),
      draw: oneOf(o.draw, ["normal", "bold", "blue", "red", "green", "hidden"] as const, "normal"),
    };
  }
  const centerName = cleanName(sRaw.centerName ?? dflt.centerName, "O");
  const centerDotF = boolVal(sRaw.centerDot, true);
  const dotsF = boolVal(sRaw.dots, true);
  const radiusVal = measureOf2(strVal(sRaw.radius, "6", 20));
  const radiusNum = radiusVal !== null && radiusVal > 0 ? radiusVal : null;
  const unitC = oneOf(sRaw.unit, UNITS_LIST, "cm");
  const unitTextC = unitC ? ` ${unitC}` : "";
  // fit: math coords -> px (y flip), include circle bbox + segment ends
  const fitPtsC: Pt[] = [[-1, -1], [1, 1]];
  for (const g of geoLines) { fitPtsC.push(pointAtLine(g, g.lo), pointAtLine(g, g.hi)); }
  const toPxRawC = (p: Pt): Pt => [p[0], -p[1]];
  const mapFC = fitMap(fitPtsC.map(toPxRawC), W, H, clamp(Math.min(W, H) * 0.09, 16, 34));
  const pxC = (p: Pt): Pt => mapFC(toPxRawC(p));
  const Rpx = len(sub(pxC([1, 0]), pxC([0, 0]))) || 50;
  const Cc = pxC([0, 0]);
  const ink = inkOf(pal);
  const out: string[] = [];
  const placed: Array<{ x: number; y: number; txt: string; size: number }> = [];
  const putTextC = (txt: string | null, c: Pt, size = FS) => {
    if (!txt) return;
    placed.push({ x: c[0], y: c[1], txt, size });
    out.push(textAt(txt, c[0], c[1] + size * 0.35, pal, W, H, { size }));
  };
  // circle / arcs
  const arcPathC = (startDeg: number, sweepDeg: number): string => {
    const aPt = mul([Math.cos(startDeg * RAD), Math.sin(startDeg * RAD)], 1);
    if (sweepDeg >= 360 - 1e-9) {
      const bPt = mul([Math.cos((startDeg + 180) * RAD), Math.sin((startDeg + 180) * RAD)], 1);
      const pa = pxC(aPt), pb = pxC(bPt);
      return `M${F(pa[0])},${F(pa[1])} A${F(Rpx)},${F(Rpx)} 0 1 0 ${F(pb[0])},${F(pb[1])} A${F(Rpx)},${F(Rpx)} 0 1 0 ${F(pa[0])},${F(pa[1])}`;
    }
    const bPt = mul([Math.cos((startDeg + sweepDeg) * RAD), Math.sin((startDeg + sweepDeg) * RAD)], 1);
    const pa = pxC(aPt), pb = pxC(bPt);
    return `M${F(pa[0])},${F(pa[1])} A${F(Rpx)},${F(Rpx)} 0 ${sweepDeg > 180 ? 1 : 0} 0 ${F(pb[0])},${F(pb[1])}`;
  };
  const anyHidden = arcsC.some((a) => (arcStylesC[a.key]?.draw ?? "normal") === "hidden");
  if (anyHidden) {
    for (const a of arcsC) {
      const st = arcStylesC[a.key];
      if (st?.draw === "hidden") continue;
      out.push(`<path d="${arcPathC(a.start, a.sweep)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(2)}" />`);
    }
  } else {
    out.push(`<circle cx="${F(Cc[0])}" cy="${F(Cc[1])}" r="${F(Rpx)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(2)}" />`);
  }
  for (const a of arcsC) {
    const st = arcStylesC[a.key] ?? { label: "none", text: "", ticks: 0, draw: "normal" };
    if (st.draw === "bold") out.push(`<path d="${arcPathC(a.start, a.sweep)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(4)}" />`);
    else if (st.draw === "blue" || st.draw === "red" || st.draw === "green") {
      const idx = st.draw === "blue" ? 0 : st.draw === "red" ? 1 : 2;
      out.push(`<path d="${arcPathC(a.start, a.sweep)}" fill="none" ${paintChunk("stroke", seriesPaint(pal, idx))} stroke-width="${F(3)}" />`);
    }
    const uMid = [Math.cos((a.start + a.sweep / 2) * RAD), Math.sin((a.start + a.sweep / 2) * RAD)] as Pt;
    const midPx = pxC(uMid);
    const outDirPx = unit(sub(midPx, Cc));
    if (st.ticks) {
      const tang = perp(outDirPx);
      for (let i = 0; i < st.ticks; i++) {
        const c = add(midPx, mul(tang, (i - (st.ticks - 1) / 2) * 5 * fitK));
        out.push(segP(add(c, mul(outDirPx, 7 * fitK)), add(c, mul(outDirPx, -7 * fitK)), ink, 1.8));
      }
    }
    let txt: string | null = null;
    if (st.label === "text") { const tx = pretty(st.text); txt = tx.trim() ? tx : null; }
    else if (st.label === "degrees") txt = `${roundTo(a.sweep, roundPlaces)}°`;
    else if (st.label === "length" && radiusNum !== null) txt = pretty(roundTo(a.sweep * RAD * radiusNum, roundPlaces)) + unitTextC;
    if (txt) putTextC(txt, add(midPx, mul(outDirPx, (st.ticks ? 13 * fitK : 8 * fitK) + reachEst(txt, FS, outDirPx))));
  }
  // shaded circular segments: settings.segments [{a,b,mid,shade}] — chord plus arc through mid-angle (degrees)
  const rawSegs = Array.isArray(sRaw.segments) ? sRaw.segments.slice(0, 8) : [];
  for (const segRaw of rawSegs) {
    const seg = segRaw && typeof segRaw === "object" ? segRaw as Record<string, unknown> : null;
    if (!seg) continue;
    const A = where.get(String(seg.a ?? "")), B = where.get(String(seg.b ?? ""));
    const midDeg = Number(seg.mid), shadeN = Math.round(Number(seg.shade ?? 0));
    if (!A || !B || !Number.isFinite(midDeg) || !(shadeN >= 1 && shadeN <= 4)) continue;
    if (Math.abs(len(A) - 1) > 0.05 || Math.abs(len(B) - 1) > 0.05) continue;
    const norm360 = (d: number) => ((d % 360) + 360) % 360;
    const aDeg = norm360(Math.atan2(A[1], A[0]) / RAD), bDeg = norm360(Math.atan2(B[1], B[0]) / RAD), midN = norm360(midDeg);
    const totalCw = norm360(aDeg - midN) + norm360(midN - bDeg);
    const totalCcw = norm360(midN - aDeg) + norm360(bDeg - midN);
    const dir = totalCw <= totalCcw ? -1 : 1, total = dir < 0 ? totalCw : totalCcw;
    if (!(total > 0 && total < 360)) continue;
    const steps = Math.max(2, Math.ceil(total / 3));
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const d = (aDeg + dir * (total * i) / steps) * RAD;
      const p = pxC([Math.cos(d), Math.sin(d)]);
      pts.push(`${i === 0 ? "M" : "L"}${F(p[0])},${F(p[1])}`);
    }
    out.push(`<path d="${pts.join(" ")}Z" ${paintChunk("fill", shadeFill(pal, shadeN))} fill-opacity="${pal.mode === "print" ? "0.14" : "0.3"}" stroke="none" />`);
  }
  // lines
  const HEAD = 12 * fitK, HEAD_W = 5.5 * fitK;
  for (const g of geoLines) {
    const l = g.line;
    const fromPx = pxC(pointAtLine(g, g.lo)), toPx = pxC(pointAtLine(g, g.hi));
    const tangent = l.kind === "tangent";
    const runs: boolean[] = tangent ? [g.lo < 0, g.hi > 0] : [l.runA, l.runB];
    const endsCfg: Array<[string, boolean, Pt, Pt]> = [[l.capA, runs[0] ?? false, fromPx, toPx], [l.capB, runs[1] ?? false, toPx, fromPx]];
    const drawnEnds: Pt[] = [];
    endsCfg.forEach(([cap, run, tipEnd, fromEnd], idx) => {
      if (!run || len(sub(tipEnd, fromEnd)) < 1e-9) { drawnEnds[idx] = tipEnd; return; }
      const d = unit(sub(tipEnd, fromEnd));
      if (cap === "triangle") out.push(polygonP(headPoly(tipEnd, d, HEAD, HEAD_W), ink));
      else if (cap === "line") out.push(polylineP(headPoly(tipEnd, d, HEAD, HEAD_W), ink, 2));
      else if (cap === "circle") out.push(dotP(tipEnd, 3.5 * fitK, ink));
      drawnEnds[idx] = cap === "triangle" ? add(tipEnd, mul(d, -HEAD * 0.6)) : cap === "line" ? add(tipEnd, mul(d, -1.1)) : tipEnd;
    });
    out.push(segP(drawnEnds[0] ?? fromPx, drawnEnds[1] ?? toPx, ink, 2.2, l.style));
    // ticks/arrows
    let midAt = tangent ? (g.hi > 0 ? g.hi * 0.6 : g.lo * 0.6) : g.length / 2;
    if (!tangent && len(add(g.P, mul(g.d, midAt))) < 0.05) midAt = g.length * 0.75;
    const tPx = unit(sub(toPx, fromPx));
    let nrm = perp(tPx);
    const throughC = Math.abs(cross(g.d, g.P)) < 1e-6;
    const midMath = add(g.P, mul(g.d, midAt));
    if (throughC) { if (nrm[1] > 1e-9 || (Math.abs(nrm[1]) <= 1e-9 && nrm[0] < 0)) nrm = mul(nrm, -1); }
    else if (dot(nrm, sub(pxC(midMath), Cc)) < 0) nrm = mul(nrm, -1);
    const way = tPx[0] > 1e-9 || (Math.abs(tPx[0]) <= 1e-9 && tPx[1] > 0) ? tPx : mul(tPx, -1);
    const hasMidNode = nodes.some((n) => n.key === `${g.id}:mid`);
    const tickAtC = (c: Pt, both: boolean) => {
      if (!l.ticks) return;
      const tc = both ? add(c, mul(way, -(l.ticks * 5 * fitK) / 2 - 4 * fitK)) : c;
      for (let i = 0; i < l.ticks; i++) {
        const cc = add(tc, mul(tPx, (i - (l.ticks - 1) / 2) * 5 * fitK));
        out.push(segP(add(cc, mul(nrm, 7 * fitK)), add(cc, mul(nrm, -7 * fitK)), ink, 1.8));
      }
    };
    const arrowAtC = (c: Pt, both: boolean) => {
      if (!l.arrows) return;
      const ac = both ? add(c, mul(way, (l.arrows * 6 * fitK) / 2 + 4 * fitK)) : c;
      for (let i = 0; i < l.arrows; i++) {
        const cc = add(ac, mul(way, (i - (l.arrows - 1) / 2) * 6 * fitK));
        const tip = add(cc, mul(way, 4.5 * fitK)), back = add(cc, mul(way, -4.5 * fitK));
        out.push(polygonP([add(back, mul(nrm, 5 * fitK)), tip, add(back, mul(nrm, -5 * fitK))], ink));
      }
    };
    if (hasMidNode && !tangent) {
      const forward = dot(way, tPx) > 0;
      for (const frac of [0.25, 0.75]) {
        const c = pxC(pointAtLine(g, g.length * frac));
        const arrowsHere = !!l.arrows && (frac === 0.75) === forward;
        tickAtC(c, arrowsHere && !!l.ticks);
        if (arrowsHere) arrowAtC(c, !!l.ticks);
      }
    } else {
      const bc = pxC(pointAtLine(g, midAt));
      const both = !!(l.ticks && l.arrows);
      tickAtC(bc, both); arrowAtC(bc, both);
    }
    // label
    let txt: string | null = null;
    if (l.label === "text") { const tx = pretty(l.text); txt = tx.trim() ? tx : null; }
    else if (l.label === "measure" && radiusNum !== null && !tangent) txt = pretty(roundTo(g.length * radiusNum, roundPlaces)) + unitTextC;
    if (txt) {
      let side = nrm;
      if (l.flip) side = mul(side, -1);
      const basePt = pxC(pointAtLine(g, midAt));
      const marked = !!(l.ticks || l.arrows);
      putTextC(txt, add(basePt, mul(side, (marked ? 13 * fitK : 6 * fitK) + reachEst(txt, FS, side))));
    }
  }
  // dots
  for (const n of nodes) {
    const showDot = n.kind === "center" ? centerDotF : n.kind === "point" ? dotsF : n.key in marksRec;
    if (showDot) out.push(dotP(pxC(n.at), 3.5 * fitK, ink));
  }
  // angle styles with auto right square
  const styleOfAngle = (key2: string, auto: boolean): ReturnType<typeof validAngleStyle> => {
    if (Object.hasOwn(angleStylesC, key2)) return angleStylesC[key2] ?? ANGLE_DEFAULT_STYLE;
    return auto ? { label: "none", text: "", mark: "right", shade: 0 } : ANGLE_DEFAULT_STYLE;
  };
  for (const c of cornersC) {
    const firstRight = c.angles.find((a) => Math.abs(a.measure - 90) < 1e-4);
    for (const a of c.angles) {
      const style = styleOfAngle(a.key, a === firstRight);
      const v = pxC(c.node.at);
      const e1 = [a.to.u[0], -a.to.u[1]] as Pt, e2 = [a.from.u[0], -a.from.u[1]] as Pt;
      const large = a.measure > 180;
      const mk = angleMarkPx(v, e1, e2, a.measure, style.mark, 0, large, fitK, pal);
      // angleMarkPx sweep: for circle CCW math gaps, px sweep is 0 as in angles gen
      if (style.shade) {
        const roomPx = 0.4 * Math.min(a.from.room, a.to.room) * Rpx;
        const radius = Math.max(16 * fitK, Math.min(40 * fitK, roomPx));
        out.push(`<path d="${sectorPx(v, e1, e2, radius, 0, large)}" ${paintChunk("fill", shadeFill(pal, style.shade))} fill-opacity="${pal.mode === "print" ? "0.14" : "0.3"}" stroke="none" />`);
      }
      if (mk.svg && style.mark !== "none") out.push(mk.svg);
      let txt: string | null = null;
      if (style.label === "text") { const tx = pretty(style.text); txt = tx.trim() ? tx : null; }
      else if (style.label === "measure") txt = `${roundTo(a.measure, roundPlaces)}°`;
      if (txt) {
        const midDir = large ? mul(unit(add(e1, e2)), -1) : unit(add(e1, e2));
        const dist = Math.max(mk.outer + 5 + reachEst(txt, FS, midDir), 12 + reachEst(txt, FS, midDir));
        putTextC(txt, add(v, mul(midDir, dist)));
      }
    }
  }
  // point names
  for (const c of cornersC) {
    const n = c.node;
    const textName = n.kind === "center" ? centerName : n.kind === "point" ? (points.find((p) => p.id === n.key)?.name ?? "") : (marksRec[n.key] ?? "");
    if (!textName.trim()) continue;
    const v = pxC(n.at);
    let dirPx: Pt;
    if (n.onCircle) dirPx = unit(sub(v, Cc));
    else if (n.kind === "center") dirPx = unit([-0.55, 0.85] as Pt);
    else dirPx = [0, -1];
    if (c.rays.length && !n.onCircle && n.kind !== "center") {
      // widest gap between rays (px)
      const sorted = [...c.rays].map((r) => [r.u[0], -r.u[1]] as Pt).sort((x, y) => Math.atan2(x[1], x[0]) - Math.atan2(y[1], y[0]));
      let bestGap = -1, bestDir: Pt = [0, -1];
      sorted.forEach((u, i) => {
        const w = sorted[(i + 1) % sorted.length] ?? u;
        const gap = (Math.atan2(w[1], w[0]) - Math.atan2(u[1], u[0]) + 2 * Math.PI) % (2 * Math.PI);
        if (gap > bestGap) { bestGap = gap; bestDir = unit(add(u, w)); }
      });
      dirPx = bestDir;
    }
    putTextC(pretty(textName.trim()), add(v, mul(dirPx, 8 + reachEst(textName, NAME_FS, dirPx))), NAME_FS);
  }
  void placed;
  return out.join("");
};

// ================= Unit circle =================
const unitDefaults: S = {
  view: "chart", family: "both", quadrant: "all", degrees: "show", radians: "show", coords: "show", tan: "hide",
  switched: [], spokes: true, triangles: false, from: "angle", theta: "150", radius: "1", x: "-3", y: "4",
  circle: true, angleLabel: "measure", angleText: "θ", refLabel: "off", refText: "θ′", pointLabel: "coords", pointName: "P",
  triangle: "none", sides: "values", otherAngle: false, sideNames: false, quadrantNames: false, ticks: false,
  axisLabels: true, labelSize: "medium",
};
function ratioPure(v: number, most = 60): { p: number; q: number } | null {
  if (!Number.isFinite(v)) return null;
  for (let q = 1; q <= most; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p) <= 1e6 && Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return { p, q };
  }
  return null;
}
const SQUARE_FREE: number[] = (() => {
  const out: number[] = [];
  for (let n = 1; n <= 200; n++) { let ok = true; for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) { ok = false; break; } if (ok) out.push(n); }
  return out;
})();
function surdOfPure(v: number): { p: number; q: number; rad: number } | null {
  if (!Number.isFinite(v)) return null;
  if (Math.abs(v) < 1e-12) return { p: 0, q: 1, rad: 1 };
  for (const rad of SQUARE_FREE) { const r = ratioPure(v / Math.sqrt(rad)); if (r) return { ...r, rad }; }
  return null;
}
const decimalTxt = (v: number): string => {
  if (!Number.isFinite(v)) return "0";
  const n = Math.round(v * 100) / 100;
  return String(Object.is(n, -0) ? 0 : n);
};
function valueMathPure(v: number): string {
  const sd = surdOfPure(v);
  if (!sd) return decimalTxt(v);
  const sign = sd.p < 0 ? "-" : "";
  const a = Math.abs(sd.p);
  const top = sd.rad === 1 ? String(a) : `${a === 1 ? "" : a}sqrt(${sd.rad})`;
  return sign + (sd.q === 1 ? top : `${top}/${sd.q}`);
}
const cleanDeg = (deg: number): number => { const n = Math.round((Number.isFinite(deg) ? deg : 0) * 1e6) / 1e6; return Object.is(n, -0) ? 0 : n; };
function radiansMathPure(deg: number): string {
  const r = ratioPure(cleanDeg(deg) / 180, 720);
  if (!r) return decimalTxt((deg * Math.PI) / 180);
  if (r.p === 0) return "0";
  const sign = r.p < 0 ? "-" : "";
  const top = `${Math.abs(r.p) === 1 ? "" : Math.abs(r.p)}pi`;
  return sign + (r.q === 1 ? top : `${top}/${r.q}`);
}
function trigOfPure(deg: number): { cos: number; sin: number; tan: number | null } {
  const d = ((cleanDeg(deg) % 360) + 360) % 360;
  const snap = (v: number): number => (Math.abs(v) < 1e-12 ? 0 : v);
  const cos = snap(Math.cos(d * RAD)), sin = snap(Math.sin(d * RAD));
  return { cos, sin, tan: cos === 0 ? null : snap(sin / cos) };
}
const isSpecialDeg = (deg: number): boolean => { const d = cleanDeg(deg); return Number.isInteger(d) && (d % 30 === 0 || d % 45 === 0); };
const prettyMath = (t: string): string => pretty(t);
function hatchTriPx(poly: Pt[], paint: string, gap: number): string {
  if (poly.length < 3) return "";
  const dir: Pt = unit([1, 0.6]);
  const nrm = perp(dir);
  const projs = poly.map((p) => dot(p, nrm));
  const lo = Math.min(...projs), hi = Math.max(...projs);
  let svg = "";
  for (let c = lo + gap / 2; c < hi; c += gap) {
    const origin = mul(nrm, c);
    const hits: Pt[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i] ?? [0, 0], b = poly[(i + 1) % poly.length] ?? [0, 0];
      const e = sub(b, a);
      const den = cross(dir, e);
      if (Math.abs(den) < 1e-12) continue;
      const t = cross(sub(a, origin), e) / den;
      const u = cross(sub(a, origin), dir) / den;
      if (u >= -1e-9 && u <= 1 + 1e-9) hits.push(add(origin, mul(dir, t)));
    }
    hits.sort((p, q) => dot(p, dir) - dot(q, dir));
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const a = hits[i]!, b = hits[i + 1]!;
      if (len(sub(b, a)) > 3) svg += segP(a, b, paint, 1, "solid", 0.55);
    }
  }
  return svg;
}
const unitRender: Render = (settings, width, height, pal) => {
  const sRaw = src(settings);
  const [W, H] = boxWh(sRaw, width, height);
  const fitK = clamp(Math.min(W, H) / 320, 0.5, 1.4);
  const FS = clamp(15 * labelScaleOf(sRaw.labelSize) * fitK * 1.3, 8, 24);
  const view = oneOf(sRaw.view, ["chart", "angle"] as const, "chart");
  const boolU = (v: unknown, fb: boolean): boolean => (v === undefined || v === null ? fb : v === true || v === "1" || v === "true");
  const ink = inkOf(pal);
  const out: string[] = [];
  const towardPx = (deg: number): Pt => [Math.cos(deg * RAD), -Math.sin(deg * RAD)];
  const putT = (txt: string | null, c: Pt, size = FS, anchor = "middle") => {
    if (!txt) return;
    out.push(textAt(txt, c[0], c[1] + size * 0.35, pal, W, H, { size, anchor }));
  };
  const putBlank = (c: Pt, wEm: number) => out.push(blankAt(c[0], c[1] + FS * 0.2, FS * wEm, pal, W, H));
  const putBlankPair = (c: Pt) => {
    const w1 = FS * 2.2;
    const total = FS * 0.8 + w1 + FS * 0.9 + w1 + FS * 0.6;
    let x = c[0] - total / 2;
    putT("(", [x + FS * 0.3, c[1]], FS);
    x += FS * 0.7;
    out.push(blankAt(x + w1 / 2, c[1] + FS * 0.2, w1, pal, W, H));
    x += w1;
    putT(", ", [x + FS * 0.4, c[1]], FS);
    x += FS * 0.9;
    out.push(blankAt(x + w1 / 2, c[1] + FS * 0.2, w1, pal, W, H));
    x += w1;
    putT(")", [x + FS * 0.25, c[1]], FS);
  };
  // head polygon at tip along dir
  const headAtTip = (tip: Pt, dir: Pt) => { out.push(polygonP(headPoly(tip, dir, 12 * fitK, 5.5 * fitK), ink)); };
  if (view === "angle") {
    const fromKind = oneOf(sRaw.from, ["angle", "point"] as const, "angle");
    const thetaTxt = strVal(sRaw.theta, "150", 30);
    const radiusTxt = strVal(sRaw.radius, "1", 30);
    const xTxt = strVal(sRaw.x, "-3", 30), yTxt = strVal(sRaw.y, "4", 30);
    let ok = true, degrees = 0, radiansFlag = false, rVal = 1, xVal = 1, yVal = 0;
    let xMath = "1", yMath = "0";
    if (fromKind === "point") {
      const px = measureOf2(xTxt), py = measureOf2(yTxt);
      if (px == null || py == null || (px === 0 && py === 0) || Math.max(Math.abs(px), Math.abs(py)) > 1000) ok = false;
      else {
        xVal = px; yVal = py; rVal = Math.hypot(px, py);
        degrees = cleanDeg(((Math.atan2(py, px) * 180) / Math.PI % 360 + 360) % 360);
        xMath = xTxt.replace(/°/g, "").trim(); yMath = yTxt.replace(/°/g, "").trim();
      }
    } else {
      const vTheta = measureOf2(thetaTxt);
      const vRad = measureOf2(radiusTxt);
      radiansFlag = /pi|π/i.test(thetaTxt);
      if (vTheta == null) ok = false;
      else {
        const deg = cleanDeg(radiansFlag ? (vTheta * 180) / Math.PI : vTheta);
        if (Math.abs(deg) > 1080) ok = false;
        else degrees = deg;
      }
      if (vRad == null || vRad <= 0 || vRad > 1000) ok = false;
      else rVal = vRad;
      if (ok) {
        const { cos, sin } = trigOfPure(degrees);
        xVal = rVal * cos; yVal = rVal * sin;
        xMath = valueMathPure(xVal); yMath = valueMathPure(yVal);
      }
    }
    const finalDeg = cleanDeg(((degrees % 360) + 360) % 360);
    const onAxis = Math.abs(finalDeg % 90) < 1e-6 || Math.abs((finalDeg % 90) - 90) < 1e-6;
    const quadrant = onAxis ? 0 : Math.floor(finalDeg / 90) + 1;
    const reference = onAxis ? null : cleanDeg([finalDeg, 180 - finalDeg, finalDeg - 180, 360 - finalDeg][quadrant - 1] ?? 0);
    const C: Pt = [W / 2, H / 2];
    const Rpx = Math.max(30, Math.min(W, H) / 2 - 42 * fitK);
    const E = Rpx * 1.32;
    const tipR: Pt = [Math.min(C[0] + E, W - 14), C[1]];
    const tipL: Pt = [Math.max(C[0] - E, 14), C[1]];
    const tipU: Pt = [C[0], Math.max(C[1] - E, 14)];
    const tipD: Pt = [C[0], Math.min(C[1] + E, H - 14)];
    out.push(segP(tipL, tipR, ink, 2), segP(tipU, tipD, ink, 2));
    headAtTip(tipR, [1, 0]); headAtTip(tipL, [-1, 0]); headAtTip(tipU, [0, -1]); headAtTip(tipD, [0, 1]);
    const axisLabels = boolU(sRaw.axisLabels, true);
    if (axisLabels) {
      putT("x", [tipR[0] + 4, tipR[1]], FS, "start");
      putT("y", [tipU[0], tipU[1] - 4], FS);
    }
    const circleOn = boolU(sRaw.circle, true);
    if (circleOn) out.push(`<circle cx="${F(C[0])}" cy="${F(C[1])}" r="${F(Rpx)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(2)}" />`);
    const kScale = Rpx / Math.max(rVal, 1e-9);
    if (boolU(sRaw.ticks, false) && kScale >= 7) {
      const maxOff = Math.min(tipR[0] - C[0], C[0] - tipL[0], tipD[1] - C[1], C[1] - tipU[1]) - 12 * fitK - 8;
      for (let i = 1; i * kScale < maxOff; i++) {
        for (const sg of [1, -1]) {
          out.push(segP([C[0] + sg * i * kScale, C[1] - 5], [C[0] + sg * i * kScale, C[1] + 5], ink, 1.4));
          out.push(segP([C[0] - 5, C[1] - sg * i * kScale], [C[0] + 5, C[1] - sg * i * kScale], ink, 1.4));
        }
      }
    }
    if (!ok) return out.join("");
    const uDir = towardPx(finalDeg);
    const Ppt: Pt = add(C, mul(uDir, Rpx));
    const endPt: Pt = circleOn ? Ppt : add(C, mul(uDir, Rpx * 1.18));
    const triangleKind = oneOf(sRaw.triangle, ["none", "outline", "shaded"] as const, "none");
    const Fpt: Pt = [Ppt[0], C[1]];
    const triangleDrawn = triangleKind !== "none" && reference !== null;
    if (triangleDrawn) {
      if (triangleKind === "shaded") {
        if (pal.mode === "print") out.push(hatchTriPx([C, Ppt, Fpt], ink, 10 * fitK));
        else out.push(`<polygon points="${[C, Ppt, Fpt].map((p) => `${F(p[0])},${F(p[1])}`).join(" ")}" ${paintChunk("fill", seriesPaint(pal, 1))} fill-opacity="0.3" stroke="none" />`);
      }
      out.push(segP(Ppt, Fpt, ink, 2), segP(C, Fpt, ink, 2));
      const toO = unit(sub(C, Fpt)), toP = unit(sub(Ppt, Fpt));
      if (Math.abs(Ppt[1] - C[1]) > 14 * fitK && Math.abs(Ppt[0] - C[0]) > 14 * fitK) {
        const q = 11 * fitK;
        out.push(polylineP([add(Fpt, mul(toO, q)), add(Fpt, add(mul(toO, q), mul(toP, q))), add(Fpt, mul(toP, q))], ink, 1.6));
      }
    }
    out.push(segP(C, endPt, ink, 2.6));
    if (!circleOn) headAtTip(endPt, uDir);
    const pointLabelKind = oneOf(sRaw.pointLabel, ["coords", "both", "name", "letters", "blank", "none"] as const, "coords");
    const pointName = strVal(sRaw.pointName, "P", 4).trim();
    if (pointLabelKind !== "none" || circleOn || triangleKind !== "none") out.push(dotP(Ppt, 3.5 * fitK, ink));
    // turn arrow (spiral polyline)
    const turns = Math.abs(degrees) / 360;
    const START = (turns > 1 ? 20 : 24) * fitK * (Rpx / 150 || 1);
    const radiusAt = (t: number): number => START + (turns > 1 ? 15 * fitK * (Rpx / 150 || 1) * Math.abs(t) / 360 : 0);
    let turnOut = START;
    let angleBoxTxt: string | null = null;
    const measureTxt = (deg: number): string => radiansFlag ? prettyMath(radiansMathPure(deg)) : `${decimalTxt(cleanDeg(deg))}°`;
    const angleLabelKind = oneOf(sRaw.angleLabel, ["measure", "text", "blank", "none"] as const, "measure");
    if (angleLabelKind === "measure") angleBoxTxt = measureTxt(degrees);
    else if (angleLabelKind === "text") { const tx = prettyMath(strVal(sRaw.angleText, "θ", 12)); angleBoxTxt = tx.trim() ? tx : null; }
    if (Math.abs(degrees) > 1e-9) {
      const nn = Math.max(4, Math.min(180, Math.ceil(Math.abs(degrees) / 3)));
      const pts: Pt[] = [];
      for (let i = 0; i <= nn; i++) {
        const t = (degrees * i) / nn;
        pts.push(add(C, mul(towardPx(t), radiusAt(t))));
      }
      const tip = pts[pts.length - 1] ?? C;
      const headDir = unit(sub(tip, pts[pts.length - 2] ?? tip));
      const headPts = headPoly(tip, headDir, 9 * fitK, 4.2 * fitK);
      pts[pts.length - 1] = add(tip, mul(headDir, -6 * fitK));
      out.push(polylineP(pts, ink, 1.8));
      out.push(polygonP(headPts, ink));
      turnOut = radiusAt(degrees);
    }
    // reference arc + label
    const axisSideDeg = quadrant === 1 || quadrant === 4 ? 0 : 180;
    const refIsTheta = degrees > 0 && degrees < 90 && angleLabelKind !== "none";
    const refLabelKind = oneOf(sRaw.refLabel, ["off", "measure", "text", "blank", "none"] as const, "off");
    const refShown = refLabelKind !== "off" && reference !== null && !refIsTheta;
    const refR = Math.max(44 * fitK, turnOut + 16 * fitK);
    if (refShown) {
      const e1 = towardPx(axisSideDeg), e2 = uDir;
      out.push(`<path d="${arcFromToPx(C, e1, e2, refR, 0, false)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
    }
    // triangle side labels + other angle (before angle label)
    if (triangleDrawn) {
      const sidesKind = oneOf(sRaw.sides, ["values", "letters", "blank", "none"] as const, "values");
      const sideTxt = (letter: string, v: number): string | null =>
        sidesKind === "letters" ? letter : sidesKind === "blank" ? "blank" : sidesKind === "values" ? prettyMath(valueMathPure(Math.abs(v))) : null;
      const belowDir: Pt = [0, Ppt[1] < C[1] ? -1 : 1];
      const legX = sideTxt("x", xVal);
      const legY = sideTxt("y", yVal);
      const hyp = sideTxt("r", rVal);
      const putSide = (txt: string | null, c: Pt) => {
        if (!txt) return;
        if (txt === "blank") putBlank(c, 2);
        else putT(txt, c);
      };
      if (legX) putSide(legX, add(midpoint(C, Fpt), mul(belowDir, 8 + FS * 0.6)));
      if (legY) {
        const outward: Pt = [Math.sign(Ppt[0] - C[0]) || 1, 0];
        putSide(legY, add([Fpt[0], (Ppt[1] + C[1]) / 2], mul(outward, 10 + FS * 0.5)));
      }
      if (hyp) {
        const midH = midpoint(C, Ppt);
        const nrmH = perp(uDir);
        const sideSign = dot(nrmH, sub(Fpt, midH)) > 0 ? -1 : 1;
        putSide(hyp, add(midH, mul(nrmH, sideSign * (8 + FS * 0.6))));
      }
      if (boolU(sRaw.otherAngle, false) && reference !== null) {
        const toO = unit(sub(C, Ppt)), toF = unit(sub(Fpt, Ppt));
        out.push(`<path d="${arcFromToPx(Ppt, toO, toF, 18 * fitK, cross(toO, toF) > 0 ? 1 : 0, false)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(1.6)}" />`);
        const bis = unit(add(toO, toF));
        putT(measureTxt(90 - reference), add(Ppt, mul(bis, 30 * fitK)));
      }
    }
    // point label
    const awayDir: Pt = degrees >= 0 ? mul(perp(uDir), -1) : perp(uDir);
    const pointDir: Pt = circleOn ? uDir : awayDir;
    if (pointLabelKind === "coords") putT(prettyMath(`(${xMath},${yMath})`), add(Ppt, mul(pointDir, 10 + FS * 1.2)));
    else if (pointLabelKind === "both") putT(prettyMath(`${pointName}(${xMath},${yMath})`), add(Ppt, mul(pointDir, 10 + FS * 1.2)));
    else if (pointLabelKind === "name") { if (pointName) putT(prettyMath(pointName), add(Ppt, mul(pointDir, 8 + FS * 0.6))); }
    else if (pointLabelKind === "letters") putT(prettyMath(`${pointName}(x,y)`), add(Ppt, mul(pointDir, 10 + FS * 1.2)));
    else if (pointLabelKind === "blank") {
      const c = add(Ppt, mul(pointDir, 14 + FS));
      if (pointName) putT(prettyMath(pointName), [c[0] - FS * 2.6, c[1]], FS, "end");
      putBlankPair(c);
    }
    // angle label at mid of last turn
    if (Math.abs(degrees) > 1e-9) {
      const whole = Math.floor((Math.abs(degrees) - 1e-9) / 360) * 360 * Math.sign(degrees);
      const midDeg = (whole + degrees) / 2;
      const dirM = towardPx(midDeg);
      const cA = add(C, mul(dirM, radiusAt(midDeg) + 8 + FS * 0.7));
      if (angleLabelKind === "blank") putBlank(cA, 2);
      else if (angleBoxTxt) putT(angleBoxTxt, cA);
    }
    if (refShown && reference !== null) {
      const refMidDeg = quadrant === 1 ? finalDeg / 2 : quadrant === 2 ? (finalDeg + 180) / 2 : quadrant === 3 ? (finalDeg + 180) / 2 : (finalDeg + 360) / 2;
      const dirR = towardPx(refMidDeg);
      const distR = Math.max(refR + 6 + FS * 0.5, 26 * fitK);
      const cR = add(C, mul(dirR, distR));
      if (refLabelKind === "measure") putT(measureTxt(reference), cR);
      else if (refLabelKind === "text") { const tx = prettyMath(strVal(sRaw.refText, "θ′", 20)); if (tx.trim()) putT(tx, cR); }
      else if (refLabelKind === "blank") putBlank(cR, 2);
    }
    if (boolU(sRaw.sideNames, false)) {
      const under: Pt = [0, Ppt[1] < C[1] ? 1 : -1];
      putT("initial side", add([C[0] + Math.max(Rpx * 0.55, refR + 30), C[1]], mul(under, 8 + FS * 0.5)), FS * 0.8);
      putT("terminal side", add(mul(uDir, Rpx * (circleOn ? 0.62 : 0.75)).map((v, i) => v + C[i]!) as Pt, mul(awayDir, 8 + FS * 0.5)), FS * 0.8);
    }
    if (boolU(sRaw.quadrantNames, false)) {
      ["I", "II", "III", "IV"].forEach((q, i) => {
        const dirQ = towardPx(45 + 90 * i);
        putT(q, add(C, mul(dirQ, Math.min(E, Math.min(W, H) / 2 - 18) * 0.92)));
      });
    }
    return out.join("");
  }
  // ---- chart view ----
  const family = oneOf(sRaw.family, ["both", "sixths", "fourths", "fifteen"] as const, "both");
  const quadrantRaw = sRaw.quadrant === undefined ? "all" : String(sRaw.quadrant);
  const quadrant = oneOf(quadrantRaw, ["all", "1", "2", "3", "4"] as const, "all");
  const stepDeg = family === "sixths" ? 30 : family === "fourths" ? 45 : 15;
  const [degFrom, degTo] = quadrant === "all" ? [0, 345] : [(Number(quadrant) - 1) * 90, Number(quadrant) * 90];
  const degs: number[] = [];
  for (let dd = degFrom; dd <= degTo; dd += stepDeg) if (family !== "both" || isSpecialDeg(dd)) degs.push(dd);
  const switchedList = list(sRaw.switched, 512).map((v) => String(v)).filter((kk) => /^[drct]\d{1,3}$/.test(kk) && Number(kk.slice(1)) % 15 === 0 && Number(kk.slice(1)) <= 360);
  const showKind = (kindLetter: string, deg: number): string => {
    const field = kindLetter === "d" ? "degrees" : kindLetter === "r" ? "radians" : kindLetter === "c" ? "coords" : "tan";
    const show = oneOf(sRaw[field], ["show", "blank", "hide"] as const, field === "tan" ? "hide" : "show");
    if (show === "hide" || ((kindLetter === "c" || kindLetter === "t") && !isSpecialDeg(deg))) return "hide";
    if (switchedList.includes(`${kindLetter}${deg}`)) return show === "show" ? "blank" : "show";
    return show;
  };
  const Rpx = Math.max(40, Math.min(W, H) / 2 - 56 * fitK);
  let C: Pt = [W / 2, H / 2];
  if (quadrant !== "all") {
    const qn = Number(quadrant);
    // centre the quarter disc bbox in the box
    const dirA = towardPx((qn - 1) * 90), dirB = towardPx(qn * 90);
    const cornersQ: Pt[] = [[0, 0], mul(dirA, Rpx), mul(dirB, Rpx), add(mul(dirA, Rpx), [0, 0])];
    // bbox of quarter disc: extremes along both dirs plus arc bulge between them
    const ptsQ: Pt[] = [mul(dirA, Rpx), mul(dirB, Rpx)];
    for (let a2 = (qn - 1) * 90; a2 <= qn * 90; a2 += 15) ptsQ.push(mul(towardPx(a2), Rpx));
    void cornersQ;
    const xsQ = ptsQ.map((p) => p[0]), ysQ = ptsQ.map((p) => p[1]);
    const cxQ = (Math.min(...xsQ) + Math.max(...xsQ)) / 2, cyQ = (Math.min(...ysQ) + Math.max(...ysQ)) / 2;
    C = [W / 2 - cxQ, H / 2 - cyQ];
  }
  const spokesOn = boolU(sRaw.spokes, true);
  const trianglesOn = boolU(sRaw.triangles, false);
  const hasLeg = (deg: number): boolean => deg % 90 !== 0 && (deg % 30 === 0 || deg % 45 === 0);
  // spokes (under labels)
  for (const deg of degs) {
    if (deg % 90 === 0) continue;
    if (!(spokesOn || (trianglesOn && hasLeg(deg)))) continue;
    const insideCount = (["d", "r"] as const).filter((kk) => showKind(kk, deg) !== "hide").length;
    const innermost = Rpx - (insideCount ? insideCount * FS * 1.5 + 10 : 0);
    out.push(segP(C, add(C, mul(towardPx(deg), Math.max(8, innermost))), ink, 1.6));
  }
  // circle
  if (quadrant === "all") {
    out.push(`<circle cx="${F(C[0])}" cy="${F(C[1])}" r="${F(Rpx)}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(2)}" />`);
  } else {
    const qn = Number(quadrant);
    const aPt = add(C, mul(towardPx((qn - 1) * 90), Rpx)), bPt = add(C, mul(towardPx(qn * 90), Rpx));
    out.push(`<path d="M${F(aPt[0])},${F(aPt[1])} A${F(Rpx)},${F(Rpx)} 0 0 0 ${F(bPt[0])},${F(bPt[1])}" fill="none" ${paintChunk("stroke", ink)} stroke-width="${F(2)}" />`);
  }
  // axes
  const axisDirs: Pt[] = quadrant === "all" ? [[1, 0], [0, -1], [-1, 0], [0, 1]] : [towardPx((Number(quadrant) - 1) * 90), towardPx(Number(quadrant) * 90)];
  const axisTipLen = Rpx + 36 * fitK;
  for (const aDir of axisDirs) {
    const tip = add(C, mul(aDir, axisTipLen));
    const tipClamped: Pt = [clamp(tip[0], 6, W - 6), clamp(tip[1], 6, H - 6)];
    out.push(segP(C, tipClamped, ink, 2));
    headAtTip(tipClamped, aDir);
  }
  // dashed legs
  if (trianglesOn) {
    for (const deg of degs.filter(hasLeg)) {
      const p = add(C, mul(towardPx(deg), Rpx));
      const foot: Pt = [p[0], C[1]];
      out.push(segP(p, foot, ink, 1.4, "dashed"));
      const toO = unit(sub(C, foot)), toP = unit(sub(p, foot));
      const q = 11 * fitK;
      out.push(polylineP([add(foot, mul(toO, q)), add(foot, add(mul(toO, q), mul(toP, q))), add(foot, mul(toP, q))], ink, 1.4));
    }
  }
  for (const deg of degs) out.push(dotP(add(C, mul(towardPx(deg), Rpx)), 3.5 * fitK, ink));
  // labels
  for (const deg of degs) {
    const u = towardPx(deg);
    const { cos, sin, tan } = trigOfPure(deg);
    const onAxis = deg % 90 === 0;
    const flat = deg % 180 === 0;
    const vals: Record<string, string> = {
      d: `${deg}°`,
      r: prettyMath(radiansMathPure(deg)),
      c: prettyMath(`(${valueMathPure(cos)},${valueMathPure(sin)})`),
      t: tan === null ? "tan θ undefined" : prettyMath(`tan θ=${valueMathPure(tan)}`),
    };
    const stackPlace = (kinds: string[], outward: boolean) => {
      let dist = outward ? Rpx + 8 * fitK : Rpx - 8 * fitK;
      let idx = 0;
      for (const kk of kinds) {
        const state = showKind(kk, deg);
        if (state === "hide") continue;
        const txt = vals[kk] ?? "";
        const reachR = reachEst(txt === "" ? "00" : txt, FS, u);
        if (outward) dist += reachR; else dist -= reachR;
        let center = add(C, mul(u, dist));
        if (onAxis) {
          let sideDir: Pt = [1, 0];
          if (flat) sideDir = idx === 0 ? [0, -1] : [0, 1];
          center = add(center, mul(sideDir, 5 + reachEst(txt, FS, sideDir)));
        }
        if (state === "blank") {
          if (kk === "c") putBlankPair(center);
          else if (kk === "t" && tan !== null) {
            putT("tan θ=", [center[0] - FS * 1.6, center[1]], FS, "end");
            putBlank(center, 2);
          } else putBlank(center, kk === "d" ? 2.2 : 2);
        } else putT(txt, center);
        if (outward) dist += reachR + 3; else dist -= reachR + 3;
        idx++;
      }
    };
    stackPlace(["d", "r"], false);
    stackPlace(["c", "t"], true);
  }
  if (boolU(sRaw.axisLabels, true)) {
    const labelDirs: Array<[Pt, string]> = quadrant === "all" ? [[[1, 0], "x"] as [Pt, string], [[0, -1], "y"] as [Pt, string]] : axisDirs.map((aDir) => [aDir, Math.abs(aDir[1]) < 1e-9 ? "x" : "y"] as [Pt, string]);
    for (const [aDir, nm] of labelDirs) {
      const tip = add(C, mul(aDir, axisTipLen));
      putT(nm, add(tip, mul(aDir, 10 + FS * 0.5)));
    }
  }
  return out.join("");
};

// ================= Polar graph =================
const polarDefaults: S = {
  unit: "radians", spokes: 24, angleLabels: "second", rings: 5, ringStep: "1", ringEvery: 1, ringSide: "right",
  sector: "full", gridlines: "light", rGraph: "none", title: "", titleMode: "none", labelSize: "medium", equations: [],
};
const POLAR_SPOKES: Record<string, { radians: string; degrees: string }> = {
  "4": { radians: "π/2", degrees: "90°" }, "8": { radians: "π/4", degrees: "45°" }, "12": { radians: "π/6", degrees: "30°" },
  "16": { radians: "π/8", degrees: "22.5°" }, "24": { radians: "π/12", degrees: "15°" }, "36": { radians: "π/18", degrees: "10°" }, "72": { radians: "π/36", degrees: "5°" },
};
const POLAR_COLORS: Record<string, number> = { black: -1, blue: 0, red: 1, green: 2, orange: 3, purple: 4 };
type PolarAst =
  | { k: "num"; v: number } | { k: "var"; name: string }
  | { k: "add" | "sub" | "mul" | "div" | "pow"; a: PolarAst; b: PolarAst }
  | { k: "neg" | "sqrt" | "abs"; a: PolarAst }
  | { k: "func"; name: string; a: PolarAst; base: PolarAst | null };
const POLAR_FUNCS = ["arcsin", "arccos", "arctan", "sin", "cos", "tan", "sec", "csc", "cot", "sqrt", "abs", "ln", "log"];
function evalPolarAst(node: PolarAst, vars: Record<string, number>, unit: string): number | null {
  const real = (v: number | null): number | null => (v === null || !Number.isFinite(v) ? null : v);
  switch (node.k) {
    case "num": return node.v;
    case "var": return Object.hasOwn(vars, node.name) ? (vars[node.name] ?? null) : null;
    case "add": { const a = evalPolarAst(node.a, vars, unit), b = evalPolarAst(node.b, vars, unit); return a === null || b === null ? null : real(a + b); }
    case "sub": { const a = evalPolarAst(node.a, vars, unit), b = evalPolarAst(node.b, vars, unit); return a === null || b === null ? null : real(a - b); }
    case "mul": { const a = evalPolarAst(node.a, vars, unit), b = evalPolarAst(node.b, vars, unit); return a === null || b === null ? null : real(a * b); }
    case "div": { const a = evalPolarAst(node.a, vars, unit), b = evalPolarAst(node.b, vars, unit); return a === null || b === null || b === 0 ? null : real(a / b); }
    case "pow": {
      const b = evalPolarAst(node.a, vars, unit), e = evalPolarAst(node.b, vars, unit);
      if (b === null || e === null) return null;
      if (b < 0 && !Number.isInteger(e)) {
        let odd: { p: number; q: number } | null = null;
        for (let q = 3; q <= 15; q += 2) { const p = Math.round(e * q); if (Math.abs(p - e * q) < 1e-9) { odd = { p, q }; break; } }
        if (!odd) return null;
        const v = Math.abs(b) ** e;
        return real(odd.p % 2 ? -v : v);
      }
      if (b === 0 && e < 0) return null;
      return real(b ** e);
    }
    case "neg": { const a = evalPolarAst(node.a, vars, unit); return a === null ? null : real(-a); }
    case "sqrt": { const a = evalPolarAst(node.a, vars, unit); return a === null || a < 0 ? null : real(Math.sqrt(a)); }
    case "abs": { const a = evalPolarAst(node.a, vars, unit); return a === null ? null : real(Math.abs(a)); }
    case "func": {
      const v = evalPolarAst(node.a, vars, unit);
      if (v === null) return null;
      const base = node.base ? evalPolarAst(node.base, vars, unit) : null;
      if (node.base && base === null) return null;
      const a2 = unit === "degrees" ? v * RAD : v;
      const inverse = (r: number): number => (unit === "degrees" ? r / RAD : r);
      const tiny = 1e-12;
      switch (node.name) {
        case "sin": return real(Math.sin(a2));
        case "cos": return real(Math.cos(a2));
        case "tan": return Math.abs(Math.cos(a2)) < tiny ? null : real(Math.tan(a2));
        case "sec": return Math.abs(Math.cos(a2)) < tiny ? null : real(1 / Math.cos(a2));
        case "csc": return Math.abs(Math.sin(a2)) < tiny ? null : real(1 / Math.sin(a2));
        case "cot": return Math.abs(Math.sin(a2)) < tiny ? null : real(Math.cos(a2) / Math.sin(a2));
        case "arcsin": return v < -1 || v > 1 ? null : real(inverse(Math.asin(v)));
        case "arccos": return v < -1 || v > 1 ? null : real(inverse(Math.acos(v)));
        case "arctan": return real(inverse(Math.atan(v)));
        case "ln": return v > 0 ? real(Math.log(v)) : null;
        case "log": { const bb = base ?? 10; return v > 0 && bb > 0 && bb !== 1 ? real(Math.log(v) / Math.log(bb)) : null; }
        case "abs": return real(Math.abs(v));
        case "sqrt": return v < 0 ? null : real(Math.sqrt(v));
      }
      return null;
    }
  }
}
type PolarTok = { t: "num" | "var" | "const" | "func" | "op"; v: string | number };
function tokenizePolar(raw: string): PolarTok[] | null {
  let s = String(raw ?? "").slice(0, 400);
  s = s.replace(/²/g, "^2").replace(/⁻¹/g, "^-1").replace(/[₀-₉]/g, (ch) => `_${"₀₁₂₃₄₅₆₇₈₉".indexOf(ch)}`);
  s = s.replace(/theta/gi, "θ").replace(/deg/gi, "°");
  const out: PolarTok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i] ?? "";
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = /^\d*\.?\d+|^\d+\./.exec(s.slice(i));
      if (!m) return null;
      out.push({ t: "num", v: Number(m[0]) }); i += m[0].length; continue;
    }
    if (c === "π") { out.push({ t: "const", v: Math.PI }); i++; continue; }
    if (c === "θ") { out.push({ t: "var", v: "θ" }); i++; continue; }
    if (/[A-Za-z]/.test(c)) {
      const rest = s.slice(i).toLowerCase();
      if (rest.startsWith("pi") && !/[A-Za-z]/.test(s[i + 2] ?? "")) { out.push({ t: "const", v: Math.PI }); i += 2; continue; }
      let word = "";
      let matched: string | null = null;
      for (let j = i; j < s.length; j++) {
        const ch = (s[j] ?? "").toLowerCase();
        if (!POLAR_FUNCS.some((f) => f.startsWith(word + ch))) break;
        word += ch;
        if ((POLAR_FUNCS as string[]).includes(word)) matched = word;
      }
      if (matched) { out.push({ t: "func", v: matched }); i += matched.length; continue; }
      const ch = s[i] ?? "";
      if (ch === "e") { out.push({ t: "const", v: Math.E }); i++; continue; }
      out.push({ t: "var", v: ch }); i++; continue;
    }
    if ("+-*/^(),|_=°√−×·÷".includes(c)) {
      const op = c === "−" ? "-" : c === "×" || c === "·" ? "*" : c === "÷" ? "/" : c;
      out.push({ t: "op", v: op }); i++; continue;
    }
    return null;
  }
  return out;
}
function parsePolarAst(raw: string): PolarAst | null {
  const toks = tokenizePolar(raw);
  if (!toks || !toks.length) return null;
  let pos = 0;
  const peek = (): PolarTok | undefined => toks[pos];
  const startsFactor = (t: PolarTok | undefined): boolean => !!t && (t.t === "num" || t.t === "var" || t.t === "const" || t.t === "func" || (t.t === "op" && (t.v === "(" || t.v === "|" || t.v === "√")));
  function parseExpr(): PolarAst | null {
    let node = parseTerm();
    if (!node) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && (t.v === "+" || t.v === "-")) { pos++; const r = parseTerm(); if (!r) return null; node = { k: t.v === "+" ? "add" : "sub", a: node, b: r }; }
      else return node;
    }
  }
  function parseTerm(): PolarAst | null {
    let node = parseFactor();
    if (!node) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && t.v === "*") { pos++; const r = parseFactor(); if (!r) return null; node = { k: "mul", a: node, b: r }; }
      else if (t && t.t === "op" && t.v === "/") { pos++; const r = parseFactor(); if (!r) return null; node = { k: "div", a: node, b: r }; }
      else if (startsFactor(t)) { const r = parseFactor(); if (!r) return null; node = { k: "mul", a: node, b: r }; }
      else return node;
    }
  }
  function parseFactor(): PolarAst | null {
    let node = parseUnary();
    if (!node) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "op" && t.v === "^") { pos++; const e = parseFactor(); if (!e) return null; node = { k: "pow", a: node, b: e }; }
      else if (t && t.t === "op" && t.v === "°") { pos++; }
      else return node;
    }
  }
  function parseUnary(): PolarAst | null {
    const t = peek();
    if (t && t.t === "op" && (t.v === "+" || t.v === "-")) { pos++; const v = parseUnary(); if (!v) return null; return t.v === "-" ? { k: "neg", a: v } : v; }
    return parsePrimary();
  }
  function parseProductArg(): PolarAst | null {
    let node = parseFactor();
    if (!node) return null;
    for (;;) {
      const t = peek();
      if (t && t.t === "func") break;
      if (t && t.t === "op" && t.v === "*") { pos++; const r = parseFactor(); if (!r) return null; node = { k: "mul", a: node, b: r }; }
      else if (t && t.t === "op" && t.v === "/") { pos++; const r = parseFactor(); if (!r) return null; node = { k: "div", a: node, b: r }; }
      else if (t && startsFactor(t) && t.t !== "func") { const r = parseFactor(); if (!r) return null; node = { k: "mul", a: node, b: r }; }
      else return node;
    }
    return node;
  }
  function parsePrimary(): PolarAst | null {
    const t = peek();
    if (!t) return null;
    if (t.t === "num") { pos++; return { k: "num", v: Number(t.v) }; }
    if (t.t === "const") { pos++; return { k: "num", v: Number(t.v) }; }
    if (t.t === "var") { pos++; return { k: "var", name: String(t.v) }; }
    if (t.t === "op" && t.v === "√") { pos++; const v = parseUnary(); return v ? { k: "sqrt", a: v } : null; }
    if (t.t === "op" && t.v === "|") {
      pos++; const v = parseExpr(); const c = peek(); if (!c || c.v !== "|") return null; pos++; return v ? { k: "abs", a: v } : null;
    }
    if (t.t === "op" && t.v === "(") { pos++; const v = parseExpr(); const c = peek(); if (!c || c.v !== ")") return null; pos++; return v; }
    if (t.t === "func") {
      const fname = String(t.v);
      pos++;
      let base: PolarAst | null = null;
      const maybeBase = peek();
      if (fname === "log" && maybeBase && maybeBase.t === "op" && maybeBase.v === "_") {
        pos++;
        base = parseUnary();
        if (!base) return null;
      }
      let power: PolarAst | null = null;
      const maybePow = peek();
      if (maybePow && maybePow.t === "op" && maybePow.v === "^") {
        pos++;
        power = parseUnary();
        if (!power) return null;
      }
      let arg: PolarAst | null;
      const open = peek();
      if (open && open.t === "op" && open.v === "(") {
        pos++; arg = parseExpr(); const c = peek(); if (!c || c.v !== ")") return null; pos++;
      } else arg = parseProductArg();
      if (!arg) return null;
      const isMinusOne = power && power.k === "neg" && power.a.k === "num" && power.a.v === 1;
      const isOne = power && power.k === "num" && power.v === -1;
      let applied: PolarAst;
      if ((isMinusOne || isOne) && (fname === "sin" || fname === "cos" || fname === "tan")) applied = { k: "func", name: `arc${fname}`, a: arg, base };
      else if (fname === "sqrt") applied = { k: "sqrt", a: arg };
      else if (fname === "abs") applied = { k: "abs", a: arg };
      else applied = { k: "func", name: fname, a: arg, base };
      if (power && !isMinusOne && !isOne) return { k: "pow", a: applied, b: power };
      return applied;
    }
    return null;
  }
  try {
    const node = parseExpr();
    if (!node || pos !== toks.length) return null;
    return node;
  } catch { return null; }
}
function polarVarsOf(node: PolarAst, out: Set<string>): void {
  switch (node.k) {
    case "var": out.add(node.name); break;
    case "num": break;
    case "add": case "sub": case "mul": case "div": case "pow": polarVarsOf(node.a, out); polarVarsOf(node.b, out); break;
    case "neg": case "sqrt": case "abs": polarVarsOf(node.a, out); break;
    case "func": polarVarsOf(node.a, out); if (node.base) polarVarsOf(node.base, out); break;
  }
}
const numberOfPolar = (text: string): number | null => {
  const ast = parsePolarAst(text);
  if (!ast) return null;
  const v = evalPolarAst(ast, {}, "radians");
  return v !== null && Number.isFinite(v) ? v : null;
};
function angleOfPolar(text: string, unit: string): { t: number; numbering: string } | null {
  const typed = String(text).replace(/deg/g, "°");
  const v = numberOfPolar(typed.replace(/°/g, ""));
  if (v === null) return null;
  const degrees = typed.includes("°") || (unit === "degrees" && !/pi|π/.test(typed));
  return { t: degrees ? v * RAD : v, numbering: degrees ? "degree" : /pi|π/.test(typed) ? "pi" : "decimal" };
}
function splitTopComma(text: string): string[] {
  const out: string[] = [];
  let depth = 0, inAbs = false, cur = "";
  for (const ch of String(text)) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === "|" && depth === 0) inAbs = !inAbs;
    if (ch === "," && depth === 0 && !inAbs) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}
function splitTopEquals(text: string): string[] | null {
  const idx: number[] = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? "";
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === "=" && depth === 0) {
      const prev = text[i - 1] ?? "", next = text[i + 1] ?? "";
      if (prev === "<" || prev === ">" || prev === "!" || next === "=") continue;
      idx.push(i);
    }
  }
  if (idx.length !== 1) return null;
  const at = idx[0] ?? -1;
  return [text.slice(0, at), text.slice(at + 1)];
}
type PolarPointRead = { r: number; t: number; name?: string; numbering: string };
type PolarCurve = { kind: string; f: (t: number) => number | null; range: { from: number; to: number } | null };
type PolarRead = { curve?: PolarCurve; line?: number; points?: PolarPointRead[]; problem?: string };
function readRowPolar(textRaw: string, unit: string): PolarRead | null {
  const text = String(textRaw ?? "");
  if (!text.trim()) return null;
  const TAU = 2 * Math.PI;
  const TS = [0.31, 0.97, 1.43, 2.21, 2.87, 3.6, 4.4, 5.15, 5.9];
  const nearP = (v: number, w: number): boolean => Math.abs(v - w) <= 1e-7 * Math.max(1, Math.abs(v), Math.abs(w));
  try {
    const parts = splitTopComma(text);
    const first = parts[0] ?? "";
    if (/^\s*([A-Za-z]['′″]*(_\{?[0-9A-Za-z]*\}?)?['′″]*)?\s*\(/.test(first) && !text.includes("=")) {
      const pts: PolarPointRead[] = [];
      for (const item of parts) {
        const m = /^\s*([A-Za-z][^()]*?)?\((.*)\)\s*$/.exec(item.trim());
        if (!m) return { problem: "point" };
        const label = (m[1] ?? "").trim();
        const insideParts = splitTopComma(m[2] ?? "");
        if (insideParts.length !== 2) return { problem: "point" };
        const r = numberOfPolar(insideParts[0] ?? "");
        const ang = angleOfPolar(insideParts[1] ?? "", unit);
        if (r === null || !ang) return { problem: "point" };
        pts.push({ r, t: ang.t, numbering: ang.numbering, ...(label && /^[A-Za-z][\w′″ ]{0,7}$/.test(label) ? { name: label } : {}) });
      }
      if (!pts.length) return { problem: "point" };
      return { points: pts };
    }
    if (parts.length > 2) return { problem: "too many" };
    const eq = splitTopEquals(first);
    if (!eq) return { problem: "equation" };
    const leftAst = parsePolarAst(eq[0] ?? "");
    const rightAst = parsePolarAst(eq[1] ?? "");
    if (!leftAst || !rightAst) return { problem: "equation" };
    const vars = new Set<string>();
    polarVarsOf(leftAst, vars); polarVarsOf(rightAst, vars);
    for (const vn of vars) if (vn !== "r" && vn !== "θ") return { problem: "var" };
    const scaleU = unit === "degrees" ? 1 / RAD : 1;
    const F = (rv: number, t: number): number | null => {
      const vv = { r: rv, θ: t * scaleU };
      const a = evalPolarAst(leftAst, vv, unit), b = evalPolarAst(rightAst, vv, unit);
      return a === null || b === null ? null : a - b;
    };
    if (!vars.has("r")) {
      if (!vars.has("θ")) return { problem: "equation" };
      const f0 = F(0, 0), f1 = F(0, 1 / scaleU), f2 = F(0, 2 / scaleU);
      if (f0 === null || f1 === null || f2 === null || !nearP(f2 - f1, f1 - f0) || nearP(f1, f0)) return { problem: "line" };
      if (parts.length > 1) return { problem: "line range" };
      return { line: (-f0 / (f1 - f0)) / scaleU };
    }
    let linear = true, squareF = true, tested = 0;
    for (const t of TS) {
      const f0 = F(0, t), f1 = F(1, t), f2 = F(2, t), fm = F(-1, t);
      if (f0 === null || f1 === null || f2 === null || fm === null) continue;
      tested++;
      if (!nearP(f2 - f1, f1 - f0)) linear = false;
      if (!nearP(f1, fm) || !nearP(f2 - f0, 4 * (f1 - f0))) squareF = false;
    }
    if (!tested) return { problem: "undefined" };
    if (!linear && !squareF) return { problem: "form" };
    const f = (t: number): number | null => {
      const f0 = F(0, t), f1 = F(1, t);
      if (f0 === null || f1 === null || Math.abs(f1 - f0) < 1e-12) return null;
      const v = -f0 / (f1 - f0);
      return Number.isFinite(v) ? v : null;
    };
    const curve: PolarCurve = { kind: linear ? "r" : "square", f, range: null };
    if (parts.length > 1) {
      const rangeText = (parts[1] ?? "").replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/theta/g, "θ");
      const rparts = rangeText.split(/(<=|>=|<|>)/);
      if (rparts.length !== 5 || (rparts[2] ?? "").trim() !== "θ") return { problem: "range" };
      const up = (rparts[1] ?? "").startsWith("<") && (rparts[3] ?? "").startsWith("<");
      const down = (rparts[1] ?? "").startsWith(">") && (rparts[3] ?? "").startsWith(">");
      if (!up && !down) return { problem: "range" };
      const aa = angleOfPolar(rparts[0] ?? "", unit), bb = angleOfPolar(rparts[4] ?? "", unit);
      if (!aa || !bb) return { problem: "range" };
      const [fromR, toR] = up ? [aa.t, bb.t] : [bb.t, aa.t];
      if (!(toR > fromR) || toR - fromR > 40 * Math.PI + 1e-9) return { problem: "range" };
      curve.range = { from: fromR, to: toR };
    }
    void TAU;
    return { curve };
  } catch { return { problem: "read" }; }
}
function polarRetraces(f: (t: number) => number | null): boolean {
  const TS2 = [0.31, 0.97, 1.43, 2.21, 2.87, 3.6, 4.4, 5.15, 5.9];
  let tested = 0;
  for (const t of TS2) {
    const a = f(t), b = f(t + Math.PI);
    if (a === null || b === null) { if (a !== b) return false; continue; }
    if (Math.abs(a + b) > 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))) return false;
    tested++;
  }
  return tested > 0;
}
function polarHalfPeriodic(f: (t: number) => number | null): boolean {
  const TS2 = [0.31, 0.97, 1.43, 2.21, 2.87, 3.6, 4.4, 5.15, 5.9];
  return TS2.every((t) => { const a = f(t), b = f(t + Math.PI); return a === null || b === null ? a === b : Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)); });
}
function polarPieces(curve: PolarCurve): Array<{ g: (t: number) => number | null; range: { from: number; to: number } }> {
  const full = { from: 0, to: 2 * Math.PI };
  if (curve.kind === "r") return [{ g: curve.f, range: curve.range ?? (polarRetraces(curve.f) ? { from: 0, to: Math.PI } : full) }];
  const plus = (t: number): number | null => { const v = curve.f(t); return v === null || v < 0 ? null : Math.sqrt(v); };
  const minus = (t: number): number | null => { const v = plus(t); return v === null ? null : -v; };
  const range = curve.range ?? full;
  return !curve.range && polarHalfPeriodic(curve.f) ? [{ g: plus, range }] : [{ g: plus, range }, { g: minus, range }];
}
const polarRender: Render = (settings, width, height, pal) => {
  const sRaw = src(settings);
  const [W, H] = boxWh(sRaw, width, height);
  const fitK = clamp(Math.min(W, H) / 340, 0.5, 1.4);
  const FS = clamp(13 * labelScaleOf(sRaw.labelSize) * fitK * 1.25, 8, 22);
  const unitKind = oneOf(sRaw.unit, ["radians", "degrees", "both"] as const, "radians");
  const spokesN = (() => { const nn = num(sRaw.spokes, 24, -99, 999); return Object.hasOwn(POLAR_SPOKES, String(Math.round(nn))) ? Math.round(nn) : 24; })();
  const angleLabelsKind = oneOf(sRaw.angleLabels, ["all", "second", "third", "axes", "none"] as const, "second");
  const ringsN = (() => { const nn = Math.round(num(sRaw.rings, 5, -99, 99)); return nn >= 1 && nn <= 12 ? nn : 5; })();
  const ringStepTxt = strVal(sRaw.ringStep, "1", 400);
  const stepValRaw = measureOf2(ringStepTxt);
  const stepVal = stepValRaw !== null && stepValRaw > 0 ? stepValRaw : 1;
  const ringNumbering = /pi|π/i.test(ringStepTxt) ? "pi" : "decimal";
  const ringEvery = (() => { const nn = num(sRaw.ringEvery, 1, -9, 99); return nn === 1 || nn === 2 || nn === 0 ? nn : 1; })();
  const ringSide = oneOf(sRaw.ringSide, ["right", "up", "left", "down"] as const, "right");
  const sector = oneOf(sRaw.sector, ["full", "half", "quarter"] as const, "full");
  const gridKind = oneOf(sRaw.gridlines, ["light", "standard", "bold", "none"] as const, "light");
  const rGraphKind = oneOf(sRaw.rGraph, ["none", "beside"] as const, "none");
  const titleTxt = strVal(sRaw.title, "", 400);
  const titleMode = oneOf(sRaw.titleMode, ["text", "blank", "none"] as const, "none");
  type PRow = { text: string; color: string; line: string; width: string; point: string; names: string; dir: string; guide: string };
  const ROW_DEF: PRow = { text: "", color: "black", line: "solid", width: "medium", point: "dot", names: "name", dir: "none", guide: "none" };
  const cleanProW = (r: unknown): PRow => {
    if (!r || typeof r !== "object") return { ...ROW_DEF, text: String(r ?? "").slice(0, 400) };
    const o = r as S;
    return {
      text: strVal(o.text, "", 400),
      color: oneOf(o.color, Object.keys(POLAR_COLORS) as (keyof typeof POLAR_COLORS)[], "black"),
      line: lineStyleVal(o.line, "solid"),
      width: oneOf(o.width, ["thin", "medium", "thick"] as const, "medium"),
      point: oneOf(o.point, ["dot", "cross"] as const, "dot"),
      names: oneOf(o.names, ["name", "coords"] as const, "name"),
      dir: oneOf(o.dir, ["none", "end", "along"] as const, "none"),
      guide: oneOf(o.guide, ["none", "polar", "triangle"] as const, "none"),
    };
  };
  const rows: PRow[] = list(sRaw.equations, 512).slice(0, 24).map(cleanProW);
  const angleUnit = unitKind === "degrees" ? "degrees" : "radians";
  const ink = inkOf(pal);
  const muted = pal.muted;
  const out: string[] = [];
  const TAU = 2 * Math.PI;
  const titleRow = (titleMode === "text" && titleTxt.trim()) || titleMode === "blank" ? FS * 1.9 : 0;
  const bodyH = Math.max(40, H - titleRow);
  const polarW = rGraphKind === "beside" ? W * 0.56 : W;
  const padP = 14 * fitK;
  const labelRoom = 30 * fitK;
  let Rp: number;
  let C: Pt;
  if (sector === "quarter") {
    Rp = Math.max(30, Math.min(polarW - 2 * padP, bodyH - 2 * padP) - labelRoom);
    C = [padP + 4, titleRow + bodyH - padP - 4];
  } else {
    Rp = Math.max(30, Math.min(polarW, bodyH) / 2 - padP - labelRoom);
    C = [polarW / 2, titleRow + bodyH / 2];
  }
  const outerR = ringsN * stepVal;
  const scalePx = Rp / Math.max(outerR, 1e-9);
  const endAngle = sector === "full" ? TAU : sector === "half" ? Math.PI : Math.PI / 2;
  const inSectorPx = (p: Pt): boolean => {
    if (len(sub(p, C)) > Rp + 1) return false;
    if (sector === "full") return true;
    if (p[1] > C[1] + 1) return false;
    if (sector === "quarter" && p[0] < C[0] - 1) return false;
    return true;
  };
  const inAngleA = (a: number): boolean => {
    if (sector === "full") return true;
    const turnA = ((a % TAU) + TAU) % TAU;
    return turnA <= (sector === "half" ? Math.PI : Math.PI / 2) + 2e-9;
  };
  const placePolar = (t: number, r: number): Pt => [C[0] + r * scalePx * Math.cos(t), C[1] - r * scalePx * Math.sin(t)];
  const gridPaint = gridKind === "none" ? null : muted;
  const gridWidth = gridKind === "bold" ? 1.6 : 1;
  const gridOpacity = gridKind === "light" ? 0.35 : gridKind === "standard" ? 0.6 : 0.85;
  const ringW = Rp / ringsN;
  if (gridPaint) {
    for (let kk = 1; kk <= ringsN; kk++) {
      const rr = kk * ringW;
      if (sector === "full") out.push(`<circle cx="${F(C[0])}" cy="${F(C[1])}" r="${F(rr)}" fill="none" ${paintChunk("stroke", gridPaint)} stroke-width="${F(gridWidth)}" opacity="${gridOpacity}" />`);
      else if (sector === "half") out.push(`<path d="M${F(C[0] + rr)},${F(C[1])} A${F(rr)},${F(rr)} 0 0 0 ${F(C[0] - rr)},${F(C[1])}" fill="none" ${paintChunk("stroke", gridPaint)} stroke-width="${F(gridWidth)}" opacity="${gridOpacity}" />`);
      else out.push(`<path d="M${F(C[0] + rr)},${F(C[1])} A${F(rr)},${F(rr)} 0 0 0 ${F(C[0])},${F(C[1] - rr)}" fill="none" ${paintChunk("stroke", gridPaint)} stroke-width="${F(gridWidth)}" opacity="${gridOpacity}" />`);
    }
    for (let i = 0; i < spokesN; i++) {
      const a = (i * TAU) / spokesN;
      if (a > endAngle + 1e-9 || (i * 4) % spokesN === 0) continue;
      let fromR = 0;
      if (spokesN >= 24 && ringsN >= 2 && (i * 12) % spokesN) fromR = ringW;
      if (spokesN >= 72 && ringsN >= 4 && (i * 36) % spokesN) fromR = 2 * ringW;
      const dirP: Pt = [Math.cos(a), -Math.sin(a)];
      out.push(segP(add(C, mul(dirP, fromR)), add(C, mul(dirP, Rp)), gridPaint, gridWidth, "solid", gridOpacity));
    }
  } else {
    for (let kk = 1; kk <= ringsN; kk++) {
      const rr = kk * ringW;
      const tickPts: Array<[Pt, Pt]> = sector === "full"
        ? [[[C[0] + rr, C[1] - 5], [C[0] + rr, C[1] + 5]], [[C[0] - rr, C[1] - 5], [C[0] - rr, C[1] + 5]], [[C[0] - 5, C[1] + rr], [C[0] + 5, C[1] + rr]], [[C[0] - 5, C[1] - rr], [C[0] + 5, C[1] - rr]]]
        : sector === "half"
          ? [[[C[0] + rr, C[1] - 5], [C[0] + rr, C[1] + 5]], [[C[0] - rr, C[1] - 5], [C[0] - rr, C[1] + 5]], [[C[0] - 5, C[1] - rr], [C[0] + 5, C[1] - rr]]]
          : [[[C[0] + rr, C[1] - 5], [C[0] + rr, C[1] + 5]], [[C[0] - 5, C[1] - rr], [C[0] + 5, C[1] - rr]]];
      for (const [a, b] of tickPts) out.push(segP(a, b, ink, 1.4));
    }
  }
  // axes
  const axisWidth = gridKind === "bold" ? 3 : 2.2;
  if (sector === "full") { out.push(segP([C[0] - Rp, C[1]], [C[0] + Rp, C[1]], ink, axisWidth)); out.push(segP([C[0], C[1] - Rp], [C[0], C[1] + Rp], ink, axisWidth)); }
  else if (sector === "half") { out.push(segP([C[0] - Rp, C[1]], [C[0] + Rp, C[1]], ink, axisWidth)); out.push(segP([C[0], C[1]], [C[0], C[1] - Rp], ink, axisWidth)); }
  else { out.push(segP(C, [C[0] + Rp, C[1]], ink, axisWidth)); out.push(segP(C, [C[0], C[1] - Rp], ink, axisWidth)); }
  const numberTextPolar = (v: number, numbering: string): string => {
    if (numbering === "pi") {
      const r2 = ratioPure(v / Math.PI, 720);
      if (!r2) return decimalTxt(v);
      if (r2.p === 0) return "0";
      const sign = r2.p < 0 ? "−" : "";
      const top = `${Math.abs(r2.p) === 1 ? "" : Math.abs(r2.p)}π`;
      return sign + (r2.q === 1 ? top : `${top}/${r2.q}`);
    }
    return String(Number(clamp(v, -1e12, 1e12).toFixed(4)));
  };
  const fmtDeg = (v: number): string => String(Number(clamp(v, -1e12, 1e12).toFixed(2)));
  // angle labels
  const spokeInfo = POLAR_SPOKES[String(spokesN)] ?? { radians: "0", degrees: "0°" };
  void spokeInfo;
  const wantedSpoke = (i: number): boolean => {
    if (angleLabelsKind === "all") return true;
    if (angleLabelsKind === "second") return i % 2 === 0;
    if (angleLabelsKind === "third") return i % 3 === 0;
    if (angleLabelsKind === "axes") return (i * 4) % spokesN === 0;
    return false;
  };
  const sqInfo = POLAR_SPOKES[String(spokesN)];
  void sqInfo;
  for (let i = 0; i < spokesN; i++) {
    const a = (i * TAU) / spokesN;
    if (a > endAngle + 1e-9 || !wantedSpoke(i)) continue;
    const radTxt = numberTextPolar(a, "pi");
    const degTxt = `${fmtDeg((i * 360) / spokesN)}°`;
    const firstTxt = unitKind === "degrees" ? degTxt : radTxt;
    const putAngleLabel = (txt: string, distR: number, yOff: number) => {
      const [cx0, sy] = [Math.cos(a), Math.sin(a)];
      const anchor = cx0 > 0.25 ? "start" : cx0 < -0.25 ? "end" : "middle";
      const x = C[0] + distR * cx0;
      const y = C[1] - distR * sy + FS * 0.35 - sy * FS * 0.45 + yOff;
      out.push(textAt(txt, x, y, pal, W, H, { anchor, size: FS }));
    };
    putAngleLabel(firstTxt, Rp + 7 * fitK, 0);
    if (unitKind === "both") {
      if (Math.abs(Math.cos(a)) > 0.25) putAngleLabel(degTxt, Rp + 7 * fitK, (Math.sin(a) > 1e-9 ? -1.15 : 1.15) * FS);
      else putAngleLabel(degTxt, Rp + 7 * fitK + FS * 1.15, 0);
    }
  }
  // ring numbers
  let sideEff = ringSide;
  if (sector !== "full" && sideEff === "down") sideEff = sector === "half" ? "right" : "up";
  if (sector === "quarter" && sideEff === "left") sideEff = "right";
  if (ringEvery) {
    for (let kk = ringEvery; kk <= ringsN; kk += ringEvery) {
      const aR = kk * ringW;
      const txt = numberTextPolar(kk * stepVal, ringNumbering);
      let pos: Pt, anchor = "end";
      if (sideEff === "right") { pos = [C[0] + aR - 3, C[1] + FS + 3]; anchor = "end"; }
      else if (sideEff === "left") { pos = [C[0] - aR + 3, C[1] + FS + 3]; anchor = "start"; }
      else if (sideEff === "up") { pos = [C[0] - 5, C[1] - aR + FS + 1]; anchor = "end"; }
      else { pos = [C[0] - 5, C[1] + aR - 4]; anchor = "end"; }
      out.push(textAt(txt, pos[0], pos[1], pal, W, H, { anchor, size: FS }));
    }
  }
  // rows
  const reads = rows.map((r) => readRowPolar(r.text, angleUnit));
  const traceRuns = (g: (t: number) => number | null, range: { from: number; to: number }, place: (t: number, r: number) => Pt, inside: (p: Pt) => boolean): Array<Array<{ t: number; r: number; x: Pt }>> => {
    const nn = clamp(Math.ceil((range.to - range.from) / (Math.PI / 360)), 36, 720);
    const runs: Array<Array<{ t: number; r: number; x: Pt }>> = [];
    let run: Array<{ t: number; r: number; x: Pt }> | null = null;
    let prevPt: Pt | null = null;
    for (let i = 0; i <= nn; i++) {
      const t = range.from + ((range.to - range.from) * i) / nn;
      const rv = g(t);
      if (rv === null || !Number.isFinite(rv)) { run = null; prevPt = null; continue; }
      const p = place(t, rv);
      if (!inside(p)) { run = null; prevPt = null; continue; }
      if (prevPt && len(sub(p, prevPt)) > 140 * fitK) run = null;
      const sample = { t, r: rv, x: p };
      if (run) run.push(sample); else { run = [sample]; runs.push(run); }
      prevPt = p;
    }
    return runs.filter((r) => r.length > 1);
  };
  const headAlongPx = (pts: Pt[], atDist: number, sizeK: number): Pt[] | null => {
    let left = atDist;
    for (let k2 = 1; k2 < pts.length; k2++) {
      const a = pts[k2 - 1]!, b = pts[k2]!;
      const segLen = len(sub(b, a));
      if (segLen < left || segLen === 0) { left -= segLen; continue; }
      const tt = left / segLen;
      const c = add(a, mul(sub(b, a), tt));
      const u2 = unit(sub(b, a));
      const hh = 6 * sizeK, ww = 5.5 * sizeK;
      const tip = add(c, mul(u2, hh));
      const base = add(c, mul(u2, -hh));
      return [tip, add(base, mul(perp(u2), ww)), add(base, mul(perp(u2), -ww))];
    }
    return null;
  };
  rows.forEach((row, rowIdx) => {
    const read = reads[rowIdx];
    if (!read || read.problem || (!read.curve && read.line === undefined && !read.points)) return;
    const colorIdx = POLAR_COLORS[row.color] ?? -1;
    const paint = colorIdx < 0 ? ink : seriesPaint(pal, colorIdx);
    const thickK = row.width === "thin" ? 0.6 : row.width === "thick" ? 1.6 : 1;
    const strokeSize = (1 + thickK) / 2;
    const lineW = (row.line === "dotted" ? 3.2 : 2.5) * thickK * fitK;
    const dashV = row.line === "dashed" ? `${Math.round(9 * strokeSize)} ${Math.round(6 * strokeSize)}` : row.line === "dotted" ? `0.01 ${Math.round(6 * strokeSize)}` : "";
    const dashAttr = dashV ? ` stroke-dasharray="${attr(dashV)}"` : "";
    if (read.curve) {
      const pieces = polarPieces(read.curve);
      for (const piece of pieces) {
        const runs = traceRuns(piece.g, piece.range, placePolar, inSectorPx);
        const totalLen = runs.reduce((sum, run) => sum + run.reduce((s2, p, k2) => (k2 ? s2 + len(sub(p.x, run[k2 - 1]!.x)) : s2), 0), 0);
        runs.forEach((run, runI) => {
          const ptsPx = run.map((p) => p.x);
          const last = runI === runs.length - 1 && Math.abs((run[run.length - 1]?.t ?? 0) - piece.range.to) < 1e-9;
          out.push(`<polyline points="${ptsPx.map((p) => `${F(p[0])},${F(p[1])}`).join(" ")}" fill="none" ${paintChunk("stroke", paint)} stroke-width="${F(lineW)}" stroke-linecap="${row.line === "dotted" ? "round" : "butt"}"${dashAttr} />`);
          if (row.dir === "end" && last && totalLen > 12 * strokeSize * fitK * 2.5 && ptsPx.length > 1) {
            const tip = ptsPx[ptsPx.length - 1]!, prev = ptsPx[ptsPx.length - 2]!;
            out.push(polygonP(headPoly(tip, sub(tip, prev), 12 * fitK * strokeSize, 5.5 * fitK * strokeSize), paint));
          }
          if (row.dir === "along" && totalLen > 12 * strokeSize * fitK * 8) {
            const before = runs.slice(0, runI).reduce((sum, r) => sum + r.reduce((s2, p, k2) => (k2 ? s2 + len(sub(p.x, r[k2 - 1]!.x)) : s2), 0), 0);
            const hereLen = ptsPx.reduce((s2, p, k2) => (k2 ? s2 + len(sub(p, ptsPx[k2 - 1]!)) : s2), 0);
            for (const frac of [1 / 6, 1 / 2, 5 / 6]) {
              const atD = totalLen * frac - before;
              if (atD >= 0 && atD < hereLen) {
                const hp = headAlongPx(ptsPx, atD, strokeSize * fitK);
                if (hp) out.push(polygonP(hp, paint));
              }
            }
          }
        });
      }
      return;
    }
    if (read.line !== undefined) {
      const ends: Pt[] = [read.line, read.line + Math.PI].map((a) => (inAngleA(a) ? [C[0] + Rp * Math.cos(a), C[1] - Rp * Math.sin(a)] as Pt : C));
      if (ends[0]![0] !== C[0] || ends[0]![1] !== C[1] || ends[1]![0] !== C[0] || ends[1]![1] !== C[1]) {
        out.push(segP(ends[1] ?? C, ends[0] ?? C, paint, lineW, row.line));
      }
      return;
    }
    // points
    for (const p of read.points ?? []) {
      const at = placePolar(p.t, p.r);
      if (!inSectorPx(at)) continue;
      if (row.point === "cross") {
        const cc: Pt[] = [[at[0] - 5 * fitK, at[1] - 5 * fitK], [at[0] + 5 * fitK, at[1] + 5 * fitK], [at[0] - 5 * fitK, at[1] + 5 * fitK], [at[0] + 5 * fitK, at[1] - 5 * fitK]];
        out.push(segP(cc[0]!, cc[1]!, paint, 2), segP(cc[2]!, cc[3]!, paint, 2));
      } else out.push(dotP(at, 3.5 * fitK, paint));
      const coordsTxt = `(${numberTextPolar(p.r, ringNumbering)}, ${p.numbering === "degree" ? `${fmtDeg(p.t / RAD)}°` : p.numbering === "pi" ? numberTextPolar(p.t, "pi") : String(Number(clamp(p.t, -1e12, 1e12).toFixed(4)))})`;
      const shownCoords = row.names === "coords" ? coordsTxt : "";
      if (p.name || shownCoords) {
        const labelTxt = `${p.name ?? ""}${shownCoords}`;
        out.push(textAt(labelTxt, at[0] + 7 * fitK, at[1] - 7 * fitK, pal, W, H, { anchor: "start", size: FS * 1.1, color: paint.startsWith("var(") ? undefined : paint }));
      }
      if (row.guide !== "none") {
        const lenPx = Math.abs(p.r) * scalePx;
        if (lenPx >= 1) {
          out.push(segP(C, at, paint, 1.4));
          if (p.r < 0) out.push(segP(C, [C[0] + lenPx * Math.cos(p.t), C[1] - lenPx * Math.sin(p.t)], paint, 1.4, "dashed"));
          const arcR = Math.min(24 * fitK, lenPx * 0.6);
          const sweepT = ((p.t % TAU) + TAU) % TAU;
          if (Math.abs(sweepT) > 0.02 && arcR > 2) {
            const endA: Pt = [C[0] + arcR * Math.cos(sweepT), C[1] - arcR * Math.sin(sweepT)];
            const startA: Pt = [C[0] + arcR, C[1]];
            out.push(`<path d="M${F(startA[0])},${F(startA[1])} A${F(arcR)},${F(arcR)} 0 ${sweepT > Math.PI ? 1 : 0} 0 ${F(endA[0])},${F(endA[1])}" fill="none" ${paintChunk("stroke", paint)} stroke-width="${F(1.4)}" />`);
            const tangentDir: Pt = [-Math.sin(sweepT), -Math.cos(sweepT)];
            out.push(polygonP(headPoly(endA, tangentDir, 7 * fitK, 3.2 * fitK), paint));
            const midA = sweepT / 2;
            out.push(textAt("θ", C[0] + (arcR + FS * 0.6) * Math.cos(midA), C[1] - (arcR + FS * 0.6) * Math.sin(midA), pal, W, H, { size: FS * 1.1, color: paint.startsWith("var(") ? undefined : paint }));
          }
          if (row.guide === "triangle" && Math.abs(at[0] - C[0]) >= 1 && Math.abs(at[1] - C[1]) >= 1) {
            const foot: Pt = [at[0], C[1]];
            out.push(segP(C, foot, paint, 1.4), segP(foot, at, paint, 1.4));
            const qq = Math.min(9 * fitK, Math.abs(at[0] - C[0]) / 3, Math.abs(at[1] - C[1]) / 3);
            const toPoleX = -Math.sign(at[0] - C[0]) * qq, toPointY = Math.sign(at[1] - C[1]) * qq;
            out.push(polylineP([[foot[0] + toPoleX, foot[1]], [foot[0] + toPoleX, foot[1] + toPointY], [foot[0], foot[1] + toPointY]], paint, 1.4));
            out.push(textAt("x", (C[0] + at[0]) / 2, at[1] < C[1] ? C[1] - 6 : C[1] + FS * 1.2, pal, W, H, { size: FS, color: paint.startsWith("var(") ? undefined : paint }));
            out.push(textAt("y", at[0] + Math.sign(at[0] - C[0]) * 7 * fitK, (at[1] + C[1]) / 2, pal, W, H, { anchor: at[0] > C[0] ? "start" : "end", size: FS, color: paint.startsWith("var(") ? undefined : paint }));
            out.push(textAt("r", at[0] / 2 + C[0] / 2 + 10 * fitK, (at[1] + C[1]) / 2, pal, W, H, { size: FS, color: paint.startsWith("var(") ? undefined : paint }));
          }
        }
      }
    }
  });
  // r-vs-theta graph beside (simplified)
  if (rGraphKind === "beside") {
    const gx0 = polarW + 16 * fitK, gx1 = W - 16 * fitK;
    const gy0 = titleRow + 18 * fitK, gy1 = H - 22 * fitK;
    const gw = Math.max(60, gx1 - gx0), gh = Math.max(50, gy1 - gy0);
    let loT = 0, hiT = TAU;
    for (const rd of reads) if (rd?.curve?.range) { loT = Math.min(loT, rd.curve.range.from); hiT = Math.max(hiT, rd.curve.range.to); }
    let negative = false;
    for (const rd of reads) {
      if (!rd?.curve) continue;
      for (const piece of polarPieces(rd.curve)) {
        for (let k2 = 0; k2 <= 72; k2++) { const v = piece.g(piece.range.from + ((piece.range.to - piece.range.from) * k2) / 72); if (v !== null && v < -1e-9) negative = true; }
      }
    }
    const rMin = negative ? -outerR : 0, rMax = outerR;
    const mapRg = (t: number, r: number): Pt => [gx0 + ((t - loT) / Math.max(hiT - loT, 1e-9)) * gw, gy0 + gh - ((r - rMin) / Math.max(rMax - rMin, 1e-9)) * gh];
    const zeroY = mapRg(0, 0)[1];
    out.push(segP([gx0, zeroY], [gx1, zeroY], ink, 1.8));
    out.push(segP([gx0, gy1], [gx0, gy0], ink, 1.8));
    out.push(polygonP(headPoly([gx1, zeroY], [1, 0], 10 * fitK, 5 * fitK), ink));
    out.push(polygonP(headPoly([gx0, gy0], [0, -1], 10 * fitK, 5 * fitK), ink));
    out.push(textAt("θ", gx1 - 4, zeroY + FS + 4, pal, W, H, { anchor: "end", size: FS }));
    out.push(textAt("r", gx0 + FS * 0.6, gy0 + FS, pal, W, H, { size: FS }));
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const t = loT + (hiT - loT) * frac;
      const lbl = angleUnit === "degrees" ? `${fmtDeg(t / RAD)}°` : numberTextPolar(t, "pi");
      out.push(textAt(lbl, gx0 + frac * gw, gy1 + FS + 4, pal, W, H, { size: Math.max(8, FS * 0.8) }));
    }
    rows.forEach((row, rowIdx) => {
      const read = reads[rowIdx];
      if (!read?.curve) return;
      const colorIdx = POLAR_COLORS[row.color] ?? -1;
      const paint = colorIdx < 0 ? ink : seriesPaint(pal, colorIdx);
      const thickK = row.width === "thin" ? 0.6 : row.width === "thick" ? 1.6 : 1;
      for (const piece of polarPieces(read.curve)) {
        const runs = traceRuns(piece.g, piece.range, (t, r) => mapRg(t, r), (p) => p[0] >= gx0 - 1 && p[0] <= gx1 + 1 && p[1] >= gy0 - 1 && p[1] <= gy1 + 1);
        for (const run of runs) out.push(polylineP(run.map((p) => p.x), paint, 2.2 * thickK * fitK, row.line));
      }
    });
  }
  if (titleMode === "text" && titleTxt.trim()) out.push(textAt(titleTxt.trim().slice(0, 400), W / 2, titleRow - 4, pal, W, H, { size: FS * 1.3 }));
  else if (titleMode === "blank") out.push(blankAt(W / 2, titleRow - 6, Math.min(260, W / 3), pal, W, H));
  return out.join("");
};

// ---- safe wrapper + registry entries ----
function safeRender(fn: Render): Render {
  return (settings, width, height, palette) => {
    const [W, H] = boxWh(src(settings), width, height);
    try {
      const svg = fn(settings, width, height, palette);
      return svg && svg.length ? svg : segP([W * 0.15, H * 0.8], [W * 0.85, H * 0.2], palette.ink, 2);
    } catch {
      return segP([W * 0.15, H * 0.8], [W * 0.85, H * 0.2], palette.ink, 2) + dotP([W / 2, H / 2], 4, palette.ink);
    }
  };
}
export const MATHEMATICS_GEOMETRY_FIGURES: StemFigureRendererDef[] = [
  { type: "mathematics_triangle", subject: "mathematics", label: "Triangle", defaults: triDefaults, render: safeRender(triRender) },
  { type: "mathematics_rectangle", subject: "mathematics", label: "Rectangle", defaults: rectangleFam.defaults, render: safeRender(quadRenderFor(rectangleFam)) },
  { type: "mathematics_parallelogram", subject: "mathematics", label: "Parallelogram", defaults: parallelogramFam.defaults, render: safeRender(quadRenderFor(parallelogramFam)) },
  { type: "mathematics_trapezoid", subject: "mathematics", label: "Trapezoid", defaults: trapezoidFam.defaults, render: safeRender(quadRenderFor(trapezoidFam)) },
  { type: "mathematics_kite", subject: "mathematics", label: "Kite", defaults: kiteFam.defaults, render: safeRender(quadRenderFor(kiteFam)) },
  { type: "mathematics_regular_polygon", subject: "mathematics", label: "Regular Polygon", defaults: regPolyDefaults, render: safeRender(regPolyRender) },
  { type: "mathematics_angles", subject: "mathematics", label: "Angles", defaults: anglesDefaults, render: safeRender(anglesRender) },
  { type: "mathematics_parallel_lines", subject: "mathematics", label: "Parallel Lines", defaults: parallelDefaults, render: safeRender(parallelRender) },
  { type: "mathematics_congruent_triangles", subject: "mathematics", label: "Congruent Triangles", defaults: congDefaults, render: safeRender(congRender) },
  { type: "mathematics_similar_figures", subject: "mathematics", label: "Similar Figures", defaults: simDefaults, render: safeRender(simRender) },
  { type: "mathematics_triangle_centers", subject: "mathematics", label: "Triangle Centers", defaults: centerDefaults, render: safeRender(centersRender) },
  { type: "mathematics_segment_addition", subject: "mathematics", label: "Segment Addition", defaults: segDefaults, render: safeRender(segRender) },
  { type: "mathematics_circle", subject: "mathematics", label: "Circle", defaults: circleDefaults, render: safeRender(circleRender) },
  { type: "mathematics_unit_circle", subject: "mathematics", label: "Unit Circle", defaults: unitDefaults, width: 400, height: 400, render: safeRender(unitRender) },
  { type: "mathematics_polar_graph", subject: "mathematics", label: "Polar Graph", defaults: polarDefaults, width: 440, height: 440, render: safeRender(polarRender) },
];








