// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, finite, label, lineEl, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Words = { text: string; mode: string };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const MODES = ["text", "blank", "none"] as const;
const DASHES: Array<string | undefined> = [undefined, "12 7", "3 5"];
const LABEL_SCALES: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };

const strVal = (v: unknown, fallback: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fallback);
const boolVal = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const labelScaleOf = (v: unknown): number => LABEL_SCALES[oneOf(v, ["small", "medium", "large"], "medium")] ?? 1;
const wordsFrom = (s: S, d: Record<string, unknown>, key: string, max = 40): Words => ({
  text: strVal(s[key], typeof d[key] === "string" ? (d[key] as string) : "", max),
  mode: oneOf(s[`${key}Mode`], MODES, (typeof d[`${key}Mode`] === "string" ? (d[`${key}Mode`] as (typeof MODES)[number]) : "text")),
});
const shows = (w: Words | undefined): w is Words => !!w && (w.mode === "blank" || (w.mode === "text" && !!w.text.trim()));
const estW = (txt: string, size: number) => txt.length * size * 0.56 + 4;
const paintChunk = (kind: "fill" | "stroke", paint: string) =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const strokeChunk = (paint: string, width: number, dash?: string, opacity?: number) =>
  `${paintChunk("stroke", paint)} stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opacity != null ? ` opacity="${clamp(opacity, 0, 1)}"` : ""}`;

// Numbers as written: no float noise, no exponent notation.
function expandExpString(s: string): string {
  if (!/[eE]/.test(s)) return s;
  const [mant, expStr] = s.split(/[eE]/);
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp)) return s;
  const neg = mant.startsWith("-");
  const m = neg ? mant.slice(1) : mant;
  const dot = m.indexOf(".");
  const intPart = dot >= 0 ? m.slice(0, dot) : m;
  const fracPart = dot >= 0 ? m.slice(dot + 1) : "";
  const digits = intPart + fracPart;
  const pointPos = intPart.length + exp;
  let out: string;
  if (pointPos <= 0) out = `0.${"0".repeat(-pointPos)}${digits}`;
  else if (pointPos >= digits.length) out = digits + "0".repeat(pointPos - digits.length);
  else out = `${digits.slice(0, pointPos)}.${digits.slice(pointPos)}`;
  return neg ? `-${out}` : out;
}
function expandExp(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const t = String(Object.is(n, -0) ? 0 : n);
  return /[eE]/.test(t) ? expandExpString(t) : t;
}
const fmtPlain = (v: number): string => {
  if (!Number.isFinite(v)) return "0";
  const n = Number(v.toPrecision(10));
  const t = expandExp(Object.is(n, -0) ? 0 : n);
  return t.replace(/^-?\d{4,}(?=\.)/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, ",")).replace(/^(-?\d{4,})/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, ",")).replace("-", "−");
};
const fmtTick = fmtPlain;
const numText = (v: number): string => (Number.isFinite(v) ? expandExp(Number(v.toPrecision(6))).replace("-", "−") : "0");
const tidy = (v: number) => (Number.isFinite(v) ? Number(v.toPrecision(12)) : 0);

// ---- axis ranges (ported from upstream graph/axes readAxes + PLAIN_NUMBERS) ----
type AxisRange = { x0: number; x1: number; y0: number; y1: number; xStep: number; yStep: number };
function parseAxis(s: S, d: Record<string, unknown>, fitRange?: Record<string, string>): AxisRange {
  const src: Record<string, unknown> = fitRange ?? s;
  const rd = (key: string) => {
    const raw = src === s ? s[key] : src[key];
    const txt = typeof raw === "string" ? raw : typeof d[key] === "string" ? (d[key] as string) : "";
    const v = Number(String(txt).replace(/−/g, "-").trim());
    const fb = Number(d[key]);
    return clamp(Number.isFinite(v) ? v : Number.isFinite(fb) ? fb : 0, -1e12, 1e12);
  };
  const mk = (from: number, to: number, step: number, fbFrom: number, fbTo: number, fbStep: number) => {
    const F = Number.isFinite(fbFrom) ? fbFrom : 0, T = Number.isFinite(fbTo) && fbTo > F ? fbTo : F + 10, ST = Number.isFinite(fbStep) && fbStep > 0 ? fbStep : 1;
    if (!(to > from) || !(step > 0) || !Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step)) return { a: F, b: T, step: ST };
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return { a: from, b: from + blocks * step, step };
  };
  const X = mk(rd("xFrom"), rd("xTo"), rd("xStep"), Number(d.xFrom), Number(d.xTo), Number(d.xStep));
  const Y = mk(rd("yFrom"), rd("yTo"), rd("yStep"), Number(d.yFrom), Number(d.yTo), Number(d.yStep));
  return { x0: X.a, x1: X.b, y0: Y.a, y1: Y.b, xStep: X.step, yStep: Y.step };
}
// Clipping a polyline to a data box (Liang-Barsky per segment), returning runs.
function clipRuns(ptsIn: Pt[], box: { x0: number; x1: number; y0: number; y1: number }): Pt[][] {
  const pts = ptsIn.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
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

// ---- compact graph panel (mirrors economics.ts graph-panel pattern locally) ----
interface PanelOpts {
  box: AxisRange; numeric: boolean; gridlines: boolean; numbers?: boolean; xEvery: number; yEvery: number;
  title?: Words; xTitle?: Words; yTitle?: Words; labelScale?: number; topPad?: number;
  sub?: { x: number; y: number; w: number; h: number };
}
class Panel {
  W: number; H: number; pal: StemFigurePalette; opts: PanelOpts;
  ox: number; oy: number; cw: number; ch: number; L: number; T: number; R: number; B: number;
  plotW = 0; plotH = 0; size: number;
  guides: string[] = []; curves: string[] = []; arrows: string[] = []; points: string[] = []; labels: string[] = [];
  marksY: Array<{ at: number; w: Words }> = []; marksX: Array<{ at: number; w: Words }> = [];
  constructor(W: number, H: number, pal: StemFigurePalette, opts: PanelOpts) {
    this.W = W; this.H = H; this.pal = pal; this.opts = opts;
    this.ox = opts.sub?.x ?? 0; this.oy = opts.sub?.y ?? 0;
    this.cw = opts.sub?.w ?? W; this.ch = opts.sub?.h ?? H;
    this.L = opts.sub ? clamp((opts.numeric ? 58 : 40) * (this.cw / Math.max(W, 1)) + 14, 26, 90) : opts.numeric ? 60 : 44;
    this.T = (opts.sub ? 26 : 32) + (opts.topPad ?? 0);
    this.R = opts.sub ? 30 : 52;
    this.B = opts.numeric ? (shows(opts.xTitle) ? 58 : 40) : shows(opts.xTitle) ? 48 : 34;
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
  get plotTop(): number { return this.oy + this.T; }
  get xEnd(): number { return this.ox + this.L + this.plotW; }
  clampX(x: number, anchor: string, wdt: number): number {
    const lo = this.ox + 2, hi = this.ox + this.cw - 2;
    if (anchor === "start") return clamp(x, lo, Math.max(lo, hi - Math.min(wdt, this.cw - 4)));
    if (anchor === "end") return clamp(x, Math.min(hi, lo + Math.min(wdt, this.cw - 4)), hi);
    const half = Math.min(wdt, this.cw - 4) / 2;
    return clamp(x, lo + half, hi - half);
  }
  drawWords(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string): string {
    if (!shows(w)) return "";
    const sz = size ?? this.size;
    const cy = clamp(finite(y, this.oy + this.T), this.oy + 11, this.oy + this.ch - 3);
    if (w.mode === "blank") {
      const bw = 70;
      const cx = this.clampX(x, anchor, bw);
      const x1 = anchor === "start" ? cx : anchor === "end" ? cx - bw : cx - bw / 2;
      const a = clamp(x1 - this.ox, 2, this.cw - 2), b2 = clamp(x1 + bw - this.ox, 2, this.cw - 2);
      return lineEl(this.ox + a, cy - 3, this.ox + b2, cy - 3, this.pal, { width: 1.5 });
    }
    const wdt = estW(w.text, sz);
    const cx = this.clampX(x, anchor, wdt);
    return label(w.text, cx, cy, this.pal, { anchor, size: sz, color: paint });
  }
  queueWords(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string) {
    this.labels.push(this.drawWords(w, x, y, anchor, size, paint));
  }
  textAt(txt: string, x: number, y: number, anchor = "middle", size?: number, paint?: string) {
    if (txt) this.queueWords({ text: txt, mode: "text" }, x, y, anchor, size, paint);
  }
  blankAt(x: number, y: number, anchor = "middle", bw = 70) {
    const cx = this.clampX(x, anchor, bw);
    const x1 = anchor === "start" ? cx : anchor === "end" ? cx - bw : cx - bw / 2;
    const a = clamp(x1 - this.ox, 2, this.cw - 2), b2 = clamp(x1 + bw - this.ox, 2, this.cw - 2);
    const cy = clamp(finite(y, this.oy + this.T), this.oy + 11, this.oy + this.ch - 3);
    this.labels.push(lineEl(this.ox + a, cy - 3, this.ox + b2, cy - 3, this.pal, { width: 1.5 }));
  }
  polyline(pts: Pt[], paint: string, o: { dash?: string; width?: number; drawBox?: AxisRange | { x0: number; x1: number; y0: number; y1: number }; opacity?: number } = {}): Pt[][] {
    const runs = clipRuns(pts, o.drawBox ?? this.opts.box);
    for (const run of runs) {
      const points = run.map((p) => { const q = this.pix(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(" ");
      this.curves.push(`<polyline points="${points}" fill="none" ${strokeChunk(paint, o.width ?? 2.5, o.dash, o.opacity)} />`);
    }
    return runs;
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
    if (!Number.isFinite(at)) return;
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
    this.arrows.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b2.x.toFixed(1)}" y2="${b2.y.toFixed(1)}" ${strokeChunk(paint, 2)} /><polygon points="${b2.x.toFixed(1)},${b2.y.toFixed(1)} ${back(1)} ${back(-1)}" ${paintChunk("fill", paint)} stroke="none" />`);
  }
  finish(): string {
    const b = this.opts.box, pal = this.pal;
    let grid = "";
    if (this.opts.numeric && this.opts.gridlines) {
      const gLine = (x1: number, y1: number, x2: number, y2: number) =>
        `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${paintChunk("stroke", pal.muted)} stroke-width="1" opacity="0.25" />`;
      const xs = b.xStep > 0 ? b.xStep : 1, ys = b.yStep > 0 ? b.yStep : 1;
      for (let x = Math.ceil(b.x0 / xs - 1e-9) * xs; x <= b.x1 + 1e-9; x += xs) { const q = this.pix({ x, y: b.y0 }); grid += gLine(q.x, this.plotTop, q.x, this.gridBottom); if (xs <= 0) break; }
      for (let y = Math.ceil(b.y0 / ys - 1e-9) * ys; y <= b.y1 + 1e-9; y += ys) { const q = this.pix({ x: b.x0, y }); grid += gLine(this.ox + this.L, q.y, this.xEnd, q.y); if (ys <= 0) break; }
    }
    const ink = pal.ink;
    const axisStr =
      `<line x1="${this.axisX.toFixed(1)}" y1="${this.axisY.toFixed(1)}" x2="${this.xEnd.toFixed(1)}" y2="${this.axisY.toFixed(1)}" ${strokeChunk(ink, 2)} />` +
      `<polygon points="${this.xEnd.toFixed(1)},${this.axisY.toFixed(1)} ${(this.xEnd - 11).toFixed(1)},${(this.axisY - 4.5).toFixed(1)} ${(this.xEnd - 11).toFixed(1)},${(this.axisY + 4.5).toFixed(1)}" ${paintChunk("fill", ink)} stroke="none" />` +
      `<line x1="${this.axisX.toFixed(1)}" y1="${this.axisY.toFixed(1)}" x2="${this.axisX.toFixed(1)}" y2="${this.plotTop.toFixed(1)}" ${strokeChunk(ink, 2)} />` +
      `<polygon points="${this.axisX.toFixed(1)},${this.plotTop.toFixed(1)} ${(this.axisX - 4.5).toFixed(1)},${(this.plotTop + 11).toFixed(1)} ${(this.axisX + 4.5).toFixed(1)},${(this.plotTop + 11).toFixed(1)}" ${paintChunk("fill", ink)} stroke="none" />`;
    let extras = "";
    const numbersOn = this.opts.numeric && this.opts.numbers !== false;
    if (numbersOn) {
      const xe = Math.max(1, Math.round(this.opts.xEvery) || 1), ye = Math.max(1, Math.round(this.opts.yEvery) || 1);
      const xInside = Math.abs(this.axisY - this.gridBottom) > 0.5;
      const tickY = xInside ? this.gridBottom + 15 : this.axisY + 16;
      for (let k = 0; ; k++) {
        const x = b.x0 + k * b.xStep * xe;
        if (x > b.x1 + 1e-9 || k > 60 || !(b.xStep > 0)) break;
        const q = this.pix({ x, y: b.y0 });
        const txt = fmtTick(x);
        extras += label(txt, this.clampX(q.x, "middle", estW(txt, 11)), tickY, pal, { size: 11 });
      }
      for (let k = 0; ; k++) {
        const y = b.y0 + k * b.yStep * ye;
        if (y > b.y1 + 1e-9 || k > 60 || !(b.yStep > 0)) break;
        const q = this.pix({ x: b.x0, y });
        const txt = fmtTick(y);
        const tx = Math.max(this.axisX - 6, this.ox + 2 + estW(txt, 11));
        extras += label(txt, Math.min(tx, this.xEnd), q.y + 4, pal, { anchor: "end", size: 11 });
      }
    }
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
    let wordsStr = "";
    if (shows(this.opts.yTitle)) {
      const wdt = this.opts.yTitle!.mode === "blank" ? 70 : estW(this.opts.yTitle!.text, this.size);
      const cx = clamp(this.axisX, this.ox + wdt / 2 + 3, this.ox + this.cw - wdt / 2 - 3);
      wordsStr += this.drawWords(this.opts.yTitle, cx, this.plotTop - 8);
    }
    if (shows(this.opts.xTitle)) {
      const by = this.marksX.length ? markRowY + this.size + 5 : xInside ? this.gridBottom + (this.opts.numeric ? 34 : 22) : this.axisY + (this.opts.numeric ? 36 : 22);
      const centre = (this.ox + this.L + this.xEnd) / 2;
      wordsStr += this.drawWords(this.opts.xTitle, centre, by, "middle");
    }
    if (!this.opts.sub && shows(this.opts.title)) wordsStr += this.drawWords(this.opts.title, this.ox + this.cw / 2, this.oy + 17, "middle", this.size + 2);
    return grid + axisStr + this.guides.join("") + this.curves.join("") + this.arrows.join("") + this.points.join("") + extras + this.labels.join("") + wordsStr;
  }
}
function gridWords(s: S, d: Record<string, unknown>) {
  return {
    title: wordsFrom(s, d, "title", 120), xTitle: wordsFrom(s, d, "xTitle", 120), yTitle: wordsFrom(s, d, "yTitle", 120),
    xEvery: num(s.xEvery, Number(d.xEvery ?? 1), 0, 10), yEvery: num(s.yEvery, Number(d.yEvery ?? 1), 0, 10),
    labelScale: labelScaleOf(s.labelSize),
  };
}
const gridDefaults = (o: {
  xFrom: string; xTo: string; xStep: string; xEvery: number; yFrom: string; yTo: string; yStep: string; yEvery: number;
  xTitle: string; yTitle: string; xLabel?: string; yLabel?: string; xEndCap?: string; yEndCap?: string;
}) => ({
  xFrom: o.xFrom, xTo: o.xTo, xStep: o.xStep, xEvery: o.xEvery,
  yFrom: o.yFrom, yTo: o.yTo, yStep: o.yStep, yEvery: o.yEvery,
  title: "", titleMode: "none", xTitle: o.xTitle, xTitleMode: "text", yTitle: o.yTitle, yTitleMode: "text",
  xLabel: o.xLabel ?? "x", xLabelMode: "none", yLabel: o.yLabel ?? "y", yLabelMode: "none",
  xStartCap: "none", xEndCap: o.xEndCap ?? "none", yStartCap: "none", yEndCap: o.yEndCap ?? "none",
  minor: 0, labelSize: "medium",
});
const seededRandom = (seed: number) => {
  let a = Math.floor(finite(seed, 1)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const SUBS: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
const SUPS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻" };
const mapDigits = (txt: string, table: Record<string, string>) => [...txt].map((c) => table[c] ?? c).join("");
// Key-text to plain characters: _{12}/_2 lowered, ^{3+}/^x raised, bare digits after a letter lowered.
function plainKey(input: string): string {
  let out = "";
  const s = String(input).slice(0, 400);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if ((c === "_" || c === "^") && i + 1 < s.length) {
      let j = i + 1, inner = "";
      if (s[j] === "{") { const end = s.indexOf("}", j); if (end > j) { inner = s.slice(j + 1, end); j = end + 1; } }
      else inner = s[j++];
      out += mapDigits(inner, c === "_" ? SUBS : SUPS);
      i = j - 1;
      continue;
    }
    if (/\d/.test(c) && i > 0 && /[A-Za-z)\]]/.test(out[out.length - 1] ?? "")) { out += SUBS[c] ?? c; continue; }
    out += c;
  }
  return out;
}
// ================= Titration curve =================
const TITRATION_ANALYTES = ["strong-acid", "weak-acid", "strong-base", "weak-base"] as const;
type TitrationChemistry = { analyte: string; analyteM: number; analyteMl: number; titrantM: number; pK: number };
type TitrationPoints = { startPH: number; eqMl: number; eqPH: number; endPH: number };
const TIT_PKW = 14, TIT_KW = 10 ** -14;
const titIsBase = (a: string) => a.endsWith("base");
const titIsWeak = (a: string) => a.startsWith("weak");
type AcidFlask = { ca: number; va: number; cb: number; ka: number };
function titAcidPH({ ca, va, cb, ka }: AcidFlask, v: number): number {
  const total = va + v;
  if (!(total > 0)) return 7;
  const na = (cb * v) / total, ct = (ca * va) / total;
  const excess = (h: number) => h + na - (Number.isFinite(ka) ? (ct * ka) / (ka + h) : ct) - TIT_KW / h;
  let lo = -20, hi = 3;
  for (let i = 0; i < 70; i++) { const mid = (lo + hi) / 2; if (excess(10 ** mid) > 0) hi = mid; else lo = mid; }
  return -(lo + hi) / 2;
}
const titFlaskOf = (c: TitrationChemistry): AcidFlask => ({ ca: c.analyteM, va: c.analyteMl, cb: c.titrantM, ka: titIsWeak(c.analyte) ? 10 ** -c.pK : Infinity });
const titEquivalenceMl = (c: TitrationChemistry) => (c.analyteM * c.analyteMl) / c.titrantM;
function titPhAt(c: TitrationChemistry, v: number): number {
  const p = titAcidPH(titFlaskOf(c), v);
  return titIsBase(c.analyte) ? TIT_PKW - p : p;
}
const titKeyPointsOf = (c: TitrationChemistry, endMl: number): TitrationPoints => {
  const eqMl = titEquivalenceMl(c);
  return { startPH: titPhAt(c, 0), eqMl, eqPH: titPhAt(c, eqMl), endPH: titPhAt(c, endMl) };
};
function titGuessFlask(weak: boolean, p: TitrationPoints, endMl: number): AcidFlask {
  const cl = (v: number, lo: number, hi: number) => clamp(finite(v, lo), lo, hi);
  const fEnd = p.eqMl > 0 ? endMl / p.eqMl : 2;
  const rFor = (ca: number) => cl((ca * (fEnd - 1) * 10 ** (TIT_PKW - p.endPH) - 1) / (fEnd || 1), 0.05, 20);
  let ca = cl(10 ** -p.startPH, 1e-7, 10), ka = Infinity, r = rFor(ca);
  if (weak) {
    for (let i = 0; i < 40; i++) {
      const dilution = Math.log10(1 + r) / 2;
      ca = cl(10 ** (-(TIT_PKW / 2 - (p.eqPH - p.startPH) - dilution)), 1e-7, 10);
      ka = 10 ** -cl(p.startPH + p.eqPH - TIT_PKW / 2 + dilution, 0.5, 13);
      r = rFor(ca);
    }
  }
  const va = p.eqMl / r;
  return { ca, va: finite(va, p.eqMl), cb: (ca * va) / (p.eqMl || 1), ka };
}
function titSolve(aIn: number[][], bIn: number[]): number[] {
  const n = bIn.length;
  const m = aIn.map((row, i) => [...row, bIn[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let k = c + 1; k < n; k++) if (Math.abs(m[k][c]) > Math.abs(m[pivot][c])) pivot = k;
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || !m[c][c]) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => (row[i] ? row[n] / row[i] : 0));
}
function titFitFlask(weak: boolean, p: TitrationPoints, endMl: number): AcidFlask {
  const cl = (v: number, lo: number, hi: number) => clamp(finite(v, lo), lo, hi);
  const mLo = Math.log10(1e-4), mHi = Math.log10(10), vLo = 0.1, vHi = 1000;
  const keep = ([lca, lr, pka]: number[]) => {
    const ca = cl(lca, mLo, mHi);
    const lrLo = Math.max(Math.log10(Math.max(p.eqMl, 1e-9) / vHi), ca - mHi);
    const lrHi = Math.min(Math.log10(Math.max(p.eqMl, 1e-9) / vLo), ca - mLo);
    return [ca, cl(lr, lrLo, Math.max(lrLo, lrHi)), cl(pka, 0, 14)];
  };
  const flaskOf = ([lca, lr, pka]: number[]): AcidFlask => {
    const ca = 10 ** lca, r = 10 ** lr;
    return { ca, va: p.eqMl / r, cb: ca / r, ka: weak ? 10 ** -pka : Infinity };
  };
  const misses = (u: number[]) => {
    const f = flaskOf(u);
    const out = [titAcidPH(f, 0) - p.startPH, titAcidPH(f, endMl) - p.endPH];
    if (weak) out.push(titAcidPH(f, p.eqMl) - p.eqPH);
    return out.map((v) => finite(v, 0));
  };
  const size = (r: number[]) => r.reduce((sum, v) => sum + v * v, 0);
  const g = titGuessFlask(weak, p, endMl);
  let u = keep([Math.log10(Math.max(g.ca, 1e-12)), Math.log10(Math.max(p.eqMl / Math.max(g.va, 1e-12), 1e-12)), weak && Number.isFinite(g.ka) ? -Math.log10(g.ka) : 7]);
  const n = weak ? 3 : 2;
  let r = misses(u), damping = 1e-2;
  for (let i = 0; i < 80 && size(r) > 1e-10; i++) {
    const jac = r.map(() => Array(n).fill(0));
    for (let k = 0; k < n; k++) {
      const h = 1e-5;
      const bumped = misses(u.map((v, j) => (j === k ? v + h : v)));
      bumped.forEach((b, row) => (jac[row][k] = (b - r[row]) / h));
    }
    const jtj = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => jac.reduce((sum, row) => sum + row[a] * row[b], 0)));
    const jtr = Array.from({ length: n }, (_, a) => jac.reduce((sum, row, k) => sum + row[a] * r[k], 0));
    const step = titSolve(jtj.map((row, a) => row.map((v, b) => (a === b ? v * (1 + damping) + 1e-12 : v))), jtr.map((v) => -v));
    const next = keep(u.map((v, k) => v + finite(step[k] ?? 0, 0)));
    const nextR = misses(next);
    if (size(nextR) < size(r)) { u = next; r = nextR; damping = Math.max(damping / 3, 1e-9); }
    else if ((damping *= 4) > 1e8) break;
  }
  return flaskOf(u);
}
function titCurveThrough(analyte: string, p: TitrationPoints, endMl: number): (v: number) => number {
  const base = titIsBase(analyte);
  const acidTerms = (ph: number) => (base ? TIT_PKW - ph : ph);
  const q: TitrationPoints = { ...p, startPH: acidTerms(p.startPH), eqPH: acidTerms(p.eqPH), endPH: acidTerms(p.endPH) };
  const f = titFitFlask(titIsWeak(analyte), q, endMl);
  const t0 = titAcidPH(f, 0), tEq = titAcidPH(f, p.eqMl), tEnd = titAcidPH(f, endMl);
  const stretch = (t: number, from: [number, number], to: [number, number]) => to[0] + ((t - from[0]) * (to[1] - to[0])) / (from[1] - from[0] || 1);
  return (v) => {
    const t = titAcidPH(f, v);
    const ph = v <= p.eqMl ? stretch(t, [t0, tEq], [q.startPH, q.eqPH]) : stretch(t, [tEq, tEnd], [q.eqPH, q.endPH]);
    return acidTerms(finite(ph, 7));
  };
}
function titSampleVolumes(eqMl: number, endMl: number): number[] {
  const out = new Set<number>();
  if (!(endMl > 0)) return [0];
  for (let i = 0; i <= 400; i++) out.add((endMl * i) / 400);
  if (eqMl > 0 && eqMl < endMl) {
    for (let i = 0; i <= 90; i++) {
      const d = eqMl * 10 ** (-6 + (i * 5.7) / 90);
      if (eqMl - d > 0) out.add(eqMl - d);
      if (eqMl + d < endMl) out.add(eqMl + d);
    }
    out.add(eqMl);
  }
  return [...out].sort((a, b) => a - b);
}
const TIT_DEFAULT_CHEM: TitrationChemistry = { analyte: "weak-acid", analyteM: 0.1, analyteMl: 25, titrantM: 0.1, pK: 4.76 };
const TIT_DEFAULT_POINTS = titKeyPointsOf(TIT_DEFAULT_CHEM, 50);
const titRound2 = (v: number) => Math.round(finite(v, 0) * 100) / 100;
const titrationDefaults: Record<string, unknown> = {
  source: "chemistry", analyte: "weak-acid", analyteM: 0.1, analyteMl: 25, titrantM: 0.1, pKa: 4.76, pKb: 4.75,
  startPH: titRound2(TIT_DEFAULT_POINTS.startPH), eqMl: TIT_DEFAULT_POINTS.eqMl, eqPH: titRound2(TIT_DEFAULT_POINTS.eqPH), endPH: titRound2(TIT_DEFAULT_POINTS.endPH),
  eqMark: "guides", eqLabelMode: "text", eqLabel: "Equivalence point",
  halfMark: "none", halfLabelMode: "text", halfLabel: "Half-equivalence point",
  color: "blue",
  ...gridDefaults({ xFrom: "0", xTo: "50", xStep: "2", xEvery: 5, yFrom: "0", yTo: "14", yStep: "1", yEvery: 2, xTitle: "Volume of NaOH added (mL)", yTitle: "pH" }),
};
const MARKS_TIT = ["guides", "dot", "none"] as const;
const titrationRender: Render = (s, W, H, pal) => {
  const d = titrationDefaults, L = gridWords(s, d);
  const source = oneOf(s.source, ["chemistry", "points"], "chemistry");
  const analyte = oneOf(s.analyte, TITRATION_ANALYTES, "weak-acid");
  const analyteM = num(s.analyteM, 0.1, 0.0001, 10), analyteMl = num(s.analyteMl, 25, 0.1, 1000), titrantM = num(s.titrantM, 0.1, 0.0001, 10);
  const pKa = num(s.pKa, 4.76, 0, 14), pKb = num(s.pKb, 4.75, 0, 14);
  const chem: TitrationChemistry = { analyte, analyteM, analyteMl, titrantM, pK: titIsBase(analyte) ? pKb : pKa };
  const kp: TitrationPoints = {
    startPH: num(s.startPH, Number(d.startPH), 0, 14), eqMl: num(s.eqMl, Number(d.eqMl), 0.01, 1000),
    eqPH: num(s.eqPH, Number(d.eqPH), 0, 14), endPH: num(s.endPH, Number(d.endPH), 0, 14),
  };
  const eqMl = source === "chemistry" ? titEquivalenceMl(chem) : kp.eqMl;
  const box = parseAxis(s, d);
  const endMl = box.x1;
  let drawable = eqMl > 0 && endMl > box.x0;
  if (source === "points") {
    const base = titIsBase(analyte), rising = kp.endPH > kp.startPH;
    if (kp.endPH === kp.startPH || rising === base) drawable = false;
    else if ((kp.eqPH - kp.startPH) * (kp.eqPH - kp.endPH) >= 0) drawable = false;
  }
  let phOf: (v: number) => number;
  try {
    phOf = source === "chemistry" ? (v) => titPhAt(chem, v) : titCurveThrough(analyte, kp, Math.max(endMl, eqMl * 1.01));
  } catch { phOf = (v) => titPhAt(chem, v); }
  const panel = new Panel(W, H, pal, { box, numeric: true, gridlines: true, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
  const paint = seriesPaint(pal, 0);
  if (drawable) {
    const pts = titSampleVolumes(eqMl, endMl).filter((v) => v >= box.x0 - 1e-9).map((v) => ({ x: v, y: finite(phOf(v), 7) }));
    panel.polyline(pts, paint, {});
  }
  const onGrid = (p: Pt) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const mark = (at: Pt, styleRaw: unknown, words: Words, side: "level" | "below" | "above") => {
    const style = oneOf(styleRaw, MARKS_TIT, styleRaw === "dot" ? "dot" : "guides");
    if (style === "none" || !drawable || !onGrid(at)) return;
    const q = panel.pix(at);
    panel.dot(at, paint);
    if (style === "guides") panel.guide(at);
    const yOff = side === "level" ? panel.size * 0.35 : side === "below" ? panel.size + 8 : -8;
    const txt = words.mode === "text" ? words.text.trim() : "";
    const wdt = words.mode === "blank" ? 120 : estW(txt, panel.size);
    const right = q.x + 12 + wdt <= panel.ox + panel.cw - 4;
    const x = right ? q.x + 12 : q.x - 12;
    const anchor = right ? "start" : "end";
    if (words.mode === "blank") panel.blankAt(x, q.y + yOff, anchor, 120);
    else if (txt) panel.queueWords({ text: txt, mode: "text" }, x, q.y + yOff, anchor, undefined, paint);
  };
  if (drawable && eqMl > 0) {
    mark({ x: eqMl, y: finite(phOf(eqMl), 7) }, s.eqMark, wordsFrom(s, d, "eqLabel", 120), "level");
    if (titIsWeak(analyte)) {
      const rising = finite(phOf(endMl), 7) > finite(phOf(0), 7);
      mark({ x: eqMl / 2, y: finite(phOf(eqMl / 2), 7) }, s.halfMark, wordsFrom(s, d, "halfLabel", 120), rising ? "below" : "above");
    }
  }
  return panel.finish();
};

// ================= Heating / cooling curve =================
type HCProps = { cSolid: number; cLiquid: number; cGas: number; fusH: number; vapH: number; molarMass: number };
type HCSubstance = { id: string; name: string; mp: number; bp: number; from: number; to: number; properties: HCProps };
const HC_SUBSTANCES: HCSubstance[] = [
  { id: "water", name: "Water", mp: 0, bp: 100, from: -20, to: 120, properties: { cSolid: 2.09, cLiquid: 4.18, cGas: 1.86, fusH: 6.01, vapH: 40.67, molarMass: 18.02 } },
  { id: "ethanol", name: "Ethanol", mp: -114.1, bp: 78.3, from: -140, to: 100, properties: { cSolid: 0.97, cLiquid: 2.44, cGas: 1.42, fusH: 4.97, vapH: 38.56, molarMass: 46.07 } },
  { id: "acetone", name: "Acetone", mp: -94.7, bp: 56.1, from: -120, to: 80, properties: { cSolid: 1.65, cLiquid: 2.16, cGas: 1.29, fusH: 5.72, vapH: 29.1, molarMass: 58.08 } },
  { id: "mercury", name: "Mercury", mp: -38.8, bp: 356.7, from: -60, to: 380, properties: { cSolid: 0.141, cLiquid: 0.14, cGas: 0.104, fusH: 2.29, vapH: 59.11, molarMass: 200.59 } },
  { id: "sodium-chloride", name: "Sodium chloride", mp: 801, bp: 1465, from: 700, to: 1600, properties: { cSolid: 1.11, cLiquid: 1.15, cGas: 0.64, fusH: 28.2, vapH: 166, molarMass: 58.44 } },
  { id: "x", name: "Substance X", mp: 40, bp: 120, from: 0, to: 160, properties: { cSolid: 1.5, cLiquid: 3, cGas: 1, fusH: 10, vapH: 30, molarMass: 100 } },
];
const HC_IDS = [...HC_SUBSTANCES.map((x) => x.id), "custom"] as const;
type HCSegment = { key: string; t0: number; t1: number };
const hcIsPlateau = (k: string) => k === "melt" || k === "boil";
function hcSegmentsOf(dir: string, t: { startT: number; endT: number; mp: number; bp: number }): HCSegment[] {
  const lo = Math.min(t.startT, t.endT), hi = Math.max(t.startT, t.endT);
  const ranges: Record<string, [number, number]> = { solid: [-Infinity, t.mp], melt: [t.mp, t.mp], liquid: [t.mp, t.bp], boil: [t.bp, t.bp], gas: [t.bp, Infinity] };
  const out: HCSegment[] = [];
  for (const key of ["solid", "melt", "liquid", "boil", "gas"]) {
    const [a, b] = ranges[key];
    if (hcIsPlateau(key)) { if (lo <= a && a <= hi) out.push({ key, t0: a, t1: a }); continue; }
    const from = Math.max(a, lo), to = Math.min(b, hi);
    if (to > from) out.push({ key, t0: from, t1: to });
  }
  return dir === "heating" ? out : out.reverse().map((sg) => ({ ...sg, t0: sg.t1, t1: sg.t0 }));
}
function hcHeatOf(seg: HCSegment, mass: number, p: HCProps): number {
  const dT = Math.abs(seg.t1 - seg.t0);
  if (seg.key === "solid") return (mass * p.cSolid * dT) / 1000;
  if (seg.key === "liquid") return (mass * p.cLiquid * dT) / 1000;
  if (seg.key === "gas") return (mass * p.cGas * dT) / 1000;
  if (seg.key === "melt") return (mass / p.molarMass) * p.fusH;
  return (mass / p.molarMass) * p.vapH;
}
const hcCurvePoints = (placed: Array<HCSegment & { x0: number; width: number }>, supercool = 0): Pt[] => {
  if (!placed.length) return [];
  const pts: Pt[] = [{ x: 0, y: placed[0].t0 }];
  placed.forEach((sg, i) => {
    const freezing = sg.key === "melt" && sg.t0 === sg.t1 && placed[i - 1]?.key === "liquid";
    if (freezing && supercool > 0 && sg.width > 0) {
      const before = placed[i - 1];
      const slope = before.width > 0 ? Math.abs(before.t1 - before.t0) / before.width : Infinity;
      const down = Math.min(supercool / slope, sg.width * 0.4), back = down * 0.5;
      pts.push({ x: sg.x0 + down, y: sg.t0 - supercool }, { x: sg.x0 + down + back, y: sg.t0 });
    }
    pts.push({ x: sg.x0 + sg.width, y: sg.t1 });
  });
  return pts.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
};
const HC_STATE_NAMES: Record<string, string> = { solid: "Solid", melt: "Solid + liquid", liquid: "Liquid", boil: "Liquid + gas", gas: "Gas" };
const HC_CHANGE_NAMES: Record<string, Record<string, string>> = { heating: { melt: "Melting", boil: "Boiling" }, cooling: { melt: "Freezing", boil: "Condensing" } };
const hcSegmentLabel = (dir: string, plateauLabels: string, key: string) =>
  hcIsPlateau(key) && plateauLabels === "change" ? (HC_CHANGE_NAMES[dir]?.[key] ?? HC_STATE_NAMES[key]) : (HC_STATE_NAMES[key] ?? key);
const HC_POINT_NAMES: Record<string, Record<string, string>> = { heating: { melt: "m.p.", boil: "b.p." }, cooling: { melt: "f.p.", boil: "b.p." } };
const heatingDefaults: Record<string, unknown> = {
  direction: "heating", substance: "water", source: "lengths", xQuantity: "time",
  startT: -20, endT: 120, mass: 100, rate: 10, mp: 0, bp: 100,
  cSolid: 2.09, cLiquid: 4.18, cGas: 1.86, fusH: 6.01, vapH: 40.67, molarMass: 18.02,
  solidW: 2, meltW: 3, liquidW: 5, boilW: 8, gasW: 2,
  supercool: false, supercoolBy: 5, letters: false, segmentLabels: "states", plateauLabels: "change",
  guides: true, pointLabels: "values", color: "red",
  ...gridDefaults({ xFrom: "0", xTo: "20", xStep: "1", xEvery: 2, yFrom: "-20", yTo: "120", yStep: "10", yEvery: 2, xTitle: "Time (min)", yTitle: "Temperature (°C)" }),
};
const HC_WIDTH_KEYS: Record<string, string> = { solid: "solidW", melt: "meltW", liquid: "liquidW", boil: "boilW", gas: "gasW" };
const heatingRender: Render = (s, W, H, pal) => {
  const d = heatingDefaults, L = gridWords(s, d);
  const direction = oneOf(s.direction, ["heating", "cooling"], "heating");
  const substanceId = oneOf(s.substance, HC_IDS, "water");
  const setup = HC_SUBSTANCES.find((x) => x.id === substanceId);
  const temp = (v: unknown, fb: number) => num(v, fb, -273.15, 5000);
  const startT = temp(s.startT, Number(d.startT)), endT = temp(s.endT, Number(d.endT));
  const mp = setup ? setup.mp : temp(s.mp, 0), bp = setup ? setup.bp : temp(s.bp, 100);
  const props: HCProps = setup?.properties ?? {
    cSolid: num(s.cSolid, 2.09, 0.001, 100), cLiquid: num(s.cLiquid, 4.18, 0.001, 100), cGas: num(s.cGas, 1.86, 0.001, 100),
    fusH: num(s.fusH, 6.01, 0.001, 1000), vapH: num(s.vapH, 40.67, 0.001, 1000), molarMass: num(s.molarMass, 18.02, 0.001, 2000),
  };
  const source = oneOf(s.source, ["properties", "lengths"], "lengths");
  const xQuantity = oneOf(s.xQuantity, ["time", "heat"], "time");
  const drawable = bp > mp && (direction === "heating" ? endT > startT : endT < startT);
  const segs = drawable ? hcSegmentsOf(direction, { startT, endT, mp, bp }) : [];
  const mass = num(s.mass, 100, 0.001, 100000), rate = num(s.rate, 10, 0.001, 100000);
  let xCursor = 0;
  const placed = segs.map((seg) => {
    const wRaw = source === "lengths"
      ? num(s[HC_WIDTH_KEYS[seg.key]], Number(d[HC_WIDTH_KEYS[seg.key]] ?? 0), 0, 100000)
      : hcHeatOf(seg, mass, props) / (xQuantity === "time" ? rate : 1);
    const width = Math.max(0, finite(wRaw, 0));
    const p = { ...seg, x0: xCursor, width };
    xCursor += width;
    return p;
  });
  const supercooled = direction === "cooling" && boolVal(s.supercool, false);
  const pts = hcCurvePoints(placed, supercooled ? num(s.supercoolBy, 5, 0.1, 1000) : 0);
  const box = parseAxis(s, d);
  const panel = new Panel(W, H, pal, { box, numeric: true, gridlines: true, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale });
  const paint = seriesPaint(pal, 0);
  panel.polyline(pts, paint, {});
  const onGrid = (p: Pt) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  if (boolVal(s.guides, true)) {
    for (const seg of placed) {
      if (!hcIsPlateau(seg.key) || !onGrid({ x: seg.x0, y: seg.t0 })) continue;
      panel.polyline([{ x: box.x0, y: seg.t0 }, { x: seg.x0, y: seg.t0 }], pal.ink, { dash: "6 5", width: 1.4 });
    }
  }
  const pointLabelsMode = oneOf(s.pointLabels, ["values", "names", "blank", "none"], "values");
  if (pointLabelsMode !== "none") {
    for (const seg of placed) {
      if (!hcIsPlateau(seg.key) || !onGrid({ x: box.x0, y: seg.t0 })) continue;
      const q = panel.pix({ x: box.x0, y: seg.t0 });
      const x = panel.ox + panel.L + 6;
      const above = q.y - 6 - panel.size * 0.4 >= panel.plotTop;
      const y = above ? q.y - 6 : q.y + panel.size + 4;
      if (pointLabelsMode === "blank") panel.blankAt(x, y, "start", 60);
      else panel.textAt(pointLabelsMode === "values" ? `${fmtPlain(seg.t0)} °C` : (HC_POINT_NAMES[direction]?.[seg.key] ?? ""), x, y, "start");
    }
  }
  const segLabelMode = oneOf(s.segmentLabels, ["states", "blank", "none"], "states");
  const plateauLabels = oneOf(s.plateauLabels, ["states", "change"], "change");
  if (segLabelMode !== "none") {
    for (const seg of placed) {
      const midD: Pt = { x: seg.x0 + seg.width / 2, y: (seg.t0 + seg.t1) / 2 };
      if (!onGrid(midD) || seg.width <= 0) continue;
      const q = panel.pix(midD);
      const txt = hcSegmentLabel(direction, plateauLabels, seg.key);
      if (hcIsPlateau(seg.key)) {
        const above = q.y - 10 - panel.size >= panel.plotTop;
        const y = above ? q.y - 10 : q.y + panel.size + 8;
        if (segLabelMode === "blank") panel.blankAt(q.x, y, "middle", 80);
        else panel.textAt(txt, q.x, y, "middle", undefined, paint);
      } else if (segLabelMode === "blank") {
        const right = q.x + 10 + 80 <= panel.ox + panel.cw - 4;
        panel.blankAt(right ? q.x + 10 : q.x - 10, q.y + panel.size * 0.35, right ? "start" : "end", 80);
      } else {
        const right = q.x + 10 + estW(txt, panel.size) <= panel.ox + panel.cw - 4;
        panel.textAt(txt, right ? q.x + 10 : q.x - 10, q.y + panel.size * 0.35, right ? "start" : "end", undefined, paint);
      }
    }
  }
  if (boolVal(s.letters, false) && placed.length) {
    const corners: Pt[] = [{ x: 0, y: placed[0].t0 }, ...placed.map((seg) => ({ x: seg.x0 + seg.width, y: seg.t1 }))];
    corners.forEach((c, i) => {
      if (!onGrid(c)) return;
      const q = panel.pix(c);
      const txt = String.fromCharCode(65 + (i % 26));
      if (i === 0) panel.textAt(txt, q.x + 9, q.y + panel.size + 5, "start");
      else if (i === corners.length - 1) panel.textAt(txt, q.x - 9, q.y - 8, "end");
      else panel.textAt(txt, q.x - 9, q.y - 8, "end");
    });
  }
  return panel.finish();
};

// ================= Phase diagram =================
const PHASE_T_UNITS = ["C", "K"] as const, PHASE_P_UNITS = ["atm", "kPa"] as const;
const PHASE_T_TEXT: Record<string, string> = { C: "°C", K: "K" };
const PHASE_P_TEXT: Record<string, string> = { atm: "atm", kPa: "kPa" };
const PHASE_ATM = 101325, PHASE_ZERO_C = 273.15, PHASE_MAX_K = 8;
type PhaseSubstance = { id: string; name: string; triple: { T: number; P: number }; critical: { T: number; P: number }; nmp?: number; nbp?: number; sublimes?: number; fusion: "left" | "right" };
const PHASE_SUBSTANCES: PhaseSubstance[] = [
  { id: "water", name: "Water", fusion: "left", triple: { T: 273.16, P: 611.657 }, critical: { T: 647.096, P: 22.064e6 }, nmp: 273.1525, nbp: 373.1243 },
  { id: "co2", name: "Carbon dioxide", fusion: "right", triple: { T: 216.592, P: 517964 }, critical: { T: 304.1282, P: 7.3773e6 }, sublimes: 194.686 },
  { id: "nitrogen", name: "Nitrogen", fusion: "right", triple: { T: 63.151, P: 12519.8 }, critical: { T: 126.192, P: 3.3958e6 }, nbp: 77.355 },
  { id: "oxygen", name: "Oxygen", fusion: "right", triple: { T: 54.361, P: 146.278 }, critical: { T: 154.581, P: 5.043e6 }, nbp: 90.1878 },
  { id: "argon", name: "Argon", fusion: "right", triple: { T: 83.8058, P: 68890.9 }, critical: { T: 150.687, P: 4.863e6 }, nbp: 87.302 },
  { id: "methane", name: "Methane", fusion: "right", triple: { T: 90.6941, P: 11696.1 }, critical: { T: 190.564, P: 4.5992e6 }, nbp: 111.667 },
  { id: "ammonia", name: "Ammonia", fusion: "right", triple: { T: 195.49, P: 6053.39 }, critical: { T: 405.56, P: 11.3634e6 }, nbp: 239.832 },
];
const PHASE_IDS = [...PHASE_SUBSTANCES.map((x) => x.id), "custom"] as const;
const phRise = (s: number, k: number) => (Math.abs(k) < 1e-9 ? s : Math.expm1(k * s) / Math.expm1(k));
const phRun = (f: number, k: number) => (Math.abs(k) < 1e-9 ? f : Math.log1p(f * Math.expm1(k)) / k);
const phSlopeStart = (k: number) => (Math.abs(k) < 1e-9 ? 1 : k / Math.expm1(k));
const phSlopeEnd = (k: number) => (Math.abs(k) < 1e-9 ? 1 : (k * Math.exp(k)) / Math.expm1(k));
function phBendThrough(s: number, f: number): number | null {
  if (!(s > 0 && s < 1 && f > 0 && f < 1) || f >= s) return null;
  if (phRise(s, PHASE_MAX_K) > f) return PHASE_MAX_K;
  let lo = 0, hi = PHASE_MAX_K;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (phRise(s, mid) > f) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
type PhaseShape = { triple: Pt; critical: Pt; corner: Pt; top: number; fusionTopX: number; kVap: number; kSub: number };
function phSublimationBend(d: Omit<PhaseShape, "kSub">): number {
  const leaves = ((d.critical.y - d.triple.y) / (d.critical.x - d.triple.x || 1e-30)) * phSlopeStart(d.kVap);
  const straight = (d.triple.y - d.corner.y) / (d.triple.x - d.corner.x || 1e-30);
  if (!(straight > 0) || !Number.isFinite(leaves)) return 2;
  let k = 1.5;
  while (k < 12 && straight * phSlopeEnd(k) < leaves * 1.5) k += 0.25;
  return k;
}
const phCurveAt = (a: Pt, b: Pt, k: number, s: number): Pt => ({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * phRise(s, k) });
const phSample = (a: Pt, b: Pt, k: number, n: number) => Array.from({ length: n + 1 }, (_, i) => phCurveAt(a, b, k, i / n));
const phSig3 = (v: number) => {
  if (!Number.isFinite(v)) return "0";
  const r = Number(v.toPrecision(3));
  return Math.abs(r) >= 1000 ? fmtPlain(r) : expandExpString(v.toPrecision(3)).replace("-", "−");
};
const phFixed = (v: number, places: number) => {
  const t = v.toFixed(places);
  return (Number(t) === 0 ? t.replace("-", "") : t).replace("-", "−");
};
const phaseDefaults: Record<string, unknown> = {
  substance: "water", axes: "shape", tUnit: "C", pUnit: "atm", name: "Substance X",
  tripleT: 20, tripleP: 0.4, critT: 140, critP: 3, nmp: 22, nbp: 75,
  regions: "names", points: "names", curves: "none", guides: true, axisValues: "values",
  isobar: false, normalPoints: "values", supercritical: false, shuffle: 0, color: "blue",
  ...gridDefaults({ xFrom: "0", xTo: "160", xStep: "10", xEvery: 2, yFrom: "0", yTo: "3.5", yStep: "0.25", yEvery: 2, xTitle: "Temperature (°C)", yTitle: "Pressure (atm)", xLabel: "T", yLabel: "P", xEndCap: "triangle", yEndCap: "triangle" }),
};
const PHASE_REGION_NAMES: Record<string, string> = { solid: "Solid", liquid: "Liquid", gas: "Gas", supercritical: "Supercritical fluid" };
const PHASE_BOUNDARY_NAMES: Record<string, string> = { fusion: "Melting / freezing", vaporization: "Boiling / condensing", sublimation: "Sublimation / deposition" };
const PHASE_POINT_NAMES: Record<string, string> = { triple: "Triple point", critical: "Critical point" };
const PHASE_CROSSING_NAMES: Record<string, string> = { fusion: "Normal m.p.", vaporization: "Normal b.p.", sublimation: "Sublimation point" };
const phaseRender: Render = (s, W, H, pal) => {
  const d = phaseDefaults, L = gridWords(s, d);
  const substanceId = oneOf(s.substance, PHASE_IDS, "water");
  const sub = PHASE_SUBSTANCES.find((x) => x.id === substanceId);
  const tUnit = oneOf(s.tUnit, PHASE_T_UNITS, "C"), pUnit = oneOf(s.pUnit, PHASE_P_UNITS, "atm");
  const tu = PHASE_T_TEXT[tUnit], pu = PHASE_P_TEXT[pUnit];
  const atmVal = pUnit === "atm" ? 1 : PHASE_ATM / 1000;
  const atmText = pUnit === "atm" ? "1 atm" : "101.3 kPa";
  const tempOf = (v: unknown, fb: number) => num(v, fb, -273.15, 10000);
  const pressOf = (v: unknown, fb: number) => num(v, fb, 0, 10000000);
  // values in chosen units + written texts
  let tripleT: number, tripleP: number, critT: number, critP: number;
  let nmpV: number | null, nbpV: number | null, lean: string;
  let txtTripleT: string, txtTripleP: string, txtCritT: string, txtCritP: string, txtNmp: string, txtNbp: string, txtSubl: string;
  if (!sub) {
    tripleT = tempOf(s.tripleT, 20); tripleP = pressOf(s.tripleP, 0.4); critT = tempOf(s.critT, 140); critP = pressOf(s.critP, 3);
    const nmpC = tempOf(s.nmp, 22), nbpC = tempOf(s.nbp, 75);
    nmpV = nmpC; nbpV = nbpC;
    lean = nmpC < tripleT ? "left" : "right";
    const t = (v: number) => `${numText(v)} ${tu}`, p = (v: number) => `${numText(v)} ${pu}`;
    txtTripleT = t(tripleT); txtTripleP = p(tripleP); txtCritT = t(critT); txtCritP = p(critP);
    txtNmp = nmpC === tripleT ? "" : t(nmpC); txtNbp = t(nbpC); txtSubl = "";
  } else {
    const T = (k: number) => (tUnit === "K" ? k : k - PHASE_ZERO_C);
    const P = (pa: number) => (pUnit === "atm" ? pa / PHASE_ATM : pa / 1000);
    tripleT = T(sub.triple.T); tripleP = P(sub.triple.P); critT = T(sub.critical.T); critP = P(sub.critical.P);
    nmpV = sub.nmp === undefined ? null : T(sub.nmp); nbpV = sub.nbp === undefined ? null : T(sub.nbp);
    lean = sub.fusion;
    const close = sub.nmp !== undefined && phFixed(T(sub.nmp), 1) === phFixed(T(sub.triple.T), 1) && phFixed(T(sub.nmp), 2) !== phFixed(T(sub.triple.T), 2);
    const t = (k: number | undefined, places = 1) => (k === undefined ? "" : `${phFixed(T(k), places)} ${tu}`);
    const p = (pa: number) => `${phSig3(P(pa))} ${pu}`;
    txtTripleT = t(sub.triple.T, close ? 2 : 1); txtTripleP = p(sub.triple.P); txtCritT = t(sub.critical.T, close ? 1 : 1); txtCritP = p(sub.critical.P);
    txtNmp = t(sub.nmp, close ? 2 : 1); txtNbp = t(sub.nbp); txtSubl = t(sub.sublimes);
    void txtNmp;
  }
  const valuesText = { tripleT: txtTripleT, tripleP: txtTripleP, critT: txtCritT, critP: txtCritP, nmp: txtNmp, nbp: txtNbp, sublimes: txtSubl, atm: atmText };
  const sublimesAtOne = tripleP > atmVal;
  // drawable check (custom only, per upstream checkDiagram)
  let drawable = true;
  if (!sub) {
    const cTripleT = tempOf(s.tripleT, 20), cTripleP = pressOf(s.tripleP, 0.4), cCritT = tempOf(s.critT, 140), cCritP = pressOf(s.critP, 3), cNmp = tempOf(s.nmp, 22), cNbp = tempOf(s.nbp, 75);
    if (tUnit === "K" && Math.min(cTripleT, cCritT, cNmp, cNbp) <= 0) drawable = false;
    else if (cTripleP <= 0 || cTripleP >= atmVal || cCritT <= cTripleT || cCritP <= cTripleP || cCritP <= atmVal) drawable = false;
    else {
      const f = (atmVal - cTripleP) / (cCritP - cTripleP);
      const span = cCritT - cTripleT;
      const straight = cTripleT + span * f;
      const elbow = cTripleT + span * phRun(f, PHASE_MAX_K);
      if (cNbp <= straight || cNbp > elbow || cNmp >= straight) drawable = false;
    }
  }
  const onGrid = !sub && oneOf(s.axes, ["shape", "numbered"], "shape") === "numbered";
  const supercriticalOn = boolVal(s.supercritical, false);
  const SCH_W = supercriticalOn ? 14 : 12, SCH_H = supercriticalOn ? 11 : 10;
  const box: AxisRange = onGrid ? parseAxis(s, d) : { x0: 0, x1: SCH_W, y0: 0, y1: SCH_H, xStep: 1, yStep: 1 };
  // effective titles follow units when still the page-written ones
  const PAGE_X = PHASE_T_UNITS.map((u) => `Temperature (${PHASE_T_TEXT[u]})`);
  const PAGE_Y = PHASE_P_UNITS.map((u) => `Pressure (${PHASE_P_TEXT[u]})`);
  const xTitleStr = strVal(s.xTitle, String(d.xTitle), 120), yTitleStr = strVal(s.yTitle, String(d.yTitle), 120);
  const xTitleW: Words = { text: PAGE_X.includes(xTitleStr) ? `Temperature (${tu})` : xTitleStr, mode: L.xTitle.mode };
  const yTitleW: Words = { text: PAGE_Y.includes(yTitleStr) ? `Pressure (${pu})` : yTitleStr, mode: L.yTitle.mode };
  // shape
  let shape: PhaseShape, atmY: number;
  if (!onGrid) {
    const triple = { x: 4.5, y: sublimesAtOne ? 4.5 : 2.5 };
    const partial = { triple, critical: { x: 10, y: 8 }, corner: { x: box.x0, y: box.y0 }, top: box.y1, fusionTopX: triple.x + (lean === "left" ? -1.2 : 1.2), kVap: 2 };
    shape = { ...partial, kSub: phSublimationBend(partial) };
    atmY = sublimesAtOne ? 2.5 : 4.5;
  } else {
    const triple = { x: tripleT, y: tripleP }, critical = { x: critT, y: critP };
    const f = critP !== tripleP ? (atmVal - tripleP) / (critP - tripleP) : 0;
    const top = Math.max(box.y1, tripleP);
    const fusionTopX = atmVal !== tripleP ? tripleT + (((nmpV ?? tripleT) - tripleT) * (top - tripleP)) / (atmVal - tripleP) : tripleT;
    const sFrac = critT !== tripleT ? ((nbpV ?? critT) - tripleT) / (critT - tripleT) : 0;
    const partial = { triple, critical, corner: { x: box.x0, y: box.y0 }, top, fusionTopX, kVap: phBendThrough(sFrac, f) ?? 2 };
    shape = { ...partial, kSub: phSublimationBend(partial) };
    atmY = atmVal;
  }
  const meltingAt = (y: number) => shape.triple.x + ((shape.fusionTopX - shape.triple.x) * (y - shape.triple.y)) / (shape.top - shape.triple.y || 1e-30);
  const vapXAt = (y: number) => shape.triple.x + (shape.critical.x - shape.triple.x) * phRun(clamp((y - shape.triple.y) / (shape.critical.y - shape.triple.y || 1e-30), -1, 2), shape.kVap);
  const subXAt = (y: number) => shape.corner.x + (shape.triple.x - shape.corner.x) * phRun(clamp((y - shape.corner.y) / (shape.triple.y - shape.corner.y || 1e-30), -1, 2), shape.kSub);
  const inBox = (p: Pt) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const isobarOn = drawable && boolVal(s.isobar, false) && atmY > box.y0 && atmY < box.y1;
  // crossings of atm line
  const crossingsList: Array<{ boundary: string; x: number; y: number }> = [];
  if (isobarOn) {
    if (atmY > shape.corner.y && atmY < shape.triple.y) crossingsList.push({ boundary: "sublimation", x: subXAt(atmY), y: atmY });
    if (atmY > shape.triple.y && atmY <= shape.top) crossingsList.push({ boundary: "fusion", x: meltingAt(atmY), y: atmY });
    if (atmY > shape.triple.y && atmY < shape.critical.y) crossingsList.push({ boundary: "vaporization", x: vapXAt(atmY), y: atmY });
    crossingsList.sort((a, b) => a.x - b.x);
  }
  // letters (one run; seeded shuffle reorders)
  const regionsMode = oneOf(s.regions, ["names", "letters", "blank", "none"], "names");
  const pointsMode = oneOf(s.points, ["names", "letters", "blank", "none"], "names");
  const curvesMode = oneOf(s.curves, ["none", "names", "letters", "blank"], "none");
  const normalPoints = oneOf(s.normalPoints, ["values", "names", "letters", "blank", "none"], "values");
  const crossedB = sublimesAtOne ? ["sublimation"] : ["fusion", "vaporization"];
  const letterItems: string[] = [];
  if (regionsMode === "letters") { letterItems.push("solid", "liquid", "gas"); if (supercriticalOn) letterItems.push("supercritical"); }
  if (curvesMode === "letters") letterItems.push("fusion", "vaporization", "sublimation");
  if (pointsMode === "letters") letterItems.push("triple", "critical");
  if (boolVal(s.isobar, false) && normalPoints === "letters") for (const b of crossedB) letterItems.push(`at-${b}`);
  const lettersArr = letterItems.map((_, i) => String.fromCharCode(65 + i));
  const shuffleSeed = Math.round(num(s.shuffle, 0, 0, 999999));
  if (shuffleSeed) {
    const rnd = seededRandom(shuffleSeed);
    for (let i = lettersArr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [lettersArr[i], lettersArr[j]] = [lettersArr[j], lettersArr[i]]; }
  }
  const letterOf = (key: string) => { const i = letterItems.indexOf(key); return i >= 0 ? lettersArr[i] : ""; };
  const labelTextOf = (mode: string, name: string, key: string) => (mode === "letters" ? letterOf(key) : name);

  const panel = new Panel(W, H, pal, { box, numeric: onGrid, gridlines: onGrid, xEvery: onGrid ? L.xEvery : 0, yEvery: onGrid ? L.yEvery : 0, title: L.title, xTitle: xTitleW, yTitle: yTitleW, labelScale: L.labelScale });
  const paintCurve = seriesPaint(pal, 0);
  const lines: Record<string, Pt[][]> = { fusion: [], vaporization: [], sublimation: [] };
  if (drawable) {
    const fusionPts = [shape.triple, { x: shape.fusionTopX, y: shape.top }];
    panel.polyline(fusionPts, paintCurve, {}); lines.fusion = clipRuns(fusionPts, box);
    const vapPts = phSample(shape.triple, shape.critical, shape.kVap, 60);
    panel.polyline(vapPts, paintCurve, {}); lines.vaporization = clipRuns(vapPts, box);
    if (shape.corner.x < shape.triple.x && shape.corner.y < shape.triple.y) {
      const subPts = phSample(shape.corner, shape.triple, shape.kSub, 40);
      panel.polyline(subPts, paintCurve, {}); lines.sublimation = clipRuns(subPts, box);
    }
  }
  const guidesOn = boolVal(s.guides, true);
  const tripleIn = drawable && inBox(shape.triple), critIn = drawable && inBox(shape.critical);
  if (guidesOn) {
    if (tripleIn) panel.guide(shape.triple);
    if (critIn) panel.guide(shape.critical);
  }
  if (tripleIn) panel.dot(shape.triple, pal.ink);
  if (critIn) panel.dot(shape.critical, pal.ink);
  if (isobarOn) {
    panel.polyline([{ x: box.x0, y: atmY }, { x: box.x1, y: atmY }], pal.ink, { dash: "10 6", width: 1.8 });
    const crossingText = (b: string) => normalPoints === "values"
      ? (b === "fusion" ? valuesText.nmp : b === "vaporization" ? valuesText.nbp : valuesText.sublimes)
      : normalPoints === "names" ? (PHASE_CROSSING_NAMES[b] ?? "")
      : normalPoints === "letters" ? letterOf(`at-${b}`)
      : "";
    for (const c of crossingsList) {
      if (!inBox(c)) continue;
      panel.dot(c, pal.ink);
      const unmarked = !onGrid && normalPoints === "values" && !crossingText(c.boundary);
      if (guidesOn && !unmarked) panel.guide(c, { y: false });
    }
    if (onGrid) {
      const q = panel.pix({ x: box.x1, y: atmY });
      panel.textAt(valuesText.atm, q.x - 6, q.y - 8, "end");
      for (const c of crossingsList) {
        if (!inBox(c)) continue;
        const txt = crossingText(c.boundary);
        const mode = normalPoints === "blank" ? "blank" : normalPoints === "none" || !txt ? "none" : "text";
        if (mode === "none") continue;
        const p = panel.pix(c);
        const left = c.boundary === "fusion";
        const x = left ? p.x - 11 : p.x + 11, anchor = left ? "end" : "start";
        const y = p.y + panel.size + 6;
        if (mode === "blank") panel.blankAt(x, y, anchor, 54);
        else panel.textAt(txt, x, y, anchor);
      }
    }
  }
  if (supercriticalOn && critIn && drawable) {
    const c = panel.pix(shape.critical);
    if (c.y > panel.plotTop + 1) panel.guides.push(lineEl(c.x, c.y, c.x, panel.plotTop, pal, { dashed: true, width: 1.4, opacity: 0.65 }));
    if (c.x < panel.xEnd - 1) panel.guides.push(lineEl(c.x, c.y, panel.xEnd, c.y, pal, { dashed: true, width: 1.4, opacity: 0.65 }));
  }
  // axis values (not to scale)
  if (!onGrid && drawable) {
    const axisValues = oneOf(s.axisValues, ["values", "blank", "none"], "values");
    const mkW = (txt: string, mode: string): Words => ({ text: mode === "blank" ? "" : txt, mode: mode === "blank" ? "blank" : mode === "none" ? "none" : "text" });
    const put = (mode: string, at: number, txt: string, axis: "x" | "y") => {
      if (mode === "none" || (mode === "values" && !txt)) return;
      panel.mark(axis, at, mkW(txt, mode));
    };
    put(axisValues, shape.triple.y, valuesText.tripleP, "y");
    put(axisValues, shape.critical.y, valuesText.critP, "y");
    if (isobarOn) panel.mark("y", atmY, { text: valuesText.atm, mode: "text" });
    put(axisValues, shape.triple.x, valuesText.tripleT, "x");
    put(axisValues, shape.critical.x, valuesText.critT, "x");
    if (isobarOn) {
      const crossingText = (b: string) => normalPoints === "values"
        ? (b === "fusion" ? valuesText.nmp : b === "vaporization" ? valuesText.nbp : valuesText.sublimes)
        : normalPoints === "names" ? (PHASE_CROSSING_NAMES[b] ?? "")
        : normalPoints === "letters" ? letterOf(`at-${b}`) : "";
      const mMode = normalPoints === "blank" ? "blank" : normalPoints === "none" ? "none" : "values";
      for (const c of crossingsList) if (inBox(c)) put(mMode, c.x, crossingText(c.boundary), "x");
    }
  }
  // point labels
  const putPointLabel = (atPix: Pt, key: string, name: string, mode: string, preferLeft: boolean) => {
    if (mode === "none" || !drawable) return;
    const txt = labelTextOf(mode, name, key);
    const words: Words = { text: mode === "blank" ? "" : txt, mode: mode === "blank" ? "blank" : "text" };
    if (mode !== "blank" && !txt) return;
    const x = preferLeft ? atPix.x - 11 : atPix.x + 11;
    const anchor = preferLeft ? "end" : "start";
    const y = atPix.y + panel.size * 0.35;
    if (mode === "blank") {
      panel.blankAt(x, y, anchor, 70);
      // leader from dot toward blank (pixel segment inside panel labels via guides)
      panel.guides.push(lineEl(atPix.x, atPix.y, clamp(x - this_none(anchor), panel.ox + 2, panel.ox + panel.cw - 2), y - 3, pal, { width: 1.2, opacity: 0.7 }));
    } else panel.queueWords(words, x, y, anchor);
  };
  const this_none = (anchor: string) => (anchor === "start" ? 4 : -4);
  if (tripleIn) putPointLabel(panel.pix(shape.triple), "triple", PHASE_POINT_NAMES.triple, pointsMode, false);
  if (critIn) putPointLabel(panel.pix(shape.critical), "critical", PHASE_POINT_NAMES.critical, pointsMode, true);
  // region labels
  if (drawable && regionsMode !== "none") {
    const topY = Math.min(shape.top, box.y1);
    const regionSpots: Array<{ key: string; at: Pt }> = [];
    {
      const yS = shape.triple.y + (topY - shape.triple.y) * 0.62;
      const rightS = yS >= shape.triple.y ? meltingAt(yS) : subXAt(yS);
      regionSpots.push({ key: "solid", at: { x: box.x0 + (Math.min(rightS, box.x1) - box.x0) * 0.45, y: yS } });
    }
    {
      const yL = shape.triple.y + (Math.min(shape.critical.y, topY) - shape.triple.y) * 0.55;
      const leftL = meltingAt(yL), rightL = yL < shape.critical.y ? vapXAt(yL) : shape.critical.x;
      if (rightL > leftL) regionSpots.push({ key: "liquid", at: { x: leftL + (rightL - leftL) * 0.5, y: yL } });
    }
    {
      const yG = box.y0 + (Math.min(shape.critical.y, topY) - box.y0) * 0.35;
      const leftG = yG < shape.triple.y ? subXAt(yG) : vapXAt(yG);
      regionSpots.push({ key: "gas", at: { x: leftG + (box.x1 - leftG) * 0.55, y: yG } });
    }
    if (supercriticalOn && critIn) regionSpots.push({ key: "supercritical", at: { x: shape.critical.x + (box.x1 - shape.critical.x) * 0.5, y: shape.critical.y + (topY - shape.critical.y) * 0.5 } });
    for (const spot of regionSpots) {
      if (!inBox(spot.at)) continue;
      const name = PHASE_REGION_NAMES[spot.key];
      const txt = labelTextOf(regionsMode, name, spot.key);
      const q = panel.pix(spot.at);
      if (regionsMode === "blank") panel.blankAt(q.x, q.y + panel.size * 0.35, "middle", 70);
      else if (txt) panel.textAt(txt, q.x, q.y + panel.size * 0.35, "middle");
    }
    void xTitleW; void yTitleW;
  }
  // boundary labels
  if (drawable && curvesMode !== "none") {
    const midOf = (pts: Pt[]) => { if (pts.length < 2) return null; let total = 0; const lens: number[] = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(l); total += l; } let left = total / 2; for (let i = 1; i < pts.length; i++) { if (left <= (lens[i - 1] ?? 0) || i === pts.length - 1) { const f = lens[i - 1] ? Math.min(1, left / lens[i - 1]) : 0; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }; } left -= lens[i - 1] ?? 0; } return pts[0]; };
    const boundaries: Array<{ key: string; pts: Pt[]; side: number }> = [
      { key: "fusion", pts: [shape.triple, { x: shape.fusionTopX, y: shape.top }], side: -1 },
      { key: "vaporization", pts: phSample(shape.triple, shape.critical, shape.kVap, 60), side: 1 },
      { key: "sublimation", pts: phSample(shape.corner, shape.triple, shape.kSub, 40), side: 1 },
    ];
    for (const b of boundaries) {
      if (!lines[b.key]?.length) continue;
      const mid = midOf(clipRuns(b.pts, box)[0] ?? b.pts);
      if (!mid) continue;
      const q = panel.pix(mid);
      if (curvesMode === "letters") {
        panel.dot(mid, paintCurve);
        const letter = letterOf(b.key);
        if (letter) panel.textAt(letter, q.x + (b.side > 0 ? 10 : -10), q.y + panel.size * 0.35, b.side > 0 ? "start" : "end", undefined, paintCurve);
      } else if (curvesMode === "blank") {
        panel.blankAt(q.x + (b.side > 0 ? 42 : -42), q.y + panel.size * 0.35, "middle", 70);
      } else {
        panel.textAt(PHASE_BOUNDARY_NAMES[b.key], q.x + (b.side > 0 ? 8 : -8), q.y + panel.size * 0.35, b.side > 0 ? "start" : "end", undefined, paintCurve);
      }
    }
  }
  return panel.finish();
};

// ================= Potential energy diagram =================
const PE_UNITS = ["kj-per-mol", "kj-mol-1", "kj"] as const;
const PE_UNIT_TEXT: Record<string, string> = { "kj-per-mol": "kJ/mol", "kj-mol-1": "kJ mol⁻¹", kj: "kJ" };
const PE_ARROW_LABELS = ["symbol", "value", "mark", "blank", "none"] as const;
const PE_LEVEL_WORDS: Record<string, string> = { reactants: "Reactants", products: "Products", ts: "Transition state", intermediate: "Intermediate" };
const peKindOf = (i: number, count: number) => (i === 0 ? "reactants" : i === count - 1 ? "products" : i % 2 === 1 ? "ts" : "intermediate");
const peStepsOf = (levels: number[]) => (levels.length - 1) / 2;
function peParseLevels(raw: unknown, fallback: number[]): number[] {
  const ok = (arr: unknown[]): number[] | null => {
    if (!(arr.length >= 3 && arr.length <= 7 && arr.length % 2 === 1)) return null;
    const nums = arr.map((v) => (typeof v === "number" ? v : Number(v)));
    if (!nums.every((v) => Number.isFinite(v) && Math.abs(v) <= 100000)) return null;
    return nums;
  };
  if (Array.isArray(raw)) { const got = ok(raw.slice(0, 512)); if (got) return got; }
  if (typeof raw === "string" && raw.slice(0, 400)) {
    const parts = raw.slice(0, 400).split("_");
    if (parts.every((p) => /^-?\d+(\.\d+)?$/.test(p.trim()))) { const got = ok(parts.map(Number)); if (got) return got; }
  }
  return [...fallback];
}
const pePlacementOf = (steps: number, endRun = 4) => {
  const n = clamp(Math.round(finite(steps, 1)), 1, 3);
  const half = [4, 3, 2.5][n - 1];
  const start = 3, end = start + 2 * n * half;
  return { start, end, half, width: Math.ceil(end + Math.max(4, endRun) - 1e-9) };
};
const peSmoothstep = (u: number) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
function peProfilePoints(levels: number[], p: { start: number; end: number; width: number }): Pt[] {
  if (levels.length < 2) return [];
  const half = (p.end - p.start) / (levels.length - 1);
  const pts: Pt[] = [{ x: 0, y: levels[0] }];
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1], b = levels[i], x0 = p.start + (i - 1) * half;
    for (let k = 0; k <= 60; k++) {
      if (k === 0 && i > 1) continue;
      const u = k / 60;
      pts.push({ x: x0 + u * half, y: a + (b - a) * peSmoothstep(u) });
    }
  }
  pts.push({ x: p.width, y: levels[levels.length - 1] });
  return pts;
}
const peLevelXs = (levels: number[], p: { start: number; end: number; width: number }) => {
  const half = (p.end - p.start) / (levels.length - 1);
  return levels.map((_, i) => (i === 0 ? p.start / 2 : i === levels.length - 1 ? (p.end + p.width) / 2 : p.start + i * half));
};
const peSigned = (v: number) => { const r = Math.round(finite(v, 0)); return (r > 0 ? `+${fmtPlain(r)}` : fmtPlain(r)); };
const peInSentence = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const potentialDefaults: Record<string, unknown> = {
  style: "curve", levels: [50, 150, 20], catalyst: false, catTs: 100,
  uncatName: "Uncatalysed", catName: "Catalysed", unit: "kj-per-mol",
  eaArrow: true, eaLabel: "symbol", catEaArrow: true, catEaLabel: "symbol",
  dhArrow: true, dhLabel: "symbol", revEaArrow: false, revEaLabel: "symbol",
  bothHeads: false, marks: "letters", guides: true,
  reactantsLabel: "", reactantsLabelMode: "text", productsLabel: "", productsLabelMode: "text",
  tsLabel: "", tsLabelMode: "text", intLabel: "", intLabelMode: "text",
  color: "blue", catColor: "red", axes: "numbered", gridlines: "light",
  yFrom: "0", yTo: "180", yStep: "20", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Reaction coordinate", xTitleMode: "text",
  yTitle: "Potential energy (kJ/mol)", yTitleMode: "text", xEndCap: "none", yEndCap: "none", minor: 0, labelSize: "medium",
};
const potentialRender: Render = (s, W, H, pal) => {
  const d = potentialDefaults;
  const style = oneOf(s.style, ["curve", "levels"], "curve");
  const curveStyle = style === "curve";
  const levelsAll = peParseLevels(s.levels, [50, 150, 20]);
  const Ldrawn = curveStyle ? levelsAll : [levelsAll[0], levelsAll[levelsAll.length - 1]];
  const catalystOn = curveStyle && boolVal(s.catalyst, false);
  const catTs = num(s.catTs, 100, -100000, 100000);
  const unitKey = oneOf(s.unit, PE_UNITS, "kj-per-mol");
  const unitText = PE_UNIT_TEXT[unitKey];
  const axesMode = oneOf(s.axes, ["numbered", "shape"], "numbered");
  const isShape = axesMode === "shape";
  const gridlinesKey = oneOf(s.gridlines, ["light", "standard", "bold", "none"], "light");
  const uncatNameRaw = strVal(s.uncatName, "Uncatalysed", 40).trim() || "Uncatalysed";
  const catNameRaw = strVal(s.catName, "Catalysed", 40).trim() || "Catalysed";
  // placement (dh run room approximated with fixed cell 32px as upstream CELL)
  const stepsN = peStepsOf(levelsAll);
  const dhVal = levelsAll[levelsAll.length - 1] - levelsAll[0];
  const dhLabelMode0 = oneOf(s.dhLabel, PE_ARROW_LABELS, "symbol");
  const dhArrowOn0 = boolVal(s.dhArrow, true);
  const dhText0 = dhLabelMode0 === "symbol" ? "ΔH" : dhLabelMode0 === "value" ? `ΔH = ${peSigned(dhVal)} ${unitText}` : dhLabelMode0 === "mark" ? "A" : "";
  const arrowLabelW = (mode: string, txt: string) => (mode === "none" ? 0 : mode === "blank" ? 70 : estW(txt, 15) + 2);
  const productsMode0 = oneOf(s.productsLabelMode, MODES, "text");
  const productsTxt0 = strVal(s.productsLabel, "", 40).trim() || "Products";
  const DH_AT = 0.8;
  const at0 = Math.max(DH_AT, (9 * 2 + (dhArrowOn0 ? arrowLabelW(dhLabelMode0, dhText0) : 0)) / 32);
  const placementBase = curveStyle ? pePlacementOf(stepsN, at0 + (arrowLabelW(productsMode0, productsTxt0) + 16) / 32) : { start: 0, end: 0, half: 0, width: 15 };
  const dhX = curveStyle ? placementBase.end + at0 : 7.5;
  const placement = { ...placementBase, dh: dhX };
  // y box
  let yr: { y0: number; y1: number; yStep: number; yEvery: number };
  if (isShape) {
    const es = [...Ldrawn, ...(catalystOn ? [catTs] : [])];
    const lo = Math.min(...es), hi = Math.max(...es);
    const span = Math.max(hi - lo, Math.abs(hi) * 0.1, 1);
    const zero = lo >= 0 && lo <= span * 0.75;
    const wantLo = lo - span * 0.08, wantHi = hi + span * 0.2;
    let fy0 = lo, fy1 = hi + span, fstep = span;
    outer: for (const k of [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6]) {
      for (const m of [1, 2, 2.5, 5]) {
        const step = m * 10 ** k;
        const start = zero ? 0 : Math.floor(wantLo / step + 1e-9) * step;
        const end = Math.ceil(wantHi / step - 1e-9) * step;
        if (Math.round((end - start) / step) <= 12) { fy0 = start; fy1 = end; fstep = step; break outer; }
      }
    }
    yr = { y0: fy0, y1: fy1, yStep: fstep, yEvery: 0 };
  } else {
    const base = parseAxis(s, d);
    yr = { y0: base.y0, y1: base.y1, yStep: base.yStep, yEvery: num(s.yEvery, 1, 0, 10) };
  }
  const box: AxisRange = { x0: 0, x1: placement.width, y0: yr.y0, y1: yr.y1, xStep: 1, yStep: yr.yStep };
  const GW = gridWords(s, d);
  const PAGE_Y_T = [...PE_UNITS.map((u) => `Potential energy (${PE_UNIT_TEXT[u]})`), "Potential energy"];
  const yTitleStr = strVal(s.yTitle, String(d.yTitle), 120);
  const yTitleW: Words = { text: PAGE_Y_T.includes(yTitleStr) ? (isShape ? "Potential energy" : `Potential energy (${unitText})`) : yTitleStr, mode: GW.yTitle.mode };
  const panel = new Panel(W, H, pal, { box, numeric: !isShape, gridlines: !isShape && gridlinesKey !== "none", xEvery: 0, yEvery: isShape ? 0 : yr.yEvery, title: GW.title, xTitle: GW.xTitle, yTitle: yTitleW, labelScale: labelScaleOf(s.labelSize) });
  const paintMain = seriesPaint(pal, 0), paintCat = seriesPaint(pal, 1);
  const onAxisY = (e: number) => e >= box.y0 - 1e-9 && e <= box.y1 + 1e-9;
  // curves / bars
  if (curveStyle) {
    panel.polyline(peProfilePoints(Ldrawn, placement), paintMain, {});
    if (catalystOn) panel.polyline(peProfilePoints([Ldrawn[0], catTs, Ldrawn[Ldrawn.length - 1]], placement), paintCat, { dash: DASHES[1] });
  } else {
    for (const [[x0, x1], e] of [[[1.5, 5.5], Ldrawn[0]], [[9.5, 13.5], Ldrawn[1]]] as Array<[[number, number], number]>) {
      if (onAxisY(e)) panel.polyline([{ x: x0, y: e }, { x: x1, y: e }], paintMain, { width: 3 });
    }
  }
  // arrows
  type PEArrow = { key: string; x: number; from: number; to: number; symbol: string; value: number; label: string };
  const arrowSymbol = (key: string, step = 0) => {
    if (key === "dh") return "ΔH";
    if (key === "revEa") return `${stepsN > 1 ? `Eₐ${stepsN}` : "Eₐ"} (reverse)`;
    if (key === "catEa") return `Eₐ (${peInSentence(catNameRaw)})`;
    if (stepsN > 1) return `Eₐ${step + 1}`;
    return catalystOn ? `Eₐ (${peInSentence(uncatNameRaw)})` : "Eₐ";
  };
  const arrows: PEArrow[] = [];
  const addArrow = (key: string, x: number, from: number, to: number, step = 0) => {
    const showKey = key === "ea" ? "eaArrow" : key === "catEa" ? "catEaArrow" : key === "dh" ? "dhArrow" : "revEaArrow";
    const labelKey = key === "ea" ? "eaLabel" : key === "catEa" ? "catEaLabel" : key === "dh" ? "dhLabel" : "revEaLabel";
    const show = boolVal(s[showKey], key === "revEa" ? false : true);
    if (show && Math.abs(to - from) > 1e-9) arrows.push({ key, x, from, to, symbol: arrowSymbol(key, step), value: to - from, label: oneOf(s[labelKey], PE_ARROW_LABELS, "symbol") });
  };
  const xs = curveStyle ? peLevelXs(Ldrawn, placement) : [];
  if (!curveStyle) addArrow("dh", 7.5, Ldrawn[0], Ldrawn[1]);
  else {
    const clash = (x: number, a: number, b: number) => arrows.some((o) => Math.abs(o.x - x) < 0.54 && Math.min(a, b) < Math.max(o.from, o.to) && Math.max(a, b) > Math.min(o.from, o.to));
    const aside = (x: number, a: number, b: number, sides: number[]) => sides.map((k) => x + k * 0.9).find((at) => !clash(at, a, b)) ?? x;
    for (let i = 1; i < Ldrawn.length - 1; i += 2) {
      const before = Ldrawn[i - 1], ts = Ldrawn[i];
      if (ts - before > 0) addArrow("ea", xs[i], before, ts, (i - 1) / 2);
    }
    if (catalystOn && catTs > Ldrawn[0]) {
      const mid = (placement.start + placement.end) / 2;
      addArrow("catEa", aside(mid, Ldrawn[0], catTs, [0, 1, -1, 2, -2]), Ldrawn[0], catTs);
    }
    addArrow("dh", placement.dh, Ldrawn[0], Ldrawn[Ldrawn.length - 1]);
    const lastI = Ldrawn.length - 2;
    if (lastI >= 1) {
      const after = Ldrawn[Ldrawn.length - 1], ts = Ldrawn[lastI];
      if (ts - after > 0) addArrow("revEa", aside(xs[lastI], after, ts, [1, -1, 2]), after, ts);
    }
  }
  // guides
  if (boolVal(s.guides, true)) {
    const levelEdge = (e: number, x: number): number => {
      if (!curveStyle) {
        if (Math.abs(e - Ldrawn[0]) < 1e-9 && x >= 1.5) return Math.min(x, 5.5);
        if (Math.abs(e - Ldrawn[1]) < 1e-9) return Math.max(Math.min(x, 13.5), 9.5);
        return x;
      }
      if (Math.abs(e - Ldrawn[0]) < 1e-9 && x >= placement.start) return placement.start;
      if (Math.abs(e - Ldrawn[Ldrawn.length - 1]) < 1e-9 && x <= placement.end) return placement.end;
      const pts: Array<{ at: number; e: number }> = [...xs.slice(1, -1).map((at, i) => ({ at, e: Ldrawn[i + 1] })), ...(catalystOn ? [{ at: (placement.start + placement.end) / 2, e: catTs }] : [])];
      const same = pts.filter((q) => Math.abs(q.e - e) < 1e-9).sort((a, b) => Math.abs(a.at - x) - Math.abs(b.at - x));
      return same[0]?.at ?? x;
    };
    const runsG: Array<{ e: number; x0: number; x1: number }> = [];
    for (const a of arrows) {
      for (const e of [a.from, a.to]) {
        if (!onAxisY(e)) continue;
        const edge = levelEdge(e, a.x);
        if (Math.abs(edge - a.x) < 1e-6) continue;
        const x0 = Math.min(edge, a.x), x1 = Math.max(edge, a.x);
        const same = runsG.find((g) => Math.abs(g.e - e) < 1e-9 && g.x0 <= x1 + 1e-9 && x0 <= g.x1 + 1e-9);
        if (same) { same.x0 = Math.min(same.x0, x0); same.x1 = Math.max(same.x1, x1); }
        else runsG.push({ e, x0, x1 });
      }
    }
    for (const g of runsG) panel.polyline([{ x: g.x0, y: g.e }, { x: g.x1, y: g.e }], pal.ink, { dash: "6 5", width: 1.3 });
  }
  // draw arrows + labels
  const marksKind = oneOf(s.marks, ["letters", "numbers"], "letters");
  let markIdx = 0;
  const drawnArrows: PEArrow[] = [];
  for (const a of arrows) {
    const cf = clamp(a.from, box.y0, box.y1), ct = clamp(a.to, box.y0, box.y1);
    const pf = panel.pix({ x: a.x, y: cf }), pt2 = panel.pix({ x: a.x, y: ct });
    if (Math.abs(pt2.y - pf.y) < 1) continue;
    drawnArrows.push(a);
    const paintA = a.key === "catEa" ? paintCat : a.key === "ea" ? paintMain : pal.ink;
    panel.arrowData({ x: a.x, y: cf }, { x: a.x, y: ct }, paintA);
    if (boolVal(s.bothHeads, false) && onAxisY(a.from)) panel.arrowData({ x: a.x, y: ct }, { x: a.x, y: cf }, paintA);
  }
  const markTextOf = (a: PEArrow) => {
    const k = drawnArrows.filter((o) => o.label === "mark").indexOf(a);
    return marksKind === "numbers" ? String(k + 1) : String.fromCharCode(65 + Math.max(0, k));
  };
  void markIdx;
  for (const a of drawnArrows) {
    if (a.label === "none") continue;
    const paintA = a.key === "catEa" ? paintCat : a.key === "ea" ? paintMain : pal.ink;
    const txt = a.label === "symbol" ? a.symbol : a.label === "value" ? `${a.symbol} = ${a.key === "dh" ? peSigned(a.value) : fmtPlain(a.value)} ${unitText}` : a.label === "mark" ? markTextOf(a) : "";
    const qx = panel.pix({ x: a.x, y: a.from }).x;
    const midY = (panel.pix({ x: a.x, y: clamp(a.from, box.y0, box.y1) }).y + panel.pix({ x: a.x, y: clamp(a.to, box.y0, box.y1) }).y) / 2;
    const dhDrawn = drawnArrows.some((o) => o.key === "dh");
    const nearRight = drawnArrows.some((o) => o !== a && o.key !== "dh" && panel.pix({ x: o.x, y: o.from }).x > qx && panel.pix({ x: o.x, y: o.from }).x - qx < 48);
    const left = a.key === "dh" || nearRight;
    const y = midY + panel.size * 0.35;
    if (a.label === "blank") panel.blankAt(left ? qx - 9 : qx + 9, y, left ? "end" : "start", 70);
    else if (txt) panel.queueWords({ text: txt, mode: "text" }, left ? qx - 9 : qx + 9, y, left ? "end" : "start", undefined, paintA === pal.ink ? undefined : paintA);
    void dhDrawn;
  }
  // level labels
  const counts: Record<string, number> = { reactants: 1, products: 1, ts: Math.max(0, stepsN), intermediate: Math.max(0, stepsN - 1) };
  const levelLabelFor = (kind: string) => {
    const keyMap: Record<string, string> = { reactants: "reactantsLabel", products: "productsLabel", ts: "tsLabel", intermediate: "intLabel" };
    const k = keyMap[kind];
    return { mode: oneOf(s[`${k}Mode`], MODES, "text"), words: strVal(s[k], "", 40).trim() || PE_LEVEL_WORDS[kind] };
  };
  const placeLevel = (kind: string, nth: number, qx: number, qy: number, aboveBias: boolean) => {
    const { mode, words } = levelLabelFor(kind);
    if (mode === "none") return;
    const txt = counts[kind] > 1 ? `${words} ${nth}` : words;
    const aboveY = qy - 9 - panel.size * 0.3, belowY = qy + 9 + panel.size * 0.78;
    const y = aboveBias ? (aboveY >= panel.plotTop + panel.size ? aboveY : belowY) : (belowY <= panel.gridBottom - 4 ? belowY : aboveY);
    if (mode === "blank") panel.blankAt(qx, y, "middle", 70);
    else panel.textAt(txt, qx, y, "middle");
  };
  if (!curveStyle) {
    const places: Array<[string, number, number]> = [["reactants", 3.5, Ldrawn[0]], ["products", 11.5, Ldrawn[1]]];
    for (const [kind, xD, e] of places) {
      if (!onAxisY(e)) continue;
      const q = panel.pix({ x: xD, y: e });
      placeLevel(kind, 1, q.x, q.y, true);
    }
  } else {
    const orderKinds = ["ts", "reactants", "products", "intermediate"];
    const idxs = Ldrawn.map((_, i) => i).sort((a3, b3) => orderKinds.indexOf(peKindOf(a3, Ldrawn.length)) - orderKinds.indexOf(peKindOf(b3, Ldrawn.length)));
    for (const i of idxs) {
      const kind = peKindOf(i, Ldrawn.length);
      const e = Ldrawn[i];
      if (!onAxisY(e)) continue;
      const nth = kind === "ts" ? (i + 1) / 2 : kind === "intermediate" ? i / 2 : 1;
      let qx: number;
      if (kind === "reactants") qx = panel.pix({ x: placement.start / 2, y: e }).x;
      else if (kind === "products") {
        const dhA = drawnArrows.find((a) => a.key === "dh");
        const fromX = dhA ? panel.pix({ x: dhA.x, y: e }).x : panel.pix({ x: placement.end, y: e }).x;
        qx = (fromX + panel.xEnd) / 2;
      } else qx = panel.pix({ x: xs[i], y: e }).x;
      const qy = panel.pix({ x: xs[i], y: e }).y;
      placeLevel(kind, nth, qx, qy, kind !== "intermediate");
    }
  }
  if (catalystOn) {
    const midX = panel.pix({ x: (placement.start + placement.end) / 2, y: catTs }).x;
    const tsY = panel.pix({ x: (placement.start + placement.end) / 2, y: catTs }).y;
    const mainTsI = Ldrawn.length >= 3 ? 1 : 0;
    const mainY = panel.pix({ x: xs[mainTsI] ?? midX, y: Ldrawn[mainTsI] ?? catTs }).y;
    panel.textAt(catNameRaw, midX + 10, tsY - 8, "start", undefined, paintCat);
    panel.textAt(uncatNameRaw, midX - 10, mainY + panel.size + 6, "end", undefined, paintMain);
  }
  return panel.finish();
};

// ================= Bond energy curve =================
const BOND_LENGTH_UNITS = ["pm", "angstrom", "nm"] as const;
const BOND_LENGTH_TEXT: Record<string, string> = { pm: "pm", angstrom: "Å", nm: "nm" };
const BOND_PER_PM: Record<string, number> = { pm: 1, angstrom: 0.01, nm: 0.001 };
const BOND_UNITS_PE = ["kj-per-mol", "kj-mol-1"] as const;
const BOND_UNIT_TEXT: Record<string, string> = { "kj-per-mol": "kJ/mol", "kj-mol-1": "kJ mol⁻¹" };
const BOND_NAMES = ["Bond X", "Bond Y", "Bond Z"];
const morseEnergy = (r: number, r0: number, D: number) => { const gap = 1 - Math.exp((-3 * (r - r0)) / r0); return D * (gap * gap - 1); };
const morseWallAt = (energy: number, r0: number, D: number) => r0 * (1 - Math.log(1 + Math.sqrt(Math.max(0, 1 + energy / D))) / 3);
function morseSamples(r0: number, D: number, from: number, to: number, count = 240): Pt[] {
  const at = (r: number) => ({ x: r, y: morseEnergy(r, r0, D) });
  const run = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, j) => at(j === n ? b : a + ((b - a) * j) / n));
  if (!(to > from) || !(r0 > 0) || !(D > 0)) return [];
  if (r0 <= from || r0 >= to) return run(from, to, count);
  const half = Math.floor(count / 2);
  return [...run(from, r0, half), ...run(r0, to, count - half).slice(1)];
}
const bondDefaults: Record<string, unknown> = {
  count: 1, name1: "Bond X", length1: 150, energy1: 300, name2: "Bond Y", length2: 120, energy2: 500, name3: "Bond Z", length3: 200, energy3: 200,
  names: true, lengthUnit: "pm", unit: "kj-per-mol", axes: "numbered", guides: false, guideLabels: "values",
  dots: false, regions: "none", color: true, gridlines: "light",
  ...gridDefaults({ xFrom: "0", xTo: "450", xStep: "25", xEvery: 2, yFrom: "-325", yTo: "75", yStep: "25", yEvery: 2, xTitle: "Internuclear distance (pm)", yTitle: "Potential energy (kJ/mol)", xLabel: "r", yLabel: "E" }),
};
function bondStepped(lo: number, hi: number, most: number, under = 0): [number, number, number] {
  const span = Math.max(hi - lo, 1e-9);
  for (let iter = 0; iter < 300; iter++) {
    const k = Math.floor(Math.log10(span)) - 3 + Math.floor(iter / 4);
    const m = [1, 2, 2.5, 5][iter % 4];
    const step = Number((m * 10 ** k).toPrecision(6));
    if (!(step > 0)) continue;
    const first = Math.floor(lo / step - under + 1e-9);
    const last = Math.ceil(hi / step - 1e-9);
    if (last - first <= most) return [Number((first * step).toPrecision(12)), Number((last * step).toPrecision(12)), step];
  }
  return [lo, hi, span / 10];
}
const bondRender: Render = (s, W, H, pal) => {
  const d = bondDefaults;
  const count = clamp(Math.round(num(s.count, 1, 1, 3)), 1, 3);
  const lengthUnit = oneOf(s.lengthUnit, BOND_LENGTH_UNITS, "pm");
  const unitKey = oneOf(s.unit, BOND_UNITS_PE, "kj-per-mol");
  const axesMode = oneOf(s.axes, ["numbered", "shape"], "numbered");
  const isShape = axesMode === "shape";
  const bonds = [0, 1, 2].slice(0, count).map((i) => {
    const pm = num(s[`length${i + 1}`], Number(d[`length${i + 1}`]), 10, 1000);
    const energy = num(s[`energy${i + 1}`], Number(d[`energy${i + 1}`]), 1, 2000);
    const nameRaw = strVal(s[`name${i + 1}`], BOND_NAMES[i], 40).trim();
    return { slot: i, name: nameRaw || `Bond ${i + 1}`, pm, length: tidy(pm * BOND_PER_PM[lengthUnit]), energy };
  });
  const namesHidden = !boolVal(s.names, true) && count > 1;
  const shownName = (i: number) => (namesHidden ? `Bond ${String.fromCharCode(65 + i)}` : bonds[i].name);
  let fitRange: Record<string, string> | undefined;
  if (isShape) {
    const deepest = Math.max(...bonds.map((b) => b.energy));
    const [x0, x1, xs] = bondStepped(0, 3 * Math.max(...bonds.map((b) => b.length)), 18);
    const [y0, y1, ys] = bondStepped(-deepest, deepest / 4, 16, 0.75);
    const blocks = (a: number, b: number, step: number) => Math.round((b - a) / step);
    fitRange = { xFrom: expandExp(x0), xTo: expandExp(x1), xStep: expandExp(xs), yFrom: expandExp(y0), yTo: expandExp(y1), yStep: expandExp(ys) };
    void blocks;
  }
  const box = parseAxis(s, d, fitRange);
  const GW = gridWords(s, d);
  const X_TITLES_B = [...BOND_LENGTH_UNITS.map((u) => `Internuclear distance (${BOND_LENGTH_TEXT[u]})`), "Internuclear distance"];
  const Y_TITLES_B = [...BOND_UNITS_PE.map((u) => `Potential energy (${BOND_UNIT_TEXT[u]})`), "Potential energy"];
  const xTitleStr = strVal(s.xTitle, String(d.xTitle), 120), yTitleStr = strVal(s.yTitle, String(d.yTitle), 120);
  const xTitleW: Words = { text: X_TITLES_B.includes(xTitleStr) ? (isShape ? "Internuclear distance" : `Internuclear distance (${BOND_LENGTH_TEXT[lengthUnit]})`) : xTitleStr, mode: GW.xTitle.mode };
  const yTitleW: Words = { text: Y_TITLES_B.includes(yTitleStr) ? (isShape ? "Potential energy" : `Potential energy (${BOND_UNIT_TEXT[unitKey]})`) : yTitleStr, mode: GW.yTitle.mode };
  const gridlinesKey = oneOf(s.gridlines, ["light", "standard", "bold", "none"], "light");
  const panel = new Panel(W, H, pal, { box, numeric: !isShape, gridlines: !isShape && gridlinesKey !== "none", xEvery: isShape ? 0 : GW.xEvery, yEvery: isShape ? 0 : GW.yEvery, title: GW.title, xTitle: xTitleW, yTitle: yTitleW, labelScale: GW.labelScale });
  const colorOn = boolVal(s.color, true);
  const paintOf = (i: number) => (colorOn ? seriesPaint(pal, i) : pal.ink);
  const inBox = (p: Pt) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  if (box.y0 < 0 && box.y1 > 0) {
    panel.polyline([{ x: box.x0, y: 0 }, { x: box.x1, y: 0 }], pal.ink, { width: 1.6 });
    if (isShape) panel.mark("y", 0, { text: "0", mode: "text" });
  }
  const minima: Array<{ bond: (typeof bonds)[number]; index: number; at: Pt; on: boolean }> = [];
  bonds.forEach((b, k) => {
    const from = Math.max(box.x0, 0, morseWallAt(box.y1 + box.yStep, b.length, b.energy));
    const pts = morseSamples(b.length, b.energy, from, box.x1, 240).filter((p) => Number.isFinite(p.y));
    panel.polyline(pts, paintOf(k), { dash: DASHES[k] });
    const atD = { x: b.length, y: -b.energy };
    minima.push({ bond: b, index: k, at: atD, on: inBox(atD) });
  });
  const marked = minima.filter((m) => m.on);
  if (boolVal(s.dots, false)) for (const m of marked) panel.dot(m.at, paintOf(m.index));
  const guidesOn = boolVal(s.guides, false);
  if (guidesOn) for (const m of marked) panel.guide(m.at);
  const guideLabelsMode = oneOf(s.guideLabels, ["values", "words", "blank", "none"], "values");
  if (guidesOn && guideLabelsMode !== "none") {
    const lengthText = (pm: number) => `${fmtPlain(tidy(pm * BOND_PER_PM[lengthUnit]))} ${BOND_LENGTH_TEXT[lengthUnit]}`;
    const energyText = (e: number) => `${fmtPlain(e)} ${BOND_UNIT_TEXT[unitKey]}`;
    marked.forEach((m, gi) => {
      const q = panel.pix(m.at);
      const footY = panel.gridBottom - 6 - gi * (panel.size + 4);
      const ltxt = guideLabelsMode === "values" ? lengthText(m.bond.pm) : guideLabelsMode === "words" ? "Bond length" : "";
      const right = q.x + 9 + estW(ltxt || "Bond length", panel.size) <= panel.ox + panel.cw - 4;
      if (guideLabelsMode === "blank") panel.blankAt(right ? q.x + 9 : q.x - 9, footY, right ? "start" : "end", 70);
      else panel.textAt(ltxt, right ? q.x + 9 : q.x - 9, footY, right ? "start" : "end", undefined, count > 1 ? paintOf(m.index) : undefined);
      const etxt = guideLabelsMode === "values" ? energyText(-m.bond.energy) : guideLabelsMode === "words" ? "Bond energy" : "";
      const ey = q.y - 6;
      if (guideLabelsMode === "blank") panel.blankAt(panel.axisX + 6, ey, "start", 70);
      else panel.textAt(etxt, panel.axisX + 6, ey, "start", undefined, count > 1 ? paintOf(m.index) : undefined);
    });
  }
  const regionsMode = oneOf(s.regions, ["words", "blank", "none"], "none");
  if (count === 1 && regionsMode !== "none" && bonds[0]) {
    const b = bonds[0];
    const eTop = clamp(Math.min(box.y1, b.energy * 0.5), box.y0, box.y1);
    const wallP = { x: morseWallAt(eTop, b.length, b.energy), y: eTop };
    if (inBox(wallP)) {
      const q = panel.pix(wallP);
      if (regionsMode === "words") panel.textAt("Repulsion", q.x - 10, q.y + panel.size * 0.35, "end", undefined, paintOf(0));
      else panel.blankAt(q.x - 10, q.y + panel.size * 0.35, "end", 70);
    }
    const rp = { x: clamp(1.6 * b.length, box.x0, box.x1), y: morseEnergy(clamp(1.6 * b.length, box.x0, box.x1), b.length, b.energy) };
    if (inBox(rp)) {
      const q = panel.pix(rp);
      if (regionsMode === "words") panel.textAt("Attraction", q.x + 10, q.y - 8, "start", undefined, paintOf(0));
      else panel.blankAt(q.x + 10, q.y - 8, "start", 70);
    }
  }
  if (bonds.length > 1) {
    bonds.forEach((b, k) => {
      const endY = finite(morseEnergy(box.x1, b.length, b.energy), box.y0);
      const q = panel.pix({ x: box.x1, y: clamp(endY, box.y0, box.y1) });
      panel.textAt(shownName(k), q.x - 6, q.y - 8, "end", undefined, paintOf(k));
    });
  }
  return panel.finish();
};

// ================= Equilibrium graph =================
type EqSpecies = { formula: string; coef: number; side: "reactant" | "product" };
type EqReaction = { id: string; name: string; species: EqSpecies[]; phase: string; heat: string; k: number; start: number[] };
const eqR = (formula: string, coef = 1): EqSpecies => ({ formula, coef, side: "reactant" });
const eqP = (formula: string, coef = 1): EqSpecies => ({ formula, coef, side: "product" });
const EQ_REACTIONS: EqReaction[] = [
  { id: "ammonia", name: "Haber process", species: [eqR("N_2"), eqR("H_2", 3), eqP("NH_3", 2)], phase: "gas", heat: "exothermic", k: 0.5, start: [1, 3, 0] },
  { id: "hi", name: "Hydrogen iodide", species: [eqR("H_2"), eqR("I_2"), eqP("HI", 2)], phase: "gas", heat: "exothermic", k: 10, start: [1, 0.8, 0] },
  { id: "n2o4", name: "Dinitrogen tetroxide", species: [eqR("N_2O_4"), eqP("NO_2", 2)], phase: "gas", heat: "endothermic", k: 0.2, start: [1, 0] },
  { id: "so3", name: "Contact process", species: [eqR("SO_2", 2), eqR("O_2"), eqP("SO_3", 2)], phase: "gas", heat: "exothermic", k: 10, start: [1, 0.8, 0] },
  { id: "pcl5", name: "Phosphorus pentachloride", species: [eqR("PCl_5"), eqP("PCl_3"), eqP("Cl_2")], phase: "gas", heat: "endothermic", k: 0.5, start: [1, 0, 0.3] },
  { id: "fescn", name: "Iron(III) thiocyanate", species: [eqR("Fe^{3+}"), eqR("SCN^-"), eqP("FeSCN^{2+}")], phase: "aqueous", heat: "exothermic", k: 5, start: [1, 0.6, 0] },
  { id: "abc", name: "Made-up reaction", species: [eqR("A"), eqR("B"), eqP("C")], phase: "gas", heat: "exothermic", k: 5, start: [1, 0.6, 0] },
];
const EQ_IDS = EQ_REACTIONS.map((x) => x.id);
const EQ_KINDS = ["add", "remove", "volume", "raise", "lower"] as const;
const eqAutoText = (rx: EqReaction, kind: string, speciesIdx: number, amount: number) => {
  if (kind === "add" || kind === "remove") return `${rx.species[speciesIdx]?.formula ?? rx.species[0].formula} ${kind === "add" ? "added" : "removed"}`;
  if (kind === "raise") return "Temperature raised";
  if (kind === "lower") return "Temperature lowered";
  const factor = clamp(finite(amount, 0.5), 0.1, 10);
  if (rx.phase === "aqueous") return factor >= 1 ? "Water added" : "Water evaporated";
  return factor === 0.5 ? "Volume halved" : factor === 2 ? "Volume doubled" : factor < 1 ? "Volume decreased" : "Volume increased";
};
const EQ_AUTO_TEXTS = new Set([
  ...EQ_REACTIONS.flatMap((rx) => rx.species.flatMap((sp) => [`${sp.formula} added`, `${sp.formula} removed`])),
  "Temperature raised", "Temperature lowered", "Water added", "Water evaporated", "Volume halved", "Volume doubled", "Volume decreased", "Volume increased",
]);
const equilibriumDefaults: Record<string, unknown> = {
  reaction: "ammonia", start1: 1, start2: 3, start3: 0, k: 0.5, heat: "exothermic", established: 4, count: 0,
  s1Kind: "add", s1At: 8, s1Species: 1, s1Amount: 0.5, s1Text: "N_2 added",
  s2Kind: "volume", s2At: 16, s2Species: 1, s2Amount: 0.5, s2Text: "Volume halved",
  s3Kind: "raise", s3At: 24, s3Species: 1, s3Amount: 2, s3Text: "Temperature raised",
  speciesLabels: true, color: true,
  ...gridDefaults({ xFrom: "0", xTo: "8", xStep: "0.5", xEvery: 2, yFrom: "0", yTo: "3.2", yStep: "0.2", yEvery: 2, xTitle: "Time (min)", yTitle: "Concentration (mol/L)" }),
};
// equilibrium model (ported from upstream model.ts)
type EqStressModel = { kind: string; at: number; species?: number; amount?: number; factor?: number; kFactor?: number; speed?: number };
type EqStretch = { from: number; to: number; k: number; start: number[]; equilibrium: number[]; shift: string; settledAt: number | null; end: number[]; samples: Array<{ t: number; c: number[] }>; short: number };
const EQ_SETTLED = 0.01;
const eqAtConc = (start: readonly number[], coefs: readonly number[], xi: number) => start.map((c, i) => Math.max(0, c + coefs[i] * xi));
function eqLimits(start: readonly number[], coefs: readonly number[]): [number, number] {
  let lo = -Infinity, hi = Infinity;
  coefs.forEach((v, i) => { if (v > 0) lo = Math.max(lo, -start[i] / v); else if (v < 0) hi = Math.min(hi, start[i] / -v); });
  return [Math.min(0, lo), Math.max(0, hi)];
}
function eqSettle(start: readonly number[], coefs: readonly number[], k: number): { xi: number; equilibrium: number[] } {
  const [lo, hi] = eqLimits(start, coefs);
  if (!(hi > lo) || !(k > 0)) return { xi: 0, equilibrium: [...start] };
  const lnK = Math.log(k);
  const lnQ = (xi: number) => coefs.reduce((sum, v, i) => sum + v * Math.log(Math.max(start[i] + v * xi, 1e-300)), 0);
  let a = lo, b = hi;
  for (let n = 0; n < 200 && b - a > 1e-16 * Math.max(1, Math.abs(a), Math.abs(b)); n++) {
    const mid = (a + b) / 2;
    if (lnQ(mid) < lnK) a = mid; else b = mid;
  }
  const xi = (a + b) / 2;
  return { xi, equilibrium: eqAtConc(start, coefs, xi) };
}
function eqNetRate(c: readonly number[], coefs: readonly number[], kf: number, k: number): number {
  let forward = kf, reverse = kf / k;
  coefs.forEach((v, i) => { if (v < 0) forward *= c[i] ** -v; else if (v > 0) reverse *= c[i] ** v; });
  return finite(forward - reverse, 0);
}
function eqApproach(start: readonly number[], coefs: readonly number[], kf: number, k: number, target: number, times: readonly number[], visit: (t: number, xi: number) => void): number | null {
  const f = (xi: number) => eqNetRate(eqAtConc(start, coefs, xi), coefs, kf, k);
  const whole = Math.abs(target), close = whole * EQ_SETTLED;
  let xi = 0, t = 0;
  let settledAt: number | null = whole === 0 ? 0 : null;
  for (const next of times) {
    let steps = 0;
    while (t < next) {
      const gap = target - xi, rate = f(xi);
      // shortcut: cap steps per segment so pathological settings stay fast; defaults settle in far fewer
      if (Math.abs(gap) <= whole * 1e-13 || rate * gap <= 0 || ++steps > 5000) { xi = target; t = next; break; }
      const h = Math.min(next - t, (0.02 * Math.abs(gap)) / Math.abs(rate));
      if (!(h > 0) || !Number.isFinite(h)) { xi = target; t = next; break; }
      const k1 = rate, k2 = f(xi + (h / 2) * k1), k3 = f(xi + (h / 2) * k2), k4 = f(xi + h * k3);
      let stepped = xi + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      if ((target - stepped) * gap < 0) stepped = target;
      if (settledAt === null && Math.abs(target - stepped) <= close) {
        const before = Math.abs(gap), after = Math.abs(target - stepped);
        settledAt = t + h * (before === after ? 1 : (before - close) / (before - after));
      }
      xi = stepped; t += h;
    }
    visit(next, xi);
  }
  return settledAt;
}
function eqRateConstant(start: readonly number[], coefs: readonly number[], k: number, established: number): number {
  const { xi } = eqSettle(start, coefs, k);
  const [lo, hi] = eqLimits(start, coefs);
  if (!(hi > lo)) return 1;
  if (Math.abs(xi) > 1e-9 * (hi - lo)) {
    const took = eqApproach(start, coefs, 1, k, xi, [Number.MAX_VALUE], () => {});
    if (took && Number.isFinite(took) && took > 0) return clamp(took / established, 1e-300, 1e300);
  }
  const eq = eqAtConc(start, coefs, xi);
  const dd = 1e-6 * (hi - lo);
  const pushed = Math.abs(eqNetRate(eqAtConc(eq, coefs, dd), coefs, 1, k) - eqNetRate(eqAtConc(eq, coefs, -dd), coefs, 1, k)) / (2 * dd);
  return pushed > 0 && Number.isFinite(pushed) ? Math.log(1 / EQ_SETTLED) / (pushed * established) : 1;
}
function eqStressed(c: readonly number[], stress: EqStressModel): { c: number[]; short: number } {
  if (stress.kind === "volume") return { c: c.map((v) => v / (stress.factor || 1)), short: 0 };
  if (stress.kind === "temperature") return { c: [...c], short: 0 };
  const out = [...c];
  const idx = clamp(Math.round(stress.species ?? 0), 0, out.length - 1);
  const change = stress.kind === "add" ? (stress.amount ?? 0) : -(stress.amount ?? 0);
  const short = Math.max(0, -(out[idx] + change));
  out[idx] = Math.max(0, out[idx] + change);
  return { c: out, short };
}
function eqRun(spec: { coefs: number[]; start: number[]; k: number; established: number; stresses: EqStressModel[] }, until: number): { stretches: EqStretch[]; reacts: boolean } {
  const [lo, hi] = eqLimits(spec.start, spec.coefs);
  const reacts = hi > lo;
  let kf = eqRateConstant(spec.start, spec.coefs, spec.k, spec.established);
  let kNow = spec.k;
  let c = [...spec.start];
  let short = 0;
  const ordered = spec.stresses.filter((st) => st.at > 0 && st.at <= until).sort((a, b) => a.at - b.at);
  const stretches: EqStretch[] = [];
  const SAMPLES = 720;
  const dt = until > 0 ? until / SAMPLES : 1;
  for (let n = 0; n <= ordered.length; n++) {
    const from = n ? ordered[n - 1].at : 0;
    const to = n < ordered.length ? ordered[n].at : Math.max(until, from);
    const { xi, equilibrium } = eqSettle(c, spec.coefs, kNow);
    const [a, b] = eqLimits(c, spec.coefs);
    const shift = Math.abs(xi) <= 1e-9 * Math.max(b - a, 1e-300) ? "none" : xi > 0 ? "forward" : "reverse";
    const target = shift === "none" ? 0 : xi;
    const times: number[] = [];
    if (dt > 0) for (let j = Math.floor(from / dt + 1e-9) + 1; j * dt < to - 1e-9 * dt; j++) times.push(j * dt - from);
    if (to > from) times.push(to - from);
    const origin = c;
    const samples = [{ t: from, c: [...origin] }];
    const settledAt = eqApproach(origin, spec.coefs, kf, kNow, target, times, (t, x) => samples.push({ t: from + t, c: eqAtConc(origin, spec.coefs, x) }));
    if (n < ordered.length && settledAt !== null && shift !== "none" && samples.length) samples[samples.length - 1].c = [...equilibrium];
    const end = samples.length ? samples[samples.length - 1].c : [...origin];
    stretches.push({ from, to, k: kNow, start: [...origin], equilibrium: shift === "none" ? [...origin] : equilibrium, shift, settledAt: settledAt === null ? null : from + settledAt, end, samples, short });
    if (n < ordered.length) {
      const stress = ordered[n];
      const next = eqStressed(end, stress);
      c = next.c; short = next.short;
      if (stress.kind === "temperature") {
        const ratio = Math.sqrt(Math.max(stress.kFactor ?? 1, 1e-300));
        kf *= (stress.speed ?? 1) * ratio;
        if (!Number.isFinite(kf) || kf <= 0) kf = 1;
        kNow *= stress.kFactor ?? 1;
      }
    }
  }
  return { stretches, reacts };
}
const equilibriumRender: Render = (s, W, H, pal) => {
  const d = equilibriumDefaults, L = gridWords(s, d);
  const reactionId = oneOf(s.reaction, EQ_IDS, "ammonia");
  const rx = EQ_REACTIONS.find((x) => x.id === reactionId) ?? EQ_REACTIONS[0];
  const nSpecies = rx.species.length;
  const starts = [0, 1, 2].slice(0, nSpecies).map((i) => num(s[`start${i + 1}`], Number(d[`start${i + 1}`] ?? rx.start[i] ?? 0), 0, 1000));
  const kVal = num(s.k, Number(d.k), 1e-6, 1e6);
  const heat = reactionId === "abc" ? oneOf(s.heat, ["exothermic", "endothermic"], "exothermic") : rx.heat;
  const established = num(s.established, 4, 0.001, 1e5);
  const count = clamp(Math.round(num(s.count, 0, 0, 3)), 0, 3);
  type DrawnStress = { slot: number; kind: string; at: number; species: number; amount: number; text: string };
  const slotDefaults: Array<[string, number, string]> = [["add", 8, "N_2 added"], ["volume", 16, "Volume halved"], ["raise", 24, "Temperature raised"]];
  const drawnAll: DrawnStress[] = [0, 1, 2].map((idx) => {
    const n = idx + 1;
    const kind = oneOf(s[`s${n}Kind`], EQ_KINDS, slotDefaults[idx][0]);
    const at = num(s[`s${n}At`], slotDefaults[idx][1], 0, 1e6);
    const speciesRaw = clamp(Math.round(num(s[`s${n}Species`], 1, 1, 3)), 1, nSpecies);
    const amountRaw = num(s[`s${n}Amount`], kind === "add" ? 0.5 : kind === "remove" ? 0.3 : kind === "volume" ? 0.5 : 2, 0.001, 1000);
    const amount = kind === "volume" ? clamp(amountRaw, 0.1, 10) : kind === "raise" || kind === "lower" ? (amountRaw < 1 ? 1 / amountRaw : amountRaw) : amountRaw;
    let text = strVal(s[`s${n}Text`], slotDefaults[idx][2], 40).trim();
    if (EQ_AUTO_TEXTS.has(text)) text = eqAutoText(rx, kind, speciesRaw - 1, amountRaw);
    return { slot: idx, kind, at, species: speciesRaw - 1, amount: finite(amount, 0), text };
  });
  const drawn = drawnAll.slice(0, count);
  const kFactorOf = (kind: string, amount: number) => {
    const rises = (kind === "raise") === (heat === "endothermic");
    return rises ? amount : 1 / (amount || 1);
  };
  const modelStresses: EqStressModel[] = drawn.map((dr) => {
    if (dr.kind === "add" || dr.kind === "remove") return { kind: dr.kind, at: dr.at, species: dr.species, amount: dr.amount };
    if (dr.kind === "volume") return { kind: "volume", at: dr.at, factor: dr.amount };
    return { kind: "temperature", at: dr.at, kFactor: kFactorOf(dr.kind, dr.amount), speed: dr.kind === "raise" ? dr.amount : 1 / (dr.amount || 1) };
  });
  const coefs = rx.species.map((sp) => (sp.side === "reactant" ? -sp.coef : sp.coef));
  const box = parseAxis(s, d);
  // pre-estimate stress-word rows for topPad (approx plot geometry)
  const sizePre = clamp(13 * L.labelScale, 8, 22);
  const plotWPre = Math.max(40, W - 60 - 52);
  const lineXPre = (at: number) => 60 + ((at - box.x0) / (box.x1 - box.x0 || 1)) * plotWPre;
  const shownPre = drawn.filter((dr) => dr.at > 0 && dr.at >= box.x0 - 1e-9 && dr.at <= box.x1 + 1e-9 && dr.text);
  let topPad = 0;
  {
    const placedBoxes: Array<{ x0: number; x1: number; row: number }> = [];
    for (const dr of shownPre) {
      const w = estW(plainKey(dr.text), sizePre);
      const cx = clamp(lineXPre(dr.at), w / 2 + 4, Math.max(w / 2 + 4, W - w / 2 - 4));
      let row = 0;
      const overlapsRow = (r: number) => placedBoxes.some((p) => p.row === r && cx + w / 2 > p.x0 - 10 && cx - w / 2 < p.x1 + 10);
      while (overlapsRow(row) && row < 3) row++;
      placedBoxes.push({ x0: cx - w / 2, x1: cx + w / 2, row });
      topPad = Math.max(topPad, row * sizePre * 1.45);
    }
  }
  const panel = new Panel(W, H, pal, { box, numeric: true, gridlines: true, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: L.xTitle, yTitle: L.yTitle, labelScale: L.labelScale, topPad });
  const colorOn = boolVal(s.color, true);
  const result = box.x1 > 0 ? eqRun({ coefs, start: starts, k: kVal, established, stresses: modelStresses }, box.x1) : null;
  const stretches = result?.stretches ?? [];
  const trackOf = (i: number) => stretches.flatMap((st) => st.samples.map((p) => ({ x: p.t, y: finite(p.c[i] ?? 0, 0) })));
  rx.species.forEach((sp, i) => {
    void sp;
    const paint = colorOn ? seriesPaint(pal, i) : pal.ink;
    panel.polyline(trackOf(i), paint, { dash: DASHES[i] });
  });
  if (boolVal(s.speciesLabels, true) && stretches.length) {
    const first = stretches[0];
    rx.species.forEach((sp, i) => {
      const paint = colorOn ? seriesPaint(pal, i) : pal.ink;
      const pts = trackOf(i).filter((p) => p.x >= first.from && p.x <= (first.settledAt ?? first.to));
      const pick = pts.length ? pts[pts.length - 1] : trackOf(i)[0];
      if (!pick || !Number.isFinite(pick.x) || !Number.isFinite(pick.y)) return;
      if (pick.x < box.x0 || pick.x > box.x1 || pick.y < box.y0 || pick.y > box.y1) return;
      panel.point(pick, { text: plainKey(sp.formula), mode: "text" }, paint, { dotIt: false });
    });
  }
  // stress dashed lines + words above grid
  const shown = drawn.filter((dr) => dr.at > 0 && dr.at >= box.x0 - 1e-9 && dr.at <= box.x1 + 1e-9);
  for (const dr of shown) {
    panel.polyline([{ x: dr.at, y: box.y0 }, { x: dr.at, y: box.y1 }], pal.ink, { dash: "6 5", width: 1.5 });
  }
  {
    const placedBoxes2: Array<{ x0: number; x1: number; row: number }> = [];
    const sortedShown = [...shown].sort((a, b) => a.at - b.at);
    for (const dr of sortedShown) {
      if (!dr.text) continue;
      const txt = plainKey(dr.text);
      const qx = panel.pix({ x: dr.at, y: box.y0 }).x;
      const w = estW(txt, panel.size);
      const cx0 = clamp(qx, panel.ox + w / 2 + 2, panel.ox + panel.cw - w / 2 - 2);
      let row = 0;
      const overlapsRow = (r: number) => placedBoxes2.some((p) => p.row === r && cx0 + w / 2 > p.x0 - 10 && cx0 - w / 2 < p.x1 + 10);
      while (overlapsRow(row) && row < 4) row++;
      placedBoxes2.push({ x0: cx0 - w / 2, x1: cx0 + w / 2, row });
      const y = panel.plotTop - 8 - row * panel.size * 1.45;
      panel.textAt(txt, cx0, y, "middle");
    }
  }
  return panel.finish();
};

// ================= Half-life graph =================
const HL_UNITS = ["s", "min", "h", "d", "y", "ky", "Gy"] as const;
const HL_UNIT_NAMES: Record<string, { one: string; many: string }> = {
  s: { one: "second", many: "seconds" }, min: { one: "minute", many: "minutes" }, h: { one: "hour", many: "hours" },
  d: { one: "day", many: "days" }, y: { one: "year", many: "years" }, ky: { one: "thousand years", many: "thousand years" }, Gy: { one: "billion years", many: "billion years" },
};
const HL_YEAR = 365.25 * 24 * 3600;
const HL_SECONDS: Record<string, number> = { s: 1, min: 60, h: 3600, d: 86400, y: HL_YEAR, ky: 1e3 * HL_YEAR, Gy: 1e9 * HL_YEAR };
const hlConvert = (t: number, from: string, to: string) => (from === to ? t : (t * (HL_SECONDS[from] ?? 1)) / (HL_SECONDS[to] ?? 1));
type HLIsotope = { id: string; name: string; half: number; unit: string; mode: string; daughter?: string };
const HL_ISOTOPES: HLIsotope[] = [
  { id: "c14", name: "Carbon-14", half: 5730, unit: "y", mode: "beta decay", daughter: "Nitrogen-14" },
  { id: "h3", name: "Hydrogen-3", half: 12.3, unit: "y", mode: "beta decay", daughter: "Helium-3" },
  { id: "f18", name: "Fluorine-18", half: 110, unit: "min", mode: "positron emission", daughter: "Oxygen-18" },
  { id: "p32", name: "Phosphorus-32", half: 14.3, unit: "d", mode: "beta decay", daughter: "Sulfur-32" },
  { id: "co60", name: "Cobalt-60", half: 5.27, unit: "y", mode: "beta decay", daughter: "Nickel-60" },
  { id: "sr90", name: "Strontium-90", half: 28.8, unit: "y", mode: "beta decay" },
  { id: "tc99m", name: "Technetium-99m", half: 6.01, unit: "h", mode: "gamma emission", daughter: "Technetium-99" },
  { id: "i131", name: "Iodine-131", half: 8.02, unit: "d", mode: "beta decay", daughter: "Xenon-131" },
  { id: "cs137", name: "Cesium-137", half: 30.1, unit: "y", mode: "beta decay", daughter: "Barium-137" },
  { id: "rn222", name: "Radon-222", half: 3.82, unit: "d", mode: "alpha decay" },
  { id: "ra226", name: "Radium-226", half: 1600, unit: "y", mode: "alpha decay" },
  { id: "po210", name: "Polonium-210", half: 138, unit: "d", mode: "alpha decay", daughter: "Lead-206" },
  { id: "u238", name: "Uranium-238", half: 4.47, unit: "Gy", mode: "alpha decay", daughter: "Lead-206" },
  { id: "k40", name: "Potassium-40", half: 1.25, unit: "Gy", mode: "beta decay and electron capture" },
  { id: "pu239", name: "Plutonium-239", half: 24100, unit: "y", mode: "alpha decay", daughter: "Uranium-235" },
  { id: "am241", name: "Americium-241", half: 432, unit: "y", mode: "alpha decay", daughter: "Neptunium-237" },
  { id: "x", name: "Isotope X", half: 10, unit: "y", mode: "beta decay", daughter: "Isotope Y" },
];
const HL_IDS = HL_ISOTOPES.map((x) => x.id);
const HL_CHOICES = [...HL_IDS, "custom"] as const;
const hlRemaining = (t: number, half: number) => (half > 0 ? 0.5 ** (t / half) : 0);
const halfLifeDefaults: Record<string, unknown> = {
  count: 1, iso1: "c14", name1: "", half1: 10, unit1: "y",
  iso2: "cs137", name2: "", half2: 10, unit2: "y",
  iso3: "co60", name3: "", half3: 10, unit3: "y",
  names: true, quantity: "percent", start: 100, activityUnit: "Bq", xUnit: "y",
  curve: true, dots: false, daughter: false, daughterName: "", guides: 0, guideLabels: "times", color: true,
  ...gridDefaults({ xFrom: "0", xTo: "30000", xStep: "2000", xEvery: 2, yFrom: "0", yTo: "100", yStep: "10", yEvery: 1, xTitle: "Time (years)", yTitle: "Percent remaining (%)" }),
};
const hlYTitleFor = (q: string, unit: string, withDaughter: boolean) => {
  if (q === "percent") return withDaughter ? "Percent of atoms (%)" : "Percent remaining (%)";
  if (q === "fraction") return withDaughter ? "Fraction of atoms" : "Fraction remaining";
  if (q === "mass") return "Mass remaining (g)";
  if (q === "nuclei") return withDaughter ? "Number of nuclei" : "Nuclei remaining";
  return unit === "Bq" ? "Activity (Bq)" : "Count rate (counts/min)";
};
const halfLifeRender: Render = (s, W, H, pal) => {
  const d = halfLifeDefaults, L = gridWords(s, d);
  const count = clamp(Math.round(num(s.count, 1, 1, 3)), 1, 3);
  const quantity = oneOf(s.quantity, ["percent", "fraction", "mass", "nuclei", "activity"], "percent");
  const startVal = num(s.start, 100, 0.001, 1e6);
  const activityUnit = oneOf(s.activityUnit, ["Bq", "cpm"], "Bq");
  const xUnit = oneOf(s.xUnit, HL_UNITS, "y");
  const namesOn = boolVal(s.names, true);
  const daughterNameRaw = strVal(s.daughterName, "", 40);
  type DrawnHL = { slot: number; id: string; name: string; half: number; unit: string; daughter?: string };
  const slotIsoDefaults = ["c14", "cs137", "co60"];
  const isotopes: DrawnHL[] = [0, 1, 2].slice(0, count).map((i) => {
    const id = oneOf(s[`iso${i + 1}`], HL_CHOICES, slotIsoDefaults[i]);
    if (id === "custom") {
      const nm = strVal(s[`name${i + 1}`], "", 40).trim() || `Isotope ${i + 1}`;
      return { slot: i, id, name: nm, half: num(s[`half${i + 1}`], 10, 1e-6, 1e12), unit: oneOf(s[`unit${i + 1}`], HL_UNITS, "y"), daughter: daughterNameRaw.trim() || "Daughter" };
    }
    const x = HL_ISOTOPES.find((it) => it.id === id) ?? HL_ISOTOPES[0];
    return { slot: i, id, name: x.name, half: x.half, unit: x.unit, daughter: x.daughter };
  });
  const DAUGHTER_Q = ["percent", "fraction", "nuclei"];
  const daughterAllowed = count === 1 && DAUGHTER_Q.includes(quantity) && (isotopes[0].id === "custom" || !!isotopes[0].daughter);
  const daughterShown = boolVal(s.daughter, false) && daughterAllowed;
  const shownNameHL = (iso: DrawnHL) => (namesOn ? iso.name : count === 1 && daughterShown ? "Parent isotope" : `Isotope ${String.fromCharCode(65 + iso.slot)}`);
  const shownDaughterHL = namesOn ? (isotopes[0].daughter ?? "Daughter") : "Daughter isotope";
  const valueOfHL = (share: number) => (quantity === "percent" ? 100 * share : quantity === "fraction" ? share : startVal * share);
  const halfOn = (iso: DrawnHL) => hlConvert(iso.half, iso.unit, xUnit);
  const box = parseAxis(s, d);
  const X_TITLES_HL = HL_UNITS.map((u) => `Time (${HL_UNIT_NAMES[u].many})`);
  const Y_TITLES_HL = ["percent", "fraction", "mass", "nuclei", "activity"].flatMap((q) => ["Bq", "cpm"].flatMap((u) => [hlYTitleFor(q, u, false), hlYTitleFor(q, u, true)]));
  const xTitleStr = strVal(s.xTitle, String(d.xTitle), 120), yTitleStr = strVal(s.yTitle, String(d.yTitle), 120);
  const xTitleW: Words = { text: X_TITLES_HL.includes(xTitleStr) ? `Time (${HL_UNIT_NAMES[xUnit].many})` : xTitleStr, mode: L.xTitle.mode };
  const yTitleW: Words = { text: Y_TITLES_HL.includes(yTitleStr) ? hlYTitleFor(quantity, activityUnit, daughterShown) : yTitleStr, mode: L.yTitle.mode };
  const panel = new Panel(W, H, pal, { box, numeric: true, gridlines: true, xEvery: L.xEvery, yEvery: L.yEvery, title: L.title, xTitle: xTitleW, yTitle: yTitleW, labelScale: L.labelScale });
  const colorOn = boolVal(s.color, true);
  type HLLine = { index: number; name: string; half: number; share: (t: number, h: number) => number };
  const lines: HLLine[] = isotopes.map((iso, k) => ({ index: k, name: shownNameHL(iso), half: halfOn(iso), share: hlRemaining }));
  if (daughterShown) lines.push({ index: 1, name: shownDaughterHL, half: lines[0].half, share: (t, h) => 1 - hlRemaining(t, h) });
  const inBoxHL = (p: Pt) => p.x >= box.x0 - 1e-9 && p.x <= box.x1 + 1e-9 && p.y >= box.y0 - 1e-9 && p.y <= box.y1 + 1e-9;
  const fromX = Math.max(0, box.x0);
  const dotsOn = boolVal(s.dots, false);
  for (const line of lines) {
    const paint = colorOn ? seriesPaint(pal, line.index) : pal.ink;
    if (boolVal(s.curve, true) && box.x1 > fromX && line.half > 0 && Number.isFinite(line.half)) {
      const pts: Pt[] = [];
      for (let j = 0; j <= 160; j++) {
        const t = fromX + ((box.x1 - fromX) * j) / 160;
        const y = valueOfHL(line.share(t, line.half));
        if (Number.isFinite(y)) pts.push({ x: t, y });
      }
      panel.polyline(pts, paint, { dash: DASHES[line.index] });
    }
    if (dotsOn && line.half > 0) {
      const spacing = Math.abs(panel.pix({ x: line.half, y: box.y0 }).x - panel.pix({ x: 0, y: box.y0 }).x);
      if (spacing >= 12) {
        const alone = lines.length === 1;
        for (let k = alone ? 0 : 1; k <= 6 && k * line.half <= box.x1 + 1e-9; k++) {
          const q = { x: k * line.half, y: valueOfHL(line.share(k * line.half, line.half)) };
          if (inBoxHL(q)) panel.dot(q, paint);
        }
      }
    }
  }
  const guidesN = clamp(Math.round(num(s.guides, 0, 0, 4)), 0, 4);
  const guideLabelsMode = oneOf(s.guideLabels, ["times", "halves", "blank", "none"], "times");
  const firstHalf = isotopes[0] ? halfOn(isotopes[0]) : 0;
  if (guidesN > 0 && firstHalf > 0 && Number.isFinite(firstHalf)) {
    const timeTextHL = (t: number) => {
      const v = Number(finite(t, 0).toPrecision(4));
      return `${fmtTick(v)} ${v === 1 ? HL_UNIT_NAMES[xUnit].one : HL_UNIT_NAMES[xUnit].many}`;
    };
    for (let k = 1; k <= guidesN; k++) {
      const q = { x: k * firstHalf, y: valueOfHL(hlRemaining(k * firstHalf, firstHalf)) };
      if (!inBoxHL(q)) continue;
      panel.guide(q);
      if (guideLabelsMode !== "none") {
        const p = panel.pix(q);
        const words = guideLabelsMode === "times" ? timeTextHL(k * firstHalf) : guideLabelsMode === "halves" ? `${k === 1 ? "" : k}T½` : "";
        const footY = panel.gridBottom - 6;
        const right = p.x + 9 + estW(words || "T½", panel.size) <= panel.ox + panel.cw - 4;
        if (guideLabelsMode === "blank") panel.blankAt(right ? p.x + 9 : p.x - 9, footY, right ? "start" : "end", 70);
        else panel.textAt(words, right ? p.x + 9 : p.x - 9, footY, right ? "start" : "end");
      }
    }
  }
  if (lines.length > 1) {
    lines.forEach((line, li) => {
      const paint = colorOn ? seriesPaint(pal, line.index) : pal.ink;
      const y = panel.plotTop + panel.size + 4 + li * (panel.size + 5);
      panel.textAt(line.name, panel.xEnd - 8, y, "end", undefined, paint === pal.ink ? undefined : paint);
    });
  }
  return panel.finish();
};

// ================= Rate law graphs =================
const RL_ORDERS = ["0", "1", "2"] as const;
const RL_PLOTS = ["conc", "ln", "inv"] as const;
const RL_CONC_UNITS = ["M", "mol/L", "mol dm⁻³"] as const;
const RL_TIME_UNITS = ["s", "min", "h"] as const;
const RL_INVERSE_UNITS: Record<string, string> = { M: "M⁻¹", "mol/L": "L/mol", "mol dm⁻³": "dm³ mol⁻¹" };
const rlConcentration = (order: number, a0: number, k: number, t: number) => {
  if (order === 0) return Math.max(0, a0 - k * t);
  if (order === 1) return a0 * Math.exp(-k * t);
  return a0 / (1 + k * a0 * t);
};
const rlPlotted = (plot: string, a: number): number | null => {
  if (plot === "conc") return Number.isFinite(a) ? a : null;
  if (!(a > 0)) return null;
  const v = plot === "ln" ? Math.log(a) : 1 / a;
  return Number.isFinite(v) ? v : null;
};
const rlTimeAtShare = (order: number, a0: number, k: number, share: number) => {
  if (order === 0) return (a0 * (1 - share)) / k;
  if (order === 1) return -Math.log(share) / k;
  return (1 / share - 1) / (k * a0);
};
const rlSig = (v: number, figures = 3) => (v === 0 || !Number.isFinite(v) ? v : Number(v.toPrecision(figures)));
function rlSigText(v: number, figures = 3): string {
  if (!Number.isFinite(v)) return "0";
  if (v === 0) return "0";
  const r = rlSig(v, figures);
  if (!Number.isFinite(r)) return "0";
  if (Math.abs(r) >= 1e15) return expandExp(r).replace("-", "−");
  const decimals = Math.min(12, Math.max(0, figures - 1 - Math.floor(Math.log10(Math.abs(r)))));
  return r.toFixed(decimals).replace("-", "−");
}
const rlLnRound = (v: number) => Number(v.toFixed(3)) || 0;
const rlLnText = (v: number) => rlLnRound(v).toFixed(3).replace("-", "−");
function rlSciText(v: number): string {
  if (!Number.isFinite(v) || v === 0) return "0";
  const av = Math.abs(v);
  if (av >= 1e-3 && av < 1e4) return fmtTick(Number(v.toPrecision(3))).replace(/^(−?)0\.000/, "$10.");
  const e = Math.floor(Math.log10(av));
  let m = Number((v / 10 ** e).toPrecision(3));
  let p = e;
  if (Math.abs(m) >= 10) { m = Number((m / 10).toPrecision(3)); p += 1; }
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  const power = String(Math.abs(p)).split("").map((dd) => SUP[Number(dd)]).join("");
  return `${expandExp(m).replace("-", "−")} × 10${p < 0 ? "⁻" : ""}${power}`;
}
const RL_TIDY = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
function rlDataTimes(until: number, count: number): number[] {
  if (!(until > 0) || count < 2) return [];
  const exact = until / (count - 1);
  let step = rlSig(exact, 2);
  if (Math.abs(step - exact) > exact * 1e-9) {
    const power = 10 ** Math.floor(Math.log10(exact));
    const cand = RL_TIDY.map((m) => m * power).filter((v) => v <= exact * (1 + 1e-9));
    step = cand.length ? Math.max(...cand) : exact;
  }
  if (!(step > 0) || !Number.isFinite(step)) return [];
  return Array.from({ length: count }, (_, i) => Number((i * step).toPrecision(10)));
}
type RLDataPoint = { t: number; conc: number; ln: number | null; inv: number | null };
function rlDataPoints(order: number, a0: number, k: number, times: number[], noise = 0, seed = 1): RLDataPoint[] {
  const random = seededRandom(seed);
  const end = order === 0 ? a0 / k : Infinity;
  const normal = () => { const u = Math.max(random(), 1e-12); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random()); };
  const out: RLDataPoint[] = [];
  times.forEach((t, i) => {
    const z = normal();
    if (t > end * (1 + 1e-9)) return;
    const model = rlConcentration(order, a0, k, t);
    const conc = rlSig(i === 0 ? a0 : Math.max(0, model * (1 + (noise / 100) * z)));
    const of = (plot: string) => { const v = rlPlotted(plot, conc); return v === null ? null : plot === "ln" ? rlLnRound(v) : rlSig(v); };
    out.push({ t, conc: finite(conc, 0), ln: of("ln"), inv: of("inv") });
  });
  return out;
}
const rlPlain = (v: number) => Number(v.toPrecision(10));
type RLRange = { start: number; step: number; blocks: number };
const rlRangeEnd = (r: RLRange) => rlPlain(r.start + r.blocks * r.step);
function rlFitNear(lowIn: number, highIn: number, target: number): RLRange {
  const low = finite(lowIn, 0), high = finite(highIn, low + 1);
  const span = Math.max(high - low, Math.abs(high) * 1e-6, 1e-12);
  const base = 10 ** Math.floor(Math.log10(span / target));
  let best: RLRange & { miss: number } = { start: low, step: span, blocks: 1, miss: Infinity };
  for (const power of [base / 10, base, base * 10]) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = rlPlain(m * power);
      if (!(step > 0)) continue;
      const start = Math.floor(low / step + 1e-9) * step;
      const blocks = Math.max(1, Math.ceil((high - start) / step - 1e-9));
      const miss = Math.abs(blocks - target);
      if (miss < best.miss || (miss === best.miss && blocks < best.blocks)) best = { start: rlPlain(start), step, blocks, miss };
    }
  }
  return { start: best.start, step: best.step, blocks: best.blocks };
}
function rlFitExact(lowIn: number, highIn: number, blocks: number, from: "low" | "high" = "low"): RLRange {
  const low = finite(lowIn, 0), high = finite(highIn, low + 1);
  const span = Math.max(high - low, 1e-12);
  for (let power = Math.floor(Math.log10(span / blocks)) - 1; power < 40; power++) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = rlPlain(m * 10 ** power);
      if (!(step > 0)) continue;
      const start = from === "low" ? Math.floor(low / step + 1e-9) * step : (Math.ceil(high / step - 1e-9) - blocks) * step;
      if (start <= low + step * 1e-9 && start + blocks * step >= high - step * 1e-9) return { start: rlPlain(start), step, blocks };
    }
  }
  return { start: low, step: span / blocks, blocks };
}
function rlFitFrom0(highIn: number, fewest: number, most: number, target: number): RLRange {
  const high = finite(highIn, 1);
  if (!(high > 0)) return { start: 0, step: 1, blocks: 10 };
  const base = 10 ** Math.floor(Math.log10(high / target));
  let best: RLRange | null = null;
  for (const power of [base / 10, base, base * 10]) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = rlPlain(m * power);
      if (!(step > 0)) continue;
      const blocks = Math.max(1, Math.ceil(high / step - 1e-9));
      if (blocks < fewest || blocks > most) continue;
      const end = blocks * step;
      const bestEnd = best ? best.blocks * best.step : Infinity;
      if (end < bestEnd - 1e-9 * end || (Math.abs(end - bestEnd) <= 1e-9 * end && best && Math.abs(blocks - target) < Math.abs(best.blocks - target))) best = { start: 0, step, blocks };
    }
  }
  return best ?? rlFitNear(0, high, target);
}
const rateLawDefaults: Record<string, unknown> = {
  order: "1", a0: 1, k: 0.02, graphs: "all", curve: true, points: false, count: 8, noise: "0", seed: 1,
  table: "none", guides: 0, guideLabels: "times", species: "A", concUnit: "M", timeUnit: "s",
  numbers: true, gridlines: true, color: true,
  title: "", titleMode: "none", timeTitle: "", timeTitleMode: "text",
  concTitle: "", concTitleMode: "text", lnTitle: "", lnTitleMode: "text", invTitle: "", invTitleMode: "text",
  labelSize: "medium",
};
const rateLawRender: Render = (s, W, H, pal) => {
  const d = rateLawDefaults;
  const order = Number(oneOf(s.order, RL_ORDERS, "1"));
  const a0 = num(s.a0, 1, 0.001, 100), kVal = num(s.k, 0.02, 1e-6, 1e6);
  const graphsSel = oneOf(s.graphs, ["all", "conc", "ln", "inv"] as const, "all");
  const plots: string[] = graphsSel === "all" ? [...RL_PLOTS] : [graphsSel];
  const row = plots.length > 1;
  const scale = labelScaleOf(s.labelSize);
  const fs = 14 * scale;
  const species = strVal(s.species, "A", 20).trim() || "A";
  const concUnit = oneOf(s.concUnit, RL_CONC_UNITS, "M");
  const timeUnit = oneOf(s.timeUnit, RL_TIME_UNITS, "s");
  const concOfSpecies = `[${plainKey(species)}]`;
  const quantityOf = (plot: string) => (plot === "conc" ? concOfSpecies : plot === "ln" ? `ln${concOfSpecies}` : `1/${concOfSpecies}`);
  const autoTitle = (plot: string) => (plot === "conc" ? `${concOfSpecies} (${concUnit})` : plot === "ln" ? `ln${concOfSpecies}` : `${quantityOf("inv")} (${RL_INVERSE_UNITS[concUnit]})`);
  const axisTitleWords = (key: string, auto: string): Words => {
    const txt = strVal(s[key], "", 120).trim() || auto;
    return { text: txt, mode: oneOf(s[`${key}Mode`], MODES, "text") };
  };
  const timeTitleW = axisTitleWords("timeTitle", `Time (${timeUnit})`);
  const plotTitleW = (plot: string): Words => {
    const key = plot === "conc" ? "concTitle" : plot === "ln" ? "lnTitle" : "invTitle";
    return axisTitleWords(key, autoTitle(plot));
  };
  const tenth = rlTimeAtShare(order, a0, kVal, 0.1);
  const timeRange: RLRange = row ? rlFitFrom0(finite(tenth, 10), 5, 8, 6) : rlFitNear(0, finite(tenth, 10), 10);
  const until = rlRangeEnd(timeRange);
  const endT = order === 0 ? a0 / kVal : Infinity;
  const drawTo = Math.min(until, endT);
  const countN = clamp(Math.round(num(s.count, 8, 5, 10)), 5, 10);
  const noiseN = Number(oneOf(s.noise, ["0", "1", "2", "5"] as const, "0"));
  const seedN = clamp(Math.round(num(s.seed, 1, 1, 999999)), 1, 999999);
  const dataFor = () => {
    const axisEnd = until;
    const untilD = order === 0 ? Math.min(axisEnd, rlTimeAtShare(order, a0, kVal, 0.1)) : axisEnd;
    return rlDataPoints(order, a0, kVal, rlDataTimes(finite(untilD, 0), countN), noiseN, seedN);
  };
  const data = dataFor();
  const tableMode = oneOf(s.table, ["none", "conc", "all"] as const, "none");
  const dataShown = boolVal(s.points, false) || tableMode !== "none";
  const guidesN = clamp(Math.round(num(s.guides, 0, 0, 3)), 0, 3);
  const SHARE_LEFT = 0.1;
  const fitTo = order === 0 ? Math.min(drawTo, rlTimeAtShare(order, a0, kVal, SHARE_LEFT)) : until;
  const yRangeOf = (plot: string): RLRange => {
    const vals: number[] = [];
    for (const a of [a0, rlConcentration(order, a0, kVal, Math.max(0, finite(fitTo, 0)))]) {
      const v = rlPlotted(plot, a);
      if (v !== null) vals.push(v);
    }
    if (dataShown) for (const p of data) { const v = p[plot as keyof RLDataPoint] as number | null; if (v !== null && Number.isFinite(v)) vals.push(v); }
    if (!vals.length) vals.push(0, 1);
    const high0 = Math.max(...vals);
    const low0 = plot === "ln" ? Math.min(...vals) : 0;
    const high = high0 > low0 ? high0 : low0 + Math.max(1, Math.abs(low0) * 0.1);
    return row ? rlFitExact(low0, high, 6, plot === "ln" ? "high" : "low") : rlFitNear(low0, high, 8);
  };
  const everyAlong = (r: RLRange) => {
    const widest = Math.max(...Array.from({ length: r.blocks + 1 }, (_, i) => estW(fmtTick(rlPlain(r.start + i * r.step)), fs)));
    return [1, 2, 5, 10].find((n) => n * 32 >= widest + fs * 1.15 && r.blocks / n <= 10) ?? 10;
  };
  const paint = seriesPaint(pal, 0);
  const numbersOn = boolVal(s.numbers, true);
  const gridlinesOn = boolVal(s.gridlines, true);
  // table reserve
  const rowH = 22;
  let tableRowsData: Array<{ head: string; cells: string[] }> = [];
  if (tableMode !== "none" && data.length) {
    const titles: Record<string, string> = { time: timeTitleW.text, conc: plotTitleW("conc").text, ln: plotTitleW("ln").text, inv: plotTitleW("inv").text };
    const cell = (v: number | null, text: (x: number) => string) => (v === null ? "–" : text(v));
    tableRowsData = [
      { head: titles.time, cells: data.map((p) => fmtPlain(p.t)) },
      { head: titles.conc, cells: data.map((p) => cell(p.conc, rlSigText)) },
    ];
    if (tableMode === "all") tableRowsData.push({ head: titles.ln, cells: data.map((p) => cell(p.ln, rlLnText)) }, { head: titles.inv, cells: data.map((p) => cell(p.inv, rlSigText)) });
  }
  const tableH = tableRowsData.length ? tableRowsData.length * rowH + 10 : 0;
  const titleModeChart = oneOf(s.titleMode, MODES, "none");
  const titleTxtChart = strVal(s.title, "", 120).trim();
  const titleRowH = titleModeChart === "none" || (titleModeChart === "text" && !titleTxtChart) ? 0 : 22;
  const graphH = Math.max(90, H - tableH - titleRowH);
  const gap = 8;
  const subW = Math.max(60, (W - gap * (plots.length - 1)) / plots.length);
  let out = "";
  const guidesModeRL = oneOf(s.guideLabels, ["times", "halves", "blank", "none"], "times");
  plots.forEach((plot, pi) => {
    const yR = yRangeOf(plot);
    const box: AxisRange = { x0: timeRange.start, x1: rlRangeEnd(timeRange), y0: yR.start, y1: rlRangeEnd(yR), xStep: timeRange.step, yStep: yR.step };
    const sub = { x: pi * (subW + gap), y: titleRowH, w: subW, h: graphH };
    const panel = new Panel(W, H, pal, {
      box, numeric: true, gridlines: gridlinesOn, numbers: numbersOn,
      xEvery: numbersOn ? everyAlong(timeRange) : 0, yEvery: numbersOn ? (yR.blocks > 10 ? 2 : 1) : 0,
      xTitle: timeTitleW, yTitle: plotTitleW(plot), labelScale: scale, sub,
    });
    if (boolVal(s.curve, true) && drawTo > 0 && Number.isFinite(drawTo)) {
      const pts: Pt[] = [];
      for (let j = 0; j <= 160; j++) {
        const t = (drawTo * j) / 160;
        const v = rlPlotted(plot, rlConcentration(order, a0, kVal, t));
        if (v !== null) pts.push({ x: t, y: v });
      }
      panel.polyline(pts, paint, {});
    }
    if (boolVal(s.points, false)) {
      for (const p of data) {
        const v = p[plot as keyof RLDataPoint] as number | null;
        if (v === null || !Number.isFinite(v)) continue;
        if (p.t < box.x0 || p.t > box.x1 || v < box.y0 || v > box.y1) continue;
        panel.dot({ x: p.t, y: v }, paint);
      }
    }
    if (plot === "conc" && guidesN > 0) {
      for (let i = 0; i < guidesN; i++) {
        const t = rlTimeAtShare(order, a0, kVal, 0.5 ** (i + 1));
        const yv = a0 * 0.5 ** (i + 1);
        if (!Number.isFinite(t) || t < box.x0 || t > box.x1 || yv < box.y0 || yv > box.y1) continue;
        panel.guide({ x: t, y: yv });
        if (guidesModeRL !== "none") {
          const p = panel.pix({ x: t, y: yv });
          const words = guidesModeRL === "times" ? `${rlSciText(t)} ${timeUnit}` : guidesModeRL === "halves" ? `${i + 1} half-li${i === 0 ? "fe" : "ves"}` : "";
          const footY = panel.gridBottom - 6;
          const right = p.x + 9 + estW(words || "1 half-life", panel.size) <= panel.ox + panel.cw - 4;
          if (guidesModeRL === "blank") panel.blankAt(right ? p.x + 9 : p.x - 9, footY, right ? "start" : "end", 60);
          else panel.textAt(words, right ? p.x + 9 : p.x - 9, footY, right ? "start" : "end");
        }
      }
    }
    out += panel.finish();
    void d;
  });
  if (titleRowH && titleModeChart === "text" && titleTxtChart) {
    out += label(titleTxtChart, W / 2, 16, pal, { size: clamp(13 * scale + 2, 8, 24) });
  } else if (titleRowH && titleModeChart === "blank") {
    out += lineEl(clamp(W / 2 - 90, 2, W), 14, clamp(W / 2 + 90, 2, W - 2), 14, pal, { width: 1.5 });
  }
  if (tableRowsData.length) {
    const headW = Math.max(...tableRowsData.map((r) => estW(r.head, 10))) + 12;
    const cellW = Math.max(24, (W - headW - 8) / Math.max(1, data.length));
    const topY = H - tableH + 14;
    tableRowsData.forEach((r, ri) => {
      const y = topY + ri * rowH;
      out += label(r.head, 4, y, pal, { anchor: "start", size: 10 });
      r.cells.forEach((cellTxt, ci) => {
        const x = clamp(headW + ci * cellW + 4, 4, Math.max(4, W - 4));
        out += label(cellTxt, x, y, pal, { anchor: "start", size: 10 });
      });
    });
  }
  return out;
};

export const CHEMISTRY_GRAPHS_FIGURES: StemFigureRendererDef[] = [
  { type: "chemistry_titration_curve", subject: "chemistry", label: "Titration Curve", defaults: titrationDefaults, render: titrationRender },
  { type: "chemistry_heating_cooling_curve", subject: "chemistry", label: "Heating / Cooling Curve", defaults: heatingDefaults, render: heatingRender },
  { type: "chemistry_phase_diagram", subject: "chemistry", label: "Phase Diagram", defaults: phaseDefaults, render: phaseRender },
  { type: "chemistry_potential_energy_diagram", subject: "chemistry", label: "Potential Energy Diagram", defaults: potentialDefaults, render: potentialRender },
  { type: "chemistry_bond_energy_curve", subject: "chemistry", label: "Bond Energy Curve", defaults: bondDefaults, render: bondRender },
  { type: "chemistry_equilibrium_graph", subject: "chemistry", label: "Equilibrium Graph", defaults: equilibriumDefaults, render: equilibriumRender },
  { type: "chemistry_half_life_graph", subject: "chemistry", label: "Half-Life Graph", defaults: halfLifeDefaults, render: halfLifeRender },
  { type: "chemistry_rate_law_graphs", subject: "chemistry", label: "Rate Law Graphs", defaults: rateLawDefaults, render: rateLawRender },
];
