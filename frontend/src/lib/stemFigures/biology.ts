// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, finite, hatchSegsCircle, hatchSegsPoly, hatchSegsRect, isShadableFill, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Words = { text: string; mode: string };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const TITLE_MODES = ["text", "blank", "none"] as const;
const CAPS = ["triangle", "line", "circle", "none"] as const;
const LABEL_SIZES = ["small", "medium", "large"] as const;
const labelScaleOf = (v: unknown): number => (oneOf(v, LABEL_SIZES, "medium") === "small" ? 0.8 : oneOf(v, LABEL_SIZES, "medium") === "large" ? 1.4 : 1);

const asObj = (v: unknown): S => (v && typeof v === "object" && !Array.isArray(v) ? (v as S) : {});
const strVal = (v: unknown, fb: string, max = 400): string => (typeof v === "string" ? v.slice(0, max) : fb);
const boolVal = (v: unknown, fb: boolean): boolean => (typeof v === "boolean" ? v : fb);
const numVal = (v: unknown, fb: number, min: number, max: number): number => num(v, fb, min, max);

function wordsFrom(s: S, d: Record<string, unknown>, key: string, max = 120): Words {
  const fbMode = typeof d[`${key}Mode`] === "string" ? (d[`${key}Mode`] as (typeof TITLE_MODES)[number]) : "text";
  return {
    text: strVal(s[key], typeof d[key] === "string" ? (d[key] as string) : "", max),
    mode: oneOf(s[`${key}Mode`], TITLE_MODES, fbMode),
  };
}
const showsW = (w: Words | undefined): w is Words => !!w && (w.mode === "blank" || (w.mode === "text" && !!w.text.trim()));

// Number formatting without exponents or float noise (hostile 1e308 must not leak).
function fmtN(vIn: number): string {
  const v = Number.isFinite(vIn) ? vIn : 0;
  let s = String(Number(v.toPrecision(10)));
  if (/[eE]/.test(s)) {
    const a = Math.abs(v);
    const dec = a > 0 && a < 1 ? Math.min(20, 10 + Math.ceil(-Math.log10(a))) : 0;
    s = v.toFixed(dec).replace(/\.?0+$/, "");
    if (s === "-0" || s === "") s = "0";
  }
  return s.replace("-", "−");
}
const f2 = (n: number): string => String(Number(clamp(finite(n, 0), -10000, 10000).toFixed(2)));
const paintChunk = (kind: "fill" | "stroke", paint: string): string =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
// White knockout as FILL only: white in print, transparent in theme (physics.ts precedent).
// Never used as a stroke paint — halos are filled shapes behind the ink stroke.
const knockoutFill = (pal: StemFigurePalette): string => (pal.mode === "print" ? "#ffffff" : "none");
const haloPoly = (pts: Pt[], halo: number): Pt[] => {
  if (!pts.length) return pts;
  const cx = pts.reduce((sum, p) => sum + p.x, 0) / pts.length;
  const cy = pts.reduce((sum, p) => sum + p.y, 0) / pts.length;
  return pts.map((p) => {
    const dx = p.x - cx, dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * halo, y: p.y + (dy / len) * halo };
  });
};
const ribbonPoly = (a: Pt, b: Pt, half: number): Pt[] => {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (-(b.y - a.y) / len) * half, ny = ((b.x - a.x) / len) * half;
  return [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny }];
};
const opChunk = (o?: number): string => (o == null ? "" : ` opacity="${f2(clamp(finite(o, 1), 0, 1))}"`);
const strokeAttrs = (paint: string, width = 2, dash?: string, opacity?: number): string =>
  `${paintChunk("stroke", paint)} stroke-width="${f2(width)}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opChunk(opacity)}`;
type PaintOpts = { width?: number; dash?: string; opacity?: number; fillOpacity?: number; pal?: StemFigurePalette };
const seg = (x1: number, y1: number, x2: number, y2: number, paint: string, o: PaintOpts = {}): string =>
  `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" ${strokeAttrs(paint, o.width ?? 2, o.dash, o.opacity)} />`;
const rectEl = (x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, o: PaintOpts & { rx?: number } = {}): string => {
  const shaded = o.pal ? isShadableFill(o.pal, fill) : false;
  const base = `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(Math.max(0, w))}" height="${f2(Math.max(0, h))}"${o.rx ? ` rx="${f2(o.rx)}"` : ""} ${fill && !shaded ? paintChunk("fill", fill) : `fill="none"`}${o.fillOpacity != null ? ` fill-opacity="${f2(clamp(finite(o.fillOpacity, 1), 0, 1))}"` : ""}${stroke ? ` ${strokeAttrs(stroke, o.width ?? 1.8, o.dash, o.opacity)}` : ` stroke="none"`} />`;
  return shaded && o.pal ? base + hatchSegsRect(x, y, w, h).map(([x1, y1, x2, y2]) => seg(x1, y1, x2, y2, o.pal!.ink, { width: 1.1, opacity: 0.85 })).join("") : base;
};
const circEl = (cx: number, cy: number, r: number, fill: string | null, stroke: string | null, o: PaintOpts = {}): string => {
  const shaded = o.pal ? isShadableFill(o.pal, fill) : false;
  const base = `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(Math.max(0, r))}" ${fill && !shaded ? paintChunk("fill", fill) : `fill="none"`}${o.fillOpacity != null ? ` fill-opacity="${f2(clamp(finite(o.fillOpacity, 1), 0, 1))}"` : ""}${stroke ? ` ${strokeAttrs(stroke, o.width ?? 1.8, o.dash, o.opacity)}` : ` stroke="none"`} />`;
  return shaded && o.pal ? base + hatchSegsCircle(cx, cy, r).map(([x1, y1, x2, y2]) => seg(x1, y1, x2, y2, o.pal!.ink, { width: 1.1, opacity: 0.85 })).join("") : base;
};
const polyEl = (pts: Pt[], fill: string | null, stroke: string | null, o: PaintOpts = {}): string => {
  const shaded = o.pal ? isShadableFill(o.pal, fill) : false;
  const base = `<polygon points="${pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join(" ")}" ${fill && !shaded ? paintChunk("fill", fill) : `fill="none"`}${o.fillOpacity != null ? ` fill-opacity="${f2(clamp(finite(o.fillOpacity, 1), 0, 1))}"` : ""}${stroke ? ` ${strokeAttrs(stroke, o.width ?? 1.8, o.dash, o.opacity)}` : ` stroke="none"`} />`;
  return shaded && o.pal ? base + hatchSegsPoly(pts).map(([x1, y1, x2, y2]) => seg(x1, y1, x2, y2, o.pal!.ink, { width: 1.1, opacity: 0.85 })).join("") : base;
};
const polylineEl = (pts: Pt[], paint: string, o: PaintOpts = {}): string =>
  pts.length < 2 ? "" : `<polyline points="${pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join(" ")}" fill="none" ${strokeAttrs(paint, o.width ?? 2.5, o.dash, o.opacity)} />`;
const pathEl = (d: string, fill: string | null, stroke: string | null, o: PaintOpts = {}): string =>
  `<path d="${attr(d)}" ${fill ? paintChunk("fill", fill) : `fill="none"`}${o.fillOpacity != null ? ` fill-opacity="${f2(clamp(finite(o.fillOpacity, 1), 0, 1))}"` : ""}${stroke ? ` ${strokeAttrs(stroke, o.width ?? 2, o.dash, o.opacity)}` : ` stroke="none"`} />`;
type TxtOpts = { anchor?: string; paint?: string; bold?: boolean; serif?: boolean; italic?: boolean; rotate?: boolean; opacity?: number };
const txt = (x: number, y: number, t: unknown, size: number, pal: StemFigurePalette, o: TxtOpts = {}): string => {
  const s = String(t ?? "").slice(0, 400);
  if (s === "") return "";
  return `<text x="${f2(x)}" y="${f2(y)}"${o.anchor ? ` text-anchor="${attr(o.anchor)}"` : ""} font-size="${f2(clamp(finite(size, 14), 1, 200))}" font-family="${o.serif ? "Georgia, 'Times New Roman', Times, serif" : "Arial, sans-serif"}"${o.bold ? ` font-weight="700"` : ""}${o.italic ? ` font-style="italic"` : ""}${o.rotate ? ` transform="rotate(-90 ${f2(x)} ${f2(y)})"` : ""} ${paintChunk("fill", o.paint ?? pal.ink)}${opChunk(o.opacity)}>${esc(s)}</text>`;
};
// Text with subscript/superscript tspans (keyText semantics: _x, _{..}, ^x, ^{..}).
const SUBS_MAP: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "−": "₋", "(": "₍", ")": "₎", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ" };
const SUPS_MAP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "(": "⁽", ")": "⁾", A: "ᴬ", B: "ᴮ", D: "ᴰ", E: "ᴱ", G: "ᴳ", H: "ᴴ", I: "ᴵ", J: "ᴶ", K: "ᴷ", L: "ᴸ", M: "ᴹ", N: "ᴺ", O: "ᴼ", P: "ᴾ", R: "ᴿ", T: "ᵀ", U: "ᵁ", V: "ⱽ", W: "ᵂ", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ" };
function scriptRuns(text: string): Array<{ t: string; kind: "" | "sub" | "sup" }> {
  const out: Array<{ t: string; kind: "" | "sub" | "sup" }> = [];
  const chars = [...text];
  const push = (t: string, kind: "" | "sub" | "sup") => {
    if (!t) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.t += t;
    else out.push({ t, kind });
  };
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if ((c !== "_" && c !== "^") || i === chars.length - 1) { push(c, ""); continue; }
    let inner: string;
    if (chars[i + 1] === "{") {
      const close = chars.indexOf("}", i + 2);
      const end = close < 0 ? chars.length : close;
      inner = chars.slice(i + 2, end).join("");
      i = end;
    } else inner = chars[++i];
    push(c === "_" ? inner : inner.replace(/-/g, "−"), c === "_" ? "sub" : "sup");
  }
  return out;
}
const scriptText = (text: string): string =>
  scriptRuns(text).map((r) => (r.kind === "" ? r.t : [...r.t].map((c) => (r.kind === "sub" ? SUBS_MAP[c] : SUPS_MAP[c]) ?? c).join(""))).join("");
function scriptTxt(x: number, y: number, t: unknown, size: number, pal: StemFigurePalette, o: TxtOpts = {}): string {
  const s = String(t ?? "").slice(0, 400);
  if (s === "") return "";
  const runs = scriptRuns(s);
  const inner = runs.map((r) => r.kind === "" ? esc(r.t) : `<tspan dy="${r.kind === "sub" ? f2(size * 0.22) : f2(-size * 0.38)}" font-size="${f2(size * 0.7)}">${esc(r.t)}</tspan><tspan dy="${r.kind === "sub" ? f2(-size * 0.22) : f2(size * 0.38)}">${""}</tspan>`).join("");
  return `<text x="${f2(x)}" y="${f2(y)}"${o.anchor ? ` text-anchor="${attr(o.anchor)}"` : ""} font-size="${f2(clamp(finite(size, 14), 1, 200))}" font-family="Arial, sans-serif"${o.bold ? ` font-weight="700"` : ""} ${paintChunk("fill", o.paint ?? pal.ink)}${opChunk(o.opacity)}>${inner}</text>`;
}
const estW = (t: string, size: number): number => t.length * size * 0.56;
function dnaTextW(t: string, size: number): number {
  let em = 0;
  for (const ch of t) {
    if ("iljI.,:;|'′".includes(ch)) em += 0.24;
    else if ("frt()-/ ".includes(ch)) em += 0.31;
    else if ("mwMW–".includes(ch)) em += 0.84;
    else if (/[A-Z]/.test(ch)) em += 0.68;
    else if (/[0-9]/.test(ch)) em += 0.56;
    else em += 0.54;
  }
  return em * size;
}
function wrapWords(t: string, size: number, maxW: number, widthOf: (s: string, n: number) => number): string[] {
  const lines: string[] = [];
  for (const word of t.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && widthOf(`${last} ${word}`, size) <= maxW) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.length ? lines : [""];
}
const mulberry = (seed: number): (() => number) => {
  let a = Math.floor(finite(seed, 1)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const boxWH = (WIn: number, HIn: number): { W: number; H: number } => ({
  W: clamp(Math.round(finite(WIn, 480)), 20, 4000),
  H: clamp(Math.round(finite(HIn, 280)), 20, 4000),
});

// ---- axis ranges (plain decimals, as typed) ----
type AxisBox = { x0: number; x1: number; y0: number; y1: number; xStep: number; yStep: number };
function parseAxisBox(s: S, d: Record<string, unknown>, yPre = "y"): AxisBox {
  const rd = (key: string): number => {
    const raw = typeof s[key] === "string" ? (s[key] as string) : typeof d[key] === "string" ? (d[key] as string) : "";
    const v = Number(raw.replace(/−/g, "-").trim());
    const dv = Number(d[key]);
    return Number.isFinite(v) ? v : Number.isFinite(dv) ? dv : 0;
  };
  const mk = (fromK: string, toK: string, stepK: string, fb: [number, number, number]): [number, number, number] => {
    const from = rd(fromK), to = rd(toK), step = rd(stepK);
    if (!Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step) || !(to > from) || !(step > 0)) return fb;
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return [from, from + blocks * step, step];
  };
  const [x0, x1, xStep] = mk("xFrom", "xTo", "xStep", [0, 15, 1]);
  const [y0, y1, yStep] = mk(`${yPre}From`, `${yPre}To`, `${yPre}Step`, [0, 15, 1]);
  return { x0, x1, y0, y1, xStep, yStep };
}
function niceAxis(loIn: number, hiIn: number, target = 10): { from: string; to: string; step: string } {
  const lo = Number.isFinite(loIn) ? loIn : 0;
  const hi = Number.isFinite(hiIn) && hiIn > lo ? hiIn : lo + 10;
  const span = hi - lo;
  let best: { score: number; from: number; step: number; blocks: number } | null = null;
  const e0 = Math.floor(Math.log10(span / target));
  for (let e = e0 - 1; e <= e0 + 1; e++) for (const mm of [1, 2, 2.5, 5]) {
    const step = Number((mm * 10 ** e).toPrecision(12));
    if (!(step > 0)) continue;
    const from = Math.floor(lo / step + 1e-9) * step;
    const blocks = Math.max(1, Math.ceil((hi - from) / step - 1e-9));
    if (blocks < 4 || blocks > 40) continue;
    const score = Math.abs(blocks - target) + (mm === 2.5 ? 1.5 : 0);
    if (!best || score < best.score) best = { score, from, step, blocks };
  }
  const b = best && Number.isFinite(best.from) && best.step > 0 ? best : { from: lo, step: span / target, blocks: target };
  const nt = (v: number) => String(Number(v.toPrecision(12)));
  return { from: nt(b.from), to: nt(b.from + b.blocks * b.step), step: nt(b.step) };
}
const fittedStr = (x0: number, x1: number, y0: number, y1: number, xb = 12, yb = 10) => {
  const x = niceAxis(x0, x1, xb), y = niceAxis(y0, y1, yb);
  return { xFrom: x.from, xTo: x.to, xStep: x.step, yFrom: y.from, yTo: y.to, yStep: y.step };
};

// ---- a lean graph panel (economics.ts pattern) ----
interface PanelOpts {
  box: AxisBox; numeric: boolean; showGrid: boolean; minor?: number;
  xEvery: number; yEvery: number; title?: Words; xTitle?: Words; yTitle?: Words;
  labelScale?: number; sub?: { x: number; y: number; w: number; h: number };
  rightRoom?: number; leftRoom?: number; extraBottom?: number;
  caps?: { xStart: string; xEnd: string; yStart: string; yEnd: string };
}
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
    const seg2 = clipSeg(pts[i - 1], pts[i]);
    if (!seg2) { if (cur.length > 1) runs.push(cur); cur = []; continue; }
    const [p, q] = seg2;
    if (!cur.length) cur = [p, q];
    else if (Math.hypot(cur[cur.length - 1].x - p.x, cur[cur.length - 1].y - p.y) < 1e-9) cur.push(q);
    else { if (cur.length > 1) runs.push(cur); cur = [p, q]; }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}
const DOWN = (pts: Pt[]): Pt[] => pts.filter((p, k, all) => k === 0 || k === all.length - 1 || Math.hypot(p.x - all[k - 1].x, p.y - all[k - 1].y) > 0.5);
class GPanel {
  pal: StemFigurePalette; opts: PanelOpts;
  ox: number; oy: number; cw: number; ch: number;
  L = 40; T = 32; R = 40; B = 34; plotW = 100; plotH = 80; size: number;
  under: string[] = []; guides: string[] = []; curves: string[] = []; points: string[] = []; labels: string[] = [];
  constructor(W: number, H: number, pal: StemFigurePalette, opts: PanelOpts) {
    this.pal = pal; this.opts = opts;
    this.ox = opts.sub?.x ?? 0; this.oy = opts.sub?.y ?? 0;
    this.cw = opts.sub?.w ?? W; this.ch = opts.sub?.h ?? H;
    const sc = Math.min(1, Math.max(0.45, this.cw / Math.max(W, 1)));
    this.L = clamp((opts.numeric ? 60 : 40) * sc + (opts.leftRoom ?? 0), 24, 220);
    if (!opts.sub && !opts.leftRoom) this.L = opts.numeric ? 62 : 44;
    this.T = opts.sub ? 28 : 34;
    this.R = clamp((opts.rightRoom ?? 0) || (opts.sub ? 26 : 44), 18, 220);
    this.B = (opts.numeric ? (showsW(opts.xTitle) ? 54 : 36) : showsW(opts.xTitle) ? 42 : 28) + (opts.extraBottom ?? 0);
    this.B = Math.min(this.B, Math.max(24, this.ch * 0.45));
    this.L = Math.min(this.L, this.cw * 0.5);
    this.plotW = Math.max(30, this.cw - this.L - this.R);
    this.plotH = Math.max(28, this.ch - this.T - this.B);
    this.size = clamp(13 * (opts.labelScale ?? 1), 8, 22);
  }
  pix(p: Pt): Pt {
    const b = this.opts.box;
    return {
      x: this.ox + this.L + ((finite(p.x, b.x0) - b.x0) / (b.x1 - b.x0 || 1)) * this.plotW,
      y: this.oy + this.T + this.plotH - ((finite(p.y, b.y0) - b.y0) / (b.y1 - b.y0 || 1)) * this.plotH,
    };
  }
  get axisX(): number { const b = this.opts.box; return this.pix({ x: b.x0 <= 0 && b.x1 >= 0 ? 0 : b.x0, y: b.y0 }).x; }
  get axisY(): number { const b = this.opts.box; return this.pix({ x: b.x0, y: b.y0 <= 0 && b.y1 >= 0 ? 0 : b.y0 }).y; }
  get gridBottom(): number { return this.oy + this.T + this.plotH; }
  get gridTop(): number { return this.oy + this.T; }
  get xEnd(): number { return this.ox + this.L + this.plotW; }
  words(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string): string {
    if (!showsW(w)) return "";
    const cx = clamp(finite(x, 0), this.ox + 2, this.ox + this.cw - 2);
    const cy = clamp(finite(y, 0), this.oy + 4, this.oy + this.ch - 2);
    if (w.mode === "blank") {
      const bw = 46;
      const x1 = anchor === "start" ? cx : anchor === "end" ? cx - bw : cx - bw / 2;
      return seg(clamp(x1, this.ox + 2, this.ox + this.cw - 2), cy, clamp(x1 + bw, this.ox + 2, this.ox + this.cw - 2), cy, this.pal.ink, { width: 1.5 });
    }
    return txt(cx, cy, w.text, size ?? this.size, this.pal, { anchor, paint, bold: true });
  }
  addWords(w: Words | undefined, x: number, y: number, anchor = "middle", size?: number, paint?: string) {
    this.labels.push(this.words(w, x, y, anchor, size, paint));
  }
  addText(t: string, x: number, y: number, anchor = "middle", size?: number, paint?: string, bold = true) {
    if (!t) return;
    this.labels.push(txt(clamp(finite(x, 0), this.ox + 2, this.ox + this.cw - 2), clamp(finite(y, 0), this.oy + 4, this.oy + this.ch - 2), t, size ?? this.size, this.pal, { anchor, paint, bold }));
  }
  polyline(ptsIn: Pt[], paint: string, o: { dash?: string; width?: number; opacity?: number; drawBox?: AxisBox } = {}): Pt[][] {
    const runs = clipRuns(ptsIn.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), o.drawBox ?? this.opts.box);
    for (const run of runs) {
      const px = DOWN(run).map((p) => this.pix(p));
      if (px.length > 1) this.curves.push(polylineEl(px, paint, o));
    }
    return runs.map((r) => DOWN(r));
  }
  guide(from: Pt, o: { x?: boolean; y?: boolean } = {}) {
    const p = this.pix(from);
    const cx = clamp(p.x, this.ox + this.L, this.xEnd), cy = clamp(p.y, this.gridTop, this.gridBottom);
    if (o.y !== false) this.guides.push(seg(this.axisX, cy, cx, cy, this.pal.ink, { width: 1.3, dash: "6 4", opacity: 0.65 }));
    if (o.x !== false) this.guides.push(seg(cx, cy, cx, this.gridBottom, this.pal.ink, { width: 1.3, dash: "6 4", opacity: 0.65 }));
  }
  dotAt(p: Pt, paint: string, r = 4, fillWhite = true) {
    const q = this.pix(p);
    this.points.push(circEl(q.x, q.y, r, fillWhite ? knockoutFill(this.pal) : paint, paint, { width: 2 }));
  }
  dotPx(q: Pt, paint: string, r = 4, fillWhite = true) {
    this.points.push(circEl(q.x, q.y, r, fillWhite ? knockoutFill(this.pal) : paint, paint, { width: 2 }));
  }
  capAt(x: number, y: number, dir: 1 | -1 | "up" | "down", kind: string) {
    const ink = this.pal.ink;
    if (kind === "triangle") {
      if (dir === 1) this.guides.push(polyEl([{ x, y }, { x: x - 11, y: y - 4.5 }, { x: x - 11, y: y + 4.5 }], ink, null));
      else if (dir === -1) this.guides.push(polyEl([{ x, y }, { x: x + 11, y: y - 4.5 }, { x: x + 11, y: y + 4.5 }], ink, null));
      else if (dir === "up") this.guides.push(polyEl([{ x, y }, { x: x - 4.5, y: y + 11 }, { x: x + 4.5, y: y + 11 }], ink, null));
      else this.guides.push(polyEl([{ x, y }, { x: x - 4.5, y: y - 11 }, { x: x + 4.5, y: y - 11 }], ink, null));
    } else if (kind === "line") {
      if (dir === 1) this.guides.push(polylineEl([{ x: x - 9, y: y - 5 }, { x, y }, { x: x - 9, y: y + 5 }], ink, { width: 2 }));
      else if (dir === -1) this.guides.push(polylineEl([{ x: x + 9, y: y - 5 }, { x, y }, { x: x + 9, y: y + 5 }], ink, { width: 2 }));
      else if (dir === "up") this.guides.push(polylineEl([{ x: x - 5, y: y + 9 }, { x, y }, { x: x + 5, y: y + 9 }], ink, { width: 2 }));
      else this.guides.push(polylineEl([{ x: x - 5, y: y - 9 }, { x, y }, { x: x + 5, y: y - 9 }], ink, { width: 2 }));
    } else if (kind === "circle") {
      this.guides.push(circEl(x, y, 4.5, ink, null));
    }
  }
  finish(): string {
    const b = this.opts.box, pal = this.pal;
    let grid = "";
    if (this.opts.showGrid) {
      const gl = (x1: number, y1: number, x2: number, y2: number, op: number) =>
        seg(x1, y1, x2, y2, pal.muted, { width: 1, opacity: op });
      if (b.xStep > 0) for (let x = Math.ceil(b.x0 / b.xStep - 1e-9) * b.xStep; x <= b.x1 + 1e-9; x += b.xStep) { const q = this.pix({ x, y: b.y0 }); grid += gl(q.x, this.gridTop, q.x, this.gridBottom, 0.28); }
      if (b.yStep > 0) for (let y = Math.ceil(b.y0 / b.yStep - 1e-9) * b.yStep; y <= b.y1 + 1e-9; y += b.yStep) { const q = this.pix({ x: b.x0, y }); grid += gl(this.ox + this.L, q.y, this.xEnd, q.y, 0.28); }
      const minor = clamp(Math.round(this.opts.minor ?? 0), 0, 5);
      if (minor > 1) {
        for (let x = b.x0; x <= b.x1 + 1e-9; x += b.xStep) for (let k = 1; k < minor; k++) { const q = this.pix({ x: x + (b.xStep * k) / minor, y: b.y0 }); grid += gl(q.x, this.gridTop, q.x, this.gridBottom, 0.13); }
        for (let y = b.y0; y <= b.y1 + 1e-9; y += b.yStep) for (let k = 1; k < minor; k++) { const q = this.pix({ x: b.x0, y: y + (b.yStep * k) / minor }); grid += gl(this.ox + this.L, q.y, this.xEnd, q.y, 0.13); }
      }
    }
    const ink = pal.ink;
    const caps = this.opts.caps ?? { xStart: "none", xEnd: "none", yStart: "none", yEnd: "none" };
    const axisStr =
      seg(this.ox + this.L, this.axisY, this.xEnd, this.axisY, ink, { width: 2 }) +
      seg(this.axisX, this.gridBottom, this.axisX, this.gridTop, ink, { width: 2 });
    const capStrs: string[] = [];
    const save = this.guides.length;
    this.capAt(this.xEnd, this.axisY, 1, caps.xEnd);
    this.capAt(this.ox + this.L, this.axisY, -1, caps.xStart);
    this.capAt(this.axisX, this.gridTop, "up", caps.yEnd);
    this.capAt(this.axisX, this.gridBottom, "down", caps.yStart);
    capStrs.push(...this.guides.splice(save));
    let extras = "";
    if (this.opts.numeric) {
      const xe = Math.max(1, Math.round(this.opts.xEvery) || 1), ye = Math.max(1, Math.round(this.opts.yEvery) || 1);
      const xInside = Math.abs(this.axisY - this.gridBottom) > 0.5;
      const tickY = xInside ? this.gridBottom + 15 : this.axisY + 16;
      if (!this.opts.showGrid) {
        for (let k = 0; ; k++) {
          const x = b.x0 + k * b.xStep;
          if (x > b.x1 + 1e-9 || k > 60) break;
          const q = this.pix({ x, y: b.y0 });
          extras += seg(q.x, this.axisY - 5, q.x, this.axisY + 5, ink, { width: 1.5 });
        }
        for (let k = 0; ; k++) {
          const y = b.y0 + k * b.yStep;
          if (y > b.y1 + 1e-9 || k > 60) break;
          const q = this.pix({ x: b.x0, y });
          extras += seg(this.axisX - 5, q.y, this.axisX + 5, q.y, ink, { width: 1.5 });
        }
      }
      for (let k = 0; ; k++) {
        const x = b.x0 + k * b.xStep * xe;
        if (x > b.x1 + 1e-9 || k > 60) break;
        const q = this.pix({ x, y: b.y0 });
        extras += txt(clamp(q.x, this.ox + 8, this.ox + this.cw - 8), clamp(tickY, this.oy + 6, this.oy + this.ch - 4), fmtN(x), 11, pal, { anchor: "middle", paint: ink });
      }
      for (let k = 0; ; k++) {
        const y = b.y0 + k * b.yStep * ye;
        if (y > b.y1 + 1e-9 || k > 60) break;
        const q = this.pix({ x: b.x0, y });
        extras += txt(clamp(this.axisX - 6, this.ox + 2, this.ox + this.cw - 2), clamp(q.y + 4, this.oy + 6, this.oy + this.ch - 2), fmtN(y), 11, pal, { anchor: "end", paint: ink });
      }
    }
    let wordsStr = "";
    if (showsW(this.opts.yTitle)) {
      const wdt = this.opts.yTitle!.mode === "blank" ? 46 : estW(this.opts.yTitle!.text, this.size);
      const cx = clamp(this.axisX, this.ox + wdt / 2 + 3, this.ox + this.cw - wdt / 2 - 3);
      wordsStr += this.words(this.opts.yTitle, cx, this.oy + this.T - 10);
    }
    if (showsW(this.opts.xTitle)) {
      const by = Math.abs(this.axisY - this.gridBottom) > 0.5 ? this.gridBottom + (this.opts.numeric ? 34 : 24) : this.axisY + (this.opts.numeric ? 36 : 24);
      wordsStr += this.words(this.opts.xTitle, this.xEnd, Math.min(by, this.oy + this.ch - 6), "end");
    }
    if (showsW(this.opts.title)) wordsStr += this.words(this.opts.title, this.ox + this.cw / 2, this.oy + 18, "middle", this.size + 2);
    return this.under.join("") + grid + axisStr + capStrs.join("") + this.guides.join("") + this.curves.join("") + this.points.join("") + extras + this.labels.join("") + wordsStr;
  }
}
const capsOf = (s: S, d: Record<string, unknown>) => ({
  xStart: oneOf(s.xStartCap, CAPS, oneOf(d.xStartCap, CAPS, "none")),
  xEnd: oneOf(s.xEndCap, CAPS, oneOf(d.xEndCap, CAPS, "none")),
  yStart: oneOf(s.yStartCap, CAPS, oneOf(d.yStartCap, CAPS, "none")),
  yEnd: oneOf(s.yEndCap, CAPS, oneOf(d.yEndCap, CAPS, "none")),
});
const COLOR_IDX: Record<string, number> = { blue: 0, red: 1, green: 2, orange: 3, purple: 4 };
const colorPaint = (pal: StemFigurePalette, name: unknown, fb: string): string => {
  const key = oneOf(name, ["black", "blue", "red", "green", "orange", "purple"] as const, fb === "red" ? "red" : "blue");
  if (key === "black") return pal.ink;
  return seriesPaint(pal, COLOR_IDX[key] ?? 0);
};
// Letterbox an intrinsic drawing into the box, with optional frame title/answer lines.
function framed(WIn: number, HIn: number, pal: StemFigurePalette, iw: number, ih: number, inner: string, title: string, answers: string[]): string {
  const { W, H } = boxWH(WIn, HIn);
  const iwSafe = Number.isFinite(iw) && iw > 0 ? iw : W;
  const ihSafe = Number.isFinite(ih) && ih > 0 ? ih : H;
  const titleH = title ? 30 : 0;
  const ans = answers.slice(0, 8);
  const ansH = ans.length ? ans.length * 20 + 6 : 0;
  const availH = Math.max(20, H - titleH - ansH);
  const sAvail = Math.min(W / iwSafe, availH / ihSafe);
  const sc = Number.isFinite(sAvail) && sAvail > 0 ? sAvail : 1;
  const dx = (W - iwSafe * sc) / 2;
  const dy = titleH + (availH - ihSafe * sc) / 2;
  let out = "";
  if (title) out += txt(W / 2, 22, title, 20, pal, { anchor: "middle", bold: true });
  out += `<g transform="translate(${f2(dx)} ${f2(dy)}) scale(${f2(sc)})">${inner}</g>`;
  ans.forEach((a, i) => { out += txt(W / 2, H - ansH + 16 + i * 20, a, 14, pal, { anchor: "middle" }); });
  return out;
}
const frameTitleOf = (s: S): string => (oneOf(s.titleMode, ["none", "text"] as const, "none") === "text" ? strVal(s.title, "", 120).trim() : "");
// ================= Population Growth =================
const POP_GRAPHS: Record<string, { views: string[]; against: string }> = {
  size: { views: ["size"], against: "time" }, rate: { views: ["rate"], against: "time" },
  percapita: { views: ["percapita"], against: "time" }, "size-rate": { views: ["size", "rate"], against: "time" },
  "size-percapita": { views: ["size", "percapita"], against: "time" }, "rate-percapita": { views: ["rate", "percapita"], against: "time" },
  "rate-n": { views: ["rate"], against: "size" }, "percapita-n": { views: ["percapita"], against: "size" },
  "rate-percapita-n": { views: ["rate", "percapita"], against: "size" },
};
const popDefaults: Record<string, unknown> = {
  model: "logistic", n0: 20, r: 0.5, k: 1000, lag: 2.5, span: 20, unit: "years", organism: "", graphs: "size",
  curve: true, color: "blue", expColor: "red", logLabel: "Logistic growth", logLabelMode: "text", expLabel: "Exponential growth", expLabelMode: "text",
  census: false, censusEvery: 1, noise: 0, seed: 1, table: false,
  kLine: true, kLabel: "Carrying capacity (K)", kLabelMode: "text", inflection: false,
  inflLabel: "Inflection point (N = K/2)", inflLabelMode: "text", peakLabel: "Fastest growth (N = K/2)", peakLabelMode: "text",
  phases: false, lagLabel: "Lag phase", lagLabelMode: "text", expPhaseLabel: "Exponential phase", expPhaseLabelMode: "text", statLabel: "Stationary phase", statLabelMode: "text",
  title: "", titleMode: "none", timeTitle: "Time (years)", timeTitleMode: "text", nTitle: "Population size (N)", nTitleMode: "text",
  rateTitle: "Growth rate (individuals/year)", rateTitleMode: "text", pcTitle: "Per capita growth rate (per year)", pcTitleMode: "text",
  xFrom: "0", xTo: "20", xStep: "1", xEvery: 2, xLabel: "t", xLabelMode: "none", xStartCap: "none", xEndCap: "none",
  yFrom: "0", yTo: "1100", yStep: "100", yEvery: 1, yLabel: "N", yLabelMode: "none", yStartCap: "none", yEndCap: "none",
  y2From: "0", y2To: "140", y2Step: "20", y2Every: 1, minor: 0, labelSize: "medium",
};
type Growth = { n0: number; r: number; k: number; lag: number };
type Sol = { n: (t: number) => number; rate: (t: number) => number; pc: (t: number) => number };
function tabulatedSol(ns: number[], pcs: number[], dt: number): Sol {
  const at = (vals: number[], t: number) => {
    if (!vals.length) return 0;
    const i = clamp(Math.floor(t / dt), 0, vals.length - 2);
    const f = clamp(t / dt - i, 0, 1);
    return vals[i] + ((vals[i + 1] ?? vals[i]) - vals[i]) * f;
  };
  return { n: (t) => at(ns, t), pc: (t) => at(pcs, t), rate: (t) => at(ns, t) * at(pcs, t) };
}
function solveGrowth(curve: string, g: Growth, tEndIn: number): Sol {
  const tEnd = Math.max(finite(tEndIn, 1), 1e-6);
  if (curve === "exponential") {
    const n = (t: number) => g.n0 * Math.exp(g.r * t);
    return { n, rate: (t) => g.r * n(t), pc: () => g.r };
  }
  if (curve === "logistic") {
    const n = (t: number) => g.k / (1 + ((g.k - g.n0) / g.n0) * Math.exp(-g.r * t));
    return { n, rate: (t) => g.r * n(t) * (1 - n(t) / g.k), pc: (t) => g.r * (1 - n(t) / g.k) };
  }
  if (curve === "overshoot") {
    const STEPS = 4000;
    const dt = Math.max(tEnd / (10 * STEPS), Math.min(tEnd / STEPS, g.lag > 0 ? g.lag / 40 : Infinity));
    const steps = clamp(Math.ceil(tEnd / dt) + 1, 2, 40001);
    const ns = [g.n0];
    const past = (t: number) => {
      if (t <= 0) return g.n0;
      const i = Math.min(ns.length - 2, Math.floor(t / dt));
      const f = t / dt - i;
      return ns[i] + (ns[(Math.min(i + 1, ns.length - 1))] - ns[i]) * f;
    };
    const pc = (t: number) => g.r * (1 - past(t - g.lag) / g.k);
    for (let i = 1; i < steps; i++) {
      const t = (i - 1) * dt, n = ns[i - 1];
      const a = n * pc(t);
      const guess = n + a * dt;
      ns.push(Math.max(0, n + ((a + guess * (g.lag > 0 ? pc(t + dt) : g.r * (1 - guess / g.k))) * dt) / 2));
    }
    return tabulatedSol(ns, ns.map((_, i) => pc(i * dt)), dt);
  }
  // crash
  const delta = (g.r * g.r) / (2 * Math.max(g.k - g.n0, 1e-9));
  const STEPS = 4000;
  const dt = tEnd / STEPS;
  const f = (n: number, used: number): [number, number] => [n * (g.r - delta * used), n];
  const ns = [g.n0], pcs = [g.r];
  let n = g.n0, used = 0;
  for (let i = 1; i <= STEPS; i++) {
    const [a1, b1] = f(n, used);
    const [a2, b2] = f(n + (a1 * dt) / 2, used + (b1 * dt) / 2);
    const [a3, b3] = f(n + (a2 * dt) / 2, used + (b2 * dt) / 2);
    const [a4, b4] = f(n + a3 * dt, used + b3 * dt);
    n = Math.max(0, n + ((a1 + 2 * a2 + 2 * a3 + a4) * dt) / 6);
    used += ((b1 + 2 * b2 + 2 * b3 + b4) * dt) / 6;
    ns.push(n); pcs.push(g.r - delta * used);
  }
  return tabulatedSol(ns, pcs, dt);
}
const censusOfPop = (sol: Sol, every: number, tEnd: number, noisePct: number, seed: number): Pt[] => {
  const next = mulberry(seed);
  const count = clamp(Math.floor(tEnd / Math.max(every, 1e-9) + 1e-9), 0, 200);
  const exact = Array.from({ length: count + 1 }, (_, i) => ({ t: i * every, n: sol.n(i * every) }));
  const largest = Math.max(0, ...exact.map((p) => p.n));
  const decimals = largest < 10 ? 2 : largest < 100 ? 1 : 0;
  const tenths = 10 ** decimals;
  return exact.map(({ t, n }, i) => {
    const z = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
    const counted = i === 0 ? n : Math.max(0, n * (1 + (noisePct / 100) * z));
    return { x: t, y: Math.round(counted * tenths) / tenths };
  });
};
const popRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn), d = popDefaults;
  const { W, H } = boxWH(WIn, HIn);
  const g: Growth = {
    n0: numVal(s.n0, 20, 0.0001, 1e9), r: numVal(s.r, 0.5, 0.0001, 100),
    k: numVal(s.k, 1000, 0.0001, 1e10), lag: numVal(s.lag, 2.5, 0.05, 1000),
  };
  const span = numVal(s.span, 20, 0.01, 10000);
  const model = oneOf(s.model, ["logistic", "exponential", "both", "overshoot", "crash"] as const, "logistic");
  const graphsKey = oneOf(s.graphs, Object.keys(POP_GRAPHS) as string[], "size");
  const graphDef = POP_GRAPHS[graphsKey] ?? POP_GRAPHS.size;
  const views = graphDef.views;
  const against = graphDef.against;
  const curveKinds = model === "both" ? ["logistic", "exponential"] : [model];
  const drawable = g.n0 > 0 && g.r > 0 && !(model === "crash" && g.k <= g.n0);
  const sols: Sol[] = drawable ? curveKinds.map((c) => solveGrowth(c, g, span)) : [];
  const topBox = parseAxisBox(s, d, "y");
  const lowAxes = parseAxisBox(s, d, "y2");
  const tEnd = Math.min(span, against === "time" ? topBox.x1 : Infinity);
  const hasLog = model === "logistic" || model === "both";
  const hasK = model === "logistic" || model === "both" || model === "overshoot";
  const ip = drawable && hasLog && g.n0 < g.k / 2 ? { t: Math.log((g.k - g.n0) / g.n0) / g.r, n: g.k / 2, rate: (g.r * g.k) / 4 } : null;
  let ph: { lagEnd: number | null; stationary: number } | null = null;
  if (drawable && hasLog && boolVal(s.curve, true) && boolVal(s.phases, false) && against === "time" && ip) {
    const lagEnd = ip.t - (g.k / 2 - g.n0) / ip.rate;
    const stationary = ip.t + g.k / 2 / ip.rate;
    ph = { lagEnd: lagEnd > 0.05 * stationary ? lagEnd : null, stationary };
  }
  const counted = drawable && boolVal(s.census, false) && against === "time" && sols[0]
    ? censusOfPop(sols[0], numVal(s.censusEvery, 1, 0.001, 10000), span, [0, 5, 10, 20].includes(Number(s.noise)) ? Number(s.noise) : 0, numVal(s.seed, 1, 1, 999999))
    : [];
  const titleOf = (view: string): Words => {
    const key = view === "size" ? "nTitle" : view === "rate" ? "rateTitle" : "pcTitle";
    return wordsFrom(s, d, key);
  };
  const xTitleW = against === "time" ? wordsFrom(s, d, "timeTitle") : titleOf("size");
  const ls = labelScaleOf(s.labelSize);
  const showTable = boolVal(s.table, false) && counted.length > 0;
  // table width estimate (upstream: columns sized to the longest cell)
  const TFS = 13 * ls;
  const decimals = (() => { const m = Math.max(0, ...counted.map((c) => c.y)); return m < 10 ? 2 : m < 100 ? 1 : 0; })();
  const tTexts = counted.map((c) => fmtN(c.x));
  const nTexts = counted.map((c) => c.y.toFixed(decimals));
  const timeHead = wrapWords(strVal(s.timeTitle, "Time (years)", 120).trim() || "Time", TFS, 12 * TFS * 0.6, (t, n) => estW(t, n));
  const nHead = wrapWords(strVal(s.nTitle, "Population size (N)", 120).trim() || "N", TFS, 14 * TFS * 0.6, (t, n) => estW(t, n));
  const headLines = Math.max(timeHead.length, nHead.length, 1);
  const charW = TFS * 0.6;
  const colW = (head: string[], vals: string[]) => Math.max(4, ...head.map((l) => l.length), ...vals.map((v) => v.length)) * charW + 18;
  const w1 = showTable ? colW(timeHead, tTexts) : 0;
  const w2 = showTable ? colW(nHead, nTexts) : 0;
  const rowH = TFS * 1.55;
  const headH = headLines * TFS * 1.2 + 10;
  const tableGroups = showTable ? Math.max(1, Math.ceil(counted.length / Math.max(6, Math.floor((H - headH - 30) / rowH)))) : 0;
  const tableW = showTable ? tableGroups * (w1 + w2 + 12) : 0;
  const plotW = Math.max(120, W - (showTable ? tableW + 12 : 0));
  const panelH = H / views.length;
  const curveOn = boolVal(s.curve, true);
  const paintMain = colorPaint(pal, s.color, "blue");
  const paintExp = colorPaint(pal, s.expColor, "red");
  let out = "";
  const panelsMeta: Array<{ panel: GPanel; view: string; box: AxisBox }> = [];
  views.forEach((view, vi) => {
    const box = vi === 0 ? topBox : lowAxes;
    const last = vi === views.length - 1;
    const panel = new GPanel(plotW, panelH, pal, {
      box, numeric: true, showGrid: true, minor: [0, 2, 4, 5].includes(Number(s.minor)) ? Number(s.minor) : 0,
      xEvery: [1, 2, 5, 10, 0].includes(Number(s.xEvery)) ? Number(s.xEvery) : 2,
      yEvery: vi === 0 ? ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1) : ([1, 2, 5, 10, 0].includes(Number(s.y2Every)) ? Number(s.y2Every) : 1),
      title: vi === 0 ? wordsFrom(s, d, "title") : undefined,
      xTitle: last ? xTitleW : undefined,
      yTitle: titleOf(view),
      labelScale: ls,
      sub: views.length > 1 ? { x: 0, y: vi * panelH, w: plotW, h: panelH } : undefined,
      caps: capsOf(s, d),
    });
    // curves
    const drawnRuns: Array<{ kind: string; run: Pt[] }> = [];
    if (curveOn && drawable) {
      curveKinds.forEach((kind, ci) => {
        const sol = sols[ci];
        if (!sol) return;
        let pts: Pt[] = [];
        if (against === "time") {
          pts = Array.from({ length: 241 }, (_, kk) => {
            const t = (tEnd * kk) / 240;
            return { x: t, y: view === "size" ? sol.n(t) : view === "rate" ? sol.rate(t) : sol.pc(t) };
          });
        } else if (kind === "logistic" || kind === "exponential") {
          const nEnd = kind === "logistic" ? Math.min(box.x1, Math.max(g.k, g.n0)) : box.x1;
          const n0v = Math.max(0, box.x0);
          pts = Array.from({ length: 201 }, (_, kk) => {
            const nn = n0v + ((nEnd - n0v) * kk) / 200;
            const y = view === "rate" ? (kind === "exponential" ? g.r * nn : g.r * nn * (1 - nn / g.k)) : (kind === "exponential" ? g.r : g.r * (1 - nn / g.k));
            return { x: nn, y };
          });
        } else {
          pts = Array.from({ length: 401 }, (_, kk) => {
            const t = (span * kk) / 400;
            return { x: sol.n(t), y: view === "rate" ? sol.rate(t) : sol.pc(t) };
          });
        }
        const dashed = model === "both" && kind === "exponential";
        const runs = panel.polyline(pts, dashed ? paintExp : paintMain, { dash: dashed ? "12 7" : undefined, width: 2.6 });
        const longest = runs.reduce<Pt[]>((a, b2) => (b2.length > a.length ? b2 : a), []);
        if (longest.length > 1) drawnRuns.push({ kind, run: longest.map((p) => panel.pix(p)) });
      });
    }
    // carrying capacity
    let kLine: { x1: number; y1: number; x2: number; y2: number } | null = null;
    if (drawable && hasK && boolVal(s.kLine, true)) {
      if (against === "size" && g.k > box.x0 && g.k <= box.x1) {
        const x = panel.pix({ x: g.k, y: box.y0 }).x;
        kLine = { x1: x, y1: panel.gridTop, x2: x, y2: panel.gridBottom };
      } else if (against === "time" && view === "size" && g.k > box.y0 && g.k <= box.y1) {
        const y = panel.pix({ x: box.x0, y: g.k }).y;
        kLine = { x1: panel.ox + panel.L, y1: y, x2: panel.xEnd, y2: y };
      }
    }
    if (kLine) panel.guides.push(seg(kLine.x1, kLine.y1, kLine.x2, kLine.y2, pal.ink, { width: 1.6, dash: "7 5" }));
    // inflection / peak
    let marked: { at: Pt; w: Words } | null = null;
    if (drawable && curveOn && boolVal(s.inflection, false) && hasLog && ip) {
      if (view === "size" && against === "time" && ip.t <= tEnd) marked = { at: { x: ip.t, y: ip.n }, w: wordsFrom(s, d, "inflLabel") };
      if (view === "rate" && against === "time" && ip.t <= tEnd) marked = { at: { x: ip.t, y: ip.rate }, w: wordsFrom(s, d, "peakLabel") };
      if (view === "rate" && against === "size") marked = { at: { x: g.k / 2, y: (g.r * g.k) / 4 }, w: wordsFrom(s, d, "peakLabel") };
      if (marked && (marked.at.x < box.x0 || marked.at.x > box.x1 || marked.at.y < box.y0 || marked.at.y > box.y1)) marked = null;
    }
    if (marked) {
      panel.guide(marked.at);
      panel.dotAt(marked.at, pal.ink, 5.5);
    }
    // phase edges
    if (ph && against === "time") {
      for (const t of [ph.lagEnd, ph.stationary]) {
        if (t === null || t <= box.x0 || t >= Math.min(box.x1, tEnd)) continue;
        const x = panel.pix({ x: t, y: box.y0 }).x;
        panel.guides.push(seg(x, panel.gridTop, x, panel.gridBottom, pal.ink, { width: 1.2, dash: "2 5", opacity: 0.7 }));
      }
    }
    if (view === "size") for (const c of counted) if (c.x >= box.x0 && c.x <= box.x1 && c.y >= box.y0 && c.y <= box.y1) panel.dotAt(c, pal.ink, 4);
    // labels
    const kW = wordsFrom(s, d, "kLabel");
    if (kLine && kLine.y1 === kLine.y2 && showsW(kW)) {
      const y = kLine.y1;
      const lx = panel.ox + panel.L + 8;
      panel.addWords(kW, lx, Math.max(panel.oy + panel.T + 12, y - 11), "start", panel.size);
    } else if (kLine && showsW(kW)) {
      const words = kW.mode === "text" ? kW.text.trim() : "K";
      const shown: Words = kW.mode === "text" ? { text: words.length > 14 ? "K" : words, mode: "text" } : kW;
      const lx = clamp(kLine.x1 + 12, panel.ox + panel.L + 10, panel.xEnd - 10);
      const ly = panel.gridTop + 16;
      if (shown.mode === "blank") panel.labels.push(panel.words(shown, lx, ly, "start"));
      else panel.labels.push(txt(lx, ly, shown.text, panel.size, pal, { anchor: "start", bold: true, rotate: true }));
    }
    if (marked) {
      const q = panel.pix(marked.at);
      const spots: Array<[number, number, string]> = [
        [q.x + 10, q.y + panel.size + 4, "start"], [q.x + 10, q.y - 8, "start"], [q.x - 10, q.y - 8, "end"],
      ];
      const s2 = spots.find(([sx, sy]) => sx > panel.ox + panel.L && sx < panel.xEnd && sy > panel.gridTop && sy < panel.gridBottom) ?? spots[0];
      panel.addWords(marked.w, s2[0], s2[1], s2[2]);
    }
    if (model === "both") {
      for (const dr of drawnRuns) {
        const w = dr.kind === "exponential" ? wordsFrom(s, d, "expLabel") : wordsFrom(s, d, "logLabel");
        if (!showsW(w)) continue;
        const p = dr.run[Math.floor(dr.run.length * 0.72)] ?? dr.run[dr.run.length - 1];
        if (!p) continue;
        const lx = clamp(p.x - 8, panel.ox + panel.L + 30, panel.xEnd - 30);
        const ly = clamp(p.y - 9, panel.gridTop + 12, panel.gridBottom - 4);
        panel.addWords(w, lx, ly, lx < p.x ? "end" : "middle");
      }
    }
    // phase band labels on the top panel only
    if (ph && vi === 0 && against === "time") {
      const end = Math.min(box.x1, tEnd);
      const edges = [Math.max(0, box.x0), ...[ph.lagEnd, ph.stationary].filter((t): t is number => t !== null && t > box.x0 && t < end), end];
      const names: Words[] = [];
      if (ph.lagEnd !== null && ph.lagEnd > box.x0) names.push(wordsFrom(s, d, "lagLabel"));
      names.push(wordsFrom(s, d, "expPhaseLabel"));
      if (ph.stationary < end) names.push(wordsFrom(s, d, "statLabel"));
      names.slice(0, Math.max(0, edges.length - 1)).forEach((w, i) => {
        if (!showsW(w)) return;
        const x1 = panel.pix({ x: edges[i], y: box.y0 }).x;
        const x2 = panel.pix({ x: edges[i + 1] ?? edges[i], y: box.y0 }).x;
        if (x2 - x1 < 24) return;
        panel.under.push(`<path d="M${f2(x1 + 2)},${f2(panel.gridTop - 2)}V${f2(panel.gridTop - 8)}H${f2(x2 - 2)}V${f2(panel.gridTop - 2)}" fill="none" ${strokeAttrs(pal.ink, 1.5)} />`);
        panel.addWords(w, (x1 + x2) / 2, panel.gridTop - 12, "middle", Math.max(9, panel.size - 1));
      });
    }
    panelsMeta.push({ panel, view, box });
    out += panel.finish();
  });
  if (showTable) {
    const tx0 = plotW + 12;
    const firstGrid = panelsMeta[0] ? panelsMeta[0].panel.gridTop : 30;
    const fit = Math.max(6, Math.floor((Math.max(firstGrid + 40, H - 24) - firstGrid - headH) / rowH));
    const groups = Math.max(1, Math.ceil(counted.length / fit));
    const perGroup = Math.ceil(counted.length / groups);
    let table = "";
    for (let gi = 0; gi < groups; gi++) {
      const x0 = tx0 + gi * (w1 + w2 + 12);
      const count = Math.min(perGroup, counted.length - gi * perGroup);
      const hgt = headH + count * rowH;
      table += rectEl(x0, firstGrid, w1 + w2, headH, pal.ink, null, { fillOpacity: 0.12 });
      table += rectEl(x0, firstGrid, w1 + w2, hgt, null, pal.ink, { width: 1.4 });
      table += seg(x0 + w1, firstGrid, x0 + w1, firstGrid + hgt, pal.ink, { width: 1 });
      table += seg(x0, firstGrid + headH, x0 + w1 + w2, firstGrid + headH, pal.ink, { width: 1 });
      timeHead.forEach((ln, li) => { table += txt(x0 + w1 / 2, firstGrid + 5 + TFS * (1 + li), ln, TFS, pal, { anchor: "middle", bold: true }); });
      nHead.forEach((ln, li) => { table += txt(x0 + w1 + w2 / 2, firstGrid + 5 + TFS * (1 + li), ln, TFS, pal, { anchor: "middle", bold: true }); });
      for (let kk = 0; kk < count; kk++) {
        const i = gi * perGroup + kk;
        const ry = firstGrid + headH + kk * rowH + rowH * 0.68;
        table += txt(x0 + w1 - 9, ry, tTexts[i], TFS, pal, { anchor: "end" });
        table += txt(x0 + w1 + w2 - 9, ry, nTexts[i], TFS, pal, { anchor: "end" });
      }
    }
    out += table;
  }
  return out;
};

// ================= Predator–Prey =================
type Rates = { alpha: number; beta: number; gamma: number; delta: number };
const ppExtreme = (a: number, b: number, level: number): [number, number] => {
  const mid = b / a;
  const f = (v: number) => a * v - b * Math.log(v) - level;
  if (!(mid > 0) || f(mid) >= 0) return [mid, mid];
  const solveR = (lo: number, hi: number) => {
    for (let kk = 0; kk < 120; kk++) {
      const m = Math.sqrt(lo * hi);
      if ((f(m) > 0) === (f(lo) > 0)) lo = m; else hi = m;
    }
    return Math.sqrt(lo * hi);
  };
  let lo = mid;
  while (f(lo) < 0 && lo > 1e-300) lo /= 10;
  let hi = mid;
  while (f(hi) < 0 && hi < 1e300) hi *= 10;
  return [solveR(lo, mid), solveR(mid, hi)];
};
const ppBalance = (r: Rates): Pt => ({ x: r.gamma / r.delta, y: r.alpha / r.beta });
const ppExtremes = (r: Rates, start: Pt) => {
  const v = r.delta * start.x - r.gamma * Math.log(Math.max(start.x, 1e-300)) + r.beta * start.y - r.alpha * Math.log(Math.max(start.y, 1e-300));
  const b = ppBalance(r);
  const prey = ppExtreme(r.delta, r.gamma, v - (r.beta * b.y - r.alpha * Math.log(Math.max(b.y, 1e-300))));
  const pred = ppExtreme(r.beta, r.alpha, v - (r.delta * b.x - r.gamma * Math.log(Math.max(b.x, 1e-300))));
  return { prey: { low: prey[0], high: prey[1] }, predators: { low: pred[0], high: pred[1] } };
};
// shortcut: step cap lowered from upstream 200k for static rendering; curves are sampled for drawing anyway.
function ppSimulate(r: Rates, start: Pt, endIn: number): { t: number[]; prey: number[]; predators: number[] } {
  const end = clamp(finite(endIn, 1), 1e-6, 1e7);
  const ex = ppExtremes(r, start);
  const fastest = Math.max(r.alpha, r.beta * ex.predators.high, r.gamma, r.delta * ex.prey.high, 1e-12);
  const n = clamp(Math.ceil(end / (0.01 / fastest)), 200, 20000);
  const dt = end / n;
  const run = { t: [0], prey: [start.x], predators: [start.y] };
  let u = Math.log(Math.max(start.x, 1e-300)), v = Math.log(Math.max(start.y, 1e-300));
  const rk = () => {
    const du = (vv: number) => r.alpha - r.beta * Math.exp(vv);
    const dv = (uu: number) => r.delta * Math.exp(uu) - r.gamma;
    const k1u = du(v), k1v = dv(u);
    const k2u = du(v + (dt / 2) * k1v), k2v = dv(u + (dt / 2) * k1u);
    const k3u = du(v + (dt / 2) * k2v), k3v = dv(u + (dt / 2) * k2u);
    const k4u = du(v + dt * k3v), k4v = dv(u + dt * k3u);
    u += (dt / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  };
  for (let kk = 1; kk <= n; kk++) {
    rk();
    run.t.push(kk * dt);
    run.prey.push(Math.exp(clamp(u, -50, 50)));
    run.predators.push(Math.exp(clamp(v, -50, 50)));
  }
  return run;
}
const ppSmallPeriod = (r: Rates) => (2 * Math.PI) / Math.sqrt(Math.max(r.alpha * r.gamma, 1e-300));
function ppTurns(r: Rates, run: { t: number[]; prey: number[]; predators: number[] }) {
  const b = ppBalance(r);
  const crossings = (vals: number[], level: number, rising: boolean): number[] => {
    const out: number[] = [];
    for (let kk = 1; kk < vals.length; kk++) {
      const a = vals[kk - 1] - level, bb = vals[kk] - level;
      if (rising ? a < 0 && bb >= 0 : a > 0 && bb <= 0) out.push(run.t[kk - 1] + (run.t[kk] - run.t[kk - 1]) * (a / (a - bb || 1e-300)));
    }
    return out;
  };
  const at = (vals: number[], times: number[]) => times.map((t) => {
    const i = clamp(Math.floor(t / (run.t[1] - run.t[0] || 1)), 0, vals.length - 2);
    const f = clamp((t - run.t[i]) / ((run.t[i + 1] - run.t[i]) || 1), 0, 1);
    return { t, value: vals[i] + (vals[i + 1] - vals[i]) * f };
  });
  return {
    preyPeaks: at(run.prey, crossings(run.predators, b.y, true)),
    preyLows: at(run.prey, crossings(run.predators, b.y, false)),
    predatorPeaks: at(run.predators, crossings(run.prey, b.x, false)),
    predatorLows: at(run.predators, crossings(run.prey, b.x, true)),
  };
}
function ppPeriodOf(r: Rates, start: Pt): number {
  const b = ppBalance(r);
  if (Math.abs(start.x / b.x - 1) < 1e-6 && Math.abs(start.y / b.y - 1) < 1e-6) return ppSmallPeriod(r);
  let end = ppSmallPeriod(r) * 2.5;
  for (let tries = 0; tries < 5; tries++, end *= 2) {
    const peaks = ppTurns(r, ppSimulate(r, start, end)).preyPeaks;
    if (peaks.length >= 2) return peaks[1].t - peaks[0].t;
  }
  return ppSmallPeriod(r);
}
function ppRatesFor(balance: Pt, start: Pt, period: number): Rates {
  const base: Rates = { alpha: 1, beta: 1 / Math.max(balance.y, 1e-300), gamma: 1, delta: 1 / Math.max(balance.x, 1e-300) };
  const kk = ppPeriodOf(base, start) / Math.max(period, 1e-12);
  return { alpha: kk, beta: kk / Math.max(balance.y, 1e-300), gamma: kk, delta: kk / Math.max(balance.x, 1e-300) };
}
const sig3 = (v: number) => Number((Number.isFinite(v) ? v : 1).toPrecision(3));
const PP_PAIR = { prey: "Hares", predators: "Lynx", preyAverage: 50, predatorAverage: 20, preyStart: 20, predatorStart: 12, period: 10, span: 40, every: 1 };
const ppDefaultRates: Rates = (() => {
  const r = ppRatesFor({ x: PP_PAIR.preyAverage, y: PP_PAIR.predatorAverage }, { x: PP_PAIR.preyStart, y: PP_PAIR.predatorStart }, PP_PAIR.period);
  return { alpha: sig3(r.alpha), beta: sig3(r.beta), gamma: sig3(r.gamma), delta: sig3(r.delta) };
})();
const UNIT_ONE_PP: Record<string, string> = { years: "year", months: "month", weeks: "week", days: "day" };
const ppTimeText = (v: number, units: string): string => {
  const r = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
  return `${fmtN(r)} ${r === 1 ? UNIT_ONE_PP[units] ?? units : units}`;
};
const ppDefaults: Record<string, unknown> = {
  preyName: "Hares", predatorName: "Lynx", source: "simple", prey: 20, predators: 12, preyAverage: 50, predatorAverage: 20, period: 10,
  alpha: ppDefaultRates.alpha, beta: ppDefaultRates.beta, gamma: ppDefaultRates.gamma, delta: ppDefaultRates.delta,
  span: 40, units: "years", view: "time", show: "both", data: "curves", every: 1, noise: 10, seed: 1, connect: true,
  scale: "shared", peaks: false, lag: false, cycle: false, markLabels: "value", color: true, xFit: true, yFit: true,
  y2From: "0", y2Step: "5", y2Title: "Lynx (thousands)", y2TitleMode: "text", pxTitle: "Hares (thousands)", pxTitleMode: "text",
  pyTitle: "Lynx (thousands)", pyTitleMode: "text",
  xFrom: "0", xTo: "40", xStep: "2", xEvery: 5, yFrom: "0", yTo: "200", yStep: "20", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Time (years)", xTitleMode: "text", yTitle: "Number of animals (thousands)", yTitleMode: "text",
  xLabel: "t", xLabelMode: "none", yLabel: "N", yLabelMode: "none", xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none",
  minor: 0, labelSize: "medium",
};
function ppFitSpan(endAll: number, target = 20): { step: number; blocks: number } {
  const end = Math.max(finite(endAll, target), 1e-9);
  let pick = { step: Math.max(end / target, 1e-12), blocks: Math.ceil(end / Math.max(end / target, 1e-12)) };
  let score = Infinity;
  const e0 = Math.floor(Math.log10(end / target));
  for (let e = e0 - 1; e <= e0 + 1; e++) for (const m of [1, 2, 2.5, 5]) {
    const step = Number((m * 10 ** e).toPrecision(12));
    if (!(step > 0)) continue;
    const exact = end / step;
    const blocks = Math.ceil(exact - 1e-9);
    if (blocks < 6 || blocks > 40) continue;
    const sc = Math.abs(blocks - target) + (Math.abs(exact - blocks) > 1e-9 ? 8 : 0) + (m === 2.5 ? 2 : 0);
    if (sc < score) { score = sc; pick = { step, blocks }; }
  }
  return pick;
}
function ppFitHeights(highsIn: number[], room: number, target = 10, lo = 6, hi = 14): { blocks: number; steps: number[] } {
  const highs = highsIn.map((h) => Math.max(finite(h, 1), 1e-9));
  const niceCeil = (v: number) => {
    const e = Math.floor(Math.log10(Math.max(v, 1e-300)));
    for (const m of [1, 2, 2.5, 5, 10]) {
      const step = Number((m * 10 ** e).toPrecision(12));
      if (step >= v * (1 - 1e-9)) return step;
    }
    return 10 ** (e + 1);
  };
  let pick = { blocks: target, steps: highs.map((h) => niceCeil(h / Math.max(target - room, 1))) };
  let score = Infinity;
  for (let nn = lo; nn <= hi; nn++) {
    if (nn <= room + 1) continue;
    const steps = highs.map((h) => niceCeil(h / (nn - room)));
    const waste = steps.reduce((sum, step, i) => sum + 1 - highs[i] / (nn * step), 0);
    const sc = waste + 0.04 * Math.abs(nn - target) + (nn % 2 ? 0.05 : 0);
    if (sc < score) { score = sc; pick = { blocks: nn, steps }; }
  }
  return pick;
}
const ppRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn), d = ppDefaults;
  const { W, H } = boxWH(WIn, HIn);
  const pop = (v: unknown, fb: number) => numVal(v, fb, 0.001, 10000000);
  const rateF = (v: unknown, fb: number) => numVal(v, fb, 1e-9, 1000000);
  const start: Pt = { x: pop(s.prey, 20), y: pop(s.predators, 12) };
  const rates: Rates = oneOf(s.source, ["simple", "rates"] as const, "simple") === "rates"
    ? { alpha: rateF(s.alpha, ppDefaultRates.alpha), beta: rateF(s.beta, ppDefaultRates.beta), gamma: rateF(s.gamma, ppDefaultRates.gamma), delta: rateF(s.delta, ppDefaultRates.delta) }
    : ppRatesFor({ x: pop(s.preyAverage, 50), y: pop(s.predatorAverage, 20) }, start, numVal(s.period, 10, 0.001, 100000));
  const view = oneOf(s.view, ["time", "phase"] as const, "time");
  const phase = view === "phase";
  const span = numVal(s.span, 40, 0.001, 100000);
  const period = ppPeriodOf(rates, start);
  const runEnd = phase ? period * 1.002 : span;
  const run = ppSimulate(rates, start, runEnd);
  const censusMode = oneOf(s.data, ["curves", "census"] as const, "curves") === "census";
  const everyIn = numVal(s.every, 1, 0.001, 100000);
  const every = Math.max(everyIn, span / 400);
  const noiseF = numVal(s.noise, 10, 0, 50) / 100;
  const censusPts: Array<{ t: number; prey: number; predators: number }> = [];
  if (censusMode) {
    const rand = mulberry(numVal(s.seed, 1, 1, 999999));
    const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    const off = () => (noiseF > 0 ? Math.exp(noiseF * normal() - (noiseF * noiseF) / 2) : 1);
    const valAt = (vals: number[], t: number): number => {
      if (t <= run.t[0]) return vals[0];
      if (t >= run.t[run.t.length - 1]) return vals[vals.length - 1];
      const dt = run.t[1] - run.t[0] || 1;
      const kk = clamp(Math.floor(t / dt), 0, vals.length - 2);
      const f = clamp((t - run.t[kk]) / ((run.t[kk + 1] - run.t[kk]) || 1), 0, 1);
      return vals[kk] + (vals[kk + 1] - vals[kk]) * f;
    };
    for (let kk = 0; kk * every <= runEnd + 1e-9 && kk < 401; kk++) censusPts.push({ t: kk * every, prey: valAt(run.prey, kk * every) * off(), predators: valAt(run.predators, kk * every) * off() });
  }
  const highOf = (key: "prey" | "predators") => Math.max(...run[key], ...(censusMode ? censusPts.map((c) => c[key]) : []), 1e-9);
  const typedBox = parseAxisBox(s, d, "y");
  let box: AxisBox;
  let y2start = 0, y2step = 5;
  const two = !phase && oneOf(s.scale, ["shared", "two"] as const, "shared") === "two";
  if (phase) {
    const xf = ppFitHeights([highOf("prey")], 0.6, 12, 8, 16);
    const yf = ppFitHeights([highOf("predators")], 0.6, 10, 6, 14);
    box = { x0: 0, x1: xf.blocks * xf.steps[0], y0: 0, y1: yf.blocks * yf.steps[0], xStep: xf.steps[0], yStep: yf.steps[0] };
  } else {
    const xf = boolVal(s.xFit, true) ? ppFitSpan(span) : null;
    const room = 0.5 + (boolVal(s.cycle, false) || boolVal(s.lag, false) ? 1.3 : 0);
    const yf = boolVal(s.yFit, true) ? (two ? ppFitHeights([highOf("prey"), highOf("predators")], room) : ppFitHeights([Math.max(highOf("prey"), highOf("predators"))], room)) : null;
    box = {
      x0: xf ? 0 : typedBox.x0, x1: xf ? xf.blocks * xf.step : typedBox.x1, xStep: xf ? xf.step : typedBox.xStep,
      y0: yf ? 0 : typedBox.y0, y1: yf ? yf.blocks * yf.steps[0] : typedBox.y1, yStep: yf ? yf.steps[0] : typedBox.yStep,
    };
    if (two) {
      if (yf) { y2start = 0; y2step = yf.steps[1] ?? yf.steps[0]; }
      else {
        const p1 = Number(strVal(s.y2From, "0", 120).replace(/−/g, "-"));
        const p2 = Number(strVal(s.y2Step, "5", 120).replace(/−/g, "-"));
        y2start = Number.isFinite(p1) ? p1 : 0;
        y2step = Number.isFinite(p2) && p2 > 0 ? p2 : box.yStep || 1;
      }
    }
  }
  const show = oneOf(s.show, ["both", "prey", "predators", "neither"] as const, "both");
  const drawnKeys: string[] = phase ? [] : show === "both" ? ["prey", "predators"] : show === "prey" ? ["prey"] : show === "predators" ? ["predators"] : [];
  const names: Record<string, string> = { prey: strVal(s.preyName, "Hares", 30).trim() || "Prey", predators: strVal(s.predatorName, "Lynx", 30).trim() || "Predators" };
  const units = oneOf(s.units, ["years", "months", "weeks", "days"] as const, "years");
  const colorOn = boolVal(s.color, true);
  const paintOf = (key: string): string => (colorOn ? seriesPaint(pal, key === "prey" ? 0 : 1) : pal.ink);
  const onGrid = (key: string, v: number): number => (two && key === "predators" ? box.y0 + ((v - y2start) * box.yStep) / (y2step || 1) : v);
  const ls = labelScaleOf(s.labelSize);
  const panel = new GPanel(W, H, pal, {
    box, numeric: true, showGrid: true, minor: [0, 2, 4, 5].includes(Number(s.minor)) ? Number(s.minor) : 0,
    xEvery: phase ? (box.x1 / box.xStep > 10 ? 2 : 1) : ([1, 2, 5, 10, 0].includes(Number(s.xEvery)) ? Number(s.xEvery) : 5),
    yEvery: phase ? (box.y1 / box.yStep > 10 ? 2 : 1) : ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1),
    title: wordsFrom(s, d, "title"),
    xTitle: phase ? wordsFrom(s, d, "pxTitle") : wordsFrom(s, d, "xTitle"),
    yTitle: phase ? wordsFrom(s, d, "pyTitle") : wordsFrom(s, d, "yTitle"),
    labelScale: ls, rightRoom: two ? 58 : undefined, extraBottom: drawnKeys.length ? 26 : 0,
    caps: capsOf(s, d),
  });
  const sampleIdx = (key: "prey" | "predators") => {
    const pts = run.t.map((t, kk) => ({ x: t, y: onGrid(key, run[key][kk]) }));
    const step = Math.max(1, Math.floor(pts.length / 400));
    return pts.filter((_, kk) => kk % step === 0 || kk === pts.length - 1);
  };
  for (const key of drawnKeys) {
    const paint = paintOf(key);
    const dash = key === "predators" ? (censusMode ? "6 4" : "10 6") : undefined;
    if (censusMode) {
      const pts = censusPts.map((c) => ({ x: c.t, y: onGrid(key, c[key as "prey" | "predators"]) }));
      if (boolVal(s.connect, true)) panel.polyline(pts, paint, { dash: key === "predators" ? "6 4" : undefined, width: 1.8 });
      for (const p of pts) {
        const q = panel.pix(p);
        if (q.x < panel.ox + panel.L || q.x > panel.xEnd || q.y < panel.gridTop || q.y > panel.gridBottom) continue;
        if (key === "prey") panel.points.push(circEl(q.x, q.y, 5.2, knockoutFill(pal), null), circEl(q.x, q.y, 4, paint, null));
        else panel.points.push(rectEl(q.x - 4.25, q.y - 4.25, 8.5, 8.5, knockoutFill(pal), paint, { width: 2 }));
      }
    } else {
      panel.polyline(sampleIdx(key as "prey" | "predators"), paint, { dash, width: 2.8 });
    }
  }
  let extra = "";
  if (phase && show !== "neither") {
    const pts = censusMode ? censusPts.map((c) => ({ x: c.prey, y: c.predators })) : run.prey.map((x, kk) => ({ x, y: run.predators[kk] }));
    const step = Math.max(1, Math.floor(pts.length / 400));
    const sampled = pts.filter((_, kk) => kk % step === 0);
    if (sampled.length > 1 && !censusMode) panel.polyline([...sampled, sampled[0]], paintOf("prey"), { width: 2.8 });
    else if (sampled.length > 1) panel.polyline(sampled, paintOf("prey"), { width: 1.8 });
    if (censusMode) for (const p of pts) { const q = panel.pix(p); if (q.x >= panel.ox + panel.L && q.x <= panel.xEnd && q.y >= panel.gridTop && q.y <= panel.gridBottom) panel.points.push(circEl(q.x, q.y, 5.2, knockoutFill(pal), null), circEl(q.x, q.y, 4, paintOf("prey"), null)); }
    const b = ppBalance(rates);
    void b;
    if (!(Math.abs(start.x / ppBalance(rates).x - 1) < 1e-6 && Math.abs(start.y / ppBalance(rates).y - 1) < 1e-6)) {
      for (let kk = 0; kk < 4; kk++) {
        const t = period * (kk / 4 + 1 / 8);
        const i = clamp(Math.floor(t / (run.t[1] - run.t[0] || 1)), 0, run.prey.length - 2);
        const f = clamp((t - run.t[i]) / ((run.t[i + 1] - run.t[i]) || 1), 0, 1);
        const pxv = run.prey[i] + (run.prey[i + 1] - run.prey[i]) * f;
        const pyv = run.predators[i] + (run.predators[i + 1] - run.predators[i]) * f;
        const dxdt = (rates.alpha * pxv - rates.beta * pxv * pyv) / (box.xStep || 1);
        const dydt = -(rates.delta * pxv * pyv - rates.gamma * pyv) / (box.yStep || 1);
        const ang = Math.atan2(dydt, dxdt);
        const q = panel.pix({ x: pxv, y: pyv });
        if (q.x < panel.ox + panel.L || q.x > panel.xEnd || q.y < panel.gridTop || q.y > panel.gridBottom) continue;
        const head = 8, hh = 25 * Math.PI / 180;
        const ptAt = (s2: number): Pt => ({ x: q.x - head * Math.cos(ang + s2 * hh), y: q.y - head * Math.sin(ang + s2 * hh) });
        const arrowPts: Pt[] = [q, ptAt(1), { x: q.x - head * 0.4 * Math.cos(ang), y: q.y - head * 0.4 * Math.sin(ang) }, ptAt(-1)];
        panel.points.push(polyEl(haloPoly(arrowPts, 1.2), knockoutFill(pal), null), polyEl(arrowPts, pal.ink, null));
      }
    }
  }
  // peaks, lag, period
  const turns = phase ? null : ppTurns(rates, run);
  const peaksOf = (key: string): Array<{ t: number; value: number; p: Pt }> => {
    if (!turns) return [];
    let modelPeaks = key === "prey" ? turns.preyPeaks : turns.predatorPeaks;
    if (censusMode) {
      modelPeaks = modelPeaks.flatMap((pk) => {
        const near = censusPts.filter((c) => Math.abs(c.t - pk.t) <= period / 4);
        if (!near.length) return [];
        const top = near.reduce((a, bb) => (bb[key as "prey" | "predators"] > a[key as "prey" | "predators"] ? bb : a));
        return [{ t: top.t, value: top[key as "prey" | "predators"] }];
      });
    }
    return modelPeaks.filter((q) => q.t >= box.x0 && q.t <= box.x1).map((q) => ({ ...q, p: panel.pix({ x: q.t, y: onGrid(key, q.value) }) })).filter((q) => q.p.x >= panel.ox + panel.L - 1 && q.p.x <= panel.xEnd + 1 && q.p.y >= panel.gridTop - 1 && q.p.y <= panel.gridBottom + 1);
  };
  const allPeaks = drawnKeys.flatMap((key) => (boolVal(s.peaks, false) ? peaksOf(key).map((q) => ({ key, ...q })) : []));
  for (const q of allPeaks) {
    panel.guides.push(seg(q.p.x, q.p.y, q.p.x, panel.gridBottom, pal.ink, { width: 1.2, dash: "2 4", opacity: 0.7 }));
    if (censusMode) panel.points.push(circEl(q.p.x, q.p.y, 8.5, null, pal.ink, { width: 1.6 }));
    else panel.points.push(circEl(q.p.x, q.p.y, 6.5, knockoutFill(pal), null), circEl(q.p.x, q.p.y, 5, paintOf(q.key), null));
  }
  const markMode = oneOf(s.markLabels, ["value", "name", "blank"] as const, "value");
  const wording = (name: string, v: number): string => (markMode === "value" ? `${name}: ${ppTimeText(v, units)}` : markMode === "name" ? name : `${name}:`);
  const spanArrow = (a: Pt, bb: Pt, name: string, dur: number, forceY?: number): string => {
    const y = forceY ?? clamp(Math.min(a.y, bb.y) - 16, panel.gridTop + 14, panel.gridBottom - 8);
    const midX = (a.x + bb.x) / 2;
    let s2 = seg(a.x, y, bb.x, y, pal.ink, { width: 1.6 });
    s2 += polyEl([{ x: a.x, y }, { x: a.x + 8, y: y - 4.5 }, { x: a.x + 8, y: y + 4.5 }], pal.ink, null);
    s2 += polyEl([{ x: bb.x, y }, { x: bb.x - 8, y: y - 4.5 }, { x: bb.x - 8, y: y + 4.5 }], pal.ink, null);
    s2 += seg(a.x, a.y, a.x, y, pal.ink, { width: 1.2, dash: "2 4", opacity: 0.7 });
    s2 += seg(bb.x, bb.y, bb.x, y, pal.ink, { width: 1.2, dash: "2 4", opacity: 0.7 });
    const lx = clamp(midX, panel.ox + panel.L + estW(wording(name, dur), panel.size) / 2, panel.xEnd - estW(wording(name, dur), panel.size) / 2);
    s2 += txt(lx, y - 8, wording(name, dur), panel.size, pal, { anchor: "middle", bold: true });
    if (markMode === "blank") {
      const bx = clamp(lx + estW(wording(name, dur), panel.size) / 2 + 4, panel.ox + panel.L, panel.xEnd - 60);
      s2 += seg(bx, y - 5, bx + 60, y - 5, pal.ink, { width: 1.5 });
    }
    return s2;
  };
  if (!phase && boolVal(s.lag, false) && drawnKeys.length === 2) {
    const preyPeaks = peaksOf("prey"), predPeaks = peaksOf("predators");
    let done = false;
    for (const a of preyPeaks) {
      const bb = predPeaks.find((q) => q.t > a.t && q.t - a.t < period * 0.75);
      if (bb && !done) { extra += spanArrow(a.p, bb.p, "Lag", bb.t - a.t); done = true; }
    }
  }
  if (!phase && boolVal(s.cycle, false) && drawnKeys.length) {
    const list = peaksOf(drawnKeys[0]);
    if (list.length > 1) extra += spanArrow(list[0].p, list[1].p, "Period", list[1].t - list[0].t, panel.gridTop + 16);
  }
  // right-hand axis
  if (two) {
    const x = panel.xEnd;
    let r2 = seg(x, panel.gridTop, x, panel.gridBottom, pal.ink, { width: 2 });
    const ye = ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1) || 1;
    const blocks = Math.round((box.y1 - box.y0) / (box.yStep || 1));
    for (let j = 0; j <= blocks; j += ye) {
      const yy = panel.gridBottom - (j * panel.plotH) / Math.max(blocks, 1);
      r2 += txt(x + 6, yy + 4, fmtN(y2start + j * y2step), 11, pal, { anchor: "start", bold: true });
    }
    const y2w = wordsFrom(s, d, "y2Title");
    if (showsW(y2w)) {
      if (y2w.mode === "blank") r2 += seg(x + 42, panel.oy + panel.ch / 2 - 60, x + 42, panel.oy + panel.ch / 2 + 60, pal.ink, { width: 1.5 });
      else r2 += txt(x + 46, panel.oy + panel.ch / 2, y2w.text, panel.size * 1.1, pal, { anchor: "middle", bold: true, rotate: true });
    }
    extra += r2;
  }
  // key under graph
  if (drawnKeys.length) {
    const fs2 = panel.size;
    const entryW = (key: string) => 26 + 6 + estW(names[key], fs2);
    const rowW = drawnKeys.reduce((sum, key, kk) => sum + entryW(key) + (kk ? 28 : 0), 0);
    let kx = Math.max(panel.ox + panel.L, panel.ox + panel.cw / 2 - rowW / 2);
    const ky = panel.gridBottom + (panel.opts.numeric ? 40 : 30);
    for (const key of drawnKeys) {
      const paint = paintOf(key);
      if (!censusMode || boolVal(s.connect, true)) extra += seg(kx, ky, kx + 26, ky, paint, { width: censusMode ? 1.8 : 2.8, dash: key === "predators" ? (censusMode ? "4 3" : "7 4") : undefined });
      if (censusMode) {
        if (key === "prey") extra += circEl(kx + 13, ky, 5.2, knockoutFill(pal), null) + circEl(kx + 13, ky, 4, paint, null);
        else extra += rectEl(kx + 13 - 4.25, ky - 4.25, 8.5, 8.5, knockoutFill(pal), paint, { width: 2 });
      }
      extra += txt(kx + 32, ky + fs2 * 0.35, names[key], fs2, pal, { anchor: "start", bold: true });
      kx += entryW(key) + 28;
    }
  }
  return panel.finish() + extra;
};
// ================= Enzyme Activity =================
const ENZYMES: Record<string, { name: string; temperature: { opt: number; width: number }; ph: { opt: number; width: number } }> = {
  human: { name: "Human enzyme", temperature: { opt: 37, width: 10 }, ph: { opt: 7, width: 3 } },
  taq: { name: "Taq polymerase", temperature: { opt: 75, width: 12 }, ph: { opt: 8.3, width: 2.5 } },
  pepsin: { name: "Pepsin", temperature: { opt: 37, width: 10 }, ph: { opt: 2, width: 2.5 } },
  amylase: { name: "Salivary amylase", temperature: { opt: 37, width: 10 }, ph: { opt: 7, width: 3 } },
  trypsin: { name: "Trypsin", temperature: { opt: 37, width: 10 }, ph: { opt: 8, width: 3 } },
  catalase: { name: "Catalase", temperature: { opt: 37, width: 10 }, ph: { opt: 7, width: 3.5 } },
};
const ENZYME_IDS = [...Object.keys(ENZYMES), "unknown"];
const ENZ_DEN = 0.05, ENZ_STEEP = 6;
const ENZ_SHIFT = Math.log(Math.LN2 / ENZ_STEEP / (1 - Math.LN2 / ENZ_STEEP));
const enzWarmth = (x: number) => (2 ** x * (1 + Math.exp(ENZ_SHIFT))) / (1 + Math.exp(ENZ_STEEP * x + ENZ_SHIFT));
const rateAtTemp = (t: number, opt: number, width: number): number => {
  const r = enzWarmth((t - opt) / Math.max(width, 1e-9));
  return Math.max(0, Math.min(1, (r - ENZ_DEN) / (1 - ENZ_DEN)));
};
const denaturedAbove = (opt: number, width: number): number => {
  let lo = 0, hi = 5;
  for (let kk = 0; kk < 50; kk++) {
    const mid = (lo + hi) / 2;
    if (enzWarmth(mid) > ENZ_DEN) lo = mid; else hi = mid;
  }
  return opt + hi * width;
};
const rateAtPH = (p: number, opt: number, width: number): number => {
  const dd = (p - opt) / Math.max(width, 1e-9);
  return Math.abs(dd) >= 1 ? 0 : (1 - dd * dd) ** 2;
};
const enzDefaults: Record<string, unknown> = {
  graph: "temperature",
  show1: true, enzyme1: "human", name1: "", tOpt1: 40, tWidth1: 10, pOpt1: 7, pWidth1: 3, inhibitor1: "none",
  show2: false, enzyme2: "taq", name2: "", tOpt2: 40, tWidth2: 10, pOpt2: 7, pWidth2: 3, inhibitor2: "competitive",
  show3: false, enzyme3: "pepsin", name3: "", tOpt3: 40, tWidth3: 10, pOpt3: 7, pWidth3: 3, inhibitor3: "noncompetitive",
  km: 1, strength: 2.5, markOpt: true, markDen: false, markVmax: true, markKm: false,
  optLabel: "Optimum", optLabelMode: "text", denLabel: "Denatured", denLabelMode: "text", vmaxLabel: "Vmax", vmaxLabelMode: "text",
  halfLabel: "½Vmax", halfLabelMode: "text", kmLabel: "Km", kmLabelMode: "text",
  color: true, gridlines: false, axes: "shape", rateUnit: "au", xFit: true, yFit: true,
  xFrom: "0", xTo: "60", xStep: "5", xEvery: 1, yFrom: "0", yTo: "12", yStep: "1", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Temperature (°C)", xTitleMode: "text", yTitle: "Rate of reaction", yTitleMode: "text",
  xLabel: "", xLabelMode: "none", yLabel: "", yLabelMode: "none", xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none",
  minor: 0, labelSize: "medium",
};
const INHIB_NAMES: Record<string, string> = { none: "No inhibitor", competitive: "Competitive inhibitor", noncompetitive: "Non-competitive inhibitor" };
const enzCurveOf = (s: S, i: number) => {
  const nn = i + 1;
  return {
    show: boolVal(s[`show${nn}`], i === 0),
    enzyme: oneOf(s[`enzyme${nn}`], ENZYME_IDS as string[], i === 0 ? "human" : i === 1 ? "taq" : "pepsin"),
    name: strVal(s[`name${nn}`], "", 40),
    tOpt: numVal(s[`tOpt${nn}`], 40, 0, 110), tWidth: numVal(s[`tWidth${nn}`], 10, 2, 40),
    pOpt: numVal(s[`pOpt${nn}`], 7, 0, 14), pWidth: numVal(s[`pWidth${nn}`], 3, 0.5, 7),
    inhibitor: oneOf(s[`inhibitor${nn}`], ["none", "competitive", "noncompetitive"] as const, i === 1 ? "competitive" : i === 2 ? "noncompetitive" : "none"),
  };
};
const enzShapeOf = (s: S, i: number, graph: string) => {
  const c = enzCurveOf(s, i);
  const known = c.enzyme !== "unknown" ? ENZYMES[c.enzyme] : undefined;
  if (graph === "ph") return known ? known.ph : { opt: c.pOpt, width: c.pWidth };
  return known ? known.temperature : { opt: c.tOpt, width: c.tWidth };
};
const enzRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn), d = enzDefaults;
  const { W, H } = boxWH(WIn, HIn);
  const graph = oneOf(s.graph, ["temperature", "ph", "substrate"] as const, "temperature");
  const axesMode = oneOf(s.axes, ["shape", "numbered"] as const, "shape");
  const numbered = axesMode === "numbered";
  const peak = numbered && oneOf(s.rateUnit, ["au", "percent"] as const, "au") === "percent" ? 100 : 10;
  const drawn = [0, 1, 2].filter((i) => enzCurveOf(s, i).show);
  const shapesForRange = (drawn.length ? drawn : [0]).map((i) => enzShapeOf(s, i, graph));
  let rangeFrom = 0, rangeTo = 60;
  if (graph === "temperature") {
    const end = Math.max(...shapesForRange.map((sh) => denaturedAbove(sh.opt, sh.width)));
    rangeTo = Math.min(150, Math.max(30, Math.ceil((end * 1.2) / 10) * 10));
  } else if (graph === "ph") {
    rangeFrom = Math.max(0, Math.floor(Math.min(...shapesForRange.map((sh) => sh.opt - sh.width)) - 1));
    rangeTo = Math.min(14, Math.ceil(Math.max(...shapesForRange.map((sh) => sh.opt + sh.width)) + 1));
    if (rangeTo - rangeFrom < 4) { rangeFrom = Math.max(0, Math.min(rangeFrom, rangeTo - 4)); rangeTo = Math.max(rangeTo, 4); }
  } else { rangeFrom = 0; rangeTo = 10; }
  let box: AxisBox;
  if (!numbered) {
    box = { x0: rangeFrom, x1: rangeFrom + ((rangeTo - rangeFrom) / 15) * 15, y0: 0, y1: 12.5, xStep: (rangeTo - rangeFrom) / 15, yStep: 1.25 };
  } else {
    const fitted = fittedStr(rangeFrom, rangeTo, 0, peak * 1.12, 12, 10);
    const src: Record<string, unknown> = {};
    for (const k of ["xFrom", "xTo", "xStep", "yFrom", "yTo", "yStep"]) {
      const fitKey = boolVal(s.xFit, true) && k.startsWith("x") ? fitted : boolVal(s.yFit, true) && k.startsWith("y") ? fitted : d;
      src[k] = (fitKey as Record<string, unknown>)[k];
      if (s[k] !== undefined && !((k.startsWith("x") && boolVal(s.xFit, true)) || (k.startsWith("y") && boolVal(s.yFit, true)))) src[k] = s[k];
    }
    box = parseAxisBox(src, d, "y");
  }
  const kmIn = numVal(s.km, 1, 0.2, 5);
  const strength = numVal(s.strength, 2.5, 1.2, 10);
  const kineticsOf = (i: number) => {
    const inh = enzCurveOf(s, i).inhibitor;
    if (inh === "competitive") return { vmax: 1, km: kmIn * strength };
    if (inh === "noncompetitive") return { vmax: 1 / strength, km: kmIn };
    return { vmax: 1, km: kmIn };
  };
  const rateFn = (i: number): ((v: number) => number) => {
    if (graph === "substrate") { const k = kineticsOf(i); return (v) => (v > 0 ? (k.vmax * v) / (k.km + v) : 0); }
    const sh = enzShapeOf(s, i, graph);
    return graph === "ph" ? (v) => rateAtPH(v, sh.opt, sh.width) : (v) => rateAtTemp(v, sh.opt, sh.width);
  };
  const curveName = (i: number): string => {
    const c = enzCurveOf(s, i);
    if (c.name.trim()) return c.name.trim();
    if (graph === "substrate") return INHIB_NAMES[c.inhibitor] ?? c.inhibitor;
    return c.enzyme === "unknown" ? `Enzyme ${"ABC"[i]}` : ENZYMES[c.enzyme]?.name ?? c.enzyme;
  };
  const substrate = graph === "substrate" && drawn.length > 0;
  const markVmaxOn = substrate && boolVal(s.markVmax, true);
  const ls = labelScaleOf(s.labelSize);
  const panel = new GPanel(W, H, pal, {
    box, numeric: numbered, showGrid: numbered || boolVal(s.gridlines, false),
    minor: boolVal(s.gridlines, false) || numbered ? ([0, 2, 4, 5].includes(Number(s.minor)) ? Number(s.minor) : 0) : 0,
    xEvery: numbered ? ([1, 2, 5, 10, 0].includes(Number(s.xEvery)) ? Number(s.xEvery) : 1) : 0,
    yEvery: numbered ? ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1) : 0,
    title: wordsFrom(s, d, "title"), xTitle: wordsFrom(s, d, "xTitle"), yTitle: wordsFrom(s, d, "yTitle"),
    labelScale: ls, leftRoom: substrate ? 76 : 0, extraBottom: drawn.length > 1 ? 24 : 0, caps: capsOf(s, d),
  });
  const colorOn = boolVal(s.color, true);
  const dashes = [undefined, "12 7", "3 5"] as const;
  const optimaPx: Pt[] = [];
  const denPx: Pt[] = [];
  for (const i of drawn) {
    const fn = rateFn(i);
    let xs = Array.from({ length: 201 }, (_, kk) => box.x0 + ((box.x1 - box.x0) * kk) / 200);
    if (graph !== "substrate") {
      const sh = enzShapeOf(s, i, graph);
      const zeros = graph === "ph" ? [sh.opt - sh.width, sh.opt + sh.width] : [denaturedAbove(sh.opt, sh.width)];
      xs = [...xs, ...zeros.filter((z) => z > box.x0 && z < box.x1)].sort((a, b) => a - b);
    }
    let pts = xs.map((v) => ({ x: v, y: fn(v) * peak }));
    const first = pts.findIndex((p) => p.y > 1e-9);
    const last = pts.findLastIndex((p) => p.y > 1e-9);
    if (graph !== "substrate") pts = first < 0 ? [] : pts.slice(Math.max(0, first - 1), last + 2);
    panel.polyline(pts, colorOn ? seriesPaint(pal, i) : pal.ink, { dash: dashes[i], width: 2.6 });
    if (graph !== "substrate") {
      const sh = enzShapeOf(s, i, graph);
      if (boolVal(s.markOpt, true) && sh.opt >= box.x0 && sh.opt <= box.x1) optimaPx.push(panel.pix({ x: sh.opt, y: peak }));
      if (boolVal(s.markDen, false)) {
        const zeros = graph === "ph" ? [sh.opt - sh.width, sh.opt + sh.width] : [denaturedAbove(sh.opt, sh.width)];
        for (const z of zeros) if (z > box.x0 && z < box.x1) denPx.push(panel.pix({ x: z, y: 0 }));
      }
    }
  }
  const placeLabel = (w: Words, spots: Array<[number, number, string]>) => {
    if (!showsW(w)) return;
    const spot = spots.find(([x, y]) => x > panel.ox + panel.L + 4 && x < panel.xEnd - 4 && y > panel.gridTop + 6 && y < panel.gridBottom - 2) ?? spots[0];
    if (spot) panel.addWords(w, spot[0], spot[1], spot[2]);
  };
  const onceX = (list: Pt[]) => list.filter((p, kk, all) => all.findIndex((q) => Math.abs(q.x - p.x) < 0.5) === kk);
  for (const p of onceX(optimaPx)) {
    panel.guides.push(seg(p.x, p.y, p.x, panel.gridBottom, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 }));
    panel.dotPx(p, pal.ink, 5);
    placeLabel(wordsFrom(s, d, "optLabel"), [[p.x, p.y - 12, "middle"], [p.x + 10, p.y + panel.size, "start"], [p.x - 10, p.y + panel.size, "end"], [p.x, p.y - 26, "middle"]]);
  }
  for (const p of onceX(denPx)) {
    panel.dotPx(p, pal.ink, 5);
    placeLabel(wordsFrom(s, d, "denLabel"), [[p.x + 10, p.y - 10, "start"], [p.x - 10, p.y - 10, "end"], [p.x + 10, p.y - 24, "start"]]);
  }
  let extra = "";
  if (substrate) {
    const shortName = (i: number): string => {
      const c = enzCurveOf(s, i);
      return c.name.trim() || (c.inhibitor === "none" ? "no inhibitor" : c.inhibitor === "competitive" ? "competitive" : "non-competitive");
    };
    const groups = (keyFn: (i: number) => number) => {
      const out: Array<{ at: number; curves: number[] }> = [];
      for (const i of drawn) {
        const v = keyFn(i);
        const g2 = out.find((g3) => Math.abs(g3.at - v) < 1e-6);
        if (g2) g2.curves.push(i); else out.push({ at: v, curves: [i] });
      }
      return out;
    };
    const suffixOf = (grp: { curves: number[] }, allGroups: Array<{ at: number; curves: number[] }>): string => {
      const own = allGroups.length < 2 || grp.curves.some((i) => enzCurveOf(s, i).inhibitor === "none");
      if (own) return "";
      return ` (${[...new Set(grp.curves.map(shortName))].join(" and ")})`;
    };
    const vmaxGroups = groups((i) => kineticsOf(i).vmax);
    const halfGroups = groups((i) => (kineticsOf(i).km <= box.x1 ? kineticsOf(i).vmax / 2 : NaN)).filter((g2) => Number.isFinite(g2.at));
    const kmGroups = groups((i) => kineticsOf(i).km).filter((g2) => g2.at <= box.x1);
    if (markVmaxOn) {
      for (const gm of vmaxGroups) {
        const y = panel.pix({ x: box.x0, y: gm.at * peak }).y;
        if (y < panel.gridTop - 1 || y > panel.gridBottom + 1) continue;
        extra += seg(panel.ox + panel.L, y, panel.xEnd, y, pal.ink, { width: 1.5, dash: "6 4", opacity: 0.75 });
        const w = wordsFrom(s, d, "vmaxLabel");
        if (showsW(w)) extra += panel.words(w.mode === "text" ? { text: w.text + suffixOf(gm, vmaxGroups), mode: "text" } : w, panel.axisX - 8, y + panel.size * 0.35, "end");
      }
    }
    if (boolVal(s.markKm, false)) {
      const halfPts: Pt[] = [];
      for (const gm of kmGroups) for (const i of gm.curves) halfPts.push(panel.pix({ x: gm.at, y: (kineticsOf(i).vmax / 2) * peak }));
      for (const gm of halfGroups) {
        const y = panel.pix({ x: box.x0, y: gm.at * peak }).y;
        const far = Math.max(panel.ox + panel.L, ...halfPts.filter((q) => Math.abs(q.y - y) < 1).map((q) => q.x));
        extra += seg(panel.ox + panel.L, y, far, y, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 });
        const w = wordsFrom(s, d, "halfLabel");
        if (showsW(w)) extra += panel.words(w.mode === "text" ? { text: w.text + suffixOf(gm, halfGroups), mode: "text" } : w, panel.axisX - 8, y + panel.size * 0.35, "end");
      }
      kmGroups.forEach((gm, gi) => {
        const x = panel.pix({ x: gm.at, y: box.y0 }).x;
        const tops = halfPts.filter((q) => Math.abs(q.x - x) < 1);
        if (!tops.length) return;
        const topY = Math.min(...tops.map((q) => q.y));
        extra += seg(x, topY, x, panel.gridBottom, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 });
        const w = wordsFrom(s, d, "kmLabel");
        if (showsW(w)) extra += panel.words(w.mode === "text" ? { text: w.text + suffixOf(gm, kmGroups), mode: "text" } : w, clamp(x, panel.ox + panel.L + 20, panel.xEnd - 20), panel.gridBottom + (numbered ? 30 : 18) + gi * 2, "middle");
        for (const q of tops) panel.dotPx(q, pal.ink, 5);
      });
    }
  }
  if (drawn.length > 1) {
    let kx = panel.ox + panel.L;
    const totalW = drawn.reduce((sum, i) => sum + 36 + estW(curveName(i), panel.size), 0) + (drawn.length - 1) * 24;
    kx = clamp(panel.ox + panel.cw / 2 - totalW / 2, panel.ox + 6, panel.xEnd);
    const ky = Math.min(panel.oy + panel.ch - 8, panel.gridBottom + (numbered ? 44 : 32));
    for (const i of drawn) {
      extra += seg(kx, ky, kx + 30, ky, colorOn ? seriesPaint(pal, i) : pal.ink, { width: 2.6, dash: dashes[i] });
      extra += txt(kx + 36, ky + panel.size * 0.35, curveName(i), panel.size, pal, { anchor: "start", bold: true });
      kx += 36 + estW(curveName(i), panel.size) + 24;
    }
  }
  return panel.finish() + extra;
};

// ================= Photosynthesis Rate =================
const PS_ALPHA = 0.25, PS_AMAX = 25, PS_KC = 0.1, PS_THETA = 0.995, PS_TOPT = 30, PS_TWIDTH = 10, PS_R25 = 1.5, PS_LAMP = 100 * 10 ** 2, PS_CHAMBER_K = 0.0006;
const psWarmth = (t: number): number => rateAtTemp(t, PS_TOPT, PS_TWIDTH);
const psCapacity = (c: number, t: number): number => (PS_AMAX * psWarmth(t) * Math.max(0, c)) / (PS_KC + Math.max(0, c));
function psColimit(j: number, a: number): number {
  if (j <= 0 || a <= 0) return 0;
  if (!Number.isFinite(j)) return a;
  const b = j + a;
  return (b - Math.sqrt(Math.max(0, b * b - 4 * PS_THETA * j * a))) / (2 * PS_THETA);
}
const psGross = (i: number, c: number, t: number): number => psColimit(PS_ALPHA * Math.max(0, i), psCapacity(c, t));
const psResp = (t: number): number => PS_R25 * 2 ** ((t - 25) / 10);
const psLightFor = (p: number, a: number): number => (a > 0 ? (p * a * (a - PS_THETA * p * a)) / (a - p * a) : 0);
const psLightSat = (c: number, t: number): number => { const a = psCapacity(c, t); return a > 0 ? psLightFor(0.95, a) / PS_ALPHA : 0; };
function psSolve(f: (x: number) => number, target: number, lo: number, hi: number): number {
  if (f(hi) < target) return Infinity;
  if (f(lo) >= target) return lo;
  let l = lo, h = hi;
  for (let kk = 0; kk < 60; kk++) { const mid = (l + h) / 2; if (f(mid) < target) l = mid; else h = mid; }
  return (l + h) / 2;
}
const psCo2Sat = (i: number, t: number): number => psSolve((c) => psGross(i, c, t), 0.95 * psColimit(PS_ALPHA * Math.max(0, i), PS_AMAX * psWarmth(t)), 0, 100);
const psLightComp = (c: number, t: number): number => {
  const a = psCapacity(c, t), r = psResp(t);
  return a > r ? psLightFor(r / a, a) / PS_ALPHA : Infinity;
};
const psCo2Comp = (i: number, t: number): number => psSolve((c) => psGross(i, c, t), psResp(t), 0, 100);
function psChamber(light: number, temp: number, start: number, minutes: number, offAt?: number): Array<{ t: number; co2: number; o2: number }> {
  const dcdt = (t: number, c: number) => PS_CHAMBER_K * (psResp(temp) - psGross(offAt !== undefined && t >= offAt ? 0 : light, c, temp));
  const step = Math.max(minutes / 300, 1e-9);
  const h = Math.min(0.05, step / 4);
  const out: Array<{ t: number; co2: number; o2: number }> = [{ t: 0, co2: start, o2: 21 }];
  let c = start, t = 0, next = step;
  const stops = offAt !== undefined && offAt > 0 && offAt < minutes ? [offAt] : [];
  while (t < minutes - 1e-9) {
    const to = Math.min(next, minutes, ...stops.filter((x) => x > t + 1e-9));
    while (t < to - 1e-9) {
      const dt = Math.min(h, to - t);
      const k1 = dcdt(t, c), k2 = dcdt(t + dt / 2, c + (dt / 2) * k1), k3 = dcdt(t + dt / 2, c + (dt / 2) * k2), k4 = dcdt(t + dt, c + dt * k3);
      c = Math.max(0, c + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
      t += dt;
    }
    out.push({ t, co2: c, o2: 21 + start - c });
    if (t >= next - 1e-9) next += step;
  }
  return out;
}
const psDefaults: Record<string, unknown> = {
  graph: "light",
  show1: true, name1: "", light1: 60, co21: 0.1, temp1: 25,
  show2: true, name2: "", light2: 20, co22: 0.1, temp2: 15,
  show3: true, name3: "", light3: 40, co23: 0.04, temp3: 15,
  lightAxis: "intensity", co2Unit: "percent", rate: "gross", rateUnit: "au", co2Start: 0.04, minutes: 60,
  lightsOff: false, offAt: 30, view: "time", points: "none", noise: 5, seed: 1,
  markSat: false, markLimit: false, letters: false, markOpt: true, markComp: true,
  satLabel: "Saturation point", satLabelMode: "text", lowLabel: "", lowLabelMode: "text", highLabel: "", highLabelMode: "text",
  optLabel: "Optimum", optLabelMode: "text", compLabel: "Compensation point", compLabelMode: "text",
  color: true, gridlines: false, axes: "shape", xFit: true, yFit: true,
  y2From: "20.95", y2Step: "0.005", y2Title: "O₂ concentration (%)", y2TitleMode: "text",
  xFrom: "0", xTo: "100", xStep: "10", xEvery: 1, yFrom: "0", yTo: "12", yStep: "1", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Light intensity", xTitleMode: "text", yTitle: "Rate of reaction", yTitleMode: "text",
  xLabel: "", xLabelMode: "none", yLabel: "", yLabelMode: "none", xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none",
  minor: 0, labelSize: "medium",
};
const psCurveOf = (s: S, i: number) => {
  const nn = i + 1;
  const fb = i === 0 ? { show: true, light: 60, co2: 0.1, temp: 25 } : i === 1 ? { show: true, light: 20, co2: 0.1, temp: 15 } : { show: true, light: 40, co2: 0.04, temp: 15 };
  return {
    show: boolVal(s[`show${nn}`], fb.show), name: strVal(s[`name${nn}`], "", 40),
    light: numVal(s[`light${nn}`], fb.light, 0, 1000), co2: numVal(s[`co2${nn}`], fb.co2, 0.001, 5), temp: numVal(s[`temp${nn}`], fb.temp, 0, 60),
  };
};
const psRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn), d = psDefaults;
  const { W, H } = boxWH(WIn, HIn);
  const graph = oneOf(s.graph, ["light", "co2", "temperature", "chamber", "gases"] as const, "light");
  const gases = graph === "gases";
  const against = gases && oneOf(s.view, ["time", "against"] as const, "time") === "against";
  const twoAxes = gases && !against;
  const axesMode = oneOf(s.axes, ["shape", "numbered"] as const, "shape");
  const numbered = axesMode === "numbered";
  const shape = !numbered;
  const co2Unit = oneOf(s.co2Unit, ["percent", "ppm"] as const, "percent");
  const co2In = (c: number): number => (co2Unit === "ppm" ? Math.round(c * 10000 * 1e6) / 1e6 : c);
  const drawn = gases ? (psCurveOf(s, 0).show ? [0] : []) : [0, 1, 2].filter((i) => psCurveOf(s, i).show);
  const minutes = numVal(s.minutes, 60, 1, 600);
  const co2Start = numVal(s.co2Start, 0.04, 0.005, 1);
  const offAt = boolVal(s.lightsOff, false) ? numVal(s.offAt, 30, 0, 600) : undefined;
  const chamberOf = (i: number) => { const c = psCurveOf(s, i); return psChamber(c.light, c.temp, co2Start, minutes, offAt); };
  const rateIn = (v: number): number => (oneOf(s.rateUnit, ["au", "bubbles"] as const, "au") === "bubbles" ? v * 4 : v);
  const rateAt = (i: number, c: number, t: number): number => rateIn(psGross(i, c, t) - (oneOf(s.rate, ["gross", "net"] as const, "gross") === "net" ? psResp(t) : 0));
  const rateFn = (idx: number): ((x: number) => number) => {
    const c = psCurveOf(s, idx);
    if (graph === "light") return oneOf(s.lightAxis, ["intensity", "distance"] as const, "intensity") === "distance"
      ? (dist: number) => rateAt(dist <= 0 ? 1e9 : PS_LAMP / (dist * dist), c.co2, c.temp)
      : (x: number) => rateAt(x, c.co2, c.temp);
    if (graph === "co2") return (x: number) => rateAt(c.light, co2Unit === "ppm" ? x / 10000 : x, c.temp);
    return (x: number) => rateAt(c.light, c.co2, x);
  };
  const factorsOf: string[] = graph === "light" ? ["co2", "temp"] : graph === "co2" ? ["light", "temp"] : graph === "temperature" ? ["light", "co2"] : ["light", "temp"];
  const differing = factorsOf.filter((k) => new Set(drawn.map((i) => String(psCurveOf(s, i)[k as "light" | "co2" | "temp"]))).size > 1);
  const curveName = (i: number): string => {
    const c = psCurveOf(s, i);
    if (c.name.trim()) return c.name.trim();
    if (gases) return "CO₂";
    const shown = differing.length ? differing : factorsOf;
    return shown.map((k) => k === "co2" ? `${fmtN(co2In(c.co2))} ${co2Unit === "ppm" ? "ppm" : "%"} CO₂` : k === "temp" ? `${fmtN(c.temp)} °C` : c.light === 0 ? "Dark" : `Light intensity ${fmtN(c.light)}`).join(", ");
  };
  const xSpanOf = (): [number, number] => {
    const curves = drawn.length ? drawn : [0];
    if (graph === "light") {
      if (oneOf(s.lightAxis, ["intensity", "distance"] as const, "intensity") === "distance") return [0, 50];
      return [0, Math.max(20, ...curves.map((i) => 1.9 * psLightSat(psCurveOf(s, i).co2, psCurveOf(s, i).temp)))];
    }
    if (graph === "co2") {
      const ends = curves.map((i) => psCo2Sat(psCurveOf(s, i).light, psCurveOf(s, i).temp));
      const end = Math.min(2, Math.max(0.1, ...ends.map((e) => (Number.isFinite(e) ? 1.9 * e : 1))));
      return [0, co2In(end)];
    }
    if (graph === "temperature") return [0, 50];
    return [0, minutes];
  };
  const dataOf = (x0: number, x1: number): Pt[][] => {
    const xs = Array.from({ length: 201 }, (_, kk) => x0 + ((x1 - x0) * kk) / 200);
    if (gases) {
      const run = drawn.length ? chamberOf(0) : [];
      if (against) return drawn.length ? [run.map((r) => ({ x: co2In(r.co2), y: r.o2 }))] : [];
      return drawn.length ? [run.map((r) => ({ x: r.t, y: co2In(r.co2) })), run.map((r) => ({ x: r.t, y: r.o2 }))] : [];
    }
    if (graph === "chamber") return drawn.map((i) => chamberOf(i).map((r) => ({ x: r.t, y: co2In(r.co2) })));
    if (graph === "temperature" && oneOf(s.rate, ["gross", "net"] as const, "gross") === "gross") {
      const denAt = denaturedAbove(PS_TOPT, PS_TWIDTH);
      const at = [...xs, denAt].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
      return drawn.map((i) => {
        const pts = at.map((x) => ({ x, y: rateFn(i)(x) }));
        const li = pts.findLastIndex((p) => p.y > 1e-9);
        return li >= 0 ? pts.slice(0, li + 2) : pts;
      });
    }
    return drawn.map((i) => xs.map((x) => ({ x, y: rateFn(i)(x) })));
  };
  // fitted ranges (upstream fittedOf, simplified for 'against')
  let [fx0, fx1] = xSpanOf();
  if (against) {
    const run = drawn.length ? chamberOf(0) : psChamber(0, 25, co2Start, minutes);
    const cs = run.map((r) => co2In(r.co2));
    const pad = (Math.max(...cs) - Math.min(...cs)) * 0.1 || co2In(0.01);
    fx0 = Math.max(0, Math.min(...cs) - pad); fx1 = Math.max(...cs) + pad;
  }
  const fittedX = shape ? { from: String(fx0), to: String(fx1) } : niceAxis(fx0, fx1, against ? 8 : 12);
  const tmpData = dataOf(Number(fittedX.from), Number(fittedX.to));
  const leftSeries = against ? tmpData : gases ? tmpData.slice(0, 1) : tmpData;
  const ysAll = leftSeries.flat().map((p) => p.y).filter((v) => Number.isFinite(v));
  let hi = ysAll.length ? Math.max(...ysAll) : 1;
  let lo = ysAll.length ? Math.min(0, ...ysAll) : 0;
  if (hi <= 0) hi = Math.max(1, -lo);
  let fittedY: { from: string; to: string; step: string };
  if (against) {
    const pad = (hi - Math.min(...ysAll)) * 0.1 || 0.01;
    lo = Math.min(...ysAll) - pad; hi += pad;
    fittedY = shape ? { from: String(lo), to: String(hi), step: String((hi - lo) / 10) } : niceAxis(lo, hi, 8);
  } else if (shape) {
    const step = hi / 8;
    const below = lo < 0 ? Math.ceil(-lo / step + 0.4) : 0;
    fittedY = { from: String(-below * step), to: String(10 * step), step: String(step) };
  } else fittedY = niceAxis(lo < 0 ? lo * 1.1 : 0, hi * 1.12, 10);
  let y2fromS = "0", y2stepS = fittedY.step;
  if (twoAxes && tmpData[1]) {
    const o2 = tmpData[1].map((p) => p.y);
    const stepY = Number(fittedY.step);
    const blocks = Math.round((Number(fittedY.to) - Number(fittedY.from)) / stepY);
    const mid = (Math.max(...o2) + Math.min(...o2)) / 2;
    const from = shape ? mid - (blocks * stepY) / 2 : Math.floor((mid - (blocks * stepY) / 2) / stepY + 0.5) * stepY;
    y2fromS = String(from); y2stepS = String(stepY);
  }
  const fitted = { xFrom: fittedX.from, xTo: fittedX.to, xStep: shape ? String((Number(fittedX.to) - Number(fittedX.from)) / 15) : (fittedX as { step?: string }).step ?? "1", yFrom: fittedY.from, yTo: fittedY.to, yStep: fittedY.step, y2From: y2fromS, y2Step: y2stepS };
  let box: AxisBox;
  if (shape) {
    const num = (v: string) => Number(v);
    box = { x0: num(fitted.xFrom), x1: num(fitted.xTo), y0: num(fitted.yFrom), y1: num(fitted.yTo), xStep: num(fitted.xStep), yStep: num(fitted.yStep) };
  } else {
    const pickSrc = (pre: string, fit: boolean): Record<string, unknown> => {
      const o: Record<string, unknown> = {};
      for (const suf of ["From", "To", "Step"]) o[`${pre}${suf}`] = fit ? fitted[`${pre}${suf}` as keyof typeof fitted] : s[`${pre}${suf}`];
      return o;
    };
    box = parseAxisBox({ ...pickSrc("x", boolVal(s.xFit, true)), ...pickSrc("y", boolVal(s.yFit, true)) }, d, "y");
  }
  let y2start = Number(fitted.y2From), y2step = Number(fitted.y2Step);
  if (twoAxes && !shape && !boolVal(s.yFit, true)) {
    const p1 = Number(strVal(s.y2From, "20.95", 120).replace(/−/g, "-"));
    const p2 = Number(strVal(s.y2Step, "0.005", 120).replace(/−/g, "-"));
    if (Number.isFinite(p1)) y2start = p1;
    if (Number.isFinite(p2) && p2 > 0) y2step = p2;
  }
  const onGrid = (seriesIdx: number, v: number): number => (twoAxes && seriesIdx === 1 ? box.y0 + ((v - y2start) * box.yStep) / (y2step || 1) : v);
  const ls = labelScaleOf(s.labelSize);
  const colorOn = boolVal(s.color, true);
  const panel = new GPanel(W, H, pal, {
    box, numeric: numbered, showGrid: numbered || boolVal(s.gridlines, false),
    minor: boolVal(s.gridlines, false) ? ([0, 2, 4, 5].includes(Number(s.minor)) ? Number(s.minor) : 0) : 0,
    xEvery: numbered ? ([1, 2, 5, 10, 0].includes(Number(s.xEvery)) ? Number(s.xEvery) : 1) : 0,
    yEvery: numbered ? ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1) : 0,
    title: wordsFrom(s, d, "title"), xTitle: wordsFrom(s, d, "xTitle"), yTitle: wordsFrom(s, d, "yTitle"),
    labelScale: ls, rightRoom: twoAxes ? 58 : undefined, extraBottom: (drawn.length > 1 || (gases && !against && drawn.length)) ? 24 : 0, caps: capsOf(s, d),
  });
  const data = dataOf(box.x0, box.x1);
  const dashes = [undefined, "12 7", "3 5"] as const;
  const markers = ["circle", "square", "triangle"] as const;
  const pointsMode = oneOf(s.points, ["none", "on", "only"] as const, "none");
  const pageOf: Pt[][] = [];
  data.forEach((pts, kk) => {
    const styleIdx = gases ? kk : (drawn[kk] ?? kk);
    const paint = colorOn ? seriesPaint(pal, styleIdx) : pal.ink;
    const mapped = pts.map((p) => ({ x: p.x, y: onGrid(kk, p.y) }));
    const runs = panel.polyline(mapped, paint, { dash: dashes[styleIdx], width: 2.6 });
    pageOf.push(runs.flat().map((p) => panel.pix(p)));
  });
  // "Points only" for students: no curves, the scattered points carry the graph.
  if (pointsMode === "only") panel.curves = [];
  if (pointsMode !== "none" && data.length) {
    const stepX = shape ? (box.x1 - box.x0) / 10 : box.xStep;
    let atXs: number[] = [];
    for (let v = box.x0 + stepX; v <= box.x1 + 1e-9 && atXs.length < 40; v += stepX) atXs.push(Number(v.toPrecision(12)));
    if (gases || graph === "chamber") atXs = atXs.filter((v) => v <= minutes + 1e-9);
    while (atXs.length > 12) atXs = atXs.filter((_, kk) => kk % 2 === 1);
    data.forEach((line, kk) => {
      const styleIdx = gases ? kk : (drawn[kk] ?? kk);
      const paint = colorOn ? seriesPaint(pal, styleIdx) : pal.ink;
      const next = mulberry(numVal(s.seed, 1, 1, 999999) * 7 + kk * 1013);
      const sorted = against ? [...line].sort((a, b) => a.x - b.x) : line;
      const valAtX = (v: number): Pt | null => {
        const j = sorted.findIndex((p) => p.x >= v - 1e-9);
        if (j < 0 || v < sorted[0].x - 1e-9) return null;
        if (j === 0 || sorted[j].x === v) return sorted[j];
        const a = sorted[j - 1], bb = sorted[j];
        const f = (v - a.x) / ((bb.x - a.x) || 1e-300);
        return { x: a.x + (bb.x - a.x) * f, y: a.y + (bb.y - a.y) * f };
      };
      for (const vx of atXs) {
        const p0 = valAtX(vx);
        if (!p0) continue;
        const z = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const sizeAmt = !gases ? Math.abs(p0.y) : against || kk === 1 ? co2Start : co2In(co2Start);
        const q = { x: p0.x, y: onGrid(kk, p0.y + (numVal(s.noise, 5, 0, 30) / 100) * sizeAmt * z) };
        if (q.x < box.x0 || q.x > box.x1 || q.y < box.y0 || q.y > box.y1) continue;
        const qp = panel.pix(q);
        const marker = markers[styleIdx] ?? "circle";
        if (marker === "circle") panel.points.push(circEl(qp.x, qp.y, 5.7, knockoutFill(pal), null), circEl(qp.x, qp.y, 4.5, paint, null));
        else if (marker === "square") panel.points.push(rectEl(qp.x - 4.5, qp.y - 4.5, 9, 9, knockoutFill(pal), paint, { width: 2 }));
        else {
          const triPts: Pt[] = [{ x: qp.x, y: qp.y - 5.6 }, { x: qp.x + 5.2, y: qp.y + 3.8 }, { x: qp.x - 5.2, y: qp.y + 3.8 }];
          panel.points.push(polyEl(haloPoly(triPts, 1.2), knockoutFill(pal), null), polyEl(triPts, paint, null));
        }
      }
    });
  }
  let extra = "";
  const placeAt = (w: Words, spots: Array<[number, number, string]>) => {
    if (!showsW(w)) return;
    const spot = spots.find(([x, y]) => x > panel.ox + panel.L + 2 && x < panel.xEnd - 2 && y > panel.gridTop + 6 && y < panel.gridBottom - 2) ?? spots[0];
    if (spot) extra += panel.words(w, spot[0], spot[1], spot[2]);
  };
  const satOf = (i: number): number | null => {
    const c = psCurveOf(s, i);
    if (graph === "light") {
      const at = psLightSat(c.co2, c.temp);
      return oneOf(s.lightAxis, ["intensity", "distance"] as const, "intensity") === "distance" ? Math.sqrt(PS_LAMP / Math.max(at, 1e-9)) : at;
    }
    if (graph === "co2") { const at = psCo2Sat(c.light, c.temp); return Number.isFinite(at) ? co2In(at) : null; }
    return null;
  };
  const compOf = (i: number): number | null => {
    const c = psCurveOf(s, i);
    if (graph === "light") {
      const at = psLightComp(c.co2, c.temp);
      return Number.isFinite(at) ? (oneOf(s.lightAxis, ["intensity", "distance"] as const, "intensity") === "distance" ? Math.sqrt(PS_LAMP / Math.max(at, 1e-9)) : at) : null;
    }
    if (graph === "co2") { const at = psCo2Comp(c.light, c.temp); return Number.isFinite(at) ? co2In(at) : null; }
    return null;
  };
  const lettered: Array<{ at: Pt; text: string }> = [];
  if ((graph === "light" || graph === "co2") && drawn.length) {
    if (boolVal(s.markSat, false)) {
      const seenSat: Pt[] = [];
      for (const i of drawn) {
        const v = satOf(i);
        if (v === null || v < box.x0 || v > box.x1) continue;
        const p = panel.pix({ x: v, y: rateFn(i)(v) });
        if (seenSat.some((q) => Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5)) continue;
        seenSat.push(p);
        panel.guides.push(seg(p.x, p.y, p.x, panel.axisY, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 }));
        panel.guides.push(seg(panel.axisX, p.y, p.x, p.y, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 }));
        panel.dotPx(p, pal.ink, 5);
        placeAt(wordsFrom(s, d, "satLabel"), [[p.x + 10, p.y - 8, "start"], [p.x - 10, p.y - 8, "end"], [p.x + 10, p.y + panel.size + 4, "start"]]);
      }
    }
    if (oneOf(s.rate, ["gross", "net"] as const, "gross") === "net" && boolVal(s.markComp, true)) {
      const seenC: number[] = [];
      for (const i of drawn) {
        const v = compOf(i);
        if (v === null || v < box.x0 || v > box.x1) continue;
        const p = panel.pix({ x: v, y: 0 });
        if (seenC.some((x) => Math.abs(x - p.x) < 0.5)) continue;
        seenC.push(p.x);
        panel.dotPx(p, pal.ink, 4);
        placeAt(wordsFrom(s, d, "compLabel"), [[p.x + 10, p.y - 10, "start"], [p.x - 10, p.y - 10, "end"], [p.x + 10, p.y + panel.size + 6, "start"]]);
      }
    }
    if (boolVal(s.markLimit, false) && pageOf.length) {
      const onlyFac = differing.length === 1 ? differing[0] : "";
      const limitWords = graph === "co2"
        ? { low: "CO₂ is limiting", high: onlyFac === "light" ? "Light is limiting" : onlyFac === "temp" ? "Temperature is limiting" : "Light or temperature is limiting" }
        : { low: "Light is limiting", high: onlyFac === "co2" ? "CO₂ is limiting" : onlyFac === "temp" ? "Temperature is limiting" : "CO₂ or temperature is limiting" };
      const lowW = wordsFrom(s, d, "lowLabel");
      const highW = wordsFrom(s, d, "highLabel");
      const lowFinal: Words = lowW.mode === "text" && !lowW.text.trim() ? { text: limitWords.low, mode: "text" } : lowW;
      const highFinal: Words = highW.mode === "text" && !highW.text.trim() ? { text: limitWords.high, mode: "text" } : highW;
      const firstPage = pageOf[0];
      if (firstPage?.length) {
        const risePt = firstPage[Math.floor(firstPage.length * 0.3)];
        placeAt(lowFinal, [[risePt.x + 8, risePt.y - 10, "start"], [risePt.x - 8, risePt.y + panel.size + 6, "end"], [risePt.x + 12, risePt.y + panel.size, "start"]]);
        const topPt = pageOf.reduce((best, pg) => { const cand = pg[Math.floor(pg.length * 0.8)]; return cand && (!best || cand.y < best.y) ? cand : best; }, firstPage[0]);
        placeAt(highFinal, [[topPt.x, topPt.y - 10, "middle"], [topPt.x, topPt.y + panel.size + 6, "middle"]]);
      }
    }
    if (boolVal(s.letters, false) && pageOf.length) {
      const firstPage = pageOf[0];
      const risePt = firstPage[Math.floor(firstPage.length * 0.35)];
      if (risePt) lettered.push({ at: risePt, text: "A" });
      drawn.forEach((_i, kk) => {
        const pg = pageOf[kk];
        if (!pg?.length) return;
        const plateau = pg[Math.floor(pg.length * 0.85)];
        if (plateau) lettered.push({ at: plateau, text: String.fromCharCode(66 + kk) });
      });
    }
  }
  if (graph === "temperature" && drawn.length) {
    const seenPk: number[] = [];
    drawn.forEach((_i, kk) => {
      const pts = data[kk];
      if (!pts?.length) return;
      const top = pts.reduce((a, bb) => (bb.y > a.y ? bb : a));
      if (top.x < box.x0 || top.x > box.x1 || top.y < box.y0 || top.y > box.y1) return;
      const p = panel.pix(top);
      if (seenPk.some((x) => Math.abs(x - p.x) < 0.5)) return;
      seenPk.push(p.x);
      if (boolVal(s.markOpt, true)) {
        panel.guides.push(seg(p.x, p.y, p.x, panel.axisY, pal.ink, { width: 1.4, dash: "6 4", opacity: 0.7 }));
        panel.dotPx(p, pal.ink, 5);
        placeAt(wordsFrom(s, d, "optLabel"), [[p.x, p.y - 12, "middle"], [p.x + 10, p.y + panel.size, "start"], [p.x - 10, p.y + panel.size, "end"]]);
      }
    });
    if (boolVal(s.letters, false) && pageOf[0]?.length) {
      const pg = pageOf[0];
      const topP = pg.reduce((a, bb) => (bb.y < a.y ? bb : a), pg[0]);
      const halfPt = (dir: number) => {
        const cand = pg.filter((p) => (p.x - topP.x) * dir > 0);
        const targetY = topP.y + (panel.axisY - topP.y) * 0.5;
        return cand.reduce<Pt | null>((bestP, p) => (!bestP || Math.abs(p.y - targetY) < Math.abs(bestP.y - targetY) ? p : bestP), null);
      };
      [halfPt(-1), topP, halfPt(1)].forEach((p, kk) => { if (p) lettered.push({ at: p, text: String.fromCharCode(65 + kk) }); });
    }
  }
  for (const lt of lettered) {
    panel.points.push(circEl(lt.at.x, lt.at.y, 5.2, knockoutFill(pal), null), circEl(lt.at.x, lt.at.y, 4, pal.ink, null));
    extra += txt(lt.at.x + 8, lt.at.y - 8, lt.text, panel.size, pal, { anchor: "start", bold: true });
  }
  // dark shading after lights off
  if ((graph === "chamber" || twoAxes) && offAt !== undefined && offAt > box.x0 && offAt < Math.min(box.x1, minutes)) {
    const fromX = panel.pix({ x: offAt, y: box.y0 }).x;
    const toX = panel.pix({ x: Math.min(box.x1, minutes), y: box.y0 }).x;
    panel.under.push(rectEl(fromX, panel.gridTop, Math.max(0, toX - fromX), panel.plotH, pal.ink, null, { fillOpacity: 0.12 }));
    const yTxt = panel.gridTop + panel.size + 4;
    if (fromX - (panel.ox + panel.L) > estW("Light", panel.size) + 12) extra += txt((panel.ox + panel.L + fromX) / 2, yTxt, "Light", panel.size, pal, { anchor: "middle", bold: true });
    if (toX - fromX > estW("Dark", panel.size) + 12) extra += txt((fromX + toX) / 2, yTxt, "Dark", panel.size, pal, { anchor: "middle", bold: true });
  }
  if (twoAxes) {
    const x = panel.xEnd;
    let r2 = seg(x, panel.gridTop, x, panel.gridBottom, pal.ink, { width: 2 });
    if (numbered) {
      const ye = ([1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1) || 1;
      const blocks = Math.round((box.y1 - box.y0) / (box.yStep || 1));
      for (let j = 0; j <= blocks; j += ye) {
        const yy = panel.gridBottom - (j * panel.plotH) / Math.max(blocks, 1);
        r2 += txt(x + 6, yy + 4, fmtN(y2start + j * y2step), 11, pal, { anchor: "start", bold: true });
      }
    }
    const y2w = wordsFrom(s, d, "y2Title");
    if (showsW(y2w)) {
      if (y2w.mode === "blank") r2 += seg(x + 42, panel.oy + panel.ch / 2 - 60, x + 42, panel.oy + panel.ch / 2 + 60, pal.ink, { width: 1.5 });
      else r2 += txt(x + 46, panel.oy + panel.ch / 2, y2w.text, panel.size * 1.1, pal, { anchor: "middle", bold: true, rotate: true });
    }
    extra += r2;
  }
  const keyCount = gases ? (against ? 0 : drawn.length && data.length > 1 ? 2 : 0) : drawn.length;
  if (keyCount > 1 || (gases && !against && data.length > 1)) {
    const keyNames = gases ? ["CO₂", "O₂"] : drawn.map((i) => curveName(i));
    const styleIdxs = gases ? [0, 1] : drawn;
    let kx = panel.ox + panel.L;
    const totalW = keyNames.reduce((sum, nm) => sum + 36 + estW(nm, panel.size), 0) + (keyNames.length - 1) * 24;
    kx = clamp(panel.ox + panel.cw / 2 - totalW / 2, panel.ox + 6, panel.xEnd);
    const ky = Math.min(panel.oy + panel.ch - 8, panel.gridBottom + (numbered ? 44 : 32));
    keyNames.forEach((nm, kk) => {
      const si = styleIdxs[kk] ?? kk;
      const paint = colorOn ? seriesPaint(pal, si) : pal.ink;
      if (pointsMode !== "only") extra += seg(kx, ky, kx + 30, ky, paint, { width: 2.6, dash: dashes[si] });
      if (pointsMode !== "none") {
        const marker = markers[si] ?? "circle";
        if (marker === "circle") extra += circEl(kx + 15, ky, 5.7, knockoutFill(pal), null) + circEl(kx + 15, ky, 4.5, paint, null);
        else if (marker === "square") extra += rectEl(kx + 15 - 4.5, ky - 4.5, 9, 9, knockoutFill(pal), paint, { width: 2 });
        else {
          const triPts2: Pt[] = [{ x: kx + 15, y: ky - 5.6 }, { x: kx + 20.2, y: ky + 3.8 }, { x: kx + 9.8, y: ky + 3.8 }];
          extra += polyEl(haloPoly(triPts2, 1.2), knockoutFill(pal), null) + polyEl(triPts2, paint, null);
        }
      }
      extra += txt(kx + 36, ky + panel.size * 0.35, nm, panel.size, pal, { anchor: "start", bold: true });
      kx += 36 + estW(nm, panel.size) + 24;
    });
  }
  return panel.finish() + extra;
};
// ================= Punnett Square =================
type Allele = { base: string; sub: string; sup: string; chromosome?: "X" | "Y" };
type Genotype = Allele[][];
const punAlleleId = (a: Allele): string => a.base + (a.sub ? (a.sub.length > 1 ? `_{${a.sub}}` : `_${a.sub}`) : "") + (a.sup ? (a.sup.length > 1 ? `^{${a.sup}}` : `^${a.sup}`) : "");
const punIsY = (a: Allele): boolean => a.chromosome === "Y";
const punIsUpper = (c: string): boolean => c !== c.toLowerCase() || /^\d/.test(c);
const punIsTop = (a: Allele): boolean => (a.chromosome === "X" ? punIsUpper(a.sup) : !punIsY(a) && punIsUpper(a.base));
const punLetters = (a: Allele): string => (a.chromosome === "X" ? a.sup : a.base + a.sub + a.sup);
const punRankKey = (a: Allele): string => (punIsY(a) ? "2" : (punIsTop(a) ? "0" : "1") + a.sup.toLowerCase() + a.sup + a.sub + a.base);
const punByRank = (a: Allele, b: Allele): number => (punRankKey(a) < punRankKey(b) ? -1 : punRankKey(a) > punRankKey(b) ? 1 : 0);
const punSort = (arr: Allele[]): Allele[] => [...arr].sort(punByRank);
const punSame = (a: Allele, b: Allele): boolean => a.base === b.base && a.sub === b.sub && a.sup === b.sup && a.chromosome === b.chromosome;
const punFemale = (g: Genotype): boolean => !g.some((gene) => gene.some(punIsY));
const SUPER_MAP = (() => {
  const m = new Map<string, string>();
  [..."ᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂ"].forEach((c, i) => m.set(c, "ABDEGHIJKLMNOPRTUVW"[i]));
  [..."ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ"].forEach((c, i) => m.set(c, "abcdefghijklmnoprstuvwxyz"[i]));
  [..."⁰¹²³⁴⁵⁶⁷⁸⁹"].forEach((c, i) => m.set(c, String(i)));
  m.set("⁺", "+");
  return m;
})();
const SUB_MAP2 = (() => {
  const m = new Map<string, string>();
  [..."₀₁₂₃₄₅₆₇₈₉"].forEach((c, i) => m.set(c, String(i)));
  [..."ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ"].forEach((c, i) => m.set(c, "aehijklmnoprstuvx"[i]));
  m.set("₊", "+");
  return m;
})();
function punClean(text: string): string {
  let out = "";
  for (const c of text.normalize("NFC")) {
    const sup = SUPER_MAP.get(c);
    const sub = SUB_MAP2.get(c);
    if (sup) out += `^${sup}`;
    else if (sub) out += `_${sub}`;
    else if (!/[\s,;()[\]]/.test(c)) out += c;
  }
  return out;
}
function punReadScript(s: string, i: number): { text: string; next: number } | undefined {
  if (s[i + 1] === "{") {
    const end = s.indexOf("}", i + 2);
    if (end < 0 || end === i + 2) return undefined;
    return { text: s.slice(i + 2, end), next: end + 1 };
  }
  return s[i + 1] && /[A-Za-z0-9+]/.test(s[i + 1]) ? { text: s[i + 1], next: i + 2 } : undefined;
}
function punReadAlleles(typed: string, cross: string, dominance: string): Allele[] | null {
  const s = punClean(typed);
  if (!s) return null;
  const alleles: Allele[] = [];
  const gene = s[0].toLowerCase();
  const implicit = cross === "x-linked" || dominance !== "complete";
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!/[A-Za-z]/.test(c)) return null;
    if (cross === "x-linked" && c !== "X" && c !== "Y") return null;
    const a: Allele = cross === "x-linked" ? { base: c, sub: "", sup: "", chromosome: c as "X" | "Y" } : { base: c, sub: "", sup: "" };
    i++;
    while ((s[i] === "^" && !a.sup) || (s[i] === "_" && !a.sub)) {
      const read = punReadScript(s, i);
      if (!read) return null;
      if (s[i] === "^") a.sup = read.text; else a.sub = read.text;
      i = read.next;
    }
    if (!a.sub && !a.sup && implicit && c !== "Y" && s[i] && /[A-Za-z0-9+]/.test(s[i])) {
      const next = s[i];
      const starts = cross === "x-linked" ? next === "X" || next === "Y" : next.toLowerCase() === gene;
      if (!starts) {
        if (cross !== "x-linked" && /\d/.test(next)) a.sub = next;
        else a.sup = next;
        i++;
      }
    }
    alleles.push(a);
  }
  return alleles;
}
const punGeneOf = (a: Allele, cross: string): string => (cross === "x-linked" ? "X" : a.base.toLowerCase());
function punReadParent(typed: string, cross: string, dominance: string, order?: string[]): Genotype | null {
  const alleles = punReadAlleles(typed, cross, dominance);
  if (!alleles) return null;
  if (cross === "x-linked") {
    const xs = alleles.filter((a) => a.chromosome === "X");
    const ys = alleles.filter(punIsY);
    if (alleles.some((a) => punIsY(a) && (a.sup || a.sub))) return null;
    if (alleles.some((a) => a.sub)) return null;
    if (xs.some((a) => !a.sup)) return null;
    if (xs.length + ys.length !== 2 || ys.length > 1) return null;
    return [punSort(alleles)];
  }
  if (dominance === "complete" && alleles.some((a) => a.sup || a.sub)) return null;
  const genes = new Map<string, Allele[]>();
  for (const a of alleles) {
    const k = punGeneOf(a, cross);
    genes.set(k, [...(genes.get(k) ?? []), a]);
  }
  const wanted = cross === "dihybrid" ? 2 : 1;
  if (genes.size !== wanted) return null;
  for (const [, gv] of genes) if (gv.length !== 2) return null;
  const keys = order ?? [...genes.keys()];
  if (keys.length !== genes.size || keys.some((k) => !genes.has(k))) return null;
  return keys.map((k) => punSort(genes.get(k) ?? []));
}
type PunParsed = { cross: string; dominance: string; parents: [Genotype, Genotype] };
function punParseCross(text: string, crossIn: string, dominanceIn: string): PunParsed | null {
  const cross = crossIn;
  const dominance = cross === "dihybrid" ? "complete" : dominanceIn;
  const t = text.trim();
  if (!t) return null;
  const readBoth = (aa: string, bb: string): PunParsed | null => {
    const first = punReadParent(aa, cross, dominance);
    if (!first) return null;
    const order = cross === "x-linked" ? undefined : first.map((gene) => punGeneOf(gene[0], cross));
    const second = punReadParent(bb, cross, dominance, order);
    if (!second) return null;
    const parents: [Genotype, Genotype] = [first, second];
    if (cross === "x-linked" && punFemale(parents[0]) === punFemale(parents[1])) return null;
    if (dominance === "complete") {
      for (let gi = 0; gi < parents[0].length; gi++) {
        const kinds = new Set(parents.flatMap((p) => p[gi]).filter((x) => !punIsY(x)).map((x) => punLetters(x).toLowerCase()));
        if (kinds.size > 1) return null;
      }
    }
    return { cross, dominance, parents };
  };
  const parts = t.split(/\s*[×✕✖*]\s*|\s+[xX]\s+/).filter((p) => p.trim());
  if (parts.length === 2) return readBoth(parts[0], parts[1]);
  if (parts.length > 2) return null;
  for (let i = 1; i < t.length - 1; i++) {
    if (t[i] !== "x" && t[i] !== "X") continue;
    const both = readBoth(t.slice(0, i), t.slice(i + 1));
    if (both) return both;
  }
  return null;
}
const punGametes = (g: Genotype): Allele[][] => g.reduce<Allele[][]>((made, gene) => made.flatMap((gam) => gene.map((a) => [...gam, a])), [[]]);
const punOffspring = (a: Allele[], b: Allele[]): Genotype => a.map((allele, i) => punSort([allele, b[i]]));
function punShownAlleles(gene: Allele[], dominance: string): Allele[] {
  const hides = (top: Allele, low: Allele): boolean => {
    if (!punIsTop(top) || punIsTop(low) || punIsY(low)) return false;
    return dominance === "complete" || punLetters(top).toLowerCase() !== punLetters(low).toLowerCase();
  };
  const distinct = punSort(gene.filter((a) => !punIsY(a))).filter((a, i, all) => i === all.findIndex((b) => punSame(a, b)));
  return distinct.filter((low) => !distinct.some((top) => hides(top, low)));
}
const punGeneClass = (gene: Allele[], dominance: string): string => punShownAlleles(gene, dominance).map(punAlleleId).join("+");
const punPhenoKey = (g: Genotype, dominance: string): string => g.map((gene) => punGeneClass(gene, dominance)).join(" ");
const punGenoKey = (g: Genotype): string => g.flat().map(punAlleleId).join("");
function punGeneClasses(sq: { parents: [Genotype, Genotype]; cells: Genotype[][]; dominance: string }): Array<Array<{ key: string; alleles: Allele[]; hides: boolean }>> {
  const all = punSort(sq.parents.flat(2)).filter((a, i, list) => i === list.findIndex((b) => punSame(a, b)));
  const rank = (a: Allele) => all.findIndex((b) => punSame(a, b));
  return sq.parents[0].map((_, gi) => {
    const seen = new Map<string, { key: string; alleles: Allele[]; hides: boolean }>();
    const everyAllele = sq.parents.flatMap((p) => p[gi]).filter((a) => !punIsY(a));
    const hidesOf = (alleles: Allele[]): boolean => alleles.length === 1 && everyAllele.some((low) => {
      const top = alleles[0];
      if (!punIsTop(top) || punIsTop(low) || punIsY(low)) return false;
      return sq.dominance === "complete" || punLetters(top).toLowerCase() !== punLetters(low).toLowerCase();
    });
    for (const cell of sq.cells.flat()) {
      const alleles = punShownAlleles(cell[gi], sq.dominance);
      const key = alleles.map(punAlleleId).join("+");
      if (!seen.has(key)) seen.set(key, { key, alleles, hides: hidesOf(alleles) });
    }
    for (const p of sq.parents) {
      const alleles = punShownAlleles(p[gi], sq.dominance);
      const key = alleles.map(punAlleleId).join("+");
      if (!seen.has(key)) seen.set(key, { key, alleles, hides: hidesOf(alleles) });
    }
    const cmp = (a: number[], b: number[]) => { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; };
    return [...seen.values()].sort((a, b) => cmp(a.alleles.map(rank), b.alleles.map(rank)));
  });
}
const punDispAllele = (a: Allele): string => {
  const sup = a.sup ? [...a.sup].map((c) => SUPS_MAP[c] ?? c).join("") : "";
  const sub = a.sub ? [...a.sub].map((c) => SUBS_MAP[c] ?? c).join("") : "";
  return a.base + sub + sup;
};
const punDispGenotype = (g: Genotype): string => g.flat().map(punDispAllele).join("");
const punDispAlleles = (arr: Allele[]): string => arr.map(punDispAllele).join("");
const punUnnamed = (sqCross: string, cls: { alleles: Allele[]; hides: boolean }): string => {
  if (cls.alleles.length !== 1) return punDispAlleles(cls.alleles);
  if (cls.hides) return `${punDispAllele(cls.alleles[0])}_`;
  return sqCross === "x-linked" ? punDispAlleles(cls.alleles) : punDispAlleles([cls.alleles[0], cls.alleles[0]]);
};
function punReadNames(names: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const pair of names.split(";")) {
    const at = pair.indexOf(":");
    if (at > 0) map.set(pair.slice(0, at), pair.slice(at + 1).slice(0, 40));
  }
  return map;
}
const punGcd = (a: number, b: number): number => (b ? punGcd(b, a % b) : a);
const punDefaults: Record<string, unknown> = {
  cross: "monohybrid", dominance: "complete", parents: "Tt × Tt", names: "T:tall;t:short",
  parentLabels: "genotype", parentGenotypes: "shown", gametes: "shown", cells: "filled", blanks: 0,
  cellNames: false, shade: "", genotypeRatio: "shown", phenotypeRatio: "shown", form: "ratio",
  labelSize: "medium", titleMode: "none", title: "", question: "",
};
const PUN_STARTING: Record<string, { parents: string; names: string }> = {
  monohybrid: { parents: "Tt × Tt", names: "T:tall;t:short" },
  dihybrid: { parents: "RrYy × RrYy", names: "R:round;r:wrinkled;Y:yellow;y:green" },
  "x-linked": { parents: "X^H X^h × X^H Y", names: "X^H:unaffected;X^h:hemophilia" },
};
function punStartingCross(cross: string, dominance: string): { parents: string; names: string } {
  if (cross === "monohybrid") {
    if (dominance === "incomplete") return { parents: "C^R C^W × C^R C^W", names: "C^R:red;C^R+C^W:pink;C^W:white" };
    if (dominance === "codominance") return { parents: "I^A i × I^B i", names: "I^A:type A;I^A+I^B:type AB;I^B:type B;i:type O" };
    return PUN_STARTING.monohybrid;
  }
  if (cross === "x-linked" && dominance !== "complete") return { parents: "X^B X^O × X^O Y", names: "X^B:black;X^B+X^O:tortoiseshell;X^O:orange" };
  return PUN_STARTING[cross] ?? PUN_STARTING.monohybrid;
}
function punTallyChunks<T>(tallies: Array<{ count: number; value: T }>, disp: (t: { count: number; value: T }) => string, form: string): string[] {
  const total = tallies.reduce((sum, t) => sum + t.count, 0);
  if (!total) return [];
  if (tallies.length === 1) return [`${form === "percent" ? "100% " : "all "}${disp(tallies[0])}`];
  const d0 = tallies.map((t) => t.count).reduce(punGcd, 0) || 1;
  return tallies.map((t, i) => {
    const amount = form === "ratio" ? String(t.count / d0) : form === "percent" ? `${Math.round((t.count / total) * 10000) / 100}%` : (() => { const dd = punGcd(t.count, total) || 1; return `${t.count / dd}/${total / dd}`; })();
    const last = i === tallies.length - 1;
    return `${amount} ${disp(t)}${last ? "" : form === "ratio" ? " :" : ","}`;
  });
}
const punRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const cross = oneOf(s.cross, ["monohybrid", "dihybrid", "x-linked"] as const, "monohybrid");
  let dominance = oneOf(s.dominance, ["complete", "incomplete", "codominance"] as const, "complete");
  if (cross === "dihybrid") dominance = "complete";
  const parentsStr = strVal(s.parents, "Tt × Tt", 400);
  let parsed = punParseCross(parentsStr, cross, dominance);
  if (!parsed) {
    const st = punStartingCross(cross, dominance);
    parsed = punParseCross(st.parents, cross, dominance) ?? punParseCross("Tt × Tt", "monohybrid", "complete");
  }
  if (!parsed) return txt(WIn / 2, HIn / 2, "Tt × Tt", 16, pal, { anchor: "middle" });
  const top = punGametes(parsed.parents[0]);
  const side = punGametes(parsed.parents[1]);
  const cells: Genotype[][] = side.map((sd) => top.map((tp) => punOffspring(tp, sd)));
  const sq = { ...parsed, top, side, cells };
  const n = top.length;
  const names = punReadNames(strVal(s.names, (punDefaults.names as string), 400));
  const classes = punGeneClasses(sq);
  const phenoRuns = (shown: Allele[][]): string => {
    const parts = shown.map((alleles, gi) => {
      const key = alleles.map(punAlleleId).join("+");
      const nm = names.get(key)?.trim();
      return nm ? { named: true, t: nm } : { named: false, t: punUnnamed(sq.cross, classes[gi].find((c) => c.key === key) ?? { alleles, hides: false }) };
    });
    return parts.flatMap((p, gi) => (gi && (p.named || parts[gi - 1].named) ? [" ", p.t] : [p.t])).join("");
  };
  const kk = labelScaleOf(s.labelSize);
  const big = cross !== "dihybrid";
  const cellFont = (big ? 34 : 24) * kk;
  const gameteFont = (big ? 30 : 22) * kk;
  const parentFont = (big ? 26 : 20) * kk;
  const nameFont = (big ? 17 : 13) * kk;
  const summaryFont = 19 * kk;
  const phenoGeneText = (alleles: Allele[], gi: number): string => {
    const key = alleles.map(punAlleleId).join("+");
    const nm = names.get(key)?.trim();
    return nm ? nm : punUnnamed(sq.cross, classes[gi].find((c) => c.key === key) ?? { alleles, hides: false });
  };
  const allCellLines: string[] = [];
  cells.flat().forEach((g) => { allCellLines.push(punDispGenotype(g)); if (boolVal(s.cellNames, false)) g.forEach((gene, gi) => allCellLines.push(phenoGeneText(punShownAlleles(gene, dominance), gi))); });
  const cellTextW = Math.max(0, ...allCellLines.map((ln) => ln.length * cellFont * 0.6));
  const cellTextH = cellFont * (boolVal(s.cellNames, false) ? (cross === "dihybrid" ? 3.4 : 2.3) : 1);
  const cell = Math.ceil(Math.max((big ? 112 : 78) * kk, cellTextW + 22 * kk, cellTextH + 34 * kk));
  const gameteCol = Math.ceil(Math.max(gameteFont * 1.2, ...side.map((g) => punDispAlleles(g).length * gameteFont * 0.6)) + 16 * kk);
  const gameteRow = Math.ceil(gameteFont * 1.55);
  const parentLabels = oneOf(s.parentLabels, ["genotype", "sex", "mother", "none"] as const, "genotype");
  const showParents = parentLabels !== "none";
  const parentRow = showParents ? Math.ceil(parentFont * 1.7) : 0;
  const sexOf = (i: number): number => (cross === "x-linked" ? (punFemale(sq.parents[i]) ? 0 : 1) : i);
  const prefixOf = (i: number): string => parentLabels === "sex" ? `${sexOf(i) ? "♂" : "♀"} ` : parentLabels === "mother" ? `${sexOf(i) ? "Father" : "Mother"} ` : "";
  const blankParents = oneOf(s.parentGenotypes, ["shown", "blank"] as const, "shown") === "blank";
  const parentText = (i: number): string => prefixOf(i) + (blankParents ? "" : punDispGenotype(sq.parents[i]));
  const parentW1 = (parentText(1).length * parentFont * 0.6) + (blankParents ? 64 * kk : 0);
  const sideW = showParents ? Math.ceil(parentW1 + 8 * kk) : 0;
  const blockW = sideW + gameteCol + n * cell;
  const wrapW = Math.max(blockW, 520 * kk);
  // summary lines (plain disp strings)
  const form = oneOf(s.form, ["ratio", "percent", "fraction"] as const, "ratio");
  const genoTallies = (() => {
    const all = punSort(sq.parents.flat(2)).filter((a, i, list) => i === list.findIndex((b) => punSame(a, b)));
    const rank = (a: Allele) => all.findIndex((b) => punSame(a, b));
    const cmp = (a: number[], b: number[]) => { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; };
    const map = new Map<string, { value: Genotype; count: number }>();
    for (const g of cells.flat()) { const key = punGenoKey(g); const t = map.get(key) ?? { value: g, count: 0 }; t.count++; map.set(key, t); }
    return [...map.values()].sort((a, b) => cmp([punFemale(a.value) ? 0 : 1, ...a.value.flat().map(rank)], [punFemale(b.value) ? 0 : 1, ...b.value.flat().map(rank)]));
  })();
  const phenoTalliesOf = (list: Genotype[]) => {
    const all = punSort(sq.parents.flat(2)).filter((a, i, lst) => i === lst.findIndex((b) => punSame(a, b)));
    const rank = (a: Allele) => all.findIndex((b) => punSame(a, b));
    const cmp = (a: number[], b: number[]) => { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; };
    const map = new Map<string, { value: Allele[][]; count: number }>();
    for (const g of list) {
      const key = punPhenoKey(g, dominance);
      const t = map.get(key) ?? { value: g.map((gene) => punShownAlleles(gene, dominance)), count: 0 };
      t.count++; map.set(key, t);
    }
    return [...map.values()].sort((a, b) => cmp(a.value.flatMap((gene) => [...gene.map(rank), -1]), b.value.flatMap((gene) => [...gene.map(rank), -1])));
  };
  type SumLine = { heading: string; content: string[]; blank: boolean };
  const sumLines: SumLine[] = [];
  const noteLine = (line: SumLine, mode: string) => { if (mode !== "none") sumLines.push({ ...line, blank: mode === "blank" }); };
  noteLine({ heading: form === "ratio" ? "Genotype ratio:" : "Genotypes:", content: punTallyChunks(genoTallies, (t) => punDispGenotype(t.value), form), blank: false }, oneOf(s.genotypeRatio, ["shown", "blank", "none"] as const, "shown"));
  const phenoMode = oneOf(s.phenotypeRatio, ["shown", "blank", "none"] as const, "shown");
  if (sq.cross === "x-linked") {
    const all = cells.flat();
    noteLine({ heading: "Daughters:", content: punTallyChunks(phenoTalliesOf(all.filter(punFemale)), (t) => phenoRuns(t.value), form), blank: false }, phenoMode);
    noteLine({ heading: "Sons:", content: punTallyChunks(phenoTalliesOf(all.filter((g) => !punFemale(g))), (t) => phenoRuns(t.value), form), blank: false }, phenoMode);
  } else {
    noteLine({ heading: form === "ratio" ? "Phenotype ratio:" : "Phenotypes:", content: punTallyChunks(phenoTalliesOf(cells.flat()), (t) => phenoRuns(t.value), form), blank: false }, phenoMode);
  }
  const summaryTextW = Math.max(0, ...sumLines.map((ln) => estW(`${ln.heading} ${ln.content.join(" ")}`, summaryFont)));
  const shadeStr = strVal(s.shade, "", 60);
  const phenoKeysOrdered: string[] = [];
  { const seen = new Set<string>(); for (const t of phenoTalliesOf(cells.flat())) { const key = t.value.map((gene) => gene.map(punAlleleId).join("+")).join(" "); if (!seen.has(key)) { seen.add(key); phenoKeysOrdered.push(key); } } }
  const PATTERNS = ["gray", "hatch", "dots", "cross"] as const;
  const shades = new Map<string, string>();
  if (shadeStr === "each") phenoKeysOrdered.forEach((key, i) => shades.set(key, i === phenoKeysOrdered.length - 1 && phenoKeysOrdered.length > 1 ? "white" : PATTERNS[i % PATTERNS.length]));
  else if (shadeStr && phenoKeysOrdered.includes(shadeStr)) shades.set(shadeStr, "gray");
  const blanksMask = Math.round(numVal(s.blanks, 0, 0, 65535)) & (2 ** (n * n) - 1);
  const cellsMode = oneOf(s.cells, ["filled", "blank", "some"] as const, "filled");
  const isBlankCell = (r: number, c: number) => cellsMode === "blank" || (cellsMode === "some" && (blanksMask & (1 << (r * n + c))) !== 0);
  const titleText = oneOf(s.titleMode, ["none", "text"] as const, "none") === "text" ? strVal(s.title, "", 400).trim() : "";
  const questionText = strVal(s.question, "", 300).trim();
  const titleLines = titleText ? wrapWords(titleText, 22 * kk, wrapW, (t, sz) => estW(t, sz)) : [];
  const questionLines = questionText ? wrapWords(questionText, summaryFont, wrapW, (t, sz) => estW(t, sz)) : [];
  const keyKinds = phenoTalliesOf(cells.flat()).filter((t) => shades.has(t.value.map((gene) => gene.map(punAlleleId).join("+")).join(" ")));
  const keySize = 17 * kk;
  const swatch = Math.round(22 * kk);
  const width = Math.ceil(Math.max(blockW, summaryTextW, titleLines.length ? Math.max(...titleLines.map((l) => estW(l, 22 * kk))) : 0, questionLines.length ? Math.max(...questionLines.map((l) => estW(l, summaryFont))) : 0, 280 * kk));
  let y = 0;
  let inner = "";
  const ink = pal.ink;
  for (const ln of titleLines) { y += 22 * kk * 1.05; inner += txt(width / 2, y, ln, 22 * kk, pal, { anchor: "middle", bold: true }); y += 22 * kk * 0.3; }
  if (titleLines.length) y += 8 * kk;
  for (const ln of questionLines) { y += summaryFont * 1.05; inner += txt(0, y, ln, summaryFont, pal, { anchor: "start" }); y += summaryFont * 0.32; }
  if (titleLines.length || questionLines.length) y += 18 * kk;
  const bx = (width - blockW) / 2;
  const gx = bx + sideW + gameteCol;
  const gy = y + parentRow + gameteRow;
  const gridW = n * cell;
  const drawPattern = (x: number, yy: number, pat: string): string => {
    let o = "";
    if (pat === "gray") o += rectEl(x, yy, cell, cell, ink, null, { fillOpacity: 0.18 });
    else if (pat === "hatch" || pat === "cross") {
      for (let c = -cell; c < cell * 2; c += 9) {
        const pts: Pt[] = [];
        const x1 = x + Math.max(0, c), y1 = yy + (c < 0 ? -c : 0);
        const x2 = x + Math.min(cell, c + cell), y2 = yy + cell - (c + cell > cell ? c + cell - cell : 0);
        void x1; void y1; void x2; void y2;
        // diagonal segment clipped to the cell rect (x+y = x+yy+c..): param along the line
        const pA: Pt = { x: x + Math.max(0, c), y: yy + Math.max(0, -c) };
        const pB: Pt = { x: x + Math.min(cell, c + cell), y: yy + Math.min(cell, cell - c) };
        if (pA.x < pB.x && pA.y < pB.y) pts.push(pA, pB);
        if (pts.length === 2) o += seg(pts[0].x, pts[0].y, pts[1].x, pts[1].y, ink, { width: 1.2, opacity: 0.55 });
        if (pat === "cross") {
          const qA: Pt = { x: x + Math.max(0, c), y: yy + Math.min(cell, cell - c) };
          const qB: Pt = { x: x + Math.min(cell, c + cell), y: yy + Math.max(0, -c) };
          if (qA.x < qB.x && qA.y > qB.y) o += seg(qA.x, qA.y, qB.x, qB.y, ink, { width: 1.2, opacity: 0.55 });
        }
      }
    } else if (pat === "dots") {
      for (let dx = 4.5; dx < cell; dx += 9) for (let dy = 4.5; dy < cell; dy += 9) o += circEl(x + dx, yy + dy, 1.6, ink, null, { opacity: 0.7 });
    }
    return o;
  };
  if (showParents) {
    const base = y + parentFont;
    const runs0 = parentText(0);
    if (blankParents) {
      const w0 = runs0.length * parentFont * 0.6 + 64 * kk;
      const start0 = gx + gridW / 2 - w0 / 2;
      if (runs0) inner += txt(start0, base, runs0, parentFont, pal, { anchor: "start", bold: true });
      inner += seg(start0 + w0 - 64 * kk, base + 2, start0 + w0, base + 2, ink, { width: 1.3 });
    } else inner += txt(gx + gridW / 2, base, runs0, parentFont, pal, { anchor: "middle", bold: true });
    const sideBase = gy + gridW / 2 + parentFont * 0.35;
    const start1 = gx - gameteCol - 6 * kk - parentText(1).length * parentFont * 0.6 - (blankParents ? 64 * kk : 0);
    inner += txt(Math.max(0, start1), sideBase, parentText(1), parentFont, pal, { anchor: "start", bold: true });
    if (blankParents) inner += seg(Math.max(0, start1) + parentText(1).length * parentFont * 0.6, sideBase + 2, Math.max(0, start1) + parentText(1).length * parentFont * 0.6 + 64 * kk, sideBase + 2, ink, { width: 1.3 });
  }
  const gameteBlank = oneOf(s.gametes, ["shown", "blank"] as const, "shown") === "blank";
  top.forEach((g, c) => {
    const x = gx + c * cell + cell / 2;
    const base = gy - gameteRow * 0.38;
    if (gameteBlank) inner += seg(x - Math.min(cell * 0.6, gameteFont * 2), base, x + Math.min(cell * 0.6, gameteFont * 2), base, ink, { width: 1.3 });
    else inner += txt(x, base, punDispAlleles(g), gameteFont, pal, { anchor: "middle", bold: true, serif: true, italic: true });
  });
  side.forEach((g, r) => {
    const x = gx - gameteCol / 2;
    const mid = gy + r * cell + cell / 2;
    if (gameteBlank) inner += seg(x - gameteCol / 3, mid + gameteFont * 0.4, x + gameteCol / 3, mid + gameteFont * 0.4, ink, { width: 1.3 });
    else inner += txt(x, mid + gameteFont * 0.35, punDispAlleles(g), gameteFont, pal, { anchor: "middle", bold: true, serif: true, italic: true });
  });
  // cell fills first, then grid, then text
  let fills = "";
  cells.forEach((row, r) => row.forEach((g, c) => {
    if (isBlankCell(r, c)) return;
    const fill = shades.get(punPhenoKey(g, dominance));
    if (fill && fill !== "white") fills += drawPattern(gx + c * cell, gy + r * cell, fill);
  }));
  inner += fills;
  let gridStr = "";
  for (let i = 1; i < n; i++) {
    gridStr += seg(gx + i * cell, gy, gx + i * cell, gy + gridW, ink, { width: 1.5 });
    gridStr += seg(gx, gy + i * cell, gx + gridW, gy + i * cell, ink, { width: 1.5 });
  }
  gridStr += rectEl(gx, gy, gridW, gridW, null, ink, { width: 2.5 });
  inner += gridStr;
  cells.forEach((row, r) => row.forEach((g, c) => {
    if (isBlankCell(r, c)) return;
    const cx = gx + c * cell + cell / 2;
    const lines: Array<{ t: string; size: number }> = [{ t: punDispGenotype(g), size: cellFont }];
    if (boolVal(s.cellNames, false)) g.forEach((gene, gi) => lines.push({ t: phenoGeneText(punShownAlleles(gene, dominance), gi), size: nameFont }));
    const hgt = lines.reduce((sum, l, i) => sum + l.size * (i ? 1.3 : 0.72), 0);
    let base = gy + r * cell + cell / 2 - hgt / 2 + lines[0].size * 0.72;
    lines.forEach((l, i) => {
      if (i) base += l.size * 1.3;
      inner += txt(cx, base, l.t, l.size, pal, { anchor: "middle", bold: true, serif: true, italic: l.size === cellFont });
    });
  }));
  y = gy + gridW;
  if (keyKinds.length) {
    y += 18 * kk;
    const rowH = Math.max(swatch, keySize * 1.2);
    let x = Math.max(0, Math.min(gx, width - 200));
    let rowTop = y;
    const startX = x;
    keyKinds.forEach((t) => {
      const key = t.value.map((gene) => gene.map(punAlleleId).join("+")).join(" ");
      const pat = shades.get(key) ?? "gray";
      const label = phenoRuns(t.value);
      const wItem = swatch + 8 * kk + label.length * keySize * 0.56;
      if (x > startX && x + wItem > width) { x = startX; rowTop += rowH + 8 * kk; }
      inner += rectEl(x, rowTop + (rowH - swatch) / 2, swatch, swatch, pat === "gray" ? ink : knockoutFill(pal), ink, { width: 1.3, fillOpacity: pat === "gray" ? 0.18 : undefined });
      if (pat !== "gray") {
        // mini pattern inside the swatch (explicit lines/dots)
        if (pat === "hatch" || pat === "cross") for (let lx = x - swatch; lx < x + swatch * 2; lx += 7) {
          const a: Pt = { x: Math.max(x, lx), y: rowTop + (rowH - swatch) / 2 + Math.max(0, x - lx) };
          const b2: Pt = { x: Math.min(x + swatch, lx + swatch), y: rowTop + (rowH - swatch) / 2 + Math.min(swatch, swatch - (lx - x)) };
          if (a.x < b2.x && a.y < b2.y) inner += seg(a.x, a.y, b2.x, b2.y, ink, { width: 1, opacity: 0.55 });
          if (pat === "cross") {
            const a3: Pt = { x: Math.max(x, lx), y: rowTop + (rowH - swatch) / 2 + Math.min(swatch, swatch - (lx - x)) };
            const b3: Pt = { x: Math.min(x + swatch, lx + swatch), y: rowTop + (rowH - swatch) / 2 + Math.max(0, x - lx) };
            if (a3.x < b3.x && a3.y > b3.y) inner += seg(a3.x, a3.y, b3.x, b3.y, ink, { width: 1, opacity: 0.55 });
          }
        }
        else if (pat === "dots") for (let dx = 4; dx < swatch; dx += 7) for (let dy = 4; dy < swatch; dy += 7) inner += circEl(x + dx, rowTop + (rowH - swatch) / 2 + dy, 1.4, ink, null, { opacity: 0.7 });
      }
      inner += txt(x + swatch + 8 * kk, rowTop + rowH / 2 + keySize * 0.36, label, keySize, pal, { anchor: "start" });
      x += wItem + 24 * kk;
    });
    y = rowTop + rowH;
  }
  if (sumLines.length) {
    y += 18 * kk * 0.6;
    const start = Math.max(0, Math.min(gx, width - summaryTextW));
    for (const ln of sumLines) {
      const full = ln.blank ? ln.heading : `${ln.heading} ${ln.content.join(" ")}`;
      const wrapped = ln.blank ? [ln.heading] : wrapWords(full, summaryFont, Math.max(120, width - start), (t, sz) => estW(t, sz));
      wrapped.forEach((wl) => { y += summaryFont * 1.45; inner += txt(start, y, wl, summaryFont, pal, { anchor: "start", bold: wl === wrapped[0] && ln.blank ? true : false }); });
      if (ln.blank) {
        const x1 = start + estW(ln.heading, summaryFont) + 10 * kk;
        inner += seg(x1, y + 3, Math.max(x1 + 120 * kk, width), y + 3, ink, { width: 1.3 });
      }
    }
    y += summaryFont * 0.45;
  }
  const height = Math.ceil(y) + 4;
  return framed(WIn, HIn, pal, width, height, inner, "", []);
};
// ================= Pedigree =================
type Person = { sex: string; affected: boolean; carrier: boolean; deceased: boolean; proband: boolean };
type Member = Person & { twin?: string; partner?: Person; consanguineous?: boolean; children: Member[] };
const pedPerson = (sex: string, over: Partial<Person> = {}): Person => ({ sex, affected: false, carrier: false, deceased: false, proband: false, ...over });
const pedRefKey = (path: number[], partner: boolean): string => `${path.join(".")}${partner ? "p" : ""}`;
function pedTidyFamily(root: Member): Member {
  let proband = false;
  const tidyPerson = <P extends Person>(p: P): P => {
    const keep = p.proband && !proband;
    if (keep) proband = true;
    return { ...p, proband: keep };
  };
  const tidy = (m: Member, isRoot: boolean): Member => {
    const out: Member = tidyPerson({ ...m, children: [] });
    delete out.twin;
    if (m.sex === "u" || !m.partner) {
      delete out.partner;
      delete out.consanguineous;
    } else {
      out.partner = tidyPerson(pedPerson(m.partner.sex, m.partner));
      out.children = m.children.slice(0, 9).map((c) => tidy(c, false));
      out.children.forEach((c, k) => {
        const source = m.children[k];
        const next = out.children[k + 1];
        const prev = out.children[k - 1];
        if (source.twin && next && !prev?.twin) c.twin = source.twin === "mz" && next.sex !== c.sex ? "dz" : source.twin;
      });
    }
    if (isRoot) delete out.twin;
    return out;
  };
  return tidy(root, true);
}
const PED_SEXES: Record<string, string> = { m: "m", f: "f", u: "u" };
function pedParseFamily(text: string): Member | undefined {
  let i = 0;
  const readPerson = (): (Person & { twin?: string }) | undefined => {
    const c = text[i];
    const sex = c ? PED_SEXES[c.toLowerCase()] : undefined;
    if (!sex) return undefined;
    i++;
    const p: Person & { twin?: string } = pedPerson(sex, { affected: c !== c.toLowerCase() });
    for (;;) {
      const mark = text[i];
      if (mark === "c") p.carrier = true;
      else if (mark === "d") p.deceased = true;
      else if (mark === "p") p.proband = true;
      else if (mark === "t") p.twin = "dz";
      else if (mark === "i") p.twin = "mz";
      else break;
      i++;
    }
    return p;
  };
  const readMember = (depth: number): Member | undefined => {
    if (depth > 4) return undefined;
    const p = readPerson();
    if (!p) return undefined;
    const m: Member = { ...p, children: [] };
    if (!p.twin) delete m.twin;
    if (text[i] === "-" || text[i] === ".") {
      m.consanguineous = text[i] === ".";
      i++;
      const partner = readPerson();
      if (!partner) return undefined;
      delete partner.twin;
      m.partner = partner;
      if (!m.consanguineous) delete m.consanguineous;
      if (/[1-9]/.test(text[i] ?? "")) {
        const nn = Number(text[i++]);
        for (let kk = 0; kk < nn; kk++) {
          const child = readMember(depth + 1);
          if (!child) return undefined;
          m.children.push(child);
        }
      }
    }
    return m;
  };
  const root = readMember(1);
  if (!root || i !== text.length) return undefined;
  return pedTidyFamily(root);
}
function* pedEveryone(root: Member, path: number[] = []): Generator<{ path: number[]; partner: boolean; person: Person; generation: number }> {
  const m = ((): Member => {
    let at: Member | undefined = root;
    for (const idx of path) at = at?.children[idx];
    return at as Member;
  })();
  yield { path, partner: false, person: m, generation: path.length };
  if (m.partner) yield { path, partner: true, person: m.partner, generation: path.length };
  for (let i = 0; i < m.children.length; i++) yield* pedEveryone(root, [...path, i]);
}
// genetics (possible genotypes + genotype labels; likelihood for seeded families)
const PED_MODES = ["ad", "ar", "xr", "xd", "y"] as const;
const PED_MODE_NAMES: Record<string, string> = { ad: "Autosomal dominant", ar: "Autosomal recessive", xr: "X-linked recessive", xd: "X-linked dominant", y: "Y-linked" };
const pedAuto = (mode: string): boolean => mode === "ad" || mode === "ar";
function pedGenotypesFor(mode: string, sex: string): string[] {
  if (pedAuto(mode)) return ["a0", "a1", "a2"];
  const male = mode === "y" || mode === "xr" || mode === "xd" ? ["m0", "m1"] : [];
  const female = mode === "y" ? ["f0"] : ["f0", "f1", "f2"];
  return sex === "m" ? male : sex === "f" ? female : [...male, ...female];
}
const pedCopies = (g: string): number => Number(g[1]);
const pedPhenotypeOf = (mode: string, g: string): string => {
  const nn = pedCopies(g);
  if (mode === "ad" || mode === "xd" || mode === "y") return nn > 0 ? "affected" : "unaffected";
  if (mode === "ar") return nn === 2 ? "affected" : nn === 1 ? "carrier" : "unaffected";
  if (g[0] === "m") return nn === 1 ? "affected" : "unaffected";
  return nn === 2 ? "affected" : nn === 1 ? "carrier" : "unaffected";
};
const pedFits = (mode: string, g: string, p: Person, carriersShown: boolean): boolean => {
  const ph = pedPhenotypeOf(mode, g);
  if (p.affected) return ph === "affected";
  if (carriersShown && p.carrier) return ph === "carrier";
  return ph === "unaffected" || (!carriersShown && ph === "carrier");
};
function pedInherit(mode: string, father: string, mother: string, child: string, childSex: string): number {
  const f = pedCopies(father), m = pedCopies(mother), nn = pedCopies(child);
  const sexChance = childSex === "u" && !pedAuto(mode) ? 0.5 : 1;
  if (pedAuto(mode)) {
    const pf = f / 2, pm = m / 2;
    return [(1 - pf) * (1 - pm), pf * (1 - pm) + (1 - pf) * pm, pf * pm][nn] ?? 0;
  }
  if (mode === "y") {
    if (child[0] === "f") return sexChance * (nn === 0 ? 1 : 0);
    return sexChance * (nn === f ? 1 : 0);
  }
  const pm = m / 2;
  if (child[0] === "m") return sexChance * (nn === 1 ? pm : 1 - pm);
  return sexChance * ([(1 - f) * (1 - pm), f * (1 - pm) + (1 - f) * pm, f * pm][nn] ?? 0);
}
function pedFounderChance(mode: string, g: string, q: number, sex: string): number {
  const nn = pedCopies(g);
  const sexChance = sex === "u" && !pedAuto(mode) ? 0.5 : 1;
  if (pedAuto(mode) || g[0] === "f") {
    if (mode === "y") return sexChance;
    return sexChance * ([(1 - q) ** 2, 2 * q * (1 - q), q * q][nn] ?? 0);
  }
  return sexChance * (nn === 1 ? q : 1 - q);
}
function pedFlatten(root: Member, mode: string): { people: Map<string, { person: Person; path: number[]; partner: boolean }>; couples: Array<{ father: string; mother: string; draws: string[][] }> } | undefined {
  const people = new Map<string, { person: Person; path: number[]; partner: boolean }>();
  for (const e of pedEveryone(root)) people.set(pedRefKey(e.path, e.partner), { person: e.person, path: e.path, partner: e.partner });
  const couples: Array<{ father: string; mother: string; draws: string[][] }> = [];
  let ok = true;
  const walk = (m: Member, path: number[]) => {
    if (!m.partner || !m.children.length) return;
    const me = pedRefKey(path, false);
    const them = pedRefKey(path, true);
    let father = me, mother = them;
    if (m.sex === "f" && m.partner.sex === "m") { father = them; mother = me; }
    else if (!(m.sex === "m" && m.partner.sex === "f") && !pedAuto(mode)) ok = false;
    const draws: string[][] = [];
    m.children.forEach((c, i) => {
      const key = pedRefKey([...path, i], false);
      const prev = m.children[i - 1];
      if (prev?.twin === "mz" && prev.sex === c.sex) draws[draws.length - 1].push(key);
      else draws.push([key]);
      walk(c, [...path, i]);
    });
    couples.push({ father, mother, draws });
  };
  walk(root, []);
  return ok ? { people, couples } : undefined;
}
function pedPossible(root: Member, mode: string, carriersShown: boolean): Map<string, string[]> | undefined {
  const flat = pedFlatten(root, mode);
  if (!flat) return undefined;
  const sets = new Map<string, string[]>();
  for (const [key, { person }] of flat.people) sets.set(key, pedGenotypesFor(mode, person.sex).filter((g) => pedFits(mode, g, person, carriersShown)));
  const sexOfKey = (key: string) => flat.people.get(key)?.person.sex ?? "u";
  let changed = true;
  const set = (key: string, next: string[]) => { if (next.length !== sets.get(key)?.length) { sets.set(key, next); changed = true; } };
  while (changed) {
    changed = false;
    for (const c of flat.couples) {
      for (const draw of c.draws) {
        const shared = draw.reduce((acc, k) => acc.filter((g) => sets.get(k)?.includes(g)), sets.get(draw[0]) ?? []);
        for (const k of draw) set(k, shared);
      }
      const pairs: Array<[string, string]> = [];
      for (const gf of sets.get(c.father) ?? []) for (const gm of sets.get(c.mother) ?? []) {
        const all = c.draws.every((draw) => (sets.get(draw[0]) ?? []).some((gc) => pedInherit(mode, gf, gm, gc, sexOfKey(draw[0])) > 0));
        if (all) pairs.push([gf, gm]);
      }
      set(c.father, (sets.get(c.father) ?? []).filter((g) => pairs.some((p) => p[0] === g)));
      set(c.mother, (sets.get(c.mother) ?? []).filter((g) => pairs.some((p) => p[1] === g)));
      for (const draw of c.draws) {
        const kept = (sets.get(draw[0]) ?? []).filter((gc) => pairs.some(([gf, gm]) => pedInherit(mode, gf, gm, gc, sexOfKey(draw[0])) > 0));
        for (const k of draw) set(k, kept);
      }
    }
  }
  return sets;
}
function pedLikelihood(root: Member, mode: string, carriersShown: boolean, q = 0.01): number {
  if (!pedFlatten(root, mode)) return 0;
  const pen = (p: Person, g: string): number => (pedFits(mode, g, p, carriersShown) ? 1 : 0);
  const partnerAlone = (p: Person): number => pedGenotypesFor(mode, p.sex).reduce((s, g) => s + pedFounderChance(mode, g, q, p.sex) * pen(p, g), 0);
  const below = (m: Member, g: string): number => {
    const own = pen(m, g);
    if (!own || !m.partner || !m.children.length) return own * (m.partner ? partnerAlone(m.partner) : 1);
    const partner = m.partner;
    const male = m.sex === "m" || (pedAuto(mode) && partner.sex !== "m");
    let sum = 0;
    for (const gp of pedGenotypesFor(mode, partner.sex)) {
      const w = pedFounderChance(mode, gp, q, partner.sex) * pen(partner, gp);
      if (!w) continue;
      const [gf, gm] = male ? [g, gp] : [gp, g];
      let kids = 1;
      for (let i = 0; i < m.children.length && kids; i++) {
        const c = m.children[i];
        const prev = m.children[i - 1];
        if (prev?.twin === "mz" && prev.sex === c.sex) continue;
        const next = c.twin === "mz" && m.children[i + 1]?.sex === c.sex ? m.children[i + 1] : undefined;
        let s2 = 0;
        for (const gc of pedGenotypesFor(mode, c.sex)) {
          const t = pedInherit(mode, gf, gm, gc, c.sex);
          if (t) s2 += t * below(c, gc) * (next ? below(next, gc) : 1);
        }
        kids *= s2;
      }
      sum += w * kids;
    }
    return own * sum;
  };
  return pedGenotypesFor(mode, root.sex).reduce((s, g) => s + pedFounderChance(mode, g, q, root.sex) * below(root, g), 0);
}
function pedTellsMode(root: Member, mode: string, carriersShown = false): boolean {
  const sets = pedPossible(root, mode, carriersShown);
  if (!sets || ![...sets.values()].every((s) => s.length > 0)) return false;
  const own = pedLikelihood(root, mode, carriersShown);
  return PED_MODES.every((other) => other === mode || pedLikelihood(root, other, carriersShown) * 10 <= own);
}
const pedLetters = (mode: string, letter: string) => (mode === "ad" || mode === "xd" ? { trait: letter.toUpperCase(), other: letter.toLowerCase() } : { trait: letter.toLowerCase(), other: letter.toUpperCase() });
function pedAllelesOf(mode: string, g: string, letter: string): Array<{ text: string; sup?: string }> {
  const { trait, other } = pedLetters(mode, letter);
  const nn = pedCopies(g);
  const domFirst = (a: string, b: string) => (a === a.toUpperCase() && b !== b.toUpperCase() ? -1 : a === b ? 0 : 1);
  if (pedAuto(mode)) return [nn >= 1 ? trait : other, nn === 2 ? trait : other].sort(domFirst).map((text) => ({ text }));
  if (mode === "y") return g[0] === "m" ? [{ text: "X" }, nn ? { text: "Y", sup: letter.toUpperCase() } : { text: "Y" }] : [{ text: "X" }, { text: "X" }];
  if (g[0] === "m") return [{ text: "X", sup: nn ? trait : other }, { text: "Y" }];
  const sups = [nn >= 1 ? trait : other, nn === 2 ? trait : other].sort(domFirst);
  return sups.map((sup) => ({ text: "X", sup }));
}
function pedGenotypeLabel(mode: string, genotypes: string[], letter: string): Array<{ text: string; sup?: string }> | undefined {
  if (!genotypes.length) return undefined;
  if (new Set(genotypes.map((g) => g[0])).size > 1) return undefined;
  const options = genotypes.map((g) => pedAllelesOf(mode, g, letter));
  const same = (a: { text: string; sup?: string }, b: { text: string; sup?: string }) => a.text === b.text && a.sup === b.sup;
  if (options.every((o) => same(o[0], options[0][0]) && same(o[1], options[0][1]))) return options[0];
  if (!options.every((o) => same(o[0], options[0][0]))) return undefined;
  const second = options[0][1];
  return [options[0][0], second.sup !== undefined ? { text: second.text, sup: "_" } : { text: "_" }];
}
// seeded random family (deterministic; the static renderer never uses Math.random)
const PED_CHILDREN: Record<string, { first: [number, number]; later: [number, number]; widest: number }> = {
  small: { first: [2, 3], later: [1, 3], widest: 8 },
  medium: { first: [3, 4], later: [2, 3], widest: 11 },
  large: { first: [4, 5], later: [2, 4], widest: 14 },
};
const PED_FOUNDERS: Record<string, Array<{ m: number; f: number; weight: number }>> = {
  ad: [{ m: 1, f: 0, weight: 1 }, { m: 0, f: 1, weight: 1 }],
  ar: [{ m: 1, f: 1, weight: 5 }, { m: 2, f: 1, weight: 1 }, { m: 1, f: 2, weight: 1 }],
  xr: [{ m: 0, f: 1, weight: 4 }, { m: 1, f: 0, weight: 1 }],
  xd: [{ m: 1, f: 0, weight: 3 }, { m: 0, f: 1, weight: 2 }],
  y: [{ m: 1, f: 0, weight: 1 }],
};
const PED_MARRIED: Record<string, { m: number; f: number }> = { ad: { m: 0, f: 0 }, ar: { m: 0.5, f: 0.5 }, xr: { m: 0, f: 0.1 }, xd: { m: 0, f: 0 }, y: { m: 0, f: 0 } };
function pedRandomFamily(mode: string, generationsIn: number, size: string, seed: number): Member {
  const generations = clamp(Math.round(finite(generationsIn, 3)), 2, 4);
  const sizeKey = oneOf(size, ["small", "medium", "large"] as const, "medium");
  const rand = mulberry(seed);
  type Shape = { sex: string; partner?: string; children: Shape[] };
  const between = (r: () => number, range: [number, number]) => range[0] + Math.floor(r() * (range[1] - range[0] + 1));
  const randomShape = (r: () => number, fewest: number): Shape => {
    const { later } = PED_CHILDREN[sizeKey];
    const first: [number, number] = [Math.max(fewest, PED_CHILDREN[sizeKey].first[0]), Math.max(fewest, PED_CHILDREN[sizeKey].first[1])];
    const sex = (): string => (r() < 0.5 ? "m" : "f");
    const grow = (sh: Shape, gen: number) => {
      const nn = Math.min(9, between(r, gen === 1 ? first : later));
      sh.partner = sh.sex === "m" ? "f" : "m";
      sh.children = Array.from({ length: nn }, () => ({ sex: sex(), children: [] as Shape[] }));
      if (gen + 1 >= generations) return;
      const chance = sizeKey === "small" ? 0.4 : sizeKey === "medium" ? 0.5 : 0.6;
      const grown = sh.children.filter(() => r() < chance);
      if (!grown.length) grown.push(sh.children[Math.floor(r() * sh.children.length)]);
      for (const c of grown) grow(c, gen + 1);
    };
    const root: Shape = { sex: sex(), children: [] };
    grow(root, 1);
    return root;
  };
  const widest = (sh: Shape): number => {
    const rows: number[] = [];
    const walk = (x: Shape, g: number) => { rows[g] = (rows[g] ?? 0) + 1 + (x.partner ? 1 : 0); x.children.forEach((c) => walk(c, g + 1)); };
    walk(sh, 0);
    return Math.max(...rows, 0);
  };
  const code = (sex: string, copies: number): string => (pedAuto(mode) ? `a${copies}` : `${sex}${copies}`);
  const childOf = (r: () => number, father: string, mother: string, sex: string): string => {
    const options = pedGenotypesFor(mode, sex);
    let rv = r();
    for (const g of options) { rv -= pedInherit(mode, father, mother, g, sex); if (rv < 0) return g; }
    return options.find((g) => pedInherit(mode, father, mother, g, sex) > 0) ?? options[0];
  };
  const drawn = (sex: string, g: string): Person => {
    const ph = pedPhenotypeOf(mode, g);
    return pedPerson(sex, { affected: ph === "affected", carrier: ph === "carrier" });
  };
  const tryFamily = (r: () => number): Member => {
    const sexLinked = mode === "xd" || mode === "y";
    const fewest = sexLinked && generations === 2 ? 5 : sexLinked && generations === 3 ? 4 : 1;
    let shape = randomShape(r, fewest);
    for (let i = 0; i < 20 && widest(shape) > PED_CHILDREN[sizeKey].widest; i++) shape = randomShape(r, fewest);
    const founders = PED_FOUNDERS[mode] ?? PED_FOUNDERS.ar;
    let rv = r() * founders.reduce((s2, f) => s2 + f.weight, 0);
    const start = founders.find((f) => (rv -= f.weight) < 0) ?? founders[0];
    const marriedIn = (sex: string): string => {
      const chance = PED_MARRIED[mode]?.[sex as "m" | "f"] ?? 0;
      if (!chance || r() >= chance) return code(sex, 0);
      return code(sex, 1);
    };
    const build = (sh: Shape, g: string, partnerG?: string): Member => {
      const m: Member = { ...pedPerson(sh.sex), ...drawn(sh.sex, g), children: [] };
      if (!sh.partner) return m;
      const pg = partnerG ?? marriedIn(sh.partner);
      m.partner = drawn(sh.partner, pg);
      const [father, mother] = sh.sex === "m" ? [g, pg] : [pg, g];
      m.children = sh.children.map((c) => build(c, childOf(r, father, mother, c.sex)));
      return m;
    };
    return build(shape, code(shape.sex, start[shape.sex as "m" | "f"]), code(shape.partner ?? "f", start[(shape.partner ?? "f") as "m" | "f"]));
  };
  const affectedShare = (m: Member): { all: number; affected: number } => {
    let all = 0, affected = 0;
    const walk = (x: Member) => { for (const p of [x, x.partner].filter(Boolean) as Person[]) { all++; if (p.affected) affected++; } x.children.forEach(walk); };
    walk(m);
    return { all, affected };
  };
  let fallback: Member | undefined;
  for (let i = 0; i < 400; i++) {
    const family = tryFamily(rand);
    const { all, affected } = affectedShare(family);
    const enough = affected >= (generations > 2 ? 3 : 2) && affected <= all * 0.6;
    if (!enough) continue;
    fallback ??= family;
    if (pedTellsMode(family, mode)) return family;
  }
  return fallback ?? tryFamily(mulberry(seed));
}
// layout (tidy tree, standard pedigree nomenclature)
const PED_SYMBOL = 36, PED_SPACING = 62, PED_DROP = 20;
function pedPartnerSide(m: Member, siblings: Member[] | null, i: number): number {
  const maleLeft = m.sex === "f" ? -1 : 1;
  if (!siblings || siblings.length < 2) return maleLeft;
  if (m.twin) return -1;
  if (siblings[i - 1]?.twin) return 1;
  if (i === 0) return -1;
  if (i === siblings.length - 1) return 1;
  return maleLeft;
}
type Placed = { path: number[]; partner: boolean; key: string; person: Person; x: number; y: number; generation: number; name: string };
function pedLayoutTree(root: Member, d: number): Map<string, number> {
  type Sub = { left: number[]; right: number[]; xs: Map<string, number> };
  const build = (m: Member, path: number[], side: number): Sub => {
    const me = pedRefKey(path, false);
    const xs = new Map<string, number>([[me, 0]]);
    let left = [0], right = [0];
    if (m.partner) {
      xs.set(pedRefKey(path, true), side * d);
      left = [Math.min(0, side * d)];
      right = [Math.max(0, side * d)];
    }
    if (!m.partner || !m.children.length) return { left, right, xs };
    const kids = m.children.map((c, i) => build(c, [...path, i], pedPartnerSide(c, m.children, i)));
    const offsets: number[] = [];
    const accLeft: number[] = [], accRight: number[] = [];
    kids.forEach((k2, i) => {
      let off = 0;
      if (i > 0) {
        off = -Infinity;
        for (let r = 0; r < k2.left.length; r++) {
          if (accRight[r] === undefined) continue;
          off = Math.max(off, accRight[r] - k2.left[r] + (r === 0 ? d : d + 20));
        }
        if (off === -Infinity) off = 0;
      }
      offsets.push(off);
      k2.left.forEach((v, r) => (accLeft[r] = Math.min(accLeft[r] ?? Infinity, v + off)));
      k2.right.forEach((v, r) => (accRight[r] = Math.max(accRight[r] ?? -Infinity, v + off)));
    });
    const mid = (side * d) / 2;
    const shift = mid - (offsets[0] + offsets[offsets.length - 1]) / 2;
    kids.forEach((k2, i) => { for (const [key, x] of k2.xs) xs.set(key, x + offsets[i] + shift); });
    accLeft.forEach((v, r) => (left[r + 1] = v + shift));
    accRight.forEach((v, r) => (right[r + 1] = v + shift));
    return { left, right, xs };
  };
  return build(root, [], pedPartnerSide(root, null, 0)).xs;
}
const pedTextW = (t: string, size: number): number => {
  let w = 0;
  for (const ch of t) {
    if ("iIjl.,:;!|'".includes(ch)) w += 0.28;
    else if ("frt-_()".includes(ch)) w += 0.36;
    else if ("mwMW".includes(ch)) w += 0.86;
    else if (ch === " ") w += 0.28;
    else if (ch >= "A" && ch <= "Z") w += 0.69;
    else w += 0.56;
  }
  return w * size;
};
const PED_ROMAN = ["I", "II", "III", "IV", "V", "VI"];
const pedRoman = (nn: number): string => PED_ROMAN[nn - 1] ?? String(nn);
function pedSymbol(p: Person, x: number, y: number, size: number, carriers: string, pal: StemFigurePalette): string {
  const ink = pal.ink;
  const stroke = size > 30 ? 2 : 1.6;
  const r = size / 2, sq = size * 0.47, dm = size * 0.6;
  const outline = p.sex === "m"
    ? `M${f2(x - sq)},${f2(y - sq)}H${f2(x + sq)}V${f2(y + sq)}H${f2(x - sq)}Z`
    : p.sex === "u"
      ? `M${f2(x)},${f2(y - dm)}L${f2(x + dm)},${f2(y)}L${f2(x)},${f2(y + dm)}L${f2(x - dm)},${f2(y)}Z`
      : `M${f2(x)},${f2(y - r)}A${f2(r)},${f2(r)} 0 0 1 ${f2(x)},${f2(y + r)}A${f2(r)},${f2(r)} 0 0 1 ${f2(x)},${f2(y - r)}Z`;
  const unaffFill = pal.mode === "print" ? "#ffffff" : null;
  let o = pathEl(outline, p.affected ? ink : unaffFill, ink, { width: stroke });
  const carrierOn = p.carrier && !p.affected && carriers !== "none";
  if (carrierOn && carriers === "half") {
    const halfR = p.sex === "m" ? sq : p.sex === "u" ? dm : r;
    const leftHalf = p.sex === "m"
      ? `M${f2(x)},${f2(y - sq)}H${f2(x - sq)}V${f2(y + sq)}H${f2(x)}Z`
      : p.sex === "u"
        ? `M${f2(x)},${f2(y - dm)}L${f2(x - dm)},${f2(y)}L${f2(x)},${f2(y + dm)}Z`
        : `M${f2(x)},${f2(y - r)}A${f2(r)},${f2(r)} 0 0 0 ${f2(x)},${f2(y + r)}Z`;
    o += pathEl(leftHalf, ink, null);
    o += seg(x, y - halfR, x, y + halfR, ink, { width: stroke });
  } else if (carrierOn) {
    o += circEl(x, y, size * 0.12, ink, null);
  }
  if (p.deceased) {
    const slash = size * 0.72;
    o += seg(x - slash, y + slash, x + slash, y - slash, ink, { width: stroke });
  }
  if (p.proband) {
    const ANGLE = (20 * Math.PI) / 180;
    const cos = Math.cos(ANGLE), sin = Math.sin(ANGLE);
    const tip: Pt = p.sex === "m" ? { x: x - sq - 2, y: y + sq * 0.42 } : p.sex === "u" ? { x: x - dm * 0.74 - 2, y: y + dm * 0.26 } : { x: x - r * cos - 2, y: y + r * sin + 1 };
    const length = size * 0.55, head = size * 0.26;
    const bx = tip.x - head * cos, by = tip.y + head * sin;
    const px2 = head * 0.4 * sin, py2 = head * 0.4 * cos;
    o += seg(tip.x - length * cos, tip.y + length * sin, tip.x - head * 0.6 * cos, tip.y + head * 0.6 * sin, ink, { width: stroke });
    o += pathEl(`M${f2(tip.x)},${f2(tip.y)}L${f2(bx + px2)},${f2(by + py2)}L${f2(bx - px2)},${f2(by - py2)}Z`, ink, null);
  }
  return o;
}
const pedDefaults: Record<string, unknown> = {
  mode: "ar", generations: 3, size: "medium", seed: 5, family: "", carriers: "none", genotypes: "none",
  letter: "A", numerals: true, numbers: true, key: true, titleMode: "none", title: "", answerKey: false,
};
const pedRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const mode = oneOf(s.mode, PED_MODES, "ar");
  const generations = clamp(Math.round(numVal(s.generations, 3, 2, 4)), 2, 4);
  const sizeKey = oneOf(s.size, ["small", "medium", "large"] as const, "medium");
  const seed = Math.round(numVal(s.seed, 5, 1, 999999));
  const familyStr = strVal(s.family, "", 400);
  const family = (familyStr ? pedParseFamily(familyStr) : undefined) ?? pedRandomFamily(mode, generations, sizeKey, seed);
  const carriers = oneOf(s.carriers, ["none", "half", "dot"] as const, "none");
  const carriersShown = carriers !== "none";
  const genotypesMode = oneOf(s.genotypes, ["none", "answers", "blank"] as const, "none");
  const letterRaw = strVal(s.letter, "A", 4);
  const letter = /^[a-z]$/i.test(letterRaw) ? letterRaw.toUpperCase() : "A";
  const sets = pedPossible(family, mode, carriersShown);
  const fits = !!sets && [...sets.values()].every((g) => g.length > 0);
  const labels = new Map<string, Array<{ text: string; sup?: string }>>();
  if (genotypesMode === "answers" && sets && fits) {
    for (const [key, gs] of sets) {
      const lab = pedGenotypeLabel(mode, gs, letter);
      if (lab) labels.set(key, lab);
    }
  }
  const labelWOf = (lab: Array<{ text: string; sup?: string }>): number => lab.reduce((w, a) => w + pedTextW(a.text, 16) + (a.sup ? pedTextW(a.sup, 16 * 0.7) + 1 : 0), 0);
  const showNumbers = boolVal(s.numbers, true);
  const showNumerals = boolVal(s.numerals, true);
  const widest = Math.max(showNumbers ? pedTextW("99", 13) : 0, genotypesMode === "blank" ? 40 : 0, ...[...labels.values()].map(labelWOf));
  const d = Math.max(PED_SPACING, Math.ceil(widest) + 12);
  const topRoom = PED_SYMBOL / 2 + 4;
  const numberY = topRoom + 13;
  const genotypeY = (showNumbers ? numberY + 4 : topRoom) + 16;
  const bottomRows = genotypesMode !== "none" ? genotypeY + 5 : showNumbers ? numberY + 3 : PED_SYMBOL / 2;
  const rowH = Math.max(96, bottomRows + 14 + PED_DROP + PED_SYMBOL / 2);
  const xs = pedLayoutTree(family, d);
  const people: Placed[] = [];
  const collect = (m: Member, path: number[]) => {
    const g = path.length;
    people.push({ path, partner: false, key: pedRefKey(path, false), person: m, x: xs.get(pedRefKey(path, false)) ?? 0, y: g * rowH, generation: g, name: "" });
    if (m.partner) people.push({ path, partner: true, key: pedRefKey(path, true), person: m.partner, x: xs.get(pedRefKey(path, true)) ?? 0, y: g * rowH, generation: g, name: "" });
    m.children.forEach((c, i) => collect(c, [...path, i]));
  };
  collect(family, []);
  const minX = Math.min(...people.map((p) => p.x));
  const maxX = Math.max(...people.map((p) => p.x));
  const TOP_ROOM = PED_SYMBOL / 2 + 6;
  const dxShift = (showNumerals ? 34 : 0) + (PED_SYMBOL / 2 + 24) - minX;
  const generationsCount = Math.max(...people.map((p) => p.generation)) + 1;
  for (const p of people) { p.x += dxShift; p.y += TOP_ROOM; }
  for (let g = 0; g < generationsCount; g++) {
    people.filter((p) => p.generation === g).sort((a, b) => a.x - b.x).forEach((p, i) => (p.name = `${pedRoman(g + 1)}-${i + 1}`));
  }
  const atMap = new Map(people.map((p) => [p.key, p]));
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const half = PED_SYMBOL / 2;
  const walkLines = (m: Member, path: number[]) => {
    if (!m.partner) return;
    const a = atMap.get(pedRefKey(path, false))!;
    const b = atMap.get(pedRefKey(path, true))!;
    const [l, r] = a.x < b.x ? [a, b] : [b, a];
    const y = a.y;
    if (m.consanguineous) {
      lines.push({ x1: l.x + half, y1: y - 3, x2: r.x - half, y2: y - 3 }, { x1: l.x + half, y1: y + 3, x2: r.x - half, y2: y + 3 });
    } else lines.push({ x1: l.x + half, y1: y, x2: r.x - half, y2: y });
    if (!m.children.length) return;
    const mid = (l.x + r.x) / 2;
    const kids = m.children.map((_, i) => atMap.get(pedRefKey([...path, i], false))!);
    const sibY = kids[0].y - half - PED_DROP;
    const tops = kids.map((k2) => k2.x);
    m.children.forEach((c, i) => { if (c.twin && kids[i + 1]) tops[i] = tops[i + 1] = (kids[i].x + kids[i + 1].x) / 2; });
    const from = Math.min(mid, ...tops);
    const to = Math.max(mid, ...tops);
    lines.push({ x1: mid, y1: y + (m.consanguineous ? 3 : 0), x2: mid, y2: sibY });
    if (to > from) lines.push({ x1: from, y1: sibY, x2: to, y2: sibY });
    kids.forEach((k2, i) => lines.push({ x1: tops[i], y1: sibY, x2: k2.x, y2: k2.y - half }));
    m.children.forEach((c, i) => {
      if (c.twin !== "mz" || !kids[i + 1]) return;
      const t = 0.5;
      const ya = sibY + (kids[i].y - half - sibY) * t;
      lines.push({ x1: tops[i] + (kids[i].x - tops[i]) * t, y1: ya, x2: tops[i] + (kids[i + 1].x - tops[i]) * t, y2: ya });
    });
    m.children.forEach((c, i) => walkLines(c, [...path, i]));
  };
  walkLines(family, []);
  const layoutW = maxX + dxShift + (PED_SYMBOL / 2 + 8);
  const layoutH = TOP_ROOM + (generationsCount - 1) * rowH + bottomRows + 4;
  let width = layoutW;
  let height = layoutH;
  const ink = pal.ink;
  let inner = "";
  if (showNumerals) for (let g = 0; g < generationsCount; g++) inner += txt(0, TOP_ROOM + g * rowH, pedRoman(g + 1), 17, pal, { anchor: "start", bold: true, serif: true });
  for (const ln of lines) inner += seg(ln.x1, ln.y1, ln.x2, ln.y2, ink, { width: 2 });
  for (const p of people) inner += pedSymbol(p.person, p.x, p.y, PED_SYMBOL, carriers, pal);
  if (showNumbers) for (const p of people) inner += txt(p.x, p.y + numberY, p.name.split("-")[1] ?? "", 13, pal, { anchor: "middle" });
  if (genotypesMode === "blank") {
    for (const p of people) inner += seg(p.x - 20, p.y + genotypeY + 1, p.x + 20, p.y + genotypeY + 1, ink, { width: 1.2 });
  } else if (genotypesMode === "answers") {
    for (const p of people) {
      const lab = labels.get(p.key);
      if (!lab) continue;
      const totalW = labelWOf(lab);
      let cx = p.x - totalW / 2;
      let runsStr = "";
      // build tspans manually: base at cx (start anchor via tspans is awkward) -> use one text element with tspans and middle anchor
      void cx;
      const tspans = lab.map((a) => `<tspan>${esc(a.text)}</tspan>${a.sup ? `<tspan dy="${f2(-16 * 0.38)}" font-size="${f2(16 * 0.7)}">${esc(a.sup)}</tspan><tspan dy="${f2(16 * 0.38)}">${""}</tspan>` : ""}`).join("");
      runsStr = tspans;
      inner += `<text x="${f2(p.x)}" y="${f2(p.y + genotypeY)}" text-anchor="middle" font-size="16" font-family="Arial, sans-serif" ${paintChunk("fill", ink)}>${runsStr}</text>`;
    }
  }
  // key
  if (boolVal(s.key, true)) {
    const all = [...pedEveryone(family)].map((e) => e.person);
    const kp = (sex: string, over: Partial<Person> = {}): Person => ({ sex, affected: false, carrier: false, deceased: false, proband: false, ...over });
    const entries: Array<{ person: Person; text: string }> = [
      { person: kp("m"), text: "Unaffected male" },
      { person: kp("m", { affected: true }), text: "Affected male" },
      { person: kp("f"), text: "Unaffected female" },
      { person: kp("f", { affected: true }), text: "Affected female" },
    ];
    if (carriersShown) {
      if (all.some((x) => x.carrier && !x.affected && x.sex === "m")) entries.push({ person: kp("m", { carrier: true }), text: "Carrier male" });
      if (all.some((x) => x.carrier && !x.affected && x.sex === "f")) entries.push({ person: kp("f", { carrier: true }), text: "Carrier female" });
    }
    if (all.some((x) => x.sex === "u")) entries.push({ person: kp("u"), text: "Sex unknown" });
    const deceased = all.find((x) => x.deceased);
    if (deceased) entries.push({ person: kp(deceased.sex === "u" ? "m" : deceased.sex, { deceased: true }), text: "Deceased" });
    const probandP = all.find((x) => x.proband);
    if (probandP) entries.push({ person: kp(probandP.sex === "u" ? "m" : probandP.sex, { proband: true }), text: "Proband" });
    const KEY_SYMBOL = 22, KEY_FONT = 14, KEY_PAD = 12, KEY_ROW = 32, KEY_GAP = 22;
    const colW = Math.max(...entries.map((e) => KEY_SYMBOL + 10 + pedTextW(e.text, KEY_FONT))) + KEY_GAP;
    const cols = Math.max(2, Math.min(entries.length, Math.floor((layoutW - 2 * KEY_PAD + KEY_GAP) / colW)));
    const rowsK = Math.ceil(entries.length / cols);
    const keyW = cols * colW - KEY_GAP + 2 * KEY_PAD + 8;
    const keyH = rowsK * KEY_ROW + 2 * KEY_PAD - 6;
    width = Math.max(width, keyW);
    const keyX = (width - keyW) / 2;
    const keyY = height + 26;
    height = keyY + keyH;
    let keyStr = rectEl(keyX + 0.75, keyY + 0.75, keyW - 1.5, keyH - 1.5, null, ink, { width: 1.2 });
    entries.forEach((e, i) => {
      const ex2 = keyX + KEY_PAD + 4 + (i % cols) * colW;
      const ey2 = keyY + KEY_PAD + KEY_ROW / 2 - 3 + Math.floor(i / cols) * KEY_ROW;
      keyStr += pedSymbol(e.person, ex2 + KEY_SYMBOL / 2 + (e.person.proband ? 6 : 0), ey2, KEY_SYMBOL, carriers, pal);
      keyStr += txt(ex2 + KEY_SYMBOL + 12, ey2 + 5, e.text, KEY_FONT, pal, { anchor: "start" });
    });
    // center the pedigree itself over a wider key
    const dxC = (width - layoutW) / 2;
    inner = `<g transform="translate(${f2(dxC)} 0)">${inner}</g>` + keyStr;
  }
  const answers = boolVal(s.answerKey, false) ? [`${PED_MODE_NAMES[mode]} inheritance`] : [];
  return framed(WIn, HIn, pal, width, height, inner, frameTitleOf(s), answers);
};
// ================= Cladogram =================
type CladeNode = { name?: string; trait?: string; children?: CladeNode[] };
const cladIsClade = (n: CladeNode): boolean => Array.isArray(n.children);
const cladTaxaOf = (n: CladeNode): CladeNode[] => (cladIsClade(n) ? (n.children ?? []).flatMap(cladTaxaOf) : [n]);
const cladCladesOf = (n: CladeNode): CladeNode[] => (cladIsClade(n) ? [n, ...(n.children ?? []).flatMap(cladCladesOf)] : []);
const cladWithTraits = (n: CladeNode): CladeNode[] => {
  const own = n.trait?.trim() ? [n] : [];
  return cladIsClade(n) ? [...own, ...(n.children ?? []).flatMap(cladWithTraits)] : own;
};
function cladCollapse(n: CladeNode): CladeNode | undefined {
  if (!cladIsClade(n)) return n;
  const children = (n.children ?? []).map(cladCollapse).filter((c): c is CladeNode => !!c);
  if (!children.length) return undefined;
  if (children.length === 1) {
    const only = children[0];
    return only.trait?.trim() || !(n.trait ?? "").trim() ? only : { ...only, trait: n.trait };
  }
  return { trait: n.trait ?? "", children };
}
function cladTidyNode(v: unknown, depth: number, room: { taxa: number }): CladeNode | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const raw = v as Record<string, unknown>;
  const label = (x: unknown): string => (typeof x === "string" ? x.slice(0, 40) : "");
  if (Array.isArray(raw.children)) {
    if (depth >= 16) return undefined;
    const children = raw.children.slice(0, 512).map((c) => cladTidyNode(c, depth + 1, room)).filter((c): c is CladeNode => !!c);
    return { trait: label(raw.trait), children };
  }
  if (!("name" in raw) || room.taxa <= 0) return undefined;
  room.taxa--;
  return typeof raw.trait === "string" ? { name: label(raw.name), trait: label(raw.trait) } : { name: label(raw.name) };
}
function cladTidyTree(v: unknown): CladeNode | undefined {
  const tidied = cladCollapse(cladTidyNode(v, 0, { taxa: 16 }) ?? { trait: "", children: [] });
  if (!tidied || !cladIsClade(tidied) || cladTaxaOf(tidied).length < 2) return undefined;
  return tidied;
}
function cladLadder(taxa: string[], traits: string[]): CladeNode {
  const build = (i: number): CladeNode => {
    if (i === taxa.length - 1) return traits[i] ? { name: taxa[i], trait: traits[i] } : { name: taxa[i] };
    return { trait: traits[i] ?? "", children: [{ name: taxa[i] }, build(i + 1)] };
  };
  return build(0);
}
const cladDefaultTree: CladeNode = cladLadder(
  ["Lancelet", "Lamprey", "Shark", "Perch", "Frog", "Lizard", "Mouse"],
  ["Notochord", "Vertebrae", "Jaws", "Bony skeleton", "Four limbs", "Amniotic egg", "Hair"],
);
const cladDefaults: Record<string, unknown> = {
  tree: cladLadder(["Lancelet", "Lamprey", "Shark", "Perch", "Frog", "Lizard", "Mouse"], ["Notochord", "Vertebrae", "Jaws", "Bony skeleton", "Four limbs", "Amniotic egg", "Hair"]),
  style: "diagonal", taxa: "names", traits: "names", nodeNumbers: false, titleMode: "none", title: "", answerKey: false,
};
const cladRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const tree = cladTidyTree(s.tree) ?? cladTidyTree(cladDefaultTree) ?? cladDefaultTree;
  const style = oneOf(s.style, ["diagonal", "rectangular"] as const, "diagonal");
  const top = style === "diagonal";
  const taxaMode = oneOf(s.taxa, ["names", "blank"] as const, "names");
  const traitsMode = oneOf(s.traits, ["names", "blank", "ticks", "none"] as const, "names");
  const taxa = cladTaxaOf(tree);
  const clades = cladCladesOf(tree);
  const shownTraits = traitsMode === "none" ? [] : cladWithTraits(tree);
  const traitNum = new Map<CladeNode, number>(shownTraits.map((c, i) => [c, i + 1]));
  const NAME_SIZE = 16, TRAIT_SIZE = 14, NUMBER_SIZE = 12, NUMBER_R = 10, TICK = 7, TEXT_GAP = 5, STEM = 36;
  const textWc = (t: string, size: number): number => 0.56 * size * [...t].length;
  const wrapName = (t: string, size: number, maxW: number): string[] => wrapWords(t, size, maxW, (x, n) => textWc(x, n)).filter((l) => l !== "");
  const nameLinesOf = (name: string): string[] => (taxaMode === "blank" || !name.trim() ? [] : top ? wrapName(name, NAME_SIZE, 110) : [name.trim()]);
  const lineWOf = (lines: string[]): number => (lines.length ? Math.max(...lines.map((l) => textWc(l, NAME_SIZE))) : 70);
  const traitWOf = (c: CladeNode): number => traitsMode === "names" ? textWc((c.trait ?? "").trim(), TRAIT_SIZE) : traitsMode === "blank" ? textWc(`${traitNum.get(c) ?? 1}.`, TRAIT_SIZE) + 4 + 70 : 0;
  const widestTrait = Math.max(0, ...shownTraits.map(traitWOf));
  const gap = top ? Math.max(72, ...taxa.map((x) => lineWOf(nameLinesOf(x.name ?? "")) + 14)) : 44;
  const step = Math.max(56, widestTrait + 2 * TEXT_GAP + 6);
  const at = new Map<CladeNode, { t: number; d: number }>();
  let tipIdx = 0;
  const heightOf = (n: CladeNode): number => (cladIsClade(n) ? 1 + Math.max(0, ...(n.children ?? []).map(heightOf)) : 0);
  const visit = (n: CladeNode): { lo: number; hi: number } => {
    if (!cladIsClade(n)) {
      const t = tipIdx++ * gap;
      at.set(n, { t, d: 0 });
      return { lo: t, hi: t };
    }
    const spans = (n.children ?? []).map(visit);
    const lo = spans[0]?.lo ?? 0;
    const hi = spans[spans.length - 1]?.hi ?? 0;
    if (top) at.set(n, { t: (lo + hi) / 2, d: (hi - lo) / 2 });
    else {
      const first = at.get((n.children ?? [])[0])!;
      const last = at.get((n.children ?? [])[(n.children ?? []).length - 1])!;
      at.set(n, { t: (first.t + last.t) / 2, d: heightOf(n) * step });
    }
    return { lo, hi };
  };
  visit(tree);
  const xy = (t: number, dd: number): Pt => (top ? { x: t, y: dd } : { x: -dd, y: t });
  type Box2 = { x: number; y: number; w: number; h: number };
  const branches: Pt[][] = [];
  const drawnTraits: Array<{ text: string | null; number: number | null; tick: [Pt, Pt]; box: Box2 | null }> = [];
  const rootPos = at.get(tree)!;
  const traitShownC = (n: CladeNode): boolean => traitsMode !== "none" && !!n.trait?.trim();
  const stemLen = traitShownC(tree) ? (top ? STEM + 14 : Math.max(STEM, traitWOf(tree) + 2 * TEXT_GAP + 6)) : STEM;
  const addTrait = (c: CladeNode, a: { t: number; d: number }, b: { t: number; d: number }) => {
    if (!traitShownC(c)) return;
    const mid = { t: (a.t + b.t) / 2, d: (a.d + b.d) / 2 };
    const len = Math.hypot(b.t - a.t, b.d - a.d) || 1;
    let nv = { t: -(b.d - a.d) / len, d: (b.t - a.t) / len };
    if (nv.d < 0 || (nv.d === 0 && nv.t < 0)) nv = { t: -nv.t, d: -nv.d };
    const p1 = xy(mid.t - nv.t * TICK, mid.d - nv.d * TICK);
    const p2 = xy(mid.t + nv.t * TICK, mid.d + nv.d * TICK);
    const textv = traitsMode === "names" ? (c.trait ?? "").trim() : traitsMode === "blank" ? "" : null;
    if (textv === null) { drawnTraits.push({ text: null, number: null, tick: [p1, p2], box: null }); return; }
    const w = traitWOf(c);
    const h = TRAIT_SIZE;
    const oPt = xy(mid.t + nv.t * (TICK + TEXT_GAP), mid.d + nv.d * (TICK + TEXT_GAP));
    const dir = { x: p2.x - p1.x, y: p2.y - p1.y };
    let box: Box2;
    if (!top) {
      const mPt = xy(mid.t, mid.d);
      box = { x: mPt.x - w / 2, y: mPt.y - TICK - TEXT_GAP - h, w, h };
    } else {
      const sideOf = (v: number, size: number, start: number) => (Math.abs(v) < 1e-6 ? start - size / 2 : v > 0 ? start : start - size);
      box = { x: sideOf(dir.x, w, oPt.x), y: sideOf(dir.y, h, oPt.y), w, h };
    }
    drawnTraits.push({ text: textv, number: textv ? null : traitNum.get(c) ?? null, tick: [p1, p2], box });
  };
  const stemEnd = { t: rootPos.t, d: rootPos.d + stemLen };
  branches.push([xy(rootPos.t, rootPos.d), xy(stemEnd.t, stemEnd.d)]);
  addTrait(tree, stemEnd, rootPos);
  for (const c of clades) {
    const p = at.get(c)!;
    if (!top) {
      const first = at.get((c.children ?? [])[0])!;
      const last = at.get((c.children ?? [])[(c.children ?? []).length - 1])!;
      branches.push([xy(first.t, p.d), xy(last.t, p.d)]);
    }
    for (const child of c.children ?? []) {
      const q = at.get(child)!;
      const from = top ? p : { t: q.t, d: p.d };
      branches.push([xy(from.t, from.d), xy(q.t, q.d)]);
      addTrait(child, from, q);
    }
  }
  type DrawnName = { lines: string[]; x: number; y: number; anchor: string; box: Box2 };
  const names: DrawnName[] = taxa.map((x) => {
    const p = xy(at.get(x)!.t, 0);
    const lines = nameLinesOf(x.name ?? "");
    const w = lineWOf(lines);
    if (top) {
      const h = lines.length ? lines.length * 19 : 4;
      return { lines, x: p.x, y: p.y - 8 - h, anchor: "middle", box: { x: p.x - w / 2, y: p.y - 8 - h, w, h } };
    }
    const h = lines.length ? NAME_SIZE : 4;
    return { lines, x: p.x + 8, y: p.y - h / 2, anchor: "start", box: { x: p.x + 8, y: p.y - h / 2, w, h } };
  });
  const nodes = boolVal(s.nodeNumbers, false) ? clades.map((c, i) => ({ ...xy(at.get(c)!.t, at.get(c)!.d), n: i + 1 })) : [];
  const xs: number[] = [];
  const ys: number[] = [];
  const addBox = (b: Box2) => { xs.push(b.x, b.x + b.w); ys.push(b.y, b.y + b.h); };
  for (const line of branches) for (const pt of line) addBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
  for (const tr of drawnTraits) { for (const pt of tr.tick) addBox({ x: pt.x, y: pt.y, w: 0, h: 0 }); if (tr.box) addBox(tr.box); }
  for (const nm of names) addBox(nm.box);
  for (const nd of nodes) addBox({ x: nd.x - NUMBER_R, y: nd.y - NUMBER_R, w: 2 * NUMBER_R, h: 2 * NUMBER_R });
  const dx = 4 - Math.min(...xs, 0);
  const dy = 4 - Math.min(...ys, 0);
  const width2 = Math.max(...xs) + dx + 4;
  const height2 = Math.max(...ys) + dy + 4;
  const ink = pal.ink;
  let inner = "";
  for (const line of branches) inner += polylineEl(line.map((p) => ({ x: p.x + dx, y: p.y + dy })), ink, { width: 2.5 });
  for (const tr of drawnTraits) {
    const [p1, p2] = tr.tick;
    inner += seg(p1.x + dx, p1.y + dy, p2.x + dx, p2.y + dy, ink, { width: 2.5 });
    if (!tr.box) continue;
    const bx = tr.box.x + dx, by = tr.box.y + dy;
    if (tr.text) {
      inner += txt(bx, by + TRAIT_SIZE * 0.82, tr.text, TRAIT_SIZE, pal, { anchor: "start" });
    } else {
      const label = `${tr.number ?? 0}.`;
      const lineX = bx + textWc(label, TRAIT_SIZE) + 4;
      inner += txt(bx, by + TRAIT_SIZE * 0.82, label, TRAIT_SIZE, pal, { anchor: "start" });
      inner += seg(lineX, by + tr.box.h, bx + tr.box.w, by + tr.box.h, ink, { width: 1.2 });
    }
  }
  for (const nm of names) {
    const nx = nm.x + dx, ny = nm.y + dy;
    if (nm.lines.length) nm.lines.forEach((ln, j) => { inner += txt(nx, ny + NAME_SIZE * 0.82 + j * 19, ln, NAME_SIZE, pal, { anchor: nm.anchor, bold: true }); });
    else inner += seg(nm.box.x + dx, nm.box.y + dy + nm.box.h, nm.box.x + dx + nm.box.w, nm.box.y + dy + nm.box.h, ink, { width: 1.2 });
  }
  for (const nd of nodes) {
    const nx = nd.x + dx, ny = nd.y + dy;
    inner += circEl(nx, ny, NUMBER_R, pal.mode === "print" ? "#ffffff" : null, ink, { width: 1.5 });
    inner += txt(nx, ny + NUMBER_SIZE * 0.36, String(nd.n), NUMBER_SIZE, pal, { anchor: "middle", bold: true });
  }
  const answers: string[] = [];
  if (boolVal(s.answerKey, false)) {
    const taxaNames = taxa.map((x) => (x.name ?? "").trim());
    if (taxaMode === "blank" && taxaNames.some(Boolean)) answers.push(`Taxa: ${taxaNames.map((x) => x || "?").join(", ")}`);
    if (traitsMode === "blank" && shownTraits.length) answers.push(`Traits: ${shownTraits.map((c, i) => `${i + 1}. ${(c.trait ?? "").trim()}`).join(", ")}`);
  }
  return framed(WIn, HIn, pal, width2, height2, inner, frameTitleOf(s), answers);
};

// ================= DNA and Protein Synthesis =================
const DNA_PAIR: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
const RNA_PAIR_PAIRS: Record<string, string> = { A: "U", T: "A", U: "A", G: "C", C: "G" };
const dnaComplement = (bases: string, asRna: boolean): string => [...bases].map((b) => (asRna ? RNA_PAIR_PAIRS[b] : DNA_PAIR[b === "U" ? "T" : b]) ?? "").join("");
const dnaToRna = (bases: string): string => bases.replace(/T/g, "U");
const dnaToDna = (bases: string): string => bases.replace(/U/g, "T");
type Amino = { one: string; three: string; full: string };
const AMINOS: Amino[] = [
  { one: "A", three: "Ala", full: "alanine" }, { one: "R", three: "Arg", full: "arginine" }, { one: "N", three: "Asn", full: "asparagine" },
  { one: "D", three: "Asp", full: "aspartic acid" }, { one: "C", three: "Cys", full: "cysteine" }, { one: "Q", three: "Gln", full: "glutamine" },
  { one: "E", three: "Glu", full: "glutamic acid" }, { one: "G", three: "Gly", full: "glycine" }, { one: "H", three: "His", full: "histidine" },
  { one: "I", three: "Ile", full: "isoleucine" }, { one: "L", three: "Leu", full: "leucine" }, { one: "K", three: "Lys", full: "lysine" },
  { one: "M", three: "Met", full: "methionine" }, { one: "F", three: "Phe", full: "phenylalanine" }, { one: "P", three: "Pro", full: "proline" },
  { one: "S", three: "Ser", full: "serine" }, { one: "T", three: "Thr", full: "threonine" }, { one: "W", three: "Trp", full: "tryptophan" },
  { one: "Y", three: "Tyr", full: "tyrosine" }, { one: "V", three: "Val", full: "valine" },
];
const AMINO_BY: Map<string, Amino> = new Map(AMINOS.map((a) => [a.one, a]));
const CHART_ORDER = ["U", "C", "A", "G"];
const CODON_TABLE = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
const CODONS: Map<string, Amino | null> = new Map([...CODON_TABLE].map((letter, i) => {
  const codon = [16, 4, 1].map((step) => CHART_ORDER[Math.floor(i / step) % 4]).join("");
  return [codon, letter === "*" ? null : (AMINO_BY.get(letter) ?? null)] as [string, Amino | null];
}));
const aminoNameOf = (a: Amino | "Stop", style: string): string => (a === "Stop" ? "Stop" : style === "full" ? a.full[0].toUpperCase() + a.full.slice(1) : style === "one" ? a.one : a.three);
const LEADING_END = /^\s*([35])(\s*['′’‘ʹ´`"])?(\s*end\b)?(\s*[-–—:])?\s*/i;
const TRAILING_END = /(\s*[-–—])?(\s*)([35])(\s*['′’‘ʹ´`"])?(\s*end)?\s*$/i;
function dnaReadSequence(typedIn: string, as: string): { bases: string; coding: string; template: string; mrna: string } {
  const rna = as === "mrna";
  let body = typedIn;
  let left: string | null = null, right: string | null = null;
  const lead = LEADING_END.exec(body);
  if (lead && (lead[2] || lead[3] || lead[4] || /^\s*[35]\s/.test(body))) { left = lead[1]; body = body.slice(lead[0].length); }
  const trail = TRAILING_END.exec(body);
  if (trail && (trail[1] || trail[2] || trail[4] || trail[5])) { right = trail[3]; body = body.slice(0, trail.index); }
  let bases = "";
  for (const ch of body.toUpperCase()) if ("ACGTU".includes(ch)) bases += ch;
  bases = rna ? dnaToRna(bases) : dnaToDna(bases);
  const from = as === "template" ? "3" : "5";
  const other = from === "5" ? "3" : "5";
  if (left === other || right === from) {
    if (!(left && right && left === right)) bases = [...bases].reverse().join("");
  }
  bases = bases.slice(0, 36);
  const coding = as === "template" ? dnaComplement(bases, false) : dnaToDna(bases);
  return { bases, coding, template: [...coding].map((b) => DNA_PAIR[b] ?? "").join(""), mrna: dnaToRna(coding) };
}
function dnaTranslate(mrna: string, frame: string): { start: number | null; codons: Array<{ at: number; bases: string; code: Amino | "Stop" | null }> } {
  const at = frame === "first" ? 0 : mrna.indexOf("AUG");
  if (at < 0 || at >= mrna.length) return { start: frame === "first" ? 0 : null, codons: frame === "first" && mrna.length >= 3 ? [] : [] };
  const codons: Array<{ at: number; bases: string; code: Amino | "Stop" | null }> = [];
  let stopped = false;
  for (let i = at; i + 3 <= mrna.length; i += 3) {
    const b = mrna.slice(i, i + 3);
    const code: Amino | "Stop" | null = stopped ? null : CODONS.has(b) ? (CODONS.get(b) ?? "Stop") : null;
    if (code === "Stop") stopped = true;
    codons.push({ at: i, bases: b, code });
  }
  return { start: at, codons };
}
const DNA_ROWS = ["coding", "template", "mrna", "trna", "amino"] as const;
const DNA_ROW_NAMES: Record<string, string> = { coding: "DNA coding strand", template: "DNA template strand", mrna: "mRNA", trna: "tRNA anticodons", amino: "Amino acids" };
const dnaDefaults: Record<string, unknown> = {
  seq: "TACGGATTCAAGCCG", typed: "template", frame: "aug",
  coding: "shown", template: "shown", mrna: "shown", trna: "shown", amino: "shown", share: 50, seed: 1,
  codingName: "", templateName: "", mrnaName: "", trnaName: "", aminoName: "", rowNames: "shown", ends: "shown",
  aminoNames: "three", aminoStyle: "beads", gaps: true, brackets: false, bonds: false, color: false,
  mistakes: 0, mistakeRow: "mrna", mistakeSeed: 1, show: "strands", chartAt: "right", labelSize: "medium",
  titleMode: "none", title: "", answerKey: false,
};
const dnaRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const seq = strVal(s.seq, "TACGGATTCAAGCCG", 400);
  const typed = oneOf(s.typed, ["template", "coding", "mrna"] as const, "template");
  const reading = dnaReadSequence(seq, typed);
  const translation = dnaTranslate(reading.mrna, oneOf(s.frame, ["aug", "first"] as const, "aug"));
  const n = reading.bases.length;
  const coded = translation.codons.filter((c) => c.code !== null);
  const rowModeOf = (id: string): string => oneOf(s[id], ["shown", "blank", "some", "off"] as const, "shown");
  const share = Math.round(numVal(s.share, 50, 10, 90));
  const seed = Math.round(numVal(s.seed, 1, 1, 999999));
  const shuffledIdx = (count: number, rand: () => number): number[] => {
    const out = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const blanksFor = (mode: string, count: number, id: string): Set<number> => {
    if (mode === "blank") return new Set(Array.from({ length: count }, (_, i) => i));
    if (mode !== "some" || count === 0) return new Set();
    const cnt = count === 1 ? 1 : Math.min(count - 1, Math.max(1, Math.round((count * share) / 100)));
    const rand = mulberry((seed * 31 + DNA_ROWS.indexOf(id as (typeof DNA_ROWS)[number]) * 0x9e3779b9) >>> 0);
    return new Set(shuffledIdx(count, rand).slice(0, cnt));
  };
  type BBox = { col: number; base: string; correct: string; blank: boolean; wrong: boolean };
  type ABox = { codon: number; col: number; name: string; stop: boolean; blank: boolean };
  type DRow = { id: string; mode: string; boxes: BBox[]; aminos: ABox[] };
  const strandBoxes = (bases: string) => [...bases].map((b, col) => ({ col, base: b }));
  const contents: Record<string, Array<{ col: number; base: string }>> = {
    coding: strandBoxes(reading.coding),
    template: strandBoxes(reading.template),
    mrna: strandBoxes(reading.mrna),
    trna: coded.filter((c) => c.code !== "Stop").flatMap((c) => [...dnaComplement(c.bases, true)].map((base, i) => ({ col: c.at + i, base }))),
  };
  const rows: DRow[] = [];
  for (const id of DNA_ROWS) {
    const mode = rowModeOf(id);
    if (mode === "off") continue;
    if (id === "amino") {
      const blank = blanksFor(mode, coded.length, id);
      rows.push({ id, mode, boxes: [], aminos: coded.map((c, i) => ({ codon: translation.codons.indexOf(c), col: c.at, name: aminoNameOf(c.code as Amino | "Stop", oneOf(s.aminoNames, ["three", "one", "full"] as const, "three")), stop: c.code === "Stop", blank: blank.has(i) })) });
    } else {
      const cells2 = contents[id];
      const blank = blanksFor(mode, cells2.length, id);
      rows.push({ id, mode, boxes: cells2.map((c, i) => ({ col: c.col, base: c.base, correct: c.base, blank: blank.has(i), wrong: false })), aminos: [] });
    }
  }
  const mistakesList: Array<{ row: string; place: number; base: string; correct: string }> = [];
  const mistakesN = clamp(Math.round(numVal(s.mistakes, 0, 0, 4)), 0, 4);
  const mistakeRow = oneOf(s.mistakeRow, ["coding", "template", "mrna", "trna"] as const, "mrna");
  if (mistakesN > 0) {
    const target = rows.find((r) => r.id === mistakeRow);
    if (target) {
      const open = target.boxes.map((_b, i) => i).filter((i) => !target.boxes[i].blank);
      const rand = mulberry(numVal(s.mistakeSeed, 1, 1, 999999));
      const picked = shuffledIdx(open.length, rand).slice(0, mistakesN).map((k) => open[k]).sort((a, b) => a - b);
      const rnaRow = mistakeRow === "mrna" || mistakeRow === "trna";
      for (const i of picked) {
        const box = target.boxes[i];
        const opts = (rnaRow ? ["A", "C", "G", "U"] : ["A", "C", "G", "T"]).filter((b) => b !== box.correct);
        if (rnaRow && box.correct === "U") opts.push("T");
        box.base = opts[Math.floor(rand() * opts.length)];
        box.wrong = true;
        mistakesList.push({ row: mistakeRow, place: i + 1, base: box.base, correct: box.correct });
      }
    }
  }
  const kk = labelScaleOf(s.labelSize);
  const fs = 17 * kk;
  const boxPx = Math.max(28, Math.round(fs + 12));
  const gapPx = boolVal(s.gaps, true) ? Math.round(boxPx * 0.4) : 0;
  const nameFs = 14 * kk, endFs = 15 * kk, aminoFs = 14 * kk;
  const start0 = translation.start;
  const groupOf = (col: number): number => (start0 === null || col < start0 ? 0 : (start0 > 0 ? 1 : 0) + Math.floor((col - start0) / 3));
  const colX = (col: number): number => col * boxPx + groupOf(col) * gapPx;
  const stripW = n ? colX(n - 1) + boxPx : 0;
  const rowNameOf = (id: string): string => strVal(s[`${id}Name`], "", 40).trim() || DNA_ROW_NAMES[id] || id;
  const rowNamesMode = oneOf(s.rowNames, ["shown", "blank", "off"] as const, "shown");
  const endsMode = oneOf(s.ends, ["shown", "blank", "off"] as const, "shown");
  const nameMax = 112 * kk;
  const nameLinesMap = new Map<string, string[]>(rows.map((r) => [r.id, wrapWords(rowNameOf(r.id), nameFs, nameMax, (t, sz) => dnaTextW(t, sz))]));
  const nameW = rowNamesMode === "off" ? 0 : rowNamesMode === "blank" ? 96 * kk : Math.max(0, ...[...nameLinesMap.values()].flat().map((l) => dnaTextW(l, nameFs)));
  const nameCol = rowNamesMode !== "off" ? Math.ceil(nameW + 16 * kk) : 0;
  const endW = endsMode === "off" ? 6 : endsMode === "blank" ? Math.ceil(36 * kk) : Math.ceil(dnaTextW("5′", endFs) + 12 * kk);
  const left = nameCol + endW;
  const rowGap = Math.round(boxPx * 0.7);
  const beadH = Math.round(boxPx * 1.05);
  const textRowH = Math.round(aminoFs * 1.6);
  const bracketH = boolVal(s.brackets, false) ? Math.round(boxPx * 0.45) : 0;
  const modeOf = (id: string): string => rowModeOf(id);
  const bondsOn = boolVal(s.bonds, false) && modeOf("coding") !== "off" && modeOf("template") !== "off";
  const showMode = oneOf(s.show, ["strands", "chart", "both"] as const, "strands");
  const showStrands = showMode !== "chart";
  const ink = pal.ink;
  type LRow = { id: string; y: number; h: number; mid: number };
  const lrows: LRow[] = [];
  let yy = 0;
  let prevRow: DRow | undefined;
  for (const r of rows) {
    if (prevRow) yy += rowGap + (prevRow.id === "coding" && r.id === "template" && bondsOn ? Math.round(boxPx * 0.3) : 0) + (prevRow.id === "mrna" ? bracketH : 0);
    const h = r.id === "amino" ? (oneOf(s.aminoStyle, ["beads", "text"] as const, "beads") === "beads" ? beadH : textRowH) : boxPx;
    lrows.push({ id: r.id, y: yy, h, mid: yy + h / 2 });
    yy += h;
    prevRow = r;
  }
  if (prevRow?.id === "mrna") yy += bracketH;
  const stripsH = rows.length ? yy : 0;
  const strandsW = showStrands ? (n ? left + stripW + endW : 0) : 0;
  const strandsH = showStrands ? stripsH : 0;
  // codon chart layout (only when shown)
  let chartW = 0, chartH = 0;
  let chartInner = "";
  let chartLinesText: string[] = [];
  if (showMode !== "strands") {
    const style = oneOf(s.aminoNames, ["three", "one", "full"] as const, "three");
    const cfs = 13 * kk, letterFs = 18 * kk, titleFs = 13 * kk;
    const lineH = cfs * 1.5, pad = 8 * kk;
    const chartTextOf = (codon: string): string => {
      const a = CODONS.get(codon);
      return `${codon} ${a ? aminoNameOf(a, style) : "Stop"}${codon === "AUG" ? " (Start)" : ""}`;
    };
    const codonsAll = CHART_ORDER.flatMap((a) => CHART_ORDER.flatMap((b) => CHART_ORDER.map((c) => a + b + c)));
    const widest = Math.max(...codonsAll.map((c) => dnaTextW(chartTextOf(c), cfs) * (CODONS.get(c) && c !== "AUG" ? 1 : 1.08)));
    const cellW = Math.ceil(widest + 2 * pad);
    const cellH = Math.ceil(4 * lineH + 2 * pad * 0.6);
    const titleBand = titleFs * 1.6, letterBand = letterFs * 1.5;
    const gx = titleBand + letterBand, gy = titleBand + letterBand;
    const thirdBand = cfs * 1.6;
    chartW = gx + 4 * cellW + thirdBand + titleBand;
    chartH = gy + 4 * cellH;
    let ci = "";
    ci += rectEl(gx, gy, 4 * cellW, 4 * cellH, null, ink, { width: 1.5 });
    for (let i = 1; i < 4; i++) {
      ci += seg(gx + i * cellW, gy, gx + i * cellW, gy + 4 * cellH, ink, { width: 1 });
      ci += seg(gx, gy + i * cellH, gx + 4 * cellW, gy + i * cellH, ink, { width: 1 });
    }
    CHART_ORDER.forEach((first, r) => {
      ci += txt(gx - letterBand / 2, gy + (r + 0.5) * cellH + letterFs * 0.35, first, letterFs, pal, { anchor: "middle", bold: true });
      CHART_ORDER.forEach((third, t) => {
        const yLine = gy + r * cellH + pad * 0.6 + (t + 0.5) * lineH;
        ci += txt(gx + 4 * cellW + thirdBand / 2, yLine + cfs * 0.35, third, cfs, pal, { anchor: "middle" });
      });
      CHART_ORDER.forEach((second, c) => {
        CHART_ORDER.forEach((third, t) => {
          const codon = first + second + third;
          const yLine = gy + r * cellH + pad * 0.6 + (t + 0.5) * lineH;
          const marked = codon === "AUG" || !CODONS.get(codon);
          if (marked) ci += rectEl(gx + c * cellW + 2, yLine - lineH / 2, cellW - 4, lineH, ink, null, { fillOpacity: 0.15 });
          ci += txt(gx + c * cellW + pad, yLine + cfs * 0.35, chartTextOf(codon), cfs, pal, { anchor: "start", bold: marked });
        });
      });
    });
    CHART_ORDER.forEach((second, c) => { ci += txt(gx + (c + 0.5) * cellW, titleBand + letterBand / 2 + letterFs * 0.35, second, letterFs, pal, { anchor: "middle", bold: true }); });
    ci += txt(gx + 2 * cellW, titleBand / 2 + titleFs * 0.35, "Second base", titleFs, pal, { anchor: "middle" });
    ci += txt(titleBand / 2, gy + 2 * cellH, "First base", titleFs, pal, { anchor: "middle", rotate: true });
    ci += txt(gx + 4 * cellW + thirdBand + titleBand / 2, gy + 2 * cellH, "Third base", titleFs, pal, { anchor: "middle", rotate: true });
    chartInner = ci;
    chartLinesText = codonsAll.slice(0, 0);
    void chartLinesText;
  }
  let totalW = strandsW, totalH = strandsH;
  let chartX = 0, chartY = 0, strandsX = 0, strandsY = 0;
  if (showMode !== "strands") {
    const besides = showMode === "both" && strandsW > 0;
    const right = besides && oneOf(s.chartAt, ["right", "below"] as const, "right") === "right";
    chartX = right ? strandsW + 48 : 0;
    chartY = besides && !right ? strandsH + 40 : 0;
    if (right) chartY = Math.max(0, (strandsH - chartH) / 2);
    totalW = Math.max(totalW, chartX + chartW);
    totalH = Math.max(totalH, chartY + chartH);
    if (right && chartH > strandsH) strandsY = (chartH - strandsH) / 2;
    if (besides && !right) {
      if (chartW > strandsW) strandsX = (chartW - strandsW) / 2;
      else chartX = (strandsW - chartW) / 2;
    }
  }
  let inner = "";
  const ENDS_ROW: Record<string, [string, string]> = { coding: ["5′", "3′"], template: ["3′", "5′"], mrna: ["5′", "3′"], trna: ["3′", "5′"] };
  const basePaint = (base: string, blank: boolean): { fill: string | null; op?: number } => {
    if (blank || !boolVal(s.color, false) || pal.mode === "print") return { fill: knockoutFill(pal) };
    const idx: Record<string, number> = { A: 4, C: 1, G: 0, T: 2, U: 2 };
    return { fill: seriesPaint(pal, idx[base] ?? 0), op: 0.45 };
  };
  if (showStrands && n > 0) {
    // backbones + peptide links first
    for (let ri = 0; ri < rows.length; ri++) {
      const r = rows[ri];
      const lr = lrows[ri];
      if ((r.id === "coding" || r.id === "template" || r.id === "mrna") && r.boxes.length) {
        const x0 = left + colX(r.boxes[0].col);
        const x1 = left + colX(r.boxes[r.boxes.length - 1].col) + boxPx;
        inner += seg(x0 + boxPx / 2, lr.mid, x1 - boxPx / 2, lr.mid, ink, { width: 2 });
      }
    }
    if (bondsOn) {
      const codingRow = rows.find((r) => r.id === "coding");
      const templateRow = rows.find((r) => r.id === "template");
      const codingL = lrows.find((l) => l.id === "coding");
      const templateL = lrows.find((l) => l.id === "template");
      if (codingRow && templateRow && codingL && templateL) {
        codingRow.boxes.forEach((b, col) => {
          const t = templateRow.boxes[col];
          if (!t || b.blank || t.blank) return;
          const count = reading.coding[col] === "G" || reading.coding[col] === "C" ? 3 : 2;
          const stepB = boxPx * 0.2;
          for (let j = 0; j < count; j++) {
            const x = left + colX(b.col) + boxPx / 2 + (j - (count - 1) / 2) * stepB;
            inner += seg(x, codingL.y + boxPx + 3, x, templateL.y - 3, ink, { width: 1.5, dash: "3 2.5" });
          }
        });
      }
    }
    if (boolVal(s.brackets, false)) {
      const mrnaL = lrows.find((l) => l.id === "mrna");
      if (mrnaL) {
        const by = mrnaL.y + boxPx + 4;
        for (const c of translation.codons.filter((c) => c.code !== null)) {
          const x0 = left + colX(c.at) + 3;
          const x1 = left + colX(c.at + 2) + boxPx - 3;
          inner += pathEl(`M${f2(x0)},${f2(by)}V${f2(by + bracketH - 8)}H${f2(x1)}V${f2(by)}`, null, ink, { width: 1.5 });
        }
      }
    }
    rows.forEach((r, ri) => {
      const lr = lrows[ri];
      if (!lr) return;
      const linesNm = nameLinesMap.get(r.id) ?? [];
      if (rowNamesMode === "shown") linesNm.forEach((ln, i) => {
        inner += txt(0, lr.mid + (i - (linesNm.length - 1) / 2) * nameFs * 1.2 + nameFs * 0.35, ln, nameFs, pal, { anchor: "start", bold: true });
      });
      else if (rowNamesMode === "blank") inner += seg(0, lr.mid + nameFs * 0.5, nameW, lr.mid + nameFs * 0.5, ink, { width: 1.3 });
      if (r.id === "amino") {
        const spanW = 3 * boxPx;
        const maxW = spanW + gapPx - Math.max(8, 6 * kk);
        const padB = 16 * kk;
        const wideOf = (t: string, size: number) => dnaTextW(t, size) * 1.1;
        const typical = oneOf(s.aminoNames, ["three", "one", "full"] as const, "three") === "full" ? maxW : Math.min(maxW, Math.max(beadH, wideOf(oneOf(s.aminoNames, ["three", "one", "full"] as const, "three") === "one" ? "W" : "Met", aminoFs) + padB));
        const beadStyle = oneOf(s.aminoStyle, ["beads", "text"] as const, "beads") === "beads";
        r.aminos.forEach((a) => {
          const cx = left + colX(a.col) + spanW / 2;
          if (!beadStyle) {
            if (a.blank) inner += seg(cx - maxW / 2, lr.mid + aminoFs * 0.5, cx + maxW / 2, lr.mid + aminoFs * 0.5, ink, { width: 1.3 });
            else inner += txt(cx, lr.mid + aminoFs * 0.35, a.name, Math.min(aminoFs, (maxW - 4) / Math.max(wideOf(a.name, 1), 1e-9)), pal, { anchor: "middle", bold: true });
            return;
          }
          if (a.stop && !a.blank) { inner += txt(cx, lr.mid + aminoFs * 0.35, "Stop", aminoFs, pal, { anchor: "middle", bold: true }); return; }
          const want = a.blank ? typical : Math.max(beadH, wideOf(a.name, aminoFs) + padB);
          const bw = Math.min(maxW, Math.max(typical, want));
          const fit = Math.min(aminoFs, (bw - padB) / Math.max(wideOf(a.name, 1), 1e-9));
          inner += rectEl(cx - bw / 2, lr.mid - beadH / 2, bw, beadH, knockoutFill(pal), ink, { width: 2, rx: beadH / 2 });
          if (!a.blank && a.name) inner += txt(cx, lr.mid + fit * 0.35, a.name, fit, pal, { anchor: "middle", bold: true });
        });
        if (beadStyle) {
          const chain = r.aminos.filter((a) => !a.stop);
          for (let i = 1; i < chain.length; i++) {
            const a1 = chain[i - 1], a2 = chain[i];
            const x1 = left + colX(a1.col) + spanW / 2;
            const x2 = left + colX(a2.col) + spanW / 2;
            const wOf = (a: ABox): number => {
              const want = a.blank ? typical : Math.max(beadH, wideOf(a.name, aminoFs) + padB);
              return Math.min(maxW, Math.max(typical, want));
            };
            inner += seg(x1 + wOf(a1) / 2, lr.mid, x2 - wOf(a2) / 2, lr.mid, ink, { width: 2 });
          }
        }
        return;
      }
      r.boxes.forEach((b) => {
        const bp = basePaint(b.base, b.blank);
        inner += rectEl(left + colX(b.col), lr.y, boxPx, boxPx, bp.fill, ink, { width: 1.5, fillOpacity: bp.op });
        if (!b.blank) inner += txt(left + colX(b.col) + boxPx / 2, lr.y + boxPx / 2 + fs * 0.35, b.base, fs, pal, { anchor: "middle", bold: true });
      });
      if (!r.boxes.length) return;
      const x0 = left + colX(r.boxes[0].col);
      const x1 = left + colX(r.boxes[r.boxes.length - 1].col) + boxPx;
      const ends = ENDS_ROW[r.id];
      if (endsMode === "shown" && ends) {
        inner += txt(x0 - 6 * kk, lr.mid + endFs * 0.35, ends[0], endFs, pal, { anchor: "end" });
        inner += txt(x1 + 6 * kk, lr.mid + endFs * 0.35, ends[1], endFs, pal, { anchor: "start" });
      } else if (endsMode === "blank") {
        const wEnd = endW - 10 * kk;
        const by = lr.mid + endFs * 0.5;
        inner += seg(x0 - 5 * kk - wEnd, by, x0 - 5 * kk, by, ink, { width: 1.3 });
        inner += seg(x1 + 5 * kk, by, x1 + 5 * kk + wEnd, by, ink, { width: 1.3 });
      }
    });
  }
  let emptyInner = "";
  if (showStrands && !n && showMode === "strands") {
    emptyInner = txt(160, 30, "Type a DNA or mRNA sequence", 16, pal, { anchor: "middle", paint: pal.muted });
    totalW = 320; totalH = 60;
  }
  const strandsInner = `<g transform="translate(${f2(strandsX)} ${f2(strandsY)})">${inner}${emptyInner}</g>`;
  const chartWrapped = showMode !== "strands" ? `<g transform="translate(${f2(chartX)} ${f2(chartY)})">${chartInner}</g>` : "";
  const answers: string[] = [];
  if (boolVal(s.answerKey, false)) {
    if (showMode === "chart") {
      const stops = [...CODONS].filter(([, a]) => a === null).map(([c]) => c);
      answers.push(`Start codon: AUG (${aminoNameOf(CODONS.get("AUG") as Amino, oneOf(s.aminoNames, ["three", "one", "full"] as const, "three"))})`);
      answers.push(`Stop codons: ${stops.join(", ")}`);
    } else {
      const inCodons = (bases: string): string => {
        const st = translation.start;
        if (st === null) return bases;
        const parts = st > 0 ? [bases.slice(0, st)] : [];
        for (let i = st; i < bases.length; i += 3) parts.push(bases.slice(i, i + 3));
        return parts.join(" ");
      };
      for (const r of rows) {
        const nm = rowNameOf(r.id);
        if (r.id === "coding") answers.push(`${nm}: 5′-${inCodons(reading.coding)}-3′`);
        else if (r.id === "template") answers.push(`${nm}: 3′-${inCodons(reading.template)}-5′`);
        else if (r.id === "mrna") answers.push(`${nm}: 5′-${inCodons(reading.mrna)}-3′`);
        else if (r.id === "trna") {
          const antic = translation.codons.filter((c) => c.code !== null && c.code !== "Stop").map((c) => dnaComplement(c.bases, true));
          answers.push(`${nm}: ${antic.length ? antic.join(" ") : "none"}`);
        } else {
          const namesOnly = r.aminos.filter((a) => !a.stop).map((a) => a.name);
          const sep = oneOf(s.aminoNames, ["three", "one", "full"] as const, "three") === "full" ? " – " : "–";
          answers.push(`${nm}: ${namesOnly.length ? namesOnly.join(sep) : "none"}${translation.codons.some((c) => c.code === "Stop") ? ", then Stop" : ""}`);
        }
      }
      for (const m of mistakesList) answers.push(`Mistake: ${rowNameOf(m.row)} base ${m.place} should be ${m.correct}, not ${m.base}`);
    }
  }
  const allInner = strandsInner + chartWrapped;
  const iw2 = Math.max(totalW, 20), ih2 = Math.max(totalH, 20);
  return framed(WIn, HIn, pal, iw2, ih2, allInner, frameTitleOf(s), answers);
};
// ================= Osmosis and Tonicity =================
const PANEL_W = 320, PANEL_H = 260;
const RADII: Record<string, number> = { xs: 6, s: 10, m: 15, l: 20, xl: 26 };
type OPart = { region: Pt[]; holes: Pt[][] };
type Crossing = { inner: Pt; outer: Pt };
type ODrawing =
  | { kind: "blood"; cell: Pt[]; pale?: { cx: number; cy: number; r: number }; torn: string[]; bits: string[] }
  | { kind: "plant"; wall: Pt[][]; membrane: Pt[]; vacuole: Pt[]; nucleus: { cx: number; cy: number; r: number }; chloroplasts: Array<{ cx: number; cy: number; angle: number }>; gap?: Pt[][] }
  | { kind: "beaker"; liquidA: Pt[]; liquidB: Pt[]; surfaces: Array<[Pt, Pt]>; membrane: [Pt, Pt] }
  | { kind: "utube"; liquidA: Pt[]; liquidB: Pt[]; surfaces: Array<[Pt, Pt]>; membrane: [Pt, Pt]; outer: string; inner: string }
  | { kind: "bag"; liquid: Pt[]; surfaces: Array<[Pt, Pt]>; bag: Pt[]; knot: string; stringSeg: [Pt, Pt]; rod: [Pt, Pt] };
type OShape = { drawing: ODrawing; inside: OPart[]; outside: OPart[]; crossings: Crossing[]; anchors: Array<{ key: string; at: Pt }>; membraneTop?: Pt; sideX: [number, number] };
const oRegion = (pts: Pt[]): Pt[] => pts.map((p) => ({ x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000 }));
const oAround = (cx: number, cy: number, radius: (a: number) => number, nn = 120): Pt[] =>
  Array.from({ length: nn }, (_, i) => { const a = (2 * Math.PI * i) / nn; const r = radius(a); return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; });
function oRoundedRect(x: number, y: number, w: number, h: number, rc: number, per = 8): Pt[] {
  const corner = (cx: number, cy: number, from: number): Pt[] =>
    Array.from({ length: per + 1 }, (_, i) => { const a = ((from + (90 * i) / per) * Math.PI) / 180; return { x: cx + rc * Math.cos(a), y: cy + rc * Math.sin(a) }; });
  return [...corner(x + w - rc, y + rc, -90), ...corner(x + w - rc, y + h - rc, 0), ...corner(x + rc, y + h - rc, 90), ...corner(x + rc, y + rc, 180)];
}
function oRayHit(points: Pt[], c: Pt, angleDeg: number): Pt {
  const dx = Math.cos((angleDeg * Math.PI) / 180), dy = Math.sin((angleDeg * Math.PI) / 180);
  let best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j], b = points[i];
    const ex = b.x - a.x, ey = b.y - a.y;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a.x - c.x) * ey - (a.y - c.y) * ex) / den;
    const u = ((a.x - c.x) * dy - (a.y - c.y) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return { x: c.x + best * dx, y: c.y + best * dy };
}
function oSample(ptsIn: Pt[], per = 12): Pt[] {
  const n2 = ptsIn.length;
  if (n2 < 2) return ptsIn;
  const at2 = (i: number): Pt => ptsIn[(i + n2) % n2];
  const out: Pt[] = [];
  for (let i = 0; i < n2; i++) {
    const p0 = at2(i - 1), p1 = at2(i), p2 = at2(i + 1), p3 = at2(i + 2);
    const c1: Pt = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2: Pt = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    for (let k = 0; k < per; k++) {
      const t = k / per, u = 1 - t;
      out.push({ x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x, y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y });
    }
  }
  return out;
}
const oBlob = (cx: number, cy: number, rx: number, ry: number, wobble: number[]): Pt[] =>
  wobble.map((w, i) => { const a = (i / wobble.length) * 2 * Math.PI; return { x: cx + rx * (1 + w) * Math.cos(a), y: cy + ry * (1 + w) * Math.sin(a) }; });
const O_BOX = oRoundedRect(8, 8, PANEL_W - 16, PANEL_H - 16, 16);
const O_CX = PANEL_W / 2, O_CY = PANEL_H / 2;
function oBloodScene(outcome: string): OShape {
  const crenated = outcome === "crenated";
  const big = outcome === "swollen" || outcome === "burst";
  const R = crenated ? 60 : big ? 94 : 76;
  const BUMPS = 14;
  const spike = (a: number): number => R + 9 * ((1 + Math.cos(BUMPS * a)) / 2) ** 3;
  const outline = oAround(O_CX, O_CY, crenated ? spike : () => R, crenated ? 280 : 120);
  const reach = crenated ? R + 9 : R;
  const torn: string[] = [];
  const bits: string[] = [];
  if (outcome === "burst") {
    const gaps = [25, 150, 265];
    const GAP = 26;
    gaps.forEach((g, i) => {
      const from = g + GAP / 2;
      const to = (gaps[(i + 1) % gaps.length] + (i + 1 === gaps.length ? 360 : 0)) - GAP / 2;
      const pts: Pt[] = [];
      for (let a = from; a <= to; a += 3) pts.push({ x: O_CX + R * Math.cos((a * Math.PI) / 180), y: O_CY + R * Math.sin((a * Math.PI) / 180) });
      const flick = (a: number): Pt => ({ x: O_CX + (R + 7) * Math.cos((a * Math.PI) / 180), y: O_CY + (R + 7) * Math.sin((a * Math.PI) / 180) });
      const seq = [flick(from - 3), ...pts, flick(to + 3)];
      torn.push(seq.map((p, j) => `${j ? "L" : "M"}${f2(p.x)},${f2(p.y)}`).join(""));
      const at3 = (r: number, dd: number): Pt => ({ x: O_CX + r * Math.cos(((g + dd) * Math.PI) / 180), y: O_CY + r * Math.sin(((g + dd) * Math.PI) / 180) });
      bits.push([at3(R + 18, -5), at3(R + 21, 0), at3(R + 18, 5)].map((p, j) => `${j ? "L" : "M"}${f2(p.x)},${f2(p.y)}`).join(""));
    });
  }
  const side = (a: number, dd: number): Crossing => {
    const ux = Math.cos((a * Math.PI) / 180), uy = Math.sin((a * Math.PI) / 180);
    return { inner: { x: O_CX + (R - dd) * ux, y: O_CY + (R - dd) * uy }, outer: { x: O_CX + (reach + dd) * ux, y: O_CY + (reach + dd) * uy } };
  };
  return {
    drawing: { kind: "blood", cell: outline, pale: big ? undefined : { cx: O_CX, cy: O_CY, r: R * 0.42 }, torn, bits },
    inside: [{ region: oRegion(oAround(O_CX, O_CY, () => R, 120)), holes: [] }],
    outside: [{ region: oRegion(O_BOX), holes: [oRegion(crenated ? oAround(O_CX, O_CY, () => reach, 120) : outline)] }],
    crossings: [side(180, 26), side(0, 26), side(-90, 24), side(90, 24), side(225, 24)],
    anchors: [{ key: "membrane", at: { x: O_CX + R * Math.cos((215 * Math.PI) / 180), y: O_CY + R * Math.sin((215 * Math.PI) / 180) } }],
    sideX: [PANEL_W / 4, (3 * PANEL_W) / 4],
  };
}
const O_SHRUNK = [0.02, -0.03, 0.04, 0.0, -0.02, 0.03, -0.01, 0.03, -0.03, 0.01];
function oPlantScene(outcome: string): OShape {
  const turgid = outcome === "turgid";
  const plasmolyzed = outcome === "plasmolyzed";
  const W2 = turgid ? 208 : 200, H2 = turgid ? 146 : 138;
  const x = O_CX - W2 / 2, y = O_CY - H2 / 2;
  const WALL = 9;
  const wallOuter = oRoundedRect(x, y, W2, H2, turgid ? 30 : 20);
  const wallInner = oRoundedRect(x + WALL, y + WALL, W2 - 2 * WALL, H2 - 2 * WALL, (turgid ? 30 : 20) - WALL * 0.6);
  let membrane: Pt[], vacuole: Pt[];
  const c: Pt = { x: O_CX, y: O_CY };
  if (plasmolyzed) {
    membrane = oSample(oBlob(O_CX, O_CY + 2, 62, 38, O_SHRUNK), 12);
    vacuole = oSample(oBlob(O_CX + 8, O_CY + 2, 40, 22, O_SHRUNK.map((w) => w * 0.6)), 12);
  } else {
    membrane = oRoundedRect(x + WALL + 1.5, y + WALL + 1.5, W2 - 2 * WALL - 3, H2 - 2 * WALL - 3, 14);
    const [leftRoom2, edge] = turgid ? [34, 9] : [44, 18];
    const mx = x + WALL + 1.5, my = y + WALL + 1.5;
    const mw = W2 - 2 * WALL - 3, mh = H2 - 2 * WALL - 3;
    vacuole = oRoundedRect(mx + leftRoom2, my + edge, mw - leftRoom2 - edge, mh - 2 * edge, 18);
  }
  const band = (angle: number) => {
    const mPt = oRayHit(membrane, c, angle);
    const vPt = oRayHit(vacuole, c, angle);
    return { mid: { x: (mPt.x + vPt.x) / 2, y: (mPt.y + vPt.y) / 2 }, width: Math.hypot(mPt.x - vPt.x, mPt.y - vPt.y) };
  };
  const nPt = band(205);
  const nucleus = { cx: nPt.mid.x, cy: nPt.mid.y, r: Math.max(6, Math.min(12, nPt.width / 2 - 3)) };
  const chloroplasts = [-60, -115, 62, 118, 25]
    .map((a) => ({ a, ...band(a) }))
    .filter((b2) => b2.width >= 10)
    .map((b2) => ({ cx: b2.mid.x, cy: b2.mid.y, angle: b2.a + 90 }));
  const innerAt = (a: number, dd: number, from: Pt[]): Pt => {
    const p = oRayHit(from, c, a);
    return { x: p.x - dd * Math.cos((a * Math.PI) / 180), y: p.y - dd * Math.sin((a * Math.PI) / 180) };
  };
  const outerAt = (a: number, dd: number): Pt => {
    const p = oRayHit(wallOuter, c, a);
    return { x: p.x + dd * Math.cos((a * Math.PI) / 180), y: p.y + dd * Math.sin((a * Math.PI) / 180) };
  };
  const crossing = (a: number): Crossing => ({ inner: innerAt(a, 16, membrane), outer: outerAt(a, 20) });
  const outside: OPart[] = [{ region: oRegion(O_BOX), holes: [oRegion(wallOuter)] }];
  if (plasmolyzed) outside.push({ region: oRegion(wallInner), holes: [oRegion(membrane)] });
  const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  return {
    drawing: { kind: "plant", wall: [wallOuter, wallInner], membrane, vacuole, nucleus, chloroplasts, gap: plasmolyzed ? [wallInner, membrane] : undefined },
    inside: [{ region: oRegion(vacuole), holes: [] }],
    outside,
    crossings: [crossing(180), crossing(0), crossing(-90), crossing(90), crossing(30)],
    anchors: [
      { key: "wall", at: lerpPt(oRayHit(wallOuter, c, -150), oRayHit(wallInner, c, -150), 0.5) },
      { key: "membrane", at: oRayHit(membrane, c, 128) },
      { key: "vacuole", at: innerAt(158, 8, vacuole) },
    ],
    sideX: [PANEL_W / 4, (3 * PANEL_W) / 4],
  };
}
const oLevelShift = (outcome: string, strength: number): number => (outcome === "rises-a" || outcome === "rises-b" ? (outcome === "rises-a" ? -1 : 1) * (22 + 40 * strength) : 0);
function oBeakerScene(outcome: string, strength: number): OShape {
  const L = 28, R = 292, TOP = 22, BOTTOM = 248, MID = PANEL_W / 2;
  const LEVEL = 96;
  const shift = oLevelShift(outcome, strength);
  const yA = LEVEL + shift / 2, yB = LEVEL - shift / 2;
  const half = 1.5;
  const liquidA: Pt[] = [{ x: L + half, y: yA }, { x: MID - half, y: yA }, { x: MID - half, y: BOTTOM - half }, { x: L + half, y: BOTTOM - half }];
  const liquidB: Pt[] = [{ x: MID + half, y: yB }, { x: R - half, y: yB }, { x: R - half, y: BOTTOM - half }, { x: MID + half, y: BOTTOM - half }];
  const deep = Math.max(yA, yB);
  const at2 = (t: number): Crossing => { const yy2 = deep + t * (BOTTOM - deep); return { inner: { x: MID - 30, y: yy2 }, outer: { x: MID + 30, y: yy2 } }; };
  return {
    drawing: { kind: "beaker", liquidA, liquidB, surfaces: [[{ x: L, y: yA }, { x: MID, y: yA }], [{ x: MID, y: yB }, { x: R, y: yB }]], membrane: [{ x: MID, y: TOP - 8 }, { x: MID, y: BOTTOM }] },
    inside: [{ region: oRegion(liquidA), holes: [] }],
    outside: [{ region: oRegion(liquidB), holes: [] }],
    crossings: [at2(0.36), at2(0.36), at2(0.66), at2(0.87), at2(0.16)],
    anchors: [],
    membraneTop: { x: MID, y: TOP - 8 },
    sideX: [(L + MID) / 2, (MID + R) / 2],
  };
}
function oUtubeScene(outcome: string, strength: number): OShape {
  const R = 112, r = 16, BY = 140, TOP = 12;
  const LEVEL = 66;
  const shift = oLevelShift(outcome, strength);
  const yA = LEVEL + shift / 2, yB = LEVEL - shift / 2;
  const half = 1.5;
  const arc = (radius: number, from: number, to: number): Pt[] =>
    Array.from({ length: 19 }, (_, i) => { const a = ((from + ((to - from) * i) / 18) * Math.PI) / 180; return { x: O_CX + radius * Math.cos(a), y: BY + radius * Math.sin(a) }; });
  const liquidA: Pt[] = [{ x: O_CX - R + half, y: yA }, ...arc(R - half, 180, 90), ...arc(r + half, 90, 180), { x: O_CX - r - half, y: yA }];
  const liquidB: Pt[] = [{ x: O_CX + r + half, y: yB }, ...arc(r + half, 0, 90), ...arc(R - half, 90, 0), { x: O_CX + R - half, y: yB }];
  const at2 = (t: number): Crossing => { const yy2 = BY + r + t * (R - r); return { inner: { x: O_CX - 26, y: yy2 }, outer: { x: O_CX + 26, y: yy2 } }; };
  return {
    drawing: {
      kind: "utube", liquidA, liquidB,
      surfaces: [[{ x: O_CX - R, y: yA }, { x: O_CX - r, y: yA }], [{ x: O_CX + r, y: yB }, { x: O_CX + R, y: yB }]],
      membrane: [{ x: O_CX, y: BY + r - 4 }, { x: O_CX, y: BY + R + 4 }],
      outer: `M${f2(O_CX - R)},${f2(TOP)}V${f2(BY)}A${f2(R)},${f2(R)} 0 0 0 ${f2(O_CX + R)},${f2(BY)}V${f2(TOP)}`,
      inner: `M${f2(O_CX - r)},${f2(TOP)}V${f2(BY)}A${f2(r)},${f2(r)} 0 0 0 ${f2(O_CX + r)},${f2(BY)}V${f2(TOP)}`,
    },
    inside: [{ region: oRegion(liquidA), holes: [] }],
    outside: [{ region: oRegion(liquidB), holes: [] }],
    crossings: [at2(0.3), at2(0.3), at2(0.7), at2(0.5)],
    anchors: [],
    membraneTop: { x: O_CX, y: BY + r - 4 },
    sideX: [O_CX - (R + r) / 2, O_CX + (R + r) / 2],
  };
}
function oBagScene(outcome: string): OShape {
  const L = 24, R = 296, BOTTOM = 250, LEVEL = 78;
  const w = outcome === "swells" ? 158 : outcome === "shrinks" ? 92 : 124;
  const top = 100, bottom = 234;
  const slack = outcome === "shrinks" ? 6 : 0;
  const across = (k: number): number => w / 2 + (k % 2 ? slack : -slack);
  const down = [top + 22, top + 52, top + 82, bottom - 26];
  const ring: Pt[] = [
    { x: O_CX - 5, y: 62 }, { x: O_CX + 5, y: 62 }, { x: O_CX + 12, y: 78 }, { x: O_CX + w / 2 - 8, y: top },
    ...down.map((yy2, k): Pt => ({ x: O_CX + across(k), y: yy2 })),
    { x: O_CX + w * 0.3, y: bottom }, { x: O_CX - w * 0.3, y: bottom },
    ...down.map((yy2, k): Pt => ({ x: O_CX - across(k), y: yy2 })).reverse(),
    { x: O_CX - w / 2 + 8, y: top }, { x: O_CX - 12, y: 78 },
  ];
  const outline = oSample(ring, 10);
  const contents = outline.filter((p) => p.y >= LEVEL + 10);
  const half = 1.5;
  const liquid: Pt[] = [{ x: L + half, y: LEVEL }, { x: R - half, y: LEVEL }, { x: R - half, y: BOTTOM - half }, { x: L + half, y: BOTTOM - half }];
  const side = (yy2: number, dir: number, dd = 24): Crossing => {
    const p = oRayHit(outline, { x: O_CX, y: yy2 }, dir > 0 ? 0 : 180);
    return { inner: { x: p.x - dir * dd, y: yy2 }, outer: { x: p.x + dir * (dd - 2), y: yy2 } };
  };
  return {
    drawing: {
      kind: "bag", liquid, surfaces: [[{ x: L, y: LEVEL }, { x: R, y: LEVEL }]], bag: outline,
      knot: `M${f2(O_CX - 8)},56Q${f2(O_CX)},50 ${f2(O_CX + 8)},56Q${f2(O_CX)},62 ${f2(O_CX - 8)},56Z`,
      stringSeg: [{ x: O_CX, y: 52 }, { x: O_CX, y: 16 }], rod: [{ x: L - 14, y: 16 }, { x: R + 14, y: 16 }],
    },
    inside: [{ region: oRegion(contents), holes: [] }],
    outside: [{ region: oRegion(liquid), holes: [oRegion(outline)] }],
    crossings: [side(140, -1), side(140, 1), side(198, 1), side(198, -1), side(116, 1)],
    anchors: [{ key: "membrane", at: oRayHit(outline, { x: O_CX, y: 176 }, 180) }],
    sideX: [PANEL_W / 4, (3 * PANEL_W) / 4],
  };
}
function oSceneShape(scene: string, outcome: string, strength = 0): OShape {
  if (scene === "blood") return oBloodScene(outcome);
  if (scene === "plant") return oPlantScene(outcome);
  if (scene === "beaker") return oBeakerScene(outcome, strength);
  if (scene === "utube") return oUtubeScene(outcome, strength);
  return oBagScene(outcome);
}
const oRegionArea = (region: Pt[]): number => {
  let twice = 0;
  for (let i = 0, j = region.length - 1; i < region.length; j = i++) twice += region[j].x * region[i].y - region[i].x * region[j].y;
  return Math.abs(twice) / 2;
};
const oPartArea = (p: OPart): number => oRegionArea(p.region) - p.holes.reduce((sum, h) => sum + oRegionArea(h), 0);
const oAreaOf = (parts: OPart[]): number => parts.reduce((sum, p) => sum + oPartArea(p), 0);
function oInside(p: Pt, region: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = region.length - 1; i < region.length; j = i++) {
    const a = region[i], b = region[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function oEdgeD2(p: Pt, region: Pt[]): number {
  let best = Infinity;
  for (let i = 0, j = region.length - 1; i < region.length; j = i++) {
    const a = region[j], b = region[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
    const ex = a.x + t * dx - p.x, ey = a.y + t * dy - p.y;
    best = Math.min(best, ex * ex + ey * ey);
  }
  return best;
}
type DiscT = { x: number; y: number; r: number; look: { size: string; shade: string; charge: string }; soluteIdx: number };
function oScatter(kinds: Array<{ count: number; r: number; look: DiscT["look"]; soluteIdx: number }>, regionIn: Pt[], seed: number, holes: Pt[][], placed: DiscT[]): DiscT[] {
  const region = oRegion(regionIn);
  const cutouts = holes.map((h) => oRegion(h));
  const rand = mulberry(seed);
  const wanted = kinds.flatMap((kind, order) => Array.from({ length: clamp(Math.round(kind.count), 0, 200) }, () => ({ kind, order })));
  wanted.sort((a, b) => b.kind.r - a.kind.r || a.order - b.order);
  if (!region.length) return [];
  const left = Math.min(...region.map((p) => p.x)), top = Math.min(...region.map((p) => p.y));
  const width = Math.max(...region.map((p) => p.x)) - left;
  const height = Math.max(...region.map((p) => p.y)) - top;
  const gap = 3;
  const fits = (d: DiscT): boolean =>
    oInside(d, region) && oEdgeD2(d, region) >= (d.r + gap) ** 2 && cutouts.every((hole) => !oInside(d, hole) && oEdgeD2(d, hole) >= (d.r + gap) ** 2);
  const near: DiscT[] = [...placed];
  const out: DiscT[] = [];
  const full = new Set<number>();
  for (const { kind, order } of wanted) {
    let found: DiscT | undefined;
    for (let i = 0; i < 400 && !full.has(order) && !found; i++) {
      const cand: DiscT = { x: Math.round((left + rand() * width) * 1000) / 1000, y: Math.round((top + rand() * height) * 1000) / 1000, r: kind.r, look: kind.look, soluteIdx: kind.soluteIdx };
      if (fits(cand) && near.every((o) => (cand.x - o.x) ** 2 + (cand.y - o.y) ** 2 >= (cand.r + o.r + gap) ** 2)) found = cand;
    }
    if (found) { out.push(found); near.push(found); } else full.add(order);
  }
  return out;
}
const O_SIZES = ["xs", "s", "m", "l", "xl"] as const;
const O_SHADES = ["white", "light", "gray", "dark", "black"] as const;
const O_CHARGES = ["", "+", "-", "2+", "2-", "3+", "3-"] as const;
const osmosisDefaults: Record<string, unknown> = {
  scene: "blood", view: "three", threeShows: "result", order: "in-order", orderSeed: 1, unit: "%",
  on1: true, name1: "NaCl", size1: "s", shade1: "gray", charge1: "", cross1: false, in1: 0.9, out1: 5,
  on2: false, name2: "glucose", size2: "s", shade2: "white", charge2: "", cross2: true, in2: 0, out2: 0,
  on3: false, name3: "starch", size3: "l", shade3: "dark", charge3: "", cross3: false, in3: 0, out3: 0,
  seed: 1, water: true, burst: false, color: true, key: true,
  waterArrows: "show", soluteArrows: "show", concMode: "text", tonicityMode: "text", membraneMode: "text", membrane: "",
  partsMode: "none", stateMode: "text", titleMode: "none", title: "", answerKey: false,
};
const osmosisRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const scene = oneOf(s.scene, ["blood", "plant", "beaker", "utube", "bag"] as const, "blood");
  const isCell = scene === "blood" || scene === "plant";
  const twoSided = scene === "beaker" || scene === "utube";
  let view = oneOf(s.view, ["start", "result", "both", "three"] as const, "three");
  if (view === "three" && !isCell) view = "both";
  const unit = oneOf(s.unit, ["%", "M", "mM"] as const, "%");
  type Solute = { index: number; on: boolean; name: string; size: string; shade: string; charge: string; cross: boolean; inside: number; outside: number };
  const soluteOf = (i: number): Solute => {
    const nn = i + 1;
    const fb = i === 0 ? { on: true, name: "NaCl", size: "s", shade: "gray", inside: 0.9, outside: 5, cross: false } : i === 1 ? { on: false, name: "glucose", size: "s", shade: "white", inside: 0, outside: 0, cross: true } : { on: false, name: "starch", size: "l", shade: "dark", inside: 0, outside: 0, cross: false };
    return {
      index: i, on: boolVal(s[`on${nn}`], fb.on), name: strVal(s[`name${nn}`], fb.name, 30),
      size: oneOf(s[`size${nn}`], O_SIZES, fb.size as (typeof O_SIZES)[number]),
      shade: oneOf(s[`shade${nn}`], O_SHADES, fb.shade as (typeof O_SHADES)[number]),
      charge: oneOf(s[`charge${nn}`], O_CHARGES, ""),
      cross: boolVal(s[`cross${nn}`], fb.cross),
      inside: numVal(s[`in${nn}`], fb.inside, 0, 1000), outside: numVal(s[`out${nn}`], fb.outside, 0, 1000),
    };
  };
  const solutesAll = [0, 1, 2].map(soluteOf).filter((x) => x.on);
  const soluteNameOf = (x: Solute): string => x.name.trim() || `Solute ${x.index + 1}`;
  const round6 = (nn: number): number => Math.round(nn * 1e6) / 1e6;
  const amountOf = (nn: number): string => { const v = String(round6(nn)); return unit === "%" ? `${v}%` : `${v} ${unit}`; };
  const osmotic = (list: Solute[], side: "inside" | "outside"): number => list.filter((x) => !x.cross).reduce((sum, x) => sum + x[side], 0);
  const tonicityOf = (inside: number, outside: number): string => {
    if (Math.abs(outside - inside) <= 1e-9 * Math.max(Math.abs(inside), Math.abs(outside))) return "isotonic";
    return outside > inside ? "hypertonic" : "hypotonic";
  };
  const outcomeOf = (t: string): string => {
    if (scene === "blood") return t === "hypertonic" ? "crenated" : t === "isotonic" ? "normal" : boolVal(s.burst, false) ? "burst" : "swollen";
    if (scene === "plant") return t === "hypertonic" ? "plasmolyzed" : t === "isotonic" ? "flaccid" : "turgid";
    if (twoSided) return t === "hypertonic" ? "rises-b" : t === "isotonic" ? "level" : "rises-a";
    return t === "hypertonic" ? "shrinks" : t === "isotonic" ? "same" : "swells";
  };
  type PanelT = { solutes: Solute[]; tonicity: string; outcome: string; strength: number; letter?: string; slot?: number };
  const panelOf = (list: Solute[], letter?: string, slot?: number): PanelT => {
    const inside = osmotic(list, "inside"), outside = osmotic(list, "outside");
    const tonicity = tonicityOf(inside, outside);
    const total = inside + outside;
    return { solutes: list, tonicity, outcome: outcomeOf(tonicity), strength: total > 0 ? Math.abs(outside - inside) / total : 0, letter, slot };
  };
  const threeOrder = (): number[] => {
    if (oneOf(s.order, ["in-order", "shuffled"] as const, "in-order") === "in-order") return [0, 1, 2];
    const orders = [[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    return orders[Math.floor(mulberry(numVal(s.orderSeed, 1, 1, 999999))() * orders.length)] ?? [0, 1, 2];
  };
  const FACTORS = [0.5, 1, 2];
  const panels: PanelT[] = view === "three" && isCell
    ? threeOrder().map((k2, i) => panelOf(solutesAll.map((x) => ({ ...x, outside: round6(x.inside * FACTORS[k2]) })), "ABC"[i], k2))
    : [panelOf(solutesAll)];
  type Pic = { panel: PanelT; phase: string };
  const pics: Pic[] = view === "three" ? panels.map((p) => ({ panel: p, phase: oneOf(s.threeShows, ["result", "start"] as const, "result") }))
    : view === "both" ? [{ panel: panels[0], phase: "start" }, { panel: panels[0], phase: "result" }]
    : [{ panel: panels[0], phase: view }];
  void panels;
  const shapeOfPic = (p: Pic, phase: string): OShape => oSceneShape(scene, phase === "start" ? "start" : p.panel.outcome, p.panel.strength);
  const shapes = pics.map((p) => shapeOfPic(p, p.phase));
  const startShapes = pics.map((p) => shapeOfPic(p, "start"));
  // particle scale (upstream particleScale, BUSIEST 24, FILL 0.35)
  const niceAbove = (want: number): number => {
    if (!(want > 0)) return 1;
    let power = 10 ** Math.floor(Math.log10(want));
    for (;;) { for (const kk2 of [1, 2, 2.5, 5]) if (kk2 * power >= want * (1 - 1e-9)) return kk2 * power; power *= 10; }
  };
  const refArea = Math.max(oAreaOf(startShapes[0].inside), 1);
  const scaleWant = Math.max(0, ...pics.flatMap((p, i) => (["inside", "outside"] as const).map((side) => {
    const area = oAreaOf(startShapes[i][side]);
    const countWant = p.panel.solutes.reduce((sum, x) => sum + x[side], 0) * (area / refArea) / 24;
    const roomWant = p.panel.solutes.reduce((sum, x) => sum + x[side] * Math.PI * ((RADII[x.size] ?? 10) + 3.5) ** 2, 0) / (0.35 * refArea);
    return Math.max(countWant, roomWant);
  })));
  const pScale = niceAbove(scaleWant);
  const soluteCounts = (p: PanelT, startShape: OShape, endShape: OShape, phase: string): Array<{ inside: number; outside: number }> => {
    const startIn = oAreaOf(startShape.inside), startOut = oAreaOf(startShape.outside);
    const cnt = (amount: number, area: number): number => (amount > 0 ? Math.max(1, Math.round(((amount / pScale) * area) / refArea)) : 0);
    return p.solutes.map((x) => {
      const inside = cnt(x.inside, startIn), outside = cnt(x.outside, startOut);
      if (phase === "start" || !x.cross) return { inside, outside };
      const endIn = oAreaOf(endShape.inside), endOut = oAreaOf(endShape.outside);
      const total = inside + outside;
      const evenIn = Math.round((total * endIn) / Math.max(endIn + endOut, 1e-9));
      return { inside: evenIn, outside: total - evenIn };
    });
  };
  const ink = pal.ink;
  const colorOn = boolVal(s.color, true) && pal.mode !== "print";
  const shadeOpacity: Record<string, number> = { white: 1, light: 0.3, gray: 0.55, dark: 0.8, black: 1 };
  type DiscDraw = DiscT;
  const drawDisc = (d2: DiscDraw): string => {
    const isWater = d2.soluteIdx < 0;
    let fill: string | null;
    let fillOp: number | undefined;
    let strokePaint = ink;
    if (isWater) {
      fill = colorOn ? seriesPaint(pal, 5) : knockoutFill(pal);
      fillOp = colorOn ? 0.55 : undefined;
      strokePaint = colorOn ? seriesPaint(pal, 5) : ink;
    } else if (d2.look.shade === "white" && !colorOn) {
      fill = knockoutFill(pal);
    } else if (colorOn) {
      fill = seriesPaint(pal, ((d2.soluteIdx % 6) + 6) % 6);
      fillOp = shadeOpacity[d2.look.shade] ?? 0.7;
      if (d2.look.shade === "white") fillOp = 0.25;
    } else {
      fill = ink;
      fillOp = shadeOpacity[d2.look.shade] ?? 0.7;
      if (d2.look.shade === "white") { fill = knockoutFill(pal); fillOp = undefined; }
    }
    let o = circEl(d2.x, d2.y, d2.r, fill, strokePaint, { width: 1.2, fillOpacity: fillOp });
    if (!isWater && d2.look.charge) {
      const darkDisc = d2.look.shade === "dark" || d2.look.shade === "black" || (!colorOn && d2.look.shade !== "white");
      o += txt(d2.x, d2.y + d2.r * 0.38, d2.look.charge.replace(/-/g, "−"), Math.max(6, d2.r * 0.95), pal, { anchor: "middle", bold: true, paint: darkDisc && fill !== "#ffffff" ? "#ffffff" : ink });
    }
    return o;
  };
  const ellipseEl = (cx: number, cy: number, rx: number, ry: number, angle: number, fill: string | null, stroke: string | null): string =>
    `<ellipse cx="${f2(cx)}" cy="${f2(cy)}" rx="${f2(rx)}" ry="${f2(ry)}" transform="rotate(${f2(angle)} ${f2(cx)} ${f2(cy)})" ${fill ? paintChunk("fill", fill) : `fill="none"`}${stroke ? ` ${strokeAttrs(stroke, 1)}` : ` stroke="none"`} />`;
  const drawSceneDrawing = (d2: ODrawing): string => {
    const solFill = colorOn ? seriesPaint(pal, 5) : knockoutFill(pal);
    const solOp = colorOn ? 0.16 : undefined;
    if (d2.kind === "blood") {
      let o = polyEl(O_BOX, solFill, ink, { width: 1.5, fillOpacity: solOp });
      const cellFill = colorOn ? seriesPaint(pal, 4) : knockoutFill(pal);
      o += polyEl(d2.cell, d2.torn.length ? (colorOn ? seriesPaint(pal, 4) : knockoutFill(pal)) : cellFill, d2.torn.length ? null : (colorOn ? seriesPaint(pal, 4) : ink), { width: 2.5, fillOpacity: colorOn ? 0.45 : undefined, pal });
      if (d2.pale) o += circEl(d2.pale.cx, d2.pale.cy, d2.pale.r, colorOn ? seriesPaint(pal, 4) : knockoutFill(pal), null, { fillOpacity: colorOn ? 0.25 : undefined, pal });
      for (const t of [...d2.torn, ...d2.bits]) o += pathEl(t, null, colorOn ? seriesPaint(pal, 4) : ink, { width: 2.5 });
      return o;
    }
    if (d2.kind === "plant") {
      let o = polyEl(O_BOX, solFill, ink, { width: 1.5, fillOpacity: solOp });
      if (d2.gap) o += polyEl(d2.gap[0], solFill, null, { fillOpacity: solOp });
      o += polyEl(d2.membrane, colorOn ? seriesPaint(pal, 3) : knockoutFill(pal), ink, { width: 1.5, fillOpacity: colorOn ? 0.3 : undefined, pal });
      o += polyEl(d2.wall[0], colorOn ? seriesPaint(pal, 3) : knockoutFill(pal), colorOn ? seriesPaint(pal, 3) : ink, { width: 2, fillOpacity: colorOn ? 0.4 : undefined, pal });
      o += polyEl(d2.vacuole, colorOn ? seriesPaint(pal, 0) : knockoutFill(pal), colorOn ? seriesPaint(pal, 0) : ink, { width: 1.5, fillOpacity: colorOn ? 0.25 : undefined, pal });
      o += circEl(d2.nucleus.cx, d2.nucleus.cy, d2.nucleus.r, colorOn ? seriesPaint(pal, 0) : ink, colorOn ? seriesPaint(pal, 0) : ink, { width: 1.5, fillOpacity: colorOn ? 0.55 : undefined, pal });
      o += circEl(d2.nucleus.cx + d2.nucleus.r * 0.2, d2.nucleus.cy - d2.nucleus.r * 0.15, d2.nucleus.r * 0.38, colorOn ? seriesPaint(pal, 0) : knockoutFill(pal), null, { fillOpacity: colorOn ? 0.8 : undefined, pal });
      for (const ch of d2.chloroplasts) o += ellipseEl(ch.cx, ch.cy, 7, 3.6, ch.angle, colorOn ? seriesPaint(pal, 1) : ink, colorOn ? seriesPaint(pal, 1) : ink);
      return o;
    }
    if (d2.kind === "beaker") {
      let o = polyEl(d2.liquidA, solFill, null, { fillOpacity: solOp });
      o += polyEl(d2.liquidB, solFill, null, { fillOpacity: solOp });
      o += pathEl(`M${f2(21)},22Q28,22 28,30V248H292V30Q292,22 299,22`, null, ink, { width: 3 });
      for (const [a, b2] of d2.surfaces) o += seg(a.x, a.y, b2.x, b2.y, colorOn ? seriesPaint(pal, 5) : ink, { width: 1.5 });
      o += polyEl(ribbonPoly(d2.membrane[0], d2.membrane[1], 2.5), knockoutFill(pal), null);
      o += seg(d2.membrane[0].x, d2.membrane[0].y, d2.membrane[1].x, d2.membrane[1].y, ink, { width: 3, dash: "7 4" });
      return o;
    }
    if (d2.kind === "utube") {
      let o = polyEl(d2.liquidA, solFill, null, { fillOpacity: solOp });
      o += polyEl(d2.liquidB, solFill, null, { fillOpacity: solOp });
      o += pathEl(`${d2.outer} ${d2.inner}`, null, ink, { width: 3 });
      for (const [a, b2] of d2.surfaces) o += seg(a.x, a.y, b2.x, b2.y, colorOn ? seriesPaint(pal, 5) : ink, { width: 1.5 });
      o += polyEl(ribbonPoly(d2.membrane[0], d2.membrane[1], 2.5), knockoutFill(pal), null);
      o += seg(d2.membrane[0].x, d2.membrane[0].y, d2.membrane[1].x, d2.membrane[1].y, ink, { width: 3, dash: "7 4" });
      return o;
    }
    let o = polyEl(d2.liquid, solFill, null, { fillOpacity: solOp });
    o += pathEl(`M17,30Q24,30 24,38V250H296V38Q296,30 303,30`, null, ink, { width: 3 });
    o += seg(d2.rod[0].x, d2.rod[0].y, d2.rod[1].x, d2.rod[1].y, ink, { width: 5 });
    o += seg(d2.stringSeg[0].x, d2.stringSeg[0].y, d2.stringSeg[1].x, d2.stringSeg[1].y, ink, { width: 1.5 });
    o += polyEl(d2.bag, colorOn ? seriesPaint(pal, 2) : knockoutFill(pal), colorOn ? seriesPaint(pal, 2) : ink, { width: 2.5, fillOpacity: colorOn ? 0.3 : undefined, pal });
    o += pathEl(d2.knot, colorOn ? seriesPaint(pal, 2) : ink, colorOn ? seriesPaint(pal, 2) : ink, { width: 1.5, fillOpacity: colorOn ? 0.6 : undefined });
    for (const [a, b2] of d2.surfaces) o += seg(a.x, a.y, b2.x, b2.y, colorOn ? seriesPaint(pal, 5) : ink, { width: 1.5 });
    return o;
  };
  const FONT = 14, WORD_FONT = 17, ROW = 18;
  const memRow = twoSided && oneOf(s.membraneMode, ["text", "blank", "none"] as const, "text") !== "none" ? 26 : 0;
  const tonRow = oneOf(s.tonicityMode, ["text", "blank", "none"] as const, "text") !== "none" || view === "three" ? 28 : 0;
  const arrowsOnPhase = (phase: string): boolean => !(view === "both" && phase === "result");
  const noteRow = oneOf(s.waterArrows, ["show", "blank", "none"] as const, "show") !== "none" && pics.some((p) => arrowsOnPhase(p.phase) && p.panel.tonicity === "isotonic") ? 22 : 0;
  const stateRow = oneOf(s.stateMode, ["text", "blank", "none"] as const, "text") !== "none" && pics.some((p) => p.phase === "result") ? 26 : 0;
  const concLinesOf = (p: PanelT, side: "inside" | "outside"): string[] => {
    const present = p.solutes.filter((x) => x[side] > 0);
    return present.length ? present.map((x) => `${amountOf(x[side])} ${soluteNameOf(x)}`) : ["Pure water"];
  };
  const concLinesN = Math.max(1, ...pics.flatMap((p) => [concLinesOf(p.panel, "inside").length, concLinesOf(p.panel, "outside").length]));
  const concRow = oneOf(s.concMode, ["text", "blank", "none"] as const, "text") !== "none" ? 8 + ROW * (1 + concLinesN) : 0;
  const drawY = memRow + tonRow;
  const membraneNameOf = (): string => {
    const typed = strVal(s.membrane, "", 40).trim();
    if (typed) return typed;
    if (isCell) return "Cell membrane";
    return scene === "bag" ? "Dialysis tubing" : "Selectively permeable membrane";
  };
  const partLabels: Array<{ key: string; at: Pt; mode: string; text: string }> = [];
  if (!twoSided && shapes[0]) {
    for (const a of shapes[0].anchors) {
      if (a.key === "membrane") {
        const mm = oneOf(s.membraneMode, ["text", "blank", "none"] as const, "text");
        if (mm !== "none") partLabels.push({ key: "membrane", at: a.at, mode: mm, text: membraneNameOf() });
      } else {
        const pm = oneOf(s.partsMode, ["text", "blank", "none"] as const, "none");
        if (pm !== "none") partLabels.push({ key: a.key, at: a.at, mode: pm, text: a.key === "wall" ? "Cell wall" : "Vacuole" });
      }
    }
  }
  const BLANK_W2 = 90;
  const columnW = partLabels.length ? Math.ceil(Math.max(...partLabels.map((l) => (l.mode === "blank" ? BLANK_W2 : estW(scriptText(l.text), FONT)))) + 10 + 18) : 0;
  const gapPics = view === "both" ? 84 : 30;
  const xsPics = pics.map((_, i) => columnW + i * (PANEL_W + gapPics));
  const picturesW = xsPics[xsPics.length - 1] + PANEL_W;
  const seedBase = numVal(s.seed, 1, 1, 999999);
  const waterFlowOf = (t: string): string => (t === "hypotonic" ? "in" : t === "hypertonic" ? "out" : "none");
  const soluteFlowOf = (x: Solute): string => {
    if (!x.cross) return "none";
    const t = tonicityOf(x.inside, x.outside);
    if (t === "isotonic") return "none";
    return x.inside > x.outside ? "out" : "in";
  };
  const arrowsAt = (c: Crossing, flow: string): Array<[Pt, Pt]> => {
    if (flow === "in") return [[c.outer, c.inner]];
    if (flow === "out") return [[c.inner, c.outer]];
    const len = Math.hypot(c.outer.x - c.inner.x, c.outer.y - c.inner.y) || 1;
    const nx = (-(c.outer.y - c.inner.y) / len) * 8;
    const ny = ((c.outer.x - c.inner.x) / len) * 8;
    const shiftPt = (p: Pt, k: number): Pt => ({ x: p.x + nx * k, y: p.y + ny * k });
    return [[shiftPt(c.inner, -1), shiftPt(c.outer, -1)], [shiftPt(c.outer, 1), shiftPt(c.outer, 1)]];
  };
  const TON_WORDS: Record<string, string> = { hypertonic: "Hypertonic", hypotonic: "Hypotonic", isotonic: "Isotonic" };
  const OUTCOME_WORDS: Record<string, string> = {
    crenated: "Shrinks (crenated)", normal: "Normal", swollen: "Swells", burst: "Bursts (lysed)",
    plasmolyzed: "Plasmolyzed", flaccid: "Flaccid", turgid: "Turgid",
    "rises-a": "Level rises on side A", level: "Levels stay the same", "rises-b": "Level rises on side B",
    swells: "Bag swells", same: "Bag stays the same", shrinks: "Bag shrinks",
  };
  const sideNames: [string, string] = isCell ? ["Inside the cell", "Outside"] : scene === "bag" ? ["In the bag", "In the beaker"] : ["Side A", "Side B"];
  let inner = "";
  // part labels column (first picture)
  const leaders: Array<{ from: Pt; to: Pt }> = [];
  if (partLabels.length) {
    const sorted = [...partLabels].sort((a, b) => a.at.y - b.at.y);
    const ysWant = sorted.map((l) => drawY + l.at.y);
    const ysPlaced: number[] = ysWant.map((v, i) => (i === 0 ? Math.max(drawY + 12, v) : Math.max(ysWant[i], ysPlaced[i - 1] + 22)));
    // pull back up if past bottom
    const over = ysPlaced[ysPlaced.length - 1] - (drawY + PANEL_H - 12);
    if (over > 0) for (let i = ysPlaced.length - 1; i >= 0; i--) ysPlaced[i] = i === ysPlaced.length - 1 ? ysPlaced[i] - over : Math.min(ysPlaced[i], ysPlaced[i + 1] - 22);
    sorted.forEach((l, i) => {
      const right = columnW - 10 - 6;
      if (l.mode === "blank") inner += seg(right - BLANK_W2, ysPlaced[i] + 4, right, ysPlaced[i] + 4, ink, { width: 1.5 });
      else inner += scriptTxt(right, ysPlaced[i] + 5, l.text, FONT, pal, { anchor: "end" });
      leaders.push({ from: { x: columnW - 10, y: ysPlaced[i] }, to: { x: xsPics[0] + l.at.x, y: drawY + l.at.y } });
    });
  }
  pics.forEach((pic, pi) => {
    const shape = shapes[pi];
    const startShape = startShapes[pi];
    const ox = xsPics[pi];
    const oy = drawY;
    let picInner = drawSceneDrawing(shape.drawing);
    // particles
    const counts = soluteCounts(pic.panel, startShape, shape, pic.phase);
    const holesArrow: Pt[][] = [];
    type ArrowT = { from: Pt; to: Pt; kind: string; blank: boolean };
    const arrows: ArrowT[] = [];
    const arrowWords: Array<{ text: string; x: number; y: number; anchor: string }> = [];
    if (arrowsOnPhase(pic.phase)) {
      const flow = waterFlowOf(pic.panel.tonicity);
      const crossingsUse = twoSided ? shape.crossings.slice(0, 1) : shape.crossings.slice(0, 2);
      const aroundRect = (a: Pt, b: Pt, pad: number): Pt[] => {
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
        const nx = -uy * pad, ny = ux * pad;
        const ex = ux * pad, ey = uy * pad;
        return [{ x: a.x - ex + nx, y: a.y - ey + ny }, { x: b.x + ex + nx, y: b.y + ey + ny }, { x: b.x - ex - nx, y: b.y - ey - ny }, { x: a.x + ex - nx, y: a.y + ey - ny }];
      };
      const labelAt = (c: Crossing, text: string) => {
        const mx = (c.inner.x + c.outer.x) / 2, my = (c.inner.y + c.outer.y) / 2;
        const level = Math.abs(c.outer.x - c.inner.x) >= Math.abs(c.outer.y - c.inner.y);
        if (!level) arrowWords.push({ text, x: mx + 12, y: (c.outer.y + my) / 2 + 4, anchor: "start" });
        else {
          const rightSide = c.outer.x > mx;
          arrowWords.push({ text, x: mx + (rightSide ? 4 : -4), y: my - 8 - 9, anchor: rightSide ? "start" : "end" });
        }
      };
      if (oneOf(s.waterArrows, ["show", "blank", "none"] as const, "show") !== "none") {
        crossingsUse.forEach((c, k2) => {
          for (const [from, to] of arrowsAt(c, flow)) {
            arrows.push({ from, to, kind: "water", blank: oneOf(s.waterArrows, ["show", "blank", "none"] as const, "show") === "blank" });
            holesArrow.push(aroundRect(from, to, 7));
          }
          if (oneOf(s.waterArrows, ["show", "blank", "none"] as const, "show") === "show" && k2 === crossingsUse.length - 1) labelAt(c, "H_2O");
        });
      }
      if (oneOf(s.soluteArrows, ["show", "blank", "none"] as const, "show") !== "none") {
        pic.panel.solutes.filter((x) => soluteFlowOf(x) !== "none").forEach((x, k2) => {
          const c = shape.crossings[2 + k2];
          if (!c) return;
          const [[from, to]] = arrowsAt(c, soluteFlowOf(x));
          arrows.push({ from, to, kind: "solute", blank: oneOf(s.soluteArrows, ["show", "blank", "none"] as const, "show") === "blank" });
          holesArrow.push(aroundRect(from, to, 7));
          if (oneOf(s.soluteArrows, ["show", "blank", "none"] as const, "show") === "show") labelAt(c, soluteNameOf(x));
        });
      }
    }
    const splitCounts = (total: number, areas: number[]): number[] => {
      const whole = areas.reduce((a, b) => a + b, 0);
      if (!whole) return areas.map(() => 0);
      const exact = areas.map((a) => (total * a) / whole);
      const cnts = exact.map(Math.floor);
      const order = exact.map((e, i) => ({ i, r: e - Math.floor(e) })).sort((a, b) => b.r - a.r || a.i - b.i);
      for (let kk2 = 0; kk2 < total - cnts.reduce((a, b) => a + b, 0); kk2++) cnts[order[kk2].i]++;
      return cnts;
    };
    const fillSide = (parts: OPart[], side: "inside" | "outside", sideIdx: number): DiscT[] => {
      const perPart = counts.map((c) => splitCounts(c[side], parts.map(oPartArea)));
      const placedAll: DiscT[] = [];
      parts.forEach((part, k2) => {
        const kinds = pic.panel.solutes.map((x, j) => ({ count: perPart[j][k2], r: RADII[x.size] ?? 10, look: { size: x.size, shade: x.shade, charge: x.charge }, soluteIdx: j }));
        const soluteTotal = kinds.reduce((sum, kind) => sum + kind.count, 0);
        const seed = seedBase + 7919 * (pic.panel.slot ?? pi) + 104729 * (2 * k2 + sideIdx);
        const placed = oScatter(kinds, part.region, seed, [...part.holes, ...holesArrow], []);
        placedAll.push(...placed);
        if (boolVal(s.water, true)) {
          const waterN = Math.max(0, Math.round(oPartArea(part) / 950 - soluteTotal));
          const wet = oScatter([{ count: waterN, r: 6, look: { size: "xs", shade: "white", charge: "" }, soluteIdx: -1 }], part.region, seed + 1, [...part.holes, ...holesArrow], placed);
          placedAll.push(...wet);
        }
      });
      return placedAll;
    };
    const insideDiscs = fillSide(shape.inside, "inside", 0);
    const outsideDiscs = fillSide(shape.outside, "outside", 1);
    for (const d2 of [...insideDiscs, ...outsideDiscs]) picInner += drawDisc({ ...d2, x: d2.x, y: d2.y });
    // arrows
    for (const a of arrows) {
      const sizeA = a.kind === "water" ? 13 : 11;
      const paintA = a.kind === "water" ? (colorOn ? seriesPaint(pal, 5) : ink) : ink;
      if (a.blank) {
        const x0 = Math.min(a.from.x, a.to.x) - 7, y0 = Math.min(a.from.y, a.to.y) - 7;
        inner += rectEl(ox + x0, oy + y0, Math.abs(a.to.x - a.from.x) + 14, Math.abs(a.to.y - a.from.y) + 14, knockoutFill(pal), ink, { width: 1.2, dash: "4 3", rx: 4 });
      } else {
        const len = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) || 1;
        const endPt: Pt = { x: a.to.x - ((a.to.x - a.from.x) / len) * (sizeA - 1), y: a.to.y - ((a.to.y - a.from.y) / len) * (sizeA - 1) };
        picInner += seg(a.from.x, a.from.y, endPt.x, endPt.y, paintA, { width: a.kind === "water" ? 3.5 : 2.5, dash: a.kind === "solute" ? "5 3" : undefined });
        const ux = (a.to.x - a.from.x) / len, uy = (a.to.y - a.from.y) / len;
        const back: Pt = { x: a.to.x - ux * sizeA, y: a.to.y - uy * sizeA };
        const wHead = sizeA * 0.55;
        picInner += polyEl([a.to, { x: back.x - uy * wHead, y: back.y + ux * wHead }, { x: back.x + uy * wHead, y: back.y - ux * wHead }], paintA, null);
      }
    }
    let wordsStr = "";
    for (const w of arrowWords) wordsStr += scriptTxt(w.x, w.y, w.text, 13, pal, { anchor: w.anchor });
    // top words: letter + tonicity (+ membrane label)
    const tonMode = oneOf(s.tonicityMode, ["text", "blank", "none"] as const, "text");
    if (pic.panel.letter) wordsStr += txt(4, memRow + 18 - drawY, pic.panel.letter, 18, pal, { anchor: "start", bold: true });
    if (arrowsOnPhase(pic.phase) && tonMode !== "none") {
      if (twoSided) {
        const opp = pic.panel.tonicity === "hypertonic" ? "hypotonic" : pic.panel.tonicity === "hypotonic" ? "hypertonic" : "isotonic";
        const tt = [opp, pic.panel.tonicity];
        shape.sideX.forEach((sx, k2) => {
          if (tonMode === "blank") wordsStr += seg(sx - 48, memRow + 19 - drawY, sx + 48, memRow + 19 - drawY, ink, { width: 1.5 });
          else wordsStr += txt(sx, memRow + 19 - drawY, TON_WORDS[tt[k2]], WORD_FONT, pal, { anchor: "middle", bold: true });
        });
      } else if (tonMode === "blank") wordsStr += seg(PANEL_W / 2 - 65, memRow + 19 - drawY, PANEL_W / 2 + 65, memRow + 19 - drawY, ink, { width: 1.5 });
      else wordsStr += txt(PANEL_W / 2, memRow + 19 - drawY, `${TON_WORDS[pic.panel.tonicity]} solution`, WORD_FONT, pal, { anchor: "middle", bold: true });
    }
    if (memRow && pi === 0 && shape.membraneTop) {
      const mx = shape.membraneTop.x;
      const ly = 16 - drawY;
      const mm = oneOf(s.membraneMode, ["text", "blank", "none"] as const, "text");
      if (mm === "blank") wordsStr += seg(mx - 75, ly, mx + 75, ly, ink, { width: 1.5 });
      else wordsStr += scriptTxt(mx, ly, membraneNameOf(), FONT, pal, { anchor: "middle" });
      leaders.push({ from: { x: ox + mx, y: 22 }, to: { x: ox + mx, y: oy + shape.membraneTop.y } });
    }
    // under words
    let underY = PANEL_H;
    if (noteRow) {
      if (arrowsOnPhase(pic.phase) && pic.panel.tonicity === "isotonic") wordsStr += txt(PANEL_W / 2, underY + 16, "No net movement", FONT, pal, { anchor: "middle" });
      underY += noteRow;
    }
    if (stateRow) {
      if (pic.phase === "result") {
        const sm = oneOf(s.stateMode, ["text", "blank", "none"] as const, "text");
        if (sm === "blank") wordsStr += seg(PANEL_W / 2 - 65, underY + 18, PANEL_W / 2 + 65, underY + 18, ink, { width: 1.5 });
        else wordsStr += scriptTxt(PANEL_W / 2, underY + 18, OUTCOME_WORDS[pic.panel.outcome], 16, pal, { anchor: "middle", bold: true });
      }
      underY += stateRow;
    }
    if (concRow && arrowsOnPhase(pic.phase)) {
      (["inside", "outside"] as const).forEach((side, k2) => {
        const sx = shape.sideX[k2];
        wordsStr += scriptTxt(sx, underY + 8 + ROW - 4, sideNames[k2], FONT, pal, { anchor: "middle", bold: true });
        const linesC = concLinesOf(pic.panel, side);
        linesC.forEach((ln, j) => {
          const ly = underY + 8 + ROW * (j + 2) - 4;
          if (oneOf(s.concMode, ["text", "blank", "none"] as const, "text") === "blank") {
            const present = pic.panel.solutes.filter((x) => x[side] > 0);
            const nm = present[j] ? ` ${soluteNameOf(present[j])}` : "";
            const nameW = nm ? estW(scriptText(nm), FONT) : 0;
            const leftX = sx - (56 + nameW) / 2;
            wordsStr += seg(leftX, ly, leftX + 56, ly, ink, { width: 1.5 });
            if (nm) wordsStr += scriptTxt(leftX + 56, ly, nm, FONT, pal, { anchor: "start" });
          } else wordsStr += scriptTxt(sx, ly, ln, FONT, pal, { anchor: "middle" });
        });
      });
    }
    inner += `<g transform="translate(${f2(ox)} ${f2(oy)})">${picInner}${wordsStr}</g>`;
  });
  if (view === "both" && xsPics.length === 2) {
    const fromX = xsPics[0] + PANEL_W + 16, toX = xsPics[1] - 16;
    const midY = drawY + PANEL_H / 2;
    inner += seg(fromX, midY, toX - 12, midY, ink, { width: 3 });
    inner += polyEl([{ x: toX, y: midY }, { x: toX - 16, y: midY - 8 }, { x: toX - 16, y: midY + 8 }], ink, null);
  }
  for (const l of leaders) {
    inner += polyEl(ribbonPoly(l.from, l.to, 2), knockoutFill(pal), null);
    inner += seg(l.from.x, l.from.y, l.to.x, l.to.y, ink, { width: 1.2 });
    inner += circEl(l.to.x, l.to.y, 2.2, ink, null);
  }
  let width2 = picturesW;
  const drawH = drawY + PANEL_H + noteRow + stateRow + concRow;
  if (boolVal(s.key, true)) {
    type KeyKind = { name: string; look: DiscT["look"]; soluteIdx: number };
    const keyKinds: KeyKind[] = [
      ...(boolVal(s.water, true) ? [{ name: "Water", look: { size: "xs", shade: "white", charge: "" }, soluteIdx: -1 }] : []),
      ...solutesAll.map((x, j) => ({ name: soluteNameOf(x), look: { size: x.size, shade: x.shade, charge: x.charge }, soluteIdx: j })),
    ];
    if (keyKinds.length) {
      const drawW = Math.max(...keyKinds.map((k) => (RADII[k.look.size] ?? 10) * 2));
      const nameX = 12 + drawW + 12;
      const contentW = Math.max(estW("Key", 17), drawW + 12 + Math.max(...keyKinds.map((k) => estW(scriptText(k.name), 16))));
      const kw = Math.ceil(2 * 12 + contentW);
      let ky = 12 + 20 + 10;
      let keyStr = rectEl(0, 0, kw, 0, null, ink, { width: 1.2 });
      keyStr += txt(12, 12 + 10 + 6, "Key", 17, pal, { anchor: "start", bold: true });
      const linesY: number[] = [];
      keyKinds.forEach((k2, idx) => {
        const lineH = Math.max((RADII[k2.look.size] ?? 10) * 2, 20);
        const midKy = ky + lineH / 2;
        linesY.push(midKy);
        keyStr += drawDisc({ x: 12 + drawW / 2, y: midKy, r: RADII[k2.look.size] ?? 10, look: k2.look, soluteIdx: k2.soluteIdx });
        keyStr += scriptTxt(nameX, midKy + 5, k2.name, 16, pal, { anchor: "start" });
        void idx;
        ky += lineH + 10;
      });
      const kh = ky - 10 + 12;
      keyStr = rectEl(0, 0, kw, kh, null, ink, { width: 1.2 }) + keyStr.slice(keyStr.indexOf(">") + 1) ;
      // (rect rebuilt with correct height; heading/discs appended after it in order)
      const keyX = picturesW + 28;
      const keyY = Math.max(0, drawY + PANEL_H / 2 - kh / 2);
      inner += `<g transform="translate(${f2(keyX)} ${f2(keyY)})">${keyStr}</g>`;
      width2 = keyX + kw;
    }
  }
  const height2 = Math.max(drawH, 40);
  const answers: string[] = [];
  if (boolVal(s.answerKey, false)) {
    const OUT_SENT: Record<string, string> = {
      crenated: "the cell loses water and shrinks (crenates)", normal: "the cell stays the same size", swollen: "the cell gains water and swells",
      burst: "the cell gains water, swells and bursts (lyses)", plasmolyzed: "the cell loses water and its membrane pulls away from the wall (plasmolysis)",
      flaccid: "the cell stays flaccid", turgid: "the cell gains water and becomes turgid",
      "rises-a": "the level rises on side A", level: "the levels stay the same", "rises-b": "Level rises on side B",
      swells: "the bag gains water and swells", same: "the bag stays the same size", shrinks: "the bag loses water and shrinks",
    };
    if (view === "three" && panels.length > 1) {
      for (const p of panels) {
        const flow = p.tonicity === "hypotonic" ? "in" : p.tonicity === "hypertonic" ? "out" : "none";
        const water = flow === "none" ? "no net water movement" : `water moves ${flow}`;
        answers.push(`${p.letter}: ${p.tonicity}, ${water}, ${OUT_SENT[p.outcome]}`);
      }
    } else {
      const p = panels[0];
      const tonLine = twoSided
        ? p.tonicity === "isotonic" ? "Side A and side B are isotonic" : p.tonicity === "hypertonic" ? "Side B is hypertonic to side A" : "Side A is hypertonic to side B"
        : scene === "bag" ? `The beaker is ${p.tonicity} to the bag` : `The solution is ${p.tonicity} to the cell`;
      const flow = p.tonicity === "hypotonic" ? "in" : p.tonicity === "hypertonic" ? "out" : "none";
      const waterLine = flow === "none" ? "No net water movement" : twoSided ? `Net water movement from side ${flow === "in" ? "B to side A" : "A to side B"}` : `Net water movement ${flow === "in" ? "into" : "out of"} ${scene === "bag" ? "the bag" : "the cell"}`;
      answers.push(tonLine, waterLine);
      for (const x of p.solutes) {
        const fl = soluteFlowOf(x);
        if (fl === "none") continue;
        const nm = scriptText(soluteNameOf(x));
        answers.push(twoSided ? `${nm} moves from side ${fl === "in" ? "B to side A" : "A to side B"} until equal` : `${nm[0].toUpperCase()}${nm.slice(1)} moves ${fl === "in" ? "into" : "out of"} ${scene === "bag" ? "the bag" : "the cell"} until equal`);
      }
      answers.push(`${OUT_SENT[p.outcome][0].toUpperCase()}${OUT_SENT[p.outcome].slice(1)}`);
    }
  }
  return framed(WIn, HIn, pal, Math.max(width2, 20), Math.max(height2, 20), inner, frameTitleOf(s), answers);
};
// ================= Gel Electrophoresis =================
const GEL_RANGES: Record<string, [number, number]> = { "0.8": [800, 10000], "1": [500, 10000], "1.5": [200, 3000], "2": [100, 2000] };
function gelRunOf(bp: number, gel: string): number {
  const [low, high] = GEL_RANGES[gel] ?? GEL_RANGES["1"];
  const t = (Math.log10(high) - Math.log10(Math.max(bp, 1e-9))) / (Math.log10(high) - Math.log10(low));
  const crowd = (v: number): number => (v < 0 ? -0.08 * (1 - Math.exp(v / 0.08)) : v > 1 ? 1 + 0.3 * (1 - Math.exp(-(v - 1) / 0.3)) : v);
  return (crowd(t) + 0.08) / (1 + 0.08 + 0.3);
}
const GEL_LADDERS: Record<string, Array<[number, number]>> = {
  "100bp": [[1517, 45], [1200, 35], [1000, 95], [900, 27], [800, 24], [700, 21], [600, 18], [517, 48.5], [500, 48.5], [400, 38], [300, 29], [200, 25], [100, 48]],
  "1kb": [[10000, 42], [8000, 42], [6000, 50], [5000, 42], [4000, 33], [3000, 125], [2000, 48], [1500, 36], [1000, 42], [500, 21]],
  lambda: [[23130, 238], [9416, 97], [6557, 68], [4361, 45], [2322, 24], [2027, 21], [564, 5.8], [125, 1.3]],
};
type GelLane = { type: string; id: number; label: string; ladder?: string; bands?: string };
const gelDefaultLanes: GelLane[] = [
  { type: "ladder", id: 1, label: "Ladder", ladder: "1kb" },
  { type: "sample", id: 2, label: "Crime scene", bands: "5200, 3100, 1800, 900" },
  { type: "sample", id: 3, label: "Suspect 1", bands: "6000, 3100, 1500, 700" },
  { type: "sample", id: 4, label: "Suspect 2", bands: "5200, 3100, 1800, 900" },
  { type: "sample", id: 5, label: "Suspect 3", bands: "4200, 2400, 1800, 1100" },
];
function gelTidyLanes(v: unknown): GelLane[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const lab = (x: unknown): string => (typeof x === "string" ? x.slice(0, 24) : "");
  const lanes: GelLane[] = [];
  for (const item of v.slice(0, 512)) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const id = typeof raw.id === "number" && Number.isInteger(raw.id) && raw.id > 0 ? raw.id : 0;
    if (raw.type === "ladder") lanes.push({ type: "ladder", id, label: lab(raw.label), ladder: ["100bp", "1kb", "lambda"].includes(String(raw.ladder)) ? String(raw.ladder) : "1kb" });
    else if (raw.type === "sample") lanes.push({ type: "sample", id, label: lab(raw.label), bands: typeof raw.bands === "string" ? raw.bands.slice(0, 160) : "" });
    if (lanes.length >= 12) break;
  }
  if (lanes.length < 2) return undefined;
  const seen = new Set<number>();
  for (const lane of lanes) {
    if (!lane.id || seen.has(lane.id)) lane.id = Math.max(0, ...lanes.map((l) => l.id), ...[...seen]) + 1;
    seen.add(lane.id);
  }
  return lanes;
}
function gelParseBands(text: string): Array<{ bp: number; amount: number }> {
  const tidied = text
    .replace(/(^|[^\d.])(\d{1,2}),(\d{3})(?!\d)/g, "$1$2$3")
    .replace(/(\d)\s+(?=(bp|kb)\b)/gi, "$1")
    .replace(/\s*[x×*]\s*(?=\d)/gi, "x");
  const PIECE = /^(\d+(?:\.\d+)?)(bp|kb)?(?:x(\d+(?:\.\d+)?))?$/i;
  const bands: Array<{ bp: number; amount: number }> = [];
  for (const piece of tidied.split(/[\s,;]+/).filter(Boolean)) {
    const m = PIECE.exec(piece);
    if (!m) continue;
    const bp = Math.round(Number(m[1]) * (m[2]?.toLowerCase() === "kb" ? 1000 : 1));
    const amount = m[3] === undefined ? 1 : Number(m[3]);
    if (!(bp >= 10 && bp <= 50000) || !(amount >= 0.1 && amount <= 10)) continue;
    const same = bands.find((b) => b.bp === bp);
    if (same) same.amount = Math.min(10, same.amount + amount);
    else if (bands.length < 20) bands.push({ bp, amount });
  }
  return bands.sort((a, b) => b.bp - a.bp);
}
const gelBandsOf = (lane: GelLane): Array<{ bp: number; amount: number }> => {
  if (lane.type !== "ladder") return gelParseBands(lane.bands ?? "");
  const bands = GEL_LADDERS[lane.ladder ?? "1kb"] ?? GEL_LADDERS["1kb"];
  const avg = bands.reduce((s2, [, ng]) => s2 + ng, 0) / bands.length;
  return bands.map(([bp, ng]) => ({ bp, amount: ng / avg }));
};
const gelDefaults: Record<string, unknown> = {
  lanes: gelDefaultLanes.map((l) => ({ ...l })), gel: "1", look: "print", laneLabels: "text", laneNumbers: false,
  sizeLabels: "sizes", sizeUnits: "bp", electrodes: "signs", ruler: false, titleMode: "none", title: "", answerKey: false,
};
const gelRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const lanes = gelTidyLanes(s.lanes) ?? gelDefaultLanes.map((l) => ({ ...l }));
  const gel = oneOf(s.gel, ["0.8", "1", "1.5", "2"] as const, "1");
  const look = oneOf(s.look, ["print", "blue", "glow"] as const, "print");
  const laneLabelsMode = oneOf(s.laneLabels, ["text", "blank", "none"] as const, "text");
  const sizeLabelsMode = oneOf(s.sizeLabels, ["sizes", "blank", "none"] as const, "sizes");
  const sizeUnits = oneOf(s.sizeUnits, ["bp", "kb"] as const, "bp");
  const electrodesMode = oneOf(s.electrodes, ["signs", "labeled", "blank", "none"] as const, "signs");
  const LANE_W = 54, WELL_W = 36, WELL_H = 8, SIDE = 14, WELL_TOP = 14, RUN_TOP = WELL_TOP + WELL_H;
  const PX_PER_MM = 5, RUN_MM = 80, BANDS_FROM = 12, BANDS_TO = RUN_MM * PX_PER_MM - 14;
  const GEL_H = RUN_TOP + RUN_MM * PX_PER_MM + 10;
  const LANE_LABEL_SIZE = 14, SIZE_LABEL_SIZE = 13, SIZE_GAP = 15, LABEL_ROW = 22, NUMBER_ROW = 18, BLANK_W = 40;
  const TICK = 6, TEXT_GAP = 10, BADGE_R = 10, BADGE_GAP = 6, RULER_GAP = 10, RULER_W = 30;
  const textWg = (t: string, size: number): number => 0.56 * size * [...t].length;
  const sizeText = (bp: number, units: string, withUnit = true): string => {
    const n3 = units === "kb" ? String(Number((bp / 1000).toPrecision(3))) : bp >= 10000 ? bp.toLocaleString("en-US") : String(bp);
    return withUnit ? `${n3} ${units}` : n3;
  };
  const bandText = (sizes: number[]): string => {
    const sorted = [...sizes].sort((a, b) => a - b);
    if (sorted.length === 1) return sizeText(sorted[0], sizeUnits);
    const join = sorted.length === 2 ? "/" : "–";
    return `${sizeText(sorted[0], sizeUnits, false)}${join}${sizeText(sorted[sorted.length - 1], sizeUnits)}`;
  };
  const spreadYs = (wanted: number[], gap: number, min: number, max: number): number[] => {
    const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b]);
    const blocks: Array<{ first: number; n: number; sum: number; start: number }> = [];
    const placeB = (b: (typeof blocks)[number]) => {
      const ideal = (b.sum - (gap * b.n * (b.n - 1)) / 2) / b.n;
      b.start = Math.max(min, Math.min(max - (b.n - 1) * gap, ideal));
    };
    order.forEach((index, k) => {
      const block = { first: k, n: 1, sum: wanted[index], start: 0 };
      placeB(block);
      blocks.push(block);
      while (blocks.length > 1) {
        const [a, b2] = blocks.slice(-2);
        if (a.start + a.n * gap <= b2.start + 1e-9) break;
        blocks.splice(-2, 2, { first: a.first, n: a.n + b2.n, sum: a.sum + b2.sum, start: 0 });
        placeB(blocks[blocks.length - 1]);
      }
    });
    const out: number[] = [];
    for (const b of blocks) for (let k = 0; k < b.n; k++) out[order[b.first + k]] = b.start + k * gap;
    return out;
  };
  const nLanes = lanes.length;
  const gelW = 2 * SIDE + nLanes * LANE_W;
  const yOf = (bp: number): number => RUN_TOP + BANDS_FROM + gelRunOf(bp, gel) * (BANDS_TO - BANDS_FROM);
  const laneX = (i: number): number => SIDE + (i + 0.5) * LANE_W;
  const labelsTxt = lanes.map((l) => (laneLabelsMode === "text" ? l.label.trim() : ""));
  const widestLabel = Math.max(0, ...labelsTxt.map((t) => textWg(t, LANE_LABEL_SIZE)));
  const turned = laneLabelsMode === "text" && widestLabel > LANE_W - 6;
  const labelRow = laneLabelsMode === "blank" ? LABEL_ROW : laneLabelsMode === "text" && widestLabel ? (turned ? widestLabel * Math.SQRT1_2 + 12 : LABEL_ROW) : 0;
  const numberRow = boolVal(s.laneNumbers, false) ? NUMBER_ROW : 0;
  const gelY = labelRow + numberRow + (labelRow || numberRow ? 6 : 0);
  const overhang = turned ? Math.max(0, ...labelsTxt.map((t, i) => laneX(i) + textWg(t, LANE_LABEL_SIZE) * Math.SQRT1_2 - gelW)) : 0;
  type DrawnBand = { sizes: number[]; top: number; bottom: number; amount: number };
  const drawnLanes = lanes.map((lane, i) => {
    const bands = gelBandsOf(lane);
    const sorted = [...bands].sort((a, b) => b.bp - a.bp);
    const drawn: DrawnBand[] = [];
    let last: { mid: number; h: number } | undefined;
    for (const band of sorted) {
      const mid = yOf(band.bp);
      const h = 6 * Math.min(1.6, Math.max(1, 1 + 0.3 * Math.log2(Math.max(band.amount, 1e-9))));
      const current = drawn[drawn.length - 1];
      if (current && last && mid - last.mid < (last.h + h) / 2 + 2) {
        if (!current.sizes.includes(band.bp)) current.sizes.push(band.bp);
        current.top = Math.min(current.top, mid - h / 2);
        current.bottom = Math.max(current.bottom, mid + h / 2);
        current.amount += band.amount;
      } else drawn.push({ sizes: [band.bp], top: mid - h / 2, bottom: mid + h / 2, amount: band.amount });
      last = { mid, h };
    }
    return { lane, cx: laneX(i), bands: drawn };
  });
  const electrodesOn = electrodesMode !== "none";
  const electrodeTextW = electrodesMode === "labeled" ? Math.max(textWg("Cathode", SIZE_LABEL_SIZE), textWg("Anode", SIZE_LABEL_SIZE)) + 6 : 0;
  const topBadge = RUN_TOP - WELL_H / 2;
  const bottomBadge = GEL_H - BADGE_R - 4;
  type SizeCol = { side: string; x: number; labels: Array<{ text: string; band: number; y: number }> };
  const sizeCols: SizeCol[] = [];
  if (sizeLabelsMode !== "none") {
    if (lanes[0]?.type === "ladder") sizeCols.push({ side: "left", x: 0, labels: [] });
    if (lanes[nLanes - 1]?.type === "ladder") sizeCols.push({ side: "right", x: 0, labels: [] });
  }
  for (const col of sizeCols) {
    const laneIdx = col.side === "left" ? 0 : nLanes - 1;
    const bands = drawnLanes[laneIdx].bands;
    const clearE = col.side === "left" && electrodesOn;
    const minY = clearE ? topBadge + BADGE_R + 9 : RUN_TOP + 4;
    const maxY = clearE ? bottomBadge - BADGE_R - 9 : GEL_H - 6;
    const ys = spreadYs(bands.map((b) => (b.top + b.bottom) / 2), SIZE_GAP, minY, maxY);
    col.labels = bands.map((b, k) => ({ text: bandText(b.sizes), band: (b.top + b.bottom) / 2, y: ys[k] }));
  }
  const sizesWidth = (side: string): number => {
    const found = sizeCols.find((x) => x.side === side);
    if (!found) return 0;
    const w = sizeLabelsMode === "blank" ? BLANK_W : Math.max(0, ...found.labels.map((l) => textWg(l.text, SIZE_LABEL_SIZE)));
    return TICK + TEXT_GAP + w;
  };
  const leftW = Math.max(sizesWidth("left"), electrodesOn ? BADGE_GAP + 2 * BADGE_R + electrodeTextW : 0);
  const rightLabelsW = sizesWidth("right");
  const rulerW = boolVal(s.ruler, false) ? RULER_GAP + RULER_W + 4 : 0;
  const gelX = Math.ceil(leftW) + 2;
  for (const col of sizeCols) col.x = col.side === "left" ? gelX : gelX + gelW;
  const rulerX = gelX + gelW + rightLabelsW + RULER_GAP;
  const rightW = Math.max(rightLabelsW + rulerW, overhang);
  const width2 = Math.ceil(gelX + gelW + rightW + 2);
  const height2 = gelY + GEL_H + (boolVal(s.ruler, false) ? 16 : 0);
  const ink = pal.ink;
  const printMode = pal.mode === "print";
  const gelFill = printMode ? "#ffffff" : look === "blue" ? seriesPaint(pal, 5) : look === "glow" ? ink : knockoutFill(pal);
  const gelFillOp = !printMode && look === "blue" ? 0.16 : undefined;
  const bandFill = printMode || look === "print" || look !== "blue" ? ink : seriesPaint(pal, 0);
  const wellFill = knockoutFill(pal);
  let inner = "";
  const labelY2 = gelY - numberRow - 6 - (turned ? 4 : 6);
  lanes.forEach((lane, i) => {
    const x = gelX + laneX(i);
    if (laneLabelsMode === "text" && lane.label.trim()) {
      if (turned) inner += `<text x="${f2(x - 4)}" y="${f2(labelY2)}" transform="rotate(-45 ${f2(x - 4)} ${f2(labelY2)})" font-size="${LANE_LABEL_SIZE}" font-weight="700" font-family="Arial, sans-serif" ${paintChunk("fill", ink)}>${esc(lane.label.trim().slice(0, 24))}</text>`;
      else inner += txt(x, labelY2, lane.label.trim(), LANE_LABEL_SIZE, pal, { anchor: "middle", bold: true });
    } else if (laneLabelsMode === "blank") inner += seg(x - LANE_W / 2 + 6, labelY2 + 2, x + LANE_W / 2 - 6, labelY2 + 2, ink, { width: 1.2 });
    if (boolVal(s.laneNumbers, false)) inner += txt(x, gelY - 8, String(i + 1), 13, pal, { anchor: "middle", paint: pal.muted });
  });
  inner += rectEl(gelX, gelY, gelW, GEL_H, gelFill, ink, { width: 1.5, fillOpacity: gelFillOp, rx: 6 });
  for (const dl of drawnLanes) {
    const wx = gelX + dl.cx;
    inner += rectEl(wx - WELL_W / 2, gelY + WELL_TOP, WELL_W, WELL_H, wellFill, ink, { width: 1.2, rx: 1.5 });
    // shortcut: upstream glow blur filter is DOCX-unsafe and omitted; bands stay flat.
    for (const band of dl.bands) {
      const h = band.bottom - band.top;
      const strength = Math.min(1, Math.max(0.3, Math.sqrt(Math.max(band.amount, 1e-9))));
      inner += rectEl(wx - WELL_W / 2 + 1, gelY + band.top, WELL_W - 2, h, bandFill, null, { rx: Math.min(2.5, h / 2), fillOpacity: strength, pal });
    }
  }
  for (const col of sizeCols) {
    const out = col.side === "left" ? -1 : 1;
    for (const lab of col.labels) {
      const y0 = gelY + lab.band, y1 = gelY + lab.y;
      const x0 = col.x + out * 2, x1 = col.x + out * TICK;
      inner += polylineEl([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1 + out * 5, y: y1 }], ink, { width: 1 });
      if (sizeLabelsMode === "blank") inner += seg(x1 + out * 5, y1, x1 + out * 50, y1, ink, { width: 1 });
      else inner += txt(x1 + out * 10, y1 + 4.5, lab.text, SIZE_LABEL_SIZE, pal, { anchor: out < 0 ? "end" : "start" });
    }
  }
  if (electrodesOn) {
    const ex = gelX - BADGE_GAP - BADGE_R;
    const ends = [
      { y: gelY + topBadge, sign: "−", color: ink, name: "Cathode" },
      { y: gelY + bottomBadge, sign: "+", color: printMode ? ink : seriesPaint(pal, 1), name: "Anode" },
    ];
    for (const e of ends) {
      if (electrodesMode === "blank") inner += circEl(ex, e.y, BADGE_R, knockoutFill(pal), e.color, { width: 1.5 });
      else {
        inner += circEl(ex, e.y, BADGE_R, e.color, null);
        inner += rectEl(ex - 5, e.y - 1.1, 10, 2.2, printMode ? "#ffffff" : "var(--background)", null);
        if (e.sign === "+") inner += rectEl(ex - 1.1, e.y - 5, 2.2, 10, printMode ? "#ffffff" : "var(--background)", null);
      }
      if (electrodesMode === "labeled") inner += txt(ex - BADGE_R - 6, e.y + 4.5, e.name, SIZE_LABEL_SIZE, pal, { anchor: "end", bold: true });
    }
  }
  if (boolVal(s.ruler, false)) {
    const zero = gelY + RUN_TOP;
    inner += rectEl(rulerX, zero - 8, RULER_W, RUN_MM * PX_PER_MM + 16, knockoutFill(pal), ink, { width: 1.2 });
    for (let mm2 = 0; mm2 <= RUN_MM; mm2++) {
      const len = mm2 % 10 === 0 ? 12 : mm2 % 5 === 0 ? 8 : 5;
      inner += seg(rulerX, zero + mm2 * PX_PER_MM, rulerX + len, zero + mm2 * PX_PER_MM, ink, { width: mm2 % 10 === 0 ? 1.1 : 0.8 });
      if (mm2 % 10 === 0) inner += txt(rulerX + 21, zero + mm2 * PX_PER_MM + 4, String(mm2 / 10), 11, pal, { anchor: "middle" });
    }
    inner += txt(rulerX + RULER_W / 2, zero + RUN_MM * PX_PER_MM + 22, "cm", 12, pal, { anchor: "middle" });
  }
  const answers: string[] = [];
  if (boolVal(s.answerKey, false)) {
    lanes.forEach((lane, i) => {
      const sizes = gelBandsOf(lane).map((b) => b.bp);
      const name = laneLabelsMode === "text" && lane.label.trim() ? lane.label.trim() : `Lane ${i + 1}`;
      if (lane.type === "ladder") { if (sizeLabelsMode === "blank") answers.push(`${name}: ${sizes.join(", ")} bp`); }
      else if (sizes.length) answers.push(`${name}: ${sizes.join(", ")} bp`);
    });
  }
  void TEXT_GAP;
  return framed(WIn, HIn, pal, width2, height2, inner, frameTitleOf(s), answers);
};

// ================= Micropipette Reading =================
const PIPETTES: Record<string, { max: number; places: number[]; red: boolean[]; shaft: string; tip: string }> = {
  P2: { max: 2, places: [1, 0.1, 0.01], red: [false, true, true], shaft: "slim", tip: "clear" },
  P10: { max: 10, places: [10, 1, 0.1], red: [false, false, true], shaft: "slim", tip: "clear" },
  P20: { max: 20, places: [10, 1, 0.1], red: [false, false, true], shaft: "medium", tip: "yellow" },
  P100: { max: 100, places: [100, 10, 1], red: [false, false, false], shaft: "medium", tip: "yellow" },
  P200: { max: 200, places: [100, 10, 1], red: [false, false, false], shaft: "medium", tip: "yellow" },
  P1000: { max: 1000, places: [1000, 100, 10, 1], red: [false, false, false, false], shaft: "wide", tip: "blue" },
};
const pipetteOf = (model: string) => {
  const p = PIPETTES[model] ?? PIPETTES.P20;
  const decimals = Math.max(0, Math.round(-Math.log10(p.places[p.places.length - 1])));
  return { ...p, model, name: `${p.max} µL`, min: p.max / 10, decimals };
};
const pipSteps = (p: ReturnType<typeof pipetteOf>, volume: number): number => Math.round(volume / p.places[p.places.length - 1] + 1e-9 * Math.sign(volume));
const pipRoundTo = (nn: number, decimals: number): number => { const f = 10 ** decimals; return Math.round(nn * f + 1e-9) / f; };
function pipTidyVolume(p: ReturnType<typeof pipetteOf>, volume: number): number {
  const step = p.places[p.places.length - 1];
  const v = pipRoundTo(Math.round(volume / step + 1e-9) * step, p.decimals);
  return Math.min(p.max, Math.max(p.min, v));
}
const pipCanSet = (p: ReturnType<typeof pipetteOf>, volume: number): boolean =>
  volume >= p.min - 1e-9 && volume <= p.max + 1e-9 && Math.abs(pipSteps(p, volume) * p.places[p.places.length - 1] - volume) < 1e-9;
const pipDigits = (p: ReturnType<typeof pipetteOf>, volume: number): number[] => {
  const nn = pipSteps(p, volume);
  const count = p.places.length;
  return p.places.map((_, i) => Math.floor(nn / 10 ** (count - 1 - i)) % 10);
};
const pipetteDefaults: Record<string, unknown> = {
  model: "P20", volume: 12.5, tip: true, color: true, decimalLine: true, showModel: true, parts: "none", writeIn: false,
  titleMode: "none", title: "", answerKey: false,
};
const pipRender: Render = (sIn, WIn, HIn, pal) => {
  const s = asObj(sIn);
  const model = oneOf(s.model, Object.keys(PIPETTES) as string[], "P20");
  const p = pipetteOf(model);
  const volIn = numVal(s.volume, 12.5, 0, 1000);
  const volume = pipCanSet(p, volIn) ? volIn : pipTidyVolume(p, volIn);
  const withTip = boolVal(s.tip, true);
  const colorOn = boolVal(s.color, true) && pal.mode !== "print";
  const SHAFTS: Record<string, { top: number; bottom: number; tipLength: number }> = { slim: { top: 14, bottom: 6, tipLength: 74 }, medium: { top: 18, bottom: 8, tipLength: 92 }, wide: { top: 24, bottom: 12, tipLength: 124 } };
  const shaftDims = SHAFTS[p.shaft] ?? SHAFTS.medium;
  const cx = 40;
  const handle = { top: 46, bottom: 318, half: 30, bottomHalf: 22 };
  const win = { top: 94, half: 17 };
  const WHEEL_H = 24;
  const wheelsTop = win.top + 5;
  const wheelsBottom = wheelsTop + p.places.length * WHEEL_H;
  const windowBottom = wheelsBottom + 5;
  const nut = { top: handle.bottom, bottom: handle.bottom + 16, half: Math.max(19, shaftDims.top / 2 + 12) };
  const shaftTop = nut.bottom;
  const shaftBottom = shaftTop + 170;
  const halfAt = (y: number): number => shaftDims.top / 2 + ((shaftDims.bottom - shaftDims.top) / 2) * ((y - shaftTop) / (shaftBottom - shaftTop));
  const sleeve = { top: shaftTop - 2, bottom: shaftTop + 50 };
  const tipGeom = { top: shaftBottom - 22, bottom: shaftBottom - 22 + shaftDims.tipLength, topHalf: shaftDims.bottom / 2 + 4, bottomHalf: 1.5 };
  const bottomY = withTip ? tipGeom.bottom : shaftBottom;
  const ink = pal.ink;
  const bodyFill = colorOn ? ink : knockoutFill(pal);
  const bodyFillOp = colorOn ? 0.08 : undefined;
  const tipPaint = colorOn ? (p.tip === "yellow" ? seriesPaint(pal, 2) : p.tip === "blue" ? seriesPaint(pal, 5) : knockoutFill(pal)) : knockoutFill(pal);
  const accentFill = colorOn ? (p.tip !== "clear" ? tipPaint : ink) : knockoutFill(pal);
  const accentOp = colorOn && p.tip === "clear" ? 0.15 : undefined;
  const hookBottom = handle.top + 74, hookOut = cx + 64;
  const handlePath =
    `M${f2(cx - handle.half)},${f2(handle.bottom - 46)}V${f2(handle.top + 12)}Q${f2(cx - handle.half)},${f2(handle.top)} ${f2(cx - handle.half + 12)},${f2(handle.top)}H${f2(cx + 10)}` +
    `C${f2(cx + 22)},${f2(handle.top - 2)} ${f2(hookOut - 18)},${f2(handle.top - 14)} ${f2(hookOut - 4)},${f2(handle.top - 4)}` +
    `C${f2(hookOut + 4)},${f2(handle.top + 6)} ${f2(hookOut + 3)},${f2(hookBottom - 34)} ${f2(hookOut - 4)},${f2(hookBottom - 8)}` +
    `C${f2(hookOut - 6)},${f2(hookBottom)} ${f2(hookOut - 15)},${f2(hookBottom + 1)} ${f2(hookOut - 16)},${f2(hookBottom - 7)}` +
    `C${f2(hookOut - 17)},${f2(hookBottom - 26)} ${f2(hookOut - 18)},${f2(handle.top + 30)} ${f2(hookOut - 24)},${f2(handle.top + 28)}` +
    `C${f2(hookOut - 28)},${f2(handle.top + 27)} ${f2(cx + handle.half)},${f2(handle.top + 32)} ${f2(cx + handle.half)},${f2(handle.top + 46)}V${f2(handle.bottom - 46)}` +
    `C${f2(cx + handle.half)},${f2(handle.bottom - 20)} ${f2(cx + handle.bottomHalf)},${f2(handle.bottom - 14)} ${f2(cx + handle.bottomHalf)},${f2(handle.bottom)}` +
    `H${f2(cx - handle.bottomHalf)}C${f2(cx - handle.bottomHalf)},${f2(handle.bottom - 14)} ${f2(cx - handle.half)},${f2(handle.bottom - 20)} ${f2(cx - handle.half)},${f2(handle.bottom - 46)}Z`;
  const shaftPath = (() => {
    const t = halfAt(shaftTop), b = halfAt(shaftBottom);
    return `M${f2(cx - t)},${f2(shaftTop)}H${f2(cx + t)}L${f2(cx + b)},${f2(shaftBottom - 3)}Q${f2(cx + b)},${f2(shaftBottom)} ${f2(cx + b - 3)},${f2(shaftBottom)}H${f2(cx - b + 3)}Q${f2(cx - b)},${f2(shaftBottom)} ${f2(cx - b)},${f2(shaftBottom - 3)}Z`;
  })();
  const ejectorPath = (() => {
    const t = nut.half - 3, b = halfAt(sleeve.bottom) + 3;
    const bend = (sleeve.bottom - sleeve.top) * 0.5;
    return `M${f2(cx - t)},${f2(sleeve.top)}H${f2(cx + t)}C${f2(cx + t)},${f2(sleeve.top + bend)} ${f2(cx + b)},${f2(sleeve.bottom - bend)} ${f2(cx + b)},${f2(sleeve.bottom - 3)}` +
      `Q${f2(cx + b)},${f2(sleeve.bottom)} ${f2(cx + b - 3)},${f2(sleeve.bottom)}H${f2(cx - b + 3)}Q${f2(cx - b)},${f2(sleeve.bottom)} ${f2(cx - b)},${f2(sleeve.bottom - 3)}` +
      `C${f2(cx - b)},${f2(sleeve.bottom - bend)} ${f2(cx - t)},${f2(sleeve.top + bend)} ${f2(cx - t)},${f2(sleeve.top)}Z`;
  })();
  let inner = "";
  inner += rectEl(cx - 11, 10, 22, handle.top - 12 + 6, bodyFill, ink, { width: 2, fillOpacity: bodyFillOp });
  inner += pathEl(`M${f2(cx - 13)},12V5Q${f2(cx - 13)},0 ${f2(cx - 8)},0H${f2(cx + 8)}Q${f2(cx + 13)},0 ${f2(cx + 13)},5V12Z`, accentFill, ink, { width: 2, fillOpacity: accentOp });
  inner += pathEl(handlePath, bodyFill, ink, { width: 2, fillOpacity: bodyFillOp });
  inner += pathEl(shaftPath, bodyFill, ink, { width: 2, fillOpacity: bodyFillOp });
  inner += pathEl(ejectorPath, bodyFill, ink, { width: 2, fillOpacity: bodyFillOp });
  inner += rectEl(cx - nut.half, nut.top - 2, 2 * nut.half, nut.bottom - nut.top + 2, bodyFill, ink, { width: 2, fillOpacity: bodyFillOp, rx: 3 });
  if (withTip) {
    const rim = 7;
    inner += pathEl(`M${f2(cx - tipGeom.topHalf)},${f2(tipGeom.top + rim)}H${f2(cx + tipGeom.topHalf)}L${f2(cx + tipGeom.bottomHalf)},${f2(tipGeom.bottom)}H${f2(cx - tipGeom.bottomHalf)}Z`, tipPaint, ink, { width: 1.6, fillOpacity: colorOn ? 0.75 : 0 });
    inner += rectEl(cx - tipGeom.topHalf - 1.5, tipGeom.top, 2 * tipGeom.topHalf + 3, rim, tipPaint, ink, { width: 1.6, fillOpacity: colorOn ? 0.9 : 0, rx: 1.5 });
  }
  if (boolVal(s.showModel, true)) inner += txt(cx, win.top - 14 + 4, p.name, 12, pal, { anchor: "middle", bold: true });
  inner += rectEl(cx - win.half, win.top, 2 * win.half, windowBottom - win.top, knockoutFill(pal), ink, { width: 2.2, rx: 5 });
  const digits = pipDigits(p, volume);
  digits.forEach((dgt, i) => {
    const topW = wheelsTop + i * WHEEL_H;
    if (i > 0) inner += seg(cx - win.half + 4, topW, cx + win.half - 4, topW, ink, { width: 0.8, opacity: 0.35 });
    const paintD = colorOn && p.red[i] ? seriesPaint(pal, 1) : ink;
    inner += txt(cx, wheelsTop + (i + 0.5) * WHEEL_H + 7, String(dgt), 20, pal, { anchor: "middle", bold: true, paint: paintD });
  });
  if (boolVal(s.decimalLine, true)) {
    let lineAfter: number | null = null;
    for (let i = 0; i < p.red.length - 1; i++) if (p.red[i] !== p.red[i + 1]) { lineAfter = i + 1; break; }
    if (lineAfter !== null) {
      const yLine = wheelsTop + lineAfter * WHEEL_H;
      inner += seg(cx - win.half, yLine, cx + win.half, yLine, ink, { width: 2.4 });
    }
  }
  const partsMode = oneOf(s.parts, ["none", "names", "blank"] as const, "none");
  let shiftX = 0;
  let totalW = cx + 66;
  const height2 = bottomY + 2;
  let labelsInner = "";
  if (partsMode !== "none") {
    shiftX = 168;
    totalW = shiftX + cx + 66;
    type PartDef = { name: string; at: Pt };
    const partsList: PartDef[] = [
      { name: "Plunger button", at: { x: cx - 13, y: 6 } },
      { name: "Volume display", at: { x: cx - win.half, y: (win.top + windowBottom) / 2 } },
      { name: "Handle", at: { x: cx - handle.half, y: (windowBottom + handle.bottom) / 2 + 10 } },
      { name: "Tip ejector", at: { x: cx - (nut.half - 3 + halfAt(sleeve.bottom) + 3) / 2, y: (sleeve.top + sleeve.bottom) / 2 } },
    ];
    const shaftY = (sleeve.bottom + (withTip ? tipGeom.top : shaftBottom)) / 2;
    partsList.push({ name: "Shaft", at: { x: cx - halfAt(shaftY), y: shaftY } });
    if (withTip) {
      const ty = tipGeom.top + (tipGeom.bottom - tipGeom.top) * 0.4;
      const tt = (ty - tipGeom.top) / Math.max(tipGeom.bottom - tipGeom.top, 1e-9);
      partsList.push({ name: "Tip", at: { x: cx - (tipGeom.topHalf + (tipGeom.bottomHalf - tipGeom.topHalf) * tt), y: ty } });
    }
    const ysWant = partsList.map((pt) => pt.at.y);
    const ysPlaced: number[] = ysWant.map((v, i) => (i === 0 ? Math.max(10, v) : Math.max(v, ysPlaced[i - 1] + 22)));
    const over = ysPlaced[ysPlaced.length - 1] - (height2 - 6);
    if (over > 0) for (let i = ysPlaced.length - 1; i >= 0; i--) ysPlaced[i] = i === ysPlaced.length - 1 ? ysPlaced[i] - over : Math.min(ysPlaced[i], ysPlaced[i + 1] - 22);
    const textRight = 168 - 30;
    partsList.forEach((pt, i) => {
      const toX = shiftX + pt.at.x - 2, toY = pt.at.y;
      if (partsMode === "names") {
        labelsInner += txt(textRight, ysPlaced[i] + 5, pt.name, 14, pal, { anchor: "end" });
        labelsInner += seg(textRight + 6, ysPlaced[i], toX, toY, ink, { width: 1.2 });
      } else {
        labelsInner += seg(textRight - 118, ysPlaced[i] + 7, textRight, ysPlaced[i] + 7, ink, { width: 1.2 });
        labelsInner += seg(textRight, ysPlaced[i] + 7, toX, toY, ink, { width: 1.2 });
      }
      labelsInner += circEl(toX, toY, 1.8, ink, null);
    });
  }
  const pipInner = `<g transform="translate(${f2(shiftX)} 0)">${inner}</g>` + labelsInner;
  const volumeText = `${pipRoundTo(volume, p.decimals).toFixed(p.decimals)} µL`;
  const answers: string[] = [];
  if (boolVal(s.answerKey, false)) answers.push(`Volume: ${volumeText}`);
  else if (boolVal(s.writeIn, false)) answers.push("Volume: ____________ µL");
  return framed(WIn, HIn, pal, Math.max(totalW, 20), Math.max(height2, 20), pipInner, frameTitleOf(s), answers);
};

export const BIOLOGY_FIGURES: StemFigureRendererDef[] = [
  { type: "biology_population_growth", subject: "biology", label: "Population Growth", defaults: popDefaults, width: 720, height: 400, render: popRender },
  { type: "biology_punnett_square", subject: "biology", label: "Punnett Square", defaults: punDefaults, width: 560, height: 460, render: punRender },
  { type: "biology_pedigree", subject: "biology", label: "Pedigree", defaults: pedDefaults, width: 560, height: 640, render: pedRender },
  { type: "biology_cladogram", subject: "biology", label: "Cladogram", defaults: cladDefaults, width: 760, height: 400, render: cladRender },
  { type: "biology_predator_prey", subject: "biology", label: "Predator–Prey Cycles", defaults: ppDefaults, width: 680, height: 420, render: ppRender },
  { type: "biology_enzyme_activity", subject: "biology", label: "Enzyme Activity", defaults: enzDefaults, width: 640, height: 400, render: enzRender },
  { type: "biology_dna_protein_synthesis", subject: "biology", label: "DNA and Protein Synthesis", defaults: dnaDefaults, width: 700, height: 320, render: dnaRender },
  { type: "biology_photosynthesis_rate", subject: "biology", label: "Photosynthesis Rate", defaults: psDefaults, width: 640, height: 400, render: psRender },
  { type: "biology_osmosis", subject: "biology", label: "Osmosis and Tonicity", defaults: osmosisDefaults, width: 1180, height: 400, render: osmosisRender },
  { type: "biology_gel_electrophoresis", subject: "biology", label: "Gel Electrophoresis", defaults: gelDefaults, width: 440, height: 500, render: gelRender },
  { type: "biology_micropipette_reading", subject: "biology", label: "Micropipette Reading", defaults: pipetteDefaults, width: 180, height: 620, render: pipRender },
];







