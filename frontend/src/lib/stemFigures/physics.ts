// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, hatchSegsCircle, hatchSegsPoly, hatchSegsRect, isShadableFill, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Seg = { x1: number; y1: number; x2: number; y2: number };
type Box2 = { x0: number; y0: number; x1: number; y1: number };
type Lbl = { mode: "text" | "blank" | "none"; text: string };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const MODES = ["text", "blank", "none"] as const;
const LABEL_SIZES = ["small", "medium", "large"] as const;
const LABEL_SCALE: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };

// ---------- settings sanitizers (upstream per-field limits; backstops: strings <=400, arrays <=512) ----------
const strVal = (v: unknown, fallback: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fallback);
const boolVal = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const listVal = (v: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter(isObj).slice(0, Math.min(max, 512)).map((r) => r as Record<string, unknown>) : [];
const defNum = (d: Record<string, unknown>, key: string, fb: number) => {
  const v = d[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fb;
};
const numField = (s: S, d: Record<string, unknown>, key: string, min: number, max: number) =>
  num(s[key], defNum(d, key, min), min, max);
const intField = (s: S, d: Record<string, unknown>, key: string, min: number, max: number) =>
  Math.round(numField(s, d, key, min, max));
const labelScaleOf = (s: S) => LABEL_SCALE[oneOf(s.labelSize, LABEL_SIZES, "medium")] ?? 1;

// Prototype-safe record lookup by a validated enum key.
const recGet = <T,>(rec: Record<string, T>, key: string, fallback: T): T =>
  Object.prototype.hasOwnProperty.call(rec, key) ? rec[key] : fallback;

// ---------- label decoding: upstream Caret DSL -> plain text (pure parser, no eval) ----------
const SYMBOLS: [string, string][] = [
  ["alpha", "α"], ["beta", "β"], ["gamma", "γ"], ["Delta", "Δ"], ["delta", "δ"],
  ["epsilon", "ε"], ["theta", "θ"], ["lambda", "λ"], ["mu", "μ"], ["pi", "π"],
  ["rho", "ρ"], ["sigma", "σ"], ["tau", "τ"], ["phi", "φ"], ["omega", "ω"],
  ["ohm", "Ω"], ["Omega", "Ω"], ["deg", "°"],
];
const SUB_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎",
  a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ", schwa: "ₔ",
};
const SUP_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ",
};
function convertScripts(text: string): string {
  const chars = [...text];
  let out = "";
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    if (ch !== "_" && ch !== "^") { out += ch; i++; continue; }
    let inner = "";
    i++;
    if (chars[i] === "{") {
      i++;
      while (i < chars.length && chars[i] !== "}") { inner += chars[i]; i++; }
      i++; // skip } (or past end)
    } else if (i < chars.length) { inner = chars[i]; i++; } else break;
    if (ch === "^" && inner === "o") { out += "°"; continue; }
    const table = ch === "_" ? SUB_MAP : SUP_MAP;
    const conv = [...inner].map((c) => table[c]);
    out += conv.every((c) => c !== undefined) && inner !== "" ? conv.join("") : `${ch}${inner}`;
  }
  return out;
}
export function mathText(raw: string): string {
  let t = raw.replaceAll("\u2800", " ");
  // \vec{...} / \mathbf{...} (and unbraced forms) -> the letters inside.
  for (let k = 0; k < 4; k++) {
    const next = t.replace(/\\(?:vec|mathbf)\{([^{}]*)\}/g, "$1");
    if (next === t) break;
    t = next;
  }
  t = t.replace(/^(.*)Delta(?=[a-z](?:[^A-Za-z]|$))(.*)$/, "$1Δ$2");
  for (const [name, char] of SYMBOLS) {
    if (name === "Delta") continue;
    t = t.replace(new RegExp(`(?<![A-Za-z])${name}(?![A-Za-z])`, "g"), char);
  }
  t = t.replace(/(?<![A-Za-z])Delta(?![A-Za-z])/g, "Δ");
  return convertScripts(t);
}
const lblFallback = (d: Record<string, unknown>, key: string): Lbl => {
  const v = d[key];
  if (isObj(v)) return { mode: oneOf(v.mode, MODES, "text"), text: strVal(v.text, "", 400) };
  if (typeof v === "string") return { mode: "text", text: v.slice(0, 400) };
  return { mode: "text", text: "" };
};
function lblFromValue(v: unknown, fb: Lbl, siblingMode: unknown, max = 400): Lbl {
  if (isObj(v)) return { mode: oneOf(v.mode, MODES, fb.mode), text: strVal(v.text, fb.text, max) };
  if (typeof v === "string") return { mode: oneOf(siblingMode, MODES, fb.mode), text: v.slice(0, max) };
  return { ...fb };
}
// Top-level label, stored upstream as a {mode,text} object; the flat
// string + <key>Mode spelling (economics pattern) is accepted too.
const topLbl = (s: S, d: Record<string, unknown>, key: string, max = 400): Lbl =>
  lblFromValue(s[key], lblFallback(d, key), s[`${key}Mode`], max);
const itemLbl = (row: Record<string, unknown>, key: string, fb: Lbl, max = 400): Lbl =>
  lblFromValue(row[key], fb, row[`${key}Mode`], max);
const shows = (l?: Lbl) => !!l && (l.mode === "blank" || (l.mode === "text" && !!l.text.trim()));
const plainOf = (l: Lbl) => (l.mode === "text" ? mathText(l.text) : "");
function numberedLbl(l: Lbl, n: number): Lbl {
  if (l.mode !== "text" || !l.text.trim() || !n) return l;
  const t = l.text.trim();
  const braced = t.match(/^(.*)_\{([^}]*)\}$/);
  if (braced) return { ...l, text: `${braced[1]}_{${braced[2]}${n}}` };
  const one = t.match(/^(.*)_(.)$/u);
  if (one) return { ...l, text: `${one[1]}_{${one[2]}${n}}` };
  return { ...l, text: `${t}_${n}` };
}
// Notation (none/arrow/bold): letters wrapped as \vec{} or \mathbf{};
// mathText strips the command, so the drawn letters are the same either way.
function asVectorLbl(l: Lbl, style: string): Lbl {
  if ((style !== "arrow" && style !== "bold") || l.mode !== "text") return l;
  if (l.text.includes("\\vec{") || l.text.includes("\\mathbf{")) return l;
  const letters = /^\p{L}+/u.exec(l.text)?.[0];
  if (!letters) return l;
  const cmd = style === "arrow" ? "\\vec" : "\\mathbf";
  return { ...l, text: `${cmd}{${letters}}${l.text.slice(letters.length)}` };
}
const estTextW = (txt: string, size: number) => txt.length * size * 0.56 + 4;
const lblWidth = (l: Lbl, size: number) => (l.mode === "none" ? 0 : l.mode === "blank" ? size * 2.4 : estTextW(plainOf(l), size));

// Numbers as text: never exponent form.
function expanded(written: string): string {
  if (!written.includes("e") && !written.includes("E")) return written;
  const [mantissaRaw, powerRaw] = written.split(/[eE]/);
  const power = Number(powerRaw);
  if (!Number.isFinite(power)) return "0";
  const sign = mantissaRaw.startsWith("-") ? "-" : "";
  const unsigned = mantissaRaw.replace("-", "");
  const dot = unsigned.indexOf(".");
  const digits = unsigned.replace(".", "");
  const point = (dot < 0 ? unsigned.length : dot) + power;
  if (point <= 0) return `${sign}0.${"0".repeat(-point)}${digits}`;
  if (point >= digits.length) return `${sign}${digits}${"0".repeat(point - digits.length)}`;
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
}
const plainNum = (n: number) => (!Number.isFinite(n) ? "0" : expanded(String(Number(n.toPrecision(12)))));
const fmtNum = (n: number) => {
  const t = plainNum(n);
  return t.replace(/^-?\d{4,}/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
};
const exactNum = (n: number) => plainNum(Number(n.toPrecision(12)) || 0).replace(/^-/, "−");

// ---------- drawing context (DOCX-safe subset: no defs/patterns/clips/markers/use) ----------
const paintChunk = (kind: "fill" | "stroke", paint: string) =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const coord = (n: number) => clamp(Number.isFinite(n) ? n : 0, -2000, 3000);
const f2 = (n: number) => String(Number(coord(n).toFixed(2)));
class Ctx {
  W: number; H: number; pal: StemFigurePalette; out: string[] = [];
  constructor(W: number, H: number, pal: StemFigurePalette) { this.W = W; this.H = H; this.pal = pal; }
  x(n: number) { return clamp(coord(n), 0, this.W); }
  y(n: number) { return clamp(coord(n), 0, this.H); }
  stroke(paint: string, width = 2, dash?: string, opacity?: number): string {
    return `${paintChunk("stroke", paint)} stroke-width="${f2(clamp(width, 0.4, 12))}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${attr(dash)}"` : ""}${opacity != null ? ` opacity="${f2(clamp(opacity, 0, 1))}"` : ""}`;
  }
  line(x1: number, y1: number, x2: number, y2: number, paint: string, o: { width?: number; dash?: string; opacity?: number } = {}) {
    this.out.push(`<line x1="${f2(this.x(x1))}" y1="${f2(this.y(y1))}" x2="${f2(this.x(x2))}" y2="${f2(this.y(y2))}" ${this.stroke(paint, o.width ?? 2, o.dash, o.opacity)} />`);
    return this;
  }
  arrow(x1: number, y1: number, x2: number, y2: number, paint: string, o: { width?: number; dash?: string; opacity?: number; head?: number } = {}) {
    const X1 = this.x(x1), Y1 = this.y(y1), X2 = this.x(x2), Y2 = this.y(y2);
    const len = Math.hypot(X2 - X1, Y2 - Y1);
    if (len < 1) return this.line(X1, Y1, X2, Y2, paint, o);
    const ux = (X2 - X1) / len, uy = (Y2 - Y1) / len;
    const head = clamp(o.head ?? 12, 4, 30);
    const back = Math.min(head, len);
    const reach = len <= head ? 0 : len - head * 0.7;
    const bx = X2 - ux * back, by = Y2 - uy * back;
    const half = head * 0.42;
    this.line(X1, Y1, X1 + ux * reach, Y1 + uy * reach, paint, o);
    this.out.push(`<polygon points="${f2(X2)},${f2(Y2)} ${f2(this.x(bx - uy * half))},${f2(this.y(by + ux * half))} ${f2(this.x(bx + uy * half))},${f2(this.y(by - ux * half))}" ${paintChunk("fill", paint)}${o.opacity != null ? ` opacity="${f2(clamp(o.opacity, 0, 1))}"` : ""} stroke="none" />`);
    return this;
  }
  polyline(pts: Pt[], paint: string, o: { width?: number; dash?: string; opacity?: number; fill?: string } = {}) {
    if (pts.length < 2) return this;
    const points = pts.map((p) => `${f2(this.x(p.x))},${f2(this.y(p.y))}`).join(" ");
    const shaded = o.fill ? isShadableFill(this.pal, o.fill) && pts.length >= 3 : false;
    this.out.push(`<polyline points="${points}" ${o.fill && !shaded ? paintChunk("fill", o.fill) : `fill="none"`} ${this.stroke(paint, o.width ?? 2, o.dash, o.opacity)} />`);
    if (shaded) for (const [x1, y1, x2, y2] of hatchSegsPoly(pts)) this.line(x1, y1, x2, y2, this.pal.ink, { width: 1.1, opacity: 0.85 });
    return this;
  }
  polygon(pts: Pt[], fill: string, strokePaint?: string, width = 2) {
    if (pts.length < 3) return this;
    const points = pts.map((p) => `${f2(this.x(p.x))},${f2(this.y(p.y))}`).join(" ");
    const st = strokePaint ? ` ${paintChunk("stroke", strokePaint)} stroke-width="${f2(width)}" stroke-linejoin="round"` : ` stroke="none"`;
    const shaded = isShadableFill(this.pal, fill);
    this.out.push(`<polygon points="${points}" ${paintChunk("fill", shaded ? "none" : fill)}${st} />`);
    if (shaded) for (const [x1, y1, x2, y2] of hatchSegsPoly(pts)) this.line(x1, y1, x2, y2, this.pal.ink, { width: 1.1, opacity: 0.85 });
    return this;
  }
  circle(cx: number, cy: number, r: number, fill: string, strokePaint?: string, width = 2) {
    const st = strokePaint ? ` ${paintChunk("stroke", strokePaint)} stroke-width="${f2(width)}"` : ` stroke="none"`;
    const shaded = isShadableFill(this.pal, fill);
    this.out.push(`<circle cx="${f2(this.x(cx))}" cy="${f2(this.y(cy))}" r="${f2(clamp(r, 0, 2000))}" ${paintChunk("fill", shaded ? "none" : fill)}${st} />`);
    if (shaded) for (const [x1, y1, x2, y2] of hatchSegsCircle(cx, cy, r)) this.line(x1, y1, x2, y2, this.pal.ink, { width: 1.1, opacity: 0.85 });
    return this;
  }
  rect(x: number, y: number, w: number, h: number, fill: string, strokePaint?: string, width = 2) {
    const st = strokePaint ? ` ${paintChunk("stroke", strokePaint)} stroke-width="${f2(width)}"` : ` stroke="none"`;
    const shaded = isShadableFill(this.pal, fill);
    this.out.push(`<rect x="${f2(this.x(x))}" y="${f2(this.y(y))}" width="${f2(clamp(w, 0, this.W))}" height="${f2(clamp(h, 0, this.H))}" ${paintChunk("fill", shaded ? "none" : fill)}${st} />`);
    if (shaded) for (const [x1, y1, x2, y2] of hatchSegsRect(x, y, w, h)) this.line(x1, y1, x2, y2, this.pal.ink, { width: 1.1, opacity: 0.85 });
    return this;
  }
  // Dimension line: shaft with a small head at each end pointing outward.
  dim(x1: number, y1: number, x2: number, y2: number, paint: string, o: { width?: number } = {}) {
    const X1 = this.x(x1), Y1 = this.y(y1), X2 = this.x(x2), Y2 = this.y(y2);
    const len = Math.hypot(X2 - X1, Y2 - Y1) || 1;
    const ux = (X2 - X1) / len, uy = (Y2 - Y1) / len;
    const head = clamp(len * 0.18, 5, 10);
    const half = head * 0.45;
    this.line(X1 + ux * head * 0.4, Y1 + uy * head * 0.4, X2 - ux * head * 0.4, Y2 - uy * head * 0.4, paint, { width: o.width ?? 1.6 });
    const tri = (tx: number, ty: number, dir: number) => {
      const bx = tx - dir * ux * head, by = ty - dir * uy * head;
      this.out.push(`<polygon points="${f2(tx)},${f2(ty)} ${f2(this.x(bx - uy * half))},${f2(this.y(by + ux * half))} ${f2(this.x(bx + uy * half))},${f2(this.y(by - ux * half))}" ${paintChunk("fill", paint)} stroke="none" />`);
    };
    tri(X1, Y1, -1); tri(X2, Y2, 1);
    return this;
  }
  arcPts(cx: number, cy: number, r: number, a1: number, a2: number, squashY = 1): Pt[] {
    const n = Math.max(2, Math.ceil(Math.abs(a2 - a1) / 6));
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const a = ((a1 + (a2 - a1) * (i / n)) * Math.PI) / 180;
      pts.push({ x: cx + r * Math.cos(a), y: cy + squashY * r * Math.sin(a) });
    }
    return pts;
  }
  arc(cx: number, cy: number, r: number, a1: number, a2: number, paint: string, o: { width?: number; dash?: string; squashY?: number } = {}) {
    return this.polyline(this.arcPts(cx, cy, r, a1, a2, o.squashY ?? 1), paint, o);
  }
  textStr(txt: string, x: number, y: number, o: { anchor?: string; size?: number; paint?: string; bold?: boolean; italic?: boolean } = {}) {
    const size = clamp(Number.isFinite(o.size ?? NaN) ? (o.size as number) : 14, 8, 32);
    const paint = o.paint ?? this.pal.ink;
    const w = estTextW(txt, size);
    let cx = x;
    const anchor = o.anchor ?? "middle";
    if (anchor === "middle") cx = w + 4 >= this.W ? this.W / 2 : clamp(x, w / 2 + 1, this.W - w / 2 - 1);
    else if (anchor === "start") cx = clamp(x, 1, Math.max(1, this.W - 1));
    else cx = clamp(x, Math.max(1, w - 1), this.W - 1);
    const cy = clamp(y, size * 0.85, Math.max(size * 0.85, this.H - 2));
    const italic = o.italic ? ` font-style="italic"` : "";
    const bold = o.bold ? ` font-weight="bold"` : "";
    this.out.push(`<text x="${f2(cx)}" y="${f2(cy)}" text-anchor="${attr(anchor)}" font-size="${f2(size)}" ${paintChunk("fill", paint)} font-family="Arial, sans-serif"${italic}${bold}>${esc(txt)}</text>`);
    return this;
  }
  textLbl(l: Lbl, x: number, y: number, o: { anchor?: string; size?: number; paint?: string; bold?: boolean; blankWidth?: number } = {}) {
    if (l.mode === "none") return this;
    const size = clamp(o.size ?? 14, 8, 32);
    if (l.mode === "blank") {
      const bw = o.blankWidth ?? Math.max(26, size * 2.4);
      const anchor = o.anchor ?? "middle";
      const x1 = anchor === "start" ? x : anchor === "end" ? x - bw : x - bw / 2;
      const cy = clamp(y - size * 0.18, 2, this.H - 2);
      return this.line(x1, cy, x1 + bw, cy, o.paint ?? this.pal.ink, { width: 1.6 });
    }
    const txt = plainOf(l);
    if (!txt.trim()) return this;
    return this.textStr(txt, x, y, { ...o, size });
  }
  str() { return this.out.join(""); }
}
const pt = (x: number, y: number): Pt => ({ x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 });
const segOf = (a: Pt, b: Pt): Seg => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
const addPt = (p: Pt, d: Pt, k = 1): Pt => pt(p.x + d.x * k, p.y + d.y * k);
// Upstream angle convention: degrees counterclockwise from the right, y down on the page.
const direction = (deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return { x: Math.round(Math.cos(a) * 1e9) / 1e9, y: -Math.round(Math.sin(a) * 1e9) / 1e9 };
};
const drawnAngle = (angle: number, mirror: boolean) => (mirror ? (540 - angle) % 360 : ((angle % 360) + 360) % 360);
const onAxisAngle = (angle: number) => Math.round(angle) % 90 === 0;

// Hatched supports (explicit lines only).
function ceilingLine(ctx: Ctx, x1: number, x2: number, y: number, paint: string, width = 2.2) {
  ctx.line(x1, y, x2, y, paint, { width });
  for (let x = x1 + 4; x < x2; x += 13) ctx.line(x, y, x + 8, y - 10, paint, { width: 1.4 });
}
// Label placement near a wanted spot, clear of lines/labels/body (port of upstream placeLabels, simplified).
interface Placing { at: Pt; out: Pt; label: Lbl; alt?: Pt; size: number }
function placeLabels(placings: Placing[], lines: Seg[], body: { x: number; y: number; w: number; h: number } | null, ctxW: number, ctxH: number): Pt[] {
  const boxOf = (at: Pt, l: Lbl, size: number) => ({ x: at.x, y: at.y, w: lblWidth(l, size) + 6, h: size + 4 });
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, pad = 0) =>
    a.w > 6 && b.w > 6 && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
  const crosses = (v: Seg, b: { x: number; y: number; w: number; h: number }) => {
    const w = b.w / 2, h = b.h / 2;
    if (w <= 0 || h <= 0) return false;
    const steps = Math.max(1, Math.ceil(Math.hypot(v.x2 - v.x1, v.y2 - v.y1) / 3));
    for (let i = 0; i <= steps; i++) {
      const x = v.x1 + ((v.x2 - v.x1) * i) / steps, y = v.y1 + ((v.y2 - v.y1) * i) / steps;
      if (Math.abs(x - b.x) < w && Math.abs(y - b.y) < h) return true;
    }
    return false;
  };
  const stepsList: { e: number; l: number; cost: number }[] = [];
  for (let e = 0; e <= 96; e += 8) for (const l of [0, 1, -1, 2, -2, 3, -3]) stepsList.push({ e, l, cost: e + 14 * Math.abs(l) });
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  return placings.map((p) => {
    const outLen = Math.hypot(p.out.x, p.out.y) || 1;
    const out = { x: p.out.x / outLen, y: p.out.y / outLen };
    const side = { x: -out.y, y: out.x };
    const clear = (b: { x: number; y: number; w: number; h: number }) =>
      !placed.some((q) => overlaps(q, b, 2)) && !lines.some((v) => crosses(v, b)) && !(body && overlaps(body, b));
    const tries = [
      ...stepsList.map(({ e, l, cost }) => ({ cost, at: pt(p.at.x + out.x * e + side.x * l * 12, p.at.y + out.y * e + side.y * l * 12) })),
      ...(p.alt ? stepsList.map(({ e, l, cost }) => ({ cost: cost + 8, at: pt(p.alt!.x - out.x * e + side.x * l * 12, p.alt!.y - out.y * e + side.y * l * 12) })) : []),
    ].sort((a, b) => a.cost - b.cost);
    const inBox = (q: Pt) => q.x >= -40 && q.x <= ctxW + 40 && q.y >= -40 && q.y <= ctxH + 40;
    const best = lblWidth(p.label, p.size) > 0 ? (tries.find((t) => inBox(t.at) && clear(boxOf(t.at, p.label, p.size)))?.at ?? p.at) : p.at;
    placed.push(boxOf(best, p.label, p.size));
    return best;
  });
}

// Clip a polyline to a data box (Liang-Barsky per segment), returning runs.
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
    return [pt(a.x + dx * t0, a.y + dy * t0), pt(a.x + dx * t1, a.y + dy * t1)];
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
const clipSegBox = (a: Pt, b: Pt, box: { x0: number; x1: number; y0: number; y1: number }): Seg | null => {
  const runs = clipRuns([a, b], box);
  return runs.length && runs[0].length > 1 ? segOf(runs[0][0], runs[0][runs[0].length - 1]) : null;
};

// Title / answer-key frame helper.
function getTitle(s: S, d: Record<string, unknown>): Lbl {
  if (isObj(s.title) || isObj(d.title)) return topLbl(s, d, "title", 120);
  const mode = oneOf(s.titleMode, MODES, (d.titleMode as (typeof MODES)[number]) ?? "none");
  const text = typeof s.title === "string" ? s.title.slice(0, 120) : typeof d.title === "string" ? d.title.slice(0, 120) : "";
  return { mode, text };
}
function frameBox(W: number, H: number, title: Lbl, answerCount: number): Box2 {
  const top = shows(title) ? 24 : 6;
  const bottom = answerCount > 0 ? 14 + answerCount * 16 : 6;
  return { x0: 6, y0: Math.min(top, H - 20), x1: Math.max(20, W - 6), y1: Math.max(30, H - bottom) };
}
function drawTitle(ctx: Ctx, title: Lbl, W: number) {
  if (!shows(title)) return;
  if (title.mode === "blank") ctx.line(W / 2 - 60, 15, W / 2 + 60, 15, ctx.pal.ink, { width: 1.8 });
  else ctx.textLbl(title, W / 2, 17, { size: 15, bold: true });
}
function drawAnswerLines(ctx: Ctx, lines: string[], W: number, H: number) {
  lines.slice(0, 4).forEach((line, i) => {
    const y = H - 6 - (lines.length - 1 - i) * 16;
    ctx.textStr(line.slice(0, 110), W / 2, y, { size: 11.5 });
  });
}

// ---------- graph panel (local reuse of the economics graph-core approach) ----------
type AxisBox = { x0: number; x1: number; y0: number; y1: number; xStep: number; yStep: number };
interface PanelOpts {
  numeric: boolean; gridlines: boolean; xEvery: number; yEvery: number;
  xTitle?: Lbl; yTitle?: Lbl; title?: Lbl; unitX?: string; unitY?: string;
}
class GPanel {
  sub: Box2; box: AxisBox; pal: StemFigurePalette; opts: PanelOpts;
  L: number; T = 24; R = 30; B: number; plotW: number; plotH: number; size: number;
  out: string[] = [];
  constructor(sub: Box2, box: AxisBox, pal: StemFigurePalette, opts: PanelOpts) {
    this.sub = sub; this.box = box; this.pal = pal; this.opts = opts;
    this.L = opts.numeric ? 52 : 34;
    this.B = opts.numeric ? (shows(opts.xTitle!) ? 46 : 32) : shows(opts.xTitle!) ? 38 : 26;
    if (sub.x1 - sub.x0 < 220) this.L = opts.numeric ? 40 : 26;
    this.plotW = Math.max(30, sub.x1 - sub.x0 - this.L - this.R);
    this.plotH = Math.max(26, sub.y1 - sub.y0 - this.T - this.B);
    this.size = 12;
  }
  pix(p: Pt): Pt {
    const b = this.box;
    return pt(this.sub.x0 + this.L + ((p.x - b.x0) / (b.x1 - b.x0 || 1)) * this.plotW,
      this.sub.y0 + this.T + this.plotH - ((p.y - b.y0) / (b.y1 - b.y0 || 1)) * this.plotH);
  }
  get axisX() { const b = this.box; return this.pix({ x: b.x0 <= 0 && b.x1 >= 0 ? 0 : b.x0, y: b.y0 }).x; }
  get axisY() { const b = this.box; return this.pix({ x: b.x0, y: b.y0 <= 0 && b.y1 >= 0 ? 0 : b.y0 }).y; }
  get plotX1() { return this.sub.x0 + this.L + this.plotW; }
  get plotY1() { return this.sub.y0 + this.T + this.plotH; }
  polyline(pts: Pt[], paint: string, o: { dash?: string; width?: number } = {}) {
    const runs = clipRuns(pts, this.box);
    for (const run of runs) {
      const points = run.map((p) => { const q = this.pix(p); return `${f2(q.x)},${f2(q.y)}`; }).join(" ");
      this.out.push(`<polyline points="${points}" fill="none" ${paintChunk("stroke", paint)} stroke-width="${f2(o.width ?? 2.4)}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : ""} />`);
    }
    return runs;
  }
  finish(): string {
    const b = this.box, pal = this.pal;
    let s = "";
    const gridLine = (x1: number, y1: number, x2: number, y2: number) =>
      `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" ${paintChunk("stroke", pal.muted)} stroke-width="1" opacity="0.25" />`;
    if (this.opts.numeric && this.opts.gridlines) {
      const xs = b.xStep > 0 ? b.xStep : 1, ys = b.yStep > 0 ? b.yStep : 1;
      for (let x = Math.ceil(b.x0 / xs - 1e-9) * xs; x <= b.x1 + 1e-9; x += xs) { const q = this.pix({ x, y: b.y0 }); s += gridLine(q.x, this.sub.y0 + this.T, q.x, this.plotY1); }
      for (let y = Math.ceil(b.y0 / ys - 1e-9) * ys; y <= b.y1 + 1e-9; y += ys) { const q = this.pix({ x: b.x0, y }); s += gridLine(this.sub.x0 + this.L, q.y, this.plotX1, q.y); }
    }
    const ink = pal.ink;
    const ax = this.axisX, ay = this.axisY;
    s += `<line x1="${f2(ax)}" y1="${f2(ay)}" x2="${f2(this.plotX1)}" y2="${f2(ay)}" ${paintChunk("stroke", ink)} stroke-width="2" stroke-linecap="round" />`;
    s += `<polygon points="${f2(this.plotX1)},${f2(ay)} ${f2(this.plotX1 - 10)},${f2(ay - 4)} ${f2(this.plotX1 - 10)},${f2(ay + 4)}" ${paintChunk("fill", ink)} stroke="none" />`;
    s += `<line x1="${f2(ax)}" y1="${f2(ay)}" x2="${f2(ax)}" y2="${f2(this.sub.y0 + this.T)}" ${paintChunk("stroke", ink)} stroke-width="2" stroke-linecap="round" />`;
    s += `<polygon points="${f2(ax)},${f2(this.sub.y0 + this.T)} ${f2(ax - 4)},${f2(this.sub.y0 + this.T + 10)} ${f2(ax + 4)},${f2(this.sub.y0 + this.T + 10)}" ${paintChunk("fill", ink)} stroke="none" />`;
    const tmp = new Ctx(10000, 10000, pal);
    if (this.opts.numeric && (this.opts.xEvery > 0 || this.opts.yEvery > 0)) {
      const xe = Math.max(1, Math.round(this.opts.xEvery) || 1), ye = Math.max(1, Math.round(this.opts.yEvery) || 1);
      const xu = this.opts.unitX ?? "", yu = this.opts.unitY ?? "";
      const xInside = Math.abs(ay - this.plotY1) > 0.5;
      const tickY = xInside ? this.plotY1 + 14 : ay + 15;
      if (this.opts.xEvery > 0) for (let k = 0; ; k++) {
        const x = b.x0 + k * b.xStep * xe;
        if (x > b.x1 + 1e-9 || k > 60) break;
        const q = this.pix({ x, y: b.y0 });
        tmp.textStr(fmtNum(x) + xu, q.x, tickY, { size: 11 });
      }
      if (this.opts.yEvery > 0) for (let k = 0; ; k++) {
        const y = b.y0 + k * b.yStep * ye;
        if (y > b.y1 + 1e-9 || k > 60) break;
        const q = this.pix({ x: b.x0, y });
        tmp.textStr(fmtNum(y) + yu, ax - 6, q.y + 4, { anchor: "end", size: 11 });
      }
    }
    s += tmp.str();
    // axis titles
    const titleStr = (l: Lbl | undefined, x: number, y: number, anchor = "middle") => {
      if (!l || !shows(l)) return "";
      if (l.mode === "blank") return `<line x1="${f2(x - 23)}" y1="${f2(y - 3)}" x2="${f2(x + 23)}" y2="${f2(y - 3)}" ${paintChunk("stroke", ink)} stroke-width="1.6" />`;
      const txt = plainOf(l);
      if (!txt) return "";
      const cx = anchor === "middle" ? clamp(x, this.sub.x0 + estTextW(txt, 13) / 2, this.sub.x1 - estTextW(txt, 13) / 2) : x;
      return `<text x="${f2(cx)}" y="${f2(y)}" text-anchor="${attr(anchor)}" font-size="13" ${paintChunk("fill", ink)} font-family="Arial, sans-serif">${esc(txt)}</text>`;
    };
    if (shows(this.opts.yTitle!)) s += titleStr(this.opts.yTitle, clamp(ax, this.sub.x0 + 26, this.sub.x1 - 26), this.sub.y0 + this.T - 7);
    if (shows(this.opts.xTitle!)) {
      const xInside = Math.abs(ay - this.plotY1) > 0.5;
      s += titleStr(this.opts.xTitle, this.plotX1 - 4, (xInside ? this.plotY1 + 30 : ay + 34));
    }
    if (shows(this.opts.title!)) s += titleStr(this.opts.title, this.sub.x0 + (this.sub.x1 - this.sub.x0) / 2, this.sub.y0 + 15);
    return s + this.out.join("");
  }
}
// ---------- shared objects (upstream $lib/shared/objects sizes) ----------
type ObjKind = "block" | "ball" | "cart";
const OBJ_BASE: Record<string, number> = { block: 56, ball: 52, cart: 44 };
const objH = (kind: ObjKind, size: number) => (OBJ_BASE[kind] ?? 56) * size;
const objW = (kind: ObjKind, size: number) => (kind === "cart" ? 84 : (OBJ_BASE[kind] ?? 56)) * size;
const objLabelH = (kind: ObjKind, size: number) => {
  const h = objH(kind, size);
  return kind === "cart" ? (h + h * 0.19 * 1.4) / 2 : h / 2;
};
// Object resting with bottom-middle at `base`, `right` along its base, `up` out of the surface (unit vectors, page coords).
function drawObject(ctx: Ctx, kind: ObjKind, base: Pt, right: Pt, up: Pt, size: number, o: { fill?: string; stroke?: string; label?: Lbl; labelSize?: number } = {}) {
  const ink = o.stroke ?? ctx.pal.ink;
  const fill = ctx.pal.shaded && (o.fill == null || o.fill === "none" || o.fill === "#ffffff") ? "white" : o.fill ?? "none";
  const w = objW(kind, size), h = objH(kind, size);
  const at = (r: number, u: number) => pt(base.x + right.x * r + up.x * u, base.y + right.y * r + up.y * u);
  if (kind === "ball") {
    ctx.circle(base.x + up.x * (h / 2), base.y + up.y * (h / 2), h / 2, fill, ink, 2.2);
  } else if (kind === "cart") {
    const wheelR = 0.19 * h;
    const bodyBot = wheelR * 1.4;
    ctx.polygon([at(-w / 2, bodyBot), at(w / 2, bodyBot), at(w / 2, h), at(-w / 2, h)], fill, ink, 2.2);
    for (const s of [-1, 1]) {
      const c = at(s * w * 0.32, wheelR);
      ctx.circle(c.x, c.y, wheelR, fill, ink, 2);
    }
  } else {
    ctx.polygon([at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h)], fill, ink, 2.2);
  }
  if (o.label && shows(o.label)) {
    const lp = at(0, objLabelH(kind, size));
    ctx.textLbl(o.label, lp.x, lp.y + (o.labelSize ?? 14) * 0.35, { size: o.labelSize ?? 14 });
  }
}
const knockoutFill = (pal: StemFigurePalette) => (pal.mode === "print" ? "#ffffff" : "none");

// Fit intrinsic points into a box (uniform scale, centred), returning the mapper.
function fitMapper(pts: Pt[], box: Box2, margin = 18, minSize = 0) {
  const usable = pts.length ? pts : [pt(0, 0), pt(100, 100)];
  const left = Math.min(...usable.map((p) => p.x)), right = Math.max(...usable.map((p) => p.x));
  const top = Math.min(...usable.map((p) => p.y)), bottom = Math.max(...usable.map((p) => p.y));
  const bw = Math.max(right - left, minSize), bh = Math.max(bottom - top, minSize);
  const iw = Math.max(20, box.x1 - box.x0 - margin * 2), ih = Math.max(16, box.y1 - box.y0 - margin * 2);
  const k = Math.min(iw / Math.max(bw, 1), ih / Math.max(bh, 1));
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  const mx = (left + right) / 2, my = (top + bottom) / 2;
  return { k, P: (p: Pt): Pt => pt(cx + (p.x - mx) * k, cy + (p.y - my) * k) };
}
const lblBoxCorners = (at: Pt, l: Lbl, size = 22): Pt[] => {
  const w = lblWidth(l, size) + 6;
  if (w <= 6) return [];
  return [pt(at.x - w / 2, at.y - (size + 4) / 2), pt(at.x + w / 2, at.y + (size + 4) / 2)];
};

// ================= Free Body Diagram =================
const FBD_UNIT = 90;
const fbdDefaults: Record<string, unknown> = {
  body: "dot", bodySize: 1,
  forces: [
    { angle: 270, length: 1, label: { mode: "text", text: "F_g" }, arc: false, from: "h", arcLabel: { mode: "text", text: "theta" }, parts: false, xLabel: { mode: "text", text: "F_x" }, yLabel: { mode: "text", text: "F_y" } },
    { angle: 90, length: 1, label: { mode: "text", text: "F_N" }, arc: false, from: "h", arcLabel: { mode: "text", text: "theta" }, parts: false, xLabel: { mode: "text", text: "F_x" }, yLabel: { mode: "text", text: "F_y" } },
  ],
  velocity: false, velocityAngle: 0, velocityLabel: { mode: "text", text: "v" },
  acceleration: false, accelerationAngle: 0, accelerationLabel: { mode: "text", text: "a" },
  mirror: false, color: false, notation: "none",
};
const FORCE_FB: Record<string, Lbl> = {
  label: { mode: "text", text: "F" }, arcLabel: { mode: "text", text: "theta" },
  xLabel: { mode: "text", text: "F_x" }, yLabel: { mode: "text", text: "F_y" },
};
interface FbdForceRow { angle: number; length: number; label: Lbl; arc: boolean; from: string; arcLabel: Lbl; parts: boolean; xLabel: Lbl; yLabel: Lbl }
function fbdRows(s: S, d: Record<string, unknown>): FbdForceRow[] {
  const raw: Record<string, unknown>[] = Array.isArray(s.forces) ? listVal(s.forces, 8) : ((d.forces as Record<string, unknown>[]) ?? []);
  return raw.map((r) => ({
    angle: intField(r, {}, "angle", 0, 359),
    length: num(r.length, 1, 0.25, 2),
    label: itemLbl(r, "label", FORCE_FB.label),
    arc: boolVal(r.arc, false),
    from: oneOf(r.from, ["h", "v"], "h"),
    arcLabel: itemLbl(r, "arcLabel", FORCE_FB.arcLabel),
    parts: boolVal(r.parts, false),
    xLabel: itemLbl(r, "xLabel", FORCE_FB.xLabel),
    yLabel: itemLbl(r, "yLabel", FORCE_FB.yLabel),
  }));
}
const fbdRender: Render = (s, W, H, pal) => {
  const d = fbdDefaults;
  const bodyKind = oneOf(s.body, ["dot", "block", "ball", "cart"], "dot");
  const bodySize = num(s.bodySize, 1, 0.5, 2);
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const notation = oneOf(s.notation, ["none", "arrow", "bold"], "none");
  const rows = fbdRows(s, d);
  const drawn = rows.map((r) => drawnAngle(r.angle, mirror));
  // Groups of forces pointing the same drawn way are drawn side by side.
  const groups = new Map<number, number[]>();
  drawn.forEach((a, i) => groups.set(a, [...(groups.get(a) ?? []), i]));
  const sideGroups = [...groups.values()].filter((g) => g.length > 1);
  const dotR = sideGroups.length ? 10 : 6;
  const kind: ObjKind | "dot" = bodyKind;
  const bh = kind === "dot" ? dotR * 2 : objH(kind, bodySize);
  const bw = kind === "dot" ? dotR * 2 : objW(kind, bodySize);
  const offsets = rows.map(() => 0);
  for (const g of sideGroups) g.forEach((idx, kk) => { offsets[idx] = (kk - (g.length - 1) / 2) * 16; });
  const toEdge = (dv: Pt) => {
    if (kind === "dot" || kind === "ball") return bh / 2;
    return Math.min(Math.abs(dv.x) > 1e-9 ? bw / 2 / Math.abs(dv.x) : Infinity, Math.abs(dv.y) > 1e-9 ? bh / 2 / Math.abs(dv.y) : Infinity);
  };
  const lwOf = (l: Lbl) => lblWidth(l, 22);
  interface FF { tail: Pt; tip: Pt; label: Lbl; labelAt: Pt; out: Pt; angle: number; idx: number }
  const forces: FF[] = [];
  const placings: Placing[] = [];
  rows.forEach((r, idx) => {
    const angle = drawn[idx];
    const dv = direction(angle);
    const side = dv.y > 0 || (dv.y === 0 && dv.x < 0) ? pt(dv.y, -dv.x) : pt(-dv.y, dv.x);
    const tail = pt(side.x * offsets[idx], side.y * offsets[idx]);
    const reach = toEdge(dv) + FBD_UNIT * r.length;
    const tip = pt(tail.x + dv.x * reach, tail.y + dv.y * reach);
    const label = asVectorLbl(r.label, notation);
    const outward = Math.sign(offsets[idx]);
    let labelAt: Pt; let out: Pt;
    if (outward) {
      const gap = outward * (10 + (lwOf(label) / 2) * Math.abs(side.x) + 13 * Math.abs(side.y));
      labelAt = pt(tip.x - dv.x * 10 + side.x * gap, tip.y - dv.y * 10 + side.y * gap);
      out = pt(side.x * outward, side.y * outward);
    } else {
      const gap = 12 + (lwOf(label) / 2) * Math.abs(dv.x) + 15 * Math.abs(dv.y);
      labelAt = pt(tip.x + dv.x * gap, tip.y + dv.y * gap);
      out = dv;
    }
    forces.push({ tail, tip, label, labelAt, out, angle, idx });
  });
  interface Mark { ref: Seg; pts: Pt[]; label: Lbl; labelAt: Pt; out: Pt }
  interface Comp { x: Seg; y: Seg; guides: Seg[]; xLabel: Lbl; xLabelAt: Pt; yLabel: Lbl; yLabelAt: Pt }
  const marks: Mark[] = []; const comps: Comp[] = [];
  const outside = kind === "dot" || kind === "ball" ? bh / 2 : Math.hypot(bw, bh) / 2;
  const arcsFrom = new Map<number, number>();
  for (const f of forces) {
    const r = rows[f.idx];
    if (onAxisAngle(r.angle)) continue;
    const dv = direction(f.angle);
    const tail = f.tail;
    if (r.arc) {
      const refAngle = r.from === "h" ? (dv.x > 0 ? 0 : 180) : dv.y < 0 ? 90 : 270;
      const delta = ((f.angle - refAngle + 540) % 360) - 180;
      const n = arcsFrom.get(refAngle) ?? 0; arcsFrom.set(refAngle, n + 1);
      const rad = outside + 30 + n * 24;
      const rd = direction(refAngle);
      const along = r.parts ? Math.abs(r.from === "h" ? f.tip.x - tail.x : f.tip.y - tail.y) : 0;
      const startD = Math.max(toEdge(rd), along);
      const endD = Math.max(startD, rad + 16);
      const ref = segOf(pt(tail.x + rd.x * startD, tail.y + rd.y * startD), pt(tail.x + rd.x * endD, tail.y + rd.y * endD));
      const midD = direction(refAngle + delta / 2);
      const lr = rad + 12 + (lwOf(r.arcLabel) / 2) * Math.abs(midD.x) + 9 * Math.abs(midD.y);
      const pts: Pt[] = [];
      for (let i2 = 0; i2 <= 16; i2++) { const dd = direction(refAngle + (delta * i2) / 16); pts.push(pt(tail.x + dd.x * rad, tail.y + dd.y * rad)); }
      marks.push({ ref, pts, label: r.arcLabel, labelAt: pt(tail.x + midD.x * lr, tail.y + midD.y * lr), out: midD });
    }
    if (r.parts) {
      const rel = pt(f.tip.x - tail.x, f.tip.y - tail.y);
      const xEnd = pt(tail.x + rel.x, tail.y), yEnd = pt(tail.x, tail.y + rel.y);
      const below = (kind === "dot" ? 0 : bh / 2) + 20;
      const yLab = asVectorLbl(r.yLabel, notation);
      const beside = (kind === "dot" ? 0 : bw / 2) + 12 + lwOf(yLab) / 2;
      comps.push({
        x: segOf(tail, xEnd), y: segOf(tail, yEnd),
        guides: [segOf(f.tip, xEnd), segOf(f.tip, yEnd)],
        xLabel: asVectorLbl(r.xLabel, notation), xLabelAt: pt(tail.x + rel.x / 2, tail.y + (rel.y < 0 ? below : -below)),
        yLabel: yLab, yLabelAt: pt(tail.x + (rel.x > 0 ? -beside : beside), tail.y + rel.y / 2),
      });
    }
  }
  const bodyBox = kind === "dot" ? null : { x: -bw / 2 - 2, y: -bh / 2 - 2, w: bw + 4, h: bh + 4 };
  const linesForPlace: Seg[] = [
    ...forces.map((f) => segOf(f.tail, f.tip)),
    ...comps.flatMap((c) => [c.x, c.y]),
    ...marks.flatMap((m) => [m.ref, ...m.pts.slice(0, -1).map((p, i) => segOf(p, m.pts[i + 1]))]),
  ];
  const allPlacings: Placing[] = [
    ...forces.map((f) => ({ at: f.labelAt, out: f.out, label: f.label, size: 22 })),
    ...marks.map((m) => ({ at: m.labelAt, out: m.out, label: m.label, size: 22 })),
    ...comps.flatMap((c) => [
      { at: c.xLabelAt, out: pt(0, Math.sign(c.xLabelAt.y) || 1), label: c.xLabel, size: 22 },
      { at: c.yLabelAt, out: pt(Math.sign(c.yLabelAt.x) || 1, 0), label: c.yLabel, size: 22 },
    ]),
  ];
  void placings;
  const placed = placeLabels(allPlacings, linesForPlace, bodyBox, 4000, 4000);
  forces.forEach((f, i) => { f.labelAt = placed[i]; });
  marks.forEach((m, i) => { m.labelAt = placed[forces.length + i]; });
  comps.forEach((c, i) => {
    c.xLabelAt = placed[forces.length + marks.length + i * 2];
    c.yLabelAt = placed[forces.length + marks.length + i * 2 + 1];
  });
  const diagramPts: Pt[] = [
    pt(-bw / 2, -bh / 2), pt(bw / 2, bh / 2),
    ...forces.flatMap((f) => [f.tip, ...lblBoxCorners(f.labelAt, f.label)]),
    ...marks.flatMap((m) => [pt(m.ref.x2, m.ref.y2), ...lblBoxCorners(m.labelAt, m.label)]),
    ...comps.flatMap((c) => [...lblBoxCorners(c.xLabelAt, c.xLabel), ...lblBoxCorners(c.yLabelAt, c.yLabel)]),
  ];
  const bnd = {
    left: Math.min(...diagramPts.map((p) => p.x)), right: Math.max(...diagramPts.map((p) => p.x)),
    top: Math.min(...diagramPts.map((p) => p.y)), bottom: Math.max(...diagramPts.map((p) => p.y)),
  };
  interface Mot { a: Pt; b: Pt; label: Lbl; labelAt: Pt }
  const motions: Mot[] = [];
  const motionWanted: [boolean, number, Lbl][] = [
    [boolVal(s.velocity, false), intField(s, d, "velocityAngle", 0, 359), asVectorLbl(topLbl(s, d, "velocityLabel"), notation)],
    [boolVal(s.acceleration, false), intField(s, d, "accelerationAngle", 0, 359), asVectorLbl(topLbl(s, d, "accelerationLabel"), notation)],
  ];
  const mCells = motionWanted.filter(([on]) => on).map(([, ang, label]) => {
    const dv = direction(drawnAngle(ang, mirror));
    const half = 32;
    const a = pt(-dv.x * half, -dv.y * half), b = pt(dv.x * half, dv.y * half);
    const gap = 12 + (lwOf(label) / 2) * Math.abs(dv.y) + 11 * Math.abs(dv.x);
    // label beside the middle, on the side away from the diagram
    const away = mirror ? -1 : 1;
    const cand1 = pt((a.x + b.x) / 2 + dv.y * gap, (a.y + b.y) / 2 - dv.x * gap);
    const cand2 = pt((a.x + b.x) / 2 - dv.y * gap, (a.y + b.y) / 2 + dv.x * gap);
    const labelAt = cand1.x * away - cand1.y >= cand2.x * away - cand2.y ? cand1 : cand2;
    const corners = [a, b, ...lblBoxCorners(labelAt, label)];
    return { a, b, label, labelAt, box: { left: Math.min(...corners.map((p) => p.x)), right: Math.max(...corners.map((p) => p.x)), top: Math.min(...corners.map((p) => p.y)), bottom: Math.max(...corners.map((p) => p.y)) } };
  });
  {
    const total = mCells.reduce((sum, c) => sum + (c.box.bottom - c.box.top), 0) + 16 * Math.max(0, mCells.length - 1);
    let topY = (bnd.top + bnd.bottom) / 2 - total / 2;
    for (const c of mCells) {
      const dx = mirror ? bnd.left - 40 - c.box.right : bnd.right + 40 - c.box.left;
      const dy = topY - c.box.top;
      motions.push({ a: pt(c.a.x + dx, c.a.y + dy), b: pt(c.b.x + dx, c.b.y + dy), label: c.label, labelAt: pt(c.labelAt.x + dx, c.labelAt.y + dy) });
      topY += c.box.bottom - c.box.top + 16;
    }
  }
  const extent = [...diagramPts, ...motions.flatMap((m) => [m.a, m.b, ...lblBoxCorners(m.labelAt, m.label)])];
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const fit = fitMapper(extent, box, 18, 160);
  const P = fit.P;
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 15;
  for (const c of comps) {
    for (const g of c.guides) ctx.line(P(pt(g.x1, g.y1)).x, P(pt(g.x1, g.y1)).y, P(pt(g.x2, g.y2)).x, P(pt(g.x2, g.y2)).y, ink, { width: 1.4, dash: "4 4" });
  }
  for (const c of comps) {
    const a = P(pt(c.x.x1, c.x.y1)), b = P(pt(c.x.x2, c.x.y2)), d2 = P(pt(c.y.x2, c.y.y2));
    ctx.line(a.x, a.y, b.x, b.y, ink, { width: 1.8, dash: "7 5" });
    ctx.line(a.x, a.y, d2.x, d2.y, ink, { width: 1.8, dash: "7 5" });
  }
  for (const m of marks) {
    const a = P(pt(m.ref.x1, m.ref.y1)), b = P(pt(m.ref.x2, m.ref.y2));
    ctx.line(a.x, a.y, b.x, b.y, ink, { width: 1.6, dash: "6 5" });
    ctx.polyline(m.pts.map(P), ink, { width: 1.8 });
  }
  forces.forEach((f, i) => {
    const paint = useColor ? seriesPaint(pal, i) : ink;
    const a0 = P(f.tail), b0 = P(f.tip);
    // Start the shaft at the body's edge (the body is drawn over the tail).
    let start = a0;
    if (kind !== "dot") {
      const dv = direction(f.angle);
      const e = pt(f.tail.x + dv.x * toEdge(dv), f.tail.y + dv.y * toEdge(dv));
      start = P(e);
    }
    ctx.arrow(start.x, start.y, b0.x, b0.y, paint, { width: 2.6 });
  });
  for (const m of motions) {
    const a = P(m.a), b = P(m.b);
    ctx.arrow(a.x, a.y, b.x, b.y, ink, { width: 2.4, dash: "8 5" });
  }
  const centre = P(pt(0, 0));
  const sc = fit.k;
  if (kind === "dot") {
    ctx.circle(centre.x, centre.y, dotR * sc, ink, ink, 2);
  } else {
    drawObject(ctx, kind, pt(centre.x, centre.y + (bh * sc) / 2), pt(1, 0), pt(0, -1), bodySize * sc, { fill: knockoutFill(pal) });
  }
  forces.forEach((f, i) => {
    const paint = useColor ? seriesPaint(pal, i) : ink;
    const q = P(f.labelAt);
    ctx.textLbl(f.label, q.x, q.y + font * 0.35, { size: font, paint });
  });
  for (const m of marks) { const q = P(m.labelAt); ctx.textLbl(m.label, q.x, q.y + font * 0.35, { size: font }); }
  for (const c of comps) {
    const q1 = P(c.xLabelAt), q2 = P(c.yLabelAt);
    ctx.textLbl(c.xLabel, q1.x, q1.y + font * 0.35, { size: font });
    ctx.textLbl(c.yLabel, q2.x, q2.y + font * 0.35, { size: font });
  }
  for (const m of motions) { const q = P(m.labelAt); ctx.textLbl(m.label, q.x, q.y + font * 0.35, { size: font }); }
  return ctx.str();
};

// ================= Vector Diagram =================
const vdDefaults: Record<string, unknown> = {
  vectors: [
    { magnitude: 4, angle: 0, label: { mode: "text", text: "A" }, style: "solid", arc: false, from: "h", arcLabel: { mode: "text", text: "theta" }, parts: false, xLabel: { mode: "text", text: "A_x" }, yLabel: { mode: "text", text: "A_y" } },
    { magnitude: 3, angle: 90, label: { mode: "text", text: "B" }, style: "solid", arc: false, from: "h", arcLabel: { mode: "text", text: "theta" }, parts: false, xLabel: { mode: "text", text: "A_x" }, yLabel: { mode: "text", text: "A_y" } },
  ],
  resultant: "dashed", resultantLabel: { mode: "text", text: "R" },
  resultantArc: false, resultantFrom: "h", resultantArcLabel: { mode: "text", text: "theta" },
  resultantParts: false, resultantXLabel: { mode: "text", text: "R_x" }, resultantYLabel: { mode: "text", text: "R_y" },
  grid: true, axes: false, mirror: false, color: false,
};
const VD_FB: Record<string, Lbl> = {
  label: { mode: "text", text: "A" }, arcLabel: { mode: "text", text: "theta" },
  xLabel: { mode: "text", text: "A_x" }, yLabel: { mode: "text", text: "A_y" },
};
const SQUARE = 30;
const vdRender: Render = (s, W, H, pal) => {
  const d = vdDefaults;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const gridOn = boolVal(s.grid, true);
  const axesOn = boolVal(s.axes, false);
  const rawRows: Record<string, unknown>[] = Array.isArray(s.vectors) ? listVal(s.vectors, 3) : ((d.vectors as Record<string, unknown>[]) ?? []);
  const names = ["A", "B", "C"];
  interface VRow { mag: number; angle: number; label: Lbl; style: string; arc: boolean; from: string; arcLabel: Lbl; parts: boolean; xLabel: Lbl; yLabel: Lbl }
  const rows: VRow[] = rawRows.map((r, i) => ({
    mag: num(r.magnitude, 4, 0.5, 12),
    angle: intField(r, {}, "angle", 0, 359),
    label: itemLbl(r, "label", { mode: "text", text: names[i] ?? "A" }),
    style: oneOf(r.style, ["solid", "dashed", "none"], "solid"),
    arc: boolVal(r.arc, false),
    from: oneOf(r.from, ["h", "v"], "h"),
    arcLabel: itemLbl(r, "arcLabel", VD_FB.arcLabel),
    parts: boolVal(r.parts, false),
    xLabel: itemLbl(r, "xLabel", VD_FB.xLabel),
    yLabel: itemLbl(r, "yLabel", VD_FB.yLabel),
  }));
  interface Spec { which: number | "R"; tail: Pt; tip: Pt; angle: number; style: string; label: Lbl; arc: boolean; from: string; arcLabel: Lbl; parts: boolean; xLabel: Lbl; yLabel: Lbl }
  const specs: Spec[] = [];
  let tail = pt(0, 0);
  rows.forEach((r, which) => {
    const ang = drawnAngle(r.angle, mirror);
    const dv = direction(ang);
    const tip = pt(tail.x + dv.x * r.mag * SQUARE, tail.y + dv.y * r.mag * SQUARE);
    specs.push({ which, tail, tip, angle: ang, style: r.style, label: r.label, arc: r.arc, from: r.from, arcLabel: r.arcLabel, parts: r.parts, xLabel: r.xLabel, yLabel: r.yLabel });
    tail = tip;
  });
  if (rows.length && Math.hypot(tail.x, tail.y) > 1e-6) {
    const ang = ((Math.atan2(-tail.y, tail.x) * 180) / Math.PI + 360) % 360;
    specs.push({
      which: "R", tail: pt(0, 0), tip: tail, angle: ang,
      style: oneOf(s.resultant, ["solid", "dashed", "none"], "dashed"),
      label: topLbl(s, d, "resultantLabel"), arc: boolVal(s.resultantArc, false),
      from: oneOf(s.resultantFrom, ["h", "v"], "h"),
      arcLabel: topLbl(s, d, "resultantArcLabel"), parts: boolVal(s.resultantParts, false),
      xLabel: topLbl(s, d, "resultantXLabel"), yLabel: topLbl(s, d, "resultantYLabel"),
    });
  }
  const ends = specs.flatMap((a) => [a.tail, a.tip]);
  const origin = pt(0, 0);
  const middle = ends.length ? pt(ends.reduce((t, p) => t + p.x, 0) / ends.length, ends.reduce((t, p) => t + p.y, 0) / ends.length) : origin;
  const lwOf = (l: Lbl) => lblWidth(l, 22);
  const labelPointMid = (a: Pt, b: Pt, side: number, gap: number): Pt => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    return pt((a.x + b.x) / 2 + uy * gap * side, (a.y + b.y) / 2 - ux * gap * side);
  };
  interface ArrowD { spec: Spec; labelAt: Pt }
  const arrows: ArrowD[] = [];
  const placings: { rank: number; at: Pt; out: Pt; label: Lbl; alt?: Pt; apply: (p: Pt) => void }[] = [];
  for (const a of specs) {
    if (a.style === "none") continue;
    const dv = direction(a.angle);
    const gap = 12 + (lwOf(a.label) / 2) * Math.abs(dv.y) + 11 * Math.abs(dv.x);
    const mid = pt((a.tail.x + a.tip.x) / 2 - middle.x, (a.tail.y + a.tip.y) / 2 - middle.y);
    const side = dv.y * mid.x - dv.x * mid.y < -1e-6 ? -1 : 1;
    const arrow: ArrowD = { spec: a, labelAt: labelPointMid(a.tail, a.tip, side, gap) };
    arrows.push(arrow);
    placings.push({ rank: 1, at: arrow.labelAt, out: pt(dv.y * side, -dv.x * side), label: a.label, alt: labelPointMid(a.tail, a.tip, side === 1 ? -1 : 1, gap), apply: (p) => { arrow.labelAt = p; } });
  }
  interface MarkD { ref: Seg; pts: Pt[]; label: Lbl; labelAt: Pt }
  interface CompD { x: Seg; y: Seg; xLabel: Lbl; xLabelAt: Pt; yLabel: Lbl; yLabelAt: Pt }
  const marks: MarkD[] = []; const comps: CompD[] = [];
  const arcsFrom = new Map<string, number>();
  const alongAxis = (a: Spec) => Math.abs(a.tip.x - a.tail.x) < 0.5 || Math.abs(a.tip.y - a.tail.y) < 0.5;
  for (const a of specs) {
    if (alongAxis(a)) continue;
    const dv = direction(a.angle);
    const length = Math.hypot(a.tip.x - a.tail.x, a.tip.y - a.tail.y);
    if (a.arc) {
      const refAngle = a.from === "h" ? (dv.x > 0 ? 0 : 180) : dv.y < 0 ? 90 : 270;
      const delta = ((a.angle - refAngle + 540) % 360) - 180;
      const key = `${a.tail.x},${a.tail.y},${refAngle}`;
      const n = arcsFrom.get(key) ?? 0; arcsFrom.set(key, n + 1);
      const rad = Math.min(34, Math.max(18, length * 0.45)) + n * 22;
      const rd = direction(refAngle);
      const along = Math.max(0, ...specs.filter((b) => b.parts && !alongAxis(b) && b.tail.x === a.tail.x && b.tail.y === a.tail.y && a.from === "h").map((b) => (b.tip.x - b.tail.x) * rd.x));
      const endD = Math.max(along, rad + 16);
      const ref = segOf(pt(a.tail.x + rd.x * along, a.tail.y + rd.y * along), pt(a.tail.x + rd.x * endD, a.tail.y + rd.y * endD));
      const midD = direction(refAngle + delta / 2);
      const lr = rad + 12 + (lwOf(a.arcLabel) / 2) * Math.abs(midD.x) + 9 * Math.abs(midD.y);
      const pts: Pt[] = [];
      for (let i = 0; i <= 16; i++) { const dd = direction(refAngle + (delta * i) / 16); pts.push(pt(a.tail.x + dd.x * rad, a.tail.y + dd.y * rad)); }
      const mark: MarkD = { ref, pts, label: a.arcLabel, labelAt: pt(a.tail.x + midD.x * lr, a.tail.y + midD.y * lr) };
      marks.push(mark);
      placings.push({ rank: 0, at: mark.labelAt, out: midD, label: a.arcLabel, apply: (p) => { mark.labelAt = p; } });
    }
    if (a.parts) {
      const corner = pt(a.tip.x, a.tail.y);
      const up = a.tip.y < a.tail.y ? 1 : -1;
      const right = a.tip.x > a.tail.x ? 1 : -1;
      const beside = 12 + lwOf(a.yLabel) / 2;
      const c: CompD = {
        x: segOf(a.tail, corner), y: segOf(corner, a.tip),
        xLabel: a.xLabel, xLabelAt: pt((a.tail.x + a.tip.x) / 2, a.tail.y - 20 * up),
        yLabel: a.yLabel, yLabelAt: pt(a.tip.x + beside * right, (a.tail.y + a.tip.y) / 2),
      };
      comps.push(c);
      placings.push({ rank: 2, at: c.xLabelAt, out: pt(0, up), label: c.xLabel, alt: pt(c.xLabelAt.x, a.tail.y + 20 * up), apply: (p) => { c.xLabelAt = p; } });
      placings.push({ rank: 2, at: c.yLabelAt, out: pt(right, 0), label: c.yLabel, alt: pt(a.tip.x - beside * right, c.yLabelAt.y), apply: (p) => { c.yLabelAt = p; } });
    }
  }
  let axesSegs: { x: Seg; y: Seg; xAt: Pt; yAt: Pt } | null = null;
  if (axesOn) {
    const all = [origin, ...ends, ...marks.map((m) => pt(m.ref.x2, m.ref.y2))];
    const L = Math.min(...all.map((p) => p.x)), Rr = Math.max(...all.map((p) => p.x));
    const T = Math.min(...all.map((p) => p.y)), B = Math.max(...all.map((p) => p.y));
    axesSegs = {
      x: segOf(pt(L - 24, origin.y), pt(Rr + 24, origin.y)),
      y: segOf(pt(origin.x, B + 24), pt(origin.x, T - 24)),
      xAt: pt(Rr + 36, origin.y), yAt: pt(origin.x, T - 40),
    };
  }
  placings.sort((a, b) => a.rank - b.rank);
  const linesForPlace: Seg[] = [
    ...arrows.map((a) => segOf(a.spec.tail, a.spec.tip)),
    ...comps.flatMap((c) => [c.x, c.y]),
    ...marks.flatMap((m) => [m.ref, ...m.pts.slice(0, -1).map((p, i) => segOf(p, m.pts[i + 1]))]),
    ...(axesSegs ? [axesSegs.x, axesSegs.y] : []),
  ];
  const placedPts = placeLabels(placings.map((p) => ({ at: p.at, out: p.out, label: p.label, alt: p.alt, size: 22 })), linesForPlace, null, 4000, 4000);
  placings.forEach((p, i) => p.apply(placedPts[i]));
  const extent: Pt[] = [
    origin, ...ends,
    ...arrows.flatMap((a) => lblBoxCorners(a.labelAt, a.spec.label)),
    ...marks.flatMap((m) => [pt(m.ref.x2, m.ref.y2), ...lblBoxCorners(m.labelAt, m.label)]),
    ...comps.flatMap((c) => [...lblBoxCorners(c.xLabelAt, c.xLabel), ...lblBoxCorners(c.yLabelAt, c.yLabel)]),
    ...(axesSegs ? [pt(axesSegs.x.x1, axesSegs.x.y1), pt(axesSegs.y.x1, axesSegs.y.y1)] : []),
  ];
  let gridRect: { left: number; right: number; top: number; bottom: number } | null = null;
  if (gridOn) {
    let left = Math.floor((Math.min(...extent.map((p) => p.x)) - 9) / SQUARE) * SQUARE;
    let right = Math.ceil((Math.max(...extent.map((p) => p.x)) + 9) / SQUARE) * SQUARE;
    let top = Math.floor((Math.min(...extent.map((p) => p.y)) - 9) / SQUARE) * SQUARE;
    let bottom = Math.ceil((Math.max(...extent.map((p) => p.y)) + 9) / SQUARE) * SQUARE;
    if (right - left < 1) right = left + SQUARE;
    if (bottom - top < 1) bottom = top + SQUARE;
    gridRect = { left, right, top, bottom };
  }
  const fitPts = gridRect ? [pt(gridRect.left, gridRect.top), pt(gridRect.right, gridRect.bottom), ...extent] : extent;
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const fit = fitMapper(fitPts, box, 16, gridOn ? 0 : 160);
  const P = fit.P;
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 15;
  if (gridRect) {
    for (let x = gridRect.left; x <= gridRect.right + 1e-9; x += SQUARE) {
      const a = P(pt(x, gridRect.top)), b = P(pt(x, gridRect.bottom));
      ctx.line(a.x, a.y, b.x, b.y, pal.muted, { width: 1, opacity: 0.45 });
    }
    for (let y = gridRect.top; y <= gridRect.bottom + 1e-9; y += SQUARE) {
      const a = P(pt(gridRect.left, y)), b = P(pt(gridRect.right, y));
      ctx.line(a.x, a.y, b.x, b.y, pal.muted, { width: 1, opacity: 0.45 });
    }
  }
  if (axesSegs) {
    const a1 = P(pt(axesSegs.x.x1, axesSegs.x.y1)), a2 = P(pt(axesSegs.x.x2, axesSegs.x.y2));
    const b1 = P(pt(axesSegs.y.x1, axesSegs.y.y1)), b2 = P(pt(axesSegs.y.x2, axesSegs.y.y2));
    ctx.line(a1.x, a1.y, a2.x, a2.y, ink, { width: 1.8 });
    ctx.line(b1.x, b1.y, b2.x, b2.y, ink, { width: 1.8 });
    const xa = P(axesSegs.xAt), ya = P(axesSegs.yAt);
    ctx.textStr("x", xa.x, xa.y + font * 0.35, { size: font });
    ctx.textStr("y", ya.x, ya.y + font * 0.35, { size: font });
  }
  for (const m of marks) {
    const a = P(pt(m.ref.x1, m.ref.y1)), b = P(pt(m.ref.x2, m.ref.y2));
    ctx.line(a.x, a.y, b.x, b.y, ink, { width: 1.6, dash: "6 5" });
    ctx.polyline(m.pts.map(P), ink, { width: 1.8 });
  }
  for (const c of comps) {
    const a = P(pt(c.x.x1, c.x.y1)), b = P(pt(c.x.x2, c.x.y2)), d2 = P(pt(c.y.x2, c.y.y2));
    ctx.line(a.x, a.y, b.x, b.y, ink, { width: 2 });
    ctx.line(b.x, b.y, d2.x, d2.y, ink, { width: 2 });
  }
  for (const ar of arrows) {
    const a = ar.spec;
    const paint = useColor ? seriesPaint(pal, a.which === "R" ? 3 : a.which) : ink;
    const p1 = P(a.tail), p2 = P(a.tip);
    ctx.arrow(p1.x, p1.y, p2.x, p2.y, paint, { width: 2.6, dash: a.style === "dashed" ? "9 6" : undefined });
  }
  for (const m of marks) { const q = P(m.labelAt); ctx.textLbl(m.label, q.x, q.y + font * 0.35, { size: font }); }
  for (const c of comps) {
    const q1 = P(c.xLabelAt), q2 = P(c.yLabelAt);
    ctx.textLbl(c.xLabel, q1.x, q1.y + font * 0.35, { size: font });
    ctx.textLbl(c.yLabel, q2.x, q2.y + font * 0.35, { size: font });
  }
  for (const ar of arrows) {
    const paint = useColor ? seriesPaint(pal, ar.spec.which === "R" ? 3 : ar.spec.which) : ink;
    const q = P(ar.labelAt);
    ctx.textLbl(ar.spec.label, q.x, q.y + font * 0.35, { size: font, paint });
  }
  return ctx.str();
};

// ================= Projectile Motion =================
const projDefaults: Record<string, unknown> = {
  object: "ball", objectSize: 0.6, start: "ground", cliffHeight: 0.6, angle: 45, angleMark: true,
  angleLabel: { mode: "text", text: "theta" }, path: true, positions: 0, letters: false,
  velocity: true, velocityLabel: { mode: "text", text: "v_0" }, components: false,
  xLabel: { mode: "text", text: "v_{0x}" }, yLabel: { mode: "text", text: "v_{0y}" },
  gravity: false, gravityLabel: { mode: "text", text: "g" },
  heightMark: false, heightLabel: { mode: "text", text: "H" },
  rangeMark: false, rangeLabel: { mode: "text", text: "R" },
  cliffMark: false, cliffLabel: { mode: "text", text: "h" },
  mirror: false, color: false,
};
const projRender: Render = (s, W, H, pal) => {
  const d = projDefaults;
  const cliff = oneOf(s.start, ["ground", "cliff"], "ground") === "cliff";
  const angleDeg = cliff ? intField(s, d, "angle", 0, 85) : Math.max(10, intField(s, d, "angle", 0, 85));
  const a = (angleDeg * Math.PI) / 180;
  const sin = Math.sin(a), cos = Math.cos(a);
  const hUnit = cliff ? num(s.cliffHeight, 0.6, 0.2, 1.5) : 0;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const objKind = oneOf(s.object, ["ball", "dot"], "ball");
  const objSize = num(s.objectSize, 0.6, 0.3, 1.2);
  const nPos = intField(s, d, "positions", 0, 8);
  const flight = sin + Math.sqrt(sin * sin + 2 * hUnit);
  const rangeU = cos * flight;
  const peakY = a > 0 ? hUnit + (sin * sin) / 2 : hUnit; // height above ground of peak (unit space, y up)
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const innerW = box.x1 - box.x0, innerH = box.y1 - box.y0;
  // Unit-space layout (x right, y up from ground), fit into the box.
  const xMinU = cliff ? -0.55 : -0.35, xMaxU = rangeU + 0.4;
  const yMinU = boolVal(s.rangeMark, false) ? -0.42 : -0.18;
  const yMaxU = peakY + 0.45;
  const k = Math.min(innerW / Math.max(xMaxU - xMinU, 0.5), innerH / Math.max(yMaxU - yMinU, 0.5));
  const sx = mirror ? -1 : 1;
  const originX = (box.x0 + box.x1) / 2 - sx * ((xMinU + xMaxU) / 2) * k;
  const groundY = box.y0 + ((yMaxU - 0) / (yMaxU - yMinU)) * innerH;
  const U = (ux: number, uy: number): Pt => pt(originX + sx * ux * k, groundY - uy * k);
  const rPx = objKind === "ball" ? clamp(objH("ball", objSize) / 2 * (k / 270), 4, 34) : clamp(6 * (k / 270), 3, 10);
  const vLen = clamp(k * 0.27, 34, 96);
  const launch = U(0, hUnit);
  const at = (t: number): Pt => U(cos * t, hUnit + sin * t - (t * t) / 2);
  const landing = at(flight);
  const peak = a > 1e-9 ? at(sin) : null;
  const positions = Array.from({ length: nPos }, (_, i) => at(((i + 1) * flight) / Math.max(nPos, 1)));
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 14;
  const cliffWPx = vLen * 1.25;
  const cliffLeftX = launch.x - sx * cliffWPx;
  const over = vLen * 0.42;
  const groundX1 = Math.min(cliffLeftX, launch.x) - over - (cliff && boolVal(s.cliffMark, false) ? vLen * 0.36 : 0);
  const groundX2 = landing.x + sx * (rPx + over);
  // Ground and cliff
  ctx.line(Math.min(groundX1, groundX2), groundY, Math.max(groundX1, groundX2), groundY, ink, { width: 2.2 });
  if (cliff) {
    const pts = [pt(sx > 0 ? launch.x - cliffWPx : launch.x, groundY), pt(sx > 0 ? launch.x - cliffWPx : launch.x, launch.y), pt(launch.x, launch.y), pt(launch.x, groundY)];
    ctx.polyline(pts, ink, { width: 2.2 });
  }
  const velOn = boolVal(s.velocity, true);
  const velDir: Pt = pt(sx * cos, -sin);
  const tip = pt(launch.x + velDir.x * (rPx + vLen), launch.y + velDir.y * (rPx + vLen));
  // Path (quadratic Bezier sampled), cut past the velocity head when shown.
  let pathFrom = launch;
  const pathTo = landing;
  const control: Pt = { x: (launch.x + landing.x) / 2, y: launch.y + velDir.y * ((landing.x - launch.x) * (sx > 0 ? 1 : -1) * Math.tan(a) * flight * k) / 2 };
  void control;
  const ctrlU = U((cos * flight) / 2, hUnit + (sin * flight) / 2);
  if (velOn) {
    const totalX = Math.abs(landing.x - launch.x) || 1;
    const cut = clamp((Math.abs(tip.x - launch.x) + 4) / totalX, 0, 0.9);
    if (cut > 0 && cut < 0.9) {
      pathFrom = pt(
        (1 - cut) ** 2 * launch.x + 2 * cut * (1 - cut) * ctrlU.x + cut ** 2 * landing.x,
        (1 - cut) ** 2 * launch.y + 2 * cut * (1 - cut) * ctrlU.y + cut ** 2 * landing.y);
    }
  }
  const drawPathFrom = pathFrom;
  const drawCtrl = velOn && drawPathFrom !== launch ? pt((1 - (Math.abs(tip.x - launch.x) + 4) / (Math.abs(landing.x - launch.x) || 1)) * ctrlU.x + ((Math.abs(tip.x - launch.x) + 4) / (Math.abs(landing.x - launch.x) || 1)) * landing.x, (1 - (Math.abs(tip.x - launch.x) + 4) / (Math.abs(landing.x - launch.x) || 1)) * ctrlU.y + ((Math.abs(tip.x - launch.x) + 4) / (Math.abs(landing.x - launch.x) || 1)) * landing.y) : ctrlU;
  if (boolVal(s.path, true) && flight > 0) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      pts.push(pt((1 - t) ** 2 * drawPathFrom.x + 2 * t * (1 - t) * drawCtrl.x + t * t * pathTo.x,
        (1 - t) ** 2 * drawPathFrom.y + 2 * t * (1 - t) * drawCtrl.y + t * t * pathTo.y));
    }
    ctx.polyline(pts, ink, { width: 2, dash: "7 5" });
  }
  const velPaint = useColor ? seriesPaint(pal, 0) : ink;
  const showParts = velOn && boolVal(s.components, false) && a > 0;
  if (showParts) {
    const xEnd = pt(tip.x, launch.y), yEnd = pt(launch.x, tip.y);
    ctx.line(tip.x, tip.y, xEnd.x, xEnd.y, ink, { width: 1.4, dash: "4 4" });
    ctx.line(tip.x, tip.y, yEnd.x, yEnd.y, ink, { width: 1.4, dash: "4 4" });
    ctx.line(launch.x, launch.y, xEnd.x, xEnd.y, ink, { width: 1.8, dash: "7 5" });
    ctx.line(launch.x, launch.y, yEnd.x, yEnd.y, ink, { width: 1.8, dash: "7 5" });
  }
  if (boolVal(s.angleMark, true) && velOn && a > 0) {
    const arcR = rPx + vLen * 0.36;
    const a1 = sx > 0 ? 0 : 180;
    const a2 = sx > 0 ? -angleDeg : 180 + angleDeg;
    ctx.arc(launch.x, launch.y, arcR, a1, a2, ink, { width: 1.8 });
    if (cliff) ctx.line(launch.x + sx * rPx, launch.y, launch.x + sx * (arcR + 12), launch.y, ink, { width: 1.6, dash: "6 5" });
    const midA = ((a1 + a2) / 2) * Math.PI / 180;
    const lr = arcR + 16;
    const lx = launch.x + Math.cos(midA) * lr, ly = launch.y + Math.sin(midA) * lr;
    const shallow = angleDeg < 14;
    ctx.textLbl(topLbl(s, d, "angleLabel"), shallow ? tip.x + sx * (vLen * 0.3) : lx, shallow ? launch.y - 6 : ly + font * 0.35, { size: font });
  }
  if (velOn) {
    ctx.arrow(launch.x, launch.y, tip.x, tip.y, velPaint, { width: 2.6, dash: "8 5" });
    const lx = tip.x - velDir.y * (rPx * 0.4 + 12) * 0 - (-velDir.y) * 14 + velDir.x * 8;
    const ly = tip.y + (-velDir.x) * 14 * -1;
    void lx; void ly;
    const labX = tip.x + (-velDir.y) * 16 + velDir.x * 6;
    const labY = tip.y + (velDir.x) * 16 * (sx > 0 ? 1 : 1) + velDir.y * 6;
    ctx.textLbl(topLbl(s, d, "velocityLabel"), labX, labY - 4, { size: font, paint: velPaint });
  }
  if (showParts) {
    const xEnd = pt(tip.x, launch.y);
    ctx.textLbl(topLbl(s, d, "xLabel"), xEnd.x + sx * 22, launch.y - 8, { size: font });
    ctx.textLbl(topLbl(s, d, "yLabel"), launch.x - sx * 24, (launch.y + tip.y) / 2 + font * 0.35, { size: font });
  }
  if (boolVal(s.gravity, false)) {
    const p75 = at(flight * 0.75);
    const room = groundY - p75.y - rPx - 16;
    const below = room >= vLen * 0.55;
    const glen = below ? Math.min(vLen * 0.78, Math.max(20, room)) : vLen * 0.78;
    const fromY = below ? p75.y + rPx + 8 : p75.y - rPx - 8 - glen;
    ctx.arrow(p75.x, fromY, p75.x, fromY + glen, ink, { width: 2.4, dash: "8 5" });
    ctx.textLbl(topLbl(s, d, "gravityLabel"), p75.x + sx * 20, fromY + glen / 2 + font * 0.35, { size: font });
  }
  void cliffLeftX;
  if (boolVal(s.heightMark, false) && peak && a > 0) {
    const ballAtPeak = positions.some((p) => Math.abs(p.x - peak.x) < k * 0.02);
    const topY = peak.y + (ballAtPeak ? rPx : 0);
    ctx.dim(peak.x, groundY, peak.x, topY, ink);
    ctx.textLbl(topLbl(s, d, "heightLabel"), peak.x + sx * 20, (groundY + topY) / 2 + font * 0.35, { size: font });
  }
  if (boolVal(s.rangeMark, false)) {
    const yR = groundY + rPx + vLen * 0.36;
    const fx = cliff ? launch.x : launch.x;
    ctx.line(fx, groundY + 4, fx, yR + 6, ink, { width: 1.4, dash: "5 4" });
    ctx.line(landing.x, groundY + 4, landing.x, yR + 6, ink, { width: 1.4, dash: "5 4" });
    ctx.dim(fx, yR, landing.x, yR, ink);
    ctx.textLbl(topLbl(s, d, "rangeLabel"), (fx + landing.x) / 2, yR + font + 8, { size: font });
  }
  if (cliff && boolVal(s.cliffMark, false)) {
    const xC = (sx > 0 ? launch.x - cliffWPx : launch.x + cliffWPx) - sx * vLen * 0.36;
    ctx.line(sx > 0 ? launch.x - cliffWPx - 4 : launch.x + cliffWPx + 4, launch.y, xC - sx * 6, launch.y, ink, { width: 1.4, dash: "5 4" });
    ctx.dim(xC, groundY, xC, launch.y, ink);
    ctx.textLbl(topLbl(s, d, "cliffLabel"), xC - sx * 20, (groundY + launch.y) / 2 + font * 0.35, { size: font });
  }
  const drawBall = (p: Pt) => {
    if (objKind === "dot") ctx.circle(p.x, p.y, rPx, ink, ink, 1.6);
    else ctx.circle(p.x, p.y, rPx, knockoutFill(pal), ink, 2);
  };
  for (const p of positions) drawBall(p);
  drawBall(launch);
  if (boolVal(s.letters, false) && nPos > 0) {
    const allCtx: Pt[] = [launch, ...positions];
    allCtx.forEach((p, i) => {
      const t = i === 0 ? 0 : (flight * i) / nPos;
      const vx = sx * cos, vy = -sin + t;
      const len = Math.hypot(vx, vy) || 1;
      const ox = vy / len, oy = -vx / len;
      const lbl: Lbl = { mode: "text", text: String.fromCharCode(65 + i) };
      ctx.textLbl(lbl, p.x + ox * (rPx + 13), p.y + oy * (rPx + 13) + font * 0.35, { size: font });
    });
  }
  return ctx.str();
};

// ================= Inclined Plane =================
const inclineDefaults: Record<string, unknown> = {
  objects: [{ label: { mode: "text", text: "m" }, kind: "block", size: 1 }],
  position: 0.55, joined: "string", spacing: 1, angle: 30,
  angleLabel: { mode: "text", text: "theta" }, lengthMark: false, lengthLabel: { mode: "text", text: "L" },
  heightMark: false, heightLabel: { mode: "text", text: "h" }, surface: "smooth",
  gravity: false, gravityLabel: { mode: "text", text: "F_g" },
  normal: false, normalLabel: { mode: "text", text: "F_N" },
  friction: "none", frictionLabel: { mode: "text", text: "F_f" },
  applied: "none", appliedLabel: { mode: "text", text: "F_A" },
  tension: false, tensionLabel: { mode: "text", text: "T" },
  contact: false, contactLabel: { mode: "text", text: "P" },
  velocity: "none", velocityLabel: { mode: "text", text: "v" },
  acceleration: "none", accelerationLabel: { mode: "text", text: "a" },
  mirror: false, color: false,
};
const inclineRender: Render = (s, W, H, pal) => {
  const d = inclineDefaults;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const angleDeg = intField(s, d, "angle", 5, 60);
  const a = (angleDeg * Math.PI) / 180;
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 400), 0.3, 1.4);
  // Unmirrored geometry; X() mirrors x about the box centre when asked.
  const CX2 = (box.x0 + box.x1) / 2;
  const X = (x: number) => (mirror ? 2 * CX2 - x : x);
  const XD = (v: number) => (mirror ? -v : v);
  const labelPoint = (from: Pt, tip: Pt, at: "tip" | "middle", gap: number, side = 1): Pt => {
    const len = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
    const ux = (tip.x - from.x) / len, uy = (tip.y - from.y) / len;
    if (at === "tip") return pt(tip.x + ux * gap, tip.y + uy * gap);
    return pt((from.x + tip.x) / 2 + uy * gap * side, (from.y + tip.y) / 2 - ux * gap * side);
  };
  let base = bw * 0.56;
  const tanA = Math.tan(a);
  base = Math.min(base, (bh * 0.58) / Math.max(tanA, 0.09));
  base = Math.max(base, bw * 0.3);
  const foot = pt(box.x0 + bw * 0.14, box.y1 - bh * 0.16);
  const corner = pt(foot.x + base, foot.y);
  const top = pt(corner.x, corner.y - base * tanA);
  const slopeLen = base / Math.cos(a);
  const u: Pt = { x: Math.cos(a), y: -Math.sin(a) };
  const nrm: Pt = { x: -Math.sin(a), y: -Math.cos(a) };
  const along = (p: Pt, dist: number, dir: Pt = u) => pt(p.x + dir.x * dist, p.y + dir.y * dist);
  const rawObjs: Record<string, unknown>[] = Array.isArray(s.objects) ? listVal(s.objects, 3) : ((d.objects as Record<string, unknown>[]) ?? []);
  const objRows = rawObjs.slice(0, 3).map((r) => ({
    label: itemLbl(r, "label", { mode: "text", text: "m" }),
    kind: oneOf(r.kind, ["block", "ball", "cart"], "block") as ObjKind,
    size: num(r.size, 1, 0.5, 2),
  }));
  const objs = (objRows.length ? objRows : [{ label: { mode: "text", text: "m" } as Lbl, kind: "block" as ObjKind, size: 1 }]);
  const touchingRow = objs.length > 1 && oneOf(s.joined, ["string", "touching"], "string") === "touching";
  const gapOf = touchingRow ? 0 : (130 + 110 * Math.sin(a)) * num(s.spacing, 1, 0.5, 2) * f;
  const dims = objs.map((o) => ({ w: objW(o.kind, o.size) * f, h: objH(o.kind, o.size) * f }));
  const rowLen = dims.reduce((sum, m) => sum + m.w, 0) + gapOf * (objs.length - 1);
  const posFrac = num(s.position, 0.55, 0.2, 0.85);
  const backRoom = objs.length > 1 ? 95 * f : 12 * f;
  let reaches: number[];
  if (objs.length === 1) {
    reaches = [clamp(posFrac * slopeLen, dims[0].w / 2 + 8 * f, Math.max(dims[0].w / 2 + 8 * f, slopeLen - dims[0].w / 2 - 16 * f))];
  } else {
    let startD = clamp(posFrac * slopeLen, rowLen / 2 + backRoom, Math.max(rowLen / 2 + backRoom, slopeLen - rowLen / 2 - 20 * f)) - rowLen / 2;
    reaches = dims.map(({ w }) => { const rch = startD + w / 2; startD += w + gapOf; return rch; });
  }
  interface Placed { row: (typeof objs)[number]; base: Pt; middle: Pt; w: number; h: number; kind: ObjKind }
  const placed: Placed[] = objs.map((o, i) => {
    const atBase = along(foot, reaches[i]);
    return { row: o, base: atBase, middle: along(atBase, dims[i].h / 2, nrm), w: dims[i].w, h: dims[i].h, kind: o.kind };
  });
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 14;
  const XL = (x1: number, y1: number, x2: number, y2: number, paint: string, o: { width?: number; dash?: string } = {}) =>
    ctx.line(X(x1), y1, X(x2), y2, paint, o);
  // Ramp triangle
  ctx.polygon([pt(X(foot.x), foot.y), pt(X(corner.x), corner.y), pt(X(top.x), top.y)], "none", ink, 2.2);
  if (oneOf(s.surface, ["smooth", "rough"], "smooth") === "rough") {
    for (let dist = 90 * f; dist < slopeLen - 6 * f; dist += 13 * f) {
      const p = along(foot, dist);
      const q = pt(p.x - nrm.x * 9 * f - u.x * 6 * f, p.y - nrm.y * 9 * f - u.y * 6 * f);
      XL(p.x, p.y, q.x, q.y, ink, { width: 1.4 });
    }
  }
  const groundY = foot.y;
  const gX1 = foot.x - 30 * f, gX2 = corner.x + 30 * f + (boolVal(s.heightMark, false) ? 28 * f : 0);
  XL(gX1, groundY, gX2, groundY, ink, {});
  for (let x = gX1 + 4; x < gX2; x += 13 * f) XL(x + 7 * f, groundY, x, groundY + 9 * f, ink, { width: 1.3 });
  // Angle arc at the foot
  const arcR = clamp(46 * f, 18, 80);
  ctx.arc(X(foot.x), foot.y, arcR, mirror ? 180 : 0, mirror ? 180 + angleDeg : -angleDeg, ink, { width: 1.8 });
  const midA = (angleDeg / 2) * Math.PI / 180;
  const labR = arcR + 20 * f;
  const aLabX = foot.x + XD(Math.cos(midA) * labR), aLabY = foot.y - Math.sin(midA) * labR;
  ctx.textLbl(topLbl(s, d, "angleLabel"), aLabX, aLabY + (angleDeg < 16 ? -8 : font * 0.35), { size: font });
  const tallest = Math.max(...dims.map((m) => m.h));
  if (boolVal(s.lengthMark, false)) {
    const off = tallest + 24 * f;
    const from = along(foot, off, nrm), to = along(top, off, nrm);
    XL(from.x, from.y, to.x, to.y, ink, { width: 1.6 });
    const e1a = along(foot, 6 * f, nrm), e1b = along(foot, off + 6 * f, nrm);
    const e2a = along(top, 6 * f, nrm), e2b = along(top, off + 6 * f, nrm);
    XL(e1a.x, e1a.y, e1b.x, e1b.y, ink, { width: 1.3 });
    XL(e2a.x, e2a.y, e2b.x, e2b.y, ink, { width: 1.3 });
    const mid = along(along(from, slopeLen / 2), 20 * f, nrm);
    ctx.textLbl(topLbl(s, d, "lengthLabel"), X(mid.x), mid.y + font * 0.35, { size: font });
  }
  if (boolVal(s.heightMark, false)) {
    const hx = corner.x + 28 * f;
    XL(hx, groundY, hx, top.y, ink, { width: 1.6 });
    ctx.dim(X(hx), groundY, X(hx), top.y, ink);
    XL(corner.x + 6 * f, top.y, hx + 6 * f, top.y, ink, { width: 1.3 });
    ctx.textLbl(topLbl(s, d, "heightLabel"), X(hx) + (mirror ? -24 : 24), (groundY + top.y) / 2 + font * 0.35, { size: font });
  }
  // Strings between tied objects
  interface StrSeg { a: Pt; b: Pt }
  const strings: StrSeg[] = [];
  if (!touchingRow) {
    for (let i = 1; i < placed.length; i++) {
      const prev = placed[i - 1], cur = placed[i];
      const lift = Math.min(prev.h, cur.h) / 2;
      const aP = along(along(prev.base, prev.w / 2), lift, nrm);
      const bP = along(along(cur.base, -cur.w / 2), lift, nrm);
      strings.push({ a: aP, b: bP });
      XL(aP.x, aP.y, bP.x, bP.y, ink, { width: 1.8 });
    }
  }
  const vecLen = 60 * f;
  const toEdge = (o: Placed, dv: Pt) => {
    if (o.kind === "ball") return o.h / 2;
    const du = Math.abs(dv.x * u.x + dv.y * u.y), dn = Math.abs(dv.x * nrm.x + dv.y * nrm.y);
    return Math.min(du > 1e-9 ? o.w / 2 / du : Infinity, dn > 1e-9 ? o.h / 2 / dn : Infinity);
  };
  let colorIdx = 0;
  const paintFor = () => (useColor ? seriesPaint(pal, colorIdx++) : ink);
  const drawVec = (from: Pt, dv: Pt, len: number, lbl: Lbl, dashed: boolean, atTip = true, side = 1) => {
    const tip = pt(from.x + dv.x * len, from.y + dv.y * len);
    const paint = paintFor();
    ctx.arrow(X(from.x), from.y, X(tip.x), tip.y, paint, { width: 2.4, dash: dashed ? "8 5" : undefined });
    const gap = 12 + (lblWidth(lbl, 22) / 2) * Math.abs(dv.x) + 11 * Math.abs(dv.y);
    const lp = atTip ? labelPoint(from, tip, "tip", gap * 0.55) : labelPoint(from, tip, "middle", 16, side);
    ctx.textLbl(lbl, X(lp.x), lp.y + font * 0.35, { size: font, paint });
  };
  const several = placed.length > 1;
  const nth = (lbl: Lbl, i: number) => (several ? numberedLbl(lbl, i + 1) : lbl);
  const outwardSide = (dv: Pt) => ((dv.x * u.x + dv.y * u.y > 0) ? 1 : -1);
  if (boolVal(s.gravity, false)) {
    const dv = pt(0, 1);
    placed.forEach((o, i) => drawVec(along(o.middle, toEdge(o, dv), dv), dv, vecLen, nth(topLbl(s, d, "gravityLabel"), i), false));
  }
  if (boolVal(s.normal, false)) {
    placed.forEach((o, i) => drawVec(along(o.middle, toEdge(o, nrm), nrm), nrm, vecLen, nth(topLbl(s, d, "normalLabel"), i), false));
  }
  const frictionKind = oneOf(s.friction, ["none", "up", "down"], "none");
  if (frictionKind !== "none") {
    const dv = frictionKind === "up" ? u : pt(-u.x, -u.y);
    placed.forEach((o, i) => {
      const from = pt(o.base.x + dv.x * (o.w / 2) + nrm.x * 5 * f, o.base.y + dv.y * (o.w / 2) + nrm.y * 5 * f);
      drawVec(from, dv, vecLen * 0.8, nth(topLbl(s, d, "frictionLabel"), i), false);
    });
  }
  if (boolVal(s.tension, false) && strings.length) {
    strings.forEach((st, i) => {
      const segLen = Math.hypot(st.b.x - st.a.x, st.b.y - st.a.y);
      const len = Math.min(50 * f, segLen * 0.42);
      const lbl = strings.length > 1 ? numberedLbl(topLbl(s, d, "tensionLabel"), i + 1) : topLbl(s, d, "tensionLabel");
      drawVec(st.a, u, len, lbl, false, false, outwardSide(u));
      drawVec(st.b, pt(-u.x, -u.y), len, lbl, false, false, outwardSide(pt(-u.x, -u.y)));
    });
  }
  if (boolVal(s.contact, false) && touchingRow) {
    for (let i = 1; i < placed.length; i++) {
      const prev = placed[i - 1], cur = placed[i];
      const midBase = pt((prev.base.x + cur.base.x) / 2, (prev.base.y + cur.base.y) / 2);
      const lift = Math.min(prev.h, cur.h) / 2;
      const atC = along(midBase, lift, nrm);
      drawVec(pt(atC.x, atC.y), pt(-u.x, -u.y), 32 * f, nth(topLbl(s, d, "contactLabel"), i - 1), false);
      drawVec(pt(atC.x, atC.y), u, 32 * f, nth(topLbl(s, d, "contactLabel"), i - 1), false);
    }
  }
  const appliedKind = oneOf(s.applied, ["none", "up", "down"], "none");
  if (appliedKind === "up") {
    const o = placed[placed.length - 1];
    const dv = u;
    drawVec(along(o.middle, toEdge(o, dv), dv), dv, vecLen, topLbl(s, d, "appliedLabel"), false);
  } else if (appliedKind === "down") {
    const o = placed[0];
    const dv = pt(-u.x, -u.y);
    const edgeP = along(o.middle, toEdge(o, dv), dv);
    const from = pt(edgeP.x + dv.x * vecLen, edgeP.y + dv.y * vecLen);
    drawVec(from, pt(u.x, u.y), vecLen, topLbl(s, d, "appliedLabel"), false);
    void dv;
  }
  const motionDraw = (kind: string, lbl: Lbl) => {
    const lead = kind === "up" ? placed[placed.length - 1] : placed[0];
    const dv = kind === "up" ? u : pt(-u.x, -u.y);
    const from = pt(lead.middle.x + nrm.x * (lead.h / 2 + 16 * f) + dv.x * 14 * f, lead.middle.y + nrm.y * (lead.h / 2 + 16 * f) + dv.y * 14 * f);
    drawVec(from, dv, vecLen * 0.78, lbl, true, false, outwardSide(dv));
  };
  const velKind = oneOf(s.velocity, ["none", "up", "down"], "none");
  if (velKind !== "none") motionDraw(velKind, topLbl(s, d, "velocityLabel"));
  const accKind = oneOf(s.acceleration, ["none", "up", "down"], "none");
  if (accKind !== "none") motionDraw(accKind, topLbl(s, d, "accelerationLabel"));
  for (const o of placed) {
    drawObject(ctx, o.kind, pt(X(o.base.x), o.base.y), pt(XD(u.x), u.y), pt(XD(nrm.x), nrm.y), o.row.size * f, { fill: knockoutFill(pal), label: o.row.label, labelSize: 13 });
  }
  return ctx.str();
};

// ================= Pulley =================
const pulleyDefaults: Record<string, unknown> = {
  setup: "atwood",
  objects: [
    { label: { mode: "text", text: "m_1" }, gravityLabel: { mode: "text", text: "m_1 g" }, kind: "block", size: 1 },
    { label: { mode: "text", text: "m_2" }, gravityLabel: { mode: "text", text: "m_2 g" }, kind: "block", size: 1 },
  ],
  lower: "neither", below: "b", joined: "string", spacing: 1, angle: 30,
  angleLabel: { mode: "text", text: "theta" }, surface: "smooth", strands: 2,
  loadLabel: { mode: "text", text: "m" }, loadSize: 1,
  tension: false, tensionLabel: { mode: "text", text: "T" },
  gravity: false, loadGravityLabel: { mode: "text", text: "mg" },
  normal: false, normalLabel: { mode: "text", text: "F_N" },
  friction: "none", frictionLabel: { mode: "text", text: "F_f" },
  contact: false, contactLabel: { mode: "text", text: "P" },
  acceleration: "none", accelerationLabel: { mode: "text", text: "a" },
  mirror: false, color: false,
};
interface PulleyObjRow { label: Lbl; gravityLabel: Lbl; kind: ObjKind; size: number }
function pulleyObjRows(s: S, d: Record<string, unknown>): PulleyObjRow[] {
  let raw: Record<string, unknown>[];
  if (Array.isArray(s.objects)) raw = listVal(s.objects, 3);
  else if (typeof s.aLabel === "string" || typeof s.bLabel === "string" || isObj(s.aLabel)) {
    // Legacy a/b fields upgrade.
    const mk = (lp: unknown, gp: unknown, kk: unknown, sz: unknown, fbL: Lbl, fbG: Lbl): Record<string, unknown> => ({
      label: isObj(lp) || typeof lp === "string" ? lp : fbL, gravityLabel: isObj(gp) || typeof gp === "string" ? gp : fbG,
      kind: kk, size: sz,
    });
    raw = [
      mk(s.aLabel, s.aGravityLabel, s.aKind, s.aSize, { mode: "text", text: "m_1" }, { mode: "text", text: "m_1 g" }),
      mk(s.bLabel, s.bGravityLabel, "block", s.bSize, { mode: "text", text: "m_2" }, { mode: "text", text: "m_2 g" }),
    ];
  } else raw = ((d.objects as Record<string, unknown>[]) ?? []);
  const rows = raw.map((r, i) => ({
    label: itemLbl(r, "label", { mode: "text", text: `m_${i + 1}` }),
    gravityLabel: itemLbl(r, "gravityLabel", { mode: "text", text: `m_${i + 1} g` }),
    kind: oneOf(r.kind, ["block", "cart"], "block") as ObjKind,
    size: num(r.size, 1, 0.5, 2),
  }));
  while (rows.length < 2) rows.push({ label: { mode: "text", text: `m_${rows.length + 1}` }, gravityLabel: { mode: "text", text: `m_${rows.length + 1} g` }, kind: "block" as ObjKind, size: 1 });
  return rows.slice(0, 3);
}
function drawWheel(ctx: Ctx, cx: number, cy: number, r: number, paint: string) {
  ctx.circle(cx, cy, r, knockoutFill(ctx.pal), paint, 2.2);
  ctx.circle(cx, cy, r * 0.68, "none", paint, 1.6);
  ctx.circle(cx, cy, Math.max(3, r * 0.18), paint, paint, 1.6);
  for (const ang of [25, 115, 205, 295]) {
    const rad = (ang * Math.PI) / 180;
    ctx.line(cx + Math.cos(rad) * r * 0.2, cy + Math.sin(rad) * r * 0.2, cx + Math.cos(rad) * r * 0.66, cy + Math.sin(rad) * r * 0.66, paint, { width: 1.5 });
  }
}
const pulleyRender: Render = (s, W, H, pal) => {
  const d = pulleyDefaults;
  const setup = oneOf(s.setup, ["atwood", "table", "ramp", "tackle"], "atwood");
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const objs = pulleyObjRows(s, d);
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 420), 0.3, 1.4);
  const CX2 = (box.x0 + box.x1) / 2;
  const X = (x: number) => (mirror ? 2 * CX2 - x : x);
  const XD = (v: number) => (mirror ? -v : v);
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 13.5;
  const vecLen = 52 * f;
  const blockDims = (size: number) => ({ w: objW("block", size) * f, h: objH("block", size) * f });
  const surfDims = (o: PulleyObjRow) => ({ w: objW(o.kind, o.size) * f, h: objH(o.kind, o.size) * f });
  const labelPoint = (from: Pt, tip: Pt, gap: number) => {
    const len = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
    return pt(tip.x + ((tip.x - from.x) / len) * gap, tip.y + ((tip.y - from.y) / len) * gap);
  };
  let colorIdx = 0;
  const drawVec = (from: Pt, dv: Pt, len: number, lbl: Lbl | null, dashed: boolean) => {
    const tip = pt(from.x + dv.x * len, from.y + dv.y * len);
    const paint = useColor ? seriesPaint(pal, colorIdx++) : ink;
    ctx.arrow(X(from.x), from.y, X(tip.x), tip.y, paint, { width: 2.4, dash: dashed ? "8 5" : undefined });
    if (lbl) {
      const lp = labelPoint(from, tip, 13);
      ctx.textLbl(lbl, X(lp.x), lp.y + font * 0.35, { size: font, paint });
    }
  };
  const drawHangBlock = (o: PulleyObjRow, cx: number, topY: number, withLabel = true) => {
    const { w, h } = blockDims(o.size);
    const base = pt(cx, topY + h);
    ctx.polygon([pt(X(cx - w / 2), topY), pt(X(cx + w / 2), topY), pt(X(cx + w / 2), topY + h), pt(X(cx - w / 2), topY + h)], pal.shaded ? "white" : knockoutFill(pal), ink, 2.2);
    if (withLabel && shows(o.label)) ctx.textLbl(o.label, X(cx), topY + h / 2 + font * 0.35, { size: font - 1 });
    return { base, w, h, cx, topY };
  };
  const tensionOn = boolVal(s.tension, false);
  const gravityOn = boolVal(s.gravity, false);
  const accKind = oneOf(s.acceleration, ["none", "forward", "backward"], "none");
  const ceilingY = box.y0 + 26 * f;
  interface HangInfo { row: PulleyObjRow; cx: number; topY: number; h: number; w: number; dir: number }
  const hangInfos: HangInfo[] = [];

  if (setup === "atwood") {
    const [oa, ob, oc] = objs;
    const underIdx = oneOf(s.below, ["a", "b"], "b") === "a" ? 0 : 1;
    const wc = oc && objs.length > 2 ? objW("block", oc.size) * f : 0;
    const wa = Math.max(objW("block", oa.size) * f, underIdx === 0 ? wc : 0);
    const wb = Math.max(objW("block", ob.size) * f, underIdx === 1 ? wc : 0);
    const r = Math.max(34 * f, (wa / 2 + wb / 2 + 18 * f) / 2);
    const wheelCX = CX2, wheelCY = ceilingY + 52 * f;
    const lower = oneOf(s.lower, ["neither", "a", "b"], "neither");
    const baseTop = wheelCY + Math.max(58 * f, r + 24 * f);
    const maxTop = box.y1 - bh * 0.3;
    const topY = Math.min(baseTop, Math.max(baseTop, maxTop - (objs.length > 2 ? 120 * f : 0)));
    const aTop = topY + (lower === "a" ? 60 * f : 0);
    const bTop = topY + (lower === "b" ? 60 * f : 0);
    ceilingLine(ctx, X(wheelCX - 110 * f), X(wheelCX + 110 * f), ceilingY, ink);
    // NOTE ceilingLine args already mirrored via X on both ends (order flips fine for a line).
    ctx.line(X(wheelCX), ceilingY, X(wheelCX), wheelCY - r + 4, ink, { width: 2.4 });
    const aInfo = drawHangBlock(oa, wheelCX - r, aTop);
    const bInfo = drawHangBlock(ob, wheelCX + r, bTop);
    let cInfo: ReturnType<typeof drawHangBlock> | null = null;
    const holder = underIdx === 0 ? aInfo : bInfo;
    if (objs.length > 2 && oc) {
      const link = gravityOn ? vecLen + 42 * f : 70 * f;
      cInfo = drawHangBlock(oc, holder.base.x, holder.base.y + link);
      ctx.line(X(holder.base.x), holder.base.y, X(cInfo.cx), cInfo.topY, ink, { width: 1.8 });
    }
    ctx.line(X(wheelCX - r), wheelCY, X(wheelCX - r), aTop, ink, { width: 1.8 });
    ctx.line(X(wheelCX + r), wheelCY, X(wheelCX + r), bTop, ink, { width: 1.8 });
    ctx.arc(X(wheelCX), wheelCY, r, mirror ? 180 : 180, mirror ? 360 : 360, ink, { width: 1.8 });
    drawWheel(ctx, X(wheelCX), wheelCY, r, ink);
    hangInfos.push({ row: oa, cx: wheelCX - r, topY: aTop, h: aInfo.h, w: aInfo.w, dir: -1 });
    hangInfos.push({ row: ob, cx: wheelCX + r, topY: bTop, h: bInfo.h, w: bInfo.w, dir: 1 });
    if (cInfo && oc) hangInfos.push({ row: oc, cx: cInfo.cx, topY: cInfo.topY, h: cInfo.h, w: cInfo.w, dir: underIdx === 0 ? -1 : 1 });
  } else if (setup === "tackle") {
    const strands = intField(s, d, "strands", 1, 4);
    const nFixed = Math.ceil(strands / 2), nMov = Math.floor(strands / 2);
    const r = 24 * f;
    const fixedY = ceilingY + 36 * f;
    const movY = Math.min(box.y1 - bh * 0.34, fixedY + 150 * f);
    const spanW = Math.max(nFixed, nMov, 1) * 110 * f;
    const leftX = CX2 - spanW / 2;
    const fixedXs = Array.from({ length: nFixed }, (_, i) => nFixed === 1 ? CX2 : leftX + (i * spanW) / Math.max(nFixed - 1, 1));
    const movXs = Array.from({ length: nMov }, (_, i) => nMov === 1 ? CX2 : leftX + (i * spanW) / Math.max(nMov - 1, 1));
    ceilingLine(ctx, X(CX2 - spanW / 2 - 40 * f), X(CX2 + spanW / 2 + 40 * f), ceilingY, ink);
    for (const fx of fixedXs) ctx.line(X(fx), ceilingY, X(fx), fixedY - r + 3, ink, { width: 2.2 });
    // Rope: anchor -> movable1 -> fixed1 -> movable2 -> fixed2 ... -> free end
    const ropePts: Pt[] = [];
    const anchorX = (fixedXs[0] ?? CX2) - r - 14 * f;
    ropePts.push(pt(anchorX, ceilingY), pt(anchorX, movY));
    let seq: Pt[] = [];
    const nPairs = Math.max(nFixed, nMov);
    for (let i = 0; i < nPairs; i++) {
      if (movXs[i] !== undefined) seq.push(pt(movXs[i], movY));
      if (fixedXs[i] !== undefined) seq.push(pt(fixedXs[i], fixedY));
    }
    // Untangle into tangent verticals:
    const path: Pt[] = [pt(anchorX, ceilingY), pt(anchorX, movY + r)];
    for (let i = 0; i < movXs.length; i++) {
      path.push(pt(movXs[i] - r, movY), pt(movXs[i] + r, movY));
      if (fixedXs[i] !== undefined) {
        path.push(pt(fixedXs[i] + r, fixedY), pt(fixedXs[i] - r, fixedY));
      }
      if (movXs[i + 1] !== undefined) path.push(pt(movXs[i + 1] - r, movY));
      else if (fixedXs[i] !== undefined) path.push(pt(fixedXs[i] - r, fixedY));
    }
    if (!movXs.length && fixedXs.length) path.push(pt(fixedXs[0] - r, fixedY));
    ctx.polyline(path.map((p) => pt(X(p.x), p.y)), ink, { width: 1.8 });
    for (const fx of fixedXs) drawWheel(ctx, X(fx), fixedY, r, ink);
    for (const mx2 of movXs) drawWheel(ctx, X(mx2), movY, r, ink);
    // Load bar + hook + load
    const loadRow: PulleyObjRow = { label: topLbl(s, d, "loadLabel"), gravityLabel: topLbl(s, d, "loadGravityLabel"), kind: "block", size: num(s.loadSize, 1, 0.5, 2) };
    const barY = movXs.length ? movY + r + 14 * f : fixedY + r + 30 * f;
    const barXs = movXs.length ? movXs : [CX2];
    const barL = Math.min(...barXs) - r - 8 * f, barR = Math.max(...barXs) + r + 8 * f;
    ctx.line(X(barL), barY, X(barR), barY, ink, { width: 2.4 });
    for (const mx2 of barXs) ctx.line(X(mx2), movXs.length ? movY + r : fixedY + r, X(mx2), barY, ink, { width: 2 });
    const loadCx = (barL + barR) / 2;
    const loadTop = barY + 26 * f;
    ctx.line(X(loadCx), barY, X(loadCx), loadTop - 8 * f, ink, { width: 2 });
    ctx.circle(X(loadCx), loadTop - 6 * f, 7 * f, "none", ink, 2);
    const li = drawHangBlock(loadRow, loadCx, loadTop);
    // Free end effort line from last fixed pulley up-right
    const lastFx = fixedXs[fixedXs.length - 1] ?? CX2;
    const freeEnd = pt(lastFx + r + 52 * f, fixedY - 52 * f);
    ctx.arrow(X(lastFx + r), fixedY, X(freeEnd.x), freeEnd.y, ink, { width: 1.8 });
    if (gravityOn) drawVec(pt(loadCx, li.base.y), pt(0, 1), vecLen * 0.7, loadRow.gravityLabel, false);
    if (tensionOn) {
      const lbl = strands > 1 ? numberedLbl(topLbl(s, d, "tensionLabel"), 1) : topLbl(s, d, "tensionLabel");
      drawVec(pt(loadCx, li.topY), pt(0, -1), vecLen * 0.6, lbl, false);
    }
    if (accKind !== "none") {
      const dv = accKind === "forward" ? pt(0, -1) : pt(0, 1);
      const from = pt(loadCx + li.w / 2 + 14 * f, (li.topY + li.base.y) / 2);
      drawVec(from, dv, vecLen * 0.8, topLbl(s, d, "accelerationLabel"), true);
    }
    return ctx.str();
  } else {
    // table / ramp: row of surfacing objects + one hanging
    const isRamp = setup === "ramp";
    const angleDeg = intField(s, d, "angle", 10, 60);
    const a = (angleDeg * Math.PI) / 180;
    const row = objs.slice(0, -1);
    const hangRow = objs[objs.length - 1];
    const touchingSurf = row.length > 1 && oneOf(s.joined, ["string", "touching"], "string") === "touching";
    const gapSurf = touchingSurf ? 0 : (isRamp ? (120 + 110 * Math.sin(a)) : 120) * num(s.spacing, 1, 0.5, 2) * f;
    const groundY = box.y1 - bh * 0.12;
    const tableTopY = box.y0 + bh * 0.4;
    const edgeX = box.x0 + bw * 0.6;
    const r = 34 * f;
    let surfU: Pt = pt(1, 0), surfN: Pt = pt(0, -1);
    let frontBase: Pt = pt(0, 0); let wheelCX: number; let wheelCY: number; let stringStart: Pt;
    let placedSurf: { row: PulleyObjRow; base: Pt; w: number; h: number; kind: ObjKind }[] = [];
    if (!isRamp) {
      const front = row[row.length - 1];
      const fd = surfDims(front);
      frontBase = pt(edgeX - 90 * f - fd.w / 2, tableTopY);
      placedSurf = [{ row: front, base: frontBase, w: fd.w, h: fd.h, kind: front.kind }];
      for (let i = row.length - 2; i >= 0; i--) {
        const oRow = row[i];
        const dd2 = surfDims(oRow);
        const nxt = placedSurf[0];
        placedSurf.unshift({ row: oRow, base: pt(nxt.base.x - nxt.w / 2 - gapSurf - dd2.w / 2, tableTopY), w: dd2.w, h: dd2.h, kind: oRow.kind });
      }
      // Table slab + legs + ground
      const tableL = box.x0 + bw * 0.06;
      ctx.rect(Math.min(X(tableL), X(edgeX)), tableTopY, Math.abs(edgeX - tableL), 16 * f, knockoutFill(pal), ink, 2.2);
      ctx.line(X(tableL + 22 * f), tableTopY + 16 * f, X(tableL + 22 * f), groundY, ink, { width: 2.2 });
      ctx.line(X(edgeX - 22 * f), tableTopY + 16 * f, X(edgeX - 22 * f), groundY, ink, { width: 2.2 });
      ctx.line(X(box.x0 + bw * 0.04), groundY, X(edgeX + 40 * f), groundY, ink, { width: 2 });
      for (let x = box.x0 + bw * 0.04 + 4; x < edgeX + 40 * f - 4; x += 13 * f) ctx.line(X(x + 7 * f), groundY, X(x + 2), groundY + 9 * f, ink, { width: 1.3 });
      const stringY = tableTopY - placedSurf[placedSurf.length - 1].h / 2;
      wheelCX = edgeX + 14 * f + r; wheelCY = stringY + r;
      stringStart = pt(placedSurf[placedSurf.length - 1].base.x + placedSurf[placedSurf.length - 1].w / 2, stringY);
      ctx.line(X(edgeX), tableTopY, X(wheelCX), wheelCY, ink, { width: 2.2 });
      ctx.line(X(edgeX), tableTopY, X(edgeX), tableTopY + 16 * f, ink, { width: 2.2 });
      ctx.line(X(wheelCX), stringY, X(wheelCX + r), stringY + r, ink, { width: 1.8 });
      // horizontal string to wheel top, then arc (top->right) drawn as polyline in drawWheel phase below
      ctx.line(X(stringStart.x), stringY, X(wheelCX), stringY, ink, { width: 1.8 });
      ctx.arc(X(wheelCX), wheelCY, r, mirror ? 180 : 270, mirror ? 270 : 360, ink, { width: 1.8 });
      drawWheel(ctx, X(wheelCX), wheelCY, r, ink);
    } else {
      surfU = pt(Math.cos(a), -Math.sin(a));
      surfN = pt(-Math.sin(a), -Math.cos(a));
      const foot = pt(box.x0 + bw * 0.1, box.y1 - bh * 0.34);
      let rbase = bw * 0.5;
      rbase = Math.min(rbase, (bh * 0.42) / Math.max(Math.tan(a), 0.18));
      const corner = pt(foot.x + rbase, foot.y);
      const topP = pt(corner.x, corner.y - rbase * Math.tan(a));
      ctx.polygon([pt(X(foot.x), foot.y), pt(X(corner.x), corner.y), pt(X(topP.x), topP.y)], knockoutFill(pal), ink, 2.2);
      // platform under corner
      ctx.rect(X(corner.x - 34 * f), foot.y, 44 * f, groundY - foot.y, knockoutFill(pal), ink, 2.2);
      ctx.line(X(box.x0 + bw * 0.04), groundY, X(box.x1 - bw * 0.04), groundY, ink, { width: 2 });
      for (let x = box.x0 + bw * 0.04 + 4; x < box.x1 - bw * 0.04 - 4; x += 13 * f) ctx.line(X(x + 7 * f), groundY, X(x + 2), groundY + 9 * f, ink, { width: 1.3 });
      if (oneOf(s.surface, ["smooth", "rough"], "smooth") === "rough") {
        const slopeLen2 = rbase / Math.cos(a);
        for (let dist = 60 * f; dist < slopeLen2 - 6 * f; dist += 13 * f) {
          const p = pt(foot.x + surfU.x * dist, foot.y + surfU.y * dist);
          ctx.line(X(p.x), p.y, X(p.x - surfN.x * 9 * f - surfU.x * 6 * f), p.y - surfN.y * 9 * f - surfU.y * 6 * f, ink, { width: 1.3 });
        }
      }
      ctx.arc(X(foot.x), foot.y, 44 * f, mirror ? 180 : 0, mirror ? 180 + angleDeg : -angleDeg, ink, { width: 1.8 });
      ctx.textLbl(topLbl(s, d, "angleLabel"), X(foot.x + 62 * f), foot.y - 14 * f, { size: font });
      // Row along slope, front (last of row) nearest the top.
      const rowDims = row.map(surfDims);
      const rowTotal = rowDims.reduce((sm, m) => sm + m.w, 0) + gapSurf * Math.max(0, row.length - 1);
      const slopeLen2 = rbase / Math.cos(a);
      let startD = clamp(slopeLen2 * 0.5, rowTotal / 2 + 30 * f, Math.max(rowTotal / 2 + 30 * f, slopeLen2 - rowTotal / 2 - 24 * f)) - rowTotal / 2;
      const centers = rowDims.map(({ w }) => { const c0 = startD + w / 2; startD += w + gapSurf; return c0; });
      placedSurf = row.map((oRow, i) => ({
        row: oRow, kind: oRow.kind, w: rowDims[i].w, h: rowDims[i].h,
        base: pt(foot.x + surfU.x * centers[i], foot.y + surfU.y * centers[i]),
      }));
      const frontObj = placedSurf[placedSurf.length - 1];
      const frontMid = pt(frontObj.base.x + surfN.x * frontObj.h / 2, frontObj.base.y + surfN.y * frontObj.h / 2);
      stringStart = pt(frontMid.x + surfU.x * frontObj.w / 2, frontMid.y + surfU.y * frontObj.w / 2);
      wheelCX = topP.x + 54 * f + r;
      wheelCY = stringStart.y + r;
      // string along slope to top, then horizontal to wheel top
      ctx.line(X(stringStart.x), stringStart.y, X(topP.x), topP.y - (frontObj.h / 2) * Math.cos(a), ink, { width: 1.8 });
      ctx.line(X(topP.x), stringStart.y, X(wheelCX), stringStart.y, ink, { width: 1.8 });
      ctx.arc(X(wheelCX), wheelCY, r, mirror ? 180 : 270, mirror ? 270 : 360, ink, { width: 1.8 });
      ctx.line(X(corner.x), corner.y, X(wheelCX), wheelCY, ink, { width: 2.2 });
      ctx.line(X(topP.x), topP.y, X(wheelCX), wheelCY, ink, { width: 0 });
      drawWheel(ctx, X(wheelCX), wheelCY, r, ink);
    }
    void frontBase; void surfU; void surfN;
    // Hanging object below wheel
    const hangTop = wheelCY + Math.max(58 * f, r + 24 * f);
    const hangInfo = drawHangBlock(hangRow, wheelCX + r, Math.min(hangTop, groundY - blockDims(hangRow.size).h - vecLen - 20 * f));
    ctx.line(X(wheelCX + r), wheelCY, X(wheelCX + r), hangInfo.topY, ink, { width: 1.8 });
    hangInfos.push({ row: hangRow, cx: wheelCX + r, topY: hangInfo.topY, h: hangInfo.h, w: hangInfo.w, dir: 1 });
    // Strings between surfacing objects
    const surfStrings: { a: Pt; b: Pt }[] = [];
    if (!touchingSurf) {
      for (let i = 1; i < placedSurf.length; i++) {
        const prev = placedSurf[i - 1], cur = placedSurf[i];
        const lift = Math.min(prev.h, cur.h) / 2;
        const aP = pt(prev.base.x + surfU.x * prev.w / 2 + surfN.x * lift, prev.base.y + surfU.y * prev.w / 2 + surfN.y * lift);
        const bP = pt(cur.base.x - surfU.x * cur.w / 2 + surfN.x * lift, cur.base.y - surfU.y * cur.w / 2 + surfN.y * lift);
        surfStrings.push({ a: aP, b: bP });
        ctx.line(X(aP.x), aP.y, X(bP.x), bP.y, ink, { width: 1.8 });
      }
    }
    // Vectors on surfacing objects
    const toEdgeS = (o: (typeof placedSurf)[number], dv: Pt) => {
      if (o.kind === "ball") return o.h / 2;
      const du = Math.abs(dv.x * surfU.x + dv.y * surfU.y), dn = Math.abs(dv.x * surfN.x + dv.y * surfN.y);
      return Math.min(du > 1e-9 ? o.w / 2 / du : Infinity, dn > 1e-9 ? o.h / 2 / dn : Infinity);
    };
    const midOf = (o: (typeof placedSurf)[number]) => pt(o.base.x + surfN.x * o.h / 2, o.base.y + surfN.y * o.h / 2);
    if (gravityOn) placedSurf.forEach((o) => drawVec(pt(midOf(o).x, midOf(o).y + toEdgeS(o, pt(0, 1)) * 0 + toEdgeS(o, pt(0, 1))), pt(0, 1), vecLen, o.row.gravityLabel, false));
    if (boolVal(s.normal, false)) {
      const lbl = topLbl(s, d, "normalLabel");
      placedSurf.forEach((o, i) => drawVec(pt(midOf(o).x + surfN.x * toEdgeS(o, surfN), midOf(o).y + surfN.y * toEdgeS(o, surfN)), surfN, vecLen, placedSurf.length > 1 ? numberedLbl(lbl, i + 1) : lbl, false));
    }
    const fricKind = oneOf(s.friction, ["none", "toward", "away"], "none");
    if (fricKind !== "none") {
      const dv = fricKind === "toward" ? surfU : pt(-surfU.x, -surfU.y);
      const lbl = topLbl(s, d, "frictionLabel");
      placedSurf.forEach((o, i) => {
        const from = pt(o.base.x + dv.x * o.w / 2 + surfN.x * 5 * f, o.base.y + dv.y * o.w / 2 + surfN.y * 5 * f);
        drawVec(from, dv, vecLen * 0.8, placedSurf.length > 1 ? numberedLbl(lbl, i + 1) : lbl, false);
      });
    }
    if (boolVal(s.contact, false) && touchingSurf) {
      for (let i = 1; i < placedSurf.length; i++) {
        const prev = placedSurf[i - 1], cur = placedSurf[i];
        const lift = Math.min(prev.h, cur.h) / 2;
        const atC = pt((prev.base.x + cur.base.x) / 2 + surfN.x * lift, (prev.base.y + cur.base.y) / 2 + surfN.y * lift);
        drawVec(atC, pt(-surfU.x, -surfU.y), vecLen * 0.6, topLbl(s, d, "contactLabel"), false);
        drawVec(atC, surfU, vecLen * 0.6, topLbl(s, d, "contactLabel"), false);
      }
    }
    if (tensionOn) {
      const lbl = topLbl(s, d, "tensionLabel");
      const allStrings = [...surfStrings, { a: stringStart, b: pt(wheelCX, wheelCY - r) }];
      allStrings.forEach((st, i) => {
        const dv = pt(Math.sign(st.b.x - st.a.x) || 1, isRamp && i === allStrings.length - 1 ? 0 : Math.sign(st.b.y - st.a.y) * 0);
        const dirv = i === allStrings.length - 1 && isRamp ? surfU : pt(dv.x, 0);
        const len2 = Math.min(vecLen * 0.8, Math.hypot(st.b.x - st.a.x, st.b.y - st.a.y) * 0.4);
        drawVec(st.a, dirv, Math.max(14 * f, len2), allStrings.length > 1 ? numberedLbl(lbl, i + 1) : lbl, false);
      });
    }
    if (accKind !== "none") {
      const dvS = accKind === "forward" ? surfU : pt(-surfU.x, -surfU.y);
      const lead = placedSurf[placedSurf.length - 1];
      const midL = midOf(lead);
      drawVec(pt(midL.x + surfN.x * (lead.h / 2 + 14 * f), midL.y + surfN.y * (lead.h / 2 + 14 * f)), dvS, vecLen * 0.8, topLbl(s, d, "accelerationLabel"), true);
    }
    for (const o of placedSurf) {
      drawObject(ctx, o.kind, pt(X(o.base.x), o.base.y), pt(XD(surfU.x), surfU.y), pt(XD(surfN.x), surfN.y), o.row.size * f, { fill: knockoutFill(pal), label: o.row.label, labelSize: font - 1 });
    }
    // hanging vectors (gravity/tension/acceleration) added below with hangInfos
    if (gravityOn) drawVec(pt(hangInfo.cx, hangInfo.topY + hangInfo.h), pt(0, 1), vecLen, hangRow.gravityLabel, false);
    if (tensionOn) drawVec(pt(hangInfo.cx, hangInfo.topY), pt(0, -1), vecLen, numberedLbl(topLbl(s, d, "tensionLabel"), surfStrings.length + 2 > 1 ? surfStrings.length + 2 : 1), false);
    if (accKind !== "none") {
      const dv = accKind === "forward" ? pt(0, 1) : pt(0, -1);
      drawVec(pt(hangInfo.cx + hangInfo.w / 2 + 12 * f, hangInfo.topY + hangInfo.h / 2), dv, vecLen * 0.8, topLbl(s, d, "accelerationLabel"), true);
    }
    return ctx.str();
  }

  // Atwood vectors
  const ropeCount = hangInfos.length > 2 ? 2 : 1;
  hangInfos.forEach((info, i) => {
    const midY = info.topY + info.h / 2;
    if (tensionOn) {
      const ropeNo = i === 2 ? 2 : 1;
      const lbl = ropeCount > 1 ? numberedLbl(topLbl(s, d, "tensionLabel"), ropeNo) : topLbl(s, d, "tensionLabel");
      drawVec(pt(info.cx, info.topY), pt(0, -1), vecLen, lbl, false);
    }
    if (gravityOn) drawVec(pt(info.cx, info.topY + info.h), pt(0, 1), vecLen, info.row.gravityLabel, false);
    if (accKind !== "none") {
      const fwdDown = info.dir > 0;
      const down = accKind === "forward" ? fwdDown : !fwdDown;
      drawVec(pt(info.cx + info.w / 2 + (info.dir > 0 ? 12 * f : -12 * f), midY), pt(0, down ? 1 : -1), vecLen * 0.8, topLbl(s, d, "accelerationLabel"), true);
    }
  });
  return ctx.str();
};

// ================= Motion model (shared by Motion Graphs / Motion Map) =================
const KINDS = ["rest", "forward", "back", "faster", "slower"] as const;
interface SegRow { kind: string; speed: number; duration: number; dir: string }
interface Piece { t0: number; t1: number; v0: number; v1: number; x0: number; x1: number; a: number }
interface Motion { pieces: Piece[]; end: number }
const DEFAULT_SEGMENTS: SegRow[] = [
  { kind: "faster", speed: 4, duration: 4, dir: "forward" },
  { kind: "forward", speed: 4, duration: 4, dir: "forward" },
  { kind: "slower", speed: 0, duration: 4, dir: "forward" },
  { kind: "rest", speed: 4, duration: 3, dir: "forward" },
];
function segmentRows(s: S, d: Record<string, unknown>): SegRow[] {
  const raw: Record<string, unknown>[] = Array.isArray(s.segments) ? listVal(s.segments, 6) : ((d.segments as Record<string, unknown>[]) ?? DEFAULT_SEGMENTS);
  return raw.map((r) => {
    const kind = oneOf(r.kind, KINDS, "forward");
    return {
      kind,
      speed: num(r.speed, kind === "slower" ? 0 : 4, 0, 100),
      duration: num(r.duration, 3, 0.1, 60),
      dir: oneOf(r.dir, ["forward", "back"], "forward"),
    };
  });
}
function motionOf(rows: SegRow[], start: number): Motion {
  const pieces: Piece[] = [];
  let t = 0, x = start, v = 0;
  for (const seg of rows) {
    let v0 = v, v1 = v;
    if (seg.kind === "rest") v0 = v1 = 0;
    else if (seg.kind === "forward") v0 = v1 = seg.speed;
    else if (seg.kind === "back") v0 = v1 = -seg.speed;
    else if (seg.kind === "faster" ? seg.speed <= Math.abs(v) : seg.speed >= Math.abs(v)) { /* unreached: keep start speed */ }
    else v1 = (v === 0 ? (seg.dir === "back" ? -1 : 1) : Math.sign(v)) * seg.speed;
    const durn = seg.duration;
    const x1 = x + ((v0 + v1) / 2) * durn;
    pieces.push({ t0: t, t1: t + durn, v0, v1, x0: x, x1, a: durn ? (v1 - v0) / durn : 0 });
    t += durn; x = x1; v = v1;
  }
  return { pieces, end: t };
}
function pieceAt(m: Motion, t: number): Piece | null {
  return m.pieces.find((p) => t < p.t1) ?? m.pieces[m.pieces.length - 1] ?? null;
}
function positionAt(m: Motion, t: number): number {
  const p = pieceAt(m, t);
  if (!p) return 0;
  const u = clamp(t, p.t0, p.t1) - p.t0;
  return p.x0 + p.v0 * u + (p.a * u * u) / 2;
}
function velocityAt(m: Motion, t: number): number {
  const p = pieceAt(m, t);
  if (!p) return 0;
  return p.v0 + p.a * (clamp(t, p.t0, p.t1) - p.t0);
}
function boundariesOf(m: Motion, view: string) {
  const before = (p: Piece) => (view === "x" ? p.x1 : view === "v" ? p.v1 : p.a);
  const after = (p: Piece) => (view === "x" ? p.x0 : view === "v" ? p.v0 : p.a);
  return [
    ...m.pieces.map((p, i) => ({ t: p.t0, before: i ? before(m.pieces[i - 1]) : after(p), after: after(p) })),
    ...(m.pieces.length ? [{ t: m.end, before: before(m.pieces[m.pieces.length - 1]), after: before(m.pieces[m.pieces.length - 1]) }] : []),
  ];
}
const numberText = (n: number) => String(Math.round(n * 100) / 100 || 0).replace("-", "−");
function segmentLines(m: Motion): string[] {
  const nn = numberText;
  return m.pieces.map((p, i) => {
    const what = p.a === 0 ? (p.v0 === 0 ? "at rest" : `constant velocity ${nn(p.v0)} m/s`)
      : `${Math.abs(p.v1) > Math.abs(p.v0) ? "speeding up" : "slowing down"} from ${nn(p.v0)} to ${nn(p.v1)} m/s, a = ${nn(p.a)} m/s²`;
    const where = p.x0 === p.x1 ? `stays at ${nn(p.x0)} m` : `${nn(p.x0)} m to ${nn(p.x1)} m`;
    return `${String.fromCharCode(65 + i)} to ${String.fromCharCode(66 + i)} (${nn(p.t0)}–${nn(p.t1)} s): ${what}; ${where}`;
  });
}
function niceRange(low: number, high: number, blocks: number) {
  const lo = Math.min(0, Number.isFinite(low) ? low : 0);
  const hi = Math.max(Number.isFinite(high) ? high : lo + 1, lo + 1e-9);
  const span = hi - lo;
  let best = { from: 0, to: 1, step: 1, blocks: 1, miss: Infinity };
  const base = 10 ** Math.floor(Math.log10(span / Math.max(blocks, 1)));
  for (const power of [base / 10, base, base * 10]) {
    for (const mm of [1, 2, 2.5, 5]) {
      const step = mm * power;
      if (!(step > 0) || !Number.isFinite(step)) continue;
      const from = Math.floor(lo / step + 1e-9) * step;
      const nB = Math.ceil((hi - from) / step - 1e-9);
      if (mm === 2.5 && step < 10) continue;
      const miss = Math.abs(nB - blocks) + (nB > 50 ? 100 : 0);
      if (miss < best.miss) best = { from, to: from + nB * step, step, blocks: nB, miss };
    }
  }
  return { from: plainNum(best.from), to: plainNum(best.to), step: plainNum(best.step), blocks: best.blocks };
}
function fitAxes(m: Motion, view: string, tall: number): AxisBox & { xBlocks: number; yBlocks: number } {
  const step = [1, 2, 5, 10].find((st) => m.end / st <= 20) ?? 10;
  const blocks = Math.max(1, Math.ceil(m.end / step - 1e-9));
  const values = m.pieces.flatMap((p) => (view === "x" ? [p.x0, p.x1] : view === "v" ? [p.v0, p.v1] : [p.a]));
  let lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const FALLBACK: Record<string, number> = { x: 10, v: 4, a: 1 };
  if (hi - lo < 1e-9) hi = lo === 0 ? (FALLBACK[view] ?? 10) : Math.max(hi, 0) || 1;
  const room = (hi - lo) * 0.06;
  const y = niceRange(lo < 0 ? lo - room : 0, hi > 0 ? hi + room : 0, tall);
  return { x0: 0, x1: blocks * step, y0: Number(y.from), y1: Number(y.to), xStep: step, yStep: Number(y.step), xBlocks: blocks, yBlocks: y.blocks };
}
function manualAxis(s: S, d: Record<string, unknown>, view: string, fit: AxisBox & { xBlocks: number; yBlocks: number }): AxisBox & { xBlocks: number; yBlocks: number } {
  const rd = (key: string, fb: number, min: number, max: number) => num(s[key], defNum(d, key, fb), min, max);
  const mk = (from: number, to: number, step: number, fbFrom: number, fbTo: number, fbStep: number) => {
    if (!(to > from) || !(step > 0)) return { a: fbFrom, b: fbTo, step: fbStep, blocks: Math.max(1, Math.round((fbTo - fbFrom) / fbStep)) };
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return { a: from, b: from + blocks * step, step, blocks };
  };
  const vMax = view === "x" ? 1000 : 100;
  const X = mk(rd("tFrom", 0, 0, 100), rd("tTo", 15, 0, 100), rd("tStep", 1, 0.01, 100), fit.x0, fit.x1, fit.xStep);
  const Y = mk(rd(`${view}From`, Number(d[`${view}From`] ?? fit.y0), -vMax, vMax), rd(`${view}To`, Number(d[`${view}To`] ?? fit.y1), -vMax, vMax), rd(`${view}Step`, Number(d[`${view}Step`] ?? fit.yStep), 0.01, vMax), fit.y0, fit.y1, fit.yStep);
  return { x0: X.a, x1: X.b, y0: Y.a, y1: Y.b, xStep: X.step, yStep: Y.step, xBlocks: X.blocks, yBlocks: Y.blocks };
}
const everyFor = (blocks: number) => {
  for (const e of [1, 2, 5, 10]) if (blocks / e <= 16) return e;
  return 10;
};

// ================= Motion Graphs =================
const motionGraphDefaults: Record<string, unknown> = {
  segments: DEFAULT_SEGMENTS, start: 0, graphs: "xt", numbers: true, gridlines: true,
  letters: false, styles: false, tangent: false, tangentAt: 2,
  title: { mode: "none", text: "" },
  timeTitle: { mode: "text", text: "Time (s)" },
  xTitle: { mode: "text", text: "Position (m)" },
  vTitle: { mode: "text", text: "Velocity (m/s)" },
  aTitle: { mode: "text", text: "Acceleration (m/s^2)" },
  labelSize: "medium", color: false, ranges: false,
  tFrom: 0, tTo: 15, tStep: 1, xFrom: 0, xTo: 35, xStep: 5, vFrom: 0, vTo: 5, vStep: 1, aFrom: -1, aTo: 1, aStep: 0.5,
};
const DASHES = [undefined, "12 6", "2 6", "14 5 2 5", "7 5", "22 6"] as (string | undefined)[];
const motionGraphsRender: Render = (s, W, H, pal) => {
  const d = motionGraphDefaults;
  const rows = segmentRows(s, d);
  const start = intField(s, d, "start", -50, 50);
  const m = motionOf(rows, start);
  const graphKind = oneOf(s.graphs, ["xt", "vt", "at", "all"], "xt");
  const views: string[] = graphKind === "xt" ? ["x"] : graphKind === "vt" ? ["v"] : graphKind === "at" ? ["a"] : ["x", "v", "a"];
  const numbersOn = boolVal(s.numbers, true);
  const gridOn = boolVal(s.gridlines, true);
  const stylesOn = boolVal(s.styles, false);
  const colorOn = boolVal(s.color, false);
  const tall = views.length > 1 ? 6 : 10;
  const title = topLbl(s, d, "title", 120);
  const box = frameBox(W, H, title, 0);
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const panelH = (box.y1 - box.y0 - (views.length - 1) * 8) / views.length;
  const titleOf: Record<string, Lbl> = { x: topLbl(s, d, "xTitle", 120), v: topLbl(s, d, "vTitle", 120), a: topLbl(s, d, "aTitle", 120) };
  const timeTitle = topLbl(s, d, "timeTitle", 120);
  let letterCtxStr = "";
  views.forEach((view, vi) => {
    const fit = fitAxes(m, view, tall);
    const ax = boolVal(s.ranges, false) ? manualAxis(s, d, view, fit) : fit;
    const sub: Box2 = { x0: box.x0, y0: box.y0 + vi * (panelH + 8), x1: box.x1, y1: box.y0 + vi * (panelH + 8) + panelH };
    const panel = new GPanel(sub, ax, pal, {
      numeric: true, gridlines: gridOn,
      xEvery: numbersOn ? everyFor(ax.xBlocks) : 0,
      yEvery: numbersOn ? everyFor(ax.yBlocks) : 0,
      xTitle: vi === views.length - 1 ? timeTitle : undefined,
      yTitle: titleOf[view],
    });
    const paintSeg = (i: number) => (colorOn ? seriesPaint(pal, stylesOn ? i % 6 : 0) : pal.ink);
    m.pieces.forEach((piece, i) => {
      const paint = paintSeg(i);
      const dash = stylesOn ? DASHES[i % DASHES.length] : undefined;
      let pts: Pt[];
      if (view === "x") {
        pts = [];
        for (let kk = 0; kk <= 24; kk++) {
          const t = piece.t0 + ((piece.t1 - piece.t0) * kk) / 24;
          pts.push({ x: t, y: positionAt(m, Math.min(t, piece.t1 - 1e-9)) });
        }
        pts[24] = { x: piece.t1, y: piece.x1 };
      } else if (view === "v") pts = [{ x: piece.t0, y: piece.v0 }, { x: piece.t1, y: piece.v1 }];
      else pts = [{ x: piece.t0, y: piece.a }, { x: piece.t1, y: piece.a }];
      panel.polyline(pts, paint, { dash, width: 2.4 });
    });
    // dotted joins where v/a jumps
    for (const e of boundariesOf(m, view)) {
      if (Math.abs(e.before - e.after) < 1e-9) continue;
      if (e.t < ax.x0 || e.t > ax.x1) continue;
      const cb = clamp(e.before, ax.y0, ax.y1), ca = clamp(e.after, ax.y0, ax.y1);
      if (cb === ca) continue;
      const p1 = panel.pix({ x: e.t, y: cb }), p2 = panel.pix({ x: e.t, y: ca });
      panel.out.push(`<line x1="${f2(p1.x)}" y1="${f2(p1.y)}" x2="${f2(p2.x)}" y2="${f2(p2.y)}" ${paintChunk("stroke", pal.ink)} stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round" />`);
    }
    if (view === "x" && boolVal(s.tangent, false) && m.pieces.length) {
      const tAt = clamp(num(s.tangentAt, 2, 0, 60), 0, m.end);
      const px0 = positionAt(m, tAt), slope = velocityAt(m, tAt);
      const hh = Math.max(0.6, m.end * 0.18);
      const line1: Pt = { x: tAt - hh, y: px0 - slope * hh };
      const line2: Pt = { x: tAt + hh, y: px0 + slope * hh };
      panel.polyline([line1, line2], pal.ink, { dash: "9 6", width: 1.8 });
      const atP = panel.pix({ x: tAt, y: px0 });
      panel.out.push(`<circle cx="${f2(atP.x)}" cy="${f2(atP.y)}" r="3.5" ${paintChunk("fill", pal.ink)} stroke="none" />`);
    }
    ctx.out.push(panel.finish());
    if (boolVal(s.letters, false) && m.pieces.length) {
      const ends = boundariesOf(m, view);
      const lc = new Ctx(W, H, pal);
      ends.forEach((e, i) => {
        const jump = Math.abs(e.before - e.after) > 1e-9;
        const midY = jump ? (e.before + e.after) / 2 : e.after;
        if (midY < ax.y0 - 1e-9 || midY > ax.y1 + 1e-9 || e.t < ax.x0 || e.t > ax.x1) return;
        const q = panel.pix({ x: e.t, y: midY });
        if (!jump) lc.circle(q.x, q.y, 4, pal.ink, pal.ink, 1.5);
        const above = q.y - 12 > sub.y0 + 12;
        lc.textStr(String.fromCharCode(65 + i), q.x, above ? q.y - 8 : q.y + 20, { size: 13 });
      });
      letterCtxStr += lc.str();
    }
  });
  ctx.out.push(letterCtxStr);
  return ctx.str();
};

// ================= Motion Map =================
const motionMapDefaults: Record<string, unknown> = {
  segments: DEFAULT_SEGMENTS, start: 0, dt: "1", dotsOnly: false, acceleration: false,
  labels: "none", numbers: true, origin: false, displacement: false,
  displacementLabel: { mode: "text", text: "Deltax" },
  object: { mode: "none", text: "cart" }, title: { mode: "none", text: "" },
  answerKey: false, labelSize: "medium", color: false,
};
function fitLineRange(loIn: number, hiIn: number) {
  let lo = loIn, hi = hiIn;
  if (hi - lo < 1e-6) { lo -= 5; hi += 5; }
  const step = Number(niceRange(0, hi - lo, 8).step) || 1;
  const from = Number(plainNum(Math.floor(lo / step + 1e-9) * step));
  const to = Number(plainNum(Math.ceil(hi / step - 1e-9) * step));
  return { from, to: Math.max(to, from + step), step };
}
const motionMapRender: Render = (s, W, H, pal) => {
  const d = motionMapDefaults;
  const rows = segmentRows(s, d);
  const start = intField(s, d, "start", -50, 50);
  const m = motionOf(rows, start);
  let dt = Number(oneOf(s.dt, ["0.5", "1", "2"], "1"));
  if (!Number.isFinite(dt) || dt <= 0) dt = 1;
  if (m.end > 0 && m.end / dt > 240) dt = m.end / 240;
  const scaleL = labelScaleOf(s);
  const fs = 13 * scaleL;
  const answerLines: string[] = boolVal(s.answerKey, false) && m.pieces.length ? [
    ...segmentLines(m),
    `Total displacement: ${numberText(m.pieces[m.pieces.length - 1].x1 - m.pieces[0].x0)} m`,
    `Distance traveled: ${numberText(m.pieces.reduce((sum, p) => sum + Math.abs(p.x1 - p.x0), 0))} m`,
  ] : [];
  const title = topLbl(s, d, "title", 120);
  const box = frameBox(W, H, title, Math.min(answerLines.length, 4));
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  // Samples and merged dots.
  interface Sample { k: number; t: number; x: number; v: number }
  const samples: Sample[] = [];
  if (!m.pieces.length) samples.push({ k: 0, t: 0, x: start, v: 0 });
  else {
    const nS = Math.floor(m.end / dt + 1e-9);
    for (let k = 0; k <= nS; k++) {
      const t = k * dt;
      const v = velocityAt(m, t);
      samples.push({ k, t, x: positionAt(m, t), v: Math.abs(v) < 1e-9 ? 0 : v });
    }
  }
  interface Dot { x: number; at: number; t0: number; t1: number; k0: number; idx: number; v: number; run: number }
  const dots: Dot[] = [];
  for (const p of samples) {
    const last = dots[dots.length - 1];
    if (last && Math.abs(p.x - last.at) < 1e-6) { last.t1 = p.t; last.v = 0; }
    else dots.push({ x: 0, at: p.x, t0: p.t, t1: p.t, k0: p.k, idx: dots.length, v: p.v, run: 0 });
  }
  let run = 0, dirSign = 0;
  for (const dt2 of dots) {
    const sd = Math.abs(dt2.v) < 1e-9 ? 0 : Math.sign(dt2.v);
    if (sd && dirSign && sd !== dirSign) run++;
    if (sd) dirSign = sd;
    dt2.run = run;
  }
  const nRuns = run + 1;
  const reach = [start, ...samples.map((p) => p.x), ...m.pieces.flatMap((p) => [p.x0, p.x1]), ...(boolVal(s.origin, false) ? [0] : [])];
  const range = fitLineRange(Math.min(...reach), Math.max(...reach));
  const numbersOn = boolVal(s.numbers, true);
  const lineX0 = box.x0 + 30;
  const lineX1 = box.x1 - 64;
  const ppm = (lineX1 - lineX0) / Math.max(range.to - range.from, 1e-9);
  const xOf = (xv: number) => lineX0 + (xv - range.from) * ppm;
  for (const dt2 of dots) dt2.x = xOf(dt2.at);
  // Dot radius from closest in-run spacing.
  const gaps: number[] = [];
  for (let i = 1; i < dots.length; i++) if (dots[i].run === dots[i - 1].run) gaps.push(Math.abs(dots[i].x - dots[i - 1].x));
  const rDot = gaps.length ? clamp((Math.min(...gaps) - 3) / 2, 3.5, 6) : 6;
  const widest = gaps.length ? Math.max(...gaps) : 0;
  // Arrow scale.
  const moving = dots.filter((dt2) => dt2.v !== 0);
  const vmax = Math.max(0, ...moving.map((dt2) => Math.abs(dt2.v)));
  let arrowScale = 0;
  if (vmax > 0) {
    let fitS = widest > 0 ? (0.8 * widest) / vmax : 40 / vmax;
    for (const dt2 of moving) {
      const ahead = dots.filter((o) => o !== dt2 && o.run === dt2.run && (o.x - dt2.x) * Math.sign(dt2.v) > 0.5).map((o) => Math.abs(o.x - dt2.x));
      if (ahead.length) { const room = Math.min(...ahead) - 3; if (room > 0) fitS = Math.min(fitS, room / Math.abs(dt2.v)); }
    }
    arrowScale = Math.max(fitS, widest > 0 ? (0.3 * widest) / vmax : 0);
  }
  const dotsOnly = boolVal(s.dotsOnly, false);
  const labelsKind = oneOf(s.labels, ["none", "times", "letters", "ends"], "none");
  const endsT = m.pieces.length ? [...m.pieces.map((p) => p.t0), m.end] : [];
  const textOfDot = (dt2: Dot): string => {
    if (labelsKind === "times") {
      const span = dt2.t1 - dt2.t0 > 1e-9 ? `${plainNum(dt2.t0)}–${plainNum(dt2.t1)}` : plainNum(dt2.t0);
      return `${dt2.idx === 0 ? "t = " : ""}${span} s`;
    }
    if (labelsKind === "letters") return String.fromCharCode(65 + dt2.idx);
    if (labelsKind === "ends") {
      const onGrid = endsT.map((t, j) => ({ t, j })).filter(({ t }) => t > dt2.t0 - 1e-6 && t < dt2.t1 + 1e-6 && Math.abs(t / dt - Math.round(t / dt)) < 1e-6);
      if (!onGrid.length) return "";
      const firstL = String.fromCharCode(65 + onGrid[0].j);
      const lastL = String.fromCharCode(65 + onGrid[onGrid.length - 1].j);
      return firstL === lastL ? firstL : `${firstL}–${lastL}`;
    }
    return "";
  };
  // Per-run label levels.
  interface RunLayout { labels: { dot: Dot; text: string; x: number; level: number }[]; levels: number; accTop: number }
  const runLayouts: RunLayout[] = [];
  const labelFs = labelsKind === "times" ? fs : fs * 1.15;
  for (let ri = 0; ri < nRuns; ri++) {
    const wanted = dots.filter((dt2) => dt2.run === ri).map((dt2) => ({ d: dt2, text: textOfDot(dt2) })).filter((w) => w.text).sort((x, y) => x.d.x - y.d.x);
    const levelsArr: [number, number][][] = [];
    const labels: RunLayout["labels"] = [];
    for (const w of wanted) {
      const widthTxt = estTextW(w.text, labelFs);
      const spots = [w.d.x - widthTxt / 2, w.d.x + 3 - widthTxt, w.d.x - 3];
      let level = -1; let chosen = spots[0];
      for (let lv = 0; lv < 4 && level < 0; lv++) {
        for (const x0c of spots) {
          const boxI: [number, number] = [x0c - 3, x0c + widthTxt + 3];
          const clear = (levelsArr[lv] ?? []).every(([a, c2]) => boxI[1] <= a || boxI[0] >= c2);
          const hitsDot = wanted.some((o) => o.d !== w.d && o.d.x >= boxI[0] - 3 && o.d.x <= boxI[1] + 3);
          if (clear && !hitsDot) { level = lv; chosen = x0c; break; }
        }
      }
      if (level < 0) level = 0;
      (levelsArr[level] ??= []).push([chosen - 3, chosen + widthTxt + 3]);
      labels.push({ dot: w.d, text: w.text, x: chosen + widthTxt / 2, level });
    }
    runLayouts.push({ labels, levels: levelsArr.length, accTop: 0 });
  }
  const arrowH = !dotsOnly && vmax > 0 ? rDot + 9 + 6 : rDot;
  const accShown = !dotsOnly && boolVal(s.acceleration, false) && m.pieces.length > 0;
  const runHeight = (ri: number) => {
    const rl = runLayouts[ri];
    const labH = rl.labels.length ? rDot + 5 + labelFs * 0.8 + Math.max(0, rl.levels - 1) * (labelFs + 4) + labelFs * 0.3 : rDot;
    return (accShown ? 26 : 0) + arrowH + labH;
  };
  const totalNeeded = runLayouts.reduce((sum, _rl, ri) => sum + runHeight(ri), 0) + 18 * Math.max(0, nRuns - 1) + (numbersOn ? 26 : 16) + (boolVal(s.displacement, false) ? 26 : 0);
  const availH = box.y1 - box.y0;
  const squash = totalNeeded > availH && totalNeeded > 0 ? availH / totalNeeded : 1;
  const lineY = box.y1 - ((numbersOn ? 24 : 14) + (boolVal(s.displacement, false) ? 26 : 0)) * squash;
  const runBaseline: number[] = [];
  {
    let cursor = lineY - 14 * squash;
    for (let ri = 0; ri < nRuns; ri++) {
      const labBottom = runLayouts[ri].labels.length ? rDot + 5 + labelFs * 0.8 + Math.max(0, runLayouts[ri].levels - 1) * (labelFs + 4) : rDot;
      const baseY = cursor - labBottom * squash;
      runBaseline.push(baseY);
      cursor = baseY - (runHeight(ri) - labBottom) * squash - 18 * squash;
    }
  }
  const dotY = (dt2: Dot) => runBaseline[dt2.run];
  // Acceleration marks (per piece, levelled within its run).
  interface AccMark { x: number; y: number; arrow: Seg | null; text: string }
  const accMarks: AccMark[] = [];
  if (accShown) {
    const perRunLevels: [number, number][][][] = Array.from({ length: nRuns }, () => [] as [number, number][][]);
    m.pieces.forEach((piece) => {
      const own = dots.filter((dt2) => dt2.t0 < piece.t1 - 1e-9 && dt2.t1 >= piece.t0 - 1e-9);
      const target = own.find((dt2) => dt2.v !== 0) ?? own[0];
      if (!target) return;
      const ri = target.run;
      const baseY = runBaseline[ri];
      const cxm = (xOf(piece.x0) + xOf(piece.x1)) / 2;
      const sg = Math.abs(piece.a) < 1e-9 ? 0 : Math.sign(piece.a);
      const txt = sg ? "a" : "a = 0";
      const lw2 = estTextW(txt, 15);
      const labelX = sg ? clamp(cxm - sg * (18 + 6 + lw2 / 2), box.x0 + lw2 / 2, box.x1 - lw2 / 2) : clamp(cxm, box.x0 + lw2 / 2, box.x1 - lw2 / 2);
      const boxI: [number, number] = sg ? [Math.min(cxm - 18, labelX - lw2 / 2) - 6, Math.max(cxm + 18, labelX + lw2 / 2) + 6] : [labelX - lw2 / 2 - 6, labelX + lw2 / 2 + 6];
      let level = perRunLevels[ri].findIndex((lv) => lv.every(([a2, c2]) => boxI[1] <= a2 || boxI[0] >= c2));
      if (level < 0) level = perRunLevels[ri].push([]) - 1;
      perRunLevels[ri][level].push(boxI);
      const yA = baseY - arrowH * squash - 12 - level * 24 * squash;
      accMarks.push({ x: labelX, y: yA, arrow: sg ? { x1: cxm - sg * 18, y1: yA - 4, x2: cxm + sg * 18, y2: yA - 4 } : null, text: txt });
    });
  }
  // Number line
  const xLine0 = xOf(range.from), xLine1 = xOf(range.to);
  ctx.arrow(xLine0, lineY, xLine1 + 22, lineY, ink, { width: 2, head: 11 });
  if (numbersOn) {
    const count = Math.round((range.to - range.from) / range.step);
    const lead = Number((range.step / 10 ** Math.floor(Math.log10(range.step) + 1e-9)).toPrecision(3));
    const minorN = lead === 2 ? 2 : 5;
    for (let j = 0; j <= count; j++) {
      const v = range.from + j * range.step;
      const x = xOf(v);
      ctx.line(x, lineY - 6, x, lineY + 6, ink, { width: 1.6 });
      ctx.textStr(numberText(Number(plainNum(v))), x, lineY + 6 + fs * 0.9, { size: fs - 1 });
      if (j < count && (range.step / minorN) * ppm >= 8) {
        for (let q = 1; q < minorN; q++) {
          const xm = x + (q * range.step * ppm) / minorN;
          ctx.line(xm, lineY - 3.5, xm, lineY + 3.5, ink, { width: 1.2 });
        }
      }
    }
  }
  if (boolVal(s.origin, false)) {
    const xo = clamp(xOf(0), xLine0, xLine1);
    ctx.line(xo, lineY - 12, xo, lineY + 12, ink, { width: 2 });
    if (!numbersOn) ctx.textStr("0", xo, lineY + 14 + fs * 0.6, { size: fs - 1 });
  }
  ctx.textStr(numbersOn ? "x (m)" : "x", xLine1 + 30, lineY + fs * 0.35, { size: fs });
  // Displacement
  if (boolVal(s.displacement, false) && m.pieces.length) {
    const xs0 = m.pieces[0].x0, xs1 = m.pieces[m.pieces.length - 1].x1;
    if (Math.abs(xs1 - xs0) > 1e-9) {
      const yD = lineY + (numbersOn ? 24 : 18);
      ctx.line(xOf(xs0), yD, xOf(xs1), yD, ink, { width: 1.8 });
      ctx.textLbl(topLbl(s, d, "displacementLabel"), (xOf(xs0) + xOf(xs1)) / 2, yD + 18, { size: 14 });
    }
  }
  // Object label beside first dot
  const objLbl = topLbl(s, d, "object", 40);
  if (shows(objLbl) && dots.length) {
    const first = dots[0];
    const way = Math.sign(dots.find((dt2) => dt2.v !== 0)?.v ?? 1) || 1;
    const anchor = way > 0 ? "end" : "start";
    ctx.textLbl(objLbl, first.x - way * (rDot + 7), dotY(first) + fs * 0.35, { size: 15, anchor });
  }
  // Arrows above dots
  if (!dotsOnly) {
    for (const dt2 of moving) {
      const yA = dotY(dt2) - rDot - 9 * squash;
      ctx.arrow(dt2.x, yA, dt2.x + dt2.v * arrowScale, yA, ink, { width: 2, head: 8 });
    }
  }
  for (const am of accMarks) {
    if (am.arrow) ctx.arrow(am.arrow.x1, am.arrow.y1, am.arrow.x2, am.arrow.y2, ink, { width: 2, head: 9 });
    ctx.textStr(am.text, am.x, am.y + 4, { size: 15 });
  }
  for (const dt2 of dots) ctx.circle(dt2.x, dotY(dt2), rDot, ink, ink, 1.5);
  for (const rl of runLayouts) {
    const ri = runLayouts.indexOf(rl);
    for (const lab of rl.labels) {
      const yLab = dotY(lab.dot) + (rDot + 5 + labelFs * 0.8 + lab.level * (labelFs + 4)) * squash;
      if (lab.level > 0) ctx.line(lab.dot.x, dotY(lab.dot) + rDot + 2, lab.dot.x, yLab - labelFs * 0.85, ink, { width: 1.2 });
      ctx.textStr(lab.text, lab.x, yLab, { size: labelFs });
    }
    void ri;
  }
  if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
  return ctx.str();
};

// ================= Spring Scale =================
const CAPACITIES = ["1", "2.5", "5", "10", "20", "30", "50"] as const;
interface ScaleInfo { capacity: number; labelEvery: number; minorEvery: number; decimals: number; maxZero: number }
const SCALE_TABLE: Record<string, { labelEvery: number; minorEvery: number }> = {
  "1": { labelEvery: 0.1, minorEvery: 0.01 }, "2.5": { labelEvery: 0.25, minorEvery: 0.05 },
  "5": { labelEvery: 0.5, minorEvery: 0.1 }, "10": { labelEvery: 1, minorEvery: 0.1 },
  "20": { labelEvery: 2, minorEvery: 0.2 }, "30": { labelEvery: 2, minorEvery: 0.2 }, "50": { labelEvery: 5, minorEvery: 0.5 },
};
function springScaleOf(capacity: string): ScaleInfo {
  const t = recGet(SCALE_TABLE, capacity, SCALE_TABLE["10"]);
  const n = Number(capacity) || 10;
  const decimals = Math.ceil(-Math.log10(t.minorEvery) - 1e-9) + 1;
  return { capacity: n, labelEvery: t.labelEvery, minorEvery: t.minorEvery, decimals, maxZero: n / 10 };
}
const roundToPow = (n: number, decimals: number) => {
  const f = 10 ** decimals;
  return (Math.sign(n) * Math.round(Math.abs(n) * f + 1e-6)) / f || 0;
};
const newtonsText = (sc: ScaleInfo, n: number, signed = false) =>
  `${n < 0 ? "−" : signed && n > 0 ? "+" : ""}${Math.abs(n).toFixed(sc.decimals)} N`;
const gramsText = (sc: ScaleInfo, n: number, signed = false) => {
  const gDec = Math.max(0, sc.decimals - 2);
  const g = roundToPow(n * 100, gDec);
  return `${g < 0 ? "−" : signed && g > 0 ? "+" : ""}${Math.abs(g).toFixed(gDec)} g`;
};
const springScaleDefaults: Record<string, unknown> = {
  capacity: "10", units: "newtons", force: 3.47, zero: 0, unloaded: true, hanging: "block",
  masses: 3, blockLabel: "", color: true, view: "both", span: 3,
  titleMode: "none", title: "", answerKey: false,
};
const springScaleRender: Render = (s, W, H, pal) => {
  const d = springScaleDefaults;
  const capKey = oneOf(s.capacity, CAPACITIES, "10");
  const capIdx = Math.max(0, CAPACITIES.indexOf(capKey));
  const sc = springScaleOf(capKey);
  const units = oneOf(s.units, ["newtons", "grams", "both"] as const, "newtons");
  const zero = clamp(roundToPow(num(s.zero, 0, -5, 5), sc.decimals), -sc.maxZero, sc.maxZero);
  const maxForce = roundToPow(sc.capacity - Math.max(0, zero), sc.decimals);
  const force = clamp(roundToPow(num(s.force, 3.47, 0, 50), sc.decimals), 0, maxForce);
  const pointer = force + zero;
  const hanging = oneOf(s.hanging, ["none", "block", "masses"], "block");
  const masses = clamp(Math.round(num(s.masses, 3, 1, 5)), 1, 5);
  const blockLabel = strVal(s.blockLabel, "", 12);
  const useColor = boolVal(s.color, true);
  const view = oneOf(s.view, ["both", "magnifier", "whole"], "both");
  const span = clamp(Math.round(num(s.span, 3, 1, 6)), 1, 6);
  const showTwin = boolVal(s.unloaded, true) && zero !== 0;
  const forceText = (n: number, signed = false) => units === "grams" ? gramsText(sc, n, signed) : units === "newtons" ? newtonsText(sc, n, signed) : `${newtonsText(sc, n, signed)} (${gramsText(sc, n, signed)})`;
  const answerLines: string[] = boolVal(s.answerKey, false) ? [`${units === "grams" ? "Mass" : "Force"}: ${forceText(force)}`, ...(zero ? [`Reading: ${forceText(pointer)}, zero offset: ${forceText(zero, true)}`] : [])] : [];
  const title = getTitle(s, d);
  const box = frameBox(W, H, title, Math.min(answerLines.length, 4));
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  // Intrinsic layout (upstream springLayout).
  const SCALE_H = 480, HEADROOM = SCALE_H / 10;
  const half = 66, sWidth = 2 * half + 4, cxI = sWidth / 2;
  const capTop = 26, bodyTop = capTop + 26, headerY = bodyTop + 14;
  const zeroY = bodyTop + 52 + HEADROOM, fullY = zeroY + SCALE_H;
  const bodyBottom = fullY + 22, rodBottom = bodyBottom + 30, hookBottom = rodBottom + 36;
  const slotTop = headerY + 10, slotBottom = bodyBottom - 10;
  const loadBottom = hanging === "block" ? hookBottom + 16 + 52 : hanging === "masses" ? hookBottom + 14 + masses * 11 + 5 : hookBottom + 2;
  const totalH = Math.max(loadBottom, hookBottom) + 6;
  const capPaint = useColor ? seriesPaint(pal, capIdx) : ink;
  const capTextPaint = useColor || pal.mode === "print" ? "#ffffff" : ink;
  const drawOneScale = (ox: number, oy: number, k: number, ptr: number, withLoad: boolean) => {
    const P = (x: number, y: number): Pt => pt(ox + x * k, oy + y * k);
    const yOf = (nv: number) => zeroY + (nv / sc.capacity) * SCALE_H;
    const fontSmall = clamp(11 * k, 8, 14);
    const c0 = P(cxI - half, capTop), c1 = P(cxI + half, capTop + 26);
    ctx.rect(c0.x, c0.y, c1.x - c0.x, c1.y - c0.y, useColor ? capPaint : "none", ink, 2);
    const ringC = P(cxI, 14);
    ctx.circle(ringC.x, ringC.y, 9 * k, "none", ink, 2);
    ctx.textStr(`${plainNum(sc.capacity)} N`, (c0.x + c1.x) / 2, (c0.y + c1.y) / 2 + fontSmall * 0.35, { size: clamp(12 * k, 8, 15), paint: useColor ? capTextPaint : ink, bold: true });
    const b0 = P(cxI - half, bodyTop), b1 = P(cxI + half, bodyBottom);
    ctx.rect(b0.x, b0.y, b1.x - b0.x, b1.y - b0.y, "none", ink, 2.2);
    // header unit symbols
    if (units !== "grams") { const q = P(cxI - half / 2, headerY); ctx.textStr("N", q.x, q.y + fontSmall * 0.35, { size: fontSmall }); }
    if (units !== "newtons") { const q = P(cxI + half / 2, headerY); ctx.textStr("g", q.x, q.y + fontSmall * 0.35, { size: fontSmall }); }
    // slot
    const tickLeft = cxI - 8, tickRight = cxI + 8;
    const sTop = P(cxI - 6, slotTop), sBot = P(cxI + 6, slotBottom);
    ctx.line(sTop.x, sTop.y, sTop.x, sBot.y, ink, { width: 1.6 });
    ctx.line(sBot.x, sTop.y, sBot.x, sBot.y, ink, { width: 1.6 });
    ctx.line(sTop.x, sBot.y, sBot.x, sBot.y, ink, { width: 1.6 });
    const isMult = (v: number, step: number) => Math.abs(v / step - Math.round(v / step)) < 1e-6;
    const ticksN = Math.round(sc.capacity / sc.minorEvery);
    for (let i = 0; i <= ticksN; i++) {
      const v = i * sc.minorEvery;
      const numbered = isMult(v, sc.labelEvery);
      const lenK = (numbered ? 24 : isMult(v, sc.labelEvery / 2) ? 16 : 10) * k;
      if (units !== "grams") {
        const a = P(tickLeft, yOf(v)), b = P(tickLeft, yOf(v));
        ctx.line(b.x - lenK, a.y, b.x, a.y, ink, { width: numbered ? 1.8 : 1.3 });
        if (numbered) ctx.textStr(plainNum(roundToPow(v, sc.decimals)), b.x - lenK - 3 * k, a.y + fontSmall * 0.35, { size: fontSmall, anchor: "end" });
      }
      if (units !== "newtons") {
        const a = P(tickRight, yOf(v));
        ctx.line(a.x, a.y, a.x + lenK, a.y, ink, { width: numbered ? 1.8 : 1.3 });
        if (numbered) {
          const gv = roundToPow(v * 100, Math.max(0, sc.decimals - 2));
          ctx.textStr(plainNum(gv), a.x + lenK + 3 * k, a.y + fontSmall * 0.35, { size: fontSmall, anchor: "start" });
        }
      }
    }
    // pointer
    const py = P(0, clamp(yOf(ptr), zeroY - HEADROOM, fullY)).y;
    const pL = P(cxI - half + 8, 0), pR = P(cxI + half - 8, 0);
    ctx.line(pL.x, py, pR.x, py, ink, { width: 2.6 });
    const slotR = P(tickRight, 0);
    ctx.polygon([pt(slotR.x + 9 * k, py), pt(slotR.x, py - 5 * k), pt(slotR.x, py + 5 * k)], ink, undefined);
    // rod + hook
    const rodT = P(cxI, bodyBottom), rodB = P(cxI, rodBottom);
    ctx.line(rodT.x, rodT.y, rodB.x, rodB.y, ink, { width: 2.4 });
    const hookPts: Pt[] = [P(cxI, rodBottom), P(cxI, hookBottom - 10)];
    for (let i = 0; i <= 10; i++) {
      const ang = (Math.PI * i) / 10;
      hookPts.push(P(cxI - 10 + 10 * Math.cos(ang), hookBottom - 10 + 10 * Math.sin(ang)));
    }
    ctx.polyline(hookPts, ink, { width: 2.2 });
    if (withLoad && hanging !== "none") {
      const hookP = P(cxI, hookBottom);
      if (hanging === "block") {
        const topP = P(cxI, hookBottom + 16);
        ctx.line(hookP.x, hookP.y, topP.x, topP.y, ink, { width: 1.8 });
        const bA = P(cxI - 32, hookBottom + 16), bB = P(cxI + 32, hookBottom + 16 + 52);
        ctx.rect(bA.x, bA.y, bB.x - bA.x, bB.y - bA.y, knockoutFill(pal), ink, 2.2);
        if (blockLabel) ctx.textStr(blockLabel, (bA.x + bB.x) / 2, (bA.y + bB.y) / 2 + fontSmall * 0.35, { size: clamp(13 * k, 8, 15) });
      } else {
        const stackTop = P(cxI, hookBottom + 14);
        ctx.line(hookP.x, hookP.y, stackTop.x, stackTop.y, ink, { width: 1.8 });
        for (let i = 0; i < masses; i++) {
          const dA = P(cxI - 28, hookBottom + 14 + i * 11), dB = P(cxI + 28, hookBottom + 14 + (i + 1) * 11);
          ctx.rect(dA.x, dA.y, dB.x - dA.x, dB.y - dA.y, knockoutFill(pal), ink, 1.8);
        }
        const baseA = P(cxI - 32, hookBottom + 14 + masses * 11), baseB = P(cxI + 32, hookBottom + 14 + masses * 11 + 5);
        ctx.rect(baseA.x, baseA.y, baseB.x - baseA.x, baseB.y - baseA.y, knockoutFill(pal), ink, 1.8);
      }
    }
    return P(0, yOf(clamp(ptr, 0, sc.capacity)));
  };
  const magArea = view !== "whole";
  const mainW = magArea ? (box.x1 - box.x0) * (view === "magnifier" ? 0 : 0.6) : box.x1 - box.x0;
  const nScales = showTwin ? 2 : 1;
  let mainPtrY = (box.y0 + box.y1) / 2;
  if (view !== "magnifier") {
    const eachW = mainW / nScales;
    const k = Math.min((eachW - 16) / sWidth, (box.y1 - box.y0 - 8) / totalH);
    const kk = Math.max(k, 0.05);
    const totalScaledW = nScales * sWidth * kk + (nScales > 1 ? 22 : 0);
    const startX = box.x0 + Math.max(0, (mainW - totalScaledW) / 2);
    const startY = box.y0 + Math.max(0, ((box.y1 - box.y0) - totalH * kk) / 2);
    drawOneScale(startX, startY, kk, pointer, true);
    mainPtrY = startY + (zeroY + (clamp(pointer, 0, sc.capacity) / sc.capacity) * SCALE_H) * kk;
    if (showTwin) drawOneScale(startX + sWidth * kk + 22, startY, kk, zero, false);
  }
  if (magArea) {
    const mx0 = view === "magnifier" ? box.x0 : box.x0 + mainW;
    const mx1 = box.x1;
    const magC = pt((mx0 + mx1) / 2, view === "magnifier" ? (box.y0 + box.y1) / 2 : clamp(mainPtrY, box.y0 + 60, box.y1 - 60));
    const magR = clamp(Math.min(mx1 - mx0, box.y1 - box.y0) * 0.42, 26, 190);
    const ptrVal = pointer;
    const halfRangeN = span * sc.labelEvery * 1.15;
    const pxPerN = (magR * 1.55) / Math.max(2 * halfRangeN, 1e-9);
    const stepTick = sc.labelEvery / 10;
    const centreY = magC.y;
    // slot line clipped by chord
    ctx.line(magC.x, centreY - magR * 0.88, magC.x, centreY + magR * 0.88, ink, { width: 2 });
    const nTicks = Math.min(80, Math.ceil((2 * halfRangeN) / stepTick));
    for (let i = 0; i <= nTicks; i++) {
      const v = ptrVal - halfRangeN + (i * 2 * halfRangeN) / Math.max(nTicks, 1);
      if (v < -sc.maxZero * 0.2 || v > sc.capacity) continue;
      const dy = (v - ptrVal) * pxPerN;
      if (Math.abs(dy) > magR * 0.92) continue;
      const halfChord = Math.sqrt(Math.max(0, magR * magR - dy * dy));
      const numbered = Math.abs(v / sc.labelEvery - Math.round(v / sc.labelEvery)) < 1e-6;
      const tl = numbered ? magR * 0.34 : magR * 0.18;
      const yTick = centreY + dy;
      const useRight = units === "grams";
      const xStart = useRight ? magC.x : magC.x - Math.min(tl, halfChord - 2);
      const xEnd = useRight ? magC.x + Math.min(tl, halfChord - 2) : magC.x;
      ctx.line(xStart, yTick, xEnd, yTick, ink, { width: numbered ? 1.8 : 1.3 });
      if (numbered) {
        const txt = units === "grams" ? plainNum(roundToPow(v * 100, Math.max(0, sc.decimals - 2))) : plainNum(roundToPow(v, sc.decimals));
        ctx.textStr(txt, useRight ? xEnd + 4 : xStart - 4, yTick + 4, { size: 11, anchor: useRight ? "start" : "end" });
      }
    }
    ctx.line(magC.x - magR * 0.7, centreY, magC.x + magR * 0.7, centreY, ink, { width: 2.6 });
    ctx.circle(magC.x, magC.y, magR, "none", ink, 2.2);
    if (view === "both") {
      ctx.line(box.x0 + mainW - 6, mainPtrY - magR * 0.35, magC.x - magR * 0.82, magC.y - magR * 0.55, ink, { width: 1.3 });
      ctx.line(box.x0 + mainW - 6, mainPtrY + magR * 0.35, magC.x - magR * 0.82, magC.y + magR * 0.55, ink, { width: 1.3 });
    }
  }
  if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
  return ctx.str();
};

// ================= Length Reading: ruler =================
const METRIC_MINOR: Record<string, number> = { ten: 10, five: 5, cm: 1, half: 0.5, mm: 0.1 };
interface RulerScaleInfo { system: string; size: number; minor: number; numbered: number; step: number; decimals: number }
function rulerScaleOf(s: S, _d: Record<string, unknown>): RulerScaleInfo {
  void _d;
  const system = oneOf(s.system, ["metric", "imperial"], "metric");
  if (system === "imperial") {
    const marks = oneOf(s.imperialMarks, ["1", "2", "4", "8", "16"], "8");
    const minor = 1 / Number(marks);
    return { system, size: Number(oneOf(s.inches, ["6", "8", "12", "20"], "6")), minor, numbered: 1, step: minor, decimals: 0 };
  }
  const marksKey = oneOf(s.metricMarks, ["ten", "five", "cm", "half", "mm"], "mm");
  const minor = recGet(METRIC_MINOR, marksKey, 0.1);
  const cmSize = Number(oneOf(s.cm, ["15", "20", "30", "50", "100"], "15"));
  const fitOk = minor < 5 || cmSize >= 50;
  const useMinor = fitOk ? minor : 1;
  const read = oneOf(s.read, ["estimate", "mark"], "estimate");
  const step = read === "estimate" ? 10 ** (Math.ceil(Math.log10(useMinor) - 1e-9) - 1) : useMinor;
  const decimals = Math.max(0, Math.round(-Math.log10(step) + 0.3));
  return { system, size: cmSize, minor: useMinor, numbered: useMinor < 5 ? 1 : 10, step, decimals };
}
function snapRuler(sc: RulerScaleInfo, value: number, minV: number, maxV: number): number {
  const clamped = clamp(value, minV, maxV);
  const steps = Math.round(clamped / sc.step + 1e-9);
  let n = steps;
  if (n * sc.step > maxV + 1e-9) n = steps - 1;
  else if (n * sc.step < minV - 1e-9) n = steps + 1;
  return Number((n * sc.step).toFixed(6));
}
function formatLengthOf(sc: RulerScaleInfo, value: number): string {
  if (sc.system === "metric") return value.toFixed(sc.decimals);
  const nparts = Math.round(1 / sc.step);
  const parts = Math.round(value * nparts);
  const whole = Math.floor(parts / nparts);
  const rest = parts % nparts;
  if (!rest) return String(whole);
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  const dd = gcd(rest, nparts);
  const frac = `${rest / dd}/${nparts / dd}`;
  return whole ? `${whole} ${frac}` : frac;
}
const lengthDefaults: Record<string, unknown> = {
  system: "metric", cm: "15", inches: "6", metricMarks: "mm", imperialMarks: "8", read: "estimate",
  object: "cylinder", marbles: 3, guides: false, length: 4.37, start: 0, view: "both", span: 3,
  instrument: "ruler", leastCount: "0.05", caliper: 23.45, caliperZero: 0,
  micrometer: 7.38, micrometerRead: "estimate", micrometerZero: 0,
  closed: true, jaws: "block", jawsLabel: "", printed: true, closeUp: "both",
  titleMode: "none", title: "", answerKey: false,
};
const ROCK_OUTLINE: [number, number][] = [
  [0.3, 0.06], [0.55, 0], [0.8, 0.12], [0.97, 0.38], [1, 0.66], [0.9, 0.93],
  [0.62, 1], [0.3, 0.99], [0.07, 0.88], [0, 0.6], [0.1, 0.3],
];
const rulerRenderPart = (ctx: Ctx, s: S, d: Record<string, unknown>, box: Box2, pal: StemFigurePalette) => {
  const ink = pal.ink;
  const sc = rulerScaleOf(s, d);
  const shortestLen = Math.max(sc.step, sc.system === "metric" ? 0.5 : 0.25);
  const lengthV = snapRuler(sc, num(s.length, 4.37, 0, 100), shortestLen, sc.size);
  const startV = snapRuler(sc, num(s.start, 0, 0, 100), 0, Math.max(0, sc.size - lengthV));
  const objKind = oneOf(s.object, ["marbles", "rock", "cube", "cylinder"], "cylinder");
  const nMarbles = clamp(Math.round(num(s.marbles, 3, 1, 5)), 1, 5);
  const view = oneOf(s.view, ["both", "whole"], "both");
  const spanN = clamp(Math.round(num(s.span, 3, 1, 6)), 1, 6);
  // Intrinsic geometry (upstream rulerGeometry).
  const cmLen = sc.size * (sc.system === "imperial" ? 2.54 : 1);
  const perUnit = (Math.min(32, 1000 / Math.max(cmLen, 1e-9)) * cmLen) / sc.size;
  const tight = Math.min(1, (sc.numbered * perUnit) / 32);
  const rulerH = 84 * Math.max(0.6, tight);
  const endPad = 22;
  const rulerW = 2 * endPad + sc.size * perUnit;
  const xOfI = (v: number) => endPad + v * perUnit;
  const lenPx = lengthV * perUnit;
  let objH = 40;
  if (objKind === "cylinder") objH = Math.min(60, lenPx / 2);
  else if (objKind === "cube") objH = lenPx;
  else if (objKind === "rock") objH = Math.max(Math.min(84, lenPx / 1.5), lenPx / 2.2);
  else objH = (2 * (lenPx / nMarbles)) / 2;
  objH = clamp(objH, 12, 260);
  const totalHI = objH + rulerH + 4;
  const stripH = view === "both" ? clamp((box.y1 - box.y0) * 0.3, 0, 124) : 0;
  const rulerArea: Box2 = { x0: box.x0, y0: box.y0 + stripH, x1: box.x1, y1: box.y1 };
  const fit = fitMapper([pt(0, 0), pt(rulerW, totalHI)], rulerArea, 10, 0);
  const P = fit.P;
  const k = fit.k;
  const topEdgeY = P(pt(0, objH)).y;
  const leftX = P(pt(xOfI(startV), 0)).x, rightX = P(pt(xOfI(startV + lengthV), 0)).x;
  if (objKind === "marbles") {
    const rr = Math.max(3, (rightX - leftX) / nMarbles / 2);
    for (let i = 0; i < nMarbles; i++) ctx.circle(leftX + rr + i * 2 * rr, topEdgeY - rr, rr, knockoutFill(pal), ink, 2);
  } else if (objKind === "cube") {
    const hh = Math.min(objH * k, topEdgeY - rulerArea.y0);
    ctx.rect(leftX, topEdgeY - hh, rightX - leftX, hh, knockoutFill(pal), ink, 2.2);
  } else if (objKind === "rock") {
    const pts = ROCK_OUTLINE.map(([u, v2]) => pt(leftX + u * (rightX - leftX), topEdgeY - objH * k + v2 * objH * k));
    ctx.polygon(pts, knockoutFill(pal), ink, 2.2);
  } else {
    const hh = objH * k;
    ctx.rect(leftX, topEdgeY - hh, rightX - leftX, hh, knockoutFill(pal), ink, 2.2);
    const rx = clamp(7 * k, 2, 12);
    const ePts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const ang = -Math.PI / 2 + (Math.PI * i) / 16;
      ePts.push(pt(rightX + rx * Math.cos(ang), topEdgeY - hh / 2 + (hh / 2) * Math.sin(ang)));
    }
    ctx.polyline(ePts, ink, { width: 2 });
  }
  if (boolVal(s.guides, false)) {
    ctx.line(leftX, topEdgeY - objH * k * 0.5, leftX, topEdgeY, ink, { width: 1.3, dash: "5 4" });
    ctx.line(rightX, topEdgeY - objH * k * 0.5, rightX, topEdgeY, ink, { width: 1.3, dash: "5 4" });
  }
  const rA = P(pt(0, objH)), rB = P(pt(rulerW, objH + rulerH));
  ctx.rect(rA.x, rA.y, rB.x - rA.x, rB.y - rA.y, "none", ink, 2.2);
  // Ticks
  const perNumber = Math.round(sc.numbered / sc.minor);
  const countT = Math.round(sc.size / sc.minor);
  const tickHs = sc.system === "imperial" ? [0.36, 0.28, 0.22, 0.16, 0.11] : [0.36, 0.26, 0.17];
  const gcd2 = (x: number, y: number): number => (y ? gcd2(y, x % y) : x);
  for (let i = 0; i <= countT; i++) {
    const value = Number((i * sc.minor).toFixed(6));
    const j = perNumber ? i % perNumber : 0;
    let level = 0;
    if (j !== 0) level = sc.system === "imperial" ? Math.round(Math.log2(perNumber / Math.max(1, gcd2(j, perNumber)))) : perNumber === 10 && j !== 5 ? 2 : 1;
    const tx = P(pt(xOfI(value), 0)).x;
    const th = 84 * tight * (tickHs[Math.min(level, tickHs.length - 1)] ?? 0.11) * k;
    ctx.line(tx, topEdgeY, tx, topEdgeY + th, ink, { width: level === 0 ? 1.7 : 1.2 });
    if (level === 0) ctx.textStr(plainNum(value), tx, topEdgeY + th + 13, { size: clamp(11 * k, 8, 13) });
  }
  if (view === "both" && stripH > 20) {
    const endsMag: number[] = [];
    if (startV > 1e-9) endsMag.push(startV);
    if (lengthV > 1e-9) endsMag.push(startV + lengthV);
    const magR = clamp(Math.min(stripH / 2 - 4, (box.x1 - box.x0) / 9), 22, 62);
    const magY = box.y0 + magR + 4;
    const centres = endsMag.map((ev) => clamp(P(pt(xOfI(ev), 0)).x, box.x0 + magR + 4, box.x1 - magR - 4));
    if (centres.length === 2 && centres[1] - centres[0] < 2 * magR + 24) {
      const mid = (centres[0] + centres[1]) / 2;
      centres[0] = clamp(mid - magR - 12, box.x0 + magR + 4, box.x1 - magR - 4);
      centres[1] = clamp(mid + magR + 12, box.x0 + magR + 4, box.x1 - magR - 4);
    }
    const halfWin = spanN * sc.numbered;
    endsMag.forEach((ev, idx) => {
      const cxm = centres[idx];
      const pxPerUnit = (magR * 1.5) / Math.max(2 * halfWin, 1e-9);
      ctx.line(cxm - magR * 0.92, magY, cxm + magR * 0.92, magY, ink, { width: 1.6 });
      const stepMag = countT > 0 && (2 * halfWin) / sc.minor > 36 ? sc.numbered / 5 : sc.minor;
      const vFrom = Math.max(0, ev - halfWin), vTo = Math.min(sc.size, ev + halfWin);
      const nSteps = Math.min(60, Math.ceil((vTo - vFrom) / Math.max(stepMag, 1e-9)));
      for (let ii = 0; ii <= nSteps; ii++) {
        const v = vFrom + (ii * (vTo - vFrom)) / Math.max(nSteps, 1);
        const dx = (v - ev) * pxPerUnit;
        if (Math.abs(dx) > magR * 0.9) continue;
        const halfChord = Math.sqrt(Math.max(0, magR * magR - dx * dx));
        const isNum = Math.abs(v / sc.numbered - Math.round(v / sc.numbered)) < 1e-6;
        const tl = (isNum ? 0.62 : 0.4) * halfChord;
        ctx.line(cxm + dx, magY, cxm + dx, magY + tl, ink, { width: isNum ? 1.6 : 1.2 });
        if (isNum) ctx.textStr(formatLengthOf(sc, snapRuler(sc, v, 0, sc.size)), cxm + dx, magY + tl + 11, { size: 9 });
      }
      ctx.line(cxm, magY - magR * 0.8, cxm, magY + magR * 0.8, ink, { width: 2 });
      ctx.circle(cxm, magY, magR, "none", ink, 2);
      const sx2 = P(pt(xOfI(ev), 0)).x;
      ctx.line(cxm - magR * 0.6, magY + magR * 0.75, sx2 - 8, topEdgeY - 18, ink, { width: 1.2 });
      ctx.line(cxm + magR * 0.6, magY + magR * 0.75, sx2 + 8, topEdgeY - 18, ink, { width: 1.2 });
    });
  }
  const answerLines: string[] = boolVal(s.answerKey, false) ? [startV ? `Left end: ${formatLengthOf(sc, startV)} ${sc.system === "metric" ? "cm" : "in"} · Right end: ${formatLengthOf(sc, startV + lengthV)} ${sc.system === "metric" ? "cm" : "in"} · Length: ${formatLengthOf(sc, lengthV)} ${sc.system === "metric" ? "cm" : "in"}` : `Length: ${formatLengthOf(sc, lengthV)} ${sc.system === "metric" ? "cm" : "in"}`] : [];
  return answerLines;
};
// ================= Length Reading: caliper & micrometer =================
interface InstrInfo { leastCount: number; decimals: number; range: number; maxZero: number }
const CALIPER_TABLE: Record<string, { divisions: number; length: number; decimals: number }> = {
  "0.1": { divisions: 10, length: 9, decimals: 1 }, "0.05": { divisions: 20, length: 39, decimals: 2 }, "0.02": { divisions: 50, length: 49, decimals: 2 },
};
const toStepInstr = (n: number, step: number, decimals: number) => roundToPow(Math.sign(n) * Math.round(Math.abs(n) / step + 1e-6) * step, decimals);
const tidyZeroInstr = (info: InstrInfo, zero: number) => clamp(toStepInstr(zero, info.leastCount, info.decimals), -info.maxZero, info.maxZero);
const tidyReadingInstr = (info: InstrInfo, zero: number, reading: number) => clamp(toStepInstr(reading, info.leastCount, info.decimals), Math.max(0, zero), info.range);
const mmText = (n: number, decimals: number, signed = false) => `${n < 0 ? "−" : signed && n > 0 ? "+" : ""}${Math.abs(n).toFixed(decimals)} mm`;
function caliperInfoOf(lcKey: string): InstrInfo & { divisions: number; length: number; spacing: number; numberEvery: number } {
  const t = recGet(CALIPER_TABLE, lcKey, CALIPER_TABLE["0.05"]);
  const leastCount = Number(lcKey) || 0.05;
  return { leastCount, decimals: t.decimals, range: 150, maxZero: 0.5, divisions: t.divisions, length: t.length, spacing: t.length / t.divisions, numberEvery: Math.round(0.1 / leastCount) };
}
function jawObjectShape(ctx: Ctx, kind: string, left: number, right: number, cy: number, depth: number, P: (p: Pt) => Pt, ink: string, pal: StemFigurePalette) {
  const a = P(pt(left, cy)), b = P(pt(right, cy));
  const wpx = Math.abs(b.x - a.x);
  if (kind === "ball") {
    const c = P(pt((left + right) / 2, cy));
    ctx.circle(c.x, c.y, Math.max(2, wpx / 2), knockoutFill(pal), ink, 2);
  } else if (kind === "wire") {
    const above = depth * 0.8, below = depth * 0.8;
    const l2 = P(pt(left - depth * 2, cy - above)), r2p = P(pt(right + depth * 2, cy - above));
    const l3 = P(pt(left - depth * 2, cy + below)), r3 = P(pt(right + depth * 2, cy + below));
    ctx.line(l2.x, l2.y, r2p.x, r2p.y, ink, { width: 2 });
    ctx.line(l3.x, l3.y, r3.x, r3.y, ink, { width: 2 });
  } else if (kind === "cylinder") {
    const ry = Math.min((right - left) * 0.16, depth * 0.14);
    const t1 = P(pt(left, cy - depth / 2)), b1 = P(pt(right, cy + depth / 2));
    ctx.rect(t1.x, P(pt(left, cy - depth / 2 - ry)).y, Math.max(1, b1.x - t1.x), Math.max(1, P(pt(left, cy + depth / 2 + ry)).y - P(pt(left, cy - depth / 2 - ry)).y), knockoutFill(pal), ink, 2);
    for (const yy of [cy - depth / 2, cy + depth / 2]) {
      void yy;
    }
    ctx.line(a.x, P(pt(left, cy)).y, b.x, P(pt(right, cy)).y, ink, { width: 0 });
    void ry;
  } else if (kind === "block") {
    const t1 = P(pt(left, cy - depth / 2)), b1 = P(pt(right, cy + depth / 2));
    ctx.rect(t1.x, t1.y, Math.max(2, b1.x - t1.x), Math.max(2, b1.y - t1.y), knockoutFill(pal), ink, 2);
  }
  void a; void b;
}
function drawCaliperDraw(ctx: Ctx, area: Box2, reading: number, gap: number, info: ReturnType<typeof caliperInfoOf>, objKind: string, jawsLabel: string, printed: boolean, lcKey: string, pal: StemFigurePalette, withScales = true) {
  const ink = pal.ink;
  const FACE = 22, ZERO_IN = 5, TAIL = 15, PX = 4;
  const sliderLenMm = ZERO_IN + info.length + TAIL;
  const beamEndMm = FACE + 150 + 0.5 + sliderLenMm + 4;
  const widthI = (beamEndMm + gap) * PX;
  const yTip = 0, yTop = 11 * PX, yBeamTop = 14 * PX, yWindow = 15.5 * PX, yEdge = 26 * PX, yBeamBot = 30 * PX, yJawTip = 78 * PX;
  const objCy = 57 * PX, objDepth = 24 * PX;
  const faceX = FACE * PX;
  const sliderLeftX = (FACE + gap) * PX;
  const sliderRightX = sliderLeftX + sliderLenMm * PX;
  const xOf = (mm: number) => (FACE + ZERO_IN + mm) * PX;
  let shapeTop = yTop;
  if (objKind === "ball") shapeTop = objCy - ((sliderLeftX - faceX) / 2);
  else if (objKind === "block") shapeTop = objCy - objDepth / 2;
  else if (objKind === "cylinder") shapeTop = objCy - objDepth / 2 - Math.min((sliderLeftX - faceX) * 0.16, objDepth * 0.14);
  else if (objKind === "wire") shapeTop = objCy - objDepth * 0.8;
  const down = Math.max(0, 2 - shapeTop);
  const labelYI = Math.max(yJawTip, objKind === "none" ? 0 : objCy + (objKind === "ball" ? (sliderLeftX - faceX) / 2 : objDepth / 2)) + 22;
  const heightI = (jawsLabel && objKind !== "none" ? labelYI + 6 : Math.max(yJawTip, objKind === "none" ? 0 : objCy + objDepth / 2) + 4) + down;
  const fit = fitMapper([pt(0, 0), pt(widthI, heightI)], area, 6, 0);
  const P0 = fit.P; const k = fit.k;
  const P = (x: number, y: number): Pt => P0(pt(x, y + down));
  // Beam
  const beamA = P(8, yBeamTop), beamB = P(beamEndMm * PX, yBeamBot);
  ctx.rect(beamA.x, beamA.y, Math.max(2, beamB.x - beamA.x), Math.max(2, beamB.y - beamA.y), knockoutFill(pal), ink, 2);
  // Fixed jaw (left)
  ctx.polygon([P(faceX - 36, yTop), P(faceX, yTip), P(faceX, yJawTip), P(faceX - 14, yJawTip), P(faceX - 24, yBeamBot), P(faceX - 36, yBeamTop)], knockoutFill(pal), ink, 2.2);
  // Slider body + jaw
  ctx.polygon([P(sliderLeftX, yTip), P(sliderLeftX + 30, yTop), P(sliderRightX, yTop), P(sliderRightX, yBeamBot), P(sliderLeftX + 12, yBeamBot), P(sliderLeftX, yJawTip - 36), P(sliderLeftX, yJawTip)], knockoutFill(pal), ink, 2.2);
  const winA = P(sliderLeftX + 8, yWindow), winB = P(sliderRightX - 8, yEdge);
  ctx.rect(winA.x, winA.y, Math.max(2, winB.x - winA.x), Math.max(1, winB.y - winA.y), "none", ink, 1.6);
  // Depth rod
  const rodA = P(beamEndMm * PX, yBeamBot + 4), rodB = P((beamEndMm + gap) * PX, yBeamBot + 10);
  ctx.rect(rodA.x, rodA.y, Math.max(1, rodB.x - rodA.x), Math.max(1, rodB.y - rodA.y), "none", ink, 1.4);
  // Lock screw
  const screwC = P(sliderLeftX + (ZERO_IN + info.length * 0.5) * PX, yTop - 4);
  ctx.circle(screwC.x, screwC.y, clamp(10 * k, 3, 10), knockoutFill(pal), ink, 1.8);
  if (withScales) {
    const fontN = clamp(11 * k, 8, 12);
    const majorLen = 17 * k, medLen = 12 * k, minorLen = 8 * k;
    const mainEnd = Math.ceil((150 + info.length) / 10) * 10;
    for (let mm = 0; mm <= mainEnd; mm++) {
      const x = P(xOf(mm), yEdge);
      const len = mm % 10 === 0 ? majorLen : mm % 5 === 0 ? medLen : minorLen;
      ctx.line(x.x, x.y, x.x, x.y - len, ink, { width: mm % 10 === 0 ? 1.6 : 1.2 });
      if (mm % 10 === 0 && mm <= 150) ctx.textStr(String(mm), x.x, x.y - len - 5, { size: fontN });
    }
    const longLen = 16 * k, shortLen = 10 * k;
    for (let i = 0; i <= info.divisions; i++) {
      const x = P(xOf(reading + i * info.spacing), yEdge);
      const numberedSlide = i % info.numberEvery === 0;
      ctx.line(x.x, x.y, x.x, x.y + (numberedSlide ? longLen : shortLen), ink, { width: numberedSlide ? 1.6 : 1.2 });
      if (numberedSlide) ctx.textStr(String(i / info.numberEvery), x.x, x.y + longLen + fontN, { size: fontN });
    }
    const mainMark = Math.floor(reading + 1e-9);
    const kk = Math.round((reading - mainMark) / info.leastCount);
    const xa = P(xOf(reading + kk * info.spacing), yEdge);
    ctx.line(xa.x, xa.y - majorLen - 3, xa.x, xa.y + longLen + 3, ink, { width: 1.6 });
    if (printed) {
      const sp = P(sliderRightX - 16, (yWindow + yEdge) / 2);
      ctx.textStr(`${lcKey} mm`, sp.x, sp.y + fontN * 0.35, { size: clamp(9 * k, 7, 11) });
    }
  }
  if (objKind !== "none") jawObjectShape(ctx, objKind, faceX, sliderLeftX, objCy, objDepth, (p) => P(p.x, p.y), ink, pal);
  if (jawsLabel && objKind !== "none") {
    const lp = P((faceX + sliderLeftX) / 2, labelYI);
    ctx.textStr(jawsLabel, lp.x, lp.y, { size: clamp(13 * k, 9, 14) });
  }
}
function drawCaliperStrip(ctx: Ctx, area: Box2, reading: number, info: ReturnType<typeof caliperInfoOf>, printed: boolean, lcKey: string, pal: StemFigurePalette) {
  const ink = pal.ink;
  const x0w = reading - 3, x1w = reading + info.length + (printed ? 12 : 4);
  const midY = (area.y0 + area.y1) / 2;
  const X = (mm: number) => area.x0 + ((mm - x0w) / Math.max(x1w - x0w, 1e-9)) * (area.x1 - area.x0);
  ctx.rect(area.x0, area.y0, area.x1 - area.x0, area.y1 - area.y0, "none", ink, 1.8);
  ctx.line(area.x0, midY, area.x1, midY, ink, { width: 1.8 });
  const fontN = 10;
  for (let mm = Math.ceil(x0w); mm <= Math.floor(x1w); mm++) {
    const x = X(mm);
    const len = mm % 10 === 0 ? 16 : mm % 5 === 0 ? 11 : 7;
    ctx.line(x, midY, x, midY - len, ink, { width: mm % 10 === 0 ? 1.6 : 1.2 });
    if (mm % 10 === 0) ctx.textStr(String(mm), x, midY - len - 4, { size: fontN });
  }
  for (let i = 0; i <= info.divisions; i++) {
    const x = X(reading + i * info.spacing);
    const numberedSlide = i % info.numberEvery === 0;
    ctx.line(x, midY, x, midY + (numberedSlide ? 15 : 9), ink, { width: numberedSlide ? 1.6 : 1.2 });
    if (numberedSlide) ctx.textStr(String(i / info.numberEvery), x, midY + 15 + fontN, { size: fontN });
  }
  const mainMark = Math.floor(reading + 1e-9);
  const kk = Math.round((reading - mainMark) / info.leastCount);
  const xa = X(reading + kk * info.spacing);
  ctx.line(xa, midY - 18, xa, midY + 17, ink, { width: 1.8 });
  if (printed) ctx.textStr(`${lcKey} mm`, area.x1 - 6, midY + 24, { size: 9, anchor: "end" });
}
const MICROMETER_INFO_EST: InstrInfo = { leastCount: 0.001, decimals: 3, range: 25, maxZero: 0.05 };
const MICROMETER_INFO: InstrInfo = { leastCount: 0.01, decimals: 2, range: 25, maxZero: 0.05 };
function drawMicrometerDraw(ctx: Ctx, area: Box2, reading: number, gap: number, info: InstrInfo, objKind: string, jawsLabel: string, printed: boolean, pal: StemFigurePalette) {
  const ink = pal.ink;
  const PX = 6;
  const LEFT = -18, RIGHT = 43 + 25 + 0.05 + 41 + 1;
  const topMm = -17, botMm = 41;
  const widthI = (RIGHT - LEFT) * PX, heightI = (botMm + 1 - topMm) * PX;
  const fit = fitMapper([pt(0, 0), pt(widthI, heightI)], area, 6, 0);
  const P0 = fit.P; const k = fit.k;
  const X = (mm: number) => (mm - LEFT) * PX;
  const Y = (mm: number) => (mm - topMm) * PX;
  const P = (mx: number, my: number): Pt => P0(pt(X(mx), Y(my)));
  const axisY = Y(0);
  const edge = X(43 + reading);
  const face = X(gap);
  const anvilFace = X(0);
  // Frame (C centreline)
  const framePts = [P(-7, 2), P(-7, -9), P(28, -9), P(28, 20), P(18, 36), P(-16.5, 40), P(-16.5, 16), P(-7, 6)].map((p) => p);
  ctx.polyline(framePts, ink, { width: clamp(9 * k, 3, 10) });
  // Anvil + spindle
  const anvA = P(-3, -3.4), anvB = P(0, 3.4);
  ctx.rect(anvA.x, anvA.y, Math.max(2, anvB.x - anvA.x), Math.max(2, anvB.y - anvA.y), knockoutFill(pal), ink, 2);
  const spA = P(gap, -3.4), spB = P(gap + 9, 3.4);
  ctx.rect(spA.x, spA.y, Math.max(2, spB.x - spA.x), Math.max(2, spB.y - spA.y), knockoutFill(pal), ink, 2);
  // Sleeve barrel
  const slA = P(30, -4.6), slB = P(43 + reading, 4.6);
  ctx.rect(slA.x, slA.y, Math.max(2, slB.x - slA.x), Math.max(2, slB.y - slA.y), knockoutFill(pal), ink, 2);
  // Thimble (tapered)
  const thA = P(43 + reading, -8.9), thB = P(43 + reading + 27, -8.9), thC = P(43 + reading + 27, 8.9), thD = P(43 + reading, 8.9);
  ctx.polygon([thA, thB, thC, thD], knockoutFill(pal), ink, 2);
  // Ratchet
  const ra = P(43 + reading + 29, -5.6), rb = P(43 + reading + 41, 5.6);
  ctx.rect(ra.x, ra.y, Math.max(2, rb.x - ra.x), Math.max(2, rb.y - ra.y), knockoutFill(pal), ink, 2);
  const fontN = clamp(11 * k, 8, 12);
  // Sleeve marks
  const sleeveTopY = slA.y;
  for (let mv = 0; mv <= Math.floor(reading); mv++) {
    const x = P(43 + mv, 0).x;
    ctx.line(x, sleeveTopY + 4, x, sleeveTopY - 8 * k - 2, ink, { width: 1.3 });
    if (mv % 5 === 0) ctx.textStr(String(mv), x, sleeveTopY - 8 * k - 4, { size: fontN });
  }
  for (let mv = 0.5; mv <= reading; mv += 1) {
    const x = P(43 + mv, 0).x;
    ctx.line(x, slB.y - 4, x, slB.y + 6 * k + 2, ink, { width: 1.3 });
  }
  // Datum line
  ctx.line(slA.x, axisY - 4, P(43 + reading + 27, 0).x, axisY - 4, ink, { width: 1.4 });
  // Thimble marks
  const turned = (((reading % 0.5) + 0.5) % 0.5) / 0.01;
  const thimbleLenPx = 27 * PX * k;
  for (let j = 0; j < 50; j++) {
    let turns = (j - turned) / 50;
    turns -= Math.round(turns);
    const ang = turns * 2 * Math.PI;
    if (Math.abs(ang) > (85 * Math.PI) / 180) continue;
    const order = (((j - turned) % 50) + 50) % 50;
    const x = edge + (order / 50) * thimbleLenPx;
    const yOff = Math.sin(ang) * 8.9 * PX * k;
    const tickLen = (6 + 12 * (1 - Math.abs(ang) / ((85 * Math.PI) / 180))) * k + 3;
    const y1 = axisY + yOff * 0.55;
    ctx.line(x, y1, x, y1 + (yOff >= 0 ? tickLen : -tickLen) * 0.4, ink, { width: 1.2 });
    if (j % 5 === 0) ctx.textStr(String(j), clamp(x, area.x0 + 8, area.x1 - 8), axisY + 8.9 * PX * k + 12, { size: fontN });
  }
  if (printed) {
    const sp = P(43 + reading * 0.4, -9);
    ctx.textStr(`${plainNum(info.leastCount)} mm`, sp.x, sp.y - 4, { size: clamp(9 * k, 7, 11) });
  }
  if (objKind !== "none") jawObjectShape(ctx, objKind, anvilFace, face, axisY / Math.max(k, 1e-9), 14 * PX, (p) => P0(pt(p.x, p.y)), ink, pal);
  if (jawsLabel && objKind !== "none") {
    const lp = P(gap / 2, -4);
    ctx.textStr(jawsLabel, lp.x, lp.y - 6, { size: clamp(12 * k, 9, 13) });
  }
  void axisY;
}
function drawMicrometerStrip(ctx: Ctx, area: Box2, reading: number, info: InstrInfo, pal: StemFigurePalette) {
  const ink = pal.ink;
  const midY = (area.y0 + area.y1) / 2;
  const edgeX = area.x0 + (area.x1 - area.x0) * 0.42;
  ctx.rect(area.x0, area.y0, area.x1 - area.x0, area.y1 - area.y0, "none", ink, 1.8);
  ctx.line(area.x0, midY, area.x1, midY, ink, { width: 1.8 });
  const fontN = 10;
  const pxPerMm = (edgeX - area.x0) / 3.5;
  for (let mv = Math.max(0, Math.floor(reading - 3)); mv <= Math.floor(reading); mv++) {
    const x = edgeX - (reading - mv) * pxPerMm;
    if (x < area.x0 + 2) continue;
    ctx.line(x, midY, x, midY - 14, ink, { width: 1.4 });
    if (mv % 5 === 0 || mv === Math.floor(reading)) ctx.textStr(String(mv), x, midY - 17, { size: fontN });
  }
  const lastHalf = Math.floor(reading / 0.5) * 0.5;
  const xHalf = edgeX - (reading - lastHalf) * pxPerMm;
  ctx.line(xHalf, midY, xHalf, midY + 12, ink, { width: 1.4 });
  const turned = (((reading % 0.5) + 0.5) % 0.5) / 0.01;
  const pxPerMark = 14;
  for (let j = 0; j < 50; j++) {
    let turns = (j - turned) / 50;
    turns -= Math.round(turns);
    const ang = turns * 2 * Math.PI;
    if (Math.abs(ang) > (85 * Math.PI) / 180) continue;
    const order = (((j - turned) % 50) + 50) % 50;
    const x = edgeX + order * pxPerMark * 0.35;
    if (x > area.x1 - 4) continue;
    const yOff = Math.sin(ang) * 16;
    ctx.line(x, midY + yOff * 0.4, x, midY + yOff * 0.4 + (yOff >= 0 ? 8 : -8), ink, { width: 1.3 });
    if (j % 5 === 0) ctx.textStr(String(j), x, midY + 26, { size: fontN });
  }
  const kTone = Math.round(turned);
  const orderK = (((kTone - turned) % 50) + 50) % 50;
  const xa = edgeX + orderK * pxPerMark * 0.35;
  ctx.line(xa, midY - 16, xa, midY + 16, ink, { width: 1.8 });
  void info;
}
const lengthRender: Render = (s, W, H, pal) => {
  const d = lengthDefaults;
  const instrument = oneOf(s.instrument, ["ruler", "caliper", "micrometer"], "ruler");
  const title = getTitle(s, d);
  const ctx = new Ctx(W, H, pal);
  if (instrument === "ruler") {
    const answerCount = boolVal(s.answerKey, false) ? 1 : 0;
    const box = frameBox(W, H, title, answerCount);
    drawTitle(ctx, title, W);
    const lines = rulerRenderPart(ctx, s, d, box, pal);
    if (lines.length) drawAnswerLines(ctx, lines, W, H);
    return ctx.str();
  }
  const jaws = oneOf(s.jaws, ["none", "block", "cylinder", "ball", "wire"], "block");
  const jawsLabel = strVal(s.jawsLabel, "", 12);
  if (instrument === "caliper") {
    const lcKey = oneOf(s.leastCount, ["0.1", "0.05", "0.02"], "0.05");
    const info = caliperInfoOf(lcKey);
    const zero = tidyZeroInstr(info, num(s.caliperZero, 0, -0.5, 0.5));
    const reading = tidyReadingInstr(info, zero, num(s.caliper, 23.45, 0, 150));
    const gap = Math.max(0, reading - zero);
    const corrected = roundToPow(reading - zero, info.decimals);
    const answerLines: string[] = boolVal(s.answerKey, false) ? [`Reading: ${mmText(reading, info.decimals)}${zero ? `, zero error: ${mmText(zero, info.decimals, true)}` : ""}`, ...(zero ? [`Corrected reading: ${mmText(corrected, info.decimals)}`] : [])] : [];
    const box = frameBox(W, H, title, Math.min(answerLines.length, 4));
    drawTitle(ctx, title, W);
    const closeUp = oneOf(s.closeUp, ["both", "magnifier", "whole"], "both");
    const stripH = closeUp !== "whole" ? 74 : 0;
    const showTwin = zero !== 0 && boolVal(s.closed, true);
    const twinH = showTwin ? 84 : 0;
    const printed = boolVal(s.printed, true);
    let cursorY = box.y0;
    if (stripH) {
      drawCaliperStrip(ctx, { x0: box.x0 + 8, y0: cursorY, x1: box.x1 - 8, y1: cursorY + stripH - 8 }, reading, info, printed, lcKey, pal);
      cursorY += stripH;
    }
    if (closeUp !== "magnifier") {
      const mainArea: Box2 = { x0: box.x0, y0: cursorY, x1: box.x1, y1: box.y1 - twinH };
      drawCaliperDraw(ctx, mainArea, reading, gap, info, jaws, jawsLabel, printed, lcKey, pal);
    }
    if (showTwin) drawCaliperDraw(ctx, { x0: box.x0, y0: box.y1 - twinH, x1: box.x1, y1: box.y1 }, zero, 0, info, "none", "", printed, lcKey, pal);
    if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
    return ctx.str();
  }
  // micrometer
  const info: InstrInfo = oneOf(s.micrometerRead, ["estimate", "mark"], "estimate") === "estimate" ? MICROMETER_INFO_EST : MICROMETER_INFO;
  const zero = tidyZeroInstr(info, num(s.micrometerZero, 0, -0.05, 0.05));
  const reading = tidyReadingInstr(info, zero, num(s.micrometer, 7.38, 0, 25));
  const gap = Math.max(0, reading - zero);
  const corrected = roundToPow(reading - zero, info.decimals);
  const answerLines: string[] = boolVal(s.answerKey, false) ? [`Reading: ${mmText(reading, info.decimals)}${zero ? `, zero error: ${mmText(zero, info.decimals, true)}` : ""}`, ...(zero ? [`Corrected reading: ${mmText(corrected, info.decimals)}`] : [])] : [];
  const box = frameBox(W, H, title, Math.min(answerLines.length, 4));
  drawTitle(ctx, title, W);
  const closeUp = oneOf(s.closeUp, ["both", "magnifier", "whole"], "both");
  const stripH = closeUp !== "whole" ? 74 : 0;
  const showTwin = zero !== 0 && boolVal(s.closed, true);
  const twinH = showTwin ? 84 : 0;
  const printed = boolVal(s.printed, true);
  let cursorY = box.y0;
  if (stripH) {
    drawMicrometerStrip(ctx, { x0: box.x0 + 8, y0: cursorY, x1: box.x1 - 8, y1: cursorY + stripH - 8 }, reading, info, pal);
    cursorY += stripH;
  }
  if (closeUp !== "magnifier") {
    drawMicrometerDraw(ctx, { x0: box.x0, y0: cursorY, x1: box.x1, y1: box.y1 - twinH }, reading, gap, info, jaws, jawsLabel, printed, pal);
  }
  if (showTwin) drawMicrometerDraw(ctx, { x0: box.x0, y0: box.y1 - twinH, x1: box.x1, y1: box.y1 }, zero, 0, info, "none", "", printed, pal);
  if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
  return ctx.str();
};

// ================= Waves =================
const waveDefaults: Record<string, unknown> = {
  wave: "transverse", xAxis: "distance", amplitude: 3, wavelength: 4, period: 2, cycles: 2,
  wavelengthMark: true, wavelengthLabel: { mode: "text", text: "lambda" }, periodLabel: { mode: "text", text: "T" },
  amplitudeMark: true, amplitudeLabel: { mode: "text", text: "A" },
  crestLabel: { mode: "none", text: "crest" }, troughLabel: { mode: "none", text: "trough" },
  compressionLabel: { mode: "none", text: "compression" }, rarefactionLabel: { mode: "none", text: "rarefaction" },
  axes: true, gridlines: true, xFit: true, yFit: true, color: false,
  xFrom: "0", xTo: "8", xStep: "0.5", xEvery: 2, yFrom: "-5", yTo: "5", yStep: "1", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Distance (m)", xTitleMode: "text", yTitle: "Displacement (cm)", yTitleMode: "text",
  xLabel: "x", xLabelMode: "none", yLabel: "y", yLabelMode: "none",
  xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none", minor: 0,
};
function plainLbl(s: S, d: Record<string, unknown>, key: string, max = 120): Lbl {
  if (isObj(s[key]) || isObj(d[key])) return topLbl(s, d, key, max);
  const fb = lblFallback(d, key);
  const mode = oneOf(s[`${key}Mode`], MODES, fb.mode);
  const text = typeof s[key] === "string" ? (s[key] as string).slice(0, max) : fb.text;
  return { mode, text };
}
function fitWaveX(end: number, repeat: number) {
  let best = { step: 1, blocks: Math.max(1, Math.ceil(end)), score: Infinity };
  const e0 = Math.floor(Math.log10(Math.max(end / 16, 1e-9)));
  for (let e = e0 - 2; e <= e0 + 2; e++) for (const mm of [1, 2, 2.5, 5]) {
    const step = Number((mm * 10 ** e).toPrecision(12));
    if (!(step > 0)) continue;
    const exact = end / step;
    const blocks = Math.ceil(exact - 1e-9);
    if (blocks < 6 || blocks > 32 || repeat / step < 2) continue;
    const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
    const score = 0.3 * Math.abs(blocks - 16) + (whole(repeat / step) ? 0 : 10) + (whole(repeat / step / 4) ? 0 : 1) + (whole(exact) ? 0 : 3) + (mm === 2.5 ? 1 : 0);
    if (score < best.score) best = { step, blocks, score };
  }
  return best;
}
function fitWaveY(amplitude: number) {
  let best = { step: amplitude / 3 || 1, score: Infinity };
  const e0 = Math.floor(Math.log10(Math.max(amplitude / 3.5, 1e-9)));
  for (let e = e0 - 2; e <= e0 + 2; e++) for (const mm of [1, 2, 2.5, 5]) {
    const step = Number((mm * 10 ** e).toPrecision(12));
    if (!(step > 0)) continue;
    const av = amplitude / step;
    if (av < 1.5 || av > 6) continue;
    const whole = Math.abs(av - Math.round(av)) < 1e-9;
    const score = 0.5 * Math.abs(av - 3.5) + (whole ? 0 : 4) + (mm === 2.5 ? 1 : 0);
    if (score < best.score) best = { step, score };
  }
  const half = Math.max(1, Math.ceil(amplitude / best.step + 1 - 1e-9));
  return { step: best.step, half };
}
function waveRangeAxis(raw: unknown, fb: number): number {
  const v = typeof raw === "string" ? Number(raw) : typeof raw === "number" ? raw : NaN;
  return Number.isFinite(v) ? v : fb;
}
const wavesRender: Render = (s, W, H, pal) => {
  const d = waveDefaults;
  const kind = oneOf(s.wave, ["transverse", "longitudinal", "both"], "transverse");
  const transverse = kind !== "longitudinal";
  const longitudinal = kind !== "transverse";
  const xAxisKind = oneOf(s.xAxis, ["distance", "time"], "distance");
  const isTime = transverse && xAxisKind === "time";
  const amplitude = num(s.amplitude, 3, 0.001, 100000);
  const wavelength = num(s.wavelength, 4, 0.001, 100000);
  const period = num(s.period, 2, 0.001, 100000);
  const repeat = isTime ? period : wavelength;
  const cycles = Math.round(num(s.cycles, 2, 0.5, 8) * 2) / 2;
  const endX = cycles * repeat;
  const axesOn = boolVal(s.axes, true);
  const useColor = boolVal(s.color, false);
  const paint = useColor ? seriesPaint(pal, 0) : pal.ink;
  const title = getTitle(s, d);
  const box = frameBox(W, H, title, 0);
  // Fitted ranges
  const fx = fitWaveX(endX, repeat);
  const fy = fitWaveY(amplitude);
  const fittedX = { from: 0, to: fx.blocks * fx.step, step: fx.step };
  const fittedY = { from: -fy.half * fy.step, to: fy.half * fy.step, step: fy.step };
  const manX = (() => {
    const from = waveRangeAxis(s.xFrom, 0), to = waveRangeAxis(s.xTo, 8), step = waveRangeAxis(s.xStep, 0.5);
    if (!(to > from) || !(step > 0)) return fittedX;
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return { from, to: from + blocks * step, step };
  })();
  const manY = (() => {
    const from = waveRangeAxis(s.yFrom, -5), to = waveRangeAxis(s.yTo, 5), step = waveRangeAxis(s.yStep, 1);
    if (!(to > from) || !(step > 0)) return fittedY;
    const blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    const mid = (from + to) / 2;
    const lo = mid - (blocks * step) / 2;
    return { from: lo, to: lo + blocks * step, step };
  })();
  const xr = boolVal(s.xFit, true) ? fittedX : manX;
  const yr = boolVal(s.yFit, true) ? fittedY : manY;
  const innerH = box.y1 - box.y0;
  const bandH = longitudinal ? clamp(innerH * (transverse ? 0.2 : 0.5), 30, 90) : 0;
  const bandBox: Box2 = longitudinal ? { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y0 + bandH } : { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y0 };
  const panelSub: Box2 = transverse || axesOn
    ? { x0: box.x0, y0: longitudinal && transverse ? box.y0 + bandH + 14 : bandH > 0 && !transverse ? box.y0 + bandH + 14 : box.y0, x1: box.x1, y1: box.y1 }
    : { x0: box.x0, y0: box.y1, x1: box.x1, y1: box.y1 };
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 13;
  let pixOf: (p: Pt) => Pt;
  let plotX0 = panelSub.x0 + 34, plotX1 = panelSub.x1 - 30;
  let restY = (panelSub.y0 + panelSub.y1) / 2;
  let crestPxY = restY - 30;
  const crestsD: number[] = [], troughsD: number[] = [];
  for (let x = 0.25 * repeat; x <= endX + 1e-9; x += repeat) crestsD.push(x);
  for (let x = 0.75 * repeat; x <= endX + 1e-9; x += repeat) troughsD.push(x);
  if (axesOn && (transverse || longitudinal)) {
    const axBox: AxisBox = { x0: xr.from, x1: xr.to, y0: yr.from, y1: yr.to, xStep: xr.step, yStep: yr.step };
    const panel = new GPanel(panelSub, axBox, pal, {
      numeric: true, gridlines: boolVal(s.gridlines, true),
      xEvery: clamp(Math.round(num(s.xEvery, 2, 0, 10)), 0, 10),
      yEvery: clamp(Math.round(num(s.yEvery, 1, 0, 10)), 0, 10),
      xTitle: plainLbl(s, d, "xTitle"), yTitle: plainLbl(s, d, "yTitle"),
    });
    pixOf = (p) => panel.pix(p);
    plotX0 = panel.sub.x0 + panel.L; plotX1 = panel.plotX1;
    restY = panel.pix({ x: xr.from, y: 0 }).y;
    crestPxY = panel.pix({ x: 0, y: amplitude }).y;
    if (transverse) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 160; i++) {
        const x = (endX * i) / 160;
        pts.push({ x, y: amplitude * Math.sin((2 * Math.PI * x) / repeat) });
      }
      panel.polyline(pts, paint, { width: 2.6 });
    }
    ctx.out.push(panel.finish());
  } else {
    // No axes: plain wave about a dashed rest line.
    plotX0 = panelSub.x0 + 30; plotX1 = panelSub.x1 - 24;
    restY = (panelSub.y0 + panelSub.y1) / 2;
    const ampPx = Math.max(14, (panelSub.y1 - panelSub.y0) * 0.32);
    crestPxY = restY - ampPx;
    pixOf = (p) => pt(plotX0 + (p.x / Math.max(endX, 1e-9)) * (plotX1 - plotX0), restY - (p.y / Math.max(amplitude, 1e-9)) * ampPx);
    if (transverse) {
      ctx.line(plotX0, restY, plotX1, restY, ink, { width: 1.6, dash: "8 6" });
      const pts: Pt[] = [];
      for (let i = 0; i <= 160; i++) {
        const x = (endX * i) / 160;
        pts.push(pixOf({ x, y: amplitude * Math.sin((2 * Math.PI * x) / repeat) }));
      }
      ctx.polyline(pts, paint, { width: 2.6 });
    }
  }
  // Longitudinal band
  if (longitudinal) {
    const bY0 = bandBox.y0 + 6, bY1 = bandBox.y1 - 6;
    const bX0 = plotX0, bX1 = plotX1;
    const spacingPx = clamp((bX1 - bX0) / 55, 7, 15);
    let bx = bX0;
    let guard = 0;
    while (bx <= bX1 && guard++ < 400) {
      ctx.line(bx, bY0, bx, bY1, paint, { width: 1.8 });
      const xData = endX > 0 ? ((bx - bX0) / Math.max(bX1 - bX0, 1)) * endX : 0;
      const stepF = 1 - 0.65 * Math.cos(2 * Math.PI * (xData / repeat - 0.25));
      bx += clamp(spacingPx * stepF, spacingPx * 0.3, spacingPx * 1.9);
    }
    const compLbl = topLbl(s, d, "compressionLabel");
    const rareLbl = topLbl(s, d, "rarefactionLabel");
    if (shows(compLbl) && crestsD.length) {
      const cxp = pixOf({ x: crestsD[0], y: 0 }).x;
      ctx.textLbl(compLbl, clamp(cxp, bX0 + 30, bX1 - 30), bY0 - 4, { size: font });
    }
    if (shows(rareLbl) && troughsD.length) {
      const rxp = pixOf({ x: troughsD[0], y: 0 }).x;
      ctx.textLbl(rareLbl, clamp(rxp, bX0 + 30, bX1 - 30), bY0 - 4, { size: font });
    }
  }
  // Marks on the transverse wave
  if (transverse) {
    const crestLbl = topLbl(s, d, "crestLabel");
    const troughLbl = topLbl(s, d, "troughLabel");
    interface Span { from: number; to: number; side: "above" | "below"; over: "peaks" | "rest" }
    let span: Span | null = null;
    if (boolVal(s.wavelengthMark, true) && cycles >= 1) {
      if (crestsD.length >= (shows(crestLbl) ? 3 : 2)) span = { from: crestsD[0], to: crestsD[1], side: "above", over: "peaks" };
      else if (troughsD.length >= (shows(troughLbl) ? 3 : 2)) span = { from: troughsD[0], to: troughsD[1], side: "below", over: "peaks" };
      else if (crestsD.length >= 2) span = { from: crestsD[0], to: crestsD[1], side: "above", over: "peaks" };
      else span = { from: 0, to: repeat, side: "above", over: "rest" };
    }
    const freePeak = (xs: number[], side: "above" | "below") => {
      for (let i = xs.length - 1; i >= 0; i--) {
        if (span && span.side === side && span.over === "peaks" && (xs[i] === span.from || xs[i] === span.to)) continue;
        return xs[i];
      }
      return xs.length ? xs[xs.length - 1] : null;
    };
    const crestAt = shows(crestLbl) ? freePeak(crestsD, "above") : null;
    const troughAt = shows(troughLbl) ? freePeak(troughsD, "below") : null;
    if (span) {
      const lbl = isTime ? topLbl(s, d, "periodLabel") : topLbl(s, d, "wavelengthLabel");
      const pA = pixOf({ x: span.from, y: span.over === "peaks" ? (span.side === "above" ? amplitude : -amplitude) : 0 });
      const pB = pixOf({ x: span.to, y: span.over === "peaks" ? (span.side === "above" ? amplitude : -amplitude) : 0 });
      if (span.side === "above") {
        const my = Math.max(panelSub.y0 + 12, pA.y - 18);
        ctx.line(pA.x, pA.y - 2, pA.x, my + 5, ink, { width: 1.3 });
        ctx.line(pB.x, pB.y - 2, pB.x, my + 5, ink, { width: 1.3 });
        ctx.dim(pA.x, my, pB.x, my, ink);
        ctx.textLbl(lbl, (pA.x + pB.x) / 2, my - 5, { size: font });
      } else {
        const my = Math.min(panelSub.y1 - 12, pA.y + 18);
        ctx.line(pA.x, pA.y + 2, pA.x, my - 5, ink, { width: 1.3 });
        ctx.line(pB.x, pB.y + 2, pB.x, my - 5, ink, { width: 1.3 });
        ctx.dim(pA.x, my, pB.x, my, ink);
        ctx.textLbl(lbl, (pA.x + pB.x) / 2, my + font + 4, { size: font });
      }
    }
    if (boolVal(s.amplitudeMark, true)) {
      const crestX = crestsD.find((x) => x !== crestAt) ?? crestsD[0];
      const ampLbl = topLbl(s, d, "amplitudeLabel");
      if (crestX !== undefined) {
        const cp = pixOf({ x: crestX, y: amplitude });
        const dx2 = cp.x + 16;
        ctx.line(cp.x + 3, cp.y, dx2 + 5, cp.y, ink, { width: 1.3 });
        ctx.dim(dx2, restY, dx2, cp.y, ink);
        ctx.textLbl(ampLbl, dx2 + (dx2 > panelSub.x1 - 44 ? -26 : 14), (restY + cp.y) / 2 + font * 0.35, { size: font, anchor: dx2 > panelSub.x1 - 44 ? "end" : "start" });
      }
    }
    if (crestAt !== null && crestAt !== undefined) {
      const cp = pixOf({ x: crestAt, y: amplitude });
      ctx.textLbl(crestLbl, cp.x, cp.y - 7, { size: font });
    }
    if (troughAt !== null && troughAt !== undefined) {
      const tp = pixOf({ x: troughAt, y: -amplitude });
      ctx.textLbl(troughLbl, tp.x, tp.y + font + 5, { size: font });
    }
    void crestPxY;
  }
  return ctx.str();
};

// ================= Circuit Diagram =================
const circuitDefaults: Record<string, unknown> = {
  arrangement: "series",
  loads: [
    { kind: "resistor", name: { mode: "text", text: "" }, value: { mode: "text", text: "2 Omega" } },
    { kind: "resistor", name: { mode: "text", text: "" }, value: { mode: "text", text: "4 Omega" } },
    { kind: "resistor", name: { mode: "text", text: "" }, value: { mode: "text", text: "6 Omega" } },
  ],
  source: "battery", sourceName: { mode: "none", text: "epsilon" }, sourceValue: { mode: "text", text: "12 V" },
  switch: "none", ammeter: false, ammeterLabel: { mode: "none", text: "0.5 A" },
  voltmeter: "none", voltmeterLabel: { mode: "none", text: "6 V" },
  symbols: "us", polarity: false, title: { mode: "none", text: "" }, mirror: false, color: false,
};
interface CPart { kind: string; cells: number; open: boolean; name: Lbl; value: Lbl; voltmeter: Lbl | null; loadIdx: number }
const circuitRender: Render = (s, W, H, pal) => {
  const d = circuitDefaults;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const symbols = oneOf(s.symbols, ["us", "iec"], "us");
  const title = topLbl(s, d, "title", 120);
  const box0 = frameBox(W, H, title, 0);
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 13;
  const rawLoads: Record<string, unknown>[] = Array.isArray(s.loads) && s.loads.length ? listVal(s.loads, 4) : ((d.loads as Record<string, unknown>[]) ?? []);
  interface LoadRow { kind: string; name: Lbl; value: Lbl }
  const loads: LoadRow[] = rawLoads.map((r) => ({
    kind: oneOf(r.kind, ["resistor", "bulb"], "resistor"),
    name: itemLbl(r, "name", { mode: "text", text: "" }), value: itemLbl(r, "value", { mode: "text", text: "4 Omega" }),
  }));
  if (!loads.length) loads.push({ kind: "resistor", name: { mode: "text", text: "" }, value: { mode: "text", text: "4 Omega" } });
  // Automatic names R1/R2... counted per kind among unnamed loads.
  const autoCount = new Map<string, number>();
  loads.forEach((l) => { if (!l.name.text.trim()) autoCount.set(l.kind, (autoCount.get(l.kind) ?? 0) + 1); });
  const seenKind = new Map<string, number>();
  const loadParts: CPart[] = loads.map((l, i) => {
    const auto = !l.name.text.trim();
    let name = l.name;
    if (auto) {
      const n = (seenKind.get(l.kind) ?? 0) + 1; seenKind.set(l.kind, n);
      const prefix = l.kind === "bulb" ? "L" : "R";
      const total = autoCount.get(l.kind) ?? 1;
      name = { mode: l.name.mode, text: total > 1 ? `${prefix}_${n}` : prefix };
    }
    return { kind: l.kind, cells: 1, open: false, name, value: l.value, voltmeter: null, loadIdx: i };
  });
  const sourcePart: CPart = {
    kind: "battery", cells: oneOf(s.source, ["cell", "battery"], "battery") === "battery" ? 2 : 1, open: false,
    name: topLbl(s, d, "sourceName"), value: topLbl(s, d, "sourceValue"), voltmeter: null, loadIdx: -1,
  };
  const switchKind = oneOf(s.switch, ["none", "closed", "open"], "none");
  const switchPart: CPart | null = switchKind === "none" ? null : { kind: "switch", cells: 1, open: switchKind === "open", name: { mode: "none", text: "S" }, value: { mode: "none", text: "" }, voltmeter: null, loadIdx: -2 };
  const ammeterPart: CPart | null = boolVal(s.ammeter, false) ? { kind: "ammeter", cells: 1, open: false, name: { mode: "none", text: "A" }, value: topLbl(s, d, "ammeterLabel"), voltmeter: null, loadIdx: -3 } : null;
  const vmPlace = oneOf(s.voltmeter, ["none", "source", "1", "2", "3", "4"], "none");
  if (vmPlace === "source") sourcePart.voltmeter = topLbl(s, d, "voltmeterLabel");
  else if (vmPlace !== "none") {
    const idx = Number(vmPlace) - 1;
    if (loadParts[idx]) loadParts[idx].voltmeter = topLbl(s, d, "voltmeterLabel");
  }
  const arrangement = oneOf(s.arrangement, ["series", "parallel"], "series");
  const parallelMode = arrangement === "parallel" && loadParts.length > 1;
  const f = clamp(Math.min((box0.x1 - box0.x0) / 640, (box0.y1 - box0.y0) / 420), 0.35, 1.15);
  const kSym = f;
  const halfOf = (p: CPart) => (p.kind === "battery" ? (p.cells === 2 ? 15 : 5) : p.kind === "resistor" ? 22 : p.kind === "bulb" ? 15 : p.kind === "switch" ? 17 : 15) * kSym;
  const halfHOf = (p: CPart) => (p.kind === "battery" ? 17 : p.kind === "resistor" ? (symbols === "iec" ? 8 : 9) : p.kind === "bulb" ? 15 : p.kind === "switch" ? (p.open ? 18 : 4) : 15) * kSym;
  const partPaint = (p: CPart) => (useColor ? seriesPaint(pal, p.loadIdx >= 0 ? p.loadIdx : p.kind === "battery" ? 5 : 4) : ink);
  const drawSymbol = (p: CPart, centre: Pt, angleDeg: number) => {
    const paint = partPaint(p);
    const rad = (angleDeg * Math.PI) / 180;
    const u: Pt = { x: Math.cos(rad), y: Math.sin(rad) };
    const perp: Pt = { x: -u.y, y: u.x };
    const L = (dx: number, dy: number): Pt => pt(centre.x + (u.x * dx + perp.x * dy) * kSym, centre.y + (u.y * dx + perp.y * dy) * kSym);
    if (p.kind === "resistor") {
      if (symbols === "iec") {
        const a = L(-20, -8), b = L(20, 8);
        ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y), knockoutFill(pal), paint, 2.2);
        // For rotated parts the axis-aligned rect above is wrong; redraw as polygon:
        ctx.polygon([L(-20, -8), L(20, -8), L(20, 8), L(-20, 8)], knockoutFill(pal), paint, 2.2);
      } else {
        const xs = [-22, -18.3, -11, -3.7, 3.7, 11, 18.3, 22];
        const pts = xs.map((x, i) => L(x, i === 0 || i === xs.length - 1 ? 0 : i % 2 ? -8 : 8));
        ctx.polyline(pts, paint, { width: 2.2 });
      }
    } else if (p.kind === "bulb") {
      ctx.circle(centre.x, centre.y, 15 * kSym, knockoutFill(pal), paint, 2.2);
      if (symbols === "us") {
        const pts: Pt[] = [L(-15, 0), L(-6, 0)];
        for (let i = 1; i < 16; i++) {
          const t = i / 16;
          pts.push(L(-6 + 12 * t, -13 * Math.sin(Math.PI * t)));
        }
        pts.push(L(15, 0));
        ctx.polyline(pts, paint, { width: 1.8 });
      } else {
        ctx.line(L(-10.6, -10.6).x, L(-10.6, -10.6).y, L(10.6, 10.6).x, L(10.6, 10.6).y, paint, { width: 1.8 });
        ctx.line(L(-10.6, 10.6).x, L(-10.6, 10.6).y, L(10.6, -10.6).x, L(10.6, -10.6).y, paint, { width: 1.8 });
      }
    } else if (p.kind === "battery") {
      const plates: [number, boolean][] = p.cells === 2 ? [[-15, false], [-5, true], [5, false], [15, true]] : [[-5, false], [5, true]];
      for (const [px, long] of plates) {
        const a = L(px, long ? -17 : -8.5), b = L(px, long ? 17 : 8.5);
        ctx.line(a.x, a.y, b.x, b.y, paint, { width: (long ? 2.2 : 5) * Math.max(kSym, 0.6) });
      }
      if (p.cells === 2) { const a = L(-5, 0), b = L(5, 0); ctx.line(a.x, a.y, b.x, b.y, paint, { width: 2.2 }); }
      if (boolVal(s.polarity, false)) {
        const plusP = L(15 + 9, -10), minusP = L(-15 - 9, -10);
        ctx.textStr("+", plusP.x, plusP.y + 5, { size: 14 });
        ctx.textStr("−", minusP.x, minusP.y + 5, { size: 14 });
      }
    } else if (p.kind === "switch") {
      const a = L(-17, 0), b = p.open ? L(13, -17) : L(17, 0);
      ctx.line(a.x, a.y, b.x, b.y, paint, { width: 2.2 });
      for (const tx of [-17, 17]) {
        const c = L(tx, 0);
        ctx.circle(c.x, c.y, 3.2 * kSym + 1, knockoutFill(pal), paint, 2);
      }
    } else if (p.kind === "ammeter") {
      ctx.circle(centre.x, centre.y, 15 * kSym, knockoutFill(pal), paint, 2.2);
      ctx.textStr("A", centre.x, centre.y + font * 0.35, { size: font + 1 });
    }
    return { u, perp };
  };
  const drawPartLabels = (p: CPart, centre: Pt, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const u: Pt = { x: Math.cos(rad), y: Math.sin(rad) };
    const perp: Pt = { x: -u.y, y: u.x };
    const hh = halfHOf(p);
    const nameC = pt(centre.x - perp.x * (hh + 13), centre.y - perp.y * (hh + 13));
    const valC = pt(centre.x + perp.x * (hh + 13), centre.y + perp.y * (hh + 13));
    if (shows(p.name)) ctx.textLbl(p.name, nameC.x, nameC.y + font * 0.35, { size: font });
    if (shows(p.value)) ctx.textLbl(p.value, valC.x, valC.y + font * 0.35, { size: font });
    if (p.voltmeter && shows(p.voltmeter)) {
      const mc = pt(centre.x - perp.x * (hh + 42 * kSym + 14), centre.y - perp.y * (hh + 42 * kSym + 14));
      ctx.circle(mc.x, mc.y, 16 * kSym + 3, knockoutFill(pal), ink, 2);
      ctx.textStr("V", mc.x, mc.y + font * 0.35, { size: font });
      const e1 = pt(centre.x - u.x * halfOf(p), centre.y - u.y * halfOf(p));
      const e2 = pt(centre.x + u.x * halfOf(p), centre.y + u.y * halfOf(p));
      ctx.line(e1.x, e1.y, mc.x, mc.y, ink, { width: 1.4 });
      ctx.line(e2.x, e2.y, mc.x, mc.y, ink, { width: 1.4 });
      ctx.textLbl(p.voltmeter, mc.x, mc.y - 20, { size: font });
    }
  };
  const mx = (x: number) => (mirror ? box0.x0 + box0.x1 - x : x);
  // Loop rectangle (authored coords, mirrored via mx on x).
  const lx0 = box0.x0 + 36, ly0 = box0.y0 + 34, lx1 = box0.x1 - 36, ly1 = box0.y1 - 30;
  const loopW = Math.max(60, lx1 - lx0), loopH = Math.max(50, ly1 - ly0);
  const perim = 2 * (loopW + loopH);
  const perimPoint = (sv: number): { p: Pt; angle: number } => {
    let t = ((sv % perim) + perim) % perim;
    if (t < loopW) return { p: pt(mx(lx0 + t), ly0), angle: mirror ? 180 : 0 };
    t -= loopW;
    if (t < loopH) return { p: pt(mx(lx1), ly0 + t), angle: 90 };
    t -= loopH;
    if (t < loopW) return { p: pt(mx(lx1 - t), ly1), angle: mirror ? 0 : 180 };
    t -= loopW;
    return { p: pt(mx(lx0), ly1 - t), angle: 270 };
  };
  const drawWireRuns = (intervals: [number, number][], sMax: number) => {
    const inGap = (sv: number) => intervals.some(([a, b]) => sv > a && sv < b);
    let run: Pt[] = [];
    const flush = () => { if (run.length > 1) ctx.polyline(run, ink, { width: 2.2 }); run = []; };
    for (let sv = 0; sv <= sMax; sv += 4) {
      if (inGap(sv)) { flush(); continue; }
      run.push(perimPoint(sv).p);
    }
    flush();
  };
  if (!parallelMode) {
    const items: CPart[] = [sourcePart, ...loadParts, ...(ammeterPart ? [ammeterPart] : []), ...(switchPart ? [switchPart] : [])];
    const lens0 = items.map((p) => Math.max(68 * kSym, 2 * halfOf(p) + 18 * kSym));
    const total0 = lens0.reduce((a2, b2) => a2 + b2, 0);
    const scalePos = total0 > perim * 0.94 ? (perim * 0.94) / total0 : 1;
    let cursor = perim * 0.03;
    interface Placed { part: CPart; s: number; len: number }
    const placedParts: Placed[] = items.map((p, i) => { const L0 = lens0[i] * scalePos; const rec = { part: p, s: cursor + L0 / 2, len: L0 }; cursor += L0; return rec; });
    const intervals = placedParts.map((pp) => [pp.s - halfOf(pp.part) - 2, pp.s + halfOf(pp.part) + 2] as [number, number]);
    drawWireRuns(intervals, perim);
    for (const pp of placedParts) {
      const { p: centre, angle } = perimPoint(pp.s);
      drawSymbol(pp.part, centre, angle);
      drawPartLabels(pp.part, centre, angle);
    }
  } else {
    const topItems: CPart[] = [sourcePart, ...(switchPart ? [switchPart] : []), ...(ammeterPart ? [ammeterPart] : [])];
    const topLens = topItems.map((p) => Math.max(68 * kSym, 2 * halfOf(p) + 18 * kSym));
    const topTotal = topLens.reduce((a2, b2) => a2 + b2, 0);
    const topAvail = loopW * 0.62;
    const tScale = topTotal > topAvail ? topAvail / topTotal : 1;
    let cursor = 0;
    interface PlacedT { part: CPart; x: number; len: number }
    const placedTop: PlacedT[] = topItems.map((p, i) => { const L0 = topLens[i] * tScale; const rec = { part: p, x: lx0 + cursor + L0 / 2, len: L0 }; cursor += L0; return rec; });
    const intervalsTop = placedTop.map((pp) => [pp.x - lx0 - halfOf(pp.part) - 2, pp.x - lx0 + halfOf(pp.part) + 2] as [number, number]);
    // Wires: top edge with gaps, then the rest of the rectangle plain.
    drawWireRuns(intervalsTop, loopW);
    ctx.polyline([pt(mx(lx1), ly0), pt(mx(lx1), ly1), pt(mx(lx0), ly1), pt(mx(lx0), ly0)], ink, { width: 2.2 });
    for (const pp of placedTop) {
      const centre = pt(mx(pp.x), ly0);
      drawSymbol(pp.part, centre, mirror ? 180 : 0);
      drawPartLabels(pp.part, centre, mirror ? 180 : 0);
    }
    // Branches
    const nL = loadParts.length;
    const zoneW = Math.min(loopW * 0.42, nL * 92 * kSym + 30);
    const zoneX1 = lx1 - 14;
    const zoneX0 = zoneX1 - zoneW;
    const midY = (ly0 + ly1) / 2;
    loadParts.forEach((lp, i) => {
      const bx = nL === 1 ? (zoneX0 + zoneX1) / 2 : zoneX0 + (zoneW * (i + 0.5)) / nL;
      const hl = halfOf(lp);
      ctx.line(mx(bx), ly0, mx(bx), midY - hl - 2, ink, { width: 2.2 });
      ctx.line(mx(bx), midY + hl + 2, mx(bx), ly1, ink, { width: 2.2 });
      ctx.circle(mx(bx), ly0, 3.5, ink, ink, 1.5);
      ctx.circle(mx(bx), ly1, 3.5, ink, ink, 1.5);
      drawSymbol(lp, pt(mx(bx), midY), 90);
      const hh = halfHOf(lp);
      if (shows(lp.name)) ctx.textLbl(lp.name, mx(bx - hh - 13), midY + font * 0.35, { size: font, anchor: mirror ? "start" : "end" });
      if (shows(lp.value)) ctx.textLbl(lp.value, mx(bx + hh + 13), midY + font * 0.35, { size: font, anchor: mirror ? "end" : "start" });
      if (lp.voltmeter && shows(lp.voltmeter)) {
        const mc = pt(mx(bx + hh + 40), midY - 30);
        ctx.circle(mc.x, mc.y, 16 * kSym + 3, knockoutFill(pal), ink, 2);
        ctx.textStr("V", mc.x, mc.y + font * 0.35, { size: font });
        ctx.line(mx(bx), midY - hl, mc.x, mc.y, ink, { width: 1.4 });
        ctx.line(mx(bx), midY + hl, mc.x, mc.y, ink, { width: 1.4 });
        ctx.textLbl(lp.voltmeter, mc.x, mc.y - 20, { size: font });
      }
    });
  }
  return ctx.str();
};

// ================= Ray Diagram =================
const rayDefaults: Record<string, unknown> = {
  element: "converging", lensStyle: "shape", focalLength: 10, distance: 30, height: 4, inverted: false,
  shown: "complete", parallelRay: true, centerRay: true, focalRay: true, vertexRay: true, upperRay: true,
  fLabel: { mode: "text", text: "F" }, fBackLabel: { mode: "text", text: "F′" },
  twoFLabel: { mode: "text", text: "2F" }, twoFBackLabel: { mode: "text", text: "2F′" },
  cLabel: { mode: "text", text: "C" }, objectLabel: { mode: "text", text: "O" }, imageLabel: { mode: "text", text: "I" },
  doMark: false, doLabel: { mode: "text", text: "d_o" }, diMark: false, diLabel: { mode: "text", text: "d_i" },
  fMark: false, fMarkLabel: { mode: "text", text: "f" }, hoMark: false, hoLabel: { mode: "text", text: "h_o" },
  hiMark: false, hiLabel: { mode: "text", text: "h_i" },
  scale: false, color: false, labelSize: "medium",
  titleMode: "none", title: "", answerKey: false,
};
function signedFocalOf(e: string, f: number) {
  if (e === "plane") return Infinity;
  return e === "converging" || e === "concave" ? Math.abs(f) : -Math.abs(f);
}
function imageOfRay(e: string, f: number, dist: number, h: number) {
  const fs = signedFocalOf(e, f);
  if (fs > 0 && Number.isFinite(fs) && Math.abs(dist - fs) < 1e-9) return null;
  const distance = e === "plane" ? -dist : (fs * dist) / (dist - fs);
  const mag = -distance / dist;
  const isLens = e === "converging" || e === "diverging";
  return { distance, magnification: mag, x: isLens ? distance : -distance, height: mag * h, real: distance > 0 };
}
interface RaySpec { id: string; from: Pt; hit: Pt; dir: Pt; backTo?: Pt; aim?: [Pt, Pt] }
function principalRaysOf(e: string, f: number, dist: number, h: number): RaySpec[] {
  const tip: Pt = { x: -dist, y: h };
  if (e === "plane") return [
    { id: "vertex", from: tip, hit: { x: 0, y: 0 }, dir: { x: -dist, y: -h } },
    { id: "upper", from: tip, hit: { x: 0, y: 2 * h }, dir: { x: -dist, y: h } },
  ];
  const fs = signedFocalOf(e, f);
  const av = Math.abs(fs);
  const sign = Math.sign(fs) || 1;
  const lens = e === "converging" || e === "diverging";
  const out = lens ? 1 : -1;
  const F: Pt = { x: -fs, y: 0 };
  const parallelF: Pt = lens ? { x: fs, y: 0 } : { x: -fs, y: 0 };
  const rays: RaySpec[] = [];
  rays.push({ id: "parallel", from: tip, hit: { x: 0, y: h }, dir: { x: out * av, y: -sign * h }, backTo: fs < 0 ? parallelF : undefined });
  if (lens) rays.push({ id: "center", from: tip, hit: { x: 0, y: 0 }, dir: { x: dist, y: -h } });
  if (Math.abs(dist - fs) >= 1e-9) {
    const y = (-h * fs) / (dist - fs);
    rays.push({ id: "focal", from: tip, hit: { x: 0, y }, dir: { x: out, y: 0 }, aim: fs > 0 ? (dist < fs ? [F, tip] : undefined) : [{ x: 0, y }, F] });
  }
  if (!lens) {
    const C: Pt = { x: -2 * fs, y: 0 };
    if (Math.abs(dist - 2 * fs) >= 1e-9) {
      const hit: Pt = { x: 0, y: (-2 * fs * h) / (dist - 2 * fs) };
      rays.push({ id: "center", from: tip, hit, dir: { x: tip.x - hit.x, y: tip.y - hit.y }, aim: fs < 0 ? [hit, C] : undefined });
    }
    rays.push({ id: "vertex", from: tip, hit: { x: 0, y: 0 }, dir: { x: -dist, y: -h } });
  }
  return rays;
}
const RAYS_OF: Record<string, string[]> = {
  converging: ["parallel", "center", "focal"], diverging: ["parallel", "center", "focal"],
  concave: ["parallel", "focal", "center", "vertex"], convex: ["parallel", "focal", "center", "vertex"],
  plane: ["vertex", "upper"],
};
const rayRender: Render = (s, W, H, pal) => {
  const d = rayDefaults;
  const element = oneOf(s.element, ["converging", "diverging", "concave", "convex", "plane"], "converging");
  const isLens = element === "converging" || element === "diverging";
  const fLen = num(s.focalLength, 10, 1, 100);
  const dist = num(s.distance, 30, 0.5, 300);
  const heightV = num(s.height, 4, 0.1, 100);
  const hSigned = boolVal(s.inverted, false) ? -heightV : heightV;
  const useColor = boolVal(s.color, false);
  const title = getTitle(s, d);
  const cmText = (nv: number) => `${Math.round(nv * 10) / 10 || 0} cm`;
  const answerLines: string[] = boolVal(s.answerKey, false) ? (() => {
    const img = imageOfRay(element, fLen, dist, 1);
    if (!img) return ["No image (at infinity): the rays leave parallel"];
    const mm2 = img.magnification;
    const sizeW = Math.abs(Math.abs(mm2) - 1) < 1e-6 ? "same size" : Math.abs(mm2) > 1 ? "magnified" : "diminished";
    const where = isLens ? (img.real ? "on the far side of the lens" : "on the same side as the object") : (img.real ? "in front of the mirror" : "behind the mirror");
    const magT = `${mm2 < 0 ? "−" : "+"}${Math.abs(Math.round(mm2 * 100) / 100)}`;
    return [`Image distance: ${cmText(img.distance)}, magnification: ${magT}`, `${img.real ? "Real" : "Virtual"}, ${mm2 > 0 ? "upright" : "inverted"}, ${sizeW}, ${where}`];
  })() : [];
  const scaleOn = boolVal(s.scale, false);
  const box0 = frameBox(W, H, title, Math.min(answerLines.length, 4));
  const box: Box2 = scaleOn ? { ...box0, y1: box0.y1 - 26 } : box0;
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 13;
  const fsImg = imageOfRay(element, fLen, dist, hSigned);
  const reach = 6 * fLen;
  const within = !!fsImg && (element === "plane" || Math.abs(fsImg.x) <= reach + 1e-9);
  const aF = Math.abs(signedFocalOf(element, fLen));
  const focalPts: { id: string; x: number }[] = element === "plane" ? [] : isLens
    ? [{ id: "twoF", x: -2 * aF }, { id: "f", x: -aF }, { id: "fBack", x: aF }, { id: "twoFBack", x: 2 * aF }]
    : [{ id: "c", x: -2 * signedFocalOf(element, fLen) }, { id: "f", x: -signedFocalOf(element, fLen) }];
  const raysAll = principalRaysOf(element, fLen, dist, hSigned);
  let tallV = Math.max(Math.abs(hSigned), within && fsImg ? Math.abs(fsImg.height) : 0);
  const hitsY = raysAll.map((r) => Math.abs(r.hit.y)).filter((y) => y <= 2.5 * Math.max(tallV, 1e-9));
  tallV = Math.max(tallV, ...hitsY, Math.abs(hSigned));
  const high = 1.2 * tallV;
  const xsList = [-dist, 0, ...focalPts.map((p) => p.x)];
  if (within && fsImg) xsList.push(fsImg.x);
  else if (fsImg) xsList.push(Math.sign(fsImg.x) * Math.min(reach, Math.max(dist, aF * 2)));
  const xMin = Math.min(...xsList), xMax = Math.max(...xsList);
  const xr = Math.max(xMax - xMin, 1e-9);
  const least = 0.16 * xr;
  let yUp = Math.max(high, least), yDown = yUp;
  if (element === "plane") {
    const far = Math.max(2.4 * Math.abs(hSigned), least);
    const near = Math.max(0.45 * far, least / 2);
    if (hSigned >= 0) { yUp = far; yDown = near; } else { yUp = near; yDown = far; }
  }
  const SIDE = 26, ENDP = 18;
  const k = Math.min((box.x1 - box.x0 - SIDE * 2) / xr, (box.y1 - box.y0 - ENDP * 2) / (yUp + yDown));
  const kk = Math.max(k, 1e-6);
  const offX = (box.x0 + box.x1) / 2 - ((xMin + xMax) / 2) * kk;
  const offY = (box.y0 + box.y1) / 2 + ((yUp - yDown) / 2) * kk;
  const X = (cm: number) => offX + cm * kk;
  const Y = (cm: number) => offY - cm * kk;
  const PXp = (p: Pt): Pt => pt(X(p.x), Y(p.y));
  const axisY = Y(0);
  const x0 = X(0);
  const frame: Box2 = { x0: box.x0 + 3, y0: box.y0 + 3, x1: box.x1 - 3, y1: box.y1 - 3 };
  const clipL = (a: Pt, b: Pt) => clipSegBox(a, b, frame);
  // Axis
  ctx.line(frame.x0, axisY, frame.x1, axisY, ink, { width: 1.6 });
  // Element extents
  let upPx = yUp * kk, downPx = yDown * kk;
  for (const r of raysAll) {
    const hy = Math.abs(r.hit.y) * kk;
    if (r.hit.y > 0 && hy > upPx && axisY - hy > frame.y0 + 4) upPx = Math.min(axisY - frame.y0 - 4, hy + 8);
    if (r.hit.y < 0 && hy > downPx && axisY + hy < frame.y1 - 4) downPx = Math.min(frame.y1 - axisY - 4, hy + 8);
  }
  if (element !== "plane") { const mx3 = Math.max(upPx, downPx); upPx = mx3; downPx = mx3; }
  const lensStyle = oneOf(s.lensStyle, ["shape", "symbol"], "shape");
  if (isLens) {
    if (lensStyle === "shape") {
      const wPx = clamp(0.14 * Math.max(upPx, downPx), 5, 22);
      const pts: Pt[] = [];
      const conv = element === "converging";
      for (let i = 0; i <= 24; i++) {
        const t = -1 + (2 * i) / 24;
        const off = conv ? wPx * Math.sqrt(Math.max(0, 1 - t * t)) : wPx * (0.35 + 0.65 * t * t);
        pts.push(pt(x0 + off, axisY + t * upPx));
      }
      for (let i = 24; i >= 0; i--) {
        const t = -1 + (2 * i) / 24;
        const off = conv ? wPx * Math.sqrt(Math.max(0, 1 - t * t)) : wPx * (0.35 + 0.65 * t * t);
        pts.push(pt(x0 - off, axisY + t * (t < 0 ? downPx : upPx)));
      }
      ctx.polygon(pts, knockoutFill(pal), ink, 2.2);
    } else {
      ctx.line(x0, axisY - upPx, x0, axisY + downPx, ink, { width: 2.2 });
      const conv = element === "converging";
      const head = (tipY: number, dirUp: boolean) => {
        const sgn = dirUp ? -1 : 1;
        ctx.polygon([pt(x0, tipY), pt(x0 - 7, tipY - sgn * 13), pt(x0 + 7, tipY - sgn * 13)], ink, undefined);
      };
      if (conv) { head(axisY - upPx, true); head(axisY + downPx, false); }
      else { head(axisY - upPx + 13, false); head(axisY + downPx - 13, true); }
    }
  } else if (element === "plane") {
    ctx.line(x0, axisY - upPx, x0, axisY + downPx, ink, { width: 2.4 });
    for (let y = axisY - upPx + 4; y < axisY + downPx; y += 13) ctx.line(x0, y, x0 + 9, y + 7, ink, { width: 1.4 });
  } else {
    const fs2 = signedFocalOf(element, fLen);
    const cPx = X(-2 * fs2);
    const Rr = Math.max(10, Math.abs(cPx - x0));
    const dirSign = x0 - cPx >= 0 ? 1 : -1;
    const pts: Pt[] = [];
    for (let yy = -upPx; yy <= downPx; yy += Math.max(4, upPx / 20)) {
      const inside = Math.max(0, Rr * Rr - yy * yy);
      pts.push(pt(cPx + dirSign * Math.sqrt(inside), axisY + yy));
    }
    if (pts[0]) pts[0] = pt(x0, axisY - upPx);
    ctx.polyline(pts, ink, { width: 2.4 });
    const backDx = element === "concave" ? 9 : -9;
    for (let i = 1; i < pts.length - 1; i += 2) ctx.line(pts[i].x, pts[i].y, pts[i].x + backDx, pts[i].y + 7, ink, { width: 1.4 });
  }
  // Focal points + labels
  const focalLabelKey: Record<string, string> = { f: "fLabel", fBack: "fBackLabel", twoF: "twoFLabel", twoFBack: "twoFBackLabel", c: "cLabel" };
  for (const fp of focalPts) {
    const fx2 = X(fp.x);
    ctx.circle(fx2, axisY, 3, ink, ink, 1.4);
    const lbl = topLbl(s, d, focalLabelKey[fp.id] ?? "fLabel");
    if (shows(lbl)) ctx.textLbl(lbl, fx2, axisY + 20, { size: font });
  }
  const shown = oneOf(s.shown, ["setup", "rays", "complete"], "complete");
  const tipPx = PXp({ x: -dist, y: hSigned });
  const objBase = pt(X(-dist), axisY);
  // Object arrow
  ctx.arrow(objBase.x, objBase.y, tipPx.x, tipPx.y, ink, { width: 2.4, head: 11 });
  const oLbl = topLbl(s, d, "objectLabel");
  if (shows(oLbl)) ctx.textLbl(oLbl, tipPx.x - 9, tipPx.y + font * 0.35, { size: font, anchor: "end" });
  const rayOn: Record<string, boolean> = {
    parallel: boolVal(s.parallelRay, true), center: boolVal(s.centerRay, true), focal: boolVal(s.focalRay, true),
    vertex: boolVal(s.vertexRay, true), upper: boolVal(s.upperRay, true),
  };
  const rayIds = RAYS_OF[element] ?? [];
  const imgTipCm: Pt | null = fsImg ? { x: fsImg.x, y: fsImg.height } : element === "plane" ? { x: dist, y: hSigned } : null;
  const imgTipPx = imgTipCm ? PXp(imgTipCm) : null;
  if (shown !== "setup") {
    let rIdx = 0;
    for (const r of raysAll) {
      if (!rayIds.includes(r.id) || !rayOn[r.id]) { rIdx++; continue; }
      const paint = useColor ? seriesPaint(pal, rIdx % 6) : ink;
      rIdx++;
      const fromP = PXp(r.from), hitP = PXp(r.hit);
      const seg1 = clipL(fromP, hitP);
      if (seg1) ctx.line(seg1.x1, seg1.y1, seg1.x2, seg1.y2, paint, { width: 1.9 });
      const dirP: Pt = { x: r.dir.x, y: -r.dir.y };
      const dirLen = Math.hypot(dirP.x, dirP.y) || 1;
      const du: Pt = { x: dirP.x / dirLen, y: dirP.y / dirLen };
      const far2 = pt(hitP.x + du.x * 3000, hitP.y + du.y * 3000);
      const seg2 = clipL(hitP, far2);
      if (seg2) ctx.line(seg2.x1, seg2.y1, seg2.x2, seg2.y2, paint, { width: 1.9 });
      // virtual dashed back to image tip
      const virtual = fsImg ? !fsImg.real : element === "plane";
      if (virtual && imgTipPx) {
        const segD = clipL(hitP, imgTipPx);
        if (segD) ctx.line(segD.x1, segD.y1, segD.x2, segD.y2, paint, { width: 1.6, dash: "6 5" });
      }
      if (r.backTo) {
        const segB = clipL(hitP, PXp(r.backTo));
        if (segB) ctx.line(segB.x1, segB.y1, segB.x2, segB.y2, paint, { width: 1.5, dash: "6 5" });
      }
      if (r.aim) {
        const segA = clipL(PXp(r.aim[0]), PXp(r.aim[1]));
        if (segA) ctx.line(segA.x1, segA.y1, segA.x2, segA.y2, paint, { width: 1.5, dash: "6 5" });
      }
      // arrowheads on solid segments
      const headAt = (a: Pt, b: Pt) => {
        const mx4 = (a.x + b.x) / 2, my4 = (a.y + b.y) / 2;
        const ll = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ux = ((b.x - a.x) / ll) * 7, uy = ((b.y - a.y) / ll) * 7;
        ctx.arrow(mx4 - ux, my4 - uy, mx4 + ux, my4 + uy, paint, { width: 1.4, head: 7 });
      };
      if (seg1) headAt(pt(seg1.x1, seg1.y1), pt(seg1.x2, seg1.y2));
      if (seg2) {
        const mx4 = (seg2.x1 + seg2.x2) / 2, my4 = (seg2.y1 + seg2.y2) / 2;
        ctx.arrow(mx4 - du.x * 7, my4 - du.y * 7, mx4 + du.x * 7, my4 + du.y * 7, paint, { width: 1.4, head: 7 });
      }
    }
  }
  // Image arrow
  let imageTipPxDrawn: Pt | null = null;
  if (shown === "complete" && within && fsImg) {
    const baseI = pt(X(fsImg.x), axisY);
    const tipI = PXp({ x: fsImg.x, y: fsImg.height });
    imageTipPxDrawn = tipI;
    if (fsImg.real) ctx.arrow(baseI.x, baseI.y, tipI.x, tipI.y, ink, { width: 2.4, head: 11 });
    else {
      ctx.arrow(baseI.x, baseI.y, tipI.x, tipI.y, ink, { width: 2, dash: "7 5", head: 11 });
    }
    const iLbl = topLbl(s, d, "imageLabel");
    if (shows(iLbl)) ctx.textLbl(iLbl, tipI.x + 9, tipI.y + font * 0.35, { size: font, anchor: "start" });
  }
  // Dimension marks
  const dimRowY = axisY + 36;
  if (boolVal(s.doMark, false)) {
    ctx.line(X(-dist), axisY + 4, X(-dist), dimRowY + 4, ink, { width: 1.2, dash: "4 4" });
    ctx.line(x0, axisY + 4, x0, dimRowY + 4, ink, { width: 1.2, dash: "4 4" });
    ctx.dim(X(-dist), dimRowY, x0, dimRowY, ink);
    ctx.textLbl(topLbl(s, d, "doLabel"), (X(-dist) + x0) / 2, dimRowY + font + 5, { size: font });
  }
  if (boolVal(s.diMark, false) && within && fsImg) {
    ctx.line(X(fsImg.x), axisY + 4, X(fsImg.x), dimRowY + 4, ink, { width: 1.2, dash: "4 4" });
    ctx.dim(x0, dimRowY, X(fsImg.x), dimRowY, ink);
    ctx.textLbl(topLbl(s, d, "diLabel"), (x0 + X(fsImg.x)) / 2, dimRowY + font + 5, { size: font });
  }
  if (boolVal(s.fMark, false) && element !== "plane") {
    const fSideX = X(isLens ? -aF : -signedFocalOf(element, fLen));
    ctx.dim(fSideX, dimRowY, x0, dimRowY, ink);
    ctx.textLbl(topLbl(s, d, "fMarkLabel"), (fSideX + x0) / 2, dimRowY + font + 5, { size: font });
  }
  if (boolVal(s.hoMark, false)) {
    const dx3 = X(-dist) - 18;
    ctx.dim(dx3, axisY, dx3, tipPx.y, ink);
    ctx.textLbl(topLbl(s, d, "hoLabel"), dx3 - 6, (axisY + tipPx.y) / 2 + font * 0.35, { size: font, anchor: "end" });
  }
  if (boolVal(s.hiMark, false) && imageTipPxDrawn) {
    const dx3 = imageTipPxDrawn.x + 18;
    ctx.dim(dx3, axisY, dx3, imageTipPxDrawn.y, ink);
    ctx.textLbl(topLbl(s, d, "hiLabel"), dx3 + 6, (axisY + imageTipPxDrawn.y) / 2 + font * 0.35, { size: font, anchor: "start" });
  }
  if (scaleOn) {
    const yR = box0.y1 - 12;
    ctx.line(X(xMin), yR, X(xMax), yR, ink, { width: 1.8 });
    const majors = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
    const major = majors.find((m) => m * kk >= 40) ?? 500;
    const minors = [major / 10, major / 5, major / 4, major / 2, major].filter((n) => {
      const lead = n / 10 ** Math.floor(Math.log10(n) + 1e-9);
      return [1, 2, 5].some((m) => Math.abs(lead - m) < 1e-6);
    }).find((m) => m * kk >= 8) ?? major;
    for (let v = Math.ceil(xMin / minors) * minors; v <= xMax + 1e-9; v += minors) {
      const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
      ctx.line(X(v), yR, X(v), yR - (isMajor ? 9 : 5), ink, { width: 1.3 });
      if (isMajor) ctx.textStr(plainNum(v), X(v), yR - 12, { size: 10 });
    }
    ctx.textStr("cm", X(xMax), yR - 12, { size: 10, anchor: "end" });
  }
  if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
  return ctx.str();
};

// ================= Electric & Magnetic Fields =================
const fieldsDefaults: Record<string, unknown> = {
  setup: "opposite", sign: "+", current: "out", fieldLines: true, lines: "normal", arrows: true, color: false,
};
type FieldFn = (x: number, y: number) => [number, number];
function traceLineRK(field: FieldFn, start: Pt, stop: (p: Pt) => boolean, bounds: Box2, step = 2, maxSteps = 2600): Pt[] {
  const dir = (x: number, y: number): [number, number] => {
    const [bx, by] = field(x, y);
    const len = Math.hypot(bx, by) || 1;
    return [bx / len, by / len];
  };
  const pts: Pt[] = [pt(start.x, start.y)];
  let { x, y } = start;
  for (let i = 0; i < maxSteps; i++) {
    const [k1x, k1y] = dir(x, y);
    const [k2x, k2y] = dir(x + (step / 2) * k1x, y + (step / 2) * k1y);
    const [k3x, k3y] = dir(x + (step / 2) * k2x, y + (step / 2) * k2y);
    const [k4x, k4y] = dir(x + step * k3x, y + step * k3y);
    x += (step / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    y += (step / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    pts.push(pt(x, y));
    if (stop({ x, y })) break;
    if (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1) break;
  }
  return pts;
}
function traceThroughRK(field: FieldFn, through: Pt, stop: (p: Pt) => boolean, bounds: Box2): Pt[] {
  const back = traceLineRK((x, y) => { const [bx, by] = field(x, y); return [-bx, -by] as [number, number]; }, through, stop, bounds);
  const ahead = traceLineRK(field, through, stop, bounds);
  return [...back.reverse(), ...ahead.slice(1)];
}
function arrowAlongPts(points: Pt[], fraction = 0.5): { x: number; y: number; angle: number } | null {
  if (points.length < 3) return null;
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const target = lengths[lengths.length - 1] * fraction;
  let i = lengths.findIndex((l) => l >= target);
  if (i < 1) i = 1;
  const a = points[i - 1], b = points[i];
  return { x: b.x, y: b.y, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
}
function arrowAtDist(points: Pt[], distance: number): { x: number; y: number; angle: number } | null {
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    walked += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (walked >= distance) return { x: points[i].x, y: points[i].y, angle: (Math.atan2(points[i].y - points[i - 1].y, points[i].x - points[i - 1].x) * 180) / Math.PI };
  }
  return arrowAlongPts(points);
}
const fieldsRender: Render = (s, W, H, pal) => {
  const setup = oneOf(s.setup, ["charge", "opposite", "like", "plates", "magnet", "wire"], "opposite");
  const signQ = oneOf(s.sign, ["+", "-"], "+") === "-" ? -1 : 1;
  const useColor = boolVal(s.color, false);
  const showLines = boolVal(s.fieldLines, true);
  const showArrows = boolVal(s.arrows, true);
  const densityKind = oneOf(s.lines, ["fewer", "normal", "more"], "normal");
  const DENSITY: Record<string, Record<string, number>> = {
    charge: { fewer: 8, normal: 12, more: 16 }, opposite: { fewer: 8, normal: 12, more: 16 }, like: { fewer: 8, normal: 12, more: 16 },
    plates: { fewer: 5, normal: 7, more: 9 }, magnet: { fewer: 3, normal: 4, more: 6 }, wire: { fewer: 3, normal: 4, more: 5 },
  };
  const nLines = recGet(DENSITY[setup] ?? DENSITY.opposite, densityKind, 12);
  const FW = 640, FH = 420, CX = FW / 2, CY = FH / 2, PAIR = 130, CHARGE_R = 20;
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const fit = fitMapper([pt(0, 0), pt(FW, FH)], box, 8, 0);
  const P = fit.P;
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const frameI: Box2 = { x0: 0, y0: 0, x1: FW, y1: FH };
  const drawHead = (ax: number, ay: number, angleDeg: number, paint: string) => {
    const a = P(pt(ax, ay));
    const rad = (angleDeg * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);
    const head = 11 * fit.k, half = head * 0.42;
    const bx = a.x - ux * head, by = a.y - uy * head;
    ctx.polygon([a, pt(bx - uy * half, by + ux * half), pt(bx + uy * half, by - ux * half)], paint, undefined);
  };
  const drawLinePts = (pts: Pt[], paint: string, head: { x: number; y: number; angle: number } | null) => {
    for (const run of clipRuns(pts, frameI)) {
      const kept = run.filter((_p, i) => i % 2 === 0 || i === run.length - 1);
      if (kept.length > 1) ctx.polyline(kept.map(P), paint, { width: 1.9 });
    }
    if (head && showArrows) {
      const a = P(pt(head.x, head.y));
      if (a.x >= box.x0 && a.x <= box.x1 && a.y >= box.y0 && a.y <= box.y1) drawHead(head.x, head.y, head.angle, paint);
    }
  };
  interface Chg { x: number; y: number; q: number }
  const charges: Chg[] = [];
  if (setup === "charge") charges.push({ x: CX, y: CY, q: signQ });
  else if (setup === "opposite") charges.push({ x: CX - PAIR, y: CY, q: 1 }, { x: CX + PAIR, y: CY, q: -1 });
  else if (setup === "like") charges.push({ x: CX - PAIR, y: CY, q: signQ }, { x: CX + PAIR, y: CY, q: signQ });
  if (charges.length && showLines) {
    const field: FieldFn = (x, y) => {
      let ex = 0, ey = 0;
      for (const c of charges) {
        const dx = x - c.x, dy = y - c.y;
        const r2 = dx * dx + dy * dy + 1e-6;
        const kk = c.q / (r2 * Math.sqrt(r2));
        ex += kk * dx; ey += kk * dy;
      }
      return [ex, ey];
    };
    const bounds: Box2 = { x0: -FW, y0: -FH, x1: 2 * FW, y1: 2 * FH };
    const onCharge = (p: Pt) => charges.find((c) => Math.hypot(p.x - c.x, p.y - c.y) < CHARGE_R);
    const offset = setup === "like" ? 0.5 : 0;
    const inFigure = (p: Pt) => p.x > 15 && p.x < FW - 15 && p.y > 15 && p.y < FH - 15;
    // eslint-disable-next-line prefer-const
    let linesDrawn: { pts: Pt[]; head: { x: number; y: number; angle: number } | null; paint: string }[] = [];
    for (const c of charges) {
      for (let kk = 0; kk < nLines; kk++) {
        const ang = (2 * Math.PI * (kk + offset)) / nLines;
        const start = pt(c.x + (CHARGE_R + 1) * Math.cos(ang), c.y + (CHARGE_R + 1) * Math.sin(ang));
        const fld: FieldFn = c.q > 0 ? field : (x, y) => { const [ex, ey] = field(x, y); return [-ex, -ey] as [number, number]; };
        let pts = traceLineRK(fld, start, (p) => !!onCharge(p), bounds, 2);
        const endC = onCharge(pts[pts.length - 1]);
        if (c.q < 0) {
          if (endC && endC.q > 0) continue;
          pts = [...pts].reverse();
        }
        let head: { x: number; y: number; angle: number } | null;
        if (endC) {
          const mid = arrowAlongPts(pts);
          head = mid && inFigure(mid) ? mid : arrowAtDist(pts, 75);
        } else {
          const total = pts.reduce((sm, p, i) => (i ? sm + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);
          head = arrowAtDist(pts, c.q > 0 ? 75 : Math.max(0, total - 75));
        }
        linesDrawn.push({ pts, head, paint: useColor ? seriesPaint(pal, c.q > 0 ? 0 : 1) : ink });
      }
    }
    for (const ln of linesDrawn) drawLinePts(ln.pts, ln.paint, ln.head);
  }
  if (setup === "plates") {
    const left = CX - 190, right = CX + 190, topP = CY - 100, botP = CY + 100;
    const paint = useColor ? seriesPaint(pal, 0) : ink;
    const a1 = P(pt(left, topP)), a2 = P(pt(right, topP)), b1 = P(pt(left, botP)), b2 = P(pt(right, botP));
    ctx.line(a1.x, a1.y, a2.x, a2.y, ink, { width: 3.2 });
    ctx.line(b1.x, b1.y, b2.x, b2.y, ink, { width: 3.2 });
    for (let i = 0; i < 9; i++) {
      const sx3 = left + ((i + 0.5) / 9) * (right - left);
      const tp = P(pt(sx3, topP)), bp = P(pt(sx3, botP));
      ctx.textStr("+", tp.x, tp.y - 10, { size: 16 });
      ctx.textStr("−", bp.x, bp.y + 16, { size: 16 });
    }
    if (showLines) {
      for (let i = 0; i < nLines; i++) {
        const x = left + 25 + (nLines > 1 ? (i / (nLines - 1)) * (right - left - 50) : (right - left) / 2 - 25);
        drawLinePts([pt(x, topP + 5), pt(x, botP - 5)], paint, { x, y: CY + 6, angle: 90 });
      }
    }
  }
  if (setup === "magnet") {
    const mag = { x: CX - 110, y: CY - 25, length: 220, height: 50 };
    const paint = useColor ? seriesPaint(pal, 2) : ink;
    const aM = P(pt(mag.x, mag.y)), bM = P(pt(mag.x + mag.length, mag.y + mag.height));
    ctx.rect(aM.x, aM.y, bM.x - aM.x, bM.y - aM.y, knockoutFill(pal), ink, 2.4);
    const midM = P(pt(mag.x + mag.length / 2, mag.y));
    ctx.line(midM.x, aM.y, midM.x, bM.y, ink, { width: 2 });
    const sC = P(pt(mag.x + mag.length * 0.25, CY)), nC = P(pt(mag.x + mag.length * 0.75, CY));
    ctx.textStr("S", sC.x, sC.y + 6, { size: 17, bold: true });
    ctx.textStr("N", nC.x, nC.y + 6, { size: 17, bold: true });
    if (showLines) {
      const faces = [
        { x: mag.x + mag.length, y0: mag.y, y1: mag.y + mag.height, q: 1 },
        { x: mag.x, y0: mag.y, y1: mag.y + mag.height, q: -1 },
      ];
      const sources = faces.flatMap((fc) => Array.from({ length: 9 }, (_v, i) => ({ x: fc.x, y: fc.y0 + ((i + 0.5) / 9) * (fc.y1 - fc.y0), q: fc.q / 9 })));
      const field: FieldFn = (x, y) => {
        let ex = 0, ey = 0;
        for (const src of sources) {
          const dx = x - src.x, dy = y - src.y;
          const r2 = dx * dx + dy * dy + 1e-6;
          const kk = src.q / (r2 * Math.sqrt(r2));
          ex += kk * dx; ey += kk * dy;
        }
        return [ex, ey];
      };
      const inside = (p: Pt) => p.x > mag.x - 0.5 && p.x < mag.x + mag.length + 0.5 && p.y > mag.y - 0.5 && p.y < mag.y + mag.height + 0.5;
      const bounds: Box2 = { x0: -200, y0: -200, x1: FW + 200, y1: FH + 200 };
      const reach = 160;
      for (let kk = 0; kk < nLines; kk++) {
        const dd = (reach * (kk + 1)) / nLines;
        const line = traceThroughRK(field, pt(CX, mag.y - dd), inside, bounds);
        const mirrored = line.map((p) => pt(p.x, 2 * CY - p.y));
        drawLinePts(line, paint, arrowAlongPts(line));
        drawLinePts(mirrored, paint, arrowAlongPts(mirrored));
      }
      const northX = mag.x + mag.length, southX = mag.x;
      drawLinePts([pt(northX, CY), pt(northX + 700, CY)], paint, { x: northX + 48, y: CY, angle: 0 });
      drawLinePts([pt(southX - 700, CY), pt(southX, CY)], paint, { x: southX - 36, y: CY, angle: 0 });
    }
  }
  if (setup === "wire") {
    const current = oneOf(s.current, ["out", "in"], "out");
    const paint = useColor ? seriesPaint(pal, 2) : ink;
    if (showLines) {
      const ccw = current === "out";
      for (let kk = 0; kk < nLines; kk++) {
        const r = 42 * 1.45 ** kk;
        const pts: Pt[] = [];
        for (let i = 0; i <= 96; i++) {
          const ang = (2 * Math.PI * i) / 96;
          pts.push(pt(CX + r * Math.cos(ang), CY + r * Math.sin(ang)));
        }
        const runs = clipRuns(pts, frameI);
        for (const run of runs) ctx.polyline(run.map(P), paint, { width: 1.9 });
        if (showArrows) {
          drawHead(CX, CY - r, ccw ? 180 : 0, paint);
          drawHead(CX, CY + r, ccw ? 0 : 180, paint);
        }
      }
    }
    const wc = P(pt(CX, CY));
    ctx.circle(wc.x, wc.y, clamp(18 * fit.k, 6, 30), knockoutFill(pal), ink, 2.2);
    if (current === "out") ctx.circle(wc.x, wc.y, clamp(4 * fit.k, 1.5, 6), ink, ink, 1.4);
    else {
      const rr = clamp(8 * fit.k, 3, 12);
      ctx.line(wc.x - rr, wc.y - rr, wc.x + rr, wc.y + rr, ink, { width: 2 });
      ctx.line(wc.x - rr, wc.y + rr, wc.x + rr, wc.y - rr, ink, { width: 2 });
    }
  }
  for (const c of charges) {
    const cc = P(pt(c.x, c.y));
    ctx.circle(cc.x, cc.y, clamp(CHARGE_R * fit.k, 6, 34), knockoutFill(pal), ink, 2.4);
    ctx.textStr(c.q > 0 ? "+" : "−", cc.x, cc.y + 7 * fit.k, { size: clamp(20 * fit.k, 11, 24), bold: true });
  }
  return ctx.str();
};

// ================= Circular Motion =================
const circularDefaults: Record<string, unknown> = {
  setup: "top", around: "nothing", positions: 1, startAngle: 45, direction: "ccw", inner: false,
  held: "string", points: "topBottom", angle: 30,
  angleLabel: { mode: "text", text: "theta" }, lengthLabel: { mode: "text", text: "L" },
  object: "ball", objectLabel: { mode: "none", text: "m" },
  velocity: true, velocityLabel: { mode: "text", text: "v" }, velocityInto: "out",
  acceleration: true, accelerationLabel: { mode: "text", text: "a_c" },
  inwardForce: false, forceLabel: { mode: "text", text: "F_c" },
  forces: true, gravityLabel: { mode: "text", text: "F_g" }, tensionLabel: { mode: "text", text: "T" }, normalLabel: { mode: "text", text: "F_N" },
  components: false, xLabel: { mode: "text", text: "T_x" }, yLabel: { mode: "text", text: "T_y" },
  radius: "none", radiusLabel: { mode: "text", text: "r" }, angularSpeed: false, omegaLabel: { mode: "text", text: "omega" },
  angleMark: false, pointLabels: false, notation: "none", color: false,
};
function centredObject(ctx: Ctx, kind: string, centre: Pt, turnDeg: number, sizePx: number, pal: StemFigurePalette, paint: string, label?: Lbl) {
  const up: Pt = { x: 1, y: 0 };
  void up;
  if (kind === "ball") {
    ctx.circle(centre.x, centre.y, sizePx / 2, knockoutFill(pal), paint, 2.2);
  } else {
    const rad = (turnDeg * Math.PI) / 180;
    const rx: Pt = { x: Math.cos(rad), y: Math.sin(rad) };
    const uy: Pt = { x: -rx.y, y: rx.x };
    const hw = sizePx / 2, hh2 = sizePx / 2;
    const corners = [
      pt(centre.x - rx.x * hw - uy.x * hh2, centre.y - rx.y * hw - uy.y * hh2),
      pt(centre.x + rx.x * hw - uy.x * hh2, centre.y + rx.y * hw - uy.y * hh2),
      pt(centre.x + rx.x * hw + uy.x * hh2, centre.y + rx.y * hw + uy.y * hh2),
      pt(centre.x - rx.x * hw + uy.x * hh2, centre.y - rx.y * hw + uy.y * hh2),
    ];
    ctx.polygon(corners, knockoutFill(pal), paint, 2.2);
  }
  if (label && shows(label)) ctx.textLbl(label, centre.x, centre.y + sizePx * 0.28, { size: 12 });
}
const circularRender: Render = (s, W, H, pal) => {
  const d = circularDefaults;
  const setup = oneOf(s.setup, ["top", "vertical", "conical"], "top");
  const useColor = boolVal(s.color, false);
  const notation = oneOf(s.notation, ["none", "arrow", "bold"], "none");
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 420), 0.3, 1.3);
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 13.5;
  const vLbl = (key: string) => asVectorLbl(topLbl(s, d, key), notation);
  const objSizePx = objH("ball", 0.5) * f;
  const centre: Pt = { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 };
  const circlePts = (c: Pt, r: number, squashY = 1) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 64; i++) {
      const ang = (2 * Math.PI * i) / 64;
      pts.push(pt(c.x + r * Math.cos(ang), c.y + squashY * r * Math.sin(ang)));
    }
    return pts;
  };
  const vecPaint = (i: number) => (useColor ? seriesPaint(pal, i) : ink);
  const drawVecC = (from: Pt, dv: Pt, len: number, lbl: Lbl | null, dashed: boolean, paintIdx = 0, labelOff?: Pt) => {
    const tip = pt(from.x + dv.x * len, from.y + dv.y * len);
    const paint = vecPaint(paintIdx);
    ctx.arrow(from.x, from.y, tip.x, tip.y, paint, { width: 2.4, dash: dashed ? "8 5" : undefined });
    if (lbl) {
      const lp = labelOff ?? pt(tip.x + dv.x * 10, tip.y + dv.y * 10);
      ctx.textLbl(lbl, lp.x, lp.y + font * 0.35, { size: font, paint });
    }
    return tip;
  };
  if (setup === "top") {
    const around = oneOf(s.around, ["nothing", "string", "turntable", "road"], "nothing");
    const nPos = intField(s, d, "positions", 1, 8);
    const startAng = intField(s, d, "startAngle", 0, 359);
    const ccw = oneOf(s.direction, ["ccw", "cw"], "ccw") === "ccw";
    const R = clamp(Math.min(bw, bh) * 0.34, 30, 200);
    const angles = Array.from({ length: nPos }, (_v, i) => startAng + (ccw ? 1 : -1) * ((360 * i) / nPos));
    const posPts = angles.map((ang) => addPt(centre, direction(ang), R));
    if (around === "turntable") {
      ctx.polyline(circlePts(centre, R + 34 * f), ink, { width: 2 });
      ctx.polyline(circlePts(centre, R), ink, { width: 1.6 });
      for (let i = 0; i < 4; i++) {
        const dv = direction(startAng + i * 90);
        ctx.line(centre.x, centre.y, centre.x + dv.x * (R + 34 * f), centre.y + dv.y * (R + 34 * f), ink, { width: 1.2 });
      }
    } else if (around === "road") {
      ctx.polyline(circlePts(centre, R + 24 * f), ink, { width: 2 });
      ctx.polyline(circlePts(centre, R - 24 * f), ink, { width: 2 });
      ctx.polyline(circlePts(centre, R), ink, { width: 1.4, dash: "7 5" });
    } else {
      ctx.polyline(circlePts(centre, R), ink, { width: 1.8, dash: "8 6" });
      if (around === "string") for (const p of posPts) ctx.line(centre.x, centre.y, p.x, p.y, ink, { width: 1.6 });
    }
    ctx.circle(centre.x, centre.y, 3, ink, ink, 1.4);
    const kind = around === "road" ? "block" : oneOf(s.object, ["ball", "block"], "ball");
    const velOn = boolVal(s.velocity, true);
    const accOn = boolVal(s.acceleration, true);
    const forceOn = boolVal(s.inwardForce, false);
    const drawAtPos = (p: Pt, ang: number, scaleLen: number, labelled: boolean, isInner: boolean) => {
      const tangent = direction(ang + (ccw ? 90 : -90));
      const radialOut = direction(ang);
      const toward: Pt = { x: -radialOut.x, y: -radialOut.y };
      const sideOff = accOn && forceOn ? tangent : undefined;
      if (velOn) {
        const from = pt(p.x - tangent.x * 4, p.y - tangent.y * 4);
        const tip = pt(from.x + tangent.x * 76 * f * scaleLen, from.y + tangent.y * 76 * f * scaleLen);
        ctx.arrow(from.x, from.y, tip.x, tip.y, vecPaint(0), { width: 2.4, dash: "8 5" });
        if (labelled) ctx.textLbl(vLbl("velocityLabel"), tip.x + radialOut.x * 14, tip.y + radialOut.y * 14 + font * 0.35, { size: font, paint: vecPaint(0) });
      }
      if (accOn) {
        const off = sideOff ? pt(tangent.x * 9 * f, tangent.y * 9 * f) : pt(0, 0);
        const from = pt(p.x + off.x, p.y + off.y);
        const tip = pt(from.x + toward.x * 68 * f * scaleLen, from.y + toward.y * 68 * f * scaleLen);
        ctx.arrow(from.x, from.y, tip.x, tip.y, vecPaint(1), { width: 2.4, dash: "8 5" });
        if (labelled) ctx.textLbl(vLbl("accelerationLabel"), tip.x + tangent.x * 14, tip.y + tangent.y * 14 + font * 0.35, { size: font, paint: vecPaint(1) });
      }
      if (forceOn) {
        const off = sideOff ? pt(-tangent.x * 9 * f, -tangent.y * 9 * f) : pt(0, 0);
        const from = pt(p.x + off.x, p.y + off.y);
        const tip = pt(from.x + toward.x * 68 * f * scaleLen, from.y + toward.y * 68 * f * scaleLen);
        ctx.arrow(from.x, from.y, tip.x, tip.y, vecPaint(2), { width: 2.6 });
        if (labelled) ctx.textLbl(vLbl("forceLabel"), tip.x - tangent.x * 14, tip.y - tangent.y * 14 + font * 0.35, { size: font, paint: vecPaint(2) });
      }
      void isInner;
    };
    posPts.forEach((p, i) => drawAtPos(p, angles[i], 1, nPos <= 4 || i === 0, false));
    const hasInner = around === "turntable" && boolVal(s.inner, false);
    if (hasInner) {
      const ang0 = angles[0];
      const ip = addPt(centre, direction(ang0), R / 2);
      drawAtPos(ip, ang0, 0.5, false, true);
      centredObject(ctx, kind, ip, 0, objSizePx, pal, ink);
    }
    posPts.forEach((p, i) => {
      const turn = kind === "block" ? (Math.atan2(direction(angles[i] + (ccw ? 90 : -90)).y, direction(angles[i] + (ccw ? 90 : -90)).x) * 180) / Math.PI : 0;
      centredObject(ctx, kind, p, turn, objSizePx, pal, ink, i === 0 ? topLbl(s, d, "objectLabel") : undefined);
    });
    if (boolVal(s.pointLabels, false)) {
      posPts.forEach((p, i) => {
        const out = direction(angles[i]);
        ctx.textStr(String.fromCharCode(65 + i), p.x + out.x * (objSizePx / 2 + 12), p.y + out.y * (objSizePx / 2 + 12) + font * 0.35, { size: font });
      });
    }
    const radiusKind = oneOf(s.radius, ["none", "radius", "diameter"], "none");
    if (radiusKind === "radius" && posPts.length) {
      ctx.dim(centre.x, centre.y, posPts[0].x, posPts[0].y, ink);
      const mid = pt((centre.x + posPts[0].x) / 2, (centre.y + posPts[0].y) / 2);
      const tang = direction(angles[0] + 90);
      ctx.textLbl(topLbl(s, d, "radiusLabel"), mid.x + tang.x * 12, mid.y + tang.y * 12 + font * 0.35, { size: font });
    } else if (radiusKind === "diameter" && posPts.length) {
      const opp = addPt(centre, direction(angles[0]), -R);
      ctx.dim(posPts[0].x, posPts[0].y, opp.x, opp.y, ink);
      const tang = direction(angles[0] + 90);
      ctx.textLbl(topLbl(s, d, "radiusLabel"), centre.x + tang.x * 12, centre.y + tang.y * 12 + font * 0.35, { size: font });
    }
    if (boolVal(s.angleMark, false)) {
      const a0 = startAng;
      const sweep = ccw ? Math.min(70, Math.abs(((a0 % 360) + 360) % 360)) : -Math.min(70, Math.abs(((a0 % 360) + 360) % 360));
      const pts: Pt[] = [];
      for (let i = 0; i <= 16; i++) { const dd = direction(sweep * (i / 16)); pts.push(addPt(centre, dd, 36 * f)); }
      ctx.polyline(pts, ink, { width: 1.8 });
      const midD = direction(sweep / 2);
      ctx.textLbl(topLbl(s, d, "angleLabel"), centre.x + midD.x * 52 * f, centre.y + midD.y * 52 * f + font * 0.35, { size: font });
    }
    if (boolVal(s.angularSpeed, false)) {
      const rArc = R + 20 * f;
      const aStart = startAng + (ccw ? -30 : 30);
      const pts: Pt[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const ang = aStart + (ccw ? 1 : -1) * 110 * t;
        pts.push(addPt(centre, direction(ang), rArc));
      }
      ctx.polyline(pts, vecPaint(3), { width: 2 });
      const endP = pts[pts.length - 1];
      const tang = direction(aStart + (ccw ? 1 : -1) * 110 + (ccw ? 90 : -90));
      ctx.polygon([endP, pt(endP.x - tang.x * 11 + tang.y * 5, endP.y - tang.y * 11 - tang.x * 5), pt(endP.x - tang.x * 11 - tang.y * 5, endP.y - tang.y * 11 + tang.x * 5)], vecPaint(3), undefined);
      const midP = pts[12];
      ctx.textLbl(topLbl(s, d, "omegaLabel"), midP.x, midP.y - 8, { size: font, paint: vecPaint(3) });
    }
    return ctx.str();
  }
  if (setup === "vertical") {
    const held = oneOf(s.held, ["string", "loop", "hill", "dip"], "string");
    const ccw = oneOf(s.direction, ["ccw", "cw"], "ccw") === "ccw";
    const groundY = box.y1 - bh * 0.14;
    let centreV: Pt = { x: centre.x, y: box.y0 + bh * 0.4 };
    let R = clamp(Math.min(bw, bh) * 0.3, 26, 170);
    const pointsKind = oneOf(s.points, ["top", "bottom", "side", "topBottom", "all"], "topBottom");
    const pointNames: string[] = held === "hill" ? ["top"] : held === "dip" ? ["bottom"] : pointsKind === "top" ? ["top"] : pointsKind === "bottom" ? ["bottom"] : pointsKind === "side" ? ["side"] : pointsKind === "all" ? ["top", "side", "bottom"] : ["top", "bottom"];
    const angleOfPoint = (nm: string) => (nm === "top" ? 90 : nm === "bottom" ? 270 : 0);
    if (held === "hill" || held === "dip") {
      const Rh = bw * 0.42;
      if (held === "hill") {
        centreV = { x: centre.x, y: groundY };
        const pts: Pt[] = [];
        for (let i = 0; i <= 48; i++) {
          const ang = Math.PI + (Math.PI * i) / 48;
          pts.push(pt(centre.x + Rh * Math.cos(ang), groundY + Rh * Math.sin(ang) * 0.42));
        }
        ctx.polyline(pts, ink, { width: 2.4 });
        const endL = pts[0], endR = pts[pts.length - 1];
        ctx.line(box.x0 + 4, endL.y, endL.x, endL.y, ink, { width: 2 });
        ctx.line(endR.x, endR.y, box.x1 - 4, endR.y, ink, { width: 2 });
        for (let x = box.x0 + 6; x < endL.x - 8; x += 13 * f) ctx.line(x + 7 * f, endL.y, x, endL.y + 9 * f, ink, { width: 1.3 });
        for (let x = endR.x + 8; x < box.x1 - 10; x += 13 * f) ctx.line(x + 7 * f, endR.y, x, endR.y + 9 * f, ink, { width: 1.3 });
      } else {
        centreV = { x: centre.x, y: box.y0 + bh * 0.2 };
        const pts: Pt[] = [];
        for (let i = 0; i <= 48; i++) {
          const ang = (Math.PI * i) / 48;
          pts.push(pt(centre.x + Rh * Math.cos(ang), centreV.y + Rh * Math.sin(ang) * 0.42 + Rh * 0.42));
        }
        ctx.polyline(pts, ink, { width: 2.4 });
        const endL = pts[0], endR = pts[pts.length - 1];
        ctx.line(box.x0 + 4, endL.y, endL.x, endL.y, ink, { width: 2 });
        ctx.line(endR.x, endR.y, box.x1 - 4, endR.y, ink, { width: 2 });
        for (let x = box.x0 + 6; x < endL.x - 8; x += 13 * f) ctx.line(x + 7 * f, endL.y, x, endL.y + 9 * f, ink, { width: 1.3 });
        for (let x = endR.x + 8; x < box.x1 - 10; x += 13 * f) ctx.line(x + 7 * f, endR.y, x, endR.y + 9 * f, ink, { width: 1.3 });
      }
      R = held === "hill" ? Rh * 0.42 : Rh * 0.42;
    } else {
      ctx.polyline(circlePts(centreV, R), ink, { width: held === "loop" ? 2.4 : 1.8, dash: held === "string" ? "8 6" : undefined });
      ctx.circle(centreV.x, centreV.y, 3, ink, ink, 1.4);
      if (held === "string") {
        for (const nm of pointNames) {
          const p = addPt(centreV, direction(angleOfPoint(nm)), R);
          ctx.line(centreV.x, centreV.y, p.x, p.y, ink, { width: 1.6 });
        }
      } else if (held === "loop") {
        const botY = centreV.y + R;
        ctx.line(centreV.x - R * 1.7, botY, centreV.x + R * 1.7, botY, ink, { width: 2.2 });
        ctx.line(centreV.x - R * 0.72, centreV.y + R * 0.7, centreV.x - R * 1.3, botY, ink, { width: 1.8 });
        ctx.line(centreV.x + R * 0.72, centreV.y + R * 0.7, centreV.x + R * 1.3, botY, ink, { width: 1.8 });
      }
    }
    const posOf = (nm: string): Pt => {
      if (held === "hill") return pt(centre.x, groundY - R);
      if (held === "dip") return pt(centre.x, centreV.y + R * 2 * 0.42);
      return addPt(centreV, direction(angleOfPoint(nm)), R);
    };
    const centreOf = (_nm: string): Pt => { void _nm; return held === "hill" ? pt(centre.x, groundY) : held === "dip" ? pt(centre.x, centreV.y + Rh0(centreV)) : centreV; };
    function Rh0(c: Pt) { void c; return R; }
    const contactOf = (nm: string) => held === "hill" ? 0.6 : held === "dip" ? 1.4 : nm === "top" ? 0.7 : nm === "bottom" ? 2.7 : 1.7;
    const unit = (held === "hill" || held === "dip" ? 62 : 42) * f;
    const kindO = oneOf(s.object, ["ball", "block"], "ball");
    const velOn = boolVal(s.velocity, true);
    const accOn = boolVal(s.acceleration, true);
    const forcesOn = boolVal(s.forces, true);
    pointNames.forEach((nm, pi) => {
      const p = posOf(nm);
      const cen = centreOf(nm);
      const ang = angleOfPoint(nm);
      const radialOut = held === "hill" ? pt(0, -1) : held === "dip" ? pt(0, 1) : direction(ang);
      const towardC: Pt = { x: -radialOut.x, y: -radialOut.y };
      const tangent = held === "hill" || held === "dip" ? pt(ccw ? -1 : 1, 0) : direction(ang + (ccw ? 90 : -90));
      if (velOn) drawVecC(p, tangent, 64 * f, vLbl("velocityLabel"), true, 0, pt(p.x + tangent.x * 74 * f, p.y + tangent.y * 74 * f - radialOut.y * 12));
      if (accOn) {
        drawVecC(p, towardC, 50 * f, vLbl("accelerationLabel"), true, 1, pt(p.x + towardC.x * 60 * f + tangent.x * 14, p.y + towardC.y * 60 * f + tangent.y * 14));
      }
      if (forcesOn) {
        drawVecC(p, pt(0, 1), unit, vLbl("gravityLabel"), false, 4, pt(p.x - radialOut.x * 16, p.y + unit + 12));
        const cDir = held === "hill" ? pt(0, -1) : towardC;
        const cLbl = held === "string" ? vLbl("tensionLabel") : vLbl("normalLabel");
        drawVecC(p, cDir, contactOf(nm) * unit, cLbl, false, 2, pt(p.x + cDir.x * contactOf(nm) * unit * 1.2 - tangent.x * 12, p.y + cDir.y * contactOf(nm) * unit * 1.2));
      }
      void cen; void pi; void ang;
    });
    for (const nm of pointNames) {
      const p = posOf(nm);
      centredObject(ctx, kindO, p, kindO === "block" ? 0 : 0, objSizePx, pal, ink, nm === pointNames[0] ? topLbl(s, d, "objectLabel") : undefined);
    }
    if (boolVal(s.pointLabels, false)) {
      pointNames.forEach((nm, i) => {
        const p = posOf(nm);
        ctx.textStr(String.fromCharCode(65 + i), p.x + 16, p.y - 10, { size: font });
      });
    }
    const radiusKind = oneOf(s.radius, ["none", "radius", "diameter"], "none");
    if (radiusKind !== "none" && held !== "hill" && held !== "dip") {
      const p0 = posOf(pointNames[0]);
      if (radiusKind === "radius") ctx.dim(centreV.x, centreV.y, p0.x, p0.y, ink);
      else {
        const opp = pt(2 * centreV.x - p0.x, 2 * centreV.y - p0.y);
        ctx.dim(p0.x, p0.y, opp.x, opp.y, ink);
      }
      ctx.textLbl(topLbl(s, d, "radiusLabel"), (centreV.x + p0.x) / 2 + 12, (centreV.y + p0.y) / 2, { size: font });
    }
    return ctx.str();
  }
  // Conical pendulum
  {
    const thetaDeg = intField(s, d, "angle", 15, 60);
    const th = (thetaDeg * Math.PI) / 180;
    const pivot: Pt = { x: centre.x - bw * 0.16, y: box.y0 + 26 * f };
    const Lpx = clamp(bh * 0.62, 80, 260);
    const Rx = Lpx * Math.sin(th);
    const vert = Lpx * Math.cos(th);
    const squash = 0.22;
    const ellC: Pt = { x: pivot.x, y: pivot.y + vert };
    const objP: Pt = { x: ellC.x + Rx, y: ellC.y };
    ceilingLine(ctx, pivot.x - 80 * f, pivot.x + 80 * f, pivot.y - 6, ink);
    ctx.circle(pivot.x, pivot.y, 3.5, ink, ink, 1.5);
    ctx.polyline(circlePts(ellC, Rx, squash), ink, { width: 1.8, dash: "8 6" });
    ctx.line(pivot.x, pivot.y, objP.x, objP.y, ink, { width: 2 });
    ctx.line(pivot.x, pivot.y, pivot.x, pivot.y + vert, ink, { width: 1.5, dash: "6 5" });
    if (boolVal(s.angleMark, false)) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 16; i++) {
        const ang = (90 - thetaDeg) + (thetaDeg * i) / 16;
        pts.push(addPt(pivot, direction(ang), 38 * f));
      }
      ctx.polyline(pts, ink, { width: 1.8 });
      const midD = direction(90 - thetaDeg / 2);
      ctx.textLbl(topLbl(s, d, "angleLabel"), pivot.x + midD.x * 56 * f, pivot.y + midD.y * 56 * f + font * 0.35, { size: font });
    }
    const strMid = pt((pivot.x + objP.x) / 2, (pivot.y + objP.y) / 2);
    ctx.textLbl(topLbl(s, d, "lengthLabel"), strMid.x - 12, strMid.y, { size: font, anchor: "end" });
    const kindO = oneOf(s.object, ["ball", "block"], "ball");
    const gravLen = 62 * f;
    const tensLen = Math.min(Math.hypot(objP.x - pivot.x, objP.y - pivot.y), gravLen / Math.max(Math.cos(th), 0.2));
    const tensDir: Pt = pt((pivot.x - objP.x) / (Lpx || 1), (pivot.y - objP.y) / (Lpx || 1));
    if (boolVal(s.forces, true)) {
      const gTip = drawVecC(objP, pt(0, 1), gravLen, vLbl("gravityLabel"), false, 4, pt(objP.x + 16, objP.y + gravLen));
      void gTip;
      const tTip = drawVecC(objP, tensDir, tensLen, vLbl("tensionLabel"), false, 2, pt(objP.x + tensDir.x * tensLen + 10, objP.y + tensDir.y * tensLen));
      if (boolVal(s.components, false)) {
        const txLen = tensLen * Math.sin(th), tyLen = tensLen * Math.cos(th);
        const xTip = pt(objP.x - txLen, objP.y);
        const yTip2 = pt(objP.x, objP.y - tyLen);
        ctx.line(objP.x, objP.y, xTip.x, xTip.y, ink, { width: 1.8, dash: "7 5" });
        ctx.line(objP.x, objP.y, yTip2.x, yTip2.y, ink, { width: 1.8, dash: "7 5" });
        ctx.line(tTip.x, tTip.y, xTip.x, xTip.y, ink, { width: 1.3, dash: "4 4" });
        ctx.line(tTip.x, tTip.y, yTip2.x, yTip2.y, ink, { width: 1.3, dash: "4 4" });
        ctx.textLbl(topLbl(s, d, "xLabel"), xTip.x, xTip.y - 8, { size: font });
        ctx.textLbl(topLbl(s, d, "yLabel"), yTip2.x + 14, yTip2.y + font * 0.35, { size: font, anchor: "start" });
      }
    }
    if (boolVal(s.acceleration, true)) {
      drawVecC(objP, pt(-1, 0), 54 * f, vLbl("accelerationLabel"), true, 1, pt(objP.x - 54 * f, objP.y - 14));
    }
    centredObject(ctx, kindO, objP, 0, objSizePx, pal, ink, topLbl(s, d, "objectLabel"));
    if (boolVal(s.velocity, true)) {
      const into = oneOf(s.velocityInto, ["out", "in"], "out") === "in";
      const sym = pt(objP.x, objP.y - objSizePx / 2 - 16 * f);
      if (into) {
        ctx.line(sym.x - 6, sym.y - 6, sym.x + 6, sym.y + 6, ink, { width: 2 });
        ctx.line(sym.x - 6, sym.y + 6, sym.x + 6, sym.y - 6, ink, { width: 2 });
      } else {
        ctx.circle(sym.x, sym.y, 7, "none", ink, 2);
        ctx.circle(sym.x, sym.y, 2.2, ink, ink, 1.4);
      }
      ctx.textLbl(vLbl("velocityLabel"), sym.x + 14, sym.y + font * 0.35, { size: font, anchor: "start" });
    }
    const radiusKind = oneOf(s.radius, ["none", "radius", "diameter"], "none");
    if (radiusKind === "radius") {
      ctx.dim(ellC.x, ellC.y, objP.x, objP.y, ink);
      ctx.textLbl(topLbl(s, d, "radiusLabel"), (ellC.x + objP.x) / 2, ellC.y - 8, { size: font });
    } else if (radiusKind === "diameter") {
      ctx.dim(ellC.x - Rx, ellC.y, ellC.x + Rx, ellC.y, ink);
      ctx.textLbl(topLbl(s, d, "radiusLabel"), ellC.x, ellC.y - 8, { size: font });
    }
    if (boolVal(s.angularSpeed, false)) {
      const rArc = Rx + 18 * f;
      const pts: Pt[] = [];
      for (let i = 0; i <= 24; i++) {
        const ang = Math.PI + (Math.PI * i) / 24;
        pts.push(pt(ellC.x + rArc * Math.cos(ang), ellC.y + squash * rArc * Math.sin(ang)));
      }
      ctx.polyline(pts, vecPaint(3), { width: 2 });
      const endP = pts[pts.length - 1];
      ctx.polygon([endP, pt(endP.x - 10, endP.y - 5), pt(endP.x - 2, endP.y + 6)], vecPaint(3), undefined);
      ctx.textLbl(topLbl(s, d, "omegaLabel"), ellC.x, ellC.y - squash * rArc - 8, { size: font, paint: vecPaint(3) });
    }
    if (boolVal(s.pointLabels, false)) ctx.textStr("A", objP.x + objSizePx / 2 + 10, objP.y - 8, { size: font });
    return ctx.str();
  }
};

// ================= Roller Coaster =================
const rollerDefaults: Record<string, unknown> = {
  points: [
    { height: 40, label: { mode: "text", text: "A" }, heightLabel: { mode: "text", text: "40 m" }, rough: false, lengthLabel: { mode: "text", text: "d" } },
    { height: 10, label: { mode: "text", text: "B" }, heightLabel: { mode: "text", text: "10 m" }, rough: false, lengthLabel: { mode: "text", text: "d" } },
    { height: 25, label: { mode: "text", text: "C" }, heightLabel: { mode: "text", text: "25 m" }, rough: false, lengthLabel: { mode: "text", text: "d" } },
    { height: 5, label: { mode: "text", text: "D" }, heightLabel: { mode: "text", text: "5 m" }, rough: false, lengthLabel: { mode: "text", text: "d" } },
  ],
  loopAt: 0, loopRadius: 8, radiusLabel: { mode: "text", text: "R" }, loopTopLabel: { mode: "none", text: "top" },
  object: "cart", objectSize: 0.6, objectLabel: { mode: "text", text: "m" }, objectAt: 1, objectOnLoop: false,
  velocity: "none", velocityLabel: { mode: "text", text: "v" }, roughLabel: { mode: "text", text: "mu_k" },
  ground: true, mirror: false, color: false,
};
function monotoneSlopes(xs: number[], ys: number[]): number[] {
  const h = xs.slice(1).map((x, i) => x - xs[i]);
  const dd = h.map((hk, i) => (ys[i + 1] - ys[i]) / hk);
  return xs.map((_x, i) => {
    if (i === 0 || i === xs.length - 1) return 0;
    const d0 = dd[i - 1], d1 = dd[i];
    if (d0 * d1 <= 0) return 0;
    const h0 = h[i - 1], h1 = h[i];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  });
}
const rollerRender: Render = (s, W, H, pal) => {
  const d = rollerDefaults;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const rawPts: Record<string, unknown>[] = Array.isArray(s.points) && s.points.length >= 2 ? listVal(s.points, 8) : ((d.points as Record<string, unknown>[]) ?? []);
  interface TP { height: number; label: Lbl; heightLabel: Lbl; rough: boolean; lengthLabel: Lbl }
  const rows: TP[] = rawPts.slice(0, 8).map((r, i) => {
    const hh = num(r.height, 0, 0, 100);
    return {
      height: hh,
      label: itemLbl(r, "label", { mode: "text", text: letters[i] ?? "A" }),
      heightLabel: itemLbl(r, "heightLabel", { mode: "text", text: `${plainNum(hh)} m` }),
      rough: boolVal(r.rough, false),
      lengthLabel: itemLbl(r, "lengthLabel", { mode: "text", text: "d" }),
    };
  });
  while (rows.length < 2) rows.push({ height: 10, label: { mode: "text", text: letters[rows.length] ?? "A" }, heightLabel: { mode: "text", text: "10 m" }, rough: false, lengthLabel: { mode: "text", text: "d" } });
  const n = rows.length;
  let loopAt = intField(s, d, "loopAt", 0, 8);
  if (loopAt > n) loopAt = 0;
  const loopIdx = loopAt >= 1 ? loopAt - 1 : -1;
  const loopRadiusU = num(s.loopRadius, 8, 2, 50);
  const objKindRaw = oneOf(s.object, ["cart", "ball", "block", "none"], "cart");
  const objOnLoop = boolVal(s.objectOnLoop, false) && loopIdx >= 0 && objKindRaw !== "none";
  let objectAt = intField(s, d, "objectAt", 1, 8);
  if (objectAt > n) objectAt = n;
  const objIdx = objKindRaw === "none" || objOnLoop ? -1 : objectAt - 1;
  const objSize = num(s.objectSize, 0.6, 0.3, 1.2);
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 400), 0.3, 1.3);
  // Length-mark runs (for reserving space).
  interface Run { from: number; to: number; label: Lbl }
  const runs: Run[] = [];
  rows.slice(0, -1).forEach((p, i) => {
    if (!p.rough) return;
    const before = runs[runs.length - 1];
    if (p.lengthLabel.mode !== "none") runs.push({ from: i, to: i + 1, label: p.lengthLabel });
    else if (before && before.to === i) before.to = i + 1;
  });
  const groundY = box.y1 - (runs.length ? 46 * f + 14 : 20 * f);
  const topLim = box.y0 + 18 * f;
  const tallest = Math.max(1, ...rows.map((p) => p.height), loopIdx >= 0 ? rows[loopIdx].height + 2 * loopRadiusU : 0);
  const scaleY = Math.max(0.1, (groundY - topLim) / tallest);
  const leadNeed = objKindRaw !== "none" && !objOnLoop ? objW(objKindRaw as ObjKind, objSize) * f * 0.5 + 8 * f : 0;
  const leadL = objIdx === 0 ? leadNeed : 10 * f;
  const leadR = objIdx === n - 1 ? leadNeed : 10 * f;
  const x0trk = box.x0 + leadL, x1trk = box.x1 - leadR;
  const spacingX = n > 1 ? (x1trk - x0trk) / (n - 1) : bw * 0.5;
  const xsU = rows.map((_p, i) => x0trk + i * spacingX);
  const CX2 = (box.x0 + box.x1) / 2;
  const X = (x: number) => (mirror ? 2 * CX2 - x : x);
  const XD = (v: number) => (mirror ? -v : v);
  const ysU = rows.map((p) => groundY - p.height * scaleY);
  const slopes = monotoneSlopes(xsU, ysU);
  const curveSample = (x: number): { y: number; slope: number } => {
    if (x <= xsU[0]) return { y: ysU[0], slope: 0 };
    if (x >= xsU[n - 1]) return { y: ysU[n - 1], slope: 0 };
    let kk = 0;
    while (kk < n - 2 && xsU[kk + 1] < x) kk++;
    const hh = xsU[kk + 1] - xsU[kk];
    const t = (x - xsU[kk]) / hh;
    const t2 = t * t, t3 = t2 * t;
    const y = (2 * t3 - 3 * t2 + 1) * ysU[kk] + (t3 - 2 * t2 + t) * hh * slopes[kk] + (-2 * t3 + 3 * t2) * ysU[kk + 1] + (t3 - t2) * hh * slopes[kk + 1];
    const slope = ((6 * t2 - 6 * t) * ysU[kk] + (-6 * t2 + 6 * t) * ysU[kk + 1]) / hh + (3 * t2 - 4 * t + 1) * slopes[kk] + (3 * t2 - 2 * t) * slopes[kk + 1];
    return { y, slope };
  };
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 13;
  const trackPaint = useColor ? seriesPaint(pal, 0) : ink;
  // Supports + ground
  if (boolVal(s.ground, true)) {
    ctx.line(box.x0 + 6, groundY, box.x1 - 6, groundY, ink, { width: 2.2 });
    for (let x = box.x0 + 10; x < box.x1 - 12; x += 13 * f) ctx.line(X(x + 7 * f), groundY, X(x), groundY + 9 * f, ink, { width: 1.3 });
  }
  for (let i = 0; i < n; i++) {
    ctx.line(X(xsU[i]), ysU[i] + 2, X(xsU[i]), groundY, ink, { width: 1.5 });
  }
  // Track curve (with flat leads)
  const trackPts: Pt[] = [];
  const xStart = xsU[0] - (objIdx === 0 ? leadNeed : 0);
  const xEnd = xsU[n - 1] + (objIdx === n - 1 ? leadNeed : 0);
  for (let i = 0; i <= 160; i++) {
    const x = xStart + ((xEnd - xStart) * i) / 160;
    const { y } = curveSample(clamp(x, xsU[0], xsU[n - 1]));
    trackPts.push(pt(X(x), y));
  }
  ctx.polyline(trackPts, trackPaint, { width: 3.2 });
  // Rough hatching under rough stretches
  rows.slice(0, -1).forEach((p, i) => {
    if (!p.rough) return;
    for (let x = xsU[i] + 6 * f; x < xsU[i + 1] - 4; x += 12 * f) {
      const { y } = curveSample(x);
      ctx.line(X(x), y + 3, X(x - 6 * f), y + 10 * f, ink, { width: 1.3 });
    }
  });
  // Loop
  let loopCentre: Pt | null = null; let loopRpx = 0;
  if (loopIdx >= 0) {
    loopRpx = clamp(Math.min(loopRadiusU * scaleY, spacingX * 0.92), 6, Math.max(8, groundY - topLim));
    const lx = xsU[loopIdx], ly = ysU[loopIdx];
    loopCentre = pt(lx, ly - loopRpx);
    const pts: Pt[] = [];
    for (let i = 0; i <= 56; i++) {
      const ang = (2 * Math.PI * i) / 56;
      pts.push(pt(X(loopCentre.x + loopRpx * Math.cos(ang)), loopCentre.y + loopRpx * Math.sin(ang)));
    }
    ctx.polyline(pts, trackPaint, { width: 2.6 });
    const topP = pt(X(loopCentre.x), loopCentre.y - loopRpx);
    const radLbl = topLbl(s, d, "radiusLabel");
    if (shows(radLbl)) {
      ctx.dim(topP.x, topP.y, topP.x, loopCentre.y, ink);
      ctx.textLbl(radLbl, topP.x + (mirror ? -12 : 12), (topP.y + loopCentre.y) / 2 + font * 0.35, { size: font, anchor: mirror ? "end" : "start" });
    }
    const topLbl2 = topLbl(s, d, "loopTopLabel");
    if (shows(topLbl2)) ctx.textLbl(topLbl2, topP.x, topP.y - 8, { size: font });
  }
  // Height marks + point labels/dots
  rows.forEach((p, i) => {
    const x = xsU[i], y = ysU[i];
    if (shows(p.label)) {
      ctx.circle(X(x), y, 4.5, ink, ink, 1.5);
      const objHere = i === objIdx;
      ctx.textLbl(p.label, X(x) + (objHere ? XD(22 * f) : 0), y - 12, { size: font + 1 });
    }
    if (p.heightLabel.mode !== "none" && p.height > 0.05) {
      const dx3 = x + XD(14 * f);
      ctx.line(X(x) + XD(3), y, X(dx3), y, ink, { width: 1.2 });
      ctx.dim(X(dx3), groundY, X(dx3), y, ink);
      const nearRight = !mirror && dx3 > box.x1 - 52;
      const nearLeft = mirror && dx3 < box.x0 + 52;
      ctx.textLbl(p.heightLabel, X(dx3) + (nearRight || nearLeft ? XD(-10 * f) : XD(10 * f)), (groundY + y) / 2 + font * 0.35, { size: font, anchor: nearRight || nearLeft ? (mirror ? "start" : "end") : mirror ? "end" : "start" });
    }
  });
  // Length marks under rough stretches
  for (const run of runs) {
    const xA = xsU[run.from], xB = xsU[run.to];
    const yM = groundY + 26 * f;
    ctx.line(X(xA), groundY + 3, X(xA), yM + 5, ink, { width: 1.3, dash: "4 4" });
    ctx.line(X(xB), groundY + 3, X(xB), yM + 5, ink, { width: 1.3, dash: "4 4" });
    ctx.dim(X(xA), yM, X(xB), yM, ink);
    ctx.textLbl(run.label, X((xA + xB) / 2), yM + font + 6, { size: font });
  }
  const roughLbl = topLbl(s, d, "roughLabel");
  const firstRough = rows.findIndex((p) => p.rough);
  if (firstRough >= 0 && shows(roughLbl)) {
    const mx3 = (xsU[firstRough] + xsU[firstRough + 1]) / 2;
    const { y } = curveSample(mx3);
    ctx.textLbl(roughLbl, X(mx3), y + 22 * f + font, { size: font });
  }
  // Object
  if (objKindRaw !== "none") {
    const kindO = objKindRaw as ObjKind;
    const osize = objSize * f;
    let oBase: Pt; let oRight: Pt; let oUp: Pt; let oMid: Pt; let oSlope = 0;
    if (objOnLoop && loopCentre) {
      oBase = pt(loopCentre.x, loopCentre.y - loopRpx + objH(kindO, objSize) * f);
      oRight = pt(XD(-1), 0); oUp = pt(0, 1);
      oMid = pt(loopCentre.x, loopCentre.y - loopRpx + (objH(kindO, objSize) * f) / 2);
    } else if (objIdx >= 0) {
      const x = xsU[objIdx];
      const { y, slope } = curveSample(x);
      oSlope = XD(slope);
      const nn = Math.hypot(1, slope) || 1;
      oRight = pt(XD(1 / nn), slope / nn);
      oUp = pt(XD(slope / nn), -1 / nn);
      oBase = pt(X(x), y);
      oMid = pt(oBase.x + oUp.x * (objH(kindO, objSize) * f) / 2, oBase.y + oUp.y * (objH(kindO, objSize) * f) / 2);
    } else {
      oBase = pt(0, 0); oRight = pt(1, 0); oUp = pt(0, -1); oMid = pt(0, 0);
    }
    const velKind = oneOf(s.velocity, ["none", "forward", "back"], "none");
    if (velKind !== "none" && (objIdx >= 0 || objOnLoop)) {
      let dv: Pt;
      if (objOnLoop) dv = pt(velKind === "forward" ? XD(1) : XD(-1), 0);
      else {
        const nn = Math.hypot(1, oSlope) || 1;
        dv = velKind === "forward" ? pt(XD(1 / nn), oSlope / nn) : pt(XD(-1 / nn), -oSlope / nn);
      }
      const vTip = pt(oMid.x + dv.x * 56 * f, oMid.y + dv.y * 56 * f);
      ctx.arrow(oMid.x, oMid.y, vTip.x, vTip.y, ink, { width: 2.4, dash: "8 5" });
      ctx.textLbl(topLbl(s, d, "velocityLabel"), vTip.x + dv.x * 12, vTip.y + dv.y * 12 + font * 0.35, { size: font });
    }
    if (objIdx >= 0 || objOnLoop) {
      drawObject(ctx, kindO, oBase, oRight, oUp, osize, { fill: knockoutFill(pal), label: topLbl(s, d, "objectLabel"), labelSize: font - 1 });
    }
  }
  return ctx.str();
};

// ================= Lever =================
const leverDefaults: Record<string, unknown> = {
  class: "1", effortArm: 1.5, loadArm: 0.5, lengthUnit: "m", load: 300, loadUnit: "N", loadShown: "block",
  loadLabel: { mode: "text", text: "" }, effortLabel: { mode: "text", text: "" },
  effortArmLabel: { mode: "text", text: "" }, loadArmLabel: { mode: "text", text: "" },
  effortName: { mode: "text", text: "Effort" }, loadName: { mode: "text", text: "Load" }, fulcrumName: { mode: "text", text: "Fulcrum" },
  arms: true, mirror: false, color: false, labelSize: "medium",
  titleMode: "none", title: "", answerKey: false,
};
function sig3Num(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "0";
  return expanded(n.toPrecision(3));
}
const comesEven = (n: number) => !Number.isFinite(n) || n === 0 || Number(n.toPrecision(3)) === Number(n.toPrecision(12));
const workedNum = (n: number) => (comesEven(n) ? exactNum(n) : sig3Num(n));
const leverRender: Render = (s, W, H, pal) => {
  const d = leverDefaults;
  const cls = oneOf(s.class, ["1", "2", "3"], "1");
  const thousandths = (v: number) => Math.round(v * 1000) / 1000;
  let effortArm = thousandths(num(s.effortArm, 1.5, 0.1, 999));
  let loadArm = thousandths(num(s.loadArm, 0.5, 0.1, 999));
  const suit = cls === "1" || (cls === "2" ? effortArm >= loadArm : effortArm <= loadArm);
  if (!suit) { const tmp = effortArm; effortArm = loadArm; loadArm = tmp; }
  const lengthUnit = oneOf(s.lengthUnit, ["cm", "m", "in", "ft"], "m");
  const loadVal = thousandths(num(s.load, 300, 0.1, 9999));
  const loadUnit = oneOf(s.loadUnit, ["N", "lb", "kg", "g"], "N");
  const mass = loadUnit === "kg" || loadUnit === "g";
  const kg = loadUnit === "g" ? loadVal / 1000 : loadVal;
  const weight = mass ? kg * 9.8 : loadVal;
  const forceUnit = loadUnit === "lb" ? "lb" : "N";
  const advantage = effortArm && loadArm ? effortArm / loadArm : 1;
  const effort = effortArm ? (weight * loadArm) / effortArm : 0;
  const values = {
    load: `${exactNum(loadVal)} ${loadUnit}`,
    effort: `${workedNum(effort)} ${forceUnit}`,
    effortArm: `${exactNum(effortArm)} ${lengthUnit}`,
    loadArm: `${exactNum(loadArm)} ${lengthUnit}`,
  };
  const answerLines: string[] = boolVal(s.answerKey, false) ? (() => {
    const isEq = (nv: number) => (comesEven(nv) ? "=" : "≈");
    const wTxt = `${workedNum(weight)} ${forceUnit}`;
    const lines = [`Class ${cls} lever`];
    if (loadUnit === "kg") lines.push(`Load = ${values.load} × 9.8 N/kg ${isEq(weight)} ${wTxt}`);
    if (loadUnit === "g") lines.push(`Load = ${values.load} = ${exactNum(kg)} kg, and ${exactNum(kg)} kg × 9.8 N/kg ${isEq(weight)} ${wTxt}`);
    lines.push(`MA = effort arm ÷ load arm = ${values.effortArm} ÷ ${values.loadArm} ${isEq(advantage)} ${workedNum(advantage)}`);
    const effortIs = comesEven(weight) ? isEq(effort) : "≈";
    lines.push(comesEven(advantage)
      ? `Effort = ${wTxt} ÷ ${workedNum(advantage)} ${effortIs} ${values.effort}`
      : `Effort = ${wTxt} × ${values.loadArm} ÷ ${values.effortArm} ${effortIs} ${values.effort}`);
    return lines;
  })() : [];
  const title = getTitle(s, d);
  const box = frameBox(W, H, title, Math.min(answerLines.length, 4));
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 13.5 * labelScaleOf(s);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 400), 0.3, 1.3);
  const beamLen = Math.min(bw * 0.84, 480 * f * 1.6);
  const overhang = 30 * f * (beamLen / (480 * f || 1));
  const spanDrawn = Math.max(beamLen - 2 * overhang, 40);
  const minArm = 0.15 * beamLen;
  let loadDrawn: number, effortDrawn: number;
  if (cls === "1") {
    const raw = (spanDrawn * loadArm) / Math.max(loadArm + effortArm, 1e-9);
    loadDrawn = clamp(raw, minArm, Math.max(minArm, spanDrawn - minArm));
    effortDrawn = spanDrawn - loadDrawn;
  } else {
    const raw = (spanDrawn * Math.min(effortArm, loadArm)) / Math.max(Math.max(effortArm, loadArm), 1e-9);
    const shortA = clamp(raw, minArm, Math.max(minArm, spanDrawn - minArm));
    if (cls === "2") { effortDrawn = spanDrawn; loadDrawn = shortA; }
    else { effortDrawn = shortA; loadDrawn = spanDrawn; }
  }
  const left0 = (box.x0 + bowLeft(box, beamLen, cls)) ;
  function bowLeft(b: Box2, bl: number, c: string) { return Math.max(6, (b.x1 - b.x0 - bl) / 2 + (c === "1" ? 0 : 24 * f)); }
  const beamTop = box.y0 + bh * 0.4;
  const thick = clamp(14 * f, 7, 18);
  const CX2 = (box.x0 + box.x1) / 2;
  const X = (x: number) => (mirror ? 2 * CX2 - x : x);
  const xLoad = cls === "1" ? left0 + overhang : left0 + overhang + loadDrawn;
  const xFulcrum = cls === "1" ? left0 + overhang + loadDrawn : left0 + overhang;
  const xEffort = cls === "1" ? left0 + overhang + spanDrawn : left0 + overhang + effortDrawn;
  const beamBottom = beamTop + thick;
  const fulcrumH = 54 * f;
  const groundY = beamBottom + fulcrumH;
  // Arrow lengths (bigger force longest).
  const bigF = Math.max(effort, weight, 1e-9);
  const lenFor = (fv: number) => clamp((110 * f * fv) / bigF, 34 * f, 104 * f);
  const effortLen = lenFor(effort), loadLen = lenFor(weight);
  const asBlock = oneOf(s.loadShown, ["block", "arrow"], "block") === "block" || mass;
  const blockSize = 0.85 * (beamLen / 480);
  const blockH = objH("block", blockSize), blockW = objW("block", blockSize);
  const valueLbl = (key: string, val: string): Lbl => {
    const l = topLbl(s, d, key);
    return l.mode === "text" && !l.text.trim() ? { mode: "text", text: val } : l;
  };
  const loadValLbl = valueLbl("loadLabel", values.load);
  const effortValLbl = valueLbl("effortLabel", values.effort);
  const loadNameLbl = topLbl(s, d, "loadName");
  const effortNameLbl = topLbl(s, d, "effortName");
  const effPaint = useColor ? seriesPaint(pal, 0) : ink;
  const loadPaint = useColor ? seriesPaint(pal, 1) : ink;
  // Effort arrow
  if (cls === "1") ctx.arrow(X(xEffort), beamTop - effortLen, X(xEffort), beamTop, effPaint, { width: 2.6 });
  else ctx.arrow(X(xEffort), beamTop, X(xEffort), beamTop - effortLen, effPaint, { width: 2.6 });
  // Load arrow (when not a block)
  if (!asBlock) ctx.arrow(X(xLoad), beamTop - loadLen, X(xLoad), beamTop, loadPaint, { width: 2.6 });
  // Beam
  ctx.rect(X(left0), beamTop, beamLen, thick, knockoutFill(pal), ink, 2.2);
  // Fulcrum
  const fHalf = fulcrumH * 0.55;
  ctx.polygon([pt(X(xFulcrum), beamBottom), pt(X(xFulcrum - fHalf), groundY), pt(X(xFulcrum + fHalf), groundY)], knockoutFill(pal), ink, 2.2);
  const gL = xFulcrum - fHalf - 20 * f, gR = xFulcrum + fHalf + 20 * f;
  ctx.line(X(gL), groundY, X(gR), groundY, ink, { width: 2.2 });
  for (let x = gL + 4; x < gR; x += 13 * f) ctx.line(X(x + 7 * f), groundY, X(x), groundY + 9 * f, ink, { width: 1.3 });
  // Load block
  if (asBlock) {
    drawObject(ctx, "block", pt(X(xLoad), beamTop), pt(mirror ? -1 : 1, 0), pt(0, -1), blockSize, { fill: knockoutFill(pal) });
  }
  // Arms dimension lines under the fulcrum ground
  if (boolVal(s.arms, true)) {
    const y0m = groundY + 9 * f + 16;
    const rowGap = 26;
    const ptsArm: { x: number; lbl: Lbl; side: number }[] = [
      { x: xLoad, lbl: valueLbl("loadArmLabel", values.loadArm), side: Math.sign(xLoad - xFulcrum) || 1 },
      { x: xEffort, lbl: valueLbl("effortArmLabel", values.effortArm), side: Math.sign(xEffort - xFulcrum) || 1 },
    ];
    const bySide = new Map<number, { x: number; lbl: Lbl }[]>();
    for (const p of ptsArm) {
      const arr = bySide.get(p.side) ?? [];
      arr.push(p); bySide.set(p.side, arr);
    }
    for (const arr of bySide.values()) {
      arr.sort((a2, b2) => Math.abs(a2.x - xFulcrum) - Math.abs(b2.x - xFulcrum));
      arr.forEach((p, row) => {
        const ym = y0m + row * rowGap;
        ctx.line(X(p.x), beamBottom + 4, X(p.x), ym + 5, ink, { width: 1.2, dash: "5 4" });
        ctx.line(X(xFulcrum), beamBottom + 4, X(xFulcrum), ym + 5, ink, { width: 1.2, dash: "5 4" });
        ctx.dim(X(Math.min(p.x, xFulcrum)), ym, X(Math.max(p.x, xFulcrum)), ym, ink);
        if (shows(p.lbl)) ctx.textLbl(p.lbl, X((p.x + xFulcrum) / 2), ym - 6, { size: font });
      });
    }
  }
  // Names/values above
  const stackAbove = (xAbs: number, topY: number, valLbl: Lbl, nameLbl: Lbl, paint: string) => {
    let yy = topY - 8;
    if (shows(valLbl)) { ctx.textLbl(valLbl, xAbs, yy, { size: font, paint }); yy -= font + 5; }
    if (shows(nameLbl)) ctx.textLbl(nameLbl, xAbs, yy, { size: font });
  };
  stackAbove(X(xLoad), asBlock ? beamTop - blockH : beamTop - loadLen, loadValLbl, loadNameLbl, loadPaint);
  stackAbove(X(xEffort), beamTop - effortLen, effortValLbl, effortNameLbl, effPaint);
  const fulName = topLbl(s, d, "fulcrumName");
  if (shows(fulName)) {
    const fx2 = X(xFulcrum) + (mirror ? -1 : 1) * (fHalf + 26 * f);
    ctx.textLbl(fulName, fx2, beamBottom + fulcrumH * 0.55 + font * 0.35, { size: font, anchor: mirror ? "end" : "start" });
  }
  void blockW;
  if (answerLines.length) drawAnswerLines(ctx, answerLines, W, H);
  return ctx.str();
};

// ================= Torque =================
const torqueDefaults: Record<string, unknown> = {
  support: "pivot", length: 1, lengthUnit: "m", pivot: 0.5, supportA: 0, supportB: 1,
  loads: [
    { kind: "hanging", position: 0.3, value: 6, label: { mode: "text", text: "" }, distanceLabel: { mode: "text", text: "" }, shape: "block", size: 1 },
    { kind: "hanging", position: 0.9, value: 3, label: { mode: "text", text: "" }, distanceLabel: { mode: "text", text: "" }, shape: "block", size: 1 },
  ],
  unit: "N", g: "9.8", beamWeight: 0, beamLabel: { mode: "text", text: "" },
  distances: true, lengthMark: false, lengthLabel: { mode: "text", text: "" },
  weightArrows: false, supportForces: false, supportLabel: { mode: "text", text: "F" }, tensionLabel: { mode: "text", text: "T" },
  supportNames: true, cable: true, cableAt: 1, cableAngle: 30, angleLabel: { mode: "text", text: "theta" },
  mirror: false, color: false, momentLabel: { mode: "text", text: "M" },
};
interface TorqueLoad { kind: string; position: number; value: number; label: Lbl; distanceLabel: Lbl; shape: string; size: number }
const torqueRender: Render = (s, W, H, pal) => {
  const d = torqueDefaults;
  const support = oneOf(s.support, ["pivot", "two", "wall"], "pivot");
  const lenU = oneOf(s.lengthUnit, ["m", "cm"], "m");
  const beamLenU = num(s.length, 1, 0.1, 100);
  const onBeam = (x: number) => clamp(x, 0, beamLenU);
  const pivotU = onBeam(num(s.pivot, 0.5, 0, 100));
  const supAU = onBeam(num(s.supportA, 0, 0, 100));
  const supBU = onBeam(num(s.supportB, 1, 0, 100));
  const cableAtU = onBeam(num(s.cableAt, 1, 0, 100));
  const unitV = oneOf(s.unit, ["N", "kg", "g"], "N");
  const rawLoads: Record<string, unknown>[] = Array.isArray(s.loads) ? listVal(s.loads, 6) : ((d.loads as Record<string, unknown>[]) ?? []);
  const loads: TorqueLoad[] = rawLoads.map((r) => ({
    kind: oneOf(r.kind, ["hanging", "resting", "down", "up"], "hanging"),
    position: num(r.position, 0.3, 0, 100),
    value: num(r.value, 6, 0, 99999),
    label: itemLbl(r, "label", { mode: "text", text: "" }),
    distanceLabel: itemLbl(r, "distanceLabel", { mode: "text", text: "" }),
    shape: oneOf(r.shape, ["block", "ball"], "block"),
    size: num(r.size, 1, 0.5, 2),
  }));
  const beamWeight = num(s.beamWeight, 0, 0, 99999);
  const valueTextOf = (v: number) => `${exactNum(v)} ${unitV}`;
  const distTextOf = (dv: number) => `${exactNum(Math.abs(dv))} ${lenU}`;
  const valLblOf = (l: Lbl, val: string): Lbl => (l.mode === "text" && !l.text.trim() ? { mode: "text", text: val } : l);
  const refU = support === "pivot" ? pivotU : support === "two" ? supAU : 0;
  const mirror = boolVal(s.mirror, false);
  const useColor = boolVal(s.color, false);
  const box = frameBox(W, H, { mode: "none", text: "" }, 0);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 420), 0.3, 1.3);
  const ctx = new Ctx(W, H, pal);
  const ink = pal.ink;
  const font = 13;
  const CX2 = (box.x0 + box.x1) / 2;
  const X = (x: number) => (mirror ? 2 * CX2 - x : x);
  const isWall = support === "wall";
  const wallX0 = box.x0 + bw * 0.15;
  const beamLenPx = isWall ? bw * 0.68 : bw * 0.8;
  const beamLeft0 = isWall ? wallX0 : CX2 - beamLenPx / 2;
  const xOfPos = (posU: number) => beamLeft0 + (clamp(posU, 0, beamLenU) / Math.max(beamLenU, 1e-9)) * beamLenPx;
  // Rows for distance marks: per side sorted by distance.
  interface DistMark { loadIdx: number; row: number }
  const distMarks: DistMark[] = [];
  if (boolVal(s.distances, true)) {
    for (const sideSign of [-1, 1]) {
      const onSide = loads.map((l, i) => ({ i, dv: (l.position - refU) * sideSign })).filter((q) => q.dv > 0.05).sort((x, y) => x.dv - y.dv);
      onSide.forEach((q, row) => distMarks.push({ loadIdx: q.i, row }));
    }
  }
  const nRows = distMarks.length ? Math.max(...distMarks.map((m) => m.row)) + 1 : 0;
  const hasResting = loads.some((l) => l.kind === "resting");
  const thick = clamp(12 * f, 6, 16);
  const beamTop = Math.min(box.y1 - bh * 0.3, box.y0 + 16 + nRows * 30 + (hasResting ? 66 * f : 22 * f));
  const beamBottom = beamTop + thick;
  const wallTop = box.y0 + 8, wallBot = Math.max(beamBottom + 60 * f, box.y1 - 26 * f);
  let maxGroundY = beamBottom;
  const drawFulcrumAt = (posU: number) => {
    const fx3 = xOfPos(posU);
    const fh = 44 * f;
    const halfF = fh * 0.55;
    ctx.polygon([pt(X(fx3), beamBottom), pt(X(fx3 - halfF), beamBottom + fh), pt(X(fx3 + halfF), beamBottom + fh)], knockoutFill(pal), ink, 2.2);
    ctx.line(X(fx3 - halfF - 20 * f), beamBottom + fh, X(fx3 + halfF + 20 * f), beamBottom + fh, ink, { width: 2.2 });
    for (let x = fx3 - halfF - 20 * f + 4; x < fx3 + halfF + 20 * f - 2; x += 13 * f) ctx.line(X(x + 7 * f), beamBottom + fh, X(x), beamBottom + fh + 9 * f, ink, { width: 1.3 });
    maxGroundY = Math.max(maxGroundY, beamBottom + fh + 9 * f);
    return { fx: fx3, groundY: beamBottom + fh };
  };
  // Wall first (behind beam end).
  if (isWall) {
    ctx.line(X(wallX0), wallTop, X(wallX0), wallBot, ink, { width: 2.6 });
    for (let y = wallTop + 4; y < wallBot; y += 13 * f) ctx.line(X(wallX0), y, X(wallX0) + (mirror ? 9 * f : -9 * f), y + 7 * f, ink, { width: 1.4 });
    maxGroundY = Math.max(maxGroundY, wallBot);
  }
  // Cable (drawn before loads so loads sit over beam joins cleanly)
  let cableInfo: { atX: number; wallY: number } | null = null;
  if (isWall && boolVal(s.cable, true)) {
    const atX0 = xOfPos(cableAtU);
    const angC = intField(s, d, "cableAngle", 15, 75);
    const rise = Math.abs(atX0 - wallX0) * Math.tan((angC * Math.PI) / 180);
    const wallY = Math.max(box.y0 + 12, beamTop - rise);
    cableInfo = { atX: atX0, wallY };
    ctx.line(X(atX0), beamTop, X(wallX0), wallY, ink, { width: 2 });
    // Angle arc at cableAt between beam (toward wall) and cable.
    const towardWall = mirror ? 1 : -1;
    const pts: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = towardWall < 0 ? Math.PI - angC * t * Math.PI / 180 : angC * t * Math.PI / 180;
      pts.push(pt(X(atX0) + Math.cos(ang) * 34 * f * (mirror ? -1 : 1), beamTop - Math.sin(angC * t * Math.PI / 180) * 34 * f));
    }
    ctx.polyline(pts, ink, { width: 1.6 });
    const midAng = ((angC / 2) * Math.PI) / 180;
    ctx.textLbl(topLbl(s, d, "angleLabel"), X(atX0) + (mirror ? 1 : -1) * Math.cos(midAng) * 50 * f, beamTop - Math.sin(midAng) * 50 * f, { size: font });
    if (boolVal(s.supportForces, false)) {
      const dirC: Pt = { x: (mirror ? 1 : -1) * Math.cos((angC * Math.PI) / 180), y: -Math.sin((angC * Math.PI) / 180) };
      const fromC = pt(atX0, beamTop);
      const tipC = pt(fromC.x + dirC.x * 52 * f, fromC.y + dirC.y * 52 * f);
      ctx.arrow(X(fromC.x), fromC.y, X(tipC.x), tipC.y, ink, { width: 2.4 });
      ctx.textLbl(topLbl(s, d, "tensionLabel"), X(tipC.x) + (mirror ? 10 : -10), tipC.y - 6, { size: font, anchor: mirror ? "start" : "end" });
    }
  }
  // Beam
  ctx.rect(X(beamLeft0), beamTop, beamLenPx, thick, knockoutFill(pal), ink, 2.2);
  if (support === "pivot") drawFulcrumAt(pivotU);
  else if (support === "two") {
    const aInfo = drawFulcrumAt(supAU);
    const bInfo = drawFulcrumAt(supBU);
    if (boolVal(s.supportNames, true)) {
      ctx.textStr("A", X(aInfo.fx), aInfo.groundY + 9 * f + font, { size: font });
      ctx.textStr("B", X(bInfo.fx), bInfo.groundY + 9 * f + font, { size: font });
    }
  }
  // Distance marks rows above beam
  let deepestRowUsed = -1;
  for (const dm of distMarks) {
    const l = loads[dm.loadIdx];
    const ym = beamTop - 16 - dm.row * 30;
    const xL = xOfPos(l.position), xR = xOfPos(refU);
    const yFrom = l.kind === "resting" ? beamTop - objH(l.shape === "ball" ? "ball" : "block", l.size) * f - 4 : beamTop - 4;
    ctx.line(X(xL), yFrom, X(xL), ym + 5, ink, { width: 1.2, dash: "5 4" });
    ctx.line(X(xR), beamTop - 4, X(xR), ym + 5, ink, { width: 1.2, dash: "5 4" });
    ctx.dim(X(Math.min(xL, xR)), ym, X(Math.max(xL, xR)), ym, ink);
    const dl = valLblOf(l.distanceLabel, distTextOf(l.position - refU));
    if (shows(dl)) ctx.textLbl(dl, X((xL + xR) / 2), ym - 6, { size: font });
    deepestRowUsed = Math.max(deepestRowUsed, dm.row);
  }
  void deepestRowUsed;
  // Loads
  const arrLen = 52 * f;
  loads.forEach((l, li) => {
    const xPos = xOfPos(l.position);
    const paint = useColor ? seriesPaint(pal, li % 6) : ink;
    const lbl = valLblOf(l.label, valueTextOf(l.value));
    const oKind: ObjKind = l.shape === "ball" ? "ball" : "block";
    const oW = objW(oKind, l.size) * f, oH = objH(oKind, l.size) * f;
    if (l.kind === "hanging") {
      const strLen = 24 * f;
      ctx.line(X(xPos), beamBottom, X(xPos), beamBottom + strLen, ink, { width: 1.8 });
      if (boolVal(s.weightArrows, false)) {
        const midY = beamBottom + strLen + oH / 2;
        ctx.arrow(X(xPos), midY, X(xPos), midY + 36 * f, paint, { width: 2 });
      }
      const fits = shows(lbl) && lblWidth(lbl, 12) + 4 <= oW * 0.92;
      drawObject(ctx, oKind, pt(X(xPos), beamBottom + strLen + oH), pt(mirror ? -1 : 1, 0), pt(0, -1), l.size * f, { fill: knockoutFill(pal), stroke: paint, label: fits ? lbl : undefined, labelSize: 12 });
      if (!fits && shows(lbl)) ctx.textLbl(lbl, X(xPos), beamBottom + strLen + oH + font + 4, { size: font, paint });
    } else if (l.kind === "resting") {
      if (boolVal(s.weightArrows, false)) {
        const midY = beamTop - oH / 2;
        ctx.arrow(X(xPos), midY, X(xPos), midY + 36 * f, paint, { width: 2 });
      }
      const fits = shows(lbl) && lblWidth(lbl, 12) + 4 <= oW * 0.92;
      drawObject(ctx, oKind, pt(X(xPos), beamTop), pt(mirror ? -1 : 1, 0), pt(0, -1), l.size * f, { fill: knockoutFill(pal), stroke: paint, label: fits ? lbl : undefined, labelSize: 12 });
      if (!fits && shows(lbl)) ctx.textLbl(lbl, X(xPos), beamTop - oH - font - 2, { size: font, paint });
    } else if (l.kind === "down") {
      ctx.arrow(X(xPos), beamTop - arrLen, X(xPos), beamTop, paint, { width: 2.6 });
      if (shows(lbl)) ctx.textLbl(lbl, X(xPos), beamTop - arrLen - 6, { size: font, paint });
    } else {
      ctx.arrow(X(xPos), beamTop, X(xPos), beamTop - arrLen, paint, { width: 2.6 });
      if (shows(lbl)) ctx.textLbl(lbl, X(xPos), beamTop - arrLen - 6, { size: font, paint });
    }
  });
  if (beamWeight > 0) {
    const midX = xOfPos(beamLenU / 2);
    ctx.arrow(X(midX), beamTop - arrLen, X(midX), beamTop, ink, { width: 2.2 });
    const bl = valLblOf(topLbl(s, d, "beamLabel"), valueTextOf(beamWeight));
    if (shows(bl)) ctx.textLbl(bl, X(midX), beamTop - arrLen - 6, { size: font });
  }
  // Whole-beam length mark below supports
  if (boolVal(s.lengthMark, false)) {
    const yM = maxGroundY + 22 * f;
    ctx.dim(X(beamLeft0), yM, X(beamLeft0 + beamLenPx), yM, ink);
    const ll = valLblOf(topLbl(s, d, "lengthLabel"), distTextOf(beamLenU));
    if (shows(ll)) ctx.textLbl(ll, X(beamLeft0 + beamLenPx / 2), yM + font + 5, { size: font });
  }
  // Support forces
  if (boolVal(s.supportForces, false)) {
    const suffixed = (l: Lbl, suf: string): Lbl => {
      if (l.mode !== "text") return l;
      const braced = /^(.*)_\{(.*)\}$/.exec(l.text);
      if (braced) return { ...l, text: `${braced[1]}_{${braced[2]}${suf}}` };
      const single = /^(.*)_(.)$/u.exec(l.text);
      if (single) return { ...l, text: `${single[1]}_{${single[2]}${suf}}` };
      return l.text ? { ...l, text: `${l.text}_${suf}` } : l;
    };
    const upArrow = (posU: number, lbl: Lbl) => {
      const fx3 = xOfPos(posU);
      ctx.arrow(X(fx3), beamBottom + arrLen, X(fx3), beamBottom, ink, { width: 2.4 });
      if (shows(lbl)) ctx.textLbl(lbl, X(fx3) + (mirror ? -10 : 10), beamBottom + arrLen * 0.55, { size: font, anchor: mirror ? "end" : "start" });
    };
    if (support === "pivot") upArrow(pivotU, topLbl(s, d, "supportLabel"));
    else if (support === "two") {
      upArrow(supAU, suffixed(topLbl(s, d, "supportLabel"), "A"));
      upArrow(supBU, suffixed(topLbl(s, d, "supportLabel"), "B"));
    } else if (!boolVal(s.cable, true)) {
      // Fixed wall: moment arc + up force at hinge.
      const hinge = pt(X(wallX0), beamTop + thick / 2);
      const pts: Pt[] = [];
      for (let i = 0; i <= 20; i++) {
        const ang = (mirror ? Math.PI : 0) + (mirror ? -1 : 1) * ((i / 20) * 1.9);
        pts.push(pt(hinge.x + Math.cos(ang) * 40 * f * (mirror ? -1 : 1), hinge.y - Math.sin(((i / 20) * 1.9)) * 40 * f));
      }
      ctx.polyline(pts, ink, { width: 2.2 });
      const endP = pts[pts.length - 1];
      ctx.polygon([endP, pt(endP.x - 10, endP.y - 4), pt(endP.x - 3, endP.y + 9)], ink, undefined);
      const mLbl = topLbl(s, d, "momentLabel");
      if (shows(mLbl)) ctx.textLbl(mLbl, hinge.x + (mirror ? 46 : -46) * f, hinge.y - 30 * f, { size: font });
      upArrow(0, topLbl(s, d, "supportLabel"));
    }
  }
  void cableInfo;
  return ctx.str();
};

// ================= Pendulum =================
const pendulumDefaults: Record<string, unknown> = {
  picture: "swing", angle: 30, side: "right", arc: true, angleMark: true,
  angleLabel: { mode: "text", text: "theta" }, lengthLabel: { mode: "text", text: "L" },
  heightMark: true, heightLabel: { mode: "text", text: "h" },
  pointLabels: false,
  labelA: { mode: "text", text: "A" }, labelB: { mode: "text", text: "B" }, labelC: { mode: "text", text: "C" },
  forces: "none", tensionLabel: { mode: "text", text: "T" }, weightLabel: { mode: "text", text: "mg" },
  alongLabel: { mode: "text", text: "mg cos theta" }, acrossLabel: { mode: "text", text: "mg sin theta" },
  velocity: false, velocityLabel: { mode: "text", text: "v" },
  bobLabel: { mode: "text", text: "m" }, color: false,
  titleMode: "none", title: "",
};
const pendulumRender: Render = (s, W, H, pal) => {
  const d = pendulumDefaults;
  const swing = oneOf(s.picture, ["one", "swing"], "swing") === "swing";
  let angleDeg = Math.round(num(s.angle, 30, 5, 75));
  if (swing) angleDeg = Math.max(15, angleDeg);
  const signSide = oneOf(s.side, ["left", "right"], "right") === "right" ? 1 : -1;
  const useColor = boolVal(s.color, false);
  const title = getTitle(s, d);
  const box = frameBox(W, H, title, 0);
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 14;
  const IW = 640, IH = 420, LENGTH = 256, BOB_R = 13, WEIGHT = 96;
  const fit = fitMapper([pt(0, 0), pt(IW, IH)], box, 10, 0);
  const P = fit.P;
  const rad = (angleDeg * Math.PI) / 180;
  const forcesMode = oneOf(s.forces, ["none", "tensionWeight", "components"], "none");
  const weightOf = Math.max(WEIGHT, (BOB_R + 32) / Math.max(Math.cos(rad), 0.05));
  // Pivot placement (upstream pivotOf, simplified).
  const across = LENGTH * Math.sin(rad);
  const downD = LENGTH * Math.cos(rad);
  const nearRoom = across + BOB_R + (!swing && forcesMode !== "none" ? 100 : 34);
  const farRoom = Math.max(70, swing || boolVal(s.arc, true) ? across + BOB_R + 34 : 0, boolVal(s.heightMark, false) ? across + BOB_R + 46 : 0);
  let pivX = clamp(Math.max(4 + farRoom, Math.min(IW - 4 - nearRoom, IW / 2 + (farRoom - nearRoom) / 2)), 30, IW - 30);
  if (signSide < 0) pivX = IW - pivX;
  const lowestNeed = swing || boolVal(s.arc, true) || boolVal(s.heightMark, false) || boolVal(s.angleMark, true) ? LENGTH + (swing ? BOB_R + 34 : 0) : 0;
  const bottomNeed = Math.max(lowestNeed, downD + (!swing && forcesMode !== "none" ? weightOf + 40 : BOB_R + 34));
  const pivY = clamp((IH - bottomNeed - 10) / 2 + 10, 16, IH - 60);
  const pivot = pt(pivX, pivY);
  const bobAt = (deg: number): Pt => pt(pivot.x + LENGTH * Math.sin((deg * Math.PI) / 180), pivot.y + LENGTH * Math.cos((deg * Math.PI) / 180));
  const release = bobAt(signSide * angleDeg);
  const farBob = bobAt(-signSide * angleDeg);
  const bottomBob = bobAt(0);
  const lowest = pt(pivot.x, pivot.y + LENGTH);
  const line = (a: Pt, b: Pt, paint: string, o: { width?: number; dash?: string } = {}) => {
    const aa = P(a), bb = P(b);
    ctx.line(aa.x, aa.y, bb.x, bb.y, paint, o);
  };
  const arrowI = (a: Pt, b: Pt, paint: string, o: { width?: number; dash?: string } = {}) => {
    const aa = P(a), bb = P(b);
    ctx.arrow(aa.x, aa.y, bb.x, bb.y, paint, { width: o.width ?? 2.4, dash: o.dash, head: clamp(12 * fit.k, 6, 16) });
  };
  const txt = (l: Lbl, p: Pt, o: { anchor?: string; paint?: string } = {}) => {
    const q = P(p);
    ctx.textLbl(l, q.x, q.y + font * 0.35, { size: font, anchor: o.anchor, paint: o.paint });
  };
  // Ceiling + pivot
  const ceilA = P(pt(pivot.x - 70, pivot.y)), ceilB = P(pt(pivot.x + 70, pivot.y));
  ctx.line(ceilA.x, ceilA.y, ceilB.x, ceilB.y, ink, { width: 2.4 });
  for (let x = ceilA.x + 3; x < ceilB.x - 4; x += 13 * fit.k) ctx.line(x, ceilA.y, x + 8 * fit.k, ceilA.y - 10 * fit.k, ink, { width: 1.4 });
  const pivP = P(pivot);
  ctx.circle(pivP.x, pivP.y, clamp(4 * fit.k, 2, 6), ink, ink, 1.6);
  const ghostPaint = pal.muted;
  // Path arc
  if (boolVal(s.arc, true)) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 40; i++) {
      const deg = -signSide * angleDeg + (2 * signSide * angleDeg * i) / 40;
      pts.push(pivot.x + LENGTH * Math.sin((deg * Math.PI) / 180) ? bobAt(deg) : bobAt(deg));
    }
    ctx.polyline(pts.map(P), ink, { width: 1.8, dash: "7 5" });
  }
  // Angle mark
  if (boolVal(s.angleMark, true)) {
    const vEnd = pt(pivot.x, pivot.y + 112);
    line(pivot, vEnd, ink, { width: 1.5, dash: "6 5" });
    const pts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const deg = 270 + (signSide * angleDeg * i) / 16;
      pts.push(addPt(pivot, direction(deg), 50));
    }
    ctx.polyline(pts.map(P), ink, { width: 1.8 });
    const midD = direction(270 + (signSide * angleDeg) / 2);
    txt(topLbl(s, d, "angleLabel"), pt(pivot.x + midD.x * 68, pivot.y + midD.y * 68));
  }
  // Length label beside release string
  const strMid = pt((pivot.x + release.x) / 2, (pivot.y + release.y) / 2);
  const perpStr: Pt = { x: -Math.cos(rad) * signSide, y: Math.sin(rad) };
  txt(topLbl(s, d, "lengthLabel"), pt(strMid.x + perpStr.x * 16, strMid.y + perpStr.y * 16), { anchor: "start" });
  // Strings (under bobs)
  if (swing) {
    line(pivot, farBob, ghostPaint, { width: 1.8 });
    line(pivot, bottomBob, ghostPaint, { width: 1.8 });
    line(pivot, release, ink, { width: 2.2 });
  } else {
    line(pivot, release, ink, { width: 2.2 });
  }
  // Forces on one bob (before drawing the bob over arrow tails)
  if (!swing && forcesMode !== "none") {
    const bob = release;
    const toPivot: Pt = pt((pivot.x - bob.x) / LENGTH, (pivot.y - bob.y) / LENGTH);
    const awayPivot: Pt = { x: -toPivot.x, y: -toPivot.y };
    const wPaint = useColor ? seriesPaint(pal, 1) : ink;
    const tPaint = useColor ? seriesPaint(pal, 0) : ink;
    const wTip = pt(bob.x, bob.y + weightOf);
    arrowI(bob, wTip, wPaint);
    txt(topLbl(s, d, "weightLabel"), pt(wTip.x + 14, wTip.y), { paint: wPaint, anchor: "start" });
    if (forcesMode === "tensionWeight") {
      const tLen = weightOf * Math.cos(rad);
      const tTip = pt(bob.x + toPivot.x * tLen, bob.y + toPivot.y * tLen);
      arrowI(bob, tTip, tPaint);
      txt(topLbl(s, d, "tensionLabel"), pt(tTip.x + toPivot.x * 14 - toPivot.y * 8, tTip.y + toPivot.y * 14 + toPivot.x * 8), { paint: tPaint });
    } else {
      const alongLen = weightOf * Math.cos(rad);
      const acrossLen = Math.max(weightOf * Math.sin(rad), BOB_R + 22);
      const alongTip = pt(bob.x + awayPivot.x * alongLen, bob.y + awayPivot.y * alongLen);
      const tang: Pt = pt(bottomBob.x - bob.x, bottomBob.y - bob.y);
      const tl = Math.hypot(tang.x, tang.y) || 1;
      const tangU: Pt = { x: tang.x / tl, y: tang.y / tl };
      const acrossTip = pt(bob.x + tangU.x * acrossLen, bob.y + tangU.y * acrossLen);
      arrowI(bob, alongTip, wPaint);
      arrowI(bob, acrossTip, wPaint);
      line(wTip, alongTip, ink, { width: 1.3, dash: "4 4" });
      line(wTip, acrossTip, ink, { width: 1.3, dash: "4 4" });
      txt(topLbl(s, d, "alongLabel"), pt(alongTip.x + awayPivot.x * 14, alongTip.y + awayPivot.y * 14), { paint: wPaint });
      txt(topLbl(s, d, "acrossLabel"), pt(acrossTip.x + tangU.x * 14, acrossTip.y + tangU.y * 14), { paint: wPaint });
    }
  }
  if (swing && boolVal(s.velocity, false)) {
    const vDir: Pt = { x: -signSide, y: 0 };
    const vFrom = pt(bottomBob.x, bottomBob.y);
    const vTip = pt(vFrom.x + vDir.x * 64, vFrom.y + vDir.y * 64);
    const vPaint = useColor ? seriesPaint(pal, 2) : ink;
    arrowI(vFrom, vTip, vPaint, { dash: "8 5" });
    txt(topLbl(s, d, "velocityLabel"), pt(vTip.x + vDir.x * 12, vTip.y), { paint: vPaint });
  }
  // Height mark
  if (boolVal(s.heightMark, false)) {
    const markX = farBob.x - signSide * (BOB_R + 18);
    const topY = release.y;
    const botY = lowest.y;
    line(pt(markX, topY), pt(release.x + signSide * 8, topY), ink, { width: 1.3, dash: "5 4" });
    line(pt(markX, botY), pt(pivot.x + signSide * 8, botY), ink, { width: 1.3, dash: "5 4" });
    const a1 = P(pt(markX, botY)), a2 = P(pt(markX, topY));
    ctx.dim(a1.x, a1.y, a2.x, a2.y, ink);
    txt(topLbl(s, d, "heightLabel"), pt(markX - signSide * 12, (topY + botY) / 2), { anchor: signSide > 0 ? "end" : "start" });
  }
  // Bobs
  const drawBob = (c: Pt, ghost: boolean, withLabel: boolean) => {
    const q = P(c);
    ctx.circle(q.x, q.y, clamp(BOB_R * fit.k, 4, 26), knockoutFill(pal), ghost ? ghostPaint : ink, 2.2);
    if (withLabel) {
      const lbl = topLbl(s, d, "bobLabel");
      if (shows(lbl)) ctx.textLbl(lbl, q.x, q.y + font * 0.35, { size: font - 1 });
    }
  };
  if (swing) {
    drawBob(farBob, true, false);
    drawBob(bottomBob, true, false);
    drawBob(release, false, true);
    if (boolVal(s.pointLabels, false)) {
      txt(topLbl(s, d, "labelA"), pt(release.x + signSide * 22, release.y - 10));
      txt(topLbl(s, d, "labelB"), pt(bottomBob.x, bottomBob.y + BOB_R + 16));
      txt(topLbl(s, d, "labelC"), pt(farBob.x - signSide * 22, farBob.y - 10));
    }
  } else {
    drawBob(release, false, true);
  }
  return ctx.str();
};

// ================= Spring =================
const springDefaults: Record<string, unknown> = {
  orientation: "hanging", picture: "beforeAfter", springs: "1", stretch: 0.4, coils: "zigzag",
  object: "block", massLabel: { mode: "text", text: "m" }, springLabel: { mode: "text", text: "k" },
  extensionMark: true, extensionLabel: { mode: "text", text: "x" },
  lengthMark: false, lengthLabel: { mode: "text", text: "L_0" },
  equilibriumLine: false, equilibriumLabel: { mode: "text", text: "x = 0" },
  appliedForce: false, forceLabel: { mode: "text", text: "F" },
  amplitudeLabel: { mode: "text", text: "A" }, motionArrows: "both", moving: "away",
  velocityLabel: { mode: "text", text: "v" }, accelerationLabel: { mode: "text", text: "a" },
  color: false, titleMode: "none", title: "",
};
function coilPoints(from: Pt, to: Pt, turnsIn: number, width: number, style: string): Pt[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < 1e-6) return [from, to];
  const u: Pt = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const nn: Pt = { x: -u.y, y: u.x };
  const at = (alongD: number, across: number): Pt => pt(from.x + u.x * alongD + nn.x * across, from.y + u.y * alongD + nn.y * across);
  const ends = Math.min(10, length * 0.15);
  const body = Math.max(1, length - 2 * ends);
  const count = Math.max(1, Math.round(turnsIn));
  const halfW = width / 2;
  const pts: Pt[] = [from, at(ends, 0)];
  if (style === "loops") {
    const halves = count + 0.5;
    let pitch = (body - 16) / halves;
    let reach = 8;
    if (reach > pitch * 0.42) { pitch = body / (halves + 2 * 0.42); reach = pitch * 0.42; }
    const t0 = -Math.PI / 2;
    const steps = Math.round(halves * 28);
    for (let i = 1; i < steps; i++) {
      const t = t0 + (i / 28) * 2 * Math.PI;
      pts.push(at(ends + (pitch * (t - t0)) / (2 * Math.PI) + reach * (Math.sin(t) + 1), halfW * Math.cos(t)));
    }
  } else {
    const step = body / (count * 2);
    for (let i = 0; i < count * 2; i++) pts.push(at(ends + (i + 0.5) * step, i % 2 ? -halfW : halfW));
  }
  pts.push(at(length - ends, 0), to);
  return pts;
}
const springRender: Render = (s, W, H, pal) => {
  const d = springDefaults;
  const hanging = oneOf(s.orientation, ["hanging", "horizontal"], "hanging") === "hanging";
  const picture = oneOf(s.picture, ["one", "beforeAfter", "positions"], "beforeAfter");
  let springsKey = oneOf(s.springs, ["1", "2s", "2p", "3s", "3p"], "1");
  if (picture === "positions") springsKey = "1";
  const count = Number(springsKey[0]) || 1;
  const joined = springsKey.endsWith("p") ? "parallel" : "series";
  let stretchV = Math.round(num(s.stretch, 0.4, -0.5, 1) * 100) / 100;
  if (hanging) stretchV = Math.max(picture === "positions" ? 0 : 0.05, stretchV);
  if (picture === "positions") stretchV = Math.min(Math.abs(stretchV), hanging ? 1 : 0.5);
  let objKind = oneOf(s.object, ["block", "masses", "ball"], "block");
  if (!hanging && objKind === "masses") objKind = "block";
  const coilsStyle = oneOf(s.coils, ["zigzag", "loops"], "zigzag");
  const useColor = boolVal(s.color, false);
  const title = getTitle(s, d);
  const box = frameBox(W, H, title, 0);
  const ctx = new Ctx(W, H, pal);
  drawTitle(ctx, title, W);
  const ink = pal.ink;
  const font = 13;
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  const f = clamp(Math.min(bw / 640, bh / 420), 0.3, 1.25);
  const coilW = (!hanging && joined === "parallel" && count > 1 ? 12 : 22) * f;
  const spacingPar = (hanging ? 70 : 38) * f;
  const spread = joined === "parallel" ? ((count - 1) / 2) * spacingPar : 0;
  const paintSpr = useColor ? seriesPaint(pal, 0) : ink;
  const acrossVec: Pt = hanging ? { x: 1, y: 0 } : { x: 0, y: 1 };
  const alongVec: Pt = hanging ? { x: 0, y: 1 } : { x: 1, y: 0 };
  interface CopySpec { base: Pt; natural: number; ext: number; carries: boolean; isMiddle?: boolean; isExtreme?: boolean; ampSign?: number }
  const copies: CopySpec[] = [];
  let floorYVar = 0;
  if (picture === "one") {
    const natural = (hanging ? 190 : 200) * f;
    copies.push(hanging
      ? { base: pt(box.x0 + bw / 2, box.y0 + 16), natural, ext: stretchV, carries: true }
      : { base: pt(box.x0 + 44 * f * 2, box.y0 + bh * 0.42), natural, ext: stretchV, carries: true });
  } else if (picture === "beforeAfter") {
    const natural = (hanging ? 140 : 200) * f;
    if (hanging) {
      copies.push({ base: pt(box.x0 + bw * 0.36, box.y0 + 16), natural, ext: 0, carries: false });
      copies.push({ base: pt(box.x0 + bw * 0.68, box.y0 + 16), natural, ext: stretchV, carries: true });
    } else {
      const rowY = box.y0 + bh * 0.3;
      copies.push({ base: pt(box.x0 + 44 * f * 2, rowY), natural, ext: 0, carries: false });
      copies.push({ base: pt(box.x0 + 44 * f * 2, rowY + bh * 0.36), natural, ext: stretchV, carries: true });
    }
  } else {
    const natural = (hanging ? 110 : 230) * f;
    const A = stretchV;
    const exts = hanging ? [0.5 - A, 0.5, 0.5 + A] : [-A, 0, A];
    if (hanging) {
      [0.21, 0.5, 0.79].forEach((fx3, i) => copies.push({ base: pt(box.x0 + bw * fx3, box.y0 + 16), natural, ext: exts[i], carries: true, isMiddle: i === 1, isExtreme: i !== 1, ampSign: i === 0 ? -1 : i === 2 ? 1 : 0 }));
    } else {
      exts.forEach((ex, i) => copies.push({ base: pt(box.x0 + 44 * f * 2, box.y0 + bh * (0.22 + i * 0.3)), natural, ext: ex, carries: true, isMiddle: i === 1, isExtreme: i !== 1, ampSign: i === 0 ? -1 : i === 2 ? 1 : 0 }));
    }
  }
  const drawSpringsOf = (c: CopySpec, floorY: number): { end: Pt; objBox: { cx: number; cy: number; w: number; h: number } | null; natEnd: Pt } => {
    const lengthPx = c.natural * (1 + c.ext);
    const at2 = (alongD: number, off: number) => pt(c.base.x + alongVec.x * alongD + acrossVec.x * off, c.base.y + alongVec.y * alongD + acrossVec.y * off);
    let end = at2(lengthPx, 0);
    const natEnd = at2(c.natural, 0);
    const turnsFor = (nat: number) => Math.max(4, Math.round(nat / (15 * f)));
    if (joined === "series" || count === 1) {
      const piece = lengthPx / count;
      for (let i = 0; i < count; i++) {
        const a = at2(piece * i, 0), b = at2(piece * (i + 1), 0);
        ctx.polyline(coilPoints(a, b, turnsFor(c.natural / count), coilW, coilsStyle), paintSpr, { width: 2.2 });
        if (i > 0) ctx.circle(a.x, a.y, 2.5, ink, ink, 1.4);
        const lbl = count > 1 ? numberedLbl(topLbl(s, d, "springLabel"), i + 1) : topLbl(s, d, "springLabel");
        if (shows(lbl)) {
          let alongD = piece * (i + (count === 1 ? 0.42 : 0.5));
          if (count > 1 && Math.abs(alongD - c.natural) < 16 * f) alongD = c.natural + (alongD < c.natural ? -16 * f : 16 * f);
          const mid = at2(alongD, 0);
          if (hanging) ctx.textLbl(lbl, mid.x + coilW / 2 + 8, mid.y + font * 0.35, { size: font, anchor: "start" });
          else ctx.textLbl(lbl, mid.x, mid.y - coilW / 2 - 8, { size: font });
        }
      }
    } else {
      const reach = lengthPx - 14 * f;
      for (let i = 0; i < count; i++) {
        const off = -spread + i * spacingPar;
        const a = at2(0, off), b = at2(reach, off);
        ctx.polyline(coilPoints(a, b, turnsFor(c.natural - 14 * f), coilW, coilsStyle), paintSpr, { width: 2.2 });
        const lbl = numberedLbl(topLbl(s, d, "springLabel"), i + 1);
        if (shows(lbl)) {
          const mid = at2(reach * 0.42, off);
          if (hanging) ctx.textLbl(lbl, mid.x + coilW / 2 + 6, mid.y + font * 0.35, { size: font, anchor: "start" });
          else ctx.textLbl(lbl, mid.x, mid.y - coilW / 2 - 8, { size: font });
        }
      }
      const barA = at2(reach, -spread - 6 * f), barB = at2(reach, spread + 6 * f);
      ctx.line(barA.x, barA.y, barB.x, barB.y, ink, { width: 2.4 });
      const barC = at2(reach, 0);
      if (!hanging && c.carries) {
        end = pt(end.x, floorY - objH(objKind === "ball" ? "ball" : "block", 1) * f * 0.5);
      }
      ctx.line(barC.x, barC.y, end.x, end.y, ink, { width: 2 });
      end = at2(lengthPx, 0);
      if (!hanging && c.carries) end = pt(at2(lengthPx, 0).x, floorY - objH(objKind === "ball" ? "ball" : "block", 1) * f * 0.5);
    }
    // Object / ring at the free end
    let objBox: { cx: number; cy: number; w: number; h: number } | null = null;
    const massLbl = topLbl(s, d, "massLabel");
    if (!c.carries) {
      ctx.circle(end.x, end.y + (hanging ? 4 * f : 0), clamp(4 * f, 2, 6), "none", ink, 2);
    } else if (objKind === "masses") {
      const rodEnd = pt(end.x + alongVec.x * 14 * f, end.y + alongVec.y * 14 * f);
      ctx.line(end.x, end.y, rodEnd.x, rodEnd.y, ink, { width: 2 });
      let yCursor = rodEnd.y;
      for (let i = 0; i < 3; i++) {
        ctx.rect(rodEnd.x - 28 * f, yCursor, 56 * f, 11 * f, knockoutFill(pal), ink, 1.8);
        yCursor += 11 * f;
      }
      ctx.rect(rodEnd.x - 32 * f, yCursor, 64 * f, 5 * f, knockoutFill(pal), ink, 1.8);
      objBox = { cx: rodEnd.x, cy: rodEnd.y + 20 * f, w: 64 * f, h: 38 * f };
      if (shows(massLbl)) ctx.textLbl(massLbl, rodEnd.x, yCursor + 5 * f + font + 3, { size: font });
    } else if (objKind === "ball") {
      const rBall = (objH("ball", 1) * f) / 2;
      const bcx = hanging ? end.x : end.x + rBall;
      const bcy = hanging ? end.y + rBall : end.y;
      ctx.circle(bcx, bcy, rBall, knockoutFill(pal), ink, 2.2);
      objBox = { cx: bcx, cy: bcy, w: rBall * 2, h: rBall * 2 };
      if (shows(massLbl)) ctx.textLbl(massLbl, bcx, bcy + font * 0.35, { size: font - 1 });
    } else {
      const bwO = objW("block", 1) * f, bhO = objH("block", 1) * f;
      let ox = 0, oy = 0;
      if (hanging) { ox = end.x - bwO / 2; oy = end.y; }
      else { ox = end.x; oy = floorY - bhO; }
      ctx.rect(ox, oy, bwO, bhO, knockoutFill(pal), ink, 2.2);
      objBox = { cx: ox + bwO / 2, cy: oy + bhO / 2, w: bwO, h: bhO };
      if (shows(massLbl)) ctx.textLbl(massLbl, ox + bwO / 2, oy + bhO / 2 + font * 0.35, { size: font - 1 });
    }
    return { end: hanging && objBox ? pt(objBox.cx, objBox.cy - objBox.h / 2) : end, objBox, natEnd };
  };
  if (hanging) {
    const ceilY = box.y0 + 10;
    ctx.line(box.x0 + bw * 0.08, ceilY, box.x1 - bw * 0.08, ceilY, ink, { width: 2.4 });
    for (let x = box.x0 + bw * 0.08 + 4; x < box.x1 - bw * 0.08 - 4; x += 13 * f) ctx.line(x, ceilY, x + 8 * f, ceilY - 10 * f, ink, { width: 1.4 });
    for (const c of copies) {
      ctx.line(c.base.x, ceilY, c.base.x, c.base.y, ink, { width: 2 });
      const drawn = drawSpringsOf(c, 0);
      const endTop = drawn.end;
      const natEnd = drawn.natEnd;
      if (c.ext === 0 && boolVal(s.lengthMark, false)) {
        const mx4 = c.base.x + coilW / 2 + 18 * f;
        ctx.dim(mx4, c.base.y, mx4, natEnd.y, ink);
        ctx.textLbl(topLbl(s, d, "lengthLabel"), mx4 + 12, (c.base.y + natEnd.y) / 2 + font * 0.35, { size: font, anchor: "start" });
      }
      if (c.ext !== 0 && boolVal(s.extensionMark, false)) {
        const mx4 = c.base.x + coilW / 2 + 18 * f;
        ctx.line(mx4, natEnd.y, mx4, endTop.y, ink, { width: 1.8 });
        ctx.dim(mx4, natEnd.y, mx4, endTop.y, ink);
        ctx.textLbl(topLbl(s, d, "extensionLabel"), mx4 + 12, (natEnd.y + endTop.y) / 2 + font * 0.35, { size: font, anchor: "start" });
      }
      if (boolVal(s.equilibriumLine, false)) {
        const xL = c.base.x - coilW - 14 * f, xR = c.base.x + coilW + 30 * f;
        ctx.line(xL, natEnd.y, xR, natEnd.y, ink, { width: 1.5, dash: "7 5" });
        ctx.textLbl(topLbl(s, d, "equilibriumLabel"), xR + 10, natEnd.y + font * 0.35, { size: font, anchor: "start" });
      }
      if (boolVal(s.appliedForce, false) && drawn.objBox) {
        const dirSign = c.ext >= 0 ? 1 : -1;
        const fromP = pt(drawn.objBox.cx, drawn.objBox.cy + dirSign * (drawn.objBox.h / 2 + 60 * f));
        const toP = pt(drawn.objBox.cx, drawn.objBox.cy + dirSign * (drawn.objBox.h / 2));
        if (dirSign >= 0) ctx.arrow(fromP.x, fromP.y - 60 * f, toP.x, toP.y, ink, { width: 2.4 });
        else ctx.arrow(fromP.x, fromP.y, toP.x, toP.y, ink, { width: 2.4 });
        ctx.textLbl(topLbl(s, d, "forceLabel"), toP.x + 16, (fromP.y + toP.y) / 2, { size: font, anchor: "start" });
      }
      if (picture === "positions") {
        const arrowsKind = oneOf(s.motionArrows, ["none", "velocity", "acceleration", "both"], "both");
        const movingAway = oneOf(s.moving, ["toward", "away"], "away") === "away";
        if (drawn.objBox && c.isMiddle && (arrowsKind === "velocity" || arrowsKind === "both")) {
          const dv = movingAway ? 1 : -1;
          const fromP = pt(drawn.objBox.cx, drawn.objBox.cy);
          const tipP = pt(fromP.x, fromP.y + dv * 60 * f);
          ctx.arrow(fromP.x, fromP.y, tipP.x, tipP.y, ink, { width: 2.4, dash: "8 5" });
          ctx.textLbl(topLbl(s, d, "velocityLabel"), tipP.x + 16, tipP.y, { size: font, anchor: "start" });
        }
        if (drawn.objBox && c.isExtreme && (arrowsKind === "acceleration" || arrowsKind === "both")) {
          const dv = c.ampSign === 1 ? -1 : 1;
          const fromP = pt(drawn.objBox.cx, drawn.objBox.cy);
          const tipP = pt(fromP.x, fromP.y + dv * 56 * f);
          ctx.arrow(fromP.x, fromP.y, tipP.x, tipP.y, ink, { width: 2.4, dash: "8 5" });
          ctx.textLbl(topLbl(s, d, "accelerationLabel"), tipP.x + 16, tipP.y, { size: font, anchor: "start" });
        }
      }
    }
  } else {
    const wallX = box.x0 + 30 * f * 2;
    copies.forEach((c) => {
      const floorY = c.base.y + (objKind === "ball" ? objH("ball", 1) * f : objH("block", 1) * f * 0.5) + 18 * f;
      floorYVar = floorY;
      void floorYVar;
      ctx.line(wallX, c.base.y - 44 * f, wallX, floorY, ink, { width: 2.4 });
      for (let y = c.base.y - 44 * f + 4; y < floorY; y += 13 * f) ctx.line(wallX, y, wallX - 9 * f, y + 7 * f, ink, { width: 1.4 });
      ctx.line(wallX, floorY, box.x1 - 12, floorY, ink, { width: 2.4 });
      for (let x = wallX + 4; x < box.x1 - 16; x += 13 * f) ctx.line(x + 7 * f, floorY, x, floorY + 9 * f, ink, { width: 1.3 });
      ctx.line(wallX, c.base.y, c.base.x, c.base.y, ink, { width: 2 });
      // Adjust copy base x to wall
      const cc: CopySpec = { ...c, base: pt(c.base.x, c.base.y) };
      const drawn = drawSpringsOf(cc, floorY);
      const endX = drawn.objBox ? drawn.objBox.cx - drawn.objBox.w / 2 : drawn.end.x;
      const natEndX = drawn.natEnd.x;
      const my = c.base.y - coilW / 2 - 20 * f;
      if (c.ext === 0 && boolVal(s.lengthMark, false)) {
        ctx.dim(c.base.x, my, natEndX, my, ink);
        ctx.textLbl(topLbl(s, d, "lengthLabel"), (c.base.x + natEndX) / 2, my - 6, { size: font });
      }
      if (c.ext !== 0 && boolVal(s.extensionMark, false)) {
        ctx.dim(natEndX, my, endX, my, ink);
        ctx.textLbl(topLbl(s, d, "extensionLabel"), (natEndX + endX) / 2, my - 6, { size: font });
      }
      if (boolVal(s.equilibriumLine, false)) {
        ctx.line(natEndX, c.base.y - 44 * f, natEndX, floorY, ink, { width: 1.5, dash: "7 5" });
        ctx.textLbl(topLbl(s, d, "equilibriumLabel"), natEndX + 8, c.base.y - 48 * f, { size: font, anchor: "start" });
      }
      if (boolVal(s.appliedForce, false) && drawn.objBox) {
        const dirSign = c.ext >= 0 ? 1 : -1;
        const fromP = pt(drawn.objBox.cx + dirSign * (drawn.objBox.w / 2 + 60 * f), drawn.objBox.cy);
        const toP = pt(drawn.objBox.cx + dirSign * (drawn.objBox.w / 2), drawn.objBox.cy);
        if (dirSign >= 0) ctx.arrow(fromP.x - 60 * f, fromP.y, toP.x, toP.y, ink, { width: 2.4 });
        else ctx.arrow(fromP.x, fromP.y, toP.x, toP.y, ink, { width: 2.4 });
        ctx.textLbl(topLbl(s, d, "forceLabel"), (fromP.x + toP.x) / 2, fromP.y - 10, { size: font });
      }
      if (picture === "positions" && drawn.objBox) {
        const arrowsKind = oneOf(s.motionArrows, ["none", "velocity", "acceleration", "both"], "both");
        const movingAway = oneOf(s.moving, ["toward", "away"], "away") === "away";
        if (c.isMiddle && (arrowsKind === "velocity" || arrowsKind === "both")) {
          const dv = movingAway ? 1 : -1;
          const tipP = pt(drawn.objBox.cx + dv * 56 * f, drawn.objBox.cy);
          ctx.arrow(drawn.objBox.cx, drawn.objBox.cy, tipP.x, tipP.y, ink, { width: 2.4, dash: "8 5" });
          ctx.textLbl(topLbl(s, d, "velocityLabel"), tipP.x, tipP.y - 10, { size: font });
        }
        if (c.isExtreme && (arrowsKind === "acceleration" || arrowsKind === "both")) {
          const dv = c.ampSign === 1 ? -1 : 1;
          const tipP = pt(drawn.objBox.cx + dv * 52 * f, drawn.objBox.cy);
          ctx.arrow(drawn.objBox.cx, drawn.objBox.cy, tipP.x, tipP.y, ink, { width: 2.4, dash: "8 5" });
          ctx.textLbl(topLbl(s, d, "accelerationLabel"), tipP.x, tipP.y - 10, { size: font });
        }
      }
    });
  }
  return ctx.str();
};

export const PHYSICS_FIGURES: StemFigureRendererDef[] = [
  { type: "physics_free_body_diagram", subject: "physics", label: "Free Body Diagram", defaults: fbdDefaults, render: fbdRender, width: 480, height: 340 },
  { type: "physics_vector_diagram", subject: "physics", label: "Vector Diagram", defaults: vdDefaults, render: vdRender, width: 560, height: 360 },
  { type: "physics_inclined_plane", subject: "physics", label: "Inclined Plane", defaults: inclineDefaults, render: inclineRender, width: 560, height: 350 },
  { type: "physics_pulley", subject: "physics", label: "Pulley", defaults: pulleyDefaults, render: pulleyRender, width: 560, height: 380 },
  { type: "physics_projectile_motion", subject: "physics", label: "Projectile Motion", defaults: projDefaults, render: projRender, width: 560, height: 350 },
  { type: "physics_motion_graphs", subject: "physics", label: "Motion Graph", defaults: motionGraphDefaults, render: motionGraphsRender, width: 560, height: 360 },
  { type: "physics_motion_map", subject: "physics", label: "Motion Map", defaults: motionMapDefaults, render: motionMapRender, width: 640, height: 300 },
  { type: "physics_spring_scale", subject: "physics", label: "Spring Scale", defaults: springScaleDefaults, render: springScaleRender, width: 340, height: 560 },
  { type: "physics_length_reading", subject: "physics", label: "Length Reading", defaults: lengthDefaults, render: lengthRender, width: 720, height: 340 },
  { type: "physics_waves", subject: "physics", label: "Wave", defaults: waveDefaults, render: wavesRender, width: 620, height: 360 },
  { type: "physics_circuit_diagram", subject: "physics", label: "Circuit Diagram", defaults: circuitDefaults, render: circuitRender, width: 560, height: 360 },
  { type: "physics_ray_diagram", subject: "physics", label: "Ray Diagram", defaults: rayDefaults, render: rayRender, width: 620, height: 400 },
  { type: "physics_electric_and_magnetic_fields", subject: "physics", label: "Electric and Magnetic Field", defaults: fieldsDefaults, render: fieldsRender, width: 560, height: 380 },
  { type: "physics_circular_motion", subject: "physics", label: "Circular Motion", defaults: circularDefaults, render: circularRender, width: 560, height: 380 },
  { type: "physics_roller_coaster", subject: "physics", label: "Roller Coaster", defaults: rollerDefaults, render: rollerRender, width: 620, height: 360 },
  { type: "physics_lever", subject: "physics", label: "Lever", defaults: leverDefaults, render: leverRender, width: 560, height: 340 },
  { type: "physics_torque", subject: "physics", label: "Torque", defaults: torqueDefaults, render: torqueRender, width: 560, height: 360 },
  { type: "physics_pendulum", subject: "physics", label: "Pendulum", defaults: pendulumDefaults, render: pendulumRender, width: 540, height: 360 },
  { type: "physics_spring", subject: "physics", label: "Spring", defaults: springDefaults, render: springRender, width: 560, height: 340 },
];










