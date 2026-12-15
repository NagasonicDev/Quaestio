// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, finite, label, list, num, oneOf, seriesPaint, text as strText } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
type AngleUnit = "radians" | "degrees";

// ---------- small sanitised helpers ----------
const strField = (s: S, key: string, fallback: string, max = 400): string => strText(s[key], fallback, max);
const boolField = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);
const oneOfNum = (v: unknown, allowed: readonly number[], fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) && allowed.includes(v) ? v : fallback;
const objOf = (v: unknown): S => (v && typeof v === "object" && !Array.isArray(v) ? (v as S) : {});
const LABEL_SCALES: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };
const labelScaleOf = (v: unknown): number => LABEL_SCALES[oneOf(v, ["small", "medium", "large"], "medium")] ?? 1;
const TITLE_MODES = ["text", "blank", "none"] as const;
const LABEL_MODES_XY = ["text", "none"] as const;
const CAP_KEYS = ["triangle", "line", "circle", "none"] as const;
const COLOR_KEYS = ["black", "blue", "red", "green", "orange", "purple"] as const;
const COLOR_INDEX: Record<string, number> = { blue: 0, red: 1, green: 2, orange: 3, purple: 4 };
const colorPaint = (pal: StemFigurePalette, color: string): string =>
  color === "black" || !Object.prototype.hasOwnProperty.call(COLOR_INDEX, color) ? pal.ink : seriesPaint(pal, COLOR_INDEX[color] ?? 0);

const px = (v: number): string => String(Math.round(clamp(finite(v, 0), -100000, 100000) * 100) / 100);
function expandExp(sIn: string): string {
  if (!/[eE]/.test(sIn)) return sIn;
  const [mant, expRaw] = sIn.split(/[eE]/);
  const exp = parseInt(expRaw, 10);
  if (!Number.isFinite(exp)) return "0";
  const neg = mant.startsWith("-");
  const m = mant.replace(/^[+-]/, "");
  const [ip, fp = ""] = m.split(".");
  const digits = ip + fp;
  const point = ip.length + exp;
  let out: string;
  if (point <= 0) out = "0." + "0".repeat(-point) + digits;
  else if (point >= digits.length) out = digits + "0".repeat(point - digits.length);
  else out = digits.slice(0, point) + "." + digits.slice(point);
  return (neg ? "-" : "") + out;
}
const fmtVal = (vIn: number): string => {
  const v = finite(vIn, 0);
  if (v === 0) return "0";
  let s = String(Number(v.toPrecision(10)));
  s = expandExp(s);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" || s === "" ? "0" : s.slice(0, 400);
};
const ratioOf = (v: number): { p: number; q: number } | null => {
  if (!Number.isFinite(v) || Math.abs(v) > 1e9) return null;
  for (let q = 1; q <= 100; q++) {
    const p = Math.round(v * q);
    if (Math.abs(p / q - v) < 1e-9 * Math.max(1, Math.abs(v))) return { p, q };
  }
  return null;
};
type Numbering = "decimal" | "fraction" | "pi" | "degree";
const numberingOf = (...texts: string[]): Numbering => {
  const t = texts.join(" ");
  if (t.includes("°")) return "degree";
  if (/pi|π/i.test(t)) return "pi";
  if (t.includes("/")) return "fraction";
  return "decimal";
};
const numberText = (v: number, numbering: Numbering): string => {
  if (!Number.isFinite(v)) return "0";
  if (numbering === "degree") return `${fmtVal(v)}°`;
  if (numbering === "fraction") {
    const r = ratioOf(v);
    if (r && r.q !== 1) return `${r.p}/${r.q}`;
  } else if (numbering === "pi") {
    const r = ratioOf(v / Math.PI);
    if (r) {
      if (r.p === 0) return "0";
      const numPart = `${Math.abs(r.p) === 1 ? "" : Math.abs(r.p)}π`;
      return r.q === 1 ? `${r.p < 0 ? "−" : ""}${numPart}` : `${r.p < 0 ? "−" : ""}${numPart}/${r.q}`;
    }
  }
  return fmtVal(v);
};
const trueMinus = (t: string): string => t.replace(/-/g, "−");

// ---------- paint / pixel drawing helpers ----------
const paintChunk = (kind: "fill" | "stroke", paint: string): string =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;
const opChunk = (opacity?: number): string => (opacity == null ? "" : ` opacity="${px(clamp(finite(opacity, 1), 0, 1))}"`);
const dashChunk = (dash?: string): string => (dash ? ` stroke-dasharray="${attr(dash)}"` : "");
const segP = (x1: number, y1: number, x2: number, y2: number, paint: string, w = 1.8, dash?: string, opacity?: number): string =>
  `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" ${paintChunk("stroke", paint)} stroke-width="${px(Math.max(w, 0.01))}" stroke-linecap="round"${dashChunk(dash)}${opChunk(opacity)} />`;
const circP = (cx: number, cy: number, r: number, paint: string, o: { fill?: boolean; w?: number; opacity?: number; dash?: string } = {}): string =>
  `<circle cx="${px(cx)}" cy="${px(cy)}" r="${px(Math.max(r, 0))}" ${o.fill === false ? `fill="none" ${paintChunk("stroke", paint)} stroke-width="${px(o.w ?? 1.8)}"${dashChunk(o.dash)}` : `${paintChunk("fill", paint)} stroke="none"`}${opChunk(o.opacity)} />`;
const rectP = (x: number, y: number, w: number, h: number, paint: string, o: { fill?: boolean; sw?: number; opacity?: number; rx?: number; dash?: string } = {}): string =>
  `<rect x="${px(x)}" y="${px(y)}" width="${px(Math.max(w, 0))}" height="${px(Math.max(h, 0))}"${o.rx ? ` rx="${px(o.rx)}"` : ""} ${o.fill === false ? `fill="none" ${paintChunk("stroke", paint)} stroke-width="${px(o.sw ?? 1.8)}"${dashChunk(o.dash)}` : `${paintChunk("fill", paint)} stroke="none"`}${opChunk(o.opacity)} />`;
const polyP = (pts: Pt[], paint: string, o: { fill?: boolean; w?: number; opacity?: number; dash?: string; close?: boolean } = {}): string => {
  if (pts.length < 2) return "";
  const points = pts.map((p) => `${px(p.x)},${px(p.y)}`).join(" ");
  if (o.fill) return `<polygon points="${points}" ${paintChunk("fill", paint)} stroke="none"${opChunk(o.opacity)} />`;
  const tag = o.close ? "polygon" : "polyline";
  return `<${tag} points="${points}" fill="none" ${paintChunk("stroke", paint)} stroke-width="${px(o.w ?? 1.8)}" stroke-linecap="round" stroke-linejoin="round"${dashChunk(o.dash)}${opChunk(o.opacity)} />`;
};
function arrowHeadP(tipX: number, tipY: number, angleRad: number, paint: string, size = 12, opacity?: number): string {
  const half = (25 * Math.PI) / 180;
  const b = (s: number): Pt => ({ x: tipX - size * Math.cos(angleRad + s * half), y: tipY - size * Math.sin(angleRad + s * half) });
  const p1 = b(1), p2 = b(-1);
  return `<polygon points="${px(tipX)},${px(tipY)} ${px(p1.x)},${px(p1.y)} ${px(p2.x)},${px(p2.y)}" ${paintChunk("fill", paint)} stroke="none"${opChunk(opacity)} />`;
}
// Letterbox fit: intrinsic layout -> authored box, centred, aspect preserved.
class Fit {
  s: number; ox: number; oy: number; W: number; H: number;
  constructor(iw: number, ih: number, WIn: number, HIn: number) {
    const w = clamp(finite(WIn, 480), 20, 10000), h = clamp(finite(HIn, 280), 20, 10000);
    const iwSafe = clamp(finite(iw, 480), 1, 1e7), ihSafe = clamp(finite(ih, 280), 1, 1e7);
    this.W = w; this.H = h;
    this.s = Math.min(w / iwSafe, h / ihSafe);
    this.ox = (w - iwSafe * this.s) / 2;
    this.oy = (h - ihSafe * this.s) / 2;
  }
  X(v: number): number { return this.ox + finite(v, 0) * this.s; }
  Y(v: number): number { return this.oy + finite(v, 0) * this.s; }
  S(v: number): number { return Math.max(finite(v, 0) * this.s, 0.01); }
  seg(x1: number, y1: number, x2: number, y2: number, paint: string, w = 1.8, dash?: string, opacity?: number): string {
    return segP(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), paint, Math.max(w * this.s, 0.4), dash, opacity);
  }
  line(x1: number, y1: number, x2: number, y2: number, paint: string, w = 1.8): string { return this.seg(x1, y1, x2, y2, paint, w); }
  circ(cx: number, cy: number, r: number, paint: string, o: { fill?: boolean; w?: number; opacity?: number; dash?: string } = {}): string {
    return circP(this.X(cx), this.Y(cy), Math.max(r * this.s, 0.2), paint, { ...o, w: o.w ? Math.max(o.w * this.s, 0.4) : undefined });
  }
  rect(x: number, y: number, w: number, h: number, paint: string, o: { fill?: boolean; sw?: number; opacity?: number; rx?: number; dash?: string } = {}): string {
    return rectP(this.X(x), this.Y(y), w * this.s, h * this.s, paint, { ...o, sw: o.sw ? Math.max(o.sw * this.s, 0.4) : undefined, rx: o.rx ? o.rx * this.s : undefined });
  }
  poly(pts: Pt[], paint: string, o: { fill?: boolean; w?: number; opacity?: number; dash?: string; close?: boolean } = {}): string {
    return polyP(pts.map((p) => ({ x: this.X(p.x), y: this.Y(p.y) })), paint, { ...o, w: o.w ? Math.max(o.w * this.s, 0.4) : undefined });
  }
  txt(textValue: unknown, ix: number, iy: number, pal: StemFigurePalette, size = 14, anchor = "middle", paint?: string): string {
    if (textValue == null || String(textValue) === "") return "";
    const t = String(textValue).slice(0, 400);
    const fs = clamp(size * this.s, 3, 64);
    const estHalf = (t.length * fs * 0.6) / 2;
    let x = this.X(ix);
    if (anchor === "middle") x = clamp(x, Math.min(estHalf, this.W / 2), Math.max(this.W - estHalf, this.W / 2));
    else if (anchor === "end") x = clamp(x, Math.min(estHalf, this.W), this.W);
    else x = clamp(x, 0, this.W);
    const y = clamp(this.Y(iy), 0, this.H);
    return label(t, x, y, pal, { anchor, size: fs, color: paint });
  }
  blankLine(x1: number, y: number, x2: number, paint: string, w = 1.5): string {
    return segP(clamp(this.X(x1), 0, this.W), clamp(this.Y(y), 0, this.H), clamp(this.X(x2), 0, this.W), clamp(this.Y(y), 0, this.H), paint, w);
  }
}
const hatchInPolyP = (ptsPx: Pt[], paint: string, spacing = 11): string => {
  if (ptsPx.length < 3) return "";
  const mn = Math.min(...ptsPx.map((p) => p.x + p.y)), mx = Math.max(...ptsPx.map((p) => p.x + p.y));
  let out = "";
  for (let c = Math.ceil(mn / spacing) * spacing; c <= mx; c += spacing) {
    const hits: Pt[] = [];
    for (let i = 0; i < ptsPx.length; i++) {
      const a = ptsPx[i], b = ptsPx[(i + 1) % ptsPx.length];
      const da = a.x + a.y - c, db = b.x + b.y - c;
      if (da === 0 && db === 0) continue;
      if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) {
        const t = da / (da - db === 0 ? 1e-30 : da - db);
        hits.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    hits.sort((p, q) => p.x - q.x);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      if (Math.hypot(hits[i + 1].x - hits[i].x, hits[i + 1].y - hits[i].y) > 3) out += segP(hits[i].x, hits[i].y, hits[i + 1].x, hits[i + 1].y, paint, 1, undefined, 0.55);
    }
  }
  return out;
};
const estTextW = (t: string, fs: number): number => t.length * fs * 0.58 + 4;

// ---------- safe expression parser (numbers/points only, never eval) ----------
type Ast =
  | { t: "num"; v: number }
  | { t: "var"; name: string }
  | { t: "neg"; a: Ast }
  | { t: "bin"; op: string; a: Ast; b: Ast }
  | { t: "func"; name: string; base: number | null; a: Ast };
const FUNCS = ["arcsin", "arccos", "arctan", "sin", "cos", "tan", "sec", "csc", "cot", "sinh", "cosh", "tanh", "sqrt", "abs", "ln", "log", "exp"];
type Tok = { k: "num"; v: number } | { k: "id"; name: string } | { k: "op"; op: string };
function tokenize(textIn: string): Tok[] | null {
  const text = textIn.replace(/−/g, "-").replace(/–/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/·/g, "*").replace(/√/g, "sqrt").replace(/π/g, " pi ").replace(/θ/g, " theta ").replace(/°/g, "").replace(/(?<=\d),(?=\d)/g, "");
  const toks: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") { i++; continue; }
    if (/\d/.test(ch) || (ch === "." && /\d/.test(text[i + 1] ?? ""))) {
      let j = i;
      while (j < text.length && /[\d.]/.test(text[j])) j++;
      if (text[j] === "e" && /[+-]?\d/.test((text[j + 1] ?? "") + (text[j + 2] ?? "")) && /[+\d-]/.test(text[j + 1] ?? "")) {
        // scientific notation only when it really looks like it (digits either side handled by regex below)
        const m = /^[+-]?\d/.test(text.slice(j + 1, j + 3)) ? true : false;
        if (m) { j += /[+\-]?\d+/.exec(text.slice(j + 1))![0].length + 1; }
      }
      const v = Number(text.slice(i, j));
      if (!Number.isFinite(v)) return null;
      toks.push({ k: "num", v });
      i = j;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = i;
      while (j < text.length && /[A-Za-z]/.test(text[j])) j++;
      let name = text.slice(i, j).toLowerCase();
      // log_2 style subscript base
      if (text[j] === "_") {
        let k2 = j + 1;
        if (text[k2] === "{") { const e = text.indexOf("}", k2); if (e > 0) { name += "_" + text.slice(k2 + 1, e); j = e + 1; } }
        else {
          let m = k2;
          while (m < text.length && /[0-9A-Za-z]/.test(text[m])) m++;
          if (m > k2) { name += "_" + text.slice(k2, m); j = m; }
        }
      } else if (text[j] === "ₙ") { name += "_n"; j++; }
      toks.push({ k: "id", name });
      i = j;
      continue;
    }
    if ("+-*/^(),|_".includes(ch)) { toks.push({ k: "op", op: ch }); i++; continue; }
    return null;
  }
  return toks.length <= 240 ? toks : null;
}
function parseAst(textIn: string): Ast | null {
  try {
    const toks = tokenize(String(textIn ?? "").slice(0, 400));
    if (!toks || !toks.length) return null;
    const tokens: Tok[] = toks;
    let pos = 0;
    const peek = (): Tok | undefined => tokens[pos];
    const isOp = (op: string): boolean => { const t = tokens[pos]; return !!t && t.k === "op" && t.op === op; };
    function parseExpr(depth: number): Ast | null {
      if (depth > 60) return null;
      let left = parseTerm(depth);
      if (!left) return null;
      while (isOp("+") || isOp("-")) {
        const op = (tokens[pos++] as { op: string }).op;
        const right = parseTerm(depth);
        if (!right) return null;
        left = op === "+" ? { t: "bin", op: "+", a: left, b: right } : { t: "bin", op: "-", a: left, b: right };
      }
      return left;
    }
    function parseTerm(depth: number): Ast | null {
      let left = parseFactor(depth);
      if (!left) return null;
      for (;;) {
        if (isOp("*") || isOp("/")) {
          const op = (tokens[pos++] as { op: string }).op;
          const right = parseFactor(depth);
          if (!right) return null;
          left = { t: "bin", op, a: left, b: right };
          continue;
        }
        const t = peek();
        if (t && ((t.k === "num") || (t.k === "id") || (t.k === "op" && (t.op === "(" || t.op === "|")))) {
          const right = parseFactor(depth);
          if (!right) return null;
          left = { t: "bin", op: "*", a: left, b: right };
          continue;
        }
        return left;
      }
    }
    function parseFactor(depth: number): Ast | null {
      if (depth > 60) return null;
      if (isOp("-")) { pos++; const a = parseFactor(depth + 1); return a ? { t: "neg", a } : null; }
      if (isOp("+")) { pos++; return parseFactor(depth + 1); }
      if (isOp("_")) return null;
      const base = parseAtom(depth);
      if (!base) return null;
      if (isOp("^")) {
        pos++;
        const e = parseFactor(depth + 1);
        if (!e) return null;
        return { t: "bin", op: "^", a: base, b: e };
      }
      return base;
    }
    function parseAtom(depth: number): Ast | null {
      const t = peek();
      if (!t) return null;
      if (t.k === "num") { pos++; return { t: "num", v: t.v }; }
      if (t.k === "op" && t.op === "(") {
        pos++;
        const inner = parseExpr(depth + 1);
        if (!inner || !isOp(")")) return null;
        pos++;
        return inner;
      }
      if (t.k === "op" && t.op === "|") {
        pos++;
        const inner = parseExpr(depth + 1);
        if (!inner || !isOp("|")) return null;
        pos++;
        return { t: "func", name: "abs", base: null, a: inner };
      }
      if (t.k === "id") {
        let name = t.name;
        pos++;
        if (name === "pi") return { t: "num", v: Math.PI };
        if (name === "e") return { t: "num", v: Math.E };
        let base: number | null = null;
        let fname = name;
        const us = name.indexOf("_");
        if (us > 0 && FUNCS.includes(name.slice(0, us))) {
          const sub = name.slice(us + 1);
          const bv = Number(sub);
          base = Number.isFinite(bv) ? bv : null;
          fname = name.slice(0, us);
        }
        if (FUNCS.includes(fname)) {
          let arg: Ast | null = null;
          if (isOp("(")) { pos++; arg = parseExpr(depth + 1); if (!arg || !isOp(")")) return null; pos++; }
          else { arg = parseFactor(depth + 1); if (!arg) return null; }
          return { t: "func", name: fname, base, a: arg };
        }
        return { t: "var", name };
      }
      return null;
    }
    const ast = parseExpr(0);
    if (!ast || pos !== tokens.length) return null;
    return ast;
  } catch {
    return null;
  }
}
const astVars = (ast: Ast, out: Set<string> = new Set()): Set<string> => {
  if (ast.t === "var") out.add(ast.name);
  else if (ast.t === "neg") astVars(ast.a, out);
  else if (ast.t === "bin") { astVars(ast.a, out); astVars(ast.b, out); }
  else if (ast.t === "func") astVars(ast.a, out);
  return out;
};
function realPower(b: number, e: number): number | null {
  if (b < 0 && !Number.isInteger(e)) {
    for (let q = 3; q <= 15; q += 2) {
      const p = Math.round(e * q);
      if (Math.abs(p - e * q) < 1e-9) { const v = Math.abs(b) ** e; return p % 2 ? -v : v; }
    }
    return null;
  }
  if (b === 0 && e < 0) return null;
  return b ** e;
}
function applyFunc(name: string, v: number, base: number | null, angle: AngleUnit): number | null {
  const DEG = Math.PI / 180;
  const a = angle === "degrees" ? v * DEG : v;
  const inv = (r: number): number => (angle === "degrees" ? r / DEG : r);
  const tiny = 1e-12;
  switch (name) {
    case "sin": return Math.sin(a);
    case "cos": return Math.cos(a);
    case "tan": return Math.abs(Math.cos(a)) < tiny ? null : Math.tan(a);
    case "sec": return Math.abs(Math.cos(a)) < tiny ? null : 1 / Math.cos(a);
    case "csc": return Math.abs(Math.sin(a)) < tiny ? null : 1 / Math.sin(a);
    case "cot": return Math.abs(Math.sin(a)) < tiny ? null : Math.cos(a) / Math.sin(a);
    case "sinh": return Math.sinh(v);
    case "cosh": return Math.cosh(v);
    case "tanh": return Math.tanh(v);
    case "arcsin": return v < -1 || v > 1 ? null : inv(Math.asin(v));
    case "arccos": return v < -1 || v > 1 ? null : inv(Math.acos(v));
    case "arctan": return inv(Math.atan(v));
    case "ln": return v > 0 ? Math.log(v) : null;
    case "log": { const b = base ?? 10; return v > 0 && b > 0 && b !== 1 ? Math.log(v) / Math.log(b) : null; }
    case "sqrt": return realPower(v, 0.5);
    case "abs": return Math.abs(v);
    case "exp": return Math.exp(v);
    default: return null;
  }
}
function evalAst(ast: Ast, env: Record<string, number>, angle: AngleUnit): number | null {
  try {
    const real = (v: number | null): number | null => (v === null || !Number.isFinite(v) ? null : v);
    const ev = (n: Ast): number | null => {
      if (n.t === "num") return real(n.v);
      if (n.t === "var") return Object.prototype.hasOwnProperty.call(env, n.name) ? real(env[n.name]) : null;
      if (n.t === "neg") { const v = ev(n.a); return v === null ? null : -v; }
      if (n.t === "func") { const v = ev(n.a); return v === null ? null : real(applyFunc(n.name, v, n.base, angle)); }
      const l = ev(n.a), r = ev(n.b);
      if (l === null || r === null) return null;
      if (n.op === "+") return real(l + r);
      if (n.op === "-") return real(l - r);
      if (n.op === "*") return real(l * r);
      if (n.op === "/") return r === 0 ? null : real(l / r);
      if (n.op === "^") return real(realPower(l, r));
      return null;
    };
    return ev(ast);
  } catch {
    return null;
  }
}
const parseTypedNumber = (textIn: unknown): number | null => {
  if (textIn === null || textIn === undefined) return null;
  const ast = parseAst(String(textIn).slice(0, 400));
  if (!ast || astVars(ast).size) return null;
  return evalAst(ast, {}, "radians");
};
const evalConstText = (textIn: string, angle: AngleUnit): number | null => {
  const ast = parseAst(textIn);
  if (!ast || astVars(ast).size) return null;
  return evalAst(ast, {}, angle);
};
function splitTopLevel(textIn: string, sep = ","): string[] {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of textIn) {
    if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === sep && depth === 0) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
// Point labels typed before a point: A(1, 2), P(0.35)
const SUBSCRIPT_CHARS: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "n": "ₙ", "x": "ₓ" };
function splitPointLabels(textIn: string): { text: string; labels: (string | null)[] } | null {
  if (/[=<>≤≥≠]/.test(textIn)) return null;
  const labels: (string | null)[] = [];
  const rest = splitTopLevel(textIn).map((item) => {
    const m = /^\s*([A-Za-z])(['′″]*)(?:_(?:\{([^{}]*)\}|([0-9A-Za-z])))?(['′″]*)\s*(?=\()/.exec(item);
    if (!m) { labels.push(null); return item; }
    const subRaw = (m[3] ?? m[4] ?? "").trim();
    const primes = (p: string): string => p.replace(/''/g, "″").replace(/'/g, "′");
    let sub = "";
    for (const c of subRaw) {
      const mapped = Object.prototype.hasOwnProperty.call(SUBSCRIPT_CHARS, c) ? SUBSCRIPT_CHARS[c] : null;
      if (!mapped) { labels.push(null); return item; }
      sub += mapped;
    }
    const lab = m[1] + primes(m[2]) + sub + primes(m[5] ?? "");
    labels.push(lab);
    return item.slice(m[0].length);
  });
  return labels.some(Boolean) ? { text: rest.join(","), labels } : null;
}
const splitComparison = (textIn: string): { operands: string[]; ops: string[] } | null => {
  const ops: string[] = [];
  const operands: string[] = [];
  let depth = 0, cur = "", i = 0;
  const s = textIn;
  while (i < s.length) {
    const ch = s[i];
    if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0) {
      const two = s.slice(i, i + 2);
      if (two === "<=" || two === ">=" || two === "!=" || two === "==") { operands.push(cur); cur = ""; ops.push(two === "<=" ? "≤" : two === ">=" ? "≥" : two === "!=" ? "≠" : "="); i += 2; continue; }
      if ("<>≤≥≠=".includes(ch)) { operands.push(cur); cur = ""; ops.push(ch); i++; continue; }
    }
    cur += ch;
    i++;
  }
  operands.push(cur);
  return ops.length ? { operands, ops } : null;
};

// ---------- coordinate graph reading (line/curve/inequality/points) ----------
type GLine = { a: number; b: number; c: number };
type GCurve = { f: (x: number) => number | null; lead: (x: number) => number | null };
type GGraph = { kind: "line"; line: GLine } | { kind: "curve"; curve: GCurve };
type GCond = { graph: GGraph; greater: boolean; strict: boolean };
type Bound = { v: number; closed: boolean };
type GDomain = { variable: "x" | "y"; lo: Bound | null; hi: Bound | null };
type ParsedRow =
  | { kind: "blank" }
  | { kind: "error" }
  | { kind: "points"; points: { x: number; y: number; name: string | null }[] }
  | { kind: "graph"; graph: GGraph; domain?: GDomain }
  | { kind: "ineq"; conds: GCond[] };
const nearNum = (v: number, w: number): boolean => Math.abs(v - w) <= 1e-7 * Math.max(1, Math.abs(v), Math.abs(w));
function sidesGraph(leftText: string, rightText: string, angle: AngleUnit): GGraph | null {
  const left = parseAst(leftText), right = parseAst(rightText);
  if (!left || !right) return null;
  const vars = new Set([...astVars(left), ...astVars(right)]);
  for (const vName of vars) if (vName !== "x" && vName !== "y") return null;
  const F = (x: number, y: number): number | null => {
    const l = evalAst(left, { x, y }, angle), r = evalAst(right, { x, y }, angle);
    return l === null || r === null ? null : l - r;
  };
  const c = F(0, 0);
  if (c !== null) {
    const f10 = F(1, 0), f01 = F(0, 1);
    if (f10 !== null && f01 !== null) {
      const a = f10 - c, b = f01 - c;
      const linear = [[2, -3], [-1.5, 4.25], [7, 11], [-6.2, -2.7]].every(([x, y]) => {
        const v = F(x, y);
        return v !== null && nearNum(v, a * x + b * y + c);
      });
      if (linear) {
        if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) return null;
        return { kind: "line", line: { a, b, c } };
      }
    }
  }
  let tested = 0, slope = false;
  for (const x of [-7.3, -3.7, -1.2, 0.4, 1.9, 2.9, 5.3, 8.6]) {
    const B = F(x, 0), A1 = F(x, 1);
    if (B === null || A1 === null) continue;
    const A = A1 - B;
    for (const y of [2, -3.5, 6.25]) {
      const v = F(x, y);
      if (v === null) continue;
      tested++;
      if (!nearNum(v, A * y + B)) return null;
    }
    if (Math.abs(A) > 1e-12) slope = true;
  }
  if (!tested || !slope) return null;
  const lead = (x: number): number | null => {
    const B = F(x, 0), A1 = F(x, 1);
    return B === null || A1 === null ? null : A1 - B;
  };
  return {
    kind: "curve",
    curve: {
      f: (x) => {
        const B = F(x, 0), A1 = F(x, 1);
        if (B === null || A1 === null || Math.abs(A1 - B) < 1e-12) return null;
        const y = -B / (A1 - B);
        return Number.isFinite(y) ? y : null;
      },
      lead,
    },
  };
}
function parseDomainSegments(segments: string[], angle: AngleUnit): GDomain | null {
  let variable: "x" | "y" | null = null;
  let lo: Bound | null = null, hi: Bound | null = null;
  const tighter = (cur: Bound | null, bnd: Bound, low: boolean): Bound => {
    if (!cur) return bnd;
    if (cur.v === bnd.v) return { v: cur.v, closed: cur.closed && bnd.closed };
    return (low ? bnd.v > cur.v : bnd.v < cur.v) ? bnd : cur;
  };
  for (const seg of segments) {
    const cmp = splitComparison(seg.trim());
    if (!cmp || cmp.ops.some((op) => !["<", "≤", ">", "≥"].includes(op))) return null;
    for (let i = 0; i < cmp.ops.length; i++) {
      const lAst = parseAst(cmp.operands[i]), rAst = parseAst(cmp.operands[i + 1]);
      if (!lAst || !rAst) return null;
      const isVar = (n: Ast): n is { t: "var"; name: string } => n.t === "var" && (n.name === "x" || n.name === "y");
      const vAst = isVar(lAst) ? lAst : isVar(rAst) ? rAst : null;
      if (!vAst) return null;
      const other = vAst === lAst ? rAst : lAst;
      if (astVars(other).size) return null;
      if (variable && vAst.name !== variable) return null;
      variable = vAst.name as "x" | "y";
      const nVal = evalAst(other, {}, angle);
      if (nVal === null) return null;
      const op = cmp.ops[i];
      const above = (vAst === lAst) === (op === "<" || op === "≤");
      const bnd: Bound = { v: nVal, closed: op === "≤" || op === "≥" };
      if (above) hi = tighter(hi, bnd, false);
      else lo = tighter(lo, bnd, true);
    }
  }
  if (!variable) return null;
  if (lo && hi && (lo.v > hi.v || (lo.v === hi.v && !(lo.closed && hi.closed)))) return null;
  return { variable, lo, hi };
}
function parseCoordinateRow(rawText: string, angle: AngleUnit): ParsedRow {
  const textIn = String(rawText ?? "").slice(0, 400).trim();
  if (!textIn) return { kind: "blank" };
  const labeled = splitPointLabels(textIn);
  const body = labeled?.text ?? textIn;
  const labels = labeled?.labels ?? [];
  const segments = splitTopLevel(body);
  const cmp0 = segments.length ? splitComparison(segments[0]) : null;
  // equation + domain: first segment is a single '=' comparison, rest are domains
  if (segments.length > 1 && cmp0 && cmp0.ops.length === 1 && cmp0.ops[0] === "=") {
    const domain = parseDomainSegments(segments.slice(1), angle);
    if (domain) {
      const graph = sidesGraph(cmp0.operands[0], cmp0.operands[1], angle);
      if (!graph) return { kind: "error" };
      if (graph.kind === "curve" && domain.variable === "y") return { kind: "error" };
      return { kind: "graph", graph, domain };
    }
  }
  if (segments.length > 1) {
    const segConds: GCond[] = [];
    let okSeg = true;
    for (const seg of segments) {
      const sc = splitComparison(seg.trim());
      if (!sc || sc.ops.length > 2 || sc.ops.some((op) => !["<", "≤", ">", "≥"].includes(op))) { okSeg = false; break; }
      for (let i = 0; i < sc.ops.length; i++) {
        const g = sidesGraph(sc.operands[i], sc.operands[i + 1], angle);
        if (!g) { okSeg = false; break; }
        segConds.push({ graph: g, greater: !(sc.ops[i] === "<" || sc.ops[i] === "≤"), strict: sc.ops[i] === "<" || sc.ops[i] === ">" });
      }
      if (!okSeg) break;
    }
    if (okSeg && segConds.length > 1) return { kind: "ineq", conds: segConds };
  }
  const cmp = splitComparison(body.trim());
  if (cmp) {
    if (cmp.ops.every((op) => op === "=")) {
      if (cmp.ops.length !== 1) return { kind: "error" };
      const graph = sidesGraph(cmp.operands[0], cmp.operands[1], angle);
      return graph ? { kind: "graph", graph } : { kind: "error" };
    }
    if (cmp.ops.some((op) => op === "=" || op === "≠") || cmp.ops.length > 2) return { kind: "error" };
    const less = (op: string): boolean => op === "<" || op === "≤";
    if (cmp.ops.length === 2 && less(cmp.ops[0]) !== less(cmp.ops[1])) return { kind: "error" };
    const conds: GCond[] = [];
    for (let i = 0; i < cmp.ops.length; i++) {
      const graph = sidesGraph(cmp.operands[i], cmp.operands[i + 1], angle);
      if (!graph) return { kind: "error" };
      conds.push({ graph, greater: !less(cmp.ops[i]), strict: cmp.ops[i] === "<" || cmp.ops[i] === ">" });
    }
    return { kind: "ineq", conds };
  }
  // points
  const items = segments.map((sg) => sg.trim()).filter(Boolean);
  const points: { x: number; y: number; name: string | null }[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.startsWith("(") || !item.endsWith(")")) return { kind: "error" };
    const inner = splitTopLevel(item.slice(1, -1));
    if (inner.length !== 2) return { kind: "error" };
    const x = evalConstText(inner[0], angle), y = evalConstText(inner[1], angle);
    if (x === null || y === null) return { kind: "error" };
    points.push({ x, y, name: labels[i] ?? null });
  }
  return points.length ? { kind: "points", points } : { kind: "error" };
}
type Box = { x0: number; x1: number; y0: number; y1: number };
function clipLineToBox(line: GLine, box: Box): [Pt, Pt] | null {
  const p: Pt = Math.abs(line.b) > Math.abs(line.a) ? { x: 0, y: -line.c / line.b } : { x: -line.c / line.a, y: 0 };
  const d: Pt = { x: line.b, y: -line.a };
  let lo = -Infinity, hi = Infinity;
  for (const [k, mn, mx] of [["x", box.x0, box.x1], ["y", box.y0, box.y1]] as const) {
    if (Math.abs(d[k]) < 1e-12) { if (p[k] < mn - 1e-9 || p[k] > mx + 1e-9) return null; continue; }
    const t1 = (mn - p[k]) / d[k], t2 = (mx - p[k]) / d[k];
    lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
  }
  if (!(hi - lo > 1e-9)) return null;
  const at = (t: number): Pt => ({ x: p.x + t * d.x, y: p.y + t * d.y });
  return [at(lo), at(hi)];
}
function clipHalfPlane(poly: Pt[], line: GLine, greater: boolean): Pt[] {
  const side = (p: Pt): number => (greater ? 1 : -1) * (line.a * p.x + line.b * p.y + line.c);
  const out: Pt[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) {
      const t = sp / (sp - sq === 0 ? 1e-30 : sp - sq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  });
  return out;
}
type CurveRun = { pts: Pt[]; edgeL: boolean; edgeR: boolean };
function curveRuns(f: (x: number) => number | null, box: Box, samples = 220): CurveRun[] {
  const w = box.x1 - box.x0, h = box.y1 - box.y0;
  const val = (x: number): number | null => { const y = f(x); return y === null || !Number.isFinite(y) ? null : y; };
  const inside = (y: number | null): boolean => y !== null && y >= box.y0 - 1e-9 && y <= box.y1 + 1e-9;
  const xs: number[] = [];
  const ys: (number | null)[] = [];
  for (let i = 0; i <= samples; i++) { const x = box.x0 + (w * i) / samples; xs.push(x); ys.push(val(x)); }
  const cross = (i: number, j: number): Pt => {
    const a = ys[i] as number, b = ys[j] as number;
    const edge = b > box.y1 || a > box.y1 ? box.y1 : box.y0;
    const t = b - a === 0 ? 0 : clamp((edge - a) / (b - a), 0, 1);
    return { x: xs[i] + (xs[j] - xs[i]) * t, y: edge };
  };
  const runs: CurveRun[] = [];
  let run: CurveRun | null = null;
  for (let i = 0; i <= samples; i++) {
    const yin = inside(ys[i]);
    const jump = i > 0 && ys[i] !== null && ys[i - 1] !== null && Math.abs((ys[i] as number) - (ys[i - 1] as number)) > h;
    if (yin && (!run || jump)) {
      run = { pts: [], edgeL: i === 0, edgeR: false };
      if (i > 0 && !jump && ys[i - 1] !== null && !inside(ys[i - 1])) run.pts.push(cross(i - 1, i));
      runs.push(run);
    }
    if (yin && run) run.pts.push({ x: xs[i], y: clamp(ys[i] as number, box.y0, box.y1) });
    else if (run && i > 0) {
      if (ys[i] !== null && !jump && inside(ys[i - 1])) run.pts.push(cross(i - 1, i));
      run.edgeR = i === samples || (ys[i] !== null && !jump);
      run = null;
    }
    if (jump) run = null;
  }
  if (run) run.edgeR = true;
  return runs.filter((r) => r.pts.length > 1);
}
function curveRegionPolys(curve: GCurve, greater: boolean, box: Box, samples = 200): Pt[][] {
  const w = box.x1 - box.x0, h = box.y1 - box.y0;
  const polys: Pt[][] = [];
  let poly: Pt[] = [];
  let side: "up" | "down" | null = null;
  const close = (): void => {
    if (poly.length > 1 && side) {
      const edge = side === "up" ? box.y1 : box.y0;
      if (poly.some((p) => Math.abs(p.y - edge) > 1e-9)) polys.push([...poly, { x: poly[poly.length - 1].x, y: edge }, { x: poly[0].x, y: edge }]);
    }
    poly = []; side = null;
  };
  let prevY: number | null = null;
  for (let i = 0; i <= samples; i++) {
    const x = box.x0 + (w * i) / samples;
    const y = curve.f(x), A = curve.lead(x);
    const here: "up" | "down" | null = y === null || A === null || Math.abs(A) < 1e-12 ? null : (greater === A > 0 ? "up" : "down");
    const jump = prevY !== null && y !== null && Math.abs(y - prevY) > h;
    if (jump) close();
    if (here !== side) close();
    if (here) { side = here; poly.push({ x, y: clamp(y as number, box.y0, box.y1) }); }
    prevY = y;
  }
  close();
  return polys;
}
function condsRegionPolys(conds: GCond[], box: Box, samples = 400): Pt[][] {
  const polys: Pt[][] = [];
  let top: Pt[] = [], bot: Pt[] = [];
  let prevTop: number | null = null, prevBot: number | null = null;
  const flush = (): void => {
    if (top.length > 1 && bot.length > 1) {
      const poly = [...top, ...bot.slice().reverse()];
      const area = Math.abs(poly.reduce((s, p, i) => s + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2;
      if (area > 1e-9) polys.push(poly);
    }
    top = []; bot = []; prevTop = null; prevBot = null;
  };
  const h = box.y1 - box.y0;
  for (let i = 0; i <= samples; i++) {
    const x = box.x0 + ((box.x1 - box.x0) * i) / samples;
    let lo = box.y0, hi = box.y1, valid = true;
    for (const cond of conds) {
      if (!valid) break;
      if (cond.graph.kind === "curve") {
        const yv = cond.graph.curve.f(x), A = cond.graph.curve.lead(x);
        if (yv === null || A === null || Math.abs(A) < 1e-12) { valid = false; break; }
        if ((!cond.greater) === (A > 0)) hi = Math.min(hi, yv); else lo = Math.max(lo, yv);
      } else {
        const { a, b, c } = cond.graph.line;
        if (Math.abs(b) > 1e-12) {
          const yl = -(a * x + c) / b;
          if ((cond.greater ? b : -b) > 0) lo = Math.max(lo, yl); else hi = Math.min(hi, yl);
        } else if (Math.abs(a) > 1e-12) {
          const xv = -c / a;
          if ((cond.greater ? a : -a) > 0 ? x < xv - 1e-12 : x > xv + 1e-12) valid = false;
        } else valid = false;
      }
    }
    if (!valid || hi - lo <= 1e-9) { flush(); continue; }
    const ct = clamp(hi, box.y0, box.y1), cb = clamp(lo, box.y0, box.y1);
    if (prevTop !== null && prevBot !== null && (Math.abs(ct - prevTop) > h || Math.abs(cb - prevBot) > h)) flush();
    top.push({ x, y: ct }); bot.push({ x, y: cb }); prevTop = ct; prevBot = cb;
  }
  flush();
  return polys;
}
const axisRange = (fromTxt: string, toTxt: string, stepTxt: string, fbFrom: number, fbTo: number, fbStep: number): { start: number; step: number; blocks: number; numbering: Numbering } => {
  const numbering = numberingOf(fromTxt, toTxt, stepTxt);
  const from = parseTypedNumber(fromTxt), to = parseTypedNumber(toTxt), step = parseTypedNumber(stepTxt);
  const fallback = { start: fbFrom, step: fbStep, blocks: Math.max(1, Math.round((fbTo - fbFrom) / fbStep)), numbering: "decimal" as Numbering };
  if (from === null || to === null || step === null || step <= 0 || to <= from) return fallback;
  const blocks = Math.ceil((to - from) / step - 1e-9);
  if (!Number.isFinite(blocks) || blocks < 1 || blocks > 50) return fallback;
  return { start: from, step, blocks, numbering };
};
const capArrow = (fit: Fit, x1: number, y1: number, x2: number, y2: number, cap: string, pal: StemFigurePalette): string => {
  if (cap === "triangle") {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 11;
    const bx = x2 - head * Math.cos(ang), by = y2 - head * Math.sin(ang);
    const perpX = -Math.sin(ang), perpY = Math.cos(ang);
    return fit.seg(x1, y1, x2, y2, pal.ink, 2.2) + fit.poly([{ x: x2, y: y2 }, { x: bx + perpX * 4.5, y: by + perpY * 4.5 }, { x: bx - perpX * 4.5, y: by - perpY * 4.5 }], pal.ink, { fill: true });
  }
  if (cap === "circle") return fit.seg(x1, y1, x2, y2, pal.ink, 2.2) + fit.circ(x2, y2, 4.5, pal.ink, { fill: true });
  if (cap === "line") {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const bx = x2 - 10 * Math.cos(ang), by = y2 - 10 * Math.sin(ang);
    const pxv = -Math.sin(ang), pyv = Math.cos(ang);
    return fit.seg(x1, y1, bx, by, pal.ink, 2.2) + fit.seg(bx + pxv * 5, by + pyv * 5, bx - pxv * 5, by - pyv * 5, pal.ink, 2.2);
  }
  return fit.seg(x1, y1, x2, y2, pal.ink, 2.2);
};
const drawTitleBlock = (fit: Fit, textValue: string, mode: string, cx: number, y: number, pal: StemFigurePalette, size = 16, halfW = 110): string => {
  if (mode === "blank") return fit.blankLine(cx - halfW, y, cx + halfW, pal.ink);
  if (mode === "text") return fit.txt(textValue, cx, y, pal, size);
  return "";
};

// ================= coordinate-grid =================
const CG_LINE_STYLES = ["solid", "dashed", "dotted"] as const;
const CG_ARROWS = ["both", "none", "left", "right"] as const;
const CG_POINTS = ["dot", "cross"] as const;
const CG_NAMES = ["name", "coords"] as const;
const CG_ENDS = ["shown", "hidden"] as const;
const CG_ASYM = ["hidden", "shown"] as const;
const CG_FILLS = ["tint", "hatch"] as const;
const CG_WIDTHS = ["thin", "medium", "thick"] as const;
const cgDefaults: S = {
  xFrom: "0", xTo: "15", xStep: "1", yFrom: "0", yTo: "15", yStep: "1",
  xEvery: 1, yEvery: 1, title: "", titleMode: "none", xTitle: "", xTitleMode: "none", yTitle: "", yTitleMode: "none",
  xLabel: "x", xLabelMode: "text", yLabel: "y", yLabelMode: "text",
  xStartCap: "triangle", xEndCap: "triangle", yStartCap: "triangle", yEndCap: "triangle",
  minor: 0, gridlines: "standard", labelSize: "medium", angle: "radians", equations: [] as unknown[],
};
type CGRow = { text: string; color: string; line: string; arrows: string; point: string; names: string; ends: string; asym: string; fill: string; barrows: string; width: string };
function cleanCGRow(raw: unknown): CGRow {
  const r = objOf(raw);
  const asText = typeof raw === "string" ? raw : undefined;
  return {
    text: strText(asText !== undefined ? asText : r.text, "", 400),
    color: oneOf(r.color, COLOR_KEYS, "black"),
    line: oneOf(r.line, CG_LINE_STYLES, "solid"),
    arrows: oneOf(r.arrows, CG_ARROWS, "both"),
    point: oneOf(r.point, CG_POINTS, "dot"),
    names: oneOf(r.names, CG_NAMES, "name"),
    ends: oneOf(r.ends, CG_ENDS, "shown"),
    asym: oneOf(r.asym, CG_ASYM, "hidden"),
    fill: oneOf(r.fill, CG_FILLS, "tint"),
    barrows: oneOf(r.barrows, CG_ARROWS, "none"),
    width: oneOf(r.width, CG_WIDTHS, "medium"),
  };
}
const coordinateGridRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const d = cgDefaults;
  const angle: AngleUnit = oneOf(s.angle, ["radians", "degrees"] as const, "radians");
  const scale = labelScaleOf(s.labelSize ?? d.labelSize);
  const FS = 14 * scale;
  const everyOf = (v: unknown, fb: number): number => oneOfNum(Number(v), [1, 2, 5, 10, 0], fb);
  const xAx = axisRange(strField(s, "xFrom", "0"), strField(s, "xTo", "15"), strField(s, "xStep", "1"), 0, 15, 1);
  const yAx = axisRange(strField(s, "yFrom", "0"), strField(s, "yTo", "15"), strField(s, "yStep", "1"), 0, 15, 1);
  const xEvery = everyOf(s.xEvery, 1), yEvery = everyOf(s.yEvery, 1);
  const minor = oneOfNum(Number(s.minor), [0, 2, 4, 5], 0);
  const gridlines = oneOf(s.gridlines, ["light", "standard", "bold", "none"] as const, "standard");
  let titleMode = oneOf(s.titleMode, TITLE_MODES, "none");
  let xTitleMode = oneOf(s.xTitleMode, TITLE_MODES, "none");
  let yTitleMode = oneOf(s.yTitleMode, TITLE_MODES, "none");
  let xLabelMode = oneOf(s.xLabelMode, LABEL_MODES_XY, "text");
  let yLabelMode = oneOf(s.yLabelMode, LABEL_MODES_XY, "text");
  // legacy upgrade: blank axis label -> blank axis title
  if ((s.xLabelMode as string) === "blank") { xLabelMode = "none"; xTitleMode = "blank"; }
  if ((s.yLabelMode as string) === "blank") { yLabelMode = "none"; yTitleMode = "blank"; }
  void titleMode; void xTitleMode; void yTitleMode;
  const title = strField(s, "title", "");
  const xTitle = strField(s, "xTitle", "");
  const yTitle = strField(s, "yTitle", "");
  const xLabel = xLabelMode === "text" ? strField(s, "xLabel", "x").trim() : "";
  const yLabel = yLabelMode === "text" ? strField(s, "yLabel", "y").trim() : "";
  const caps = {
    xStart: oneOf(s.xStartCap, CAP_KEYS, "triangle"), xEnd: oneOf(s.xEndCap, CAP_KEYS, "triangle"),
    yStart: oneOf(s.yStartCap, CAP_KEYS, "triangle"), yEnd: oneOf(s.yEndCap, CAP_KEYS, "triangle"),
  };
  const rowsRaw = list(s.equations, 512).slice(0, 40).map(cleanCGRow);
  const CELL = 32;
  const gridW = xAx.blocks * CELL, gridH = yAx.blocks * CELL;
  const x0 = xAx.start, x1 = x0 + xAx.blocks * xAx.step;
  const y0 = yAx.start, y1 = y0 + yAx.blocks * yAx.step;
  const yInside = x0 < 0 && x1 > 0, xInside = y0 < 0 && y1 > 0;
  const axisXVal = yInside ? 0 : x0;
  const axisYVal = xInside ? 0 : y0;
  const extL = caps.xStart !== "none" ? 20 : 0, extR = caps.xEnd !== "none" ? 20 : 0;
  const extB = caps.yStart !== "none" ? 20 : 0, extT = caps.yEnd !== "none" ? 20 : 0;
  const hasTitle = titleMode !== "none";
  const xSide = xTitleMode !== "none", ySide = yTitleMode !== "none";
  const CHAR = FS * 0.6;
  const xTickTexts: { i: number; text: string }[] = [];
  const refOf = (start: number, step: number, blocks: number): number => {
    const z = -start / step, r = Math.round(z);
    return Math.abs(z - r) < 1e-9 && r >= 0 && r <= blocks ? r : 0;
  };
  const xRef = refOf(xAx.start, xAx.step, xAx.blocks), yRef = refOf(yAx.start, yAx.step, yAx.blocks);
  if (xEvery) for (let i = 0; i <= xAx.blocks; i++) if ((i - xRef) % xEvery === 0) xTickTexts.push({ i, text: numberText(xAx.start + i * xAx.step, xAx.numbering) });
  const yTickTexts: { i: number; text: string }[] = [];
  if (yEvery) for (let i = 0; i <= yAx.blocks; i++) if ((i - yRef) % yEvery === 0) yTickTexts.push({ i, text: numberText(yAx.start + i * yAx.step, yAx.numbering) });
  const yNumW = (!yInside && yTickTexts.length ? Math.max(0, ...yTickTexts.map((t) => t.text.length)) * CHAR + 8 : 0);
  const xNumH = (!xInside && xTickTexts.length ? FS + 8 : 0);
  const TIP = FS * 0.9;
  const yTipHalf = yLabel ? (yLabel.length * TIP) / 2 : 0;
  const yAxisOff = yInside ? ((axisXVal - x0) / xAx.step) * CELL : 0;
  const L = Math.max(14 + (ySide ? FS * 1.2 + 12 : 0) + Math.max(extL, yNumW), 14 + yTipHalf - yAxisOff);
  const T = 14 + (hasTitle ? FS * 1.6 + 14 : 0) + (yLabel ? Math.max(extT, 10) + FS * 1.3 + 4 : extT);
  const Rr = 14 + Math.max(extR + (xLabel ? xLabel.length * TIP + 8 : 0), yTipHalf - (gridW - yAxisOff));
  const B = 14 + Math.max(extB, Math.max(xNumH, xInside ? extB : 0) + (xSide ? FS * 1.2 + 14 : 0));
  const iw = L + gridW + Rr, ih = T + gridH + B;
  const fit = new Fit(iw, ih, W, H);
  const plotX = (vx: number): number => L + ((vx - x0) / xAx.step) * CELL;
  const plotY = (vy: number): number => T + gridH - ((vy - y0) / yAx.step) * CELL;
  const axisXPx = plotX(axisXVal), axisYPx = plotY(axisYVal);
  const box: Box = { x0, x1, y0, y1 };
  const out: string[] = [];
  const gridPaint = pal.muted;
  const blockW = gridlines === "bold" ? 1.6 : 1;
  const blockOp = gridlines === "light" ? 0.35 : gridlines === "bold" ? 0.8 : 0.4;
  // inequality regions under gridlines
  let hatchCount = 0;
  const regionPolys: { poly: Pt[]; paint: string; fill: string }[] = [];
  type DrawRun = { pts: Pt[]; edges: [boolean, boolean]; strict?: boolean };
  type DrawnLine = { runs: DrawRun[]; paint: string; row: CGRow; asymLines: [Pt, Pt][]; circles: { p: Pt; closed: boolean }[]; points: { x: number; y: number; name: string | null }[] };
  const drawn: DrawnLine[] = [];
  for (const row of rowsRaw) {
    const parsed = parseCoordinateRow(row.text, angle);
    const paint = colorPaint(pal, row.color);
    if (parsed.kind === "points") {
      drawn.push({ runs: [], paint, row, asymLines: [], circles: [], points: parsed.points.filter((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) });
      continue;
    }
    if (parsed.kind === "graph") {
      const sub: Box = { ...box };
      let cutLo = false, cutHi = false;
      const dom = parsed.domain;
      if (dom) {
        const k0 = dom.variable === "x" ? "x0" : "y0", k1 = dom.variable === "x" ? "x1" : "y1";
        if (dom.lo && dom.lo.v > sub[k0]) { sub[k0] = dom.lo.v; cutLo = true; }
        if (dom.hi && dom.hi.v < sub[k1]) { sub[k1] = dom.hi.v; cutHi = true; }
        if (sub[k0] > sub[k1]) continue;
      }
      const along = (p: Pt): number => (dom?.variable === "y" ? p.y : p.x);
      const atLo = (p: Pt): boolean => !!dom?.lo && cutLo && Math.abs(along(p) - dom.lo.v) < 1e-7 * Math.max(1, Math.abs(dom.lo.v));
      const atHi = (p: Pt): boolean => !!dom?.hi && cutHi && Math.abs(along(p) - dom.hi.v) < 1e-7 * Math.max(1, Math.abs(dom.hi.v));
      const circles: { p: Pt; closed: boolean }[] = [];
      let runs: DrawRun[] = [];
      if (parsed.graph.kind === "line") {
        const ends = clipLineToBox(parsed.graph.line, sub);
        if (ends) {
          const ordered = Math.abs(ends[0].x - ends[1].x) > 1e-12 ? (ends[0].x < ends[1].x ? ends : [ends[1], ends[0]]) : (ends[0].y < ends[1].y ? ends : [ends[1], ends[0]]);
          runs = [{ pts: ordered, edges: [!atLo(ordered[0]) && !atHi(ordered[0]), !atLo(ordered[1]) && !atHi(ordered[1])] }];
          if (atLo(ordered[0])) circles.push({ p: ordered[0], closed: dom!.lo!.closed });
          if (atHi(ordered[1])) circles.push({ p: ordered[1], closed: dom!.hi!.closed });
        }
      } else {
        runs = curveRuns(parsed.graph.curve.f, sub).map((r) => ({ pts: r.pts, edges: [r.edgeL && !atLo(r.pts[0]) && !atHi(r.pts[0]), r.edgeR && !atLo(r.pts[r.pts.length - 1]) && !atHi(r.pts[r.pts.length - 1])] }));
        if (dom?.lo && cutLo) { const yv = parsed.graph.curve.f(sub.x0); if (yv !== null && yv >= y0 && yv <= y1) circles.push({ p: { x: sub.x0, y: yv }, closed: dom.lo.closed }); }
        if (dom?.hi && cutHi) { const yv = parsed.graph.curve.f(sub.x1); if (yv !== null && yv >= y0 && yv <= y1) circles.push({ p: { x: sub.x1, y: yv }, closed: dom.hi.closed }); }
      }
      drawn.push({ runs, paint, row, asymLines: [], circles: row.ends === "shown" ? circles : [], points: [] });
      continue;
    }
    if (parsed.kind === "ineq") {
      const runs: DrawRun[] = [];
      let regions: Pt[][] = [];
      for (const cond of parsed.conds) {
        if (cond.graph.kind === "line") {
          const ends = clipLineToBox(cond.graph.line, box);
          if (ends) runs.push({ pts: ends[0].x <= ends[1].x ? ends : [ends[1], ends[0]], edges: [true, true], strict: cond.strict });
        } else {
          for (const r of curveRuns(cond.graph.curve.f, box)) runs.push({ pts: r.pts, edges: [r.edgeL, r.edgeR], strict: cond.strict });
        }
      }
      if (parsed.conds.every((c) => c.graph.kind === "line")) {
        const corners: Pt[] = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
        let poly = corners;
        for (const cond of parsed.conds) if (cond.graph.kind === "line") poly = clipHalfPlane(poly, cond.graph.line, cond.greater);
        const area = Math.abs(poly.reduce((sum, p, i) => sum + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2;
        regions = area > (x1 - x0) * (y1 - y0) * 1e-9 ? [poly] : [];
      } else if (parsed.conds.length > 1) {
        regions = condsRegionPolys(parsed.conds, box);
      } else {
        for (const cond of parsed.conds) if (cond.graph.kind === "curve") regions = curveRegionPolys(cond.graph.curve, cond.greater, box);
      }
      // simplified asymptotes: vertical dotted lines at curve breaks (sampled jump xs)
      const asymLines: [Pt, Pt][] = [];
      if (row.asym === "shown") {
        for (const cond of parsed.conds) {
          if (cond.graph.kind !== "curve") continue;
          const f = cond.graph.curve.f;
          let prev: number | null = null;
          for (let i = 0; i <= 120; i++) {
            const xv = x0 + ((x1 - x0) * i) / 120;
            const yv = f(xv);
            if (prev !== null && yv !== null && Math.abs(yv - prev) > (y1 - y0) * 1.5) asymLines.push([{ x: xv, y: y0 }, { x: xv, y: y1 }]);
            prev = yv;
          }
        }
      }
      for (const poly of regions) regionPolys.push({ poly, paint, fill: row.fill });
      drawn.push({ runs, paint, row, asymLines, circles: [], points: [] });
    }
  }
  void hatchCount;
  for (const reg of regionPolys) {
    const pxPts = reg.poly.map((p) => ({ x: plotX(p.x), y: plotY(p.y) }));
    const mapped = pxPts.map((p) => ({ x: fit.X(p.x), y: fit.Y(p.y) }));
    if (reg.fill === "hatch") out.push(fit.poly(pxPts, reg.paint, { fill: true, opacity: 0.06 }) + hatchInPolyP(mapped, reg.paint));
    else out.push(fit.poly(pxPts, reg.paint, { fill: true, opacity: 0.16 }));
  }
  if (gridlines !== "none") {
    for (let i = 0; i <= xAx.blocks; i++) out.push(fit.seg(L + i * CELL, T, L + i * CELL, T + gridH, gridPaint, blockW, undefined, blockOp));
    for (let j = 0; j <= yAx.blocks; j++) out.push(fit.seg(L, T + j * CELL, L + gridW, T + j * CELL, gridPaint, blockW, undefined, blockOp));
    if (minor > 1) {
      for (let i = 0; i < xAx.blocks * minor; i++) if (i % minor) out.push(fit.seg(L + (i * CELL) / minor, T, L + (i * CELL) / minor, T + gridH, gridPaint, 0.6, undefined, blockOp * 0.7));
      for (let j = 0; j < yAx.blocks * minor; j++) if (j % minor) out.push(fit.seg(L, T + (j * CELL) / minor, L + gridW, T + (j * CELL) / minor, gridPaint, 0.6, undefined, blockOp * 0.7));
    }
  }
  out.push(capArrow(fit, L - extL, axisYPx, L + gridW + extR, axisYPx, caps.xEnd, pal));
  if (caps.xStart !== "none" && extL) {
    // start cap chevron/circle at left tip via capArrow from interior point
    const segDraw = capArrow(fit, L + 1, axisYPx, L - extL, axisYPx, caps.xStart, pal);
    out.push(segDraw);
  }
  out.push(capArrow(fit, axisXPx, T + gridH + extB, axisXPx, T - extT, caps.yEnd, pal));
  if (caps.yStart !== "none" && extB) out.push(capArrow(fit, axisXPx, T + gridH - 1, axisXPx, T + gridH + extB, caps.yStart, pal));
  // tick numbers (single-line fractions: p/q notation)
  const xCrossI = xTickTexts.find((t) => Math.abs(L + t.i * CELL - axisXPx) < 0.5)?.i;
  const yCross = yTickTexts.find((t) => Math.abs(T + gridH - t.i * CELL - axisYPx) < 0.5);
  for (const t of xTickTexts) {
    const cross = t.i === xCrossI;
    out.push(fit.txt(trueMinus(t.text), L + t.i * CELL + (cross ? -8 : 0), axisYPx + FS + 6, pal, FS * 0.85, cross ? "end" : "middle"));
  }
  for (const t of yTickTexts) {
    if (yCross && t.i === yCross.i && xCrossI !== undefined && numberText(xAx.start + xCrossI * xAx.step, xAx.numbering) === t.text) continue;
    out.push(fit.txt(trueMinus(t.text), axisXPx - 6, T + gridH - t.i * CELL + FS * 0.35, pal, FS * 0.85, "end"));
  }
  // titles and tip labels
  const midX = L + gridW / 2, midY = T + gridH / 2;
  out.push(drawTitleBlock(fit, title, titleMode, midX, 14 + FS * 1.3, pal, FS * 1.15, Math.min(130, gridW / 2)));
  if (xLabel) out.push(fit.txt(xLabel, L + gridW + extR + 6, axisYPx + FS * 0.4, pal, FS, "start"));
  if (yLabel) out.push(fit.txt(yLabel, axisXPx, Math.max(T - extT - 6, FS), pal, FS, "middle"));
  const xSideY = T + gridH + Math.max(xNumH, xInside ? extB : 0) + FS * 1.2 + 6;
  out.push(drawTitleBlock(fit, xTitle, xTitleMode, midX, xSideY, pal, FS, Math.min(100, gridW / 2)));
  if (yTitleMode === "blank") out.push(fit.seg(14 + FS * 0.9, midY - Math.min(100, gridH / 2), 14 + FS * 0.9, midY + Math.min(100, gridH / 2), pal.ink, 1.5));
  else if (yTitleMode === "text" && yTitle.trim()) out.push(fit.txt(yTitle, 14 + FS * 0.9, Math.max(T + 10, midY - gridH / 2 + 10), pal, FS, "start"));
  // graphed rows
  const thickOf = (w: string): number => (w === "thin" ? 0.6 : w === "thick" ? 1.6 : 1);
  for (const dLine of drawn) {
    const row = dLine.row;
    const k = thickOf(row.width);
    const sizeScale = (1 + k) / 2;
    for (const a of dLine.asymLines) out.push(fit.seg(a[0].x, a[0].y, a[1].x, a[1].y, dLine.paint, 1.6, `0.1 ${6 * sizeScale}`));
    const isIneq = regionPolys.some((r) => r.paint === dLine.paint) && dLine.runs.some((r) => r.strict !== undefined);
    for (const run of dLine.runs) {
      const style = run.strict === undefined ? row.line : run.strict ? "dashed" : "solid";
      const dash = style === "dashed" ? `${px(9 * sizeScale)} ${px(6 * sizeScale)}` : style === "dotted" ? `0.1 ${px(6 * sizeScale)}` : undefined;
      const width = (style === "dotted" ? 3.2 : 2.5) * k;
      const pxPts = run.pts.map((p) => ({ x: plotX(p.x), y: plotY(p.y) }));
      if (pxPts.length < 2) continue;
      out.push(fit.poly(pxPts, dLine.paint, { w: width, dash, opacity: 0.98 }));
      const arrowsMode = isIneq ? row.barrows : row.arrows;
      const wantL = arrowsMode === "both" || arrowsMode === "left";
      const wantR = arrowsMode === "both" || arrowsMode === "right";
      const headSize = 12 * sizeScale;
      if (wantR && run.edges[1] && pxPts.length > 1) {
        const tip = pxPts[pxPts.length - 1], prev = pxPts[pxPts.length - 2];
        const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
        out.push(fit.poly([tip, { x: tip.x - headSize * Math.cos(ang + 0.44), y: tip.y - headSize * Math.sin(ang + 0.44) }, { x: tip.x - headSize * Math.cos(ang - 0.44), y: tip.y - headSize * Math.sin(ang - 0.44) }], dLine.paint, { fill: true }));
      }
      if (wantL && run.edges[0] && pxPts.length > 1) {
        const tip = pxPts[0], nxt = pxPts[1];
        const ang = Math.atan2(tip.y - nxt.y, tip.x - nxt.x);
        out.push(fit.poly([tip, { x: tip.x - headSize * Math.cos(ang + 0.44), y: tip.y - headSize * Math.sin(ang + 0.44) }, { x: tip.x - headSize * Math.cos(ang - 0.44), y: tip.y - headSize * Math.sin(ang - 0.44) }], dLine.paint, { fill: true }));
      }
    }
    for (const c of dLine.circles) {
      const cx = plotX(c.p.x), cy = plotY(c.p.y);
      if (c.closed) out.push(fit.circ(cx, cy, 5.5 * sizeScale, dLine.paint, { fill: true }));
      else out.push(fit.circ(cx, cy, 5.5 * sizeScale, dLine.paint, { fill: false, w: 2.2 * sizeScale }));
    }
    for (const pt of dLine.points) {
      const cx = plotX(pt.x), cy = plotY(pt.y);
      if (row.point === "cross") {
        out.push(fit.seg(cx - 6, cy - 6, cx + 6, cy + 6, dLine.paint, 2.2) + fit.seg(cx - 6, cy + 6, cx + 6, cy - 6, dLine.paint, 2.2));
      } else out.push(fit.circ(cx, cy, 4.5, dLine.paint, { fill: true }));
      const coords = row.names === "coords" ? `(${trueMinus(numberText(pt.x, xAx.numbering))}, ${trueMinus(numberText(pt.y, yAx.numbering))})` : "";
      const nameTxt = pt.name ? (coords ? `${pt.name}${coords}` : pt.name) : coords;
      if (nameTxt) out.push(fit.txt(nameTxt, cx + 8, cy - 6, pal, FS * 0.95, "start", dLine.paint.startsWith("var(") ? undefined : dLine.paint));
    }
  }
  return out.join("");
};

// ================= number-line =================
const NL_EVERY = [1, 2, 4, 5, 10, 0] as const;
const nlDefaults: S = { from: "-10", to: "10", step: "1", every: 1, labelSize: "medium", equations: [] as unknown[] };
type Interval = { lo: { v: number; closed: boolean }; hi: { v: number; closed: boolean } };
const ivEmpty = (iv: Interval): boolean => iv.lo.v > iv.hi.v || (iv.lo.v === iv.hi.v && !(iv.lo.closed && iv.hi.closed));
const ivIntersect = (a: Interval[], b: Interval[]): Interval[] => {
  const out: Interval[] = [];
  for (const p of a) for (const q of b) {
    const lo = p.lo.v === q.lo.v ? { v: p.lo.v, closed: p.lo.closed && q.lo.closed } : p.lo.v > q.lo.v ? p.lo : q.lo;
    const hi = p.hi.v === q.hi.v ? { v: p.hi.v, closed: p.hi.closed && q.hi.closed } : p.hi.v < q.hi.v ? p.hi : q.hi;
    if (!ivEmpty({ lo, hi })) out.push({ lo, hi });
  }
  return ivUnion(out, []);
};
const ivUnion = (a: Interval[], b: Interval[]): Interval[] => {
  const sorted = [...a, ...b].filter((iv) => !ivEmpty(iv)).sort((p, q) => p.lo.v - q.lo.v || (q.lo.closed ? 1 : -1));
  const out: Interval[] = [];
  for (const iv of sorted) {
    const last = out[out.length - 1];
    const touches = last && (iv.lo.v < last.hi.v || (iv.lo.v === last.hi.v && (iv.lo.closed || last.hi.closed)));
    if (!touches) out.push({ lo: { ...iv.lo }, hi: { ...iv.hi } });
    else if (iv.hi.v === last.hi.v) last.hi.closed = last.hi.closed || iv.hi.closed;
    else if (iv.hi.v > last.hi.v) last.hi = { ...iv.hi };
  }
  return out;
};
const ALL_IV: Interval[] = [{ lo: { v: -Infinity, closed: false }, hi: { v: Infinity, closed: false } }];
function solveCmp(op: string, value: number): Interval[] {
  const at = (closed: boolean): { v: number; closed: boolean } => ({ v: value, closed });
  const below = (closed: boolean): Interval[] => [{ lo: { v: -Infinity, closed: false }, hi: at(closed) }];
  const above = (closed: boolean): Interval[] => [{ lo: at(closed), hi: { v: Infinity, closed: false } }];
  if (op === "<") return below(false);
  if (op === "≤") return below(true);
  if (op === ">") return above(false);
  if (op === "≥") return above(true);
  if (op === "=") return [{ lo: at(true), hi: at(true) }];
  if (op === "≠") return ivUnion(below(false), above(false));
  return [];
}
const FLIP_OP: Record<string, string> = { "<": ">", ">": "<", "≤": "≥", "≥": "≤", "=": "=", "≠": "≠" };
function parseNLClause(textIn: string, angle: AngleUnit): Interval[] | null {
  const cmp = splitComparison(textIn.trim());
  if (!cmp) return null;
  let set: Interval[] = ALL_IV;
  let varName: string | null = null;
  for (let i = 0; i < cmp.ops.length; i++) {
    const lAst = parseAst(cmp.operands[i]), rAst = parseAst(cmp.operands[i + 1]);
    if (!lAst || !rAst) return null;
    const lVar = lAst.t === "var" ? lAst.name : null;
    const rVar = rAst.t === "var" ? rAst.name : null;
    let pair: Interval[];
    if (lVar && !rVar) {
      const v = evalAst(rAst, {}, angle); if (v === null) return null;
      pair = solveCmp(cmp.ops[i], v);
      if (varName && varName !== lVar) return null;
      varName = lVar;
    } else if (rVar && !lVar) {
      const v = evalAst(lAst, {}, angle); if (v === null) return null;
      pair = solveCmp(FLIP_OP[cmp.ops[i]] ?? cmp.ops[i], v);
      if (varName && varName !== rVar) return null;
      varName = rVar;
    } else return null;
    set = ivIntersect(set, pair);
  }
  return set;
}
function parseNLRowText(rawText: string): { set: Interval[] | null; values: number[] | null; labels: (string | null)[]; sequence: { term: (n: number) => number | null } | null } {
  const textIn = String(rawText ?? "").slice(0, 400).trim();
  if (!textIn) return { set: null, values: null, labels: [], sequence: null };
  const labeled = splitPointLabels(textIn);
  const body = (labeled?.text ?? textIn).trim();
  const labels = labeled?.labels ?? [];
  const lower = body.toLowerCase();
  if (lower.includes("all real numbers")) return { set: ALL_IV, values: null, labels, sequence: null };
  if (lower.includes("no solution")) return { set: [], values: null, labels, sequence: null };
  // sequence: [letter](n) = rule, or a rule in n
  const seqNamed = /^\s*[A-Za-z]\s*(?:ₙ|_\s*n|_\s*\{\s*n\s*\}|_\s*\(\s*n\s*\)|\(\s*n\s*\))\s*=\s*(.+)$/.exec(body);
  const seqRule = seqNamed ? seqNamed[1] : body;
  const seqAst = parseAst(seqRule);
  if (seqAst) {
    const vars = astVars(seqAst);
    const onlyN = [...vars].every((v) => v === "n" || v === "_n");
    if ((seqNamed || (vars.has("n") || vars.has("_n"))) && onlyN && (seqNamed || vars.size > 0)) {
      const term = (n: number): number | null => evalAst(seqAst, { n, _n: n }, "radians");
      if ([1, 2, 3, 0.5].some((n) => term(n) !== null)) return { set: null, values: null, labels: [], sequence: { term } };
      if (seqNamed) return { set: null, values: null, labels: [], sequence: null };
    }
  }
  const cmp = splitComparison(body);
  if (cmp) {
    const parts = body.split(/\s+(or|and)\s+/i);
    let result: Interval[] | null = null;
    let opJoin = "or";
    for (const part of parts) {
      if (/^(or|and)$/i.test(part.trim())) { opJoin = part.trim().toLowerCase(); continue; }
      const clauseSet = parseNLClause(part, "radians");
      if (clauseSet === null) return { set: null, values: null, labels, sequence: null };
      result = result === null ? clauseSet : opJoin === "and" ? ivIntersect(result, clauseSet) : ivUnion(result, clauseSet);
    }
    return { set: result ?? [], values: null, labels, sequence: null };
  }
  // points: list of numbers
  const items = splitTopLevel(body).map((t) => t.trim()).filter(Boolean);
  const values: number[] = [];
  for (const item of items) {
    const v = evalConstText(item, "radians");
    if (v === null) return { set: null, values: null, labels, sequence: null };
    values.push(v);
  }
  return { set: values.length ? ivUnion(values.map((v) => ({ lo: { v, closed: true }, hi: { v, closed: true } })), []) : null, values, labels, sequence: null };
}
type NLRow = { text: string; color: string; point: string; labels: string; values: string; first: number; last: number };
function cleanNLRow(raw: unknown, legacyPoint: unknown): NLRow {
  const r = objOf(raw);
  const whole = (v: unknown, fb: number): number => {
    const n = Number(v);
    return v !== "" && v !== null && v !== undefined && Number.isInteger(n) ? clamp(n, -1000, 1000) : fb;
  };
  const legacy = oneOf(legacyPoint, CG_POINTS, "dot");
  if (typeof raw === "string") return { text: raw.slice(0, 400), color: "black", point: legacy, labels: "name", values: "shown", first: 1, last: 5 };
  return {
    text: strText(r.text, "", 400),
    color: oneOf(r.color, COLOR_KEYS, "black"),
    point: oneOf(r.point, CG_POINTS, legacy),
    labels: oneOf(r.labels, CG_NAMES, "name"),
    values: oneOf(r.values, ["shown", "hidden"] as const, "shown"),
    first: whole(r.first, 1), last: whole(r.last, 5),
  };
}
const numberLineRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scale = labelScaleOf(s.labelSize ?? "medium");
  const FS = 16 * scale;
  const fromTxt = strField(s, "from", "-10"), toTxt = strField(s, "to", "10"), stepTxt = strField(s, "step", "1");
  let range = axisRange(fromTxt, toTxt, stepTxt, -10, 10, 1);
  if (range.blocks > 100) range = { start: -10, step: 1, blocks: 20, numbering: "decimal" };
  const from = range.start, step = range.step, to = from + range.blocks * step;
  const numbering = range.numbering;
  const every = oneOfNum(Number(s.every), NL_EVERY, 1);
  const eqRaw: unknown[] = Array.isArray(s.equations) ? s.equations : s.inequality ? [s.inequality] : [];
  const rows = list(eqRaw, 512).slice(0, 40).map((r) => cleanNLRow(r, s.points));
  const onLine = (v: number): boolean => Number.isFinite(v) && v >= from - 1e-9 && v <= to + 1e-9;
  type Group = { color: string; set: Interval[]; points: { v: number; label: string | null; point: string; labelsStyle: string; numbering: Numbering }[] };
  const groups: Group[] = [];
  const written: { v: number }[] = [];
  for (const row of rows) {
    const rowNumbering = numberingOf(row.text);
    const read = parseNLRowText(row.text);
    let group = groups.find((g) => g.color === row.color);
    if (!group) { group = { color: row.color, set: [], points: [] }; groups.push(group); }
    if (read.sequence) {
      const seq = read.sequence;
      if (row.last >= row.first && row.last - row.first + 1 <= 100) {
        for (let n = row.first; n <= row.last; n++) {
          const v = seq.term(n);
          if (v !== null && onLine(v)) group.points.push({ v, label: null, point: row.point, labelsStyle: row.labels, numbering: rowNumbering });
        }
      }
      if (row.values === "shown") for (const p of group.points) if (!p.label) written.push({ v: p.v });
      continue;
    }
    const rowValues = read.values;
    if (rowValues) {
      rowValues.forEach((v, i) => {
        if (onLine(v)) group.points.push({ v, label: read.labels[i] ?? null, point: row.point, labelsStyle: row.labels, numbering: rowNumbering });
      });
      if (row.values === "shown") rowValues.forEach((v) => { if (onLine(v) && !read.labels[rowValues.indexOf(v)]) written.push({ v }); });
    } else if (read.set) {
      group.set.push(...read.set);
      if (row.values === "shown") for (const iv of read.set) for (const e of [iv.lo.v, iv.hi.v]) if (Number.isFinite(e) && onLine(e)) written.push({ v: e });
    }
  }
  const LINE = 600, PAD = 16, EXT = 22, RAY_EXT = 46;
  const count = range.blocks;
  const refVal = refOfNL(from, step, count);
  const tickVals: { v: number; major: boolean; numbered: boolean }[] = [];
  for (let i = 0; i <= count; i++) {
    const numbered = !!every && (i - refVal) % every === 0;
    tickVals.push({ v: from + i * step, major: numbered || !every, numbered });
  }
  const allParts = groups.flatMap((g) => g.set.filter((iv) => iv.lo.v !== iv.hi.v && iv.hi.v >= from - 1e-9 && iv.lo.v <= to + 1e-9));
  const rayL = allParts.some((iv) => iv.lo.v < from - 1e-9), rayR = allParts.some((iv) => iv.hi.v > to + 1e-9);
  const extLn = rayL ? RAY_EXT : EXT, extRn = rayR ? RAY_EXT : EXT;
  const charW = FS * 0.6;
  const labW = (t: string): number => t.length * charW;
  const firstLab = tickVals.find((t) => t.numbered && Math.abs(t.v - from) < 1e-9);
  const lastLab = tickVals.find((t) => t.numbered && Math.abs(t.v - to) < 1e-9);
  const Lft = PAD + Math.max(extLn, firstLab ? labW(numberText(from, numbering)) / 2 : 0);
  const Rgt = PAD + Math.max(extRn, lastLab ? labW(numberText(to, numbering)) / 2 : 0);
  const iw = Lft + LINE + Rgt;
  const axisY = 64;
  const ih = axisY + 52;
  const fit = new Fit(iw, ih, W, H);
  const X = (v: number): number => Lft + ((v - from) / (to - from || 1)) * LINE;
  const out: string[] = [];
  const x1line = Lft - extLn, x2line = Lft + LINE + extRn;
  out.push(fit.seg(x1line, axisY, x2line, axisY, pal.ink, 2.2));
  // end arrowheads (both ends, like upstream number line)
  out.push(fit.poly([{ x: x1line, y: axisY }, { x: x1line + 11, y: axisY - 4.5 }, { x: x1line + 11, y: axisY + 4.5 }], pal.ink, { fill: true }));
  out.push(fit.poly([{ x: x2line, y: axisY }, { x: x2line - 11, y: axisY - 4.5 }, { x: x2line - 11, y: axisY + 4.5 }], pal.ink, { fill: true }));
  const crosses = new Set<number>();
  for (const g of groups) for (const p of g.points) if (p.point === "cross") crosses.add(p.v);
  for (const t of tickVals) {
    if (crosses.has(t.v)) continue;
    const half = t.major ? 9 : 5;
    out.push(fit.seg(X(t.v), axisY - half, X(t.v), axisY + half, pal.ink, 1.8));
  }
  for (const t of tickVals) if (t.numbered) out.push(fit.txt(trueMinus(numberText(t.v, numbering)), X(t.v), axisY + 26, pal, FS * 0.85));
  const tipsL = x1line + 15, tipsR = x2line - 15;
  const seenWritten = new Set<string>();
  for (const wItem of written) {
    const key = String(wItem.v);
    if (seenWritten.has(key)) continue;
    seenWritten.add(key);
    if (tickVals.some((t) => t.numbered && Math.abs(t.v - wItem.v) < 1e-9)) continue;
    out.push(fit.txt(trueMinus(numberText(wItem.v, numbering)), X(wItem.v), axisY - 14, pal, FS * 0.85));
  }
  for (const g of groups) {
    const paint = colorPaint(pal, g.color);
    for (const iv of g.set) {
      if (iv.lo.v === iv.hi.v) continue;
      if (iv.hi.v < from || iv.lo.v > to) continue;
      const sx = iv.lo.v < from ? tipsL + 16 : X(Math.max(iv.lo.v, from));
      const ex = iv.hi.v > to ? tipsR - 16 : X(Math.min(iv.hi.v, to));
      if (ex > sx) out.push(fit.seg(sx, axisY, ex, axisY, paint, 3.4));
      if (iv.lo.v < from) out.push(fit.poly([{ x: tipsL, y: axisY }, { x: tipsL + 17, y: axisY - 9 }, { x: tipsL + 17, y: axisY + 9 }], paint, { fill: true }));
      if (iv.hi.v > to) out.push(fit.poly([{ x: tipsR, y: axisY }, { x: tipsR - 17, y: axisY - 9 }, { x: tipsR - 17, y: axisY + 9 }], paint, { fill: true }));
      for (const e of [iv.lo, iv.hi]) {
        if (!Number.isFinite(e.v) || !onLine(e.v)) continue;
        if (e.v === iv.lo.v && iv.lo.v === iv.hi.v) continue;
        if (e.closed) out.push(fit.circ(X(e.v), axisY, 6.5, paint, { fill: true }));
        else out.push(fit.circ(X(e.v), axisY, 6.5, paint, { fill: false, w: 2.2 }));
      }
    }
    for (const p of g.points) {
      const x = X(p.v);
      if (p.point === "cross") {
        out.push(fit.seg(x - 7, axisY - 7, x + 7, axisY + 7, paint, 2.2) + fit.seg(x - 7, axisY + 7, x + 7, axisY - 7, paint, 2.2));
      } else if (!g.set.some((iv) => iv.lo.v === p.v && iv.hi.v === p.v)) {
        out.push(fit.circ(x, axisY, 5, paint, { fill: true }));
      }
      if (p.label) {
        const coordTxt = p.labelsStyle === "coords" ? `(${trueMinus(numberText(p.v, p.numbering))})` : "";
        out.push(fit.txt(p.label + coordTxt, x, axisY - 16, pal, FS * 1.0, "middle", paint.startsWith("var(") ? undefined : paint));
      }
    }
    // closed single-point intervals from set (x = 3)
    for (const iv of g.set) {
      if (iv.lo.v !== iv.hi.v || !onLine(iv.lo.v)) continue;
      if (!g.points.some((p) => p.v === iv.lo.v)) out.push(fit.circ(X(iv.lo.v), axisY, 5, paint, { fill: true }));
    }
  }
  return out.join("");
};
function refOfNL(start: number, step: number, blocks: number): number {
  const z = -start / step, r = Math.round(z);
  return Math.abs(z - r) < 1e-9 && r >= 0 && r <= blocks ? r : 0;
}

// ================= double-number-line =================
const DNL_LINE_DEFAULTS: { label: string; start: string; step: string; format: string; shows: string }[] = [
  { label: "flour (cups)", start: "0", step: "2", format: "number", shows: "" },
  { label: "milk (cups)", start: "0", step: "3", format: "number", shows: "" },
  { label: "", start: "0", step: "1", format: "number", shows: "" },
];
const dnlDefaults: S = {
  lines: DNL_LINE_DEFAULTS.slice(0, 2).map((l) => ({ ...l })),
  intervals: 4, answers: false, marked: [] as unknown[], markStyle: "dashed", startCap: "none", endCap: "triangle", labelSize: "medium",
};
const dnlValueText = (v: number, format: string, numbering: Numbering): string => {
  if (format === "percent") return `${trueMinus(fmtVal(v))}%`;
  if (format === "money") {
    const cents = Math.round(Math.abs(v) * 100);
    const amt = cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100);
    const expanded = expandExp(amt);
    return `${v < 0 && cents ? "−$" : "$"}${expanded.replace(/^-/, "")}`;
  }
  return trueMinus(numberText(v, numbering));
};
const doubleNumberLineRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scale = labelScaleOf(s.labelSize ?? "medium");
  const FS = 16 * scale;
  const intervalsRaw = Number(s.intervals);
  const intervals = Number.isInteger(intervalsRaw) ? clamp(intervalsRaw, 1, 20) : 4;
  const ticks = intervals + 1;
  const givenLines: unknown[] = Array.isArray(s.lines) ? list(s.lines, 512).slice(0, 3) : DNL_LINE_DEFAULTS.slice(0, 2).map((l) => ({ ...l }));
  const lineCount = Math.max(2, givenLines.length);
  type DLine = { label: string; start: string; step: string; format: string; shows: string[]; values: number[]; numbering: Numbering };
  const lines: DLine[] = [];
  for (let i = 0; i < lineCount; i++) {
    const play = objOf(givenLines[i]);
    const dfl = DNL_LINE_DEFAULTS[i] ?? DNL_LINE_DEFAULTS[2];
    const labelText = strField(play.label !== undefined ? play : s, "label", dfl.label, 400);
    const startTxt = strText(play.start, dfl.start, 400);
    const stepTxt = strText(play.step, dfl.step, 400);
    const format = oneOf(play.format, ["number", "percent", "money"] as const, dfl.format);
    const showsRaw = typeof play.shows === "string" ? play.shows.slice(0, 512) : "";
    const shows = Array.from({ length: ticks }, (_, k) => (["n", "b", "q", "x"].includes(showsRaw[k] ?? "") ? (showsRaw[k] as string) : "n"));
    const startV = parseTypedNumber(startTxt), stepV = parseTypedNumber(stepTxt);
    const ok = startV !== null && stepV !== null && stepV > 0;
    const a = ok ? (startV as number) : 0, b = ok ? (stepV as number) : 1;
    lines.push({
      label: labelText, start: startTxt, step: stepTxt, format, shows,
      values: Array.from({ length: ticks }, (_, k) => Number((a + k * b).toPrecision(12))),
      numbering: ok ? numberingOf(startTxt, stepTxt) : "decimal",
    });
  }
  const answers = s.answers === true || (s.answers as string) === "true";
  const markStyle = oneOf(s.markStyle, ["dashed", "ring"] as const, "dashed");
  const startCap = oneOf(s.startCap, CAP_KEYS, "none");
  const endCap = oneOf(s.endCap, CAP_KEYS, "triangle");
  const markedRaw = list(s.marked, 512);
  const marked = [...new Set(markedRaw.map((v) => Number(v)).filter((k) => Number.isInteger(k) && k >= 0 && k <= intervals))].sort((a, b) => a - b);
  const cellText = (li: number, k: number): string => dnlValueText(lines[li].values[k], lines[li].format, lines[li].numbering);
  let boxW = FS * 2.6;
  for (let li = 0; li < lines.length; li++) for (let k = 0; k < ticks; k++) if (lines[li].shows[k] === "b") boxW = Math.max(boxW, cellText(li, k).length * FS * 0.6 + FS * 0.9);
  let spacingMin = 36;
  lines.forEach((l, li) => {
    let widestCell = 0;
    l.values.forEach((_, k) => {
      const cw = l.shows[k] === "b" ? boxW : l.shows[k] === "x" ? 0 : cellText(li, k).length * FS * 0.6;
      widestCell = Math.max(widestCell, cw);
    });
    spacingMin = Math.max(spacingMin, widestCell + 10);
  });
  const LINE_MIN = Math.max(600, intervals * spacingMin);
  const LINE = Math.min(LINE_MIN, Math.max(600, intervals * spacingMin));
  boxW = Math.min(boxW, Math.max(24, LINE / intervals - 6));
  const labelWs = lines.map((l) => l.label.trim() ? l.label.trim().length * FS * 0.6 : 0);
  const labelW = Math.max(0, ...labelWs);
  const PAD = 16;
  const Lft = PAD + labelW + (labelW ? 14 : 0) + 24;
  const iw = Lft + LINE + 44;
  const ROW_H = FS + 22;
  const axisYs = lines.map((_, i) => 34 + i * (34 + FS * 1.7));
  const ih = axisYs[axisYs.length - 1] + 52;
  const fit = new Fit(iw, ih, W, H);
  const X = (k: number): number => Lft + (k * LINE) / intervals;
  const out: string[] = [];
  const answerPaint = seriesPaint(pal, 1);
  lines.forEach((l, li) => {
    const y = axisYs[li];
    const x1 = X(0) - (startCap === "none" ? 0 : 22), x2 = X(intervals) + (endCap === "none" ? 0 : 22);
    out.push(fit.seg(x1, y, x2, y, pal.ink, 2.2));
    if (startCap === "triangle") out.push(fit.poly([{ x: x1, y }, { x: x1 + 11, y: y - 4.5 }, { x: x1 + 11, y: y + 4.5 }], pal.ink, { fill: true }));
    else if (startCap === "circle") out.push(fit.circ(x1, y, 4.5, pal.ink, { fill: true }));
    else if (startCap === "line") out.push(fit.seg(x1 + 5, y - 5, x1 + 11, y + 5, pal.ink, 2.2));
    if (endCap === "triangle") out.push(fit.poly([{ x: x2, y }, { x: x2 - 11, y: y - 4.5 }, { x: x2 - 11, y: y + 4.5 }], pal.ink, { fill: true }));
    else if (endCap === "circle") out.push(fit.circ(x2, y, 4.5, pal.ink, { fill: true }));
    else if (endCap === "line") out.push(fit.seg(x2 - 5, y - 5, x2 - 11, y + 5, pal.ink, 2.2));
    for (let k = 0; k < ticks; k++) out.push(fit.seg(X(k), y - 9, X(k), y + 9, pal.ink, 1.8));
    const lab = l.label.trim();
    if (lab) out.push(fit.txt(lab, Lft - 14, y + FS * 0.35, pal, FS * 0.9, "end"));
    for (let k = 0; k < ticks; k++) {
      const show = l.shows[k];
      const above = li === 0;
      const ty = above ? y - 16 : y + 26;
      const cx = X(k);
      if (show === "b") {
        const bw = boxW, bh = FS * 1.5;
        const by = above ? y - 16 - bh : y + 16;
        out.push(fit.rect(cx - bw / 2, by, bw, bh, pal.ink, { fill: false, sw: 1.8 }));
        if (answers) out.push(fit.txt(cellText(li, k), cx, by + bh / 2 + FS * 0.32, pal, FS * 0.85, "middle", answerPaint.startsWith("var(") ? undefined : answerPaint));
      } else if (show === "q") {
        out.push(fit.txt(answers ? cellText(li, k) : "?", cx, ty, pal, FS * 0.9, "middle", answers && !answerPaint.startsWith("var(") ? answerPaint : undefined));
      } else if (show === "n") {
        out.push(fit.txt(cellText(li, k), cx, ty, pal, FS * 0.9));
      }
    }
  });
  for (const k of marked) {
    const cx = X(k);
    if (markStyle === "ring") {
      const top = axisYs[0] - 30, bot = axisYs[axisYs.length - 1] + 30;
      const rw = Math.max(boxW, ...lines.map((l, li) => (l.shows[k] === "x" ? 20 : cellText(li, k).length * FS * 0.6))) + 16;
      out.push(fit.rect(cx - rw / 2, top, rw, bot - top, seriesPaint(pal, 0), { fill: false, sw: 2, rx: 16 }));
    } else {
      for (let li = 0; li < lines.length - 1; li++) {
        const y1 = axisYs[li] + (li === 0 ? 14 : 20);
        const y2 = axisYs[li + 1] - 20;
        if (y2 > y1) out.push(fit.seg(cx, y1, cx, y2, seriesPaint(pal, 0), 1.8, "6 5"));
      }
    }
  }
  void ROW_H;
  return out.join("");
};

// ================= tape-diagram =================
const TAPE_LABEL_MODES = ["text", "blank", "none"] as const;
const TAPE_SHADES = ["none", "gray", "blue", "yellow", "hatch", "dots", "cross"] as const;
const TAPE_SIDES = ["above", "below", "right"] as const;
const TAPE_BRACE_STYLES = ["curly", "box"] as const;
type TapePart = { label: string; mode: string; shade: string };
type TapeTape = { name: string; parts: TapePart[]; group: number };
type TapeBrace = { side: string; tape: number; from: number; to: number; label: string; mode: string; style: string; shade: string };
const tapeValueOf = (labelIn: string): number | null => {
  const t = labelIn.trim().replace(/[−–]/g, "-").replace(/[$%,\s]+$/g, "").replace(/^\$/, "").replace(/,(?=\d{3}\b)/g, "");
  if (!t) return null;
  let v: number | null = null;
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t);
  const frac = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t);
  if (mixed) v = Number(mixed[3]) ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]) : null;
  else if (frac) v = Number(frac[2]) ? Number(frac[1]) / Number(frac[2]) : null;
  else if (/^-?\d*\.?\d+$/.test(t)) v = Number(t);
  return v !== null && Number.isFinite(v) && v > 0 ? v : null;
};
function solveTapeUnknowns(tapes: TapeTape[], braces: TapeBrace[]): Map<string, number> {
  const unknowns: string[] = [];
  for (const t of tapes) for (const p of t.parts) {
    const key = p.label.trim();
    if (tapeValueOf(p.label) === null && !unknowns.includes(key)) unknowns.push(key);
  }
  const out = new Map<string, number>();
  if (!unknowns.length || unknowns.length > 24) return out;
  const rows: number[][] = [];
  for (const b of braces) {
    if (b.side === "right") continue;
    const total = tapeValueOf(b.label);
    if (total === null) continue;
    const tape = tapes[b.tape];
    if (!tape) continue;
    const row = new Array(unknowns.length + 1).fill(0);
    let okRow = true;
    for (let j = b.from; j <= b.to && j < tape.parts.length; j++) {
      const p = tape.parts[j];
      const kv = tapeValueOf(p.label);
      if (kv !== null) row[unknowns.length] += kv;
      else {
        const idx = unknowns.indexOf(p.label.trim());
        if (idx < 0) { okRow = false; break; }
        row[idx] += 1;
      }
    }
    if (okRow) { row[unknowns.length] = total - row[unknowns.length]; rows.push(row); }
  }
  const n = unknowns.length;
  const mat = rows.map((r) => [...r]);
  const whereArr = new Array(n).fill(-1);
  let rowIdx = 0;
  for (let col = 0; col < n && rowIdx < mat.length; col++) {
    let sel = -1;
    for (let i = rowIdx; i < mat.length; i++) if (Math.abs(mat[i][col]) > 1e-9) { sel = i; break; }
    if (sel < 0) continue;
    [mat[sel], mat[rowIdx]] = [mat[rowIdx], mat[sel]];
    whereArr[col] = rowIdx;
    const piv = mat[rowIdx][col];
    for (let j = col; j <= n; j++) mat[rowIdx][j] /= piv;
    for (let i = 0; i < mat.length; i++) {
      if (i !== rowIdx && Math.abs(mat[i][col]) > 1e-12) {
        const factor = mat[i][col];
        for (let j = col; j <= n; j++) mat[i][j] -= factor * mat[rowIdx][j];
      }
    }
    rowIdx++;
  }
  for (let col = 0; col < n; col++) {
    const r = whereArr[col];
    if (r >= 0) {
      const v = mat[r][n];
      if (Number.isFinite(v) && v > 0) out.set(unknowns[col], v);
    }
  }
  return out;
}
const tapeDefaults: S = {
  tapes: [{ name: "", parts: [{ label: "45", mode: "text", shade: "none" }, { label: "?", mode: "text", shade: "gray" }], group: 0 }],
  braces: [{ side: "above", tape: 0, from: 0, to: 1, label: "120", mode: "text", style: "curly", shade: "none" }],
  sizes: [] as { label: string; size: string }[],
  scale: "scale", align: "unit", caption: "", captionMode: "text", labelSize: "medium",
};
const shadeFillP = (fit: Fit, x: number, y: number, w: number, h: number, shade: string, pal: StemFigurePalette): string => {
  let out = "";
  if (shade === "gray") out += fit.rect(x, y, w, h, pal.muted, { fill: true, opacity: 0.22 });
  else if (shade === "blue") out += fit.rect(x, y, w, h, seriesPaint(pal, 0), { fill: true, opacity: 0.3 });
  else if (shade === "yellow") out += fit.rect(x, y, w, h, seriesPaint(pal, 2), { fill: true, opacity: 0.35 });
  else if (shade === "hatch" || shade === "cross") {
    const pxPts = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }].map((p) => ({ x: fit.X(p.x), y: fit.Y(p.y) }));
    out += hatchInPolyP(pxPts, pal.muted, 9);
    if (shade === "cross") {
      // second hatch direction (slope +1), clipped to the rect
      for (let o = -h; o <= w; o += 9) {
        const sx = o >= 0 ? x + o : x;
        const sy = o >= 0 ? y : y - o;
        const ex = o + h <= w ? x + o + h : x + w;
        const ey = o + h <= w ? y + h : y + h - (o + h - w);
        if (ex > sx && ey > sy) out += fit.seg(sx, sy, ex, ey, pal.muted, 1, undefined, 0.55);
      }
    }
  } else if (shade === "dots") {
    const stepD = 12;
    for (let dx = stepD / 2; dx < w; dx += stepD) for (let dy = stepD / 2; dy < h; dy += stepD) out += fit.circ(x + dx, y + dy, 1.6, pal.muted, { fill: true, opacity: 0.7 });
  }
  return out;
};
const tapeDiagramRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scaleF = labelScaleOf(s.labelSize ?? "medium");
  const FS = 21 * scaleF;
  const cleanPart = (raw: unknown): TapePart => {
    const p = objOf(raw);
    return { label: strText(p.label, "", 40), mode: oneOf(p.mode, TAPE_LABEL_MODES, "text"), shade: oneOf(p.shade, TAPE_SHADES, "none") };
  };
  const defaultTapes: TapeTape[] = [{ name: "", parts: [{ label: "45", mode: "text", shade: "none" }, { label: "?", mode: "text", shade: "gray" }], group: 0 }];
  const rawTapes: unknown[] = Array.isArray(s.tapes) && s.tapes.length ? list(s.tapes, 512).slice(0, 5) : defaultTapes.map((t) => ({ ...t, parts: t.parts.map((p) => ({ ...p })) }));
  const tapes: TapeTape[] = rawTapes.map((raw) => {
    const t = objOf(raw);
    const parts = (Array.isArray(t.parts) ? list(t.parts, 512).slice(0, 24).map(cleanPart) : []);
    if (!parts.length) parts.push({ label: "", mode: "text", shade: "none" });
    const groupRaw = Math.round(num(t.group, 0, -100, 100));
    const group = clamp(groupRaw, 0, 12);
    return { name: strText(t.name, "", 30), parts, group: group > 1 ? group : 0 };
  });
  const ownTapes = Array.isArray(s.tapes) && s.tapes.length > 0;
  const rawBraces: unknown[] = Array.isArray(s.braces) ? list(s.braces, 512) : ownTapes ? [] : [{ side: "above", tape: 0, from: 0, to: 1, label: "120", mode: "text", style: "curly", shade: "none" }];
  const braces: TapeBrace[] = [];
  for (const raw of rawBraces) {
    if (braces.length >= 8) break;
    const b = objOf(raw);
    const side = oneOf(b.side, TAPE_SIDES, "above");
    let fromV = Math.round(num(b.from, -1, -1000, 1000));
    let toV = Math.round(num(b.to, -1, -1000, 1000));
    if (fromV > toV) [fromV, toV] = [toV, fromV];
    const tapeIdx = side === "right" ? 0 : Math.round(num(b.tape, 0, -100, 100));
    if (side !== "right" && !tapes[tapeIdx]) continue;
    const last = side === "right" ? tapes.length - 1 : tapes[tapeIdx].parts.length - 1;
    if (toV < 0 || fromV > last) continue;
    const style = oneOf(b.style, TAPE_BRACE_STYLES, "curly");
    braces.push({
      side, tape: tapeIdx, from: clamp(fromV, 0, last), to: clamp(toV, 0, last),
      label: strText(b.label, "", 40), mode: oneOf(b.mode, TAPE_LABEL_MODES, "text"), style,
      shade: style === "box" ? oneOf(b.shade, TAPE_SHADES, "none") : "none",
    });
  }
  const unknownLabels: string[] = [];
  for (const t of tapes) for (const p of t.parts) { const k = p.label.trim(); if (tapeValueOf(p.label) === null && !unknownLabels.includes(k)) unknownLabels.push(k); }
  const typedSizes = new Map<string, number | null>();
  const rawSizes: unknown[] = Array.isArray(s.sizes) ? list(s.sizes, 512) : ownTapes ? [] : [];
  for (const raw of rawSizes) {
    const z = objOf(raw);
    const lab = strText(z.label, "", 40).trim();
    const sz = strText(z.size, "", 12).trim();
    if (sz && unknownLabels.includes(lab) && !typedSizes.has(lab)) typedSizes.set(lab, tapeValueOf(sz));
  }
  const scaleMode = oneOf(s.scale, ["scale", "equal"] as const, "scale");
  const alignMode = oneOf(s.align, ["unit", "width"] as const, "unit");
  const solved = solveTapeUnknowns(tapes, braces);
  const knownVals: number[] = [];
  for (const t of tapes) if (t.parts.length > 1) for (const p of t.parts) { const v = tapeValueOf(p.label); if (v !== null) knownVals.push(v); }
  if (!knownVals.length) for (const t of tapes) for (const p of t.parts) { const v = tapeValueOf(p.label); if (v !== null) knownVals.push(v); }
  const fallbackSize = knownVals.length ? knownVals.reduce((a, b) => a + b, 0) / knownVals.length : 1;
  const sizes: number[][] = tapes.map((t) => t.parts.map((p) => {
    if (scaleMode === "equal") return 1;
    const key = p.label.trim();
    return tapeValueOf(p.label) ?? typedSizes.get(key) ?? solved.get(key) ?? fallbackSize;
  }));
  const totals = sizes.map((row) => row.reduce((a, b) => a + b, 0));
  const longest = Math.max(1e-9, ...totals);
  const labelWOf = (p: TapePart): number => (p.mode === "blank" ? FS * 2.4 : p.mode === "text" && p.label.trim() ? estTextW(p.label.trim(), FS) : 0);
  let scales: number[];
  const FITX = 480, MAXL = 960;
  if (alignMode === "unit") {
    let need = 0;
    sizes.forEach((row, k) => row.forEach((v, j) => { need = Math.max(need, (labelWOf(tapes[k].parts[j]) + 20) / Math.max(v, 1e-9)); }));
    for (const b of braces) {
      if (b.style !== "box" || b.side === "right") continue;
      const units = sizes[b.tape].slice(b.from, b.to + 1).reduce((a, v2) => a + v2, 0);
      const lw = b.mode === "blank" ? FS * 2.4 : b.mode === "text" && b.label.trim() ? estTextW(b.label.trim(), FS) : 0;
      if (units > 0) need = Math.max(need, (lw + 20) / units);
    }
    const sc = Math.min(MAXL / longest, Math.max(FITX / longest, need));
    scales = totals.map(() => sc);
  } else {
    let needL = FITX;
    sizes.forEach((row, k) => row.forEach((v, j) => { needL = Math.max(needL, ((labelWOf(tapes[k].parts[j]) + 20) * totals[k]) / Math.max(v, 1e-9)); }));
    const Lx = Math.min(MAXL, Math.max(FITX, needL));
    scales = totals.map((t) => Lx / Math.max(t, 1e-9));
  }
  const edges = sizes.map((row, k) => {
    const at = [0];
    for (const v of row) at.push(at[at.length - 1] + v * scales[k]);
    return at;
  });
  const rightEdge = Math.max(0, ...edges.map((at) => at[at.length - 1]));
  const nameW = Math.max(0, ...tapes.map((t) => (t.name.trim() ? estTextW(t.name.trim(), FS) + 12 : 0)));
  const rightBraceReserve = braces.some((b) => b.side === "right") ? 120 : 0;
  const tapeH = Math.round(FS * 2.1);
  const BRACE_D = 11, BRACE_GAP = 6;
  type RowPack = { braces: TapeBrace[]; box: boolean; depth: number };
  const packRows = (tapeIdx: number, side: string): RowPack[] => {
    const listB = braces.filter((b) => b.side === side && b.tape === tapeIdx)
      .sort((p, q) => Number(p.style !== "box") - Number(q.style !== "box") || (p.to - p.from) - (q.to - q.from) || p.from - q.from);
    const rows: RowPack[] = [];
    const spans: { from: number; to: number }[][] = [];
    for (const b of listB) {
      const isBox = b.style === "box";
      let r = rows.findIndex((row, idx) => row.box === isBox && spans[idx].every((o) => b.to < o.from || b.from > o.to));
      if (r < 0) { rows.push({ braces: [], box: isBox, depth: isBox ? tapeH : BRACE_D + 5 + FS }); spans.push([]); r = rows.length - 1; }
      rows[r].braces.push(b);
      spans[r].push(b);
      if (!isBox && b.mode !== "none" && (b.mode === "blank" || b.label.trim())) rows[r].depth = Math.max(rows[r].depth, BRACE_D + 5 + FS * 1.2);
    }
    return rows;
  };
  const aboveRows = tapes.map((_, k) => packRows(k, "above"));
  const belowRows = tapes.map((_, k) => packRows(k, "below"));
  const extent = (rows: RowPack[]): number => rows.reduce((t2, r) => t2 + (r.box ? 0 : BRACE_GAP) + r.depth, 0) + (rows.length && rows.some((r) => !r.box) ? 0 : 0);
  const tops: number[] = [];
  let cyCursor = 0;
  tapes.forEach((_, k) => {
    if (k) cyCursor += 18;
    cyCursor += extent(aboveRows[k]);
    tops.push(cyCursor);
    cyCursor += tapeH + extent(belowRows[k]);
  });
  const captionMode = oneOf(s.captionMode, TAPE_LABEL_MODES, "text");
  const caption = strText(s.caption, "", 80);
  const hasCaption = captionMode === "blank" || (captionMode === "text" && caption.trim());
  const ih = cyCursor + (hasCaption ? 44 : 0) + 24;
  const iw = nameW + rightEdge + rightBraceReserve + 24;
  const fit = new Fit(iw, ih, W, H);
  const ox = nameW + 12, oy0 = 12;
  const X = (v: number): number => ox + v;
  const Y = (v: number): number => oy0 + v;
  const out: string[] = [];
  const bracePathEl = (x1: number, x2: number, edgeY: number, dir: number): string => {
    const yTip = edgeY + dir * BRACE_D;
    const mx = (x1 + x2) / 2;
    const pts = [
      { x: x1, y: edgeY + dir * BRACE_GAP * 0 }, { x: x1, y: yTip }, { x: mx - 6, y: yTip }, { x: mx, y: yTip + dir * 5 }, { x: mx + 6, y: yTip }, { x: x2, y: yTip }, { x: x2, y: edgeY },
    ];
    return fit.poly(pts.map((p) => ({ x: X(p.x), y: Y(p.y) })), pal.ink, { w: 1.6 });
  };
  // parts + outlines + dividers
  tapes.forEach((t, k) => {
    const topY = tops[k];
    t.parts.forEach((p, j) => {
      const x = edges[k][j], w = edges[k][j + 1] - edges[k][j];
      out.push(shadeFillP(fit, X(x), Y(topY), w, tapeH, p.shade, pal));
    });
    out.push(fit.rect(X(0), Y(topY), edges[k][edges[k].length - 1], tapeH, pal.ink, { fill: false, sw: 2.2 }));
    for (let j = 1; j < t.parts.length; j++) {
      const wdt = t.group > 1 ? (j % t.group ? 1 : 2.8) : 1.8;
      out.push(fit.seg(X(edges[k][j]), Y(topY), X(edges[k][j]), Y(topY + tapeH), pal.ink, wdt));
    }
    t.parts.forEach((p, j) => {
      const cx = (edges[k][j] + edges[k][j + 1]) / 2;
      const cyy = topY + tapeH / 2;
      if (p.mode === "blank") out.push(fit.blankLine(X(cx - FS * 1.2), Y(cyy + 4), X(cx + FS * 1.2), pal.ink));
      else if (p.mode === "text" && p.label.trim()) out.push(fit.txt(p.label.trim(), X(cx), Y(cyy + FS * 0.36), pal, FS));
    });
    if (t.name.trim()) out.push(fit.txt(t.name.trim(), ox - 12, Y(topY + tapeH / 2 + FS * 0.36), pal, FS, "end"));
  });
  // braces above/below
  const drawBraceRows = (k: number, rows: RowPack[], side: "above" | "below"): void => {
    const dir = side === "above" ? -1 : 1;
    let edge = side === "above" ? tops[k] : tops[k] + tapeH;
    for (const row of rows) {
      if (!row.box) edge += dir * BRACE_GAP;
      for (const b of row.braces) {
        const bx1 = edges[k][b.from], bx2 = edges[k][b.to + 1];
        if (row.box) {
          const by = dir < 0 ? edge - tapeH : edge;
          out.push(shadeFillP(fit, X(bx1), Y(by), bx2 - bx1, tapeH, b.shade, pal));
          out.push(fit.rect(X(bx1), Y(by), bx2 - bx1, tapeH, pal.ink, { fill: false, sw: 2.2 }));
          if (b.mode === "text" && b.label.trim()) out.push(fit.txt(b.label.trim(), X((bx1 + bx2) / 2), Y(by + tapeH / 2 + FS * 0.36), pal, FS));
          else if (b.mode === "blank") out.push(fit.blankLine(X((bx1 + bx2) / 2 - FS * 1.2), Y(by + tapeH / 2 + 4), X((bx1 + bx2) / 2 + FS * 1.2), pal.ink));
        } else {
          out.push(bracePathEl(bx1, bx2, edge, dir));
          const ly = edge + dir * (BRACE_D + 5 + FS * 0.6);
          if (b.mode === "text" && b.label.trim()) out.push(fit.txt(b.label.trim(), X((bx1 + bx2) / 2), Y(ly + FS * 0.3), pal, FS));
          else if (b.mode === "blank") out.push(fit.blankLine(X((bx1 + bx2) / 2 - FS * 1.2), Y(ly + 4), X((bx1 + bx2) / 2 + FS * 1.2), pal.ink));
        }
      }
      edge += dir * row.depth;
    }
  };
  tapes.forEach((_, k) => { drawBraceRows(k, aboveRows[k], "above"); drawBraceRows(k, belowRows[k], "below"); });
  // right braces (simplified stacking at rightEdge)
  let rightStack = 0;
  const rightBraces = braces.filter((b) => b.side === "right").sort((p, q) => Number(p.style !== "box") - Number(q.style !== "box") || p.from - q.from);
  for (const b of rightBraces) {
    const fromI = clamp(b.from, 0, tapes.length - 1), toI = clamp(b.to, fromI, tapes.length - 1);
    const y1 = tops[fromI], y2 = tops[toI] + tapeH;
    const rx = rightEdge + 14 + rightStack * 34;
    if (b.style === "box") {
      out.push(shadeFillP(fit, X(rx), Y(y1), tapeH, y2 - y1, b.shade, pal));
      out.push(fit.rect(X(rx), Y(y1), tapeH, y2 - y1, pal.ink, { fill: false, sw: 2.2 }));
      if (b.mode === "text" && b.label.trim()) out.push(fit.txt(b.label.trim(), X(rx + tapeH / 2), Y((y1 + y2) / 2 + FS * 0.36), pal, FS));
      rightStack += tapeH + 10;
    } else {
      const pts = [{ x: rx, y: y1 }, { x: rx + BRACE_D, y: y1 }, { x: rx + BRACE_D, y: (y1 + y2) / 2 - 6 }, { x: rx + BRACE_D + 5, y: (y1 + y2) / 2 }, { x: rx + BRACE_D, y: (y1 + y2) / 2 + 6 }, { x: rx + BRACE_D, y: y2 }, { x: rx, y: y2 }];
      out.push(fit.poly(pts.map((p) => ({ x: X(p.x), y: Y(p.y) })), pal.ink, { w: 1.6 }));
      if (b.mode === "text" && b.label.trim()) out.push(fit.txt(b.label.trim(), X(rx + BRACE_D + 10), Y((y1 + y2) / 2 + FS * 0.36), pal, FS, "start"));
      else if (b.mode === "blank") out.push(fit.blankLine(X(rx + BRACE_D + 8), Y((y1 + y2) / 2 + 4), X(rx + BRACE_D + 50), pal.ink));
      rightStack += 46;
    }
  }
  if (hasCaption) {
    const cyY = cyCursor + 30;
    if (captionMode === "blank") out.push(fit.blankLine(X(rightEdge / 2 - 90), Y(cyY + 4), X(rightEdge / 2 + 90), pal.ink));
    else out.push(fit.txt(caption.trim(), X(rightEdge / 2), Y(cyY + FS * 0.36), pal, FS));
  }
  return out.join("");
};

// ================= table-of-values =================
const tovDefaults: S = {
  source: "rule", rule: "", xFrom: "range", from: "-2", to: "2", step: "1", list: "", rows: [] as unknown[], blanks: [] as unknown[],
  xHeading: "x", yHeading: "y", direction: "across", form: "exact", places: 2, showRule: "none", title: "", titleMode: "none", headers: "gray", labelSize: "medium",
};
const tovWriteValue = (v: number, form: string, places: number, pi: boolean): { text: string; rounded: boolean } => {
  if (!Number.isFinite(v)) return { text: "", rounded: false };
  const whole = ratioOf(v);
  if (whole?.q === 1) return { text: String(whole.p), rounded: false };
  if (form === "exact") {
    if (whole) return { text: `${whole.p}/${whole.q}`, rounded: false };
    if (pi) {
      const k2 = ratioOf(v / Math.PI);
      if (k2) {
        const times = Math.abs(k2.p) === 1 ? "" : String(Math.abs(k2.p));
        return { text: `${k2.p < 0 ? "-" : ""}${times}pi${k2.q === 1 ? "" : `/${k2.q}`}`, rounded: false };
      }
    }
  }
  const roundedNum = Number((Math.round(Number((v * 10 ** places).toPrecision(12))) / 10 ** places).toFixed(places));
  const t = fmtVal(Object.is(roundedNum, -0) ? 0 : roundedNum);
  return { text: t, rounded: Math.abs(Number(t) - v) > 1e-12 * Math.max(1, Math.abs(v)) };
};
const tovPlain = (t: string): string => t.replace(/pi/g, "π").replace(/-/g, "−").replace(/\^2/g, "²").replace(/\^3/g, "³");
const tovIsWords = (t: string): boolean => /\p{L}{2,}/u.test(t.replace(/\b(pi|sqrt|sin|cos|tan|sec|csc|cot|ln|log|abs)\b/g, ""));
const tableOfValuesRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scaleF = labelScaleOf(s.labelSize ?? "medium");
  const FS = 15 * scaleF;
  const source = oneOf(s.source, ["rule", "typed"] as const, "rule");
  const xFrom = oneOf(s.xFrom, ["range", "list"] as const, "range");
  const direction = oneOf(s.direction, ["across", "down"] as const, "across");
  const form = oneOf(s.form, ["exact", "decimal"] as const, "exact");
  const places = oneOfNum(Number(s.places), [0, 1, 2, 3, 4], 2);
  const showRule = oneOf(s.showRule, ["none", "text", "blank"] as const, "none");
  const headers = oneOf(s.headers, ["gray", "plain"] as const, "gray");
  const titleMode = oneOf(s.titleMode, TITLE_MODES, "none");
  const title = strField(s, "title", "");
  const xHeading = strField(s, "xHeading", "x", 400);
  const yHeading = strField(s, "yHeading", "y", 400);
  const blanksSet = new Set<string>();
  for (const b of list(s.blanks, 512)) {
    const kStr = String(b);
    if (/^[xy]\d{1,2}$/.test(kStr)) blanksSet.add(kStr);
  }
  type TCell = { written: string; blank: boolean; value: number | null };
  let xs: TCell[] = [], ys: TCell[] = [];
  let piFlag = false;
  const ruleTxtRaw = strField(s, "rule", "");
  if (source === "rule") {
    let values: (number | null)[] = [];
    let texts: string[] = [];
    let numbering: Numbering = "decimal";
    const fromTxt = strField(s, "from", "-2"), toTxt = strField(s, "to", "2"), stepTxt = strField(s, "step", "1");
    if (xFrom === "range") {
      const fV = parseTypedNumber(fromTxt), tV = parseTypedNumber(toTxt), sV = parseTypedNumber(stepTxt);
      numbering = numberingOf(fromTxt, toTxt, stepTxt);
      if (fV !== null && tV !== null && sV !== null && sV > 0 && tV >= fV) {
        const n = Math.floor((tV - fV) / sV + 1e-9) + 1;
        if (Number.isFinite(n) && n >= 1 && n <= 20) {
          values = Array.from({ length: n }, (_, k) => Number((fV + k * sV).toPrecision(12)));
          texts = values.map((v) => numberText(v as number, numbering).replace(/−/g, "-").replace(/π/g, "pi"));
        }
      }
    } else {
      const listTxt = strField(s, "list", "");
      texts = listTxt.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean).slice(0, 20);
      values = texts.map((t) => parseTypedNumber(t));
      numbering = numberingOf(...texts);
    }
    piFlag = numbering === "pi";
    const angle: AngleUnit = numbering === "degree" ? "degrees" : "radians";
    let fFn: ((x: number) => number | null) | null = null;
    let ruleBad = false;
    const ruleTrim = ruleTxtRaw.trim();
    if (ruleTrim) {
      const named = /^[A-Za-z]\s*\(\s*x\s*\)\s*=(.*)$/.exec(ruleTrim);
      const asY = named ? `y=${named[1]}` : /[=<>≤≥]/.test(ruleTrim) ? ruleTrim : `y=${ruleTrim}`;
      const parsed = parseCoordinateRow(asY, angle);
      if (parsed.kind === "graph") {
        if (parsed.graph.kind === "line") {
          const { a, b, c } = parsed.graph.line;
          if (Math.abs(b) >= 1e-12) fFn = (x) => Number((-(a * x + c) / b).toPrecision(12));
          else ruleBad = true;
        } else {
          const curve = parsed.graph.curve;
          fFn = (x) => { const y = curve.f(x); return y === null || !Number.isFinite(y) ? null : Number(y.toPrecision(12)); };
        }
      } else if (parsed.kind === "ineq" || parsed.kind === "points") ruleBad = true;
    }
    void ruleBad;
    xs = texts.map((t, k) => ({ written: t, value: values[k], blank: blanksSet.has(`x${k}`) }));
    ys = values.map((x, k) => {
      const y = fFn && x !== null ? fFn(x) : null;
      const wv = y === null || y === undefined ? null : tovWriteValue(y, form, places, piFlag);
      const written = wv ? wv.text : fFn && x !== null ? "undefined" : "";
      return { written, value: y ?? null, blank: blanksSet.has(`y${k}`) };
    });
  } else {
    const rowsRaw: unknown[] = list(s.rows, 512).slice(0, 30);
    const filled: { x: string; y: string }[] = [];
    for (const raw of rowsRaw) {
      const r = objOf(raw);
      const cells = Array.isArray(r.cells) ? r.cells : [];
      const c0 = objOf(cells[0]);
      const nm = strText(r.name, "", 400).replace(/\|/g, "");
      const val = strText(c0.value, "", 400).replace(/[|±]/g, "");
      if (nm.trim() || val.trim()) filled.push({ x: nm, y: val });
      if (filled.length >= 20) break;
    }
    xs = filled.map((r, k) => ({ written: r.x.trim(), value: r.x.trim() ? parseTypedNumber(r.x) : null, blank: !r.x.trim() || blanksSet.has(`x${k}`) }));
    ys = filled.map((r, k) => ({ written: r.y.trim(), value: r.y.trim() ? parseTypedNumber(r.y) : null, blank: !r.y.trim() || blanksSet.has(`y${k}`) }));
  }
  const n = xs.length;
  const displayN = n > 0 ? n : 5;
  const cellShown = (c: TCell | undefined): string => (!c || c.blank ? "" : tovPlain(c.written));
  const headTexts = [xHeading.trim() ? xHeading : "x", yHeading.trim() ? yHeading : "y"];
  const allTexts = [...headTexts, ...xs.map(cellShown), ...ys.map(cellShown)];
  const widest = Math.max(0, ...allTexts.map((t) => estTextW(t, FS)));
  const cellW = clamp(Math.max(FS * 2.8, widest + FS * 1.4), FS * 2.8, 160);
  const cellH = FS * 2.2;
  const hasTitle = titleMode === "blank" || (titleMode === "text" && title.trim());
  const ruleTextShown = (() => {
    if (source !== "rule" || !ruleTxtRaw.trim()) return "";
    const t = ruleTxtRaw.trim();
    const named = /^[A-Za-z]\s*\(\s*x\s*\)\s*=(.*)$/.exec(t);
    const asY = named ? `y=${named![1]}` : /[=<>≤≥]/.test(t) ? t : `y=${t}`;
    return asY;
  })();
  const ruleH = showRule === "text" && ruleTextShown ? FS * 1.9 : showRule === "blank" ? FS * 1.9 : 0;
  const PAD2 = 14;
  const tableW = direction === "across" ? cellW * (displayN + 1) : cellW * 2;
  const tableH = direction === "across" ? cellH * 2 : cellH * (displayN + 1);
  const iw = Math.max(tableW, title.trim() ? estTextW(title.trim(), FS * 1.15) : 0, showRule === "blank" ? FS * 9 : showRule === "text" && ruleTextShown ? estTextW(tovPlain(ruleTextShown), FS) : 0) + PAD2 * 2;
  const ih = PAD2 * 2 + (hasTitle ? FS * 2 : 0) + ruleH + tableH;
  const fit = new Fit(iw, ih, W, H);
  const tableX = (iw - tableW) / 2;
  let cursorY = PAD2;
  const out: string[] = [];
  if (hasTitle) {
    if (titleMode === "text" && title.trim()) out.push(fit.txt(title.trim(), iw / 2, cursorY + FS * 1.2, pal, FS * 1.15));
    else out.push(fit.blankLine(iw / 2 - FS * 7, cursorY + FS * 1.2, iw / 2 + FS * 7, pal.ink));
    cursorY += FS * 2;
  }
  if (ruleH) {
    const ry = cursorY + FS * 1.2;
    if (showRule === "blank") {
      const labelPart = `${(yHeading.trim() && !tovIsWords(yHeading) ? yHeading.trim() : "y")}=`;
      const lw = estTextW(labelPart, FS);
      out.push(fit.txt(tovPlain(labelPart), iw / 2 - lw / 2 - FS * 4, ry, pal, FS, "middle"));
      out.push(fit.blankLine(iw / 2 - FS * 4 + lw / 2, ry, iw / 2 + FS * 4, pal.ink));
    } else if (showRule === "text") out.push(fit.txt(tovPlain(ruleTextShown), iw / 2, ry, pal, FS));
    cursorY += ruleH;
  }
  const topY = cursorY;
  const shadeHead = headers === "gray";
  const drawCell = (cx: number, cyy: number, text: string, isHead: boolean): void => {
    if (isHead && shadeHead) out.push(fit.rect(tableX + cx, topY + cyy, cellW, cellH, pal.muted, { fill: true, opacity: 0.18 }));
    out.push(fit.rect(tableX + cx, topY + cyy, cellW, cellH, pal.ink, { fill: false, sw: 1.6 }));
    if (text) out.push(fit.txt(text, tableX + cx + cellW / 2, topY + cyy + cellH / 2 + FS * 0.36, pal, FS));
  };
  if (direction === "across") {
    for (let side = 0; side < 2; side++) {
      drawCell(0, side * cellH, headTexts[side], true);
      for (let k = 0; k < displayN; k++) {
        const cell = side === 0 ? xs[k] : ys[k];
        drawCell(cellW * (k + 1), side * cellH, cell ? cellShown(cell) : "", false);
      }
    }
  } else {
    drawCell(0, 0, headTexts[0], true);
    drawCell(cellW, 0, headTexts[1], true);
    for (let k = 0; k < displayN; k++) {
      drawCell(0, cellH * (k + 1), xs[k] ? cellShown(xs[k]) : "", false);
      drawCell(cellW, cellH * (k + 1), ys[k] ? cellShown(ys[k]) : "", false);
    }
  }
  return out.join("");
};

// ================= mapping-diagram =================
const mappingDefaults: S = {
  inputs: "", outputs: "", arrows: [] as unknown[],
  inputTitle: "Input", inputTitleMode: "text", outputTitle: "Output", outputTitleMode: "text",
  title: "", titleMode: "none", shape: "oval", labelSize: "medium",
};
const parseMappingList = (typed: string): string[] => {
  const items = typed.split(/[,;\t\r\n]+/).map((t) => t.trim()).filter(Boolean);
  if (items.length === 1) {
    const words = items[0].split(/\s+/);
    if (words.length > 1 && words.every((w) => parseTypedNumber(w) !== null)) return words;
  }
  return items;
};
const uniqueItems = (items: string[]): string[] => {
  const out: string[] = [];
  for (const it of items) if (!out.includes(it)) out.push(it);
  return out;
};
const mappingDiagramRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scaleF = labelScaleOf(s.labelSize ?? "medium");
  const FS = 20 * scaleF;
  const shape = oneOf(s.shape, ["oval", "box", "none"] as const, "oval");
  const inputsRaw = uniqueItems(parseMappingList(strField(s, "inputs", "", 400))).slice(0, 64);
  const outputsRaw = uniqueItems(parseMappingList(strField(s, "outputs", "", 400))).slice(0, 64);
  const arrowsClean: { from: string; to: string }[] = [];
  for (const raw of list(s.arrows, 512)) {
    const a = objOf(raw);
    const fromS = strText(a.from, "", 400).trim();
    const toS = strText(a.to, "", 400).trim();
    if (fromS && toS && !arrowsClean.some((o) => o.from === fromS && o.to === toS)) arrowsClean.push({ from: fromS, to: toS });
    if (arrowsClean.length >= 512) break;
  }
  const arrowsIdx = arrowsClean
    .map((a) => ({ from: inputsRaw.indexOf(a.from), to: outputsRaw.indexOf(a.to) }))
    .filter((a) => a.from >= 0 && a.to >= 0)
    .sort((a, b) => a.from - b.from || a.to - b.to);
  const ROW = FS * 1.9;
  const rowsN = inputsRaw.length || outputsRaw.length ? Math.max(inputsRaw.length, outputsRaw.length, 2) : 3;
  const offsetsFor = (len: number): number[] => {
    if (!len) return [];
    const step = Math.min((rowsN * ROW) / len, ROW * 1.6);
    return Array.from({ length: len }, (_, i) => (i - (len - 1) / 2) * step);
  };
  const inOff = offsetsFor(inputsRaw.length), outOff = offsetsFor(outputsRaw.length);
  const widestItem = Math.max(0, ...[...inputsRaw, ...outputsRaw].map((t) => estTextW(t, FS)));
  let halfW: number, halfH: number;
  if (shape === "oval") {
    halfH = (rowsN * ROW) / 2 + ROW * 0.7;
    let fitW = ROW * 1.3;
    const consider = (itemsList: string[], offs: number[]): void => {
      itemsList.forEach((t, i) => {
        const denom = Math.sqrt(Math.max(0.05, 1 - (offs[i] / halfH) ** 2));
        fitW = Math.max(fitW, (estTextW(t, FS) / 2 + FS * 0.7) / denom);
      });
    };
    consider(inputsRaw, inOff); consider(outputsRaw, outOff);
    halfW = fitW;
  } else if (shape === "box") { halfW = Math.max(ROW * 1.1, widestItem / 2 + FS); halfH = (rowsN * ROW) / 2 + ROW * 0.4; }
  else { halfW = Math.max(ROW * 0.5, widestItem / 2); halfH = (rowsN * ROW) / 2; }
  const titleMode = oneOf(s.titleMode, TITLE_MODES, "none");
  const inputTitleMode = oneOf(s.inputTitleMode, TITLE_MODES, "text");
  const outputTitleMode = oneOf(s.outputTitleMode, TITLE_MODES, "text");
  const sideTitleFs = 18 * scaleF, titleFs = 22 * scaleF;
  const sideTitleW = [inputTitleMode === "text" ? estTextW(strField(s, "inputTitle", "Input").trim(), sideTitleFs) : inputTitleMode === "blank" ? 90 : 0,
    outputTitleMode === "text" ? estTextW(strField(s, "outputTitle", "Output").trim(), sideTitleFs) : outputTitleMode === "blank" ? 90 : 0];
  const reach = sideTitleW.map((w) => Math.max(halfW, w / 2));
  const between = Math.max(2 * halfW + 150, (sideTitleW[0] + sideTitleW[1]) / 2 + 24);
  const diagramW = reach[0] + between + reach[1];
  const titleTxt = titleMode === "text" ? strField(s, "title", "").trim() : "";
  const titleWanted = titleTxt ? estTextW(titleTxt, titleFs) : titleMode === "blank" ? 260 : 0;
  const iw = Math.max(diagramW, titleWanted) + 32;
  const leftCx = 16 + (iw - 32 - diagramW) / 2 + reach[0];
  const cxs = [leftCx, leftCx + between];
  let topCursor = 16;
  const hasTitle = titleMode !== "none";
  const titleY = topCursor + titleFs;
  if (hasTitle) topCursor += titleFs * 1.3 + 12;
  const hasSideTitles = inputTitleMode !== "none" || outputTitleMode !== "none";
  const sideTitleY = topCursor + sideTitleFs;
  if (hasSideTitles) topCursor += sideTitleFs * 1.3 + 10;
  const cy = topCursor + halfH;
  const ih = cy + halfH + 16;
  const fit = new Fit(iw, ih, W, H);
  const out: string[] = [];
  if (hasTitle) {
    if (titleTxt) out.push(fit.txt(titleTxt, iw / 2, titleY, pal, titleFs));
    else out.push(fit.blankLine(iw / 2 - 130, titleY, iw / 2 + 130, pal.ink));
  }
  const sideTitles: { mode: string; text: string }[] = [
    { mode: inputTitleMode, text: strField(s, "inputTitle", "Input") },
    { mode: outputTitleMode, text: strField(s, "outputTitle", "Output") },
  ];
  sideTitles.forEach((t, k) => {
    if (t.mode === "text" && t.text.trim()) out.push(fit.txt(t.text.trim(), cxs[k], sideTitleY, pal, sideTitleFs));
    else if (t.mode === "blank") out.push(fit.blankLine(cxs[k] - 45, sideTitleY, cxs[k] + 45, pal.ink));
  });
  for (const cx of cxs) {
    if (shape === "oval") out.push(`<ellipse cx="${px(fit.X(cx))}" cy="${px(fit.Y(cy))}" rx="${px(halfW * fit.s)}" ry="${px(halfH * fit.s)}" fill="none" ${paintChunk("stroke", pal.ink)} stroke-width="2" />`);
    else if (shape === "box") out.push(fit.rect(cx - halfW, cy - halfH, halfW * 2, halfH * 2, pal.ink, { fill: false, sw: 2, rx: 12 }));
  }
  const boundaryX = (side: number, off: number, itemText: string): number => {
    const cx = cxs[side];
    if (shape === "box") return cx + (side === 0 ? halfW : -halfW);
    if (shape === "oval") {
      const frac = clamp(off / (halfH || 1), -0.99, 0.99);
      const bx = halfW * Math.sqrt(Math.max(0, 1 - frac * frac));
      return cx + (side === 0 ? bx : -bx);
    }
    const hw = estTextW(itemText, FS) / 2;
    return cx + (side === 0 ? hw : -hw);
  };
  for (const a of arrowsIdx) {
    const x1 = boundaryX(0, inOff[a.from], inputsRaw[a.from]) + 7;
    const x2 = boundaryX(1, outOff[a.to], outputsRaw[a.to]) - 7;
    const y1 = cy + inOff[a.from], y2 = cy + outOff[a.to];
    if (x2 - x1 < 6) continue;
    const mx1 = fit.X(x1), my1 = fit.Y(y1), mx2 = fit.X(x2), my2 = fit.Y(y2);
    const ang = Math.atan2(my2 - my1, mx2 - mx1);
    out.push(segP(mx1, my1, mx2, my2, pal.ink, 2) + arrowHeadP(mx2, my2, ang, pal.ink, 12));
  }
  inputsRaw.forEach((t, i) => out.push(fit.txt(t, cxs[0], cy + inOff[i] + FS * 0.36, pal, FS)));
  outputsRaw.forEach((t, i) => out.push(fit.txt(t, cxs[1], cy + outOff[i] + FS * 0.36, pal, FS)));
  return out.join("");
};

// ================= length-reading =================
const LENGTH_SYSTEMS = ["metric", "imperial"] as const;
const LENGTH_CM_SIZES = ["15", "20", "30", "50", "100"] as const;
const LENGTH_INCH_SIZES = ["6", "8", "12", "20"] as const;
const LENGTH_METRIC_MARKS = ["ten", "five", "cm", "half", "mm"] as const;
const LENGTH_IMPERIAL_MARKS = ["1", "2", "4", "8", "16"] as const;
const LENGTH_READS = ["estimate", "mark"] as const;
const LENGTH_OBJECTS = ["marbles", "rock", "cube", "cylinder"] as const;
const lengthDefaults: S = {
  system: "metric", cm: "15", inches: "6", metricMarks: "mm", imperialMarks: "8", read: "estimate",
  object: "cylinder", marbles: 3, guides: false, length: 4.37, start: 0, view: "both", span: 3,
  titleMode: "none", title: "", answerKey: false,
};
type RulerScale = { system: string; size: number; minor: number; numbered: number; step: number; decimals: number };
const metricMinorOf = (m: string): number => (m === "ten" ? 10 : m === "five" ? 5 : m === "cm" ? 1 : m === "half" ? 0.5 : 0.1);
function rulerScaleOf(c: { system: string; cm: string; inches: string; metricMarks: string; imperialMarks: string; read: string }): RulerScale {
  if (c.system === "imperial") {
    const minor = 1 / Number(c.imperialMarks);
    return { system: c.system, size: Number(c.inches), minor, numbered: 1, step: minor, decimals: 0 };
  }
  const minor = metricMinorOf(c.metricMarks);
  const estimate = c.read === "estimate";
  const step = estimate ? 10 ** (Math.ceil(Math.log10(minor) - 1e-9) - 1) : minor;
  const decimals = Math.max(0, Math.round(-Math.log10(step) + 0.3));
  return { system: c.system, size: Number(c.cm), minor, numbered: minor < 5 ? 1 : 10, step, decimals };
}
const snapVal = (scale: RulerScale, value: number, min = 0, max = scale.size): number => {
  const clamped = clamp(finite(value, min), min, max);
  const steps = Math.round(clamped / scale.step + 1e-9);
  const n = steps * scale.step > max + 1e-9 ? steps - 1 : steps * scale.step < min - 1e-9 ? steps + 1 : steps;
  return Number((n * scale.step).toFixed(6));
};
const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : a);
function formatLengthVal(scale: RulerScale, value: number): string {
  if (scale.system === "metric") return fmtVal(Number(value.toFixed(scale.decimals)));
  const nden = Math.max(1, Math.round(1 / scale.step));
  const parts = Math.round(value * nden);
  const whole = Math.floor(parts / nden);
  const rest = parts - whole * nden;
  if (!rest) return String(whole);
  const d = gcd2(Math.abs(rest), nden);
  const fraction = `${rest / d}/${nden / d}`;
  return whole ? `${whole} ${fraction}` : fraction;
}
const ROCK_OUTLINE: [number, number][] = [[0.3, 0.06], [0.55, 0], [0.8, 0.12], [0.97, 0.38], [1, 0.66], [0.9, 0.93], [0.62, 1], [0.3, 0.99], [0.07, 0.88], [0, 0.6], [0.1, 0.3]];
const lengthReadingRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const system = oneOf(s.system, LENGTH_SYSTEMS, "metric");
  const cm = oneOf(String(s.cm ?? "15"), LENGTH_CM_SIZES, "15");
  const inches = oneOf(String(s.inches ?? "6"), LENGTH_INCH_SIZES, "6");
  let metricMarks = oneOf(s.metricMarks, LENGTH_METRIC_MARKS, "mm");
  const imperialMarks = oneOf(String(s.imperialMarks ?? "8"), LENGTH_IMPERIAL_MARKS, "8");
  const read = oneOf(s.read, LENGTH_READS, "estimate");
  const objectKind = oneOf(s.object, LENGTH_OBJECTS, "cylinder");
  const marbles = clamp(Math.round(num(s.marbles, 3, 1, 5)), 1, 5);
  const guides = boolField(s.guides, false);
  const view = oneOf(s.view, ["both", "whole"] as const, "both");
  const span = clamp(Math.round(num(s.span, 3, 1, 6)), 1, 6);
  const titleMode = oneOf(s.titleMode, ["none", "text"] as const, "none");
  const title = strField(s, "title", "");
  const answerKey = boolField(s.answerKey, false);
  const marksFit = metricMinorOf(metricMarks) < 5 || Number(cm) >= 50;
  if (!marksFit) metricMarks = "cm";
  const scale = rulerScaleOf({ system, cm, inches, metricMarks, imperialMarks, read });
  const shortestLen = Math.max(scale.step, scale.system === "metric" ? 0.5 : 0.25);
  let lengthVal = num(s.length, 4.37, 0, 100);
  lengthVal = snapVal(scale, lengthVal, shortestLen);
  let startVal = num(s.start, 0, 0, 100);
  startVal = snapVal(scale, startVal, 0, Math.max(0, scale.size - lengthVal));
  const endVal = snapVal(scale, startVal + lengthVal);
  const unitName = scale.system === "metric" ? "cm" : "in";
  // geometry (upstream rulerGeometry constants)
  const cmTotal = scale.size * (scale.system === "imperial" ? 2.54 : 1);
  const perUnit = (Math.min(32, 1000 / Math.max(cmTotal, 1e-9)) * cmTotal) / scale.size;
  const tight = Math.min(1, (scale.numbered * perUnit) / 32);
  const rulerH = 84 * Math.max(0.6, tight);
  const endPad = 22;
  const rulerW = 2 * endPad + scale.size * perUnit;
  const xOf = (v: number): number => endPad + v * perUnit;
  // object placement in ruler coords (y=0 at ruler top edge, up negative)
  const oLeft = xOf(startVal), oRight = xOf(endVal);
  const oLen = Math.max(oRight - oLeft, 1);
  let objH = 30;
  let objKindLocal = objectKind;
  if (objKindLocal === "marbles") objH = oLen / marbles;
  else if (objKindLocal === "rock") objH = Math.max(Math.min(84, oLen / 1.5), oLen / 2.2);
  else if (objKindLocal === "cylinder") objH = Math.min(60, oLen / 2);
  else objH = oLen;
  objH = clamp(num(objH, 30, 2, 400), 2, 400);
  const showMags = view === "both";
  const magVals = showMags ? (startVal ? [startVal, endVal] : [endVal]) : [];
  const Rm = 56;
  const magAreaH = showMags ? Rm * 2 + 18 : 0;
  const titleH = titleMode === "text" && title.trim() ? 26 : 0;
  const answerH = answerKey ? 26 : 0;
  const objRoom = objH + 8;
  const iw = Math.max(rulerW, showMags ? magVals.length * 2 * Rm + (magVals.length > 1 ? 36 : 0) : 0) + 28;
  const ih = titleH + magAreaH + objRoom + rulerH + answerH + 24;
  const fit = new Fit(iw, ih, W, H);
  const originX = (iw - rulerW) / 2;
  let cursorY = 12;
  const out: string[] = [];
  if (titleH) out.push(fit.txt(title, iw / 2, cursorY + 18, pal, 16));
  cursorY += titleH;
  const magCy = cursorY + Rm + 6;
  cursorY += magAreaH;
  const rulerTopY = cursorY + objRoom;
  const rulerX0 = originX;
  // magnifiers (schematic zoom circles, ticks clipped to chord by construction)
  if (showMags) {
    const centres = magVals.map((v) => originX + xOf(v));
    if (centres.length === 2 && centres[1] - centres[0] < 2 * Rm + 36) {
      const mid = (centres[0] + centres[1]) / 2;
      centres[0] = mid - Rm - 18; centres[1] = mid + Rm + 18;
    }
    const shift = Math.max(0, Rm + 2 - centres[0]) - Math.max(0, centres[centres.length - 1] - (iw - Rm - 2));
    magVals.forEach((v, idx) => {
      const mcx = centres[idx] + shift;
      const spanUnits = span * scale.numbered;
      const ppm = (2 * Rm) / Math.max(spanUnits, 1e-9);
      out.push(`<circle cx="${px(fit.X(mcx))}" cy="${px(fit.Y(magCy))}" r="${px(Rm * fit.s)}" fill="none" ${paintChunk("stroke", pal.ink)} stroke-width="${px(Math.max(2 * fit.s, 0.6))}" />`);
      const lo = v - spanUnits / 2, hi = v + spanUnits / 2;
      const tickCount = clamp(Math.round(spanUnits / scale.minor), 1, 96);
      for (let ti = 0; ti <= tickCount; ti++) {
        const tv = lo + (spanUnits * ti) / tickCount;
        const mx = mcx + (tv - v) * ppm;
        const dxn = clamp((mx - mcx) / Rm, -0.98, 0.98);
        const chord = Rm * Math.sqrt(Math.max(0, 1 - dxn * dxn)) * 0.94;
        const isNumbered = scale.numbered > 0 && Math.abs(tv / scale.numbered - Math.round(tv / scale.numbered)) < 1e-6 && tv >= -1e-9;
        const tLen = isNumbered ? Rm * 0.42 : Rm * 0.24;
        out.push(fit.seg(mx, magCy - chord, mx, magCy - chord + Math.min(tLen, chord * 1.6), pal.ink, 1.4));
        if (isNumbered && tv >= 0 && tv <= scale.size) {
          const ly = magCy + Math.min(chord - 4, Rm * 0.62);
          out.push(fit.txt(fmtVal(Math.round(tv * 100) / 100), mx, ly, pal, 13));
        }
      }
      void hi;
      // dashed source circle on ruler + connector
      const srcX = originX + xOf(v);
      const srcR = Math.min((spanUnits * perUnit) / 2, Rm) || 8;
      out.push(fit.circ(srcX, rulerTopY + 2, srcR, pal.muted, { fill: false, w: 1.4, dash: "5 4", opacity: 0.8 }));
      out.push(fit.seg(srcX, rulerTopY + 2 - srcR, mcx, magCy + Rm, pal.muted, 1.2, "5 4", 0.7));
    });
  }
  // ruler body
  out.push(fit.rect(rulerX0, rulerTopY, rulerW, rulerH, pal.ink, { fill: false, sw: 2 }));
  const tickHeightsFrac = scale.system === "imperial" ? [0.36, 0.28, 0.22, 0.16, 0.11] : [0.36, 0.26, 0.17];
  const tightF = Math.max(0.6, tight);
  const perNumber = Math.max(1, Math.round(scale.numbered / scale.minor));
  const tickTotal = clamp(Math.round(scale.size / scale.minor), 1, 1200);
  for (let i = 0; i <= tickTotal; i++) {
    const tv = (i * scale.size) / tickTotal;
    const j = i % perNumber;
    let level: number;
    if (j === 0) level = 0;
    else level = scale.system === "imperial" ? Math.round(Math.log2(perNumber / Math.max(1, gcd2(j, perNumber)))) : perNumber === 10 && j !== 5 ? 2 : 1;
    const th = 84 * tightF * (tickHeightsFrac[Math.min(level, tickHeightsFrac.length - 1)] ?? 0.17);
    const tx = rulerX0 + xOf(tv);
    out.push(fit.seg(tx, rulerTopY, tx, rulerTopY + th, pal.ink, level === 0 ? 1.6 : 1.1));
    if (j === 0) out.push(fit.txt(fmtVal(Math.round(tv * 100) / 100), tx, rulerTopY + 84 * tightF * 0.36 + 16, pal, 13));
  }
  if (guides) {
    for (const v of [startVal, endVal]) {
      const gx = rulerX0 + xOf(v);
      out.push(fit.seg(gx, rulerTopY - objH - 6, gx, rulerTopY, pal.muted, 1.3, "5 4"));
    }
  }
  // object
  if (objKindLocal === "marbles") {
    const r = oLen / marbles / 2;
    for (let i = 0; i < marbles; i++) {
      const cx = rulerX0 + oLeft + (2 * i + 1) * r;
      out.push(fit.circ(cx, rulerTopY - r, Math.max(r, 1), pal.muted, { fill: true, opacity: 0.45 }));
      out.push(fit.circ(cx, rulerTopY - r, Math.max(r, 1), pal.ink, { fill: false, w: 1.6 }));
    }
  } else if (objKindLocal === "rock") {
    const bx = rulerX0 + oLeft, bw = oLen, bh = objH, by = rulerTopY - bh;
    const pts = ROCK_OUTLINE.map(([u, v2]) => ({ x: bx + u * bw, y: by + v2 * bh }));
    out.push(fit.poly(pts, pal.muted, { fill: true, opacity: 0.35, close: true }));
    out.push(fit.poly(pts, pal.ink, { w: 1.6, close: true }));
    out.push(fit.seg(bx + 0.18 * bw, by + 0.36 * bh, bx + 0.62 * bw, by + 0.34 * bh, pal.ink, 1.1));
  } else if (objKindLocal === "cylinder") {
    const bx = rulerX0 + oLeft, by = rulerTopY - objH;
    out.push(fit.rect(bx, by, oLen, objH, pal.muted, { fill: true, opacity: 0.35, rx: Math.max(1, objH * 0.1) }));
    out.push(fit.seg(bx + 4, by + objH * 0.32, bx + oLen - 4, by + objH * 0.32, pal.ink, 1));
    out.push(fit.seg(bx + 4, by + objH * 0.78, bx + oLen - 4, by + objH * 0.78, pal.ink, 1));
    out.push(fit.rect(bx, by, oLen, objH, pal.ink, { fill: false, sw: 1.6, rx: Math.max(1, objH * 0.1) }));
  } else {
    const bx = rulerX0 + oLeft, by = rulerTopY - objH;
    out.push(fit.rect(bx, by, oLen, objH, pal.muted, { fill: true, opacity: 0.3 }));
    out.push(fit.rect(bx, by, oLen, objH, pal.ink, { fill: false, sw: 1.6 }));
  }
  if (answerKey) {
    const lenTxt = `Length: ${formatLengthVal(scale, lengthVal)} ${unitName}`;
    const ansTxt = startVal ? `Left end: ${formatLengthVal(scale, startVal)} ${unitName} · Right end: ${formatLengthVal(scale, endVal)} ${unitName} · ${lenTxt}` : lenTxt;
    out.push(fit.txt(ansTxt, iw / 2, rulerTopY + rulerH + 20, pal, 14));
  }
  return out.join("");
};

// ================= protractor =================
const protractorDefaults: S = {
  mode: "measure", angle: 65, start: "right", from: 30, next: 0, turn: 0,
  scales: "two", marks: "1", numbers: "10", past: true, cap: "triangle", points: false,
  p1: "A", vertex: "B", p2: "C", p3: "D",
  arc: true, label: "none", text1: "x", arc2: "same", label2: "same", text2: "y",
  labelSize: "medium", titleMode: "none", title: "", answerKey: false,
};
const protractorRender: Render = (settings, W, H, pal) => {
  const s: S = settings && typeof settings === "object" ? settings : {};
  const scaleF = labelScaleOf(s.labelSize ?? "medium");
  const mode = oneOf(s.mode, ["measure", "draw"] as const, "measure");
  const startKind = oneOf(s.start, ["right", "left", "any"] as const, "right");
  const scalesKind = oneOf(s.scales, ["two", "one"] as const, "two");
  const marksKind = oneOf(String(s.marks ?? "1"), ["1", "5", "10"] as const, "1");
  const numbersKind = oneOf(String(s.numbers ?? "10"), ["10", "30", "90"] as const, "10");
  const capKind = oneOf(s.cap, CAP_KEYS, "triangle");
  const past = boolField(s.past, true);
  const pointsOn = boolField(s.points, false);
  const angleDeg = clamp(Math.round(num(s.angle, 65, 1, 179)), 1, 179);
  let nextDeg = clamp(Math.round(num(s.next, 0, 0, 178)), 0, 178);
  nextDeg = Math.min(nextDeg, 180 - angleDeg);
  let fromDeg = clamp(Math.round(num(s.from, 30, 0, 178)), 0, 178);
  if (startKind === "any") fromDeg = Math.min(fromDeg, Math.max(0, 180 - angleDeg - nextDeg));
  const turnDeg = clamp(Math.round(num(s.turn, 0, -180, 180)), -180, 180);
  const hasNext = mode === "measure" && nextDeg > 0;
  const arcOn = boolField(s.arc, true);
  const labelKind = oneOf(s.label, ["none", "measure", "text"] as const, "none");
  const arc2Kind = oneOf(s.arc2, ["same", "on", "off"] as const, "same");
  const label2Kind = oneOf(s.label2, ["same", "none", "measure", "text"] as const, "same");
  const text1 = strText(s.text1, "x", 12);
  const text2 = strText(s.text2, "y", 12);
  const p1 = strText(s.p1, "A", 3);
  const vertexTxt = strText(s.vertex, "B", 3);
  const p2 = strText(s.p2, "C", 3);
  const p3 = strText(s.p3, "D", 3);
  const titleMode = oneOf(s.titleMode, ["none", "text"] as const, "none");
  const title = strField(s, "title", "");
  const answerKey = boolField(s.answerKey, false);
  const angleStyleOf = (i: number): { arc: boolean; label: string; text: string } => {
    if (i === 0) return { arc: arcOn, label: labelKind, text: text1 };
    return { arc: arc2Kind === "same" ? arcOn : arc2Kind === "on", label: label2Kind === "same" ? labelKind : label2Kind, text: text2 };
  };
  const [firstDir, way] = startKind === "left" ? [180, -1] : [startKind === "any" ? fromDeg : 0, 1];
  const directions: number[] = [firstDir];
  if (mode === "measure") directions.push(firstDir + way * angleDeg);
  if (hasNext) directions.push(firstDir + way * (angleDeg + nextDeg));
  const R = 300, STRIP = 18, RAD = Math.PI / 180;
  const turn = turnDeg * RAD;
  const loc = (x: number, y: number): Pt => ({ x: x * Math.cos(turn) - y * Math.sin(turn), y: -(x * Math.sin(turn) + y * Math.cos(turn)) });
  const toward = (deg: number): Pt => ({ x: Math.cos(deg * RAD + turn), y: -Math.sin(deg * RAD + turn) });
  const atP = (deg: number, r: number): Pt => { const t = toward(deg); return { x: t.x * r, y: t.y * r }; };
  // bounds
  const boundPts: Pt[] = [loc(-R, -STRIP), loc(R, -STRIP)];
  for (let dgm = 0; dgm <= 180; dgm += 5) boundPts.push(atP(dgm, R));
  const rayLen = past ? R * 1.24 : R;
  const pointR = past ? R * 1.1 : R;
  for (const dlt of directions) boundPts.push(atP(dlt, rayLen + 14));
  if (pointsOn) for (const dlt of directions) boundPts.push(atP(dlt, pointR + 34));
  const titleH2 = titleMode === "text" && title.trim() ? 28 : 0;
  const answerH2 = answerKey ? 26 : 0;
  const minX = Math.min(...boundPts.map((p) => p.x)), maxX = Math.max(...boundPts.map((p) => p.x));
  const minY = Math.min(...boundPts.map((p) => p.y)), maxY = Math.max(...boundPts.map((p) => p.y));
  const PADP = 14;
  const iw = maxX - minX + PADP * 2;
  const ih = maxY - minY + PADP * 2 + titleH2 + answerH2;
  const fit = new Fit(iw, ih, W, H);
  const ox2 = PADP - minX, oy2 = PADP - minY + titleH2;
  const P = (p: Pt): Pt => ({ x: p.x + ox2, y: p.y + oy2 });
  const out: string[] = [];
  if (titleH2) out.push(fit.txt(title, iw / 2, 20, pal, 16));
  // body: half disc + strip, two quarter arcs
  const stripR = loc(R, -STRIP), rightP = loc(R, 0), topP = loc(0, R), leftP = loc(-R, 0), stripL = loc(-R, -STRIP);
  const arcPath = (r: number, a: Pt, b: Pt, c2: Pt): string => {
    const pa = P(a), pb = P(b), pc = P(c2);
    const rr = r * fit.s;
    return `<path d="M${px(fit.X(pa.x))},${px(fit.Y(pa.y))} A${px(rr)},${px(rr)} 0 0 0 ${px(fit.X(pb.x))},${px(fit.Y(pb.y))} A${px(rr)},${px(rr)} 0 0 0 ${px(fit.X(pc.x))},${px(fit.Y(pc.y))}" fill="none" ${paintChunk("stroke", pal.ink)} stroke-width="${px(Math.max(2 * fit.s, 0.5))}" />`;
  };
  const bodyPts = [P(stripR), P(rightP), P(topP), P(leftP), P(stripL)];
  out.push(fit.poly(bodyPts, pal.ink, { w: 2, close: true }));
  out.push(arcPath(R, rightP, topP, leftP));
  out.push(fit.seg(P(leftP).x, P(leftP).y, P(rightP).x, P(rightP).y, pal.ink, 2));
  const cm1 = P(loc(0, -STRIP)), cm2 = P(loc(0, 14));
  out.push(fit.seg(cm1.x, cm1.y, cm2.x, cm2.y, pal.ink, 1.8));
  // inner arc
  const NUMBER_FS = 14;
  const outerR = R - 18 - 4 - NUMBER_FS * 0.6;
  const innerR = outerR - NUMBER_FS * 1.4;
  const innerEdge = (scalesKind === "two" ? innerR : outerR) - NUMBER_FS * 0.75 - 4;
  out.push(arcPath(innerEdge, loc(innerEdge, 0), loc(0, innerEdge), loc(-innerEdge, 0)));
  // ticks
  const marksStep = Number(marksKind);
  const tickLen = (dgm: number): number => (dgm % 10 === 0 ? 18 : dgm % 5 === 0 ? 12 : 7);
  for (let dgm = 0; dgm <= 180; dgm += marksStep) {
    const a = P(atP(dgm, R)), b = P(atP(dgm, R - tickLen(dgm)));
    out.push(fit.seg(a.x, a.y, b.x, b.y, pal.ink, dgm % 10 === 0 ? 1.8 : 1.2));
  }
  // numbers (horizontal text: schematic simplification of upstream rotated numbers)
  const everyN = Number(numbersKind);
  const numDirs: number[] = [];
  for (let dgm = 0; dgm <= 180; dgm += everyN) numDirs.push(dgm);
  const singleLeft = startKind === "left";
  for (const dgm of numDirs) {
    if (scalesKind === "two") {
      const oTxt = String(180 - dgm), iTxt = String(dgm);
      const po = P(atP(dgm, outerR)), pi2 = P(atP(dgm, innerR));
      out.push(fit.txt(oTxt, po.x, po.y + 5, pal, NUMBER_FS * 0.9));
      out.push(fit.txt(iTxt, pi2.x, pi2.y + 5, pal, NUMBER_FS * 0.9));
    } else {
      const t = String(singleLeft ? 180 - dgm : dgm);
      const po = P(atP(dgm, outerR));
      out.push(fit.txt(t, po.x, po.y + 5, pal, NUMBER_FS * 0.9));
    }
  }
  // rays
  const capEff = pointsOn && !past ? "none" : capKind;
  const FS_L = 20 * scaleF;
  directions.forEach((dlt, idx) => {
    const tip = P(atP(dlt, rayLen));
    const vx = P({ x: 0, y: 0 });
    let endPt = tip;
    const dirv = toward(dlt);
    if (capEff === "triangle") endPt = { x: tip.x - dirv.x * 12 * 0.6, y: tip.y - dirv.y * 12 * 0.6 };
    else if (capEff === "line") endPt = { x: tip.x - dirv.x * 1.1, y: tip.y - dirv.y * 1.1 };
    out.push(fit.seg(vx.x, vx.y, endPt.x, endPt.y, pal.ink, 2.2));
    if (capEff === "triangle") {
      const base = { x: tip.x - dirv.x * 12, y: tip.y - dirv.y * 12 };
      const perp = { x: -dirv.y, y: dirv.x };
      out.push(fit.poly([tip, { x: base.x + perp.x * 5.5, y: base.y + perp.y * 5.5 }, { x: base.x - perp.x * 5.5, y: base.y - perp.y * 5.5 }], pal.ink, { fill: true }));
    } else if (capEff === "line") {
      const base = { x: tip.x - dirv.x * 12, y: tip.y - dirv.y * 12 };
      const perp = { x: -dirv.y, y: dirv.x };
      out.push(fit.seg(base.x + perp.x * 5.5, base.y + perp.y * 5.5, tip.x, tip.y, pal.ink, 2.2) + fit.seg(base.x - perp.x * 5.5, base.y - perp.y * 5.5, tip.x, tip.y, pal.ink, 2.2));
    } else if (capEff === "circle") out.push(fit.circ(tip.x, tip.y, 5, pal.ink, { fill: true }));
    void idx;
  });
  // angle arcs + labels
  const vertexP = P({ x: 0, y: 0 });
  for (let i = 0; i + 1 < directions.length; i++) {
    const style = angleStyleOf(i);
    if (!style.arc) continue;
    const a = directions[i], b = directions[i + 1];
    const arcR = 34 + i * 12;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const pts: Pt[] = [];
    const stepsArc = Math.max(4, Math.ceil(Math.abs(hi - lo) / 3));
    for (let k2 = 0; k2 <= stepsArc; k2++) pts.push(P(atP(lo + ((hi - lo) * k2) / stepsArc, arcR)));
    out.push(fit.poly(pts, pal.ink, { w: 1.8 }));
    const measure = Math.abs(b - a);
    const labelTxt = style.label === "text" ? style.text.trim() : style.label === "measure" ? `${measure}` : "";
    if (labelTxt) {
      const midDir = (a + b) / 2;
      const halfSin = Math.sin((measure * RAD) / 2);
      const estHalf = estTextW(labelTxt, FS_L) / 2;
      let rad = arcR + 14 + estHalf;
      if (halfSin > 0.02) rad = Math.max(rad, arcR + 6 + estHalf / halfSin);
      rad = Math.min(rad, Math.max(arcR + 10, innerEdge - 12));
      const lp = P(atP(midDir, rad));
      out.push(fit.txt(labelTxt + (style.label === "measure" ? "°" : ""), lp.x, lp.y + FS_L * 0.36, pal, FS_L));
    }
  }
  // points
  if (pointsOn) {
    const names = [p1, p2, p3];
    const waySign = directions.length > 1 ? Math.sign(directions[directions.length - 1] - directions[0]) || 1 : firstDir === 180 ? -1 : 1;
    directions.forEach((dlt, i) => {
      const spot = P(atP(dlt, pointR));
      out.push(fit.circ(spot.x, spot.y, 3.5, pal.ink, { fill: true }));
      const nm = (names[i] ?? "").trim();
      if (!nm) return;
      const sideDir = past ? (() => { const t = toward(dlt + 90); return { x: t.x * (i === 0 ? -waySign : waySign), y: t.y * (i === 0 ? -waySign : waySign) }; })() : toward(dlt);
      const lp = { x: spot.x + sideDir.x * 20, y: spot.y + sideDir.y * 20 };
      out.push(fit.txt(nm, lp.x, lp.y + 7, pal, 21 * scaleF));
    });
    out.push(fit.circ(vertexP.x, vertexP.y, 3.5, pal.ink, { fill: true }));
    if (vertexTxt.trim()) {
      const downDir = loc(0, -1);
      const lp = P({ x: downDir.x * (STRIP + 14), y: downDir.y * (STRIP + 14) });
      out.push(fit.txt(vertexTxt.trim(), lp.x, lp.y + 7, pal, 21 * scaleF));
    }
  }
  if (answerKey) {
    const scaleNameTxt = scalesKind === "one" ? "scale" : startKind === "left" ? "outer scale" : "inner scale";
    let ans: string;
    if (mode === "draw") ans = `Angle: ${angleDeg}°`;
    else {
      ans = `Angle: ${angleDeg}° on the ${scaleNameTxt}`;
      if (hasNext) ans += ` · Second angle: ${nextDeg}° · Both: ${angleDeg + nextDeg}°`;
    }
    out.push(fit.txt(ans, iw / 2, ih - 8, pal, 14));
  }
  return out.join("");
};

export const MATHEMATICS_CORE_FIGURES: StemFigureRendererDef[] = [
  { type: "mathematics_coordinate_grid", subject: "mathematics", label: "Coordinate Grid", defaults: cgDefaults, width: 640, height: 640, render: coordinateGridRender },
  { type: "mathematics_number_line", subject: "mathematics", label: "Number Line", defaults: nlDefaults, width: 720, height: 240, render: numberLineRender },
  { type: "mathematics_double_number_line", subject: "mathematics", label: "Double Number Line", defaults: dnlDefaults, width: 720, height: 300, render: doubleNumberLineRender },
  { type: "mathematics_tape_diagram", subject: "mathematics", label: "Tape Diagram", defaults: tapeDefaults, width: 640, height: 320, render: tapeDiagramRender },
  { type: "mathematics_table_of_values", subject: "mathematics", label: "Table of Values", defaults: tovDefaults, width: 640, height: 320, render: tableOfValuesRender },
  { type: "mathematics_mapping_diagram", subject: "mathematics", label: "Mapping Diagram", defaults: mappingDefaults, width: 640, height: 420, render: mappingDiagramRender },
  { type: "mathematics_length_reading", subject: "mathematics", label: "Length Reading", defaults: lengthDefaults, width: 760, height: 380, render: lengthReadingRender },
  { type: "mathematics_protractor", subject: "mathematics", label: "Protractor", defaults: protractorDefaults, width: 680, height: 420, render: protractorRender },
];
