// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, label, lineEl, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Words = { text: string; mode: string };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const MODES = ["text", "blank", "none"] as const;
const FAR = 100;
const SHIFT_SHARE: Record<string, number> = { small: 0.12, medium: 0.2, large: 0.28 };
// Validate enum-ish settings before plain-object lookup so "__proto__"/"constructor" can't leak prototype values (NaN).
const shiftShareOf = (v: unknown): number => SHIFT_SHARE[oneOf(v, ["small", "medium", "large"], "medium")] ?? 0.2;
const ARROWS_AT: Record<number, number[]> = { 0: [], 1: [0.2], 2: [0.2, 0.8], 3: [0.15, 0.5, 0.85] };

const strVal = (v: unknown, fallback: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fallback);
const boolVal = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const nth = (k: number, from: unknown) => k - 1 + (from === "0" ? 0 : 1);
const wordsFrom = (s: S, d: Record<string, unknown>, key: string, max = 40): Words => ({
  text: strVal(s[key], typeof d[key] === "string" ? (d[key] as string) : "", max),
  mode: oneOf(s[`${key}Mode`], MODES, (d[`${key}Mode`] as (typeof MODES)[number]) ?? "text"),
});
const shows = (w: Words | undefined): w is Words => !!w && (w.mode === "blank" || (w.mode === "text" && !!w.text.trim()));
function numbered(w: Words, k: number, from: unknown): Words {
  if (w.mode !== "text" || !w.text.trim() || !k) return w;
  const t = w.text.trim();
  const n = nth(k, from);
  const braced = t.match(/^(.*)_\{([^}]*)\}$/);
  if (braced) return { ...w, text: `${braced[1]}_{${braced[2]}${n}}` };
  const one = t.match(/^(.*)_(.)$/u);
  if (one) return { ...w, text: `${one[1]}_{${one[2]}${n}}` };
  return { ...w, text: `${t}_${n}` };
}
const namedVal = (w: Words, k: number, style: unknown, from: unknown): Words => {
  if (w.mode !== "text" || !w.text.trim()) return w;
  if (k) return numbered(w, k, from);
  return { ...w, text: style === "star" ? `${w.text.trim()}*` : `${w.text.trim()}_e` };
};
const expandLabels = (entries: Record<string, string | [string, string]>): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(entries)) {
    const [txt, mode] = Array.isArray(v) ? v : [v, "text"];
    out[k] = txt;
    out[`${k}Mode`] = mode;
  }
  return out;
};
const lookDefaults = (xTitle: string, yTitle: string, range: Record<string, string>, extra: Record<string, unknown> = {}) => ({
  look: "schematic", ink: "color", gridlines: true,
  xFrom: range.xFrom, xTo: range.xTo, xStep: range.xStep, yFrom: range.yFrom, yTo: range.yTo, yStep: range.yStep,
  xEvery: 1, yEvery: 1, title: "", titleMode: "none",
  xTitle, xTitleMode: "text", yTitle, yTitleMode: "text",
  xLabel: "", xLabelMode: "none", yLabel: "", yLabelMode: "none",
  xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none", minor: 0, labelSize: "medium",
  ...extra,
});

// ---- curve utilities (ported from upstream graph/curves.ts, fit.ts, smooth.ts) ----
const lineThrough = (a: Pt, b: Pt, box: { x0: number; x1: number; y0: number; y1: number }): Pt[] => {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dx) < 1e-12) return [{ x: a.x, y: box.y0 }, { x: a.x, y: box.y1 }];
  const m = dy / dx, at = (x: number) => ({ x, y: a.y + m * (x - a.x) });
  return [at(box.x0), at(box.x1)];
};
const graphOf = (f: (x: number) => number, x0: number, x1: number, n = 120): Pt[] => {
  const out: Pt[] = [];
  for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = f(x); if (Number.isFinite(y)) out.push({ x, y }); }
  return out;
};
const bowed = (X: number, Y: number, n: number, samples = 120): Pt[] => {
  const out: Pt[] = [];
  for (let k = 0; k <= samples; k++) { const t = ((Math.PI / 2) * k) / samples; out.push({ x: X * Math.pow(Math.sin(t), 2 / n), y: Y * Math.pow(Math.cos(t), 2 / n) }); }
  return out;
};
const shiftedCurve = (c: Pt[], dx: number, dy: number): Pt[] => c.map((p) => ({ x: p.x + dx, y: p.y + dy }));
function segCross(a: Pt, b: Pt, c: Pt, d: Pt): number | null {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  return t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? t : null;
}
const intersect = (a: Pt[], b: Pt[]): Pt | null => {
  for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
    const t = segCross(a[i - 1], a[i], b[j - 1], b[j]);
    if (t !== null) return { x: a[i - 1].x + (a[i].x - a[i - 1].x) * t, y: a[i - 1].y + (a[i].y - a[i - 1].y) * t };
  }
  return null;
};
function yAt(c: Pt[], x: number): number | null {
  for (let i = 1; i < c.length; i++) {
    const a = c[i - 1], b = c[i];
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    if (a.x === x) return a.y;
  }
  return c.length && c[c.length - 1].x === x ? c[c.length - 1].y : null;
}
const xAt = (c: Pt[], y: number): number | null => yAt(c.map((p) => ({ x: p.y, y: p.x })), y);
function alongCurve(c: Pt[], t: number): Pt {
  const total = c.reduce((sum, p, k) => (k ? sum + Math.hypot(p.x - c[k - 1].x, p.y - c[k - 1].y) : 0), 0);
  let left = clamp(t, 0, 1) * total;
  for (let k = 1; k < c.length; k++) {
    const len = Math.hypot(c[k].x - c[k - 1].x, c[k].y - c[k - 1].y);
    if (left <= len || k === c.length - 1) { const f = len ? Math.min(1, left / len) : 0; return { x: c[k - 1].x + (c[k].x - c[k - 1].x) * f, y: c[k - 1].y + (c[k].y - c[k - 1].y) * f }; }
    left -= len;
  }
  return c[0] ?? { x: 0, y: 0 };
}
function smoothThrough(ptsIn: Pt[], by: "x" | "y" = "x", perGap = 16): Pt[] {
  const other = by === "x" ? "y" : "x";
  const sorted = [...ptsIn].sort((a, b) => a[by] - b[by]).filter((p, k, all) => k === 0 || p[by] !== all[k - 1][by]);
  const n = sorted.length;
  if (n < 3) return sorted;
  const t = sorted.map((p) => p[by]), v = sorted.map((p) => p[other]);
  const h = t.slice(1).map((x, k) => x - t[k]), d = h.map((hk, k) => (v[k + 1] - v[k]) / hk);
  const m = t.map((_, k) => {
    if (k === 0 || k === n - 1) return 0;
    const [d0, d1] = [d[k - 1], d[k]];
    if (d0 * d1 <= 0) return 0;
    const [h0, h1] = [h[k - 1], h[k]];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  });
  const end = (h0: number, h1: number, d0: number, d1: number) => {
    const s2 = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (Math.sign(s2) !== Math.sign(d0)) return 0;
    if (Math.sign(d0) !== Math.sign(d1) && Math.abs(s2) > Math.abs(3 * d0)) return 3 * d0;
    return s2;
  };
  m[0] = end(h[0], h[1], d[0], d[1]);
  m[n - 1] = end(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
  const out: Pt[] = [];
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < perGap; j++) {
    const s3v = j / perGap, s2v = s3v * s3v, s3 = s2v * s3v;
    const value = (2 * s3 - 3 * s2v + 1) * v[k] + (s3 - 2 * s2v + s3v) * h[k] * m[k] + (-2 * s3 + 3 * s2v) * v[k + 1] + (s3 - s2v) * h[k] * m[k + 1];
    const at = t[k] + s3v * h[k];
    out.push(by === "x" ? { x: at, y: value } : { x: value, y: at });
  }
  out.push(sorted[n - 1]);
  return out;
}
function niceAxis(loIn: number, hiIn: number, target = 10) {
  const lo = Number.isFinite(loIn) ? loIn : 0;
  const hi = Number.isFinite(hiIn) && hiIn > lo ? hiIn : lo + 10;
  const span = hi - lo;
  let best: { score: number; from: number; step: number; blocks: number } | null = null;
  const e0 = Math.floor(Math.log10(span / target));
  for (let e = e0 - 1; e <= e0 + 1; e++) for (const mm of [1, 2, 2.5, 5]) {
    const step = Number((mm * 10 ** e).toPrecision(12));
    const from = Math.floor(lo / step + 1e-9) * step;
    const blocks = Math.max(1, Math.ceil((hi - from) / step - 1e-9));
    if (blocks < 4 || blocks > 40) continue;
    const score = Math.abs(blocks - target) + (mm === 2.5 ? 1.5 : 0);
    if (!best || score < best.score) best = { score, from, step, blocks };
  }
  const b0 = best ?? { from: lo, step: span / target, blocks: target };
  const b = Number.isFinite(b0.from) && Number.isFinite(b0.step) && b0.step > 0 ? b0 : { from: lo, step: span / target, blocks: target };
  const nt = (v: number) => String(Number(v.toPrecision(12)));
  return { from: nt(b.from), to: nt(b.from + b.blocks * b.step), step: nt(b.step) };
}
const fitted = (x0: number, x1: number, y0: number, y1: number, blocks = 10) => {
  const x = niceAxis(x0, x1, blocks), y = niceAxis(y0, y1, blocks);
  return { xFrom: x.from, xTo: x.to, xStep: x.step, yFrom: y.from, yTo: y.to, yStep: y.step };
};
const fmtNum = (v: number) => {
  const t = String(Number(v.toPrecision(10)));
  return t.replace(/^-?\d{4,}/, (m2) => m2.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
};
type AxisRange = { x0: number; x1: number; y0: number; y1: number; xStep: number; yStep: number };
type DataBox = { x0: number; x1: number; y0: number; y1: number };
function parseAxis(s: S, d: Record<string, unknown>, fitRange?: Record<string, string>): AxisRange {
  const src: Record<string, unknown> = fitRange ?? s;
  const rd = (key: string, fbKey: string) => {
    const raw = src === s ? s[key] : src[key];
    const txt = typeof raw === "string" ? raw : typeof d[fbKey] === "string" ? (d[fbKey] as string) : "";
    const v = Number(txt);
    return Number.isFinite(v) ? v : Number(d[fbKey]);
  };
  const mk = (from: number, to: number, step: number, fbFrom: number, fbTo: number, fbStep: number) => {
    if (!(to > from) || !(step > 0) || !Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step)) return { a: fbFrom, b: fbTo, step: fbStep };
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return { a: from, b: from + blocks * step, step };
  };
  const X = mk(rd("xFrom", "xFrom"), rd("xTo", "xTo"), rd("xStep", "xStep"), Number(d.xFrom), Number(d.xTo), Number(d.xStep));
  const Y = mk(rd("yFrom", "yFrom"), rd("yTo", "yTo"), rd("yStep", "yStep"), Number(d.yFrom), Number(d.yTo), Number(d.yStep));
  return { x0: X.a, x1: X.b, y0: Y.a, y1: Y.b, xStep: X.step, yStep: Y.step };
}
const paintChunk = (kind: "fill" | "stroke", paint: string) =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const estW = (txt: string, size: number) => txt.length * size * 0.56 + 4;

// Clipping a polyline to a data box (Liang-Barsky per segment), returning runs.
function clipRuns(pts: Pt[], box: { x0: number; x1: number; y0: number; y1: number }): Pt[][] {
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
}
function clipPoly(poly: Pt[], box: { x0: number; x1: number; y0: number; y1: number }): Pt[] {
  let out = poly;
  const edges: Array<(p: Pt) => number> = [
    (p) => p.x - box.x0, (p) => box.x1 - p.x, (p) => p.y - box.y0, (p) => box.y1 - p.y,
  ];
  const inter = (a: Pt, b: Pt, edge: number): Pt => {
    const da = [a.x - box.x0, box.x1 - a.x, a.y - box.y0, box.y1 - a.y][edge];
    const db = [b.x - box.x0, box.x1 - b.x, b.y - box.y0, box.y1 - b.y][edge];
    const t = da / (da - db || 1e-30);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  for (let e = 0; e < 4 && out.length; e++) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      const ci = edges[e](cur), pi = edges[e](prev);
      if (ci >= 0) { if (pi < 0) out.push(inter(prev, cur, e)); out.push(cur); }
      else if (pi >= 0) out.push(inter(prev, cur, e));
    }
  }
  return out;
}
const centroid = (poly: Pt[]): Pt => {
  let a = 0, cx = 0, cy = 0;
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k], q = poly[(k + 1) % poly.length];
    const cross = p.x * q.y - q.x * p.y;
    a += cross; cx += (p.x + q.x) * cross; cy += (p.y + q.y) * cross;
  }
  if (!poly.length || Math.abs(a) < 1e-12) return poly[0] ?? { x: 0, y: 0 };
  return { x: cx / (3 * a), y: cy / (3 * a) };
};
const betweenCurve = (c: Pt[], level: number, x0: number, x1: number): Pt[] => {
  const pts: Pt[] = [{ x: x0, y: level }];
  for (let k = 0; k <= 32; k++) { const x = x0 + ((x1 - x0) * k) / 32, y = yAt(c, x); if (y !== null) pts.push({ x, y }); }
  pts.push({ x: x1, y: level });
  return pts;
};

// ---- panel ----
interface PanelOpts {
  box: AxisRange; numeric: boolean; gridlines: boolean; xEvery: number; yEvery: number;
  title?: Words; xTitle?: Words; yTitle?: Words; labelScale?: number;
  sub?: { x: number; y: number; w: number; h: number };
  units?: { x?: string; y?: string };
}
class Panel {
  W: number; H: number; pal: StemFigurePalette; opts: PanelOpts;
  ox = 0; oy = 0; cw: number; ch: number;
  L = 40; T = 30; plotW = 0; plotH = 0; R = 52; B = 30;
  regions: string[] = []; guides: string[] = []; curves: string[] = []; arrows: string[] = [];
  points: string[] = []; labels: string[] = [];
  marksY: Array<{ at: number; w: Words }> = []; marksX: Array<{ at: number; w: Words }> = [];
  size: number;
  constructor(W: number, H: number, pal: StemFigurePalette, opts: PanelOpts) {
    this.W = W; this.H = H; this.pal = pal; this.opts = opts;
    this.ox = opts.sub?.x ?? 0; this.oy = opts.sub?.y ?? 0;
    this.cw = opts.sub?.w ?? W; this.ch = opts.sub?.h ?? H;
    this.L = clamp((opts.numeric ? 58 : 40) * (this.cw / Math.max(W, 1)) + (opts.sub && this.cw < W ? 14 : 0), 26, 90);
    if (!opts.sub) this.L = opts.numeric ? 60 : 44;
    this.T = opts.sub ? 26 : 32;
    this.R = opts.sub ? 30 : 52;
    // Extra bottom room when the x-title sits below the tick/marks rows (finish()).
    this.B = opts.numeric ? (shows(opts.xTitle) ? 56 : 38) : shows(opts.xTitle) ? 46 : 32;
    this.plotW = Math.max(40, this.cw - this.L - this.R);
    this.plotH = Math.max(36, this.ch - this.T - this.B);
    this.size = clamp(13 * (opts.labelScale ?? 1), 8, 22);
  }
  pix(p: Pt): Pt {
    const b = this.opts.box;
    return {
      x: this.ox + this.L + ((p.x - b.x0) / (b.x1 - b.x0 || 1)) * this.plotW,
      y: this.oy + this.T + this.plotH - ((p.y - b.y0) / (b.y1 - b.y0 || 1)) * this.plotH,
    };
  }
  get axisX(): number { const b = this.opts.box; return this.pix({ x: b.x0 <= 0 && b.x1 >= 0 ? 0 : b.x0, y: b.y0 }).x; }
  get axisY(): number { const b = this.opts.box; return this.pix({ x: b.x0, y: b.y0 <= 0 && b.y1 >= 0 ? 0 : b.y0 }).y; }
  get gridBottom(): number { return this.oy + this.T + this.plotH; }
  get xEnd(): number { return this.ox + this.L + this.plotW; }
  drawWords(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string): string {
    if (!shows(w)) return "";
    const sz = size ?? this.size;
    if (w.mode === "blank") {
      const bw = 46;
      const x1 = anchor === "start" ? x : anchor === "end" ? x - bw : x - bw / 2;
      return lineEl(this.ox + clamp(x1 - this.ox, -this.ox, this.cw), y - 3, this.ox + clamp(x1 + bw - this.ox, 0, this.cw), y - 3, this.pal, { width: 1.5 });
    }
    return label(w.text, x, y, this.pal, { anchor, size: sz, color: paint });
  }
  queueWords(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string) {
    this.labels.push(this.drawWords(w, x, y, anchor, size, paint));
  }
  strokeChunk(paint: string, width: number, dash?: string, opacity?: number): string {
    return `${paintChunk("stroke", paint)} stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opacity != null ? ` opacity="${clamp(opacity, 0, 1)}"` : ""}`;
  }
  polyline(pts: Pt[], paint: string, o: { dash?: string; width?: number; drawBox?: AxisRange | { x0: number; x1: number; y0: number; y1: number }; opacity?: number } = {}): Pt[][] {
    const b = o.drawBox ?? this.opts.box;
    const runs = clipRuns(pts, b);
    const width = o.width ?? 2.5;
    for (const run of runs) {
      const points = run.map((p) => { const q = this.pix(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(" ");
      this.curves.push(`<polyline points="${points}" fill="none" ${this.strokeChunk(paint, width, o.dash, o.opacity)} />`);
    }
    return runs;
  }
  region(polyIn: Pt[], paint: string, name?: Words, o: { hatch?: boolean } = {}) {
    const poly = clipPoly(polyIn, this.opts.box);
    if (poly.length < 3) return;
    const px = poly.map((p) => this.pix(p));
    const ptsStr = px.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const hatch = this.pal.shaded || (o.hatch ?? this.pal.mode === "print");
    const fillOp = hatch ? "0.12" : "0.18";
    this.regions.push(`<polygon points="${ptsStr}" ${paintChunk("fill", paint)} fill-opacity="${fillOp}" stroke="none" />`);
    if (hatch) {
      const xs = px.map((p) => p.x), ys = px.map((p) => p.y);
      const mn = Math.min(...xs) + Math.min(...ys), mx = Math.max(...xs) + Math.max(...ys);
      for (let c = Math.ceil(mn / 11) * 11; c <= mx; c += 11) {
        const hits: Pt[] = [];
        for (let i = 0; i < px.length; i++) {
          const a = px[i], bpx = px[(i + 1) % px.length];
          const da = a.x + a.y - c, db = bpx.x + bpx.y - c;
          if (da === 0 && db === 0) continue;
          if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) {
            const t = da / (da - db);
            hits.push({ x: a.x + (bpx.x - a.x) * t, y: a.y + (bpx.y - a.y) * t });
          }
        }
        hits.sort((p, q) => p.x - q.x);
        for (let i = 0; i + 1 < hits.length; i += 2) {
          if (Math.hypot(hits[i + 1].x - hits[i].x, hits[i + 1].y - hits[i].y) > 3)
            this.regions.push(lineEl(hits[i].x, hits[i].y, hits[i + 1].x, hits[i + 1].y, this.pal, { color: paint.startsWith("var(") ? undefined : paint, width: 1, opacity: 0.5 }));
        }
      }
    }
    if (shows(name)) {
      const c = this.pix(centroid(poly));
      this.queueWords(name, c.x, c.y + this.size * 0.35);
    }
  }
  guide(from: Pt, o: { x?: boolean; y?: boolean } = {}) {
    const p = this.pix(from);
    if (o.y !== false) this.guides.push(lineEl(this.axisX, p.y, p.x, p.y, this.pal, { dashed: true, width: 1.4, opacity: 0.65 }));
    if (o.x !== false) this.guides.push(lineEl(p.x, p.y, p.x, this.gridBottom, this.pal, { dashed: true, width: 1.4, opacity: 0.65 }));
  }
  dot(at: Pt, paint: string) {
    const q = this.pix(at);
    this.points.push(`<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="3.5" ${paintChunk("fill", paint)} stroke="none" />`);
  }
  point(at: Pt, name: Words | undefined, paint: string, o: { side?: "above" | "below"; dotIt?: boolean } = {}) {
    if (o.dotIt !== false) this.dot(at, paint);
    if (!shows(name)) return;
    const q = this.pix(at);
    if (o.side === "above") this.queueWords(name, q.x, q.y - 9);
    else if (o.side === "below") this.queueWords(name, q.x, q.y + this.size + 4);
    else if (q.x < this.ox + this.cw - 70) this.queueWords(name, q.x + 9, q.y + this.size * 0.35, "start");
    else this.queueWords(name, q.x - 9, q.y + this.size * 0.35, "end");
  }
  mark(axis: "x" | "y", at: number, w: Words) {
    const arr = axis === "x" ? this.marksX : this.marksY;
    if (!arr.some((m) => Math.abs(m.at - at) < 1e-9)) arr.push({ at, w });
  }
  arrowData(from: Pt, to: Pt, paint: string) {
    const p = this.pix(from), q = this.pix(to);
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const gap = Math.min(5, len / 4);
    const ux = ((q.x - p.x) / len) * gap, uy = ((q.y - p.y) / len) * gap;
    const a = { x: p.x + ux, y: p.y + uy }, b2 = { x: q.x - ux, y: q.y - uy };
    const ang = Math.atan2(b2.y - a.y, b2.x - a.x), half = (25 * Math.PI) / 180, head = 11;
    const back = (s: number) => `${(b2.x - head * Math.cos(ang + s * half)).toFixed(1)},${(b2.y - head * Math.sin(ang + s * half)).toFixed(1)}`;
    this.arrows.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b2.x.toFixed(1)}" y2="${b2.y.toFixed(1)}" ${this.strokeChunk(paint, 2)} /><polygon points="${b2.x.toFixed(1)},${b2.y.toFixed(1)} ${back(1)} ${back(-1)}" ${paintChunk("fill", paint)} stroke="none" />`);
  }
  shiftArrows(curve: Pt[], dx: number, dy: number, count: number, paint: string, drawBox?: DataBox) {
    if (!dx && !dy) return;
    const runs = clipRuns(curve, drawBox ?? this.opts.box);
    const run = runs.sort((a, b) => b.length - a.length)[0];
    if (!run) return;
    for (const t of ARROWS_AT[clamp(Math.round(count), 0, 3)] ?? [])
      this.arrowData(alongCurve(run, t), (() => { const p = alongCurve(run, t); return { x: p.x + dx, y: p.y + dy }; })(), paint);
  }
  endLabel(run: Pt[] | undefined, w: Words | undefined, o: { atStart?: boolean; past?: boolean; above?: boolean } = {}, paint?: string) {
    if (!shows(w) || !run?.length) return;
    const end = o.atStart ? run[0] : run[run.length - 1];
    const q = this.pix(end);
    const txt = w.mode === "text" ? w.text : "";
    const widthEst = w.mode === "blank" ? 46 : estW(txt, this.size);
    const vertical = run.length > 1 && Math.abs(run[run.length - 1].x - run[0].x) < 1e-9 && Math.abs(run[run.length - 1].y - run[0].y) > 2;
    if (o.above || vertical) { this.queueWords(w, clamp(q.x, this.ox + widthEst / 2 + 3, this.ox + this.cw - widthEst / 2 - 3), Math.max(this.oy + this.T - 4, q.y - 8), "middle", this.size, paint); return; }
    if (o.atStart) {
      if (q.x - 6 - widthEst >= this.ox + 2) this.queueWords(w, q.x - 6, q.y + this.size * 0.35, "end", this.size, paint);
      else if (q.x + 6 + widthEst <= this.ox + this.cw - 3) this.queueWords(w, q.x + 6, q.y - 8, "start", this.size, paint);
      else this.queueWords(w, clamp(q.x, this.ox + widthEst / 2 + 3, this.ox + this.cw - widthEst / 2 - 3), q.y - 8, "middle", this.size, paint);
      return;
    }
    if (q.x + 6 + widthEst <= this.ox + this.cw - 3) this.queueWords(w, q.x + 6, q.y + this.size * 0.35, "start", this.size, paint);
    else this.queueWords(w, q.x, q.y - 8, "end", this.size, paint);
  }
  brace(from: Pt, to: Pt, side: "below" | "above", w: Words | undefined, paint: string) {
    // A simple bracket: line offset from the segment with end/mid ticks perpendicular.
    const a = this.pix(from), b = this.pix(to);
    const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    const off = 7;
    const ox2 = horiz ? 0 : side === "below" || side === "above" ? 0 : off;
    const oy2 = horiz ? (side === "below" ? off : -off) : 0;
    const A = { x: a.x + ox2, y: a.y + oy2 }, B = { x: b.x + ox2, y: b.y + oy2 };
    const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    const tick = 5;
    const ptsStr = [
      `${A.x},${A.y + (horiz ? -tick : 0)}`, `${A.x},${A.y}`, `${B.x},${B.y}`, `${B.x},${B.y + (horiz ? -tick : 0)}`,
    ].join(" ");
    this.guides.push(`<polyline points="${ptsStr}" fill="none" ${this.strokeChunk(paint, 1.8)} />`);
    this.guides.push(lineEl(mid.x - (horiz ? 0 : tick), mid.y - (horiz ? tick : 0), mid.x + (horiz ? 0 : tick), mid.y + (horiz ? tick : 0), this.pal, { color: paint.startsWith("var(") ? undefined : paint, width: 1.8 }));
    if (shows(w)) {
      if (side === "below") this.queueWords(w, mid.x, mid.y + this.size + 5);
      else this.queueWords(w, mid.x, mid.y - 6);
    }
  }
  callout(at: Pt, w: Words | undefined, dir: Pt = { x: 1, y: -1 }, paint: string) {
    if (!shows(w)) return;
    const q = this.pix(at);
    const txt = w.mode === "text" ? w.text : "";
    const wdt = w.mode === "blank" ? 46 : estW(txt, this.size);
    const lx = clamp(q.x + dir.x * 46, this.ox + wdt / 2 + 2, this.ox + this.cw - wdt / 2 - 2);
    const ly = clamp(q.y + dir.y * 34, this.oy + this.T + 12, this.gridBottom - 4);
    const anchor = lx > q.x + 8 ? "start" : lx < q.x - 8 ? "end" : "middle";
    const tx = anchor === "start" ? lx : anchor === "end" ? lx : lx;
    // leader arrow from near label to point, drawn at pixel level
    const sx = anchor === "start" ? tx : anchor === "end" ? tx : tx;
    const ang = Math.atan2(q.y - ly, q.x - sx), half = (25 * Math.PI) / 180, head = 10;
    const bx = q.x - head * Math.cos(ang + half), by = q.y - head * Math.sin(ang + half);
    const bx2 = q.x - head * Math.cos(ang - half), by2 = q.y - head * Math.sin(ang - half);
    this.arrows.push(`<line x1="${sx.toFixed(1)}" y1="${(ly - 3).toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" ${this.strokeChunk(paint, 1.6)} /><polygon points="${q.x.toFixed(1)},${q.y.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)} ${bx2.toFixed(1)},${by2.toFixed(1)}" ${paintChunk("fill", paint)} stroke="none" />`);
    this.queueWords(w, tx + (anchor === "middle" ? 0 : 0), ly, anchor);
  }
  finish(): string {
    const b = this.opts.box, pal = this.pal;
    let grid = "";
    if (this.opts.numeric && this.opts.gridlines) {
      const mutedPaint = pal.muted;
      const gLine = (x1: number, y1: number, x2: number, y2: number) =>
        `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${paintChunk("stroke", mutedPaint)} stroke-width="1" opacity="0.25" />`;
      const xs = b.xStep > 0 ? b.xStep : 1, ys = b.yStep > 0 ? b.yStep : 1;
      for (let x = Math.ceil(b.x0 / xs - 1e-9) * xs; x <= b.x1 + 1e-9; x += xs) { const q = this.pix({ x, y: b.y0 }); grid += gLine(q.x, this.oy + this.T, q.x, this.gridBottom); }
      for (let y = Math.ceil(b.y0 / ys - 1e-9) * ys; y <= b.y1 + 1e-9; y += ys) { const q = this.pix({ x: b.x0, y }); grid += gLine(this.ox + this.L, q.y, this.xEnd, q.y); }
    }
    const ink = pal.ink;
    const axisStr =
      `<line x1="${this.axisX.toFixed(1)}" y1="${this.axisY.toFixed(1)}" x2="${this.xEnd.toFixed(1)}" y2="${this.axisY.toFixed(1)}" ${this.strokeChunk(ink, 2)} />` +
      `<polygon points="${this.xEnd.toFixed(1)},${this.axisY.toFixed(1)} ${(this.xEnd - 11).toFixed(1)},${(this.axisY - 4.5).toFixed(1)} ${(this.xEnd - 11).toFixed(1)},${(this.axisY + 4.5).toFixed(1)}" ${paintChunk("fill", ink)} stroke="none" />` +
      `<line x1="${this.axisX.toFixed(1)}" y1="${this.axisY.toFixed(1)}" x2="${this.axisX.toFixed(1)}" y2="${(this.oy + this.T).toFixed(1)}" ${this.strokeChunk(ink, 2)} />` +
      `<polygon points="${this.axisX.toFixed(1)},${(this.oy + this.T).toFixed(1)} ${(this.axisX - 4.5).toFixed(1)},${(this.oy + this.T + 11).toFixed(1)} ${(this.axisX + 4.5).toFixed(1)},${(this.oy + this.T + 11).toFixed(1)}" ${paintChunk("fill", ink)} stroke="none" />`;
    let extras = "";
    // tick numbers
    if (this.opts.numeric) {
      const xe = Math.max(1, Math.round(this.opts.xEvery) || 1), ye = Math.max(1, Math.round(this.opts.yEvery) || 1);
      const xu = this.opts.units?.x ?? "", yu = this.opts.units?.y ?? "";
      const xInside = Math.abs(this.axisY - this.gridBottom) > 0.5;
      const tickY = xInside ? this.gridBottom + 15 : this.axisY + 16;
      for (let k = 0; ; k++) {
        const x = b.x0 + k * b.xStep * xe;
        if (x > b.x1 + 1e-9 || k > 60) break;
        const q = this.pix({ x, y: b.y0 });
        extras += label(fmtNum(x) + xu, q.x, tickY, pal, { size: 11 });
      }
      for (let k = 0; ; k++) {
        const y = b.y0 + k * b.yStep * ye;
        if (y > b.y1 + 1e-9 || k > 60) break;
        const q = this.pix({ x: b.x0, y });
        extras += label(fmtNum(y) + yu, this.axisX - 6, q.y + 4, pal, { anchor: "end", size: 11 });
      }
      void ye; void xu;
    }
    // marks (values at axes)
    const xInside = Math.abs(this.axisY - this.gridBottom) > 0.5;
    for (const m of this.marksY) {
      const q = this.pix({ x: b.x0, y: m.at });
      extras += this.drawWords(m.w, this.axisX - (this.opts.numeric ? 30 : 10), q.y + this.size * 0.35, "end");
    }
    const markRowY = xInside ? this.gridBottom + (this.opts.numeric ? 30 : 18) : this.axisY + (this.opts.numeric ? 32 : 20);
    for (const m of this.marksX) {
      const q = this.pix({ x: m.at, y: b.y0 });
      extras += this.drawWords(m.w, q.x, markRowY, "middle");
    }
    // axis words and title
    let wordsStr = "";
    if (shows(this.opts.yTitle)) {
      const wdt = this.opts.yTitle!.mode === "blank" ? 46 : estW(this.opts.yTitle!.text, this.size);
      const cx = clamp(this.axisX, this.ox + wdt / 2 + 3, this.ox + this.cw - wdt / 2 - 3);
      wordsStr += this.drawWords(this.opts.yTitle, cx, this.oy + this.T - 8);
    }
    if (shows(this.opts.xTitle)) {
      const w = this.opts.xTitle!;
      const wdt = w.mode === "blank" ? 46 : estW(w.text, this.size);
      const by = this.marksX.length ? markRowY + this.size + 5 : xInside ? this.gridBottom + (this.opts.numeric ? 34 : 22) : this.axisY + (this.opts.numeric ? 36 : 22);
      if (wdt <= 64 && this.xEnd + 6 + wdt <= this.ox + this.cw)
        wordsStr += this.drawWords(w, this.xEnd + 6, this.axisY + this.size * 0.35, "start");
      else wordsStr += this.drawWords(w, this.xEnd, by, "end");
    }
    if (!this.opts.sub && shows(this.opts.title)) wordsStr += this.drawWords(this.opts.title, this.ox + this.cw / 2, this.oy + (this.opts.title ? 17 : 12), "middle", this.size + 2);
    return this.regions.join("") + grid + axisStr + this.guides.join("") + this.curves.join("") + this.arrows.join("") + this.points.join("") + extras + this.labels.join("") + wordsStr;
  }
}

const SCHEMATIC: AxisRange = { x0: 0, x1: 10, y0: 0, y1: 10, xStep: 1, yStep: 1 };
function lookWords(s: S, d: Record<string, unknown>) {
  return {
    look: strVal(s.look, "schematic", 20),
    ink: strVal(s.ink, "color", 20),
    gridlines: boolVal(s.gridlines, true),
    title: wordsFrom(s, d, "title", 120),
    xTitle: wordsFrom(s, d, "xTitle", 120),
    yTitle: wordsFrom(s, d, "yTitle", 120),
    labelScale: ({ small: 0.8, medium: 1, large: 1.4 } as Record<string, number>)[oneOf(s.labelSize, ["small", "medium", "large"], "medium")] ?? 1,
    xEvery: num(s.xEvery, Number(d.xEvery ?? 1), 0, 10),
    yEvery: num(s.yEvery, Number(d.yEvery ?? 1), 0, 10),
  };
}
const markPair = (panel: Panel, axis: "x" | "y", at: number | null, w: Words) => {
  if (at !== null && Number.isFinite(at)) panel.mark(axis, at, w);
};
const rows3 = (schedule: string) =>
  schedule.split(";").map((row) => row.split(",").map((v) => (v.trim() ? Number(v.trim()) : NaN)))
    .filter((r) => r.length === 3 && r.every((v) => Number.isFinite(v)))
    .map(([a, b, c]) => ({ a, b, c })).sort((p, q) => p.a - q.a);

// ================= Supply & Demand =================
const SD_SCHEDULE = "1,800,400;1.5,700,500;2,600,600;2.5,500,700;3,400,800";
const sdDefaults: Record<string, unknown> = {
  demandShape: "normal", supplyShape: "normal", schedule: SD_SCHEDULE, dots: true, fit: true,
  shift: "none", demandDir: "increase", supplyDir: "increase", demandSize: "medium", supplySize: "medium", arrows: 2,
  control: "none", controlAt: 0.3, controlPrice: 1.5, brace: true,
  tax: "none", taxSize: 0.2, taxAmount: 0.5, cs: false, ps: false, dwl: false, revenue: false,
  guides: true, eqStyle: "e", numberFrom: "1",
  ...expandLabels({ dLabel: "D", sLabel: "S", eLabel: "E", pLabel: "P", qLabel: "Q", ceilingLabel: "Price ceiling", floorLabel: "Price floor", shortageLabel: "Shortage", surplusLabel: "Surplus", qdLabel: "Q_d", qsLabel: "Q_s", taxLabel: "S + tax", subsidyLabel: "S − subsidy", buyerLabel: "P_b", sellerLabel: "P_s", qtLabel: "Q_t", qsubLabel: "Q_{sub}", csLabel: "CS", psLabel: "PS", dwlLabel: "DWL", revenueLabel: "Tax revenue", costLabel: "Subsidy cost" }),
  ...lookDefaults("Quantity", "Price", { xFrom: "0", xTo: "1000", xStep: "100", yFrom: "0", yTo: "4", yStep: "0.5" }),
};
// NOTE: upstream subsidyLabel is "S − subsidy" (minus sign); kept verbatim below via defaults override.
sdDefaults.subsidyLabel = "S − subsidy";
const sdDemandShape: Record<string, { at: number; slope: number }> = { normal: { at: 9, slope: -0.8 }, steep: { at: 9.6, slope: -1.6 }, flat: { at: 7, slope: -0.4 } };
const sdSupplyShape: Record<string, { at: number; slope: number }> = { normal: { at: 1, slope: 0.8 }, steep: { at: 0.4, slope: 1.6 }, flat: { at: 3, slope: 0.4 } };
function sdSchematic(kind: "demand" | "supply", shape: string): Pt[] {
  if (shape === "vertical") return [{ x: 5, y: -FAR }, { x: 5, y: FAR }];
  if (shape === "horizontal") return [{ x: -FAR, y: 5 }, { x: FAR, y: 5 }];
  const t = (kind === "demand" ? sdDemandShape : sdSupplyShape)[shape] ?? (kind === "demand" ? sdDemandShape.normal : sdSupplyShape.normal);
  return lineThrough({ x: 0, y: t.at }, { x: 1, y: t.at + t.slope }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
}
const sdToAxes = (c: Pt[], kind: "demand" | "supply"): Pt[] => {
  if (c.length < 2 || c[0].x <= 0) return c;
  const [a, b] = c;
  if (b.x === a.x) return c;
  const m = (b.y - a.y) / (b.x - a.x);
  if (kind === "demand" ? m >= 0 : m <= 0) return c;
  const at0 = a.y - m * a.x;
  if (kind === "demand" || at0 >= 0) return [{ x: 0, y: at0 }, ...c];
  return [{ x: a.x - a.y / m, y: 0 }, ...c];
};
const supplyDemandRender: Render = (s, W, H, pal) => {
  const d = sdDefaults, L = lookWords(s, d);
  const numeric = L.look === "numeric";
  const schedule = strVal(s.schedule, SD_SCHEDULE, 400);
  const rowsRaw = rows3(schedule).filter((r) => r.b >= 0 && r.c >= 0);
  const rows = rowsRaw.map((r) => ({ p: r.a, qd: r.b, qs: r.c }));
  const fitOn = boolVal(s.fit, true);
  let fitRange: Record<string, string> | undefined;
  if (numeric && fitOn && rows.length) {
    const q = Math.max(1, ...rows.flatMap((r) => [r.qd, r.qs]));
    let p = Math.max(1, ...rows.map((r) => r.p));
    if (boolVal(s.cs, false) || boolVal(s.ps, false)) {
      const dd = sdToAxes(rows.map((r) => ({ x: r.qd, y: r.p })).sort((a, b) => a.x - b.x), "demand");
      if (dd[0]?.x === 0) p = Math.max(p, Math.min(dd[0].y, p * 2));
    }
    fitRange = fitted(0, q * 1.1, 0, p * 1.15, 10);
  }
  const box = numeric ? parseAxis(s, d, fitRange) : SCHEMATIC;
  const panel = new Panel(W, H, pal, { box, numeric, gridlines: numeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
  const dShape = oneOf(s.demandShape, ["normal", "steep", "flat", "vertical", "horizontal"], "normal");
  const sShape = oneOf(s.supplyShape, ["normal", "steep", "flat", "vertical", "horizontal"], "normal");
  let d1: Pt[], s1: Pt[];
  if (numeric && rows.length >= 2) {
    d1 = rows.map((r) => ({ x: r.qd, y: r.p })).sort((a, b) => a.x - b.x);
    s1 = rows.map((r) => ({ x: r.qs, y: r.p })).sort((a, b) => a.x - b.x);
    if (boolVal(s.cs, false) || boolVal(s.ps, false)) { d1 = sdToAxes(d1, "demand"); s1 = sdToAxes(s1, "supply"); }
  } else if (numeric) { d1 = []; s1 = []; }
  else { d1 = sdSchematic("demand", dShape); s1 = sdSchematic("supply", sShape); }
  const spanX = box.x1 - box.x0, spanY = box.y1 - box.y0;
  const shiftKind = oneOf(s.shift, ["none", "demand", "supply", "both"], "none");
  const shiftOf = (kind: "demand" | "supply") => {
    if (shiftKind !== kind && shiftKind !== "both") return { dx: 0, dy: 0 };
    const up = (kind === "demand" ? oneOf(s.demandDir, ["increase", "decrease"], "increase") : oneOf(s.supplyDir, ["increase", "decrease"], "increase")) === "increase" ? 1 : -1;
    const size = shiftShareOf(kind === "demand" ? s.demandSize : s.supplySize);
    const flat = !numeric && (kind === "demand" ? dShape === "horizontal" : sShape === "horizontal");
    if (flat) return { dx: 0, dy: (kind === "demand" ? up : -up) * size * spanY };
    const step = box.xStep || 1;
    return { dx: up * (numeric ? Math.max(1, Math.round((size * spanX) / step)) * step : size * spanX), dy: 0 };
  };
  const dSh = shiftOf("demand"), sSh = shiftOf("supply");
  const d2 = shiftedCurve(d1, dSh.dx, dSh.dy), s2 = shiftedCurve(s1, sSh.dx, sSh.dy);
  const dMoves = !!(dSh.dx || dSh.dy), sMoves = !!(sSh.dx || sSh.dy), hasShift = dMoves || sMoves;
  const onGraph = (p: Pt | null): p is Pt => !!p && p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const e1 = intersect(d1, s1);
  const eF = hasShift ? intersect(d2, s2) : e1;
  const taxKind0 = oneOf(s.tax, ["none", "tax", "subsidy"], "none");
  let control = taxKind0 === "none" ? oneOf(s.control, ["none", "ceiling", "floor"], "none") : "none";
  let controlP = numeric ? num(s.controlPrice, 1.5, -1e9, 1e9) : box.y0 + num(s.controlAt, 0.3, 0, 1) * spanY;
  const drawBox = numeric ? box : { x0: 0, x1: 9.4, y0: 0.4, y1: 9.6 };
  const demandFlat = !numeric && dShape === "horizontal", supplyFlat = !numeric && sShape === "horizontal";
  if (!numeric && control !== "none") {
    const at = (c: Pt[], x: number, flat: boolean) => (flat ? null : yAt(c, x));
    const lims = (control === "ceiling"
      ? [at(d2, drawBox.x1, demandFlat), at(s2, drawBox.x0, supplyFlat), drawBox.y0]
      : [at(s2, drawBox.x1, supplyFlat), at(d2, drawBox.x0, demandFlat), drawBox.y1]).filter((v): v is number => v !== null);
    controlP = control === "ceiling" ? Math.max(controlP, ...lims) : Math.min(controlP, ...lims);
  }
  const binding = !!eF && control !== "none" && (control === "ceiling" ? controlP < eF.y - spanY * 1e-6 : controlP > eF.y + spanY * 1e-6);
  const qd = binding ? xAt(d2, controlP) : null, qs = binding ? xAt(s2, controlP) : null;
  const taxed = taxKind0 !== "none" && !!eF;
  const tAmt = (taxKind0 === "tax" ? 1 : -1) * (numeric ? num(s.taxAmount, 0.5, 0, 1e9) : num(s.taxSize, 0.2, 0.04, 0.5) * spanY);
  const sT = taxed ? shiftedCurve(s2, 0, tAmt) : null;
  const eT = sT ? intersect(d2, sT) : null;
  let buyers = eF?.y ?? null, sellers = eF?.y ?? null, traded = eF?.x ?? null;
  if (binding && qd !== null && qs !== null) { buyers = sellers = controlP; traded = Math.min(qd, qs); }
  else if (eT) { buyers = eT.y; sellers = eT.y - tAmt; traded = eT.x; }
  const paintD = seriesPaint(pal, 0), paintS = seriesPaint(pal, 1);
  const from = strVal(s.numberFrom, "1", 5), eqStyle = oneOf(s.eqStyle, ["e", "star"], "e");
  const dNameW = wordsFrom(s, d, "dLabel"), sNameW = wordsFrom(s, d, "sLabel"), eNameW = wordsFrom(s, d, "eLabel");
  const pNameW = wordsFrom(s, d, "pLabel"), qNameW = wordsFrom(s, d, "qLabel");
  const drawOpts = { drawBox: numeric ? box : drawBox };
  const runD1 = panel.polyline(d1, paintD, drawOpts);
  if (dMoves) panel.endLabel(runD1[runD1.length - 1], numbered(dNameW, 1, from), {}, paintD);
  const runD2 = dMoves ? panel.polyline(d2, paintD, drawOpts) : [];
  if (dMoves) panel.endLabel(runD2[runD2.length - 1], numbered(dNameW, 2, from), {}, paintD);
  else panel.endLabel(runD1[runD1.length - 1], dNameW, {}, paintD);
  const runS1 = panel.polyline(s1, paintS, drawOpts);
  if (sMoves) panel.endLabel(runS1[runS1.length - 1], numbered(sNameW, 1, from), {}, paintS);
  const runS2 = sMoves ? panel.polyline(s2, paintS, drawOpts) : [];
  if (sMoves) panel.endLabel(runS2[runS2.length - 1], numbered(sNameW, 2, from), {}, paintS);
  else panel.endLabel(runS1[runS1.length - 1], sNameW, {}, paintS);
  if (sT) {
    const r = panel.polyline(sT, paintS, { ...drawOpts, dash: "10 6" });
    panel.endLabel(r[r.length - 1], wordsFrom(s, d, taxKind0 === "tax" ? "taxLabel" : "subsidyLabel"), { past: true }, paintS);
  }
  if (numeric && boolVal(s.dots, true)) {
    for (const r of rows) { panel.dot({ x: r.qd, y: r.p }, paintD); panel.dot({ x: r.qs, y: r.p }, paintS); }
  }
  const nArrows = clamp(Math.round(num(s.arrows, 2, 0, 3)), 0, 3);
  if (dMoves) panel.shiftArrows(d1, dSh.dx, dSh.dy, nArrows, paintD, drawOpts.drawBox);
  if (sMoves) panel.shiftArrows(s1, sSh.dx, sSh.dy, nArrows, paintS, drawOpts.drawBox);
  const guidesOn = boolVal(s.guides, true);
  const equilibrium = (e: Pt | null, k: number) => {
    if (!onGraph(e)) return;
    panel.point(e, numbered(eNameW, k, from), pal.ink);
    if (!guidesOn) return;
    panel.guide(e);
    markPair(panel, "y", e.y, namedVal(pNameW, k, eqStyle, from));
    markPair(panel, "x", e.x, namedVal(qNameW, k, eqStyle, from));
  };
  equilibrium(e1, hasShift ? 1 : 0);
  if (hasShift) equilibrium(eF, 2);
  if (eT && taxed) {
    panel.point(eT, numbered(eNameW, 0, from), pal.ink);
    if (guidesOn) {
      panel.guide(eT);
      markPair(panel, "y", buyers, namedVal(wordsFrom(s, d, "buyerLabel"), 0, eqStyle, from));
      markPair(panel, "y", sellers, namedVal(wordsFrom(s, d, "sellerLabel"), 0, eqStyle, from));
      markPair(panel, "x", traded, namedVal(wordsFrom(s, d, taxKind0 === "tax" ? "qtLabel" : "qsubLabel"), 0, eqStyle, from));
      if (eF) markPair(panel, "y", eF.y, namedVal(pNameW, hasShift ? 2 : 0, eqStyle, from));
    }
  }
  if (binding && guidesOn) {
    markPair(panel, "y", controlP, namedVal(pNameW, hasShift ? 2 : 0, eqStyle, from));
    markPair(panel, "x", qd, namedVal(wordsFrom(s, d, "qdLabel"), 0, eqStyle, from));
    markPair(panel, "x", qs, namedVal(wordsFrom(s, d, "qsLabel"), 0, eqStyle, from));
    panel.polyline([{ x: box.x0, y: controlP }, { x: box.x1, y: controlP }], pal.ink, { ...drawOpts, dash: "10 6", width: 1.8 });
  }
  if (control !== "none" && binding && boolVal(s.brace, true) && qd !== null && qs !== null && Math.abs(qd - qs) > spanX * 0.02) {
    panel.brace({ x: Math.min(qd, qs), y: controlP }, { x: Math.max(qd, qs), y: controlP }, "below",
      wordsFrom(s, d, control === "ceiling" ? "shortageLabel" : "surplusLabel"), pal.ink);
  }
  const bw = L.ink === "bw" || pal.mode === "print";
  if (boolVal(s.cs, false) && eF && buyers !== null) {
    const lvl = taxKind0 === "none" ? eF.y : buyers;
    panel.region(betweenCurve(d2, lvl, box.x0, Math.min(traded ?? eF.x, eF.x)), paintD, wordsFrom(s, d, "csLabel"), { hatch: bw });
  }
  if (boolVal(s.ps, false) && eF && sellers !== null) {
    const lvl = taxKind0 === "none" ? eF.y : sellers;
    panel.region(betweenCurve(s2, lvl, box.x0, Math.min(traded ?? eF.x, eF.x)), paintS, wordsFrom(s, d, "psLabel"), { hatch: bw });
  }
  if (boolVal(s.dwl, false) && eT && eF && buyers !== null && sellers !== null) {
    panel.region([{ x: eT.x, y: buyers }, { x: eF.x, y: eF.y }, { x: eT.x, y: sellers }], paintS, wordsFrom(s, d, "dwlLabel"), { hatch: bw });
  } else if (boolVal(s.dwl, false) && binding && eF && traded !== null) {
    panel.region([{ x: traded, y: controlP }, { x: eF.x, y: eF.y }, { x: traded, y: eF.y }], paintS, wordsFrom(s, d, "dwlLabel"), { hatch: bw });
  }
  if (boolVal(s.revenue, false) && taxed && buyers !== null && sellers !== null && traded !== null) {
    panel.region([{ x: box.x0, y: sellers }, { x: traded, y: sellers }, { x: traded, y: buyers }, { x: box.x0, y: buyers }],
      paintS, wordsFrom(s, d, taxKind0 === "tax" ? "revenueLabel" : "costLabel"), { hatch: bw });
  }
  return panel.finish();
};

// ================= AD–AS =================
const AD_SCHEDULE = "70,10000,6500;80,9400,8000;90,8800,8800;100,8200,9300;110,7600,9600;120,7000,9800;130,6400,9900";
const adDefaults: Record<string, unknown> = {
  asShape: "straight", lras: true, schedule: AD_SCHEDULE, potential: 9500, dots: true, smooth: true, fit: true,
  start: "full", gapSize: "medium",
  adShift: "none", adSize: "medium", srasShift: "none", srasSize: "medium", lrasShift: "none", lrasSize: "medium", arrows: 2,
  brace: true, callout: false, guides: true, eqStyle: "e", numberFrom: "1",
  ...expandLabels({ adLabel: "AD", asLabel: "SRAS", lrasLabel: "LRAS", eLabel: "E", plLabel: "PL", gdpLabel: "Y", yfLabel: "Y_f", recessionLabel: "Recessionary gap", inflationLabel: "Inflationary gap", calloutLabel: "" }),
  ...lookDefaults("Real GDP", "Price Level", { xFrom: "6000", xTo: "10500", xStep: "500", yFrom: "60", yTo: "140", yStep: "10" }, { xEvery: 2 }),
};
const FLAT3 = 3, CORNER3 = 6.6;
function threeRangeCurve(yf: number): Pt[] {
  const x0 = yf - 3.4, n = 2.8, out: Pt[] = [{ x: -FAR, y: FLAT3 }];
  for (let k = 0; k <= 80; k++) { const t = ((Math.PI / 2) * k) / 80; out.push({ x: x0 + (yf - x0) * Math.pow(Math.sin(t), 2 / n), y: CORNER3 - (CORNER3 - FLAT3) * Math.pow(Math.cos(t), 2 / n) }); }
  out.push({ x: yf, y: FAR });
  return out;
}
const adAsRender: Render = (s, W, H, pal) => {
  const d = adDefaults, L = lookWords(s, d);
  const numeric = L.look === "numeric";
  const schedule = strVal(s.schedule, AD_SCHEDULE, 400);
  const rows0 = rows3(schedule);
  let fitRange: Record<string, string> | undefined;
  if (numeric && boolVal(s.fit, true)) {
    const xs = [...rows0.flatMap((r) => [r.b, r.c]), num(s.potential, 9500, -1e12, 1e12)];
    const ys = rows0.map((r) => r.a);
    if (xs.length && ys.length) {
      const pad = (lo: number, hi: number): [number, number] => { const span = hi - lo || Math.abs(hi) || 1; return [lo - span * 0.06, hi + span * 0.06]; };
      const [x0, x1] = pad(Math.min(...xs), Math.max(...xs)), [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
      const xa = niceAxis(Math.min(...xs) >= 0 ? Math.max(0, x0) : x0, x1, 10), ya = niceAxis(Math.min(...ys) >= 0 ? Math.max(0, y0) : y0, y1, 10);
      fitRange = { xFrom: xa.from, xTo: xa.to, xStep: xa.step, yFrom: ya.from, yTo: ya.to, yStep: ya.step };
    }
  }
  const box = numeric ? parseAxis(s, d, fitRange) : SCHEMATIC;
  const panel = new Panel(W, H, pal, { box, numeric, gridlines: numeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
  const spanX = box.x1 - box.x0;
  const potential = num(s.potential, 9500, -1e12, 1e12);
  const yf0 = numeric ? potential : 5.5;
  const gapShares: Record<string, number> = { small: 1, medium: 1.5, large: 2 };
  const gapDist = (gapShares[oneOf(s.gapSize, ["small", "medium", "large"], "medium")] ?? 1.5) * (numeric ? spanX / 10 : 1);
  const startKind = oneOf(s.start, ["full", "recession", "inflation"], "full");
  const eStartX = startKind === "recession" ? yf0 - gapDist : startKind === "inflation" ? yf0 + gapDist : yf0;
  const asShape = oneOf(s.asShape, ["straight", "three"], "straight");
  let ad1: Pt[], as1: Pt[];
  if (numeric && rows0.length >= 2) {
    const adPts = rows0.map((r) => ({ x: r.b, y: r.a })).sort((a, b) => a.y - b.y);
    const asPts = rows0.map((r) => ({ x: r.c, y: r.a })).sort((a, b) => a.y - b.y);
    ad1 = boolVal(s.smooth, true) ? smoothThrough(adPts, "y") : adPts;
    as1 = boolVal(s.smooth, true) ? smoothThrough(asPts, "y") : asPts;
    // sort by x for drawing left-to-right where possible
    ad1 = [...ad1].sort((a, b) => a.x - b.x); as1 = [...as1].sort((a, b) => a.x - b.x);
  } else if (numeric) { ad1 = []; as1 = []; }
  else if (asShape === "three") {
    as1 = threeRangeCurve(yf0 + (startKind === "full" ? 0 : 0));
    // AD through the start point: on the bend at eStartX (or corner/vertical)
    let ey: number;
    if (eStartX >= yf0) ey = CORNER3 + 0.9;
    else { const x0 = yf0 - 3.4, u = clamp((eStartX - x0) / 3.4, 0, 1); ey = CORNER3 - (CORNER3 - FLAT3) * Math.pow(Math.max(0, 1 - Math.pow(u, 2.8)), 1 / 2.8); }
    ad1 = lineThrough({ x: eStartX, y: ey }, { x: eStartX + 1, y: ey - 0.8 }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
  } else {
    const ey = 0.8 * eStartX + 1.2;
    ad1 = lineThrough({ x: eStartX, y: ey }, { x: eStartX + 1, y: ey - 0.8 }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
    as1 = lineThrough({ x: eStartX, y: ey }, { x: eStartX + 1, y: ey + 0.8 }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
  }
  const shiftAmt = (kind: string, sizeKey: string) => {
    const v = oneOf(s[kind], ["none", "left", "right", "full"], "none");
    if (v === "none") return 0;
    const share = shiftShareOf(s[sizeKey]);
    const other = kind === "adShift" ? as1 : ad1;
    const sco = intersect(kind === "adShift" ? ad1 : as1, other);
    if (v === "full") {
      if (!sco) return 0;
      const dir = yf0 >= sco.x ? 1 : -1;
      // moving this curve right by (yf - x) moves intersection roughly that much for AD; for SRAS along its slope adjust
      return dir * Math.abs(yf0 - sco.x) * (kind === "srasShift" ? 0.5 : 1);
    }
    return (v === "right" ? 1 : -1) * share * spanX;
  };
  const adDx = shiftAmt("adShift", "adSize"), asDx = shiftAmt("srasShift", "srasSize");
  const lrasDir = oneOf(s.lrasShift, ["none", "left", "right"], "none");
  const lrasDx = lrasDir === "none" ? 0 : (lrasDir === "right" ? 1 : -1) * shiftShareOf(s.lrasSize) * spanX;
  const yf = yf0 + lrasDx;
  const ad2 = shiftedCurve(ad1, adDx, 0), as2 = shiftedCurve(as1, asDx, 0);
  const paintAD = seriesPaint(pal, 0), paintAS = seriesPaint(pal, 1), paintLR = seriesPaint(pal, 2);
  const from = strVal(s.numberFrom, "1", 5), eqStyle = oneOf(s.eqStyle, ["e", "star"], "e");
  const adW = wordsFrom(s, d, "adLabel"), asW = wordsFrom(s, d, "asLabel"), lrW = wordsFrom(s, d, "lrasLabel");
  const showLRAS = boolVal(s.lras, true);
  const drawBox = numeric ? box : { x0: 0, x1: 9.6, y0: 0.3, y1: 9.7 };
  const vert = (x: number): Pt[] => [{ x, y: box.y0 - FAR }, { x, y: box.y1 + FAR }];
  if (showLRAS) {
    const r = panel.polyline(vert(yf0), paintLR, { drawBox });
    panel.endLabel(r[r.length - 1], lrW, { above: true }, paintLR);
  }
  const rAD1 = panel.polyline(ad1, paintAD, { drawBox: numeric ? box : drawBox });
  if (adDx) panel.endLabel(rAD1[rAD1.length - 1], numbered(adW, 1, from), {}, paintAD);
  const rAD2 = adDx ? panel.polyline(ad2, paintAD, { drawBox: numeric ? box : drawBox }) : [];
  if (adDx) panel.endLabel(rAD2[rAD2.length - 1], numbered(adW, 2, from), {}, paintAD);
  else panel.endLabel(rAD1[rAD1.length - 1], adW, {}, paintAD);
  const rAS1 = panel.polyline(as1, paintAS, { drawBox: numeric ? box : drawBox });
  if (asDx) panel.endLabel(rAS1[rAS1.length - 1], numbered(asW, 1, from), {}, paintAS);
  const rAS2 = asDx ? panel.polyline(as2, paintAS, { drawBox: numeric ? box : drawBox }) : [];
  if (asDx) panel.endLabel(rAS2[rAS2.length - 1], numbered(asW, 2, from), {}, paintAS);
  else {
    // SRAS label at top end for three-range (vertical end), else curve end
    if (asShape === "three" && !numeric) panel.endLabel(rAS1[rAS1.length - 1], asW, { above: true }, paintAS);
    else panel.endLabel(rAS1[rAS1.length - 1], asW, {}, paintAS);
  }
  if (showLRAS && lrasDx) {
    const r = panel.polyline(vert(yf), paintLR, { drawBox });
    panel.endLabel(r[r.length - 1], numbered(lrW, 2, from), { above: true }, paintLR);
    // renumber first LRAS label is already drawn plain; acceptable simplification noted in report
  }
  if (numeric && boolVal(s.dots, true)) for (const r of rows0) panel.dot({ x: r.b, y: r.a }, paintAD);
  const nArr = clamp(Math.round(num(s.arrows, 2, 0, 3)), 0, 3);
  if (adDx) panel.shiftArrows(ad1, adDx, 0, nArr, paintAD, drawBox);
  if (asDx) panel.shiftArrows(as1, asDx, 0, nArr, paintAS, drawBox);
  if (lrasDx && showLRAS) panel.shiftArrows(vert(yf0), lrasDx, 0, nArr, paintLR, drawBox);
  const e1 = intersect(ad1, as1);
  const eF = (adDx || asDx) ? intersect(ad2, as2) : e1;
  const onG = (p: Pt | null): p is Pt => !!p && p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const guidesOn = boolVal(s.guides, true);
  const equilibrium = (e: Pt | null, k: number) => {
    if (!onG(e)) return;
    panel.point(e, numbered(wordsFrom(s, d, "eLabel"), k, from), pal.ink);
    if (!guidesOn) return;
    panel.guide(e);
    markPair(panel, "y", e.y, namedVal(wordsFrom(s, d, "plLabel"), k, eqStyle, from));
    markPair(panel, "x", e.x, namedVal(wordsFrom(s, d, "gdpLabel"), k, eqStyle, from));
  };
  equilibrium(e1, adDx || asDx ? 1 : 0);
  if (adDx || asDx) equilibrium(eF, 2);
  if (showLRAS && guidesOn) markPair(panel, "x", yf, numbered(wordsFrom(s, d, "yfLabel"), lrasDx ? 2 : 0, from));
  const eBrace = eF ?? e1;
  if (boolVal(s.brace, true) && showLRAS && eBrace && onG(eBrace) && Math.abs(eBrace.x - yf) > spanX * 0.03) {
    panel.brace({ x: Math.min(eBrace.x, yf), y: box.y0 }, { x: Math.max(eBrace.x, yf), y: box.y0 }, "below",
      wordsFrom(s, d, eBrace.x < yf ? "recessionLabel" : "inflationLabel"), pal.ink);
  }
  if (boolVal(s.callout, false) && eF && onG(eF)) panel.callout(eF, wordsFrom(s, d, "calloutLabel"), { x: 1, y: -1 }, pal.ink);
  return panel.finish();
};

// ================= Business Cycle =================
const bcDefaults: Record<string, unknown> = {
  cycles: 1.5, start: "rising", amplitude: 1.5, trend: 0.3, irregularity: 0, seed: 1,
  style: "words", every: false, dots: false, shade: false,
  ...expandLabels({ peakLabel: "Peak", troughLabel: "Trough", expansionLabel: "Expansion", contractionLabel: "Contraction", recessionLabel: ["Recession", "none"], recoveryLabel: ["Recovery", "none"], trendLabel: ["Long-run trend", "none"] }),
  ...lookDefaults("Time", "Real GDP", { xFrom: "0", xTo: "15", xStep: "1", yFrom: "0", yTo: "10", yStep: "1" }),
};
const mulberry = (seed: number) => {
  let a = Math.floor(seed) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
};
const businessCycleRender: Render = (s, W, H, pal) => {
  const d = bcDefaults, L = lookWords(s, d);
  const box: AxisRange = { x0: 0, x1: 15, y0: 0, y1: 10, xStep: 1, yStep: 1 };
  const panel = new Panel(W, H, pal, { box, numeric: false, gridlines: false, xEvery: 0, yEvery: 0, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
  const cycles = clamp(Math.round(num(s.cycles, 1.5, 1, 4) * 2) / 2, 1, 4);
  const startKind = oneOf(s.start, ["trough", "rising", "peak", "falling"], "rising");
  const START_AT: Record<string, number> = { trough: 0, rising: 0.5, peak: 1, falling: 1.5 };
  const amp = num(s.amplitude, 1.5, 0.5, 2.5), trendSlope = num(s.trend, 0.3, 0, 0.6);
  const irreg = num(s.irregularity, 0, 0, 1), seed = Math.round(num(s.seed, 1, 1, 999999));
  const x0 = 0.4, x1 = 14.2, totalHalf = 2 * cycles;
  // Irregular swings: extrema heights/lengths varied by seeded RNG.
  const rnd = mulberry(seed);
  const heights: number[] = [], lengths: number[] = [];
  const nExt = Math.ceil(totalHalf) + 3;
  for (let k = 0; k < nExt; k++) {
    heights.push((k % 2 ? 1 : -1) * amp * (1 + irreg * 0.4 * (2 * rnd() - 1)));
    lengths.push(1 + irreg * 0.45 * (2 * rnd() - 1));
  }
  const startHalf = START_AT[startKind];
  // position (in half-cycle index space) -> x via cumulative lengths, normalized so totalHalf cycles span x0..x1
  const cum: number[] = [0];
  for (const len of lengths) cum.push(cum[cum.length - 1] + len);
  const timeAt = (h: number) => cum[Math.min(cum.length - 2, Math.floor(h))] + (h - Math.floor(h)) * (lengths[Math.min(lengths.length - 1, Math.floor(h))] ?? 1);
  const spanT = Math.max(1e-9, timeAt(startHalf + totalHalf) - timeAt(startHalf));
  const xOfH = (h: number) => x0 + ((timeAt(h) - timeAt(startHalf)) / spanT) * (x1 - x0);
  const devAt = (h: number): number => {
    // half-cosine between successive extrema; extrema index: even=k trough(-), odd peak(+), offset so h=0 is trough
    const k = Math.max(0, Math.floor(h));
    const f = h - k;
    const h0 = heights[k] ?? -amp, h1 = heights[k + 1] ?? amp;
    return h0 + (h1 - h0) * ((1 - Math.cos(Math.PI * clamp(f, 0, 1))) / 2);
  };
  const trendRaw = (h: number) => trendSlope * h;
  const rawAt = (h: number) => devAt(h) + trendRaw(h);
  // fit raw wave+trend into [1.5, 8.7]
  let rawMin = Infinity, rawMax = -Infinity;
  for (let i = 0; i <= 160; i++) { const v = rawAt(startHalf + (totalHalf * i) / 160); rawMin = Math.min(rawMin, v); rawMax = Math.max(rawMax, v); }
  const lo = 1.5, hi = 8.7;
  let shift = 0, scale = 1;
  if (rawMin < lo) shift = lo - rawMin;
  if (rawMax + shift > hi) scale = (hi - lo) / Math.max(1e-9, rawMax + shift - lo);
  const fitY = (v: number) => lo + (v + shift - lo) * scale;
  const wave: Pt[] = [];
  for (let i = 0; i <= 200; i++) { const h = startHalf + (totalHalf * i) / 200; wave.push({ x: xOfH(h), y: fitY(rawAt(h)) }); }
  const trendLine: Pt[] = [{ x: 0, y: fitY(trendRaw(startHalf + ((0 - x0) / (x1 - x0)) * totalHalf)) }, { x: 14.8, y: fitY(trendRaw(startHalf + totalHalf * ((14.8 - x0) / (x1 - x0)))) }];
  // turning points from samples
  type Turn = Pt & { kind: "peak" | "trough" };
  const turns: Turn[] = [];
  for (let i = 1; i < wave.length - 1; i++) {
    if (wave[i].y >= wave[i - 1].y && wave[i].y >= wave[i + 1].y && (wave[i].y > wave[i - 1].y || wave[i].y > wave[i + 1].y)) turns.push({ ...wave[i], kind: "peak" });
    else if (wave[i].y <= wave[i - 1].y && wave[i].y <= wave[i + 1].y && (wave[i].y < wave[i - 1].y || wave[i].y < wave[i + 1].y)) turns.push({ ...wave[i], kind: "trough" });
  }
  // dedupe close turns
  const turnsD = turns.filter((t, i) => i === 0 || Math.abs(t.x - turns[i - 1].x) > 0.3);
  const paintWave = seriesPaint(pal, 0);
  panel.polyline(wave, paintWave, {});
  panel.polyline(trendLine, pal.ink, { dash: "8 6", width: 1.8 });
  const every = boolVal(s.every, false);
  const style = oneOf(s.style, ["words", "letters"], "words");
  const lettered: Array<{ at: Pt; kind: string }> = [];
  const labelTurn = (t: Turn, idx: number) => {
    if (style === "letters") { lettered.push({ at: t, kind: t.kind }); return; }
    const w = wordsFrom(s, d, t.kind === "peak" ? "peakLabel" : "troughLabel");
    panel.point(t, w, paintWave, { side: t.kind === "peak" ? "above" : "below", dotIt: boolVal(s.dots, false) });
    void idx;
  };
  const peaks = turnsD.filter((t) => t.kind === "peak"), troughs = turnsD.filter((t) => t.kind === "trough");
  if (every) turnsD.forEach(labelTurn);
  else { peaks[0] && labelTurn(peaks[0], 0); troughs[0] && labelTurn(troughs[0], 0); }
  if (!every && boolVal(s.dots, false)) for (const t of turnsD) panel.dot(t, paintWave);
  // phases: rising/falling stretches between turns (plus ends)
  const bounds: Pt[] = [wave[0], ...turnsD, wave[wave.length - 1]];
  type Seg = { a: Pt; b: Pt; rising: boolean };
  const segs: Seg[] = [];
  for (let i = 1; i < bounds.length; i++) segs.push({ a: bounds[i - 1], b: bounds[i], rising: bounds[i].y > bounds[i - 1].y + 1e-9 });
  const atFrac = (seg: Seg, f: number): Pt => {
    const x = seg.a.x + (seg.b.x - seg.a.x) * f;
    const y = yAt(wave, x) ?? seg.a.y + (seg.b.y - seg.a.y) * f;
    return { x, y };
  };
  const phaseCall = (seg: Seg, frac: number, key: string, over: boolean) => {
    const at = atFrac(seg, frac);
    if (style === "letters") { lettered.push({ at, kind: key }); return; }
    const w = wordsFrom(s, d, key);
    if (!shows(w)) return;
    panel.point(at, w, paintWave, { side: over ? "above" : "below", dotIt: false });
  };
  const risingSegs = segs.filter((sg) => sg.rising), fallingSegs = segs.filter((sg) => !sg.rising);
  const useRising = every ? risingSegs : risingSegs.slice(0, 1);
  const useFalling = every ? fallingSegs : fallingSegs.slice(0, 1);
  for (const sg of useRising) { phaseCall(sg, 0.3, "recoveryLabel", false); phaseCall(sg, 0.7, "expansionLabel", true); }
  for (const sg of useFalling) { phaseCall(sg, 0.4, "contractionLabel", true); phaseCall(sg, 0.6, "recessionLabel", false); }
  if (style === "letters") {
    lettered.sort((a, b) => a.at.x - b.at.x).forEach((it, i) => {
      const ch = String.fromCharCode(65 + (i % 26));
      panel.queueWords({ text: ch, mode: "text" }, panel.pix(it.at).x, panel.pix(it.at).y - 10);
    });
  }
  const trendW = wordsFrom(s, d, "trendLabel");
  if (shows(trendW)) {
    const q = panel.pix(trendLine[1]);
    panel.queueWords(trendW, q.x - 6, q.y - 8, "end");
  }
  if (boolVal(s.shade, false)) {
    for (let i = 0; i < turnsD.length; i++) {
      const t = turnsD[i];
      if (t.kind !== "peak") continue;
      const nx = turnsD.find((o, j) => j > i && o.kind === "trough");
      if (!nx) continue;
      panel.region([{ x: t.x, y: 0 }, { x: nx.x, y: 0 }, { x: nx.x, y: 10 }, { x: t.x, y: 10 }], paintWave, undefined, { hatch: pal.mode === "print" });
    }
  }
  return panel.finish();
};

// ================= Cost & Revenue =================
const crDefaults: Record<string, unknown> = {
  graph: "costs", atcQ: 6, atcCost: 4.5, mcSlope: 1.5, fixed: 0.6, avc: false, afc: false,
  price: "profit", priceAt: 6, market: false, demandTop: 9.4, demandEnd: 12, regulation: "none",
  run: "short", shortRun: "profit", profit: true, cs: false, dwl: false,
  minimums: true, guides: true, eqStyle: "e",
  ...expandLabels({
    mcLabel: "MC", atcLabel: "ATC", avcLabel: "AVC", afcLabel: "AFC", priceLineLabel: "D = MR = AR = P", dLabel: "D = AR", mrLabel: "MR",
    pLabel: "P", qLabel: "Q", qFirmLabel: "q", costLabel: "ATC", pmLabel: "P_M", qmLabel: "Q_M", psoLabel: "P_{SO}", qsoLabel: "Q_{SO}", pfrLabel: "P_{FR}", qfrLabel: "Q_{FR}",
    profitLabel: "Profit", lossLabel: "Loss", csLabel: "CS", dwlLabel: "DWL", breakEvenLabel: "Break-even point", shutdownLabel: "Shutdown point",
    excessLabel: "Excess capacity", qMinLabel: "q_{min ATC}", marketDLabel: "D", marketSLabel: "S", marketYLabel: "Price", marketLabel: "Market", firmLabel: "Firm",
  }),
  ...lookDefaults("Quantity", "Price and costs", { xFrom: "0", xTo: "10", xStep: "1", yFrom: "0", yTo: "10", yStep: "1" }),
};
type Costs = { a: number; b: number; c: number; F: number };
const crCostsOf = (q: number, cost: number, slopeIn: number, fixed: number): Costs => {
  const u = q / (3 - (5 * fixed) / 3);
  const most = (2 * (cost - 0.6)) / u;
  const slope = Math.min(slopeIn, Math.max(0.05, most));
  const c = slope / (6 * u), qm = q - u, b = 3 * c * qm;
  const g = (5 / 18) * fixed * slope * q, F = g * q;
  const a = cost + 3 * c * q * (2 * qm - q);
  return { a, b, c, F };
};
const crMc = (k: Costs, q: number) => k.a - 2 * k.b * q + 3 * k.c * q * q;
const crAvc = (k: Costs, q: number) => k.a - k.b * q + k.c * q * q;
const crAfc = (k: Costs, q: number) => k.F / q;
const crAtc = (k: Costs, q: number) => crAvc(k, q) + crAfc(k, q);
const crMinAVC = (k: Costs) => ({ q: k.b / (2 * k.c), v: k.a - (k.b * k.b) / (4 * k.c) });
function crMinATC(k: Costs) {
  const f = (q: number) => 2 * k.c * q ** 3 - k.b * q * q - k.F;
  let lo = Math.max(k.b / (2 * k.c), 1e-6), hi = lo + 1;
  while (f(hi) < 0 && hi < 1e6) hi *= 2;
  for (let n = 0; n < 80; n++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  const q = (lo + hi) / 2;
  return { q, v: crAtc(k, q) };
}
const crOnRisingMC = (k: Costs, level: number): number | null => {
  const disc = k.b * k.b - 3 * k.c * (k.a - level);
  if (disc < 0) return null;
  const q = (k.b + Math.sqrt(disc)) / (3 * k.c);
  return q > 0 ? q : null;
};
type Demand = { top: number; slope: number };
const priceOnD = (dm: Demand, q: number) => dm.top - dm.slope * q;
const mrOnD = (dm: Demand, q: number) => dm.top - 2 * dm.slope * q;
function mrEqualsMC(k: Costs, dm: Demand): number | null {
  const B = 2 * (dm.slope - k.b), disc = B * B - 12 * k.c * (k.a - dm.top);
  if (disc < 0) return null;
  const q = (-B + Math.sqrt(disc)) / (6 * k.c);
  return q > 0 ? q : null;
}
function demandMeetsMC(k: Costs, dm: Demand): number | null {
  const B = dm.slope - 2 * k.b, disc = B * B - 12 * k.c * (k.a - dm.top);
  if (disc < 0) return null;
  const q = (-B + Math.sqrt(disc)) / (6 * k.c);
  return q > 0 ? q : null;
}
function demandMeetsATC(k: Costs, dm: Demand): number | null {
  const gap = (q: number) => priceOnD(dm, q) - crAtc(k, q);
  let found: number | null = null, q0 = 1e-3, g0 = gap(q0);
  for (let i = 1; i <= 600; i++) {
    const q1 = 1e-3 + (30 * i) / 600, g1 = gap(q1);
    if ((g0 >= 0) !== (g1 >= 0)) { let lo = q0, hi = q1; for (let m = 0; m < 50; m++) { const mid = (lo + hi) / 2; if ((gap(mid) >= 0) === (g0 >= 0)) lo = mid; else hi = mid; } found = (lo + hi) / 2; }
    q0 = q1; g0 = g1;
  }
  return found;
}
const tangentAt = (k: Costs, q: number): Demand => { const slope = -(-k.b + 2 * k.c * q - k.F / (q * q)); return { top: crAtc(k, q) + slope * q, slope }; };
function longRunDemand(k: Costs, top: number): { q: number; d: Demand } {
  const bottom = crMinATC(k).q;
  let lo = bottom * 0.05, hi = bottom * 0.85;
  if (tangentAt(k, hi).top >= top) return { q: hi, d: tangentAt(k, hi) };
  for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (tangentAt(k, m).top > top) lo = m; else hi = m; }
  const q = (lo + hi) / 2;
  return { q, d: tangentAt(k, q) };
}
const costRevenueRender: Render = (s, W, H, pal) => {
  const d = crDefaults, L = lookWords(s, d);
  const graph = oneOf(s.graph, ["costs", "perfect", "monopoly", "monopolistic"], "costs");
  const withMarket = graph === "perfect" && boolVal(s.market, false);
  const mkPanel = (sub?: PanelOpts["sub"], xTitle?: Words, yTitle?: Words) =>
    new Panel(W, H, pal, { box: SCHEMATIC, numeric: false, gridlines: false, xEvery: 0, yEvery: 0, title: L.title, xTitle: xTitle ?? L.xTitle, yTitle: yTitle ?? L.yTitle, labelScale: L.labelScale, sub });
  const k = crCostsOf(num(s.atcQ, 6, 4, 7.5), num(s.atcCost, 4.5, 2.5, 6.5), num(s.mcSlope, 1.5, 0.6, 2.5), num(s.fixed, 0.6, 0.2, 0.9));
  const lowATC = crMinATC(k), lowAVC = crMinAVC(k);
  const showAVC = graph === "costs" || graph === "perfect" ? true : boolVal(s.avc, false);
  const DRAW = { x0: 0, x1: 9.4, y0: 0.4, y1: 9.6 };
  const bw = L.ink === "bw" || pal.mode === "print";
  const eqStyle = oneOf(s.eqStyle, ["e", "star"], "e");
  const guidesOn = boolVal(s.guides, true);
  const firmSub = withMarket ? { x: W / 2, y: 0, w: W / 2, h: H } : undefined;
  const panel = mkPanel(firmSub);
  const drawnFn = (f: (q: number) => number) => graphOf(f, 0.25, 9.4, 160);
  const costCurve = (f: (q: number) => number, key: string, paint: string, dash?: string) => {
    const r = panel.polyline(drawnFn(f), paint, { drawBox: DRAW, dash });
    panel.endLabel(r[r.length - 1], wordsFrom(s, d, key), { past: true }, paint);
  };
  costCurve((q) => crMc(k, q), "mcLabel", seriesPaint(pal, 1));
  costCurve((q) => crAtc(k, q), "atcLabel", seriesPaint(pal, 2));
  if (showAVC) costCurve((q) => crAvc(k, q), "avcLabel", seriesPaint(pal, 3));
  if (boolVal(s.afc, false)) costCurve((q) => crAfc(k, q), "afcLabel", seriesPaint(pal, 4), "10 6");
  if (boolVal(s.minimums, true)) {
    panel.dot({ x: lowATC.q, y: lowATC.v }, seriesPaint(pal, 2));
    panel.dot({ x: lowAVC.q, y: lowAVC.v }, seriesPaint(pal, 3));
    if (graph === "costs") {
      panel.point({ x: lowATC.q, y: lowATC.v }, wordsFrom(s, d, "breakEvenLabel"), seriesPaint(pal, 2), { side: "above", dotIt: false });
      panel.point({ x: lowAVC.q, y: lowAVC.v }, wordsFrom(s, d, "shutdownLabel"), seriesPaint(pal, 3), { side: "below", dotIt: false });
    }
  }
  const onG = (p: Pt) => p.x >= 0 && p.x <= 9.4 && p.y >= 0 && p.y <= 9.6;
  let firmPrice: number | null = null;
  if (graph === "perfect") {
    const right = Math.min(9, crOnRisingMC(k, DRAW.y1 - 0.3) ?? 9);
    const prices: Record<string, number> = {
      profit: lowATC.v + 0.5 * (crMc(k, right) - lowATC.v), breakeven: lowATC.v,
      loss: (lowAVC.v + lowATC.v) / 2, shutdownPoint: lowAVC.v, shutdown: Math.max(lowAVC.v * 0.45, lowAVC.v - 1),
      custom: num(s.priceAt, 6, 0.5, 9.5),
    };
    const priceKind = oneOf(s.price, ["profit", "breakeven", "loss", "shutdownPoint", "shutdown", "custom"], "profit");
    const p = prices[priceKind];
    firmPrice = p;
    const line = panel.polyline([{ x: 0, y: p }, { x: DRAW.x1, y: p }], seriesPaint(pal, 0), { drawBox: DRAW });
    panel.endLabel(line[line.length - 1], wordsFrom(s, d, "priceLineLabel"), { past: true }, seriesPaint(pal, 0));
    const shutdown = p < lowAVC.v - 1e-9;
    const q = shutdown ? 0 : Math.max(crOnRisingMC(k, p) ?? lowAVC.q, lowAVC.q);
    if (q > 0 && onG({ x: q, y: p })) {
      panel.point({ x: q, y: p }, undefined, pal.ink);
      if (guidesOn) {
        panel.guide({ x: q, y: p });
        markPair(panel, "y", p, namedVal(wordsFrom(s, d, "pLabel"), 0, eqStyle, "1"));
        markPair(panel, "x", q, namedVal(wordsFrom(s, d, "qFirmLabel"), 0, eqStyle, "1"));
        markPair(panel, "y", crAtc(k, q), wordsFrom(s, d, "costLabel"));
      }
      const atcQ = crAtc(k, q);
      if (boolVal(s.profit, true)) {
        if (p > atcQ) panel.region([{ x: 0, y: atcQ }, { x: q, y: atcQ }, { x: q, y: p }, { x: 0, y: p }], seriesPaint(pal, 2), wordsFrom(s, d, "profitLabel"), { hatch: bw });
        else if (p < atcQ) panel.region([{ x: 0, y: p }, { x: q, y: p }, { x: q, y: atcQ }, { x: 0, y: atcQ }], seriesPaint(pal, 1), wordsFrom(s, d, "lossLabel"), { hatch: bw });
      }
      if (priceKind === "breakeven") panel.point({ x: q, y: p }, wordsFrom(s, d, "breakEvenLabel"), pal.ink, { side: "above", dotIt: false });
      if (priceKind === "shutdownPoint") panel.point({ x: q, y: p }, wordsFrom(s, d, "shutdownLabel"), pal.ink, { side: "below", dotIt: false });
    }
  } else if (graph === "monopoly" || graph === "monopolistic") {
    let dm: Demand;
    if (graph === "monopolistic") {
      const lr = longRunDemand(k, lowATC.v + 0.62 * (DRAW.y1 - 0.2 - lowATC.v));
      dm = s.run === "long" ? lr.d : { ...lr.d, top: lr.d.top + (oneOf(s.shortRun, ["profit", "loss"], "profit") === "profit" ? 1.1 : -1.1) };
    } else dm = { top: num(s.demandTop, 9.4, 5, 9.6), slope: num(s.demandTop, 9.4, 5, 9.6) / num(s.demandEnd, 12, 6, 25) };
    const dRun = panel.polyline(drawnFn((q) => priceOnD(dm, q)), seriesPaint(pal, 0), { drawBox: DRAW });
    panel.endLabel(dRun[dRun.length - 1], wordsFrom(s, d, "dLabel"), { past: true }, seriesPaint(pal, 0));
    const mrRun = panel.polyline(drawnFn((q) => mrOnD(dm, q)), seriesPaint(pal, 0), { drawBox: DRAW, dash: "9 6", width: 2 });
    panel.endLabel(mrRun[mrRun.length - 1], wordsFrom(s, d, "mrLabel"), { past: true }, seriesPaint(pal, 0));
    const qm = mrEqualsMC(k, dm);
    if (qm !== null && qm > 0) {
      const pm = priceOnD(dm, qm), atcq = crAtc(k, qm);
      const pmKey = graph === "monopoly" ? "pmLabel" : "pmLabel", qmKey = "qmLabel";
      panel.point({ x: qm, y: pm }, undefined, pal.ink);
      if (guidesOn) {
        panel.guide({ x: qm, y: pm });
        markPair(panel, "y", pm, namedVal(wordsFrom(s, d, pmKey), 0, eqStyle, "1"));
        markPair(panel, "x", qm, namedVal(wordsFrom(s, d, qmKey), 0, eqStyle, "1"));
        markPair(panel, "y", atcq, wordsFrom(s, d, "costLabel"));
      }
      if (boolVal(s.profit, true)) {
        if (pm > atcq) panel.region([{ x: 0, y: atcq }, { x: qm, y: atcq }, { x: qm, y: pm }, { x: 0, y: pm }], seriesPaint(pal, 2), wordsFrom(s, d, "profitLabel"), { hatch: bw });
        else if (pm < atcq) panel.region([{ x: 0, y: pm }, { x: qm, y: pm }, { x: qm, y: atcq }, { x: 0, y: atcq }], seriesPaint(pal, 1), wordsFrom(s, d, "lossLabel"), { hatch: bw });
      }
      if (boolVal(s.cs, false)) panel.region(betweenCurve(drawnFn((q) => priceOnD(dm, q)), pm, 0, qm), seriesPaint(pal, 0), wordsFrom(s, d, "csLabel"), { hatch: bw });
      if (boolVal(s.dwl, false)) {
        const qe = demandMeetsMC(k, dm);
        if (qe !== null && qe > qm) {
          const dx: Pt[] = [];
          for (let i2 = 0; i2 <= 24; i2++) { const q = qm + ((qe - qm) * i2) / 24; dx.push({ x: q, y: priceOnD(dm, q) }); }
          const dn: Pt[] = [];
          for (let i2 = 24; i2 >= 0; i2--) { const q = qm + ((qe - qm) * i2) / 24; dn.push({ x: q, y: crMc(k, q) }); }
          panel.region([...dx, ...dn], seriesPaint(pal, 3), wordsFrom(s, d, "dwlLabel"), { hatch: bw });
        }
      }
      if (graph === "monopolistic" && strVal(s.run, "short", 10) === "long") {
        markPair(panel, "x", lowATC.q, wordsFrom(s, d, "qMinLabel"));
        panel.callout({ x: lowATC.q, y: lowATC.v }, wordsFrom(s, d, "excessLabel"), { x: 1, y: 1 }, pal.ink);
      }
    }
    if (graph === "monopoly") {
      const reg = oneOf(s.regulation, ["none", "optimal", "fair", "both"], "none");
      const showOpt = reg === "optimal" || reg === "both", showFair = reg === "fair" || reg === "both";
      if (showOpt) {
        const q = demandMeetsMC(k, dm);
        if (q !== null && q > 0) {
          const p = priceOnD(dm, q);
          panel.polyline([{ x: 0, y: p }, { x: DRAW.x1, y: p }], seriesPaint(pal, 2), { drawBox: DRAW, dash: "9 6", width: 1.8 });
          panel.point({ x: q, y: p }, undefined, seriesPaint(pal, 2));
          if (guidesOn) { markPair(panel, "y", p, namedVal(wordsFrom(s, d, "psoLabel"), 0, eqStyle, "1")); markPair(panel, "x", q, namedVal(wordsFrom(s, d, "qsoLabel"), 0, eqStyle, "1")); }
        }
      }
      if (showFair) {
        const q = demandMeetsATC(k, dm);
        if (q !== null && q > 0) {
          const p = priceOnD(dm, q);
          panel.polyline([{ x: 0, y: p }, { x: DRAW.x1, y: p }], seriesPaint(pal, 3), { drawBox: DRAW, dash: "9 6", width: 1.8 });
          panel.point({ x: q, y: p }, undefined, seriesPaint(pal, 3));
          if (guidesOn) { markPair(panel, "y", p, namedVal(wordsFrom(s, d, "pfrLabel"), 0, eqStyle, "1")); markPair(panel, "x", q, namedVal(wordsFrom(s, d, "qfrLabel"), 0, eqStyle, "1")); }
        }
      }
    }
  }
  let out = panel.finish();
  if (withMarket) {
    const mPanel = mkPanel({ x: 0, y: 0, w: W / 2, h: H }, L.xTitle, wordsFrom(s, d, "marketYLabel", 120));
    const pEq = firmPrice ?? lowATC.v;
    const ePt2: Pt = { x: 5, y: pEq };
    const dLine = lineThrough({ x: 5, y: pEq }, { x: 6, y: pEq - 0.8 }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
    const sLine = lineThrough({ x: 5, y: pEq }, { x: 6, y: pEq + 0.8 }, { x0: -FAR, x1: FAR, y0: -FAR, y1: FAR });
    const rD = mPanel.polyline(dLine, seriesPaint(pal, 0), { drawBox: { x0: 0, x1: 9.4, y0: 0.4, y1: 9.6 } });
    mPanel.endLabel(rD[rD.length - 1], wordsFrom(s, d, "marketDLabel"), {}, seriesPaint(pal, 0));
    const rS = mPanel.polyline(sLine, seriesPaint(pal, 1), { drawBox: { x0: 0, x1: 9.4, y0: 0.4, y1: 9.6 } });
    mPanel.endLabel(rS[rS.length - 1], wordsFrom(s, d, "marketSLabel"), {}, seriesPaint(pal, 1));
    mPanel.point(ePt2, undefined, pal.ink);
    out = mPanel.finish() + out;
    // captions + connector at firm price height (same sub-height geometry)
    const capY = H - 6;
    const cap = (txt: string, cx: number) => (txt ? label(txt, cx, capY, pal, { size: panel.size }) : "");
    out += `${cap(strVal(s.marketLabel, "Market", 40), W / 4)}${cap(strVal(s.firmLabel, "Firm", 40), (3 * W) / 4)}`;
    if (firmPrice !== null) {
      out += lineEl(mPanel.pix(ePt2).x, mPanel.pix(ePt2).y, panel.pix({ x: 0, y: firmPrice }).x, panel.pix({ x: 0, y: firmPrice }).y, pal, { dashed: true, width: 1.4, opacity: 0.7 });
    }
  }
  return out;
};

// ================= Money Markets =================
const mmDefaults: Record<string, unknown> = {
  graph: "money", regime: "ample", shift: "none", supplyDir: "increase", demandDir: "increase",
  supplySize: "medium", demandSize: "medium", arrows: 2, guides: true, points: false, eqStyle: "e", numberFrom: "1",
  ...expandLabels({
    msLabel: "MS", mdLabel: "MD", iLabel: "i", slfLabel: "SLF", dlfLabel: "DLF", rLabel: "r", srLabel: "SR", drLabel: "DR", prLabel: "PR",
    qLabel: "Q", eLabel: "E", moneyX: "Quantity of money", moneyY: "Nominal interest rate",
    fundsX: "Quantity of loanable funds", fundsY: "Real interest rate", reservesX: "Quantity of reserves", reservesY: "Policy rate",
  }),
  look: "schematic", ink: "color", gridlines: true,
  xFrom: "0", xTo: "10", xStep: "1", yFrom: "0", yTo: "10", yStep: "1", xEvery: 1, yEvery: 1,
  title: "", titleMode: "none", xLabel: "", xLabelMode: "none", yLabel: "", yLabelMode: "none",
  xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none", minor: 0, labelSize: "medium",
};
const MM_RESERVES: Record<string, { x0: number; x1: number; high: number; low: number; supply: number }> = {
  ample: { x0: 2.1, x1: 3.38, high: 6.6, low: 3.4, supply: 7 },
  limited: { x0: 1.2, x1: 5.6, high: 7.6, low: 2.4, supply: 3.4 },
};
const mmSlopeX = (R: { x0: number; x1: number; high: number; low: number }, y: number) => R.x0 + ((R.high - y) * (R.x1 - R.x0)) / (R.high - R.low);
function reservesDemand(R: { x0: number; x1: number; high: number; low: number }, dx: number, dy: number): Pt[] {
  const high = R.high + dy, low = R.low + dy;
  const kink = mmSlopeX(R, low) + dx;
  const out: Pt[] = [{ x: -FAR, y: high }, { x: mmSlopeX(R, high) + dx, y: high }, { x: kink, y: low }];
  for (let x = kink; x <= 10; x += 0.5) out.push({ x, y: low });
  out.push({ x: FAR, y: low });
  return out;
}
const mmCurveNamed = (w: Words, k: number, from: unknown): Words => numbered(w, k, from);
const moneyMarketsRender: Render = (s, W, H, pal) => {
  const d = mmDefaults, L = lookWords(s, d);
  const graph = oneOf(s.graph, ["money", "funds", "reserves"], "money");
  const regime = oneOf(s.regime, ["ample", "limited"], "ample");
  const KEYS = {
    money: { supply: "msLabel", demand: "mdLabel", rate: "iLabel", x: "moneyX", y: "moneyY" },
    funds: { supply: "slfLabel", demand: "dlfLabel", rate: "rLabel", x: "fundsX", y: "fundsY" },
    reserves: { supply: "srLabel", demand: "drLabel", rate: "prLabel", x: "reservesX", y: "reservesY" },
  } as const;
  const kk = KEYS[graph];
  const panel = new Panel(W, H, pal, { box: SCHEMATIC, numeric: false, gridlines: false, xEvery: 0, yEvery: 0, title: L.title, xTitle: wordsFrom(s, d, kk.x, 120), yTitle: wordsFrom(s, d, kk.y, 120), labelScale: L.labelScale });
  const DRAW = { x0: 0, x1: 9.4, y0: 0, y1: 9.6 };
  const R = MM_RESERVES[regime];
  const reserves = graph === "reserves";
  const upDown = reserves && regime === "ample";
  const SPAN: Record<string, number> = { money: 10, funds: 12.5, ample: 8, limited: 6 };
  const shiftKind = oneOf(s.shift, ["none", "supply", "demand", "both"], "none");
  const shiftOf = (kind: "supply" | "demand") => {
    if (shiftKind !== kind && shiftKind !== "both") return { dx: 0, dy: 0 };
    const sign = (kind === "supply" ? oneOf(s.supplyDir, ["increase", "decrease"], "increase") : oneOf(s.demandDir, ["increase", "decrease"], "increase")) === "increase" ? 1 : -1;
    const by = sign * shiftShareOf(kind === "supply" ? s.supplySize : s.demandSize) * SPAN[reserves ? regime : graph];
    if (kind === "demand" && upDown) return { dx: 0, dy: Math.min(by, 9.2 - R.high) };
    if (kind === "supply" && graph !== "funds") {
      const q1 = reserves ? R.supply : 5;
      return { dx: clamp(q1 + by, 0.6, 9) - q1, dy: 0 };
    }
    return { dx: by, dy: 0 };
  };
  const sSh = shiftOf("supply"), dSh = shiftOf("demand");
  const sMoves = !!(sSh.dx || sSh.dy), dMoves = !!(dSh.dx || dSh.dy);
  const straightLine = (slope: number, dx: number): Pt[] => {
    const at = (x: number) => ({ x, y: 5 + slope * (x - 5 - dx) });
    return [at(-FAR), at(FAR)];
  };
  const upright = (x: number): Pt[] => [{ x, y: -FAR }, { x, y: FAR }];
  let s1: Pt[], s2: Pt[], d1: Pt[], d2: Pt[];
  if (graph === "funds") {
    s1 = straightLine(1.2, 0); s2 = straightLine(1.2, sSh.dx);
    d1 = straightLine(-1.2, 0); d2 = straightLine(-1.2, dSh.dx);
  } else if (graph === "money") {
    s1 = upright(5); s2 = upright(5 + sSh.dx);
    d1 = straightLine(-0.7, 0); d2 = straightLine(-0.7, dSh.dx);
  } else {
    s1 = upright(R.supply); s2 = upright(R.supply + sSh.dx);
    d1 = reservesDemand(R, 0, 0); d2 = reservesDemand(R, dSh.dx, dSh.dy);
  }
  const paintS = seriesPaint(pal, 1), paintD = seriesPaint(pal, 0);
  const from = strVal(s.numberFrom, "1", 5), eqStyle = oneOf(s.eqStyle, ["e", "star"], "e");
  const sNameW = wordsFrom(s, d, kk.supply), dNameW = wordsFrom(s, d, kk.demand);
  const supplyUpright = graph !== "funds";
  const drawCurve = (c: Pt[], paint: string, name: Words | undefined, overTop: boolean) => {
    const r = panel.polyline(c, paint, { drawBox: DRAW });
    if (overTop) panel.endLabel(r[r.length - 1], name, { above: true }, paint);
    else panel.endLabel(r[r.length - 1], name, {}, paint);
    return r;
  };
  drawCurve(d1, paintD, dMoves ? mmCurveNamed(dNameW, 1, from) : dNameW, false);
  if (dMoves) drawCurve(d2, paintD, mmCurveNamed(dNameW, 2, from), false);
  drawCurve(s1, paintS, sMoves ? mmCurveNamed(sNameW, 1, from) : sNameW, supplyUpright);
  if (sMoves) drawCurve(s2, paintS, mmCurveNamed(sNameW, 2, from), supplyUpright);
  const e1 = intersect(s1, d1);
  const e2 = sMoves || dMoves ? intersect(s2, d2) : e1;
  const onG = (p: Pt | null): p is Pt => !!p && p.x >= 0 && p.x <= 10 && p.y >= 0 && p.y <= 10;
  const nArr = clamp(Math.round(num(s.arrows, 2, 0, 3)), 0, 3);
  if (sMoves) panel.shiftArrows(s1, sSh.dx, sSh.dy, nArr, paintS, DRAW);
  if (dMoves) panel.shiftArrows(d1, dSh.dx, dSh.dy, nArr, paintD, DRAW);
  const guidesOn = boolVal(s.guides, true);
  const equilibrium = (e: Pt | null, k: number) => {
    if (!onG(e)) return;
    if (boolVal(s.points, false)) panel.point(e, mmCurveNamed(wordsFrom(s, d, "eLabel"), k, from), pal.ink);
    else panel.dot(e, pal.ink);
    if (!guidesOn) return;
    panel.guide(e, { x: !supplyUpright, y: true });
    markPair(panel, "y", e.y, namedVal(wordsFrom(s, d, kk.rate), k, eqStyle, from));
    markPair(panel, "x", e.x, namedVal(wordsFrom(s, d, "qLabel"), k, eqStyle, from));
  };
  equilibrium(e1, sMoves || dMoves ? 1 : 0);
  if (sMoves || dMoves) equilibrium(e2, 2);
  if (upDown && guidesOn) {
    for (const k of dMoves ? [0, 1] : [0]) markPair(panel, "y", R.high + (k ? dSh.dy : 0), mmCurveNamed(dNameW, dMoves ? k + 1 : 0, from));
  }
  return panel.finish();
};

// ================= Phillips Curve =================
const phDefaults: Record<string, unknown> = {
  srpc: true, lrpc: true, curvature: "normal", nruAt: 0.5, nru: 5, expected: 2, u2: 3, pi2: 6, fit: true, percent: "numbers",
  movement: "none", along: "up", srpcSide: "right", cause: "shock", lrpcSide: "left", size: "medium",
  expected2: 5, uShock: 6, nru2: 4, withSrpc: true, longRun: false, arrows: 2, pathArrows: true,
  pointA: true, pointB: true, pointC: true, guides: true, values: true, numberFrom: "1",
  ...expandLabels({ srpcLabel: "SRPC", lrpcLabel: "LRPC", nruLabel: "u_n", aLabel: "A", bLabel: "B", cLabel: "C", piLabel: "π", uLabel: "u" }),
  ...lookDefaults("Unemployment rate", "Inflation rate", { xFrom: "0", xTo: "10", xStep: "1", yFrom: "-1", yTo: "9", yStep: "1" }, { xEvery: 2 }),
};
type Srpc = { un: number; pe: number; c: number; k: number };
const inflationAt = (p: Srpc, u: number) => p.pe + p.k * (1 / (u - p.c) - 1 / (p.un - p.c));
const movedBy = (p: Srpc, dx: number, dy: number): Srpc => ({ un: p.un + dx, pe: p.pe + dy, c: p.c + dx, k: p.k });
function movedThrough(p: Srpc, u: number, y: number): Srpc {
  let lo = -50, hi = u - p.c - 1e-9;
  for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2; if (inflationAt(p, u - t) + t < y) lo = t; else hi = t; }
  return movedBy(p, lo, lo);
}
const phillipsRender: Render = (s, W, H, pal) => {
  const d = phDefaults, L = lookWords(s, d);
  const numeric = L.look === "numeric";
  const curvature = oneOf(s.curvature, ["gentle", "normal", "strong"], "normal");
  const BEND: Record<string, number> = { gentle: 1.6, normal: 1, strong: 0.6 };
  const movement = oneOf(s.movement, ["none", "along", "srpc", "lrpc"], "none");
  const nru = num(s.nru, 5, 0, 1e6), expected = num(s.expected, 2, -1e6, 1e6);
  const un = numeric ? nru : clamp(num(s.nruAt, 0.5, 0.4, 0.7), 0, 1) * 10;
  const down = (movement === "along" && oneOf(s.along, ["up", "down"], "up") === "down") || (movement === "srpc" && oneOf(s.srpcSide, ["right", "left"], "right") === "left");
  const pe = numeric ? expected : down ? 5 : 3.5;
  const A: Pt = { x: un, y: pe };
  let srpc1: Srpc, srpc2: Srpc | null = null, B: Pt | null = null, C: Pt | null = null, un2: number | null = null;
  if (!numeric) {
    const dd2 = BEND[curvature] * 5;
    srpc1 = { un, pe, c: un - dd2, k: dd2 * dd2 };
    const share = shiftShareOf(s.size) * 10;
    const scMove = (scale: number) => {
      let mB: Pt | null = null, mC: Pt | null = null, m2: Srpc | null = null, mUn2: number | null = null;
      if (movement === "along") {
        const u = A.x + (oneOf(s.along, ["up", "down"], "up") === "up" ? -1 : 1) * (0.7 * share + 0.5) * scale;
        mB = { x: u, y: inflationAt(srpc1, u) };
        if (boolVal(s.longRun, false)) { m2 = movedThrough(srpc1, A.x, mB.y); mC = { x: A.x, y: mB.y }; }
      } else if (movement === "srpc") {
        const t = (oneOf(s.srpcSide, ["right", "left"], "right") === "right" ? 1 : -1) * (0.5 * share + 0.3) * scale;
        m2 = movedBy(srpc1, t, t);
        mB = oneOf(s.cause, ["shock", "expectations"], "shock") === "expectations" ? { x: A.x, y: inflationAt(m2, A.x) } : { x: A.x + t, y: A.y + t };
      } else if (movement === "lrpc") {
        mUn2 = A.x + (oneOf(s.lrpcSide, ["right", "left"], "left") === "right" ? 1 : -1) * share * scale;
        if (boolVal(s.withSrpc, true)) { m2 = movedBy(srpc1, mUn2 - A.x, 0); mB = { x: mUn2, y: A.y }; }
      }
      return { B: mB, C: mC, srpc2: m2, un2: mUn2 };
    };
    let mv = scMove(1);
    for (const sc of [0.85, 0.7, 0.55, 0.4, 0.25]) {
      const xs = [mv.B?.x, mv.C?.x, mv.un2 ?? undefined].filter((v): v is number => v !== undefined);
      if (!xs.some((x) => x < 1.4 || x > 8.4)) break;
      mv = scMove(sc);
    }
    srpc2 = mv.srpc2; B = mv.B; C = mv.C; un2 = mv.un2;
  } else {
    let cB = un - BEND[curvature] * un;
    const u2v = num(s.u2, 3, 0, 1e6), pi2v = num(s.pi2, 6, -1e6, 1e6);
    if (u2v < un) cB = Math.min(cB, u2v - 0.25 * (un - u2v));
    const den = 1 / (u2v - cB) - 1 / (un - cB);
    const kk = den ? (pi2v - pe) / den : NaN;
    const dd2 = un - cB;
    srpc1 = kk > 0 && Number.isFinite(kk) ? { un, pe, c: cB, k: kk } : { un, pe, c: cB, k: dd2 * dd2 * 0.2 };
    if (movement === "along") {
      B = { x: u2v, y: inflationAt(srpc1, u2v) };
      if (boolVal(s.longRun, false)) { srpc2 = { ...srpc1, pe: B.y }; C = { x: un, y: B.y }; }
    } else if (movement === "srpc") {
      const pe2 = num(s.expected2, 5, -1e6, 1e6);
      srpc2 = { ...srpc1, pe: pe2 };
      B = oneOf(s.cause, ["shock", "expectations"], "shock") === "expectations" ? { x: un, y: pe2 } : { x: num(s.uShock, 6, 0, 1e6), y: inflationAt(srpc2, num(s.uShock, 6, 0, 1e6)) };
    } else if (movement === "lrpc") {
      un2 = num(s.nru2, 4, 0, 1e6);
      if (boolVal(s.withSrpc, true)) { srpc2 = movedBy(srpc1, un2 - un, 0); B = { x: un2, y: pe }; }
    }
  }
  let fitRange: Record<string, string> | undefined;
  if (numeric && boolVal(s.fit, true)) {
    const pts = [A, B, C, { x: num(s.u2, 3, 0, 1e6), y: num(s.pi2, 6, -1e6, 1e6) }].filter((p): p is Pt => !!p && Number.isFinite(p.x) && Number.isFinite(p.y));
    const xa = niceAxis(0, Math.max(10, 1.6 * Math.max(un, un2 ?? 0, ...pts.map((p) => p.x))), 10);
    const yHi = Math.max(1, ...pts.map((p) => p.y)) * 1.35 + 1;
    const yLo = Math.min(0, ...pts.map((p) => p.y), inflationAt(srpc1, Number(xa.to) * 0.94) || 0);
    const ya = niceAxis(yLo - 0.5, yHi, 10);
    fitRange = { xFrom: xa.from, xTo: xa.to, xStep: xa.step, yFrom: ya.from, yTo: ya.to, yStep: ya.step };
  }
  const box = numeric ? parseAxis(s, d, fitRange) : SCHEMATIC;
  const percent = oneOf(s.percent, ["numbers", "titles", "none"], "numbers");
  const xTitleW: Words = percent === "titles" && L.xTitle.mode === "text" ? { ...L.xTitle, text: `${L.xTitle.text.trim()} (%)` } : L.xTitle;
  const yTitleW: Words = percent === "titles" && L.yTitle.mode === "text" ? { ...L.yTitle, text: `${L.yTitle.text.trim()} (%)` } : L.yTitle;
  const panel = new Panel(W, H, pal, { box, numeric, gridlines: numeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: xTitleW, yTitle: yTitleW, labelScale: L.labelScale, units: percent === "numbers" ? { x: "%", y: "%" } : undefined });
  const drawBox = numeric ? box : { x0: 0.7, x1: 9.4, y0: 0.4, y1: 9.2 };
  const paintSR = seriesPaint(pal, 0), paintLR = seriesPaint(pal, 2);
  const curveOf = (p: Srpc): Pt[] => {
    const from = Math.max(drawBox.x0, p.c + 0.02);
    return graphOf((u) => inflationAt(p, u), from, drawBox.x1, 140);
  };
  const showSR = boolVal(s.srpc, true), showLR = boolVal(s.lrpc, true);
  if (showSR) {
    const r = panel.polyline(curveOf(srpc1), paintSR, { drawBox });
    panel.endLabel(r[r.length - 1], wordsFrom(s, d, "srpcLabel"), {}, paintSR);
  }
  if (srpc2 && showSR) {
    const r = panel.polyline(curveOf(srpc2), paintSR, { drawBox });
    if (!showSR) panel.endLabel(r[r.length - 1], wordsFrom(s, d, "srpcLabel"), {}, paintSR);
  }
  if (showLR) {
    const r = panel.polyline([{ x: un, y: drawBox.y0 - 1 }, { x: un, y: numeric ? box.y1 : 9.6 }], paintLR, { drawBox });
    panel.endLabel(r[r.length - 1], wordsFrom(s, d, "lrpcLabel"), { above: true }, paintLR);
  }
  if (un2 !== null && showLR) {
    const r = panel.polyline([{ x: un2, y: drawBox.y0 - 1 }, { x: un2, y: numeric ? box.y1 : 9.6 }], paintLR, { drawBox });
    panel.endLabel(r[r.length - 1], wordsFrom(s, d, "lrpcLabel"), { above: true }, paintLR);
  }
  const from2 = strVal(s.numberFrom, "1", 5);
  const nruW = wordsFrom(s, d, "nruLabel");
  const naturals = [un, ...(un2 !== null ? [un2] : [])];
  if (showLR) naturals.forEach((u, k2) => { if (u > box.x0 && u < box.x1) panel.mark("x", u, numbered(nruW, naturals.length > 1 ? k2 + 1 : 0, from2)); });
  const ptsMap: Array<{ p: Pt | null; on: boolean; key: string }> = [
    { p: A, on: boolVal(s.pointA, true), key: "aLabel" },
    { p: B, on: boolVal(s.pointB, true), key: "bLabel" },
    { p: C, on: boolVal(s.pointC, true), key: "cLabel" },
  ];
  const onG = (p: Pt | null): p is Pt => !!p && p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1;
  const guidesOn = boolVal(s.guides, true);
  for (const it of ptsMap) {
    if (!it.on || !onG(it.p)) continue;
    panel.point(it.p, wordsFrom(s, d, it.key), pal.ink, { side: "above" });
    if (guidesOn && boolVal(s.values, true)) {
      panel.guide(it.p);
      if (!naturals.some((u) => Math.abs(u - it.p!.x) < 1e-9)) panel.mark("x", it.p.x, wordsFrom(s, d, "uLabel"));
      panel.mark("y", it.p.y, wordsFrom(s, d, "piLabel"));
    } else if (guidesOn) panel.guide(it.p);
  }
  const nArr = clamp(Math.round(num(s.arrows, 2, 0, 3)), 0, 3);
  if (srpc2 && movement === "srpc" && nArr) {
    const dx = srpc2.un - srpc1.un, dy = srpc2.pe - srpc1.pe;
    panel.shiftArrows(curveOf(srpc1), dx, dy, nArr, paintSR, drawBox);
  }
  if (boolVal(s.pathArrows, true) && nArr) {
    const seq = [A, B, C].filter(onG);
    for (let i = 1; i < seq.length; i++) panel.arrowData(seq[i - 1], seq[i], pal.ink);
  }
  return panel.finish();
};

// ================= Production Possibilities =================
const PPC_POINTS = "A,on,0;B,on,0.45;C,on,0.75;D,on,0.95";
const ppcDefaults: Record<string, unknown> = {
  countries: "one", shape: "out", bow: 2, xMax: 100, yMax: 100, fit: true, points: PPC_POINTS,
  shift: "none", shiftDir: "out", shiftSize: "medium", xMax2: 120, yMax2: 120, arrows: 2,
  steps: false, deltas: true, guides: false, aX: 40, aY: 20, bX: 30, bY: 30, intercepts: true,
  pointMode: "text", captionMode: "text", numberFrom: "1",
  ...expandLabels({ curveLabel: "PPC", aName: "Country A", bName: "Country B" }),
  ...lookDefaults("Consumer goods", "Capital goods", { xFrom: "0", xTo: "140", xStep: "10", yFrom: "0", yTo: "140", yStep: "10" }),
};
const clamp01 = (v: number) => clamp(v, 0, 1);
function superellipseBend(n: number) {
  const height = (u: number) => Math.pow(Math.max(0, 1 - Math.pow(clamp01(u), n)), 1 / n);
  return { height, round: (f: number) => ({ x: Math.pow(Math.sin((Math.PI / 2) * clamp01(f)), 2 / n), y: Math.pow(Math.cos((Math.PI / 2) * clamp01(f)), 2 / n) }), draw: (X: number, Y: number) => bowed(X, Y, n, 120) };
}
function pulledInBend(c: number) {
  const a2 = 1 - 2 * c;
  const at = (t: number): Pt => ({ x: 2 * c * t * (1 - t) + t * t, y: (1 - t) * (1 - t) + 2 * c * t * (1 - t) });
  const tOf = (u: number) => (-c + Math.sqrt(c * c + a2 * clamp01(u))) / a2;
  return { height: (u: number) => at(tOf(u)).y, round: (f: number) => at(clamp01(f)), draw: (X: number, Y: number) => Array.from({ length: 121 }, (_, k) => { const p = at(k / 120); return { x: p.x * X, y: p.y * Y }; }) };
}
const ppcRender: Render = (s, W, H, pal) => {
  const d = ppcDefaults, L = lookWords(s, d);
  const numeric = L.look === "numeric";
  const shapeKind = oneOf(s.shape, ["out", "straight", "in"], "out");
  const bowV = num(s.bow, 2, 1.2, 4);
  const bend = shapeKind === "out" ? superellipseBend(bowV) : shapeKind === "in" ? pulledInBend(0.5 - 0.3 * (1 - 1 / Math.max(1, bowV))) : superellipseBend(1);
  const straight = superellipseBend(1);
  const countries = oneOf(s.countries, ["one", "together", "side"], "one");
  const xMax = num(s.xMax, 100, 0, 1e9), yMax = num(s.yMax, 100, 0, 1e9);
  const shiftKind = oneOf(s.shift, ["none", "both", "x", "y"], "none");
  const shiftDir = oneOf(s.shiftDir, ["out", "in"], "out");
  const movesX = shiftKind === "both" || shiftKind === "x", movesY = shiftKind === "both" || shiftKind === "y";
  let X1: number, Y1: number, X2: number, Y2: number;
  if (numeric) { X1 = xMax; Y1 = yMax; X2 = movesX ? num(s.xMax2, 120, 0, 1e9) : xMax; Y2 = movesY ? num(s.yMax2, 120, 0, 1e9) : yMax; }
  else {
    const dd3 = shiftShareOf(s.shiftSize) * 10;
    const inner = Math.min(8, 9.2 - dd3);
    const ends = (moves: boolean): [number, number] => (!moves ? (shiftKind !== "none" && shiftDir === "out" ? [inner, inner] : [8, 8]) : shiftDir === "out" ? [inner, inner + dd3] : [8, 8 - dd3]);
    [X1, X2] = ends(movesX); [Y1, Y2] = ends(movesY);
  }
  const paintCurve = seriesPaint(pal, 0), paintCurve2 = seriesPaint(pal, 1);
  const pointMode = oneOf(s.pointMode, MODES, "text"), captionMode = oneOf(s.captionMode, MODES, "text");
  const drawOne = (sub: PanelOpts["sub"] | undefined, box: AxisRange, isNumeric: boolean, curvePts: Pt[], curvePts2: Pt[] | null, ptRows: Array<{ name: string; place: string; at: Pt; caption: string }>, opts: { guidesOn: boolean; steps: boolean; curveName?: Words; innerPaint?: string }) => {
    const panel = new Panel(W, H, pal, { box, numeric: isNumeric, gridlines: isNumeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: sub ? undefined : L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale, sub });
    const r1 = panel.polyline(curvePts, paintCurve, {});
    if (!curvePts2) panel.endLabel(r1[r1.length - 1], opts.curveName, {}, paintCurve);
    if (curvePts2) {
      const r2 = panel.polyline(curvePts2, paintCurve, {});
      panel.endLabel(r1[r1.length - 1], opts.curveName, {}, paintCurve);
      void r2;
    }
    const placed: Pt[] = [];
    for (const row of ptRows) {
      placed.push(row.at);
      panel.dot(row.at, pal.ink);
      const q = panel.pix(row.at);
      const nameW: Words = { text: row.name, mode: pointMode };
      if (shows(nameW)) {
        const anchor = q.x < (sub ? sub.x + sub.w : W) - 60 ? "start" : "end";
        panel.queueWords(nameW, anchor === "start" ? q.x + 8 : q.x - 8, q.y - 6, anchor);
      }
      const capTxt = row.caption || ({ on: "Efficient", on2: "Efficient", inside: "Inefficient", outside: "Unattainable", at: "" } as Record<string, string>)[row.place] || "";
      const capW: Words = { text: capTxt, mode: captionMode };
      if (shows(capW)) panel.queueWords(capW, q.x, q.y + panel.size + 8);
      if (opts.guidesOn) panel.guide(row.at);
    }
    if (opts.steps) {
      const onPts = ptRows.filter((r) => r.place === "on" || r.place === "on2").map((r) => r.at);
      for (let i = 1; i < onPts.length; i++) {
        const a3 = onPts[i - 1], b3 = onPts[i];
        const mid: Pt = { x: b3.x, y: a3.y };
        panel.polyline([a3, mid, b3], pal.ink, { dash: "6 5", width: 1.4 });
        if (boolVal(s.deltas, true)) {
          const dxTxt = fmtNum(b3.x - a3.x), dyTxt = fmtNum(b3.y - a3.y);
          const q1 = panel.pix({ x: (a3.x + mid.x) / 2, y: a3.y });
          const q2 = panel.pix(mid);
          panel.queueWords({ text: `Δ${dxTxt}`, mode: "text" }, q1.x, q1.y - 5);
          const q3 = panel.pix({ x: mid.x, y: (mid.y + b3.y) / 2 });
          void q2;
          panel.queueWords({ text: `Δ${dyTxt}`, mode: "text" }, q3.x + 8, q3.y, "start");
        }
      }
    }
    return panel;
  };
  if (countries === "side") {
    const aX = num(s.aX, 40, 0, 1e9), aY = num(s.aY, 20, 0, 1e9), bX = num(s.bX, 30, 0, 1e9), bY = num(s.bY, 30, 0, 1e9);
    const mk = (sub: PanelOpts["sub"], X: number, Y: number, nameKey: string, paint: string) => {
      const box: AxisRange = numeric
        ? (boolVal(s.fit, true) ? (() => { const f = fitted(0, Math.max(1, X) * 1.1, 0, Math.max(1, Y) * 1.1, 10); const r = parseAxis(s, d, f); return r; })() : parseAxis(s, d))
        : { x0: 0, x1: Math.max(X, 1) * 1.25, y0: 0, y1: Math.max(Y, 1) * 1.25, xStep: Math.max(X, 1) / 8, yStep: Math.max(Y, 1) / 8 };
      const panel = new Panel(W, H, pal, { box, numeric, gridlines: numeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: undefined, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale, sub });
      const r = panel.polyline(straight.draw(X, Y), paint, {});
      panel.endLabel(r[r.length - 1], wordsFrom(s, d, nameKey), { above: true }, paint);
      if (boolVal(s.intercepts, true)) {
        panel.mark("x", X, { text: fmtNum(X), mode: "text" });
        panel.mark("y", Y, { text: fmtNum(Y), mode: "text" });
      }
      return panel.finish();
    };
    return mk({ x: 0, y: 0, w: W / 2, h: H }, aX, aY, "aName", paintCurve) + mk({ x: W / 2, y: 0, w: W / 2, h: H }, bX, bY, "bName", paintCurve2);
  }
  if (countries === "together") {
    const aX = num(s.aX, 40, 0, 1e9), aY = num(s.aY, 20, 0, 1e9), bX = num(s.bX, 30, 0, 1e9), bY = num(s.bY, 30, 0, 1e9);
    let box: AxisRange;
    if (numeric && boolVal(s.fit, true)) box = parseAxis(s, d, fitted(0, Math.max(1, aX, bX) * 1.1, 0, Math.max(1, aY, bY) * 1.1, 10));
    else if (numeric) box = parseAxis(s, d);
    else { const mx = Math.max(aX, bX), my = Math.max(aY, bY); box = { x0: 0, x1: mx * 1.25, y0: 0, y1: my * 1.25, xStep: mx / 8, yStep: my / 8 }; }
    const panel = new Panel(W, H, pal, { box, numeric, gridlines: numeric && L.gridlines, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
    const rA = panel.polyline(straight.draw(aX, aY), paintCurve, {});
    panel.endLabel(rA[rA.length - 1], wordsFrom(s, d, "aName"), { atStart: true }, paintCurve);
    const rB = panel.polyline(straight.draw(bX, bY), paintCurve2, {});
    panel.endLabel(rB[rB.length - 1], wordsFrom(s, d, "bName"), { atStart: true }, paintCurve2);
    if (boolVal(s.intercepts, true)) {
      panel.mark("x", aX, { text: fmtNum(aX), mode: "text" }); panel.mark("y", aY, { text: fmtNum(aY), mode: "text" });
      panel.mark("x", bX, { text: fmtNum(bX), mode: "text" }); panel.mark("y", bY, { text: fmtNum(bY), mode: "text" });
    }
    return panel.finish();
  }
  // one country
  let box: AxisRange;
  if (numeric) {
    if (boolVal(s.fit, true)) {
      const ptsText = strVal(s.points, PPC_POINTS, 600);
      const rows0 = parsePpcPoints(ptsText);
      const placed = rows0.map((r) => ppcPlace(r, s, d, bend, true, X1, Y1, X2, Y2));
      const mx = Math.max(1e-9, X1, X2, ...placed.map((p) => p.x)), my = Math.max(1e-9, Y1, Y2, ...placed.map((p) => p.y));
      box = parseAxis(s, d, fitted(0, mx * 1.1, 0, my * 1.1, boolVal(s.steps, false) ? 12 : 10));
    } else box = parseAxis(s, d);
  } else box = SCHEMATIC;
  const ptsText = strVal(s.points, PPC_POINTS, 600);
  const rows0 = parsePpcPoints(ptsText);
  const ptRows = rows0.map((r) => ({ name: r.name, place: r.place, at: ppcPlace(r, s, d, bend, numeric, X1, Y1, X2, Y2), caption: r.caption }));
  const panel = drawOne(undefined, box, numeric, bend.draw(X1, Y1), (X2 !== X1 || Y2 !== Y1) ? bend.draw(X2, Y2) : null, ptRows, { guidesOn: boolVal(s.guides, false), steps: boolVal(s.steps, false), curveName: wordsFrom(s, d, "curveLabel") });
  const nArr = clamp(Math.round(num(s.arrows, 2, 0, 3)), 0, 3);
  if ((X2 !== X1 || Y2 !== Y1) && nArr) {
    const fracs: Record<string, number[][]> = { both: [[], [0.5], [0.3, 0.7], [0.2, 0.5, 0.8]], x: [[], [0.72], [0.6, 0.85], [0.5, 0.68, 0.86]], y: [[], [0.28], [0.15, 0.4], [0.14, 0.32, 0.5]] };
    const fr = (fracs[shiftKind] ?? [[], [0.5], [0.3, 0.7], [0.2, 0.5, 0.8]])[nArr] ?? [];
    for (const f of fr) {
      const pRound = bend.round(f);
      panel.arrowData({ x: pRound.x * X1, y: pRound.y * Y1 }, { x: pRound.x * X2, y: pRound.y * Y2 }, paintCurve);
    }
  }
  return panel.finish();
};
type PpcRow = { name: string; place: string; a: number; b: number; caption: string };
function parsePpcPoints(txt: string): PpcRow[] {
  const PLACES = ["on", "on2", "inside", "outside", "at"];
  return txt.split(";").filter((r) => r.trim()).slice(0, 64).map((row) => {
    const parts = row.split(",");
    const numOr = (v: string | undefined, fb: number) => (v !== undefined && v.trim() && Number.isFinite(Number(v)) ? Number(v) : fb);
    const placeRaw = (parts[1] ?? "on").trim();
    return {
      name: (parts[0] ?? "").trim().slice(0, 40),
      place: PLACES.includes(placeRaw) ? placeRaw : "on",
      a: numOr(parts[2], 0.5), b: numOr(parts[3], 0),
      caption: (parts[4] ?? "").trim().slice(0, 40),
    };
  });
}
function ppcPlace(r: PpcRow, s: S, d: Record<string, unknown>, bend: ReturnType<typeof superellipseBend>, numeric: boolean, X1: number, Y1: number, X2: number, Y2: number): Pt {
  void s; void d;
  if (r.place === "at") {
    if (numeric) return { x: r.a, y: r.b };
    const xm = num(s.xMax, 100, 0, 1e9), ym = num(s.yMax, 100, 0, 1e9);
    return { x: xm > 0 ? (r.a / xm) * X1 : 0, y: ym > 0 ? (r.b / ym) * Y1 : 0 };
  }
  const onP = (X: number, Y: number, t: number): Pt => { const u = clamp01(t); return { x: u * X, y: Y * bend.height(u) }; };
  const base = r.place === "on2" && (X2 !== X1 || Y2 !== Y1) ? onP(X2, Y2, r.a) : onP(X1, Y1, r.a);
  if (r.place === "inside") return { x: base.x * 0.6, y: base.y * 0.6 };
  if (r.place === "outside") {
    let k = 1.2;
    if (!numeric) {
      const reachMin = Math.min(...[10 / Math.max(base.x, 1e-9), 10 / Math.max(base.y, 1e-9)]);
      k = Math.min(k, (1 + reachMin) / 2);
    }
    return { x: base.x * k, y: base.y * k };
  }
  return base;
}

export const ECONOMICS_FIGURES: StemFigureRendererDef[] = [
  { type: "economics_ad_as", subject: "economics", label: "AD–AS", defaults: adDefaults, render: adAsRender },
  { type: "economics_business_cycle", subject: "economics", label: "Business Cycle", defaults: bcDefaults, render: businessCycleRender },
  { type: "economics_cost_revenue_curves", subject: "economics", label: "Cost & Revenue Curves", defaults: crDefaults, render: costRevenueRender },
  { type: "economics_money_markets", subject: "economics", label: "Money Markets", defaults: mmDefaults, render: moneyMarketsRender },
  { type: "economics_phillips_curve", subject: "economics", label: "Phillips Curve", defaults: phDefaults, render: phillipsRender },
  { type: "economics_production_possibilities", subject: "economics", label: "Production Possibilities", defaults: ppcDefaults, render: ppcRender },
  { type: "economics_supply_demand", subject: "economics", label: "Supply & Demand", defaults: sdDefaults, render: supplyDemandRender },
];
