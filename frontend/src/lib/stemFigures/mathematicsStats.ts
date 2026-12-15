// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, finite, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
type Wd = { text: string; mode: string };
type Cap = "triangle" | "line" | "circle" | "none";

const TITLE_MODES = ["text", "blank", "none"] as const;
const CAP_KEYS = ["triangle", "line", "circle", "none"] as const;
const EVERY_GRID = [1, 2, 5, 10, 0] as const;
const EVERY_LINE = [1, 2, 4, 5, 10, 0] as const;
const MINOR_VALS = [0, 2, 4, 5] as const;
const LABEL_SCALE: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };
const GRIDLINE_KEYS = ["light", "standard", "bold", "none"] as const;
const MAXV = 1e12;

const has = (o: object, k: unknown): boolean => typeof k === "string" && Object.hasOwn(o, k);
const strS = (v: unknown, fb: string, max = 400): string => (v == null ? fb : String(v).slice(0, max));
const boolS = (v: unknown, fb: boolean): boolean => (v == null ? fb : v === true || v === "1" || v === "true");
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fb: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fb;
const numChoice = (list: readonly number[], v: unknown, fb: number): number =>
  list.includes(Number(v)) && String(v ?? "").trim() !== "" ? Number(v) : fb;
const labelScale = (v: unknown): number => (has(LABEL_SCALE, v) ? LABEL_SCALE[v as string] : 1);
const cleanN = (v: number): number => {
  if (!Number.isFinite(v)) return 0;
  const n = Number(clamp(v, -MAXV, MAXV).toPrecision(12));
  return Number.isFinite(n) ? n : 0;
};

function fmt(v: number): string {
  let n = Number.isFinite(v) ? clamp(v, -MAXV, MAXV) : 0;
  n = Number(n.toPrecision(10));
  if (!Number.isFinite(n)) return "0";
  if (Object.is(n, -0)) n = 0;
  if (Math.abs(n) >= 1e15) return String(Math.trunc(n));
  let s = n.toFixed(10);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" || s === "" ? "0" : s;
}
const fq = (v: number): string => String(Number(finite(v, 0).toFixed(2)));
const estW = (t: string, size: number): number => t.length * size * 0.56 + 4;

function parseNumberTyped(typed: string): number | null {
  const t = String(typed ?? "").replace(/°/g, "").replace(/[−–]/g, "-").trim();
  if (!t) return null;
  let m = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(t);
  if (m) {
    const den = Number(m[4]);
    if (!den) return null;
    return cleanN((m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / den));
  }
  m = /^([+-]?(?:\d+\.?\d*|\.\d+)?)\s*(?:pi|π)(?:\s*\/\s*([+-]?(?:\d+\.?\d*|\.\d+)))?$/i.exec(t);
  if (m) {
    const coef = m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
    const den = m[2] === undefined ? 1 : Number(m[2]);
    if (!Number.isFinite(coef) || !den) return null;
    return cleanN((coef * Math.PI) / den);
  }
  m = /^([+-]?(?:\d+\.?\d*|\.\d+))\/([+-]?(?:\d+\.?\d*|\.\d+))$/.exec(t);
  if (m) {
    const den = Number(m[2]);
    return den ? cleanN(Number(m[1]) / den) : null;
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) {
    const v = Number(t);
    return Number.isFinite(v) ? cleanN(v) : null;
  }
  return null;
}

function readValue(typed: string): { value: number | null; bad: string | null } {
  const t = String(typed ?? "").trim();
  if (!t) return { value: null, bad: null };
  const plain = t.replace(/[−–]/g, "-").replace(/^(-?\d{1,3}(,\d{3})+)(\.\d+)?$/, (_w, whole: string, _g, dec = "") => whole.replace(/,/g, "") + dec);
  const v = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(plain) ? Number(plain) : NaN;
  return Number.isFinite(v) ? { value: cleanN(v), bad: null } : { value: null, bad: t };
}

function parseData(textIn: string): { values: number[]; bad: string | null } {
  const pieces = String(textIn ?? "").replace(/[−–]/g, "-").split(/[\s,;]+/).filter(Boolean).slice(0, 512);
  const values: number[] = [];
  for (const p of pieces) {
    const v = Number(p);
    if (!Number.isFinite(v)) return { values, bad: p };
    values.push(cleanN(v));
  }
  return { values, bad: null };
}

const medianOf = (sorted: number[]): number => {
  const n = sorted.length;
  if (!n) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
type Summary = { min: number; q1: number; median: number; q3: number; max: number };
function summarize(values: number[]): Summary {
  const s = [...values].sort((a, b) => a - b);
  const n = s.length;
  const half = Math.floor(n / 2);
  const lower = n > 1 ? s.slice(0, half) : s;
  const upper = n > 1 ? s.slice(n - half) : s;
  return { min: s[0] ?? 0, q1: medianOf(lower), median: medianOf(s), q3: medianOf(upper), max: s[n - 1] ?? 0 };
}
function niceRange(loIn: number, hiIn: number): { from: number; to: number; step: number } {
  let lo = Number.isFinite(loIn) ? clamp(loIn, -MAXV, MAXV) : 0;
  let hi = Number.isFinite(hiIn) ? clamp(hiIn, -MAXV, MAXV) : 0;
  if (!(hi > lo)) {
    const c = clamp(lo, -1e9, 1e9);
    lo = c - 5;
    hi = c + 5;
  }
  const MAX_STEPS = 12;
  const rough = (hi - lo) / MAX_STEPS;
  const power = 10 ** Math.floor(Math.log10(rough));
  for (const k of [1, 2, 5, 10, 20]) {
    const step = k * power;
    const from = Math.floor(lo / step + 1e-9) * step;
    const to = Math.ceil(hi / step - 1e-9) * step;
    if ((to - from) / step <= MAX_STEPS + 1e-9) return { from: cleanN(from), to: cleanN(to), step: cleanN(step) };
  }
  return { from: cleanN(lo), to: cleanN(hi), step: cleanN((hi - lo) / MAX_STEPS) };
}

type Numbering = "decimal" | "fraction" | "pi" | "degree";
function numberingOf(...texts: string[]): Numbering {
  const t = texts.join(" ");
  if (t.includes("°")) return "degree";
  if (/pi|π/i.test(t)) return "pi";
  if (t.includes("/")) return "fraction";
  return "decimal";
}
function ratioOf(v: number): { p: number; q: number } | null {
  if (!Number.isFinite(v) || Math.abs(v) > 1e9) return null;
  for (let q = 1; q <= 100; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9) return { p, q };
  }
  return null;
}
function numberText(v: number, numbering: Numbering): string {
  const val = Number.isFinite(v) ? clamp(v, -MAXV, MAXV) : 0;
  if (numbering === "degree") return `${fmt(val)}°`;
  if (numbering === "fraction") {
    const r = ratioOf(val);
    if (r && r.q !== 1) return `${r.p}/${r.q}`;
  } else if (numbering === "pi") {
    const r = ratioOf(val / Math.PI);
    if (r) {
      if (r.p === 0) return "0";
      const sign = r.p < 0 ? "-" : "";
      const num = `${Math.abs(r.p) === 1 ? "" : Math.abs(r.p)}π`;
      return r.q === 1 ? `${sign}${num}` : `${sign}${num}/${r.q}`;
    }
  }
  return fmt(val);
}

function resolveRange(
  typedFrom: string,
  typedTo: string,
  typedStep: string,
  auto: { from: number; to: number; step: number },
  maxBlocks = 100,
): { from: number; to: number; step: number; numbering: Numbering } {
  const numbering = numberingOf(typedFrom, typedTo, typedStep);
  const read = (typed: string, fb: number) => (typed.trim() ? parseNumberTyped(typed) : fb);
  const from = read(typedFrom, auto.from);
  const to = read(typedTo, auto.to);
  const step = read(typedStep, auto.step);
  if (from === null || to === null || step === null || !(step > 0) || from >= to) return { ...auto, numbering };
  const blocks = Math.floor((to - from) / step + 1e-9);
  if (blocks < 1 || blocks > maxBlocks) return { ...auto, numbering };
  return { from: cleanN(from), step: cleanN(step), to: cleanN(from + blocks * step), numbering };
}

// ---- tables (upstream stats/table.ts) ----
type Cell = { value: string; error: string };
type TableRow = { name: string; cells: Cell[] };
const tidyName = (v: unknown): string => String(v ?? "").replace(/\|/g, "").slice(0, 400);
const tidyValue = (v: unknown): string => String(v ?? "").replace(/[|±]/g, "").slice(0, 400);
function cleanColumns(columns: unknown): string[] {
  const list = Array.isArray(columns) ? columns.slice(0, 512).map(tidyName).slice(0, 6) : [];
  return list.length ? list : [""];
}
function cleanRows(rows: unknown, columns: number): TableRow[] {
  const list: unknown[] = Array.isArray(rows) ? rows.slice(0, 512).slice(0, 30) : [];
  return list.map((r) => {
    const ro = r && typeof r === "object" ? (r as Record<string, unknown>) : {};
    const cells: unknown[] = Array.isArray(ro.cells) ? ro.cells : [];
    return {
      name: tidyName(ro.name),
      cells: Array.from({ length: columns }, (_, c) => {
        const co = cells[c] && typeof cells[c] === "object" ? (cells[c] as Record<string, unknown>) : {};
        return { value: tidyValue(co.value), error: tidyValue(co.error) };
      }),
    };
  });
}
const filledRows = (rows: TableRow[]): TableRow[] =>
  rows.filter((r) => r.name.trim() || r.cells.some((c) => c.value.trim() || c.error.trim()));
function readTable(rows: TableRow[]): { rows: Array<{ name: string; values: (number | null)[]; errors: (number | null)[] }>; problem: string | null } {
  let problem: string | null = null;
  const out = filledRows(rows).map((r) => {
    const values: (number | null)[] = [];
    const errors: (number | null)[] = [];
    for (const c of r.cells) {
      const v = readValue(c.value);
      const e = readValue(c.error);
      if (!problem && v.bad) problem = "bad value";
      if (!problem && e.bad) problem = "bad error";
      values.push(v.value);
      errors.push(e.value !== null && e.value >= 0 ? e.value : null);
    }
    return { name: r.name.trim(), values, errors };
  });
  return { rows: out, problem };
}

// ---- graphics context ----
interface GfxOpts { anchor?: string; size?: number; paint?: string; bold?: boolean; rotate?: number }
interface Gfx {
  W: number; H: number;
  X: (v: number) => number; Y: (v: number) => number;
  txt: (x: number, y: number, t: string, o?: GfxOpts) => string;
  ln: (x1: number, y1: number, x2: number, y2: number, o?: { paint?: string; width?: number; dash?: string; opacity?: number }) => string;
  poly: (pts: Array<[number, number]>, o?: { paint?: string; width?: number; dash?: string; opacity?: number }) => string;
  gon: (pts: Array<[number, number]>, o?: { fill?: string; fillOpacity?: number; stroke?: string; width?: number; dash?: string }) => string;
  rect: (x: number, y: number, w: number, h: number, o?: { fill?: string; fillOpacity?: number; stroke?: string; width?: number }) => string;
  circ: (cx: number, cy: number, r: number, o?: { fill?: string; stroke?: string; width?: number; fillOpacity?: number; strokeOpacity?: number }) => string;
  path: (d: string, o?: { fill?: string; fillOpacity?: number; stroke?: string; width?: number; dash?: string }) => string;
}
function paintChunk(kind: "fill" | "stroke", paint: string): string {
  return paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
}
function gfx(pal: StemFigurePalette, W: number, H: number): Gfx {
  const X = (v: number) => clamp(finite(v, 0), 0, W);
  const Y = (v: number) => clamp(finite(v, 0), 0, H);
  const strokeAttrs = (paint: string, o: { width?: number; dash?: string; opacity?: number }) =>
    `${paintChunk("stroke", paint)} stroke-width="${fq(o.width ?? 1.6)}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : ""}${o.opacity != null ? ` opacity="${clamp(finite(o.opacity, 1), 0, 1)}"` : ""}`;
  const g: Gfx = {
    W, H, X, Y,
    txt(x, y, t, o = {}) {
      const text = String(t ?? "").slice(0, 400)
        .replace(/[-+]?(?:\d+\.?\d*|\.\d+)e[+-]?\d+/gi, (m) => fmt(Number(m)))
        .replace(/-?Infinity/gi, "?")
        .replace(/NaN/gi, "?");
      if (!text) return "";
      const size = clamp(finite(o.size, 13), 6, 48);
      const anchor = o.anchor ?? "middle";
      const ew = estW(text, size);
      let lo = anchor === "end" ? ew + 2 : anchor === "start" ? 2 : ew / 2 + 2;
      let hi = anchor === "end" ? W - 2 : anchor === "start" ? Math.max(2, W - ew - 2) : Math.max(ew / 2 + 2, W - ew / 2 - 2);
      if (hi < lo) { lo = 2; hi = Math.max(2, W - 2); }
      const cx = clamp(finite(x, W / 2), lo, hi);
      const cy = clamp(finite(y, size), size * 0.9, Math.max(size, H - 2));
      const rot = o.rotate ? ` transform="rotate(${o.rotate} ${fq(cx)} ${fq(cy)})"` : "";
      return `<text x="${fq(cx)}" y="${fq(cy)}" text-anchor="${attr(anchor)}" font-size="${fq(size)}" ${paintChunk("fill", o.paint ?? pal.ink)} font-family="Arial, sans-serif"${o.bold ? ' font-weight="bold"' : ""}${rot}>${esc(text)}</text>`;
    },
    ln(x1, y1, x2, y2, o = {}) {
      return `<line x1="${fq(X(x1))}" y1="${fq(Y(y1))}" x2="${fq(X(x2))}" y2="${fq(Y(y2))}" ${strokeAttrs(o.paint ?? pal.ink, o)} />`;
    },
    poly(pts, o = {}) {
      if (pts.length < 2) return pts.length === 1 ? g.circ(pts[0][0], pts[0][1], 1.5, { fill: o.paint ?? pal.ink }) : "";
      const s = pts.map((p) => `${fq(X(p[0]))},${fq(Y(p[1]))}`).join(" ");
      return `<polyline points="${s}" fill="none" ${strokeAttrs(o.paint ?? pal.ink, o)} />`;
    },
    gon(pts, o = {}) {
      if (pts.length < 3) return "";
      const s = pts.map((p) => `${fq(X(p[0]))},${fq(Y(p[1]))}`).join(" ");
      const fill = o.fill ?? "none";
      const fillChunk2 = fill === "none" ? ` fill="none"` : `${paintChunk("fill", fill)}${o.fillOpacity != null ? ` fill-opacity="${clamp(finite(o.fillOpacity, 1), 0, 1)}"` : ""}`;
      const strokeChunk2 = o.stroke === "none" ? ` stroke="none"` : ` ${strokeAttrs(o.stroke ?? pal.ink, { width: o.width ?? 1.6, dash: o.dash })}`;
      return `<polygon points="${s}"${fillChunk2}${strokeChunk2} />`;
    },
    rect(x, y, w, h, o = {}) {
      const x0 = X(x), y0 = Y(y), x1 = X(x + Math.max(0, w)), y1 = Y(y + Math.max(0, h));
      const fill = o.fill ?? "none";
      const fillChunk2 = fill === "none" ? ` fill="none"` : `${paintChunk("fill", fill)}${o.fillOpacity != null ? ` fill-opacity="${clamp(finite(o.fillOpacity, 1), 0, 1)}"` : ""}`;
      const strokeChunk2 = o.stroke === "none" ? ` stroke="none"` : ` ${strokeAttrs(o.stroke ?? pal.ink, { width: o.width ?? 1.5 })}`;
      return `<rect x="${fq(x0)}" y="${fq(y0)}" width="${fq(Math.max(0, x1 - x0))}" height="${fq(Math.max(0, y1 - y0))}"${fillChunk2}${strokeChunk2} />`;
    },
    circ(cx, cy, r, o = {}) {
      const rr = clamp(finite(r, 0), 0, Math.max(W, H));
      const fill = o.fill ?? "none";
      const fillChunk2 = fill === "none" ? ` fill="none"` : `${paintChunk("fill", fill)}${o.fillOpacity != null ? ` fill-opacity="${clamp(finite(o.fillOpacity, 1), 0, 1)}"` : ""}`;
      const strokeChunk2 = o.stroke ? ` ${strokeAttrs(o.stroke, { width: o.width ?? 1.2, opacity: o.strokeOpacity })}` : ` stroke="none"`;
      return `<circle cx="${fq(X(cx))}" cy="${fq(Y(cy))}" r="${fq(rr)}"${fillChunk2}${strokeChunk2} />`;
    },
    path(d, o = {}) {
      const fill = o.fill ?? "none";
      const fillChunk2 = fill === "none" ? ` fill="none"` : `${paintChunk("fill", fill)}${o.fillOpacity != null ? ` fill-opacity="${clamp(finite(o.fillOpacity, 1), 0, 1)}"` : ""}`;
      const strokeChunk2 = o.stroke ? ` ${strokeAttrs(o.stroke, { width: o.width ?? 1.6, dash: o.dash })}` : ` stroke="none"`;
      return `<path d="${attr(d)}"${fillChunk2}${strokeChunk2} />`;
    },
  };
  return g;
}
const wordsOf = (s: S, d: Record<string, unknown>, key: string, max = 400): Wd => ({
  text: strS(s[key], typeof d[key] === "string" ? (d[key] as string) : "", max),
  mode: oneOf(s[`${key}Mode`], TITLE_MODES, oneOf(d[`${key}Mode`], TITLE_MODES, "none")),
});
function drawWords(g: Gfx, w: Wd, x: number, y: number, o: GfxOpts = {}): string {
  const size = o.size ?? 13;
  if (w.mode === "blank") {
    const bw = 52;
    const anchor = o.anchor ?? "middle";
    const x1 = anchor === "start" ? x : anchor === "end" ? x - bw : x - bw / 2;
    return g.ln(x1, y - 2, x1 + bw, y - 2, { width: 1.5 });
  }
  if (w.mode === "text" && w.text.trim()) return g.txt(x, y, w.text.trim().slice(0, 400), { ...o, size });
  return "";
}
const capOf = (v: unknown, fb: Cap): Cap => oneOf(v, CAP_KEYS, fb);
function capMark(g: Gfx, pal: StemFigurePalette, x: number, y: number, dirRight: boolean, cap: Cap): string {
  if (cap === "none") return "";
  const s = dirRight ? 1 : -1;
  if (cap === "triangle") return g.gon([[x, y], [x - s * 11, y - 5], [x - s * 11, y + 5]], { fill: pal.ink, stroke: "none" });
  if (cap === "circle") return g.circ(x - s * 2, y, 4.5, { fill: pal.ink });
  return g.poly([[x - s * 9, y - 5], [x, y], [x - s * 9, y + 5]], { width: 2 });
}

// ---- fills / hatching (upstream stats/fills.ts; patterns drawn as explicit lines) ----
const FILLS_OBJ: Record<string, string> = {
  blue: "Blue", red: "Red", green: "Green", orange: "Orange", purple: "Purple", gray: "Gray",
  white: "White", hatch: "Hatching", dots: "Dots", cross: "Cross-hatching", backhatch: "Back hatching", ink: "Black",
};
const PATTERN_FILLS = ["hatch", "dots", "cross", "backhatch"];
const FILL_ORDER: Record<string, string[]> = {
  color: ["blue", "red", "green", "orange", "purple", "gray"],
  bw: ["gray", "white", "hatch", "dots", "cross", "backhatch"],
  white: ["white", "white", "white", "white", "white", "white"],
};
const fillOf = (look: string, i: number, picked: unknown): string => {
  if (typeof picked === "string" && picked && has(FILLS_OBJ, picked)) return picked;
  const ord = FILL_ORDER[look] ?? FILL_ORDER.color;
  return ord[((i % ord.length) + ord.length) % ord.length];
};
const isPatternFill = (f: string): boolean => PATTERN_FILLS.includes(f);
const isDarkFill = (f: string): boolean => ["blue", "red", "green", "purple", "ink"].includes(f);
function paintForFill(fill: string, pal: StemFigurePalette): string {
  switch (fill) {
    case "red": return seriesPaint(pal, 1);
    case "green": return seriesPaint(pal, 2);
    case "orange": return seriesPaint(pal, 3);
    case "purple": return seriesPaint(pal, 4);
    case "gray": return pal.muted;
    case "ink": return pal.ink;
    case "white": case "hatch": case "dots": case "cross": case "backhatch": return pal.mode === "print" ? "#ffffff" : "none";
    default: return seriesPaint(pal, 0);
  }
}
const PRINT_HATCH = [null, "diag", "dots", "cross", "back", "horiz"] as Array<string | null>;
function hatchStyleFor(fill: string, idx: number, look: string, pal: StemFigurePalette): string | null {
  if (fill === "hatch") return "diag";
  if (fill === "backhatch") return "back";
  if (fill === "cross") return "cross";
  if (fill === "dots") return "dots";
  if (pal.mode === "print" && look !== "white" && fill !== "white") return PRINT_HATCH[((idx % 6) + 6) % 6];
  return null;
}
function fillOpacityFor(fill: string, _look: string, pal: StemFigurePalette, tint = false): number {
  if (fill === "white" || isPatternFill(fill)) return 1;
  let o = pal.mode === "print" ? (fill === "gray" ? 0.5 : 0.24) : fill === "gray" ? 0.55 : 0.92;
  if (tint) o *= pal.mode === "print" ? 0.6 : 0.45;
  return o;
}
function hatch(g: Gfx, pal: StemFigurePalette, bounds: [number, number, number, number], inside: (x: number, y: number) => boolean, style: string, spacing = 7): string {
  const [x0, y0, x1, y1] = [g.X(bounds[0]), g.Y(bounds[1]), g.X(bounds[2]), g.Y(bounds[3])];
  if (x1 - x0 < 4 || y1 - y0 < 4) return "";
  let out = "";
  let count = 0;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const diag = Math.hypot(x1 - x0, y1 - y0);
  const runLine = (dirx: number, diry: number, perpx: number, perpy: number, off: number) => {
    let start: [number, number] | null = null;
    for (let s = -diag; s <= diag && count < 500; s += 2) {
      const px = cx + perpx * off + dirx * s;
      const py = cy + perpy * off + diry * s;
      const inn = px >= x0 && px <= x1 && py >= y0 && py <= y1 && inside(px, py);
      if (inn && !start) start = [px, py];
      if ((!inn || s >= diag - 2) && start) {
        const end: [number, number] = inn && s >= diag - 2 ? [px, py] : [px - dirx * 2, py - diry * 2];
        if (Math.hypot(end[0] - start[0], end[1] - start[1]) > 3) { out += g.ln(start[0], start[1], end[0], end[1], { width: 1.05, opacity: 0.8 }); count++; }
        start = null;
      }
    }
  };
  const dirs: Array<[number, number]> =
    style === "diag" ? [[Math.SQRT1_2, Math.SQRT1_2]] :
    style === "back" ? [[Math.SQRT1_2, -Math.SQRT1_2]] :
    style === "cross" ? [[Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]] :
    style === "horiz" ? [[1, 0]] : [[0, 1]];
  if (style === "dots") {
    for (let yy = y0 + 4; yy <= y1 && count < 500; yy += 8)
      for (let xx = x0 + 4; xx <= x1 && count < 500; xx += 8)
        if (inside(xx, yy)) { out += g.circ(xx, yy, 1.25, { fill: pal.ink }); count++; }
    return out;
  }
  for (const [dx, dy] of dirs) {
    const pxn = -dy, pyn = dx;
    for (let off = -diag; off <= diag && count < 500; off += spacing) runLine(dx, dy, pxn, pyn, off);
  }
  return out;
}
function filledRect(g: Gfx, pal: StemFigurePalette, x: number, y: number, w: number, h: number, fill: string, idx: number, look: string, tint = false): string {
  const shaded = pal.shaded && fill !== "ink";
  const base = g.rect(x, y, w, h, { fill: shaded ? "none" : paintForFill(fill, pal), fillOpacity: shaded ? undefined : fillOpacityFor(fill, look, pal, tint), stroke: pal.ink, width: 1.5 });
  const hs = shaded ? "diag" : hatchStyleFor(fill, idx, look, pal);
  if (!hs) return base;
  const hs2 = hs;
  return base + hatch(g, pal, [x, y, x + w, y + h], (px, py) => px >= x && px <= x + w && py >= y && py <= y + h, hs2);
}
function filledPath(g: Gfx, pal: StemFigurePalette, d: string, bounds: [number, number, number, number], inside: (x: number, y: number) => boolean, fill: string, idx: number, look: string, tint = false): string {
  const shaded = pal.shaded && fill !== "ink";
  const base = g.path(d, { fill: shaded ? "none" : paintForFill(fill, pal), fillOpacity: shaded ? undefined : fillOpacityFor(fill, look, pal, tint), stroke: pal.ink, width: 1.4 });
  const hs = shaded ? "diag" : hatchStyleFor(fill, idx, look, pal);
  return hs ? base + hatch(g, pal, bounds, inside, hs) : base;
}

// ---- shared graph helpers ----
const clipRuns = (pts: Pt[], box: { x0: number; x1: number; y0: number; y1: number }): Pt[][] => {
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  const clipSeg = (a: Pt, b: Pt): [Pt, Pt] | null => {
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dy = b.y - a.y;
    const ps = [-dx, dx, -dy, dy], qs = [a.x - box.x0, box.x1 - a.x, a.y - box.y0, box.y1 - a.y];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(ps[i]) < 1e-15) { if (qs[i] < 0) return null; }
      else {
        const r = qs[i] / ps[i];
        if (ps[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
        else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
    }
    return [{ x: a.x + dx * t0, y: a.y + dy * t0 }, { x: a.x + dx * t1, y: a.y + dy * t1 }];
  };
  for (let i = 1; i < pts.length; i++) {
    const seg = clipSeg(pts[i - 1], pts[i]);
    if (!seg) { if (cur.length > 1) runs.push(cur); cur = []; continue; }
    const [p, q] = seg;
    if (!cur.length) cur = [p, q];
    else if (Math.hypot(cur[cur.length - 1].x - p.x, cur[cur.length - 1].y - p.y) < 1e-9) cur.push(q);
    else { if (cur.length > 1) runs.push(cur); cur = [p, q]; }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
};

function smoothThrough(ptsIn: Pt[], perGap = 24): Pt[] {
  const sorted = [...ptsIn].filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).sort((a, b) => a.x - b.x)
    .filter((p, k, all) => k === 0 || p.x !== all[k - 1].x);
  const n = sorted.length;
  if (n < 3) return sorted;
  const t = sorted.map((p) => p.x), v = sorted.map((p) => p.y);
  const h = t.slice(1).map((x, k) => x - t[k]), dd = h.map((hk, k) => (v[k + 1] - v[k]) / hk);
  const m = t.map((_, k) => {
    if (k === 0 || k === n - 1) return 0;
    const [d0, d1] = [dd[k - 1], dd[k]];
    if (d0 * d1 <= 0) return 0;
    const [h0, h1] = [h[k - 1], h[k]];
    const den = (2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1;
    return den ? (3 * (h0 + h1)) / den : 0;
  });
  const end = (h0: number, h1: number, d0: number, d1: number) => {
    const s2 = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (Math.sign(s2) !== Math.sign(d0)) return 0;
    if (Math.sign(d0) !== Math.sign(d1) && Math.abs(s2) > Math.abs(3 * d0)) return 3 * d0;
    return s2;
  };
  if (h.length >= 2) { m[0] = end(h[0], h[1], dd[0], dd[1]); m[n - 1] = end(h[n - 2], h[n - 3], dd[n - 2], dd[n - 3]); }
  const out: Pt[] = [];
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < perGap; j++) {
    const s3v = j / perGap, s2v = s3v * s3v, s3 = s2v * s3v;
    const value = (2 * s3 - 3 * s2v + 1) * v[k] + (s3 - 2 * s2v + s3v) * h[k] * m[k] + (-2 * s3 + 3 * s2v) * v[k + 1] + (s3 - s2v) * h[k] * m[k + 1];
    out.push({ x: t[k] + s3v * h[k], y: value });
  }
  out.push(sorted[n - 1]);
  return out;
}

interface AxSpec { from: number; to: number; step: number; numbering?: Numbering }
const blocksOf = (a: AxSpec): number => clamp(Math.round((a.to - a.from) / (a.step || 1)), 1, 60);
function tickRef(blocks: number, from: number, step: number): number {
  const zero = -from / step;
  const z = Math.round(zero);
  return Math.abs(zero - z) < 1e-9 && z >= 0 && z <= blocks ? z : 0;
}
function tickTexts(spec: AxSpec, every: number, numbering: Numbering): Array<{ i: number; v: number; text: string }> {
  if (!every) return [];
  const blocks = blocksOf(spec);
  const ref = tickRef(blocks, spec.from, spec.step);
  const out: Array<{ i: number; v: number; text: string }> = [];
  for (let i = 0; i <= blocks; i++) if ((i - ref) % every === 0) out.push({ i, v: spec.from + i * spec.step, text: numberText(spec.from + i * spec.step, numbering) });
  return out;
}
interface ChartOut { px: (v: number) => number; py: (v: number) => number; plot: { x0: number; y0: number; x1: number; y1: number }; axisX: number; axisY: number; base: string; fs: number }
function drawAxes(g: Gfx, pal: StemFigurePalette, sx: AxSpec, sy: AxSpec, o: {
  xEvery?: number; yEvery?: number; numX?: Numbering; numY?: Numbering; gridStyle?: string; minor?: number;
  fs?: number; left?: number; top?: number; right?: number; bottom?: number; gridOnlyX?: boolean; gridOnlyY?: boolean;
} = {}): ChartOut {
  const fs = clamp(finite(o.fs, 12), 8, 20);
  const xTicks = tickTexts(sx, o.xEvery ?? 1, o.numX ?? "decimal");
  const yTicks = tickTexts(sy, o.yEvery ?? 1, o.numY ?? "decimal");
  const yLabW = yTicks.length ? Math.max(...yTicks.map((t) => estW(t.text, fs))) : 0;
  let l = Math.max(o.left ?? 44, yLabW + 14);
  l = Math.min(l, g.W * 0.42);
  const t = clamp(finite(o.top, 14), 8, g.H * 0.4);
  const r = clamp(finite(o.right, 14), 8, g.W * 0.3);
  const b = clamp(finite(o.bottom, 30), 18, g.H * 0.55);
  const plot = { x0: l, y0: t, x1: Math.max(l + 40, g.W - r), y1: Math.max(t + 30, g.H - b) };
  const pw = plot.x1 - plot.x0, ph = plot.y1 - plot.y0;
  const px = (v: number) => plot.x0 + ((clamp(finite(v, sx.from), sx.from, sx.to) - sx.from) / ((sx.to - sx.from) || 1)) * pw;
  const py = (v: number) => plot.y1 - ((clamp(finite(v, sy.from), sy.from, sy.to) - sy.from) / ((sy.to - sy.from) || 1)) * ph;
  const style = o.gridStyle ?? "light";
  const gop = style === "none" ? 0 : style === "bold" ? 0.45 : style === "standard" ? 0.3 : 0.16;
  const gw = style === "bold" ? 1.4 : 1;
  let base = "";
  if (gop > 0) {
    const minor = MINOR_VALS.includes(o.minor as typeof MINOR_VALS[number]) ? (o.minor as number) : 0;
    if (!o.gridOnlyY) {
      for (let i = 0; i <= blocksOf(sx); i++) base += g.ln(px(sx.from + i * sx.step), plot.y0, px(sx.from + i * sx.step), plot.y1, { paint: pal.muted, width: gw, opacity: gop });
      if (minor > 1) for (let i = 0; i < blocksOf(sx) * minor; i++) if (i % minor) base += g.ln(plot.x0 + (i / minor) * (pw / blocksOf(sx)), plot.y0, plot.x0 + (i / minor) * (pw / blocksOf(sx)), plot.y1, { paint: pal.muted, width: 0.7, opacity: gop * 0.5 });
    }
    if (!o.gridOnlyX) {
      for (let i = 0; i <= blocksOf(sy); i++) base += g.ln(plot.x0, py(sy.from + i * sy.step), plot.x1, py(sy.from + i * sy.step), { paint: pal.muted, width: gw, opacity: gop });
      if (minor > 1) for (let i = 0; i < blocksOf(sy) * minor; i++) if (i % minor) base += g.ln(plot.x0, plot.y1 - (i / minor) * (ph / blocksOf(sy)), plot.x1, plot.y1 - (i / minor) * (ph / blocksOf(sy)), { paint: pal.muted, width: 0.7, opacity: gop * 0.5 });
    }
  }
  base += g.ln(plot.x0, plot.y1, plot.x1, plot.y1, { width: 2 });
  base += g.ln(plot.x0, plot.y0, plot.x0, plot.y1, { width: 2 });
  for (const tk of xTicks) base += g.txt(px(tk.v), plot.y1 + fs + 5, tk.text, { size: fs * 0.9 });
  for (const tk of yTicks) {
    const yy = py(tk.v);
    base += g.txt(plot.x0 - 6, yy + fs * 0.32, tk.text, { anchor: "end", size: fs * 0.9 });
  }
  return { px, py, plot, axisX: plot.x0, axisY: plot.y1, base, fs };
}
function numberLine(g: Gfx, pal: StemFigurePalette, o: {
  from: number; to: number; step: number; every: number; numbering: Numbering;
  x0: number; x1: number; axisY: number; fs: number; startCap: Cap; endCap: Cap;
}): string {
  const { from, to, step } = o;
  const blocks = clamp(Math.floor((to - from) / step + 1e-9), 0, 100);
  const ref = tickRef(blocks, from, step);
  const ext = 16;
  const ax0 = Math.max(2, o.x0 - ext), ax1 = Math.min(g.W - 2, o.x1 + ext);
  const X = (v: number) => o.x0 + ((clamp(v, from, to) - from) / ((to - from) || 1)) * (o.x1 - o.x0);
  let out = g.ln(ax0, o.axisY, ax1, o.axisY, { width: 2.2 });
  out += capMark(g, pal, ax0, o.axisY, false, o.startCap);
  out += capMark(g, pal, ax1, o.axisY, true, o.endCap);
  for (let i = 0; i <= blocks; i++) {
    const v = from + i * step;
    const numbered = !!o.every && (i - ref) % o.every === 0;
    const major = numbered || !o.every;
    const half = (major ? 8 : 4.5) * (o.fs / 13);
    out += g.ln(X(v), o.axisY - half, X(v), o.axisY + half, { width: 1.8 });
    if (numbered) out += g.txt(X(v), o.axisY + half + o.fs * 0.95, numberText(v, o.numbering), { size: o.fs * 0.9, bold: true });
  }
  return out;
}
const zigzagH = (g: Gfx, _pal: StemFigurePalette, cx: number, cy: number, wdt = 18): string =>
  g.poly([[cx - wdt / 2, cy], [cx - wdt / 4, cy - 6], [cx + wdt / 4, cy + 6], [cx + wdt / 2, cy]], { width: 2 });
const zigzagV = (g: Gfx, _pal: StemFigurePalette, cx: number, cy: number, hgt = 18): string =>
  g.poly([[cx, cy - hgt / 2], [cx - 6, cy - hgt / 4], [cx + 6, cy + hgt / 4], [cx, cy + hgt / 2]], { width: 2 });
const coverRect = (g: Gfx, pal: StemFigurePalette, x: number, y: number, w: number, h: number): string =>
  pal.mode === "print" ? `<rect x="${fq(g.X(x))}" y="${fq(g.Y(y))}" width="${fq(Math.max(0, g.X(x + w) - g.X(x)))}" height="${fq(Math.max(0, g.Y(y + h) - g.Y(y)))}" fill="#ffffff" stroke="none" />` : "";

// ---- bins (upstream stats/bins.ts) ----
const BIN_NUM = String.raw`[-−]?(?:\d+\.?\d*|\.\d+)`;
const BIN_LESS = String.raw`(<=|≤|<|=<)`;
const BIN_RANGE = new RegExp(String.raw`^\s*(${BIN_NUM})\s*(?:–|—|-|to)\s*(${BIN_NUM})\s*$`, "i");
const BIN_BETWEEN = new RegExp(String.raw`^\s*(${BIN_NUM})\s*${BIN_LESS}\s*[a-z]\s*${BIN_LESS}\s*(${BIN_NUM})\s*$`, "i");
const binNum = (t: string): number => cleanN(Number(t.replace("−", "-")));
type Bin = { lo: number; hi: number; holds: string | null };
function parseBin(typed: string): Bin | { problem: string } {
  const t = String(typed ?? "").trim();
  let m = t.match(BIN_RANGE);
  let bin: Bin | null = null;
  if (m) bin = { lo: binNum(m[1]), hi: binNum(m[2]), holds: null };
  else if ((m = t.match(BIN_BETWEEN))) {
    const loIn = m[2] !== "<";
    const hiIn = m[3] !== "<";
    bin = { lo: binNum(m[1]), hi: binNum(m[4]), holds: loIn && !hiIn ? "left" : hiIn && !loIn ? "right" : null };
  }
  if (!bin) return { problem: "bad bin" };
  if (!(bin.hi > bin.lo)) return { problem: "bad bin order" };
  return bin;
}
function parseUpTo(typed: string): { lo: number | null; hi: number } | { problem: string } {
  const bin = parseBin(typed);
  if (!("problem" in bin)) return { lo: bin.lo, hi: bin.hi };
  const UP_TO = new RegExp(String.raw`^\s*(?:(?:[a-z]\s*)?(?:<=|≤|<|=<)|less than|under|up to|below)?\s*(${BIN_NUM})\s*$`, "i");
  const m = String(typed ?? "").match(UP_TO);
  if (m) return { lo: null, hi: binNum(m[1]) };
  return { problem: "bad up-to" };
}
function binData(valuesIn: number[], startIn: number, widthIn: number, holds: string): { bins: Bin[]; counts: number[] } {
  const values = valuesIn.filter((v) => Number.isFinite(v)).slice(0, 512);
  const start = cleanN(startIn);
  const width = Number.isFinite(widthIn) && widthIn > 0 ? widthIn : 1;
  if (!values.length) return { bins: [], counts: [] };
  const max = Math.max(...values), min = Math.min(...values);
  const below = holds === "right" ? Math.ceil((min - start) / width - 1e-9) - 1 : Math.floor((min - start) / width + 1e-9);
  const first = Math.min(start, cleanN(start + below * width));
  let n = Math.max(1, Math.ceil((max - first) / width - 1e-9));
  if (!Number.isFinite(n) || n < 1) n = 1;
  if (holds === "left" && Math.abs(first + n * width - max) < 1e-9) n++;
  n = Math.min(n, 512);
  const bins = Array.from({ length: n }, (_, i) => ({ lo: cleanN(first + i * width), hi: cleanN(first + (i + 1) * width), holds }));
  const counts = bins.map(() => 0);
  for (const v of values) {
    const k = (v - first) / width;
    let i = Math.floor(k + 1e-9);
    if (holds === "right" && Math.abs(k - Math.round(k)) < 1e-9) i = Math.round(k) - 1;
    counts[clamp(i, 0, n - 1)]++;
  }
  return { bins, counts };
}

// ---- normal distribution (upstream stats/normal.ts) ----
const SQRT_2PI = Math.sqrt(2 * Math.PI);
function Phi(zIn: number): number {
  const z = Number.isFinite(zIn) ? zIn : zIn > 0 ? 40 : zIn < 0 ? -40 : 0;
  const x = Math.abs(z);
  let tail: number;
  if (x > 37) tail = 0;
  else {
    const e = Math.exp(-(x * x) / 2);
    if (x < 7.07106781186547) {
      let nn = 3.52624965998911e-2 * x + 0.700383064443688;
      nn = nn * x + 6.37396220353165; nn = nn * x + 33.912866078383; nn = nn * x + 112.079291497871;
      nn = nn * x + 221.213596169931; nn = nn * x + 220.206867912376;
      let dd = 8.83883476483184e-2 * x + 1.75566716318264;
      dd = dd * x + 16.064177579207; dd = dd * x + 86.7807322029461; dd = dd * x + 296.564248779674;
      dd = dd * x + 637.333633378831; dd = dd * x + 793.826512519948; dd = dd * x + 440.413735824752;
      tail = (e * nn) / dd;
    } else {
      let dd = x + 0.65;
      dd = x + 4 / dd; dd = x + 3 / dd; dd = x + 2 / dd; dd = x + 1 / dd;
      tail = e / dd / SQRT_2PI;
    }
  }
  const out = z > 0 ? 1 - tail : tail;
  return Number.isFinite(out) ? clamp(out, 0, 1) : 0.5;
}
const NA = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
const NB = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
const NC = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
const ND = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
function PhiInverse(pIn: number): number {
  const p = clamp(Number.isFinite(pIn) ? pIn : 0.5, 1e-12, 1 - 1e-12);
  const P_LOW = 0.02425;
  let z: number;
  if (p < P_LOW) {
    const q = Math.sqrt(-2 * Math.log(p));
    z = (((((NC[0] * q + NC[1]) * q + NC[2]) * q + NC[3]) * q + NC[4]) * q + NC[5]) / ((((ND[0] * q + ND[1]) * q + ND[2]) * q + ND[3]) * q + 1);
  } else if (p <= 1 - P_LOW) {
    const q = p - 0.5, r = q * q;
    z = ((((((NA[0] * r + NA[1]) * r + NA[2]) * r + NA[3]) * r + NA[4]) * r + NA[5]) * q) / (((((NB[0] * r + NB[1]) * r + NB[2]) * r + NB[3]) * r + NB[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    z = -(((((NC[0] * q + NC[1]) * q + NC[2]) * q + NC[3]) * q + NC[4]) * q + NC[5]) / ((((ND[0] * q + ND[1]) * q + ND[2]) * q + ND[3]) * q + 1);
  }
  const e = Phi(z) - p;
  const u = e * SQRT_2PI * Math.exp((z * z) / 2);
  const out = z - u / (1 + (z * u) / 2);
  return Number.isFinite(out) ? out : 0;
}

// ---- regression (upstream stats/regression.ts) ----
function leastSquares(points: Pt[]): { slope: number; intercept: number } | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((t, p) => t + p.x, 0) / n;
  const my = points.reduce((t, p) => t + p.y, 0) / n;
  let sxx = 0, sxy = 0;
  for (const p of points) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); }
  if (!Number.isFinite(sxx) || sxx < 1e-12 * Math.max(1, mx * mx)) return null;
  const slope = sxy / sxx;
  if (!Number.isFinite(slope)) return null;
  return { slope: cleanN(slope), intercept: cleanN(my - slope * mx) };
}
function correlation(points: Pt[]): number | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((t, p) => t + p.x, 0) / n;
  const my = points.reduce((t, p) => t + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) { sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; sxy += (p.x - mx) * (p.y - my); }
  if (!Number.isFinite(sxx + syy) || sxx < 1e-12 * Math.max(1, mx * mx) || syy < 1e-12 * Math.max(1, my * my)) return null;
  const den = Math.sqrt(sxx * syy);
  if (!den || !Number.isFinite(den)) return null;
  return clamp(sxy / den, -1, 1);
}

// ================= Box Plot =================
const SUMMARY_KEYS = ["min", "q1", "median", "q3", "max"] as const;
const boxDefaults: Record<string, unknown> = {
  rows: [], from: "", to: "", step: "", every: 1, outliers: false, whiskerCaps: true,
  title: "", titleMode: "none", axisTitle: "", axisTitleMode: "none",
  startCap: "triangle", endCap: "triangle", labelSize: "medium",
};
for (const k of SUMMARY_KEYS) { boxDefaults[`${k}Label`] = "none"; boxDefaults[`${k}Text`] = ""; }
const looksLikeSummary = (values: number[]): boolean => values.length === 5 && values.every((v, i) => i === 0 || v >= values[i - 1]);
function withOutliers(values: number[], sum: Summary): { lo: number; hi: number; outliers: number[] } {
  const reach = 1.5 * (sum.q3 - sum.q1);
  const inside = (v: number) => v >= sum.q1 - reach - 1e-9 && v <= sum.q3 + reach + 1e-9;
  const kept = values.filter(inside);
  if (!kept.length) return { lo: sum.min, hi: sum.max, outliers: [] };
  return { lo: Math.min(...kept), hi: Math.max(...kept), outliers: values.filter((v) => !inside(v)).sort((a, b) => a - b) };
}
const boxRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(13 * scale, 8, 20);
  const rowsRaw: unknown[] = Array.isArray(s.rows) ? s.rows.slice(0, 512).slice(0, 20) : [];
  const showOut = boolS(s.outliers, false);
  const whiskerCaps = boolS(s.whiskerCaps, true);
  type Plot = { name: string; summary: Summary; whiskers: { lo: number; hi: number }; outliers: number[] };
  const plots: Plot[] = [];
  for (const r0 of rowsRaw) {
    const r = r0 && typeof r0 === "object" ? (r0 as Record<string, unknown>) : {};
    const textIn = strS(r.text, "", 4000);
    const name = String(r.name ?? "").replace(/\|/g, "").slice(0, 400).trim();
    const asData = boolS(r.asData, false);
    const { values, bad } = parseData(textIn);
    if (bad || !values.length) continue;
    if (looksLikeSummary(values) && !asData) {
      const [min, q1, median, q3, max] = values;
      plots.push({ name, summary: { min, q1, median, q3, max }, whiskers: { lo: min, hi: max }, outliers: [] });
    } else {
      const summary = summarize(values);
      const cut = showOut ? withOutliers(values, summary) : { lo: summary.min, hi: summary.max, outliers: [] as number[] };
      plots.push({ name, summary, whiskers: { lo: cut.lo, hi: cut.hi }, outliers: cut.outliers.slice(0, 100) });
    }
  }
  const all = plots.flatMap((p) => [p.summary.min, p.summary.max]);
  const auto = all.length ? niceRange(Math.min(...all), Math.max(...all)) : { from: 0, to: 10, step: 1 };
  const range = resolveRange(strS(s.from, ""), strS(s.to, ""), strS(s.step, ""), auto, 100);
  const { from, to, step, numbering } = range;
  const every = numChoice(EVERY_LINE, s.every, 1);
  const titleW = wordsOf(s, boxDefaults, "title", 400);
  const axisTitleW = wordsOf(s, boxDefaults, "axisTitle", 400);
  const nameFs = fs;
  const nameW = plots.some((p) => p.name) ? Math.min(W * 0.3, Math.max(...plots.map((p) => estW(p.name, nameFs))) + 12) : 0;
  const l = Math.max(28, nameW + 20);
  const rgt = 28;
  const plotX0 = l, plotX1 = Math.max(l + 60, W - rgt);
  const X = (v: number) => plotX0 + ((clamp(v, from, to) - from) / ((to - from) || 1)) * (plotX1 - plotX0);
  const titleH = titleW.mode !== "none" ? fs * 1.9 + 8 : 0;
  const bottomH = fs * 2.3 + 14 + (axisTitleW.mode !== "none" ? fs * 1.8 : 0);
  const axisY = H - bottomH;
  const top0 = titleH + 10;
  // part labels with collision levels (upstream boxplot.ts partBoxes)
  const labelFs = clamp(14 * scale, 8, 22);
  const labelRow = labelFs + 4;
  const plotLabels = plots.map((p) => {
    const placed: Array<{ x: number; text: string; level: number }> = [];
    for (const k of SUMMARY_KEYS) {
      const mode = oneOf(s[`${k}Label`], ["none", "measure", "text"] as const, "none");
      if (mode === "none") continue;
      const v = k === "min" ? p.whiskers.lo : k === "max" ? p.whiskers.hi : p.summary[k];
      const text = mode === "measure" ? fmt(v) : strS(s[`${k}Text`], "", 400).trim();
      if (!text) continue;
      const cx = X(v);
      const wdt = estW(text, labelFs);
      let level = 0;
      while (placed.some((q) => q.level === level && Math.abs(q.x - cx) < (estW(q.text, labelFs) + wdt) / 2 + 8)) level++;
      placed.push({ x: cx, text, level });
    }
    return placed;
  });
  const availH = Math.max(20, axisY - fs - top0);
  const n = plots.length;
  const labelHs = plotLabels.map((pl) => (pl.length ? (Math.max(...pl.map((q) => q.level)) + 1) * labelRow + 7 : 0));
  let boxH = 36, rowGap = 18;
  if (n) {
    const fixed = labelHs.reduce((a, b) => a + b, 0) + (n - 1) * rowGap;
    boxH = clamp((availH - fixed) / n, 5, 40);
    if (boxH <= 5.5) rowGap = 4;
  }
  let out = "";
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.55, { size: fs * 1.35, bold: true });
  let y = top0;
  plots.forEach((p, idx) => {
    const labels = plotLabels[idx];
    const labH = labelHs[idx];
    const top = y + labH;
    const mid = top + boxH / 2;
    const xq1 = X(p.summary.q1), xq3 = X(p.summary.q3), xmed = X(p.summary.median);
    out += g.ln(X(p.whiskers.lo), mid, xq1, mid, { width: 2.2 });
    out += g.ln(xq3, mid, X(p.whiskers.hi), mid, { width: 2.2 });
    if (whiskerCaps) {
      const capHalf = boxH / 4;
      out += g.ln(X(p.whiskers.lo), mid - capHalf, X(p.whiskers.lo), mid + capHalf, { width: 2.2 });
      out += g.ln(X(p.whiskers.hi), mid - capHalf, X(p.whiskers.hi), mid + capHalf, { width: 2.2 });
    }
    out += g.rect(xq1, top, Math.max(0, xq3 - xq1), boxH, { fill: pal.mode === "print" ? "#ffffff" : "none", stroke: pal.ink, width: 2.2 });
    out += g.ln(xmed, top, xmed, top + boxH, { width: 2.2 });
    for (const v of p.outliers) out += g.circ(X(v), mid, clamp(fs * 0.3, 2, 5), { fill: pal.ink });
    if (p.name) out += g.txt(plotX0 - 8, mid + nameFs * 0.35, p.name, { anchor: "end", size: nameFs, bold: true });
    for (const lb of labels) out += g.txt(lb.x, top - 7 - (lb.level * labelRow) + labelFs * 0.8, lb.text, { size: labelFs });
    y = top + boxH + rowGap;
  });
  out += numberLine(g, pal, { from, to, step, every, numbering, x0: plotX0, x1: plotX1, axisY, fs, startCap: capOf(s.startCap, "triangle"), endCap: capOf(s.endCap, "triangle") });
  if (axisTitleW.mode !== "none") out += drawWords(g, axisTitleW, W / 2, axisY + fs * 2.45, { size: fs });
  return out;
};

// ================= Dot Plot =================
const dotDefaults: Record<string, unknown> = {
  input: "list", data: "", rows: [], mark: "dot", from: "", to: "", step: "", every: 1,
  title: "", titleMode: "none", axisTitle: "", axisTitleMode: "none",
  startCap: "triangle", endCap: "triangle", labelSize: "medium",
};
function readNumberDot(typed: string): { value: number | null; fraction: boolean } {
  const t = typed.trim().replace(/[−–]/g, "-");
  const mixed = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(t);
  if (mixed) {
    const den = Number(mixed[4]);
    if (!den) return { value: null, fraction: false };
    const v = Number(mixed[2]) + Number(mixed[3]) / den;
    return { value: cleanN(mixed[1] ? -v : v), fraction: true };
  }
  const frac = /^(-?\d+)\/(\d+)$/.exec(t);
  if (frac) {
    const den = Number(frac[2]);
    return den ? { value: cleanN(Number(frac[1]) / den), fraction: true } : { value: null, fraction: false };
  }
  const rv = readValue(t);
  return { value: rv.value, fraction: false };
}
function readListDot(typed: string): { values: number[]; fraction: boolean; bad: string | null } {
  const MIXED = /^\s*[-−–]?\d+\s+\d+\/\d+\s*$/;
  const pieces = /[,;\n]/.test(typed)
    ? typed.split(/[,;\n]+/).flatMap((p) => (MIXED.test(p) ? [p] : p.trim().split(/\s+/)))
    : typed.split(/\s+/);
  const values: number[] = [];
  let fraction = false;
  for (const p of pieces.map((x) => x.trim()).filter(Boolean).slice(0, 512)) {
    const nn = readNumberDot(p);
    if (nn.value === null) return { values, fraction, bad: p };
    values.push(nn.value);
    fraction = fraction || nn.fraction;
  }
  return { values, fraction, bad: null };
}
type Stack = { value: number; count: number };
function stacksOf(values: number[]): Stack[] {
  const counts = new Map<number, number>();
  for (const v of values) {
    const key = cleanN(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => a.value - b.value);
}
function readCountsDot(rows: TableRow[]): { stacks: Stack[]; fraction: boolean } {
  const counts = new Map<number, number>();
  let fraction = false;
  for (const r of filledRows(rows)) {
    const typedValue = r.name.trim();
    const typedCount = r.cells[0]?.value.trim() ?? "";
    if (!typedValue) continue;
    const nn = readNumberDot(typedValue);
    if (nn.value === null) continue;
    const c = typedCount ? readValue(typedCount).value : 0;
    if (c === null || c < 0 || !Number.isInteger(c)) continue;
    fraction = fraction || nn.fraction;
    const key = cleanN(nn.value);
    counts.set(key, (counts.get(key) ?? 0) + Math.min(c, 100));
  }
  return { stacks: [...counts].map(([value, count]) => ({ value, count: Math.min(count, 100) })).sort((a, b) => a.value - b.value), fraction };
}
const DOT_UNITS = [100, 50, 25, 20, 10, 5, 2.5, 2, 1, 1 / 2, 1 / 3, 1 / 4, 0.2, 1 / 6, 1 / 8, 0.1, 1 / 10, 1 / 12, 1 / 16, 0.05, 0.02, 0.01];
function autoRangeDot(values: number[]): { from: number; to: number; step: number } {
  if (!values.length) return { from: 0, to: 10, step: 1 };
  const lo = Math.min(...values), hi = Math.max(...values);
  const onStep = (v: number, u: number) => Math.abs(v / u - Math.round(v / u)) < 1e-6;
  const fits = (u: number) => (hi - lo) / u <= 24;
  const unit = values.every((v) => onStep(v, 1)) && fits(1) ? 1 : DOT_UNITS.find((u) => values.every((v) => onStep(v, u)));
  if (unit === undefined || !fits(unit)) return niceRange(lo, hi);
  const short = Math.max(0, 4 - Math.round((hi - lo) / unit));
  let below = Math.ceil(short / 2);
  if (lo >= 0) below = Math.min(below, Math.floor(lo / unit + 1e-9));
  return { from: cleanN(lo - below * unit), to: cleanN(hi + (short - below) * unit), step: cleanN(unit) };
}
const dotRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(13 * scale, 8, 20);
  const input = oneOf(s.input, ["list", "table"] as const, "list");
  const markKind = oneOf(s.mark, ["dot", "x"] as const, "dot");
  let stacks: Stack[];
  let fraction = false;
  if (input === "list") {
    const rl = readListDot(strS(s.data, "", 4000));
    stacks = stacksOf(rl.values);
    fraction = rl.fraction;
  } else {
    const rc = readCountsDot(cleanRows(s.rows, 1));
    stacks = rc.stacks;
    fraction = rc.fraction;
  }
  const auto = autoRangeDot(stacks.map((st) => st.value));
  const typedFrom = strS(s.from, ""), typedTo = strS(s.to, ""), typedStep = strS(s.step, "");
  let range = resolveRange(typedFrom, typedTo, typedStep, auto, 100);
  if (fraction && range.numbering === "decimal" && /[/]/.test(`${typedFrom} ${typedTo} ${typedStep}`)) range = { ...range, numbering: "fraction" };
  if (fraction && (/[/]/.test(typedFrom + typedTo + typedStep))) range = { ...range, numbering: "fraction" };
  const { from, to, step, numbering } = range;
  const every = numChoice(EVERY_LINE, s.every, 1);
  const titleW = wordsOf(s, dotDefaults, "title", 400);
  const axisTitleW = wordsOf(s, dotDefaults, "axisTitle", 400);
  stacks = stacks.filter((st) => st.value >= from - 1e-9 && st.value <= to + 1e-9 && st.count > 0);
  const titleH = titleW.mode !== "none" ? fs * 1.9 + 8 : 0;
  const bottomH = fs * 2.3 + 14 + (axisTitleW.mode !== "none" ? fs * 1.8 : 0);
  const axisY = H - bottomH;
  const plotX0 = 28, plotX1 = Math.max(80, W - 28);
  const X = (v: number) => plotX0 + ((v - from) / ((to - from) || 1)) * (plotX1 - plotX0);
  const count = Math.max(1, Math.floor((to - from) / step + 1e-9));
  const columns = stacks;
  const tallest = columns.length ? Math.max(...columns.map((st) => st.count)) : 0;
  const gaps = [(plotX1 - plotX0) / Math.max(1, count), ...columns.slice(1).map((st, i) => X(st.value) - X(columns[i].value))];
  const availH = Math.max(24, axisY - 14 - titleH - 10);
  let markDia = clamp(Math.min(16 * scale, 0.8 * Math.min(...gaps)), 3, 18);
  let pitch = markDia * 1.15;
  if (tallest && tallest * pitch > availH) { pitch = availH / tallest; markDia = Math.max(1.6, pitch / 1.15); pitch = markDia * 1.15; if (tallest * pitch > availH) pitch = availH / tallest; }
  let out = "";
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.55, { size: fs * 1.35, bold: true });
  const arm = markDia * 0.4;
  for (const st of columns) {
    const cx = X(st.value);
    for (let i = 0; i < st.count; i++) {
      const cy = axisY - 12 - markDia / 2 - i * pitch;
      if (markKind === "x") {
        out += g.ln(cx - arm, cy - arm, cx + arm, cy + arm, { width: Math.max(1, markDia * 0.16) });
        out += g.ln(cx - arm, cy + arm, cx + arm, cy - arm, { width: Math.max(1, markDia * 0.16) });
      } else out += g.circ(cx, cy, markDia / 2, { fill: pal.ink });
    }
  }
  out += numberLine(g, pal, { from, to, step, every, numbering, x0: plotX0, x1: plotX1, axisY, fs, startCap: capOf(s.startCap, "triangle"), endCap: capOf(s.endCap, "triangle") });
  if (axisTitleW.mode !== "none") out += drawWords(g, axisTitleW, W / 2, axisY + fs * 2.45, { size: fs });
  return out;
};

// ================= Scatter Plot =================
const scatterDefaults: Record<string, unknown> = {
  input: "table", data: "", rows: [], mark: "dot", fit: "none", line: "", equation: "text", r: "none", places: 2,
  xFrom: "", xTo: "", xStep: "", yFrom: "", yTo: "", yStep: "", xEvery: 1, yEvery: 1,
  title: "", titleMode: "none", xTitle: "", xTitleMode: "none", yTitle: "", yTitleMode: "none",
  gridlines: "standard", minor: 0, labelSize: "medium",
};
function readNumberSc(typed: string): number | null {
  const t = typed.trim().replace(/[−–]/g, "-");
  const frac = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t);
  if (frac) { const d = Number(frac[2]); return d ? cleanN(Number(frac[1]) / d) : null; }
  const v = readValue(t).value;
  return v;
}
function readPairsSc(typed: string): Pt[] {
  const points: Pt[] = [];
  const t = String(typed ?? "");
  if (t.includes("(")) {
    t.replace(/\(([^()]*)\)/g, (_m, inner: string) => {
      const parts = inner.split(/[,;\t]|\s+/).map((p) => p.trim()).filter(Boolean);
      const [x, y] = parts.map(readNumberSc);
      if (parts.length === 2 && x !== null && y !== null) points.push({ x, y });
      return " ";
    });
    return points.slice(0, 512);
  }
  const lines = t.split(/\n/).map((l) => l.trim()).filter(Boolean);
  lines.forEach((line, k) => {
    const parts = line.split(/\s*[,;\t]\s*|\s+/).filter(Boolean);
    const [x, y] = parts.map(readNumberSc);
    if (parts.length === 2 && x !== null && y !== null) points.push({ x, y });
    else if (!(k === 0 && lines.length > 1 && parts.every((p) => readNumberSc(p) === null))) { /* bad line skipped */ }
  });
  return points.slice(0, 512);
}
function readRowsSc(rows: TableRow[]): Pt[] {
  const points: Pt[] = [];
  for (const r of filledRows(rows)) {
    const tx = r.name.trim();
    const ty = r.cells[0]?.value.trim() ?? "";
    if (!tx || !ty) continue;
    const x = readNumberSc(tx), y = readNumberSc(ty);
    if (x === null || y === null) continue;
    points.push({ x, y });
  }
  return points;
}
function readLineSc(typed: string): { slope: number; intercept: number } | null {
  let t = String(typed ?? "").replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/·|\*/g, "").toLowerCase();
  if (!t) return null;
  t = t.replace(/^(y|ŷ|y\^)=/, "");
  if (!t || /=/.test(t)) return null;
  let slope = 0, intercept = 0, sawX = false;
  const terms = t.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== t) return null;
  for (const term of terms) {
    const sign = term.startsWith("-") ? -1 : 1;
    const body = term.replace(/^[+-]/, "");
    if (body.endsWith("x")) {
      if (sawX) return null;
      const coef = body.slice(0, -1).replace(/[()]/g, "");
      const v = coef === "" ? 1 : readNumberSc(coef);
      if (v === null) return null;
      slope = sign * v;
      sawX = true;
    } else {
      const v = readNumberSc(body);
      if (v === null) return null;
      intercept += sign * v;
    }
  }
  if (!Number.isFinite(slope) || !Number.isFinite(intercept)) return null;
  return { slope: cleanN(slope), intercept: cleanN(intercept) };
}
function autoAxisSc(values: number[]): { from: number; to: number; step: number } {
  if (!values.length) return { from: 0, to: 10, step: 1 };
  const lo = Math.min(...values), hi = Math.max(...values);
  let r = niceRange(lo, hi);
  if (r.step < 1 && values.every((v) => Number.isInteger(v))) r = { from: Math.floor(lo), to: Math.ceil(hi), step: 1 };
  r = { step: r.step, from: lo >= 0 ? Math.max(0, cleanN(r.from - r.step)) : cleanN(r.from - r.step), to: cleanN(r.to + r.step) };
  if (r.from > 0 && (r.from / r.step <= 2 + 1e-9 || r.from <= (r.to - r.from) / 4 + 1e-9)) {
    const steps = Math.round(r.to / r.step);
    if (steps <= 14) return { ...r, from: 0 };
    const wide = niceRange(0, hi);
    return { ...wide, to: cleanN(wide.to + wide.step) };
  }
  return r;
}
const roundedSc = (v: number, places: number): string => {
  const r = Number(finite(v, 0).toFixed(places));
  if (r === 0 && Math.abs(v) > 1e-12) return fmt(Number(v.toPrecision(2)));
  return fmt(r);
};
function equationTextSc(line: { slope: number; intercept: number }, places: number): string {
  const m = roundedSc(line.slope, places);
  const b = roundedSc(line.intercept, places);
  const xTerm = m === "0" ? "" : m === "1" ? "x" : m === "-1" ? "-x" : `${m}x`;
  if (!xTerm) return `y = ${b}`;
  if (b === "0") return `y = ${xTerm}`;
  return b.startsWith("-") ? `y = ${xTerm} - ${b.slice(1)}` : `y = ${xTerm} + ${b}`;
}
const scatterRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(12 * scale, 8, 18);
  const input = oneOf(s.input, ["table", "list"] as const, "table");
  let points: Pt[] = input === "list" ? readPairsSc(strS(s.data, "", 4000)).slice(0, 200) : readRowsSc(cleanRows(s.rows, 1));
  const fit = oneOf(s.fit, ["none", "best", "own"] as const, "none");
  let line: { slope: number; intercept: number } | null = null;
  if (fit === "best") line = leastSquares(points);
  else if (fit === "own") line = readLineSc(strS(s.line, "", 400));
  const rVal = correlation(points);
  const rKind = oneOf(s.r, ["none", "r", "r2"] as const, "none");
  const places = numChoice([0, 1, 2, 3, 4], s.places, 2);
  const eqMode = oneOf(s.equation, ["text", "blank", "none"] as const, "text");
  const eqLines: Array<{ text: string; blank: boolean }> = [];
  if (line && eqMode === "text") eqLines.push({ text: equationTextSc(line, places), blank: false });
  if (line && eqMode === "blank") eqLines.push({ text: "y =", blank: true });
  if (rKind !== "none" && rVal !== null) eqLines.push({ text: rKind === "r" ? `r = ${roundedSc(rVal, places)}` : `r² = ${roundedSc(rVal * rVal, places)}`, blank: false });
  type AxisR = { start: number; end: number; step: number; axisStart: number; blocks: number; broken: boolean; numbering: Numbering };
  const axisFor = (name: "x" | "y"): AxisR => {
    const auto = autoAxisSc(points.map((p) => (name === "x" ? p.x : p.y)));
    const tF = strS(s[`${name}From`], ""), tT = strS(s[`${name}To`], ""), tS = strS(s[`${name}Step`], "");
    const read = (typed: string, fb: number) => (typed.trim() ? parseNumberTyped(typed) : fb);
    const from0 = read(tF, auto.from);
    const step0 = read(tS, auto.step);
    let autoTo = auto.to;
    if (!tT.trim() && from0 !== null && step0 !== null && step0 > 0 && (tF.trim() || tS.trim())) {
      const hi = Math.max(from0 + step0, ...points.map((p) => (name === "x" ? p.x : p.y)));
      autoTo = cleanN(from0 + Math.ceil((hi - from0) / step0 - 1e-9) * step0);
    }
    const to0 = read(tT, autoTo);
    const numbering = numberingOf(tF, tT, tS);
    let ok = from0 !== null && to0 !== null && step0 !== null && step0 > 0 && from0 < to0;
    let blocks = 0;
    if (ok) {
      blocks = Math.ceil((to0! - from0!) / step0! - 1e-9);
      if (blocks > 50 || blocks < 1) ok = false;
    }
    const r = ok
      ? { from: from0!, step: step0!, blocks }
      : { from: auto.from, step: auto.step, blocks: Math.max(1, Math.round((auto.to - auto.from) / auto.step)) };
    const broken = r.from > 1e-9;
    return {
      start: r.from, end: cleanN(r.from + r.blocks * r.step), step: r.step,
      axisStart: broken ? cleanN(r.from - r.step) : r.from,
      blocks: r.blocks + (broken ? 1 : 0), broken, numbering: ok ? numbering : "decimal",
    };
  };
  const ax = axisFor("x"), ay = axisFor("y");
  const titleW = wordsOf(s, scatterDefaults, "title", 400);
  const xTitleW = wordsOf(s, scatterDefaults, "xTitle", 400);
  const yTitleW = wordsOf(s, scatterDefaults, "yTitle", 400);
  const bottomM = 34 + (xTitleW.mode === "none" ? 0 : fs * 1.7) + eqLines.length * fs * 1.45 + 6;
  const chart = drawAxes(g, pal, { from: ax.axisStart, to: ax.end, step: ax.step }, { from: ay.axisStart, to: ay.end, step: ay.step }, {
    xEvery: numChoice(EVERY_GRID, s.xEvery, 1), yEvery: numChoice(EVERY_GRID, s.yEvery, 1),
    numX: ax.numbering, numY: ay.numbering, gridStyle: strS(s.gridlines, "standard", 20), minor: numChoice(MINOR_VALS, s.minor, 0),
    fs, top: titleW.mode !== "none" ? 30 : 16, bottom: bottomM,
  });
  let out = chart.base;
  const { plot } = chart;
  if (ax.broken) {
    const cx = chart.px(ax.axisStart + ax.step / 2);
    out += coverRect(g, pal, cx - 10, plot.y1 - 3, 20, 6);
    out += zigzagH(g, pal, cx, plot.y1);
  }
  if (ay.broken) {
    const cy = chart.py(ay.axisStart + ay.step / 2);
    out += coverRect(g, pal, plot.x0 - 3, cy - 10, 6, 20);
    out += zigzagV(g, pal, plot.x0, cy);
  }
  if (line) {
    const runs = clipRuns(
      [{ x: ax.start, y: line.slope * ax.start + line.intercept }, { x: ax.end, y: line.slope * ax.end + line.intercept }],
      { x0: ax.start, x1: ax.end, y0: ay.start, y1: ay.end },
    );
    for (const run of runs) out += g.poly(run.map((p) => [chart.px(p.x), chart.py(p.y)] as [number, number]), { width: 2.4 });
  }
  const markKind = oneOf(s.mark, ["dot", "cross"] as const, "dot");
  for (const p of points) {
    if (p.x < ax.start - 1e-9 || p.x > ax.end + 1e-9 || p.y < ay.start - 1e-9 || p.y > ay.end + 1e-9) continue;
    const qx = chart.px(p.x), qy = chart.py(p.y);
    if (markKind === "cross") {
      out += g.ln(qx - 5, qy - 5, qx + 5, qy + 5, { width: 2.2 });
      out += g.ln(qx - 5, qy + 5, qx + 5, qy - 5, { width: 2.2 });
    } else out += g.circ(qx, qy, 4.2, { fill: pal.ink });
  }
  let yy = plot.y1 + fs + 8;
  if (xTitleW.mode !== "none") { out += drawWords(g, xTitleW, (plot.x0 + plot.x1) / 2, yy, { size: fs }); yy += fs * 1.4; }
  else yy += fs * 0.4;
  for (const l of eqLines) {
    if (l.blank) {
      const bw = fs * 5;
      const tw = estW(l.text, fs);
      const x0 = clamp((plot.x0 + plot.x1) / 2 - (tw + bw) / 2, 4, Math.max(4, W - tw - bw - 4));
      out += g.txt(x0, yy, l.text, { anchor: "start", size: fs, bold: true });
      out += g.ln(x0 + tw, yy - 2, x0 + tw + bw, yy - 2, { width: 1.5 });
    } else out += g.txt((plot.x0 + plot.x1) / 2, yy, l.text, { size: fs, bold: true });
    yy += fs * 1.35;
  }
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.5, { size: fs * 1.3, bold: true });
  if (yTitleW.mode !== "none") out += drawWords(g, yTitleW, plot.x0, fs * 1.1, { size: fs, anchor: "start" });
  return out;
};

// ================= Bar Graph =================
const barDefaults: Record<string, unknown> = {
  columns: [""], rows: [], direction: "columns", stacking: "grouped", barWidth: "medium", values: "none",
  look: "color", fills: [], keyAt: "right", errorBars: false, crossbars: "narrow", errorNote: "",
  from: "", to: "", step: "", every: 1, gridlines: "light", minor: 0,
  title: "", titleMode: "none", categoryTitle: "", categoryTitleMode: "none", valueTitle: "", valueTitleMode: "none", labelSize: "medium",
};
const SHARE_BAR: Record<string, number> = { narrow: 0.45, medium: 0.62, wide: 0.8 };
const CROSS_SHARE: Record<string, number> = { none: 0, narrow: 0.35, wide: 0.7 };
function wrapWords(textIn: string, maxW: number, fs: number): string[] | null {
  const lines: string[] = [];
  for (const word of textIn.split(/\s+/).filter(Boolean)) {
    if (estW(word, fs) > maxW) return null;
    const last = lines[lines.length - 1];
    if (last !== undefined && estW(`${last} ${word}`, fs) <= maxW) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
const barRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(12 * scale, 8, 18);
  const columns = cleanColumns(s.columns);
  const series = columns.length;
  const rowsClean = cleanRows(s.rows, series);
  const filledOrig = filledRows(rowsClean);
  const table = readTable(rowsClean);
  const rows = table.rows;
  const direction = oneOf(s.direction, ["columns", "bars"] as const, "columns");
  const isCols = direction === "columns";
  const stacked = series > 1 && oneOf(s.stacking, ["grouped", "stacked"] as const, "grouped") === "stacked";
  const errorsOn = boolS(s.errorBars, false) && !stacked;
  let lo = 0, hi = 0;
  for (const r of rows) {
    if (stacked) {
      lo = Math.min(lo, r.values.reduce<number>((t, v) => t + (v !== null && v < 0 ? v : 0), 0));
      hi = Math.max(hi, r.values.reduce<number>((t, v) => t + (v !== null && v > 0 ? v : 0), 0));
    } else r.values.forEach((v, j) => {
      if (v === null) return;
      const e = errorsOn ? (r.errors[j] ?? 0) : 0;
      lo = Math.min(lo, v - e); hi = Math.max(hi, v + e);
    });
  }
  let fitted = hi > lo ? niceRange(clamp(lo, -MAXV, MAXV), clamp(hi, -MAXV, MAXV)) : { from: 0, to: 10, step: 1 };
  const valuesKind = oneOf(s.values, ["none", "end", "inside"] as const, "none");
  if (valuesKind === "end" && isCols && hi > 0 && fitted.to - hi < fitted.step * 0.3 && (fitted.to - fitted.from) / fitted.step < 20)
    fitted = { ...fitted, to: cleanN(fitted.to + fitted.step) };
  const range = resolveRange(strS(s.from, ""), strS(s.to, ""), strS(s.step, ""), fitted, 50);
  const { from, to, step, numbering } = range;
  const every = numChoice(EVERY_GRID, s.every, 1);
  const look = oneOf(s.look, ["color", "bw", "white"] as const, "color");
  const fillsRaw: unknown[] = Array.isArray(s.fills) ? s.fills.slice(0, 512) : [];
  const fillsPicked: string[] = columns.map((_, j) => (typeof fillsRaw[j] === "string" && has(FILLS_OBJ, fillsRaw[j]) ? (fillsRaw[j] as string) : ""));
  const barFills = columns.map((_, j) => fillOf(look, j, fillsPicked[j]));
  const titleW = wordsOf(s, barDefaults, "title", 400);
  const catTitleW = wordsOf(s, barDefaults, "categoryTitle", 400);
  const valTitleW = wordsOf(s, barDefaults, "valueTitle", 400);
  const xTitleW = isCols ? catTitleW : valTitleW;
  const yTitleW = isCols ? valTitleW : catTitleW;
  const keyAt = oneOf(s.keyAt, ["right", "below"] as const, "right");
  const showKey = series > 1;
  const keyEntries = columns.map((name, j) => ({ text: name.trim() || `Series ${j + 1}`, fill: barFills[j] }));
  const swSize = Math.round(fs * 1.05);
  const keyRowH = Math.max(swSize, fs) + fs * 0.55;
  const keyRightW = showKey && keyAt === "right" ? Math.min(W * 0.32, Math.max(...keyEntries.map((e) => swSize + fs * 0.5 + estW(e.text.slice(0, 400), fs))) + 8) : 0;
  // key below layout (width depends on plot width; estimate with prelim width)
  const prelimPlotW = Math.max(120, W - 60 - keyRightW);
  const keyBelow = (() => {
    if (!showKey || keyAt !== "below") return { items: [] as Array<{ x: number; y: number; j: number }>, width: 0, height: 0 };
    const items: Array<{ x: number; y: number; j: number }> = [];
    let x = 0, y = 0, width = 0;
    keyEntries.forEach((e, j) => {
      const wdt = swSize + fs * 0.5 + estW(e.text.slice(0, 400), fs);
      if (x > 0 && x + wdt > prelimPlotW) { x = 0; y += keyRowH; }
      items.push({ x, y, j });
      width = Math.max(width, x + wdt);
      x += wdt + fs * 1.6;
    });
    return { items, width, height: keyEntries.length ? y + keyRowH - (keyRowH - swSize) : 0 };
  })();
  const names = rows.map((r) => r.name);
  const nSlots = Math.max(1, rows.length || 5);
  const noteText = errorsOn ? strS(s.errorNote, "", 400).trim() : "";
  // margins
  const tickList = tickTexts({ from, to, step }, every, numbering);
  const valTickW = isCols && tickList.length ? Math.max(...tickList.map((t) => estW(t.text, fs))) : 0;
  let leftM = isCols ? Math.max(42, valTickW + 14) : 70;
  let namesWrap: string[][] = names.map((t) => [t]);
  let slant = false;
  let namesH = 0;
  if (isCols) {
    const prelimSlot = (W - leftM - 14 - keyRightW) / nSlots;
    const fits = names.map((t) => wrapWords(t, Math.max(12, prelimSlot - 6), fs));
    slant = fits.some((l) => l === null || l.length > 2);
    namesWrap = slant ? names.map((t) => [t]) : (fits as string[][]);
    if (names.some((t) => t)) {
      namesH = slant
        ? Math.min(H * 0.4, Math.max(...names.map((t) => estW(t, fs))) * Math.SQRT1_2 + fs * 1.3)
        : Math.max(1, ...namesWrap.map((l) => l.length)) * fs * 1.15 + 8;
    }
  } else {
    const longestWord = Math.max(0, ...names.flatMap((t) => t.split(/\s+/)).map((w) => estW(w, fs)));
    const maxW2 = Math.max(fs * 8, longestWord);
    namesWrap = names.map((t) => wrapWords(t, maxW2, fs) ?? [t]);
    const widest = namesWrap.length ? Math.max(0, ...namesWrap.flat().map((l) => estW(l, fs))) : 0;
    leftM = names.some((t) => t) ? clamp(widest + 18, 40, W * 0.42) : fs * 1.2;
    namesH = 0;
  }
  const titleH = titleW.mode !== "none" ? fs * 2 + 6 : 0;
  const gridStyle = strS(s.gridlines, "light", 20);
  const valAxisH = !isCols && every ? fs + 10 : 0;
  const bottomM = (isCols ? namesH + 6 : valAxisH) + (xTitleW.mode !== "none" ? fs * 1.7 : 0) + (keyAt === "below" && showKey ? keyBelow.height + 8 : 0) + (noteText ? fs * 1.6 : 0) + 12;
  const rightM = 14 + keyRightW + (keyRightW ? 8 : 0);
  const plotX0 = Math.min(leftM, W * 0.45), plotX1 = Math.max(plotX0 + 60, W - rightM);
  const plotY0 = Math.min(titleH + 8, H * 0.3), plotY1 = Math.max(plotY0 + 40, H - bottomM);
  const pw = plotX1 - plotX0, ph = plotY1 - plotY0;
  const slot = pw / nSlots;
  const pyV = (v: number) => plotY1 - ((clamp(finite(v, from), from, to) - from) / ((to - from) || 1)) * ph;
  const pxV = (v: number) => plotX0 + ((clamp(finite(v, from), from, to) - from) / ((to - from) || 1)) * pw;
  const atV = (v: number) => (isCols ? pyV(v) : pxV(v));
  let out = "";
  // gridlines along value axis only
  const gop = gridStyle === "none" ? 0 : gridStyle === "bold" ? 0.45 : gridStyle === "standard" ? 0.3 : gridStyle === "light" ? 0.16 : 0;
  if (gop > 0) {
    for (const tk of tickList) {
      if (isCols) out += g.ln(plotX0, pyV(tk.v), plotX1, pyV(tk.v), { paint: pal.muted, width: gridStyle === "bold" ? 1.4 : 1, opacity: gop });
      else out += g.ln(pxV(tk.v), plotY0, pxV(tk.v), plotY1, { paint: pal.muted, width: gridStyle === "bold" ? 1.4 : 1, opacity: gop });
    }
  }
  // axes
  if (isCols) {
    out += g.ln(plotX0, plotY0, plotX0, plotY1, { width: 2 });
    const axY = from < 0 && to > 0 ? pyV(0) : plotY1;
    out += g.ln(plotX0, axY, plotX1, axY, { width: 2 });
    for (const tk of tickList) out += g.txt(plotX0 - 6, pyV(tk.v) + fs * 0.32, tk.text, { anchor: "end", size: fs * 0.9 });
  } else {
    out += g.ln(plotX0, plotY1, plotX1, plotY1, { width: 2 });
    const axX = from < 0 && to > 0 ? pxV(0) : plotX0;
    out += g.ln(axX, plotY0, axX, plotY1, { width: 2 });
    for (const tk of tickList) out += g.txt(pxV(tk.v), plotY1 + fs + 4, tk.text, { size: fs * 0.9 });
  }
  const share = SHARE_BAR[oneOf(s.barWidth, ["narrow", "medium", "wide"] as const, "medium")] ?? 0.62;
  const grouped = series > 1 && !stacked;
  const groupW = slot * share;
  const barW = grouped ? groupW / series : groupW;
  const crossShare = CROSS_SHARE[oneOf(s.crossbars, ["none", "narrow", "wide"] as const, "narrow")] ?? 0.35;
  const typedAt = (i: number, j: number): string => (filledOrig[i]?.cells[j]?.value.trim() ?? "").slice(0, 400);
  const barsOut: string[] = [];
  const errOut: string[] = [];
  const valOut: string[] = [];
  const rectOf = (c: number, wdt: number, a: number, b: number): [number, number, number, number] => {
    const p = atV(a), q = atV(b);
    return isCols ? [c - wdt / 2, Math.min(p, q), wdt, Math.abs(p - q)] : [Math.min(p, q), c - wdt / 2, Math.abs(p - q), wdt];
  };
  const endLabel = (c: number, end: number, negative: boolean, text: string) => {
    const gap = fs * 0.35;
    if (isCols) valOut.push(g.txt(c, negative ? end + gap + fs * 0.85 : end - gap, text, { size: fs * 0.9, bold: true }));
    else valOut.push(g.txt(negative ? end - gap : end + gap, c + fs * 0.36, text, { anchor: negative ? "end" : "start", size: fs * 0.9, bold: true }));
  };
  const insideLabel = (r: [number, number, number, number], fill: string, text: string) => {
    const paint = pal.mode !== "print" && isDarkFill(fill) ? "#ffffff" : pal.ink;
    valOut.push(g.txt(r[0] + r[2] / 2, r[1] + r[3] / 2 + fs * 0.36, text, { size: fs * 0.9, bold: true, paint }));
  };
  rows.forEach((r, i) => {
    const center = isCols ? plotX0 + (i + 0.5) * slot : plotY0 + (i + 0.5) * slot;
    if (stacked) {
      let up = 0, down = 0;
      r.values.forEach((v, j) => {
        if (v === null) return;
        const a = v >= 0 ? up : down;
        const b2 = a + v;
        if (v >= 0) up = b2; else down = b2;
        const rect = rectOf(center, barW, a, b2);
        barsOut.push(filledRect(g, pal, rect[0], rect[1], rect[2], rect[3], barFills[j], j, look));
        if (valuesKind === "inside" && v !== 0) insideLabel(rect, barFills[j], typedAt(i, j) || fmt(v));
      });
      if (r.values.some((v) => v !== null) && valuesKind === "end") {
        if (up > 0 || down === 0) endLabel(center, atV(up), false, fmt(up));
        if (down < 0) endLabel(center, atV(down), true, fmt(down));
      }
      return;
    }
    r.values.forEach((v, j) => {
      if (v === null) return;
      const cj = grouped ? center - groupW / 2 + (j + 0.5) * barW : center;
      const rect = rectOf(cj, barW, 0, v);
      barsOut.push(filledRect(g, pal, rect[0], rect[1], rect[2], rect[3], barFills[j], j, look));
      const e = errorsOn ? r.errors[j] : null;
      let end = atV(v);
      if (e) {
        const p1 = atV(v - e), q1 = atV(v + e);
        const half = (barW * crossShare) / 2;
        if (isCols) {
          errOut.push(g.ln(cj, p1, cj, q1, { width: 1.6 }));
          if (half) { errOut.push(g.ln(cj - half, p1, cj + half, p1, { width: 1.6 })); errOut.push(g.ln(cj - half, q1, cj + half, q1, { width: 1.6 })); }
          end = v < 0 ? Math.max(p1, q1) : Math.min(p1, q1);
        } else {
          errOut.push(g.ln(p1, cj, q1, cj, { width: 1.6 }));
          if (half) { errOut.push(g.ln(p1, cj - half, p1, cj + half, { width: 1.6 })); errOut.push(g.ln(q1, cj - half, q1, cj + half, { width: 1.6 })); }
          end = v < 0 ? Math.min(p1, q1) : Math.max(p1, q1);
        }
      }
      if (valuesKind === "end") endLabel(cj, end, v < 0, typedAt(i, j) || fmt(v));
      if (valuesKind === "inside" && v !== 0) insideLabel(rect, barFills[j], typedAt(i, j) || fmt(v));
    });
  });
  out += barsOut.join("") + errOut.join("") + valOut.join("");
  // category names
  let belowY = plotY1;
  rows.forEach((_, i) => {
    const lines = namesWrap[i] ?? [];
    if (!lines.length || !lines.some((l) => l)) return;
    if (isCols) {
      const c = plotX0 + (i + 0.5) * slot;
      if (slant) out += g.txt(c + fs * 0.3, plotY1 + fs * 0.9, lines[0], { anchor: "end", size: fs * 0.9, bold: true, rotate: -45 });
      else lines.forEach((line, k) => { out += g.txt(c, plotY1 + fs * 1.15 + k * fs * 1.15, line, { size: fs * 0.9, bold: true }); });
    } else {
      const c = plotY0 + (i + 0.5) * slot;
      lines.forEach((line, k) => { out += g.txt(plotX0 - 10, c + fs * 0.36 + (k - (lines.length - 1) / 2) * fs * 1.15, line, { anchor: "end", size: fs * 0.9, bold: true }); });
    }
  });
  if (isCols) belowY = plotY1 + namesH;
  else belowY = plotY1 + (!isCols && every ? fs + 10 : 0);
  if (xTitleW.mode !== "none") {
    out += drawWords(g, xTitleW, (plotX0 + plotX1) / 2, belowY + fs * 1.25, { size: fs });
    belowY += fs * 1.6;
  }
  if (showKey && keyAt === "below") {
    const kx = Math.max(8, (plotX0 + plotX1) / 2 - keyBelow.width / 2);
    for (const it of keyBelow.items) {
      const e = keyEntries[it.j];
      out += filledRect(g, pal, kx + it.x, belowY + it.y, swSize, swSize, e.fill, it.j, look);
      out += g.txt(kx + it.x + swSize + fs * 0.5, belowY + it.y + swSize / 2 + fs * 0.36, e.text, { anchor: "start", size: fs * 0.95, bold: true });
    }
    belowY += keyBelow.height + fs * 0.6;
  }
  if (showKey && keyAt === "right") {
    const kh = keyEntries.length * keyRowH;
    const kx = plotX1 + fs * 1.1;
    const ky = Math.max(plotY0, plotY0 + (ph - kh) / 2);
    keyEntries.forEach((e, j) => {
      out += filledRect(g, pal, kx, ky + j * keyRowH, swSize, swSize, e.fill, j, look);
      out += g.txt(kx + swSize + fs * 0.5, ky + j * keyRowH + swSize / 2 + fs * 0.36, e.text, { anchor: "start", size: fs * 0.95, bold: true });
    });
  }
  if (noteText) out += g.txt(W / 2, belowY + fs * 0.4, noteText, { size: fs * 0.95 });
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.45, { size: fs * 1.25, bold: true });
  if (yTitleW.mode !== "none") out += drawWords(g, yTitleW, plotX0, fs * 1.05, { size: fs, anchor: "start" });
  return out;
};

// ================= Stem-and-Leaf =================
const STEM_UNITS = [0.01, 0.1, 1, 10, 100];
const STEM_SPLITS = [1, 2, 5];
const exactN = (v: number): number => (Number.isFinite(v) ? Number(v.toPrecision(12)) : 0);
const decimalsOfUnit = (unit: number): number => Math.max(0, -Math.round(Math.log10(unit || 1)));
function stemRowOf(negative: boolean, stem: number, leaf: number, split: number): number {
  const t = stem * split + Math.floor(leaf / (10 / split));
  return negative ? -t - 1 : t;
}
function stemPlaceOf(row: number, split: number): { negative: boolean; stem: number; part: number } {
  const t = row < 0 ? -row - 1 : row;
  return { negative: row < 0, stem: Math.floor(t / split), part: t % split };
}
type Placed = { negative: boolean; stem: number; leaf: number; row: number; value: number; cut: boolean };
function stemPlace(vIn: number, unit: number, split: number): Placed {
  const v = cleanN(vIn);
  const negative = v < 0;
  const count = Math.trunc(exactN(Math.abs(v) / unit));
  const value = (negative ? -1 : 1) * exactN(count * unit);
  const stem = Math.floor(count / 10);
  const leaf = count % 10;
  return { negative, stem, leaf, row: stemRowOf(negative, stem, leaf, split), value, cut: Math.abs(value - v) > 1e-9 * Math.max(1, Math.abs(v)) };
}
function stemTextOf(negative: boolean, stem: number, unit: number): string {
  const places = decimalsOfUnit(unit * 10);
  const body = places ? (stem * unit * 10).toFixed(places) : String(stem);
  return `${negative ? "-" : ""}${body}`;
}
function valueTextOf(negative: boolean, stem: number, leaf: number, unit: number): string {
  const v = exactN((stem * 10 + leaf) * unit);
  return `${negative ? "-" : ""}${v.toFixed(decimalsOfUnit(unit))}`;
}
function decimalsTyped(texts: string[]): number {
  let most = 0;
  for (const p of texts.flatMap((t) => String(t).replace(/[−–]/g, "-").split(/[\s,;]+/).filter(Boolean))) {
    if (/e/i.test(p) || !Number.isFinite(Number(p))) continue;
    most = Math.max(most, p.split(".")[1]?.length ?? 0);
  }
  return most;
}
function rowsNeededStem(values: number[], unit: number, split: number): number {
  if (!values.length) return 0;
  const rows = values.map((v) => stemPlace(v, unit, split).row);
  return Math.max(...rows) - Math.min(...rows) + 1;
}
function autoUnitStem(texts: string[], values: number[], split: number): number {
  let unit = exactN(10 ** -Math.min(decimalsTyped(texts), 2));
  let guard = 0;
  while (rowsNeededStem(values, unit, split) > 40 && unit < 1e12 && guard++ < 20) unit = exactN(unit * 10);
  return unit;
}
function readStemTyped(text: string, unit: number): { negative: boolean; stem: number } | null {
  const t = String(text ?? "").trim().replace(/[−–]/g, "-");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const negative = t.startsWith("-");
  const stemPlace = unit * 10;
  const size = exactN(Math.abs(Number(t)) / (stemPlace < 1 ? stemPlace : 1));
  return Number.isInteger(size) ? { negative, stem: size } : null;
}
function stemRowsOf(negative: boolean, stem: number, split: number): { first: number; last: number } {
  const a = stemRowOf(negative, stem, 0, split);
  const b = stemRowOf(negative, stem, 9, split);
  return { first: Math.min(a, b), last: Math.max(a, b) };
}
const stemDefaults: Record<string, unknown> = {
  layout: "single", data: "", name: "", data2: "", name2: "", unit: "auto", split: 1, from: "", to: "",
  order: "sorted", headings: true, boxes: false, boxCount: "", keyMode: "text", keyWords: "equals",
  keyUnit: "", keyValue: "", title: "", titleMode: "none", labelSize: "medium",
};
const stemRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const back = oneOf(s.layout, ["single", "back"] as const, "single") === "back";
  const splitRaw = Number(s.split);
  const split = STEM_SPLITS.includes(splitRaw) ? splitRaw : 1;
  const unitSel = STEM_UNITS.some((u) => String(u) === String(s.unit)) ? String(s.unit) : "auto";
  const typedTexts = [strS(s.data, "", 4000), ...(back ? [strS(s.data2, "", 4000)] : [])];
  const parsed = typedTexts.map((t) => parseData(t));
  const allVals = parsed.flatMap((p) => p.values);
  const autoU = autoUnitStem(typedTexts, allVals, split);
  let unit = unitSel === "auto" ? autoU : Number(unitSel);
  if (rowsNeededStem(allVals, unit, split) > 40) unit = autoU;
  const sets = parsed.map((p, i) => ({
    name: strS(s[i ? "name2" : "name"], "", 400).trim(),
    placed: p.values.map((v) => stemPlace(v, unit, split)),
  }));
  const placedAll = sets.flatMap((t) => t.placed);
  const dataRows = placedAll.map((q) => q.row);
  const data = dataRows.length ? { lo: Math.min(...dataRows), hi: Math.max(...dataRows) } : null;
  const stemOfRow = (row: number): string => {
    const p = stemPlaceOf(row, split);
    return stemTextOf(p.negative, p.stem, unit);
  };
  const fromStem = strS(s.from, "").trim() ? readStemTyped(strS(s.from, ""), unit) : null;
  const toStem = strS(s.to, "").trim() ? readStemTyped(strS(s.to, ""), unit) : null;
  let lo: number | null = fromStem ? stemRowsOf(fromStem.negative, fromStem.stem, split).first : null;
  let hi: number | null = toStem ? stemRowsOf(toStem.negative, toStem.stem, split).last : null;
  if (data) {
    lo = Math.min(lo ?? data.lo, data.lo);
    hi = Math.max(hi ?? data.hi, data.hi);
  } else if (lo !== null || hi !== null) {
    lo ??= hi! - 5 * split + 1;
    hi ??= lo + 5 * split - 1;
  }
  if (lo !== null && hi !== null && lo > hi) hi = lo + split - 1;
  if (lo !== null && hi !== null && hi - lo + 1 > 40) {
    if (data) { lo = data.lo; hi = data.hi; } else hi = lo + 5 * split - 1;
  }
  type RowOut = { row: number; stem: string; leaves: Placed[][] };
  const rowsOut: RowOut[] = [];
  const sortedOrder = oneOf(s.order, ["sorted", "typed"] as const, "sorted") === "sorted";
  if (lo === null || hi === null) {
    for (let i = 0; i < 5; i++) rowsOut.push({ row: i, stem: "", leaves: sets.map(() => []) });
  } else {
    for (let row = lo; row <= hi; row++) {
      const leaves = sets.map((t) => {
        const on = t.placed.filter((q) => q.row === row);
        return sortedOrder ? [...on].sort((a, b) => a.value - b.value) : on;
      });
      rowsOut.push({ row, stem: stemOfRow(row), leaves });
    }
  }
  let minBoxes = 0;
  const bcRaw = strS(s.boxCount, "", 40).trim();
  if (bcRaw) {
    const nn = Number(bcRaw);
    if (Number.isInteger(nn) && nn >= 0 && nn <= 30) minBoxes = nn;
  }
  // key example
  const keyExample = ((): { stem: string; leaves: string[]; values: string[] } => {
    const make = (negative: boolean, stem: number, leaves: number[]) => ({
      stem: stemTextOf(negative, stem, unit),
      leaves: leaves.map(String),
      values: leaves.map((l) => valueTextOf(negative, stem, l, unit)),
    });
    const other = (leaf: number) => (leaf === 1 ? 2 : 1);
    const kv = strS(s.keyValue, "", 400);
    if (kv.trim()) {
      const { values, bad } = parseData(kv);
      if (!bad && values.length) {
        const a = stemPlace(values[0], unit, split);
        const b = values[1] !== undefined ? stemPlace(values[1], unit, split) : undefined;
        if (!back) return make(a.negative, a.stem, [a.leaf]);
        if (b && (b.negative !== a.negative || b.stem !== a.stem)) { /* fall through */ }
        else return make(a.negative, a.stem, [a.leaf, b ? b.leaf : other(a.leaf)]);
      }
    }
    const withAll = rowsOut.find((r) => r.stem && r.leaves.every((l) => l.length));
    const withAny = rowsOut.find((r) => r.stem && r.leaves.some((l) => l.length));
    const r = withAll ?? withAny;
    if (r) {
      const first = r.leaves.map((l) => l[0]);
      const q = first.find(Boolean);
      if (q && !back) return make(q.negative, q.stem, [q.leaf]);
      if (q && back) {
        const left = first[0]?.leaf ?? other(first[1]!.leaf);
        return make(q.negative, q.stem, [left, first[1]?.leaf ?? other(left)]);
      }
    }
    const p0 = rowsOut[0]?.stem ? stemPlaceOf(rowsOut[0].row, split) : { negative: false, stem: 3 };
    return make(p0.negative, p0.stem, back ? [4, 1] : [4]);
  })();
  const keyUnit = strS(s.keyUnit, "", 400).trim();
  const withUnit = (v: string): string => (keyUnit ? (/^(%|°)$/.test(keyUnit) ? `${v}${keyUnit}` : `${v} ${keyUnit}`) : v);
  const keyWordsStr = oneOf(s.keyWords, ["equals", "means"] as const, "equals") === "means" ? "means" : "=";
  const setNames = sets.map((t) => t.name);
  const keyLine = !back
    ? `${keyExample.stem} | ${keyExample.leaves[0]} ${keyWordsStr} ${withUnit(keyExample.values[0])}`
    : `${keyExample.leaves[0]} | ${keyExample.stem} | ${keyExample.leaves[1]} ${keyWordsStr} ${withUnit(keyExample.values[0])} for ${setNames[0] || "the left"} and ${withUnit(keyExample.values[1])} for ${setNames[1] || "the right"}`;
  const headingsOn = boolS(s.headings, true);
  const boxesOn = boolS(s.boxes, false);
  const titleW = wordsOf(s, stemDefaults, "title", 400);
  const keyMode = oneOf(s.keyMode, TITLE_MODES, "text");
  // sizing
  const fs0 = 20 * scale;
  const sides = back ? 2 : 1;
  const maxLeaves = Math.max(3, ...rowsOut.map((r) => Math.max(...r.leaves.map((l) => l.length), minBoxes)));
  const stemW0 = Math.max(fs0, ...rowsOut.map((r) => estW(r.stem, fs0)), headingsOn ? estW("Stem", fs0 * 0.85) : 0);
  const col0 = (boxesOn ? fs0 * 1.45 : fs0 * 0.95);
  const plotW0 = stemW0 + fs0 * 1.6 + sides * (maxLeaves * col0 + fs0);
  const rowH0 = boxesOn ? fs0 * 1.45 : fs0 * 1.5;
  const naturalH = (titleW.mode !== "none" ? fs0 * 2 : 0) + (headingsOn ? fs0 * 1.6 : 0) + rowsOut.length * rowH0 + (keyMode !== "none" ? fs0 * 1.8 : 0) + 24;
  const fitScale = Math.min(1, (W - 16) / Math.max(1, plotW0), (H - 16) / Math.max(1, naturalH));
  let fs = Math.max(6.5, fs0 * fitScale);
  const headFs = fs * 0.85;
  const titleFs = fs * 1.25;
  const keyFs = fs * 0.9;
  const titleH2 = titleW.mode !== "none" ? titleFs * 1.7 + 6 : 0;
  const headH2 = headingsOn ? headFs * 1.9 : 0;
  const keyH2 = keyMode !== "none" ? keyFs * 1.9 : 0;
  const availRowsH = Math.max(20, H - titleH2 - headH2 - keyH2 - 16);
  const rowH = Math.min(boxesOn ? fs * 1.45 : fs * 1.5, availRowsH / Math.max(1, rowsOut.length));
  const leafFs = Math.min(fs, Math.max(6, rowH * 0.72));
  const colW = boxesOn ? Math.min(fs * 1.45, rowH * 0.95) : leafFs * 0.95;
  const boxSize = Math.min(fs * 1.45, rowH * 0.92);
  const gapL = leafFs * 0.55;
  const stemGap = leafFs * 0.5;
  const stemW = Math.max(leafFs, ...rowsOut.map((r) => estW(r.stem, leafFs)), headingsOn ? estW("Stem", headFs) : 0);
  const namesHead = back ? [setNames[0] || "Leaf", setNames[1] || "Leaf"] : ["Leaf"];
  const availLeafW = Math.max(30, W - 16 - stemW - stemGap * 2 - gapL * 2);
  const maxColsFit = Math.max(1, Math.floor(availLeafW / sides / Math.max(4, colW)));
  const dispCols = [0, 1].slice(0, sides).map((k) => {
    const need = Math.max(maxLeaves === 3 && !rowsOut.some((r) => r.leaves[k]?.length) ? 8 : 3, ...rowsOut.map((r) => r.leaves[k]?.length ?? 0), minBoxes);
    return Math.min(need, maxColsFit);
  });
  const sideW = dispCols.map((c, k) => Math.max(c * colW, headingsOn ? estW(namesHead[k], headFs) - gapL : 0));
  const totalW = (back ? sideW[0] + gapL + stemGap : 0) + stemW + stemGap + gapL + sideW[back ? 1 : 0];
  const ox = Math.max(6, (W - totalW) / 2);
  const leftEnd = back ? sideW[0] : 0;
  const leftLine = back ? ox + leftEnd + gapL : null;
  const stemX0 = back ? ox + leftEnd + gapL + stemGap : ox;
  const stemMid = stemX0 + stemW / 2;
  const stemRight = stemX0 + stemW;
  const lineX = stemRight + stemGap;
  const leafStart = lineX + gapL;
  const rowsTop = titleH2 + headH2 + 10;
  const rowsBottom = rowsTop + rowsOut.length * rowH;
  const headY = titleH2 + headFs + 4;
  const ruleY = headingsOn ? headY + headFs * 0.55 : null;
  const baseline = (i: number) => rowsTop + (i + 0.5) * rowH + leafFs * 0.36;
  const leafX = (k: number, j: number) => (back && k === 0 ? ox + leftEnd - (j + 0.5) * colW : leafStart + (j + 0.5) * colW);
  let out = "";
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, titleFs + 6, { size: titleFs, bold: true });
  if (boxesOn) {
    rowsOut.forEach((r, i) => {
      r.leaves.forEach((l, k) => {
        const nn = Math.min(Math.max(l.length, minBoxes), dispCols[k] ?? 0);
        for (let j = 0; j < nn; j++) out += g.rect(leafX(k, j) - boxSize / 2, rowsTop + i * rowH + (rowH - boxSize) / 2, boxSize, boxSize, { fill: "none", stroke: pal.ink, width: 1.3 });
      });
    });
  }
  const lineTop = ruleY ?? rowsTop - leafFs * 0.1;
  out += g.ln(lineX, lineTop, lineX, rowsBottom + leafFs * 0.15, { width: 1.8 });
  if (leftLine !== null) out += g.ln(leftLine, lineTop, leftLine, rowsBottom + leafFs * 0.15, { width: 1.8 });
  if (ruleY !== null) out += g.ln(ox - leafFs * 0.2, ruleY, ox + totalW + leafFs * 0.2, ruleY, { width: 1.8 });
  if (headingsOn) {
    if (back) {
      out += g.txt(ox + leftEnd - colW * 0.1, headY, namesHead[0], { anchor: "end", size: headFs, bold: true });
      out += g.txt(stemMid, headY, "Stem", { size: headFs, bold: true });
    } else out += g.txt(stemRight, headY, "Stem", { anchor: "end", size: headFs, bold: true });
    out += g.txt(leafStart + colW * 0.1, headY, namesHead[back ? 1 : 0], { anchor: "start", size: headFs, bold: true });
  }
  rowsOut.forEach((r, i) => {
    if (r.stem) out += g.txt(back ? stemMid : stemRight, baseline(i), r.stem, { anchor: back ? "middle" : "end", size: leafFs, bold: true });
    r.leaves.forEach((l, k) => {
      const lim = dispCols[k] ?? 0;
      l.slice(0, lim).forEach((q, j) => { out += g.txt(leafX(k, j), baseline(i), String(q.leaf), { size: leafFs }); });
    });
  });
  if (keyMode !== "none") {
    const ky = rowsBottom + keyFs * 1.55;
    if (keyMode === "text") {
      const full = `Key: ${keyLine}`;
      out += g.txt(W / 2, ky, full, { size: keyFs });
    } else {
      const kw = estW("Key: ", keyFs);
      const x0 = clamp(W / 2 - (kw + fs * 6) / 2, 6, Math.max(6, W - kw - fs * 6 - 6));
      out += g.txt(x0, ky, "Key:", { anchor: "start", size: keyFs, bold: true });
      out += g.ln(x0 + kw, ky - 2, x0 + kw + fs * 6, ky - 2, { width: 1.5 });
    }
  }
  return out;
};

// ================= Cumulative Frequency =================
const cumDefaults: Record<string, unknown> = {
  mode: "frequency", rows: [], totals: [], lowest: "", data: "", binStart: "", binWidth: "", edges: "left",
  start: true, mark: "cross", join: "smooth", scale: "count", look: "color",
  median: "off", lower: "off", upper: "off", readings: [],
  xFrom: "", xTo: "", xStep: "", xEvery: 1, yFrom: "", yTo: "", yStep: "", yEvery: 1,
  gridlines: "light", minor: 0, title: "", titleMode: "none", xTitle: "", xTitleMode: "none",
  yTitle: "Cumulative frequency", yTitleMode: "text", labelSize: "medium",
};
const QUARTILE_SHARE: Record<string, number> = { median: 0.5, lower: 0.25, upper: 0.75 };
function acrossJoin(join: Pt[], y: number): number | null {
  for (let k = 0; k < join.length - 1; k++) {
    const a = join[k], b = join[k + 1];
    if (y < Math.min(a.y, b.y) - 1e-9 || y > Math.max(a.y, b.y) + 1e-9) continue;
    if (Math.abs(b.y - a.y) < 1e-12) return a.x;
    return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
  }
  return null;
}
function upJoin(join: Pt[], x: number): number | null {
  for (let k = 0; k < join.length - 1; k++) {
    const a = join[k], b = join[k + 1];
    if (x < a.x - 1e-9 || x > b.x + 1e-9) continue;
    if (Math.abs(b.x - a.x) < 1e-12) return a.y;
    return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
  }
  return null;
}
const cumRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(12 * scale, 8, 18);
  const mode = oneOf(s.mode, ["frequency", "cumulative", "data"] as const, "frequency");
  const edges = oneOf(s.edges, ["left", "right"] as const, "left");
  type Tot = { x: number; cf: number };
  let totals: Tot[] = [];
  let lowest: number | null = null;
  const fromTableCum = (rowsIn: TableRow[], running: boolean): void => {
    const table = readTable(rowsIn);
    const filled = filledRows(rowsIn);
    let pastedLo: number | null = null;
    let cf = 0;
    table.rows.forEach((r, i) => {
      const typed = filled[i]?.name.trim() ?? "";
      const v = r.values[0];
      if (!typed || v === null || v < 0) return;
      const bound = parseUpTo(typed);
      if ("problem" in bound) return;
      const before = totals[totals.length - 1];
      if (before && bound.hi <= before.x) return;
      if (running && before && v < before.cf) return;
      if (!totals.length && bound.lo !== null && bound.lo < bound.hi) pastedLo = bound.lo;
      cf = running ? v : cf + v;
      if (!Number.isFinite(cf)) cf = MAXV;
      totals.push({ x: bound.hi, cf: cleanN(cf) });
    });
    const guess = pastedLo ?? (totals.length > 1 ? cleanN(2 * totals[0].x - totals[1].x) : null);
    const lowRaw = strS(s.lowest, "", 400);
    if (!lowRaw.trim()) { lowest = guess; return; }
    const lv = readValue(lowRaw).value;
    if (lv === null || (totals.length && lv >= totals[0].x)) lowest = guess;
    else lowest = lv;
  };
  if (mode === "frequency") fromTableCum(cleanRows(s.rows, 1), false);
  else if (mode === "cumulative") fromTableCum(cleanRows(s.totals, 1), true);
  else {
    const { values } = parseData(strS(s.data, "", 4000));
    const fit = values.length ? niceRange(Math.min(...values), Math.max(...values)) : { from: 0, step: 10, to: 0 };
    const autoStart = fit.from, autoWidth = fit.step;
    const stRaw = strS(s.binStart, "", 400), wRaw = strS(s.binWidth, "", 400);
    const stP = stRaw.trim() ? parseNumberTyped(stRaw) : autoStart;
    const wP = wRaw.trim() ? parseNumberTyped(wRaw) : autoWidth;
    const ok = stP !== null && wP !== null && wP > 0;
    const { bins, counts } = values.length ? binData(values, ok ? stP! : autoStart, ok ? wP! : autoWidth, edges) : { bins: [] as Bin[], counts: [] as number[] };
    if (bins.length <= 50) {
      let cf = 0;
      totals = bins.map((b, i) => ({ x: b.hi, cf: (cf += counts[i]) }));
      lowest = bins[0]?.lo ?? null;
    }
  }
  const n = totals.length ? totals[totals.length - 1].cf : 0;
  const percent = oneOf(s.scale, ["count", "percent"] as const, "count") === "percent";
  const startOn = boolS(s.start, true);
  const startsAt = startOn && lowest !== null && totals.length && lowest < totals[0].x ? lowest : null;
  const points: Tot[] = [...(startsAt !== null ? [{ x: startsAt, cf: 0 }] : []), ...totals];
  const yOf = (cf: number): number => (percent ? (n > 0 ? (cf / n) * 100 : 0) : cf);
  const xs = points.map((p) => p.x);
  const xReach = xs.length ? { lo: Math.min(...xs), hi: Math.max(...xs) } : null;
  const xAuto = xReach && xReach.hi > xReach.lo ? niceRange(xReach.lo, xReach.hi) : xReach ? niceRange(xReach.lo - 5, xReach.hi + 5) : { from: 0, to: 10, step: 1 };
  const yAuto = percent ? { from: 0, to: 100, step: 10 } : n > 0 ? niceRange(0, n) : { from: 0, to: 10, step: 1 };
  const xr = resolveRange(strS(s.xFrom, ""), strS(s.xTo, ""), strS(s.xStep, ""), xAuto, 50);
  const yr = resolveRange(strS(s.yFrom, ""), strS(s.yTo, ""), strS(s.yStep, ""), yAuto, 50);
  const plotted = points.map((p) => ({ x: p.x, y: yOf(p.cf) }));
  const joinKind = oneOf(s.join, ["smooth", "straight", "none"] as const, "smooth");
  const join: Pt[] | null = joinKind === "none" || plotted.length < 2 ? null : joinKind === "smooth" ? smoothThrough(plotted, 32) : plotted;
  const toTenth = (v: number, step: number) => cleanN(Math.round(v / (step / 10)) * (step / 10));
  type ReadingOut = { show: string; at: Pt; axis: "x" | "y"; value: number; text: string };
  const readingsClean: Array<{ kind: string; at: string; show: string }> = (Array.isArray(s.readings) ? s.readings.slice(0, 512).slice(0, 4) : []).map((r0) => {
    const r = r0 && typeof r0 === "object" ? (r0 as Record<string, unknown>) : {};
    return {
      kind: oneOf(r.kind, ["percentile", "across", "up"] as const, "percentile"),
      at: strS(r.at, "", 400).replace(/\|/g, ""),
      show: oneOf(r.show, ["lines", "value", "blank"] as const, "value"),
    };
  });
  const drawn: ReadingOut[] = [];
  const acrossFrom = (show: string, y: number): ReadingOut | null => {
    if (!join) return null;
    const x = acrossJoin(join, y);
    if (x === null) return null;
    const value = toTenth(x, xr.step);
    return { show, at: { x, y }, axis: "x", value, text: fmt(value) };
  };
  for (const q of ["median", "lower", "upper"] as const) {
    const showQ = oneOf(s[q], ["off", "lines", "value", "blank"] as const, "off");
    if (showQ === "off" || n <= 0) continue;
    const outR = acrossFrom(showQ, yOf(n * QUARTILE_SHARE[q]));
    if (outR) drawn.push(outR);
  }
  for (const r of readingsClean) {
    const typed = r.at.trim();
    if (!typed || !join || n <= 0) continue;
    const vRaw = Number(typed.replace(/[−–]/g, "-").replace(/\s*%$/, ""));
    if (!Number.isFinite(vRaw)) continue;
    const v = cleanN(vRaw);
    if (r.kind === "percentile" && (v < 0 || v > 100)) continue;
    if (r.kind === "up") {
      const y = upJoin(join, v);
      if (y === null) continue;
      const value = toTenth(y, yr.step);
      drawn.push({ show: r.show, at: { x: v, y }, axis: "y", value, text: fmt(value) });
    } else {
      const y = r.kind === "percentile" ? yOf((n * v) / 100) : v;
      const outR = acrossFrom(r.show, y);
      if (outR) drawn.push(outR);
    }
  }
  const titleW = wordsOf(s, cumDefaults, "title", 400);
  const xTitleW = wordsOf(s, cumDefaults, "xTitle", 400);
  const yTitleW = wordsOf(s, cumDefaults, "yTitle", 400);
  const look = oneOf(s.look, ["color", "bw"] as const, "color");
  const curvePaint = look === "color" ? seriesPaint(pal, 0) : pal.ink;
  const readPaint = look === "color" ? seriesPaint(pal, 1) : pal.ink;
  const BLANK_W = fs * 2.6;
  const widthOfR = (r: ReadingOut) => (r.show === "blank" ? BLANK_W : estW(r.text, fs));
  const marked = drawn.filter((r) => r.show !== "lines");
  const onX = marked.filter((r) => r.axis === "x");
  const onY = marked.filter((r) => r.axis === "y");
  const yTickList = tickTexts(yr, numChoice(EVERY_GRID, s.yEvery, 1), yr.numbering);
  const yTickW = yTickList.length ? Math.max(...yTickList.map((t) => estW(t.text, fs))) : 0;
  // provisional chart for x positions
  const prov = drawAxes(g, pal, xr, yr, { xEvery: numChoice(EVERY_GRID, s.xEvery, 1), yEvery: numChoice(EVERY_GRID, s.yEvery, 1), numX: xr.numbering, numY: yr.numbering, gridStyle: "none", fs, top: 14, bottom: 40, left: 48 });
  const rowsAssign = (items: Array<{ r: ReadingOut; x: number; half: number }>): Array<{ r: ReadingOut; x: number; row: number }> => {
    const sorted = [...items].sort((a, b) => a.x - b.x);
    const rights: number[] = [];
    return sorted.map((it) => {
      let row = 0;
      while (row < rights.length && rights[row] > it.x - it.half) row++;
      rights[row] = it.x + it.half;
      return { r: it.r, x: it.x, row };
    });
  };
  const onXProv = rowsAssign(onX.filter((r) => r.at.x >= xr.from && r.at.x <= xr.to).map((r) => ({ r, x: prov.px(r.at.x), half: widthOfR(r) / 2 })));
  const rowsX = onXProv.length ? Math.max(...onXProv.map((m) => m.row)) + 1 : 0;
  const leftNeed = Math.max(48, yTickW + 14 + (onY.length ? Math.max(...onY.map((r) => widthOfR(r))) + 8 : 0));
  const rowH = fs * 1.3;
  const bottomM = 30 + (rowsX ? rowsX * rowH + fs : 0) + (xTitleW.mode !== "none" ? fs * 1.6 : 0) + 6;
  const chart = drawAxes(g, pal, xr, yr, {
    xEvery: numChoice(EVERY_GRID, s.xEvery, 1), yEvery: numChoice(EVERY_GRID, s.yEvery, 1),
    numX: xr.numbering, numY: yr.numbering, gridStyle: oneOf(s.gridlines, GRIDLINE_KEYS, "light"),
    minor: numChoice(MINOR_VALS, s.minor, 0), fs, top: titleW.mode !== "none" ? 30 : 16, bottom: bottomM, left: leftNeed,
  });
  let out = chart.base;
  const { plot } = chart;
  const insidePt = (p: Pt) => p.x >= xr.from - 1e-9 && p.x <= xr.to + 1e-9 && p.y >= yr.from - 1e-9 && p.y <= yr.to + 1e-9;
  for (const r of drawn) {
    if (!insidePt(r.at)) continue;
    const qx = chart.px(r.at.x), qy = chart.py(r.at.y);
    out += g.ln(chart.axisX, qy, qx, qy, { paint: readPaint, width: 1.5, dash: "6 4" });
    out += g.ln(qx, qy, qx, chart.axisY, { paint: readPaint, width: 1.5, dash: "6 4" });
  }
  if (join) {
    for (const run of clipRuns(join, { x0: xr.from, x1: xr.to, y0: yr.from, y1: yr.to }))
      out += g.poly(run.map((p) => [chart.px(p.x), chart.py(p.y)] as [number, number]), { paint: curvePaint, width: 2.4 });
  }
  const markKind = oneOf(s.mark, ["cross", "dot"] as const, "cross");
  for (const p of plotted) {
    if (!insidePt(p)) continue;
    const qx = chart.px(p.x), qy = chart.py(p.y);
    if (markKind === "cross") {
      out += g.ln(qx - 5, qy - 5, qx + 5, qy + 5, { width: 2 });
      out += g.ln(qx - 5, qy + 5, qx + 5, qy - 5, { width: 2 });
    } else out += g.circ(qx, qy, 4.2, { fill: pal.ink });
  }
  const onXFinal = rowsAssign(onX.filter((r) => insidePt(r.at)).map((r) => ({ r, x: chart.px(r.at.x), half: widthOfR(r) / 2 })));
  const xNumH = numChoice(EVERY_GRID, s.xEvery, 1) ? fs + 8 : 0;
  for (const m of onXFinal) {
    const y = chart.axisY + xNumH + fs + 2 + m.row * rowH;
    if (m.r.show === "blank") out += g.ln(m.x - BLANK_W / 2, y - 2, m.x + BLANK_W / 2, y - 2, { width: 1.5 });
    else out += g.txt(m.x, y, m.r.text, { size: fs, paint: readPaint, bold: true });
  }
  const yRight = Math.max(30, chart.axisX - 6 - yTickW - 8);
  const onYsorted = onY.filter((r) => insidePt(r.at)).map((r) => ({ r, y: chart.py(r.at.y) })).sort((a, b) => a.y - b.y);
  let lastY = -1e9;
  for (const m of onYsorted) {
    let yy = m.y + fs * 0.35;
    if (yy < lastY + fs * 1.15) yy = lastY + fs * 1.15;
    lastY = yy - fs * 0.35;
    if (m.r.show === "blank") out += g.ln(yRight - BLANK_W, yy - 2, yRight, yy - 2, { width: 1.5 });
    else out += g.txt(yRight, yy, m.r.text, { anchor: "end", size: fs, paint: readPaint, bold: true });
  }
  if (xTitleW.mode !== "none") out += drawWords(g, xTitleW, (plot.x0 + plot.x1) / 2, chart.axisY + xNumH + fs + 2 + rowsX * rowH + fs * 0.6, { size: fs });
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.5, { size: fs * 1.3, bold: true });
  if (yTitleW.mode !== "none") out += drawWords(g, yTitleW, plot.x0, fs * 1.1, { size: fs, anchor: "start" });
  return out;
};

// ================= Two-Way Table =================
const twoDefaults: Record<string, unknown> = {
  columns: [""], rows: [], rowTotals: [], columnTotals: [""], grand: "",
  totalColumn: true, totalRow: true, show: "counts", relativeTo: "total", form: "decimal", places: 2,
  title: "", titleMode: "none", columnTitle: "", rowTitle: "", corner: "empty", headers: "gray",
  totalsBold: false, rules: "all", labelSize: "medium",
};
const gcdTwo = (a: number, b: number): number => (b ? gcdTwo(b, a % b) : Math.abs(a));
function fixedDec(nIn: number, p: number): string {
  const n = Number.isFinite(nIn) ? nIn : 0;
  const k = 10 ** p;
  const r = Math.round(Number((Math.abs(n) * k).toPrecision(12))) / k;
  if (!Number.isFinite(r)) return "0";
  return `${n < 0 && r !== 0 ? "-" : ""}${r.toFixed(p)}`;
}
const twoRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const columns = cleanColumns(s.columns);
  const tc = boolS(s.totalColumn, true);
  const tr = boolS(s.totalRow, true);
  const rowsClean0 = cleanRows(s.rows, columns.length).map((r) => ({ ...r, cells: r.cells.map((c) => ({ ...c, error: "" })) }));
  const rowTotalsRaw: unknown[] = Array.isArray(s.rowTotals) ? s.rowTotals.slice(0, 512) : [];
  const colTotalsRaw: unknown[] = Array.isArray(s.columnTotals) ? s.columnTotals.slice(0, 512) : [];
  const rowTotals = Array.from({ length: rowsClean0.length }, (_, k) => (tc ? String(rowTotalsRaw[k] ?? "").replace(/\|/g, "").slice(0, 400) : ""));
  const columnTotals = Array.from({ length: columns.length }, (_, k) => (tr ? String(colTotalsRaw[k] ?? "").replace(/\|/g, "").slice(0, 400) : ""));
  const grand = tc && tr ? String(s.grand ?? "").replace(/\|/g, "").slice(0, 400) : "";
  const filledIdx = rowsClean0.map((r, index) => ({ index, name: r.name, cells: r.cells.map((c) => c.value), total: tc ? (rowTotals[index] ?? "") : "" }))
    .filter((r) => r.name.trim() || r.total.trim() || r.cells.some((c) => c.trim()));
  const empty = !filledIdx.length;
  const R = empty ? 2 : filledIdx.length;
  const C = empty ? Math.max(2, columns.length) : columns.length;
  const relative = oneOf(s.show, ["counts", "relative"] as const, "counts") === "relative";
  const relativeTo = oneOf(s.relativeTo, ["total", "row", "column"] as const, "total");
  const form = oneOf(s.form, ["decimal", "percent", "fraction"] as const, "decimal");
  const places = numChoice([0, 1, 2, 3, 4], s.places, 2);
  const rowNames = Array.from({ length: R }, (_, i) => filledIdx[i]?.name.trim() ?? "");
  const columnNames = Array.from({ length: C }, (_, j) => columns[j]?.trim() ?? "");
  const hasCell = (i: number, j: number) => (i < R || tr) && (j < C || tc);
  const typedAt = (i: number, j: number): string =>
    ((i < R ? (j < C ? filledIdx[i]?.cells[j] : filledIdx[i]?.total) : j < C ? columnTotals[j] : grand) ?? "").trim();
  type CellR = { i: number; j: number; typed: string; kind: string; count: number | null };
  const cells: Array<Array<CellR | null>> = Array.from({ length: R + 1 }, (_, i) =>
    Array.from({ length: C + 1 }, (_, j) => {
      if (!hasCell(i, j)) return null;
      const typed = typedAt(i, j);
      const v = readValue(typed);
      return { i, j, typed, kind: !typed ? "blank" : v.value !== null ? "number" : "letter", count: v.value };
    }));
  type LineT = { parts: Array<{ i: number; j: number }>; target: { i: number; j: number } | number };
  const acrossL = (i: number, to: number) => Array.from({ length: to }, (_, j) => ({ i, j }));
  const downL = (j: number, to: number) => Array.from({ length: to }, (_, i) => ({ i, j }));
  const countLines: LineT[] = [
    ...(tc ? rowNames.map((_, i) => ({ parts: acrossL(i, C), target: { i, j: C } })) : []),
    ...(tr ? columnNames.map((_, j) => ({ parts: downL(j, R), target: { i: R, j } })) : []),
    ...(tc && tr ? [{ parts: acrossL(R, C), target: { i: R, j: C } }, { parts: downL(C, R), target: { i: R, j: C } }] : []),
  ];
  function solveLines(known: (number | null)[][], lines: LineT[]): (number | null)[][] {
    const values = known.map((r) => [...r]);
    const at = (p: { i: number; j: number }) => values[p.i]?.[p.j] ?? null;
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 40) {
      changed = false;
      for (const { parts, target } of lines) {
        const placesArr = typeof target === "number" ? parts : [...parts, target];
        const missing = placesArr.filter((p) => at(p) === null);
        if (missing.length !== 1) continue;
        const sum = parts.reduce((t, p) => t + (at(p) ?? 0), 0);
        const totalV = typeof target === "number" ? target : at(target);
        const mm = missing[0];
        const val = typeof target !== "number" && mm === target ? sum : (totalV ?? 0) - sum;
        values[mm.i][mm.j] = Number.isFinite(val) ? cleanN(val) : null;
        changed = true;
      }
    }
    return values;
  }
  const countsSolved = solveLines(cells.map((r) => r.map((c) => c?.count ?? null)), countLines);
  const countAt = (i: number, j: number): number | null => (hasCell(i, j) ? (countsSolved[i]?.[j] ?? null) : null);
  const sumOf = (placesArr: Array<{ i: number; j: number }>): number | null => {
    const vs = placesArr.map((p) => countAt(p.i, p.j));
    return vs.every((x) => x !== null) ? cleanN(vs.reduce<number>((a, x) => a + (x as number), 0)) : null;
  };
  const rowSums = rowNames.map((_, i) => countAt(i, C) ?? sumOf(acrossL(i, C)));
  const columnSums = columnNames.map((_, j) => countAt(R, j) ?? sumOf(downL(j, R)));
  const grandSum = countAt(R, C)
    ?? (rowSums.every((v) => v !== null) ? cleanN(rowSums.reduce<number>((a, v) => a + (v as number), 0)) : null)
    ?? (columnSums.every((v) => v !== null) ? cleanN(columnSums.reduce<number>((a, v) => a + (v as number), 0)) : null);
  const always1 = (i: number, j: number) => relative && ((i === R && j === C) || (relativeTo === "row" && j === C) || (relativeTo === "column" && i === R));
  const denominator = (i: number, j: number): number | null => {
    if (relativeTo === "row" && j < C && i < R) return rowSums[i];
    if (relativeTo === "column" && i < R && j < C) return columnSums[j];
    return grandSum;
  };
  const valueAt = (i: number, j: number): number | null => {
    if (!relative) return countAt(i, j);
    if (always1(i, j)) return 1;
    const c = countAt(i, j);
    const d = denominator(i, j);
    return c === null || !d ? null : cleanN(c / d);
  };
  function writeVal(v: number, i: number, j: number): { text: string } | { num: string; den: string } {
    if (!relative) return { text: fmt(v) };
    if (form === "percent") return { text: `${fixedDec(v * 100, places)}%` };
    if (form === "fraction") {
      if (always1(i, j)) return { text: "1" };
      const d = denominator(i, j);
      if (d !== null && Number.isInteger(d)) {
        const pNum = Math.round(Number((v * d).toPrecision(12)));
        if (Number.isFinite(pNum) && d !== 0) {
          const gg = gcdTwo(pNum, d) || 1;
          const nn = pNum / gg, dd2 = d / gg;
          if (dd2 === 1) return { text: fmt(nn) };
          if (dd2 > 0) return { num: fmt(nn), den: fmt(dd2) };
        }
      }
    }
    return { text: fixedDec(v, places) };
  }
  type Written = { text: string } | { num: string; den: string };
  const written: Array<Array<Written | null>> = cells.map((row) =>
    row.map((c) => {
      if (!c || c.kind === "blank") return null;
      if (c.kind === "letter" || !relative) return { text: c.typed.replace(/^-/, "-") };
      const v = valueAt(c.i, c.j);
      return v === null ? null : writeVal(v, c.i, c.j);
    }));
  // layout
  const fs0 = 15 * scale;
  const pad = 10;
  const titleW = wordsOf(s, twoDefaults, "title", 400);
  const columnTitle = strS(s.columnTitle, "", 400).trim();
  const rowTitle = strS(s.rowTitle, "", 400).trim();
  const cornerKind = oneOf(s.corner, ["empty", "diagonal"] as const, "empty");
  const diagonal = cornerKind === "diagonal" && !!(columnTitle || rowTitle);
  const topTitle = !diagonal && !!columnTitle;
  const sideTitle = !diagonal && !!rowTitle;
  const headersGray = oneOf(s.headers, ["gray", "plain"] as const, "gray") === "gray";
  const rulesAll = oneOf(s.rules, ["all", "some"] as const, "all") === "all";
  const totalsBold = boolS(s.totalsBold, false);
  const colsTot = C + (tc ? 1 : 0);
  const rowsDataTot = R + (tr ? 1 : 0);
  let namesW = clamp(Math.max(fs0 * 3, ...rowNames.map((t) => estW(t, fs0)), tr ? estW("Total", fs0) : 0) + fs0 * 1.2, fs0 * 2.5, W * 0.42);
  const sideW = sideTitle ? fs0 * 2.1 : 0;
  const titleH = titleW.mode !== "none" ? fs0 * 2.1 : 0;
  const topTitleH = topTitle ? fs0 * 2.0 : 0;
  let colW = Math.max(30, (W - pad * 2 - sideW - namesW) / Math.max(1, colsTot));
  let headH = fs0 * 2.2;
  let rowH = Math.max(22, (H - pad * 2 - titleH - topTitleH - headH) / Math.max(1, rowsDataTot));
  let fs = clamp(Math.min(fs0, colW * 0.36, rowH * 0.42, headH / 2.2), 7, 18);
  namesW = clamp(Math.max(fs * 3, ...rowNames.map((t) => estW(t, fs)), tr ? estW("Total", fs) : 0) + fs * 1.2, fs * 2.5, W * 0.42);
  colW = Math.max(24, (W - pad * 2 - sideW - namesW) / Math.max(1, colsTot));
  headH = clamp(fs * 2.1, fs * 1.7, Math.max(fs * 1.7, H * 0.24));
  rowH = Math.max(6, (H - pad * 2 - titleH - topTitleH - headH) / Math.max(1, rowsDataTot));
  const x0 = pad;
  const xNames = x0 + sideW;
  const xData = xNames + namesW;
  const colX = (j: number) => xData + j * colW;
  const x1 = Math.min(W - pad, colX(colsTot));
  const yHead = pad + titleH + topTitleH;
  const yData = yHead + headH;
  const rowY = (i: number) => yData + i * rowH;
  const y1 = Math.min(H - pad, rowY(rowsDataTot));
  const padX = fs * 0.6;
  const shadeFill = headersGray ? pal.muted : "none";
  const shadeOp = headersGray ? (pal.mode === "print" ? 0.16 : 0.2) : 1;
  let out = "";
  const cellRect = (x: number, y: number, wdt: number, hgt: number, shade: boolean) => {
    if (rulesAll) return g.rect(x, y, wdt, hgt, { fill: shade ? shadeFill : "none", fillOpacity: shade ? shadeOp : 1, stroke: pal.ink, width: 1 });
    return shade ? g.rect(x, y, wdt, hgt, { fill: shadeFill, fillOpacity: shadeOp, stroke: "none" }) : "";
  };
  const blankCorner = topTitle || sideTitle;
  if (!blankCorner) out += cellRect(xNames, yHead, namesW, headH, true);
  if (diagonal) {
    out += cellRect(xNames, yHead, namesW, headH, true);
    out += g.ln(xNames, yHead, xNames + namesW, yHead + headH, { width: 1.5 });
    if (columnTitle) out += g.txt(xNames + namesW - padX, yHead + fs * 0.85, columnTitle, { anchor: "end", size: fs, bold: true });
    if (rowTitle) out += g.txt(xNames + padX, yHead + headH - fs * 0.3, rowTitle, { anchor: "start", size: fs, bold: true });
  }
  if (topTitle) {
    out += cellRect(xData, pad + titleH, C * colW, topTitleH, true);
    out += g.txt(xData + (C * colW) / 2, pad + titleH + topTitleH / 2 + fs * 0.35, columnTitle, { size: fs, bold: true });
  }
  if (sideTitle) {
    const hh = rowY(R) - yData;
    out += cellRect(x0, yData, sideW, hh, true);
    out += g.txt(x0 + sideW / 2 + fs * 0.35, yData + hh / 2, rowTitle, { size: fs, bold: true, rotate: -90 });
  }
  const headingsWrap = columnNames.map((t) => wrapWords(t, Math.max(14, colW - fs * 0.9), fs) ?? [t]);
  headingsWrap.forEach((lines, j) => {
    out += cellRect(colX(j), yHead, colW, headH, true);
    const useLines = lines.slice(0, 3);
    const firstY = yHead + (headH - useLines.length * fs * 1.2) / 2 + fs * 0.95;
    useLines.forEach((line, k) => { out += g.txt(colX(j) + colW / 2, firstY + k * fs * 1.2, line, { size: fs, bold: true }); });
  });
  if (tc) {
    const hy = topTitle ? pad + titleH : yHead;
    const hh = yData - hy;
    out += cellRect(colX(C), hy, colW, hh, true);
    out += g.txt(colX(C) + colW / 2, hy + hh / 2 + fs * 0.35, "Total", { size: fs, bold: true });
  }
  rowNames.forEach((name, i) => {
    out += cellRect(xNames, rowY(i), namesW, rowH, true);
    if (name) out += g.txt(xNames + padX, rowY(i) + rowH / 2 + fs * 0.35, name, { anchor: "start", size: fs, bold: true });
  });
  if (tr) {
    out += cellRect(x0, rowY(R), xData - x0, rowH, true);
    out += g.txt(x0 + padX, rowY(R) + rowH / 2 + fs * 0.35, "Total", { anchor: "start", size: fs, bold: true });
  }
  // values
  const flatWritten = written.flat().filter(Boolean) as Written[];
  const valuesW = Math.max(0, ...flatWritten.map((w) => ("text" in w ? estW(w.text, fs) : Math.max(estW(w.num, fs), estW(w.den, fs)))));
  const maxChars = Math.max(2, Math.floor(Math.max(14, colW - 6) / (fs * 0.56)));
  for (const row of cells) for (const c of row) {
    if (!c) continue;
    const bx = colX(c.j), by = rowY(c.i);
    out += cellRect(bx, by, colW, rowH, false);
    const w = written[c.i]?.[c.j];
    if (!w) continue;
    const bold = totalsBold && (c.i === R || c.j === C);
    const centered = flatWritten.some((x) => "num" in x);
    const my = by + rowH / 2;
    if ("num" in w) {
      const fw = Math.max(estW(w.num, fs), estW(w.den, fs)) + fs * 0.3;
      const cx = clamp(bx + colW / 2, fw / 2 + 2, Math.max(fw / 2 + 2, W - fw / 2 - 2));
      out += g.txt(cx, my - fs * 0.28, w.num, { size: fs, bold });
      out += g.ln(cx - fw / 2, my + 2, cx + fw / 2, my + 2, { width: 1.3 });
      out += g.txt(cx, my + fs * 1.05, w.den, { size: fs, bold });
    } else {
      const text = w.text.slice(0, maxChars);
      const right = centered ? bx + colW / 2 + estW(text, fs) / 2 : Math.min(bx + colW - padX, bx + colW / 2 + valuesW / 2 + padX);
      out += g.txt(Math.min(right, bx + colW - 3), my + fs * 0.35, text, { anchor: "end", size: fs, bold });
    }
  }
  if (rulesAll) {
    const pts: Array<[number, number]> = blankCorner
      ? [[xData, pad + titleH], [x1, pad + titleH], [x1, y1], [x0, y1], [x0, yData], [xData, yData]]
      : [[xNames, yHead], [x1, yHead], [x1, y1], [xNames, y1]];
    out += g.gon(pts, { fill: "none", stroke: pal.ink, width: 2 });
  } else {
    const inset = fs * 0.3;
    out += g.ln(x0, yData, x1, yData, { width: 1.5 });
    out += g.ln(xData, blankCorner ? pad + titleH : yHead, xData, y1, { width: 1.5 });
    if (tr) out += g.ln(x0, rowY(R), x1, rowY(R), { width: 1.5 });
    if (tc) out += g.ln(colX(C), blankCorner ? pad + titleH : yHead, colX(C), y1, { width: 1.5 });
    if (topTitle) out += g.ln(xData + inset, yHead, colX(C) - inset, yHead, { width: 1.5 });
    if (sideTitle) out += g.ln(xNames, yData + inset, xNames, rowY(R) - inset, { width: 1.5 });
  }
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, pad + fs * 1.35, { size: fs * 1.15, bold: true });
  return out;
};

// ================= Histogram =================
const histDefaults: Record<string, unknown> = {
  source: "data", data: "", binStart: "", binWidth: "", edges: "left", columns: [""], rows: [], lowest: "",
  measure: "auto", fill: "blue", polygon: "none", closePolygon: true, values: false, xNumbers: "edges",
  xFrom: "", xTo: "", xStep: "", yTo: "", yStep: "", every: 1, gridlines: "light", minor: 0,
  title: "", titleMode: "none", xTitle: "", xTitleMode: "none", yTitle: "", yTitleMode: "text", labelSize: "medium",
};
const MEASURES_HIST: Record<string, string> = { frequency: "Frequency", relative: "Relative frequency", percent: "Relative frequency (%)", density: "Frequency density" };
const histRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(12 * scale, 8, 18);
  const source = oneOf(s.source, ["data", "table"] as const, "data");
  const edgesKind = oneOf(s.edges, ["left", "right"] as const, "left");
  type ReadBin = Bin & { frequency: number | null };
  let bins: ReadBin[] = [];
  if (source === "data") {
    const { values } = parseData(strS(s.data, "", 4000));
    const fitted = values.length ? niceRange(Math.min(...values), Math.max(...values)) : { from: 0, to: 10, step: 1 };
    let start = fitted.from;
    let width = fitted.step;
    const bs = strS(s.binStart, "", 400), bw = strS(s.binWidth, "", 400);
    if (bs.trim()) { const v = parseNumberTyped(bs); if (v !== null) start = v; }
    if (bw.trim()) {
      const v = parseNumberTyped(bw);
      if (v !== null && v > 0 && !(values.length && (Math.max(...values) - Math.min(start, ...values)) / v > 50)) width = v;
    }
    const binned = binData(values, start, width, edgesKind);
    bins = binned.bins.map((b, i) => ({ ...b, frequency: binned.counts[i] }));
  } else {
    type Up = { lo: number | null; hi: number; frequency: number | null };
    const ups: Up[] = [];
    for (const r of filledRows(cleanRows(s.rows, 1))) {
      const typed = r.name.trim();
      if (!typed) continue;
      const up = parseUpTo(typed);
      if ("problem" in up) continue;
      const before = ups[ups.length - 1];
      if (before && up.hi <= before.hi) continue;
      const f = readValue(r.cells[0]?.value ?? "");
      ups.push({ lo: up.lo, hi: up.hi, frequency: f.value !== null && f.value >= 0 ? f.value : null });
    }
    const guess = ups[0]?.lo ?? (ups.length > 1 ? cleanN(2 * ups[0].hi - ups[1].hi) : null);
    let lowestBin = guess;
    const lowRaw = strS(s.lowest, "", 400);
    if (lowRaw.trim()) {
      const v = readValue(lowRaw).value;
      if (v !== null && !(ups.length && v >= ups[0].hi)) lowestBin = v;
    }
    bins = ups.flatMap((u, i) => {
      const lo = i ? ups[i - 1].hi : lowestBin;
      if (lo === null) return [];
      return [{ lo, hi: u.hi, holds: null, frequency: u.frequency }];
    });
  }
  const nTot = bins.reduce((t, b) => t + (b.frequency ?? 0), 0);
  const widths = bins.map((b) => b.hi - b.lo);
  const equal = widths.length ? widths.every((w) => Math.abs(w - widths[0]) < 1e-9 * Math.max(1, Math.abs(w))) : true;
  const measureRaw = strS(s.measure, "auto", 30);
  const measure = measureRaw === "auto" ? (equal ? "frequency" : "density") : (has(MEASURES_HIST, measureRaw) ? measureRaw : "frequency");
  const heights = bins.map((b) => {
    if (b.frequency === null) return null;
    let h: number;
    if (measure === "density") h = b.frequency / (b.hi - b.lo);
    else if (measure === "relative") h = nTot ? b.frequency / nTot : 0;
    else if (measure === "percent") h = nTot ? (100 * b.frequency) / nTot : 0;
    else h = b.frequency;
    return cleanN(h);
  });
  const topH = Math.max(0, ...heights.filter((h): h is number => h !== null));
  let fittedY = topH > 0 ? niceRange(0, topH) : measure === "relative" ? { from: 0, to: 1, step: 0.1 } : { from: 0, to: 10, step: 1 };
  const valuesOn = boolS(s.values, false);
  if (valuesOn && topH > 0 && fittedY.to - topH < fittedY.step * 0.4 && fittedY.to / fittedY.step < 20)
    fittedY = { ...fittedY, to: cleanN(fittedY.to + fittedY.step) };
  const yToRaw = strS(s.yTo, ""), yStepRaw = strS(s.yStep, "");
  const yRange = resolveRange("0", yToRaw.trim() ? yToRaw : String(fittedY.to), yStepRaw.trim() ? yStepRaw : String(fittedY.step), fittedY, 50);
  // resolveRange with from 0 typed: if invalid it falls back to fittedY - ensure from 0
  const yr: AxSpec = { from: 0, to: yRange.to > 0 ? yRange.to : fittedY.to, step: yRange.step > 0 ? yRange.step : fittedY.step };
  const yBlocks = Math.max(1, Math.round(yr.to / yr.step));
  const loB = bins.length ? Math.min(...bins.map((b) => b.lo)) : 0;
  const hiB = bins.length ? Math.max(...bins.map((b) => b.hi)) : 10;
  const polygonKind = oneOf(s.polygon, ["none", "over", "alone"] as const, "none");
  const closePoly = boolS(s.closePolygon, true);
  const closed = polygonKind !== "none" && closePoly && bins.length > 0;
  const firstBin = bins.find((b) => b.lo === loB);
  const lastBin = bins.find((b) => b.hi === hiB);
  const reach = closed && firstBin && lastBin ? { lo: loB - (firstBin.hi - firstBin.lo) / 2, hi: hiB + (lastBin.hi - lastBin.lo) / 2 } : { lo: loB, hi: hiB };
  const xNumbersKind = oneOf(s.xNumbers, ["edges", "steps"] as const, "edges");
  const byEdges = xNumbersKind === "edges" && bins.length > 0;
  let xFrom = 0, xTo = 10, xStep = 1, broken = false;
  let xNumbering: Numbering = "decimal";
  if (!byEdges) {
    const xAuto = niceRange(reach.lo, reach.hi);
    const xr = resolveRange(strS(s.xFrom, ""), strS(s.xTo, ""), strS(s.xStep, ""), xAuto, 50);
    xFrom = xr.from; xTo = xr.to; xStep = xr.step; xNumbering = xr.numbering;
  } else {
    const auto = niceRange(reach.lo, reach.hi);
    xFrom = auto.from; xTo = auto.to;
    const target = Math.min(36, Math.max(12, Math.round(yBlocks * 1.3)));
    const blocksT = clamp(target, 8, 36);
    xStep = (xTo - xFrom) / blocksT;
  }
  if (xStep > 0 && xFrom > 0) {
    const fromZero = xFrom / xStep;
    const near = fromZero <= 2 + 1e-9 || xFrom <= (xTo - xFrom) / 4 + 1e-9;
    if (near && Math.abs(fromZero - Math.round(fromZero)) < 1e-9) {
      const blocksN = Math.max(1, Math.ceil(xTo / xStep - 1e-9));
      xFrom = 0;
      xTo = cleanN(blocksN * xStep);
    } else broken = true;
  }
  const axisStartX = broken ? cleanN(xFrom - xStep) : xFrom;
  const titleW = wordsOf(s, histDefaults, "title", 400);
  const xTitleW = wordsOf(s, histDefaults, "xTitle", 400);
  const yTitleW0 = wordsOf(s, histDefaults, "yTitle", 400);
  const yTitleText = yTitleW0.mode === "text" && !yTitleW0.text.trim() ? (MEASURES_HIST[measure] ?? "Frequency") : yTitleW0.text;
  const yRangeSpec: AxSpec = { from: 0, to: yr.to, step: yr.step };
  const chart = drawAxes(g, pal, { from: axisStartX, to: xTo, step: xStep }, yRangeSpec, {
    xEvery: byEdges ? 0 : numChoice(EVERY_GRID, s.every, 1),
    yEvery: numChoice(EVERY_GRID, s.every, 1),
    numX: byEdges ? "decimal" : xNumbering, numY: yr.numbering,
    gridStyle: oneOf(s.gridlines, GRIDLINE_KEYS, "light"), minor: numChoice(MINOR_VALS, s.minor, 0),
    fs, top: titleW.mode !== "none" ? 30 : 16, bottom: 34 + (xTitleW.mode !== "none" ? fs * 1.6 : 0),
  });
  let out = chart.base;
  const { plot } = chart;
  const clampX = (v: number) => clamp(finite(v, xFrom), xFrom, xTo);
  const atPt = (vx: number, vy: number) => [chart.px(clampX(vx)), chart.py(clamp(finite(vy, 0), 0, yr.to))] as [number, number];
  if (broken) {
    const cx = chart.px(axisStartX + xStep / 2);
    out += coverRect(g, pal, cx - 10, plot.y1 - 3, 20, 6);
    out += zigzagH(g, pal, cx, plot.y1);
  }
  if (byEdges) {
    const edgesSet = [...new Set(bins.flatMap((b) => [b.lo, b.hi]))].sort((a, b) => a - b);
    let rightEdge = -Infinity;
    for (const v of edgesSet) {
      if (v < xFrom || v > xTo) continue;
      const xx = chart.px(v);
      const text = fmt(v);
      const wdt = estW(text, fs);
      if (xx - wdt / 2 < rightEdge + fs * 0.4) continue;
      out += g.txt(xx, plot.y1 + fs + 6, text, { size: fs * 0.9 });
      rightEdge = xx + wdt / 2;
    }
  }
  const fillKey = has(FILLS_OBJ, s.fill) ? (s.fill as string) : "blue";
  if (polygonKind !== "alone") {
    bins.forEach((b, i) => {
      const h = heights[i];
      if (h === null || b.hi <= xFrom || b.lo >= xTo) return;
      const p = atPt(b.lo, 0);
      const q = atPt(b.hi, h);
      out += filledRect(g, pal, p[0], q[1], Math.max(0, q[0] - p[0]), Math.max(0, p[1] - q[1]), fillKey, 0, "color");
    });
  }
  out += g.ln(plot.x0, plot.y1, plot.x1, plot.y1, { width: 2 });
  out += g.ln(plot.x0, plot.y0, plot.x0, plot.y1, { width: 2 });
  if (polygonKind !== "none") {
    const order = bins.map((_, i) => i).sort((a, b) => bins[a].lo - bins[b].lo);
    const runs: Pt[][] = [[]];
    const dotPts: Pt[] = [];
    order.forEach((i, k) => {
      const b = bins[i];
      const h = heights[i];
      if (h === null) { runs.push([]); return; }
      const wdt = b.hi - b.lo;
      const run = runs[runs.length - 1];
      if (closePoly && k === 0) run.push({ x: b.lo - wdt / 2, y: 0 });
      run.push({ x: (b.lo + b.hi) / 2, y: h });
      dotPts.push({ x: (b.lo + b.hi) / 2, y: h });
      if (closePoly && k === order.length - 1) run.push({ x: b.hi + wdt / 2, y: 0 });
    });
    for (const run of runs) {
      for (const piece of clipRuns(run, { x0: xFrom, x1: xTo, y0: 0, y1: yr.to }))
        out += g.poly(piece.map((p) => [chart.px(p.x), chart.py(p.y)] as [number, number]), { width: 2.2 });
    }
    for (const p of dotPts) {
      if (p.x >= xFrom - 1e-9 && p.x <= xTo + 1e-9 && p.y <= yr.to + 1e-9)
        out += g.circ(chart.px(p.x), chart.py(p.y), 3.4, { fill: pal.ink });
    }
  }
  if (valuesOn) {
    bins.forEach((b, i) => {
      if (b.frequency === null || heights[i] === null || b.hi <= xFrom || b.lo >= xTo) return;
      const tp = atPt((b.lo + b.hi) / 2, heights[i]!);
      const lift = polygonKind === "none" ? fs * 0.35 : fs * 0.35 + 5;
      out += g.txt(tp[0], tp[1] - lift, fmt(b.frequency), { size: fs * 0.9, bold: true });
    });
  }
  if (xTitleW.mode !== "none") out += drawWords(g, xTitleW, (plot.x0 + plot.x1) / 2, plot.y1 + fs * 2.3, { size: fs });
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.5, { size: fs * 1.3, bold: true });
  if (yTitleW0.mode !== "none" && yTitleText.trim()) out += g.txt(plot.x0, fs * 1.05, yTitleText, { anchor: "start", size: fs });
  else if (yTitleW0.mode === "blank") out += drawWords(g, yTitleW0, plot.x0 + 30, fs * 1.2, { size: fs, anchor: "start" });
  return out;
};

// ================= Normal Curve =================
const normalDefaults: Record<string, unknown> = {
  mean: "0", sd: "1", reach: 3, numbers: "values", second: "none", ticks: "", sdLines: "dashed", percents: "off",
  regions: [], marks: [], look: "color", density: false, title: "", titleMode: "none", xTitle: "", xTitleMode: "none", labelSize: "medium",
};
const roundedNormal = (v: number, places = 2): string => fmt(Number((Number.isFinite(v) ? v : 0).toFixed(places)) * 0 + Math.round((Number.isFinite(v) ? v : 0) * 10 ** places) / 10 ** places);
function areaTextNormal(pIn: number, as: "probability" | "percent"): string {
  const p = Number.isFinite(pIn) ? clamp(pIn, 0, 1) : 0;
  if (as === "percent") return p > 0 && p < 0.00005 ? "<0.01%" : p < 1 && p > 0.99995 ? ">99.99%" : `${roundedNormal(p * 100)}%`;
  return p > 0 && p < 0.00005 ? "<0.0001" : p < 1 && p > 0.99995 ? ">0.9999" : roundedNormal(p, 4);
}
function ordinalNormal(nIn: number): string {
  const n = Math.round(Number.isFinite(nIn) ? nIn : 0);
  const tens = ((n % 100) + 100) % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[Math.abs(n) % 10] ?? "th";
  return `${n}${suffix}`;
}
const normalRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scale = labelScale(s.labelSize);
  const fs = clamp(13 * scale, 8, 20);
  let mu = parseNumberTyped(strS(s.mean, "0", 400)) ?? 0;
  let sigma = parseNumberTyped(strS(s.sd, "1", 400)) ?? 1;
  mu = clamp(mu, -1e9, 1e9);
  if (!(sigma > 0) || !Number.isFinite(sigma)) sigma = 1;
  sigma = clamp(sigma, 1e-6, 1e12);
  const reach = Number(s.reach) === 4 ? 4 : 3;
  const zOf = (x: number) => (x - mu) / sigma;
  const xOf = (z: number) => cleanN(mu + z * sigma);
  const typedZ = (typed: string, asZ: boolean): number | null => {
    const v = parseNumberTyped(typed);
    if (v === null) return null;
    const z = asZ ? v : zOf(v);
    return Number.isFinite(z) && Math.abs(z) <= 6 ? z : null;
  };
  type RegionR = { kind: string; spans: Array<[number, number]>; bounds: number[]; area: number; settings: S; index: number };
  const regionsRaw: unknown[] = Array.isArray(s.regions) ? s.regions.slice(0, 512).slice(0, 4) : [];
  const regions: RegionR[] = [];
  regionsRaw.forEach((r0, index) => {
    const r = r0 && typeof r0 === "object" ? (r0 as Record<string, unknown>) : {};
    const kind = oneOf(r.kind, ["left", "right", "between", "outside"] as const, "right");
    const by = oneOf(r.by, ["value", "z", "area"] as const, "value");
    const aS = strS(r.a, "", 400).replace(/\|/g, "");
    const bS = strS(r.b, "", 400).replace(/\|/g, "");
    let lo: number, hi: number;
    if (by === "area") {
      const pRaw = parseNumberTyped(aS.replace(/%\s*$/, ""));
      if (pRaw === null) return;
      const area = /%\s*$/.test(aS) ? pRaw / 100 : pRaw;
      if (!(area > 0 && area < 1)) return;
      if (kind === "left") [lo, hi] = [-Infinity, PhiInverse(area)];
      else if (kind === "right") [lo, hi] = [PhiInverse(1 - area), Infinity];
      else if (kind === "between") [lo, hi] = [PhiInverse((1 - area) / 2), PhiInverse((1 + area) / 2)];
      else [lo, hi] = [PhiInverse(area / 2), PhiInverse(1 - area / 2)];
      if (lo > 6 || hi < -6) return;
      if (Number.isFinite(lo) && Number.isFinite(hi) && Math.max(Math.abs(lo), Math.abs(hi)) > 6) return;
    } else {
      const asZ = by === "z";
      const two = kind === "between" || kind === "outside";
      const za = typedZ(aS, asZ);
      if (za === null) return;
      if (!two) [lo, hi] = kind === "left" ? [-Infinity, za] : [za, Infinity];
      else {
        const zb = typedZ(bS, asZ);
        if (zb === null || zb <= za) return;
        [lo, hi] = [za, zb];
      }
    }
    const spans: Array<[number, number]> = kind === "outside" ? [[-Infinity, lo], [hi, Infinity]] : [[lo, hi]];
    const area = spans.reduce((sum, [a, b]) => sum + Phi(b) - Phi(a), 0);
    regions.push({ kind, spans, bounds: [lo, hi].filter(Number.isFinite), area: Number.isFinite(area) ? clamp(area, 0, 1) : 0, settings: r, index });
  });
  const marksRaw: unknown[] = Array.isArray(s.marks) ? s.marks.slice(0, 512).slice(0, 6) : [];
  const marks: Array<{ z: number; settings: S }> = [];
  for (const m0 of marksRaw) {
    const m = m0 && typeof m0 === "object" ? (m0 as Record<string, unknown>) : {};
    const atS = strS(m.at, "", 400).replace(/\|/g, "");
    if (!atS.trim()) continue;
    const z = typedZ(atS, false);
    if (z !== null) marks.push({ z, settings: m });
  }
  const ticksZ: number[] = [];
  for (const part of strS(s.ticks, "", 400).split(/[,;]/).map((p) => p.trim()).filter(Boolean).slice(0, 60)) {
    const z = typedZ(part, false);
    if (z !== null && !ticksZ.some((t) => Math.abs(t - z) < 1e-9)) ticksZ.push(z);
  }
  const furthest = Math.max(reach, ...regions.flatMap((r) => r.bounds.map(Math.abs)), ...marks.map((m) => Math.abs(m.z)), ...ticksZ.map(Math.abs), 0);
  const spanZ = Math.min(8, Math.ceil(furthest * 2) / 2 + 0.5);
  const densityOn = boolS(s.density, false);
  const look = oneOf(s.look, ["color", "bw"] as const, "color");
  const numbersKind = oneOf(s.numbers, ["values", "z", "symbols", "blank", "none"] as const, "values");
  const secondKind = oneOf(s.second, ["values", "z", "symbols", "blank", "none"] as const, "none");
  const baseRowsList = [numbersKind, secondKind].filter((n) => n !== "none");
  const baseRows = Math.max(1, baseRowsList.length);
  const titleW = wordsOf(s, normalDefaults, "title", 400);
  const xTitleW = wordsOf(s, normalDefaults, "xTitle", 400);
  // density values first (for left margin)
  let densityVals: number[] = [];
  let densityPeak = 0;
  if (densityOn) {
    densityPeak = 1 / (sigma * Math.sqrt(2 * Math.PI));
    if (Number.isFinite(densityPeak) && densityPeak > 0) {
      const r = niceRange(0, clamp(densityPeak, 0, MAXV));
      for (let v = 0; v <= r.to + r.step * 1e-6 && densityVals.length < 30; v += r.step) densityVals.push(cleanN(v));
    } else densityVals = [0];
  }
  const densLeftW = densityVals.length ? Math.max(...densityVals.map((v) => estW(fmt(v), fs))) + 16 : 0;
  // provisional x mapping for row assignment
  const lProv = densityOn ? Math.max(48, densLeftW + 10) : 16;
  const rProv = 16;
  const pxProv = (z: number) => lProv + ((clamp(z, -spanZ, spanZ) + spanZ) / (2 * spanZ)) * Math.max(40, W - lProv - rProv);
  type Item = { x: number; text: string | null; italic?: boolean };
  const blankW = fs * 2.8;
  const itemW = (it: Item) => (it.text === null ? blankW : estW(it.text, fs));
  const overlapsP = (a0: number, a1: number, b0: number, b1: number, gap: number) => a0 < b1 + gap && b0 < a1 + gap;
  const extraItems: Item[] = [
    ...ticksZ.map((z) => ({ x: pxProv(z), text: fmt(xOf(z)) })),
    ...regions.flatMap((r) => {
      const bm = oneOf(r.settings.bounds, ["value", "z", "blank", "none"] as const, "value");
      if (bm === "none") return [];
      return r.bounds.map((z) => ({
        x: pxProv(z),
        text: bm === "blank" ? null : bm === "z" ? `z = ${roundedNormal(z)}` : fmt(xOf(z)),
      }));
    }),
  ];
  const placed: Array<{ item: Item; row: number }> = [];
  const extraByRow: Array<Array<[number, number]>> = [];
  const rowOfExtra = (row: number) => (row === 0 ? 0 : baseRows + row - 1);
  for (const it of extraItems) {
    if (placed.some((p) => Math.abs(p.item.x - it.x) < 0.5 && p.item.text === it.text)) continue;
    let row = 0;
    const iw = itemW(it);
    while (row < 6 && (extraByRow[row] ?? []).some((b) => overlapsP(it.x - iw / 2, it.x + iw / 2, b[0], b[1], fs * 0.6))) row++;
    const atRow = rowOfExtra(Math.min(row, 5));
    (extraByRow[row] ??= []).push([it.x - iw / 2, it.x + iw / 2]);
    placed.push({ item: it, row: atRow });
  }
  const ks = Array.from({ length: 2 * reach + 1 }, (_, i) => i - reach);
  const symbolOf = (k: number): string => {
    if (k === 0) return "μ";
    const nn = Math.abs(k) === 1 ? "" : String(Math.abs(k));
    return `μ ${k < 0 ? "-" : "+"} ${nn}σ`;
  };
  const sdItem = (k: number, as: string, pxf: (z: number) => number): Item =>
    as === "blank" ? { x: pxf(k), text: null } : as === "symbols" ? { x: pxf(k), text: symbolOf(k), italic: true } : { x: pxf(k), text: as === "z" ? fmt(k) : fmt(xOf(k)) };
  baseRowsList.forEach((as, row) => {
    for (const k of ks) {
      const it = sdItem(k, as, pxProv);
      if (row === 0 && (extraByRow[0] ?? []).some((b) => overlapsP(it.x - itemW(it) / 2, it.x + itemW(it) / 2, b[0], b[1], fs * 0.6))) continue;
      placed.push({ item: it, row });
    }
  });
  const usedRows = Math.max(baseRows, ...placed.map((p) => p.row + 1), 1);
  const rowH2 = fs * 1.35;
  const bottomM = usedRows * rowH2 + (xTitleW.mode !== "none" ? fs * 1.6 : 0) + fs * 1.2;
  const topM = (titleW.mode !== "none" ? fs * 1.9 : 0) + fs * 2.4;
  const axisY = H - bottomM;
  const peakH = Math.max(36, axisY - topM);
  const l = densityOn ? Math.max(52, densLeftW + 12) : 16;
  const rgt = 16;
  const px = (z: number) => l + ((clamp(z, -spanZ, spanZ) + spanZ) / (2 * spanZ)) * Math.max(40, W - l - rgt);
  const heightAt = (z: number) => peakH * Math.exp(-(clamp(z, -spanZ, spanZ) ** 2) / 2);
  const py = (z: number) => axisY - heightAt(z);
  let out = "";
  // regions (under the curve)
  regions.forEach((r, i) => {
    const fillKey = fillOf(look, i, typeof r.settings.fill === "string" ? r.settings.fill : "");
    for (const [a, b] of r.spans) {
      const lo = Math.max(a, -spanZ), hi = Math.min(b, spanZ);
      if (hi <= lo) continue;
      const pts: Array<[number, number]> = [];
      const stepsN = 36;
      for (let kk = 0; kk <= stepsN; kk++) {
        const z = lo + ((hi - lo) * kk) / stepsN;
        pts.push([px(z), py(z)]);
      }
      pts.push([px(hi), axisY], [px(lo), axisY]);
      const d = `M${pts.map((p) => `${fq(p[0])} ${fq(p[1])}`).join("L")}Z`;
      const insideF = (xx: number, yy: number) => {
        const z = ((xx - l) / Math.max(1, W - l - rgt)) * 2 * spanZ - spanZ;
        return z >= lo - 1e-9 && z <= hi + 1e-9 && yy >= py(z) - 1 && yy <= axisY;
      };
      out += filledPath(g, pal, d, [px(lo), py(0), px(hi), axisY], insideF, fillKey, i, look);
    }
  });
  // SD lines
  const sdLinesKind = oneOf(s.sdLines, ["dashed", "solid", "off"] as const, "dashed");
  if (sdLinesKind !== "off") {
    for (const k of ks) out += g.ln(px(k), axisY, px(k), py(k), { paint: pal.muted, width: 1.3, dash: sdLinesKind === "dashed" ? "5 4" : undefined, opacity: 0.75 });
  }
  for (const r of regions) for (const z of r.bounds) out += g.ln(px(z), axisY, px(z), py(z), { width: 1.8 });
  // percents
  const percentsKind = oneOf(s.percents, ["off", "rule", "exact"] as const, "off");
  if (percentsKind !== "off") {
    const sectionPercent = (k: number): string => {
      const inner = Math.min(Math.abs(k), Math.abs(k + 1));
      if (percentsKind === "rule") return (["34%", "13.5%", "2.35%"] as string[])[inner] ?? "0.15%";
      const p = (Phi(k + 1) - Phi(k)) * 100;
      return p >= 0.01 ? `${roundedNormal(p)}%` : `${fmt(Number(p.toPrecision(2)))}%`;
    };
    const sections: Array<[number, number]> = ks.slice(0, -1).map((k) => [k, k + 1]);
    if (reach === 3 || percentsKind === "exact") sections.push([-Infinity, -reach], [reach, Infinity]);
    for (const [a, b] of sections) {
      const tail = !Number.isFinite(a) || !Number.isFinite(b);
      const label = tail ? sectionPercent(a === -Infinity ? -reach - 1 : reach) : sectionPercent(a);
      const mid = tail ? (a === -Infinity ? (b as number) - 0.35 : (a as number) + 0.35) : (a + b) / 2;
      const hgt = heightAt(mid);
      const room = px(Math.min(b, spanZ)) - px(Math.max(a, -spanZ)) - 6;
      const size = !tail && hgt >= 2.4 * fs && estW(label, fs) <= room ? fs : fs * 0.85;
      if (!tail && hgt >= 2.4 * fs && estW(label, fs) <= room) out += g.txt(px(mid), axisY - Math.max(6, hgt * 0.3), label, { size });
      else {
        const ly = Math.max(topM * 0.4, axisY - hgt - 6);
        out += g.txt(px(mid), ly, label, { size: size === fs ? fs : fs * 0.85 });
      }
    }
  }
  // region area labels
  for (const r of regions) {
    const areaKind = oneOf(r.settings.area, ["probability", "percent", "blank", "none"] as const, "probability");
    if (areaKind === "none") continue;
    for (const [a, b] of r.spans) {
      const p = r.kind === "outside" ? Phi(b) - Phi(a) : r.area;
      const label = areaKind === "blank" ? null : areaTextNormal(p, areaKind === "percent" ? "percent" : "probability");
      const cMid = clamp(PhiInverse((Phi(a) + Phi(b)) / 2), -spanZ + 0.1, spanZ - 0.1);
      const hgt = heightAt(cMid);
      const wdt = label === null ? blankW : estW(label, fs);
      const wide = px(Math.min(b, spanZ)) - px(Math.max(a, -spanZ));
      if (label !== null && hgt >= 2.6 * fs && wide >= wdt + 10) {
        out += g.txt(px(cMid), axisY - hgt * 0.35 + fs * 0.3, label, { size: fs, bold: true });
      } else {
        const outDir = cMid < 0 ? -1 : 1;
        const lx = px(cMid) + outDir * fs * 1.2;
        const ly = Math.max(topM * 0.35, axisY - Math.max(hgt, heightAt(cMid + outDir * 0.3 * (spanZ / 3))) - fs * 1.2);
        if (label === null) out += g.ln(lx - blankW / 2, ly - 2, lx + blankW / 2, ly - 2, { width: 1.5 });
        else out += g.txt(lx, ly, label, { anchor: outDir < 0 ? "end" : "start", size: fs, bold: true });
        out += g.ln(px(cMid), axisY - Math.min(hgt * 0.5, hgt - 2), lx + (outDir < 0 ? wdt / 2 : -wdt / 2), ly + fs * 0.4, { width: 1 });
      }
    }
  }
  // marks
  for (const m of marks) {
    out += g.ln(px(m.z), axisY, px(m.z), py(m.z), { width: 1.6, dash: "1 4" });
    const lk = oneOf(m.settings.label, ["value", "z", "percentile", "text", "blank"] as const, "value");
    const label = lk === "blank" ? null
      : lk === "z" ? `z = ${roundedNormal(m.z)}`
      : lk === "percentile" ? (() => { const p = Phi(m.z) * 100; return p < 0.5 ? "<1st" : p >= 99.5 ? ">99th" : ordinalNormal(Math.round(p)); })()
      : lk === "text" ? (strS(m.settings.text, "", 400).trim() || fmt(xOf(m.z)))
      : fmt(xOf(m.z));
    const ly = Math.max(topM * 0.35, axisY - heightAt(m.z) - 7);
    if (label === null) out += g.ln(px(m.z) - blankW / 2, ly - 2, px(m.z) + blankW / 2, ly - 2, { width: 1.5 });
    else out += g.txt(px(m.z), ly, label, { size: fs, bold: true });
  }
  // curve
  const curvePts: Array<[number, number]> = [];
  for (let kk = 0; kk <= 160; kk++) {
    const z = -spanZ + ((2 * spanZ) * kk) / 160;
    curvePts.push([px(z), py(z)]);
  }
  out += g.poly(curvePts, { width: 2.4 });
  // axis + ticks
  out += g.ln(px(-spanZ), axisY, px(spanZ), axisY, { width: 1.8 });
  for (const z of [...ks, ...ticksZ]) out += g.ln(px(z), axisY, px(z), axisY + 7, { width: 1.6 });
  // density axis
  if (densityOn && densityVals.length && densityPeak > 0) {
    const yOfD = (dv: number) => axisY - (dv / densityPeak) * peakH;
    const topD = yOfD(densityVals[densityVals.length - 1]);
    out += g.ln(l, axisY, l, topD, { width: 1.6 });
    for (const v of densityVals) {
      out += g.ln(l - 7, yOfD(v), l, yOfD(v), { width: 1.4 });
      out += g.txt(l - 10, yOfD(v) + fs * 0.32, fmt(v), { anchor: "end", size: fs * 0.85 });
    }
  }
  // number rows (recompute x with final px)
  const placedFinal: Array<{ item: Item; row: number }> = placed.map((p) => {
    // map provisional x back to z then final px
    const z = ((p.item.x - lProv) / Math.max(1, W - lProv - rProv)) * 2 * spanZ - spanZ;
    return { item: { ...p.item, x: px(z) }, row: p.row };
  });
  for (const { item, row } of placedFinal) {
    const by = axisY + 11 + fs * 0.8 + row * rowH2;
    if (item.text === null) out += g.ln(item.x - blankW / 2, by - 2, item.x + blankW / 2, by - 2, { width: 1.4 });
    else out += g.txt(item.x, by, item.text, { size: fs, bold: !!item.italic ? false : undefined });
  }
  if (xTitleW.mode !== "none") out += drawWords(g, xTitleW, W / 2, axisY + 11 + fs * 0.8 + usedRows * rowH2 + fs * 0.4, { size: fs, bold: true });
  if (titleW.mode !== "none") out += drawWords(g, titleW, W / 2, fs * 1.45, { size: fs * 1.2, bold: true });
  return out;
};

// ================= Venn Diagram =================
const vennDefaults: Record<string, unknown> = {
  mode: "text", sets: 2, arrangement: "overlap", nameA: "A", nameB: "B", nameC: "C", universe: "U", universeWord: "",
  values: {}, universeList: "", listA: "", listB: "", listC: "", shaded: [], shade: "blue", empty: "none", labelSize: "medium",
};
const REGION_KEYS_V = ["a", "b", "ab", "c", "ac", "bc", "abc", "out"] as const;
const SHADES_V = ["blue", "red", "green", "orange", "purple", "gray", "hatch", "backhatch", "cross", "dots"];
const maskOfV = (key: string): number => (key === "out" ? 0 : [...key].reduce((m, c) => m | (1 << (c.charCodeAt(0) - 97)), 0));
const keyOfMaskV = (mask: number): string => (mask ? ["a", "b", "c"].filter((_c, i) => mask & (1 << i)).join("") : "out");
function regionsOfV(sets: number, arrangement: string): string[] {
  if (sets === 1) return ["a", "out"];
  if (sets === 3) return ["a", "b", "c", "ab", "ac", "bc", "abc", "out"];
  if (arrangement === "separate") return ["a", "b", "out"];
  if (arrangement === "subset") return ["a", "ab", "out"];
  return ["a", "ab", "b", "out"];
}
function splitAtCommasV(typed: string): string[] {
  const out: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i <= typed.length; i++) {
    const ch = typed[i];
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
    else if (i === typed.length || (ch === "," && !depth)) {
      const piece = typed.slice(from, i).trim();
      if (piece) out.push(piece);
      from = i + 1;
    }
  }
  return out;
}
type VElement = { text: string; key: string };
function parseListV(typed: string): VElement[] {
  const t = String(typed ?? "").replace(/(-?\d+)\s*(?:to|–|—|-)\s*(-?\d+)/g, "$1~$2");
  const parts = (/[,;\n]/.test(t) ? t.split(/[,;\n]+/) : t.split(/\s+/)).map((p) => p.trim()).filter(Boolean);
  const elements: VElement[] = [];
  for (const p of parts) {
    if (elements.length >= 512) break;
    const range = /^(-?\d+)~(-?\d+)$/.exec(p);
    if (range) {
      const a = Number(range[1]), b = Number(range[2]);
      if (b >= a && b - a < 200) {
        for (let v = a; v <= b && elements.length < 512; v++) elements.push({ text: String(v), key: String(v) });
        continue;
      }
      if (b - a >= 200) continue;
    }
    const plain = p.replace(/~/g, "–");
    const nn = readValue(plain).value;
    elements.push({ text: plain, key: nn === null ? plain.toLowerCase() : String(nn) });
  }
  return elements;
}
type VCircle = { x: number; y: number; r: number };
function circlesForV(sets: number, arrangement: string, R: number): VCircle[] {
  if (sets === 1) return [{ x: 0, y: 0, r: R }];
  if (sets === 3) {
    const sq = 0.6 * R;
    return [
      { x: -sq * Math.cos(Math.PI / 6), y: -sq / 2, r: R },
      { x: sq * Math.cos(Math.PI / 6), y: -sq / 2, r: R },
      { x: 0, y: sq, r: R },
    ];
  }
  if (arrangement === "subset") return [{ x: 0, y: 0, r: R }, { x: 0.32 * R, y: 0, r: 0.56 * R }];
  const half = arrangement === "separate" ? R * 1.2 : R * 0.55;
  return [{ x: -half, y: 0, r: R }, { x: half, y: 0, r: R }];
}
const maskAtV = (circles: VCircle[], x: number, y: number): number =>
  circles.reduce((m, c, i) => (Math.hypot(x - c.x, y - c.y) < c.r ? m | (1 << i) : m), 0);
const clearanceV = (circles: VCircle[], x: number, y: number): number =>
  Math.min(...circles.map((c) => Math.abs(Math.hypot(x - c.x, y - c.y) - c.r)));
type VPiece = { kind: "arc"; c: VCircle; from: number; to: number; cw: boolean } | { kind: "line"; from: [number, number]; to: [number, number] };
function buildRegionsPathV(circles: VCircle[], box: { x: number; y: number; w: number; h: number }): Map<number, string> {
  const TAU = Math.PI * 2, EPS = 1e-6;
  const atPt = (c: VCircle, a: number): [number, number] => [c.x + c.r * Math.cos(a), c.y + c.r * Math.sin(a)];
  const crossings = (c: VCircle, o: VCircle): number[] => {
    const d = Math.hypot(o.x - c.x, o.y - c.y);
    if (d < EPS || d >= c.r + o.r - EPS || d <= Math.abs(c.r - o.r) + EPS) return [];
    const toward = Math.atan2(o.y - c.y, o.x - c.x);
    const spread = Math.acos(clamp((c.r * c.r + d * d - o.r * o.r) / (2 * c.r * d), -1, 1));
    return [toward - spread, toward + spread];
  };
  const pieces = new Map<number, VPiece[]>();
  const addP = (mask: number, p: VPiece) => {
    const arr = pieces.get(mask);
    if (arr) arr.push(p); else pieces.set(mask, [p]);
  };
  circles.forEach((c, i) => {
    const cuts = circles.flatMap((o, j) => (j === i ? [] : crossings(c, o))).map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
    const arcs: Array<[number, number]> = cuts.length ? cuts.map((a, k) => [a, k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + TAU]) : [[0, TAU]];
    for (const [a0, a1] of arcs) {
      const mid = atPt(c, (a0 + a1) / 2);
      const mask = circles.reduce((m, o, j) => (j !== i && Math.hypot(mid[0] - o.x, mid[1] - o.y) < o.r ? m | (1 << j) : m), 0);
      addP(mask | (1 << i), { kind: "arc", c, from: a0, to: a1, cw: true });
      addP(mask, { kind: "arc", c, from: a1, to: a0, cw: false });
    }
  });
  const corners: Array<[number, number]> = [[box.x, box.y], [box.x + box.w, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h]];
  corners.forEach((p, i) => addP(0, { kind: "line", from: p, to: corners[(i + 1) % 4] }));
  const startOf = (p: VPiece): [number, number] => (p.kind === "line" ? p.from : atPt(p.c, p.from));
  const endOf = (p: VPiece): [number, number] => (p.kind === "line" ? p.to : atPt(p.c, p.to));
  const samePt = (p: [number, number], q: [number, number]) =>
    Math.abs(p[0] - q[0]) < 1e-6 * (1 + Math.abs(p[0])) && Math.abs(p[1] - q[1]) < 1e-6 * (1 + Math.abs(p[1]));
  const outMap = new Map<number, string>();
  for (const [mask, list0] of pieces) {
    const left = [...list0];
    const loops: VPiece[][] = [];
    while (left.length) {
      const loop = [left.shift()!];
      const startPt = startOf(loop[0]);
      let guard = 0;
      while (!samePt(endOf(loop[loop.length - 1]), startPt) && guard++ < 200) {
        const idx = left.findIndex((p) => samePt(startOf(p), endOf(loop[loop.length - 1])));
        if (idx < 0) break;
        loop.push(left.splice(idx, 1)[0]);
      }
      loops.push(loop);
    }
    let d = "";
    for (const loop of loops) {
      const s0 = startOf(loop[0]);
      d += `M${fq(s0[0])} ${fq(s0[1])}`;
      for (const p of loop) {
        if (p.kind === "line") { d += `L${fq(p.to[0])} ${fq(p.to[1])}`; continue; }
        const sweep = p.cw ? p.to - p.from : p.from - p.to;
        const flag = p.cw ? 1 : 0;
        const rr = fq(p.c.r);
        if (sweep > TAU - EPS) {
          const midPt = atPt(p.c, p.from + (p.cw ? Math.PI : -Math.PI));
          const ePt = endOf(p);
          d += `A${rr} ${rr} 0 0 ${flag} ${fq(midPt[0])} ${fq(midPt[1])}A${rr} ${rr} 0 0 ${flag} ${fq(ePt[0])} ${fq(ePt[1])}`;
        } else {
          const ePt = endOf(p);
          d += `A${rr} ${rr} 0 ${sweep > Math.PI ? 1 : 0} ${flag} ${fq(ePt[0])} ${fq(ePt[1])}`;
        }
      }
      d += "Z";
    }
    outMap.set(mask, d);
  }
  return outMap;
}
const vennRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scaleL = labelScale(s.labelSize);
  const modeOld: Record<string, string> = { numbers: "text", elements: "sets" };
  const modeRaw = typeof s.mode === "string" && has(modeOld, s.mode) ? modeOld[s.mode] : s.mode;
  const mode = oneOf(modeRaw, ["text", "sets"] as const, "text");
  const sets = numChoice([1, 2, 3], s.sets, 2);
  const arrangement = oneOf(s.arrangement, ["overlap", "separate", "subset"] as const, "overlap");
  const namesRaw = [strS(s.nameA, "A", 400), strS(s.nameB, "B", 400), strS(s.nameC, "C", 400)];
  const setNames = namesRaw.map((n, i) => n.trim() || (["A", "B", "C"] as string[])[i]);
  const universeKind = oneOf(s.universe, ["U", "xi", "S", "epsilon", "word", "none"] as const, "U");
  const universeSym: Record<string, string> = { U: "U", xi: "ξ", S: "S", epsilon: "ε" };
  const universeText = universeKind === "word" ? strS(s.universeWord, "", 400).trim() : (universeSym[universeKind] ?? "");
  const keys = regionsOfV(sets, arrangement);
  const contents = new Map<string, string[]>();
  if (mode === "sets") {
    const xi = parseListV(strS(s.universeList, "", 4000));
    const lists = [strS(s.listA, "", 4000), strS(s.listB, "", 4000), strS(s.listC, "", 4000)].slice(0, sets).map(parseListV);
    const textOf = new Map<string, string>();
    for (const e of [...xi, ...lists.flatMap((l) => l)]) if (!textOf.has(e.key)) textOf.set(e.key, e.text);
    const tally = (list: VElement[]) => { const m = new Map<string, number>(); for (const e of list) m.set(e.key, (m.get(e.key) ?? 0) + 1); return m; };
    const inXi = tally(xi);
    const inSets = lists.map(tally);
    const given = xi.length > 0;
    const regionsMap = new Map<string, string[]>();
    for (const [key, text] of textOf) {
      const copies = inSets.map((t) => t.get(key) ?? 0);
      const most = Math.max(0, ...copies);
      const total = given ? Math.max(inXi.get(key) ?? 0, most) : most;
      for (let k = 0; k < total; k++) {
        const mask = copies.reduce((mm, c, i) => (c > k ? mm | (1 << i) : mm), 0);
        const region = keyOfMaskV(mask);
        const arr = regionsMap.get(region);
        if (arr) arr.push(text); else regionsMap.set(region, [text]);
      }
    }
    for (const k of keys) contents.set(k, (regionsMap.get(k) ?? []).slice(0, 60));
  } else {
    const valsRaw = s.values && typeof s.values === "object" && !Array.isArray(s.values) ? (s.values as Record<string, unknown>) : {};
    for (const k of keys) contents.set(k, splitAtCommasV(strS(valsRaw[k], "", 400)));
  }
  const shadedList: string[] = Array.isArray(s.shaded) ? s.shaded.slice(0, 512).filter((v): v is string => typeof v === "string" && (REGION_KEYS_V as readonly string[]).includes(v)) : [];
  const shade = typeof s.shade === "string" && SHADES_V.includes(s.shade) ? s.shade : "blue";
  const emptyKind = oneOf(s.empty, ["none", "line"] as const, "none");
  const fsA = 20 * scaleL;
  const nameFsA = fsA * 1.15;
  const nameSides: Array<[number, number]> = sets === 1 ? [[-1, -1]] : sets === 3 ? [[-1, -1], [1, -1], [-1, 1]] : arrangement === "subset" ? [[-1, -1], [-1, -1]] : [[-1, -1], [1, -1]];
  // abstract fit attempt
  const attempt = (R: number) => {
    const circles = circlesForV(sets, arrangement, R);
    const margin = Math.max(0.3 * R, fsA * 1.6);
    let fx0 = Math.min(...circles.map((c) => c.x - c.r)) - margin;
    let fy0 = Math.min(...circles.map((c) => c.y - c.r)) - margin;
    let fx1 = Math.max(...circles.map((c) => c.x + c.r)) + margin;
    let fy1 = Math.max(...circles.map((c) => c.y + c.r)) + margin;
    const namesList = setNames.slice(0, sets);
    const gapN = fsA * 0.2;
    namesList.forEach((nm, i) => {
      if (!nm) return;
      const c = circles[i];
      const [ux, uy] = nameSides[i];
      const px = c.x + ((c.r + gapN) * ux) / Math.SQRT2;
      const py = c.y + ((c.r + gapN) * uy) / Math.SQRT2;
      const bw = estW(nm, nameFsA), bh = nameFsA * 1.15;
      const bx0 = ux < 0 ? px - bw : px, bx1 = ux < 0 ? px : px + bw;
      const by0 = uy < 0 ? py - bh : py, by1 = uy < 0 ? py : py + bh;
      fx0 = Math.min(fx0, bx0 - fsA * 0.6); fy0 = Math.min(fy0, by0 - fsA * 0.6);
      fx1 = Math.max(fx1, bx1 + fsA * 0.6); fy1 = Math.max(fy1, by1 + fsA * 0.6);
    });
    const padA = fsA * 0.3;
    const inner = { x0: fx0 + padA, y0: fy0 + padA, x1: fx1 - padA, y1: fy1 - padA };
    const best = new Map<number, { x: number; y: number; clear: number }>();
    const stepG = R / 14;
    for (let yy = inner.y0; yy <= inner.y1; yy += stepG) {
      for (let xx = inner.x0; xx <= inner.x1; xx += stepG) {
        const mask = maskAtV(circles, xx, yy);
        const room = Math.min(clearanceV(circles, xx, yy), xx - fx0, fx1 - xx, yy - fy0, fy1 - yy);
        if (room <= 0) continue;
        const score = room + (mask ? 0 : (xx + yy) * 1e-4);
        const cur = best.get(mask);
        if (!cur || score > cur.clear) best.set(mask, { x: xx, y: yy, clear: room });
      }
    }
    let fits = true;
    for (const k of keys) {
      const items = contents.get(k) ?? [];
      const b = best.get(maskOfV(k));
      if (!items.length) continue;
      if (!b) { fits = false; continue; }
      const clear = b.clear;
      const maxItemW = Math.max(...items.map((t) => estW(t, fsA)));
      if (mode === "text") {
        if (items.length * fsA * 1.3 > 2 * clear * 0.98 + 1 || maxItemW > 2 * clear * 0.98 + 1) fits = false;
      } else {
        const perRow = Math.max(1, Math.floor((2 * clear * 0.9) / Math.max(8, maxItemW + fsA * 0.55)));
        const rowsNeeded = Math.ceil(items.length / perRow);
        if (rowsNeeded * fsA * 1.3 > 2 * clear * 0.98 + 1 || maxItemW > 2 * clear * 0.98 + 1) fits = false;
      }
    }
    return { circles, frame: { x: fx0, y: fy0, w: fx1 - fx0, h: fy1 - fy0 }, best, fits };
  };
  let built = attempt(110);
  let growth = 1;
  while (!built.fits && growth < 6) { growth *= 1.1; built = attempt(110 * growth); }
  const { frame } = built;
  const sc = Math.min((W - 16) / Math.max(1, frame.w), (H - 16) / Math.max(1, frame.h));
  const ox = (W - frame.w * sc) / 2 - frame.x * sc;
  const oy = (H - frame.h * sc) / 2 - frame.y * sc;
  const TX = (x: number) => x * sc + ox;
  const TY = (y: number) => y * sc + oy;
  const circlesF: VCircle[] = built.circles.map((c) => ({ x: TX(c.x), y: TY(c.y), r: c.r * sc }));
  const boxF = { x: TX(frame.x), y: TY(frame.y), w: frame.w * sc, h: frame.h * sc };
  const fs = Math.max(6, fsA * sc);
  const nameFs = fsA * 1.15 * sc;
  const regionPaths = buildRegionsPathV(circlesF, boxF);
  let out = "";
  keys.forEach((key, ki) => {
    if (!shadedList.includes(key)) return;
    const d = regionPaths.get(maskOfV(key));
    if (!d) return;
    const mask = maskOfV(key);
    out += filledPath(g, pal, d, [boxF.x, boxF.y, boxF.x + boxF.w, boxF.y + boxF.h],
      (xx, yy) => xx >= boxF.x && xx <= boxF.x + boxF.w && yy >= boxF.y && yy <= boxF.y + boxF.h && maskAtV(circlesF, xx, yy) === mask,
      shade, ki, "color");
  });
  out += g.rect(boxF.x, boxF.y, boxF.w, boxF.h, { fill: "none", stroke: pal.ink, width: 2 });
  for (const c of circlesF) out += g.circ(c.x, c.y, c.r, { fill: "none", stroke: pal.ink, width: 2.2 });
  const gapNF = fs * 0.2;
  setNames.slice(0, sets).forEach((nm, i) => {
    if (!nm) return;
    const c = circlesF[i];
    const [ux, uy] = nameSides[i];
    const px = c.x + ((c.r + gapNF) * ux) / Math.SQRT2;
    const py = c.y + ((c.r + gapNF) * uy) / Math.SQRT2;
    out += g.txt(px, py + (uy < 0 ? -fs * 0.15 : fs * 0.95), nm, { anchor: ux < 0 ? "end" : "start", size: Math.max(6, nameFs), bold: true });
  });
  if (universeText) out += g.txt(boxF.x + fs * 0.6, boxF.y + fs * 1.15, universeText, { anchor: "start", size: Math.max(6, nameFs), bold: true });
  for (const key of keys) {
    const b = built.best.get(maskOfV(key));
    const items = contents.get(key) ?? [];
    const cxF = b ? TX(b.x) : boxF.x + boxF.w / 2;
    const cyF = b ? TY(b.y) : boxF.y + boxF.h / 2;
    const clearF = b ? b.clear * sc : Math.min(boxF.w, boxF.h) / 4;
    if (!items.length) {
      if (mode === "text" && emptyKind === "line") out += g.ln(cxF - fs * 0.9, cyF, cxF + fs * 0.9, cyF, { width: 1.5 });
      continue;
    }
    const maxChars = Math.max(2, Math.floor((2 * clearF * 0.95) / Math.max(4, fs * 0.56)));
    if (mode === "text") {
      const rowH = fs * 1.3;
      items.forEach((t, idx) => {
        const y = cyF + (idx - (items.length - 1) / 2) * rowH + fs * 0.35;
        out += g.txt(cxF, y, t.slice(0, maxChars), { size: fs });
      });
    } else {
      const itemWs = items.map((t) => estW(t.slice(0, maxChars), fs));
      const maxWRow = Math.max(20, 2 * clearF * 0.9);
      const rowsW: Array<{ idxs: number[]; w: number }> = [];
      let cur: { idxs: number[]; w: number } = { idxs: [], w: 0 };
      items.forEach((_t, idx) => {
        const iw = itemWs[idx] + fs * 0.55;
        if (cur.idxs.length && cur.w + iw > maxWRow) { rowsW.push(cur); cur = { idxs: [], w: 0 }; }
        cur.idxs.push(idx); cur.w += iw;
      });
      if (cur.idxs.length) rowsW.push(cur);
      const rowH = fs * 1.3;
      rowsW.forEach((row, ri) => {
        let xx = cxF - row.w / 2;
        for (const idx of row.idxs) {
          const yy = cyF + (ri - (rowsW.length - 1) / 2) * rowH + fs * 0.35;
          out += g.txt(xx + itemWs[idx] / 2, yy, items[idx].slice(0, maxChars), { size: fs });
          xx += itemWs[idx] + fs * 0.55;
        }
      });
    }
  }
  return out;
};

// ================= Tree Diagram =================
const treeDefaults: Record<string, unknown> = {
  stages: [
    { title: "", outcomes: ["H", "T"], same: true, probs: [["0.5", "0.5"]] },
    { title: "", outcomes: ["H", "T"], same: true, probs: [["0.5", "0.5"]] },
  ],
  direction: "right", start: "", stageTitles: false, pathStyle: "comma",
  showOutcomes: "show", showProbs: "show", showNames: "show", showPathProbs: "show", blanks: [], labelSize: "medium",
};
const tuplesTree = (counts: number[], depth: number): number[][] => {
  let out: number[][] = [[]];
  for (let k = 0; k < depth; k++) out = out.flatMap((t) => Array.from({ length: counts[k] }, (_, j) => [...t, j]));
  return out;
};
const idOfTree = (t: number[]): string => t.join("-");
function readProbTree(typed: string): { kind: string; n: number; d: number; v: number } {
  const t = String(typed ?? "").trim().replace(/\s+/g, "");
  if (!t) return { kind: "empty", n: 0, d: 1, v: 0 };
  let m = /^(\d+)\/(\d+)$/.exec(t);
  if (m && Number(m[2]) > 0 && Number.isFinite(Number(m[1])) && Number.isFinite(Number(m[2]))) return { kind: "fraction", n: Number(m[1]), d: Number(m[2]), v: 0 };
  if (/^\d+$/.test(t) && Number.isFinite(Number(t))) return { kind: "fraction", n: Number(t), d: 1, v: 0 };
  if (/^(\d+\.?\d*|\.\d+)$/.test(t)) { const v = Number(t); return { kind: Number.isFinite(v) ? "decimal" : "letter", n: 0, d: 1, v }; }
  m = /^(\d+\.?\d*|\.\d+)%$/.exec(t);
  if (m) return { kind: "decimal", n: 0, d: 1, v: Number(m[1]) / 100 };
  return { kind: "letter", n: 0, d: 1, v: 0 };
}
const treeRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scaleL = labelScale(s.labelSize);
  const tidyT = (v: unknown): string => String(v ?? "").replace(/[|;]/g, "").slice(0, 400);
  // clean stages
  const givenRaw: unknown[] = Array.isArray(s.stages) && s.stages.length ? s.stages.slice(0, 512).slice(0, 4) : (treeDefaults.stages as unknown[]);
  const lengthOf = (r: unknown): number => {
    const o = r && typeof r === "object" ? (r as Record<string, unknown>) : {};
    return Math.min(6, Math.max(2, Array.isArray(o.outcomes) ? o.outcomes.length : 0));
  };
  const raws = [...givenRaw];
  const pathCountOf = (counts: number[]) => counts.reduce((a, n) => a * n, 1);
  while (raws.length > 1 && pathCountOf(raws.map(lengthOf)) > 36) raws.pop();
  type StageT = { title: string; outcomes: string[]; same: boolean; probs: string[][] };
  const stages: StageT[] = [];
  for (const raw0 of raws) {
    const raw = raw0 && typeof raw0 === "object" ? (raw0 as Record<string, unknown>) : {};
    const outcomes = (Array.isArray(raw.outcomes) ? raw.outcomes.slice(0, 512).slice(0, 6).map(tidyT) : []);
    while (outcomes.length < 2) outcomes.push("");
    const same = stages.length === 0 ? true : boolS(raw.same, true);
    const rowsBefore = pathCountOf(stages.map((st) => st.outcomes.length));
    const givenP: unknown[] = Array.isArray(raw.probs) ? raw.probs : [];
    const probs = Array.from({ length: same ? 1 : Math.min(216, rowsBefore) }, (_, r) => {
      const row: unknown[] = Array.isArray(givenP[r]) ? (givenP[r] as unknown[]) : [];
      return outcomes.map((_o, j) => tidyT(row[j]));
    });
    stages.push({ title: tidyT(raw.title), outcomes, same, probs });
  }
  const counts = stages.map((st) => st.outcomes.length);
  const pathsN = pathCountOf(counts);
  const direction = pathsN > 12 ? "right" : oneOf(s.direction, ["right", "down"] as const, "right");
  const down = direction === "down";
  const pathStyle = oneOf(s.pathStyle, ["comma", "joined"] as const, "comma");
  const showO = oneOf(s.showOutcomes, ["show", "blank", "hide"] as const, "show");
  const showP = oneOf(s.showProbs, ["show", "blank", "hide"] as const, "show");
  const showN = oneOf(s.showNames, ["show", "blank", "hide"] as const, "show");
  const showQ = oneOf(s.showPathProbs, ["show", "blank", "hide"] as const, "show");
  const labelKeysSet = new Set<string>();
  counts.forEach((_, k) => { for (const t of tuplesTree(counts, k + 1)) { labelKeysSet.add(`o${idOfTree(t)}`); labelKeysSet.add(`p${idOfTree(t)}`); } });
  for (const t of tuplesTree(counts, counts.length)) { labelKeysSet.add(`n${idOfTree(t)}`); labelKeysSet.add(`q${idOfTree(t)}`); }
  const blanksSet = new Set<string>(Array.isArray(s.blanks) ? s.blanks.slice(0, 512).map(String).filter((k) => labelKeysSet.has(k)) : []);
  // nodes & paths
  type NodeT = { id: string; t: number[]; stage: number; outcome: string; prob: string; read: ReturnType<typeof readProbTree> };
  const nodes: NodeT[][] = stages.map((st, k) =>
    tuplesTree(counts, k + 1).map((t, i) => {
      const row = Math.floor(i / counts[k]);
      const prob = (st.same ? st.probs[0] : st.probs[row])?.[t[k]] ?? "";
      return { id: idOfTree(t), t, stage: k, outcome: st.outcomes[t[k]].trim(), prob: String(prob).trim(), read: readProbTree(String(prob)) };
    }));
  const byId = new Map(nodes.flat().map((nn) => [nn.id, nn]));
  const leaves = tuplesTree(counts, counts.length);
  const pathsList = leaves.map((t) => {
    const route = t.map((_, k) => byId.get(idOfTree(t.slice(0, k + 1)))!);
    const outcomes = route.map((nn) => nn.outcome);
    let probText: string | null = null;
    const reads = route.map((nn) => nn.read);
    if (!reads.some((r) => r.kind === "empty" || r.kind === "letter")) {
      if (reads.every((r) => r.kind === "fraction")) {
        let nn2 = 1, dd2 = 1, badP = false;
        for (const r of reads) {
          nn2 *= r.n; dd2 *= r.d;
          if (!Number.isFinite(nn2) || !Number.isFinite(dd2)) { badP = true; break; }
          const gg = gcdTwo(nn2, dd2) || 1;
          nn2 /= gg; dd2 /= gg;
        }
        probText = badP ? null : dd2 === 1 ? String(nn2) : `${nn2}/${dd2}`;
      } else {
        const prod = reads.reduce((acc, r) => acc * (r.kind === "fraction" ? r.n / r.d : r.v), 1);
        probText = Number.isFinite(prod) ? fmt(prod) : null;
      }
    }
    return { id: idOfTree(t), t, outcomes, name: outcomes.join(pathStyle === "comma" ? ", " : ""), nameBlank: outcomes.some((o) => !o), prob: probText };
  });
  const fsA = 20 * scaleL;
  const padA = fsA * 0.35;
  type Lab = { cx: number; cy: number; text: string | null; w: number; h: number; asc: number; desc: number; key: string };
  const blankSize = { w: fsA * 2.4, asc: fsA * 1.3, desc: fsA * 0.15 };
  const rowBlank = { w: fsA * 2.4, asc: fsA * 0.8, desc: fsA * 0.25 };
  const textSize = (t: string) => ({ w: estW(t, fsA), asc: fsA * 0.8, desc: fsA * 0.25 });
  function content(show: string, key: string, txt: string, empty: boolean, blank = blankSize): { text: string | null; size: { w: number; asc: number; desc: number } } | null {
    if (show === "hide") return null;
    if (show === "blank" || empty || blanksSet.has(key)) return { text: null, size: blank };
    return txt ? { text: txt, size: textSize(txt) } : { text: null, size: blank };
  }
  const outcomesC = nodes.map((stage) => stage.map((nn) => content(showO, `o${nn.id}`, nn.outcome, !nn.outcome, rowBlank)));
  const probsC = nodes.map((stage) => stage.map((nn) => content(showP, `p${nn.id}`, nn.prob, !nn.prob)));
  const namesC = pathsList.map((p) => content(showN, `n${p.id}`, p.name, p.nameBlank, rowBlank));
  const pathProbsC = pathsList.map((p) => content(showQ, `q${p.id}`, p.prob ?? "", !p.prob, rowBlank));
  const columnOn = namesC.some(Boolean) || pathProbsC.some(Boolean);
  const startText = tidyT(s.start).trim();
  const startSize = startText ? textSize(startText) : null;
  const stageTitlesOn = boolS(s.stageTitles, false);
  const titlesList = stageTitlesOn ? stages.map((st) => (st.title.trim() ? textSize(st.title.trim()) : null)) : [];
  const hOf = (c: { size: { asc: number; desc: number } } | null) => (c ? c.size.asc + c.size.desc : 0);
  const wOf = (c: { size: { w: number } } | null) => (c ? c.size.w : 0);
  const depthOf = (c: { size: { w: number; asc: number; desc: number } } | null) => (c ? (down ? hOf(c) : wOf(c)) : 0);
  const breadthOf = (c: { size: { w: number; asc: number; desc: number } } | null) => (c ? (down ? wOf(c) : hOf(c)) : 0);
  const lastStage = nodes.length - 1;
  const leafNeeds = pathsList.map((_, i) =>
    down
      ? Math.max(wOf(outcomesC[lastStage][i]), wOf(namesC[i]), wOf(pathProbsC[i])) + fsA * 1.2
      : Math.max(hOf(outcomesC[lastStage][i]), columnOn ? hOf(namesC[i]) : 0, columnOn ? hOf(pathProbsC[i]) : 0) + fsA * 0.9);
  let spacing = Math.max(fsA * (down ? 2.6 : 1.9), Math.max(0, ...leafNeeds));
  function layOut(sp: number) {
    const labels: Lab[] = [];
    const branches: Array<[number, number, number, number]> = [];
    const at = (depth: number, breadth: number): [number, number] => (down ? [breadth, depth] : [depth, breadth]);
    const add = (key: string, c: NonNullable<ReturnType<typeof content>>, cxy: [number, number]) => {
      labels.push({ cx: cxy[0], cy: cxy[1], text: c.text, w: c.size.w, h: c.size.asc + c.size.desc, asc: c.size.asc, desc: c.size.desc, key });
    };
    const breadth = new Map<string, number>();
    pathsList.forEach((p, i) => breadth.set(p.id, i * sp));
    for (let k = lastStage - 1; k >= 0; k--) {
      for (const nn of nodes[k]) {
        const kids = nodes[k + 1].filter((c) => c.id.startsWith(`${nn.id}-`));
        breadth.set(nn.id, ((breadth.get(kids[0].id) ?? 0) + (breadth.get(kids[kids.length - 1].id) ?? 0)) / 2);
      }
    }
    const rootBreadth = nodes[0].length ? ((breadth.get(nodes[0][0].id) ?? 0) + (breadth.get(nodes[0][nodes[0].length - 1].id) ?? 0)) / 2 : 0;
    let depth = 0;
    if (startSize) {
      add("", { text: startText, size: startSize }, at(depthOf({ size: startSize }) / 2, rootBreadth));
      depth = depthOf({ size: startSize }) + padA;
    }
    const fromMap = new Map<string, number>([["", depth]]);
    const titleAt: Array<{ depth: number; breadth: number }> = [];
    for (let k = 0; k <= lastStage; k++) {
      const stageNodes = nodes[k];
      const probRoom = Math.max(0, ...probsC[k].map((c) => (down ? hOf(c) : wOf(c))));
      const span = Math.max(0, ...stageNodes.map((nn) => {
        const parent = nn.t.slice(0, -1).join("-");
        return Math.abs((breadth.get(nn.id) ?? 0) - (parent ? (breadth.get(parent) ?? rootBreadth) : rootBreadth));
      }));
      const base = probsC[k].some(Boolean) ? Math.max(fsA * (down ? 3.6 : 4.5), probRoom * 1.8 + fsA * 1.5) : fsA * (down ? 2.6 : 3.2);
      const length = Math.max(base, span * 0.9);
      const begin = Math.max(0, ...stageNodes.map((nn) => fromMap.get(nn.t.slice(0, -1).join("-")) ?? depth));
      const end = begin + length;
      stageNodes.forEach((nn, i) => {
        const parent = nn.t.slice(0, -1).join("-");
        const aPt = at(fromMap.get(parent) ?? depth, parent ? (breadth.get(parent) ?? rootBreadth) : rootBreadth);
        const bPt = at(end, breadth.get(nn.id) ?? 0);
        branches.push([aPt[0], aPt[1], bPt[0], bPt[1]]);
        const o = outcomesC[k][i];
        const oDepth = o ? depthOf(o) : 0;
        if (o) add(`o${nn.id}`, o, at(end + padA + oDepth / 2, breadth.get(nn.id) ?? 0));
        fromMap.set(nn.id, end + (o ? padA + oDepth + padA : 0));
        const pLab = probsC[k][i];
        if (!pLab) return;
        const dx = bPt[0] - aPt[0], dy = bPt[1] - aPt[1];
        const len = Math.hypot(dx, dy) || 1;
        const offBreadth = (breadth.get(nn.id) ?? 0) - (parent ? (breadth.get(parent) ?? rootBreadth) : rootBreadth);
        let nx = dy / len, ny = -dx / len;
        const toward = down ? nx : ny;
        if ((offBreadth <= 1e-6 && toward > 0) || (offBreadth > 1e-6 && toward < 0)) { nx = -nx; ny = -ny; }
        const pw2 = pLab.size.w, ph2 = pLab.size.asc + pLab.size.desc;
        const off = (Math.abs(nx) * pw2) / 2 + (Math.abs(ny) * ph2) / 2 + fsA * 0.25;
        add(`p${nn.id}`, pLab, [aPt[0] + dx * 0.62 + nx * off, aPt[1] + dy * 0.62 + ny * off]);
      });
      titleAt.push({ depth: (begin + end) / 2, breadth: 0 });
    }
    const endDepth = Math.max(0, ...pathsList.map((p) => fromMap.get(p.id) ?? 0));
    if (columnOn) {
      const gapC = fsA * (down ? 0.6 : 1.4);
      const nameRoom = Math.max(0, ...namesC.map(depthOf));
      pathsList.forEach((p, i) => {
        const b = breadth.get(p.id) ?? 0;
        const nn2 = namesC[i];
        const q = pathProbsC[i];
        if (nn2) add(`n${p.id}`, nn2, at(endDepth + gapC + depthOf(nn2) / 2, b));
        if (q) {
          const d2 = endDepth + gapC + (nn2 ? nameRoom + (down ? fsA * 0.45 : fsA * 1.2) : 0) + depthOf(q) / 2;
          add(`q${p.id}`, q, at(d2, b));
        }
      });
    }
    const minBreadth = Math.min(rootBreadth, ...labels.map((l) => (down ? l.cx - l.w / 2 : l.cy - l.h / 2)), ...branches.flatMap((l) => (down ? [l[0], l[2]] : [l[1], l[3]])), 0);
    titlesList.forEach((t, k) => {
      if (!t) return;
      add("", { text: stages[k].title.trim(), size: t }, at(titleAt[k]?.depth ?? 0, minBreadth - fsA * 0.8 - breadthOf({ size: t }) / 2));
    });
    return { labels, branches };
  }
  const rectOfL = (l: Lab, grow = 0) => ({ x0: l.cx - l.w / 2 - grow, y0: l.cy - l.h / 2 - grow, x1: l.cx + l.w / 2 + grow, y1: l.cy + l.h / 2 + grow });
  const meetsR = (a: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }) =>
    a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  function crossesL(l: [number, number, number, number], r: { x0: number; y0: number; x1: number; y1: number }): boolean {
    for (let i = 1; i < 24; i++) {
      const x = l[0] + ((l[2] - l[0]) * i) / 24;
      const y = l[1] + ((l[3] - l[1]) * i) / 24;
      if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true;
    }
    return false;
  }
  function clashes(gg: ReturnType<typeof layOut>): boolean {
    const boxes = gg.labels.map((l) => rectOfL(l, fsA * 0.08));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) if (meetsR(boxes[i], boxes[j])) return true;
      if (gg.labels[i].key.startsWith("p") && gg.branches.some((b) => crossesL(b, boxes[i]))) return true;
    }
    return false;
  }
  let laid = layOut(spacing);
  for (let i = 0; i < 14 && clashes(laid); i++) { spacing *= 1.12; laid = layOut(spacing); }
  const rectsAll = [...laid.labels.map((l) => rectOfL(l)), ...laid.branches.map((b) => ({ x0: Math.min(b[0], b[2]), y0: Math.min(b[1], b[3]), x1: Math.max(b[0], b[2]), y1: Math.max(b[1], b[3]) }))];
  if (!rectsAll.length) return g.ln(8, H / 2, W - 8, H / 2, { width: 1.6 });
  const bx0 = Math.min(...rectsAll.map((r) => r.x0)) - 6;
  const by0 = Math.min(...rectsAll.map((r) => r.y0)) - 6;
  const bw = Math.max(1, Math.max(...rectsAll.map((r) => r.x1)) - bx0 + 6);
  const bh = Math.max(1, Math.max(...rectsAll.map((r) => r.y1)) - by0 + 6);
  const scT = Math.min((W - 8) / bw, (H - 8) / bh);
  const TX = (x: number) => (x - bx0) * scT + 4;
  const TY = (y: number) => (y - by0) * scT + 4;
  const fsF = Math.max(6, fsA * scT);
  let out = "";
  for (const b of laid.branches) out += g.ln(TX(b[0]), TY(b[1]), TX(b[2]), TY(b[3]), { width: Math.max(1, 1.6 * scT) });
  for (const l of laid.labels) {
    const cx = TX(l.cx), cy = TY(l.cy);
    if (l.text) out += g.txt(cx, cy + ((l.asc - l.desc) / 2) * scT, l.text, { size: fsF });
    else {
      const by2 = cy + ((l.asc - l.desc) / 2) * scT;
      out += g.ln(cx - (l.w / 2) * scT, by2, cx + (l.w / 2) * scT, by2, { width: 1.5 });
    }
  }
  return out;
};

// ================= Pie Chart =================
const pieDefaults: Record<string, unknown> = {
  rows: [], values: "count", total: "", order: "typed", labels: "name", sectorLabels: [], look: "color",
  fills: [], keyAt: "none", centerDot: "auto", title: "", titleMode: "none", labelSize: "medium",
};
const PIE_LABEL_MODES = ["none", "name", "value", "percent", "angle", "fraction", "name-value", "name-percent", "name-angle", "name-fraction", "value-percent"];
const PIE_SECTOR_LABELS = [...PIE_LABEL_MODES, "blank", "letter"];
const PIE_ORDER: Record<string, string[]> = {
  color: FILL_ORDER.color, bw: [...FILL_ORDER.bw, "ink"], white: FILL_ORDER.white,
};
const gcdPie = (a: number, b: number): number => (b ? gcdPie(b, a % b) : a);
function fractionOfPie(v: number, total: number): { n: number; d: number } | null {
  if (!(total > 0) || v < 0 || !Number.isFinite(v) || !Number.isFinite(total) || v > 1e9 || total > 1e9) return null;
  const decimals = (x: number) => (Number.isInteger(x) ? 0 : (String(Number(x.toPrecision(12))).split(".")[1]?.length ?? 6));
  const scale = 10 ** Math.min(6, Math.max(decimals(v), decimals(total)));
  const nn = Math.round(v * scale), dd = Math.round(total * scale);
  if (!Number.isFinite(nn) || !Number.isFinite(dd)) return null;
  if (Math.abs(nn - v * scale) > 1e-6 || Math.abs(dd - total * scale) > 1e-6) return null;
  const gg = gcdPie(nn, dd) || 1;
  return nn / gg <= 9999 && dd / gg <= 9999 ? { n: nn / gg, d: dd / gg } : null;
}
const nicePie = (v: number): string => fmt(Math.round((Number.isFinite(v) ? v : 0) * 10) / 10);
const dirPie = (deg: number): [number, number] => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)];
const pieRender: Render = (s, W, H, pal) => {
  const g = gfx(pal, W, H);
  const scaleL = labelScale(s.labelSize);
  const rowsClean = cleanRows(s.rows, 1);
  const valuesKind = oneOf(s.values, ["count", "percent", "degrees"] as const, "count");
  const orderKind = oneOf(s.order, ["typed", "largest"] as const, "typed");
  const labelsKind = oneOf(s.labels, PIE_LABEL_MODES as readonly string[], "name") as string;
  const look = oneOf(s.look, ["color", "bw", "white"] as const, "color");
  const keyAt = oneOf(s.keyAt, ["none", "right", "below"] as const, "none");
  const centerDotKind = oneOf(s.centerDot, ["auto", "on", "off"] as const, "auto");
  const sectorLabelsRaw: unknown[] = Array.isArray(s.sectorLabels) ? s.sectorLabels.slice(0, 512) : [];
  const fillsRaw: unknown[] = Array.isArray(s.fills) ? s.fills.slice(0, 512) : [];
  const sectorLabelAt = (i: number): string => (typeof sectorLabelsRaw[i] === "string" && has(Object.fromEntries(PIE_SECTOR_LABELS.map((k) => [k, 1])), sectorLabelsRaw[i]) ? (sectorLabelsRaw[i] as string) : "");
  const fillPickedAt = (i: number): string => (typeof fillsRaw[i] === "string" && has(FILLS_OBJ, fillsRaw[i]) ? (fillsRaw[i] as string) : "");
  // read pie
  type Part = {
    row: number; rowIdx: number; name: string; typed: string; value: number | null;
    angle: number | null; percent: number | null; fraction: { n: number; d: number } | null; label: string; fill: string;
  };
  const filledIdxs = rowsClean.flatMap((r, i) => (filledRows([r]).length ? [i] : []));
  let parts: Part[] = filledIdxs.map((i, k) => {
    const r = rowsClean[i];
    const typed = r.cells[0]?.value.trim() ?? "";
    const rd = readValue(typed);
    const value = rd.value !== null && rd.value >= 0 ? rd.value : null;
    return { row: k, rowIdx: i, name: r.name.trim(), typed, value, angle: null, percent: null, fraction: null, label: sectorLabelAt(i), fill: fillPickedAt(i) };
  });
  if (parts.length > 12) parts = parts.slice(0, 12);
  const sum = parts.reduce((t, p) => t + (p.value ?? 0), 0);
  let whole = valuesKind === "percent" ? 100 : valuesKind === "degrees" ? 360 : sum;
  if (valuesKind === "count") {
    const totalRaw = strS(s.total, "", 400);
    if (totalRaw.trim()) {
      const tv = readValue(totalRaw).value;
      if (tv !== null && tv > 0 && tv >= sum - 1e-9) whole = tv;
    }
  }
  const over = sum > whole + 1e-9;
  const ofWhole = over ? sum : whole;
  for (const p of parts) {
    if (p.value === null || !(ofWhole > 0)) continue;
    p.angle = cleanN((p.value / ofWhole) * 360);
    p.percent = cleanN((p.value / ofWhole) * 100);
    p.fraction = fractionOfPie(p.value, ofWhole);
  }
  const drawnParts = parts.filter((p) => p.angle !== null && p.angle > 1e-9);
  const drawnOrdered = orderKind === "largest" ? [...drawnParts].sort((a, b) => (b.value ?? 0) - (a.value ?? 0)) : [...drawnParts];
  const undrawn = parts.filter((p) => !drawnOrdered.includes(p));
  const gapDeg = ofWhole > 0 ? Math.max(0, 360 - drawnOrdered.reduce((t, p) => t + (p.angle ?? 0), 0)) : 360;
  // abstract layout
  const R = 150;
  const fsA = 14 * scaleL;
  const lineH = fsA * 1.2;
  const blankW = fsA * 3.2;
  const DOTR = 3.5;
  const turn = PIE_ORDER[look] ?? PIE_ORDER.color;
  type PaintT = { fill: string; tint: boolean };
  const fillFor = new Map<Part, PaintT>();
  [...drawnOrdered, ...undrawn].forEach((p, i) => {
    fillFor.set(p, p.fill ? { fill: fillOf(look, i, p.fill), tint: false } : { fill: turn[i % turn.length], tint: look === "color" && i >= turn.length });
  });
  const nn2 = drawnOrdered.length;
  if (nn2 > 2 && look !== "white" && !drawnOrdered[nn2 - 1].fill) {
    const lastP = fillFor.get(drawnOrdered[nn2 - 1])!;
    const firstP = fillFor.get(drawnOrdered[0])!;
    const prevP = fillFor.get(drawnOrdered[nn2 - 2])!;
    if (lastP.fill === firstP.fill && lastP.tint === firstP.tint) {
      const avoid = [firstP, prevP];
      const cand = turn.find((f) => !avoid.some((a) => a.fill === f && a.tint === lastP.tint)) ?? turn[0];
      fillFor.set(drawnOrdered[nn2 - 1], { fill: cand, tint: lastP.tint });
    }
  }
  const LETTERS_P = ["x", "y", "z", "a", "b", "c", "d", "e", "f", "g", "h", "k"];
  let letterCount = 0;
  let atDeg = 0;
  const sectors = drawnOrdered.map((p) => {
    const frm = atDeg;
    const to = Math.min(360, cleanN(atDeg + (p.angle ?? 0)));
    atDeg = to;
    return { part: p, from: frm, to, paint: fillFor.get(p)!, letter: p.label === "letter" ? LETTERS_P[letterCount++ % LETTERS_P.length] : null };
  });
  const emptySector = gapDeg > 1e-6 && nn2 ? { from: 360 - gapDeg, to: 360 } : null;
  const blankCircle = nn2 === 0;
  const centerDot = centerDotKind === "on" || (centerDotKind === "auto" && (!!emptySector || sectors.some((t) => t.letter || t.part.label === "blank")));
  const clearOf = centerDot ? DOTR + 8 : 0;
  // label lines
  type LLine = { text: string; blank: boolean };
  const readModePie = (p: Part, mode: string) => {
    const own = p.label && PIE_LABEL_MODES.includes(p.label) ? p.label : mode;
    const mparts = own === "none" ? [] : own.split("-");
    const numbers = mparts.filter((x) => x !== "name");
    const unitOf = (x: string) => (x === "angle" ? "°" : x === "percent" ? "%" : x === "value" ? (valuesKind === "percent" ? "%" : valuesKind === "degrees" ? "°" : "") : "");
    const numberText = (x: string) => {
      if (x === "value") return p.typed + unitOf("value");
      if (x === "percent") return `${nicePie(p.percent ?? 0)}%`;
      if (x === "angle") return `${nicePie(p.angle ?? 0)}°`;
      return p.fraction ? `${p.fraction.n}/${p.fraction.d}` : fmt(Math.round(((p.percent ?? 0)) * 10) / 1000);
    };
    const nums = numbers.map(numberText);
    const line = nums.length > 1 ? `${nums[0]} (${nums[1]})` : (nums[0] ?? "");
    return { name: mparts.includes("name") ? p.name : "", numbers, line, unitOf };
  };
  const labelLinesPie = (p: Part, letter: string | null): LLine[] => {
    const rm = readModePie(p, labelsKind);
    const nameLines: LLine[] = rm.name ? [{ text: rm.name, blank: false }] : [];
    if (p.label === "blank") return rm.numbers.length ? [...nameLines, { text: "", blank: true }] : [{ text: "", blank: true }];
    if (p.label === "letter") return [...nameLines, { text: `${letter ?? "x"}${rm.numbers.length ? rm.unitOf(rm.numbers[0]) : "°"}`, blank: false }];
    return rm.numbers.length ? [...nameLines, { text: rm.line, blank: false }] : nameLines;
  };
  const widthOfLine = (l: LLine) => estW(l.text, fsA) + (l.blank ? (l.text ? fsA * 0.3 : 0) + blankW : 0);
  const sizeOfLines = (lines: LLine[]) => {
    const widths = lines.map(widthOfLine);
    return { widths, w: lines.length ? Math.max(...widths) : 0, h: lines.length ? (lines.length - 1) * lineH + fsA * 1.08 : 0 };
  };
  type BoxB = { x0: number; y0: number; x1: number; y1: number };
  const boxAt = (x: number, y: number, w: number, h: number): BoxB => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 });
  const overlapsB = (a: BoxB, b: BoxB) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const growB = (b: BoxB, by: number): BoxB => ({ x0: b.x0 - by, y0: b.y0 - by, x1: b.x1 + by, y1: b.y1 + by });
  const farthestB = (b: BoxB) => Math.hypot(Math.max(-b.x0, b.x1), Math.max(-b.y0, b.y1));
  const nearestB = (b: BoxB) => Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.y0, Math.min(0, b.y1)));
  const segRect = (x1: number, y1: number, x2: number, y2: number, b: BoxB): boolean => {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1, dy = y2 - y1;
    const ps = [-dx, dx, -dy, dy], qs = [x1 - b.x0, b.x1 - x1, y1 - b.y0, b.y1 - y1];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(ps[i]) < 1e-15) { if (qs[i] < 0) return false; }
      else {
        const r = qs[i] / ps[i];
        if (ps[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
        else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
    }
    return t0 <= t1;
  };
  const placedBoxes: BoxB[] = [];
  if (centerDot) placedBoxes.push(boxAt(0, 0, (DOTR + 3) * 2, (DOTR + 3) * 2));
  type LabelT = { lines: LLine[]; widths: number[]; x: number; y: number; w: number; h: number; box: BoxB; inside: boolean; white: boolean; leader: Array<[number, number]> | null; sector: number };
  const labelsOut: LabelT[] = [];
  const outsideList: Array<{ i: number; lines: LLine[]; widths: number[]; w: number; h: number; mid: number }> = [];
  const MARGINP = 4;
  sectors.forEach((t, i) => {
    const lines = labelLinesPie(t.part, t.letter);
    if (!lines.length) return;
    const sz = sizeOfLines(lines);
    const whole = t.to - t.from > 359.999;
    const near = whole ? clearOf + 4 : Math.max(clearOf + 4, R * 0.3);
    const far = whole ? R * 0.75 : R - MARGINP;
    const midDir = dirPie((t.from + t.to) / 2);
    const rays = whole ? [] : [t.from, t.to].map((a) => { const d = dirPie(a); return [0, 0, d[0] * R, d[1] * R] as [number, number, number, number]; });
    const stepsR: number[] = [];
    for (let r = near; r <= far + 1e-9; r += 3) stepsR.push(r);
    const ideal = (near + far) / 2;
    stepsR.sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal));
    let spot: LabelT | null = null;
    for (const r of stepsR) {
      const bx = boxAt(midDir[0] * r, midDir[1] * r, sz.w, sz.h);
      if (farthestB(bx) > R - MARGINP) continue;
      if (nearestB(bx) < Math.max(near - 3, clearOf)) continue;
      const room = growB(bx, MARGINP);
      if (rays.some((ray) => segRect(ray[0], ray[1], ray[2], ray[3], room))) continue;
      if (placedBoxes.some((b) => overlapsB(growB(b, 2), bx))) continue;
      placedBoxes.push(bx);
      spot = { lines, widths: sz.widths, x: midDir[0] * r, y: midDir[1] * r, w: sz.w, h: sz.h, box: bx, inside: true, white: isDarkFill(t.paint.fill) && !t.paint.tint, leader: null, sector: i };
      break;
    }
    if (spot) { labelsOut.push(spot); return; }
    const one: LLine[] = [{ text: lines.map((l) => l.text).filter(Boolean).join(" "), blank: lines.some((l) => l.blank) }];
    const sz1 = sizeOfLines(one);
    outsideList.push({ i, lines: one, widths: sz1.widths, w: sz1.w, h: sz1.h, mid: (t.from + t.to) / 2 });
  });
  const outsideAt = (aDeg: number, midDeg: number, wdt: number, hgt: number) => {
    const u = dirPie(aDeg);
    const mDir = dirPie(midDeg);
    const ring = R + 8 * 0.6;
    const fromP: [number, number] = [mDir[0] * (R - 4), mDir[1] * (R - 4)];
    const elbow: [number, number] = [mDir[0] * ring, mDir[1] * ring];
    let rOut = R + 8;
    let box = boxAt(u[0] * rOut + (u[0] * wdt) / 2, u[1] * rOut + (u[1] * hgt) / 2, wdt, hgt);
    let guard = 0;
    while (nearestB(box) < R + 8 && guard++ < 60) { rOut += 2; box = boxAt(u[0] * rOut + (u[0] * wdt) / 2, u[1] * rOut + (u[1] * hgt) / 2, wdt, hgt); }
    const nearP: [number, number] = [clamp(elbow[0], box.x0 - 2, box.x1 + 2), clamp(elbow[1], box.y0 - 2, box.y1 + 2)];
    const leader: Array<[number, number]> = Math.hypot(nearP[0] - elbow[0], nearP[1] - elbow[1]) > 2 ? [fromP, elbow, nearP] : [fromP, nearP];
    return { box, leader };
  };
  const angles = outsideList.map((o) => o.mid);
  const beforeP = (a: number, b: number) => (((b - a) % 360) + 360) % 360 < 180;
  for (let round = 0; round < 300; round++) {
    const placedNow = outsideList.map((o, k) => outsideAt(angles[k], o.mid, o.w, o.h));
    let moved = false;
    for (let j = 0; j < outsideList.length; j++) for (let k = j + 1; k < outsideList.length; k++) {
      if (!overlapsB(growB(placedNow[j].box, 4), placedNow[k].box)) continue;
      const [aIdx, bIdx] = beforeP(angles[j], angles[k]) ? [j, k] : [k, j];
      angles[aIdx] -= 0.5; angles[bIdx] += 0.5;
      moved = true;
    }
    if (!moved) break;
  }
  outsideList.forEach((o, k) => {
    const { box, leader } = outsideAt(angles[k], o.mid, o.w, o.h);
    labelsOut.push({ lines: o.lines, widths: o.widths, x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2, w: o.w, h: o.h, box, inside: false, white: false, leader, sector: o.i });
  });
  labelsOut.sort((a, b) => a.sector - b.sector);
  // bounds + key + title (abstract)
  const allBoxes: BoxB[] = [...labelsOut.map((l) => l.box), { x0: -R - 1, y0: -R - 1, x1: R + 1, y1: R + 1 }];
  let bx0 = Math.min(...allBoxes.map((b) => b.x0)), bx1 = Math.max(...allBoxes.map((b) => b.x1));
  let by0 = Math.min(...allBoxes.map((b) => b.y0)), by1 = Math.max(...allBoxes.map((b) => b.y1));
  type KeyItem = { x: number; y: number; size: number; tx: number; ty: number; text: string; fill: string; tint: boolean };
  let keyItems: KeyItem[] = [];
  let keyOrigin: [number, number] = [0, 0];
  if (keyAt !== "none" && parts.length) {
    const orderP = [...drawnOrdered, ...undrawn];
    const entries = orderP.map((p) => ({ text: p.name || `Category ${p.row + 1}`, paint: fillFor.get(p)! }));
    const swS = Math.round(fsA * 1.05);
    if (keyAt === "right") {
      const rowH = Math.max(swS, fsA) + fsA * 0.55;
      let kw = 0;
      entries.forEach((e, j) => {
        const tx = swS + fsA * 0.5;
        kw = Math.max(kw, tx + estW(e.text, fsA));
        keyItems.push({ x: 0, y: j * rowH, size: swS, tx, ty: j * rowH + swS / 2 + fsA * 0.36, text: e.text, fill: e.paint.fill, tint: e.paint.tint });
      });
      const kh = entries.length * rowH - (rowH - swS);
      keyOrigin = [bx1 + fsA * 1.6, -kh / 2];
      bx1 = keyOrigin[0] + kw;
      by0 = Math.min(by0, keyOrigin[1]); by1 = Math.max(by1, keyOrigin[1] + kh);
    } else {
      const maxW = Math.max(bx1 - bx0, fsA * 16);
      const rowH = Math.max(swS, fsA) + fsA * 0.55;
      let xx = 0, yy = 0, kw = 0;
      entries.forEach((e) => {
        const wdt = swS + fsA * 0.5 + estW(e.text, fsA);
        if (xx > 0 && xx + wdt > maxW) { xx = 0; yy += rowH; }
        keyItems.push({ x: xx, y: yy, size: swS, tx: xx + swS + fsA * 0.5, ty: yy + swS / 2 + fsA * 0.36, text: e.text, fill: e.paint.fill, tint: e.paint.tint });
        kw = Math.max(kw, xx + wdt);
        xx += wdt + fsA * 1.6;
      });
      const kh = entries.length ? yy + rowH - (rowH - swS) : 0;
      keyOrigin = [(bx0 + bx1) / 2 - kw / 2, by1 + fsA * 1.2];
      bx0 = Math.min(bx0, keyOrigin[0]); bx1 = Math.max(bx1, keyOrigin[0] + kw);
      by1 = keyOrigin[1] + kh;
    }
  }
  const titleW2 = wordsOf(s, pieDefaults, "title", 400);
  const titleFsA = fsA * 1.6;
  let titleBox: { x: number; y: number; text: string } | null = null;
  let titleBlankBox: { x1: number; x2: number; y: number } | null = null;
  if (titleW2.mode !== "none") {
    const tText = titleW2.mode === "text" ? titleW2.text.trim() : "";
    const wdt = tText ? estW(tText, titleFsA) : Math.min(260, bx1 - bx0);
    const midX = (bx0 + bx1) / 2;
    const yT = by0 - titleFsA * 0.75;
    if (tText) titleBox = { x: midX, y: yT, text: tText };
    else titleBlankBox = { x1: midX - wdt / 2, x2: midX + wdt / 2, y: yT };
    bx0 = Math.min(bx0, midX - wdt / 2); bx1 = Math.max(bx1, midX + wdt / 2);
    by0 = yT - titleFsA * 0.9;
  }
  const PADP = 14;
  const bwAll = Math.max(1, bx1 - bx0), bhAll = Math.max(1, by1 - by0);
  const scP = Math.min((W - PADP * 2) / bwAll, (H - PADP * 2) / bhAll);
  const cxF = PADP + (bx0 * -1) * scP + ((W - PADP * 2) - bwAll * scP) / 2;
  const cyF = PADP + (by0 * -1) * scP + ((H - PADP * 2) - bhAll * scP) / 2;
  const Rf = R * scP;
  const fsF = Math.max(6, fsA * scP);
  const lineHF = lineH * scP;
  const blankWF = blankW * scP;
  const TXp = (x: number) => cxF + x * scP;
  const TYp = (y: number) => cyF + y * scP;
  const sectorPathF = (frm: number, to: number): string => {
    const d1 = dirPie(frm), d2 = dirPie(to);
    const aPt: [number, number] = [cxF + d1[0] * Rf, cyF + d1[1] * Rf];
    const bPt: [number, number] = [cxF + d2[0] * Rf, cyF + d2[1] * Rf];
    const large = to - frm > 180 ? 1 : 0;
    return `M${fq(cxF)} ${fq(cyF)}L${fq(aPt[0])} ${fq(aPt[1])}A${fq(Rf)} ${fq(Rf)} 0 ${large} 1 ${fq(bPt[0])} ${fq(bPt[1])}Z`;
  };
  const inSector = (frm: number, to: number) => (xx: number, yy: number) => {
    const dx = xx - cxF, dy = yy - cyF;
    if (Math.hypot(dx, dy) > Rf) return false;
    let ang = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (ang < 0) ang += 360;
    const sweep = ((to - frm) % 360 + 360) % 360;
    const rel = (((ang - frm) % 360) + 360) % 360;
    return sweep >= 359.999 ? true : rel <= sweep;
  };
  let out = "";
  sectors.forEach((t, i) => {
    const whole = t.to - t.from > 359.999;
    if (whole) out += filledPath(g, pal, `M${fq(cxF - Rf)} ${fq(cyF)}A${fq(Rf)} ${fq(Rf)} 0 1 1 ${fq(cxF + Rf)} ${fq(cyF)}A${fq(Rf)} ${fq(Rf)} 0 1 1 ${fq(cxF - Rf)} ${fq(cyF)}Z`,
      [cxF - Rf, cyF - Rf, cxF + Rf, cyF + Rf], () => true, t.paint.fill, i, look, t.paint.tint);
    else out += filledPath(g, pal, sectorPathF(t.from, t.to), [cxF - Rf, cyF - Rf, cxF + Rf, cyF + Rf], inSector(t.from, t.to), t.paint.fill, i, look, t.paint.tint);
  });
  if (emptySector) {
    const d = sectorPathF(emptySector.from, emptySector.to);
    out += g.path(d, { fill: pal.mode === "print" ? "#ffffff" : "none", stroke: pal.ink, width: 1.5 }) + (pal.shaded ? hatch(g, pal, [cxF - Rf, cyF - Rf, cxF + Rf, cyF + Rf], inSector(emptySector.from, emptySector.to), "diag") : "");
  } else if (blankCircle) {
    out += g.circ(cxF, cyF, Rf, { fill: pal.mode === "print" ? "#ffffff" : "none", stroke: pal.ink, width: 1.5 }) + (pal.shaded ? hatch(g, pal, [cxF - Rf, cyF - Rf, cxF + Rf, cyF + Rf], inSector(0, 360), "diag") : "");
    out += g.ln(cxF, cyF, cxF, cyF - Rf, { width: 1.5 });
  }
  if (!blankCircle && !sectors.some((t) => t.to - t.from > 359.999) && look !== "color") {
    out += g.circ(cxF, cyF, Rf, { fill: "none", stroke: pal.ink, width: 1.5 });
  }
  if (centerDot) out += g.circ(cxF, cyF, DOTR * scP, { fill: pal.ink });
  for (const l of labelsOut) {
    if (l.leader) out += g.poly(l.leader.map((p) => [TXp(p[0]), TYp(p[1])] as [number, number]), { width: 1.2 });
  }
  for (const l of labelsOut) {
    const paint = l.white && pal.mode !== "print" ? "#ffffff" : pal.ink;
    const cxL = TXp(l.x);
    const topY = TYp(l.y - l.h / 2);
    l.lines.forEach((line, k) => {
      const baseY = topY + fsF * 0.78 + k * lineHF;
      if (line.text) out += g.txt(cxL, baseY, line.text, { size: fsF, bold: true, paint });
      if (line.blank) {
        const tw = estW(line.text, fsA) * scP;
        const bx1 = cxL + tw / 2 + (line.text ? fsA * 0.3 * scP : 0);
        out += g.ln(bx1, baseY - 2, bx1 + blankWF, baseY - 2, { paint: l.white && pal.mode !== "print" ? "#ffffff" : pal.ink, width: 1.5 });
      }
    });
  }
  for (const it of keyItems) {
    const kx = TXp(keyOrigin[0] + it.x);
    const ky = TYp(keyOrigin[1] + it.y);
    const sz = it.size * scP;
    out += filledRect(g, pal, kx, ky, sz, sz, it.fill, 0, look, it.tint);
    out += g.txt(TXp(keyOrigin[0] + it.tx), TYp(keyOrigin[1] + it.ty - fsA * 0.36) + fsF * 0.36, it.text, { anchor: "start", size: fsF, bold: true });
  }
  if (titleBox) out += g.txt(TXp(titleBox.x), TYp(titleBox.y), titleBox.text, { size: Math.max(6, titleFsA * scP), bold: true });
  else if (titleBlankBox) out += g.ln(TXp(titleBlankBox.x1), TYp(titleBlankBox.y), TXp(titleBlankBox.x2), TYp(titleBlankBox.y), { width: 1.5 });
  return out;
};

export const MATHEMATICS_STATS_FIGURES: StemFigureRendererDef[] = [
  { type: "mathematics_box_plot", subject: "mathematics", label: "Box Plot", defaults: boxDefaults, width: 640, height: 260, render: boxRender },
  { type: "mathematics_dot_plot", subject: "mathematics", label: "Dot Plot", defaults: dotDefaults, width: 640, height: 280, render: dotRender },
  { type: "mathematics_scatter_plot", subject: "mathematics", label: "Scatter Plot", defaults: scatterDefaults, width: 520, height: 400, render: scatterRender },
  { type: "mathematics_bar_graph", subject: "mathematics", label: "Bar Graph", defaults: barDefaults, width: 560, height: 360, render: barRender },
  { type: "mathematics_stem_and_leaf", subject: "mathematics", label: "Stem-and-Leaf Plot", defaults: stemDefaults, width: 480, height: 320, render: stemRender },
  { type: "mathematics_cumulative_frequency", subject: "mathematics", label: "Cumulative Frequency Graph", defaults: cumDefaults, width: 560, height: 380, render: cumRender },
  { type: "mathematics_two_way_table", subject: "mathematics", label: "Two-Way Table", defaults: twoDefaults, width: 520, height: 320, render: twoRender },
  { type: "mathematics_histogram", subject: "mathematics", label: "Histogram", defaults: histDefaults, width: 560, height: 380, render: histRender },
  { type: "mathematics_normal_curve", subject: "mathematics", label: "Normal Curve", defaults: normalDefaults, width: 600, height: 300, render: normalRender },
  { type: "mathematics_venn_diagram", subject: "mathematics", label: "Venn Diagram", defaults: vennDefaults, width: 560, height: 420, render: vennRender },
  { type: "mathematics_tree_diagram", subject: "mathematics", label: "Tree Diagram", defaults: treeDefaults, width: 640, height: 360, render: treeRender },
  { type: "mathematics_pie_chart", subject: "mathematics", label: "Pie Chart", defaults: pieDefaults, width: 480, height: 480, render: pieRender },
];
