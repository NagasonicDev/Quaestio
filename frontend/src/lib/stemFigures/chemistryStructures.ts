// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, finite, hatchSegsCircle, hatchSegsPoly, hatchSegsRect, isShadableFill, list, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = { x: number; y: number };
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;
const strVal = (v: unknown, fallback: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fallback);
const boolVal = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const intVal = (v: unknown, fallback: number, min: number, max: number) => Math.round(num(v, fallback, min, max));
const fmt = (n: number) => String(Number(clamp(finite(n, 0), -2000, 4000).toFixed(2)));
const estW = (t: string, size: number) => [...String(t)].length * size * 0.56;
const paintChunk = (kind: "fill" | "stroke", paint: string) => (paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
// Own-property lookup for settings-keyed plain-object maps: "__proto__"/"constructor" must miss.
const ownGet = <T>(rec: Record<string, T>, key: string): T | undefined => (Object.prototype.hasOwnProperty.call(rec, key) ? rec[key] : undefined);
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
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const toScript = (digits: string, script: string) => [...digits].map((d) => (/[0-9]/.test(d) ? script[Number(d)] : d)).join("");
const superscript = (text: string) => [...text].map((c) => (/[0-9]/.test(c) ? SUPS[Number(c)] : c === "+" ? "⁺" : c === "-" ? "⁻" : c)).join("");
const chargeTextOf = (charge: number) => (!charge ? "" : `${Math.abs(charge) === 1 ? "" : Math.abs(charge)}${charge < 0 ? "−" : "+"}`);
const signedOf = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const figText = (s: S, d: Record<string, unknown>) => ({
  title: strVal(s.title, typeof d.title === "string" ? d.title : "", 400),
  titleMode: oneOf(s.titleMode, ["none", "text", "blank"] as const, (typeof d.titleMode === "string" ? (d.titleMode as "none" | "text" | "blank") : "none")),
  answerKey: boolVal(s.answerKey, typeof d.answerKey === "boolean" ? d.answerKey : false),
});

// Letterbox-fit an intrinsic layout (upstream units) into the authored box.
// shortcut: text widths are estimated (0.56em avg), not measured.
class Ctx {
  pal: StemFigurePalette; W: number; H: number; sc: number; ox: number; oy: number; iw: number; ih: number;
  constructor(pal: StemFigurePalette, W: number, H: number, iw: number, ih: number) {
    this.pal = pal; this.W = Math.max(1, finite(W, 480)); this.H = Math.max(1, finite(H, 280));
    this.iw = Math.max(1, finite(iw, 100)); this.ih = Math.max(1, finite(ih, 100));
    this.sc = Math.min(this.W / this.iw, this.H / this.ih);
    this.ox = (this.W - this.iw * this.sc) / 2; this.oy = (this.H - this.ih * this.sc) / 2;
  }
  X(x: number) { return clamp(this.ox + finite(x, 0) * this.sc, 0, this.W); }
  Y(y: number) { return clamp(this.oy + finite(y, 0) * this.sc, 0, this.H); }
  S(n: number) { return clamp(finite(n, 12) * this.sc, 6, 64); }
  RMS(n: number) { return Math.max(0.4, finite(n, 1) * this.sc); }
  txt(x: number, y: number, text: unknown, o: { size?: number; anchor?: string; weight?: number; family?: string; paint?: string; opacity?: number } = {}): string {
    const t = String(text ?? "").slice(0, 400);
    if (!t) return "";
    const paint = o.paint ?? this.pal.ink;
    const fam = o.family ?? "Arial, sans-serif";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    return `<text x="${fmt(this.X(x))}" y="${fmt(this.Y(y))}" text-anchor="${attr(o.anchor ?? "middle")}" font-size="${fmt(this.S(o.size ?? 14))}"${o.weight ? ` font-weight="${attr(o.weight)}"` : ""} font-family="${attr(fam)}" ${paintChunk("fill", paint)}${op}>${esc(t)}</text>`;
  }
  // runs: {t, sup?, sub?} in one text element, anchored at x (start) or middle.
  runTxt(x: number, y: number, runs: Array<{ t: string; sup?: boolean; sub?: boolean }>, o: { size?: number; anchor?: string; weight?: number; family?: string; paint?: string } = {}): string {
    const size = o.size ?? 16;
    const paint = o.paint ?? this.pal.ink;
    const fam = o.family ?? "Arial, sans-serif";
    let inner = "";
    runs.forEach((r, i) => {
      const txt = String(r.t).slice(0, 400);
      if (!txt) return;
      const fs = r.sup || r.sub ? size * 0.62 : size;
      const dy = r.sup ? -size * 0.38 : r.sub ? size * 0.22 : i > 0 && (runs[i - 1].sup) ? size * 0.38 : i > 0 && runs[i - 1].sub ? -size * 0.22 : 0;
      inner += `<tspan font-size="${fmt(this.S(fs))}"${dy ? ` dy="${fmt(dy * this.sc)}"` : ""}>${esc(txt)}</tspan>`;
    });
    if (!inner) return "";
    return `<text x="${fmt(this.X(x))}" y="${fmt(this.Y(y))}" text-anchor="${attr(o.anchor ?? "start")}"${o.weight ? ` font-weight="${attr(o.weight)}"` : ""} font-family="${attr(fam)}" ${paintChunk("fill", paint)}>${inner}</text>`;
  }
  line(x1: number, y1: number, x2: number, y2: number, o: { paint?: string; w?: number; dash?: string; opacity?: number } = {}): string {
    const paint = o.paint ?? this.pal.ink;
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    return `<line x1="${fmt(this.X(x1))}" y1="${fmt(this.Y(y1))}" x2="${fmt(this.X(x2))}" y2="${fmt(this.Y(y2))}" ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 1.6))}" stroke-linecap="round" stroke-linejoin="round"${dash}${op} />`;
  }
  polyline(pts: Pt[], o: { paint?: string; w?: number; dash?: string; fill?: string; opacity?: number; close?: boolean } = {}): string {
    if (pts.length < 2) return "";
    const s = pts.map((p) => `${fmt(this.X(p.x))},${fmt(this.Y(p.y))}`).join(" ");
    const paint = o.paint ?? this.pal.ink;
    const shaded = o.close ? isShadableFill(this.pal, o.fill ?? "none") : false;
    const fill = shaded ? "none" : o.close ? (o.fill ?? "none") : "none";
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    const tag = o.close ? "polygon" : "polyline";
    const base = `<${tag} points="${s}" ${paintChunk("fill", fill)} ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 1.6))}" stroke-linecap="round" stroke-linejoin="round"${dash}${op} />`;
    if (!shaded) return base;
    const sp = Math.max(2, 7 / this.sc);
    return base + hatchSegsPoly(pts, sp).map(([x1, y1, x2, y2]) => this.line(x1, y1, x2, y2, { paint: this.pal.ink, w: 1.1, opacity: 0.85 })).join("");
  }
  path(d: string, o: { paint?: string; w?: number; dash?: string; fill?: string; opacity?: number } = {}): string {
    const paint = o.paint ?? this.pal.ink;
    const fill = o.fill ?? "none";
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    return `<path d="${attr(d)}" ${paintChunk("fill", fill)} ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 1.6))}" stroke-linecap="round" stroke-linejoin="round"${dash}${op} />`;
  }
  circ(x: number, y: number, r: number, o: { fill?: string; paint?: string; w?: number; dash?: string; opacity?: number; fillOpacity?: number } = {}): string {
    const fill = o.fill ?? this.pal.ink;
    const paint = o.paint ?? this.pal.ink;
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    const fo = o.fillOpacity != null ? ` fill-opacity="${fmt(clamp(o.fillOpacity, 0, 1))}"` : "";
    const shaded = isShadableFill(this.pal, fill);
    const base = `<circle cx="${fmt(this.X(x))}" cy="${fmt(this.Y(y))}" r="${fmt(this.RMS(Math.max(0.1, finite(r, 1))))}" ${paintChunk("fill", shaded ? "none" : fill)}${fo} ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 1.2))}"${dash}${op} />`;
    if (!shaded) return base;
    const sp = Math.max(2, 7 / this.sc);
    return base + hatchSegsCircle(x, y, r, sp).map(([x1, y1, x2, y2]) => this.line(x1, y1, x2, y2, { paint: this.pal.ink, w: 1.1, opacity: 0.85 })).join("");
  }
  ellipse(x: number, y: number, rx: number, ry: number, o: { fill?: string; paint?: string; w?: number; opacity?: number; fillOpacity?: number } = {}): string {
    const fill = o.fill ?? this.pal.ink;
    const paint = o.paint ?? this.pal.ink;
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    const fo = o.fillOpacity != null ? ` fill-opacity="${fmt(clamp(o.fillOpacity, 0, 1))}"` : "";
    return `<ellipse cx="${fmt(this.X(x))}" cy="${fmt(this.Y(y))}" rx="${fmt(this.RMS(Math.max(0.1, finite(rx, 1))))}" ry="${fmt(this.RMS(Math.max(0.1, finite(ry, 1))))}" ${paintChunk("fill", fill)}${fo} ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 1))}"${op} />`;
  }
  rect(x: number, y: number, w: number, h: number, o: { fill?: string; paint?: string; sw?: number; dash?: string; opacity?: number; fillOpacity?: number; rx?: number } = {}): string {
    const fill = o.fill ?? "none";
    const paint = o.paint ?? this.pal.ink;
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    const fo = o.fillOpacity != null ? ` fill-opacity="${fmt(clamp(o.fillOpacity, 0, 1))}"` : "";
    const rx = o.rx ? ` rx="${fmt(this.RMS(o.rx))}"` : "";
    const shaded = isShadableFill(this.pal, fill);
    const base = `<rect x="${fmt(this.X(x))}" y="${fmt(this.Y(y))}" width="${fmt(this.RMS(Math.max(0, finite(w, 0))))}" height="${fmt(this.RMS(Math.max(0, finite(h, 0))))}"${rx} ${paintChunk("fill", shaded ? "none" : fill)}${fo} ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.sw ?? 1.4))}"${dash}${op} />`;
    if (!shaded) return base;
    const sp = Math.max(2, 7 / this.sc);
    return base + hatchSegsRect(x, y, w, h, sp).map(([x1, y1, x2, y2]) => this.line(x1, y1, x2, y2, { paint: this.pal.ink, w: 1.1, opacity: 0.85 })).join("");
  }
  arrow(x1: number, y1: number, x2: number, y2: number, o: { paint?: string; w?: number; dash?: string; opacity?: number; head?: number } = {}): string {
    const X1 = this.X(x1), Y1 = this.Y(y1), X2 = this.X(x2), Y2 = this.Y(y2);
    const ang = Math.atan2(Y2 - Y1, X2 - X1);
    const half = (25 * Math.PI) / 180;
    const head = Math.max(3, finite(o.head ?? 11, 11) * this.sc);
    const back = (s: number) => `${fmt(X2 - head * Math.cos(ang + s * half))},${fmt(Y2 - head * Math.sin(ang + s * half))}`;
    const paint = o.paint ?? this.pal.ink;
    const dash = o.dash ? ` stroke-dasharray="${attr(o.dash)}"` : "";
    const op = o.opacity != null ? ` opacity="${fmt(clamp(o.opacity, 0, 1))}"` : "";
    return `<line x1="${fmt(X1)}" y1="${fmt(Y1)}" x2="${fmt(X2)}" y2="${fmt(Y2)}" ${paintChunk("stroke", paint)} stroke-width="${fmt(this.RMS(o.w ?? 2))}" stroke-linecap="round"${dash}${op} /><polygon points="${fmt(X2)},${fmt(Y2)} ${back(1)} ${back(-1)}" ${paintChunk("fill", paint)}${op} />`;
  }
  blankLine(x: number, y: number, w: number) { return this.line(x, y, x + w, y, { w: 1.4 }); }
  blankBox(x: number, y: number, w: number, h: number) { return this.rect(x, y, w, h, { fill: "none", sw: 1.4 }); }
}
// Title (top) + answer-key lines (bottom) reserve; returns extra heights.
function frameHeights(s: S, d: Record<string, unknown>, keyLines: string[]) {
  const ft = figText(s, d);
  const titleH = ft.titleMode === "text" && ft.title.trim() ? 30 : ft.titleMode === "blank" ? 30 : 0;
  const keyH = ft.answerKey && keyLines.length ? 10 + keyLines.length * 19 : 0;
  return { ft, titleH, keyH };
}
function drawFrame(c: Ctx, s: S, d: Record<string, unknown>, keyLines: string[], iw: number, contentBottom: number) {
  const { ft, titleH } = frameHeights(s, d, keyLines);
  let out = "";
  if (ft.titleMode === "text" && ft.title.trim()) out += c.txt(iw / 2, Math.max(16, titleH - 6), ft.title, { size: 19, weight: 700 });
  else if (ft.titleMode === "blank") out += c.blankLine(iw / 2 - 60, Math.max(16, titleH - 6), 120);
  if (ft.answerKey) keyLines.slice(0, 8).forEach((ln, i) => { out += c.txt(iw / 2, contentBottom + 22 + i * 19, ln, { size: 13 }); });
  return out;
}
const clampStr = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

// ---- Elements (1..118) + orbital configurations (bohr/orbital/PES/dot-cross share) ----
const ELEMENT_TABLE = `H Hydrogen,He Helium,Li Lithium,Be Beryllium,B Boron,C Carbon,N Nitrogen,O Oxygen,F Fluorine,Ne Neon,Na Sodium,Mg Magnesium,Al Aluminum,Si Silicon,P Phosphorus,S Sulfur,Cl Chlorine,Ar Argon,K Potassium,Ca Calcium,Sc Scandium,Ti Titanium,V Vanadium,Cr Chromium,Mn Manganese,Fe Iron,Co Cobalt,Ni Nickel,Cu Copper,Zn Zinc,Ga Gallium,Ge Germanium,As Arsenic,Se Selenium,Br Bromine,Kr Krypton,Rb Rubidium,Sr Strontium,Y Yttrium,Zr Zirconium,Nb Niobium,Mo Molybdenum,Tc Technetium,Ru Ruthenium,Rh Rhodium,Pd Palladium,Ag Silver,Cd Cadmium,In Indium,Sn Tin,Sb Antimony,Te Tellurium,I Iodine,Xe Xenon,Cs Cesium,Ba Barium,La Lanthanum,Ce Cerium,Pr Praseodymium,Nd Neodymium,Pm Promethium,Sm Samarium,Eu Europium,Gd Gadolinium,Tb Terbium,Dy Dysprosium,Ho Holmium,Er Erbium,Tm Thulium,Yb Ytterbium,Lu Lutetium,Hf Hafnium,Ta Tantalum,W Tungsten,Re Rhenium,Os Osmium,Ir Iridium,Pt Platinum,Au Gold,Hg Mercury,Tl Thallium,Pb Lead,Bi Bismuth,Po Polonium,At Astatine,Rn Radon,Fr Francium,Ra Radium,Ac Actinium,Th Thorium,Pa Protactinium,U Uranium,Np Neptunium,Pu Plutonium,Am Americium,Cm Curium,Bk Berkelium,Cf Californium,Es Einsteinium,Fm Fermium,Md Mendelevium,No Nobelium,Lr Lawrencium,Rf Rutherfordium,Db Dubnium,Sg Seaborgium,Bh Bohrium,Hs Hassium,Mt Meitnerium,Ds Darmstadtium,Rg Roentgenium,Cn Copernicium,Nh Nihonium,Fl Flerovium,Mc Moscovium,Lv Livermorium,Ts Tennessine,Og Oganesson`;
const ELEMENTS_ALL: Array<{ z: number; symbol: string; name: string }> = ELEMENT_TABLE.split(",").map((e, i) => { const [symbol, name] = e.trim().split(" "); return { z: i + 1, symbol, name }; });
const MAX_Z_ALL = ELEMENTS_ALL.length;
const elementByZ = (z: number) => (Number.isInteger(z) && z >= 1 && z <= MAX_Z_ALL ? ELEMENTS_ALL[z - 1] : undefined);
const elementBySymbolMap = new Map(ELEMENTS_ALL.map((e) => [e.symbol, e]));
const LETTERS = ["s", "p", "d", "f"] as const;
type Sub = { name: string; n: number; l: number; orbitals: number };
const FILLING_ORDER: Sub[] = (() => {
  const all: Sub[] = [];
  for (let n = 1; n <= 7; n++) for (let l = 0; l < Math.min(n, 4); l++) all.push({ name: `${n}${LETTERS[l]}`, n, l, orbitals: 2 * l + 1 });
  return all.filter((s) => s.n + s.l <= 8).sort((a, b) => a.n + a.l - (b.n + b.l) || a.n - b.n);
})();
const SUBLEVELS = new Map(FILLING_ORDER.map((s) => [s.name, s]));
const fillingIndexOf = (name: string) => FILLING_ORDER.findIndex((s) => s.name === name);
type Config = Record<string, number>;
const EXCEPTIONS: Record<number, Record<string, number>> = { 24: { "4s": 1, "3d": 5 }, 29: { "4s": 1, "3d": 10 }, 41: { "5s": 1, "4d": 4 }, 42: { "5s": 1, "4d": 5 }, 44: { "5s": 1, "4d": 7 }, 45: { "5s": 1, "4d": 8 }, 46: { "5s": 0, "4d": 10 }, 47: { "5s": 1, "4d": 10 }, 57: { "4f": 0, "5d": 1 }, 58: { "4f": 1, "5d": 1 }, 64: { "4f": 7, "5d": 1 }, 78: { "6s": 1, "5d": 9 }, 79: { "6s": 1, "5d": 10 }, 89: { "5f": 0, "6d": 1 }, 90: { "5f": 0, "6d": 2 }, 91: { "5f": 2, "6d": 1 }, 92: { "5f": 3, "6d": 1 }, 93: { "5f": 4, "6d": 1 }, 96: { "5f": 7, "6d": 1 }, 103: { "6d": 0, "7p": 1 } };
const NOBLE_GASES = [2, 10, 18, 36, 54, 86, 118];
function fillInOrder(electrons: number): Config {
  const c: Config = {}; let left = Math.max(0, Math.round(finite(electrons, 0)));
  for (const s of FILLING_ORDER) { if (left <= 0) break; c[s.name] = Math.min(left, 2 * s.orbitals); left -= c[s.name]; }
  return c;
}
const atomConfig = (zIn: number, rule: string): Config => {
  const z = clamp(Math.round(finite(zIn, 1)), 1, MAX_Z_ALL);
  const c = fillInOrder(z);
  if (rule !== "filling" && EXCEPTIONS[z]) return { ...c, ...EXCEPTIONS[z] };
  return c;
};
function ionConfig(zIn: number, chargeIn: number, rule: string): Config {
  const z = clamp(Math.round(finite(zIn, 1)), 1, MAX_Z_ALL);
  const charge = Math.round(finite(chargeIn, 0));
  const c = atomConfig(z, rule);
  if (charge > 0) {
    let lose = Math.min(charge, z);
    const byLoss = FILLING_ORDER.filter((s) => c[s.name]).sort((a, b) => b.n - a.n || b.l - a.l);
    for (const s of byLoss) { const lost = Math.min(lose, c[s.name]); c[s.name] -= lost; lose -= lost; }
  } else if (charge < 0) {
    let gain = -charge;
    for (const s of FILLING_ORDER) { const room = 2 * s.orbitals - (c[s.name] ?? 0); const g = Math.min(gain, room); if (g > 0) c[s.name] = (c[s.name] ?? 0) + g; gain -= g; if (!gain) break; }
  }
  return c;
}
const cfgCount = (c: Config) => Object.values(c).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
function nobleCore(config: Config) {
  const e = cfgCount(config);
  for (const z of [...NOBLE_GASES].reverse()) {
    if (z >= e) continue;
    const core = fillInOrder(z);
    if (Object.entries(core).every(([n, v]) => (config[n] ?? 0) === v)) return { z, symbol: elementByZ(z)!.symbol, sublevels: Object.keys(core) };
  }
  return undefined;
}
function inOrderNames(names: string[], order: string) {
  const subs = names.map((n) => SUBLEVELS.get(n)).filter((s): s is Sub => !!s);
  subs.sort(order === "shell" ? (a, b) => a.n - b.n || a.l - b.l : (a, b) => fillingIndexOf(a.name) - fillingIndexOf(b.name));
  return subs.map((s) => s.name);
}
function configParts(config: Config, order: string, core: boolean) {
  const found = core ? nobleCore(config) : undefined;
  const names = inOrderNames(Object.keys(config).filter((n) => config[n] && !found?.sublevels.includes(n)), order);
  const sublevels = names.map((n) => ({ name: n, electrons: config[n] }));
  if (!found && !sublevels.length) sublevels.push({ name: "1s", electrons: 0 });
  return { core: found?.symbol, sublevels };
}
const writtenConfig = (config: Config, order = "filling", core = false) => {
  const p = configParts(config, order, core);
  return [...(p.core ? [`[${p.core}]`] : []), ...p.sublevels.map((s) => `${s.name}${superscript(String(s.electrons))}`)].join(" ");
};
const speciesNameOf = (z: number, charge: number) => `${elementByZ(z)?.symbol ?? "X"}${superscript(chargeTextOf(charge).replace("−", "-"))}`;
function groundShells(zIn: number, chargeIn = 0): number[] | undefined {
  const z = Math.round(finite(zIn, 0));
  if (!elementByZ(z)) return undefined;
  const charge = clamp(Math.round(finite(chargeIn, 0)), Math.max(z - MAX_Z_ALL, -4), Math.min(z, 8));
  const shells: number[] = [0];
  for (const [name, e] of Object.entries(ionConfig(z, charge, "real"))) {
    const sub = SUBLEVELS.get(name); if (!sub) continue;
    while (shells.length < sub.n) shells.push(0);
    shells[sub.n - 1] += e;
  }
  while (shells.length > 1 && !shells[shells.length - 1]) shells.pop();
  return shells;
}
// ================= Chromatography =================
const INK_COLORS = ["black", "blue", "red", "yellow", "green", "purple", "orange", "pink", "brown"] as const;
type InkColor = (typeof INK_COLORS)[number];
const INK_IDX: Record<string, number> = { black: 0, blue: 1, red: 2, yellow: 3, green: 4, purple: 5, orange: 0, pink: 2, brown: 3 };
const roundCm = (v: number) => Math.round(finite(v, 0) * 10) / 10;
const cmText = (v: number) => `${roundCm(v).toFixed(1)} cm`;
const rfText = (d: number, f: number) => (f > 0 ? (d / f).toFixed(2) : "0.00");
type ChromSample = { name: string; spots: Array<{ color: InkColor; distance: number }> };
const CHROM_DEFAULTS_SAMPLES: ChromSample[] = [
  { name: "A", spots: [{ color: "blue", distance: 5.6 }, { color: "yellow", distance: 2.4 }] },
  { name: "B", spots: [{ color: "red", distance: 4.4 }] },
  { name: "C", spots: [{ color: "blue", distance: 5.6 }, { color: "red", distance: 4.4 }, { color: "yellow", distance: 2.4 }] },
];
const chromDefaults: Record<string, unknown> = {
  samples: CHROM_DEFAULTS_SAMPLES, front: 8, show: "after", setup: true, measurements: false, labels: false,
  solvent: "Water", titleMode: "none", title: "", answerKey: false,
};
function tidySamples(v: unknown): ChromSample[] {
  if (!Array.isArray(v) || !v.length) return CHROM_DEFAULTS_SAMPLES.map((s) => ({ name: s.name, spots: s.spots.map((p) => ({ ...p })) }));
  const out: ChromSample[] = [];
  for (const raw of list(v, 6)) {
    if (!isObj(raw) || !Array.isArray(raw.spots)) continue;
    const spots: ChromSample["spots"] = [];
    for (const sp of list(raw.spots, 5)) {
      if (!isObj(sp) || typeof sp.color !== "string" || !(INK_COLORS as readonly string[]).includes(sp.color)) continue;
      if (typeof sp.distance !== "number" || !Number.isFinite(sp.distance)) continue;
      spots.push({ color: sp.color as InkColor, distance: clamp(roundCm(sp.distance), 0, 15) });
    }
    if (spots.length) out.push({ name: clampStr(raw.name, 12).replace(/[:_,]/g, ""), spots });
  }
  return out.length ? out : CHROM_DEFAULTS_SAMPLES.map((s) => ({ name: s.name, spots: s.spots.map((p) => ({ ...p })) }));
}
const chromRender: Render = (s, W, H, pal) => {
  const d = chromDefaults;
  const samples0 = tidySamples(s.samples);
  const front = clamp(roundCm(num(s.front, 8, 4, 15)), 4, 15);
  const samples = samples0.map((sm) => ({ name: sm.name, spots: sm.spots.map((p) => ({ ...p, distance: Math.min(p.distance, front) })) }));
  const show = oneOf(s.show, ["after", "both"] as const, "after");
  const setup = boolVal(s.setup, true);
  const measure = boolVal(s.measurements, false);
  const labelsOn = boolVal(s.labels, false);
  const solvent = strVal(s.solvent, "Water", 24);
  const sampleNameOf = (sm: ChromSample, i: number) => sm.name.trim() || `Sample ${i + 1}`;
  const keyLines = samples.map((sm, i) => `${sampleNameOf(sm, i)}: ${sm.spots.map((p) => `${p.color} Rf = ${rfText(p.distance, front)}`).join(", ")}`);
  const { titleH, keyH } = frameHeights(s, d, keyLines);
  // Layout (simplified from upstream layout.ts, PX=26).
  const PX = 26, ORIGIN_CM = 1.5, TOP_CM = 1.2;
  const paperH = (ORIGIN_CM + front + TOP_CM) * PX;
  const originY = paperH - ORIGIN_CM * PX;
  const frontY = originY - front * PX;
  let x = measure ? 64 : 18;
  let lastName: { x: number; half: number } | undefined;
  const lanes = samples.map((sample, i) => {
    const name = sampleNameOf(sample, i);
    const moved = sample.spots.map((p, j) => (p.distance > 0 ? j : -1)).filter((j) => j >= 0).sort((a, b) => sample.spots[a].distance - sample.spots[b].distance);
    const half = estW(name, 13) / 2;
    const offset = measure ? 20 : Math.max(52, 2 * half + 8) / 2;
    const need = lastName ? lastName.x + lastName.half + 8 + half : 8 + half;
    x += Math.max(0, need - (x + offset));
    const width = measure ? Math.max(52, 20 + 14 + moved.length * 45) : 2 * offset;
    const spotX = x + offset;
    lastName = { x: spotX, half };
    const lane = {
      name, x: spotX,
      spots: sample.spots.map((p, j) => ({ color: p.color, distance: p.distance, y: originY - p.distance * PX, arrowX: measure && moved.includes(j) ? spotX + 20 + moved.indexOf(j) * 45 : null })),
    };
    x += width;
    return lane;
  });
  const paperW = Math.max(x + 18, lastName ? lastName.x + lastName.half + 8 : 0, 96);
  const stages: Array<"before" | "after"> = show === "both" ? ["before", "after"] : ["after"];
  const panelW = setup ? paperW + 84 : paperW;
  const panels = stages.map((stage, i) => {
    const left = i * (panelW + 56);
    if (!setup) return { stage, paperX: left, paperY: 0, beaker: null as null | { left: number; right: number; rim: number; bottom: number }, waterY: null as number | null, rodY: 0, left, right: left + paperW };
    const rodY = 6;
    const paperX = left + 42;
    const paperY = rodY;
    return { stage, paperX, paperY, beaker: { left: paperX - 24, right: paperX + paperW + 24, rim: rodY + 5, bottom: paperY + paperH + 12 }, waterY: paperY + paperH - 15.6, rodY, left, right: left + panelW };
  });
  const drawingH = setup ? panels[0].beaker!.bottom + 2 : paperH;
  const drawingW = panels[panels.length - 1].right;
  // Part labels (spread like upstream `spread`).
  const last = panels[panels.length - 1];
  const edge = last.paperX + paperW;
  const wanted: Array<{ text: string; x: number; y: number }> = [];
  if (labelsOn) {
    if (last.beaker) wanted.push({ text: "Glass rod", x: last.beaker.right + 10, y: last.rodY });
    wanted.push({ text: "Chromatography paper", x: edge - 6, y: last.paperY + Math.max(0, (frontY - 14) / 2 + 6) });
    if (last.stage === "after") wanted.push({ text: "Solvent front", x: edge - 4, y: last.paperY + frontY });
    wanted.push({ text: "Pencil line (origin)", x: edge - 4, y: last.paperY + originY });
    if (last.beaker && last.waterY !== null) {
      wanted.push({ text: `${solvent.trim() || "Solvent"} (solvent)`, x: last.beaker.right - 8, y: (last.waterY + last.beaker.bottom) / 2 });
      wanted.push({ text: "Beaker", x: last.beaker.right + 1, y: last.beaker.rim + (last.waterY - last.beaker.rim) * 0.82 });
    }
  }
  wanted.sort((a, b) => a.y - b.y);
  const spreadYs = (ys: number[], gap: number) => {
    const out = [...ys];
    for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + gap);
    const pushed = out.length ? out[out.length - 1] - ys[ys.length - 1] : 0;
    if (pushed > 0) { const lift = pushed / 2; for (let i = 0; i < out.length; i++) out[i] -= lift; for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] - gap); }
    return out;
  };
  const textYs = spreadYs(wanted.map((w) => w.y), 19);
  const labels = wanted.map((w, i) => ({ ...w, textY: textYs[i] }));
  const labelX = drawingW + 28;
  const labelW = labels.length ? Math.max(...labels.map((l) => estW(l.text, 13))) + 4 : 0;
  const top = Math.min(0, ...textYs.map((y) => y - 12));
  const bottom = Math.max(drawingH + (stages.length > 1 ? 30 : 0), ...textYs.map((y) => y + 6));
  const drawnW = labels.length ? labelX + labelW : drawingW;
  const iw = Math.max(drawnW, 120);
  const ih = bottom - top + titleH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  const DY = titleH - top;
  const dim = (px: number, py: number, dx0: number, topY: number, text: string) => {
    const X0 = px + dx0, Y0 = py;
    let out = "";
    const short = originY - topY < 16;
    if (!short) {
      out += c.line(X0, Y0 + topY + 5, X0, Y0 + originY - 5, { w: 1.2 });
      out += c.arrow(X0, Y0 + originY - 5, X0, Y0 + topY, { w: 1.2, head: 5 });
      out += c.arrow(X0, Y0 + topY + 5, X0, Y0 + originY, { w: 1.2, head: 5 });
      out += c.txt(X0 + 5, Y0 + (topY + originY) / 2 + 4, text, { size: 12, anchor: "start" });
    } else {
      out += c.line(X0, Y0 + topY - 12, X0, Y0 + originY + 5, { w: 1.2 });
      out += c.arrow(X0, Y0 + topY - 12 + 5, X0, Y0 + topY, { w: 1.2, head: 5 });
      out += c.arrow(X0, Y0 + originY + 5, X0, Y0 + originY, { w: 1.2, head: 5 });
      out += c.txt(X0 + 5, Y0 + topY - 8, text, { size: 12, anchor: "start" });
    }
    return out;
  };
  let out = "";
  for (const p of panels) {
    const px = p.paperX, py = p.paperY + DY;
    out += c.rect(px, py, paperW, paperH, { fill: pal.mode === "print" ? "#ffffff" : "none", sw: 1.6 });
    if (p.stage === "after") out += c.rect(px, py + frontY, paperW, paperH - frontY, { fill: pal.ink, fillOpacity: 0.07, paint: "none", sw: 0 });
    out += c.line(px + 6, py + originY, px + paperW - 6, py + originY, { paint: pal.muted, w: 1.3, opacity: 0.8 });
    for (const lane of lanes) out += c.txt(px + lane.x, py + originY + 18, lane.name, { size: 13, paint: pal.muted });
    if (p.stage === "before") {
      lanes.forEach((lane, i) => {
        const col = samples[i].spots[0]?.color ?? "black";
        out += c.circ(px + lane.x, py + originY, 6, { fill: seriesPaint(pal, ownGet(INK_IDX, col) ?? 0), paint: pal.ink, w: 1 });
      });
    } else {
      out += c.line(px, py + frontY, px + paperW, py + frontY, { paint: pal.muted, w: 1.3, dash: "6 4" });
      for (const lane of lanes) for (const spot of lane.spots) {
        out += c.ellipse(px + lane.x, py + spot.y, 9, 7, { fill: seriesPaint(pal, ownGet(INK_IDX, spot.color) ?? 0), paint: pal.ink, w: 1, fillOpacity: 0.9 });
      }
      if (measure) {
        for (const lane of lanes) for (const spot of lane.spots) {
          if (spot.arrowX == null) continue;
          out += c.line(px + lane.x + 10, py + spot.y, px + spot.arrowX + 3, py + spot.y, { w: 0.9, dash: "2 2" });
          out += dim(px, py, spot.arrowX, spot.y, cmText(spot.distance));
        }
        out += dim(px, py, 18, frontY, cmText(front));
      }
    }
    if (p.beaker) {
      const b = p.beaker, by = DY;
      out += c.rect(b.left, by + p.waterY!, b.right - b.left, b.bottom - p.waterY!, { fill: pal.ink, fillOpacity: 0.14, paint: "none", sw: 0 });
      out += c.line(b.left, by + p.waterY!, b.right, by + p.waterY!, { paint: pal.accent, w: 1.4 });
      out += c.polyline([{ x: b.left - 6, y: by + b.rim }, { x: b.left, y: by + b.rim }, { x: b.left, y: by + b.bottom - 10 }, { x: b.left + 10, y: by + b.bottom }, { x: b.right - 10, y: by + b.bottom }, { x: b.right, y: by + b.bottom - 10 }, { x: b.right, y: by + b.rim }, { x: b.right + 6, y: by + b.rim }], { w: 2 });
      out += c.rect(p.left, by + p.rodY - 5, p.right - p.left, 10, { fill: pal.mode === "print" ? "#ffffff" : "none", fillOpacity: 0.6, sw: 1.5, rx: 5 });
      out += c.rect(px + paperW / 2 - 7, by + p.rodY - 7, 14, 17, { fill: pal.muted, fillOpacity: 0.5, sw: 1.4, rx: 2 });
    }
    if (stages.length > 1) out += c.txt((p.left + p.right) / 2, drawingH - top + DY + 16, p.stage === "before" ? "Before" : "After", { size: 16, weight: 700 });
  }
  for (const part of labels) {
    const py = part.y + DY, ty = part.textY + DY;
    out += c.circ(part.x, py, 2, {});
    out += c.polyline([{ x: part.x, y: py }, { x: labelX - 14, y: ty - 4 }, { x: labelX - 6, y: ty - 4 }], { w: 1 });
    out += c.txt(labelX, ty, part.text, { size: 13, anchor: "start" });
  }
  out += drawFrame(c, s, d, keyLines, iw, ih - keyH);
  return out;
};

// ================= Particle Diagram =================
const P_SIZES = ["xs", "s", "m", "l", "xl"] as const;
const P_RADIUS: Record<string, number> = { xs: 6, s: 10, m: 15, l: 20, xl: 26 };
const P_SHADES = ["white", "light", "gray", "dark", "black"] as const;
const P_SHADE_FILL_OP: Record<string, number> = { white: 0, light: 0.2, gray: 0.48, dark: 0.75, black: 1 };
const P_CHARGES = ["", "+", "-", "2+", "2-", "3+", "3-"] as const;
const P_SHAPES = ["single", "pair", "bent", "line", "triangle", "cross"] as const;
const P_DIRS: Record<string, number[]> = { single: [], pair: [0], bent: [37.75, 142.25], line: [0, 180], triangle: [-90, 30, 150], cross: [0, 90, 180, 270] };
type PLook = { size: string; shade: string; charge: string };
type PKind = { count: number; after?: number; shape: string; look: PLook; outer: PLook; name?: string };
const P_DEFAULT_OUTER: PLook = { size: "s", shade: "white", charge: "" };
const pLook = (v: unknown, fb: PLook): PLook => isObj(v) ? { size: oneOf(v.size, P_SIZES, fb.size as (typeof P_SIZES)[number]), shade: oneOf(v.shade, P_SHADES, fb.shade as (typeof P_SHADES)[number]), charge: oneOf(v.charge, P_CHARGES, fb.charge as (typeof P_CHARGES)[number]) } : { ...fb };
function tidyKind(v: unknown): PKind | undefined {
  if (!isObj(v)) return undefined;
  const k: PKind = {
    count: typeof v.count === "number" && Number.isFinite(v.count) ? clamp(Math.round(v.count), 0, 60) : 1,
    shape: oneOf(v.shape, P_SHAPES, "single"),
    look: pLook(v.look, { size: "m", shade: "white", charge: "" }),
    outer: isObj(v.outer) ? pLook(v.outer, P_DEFAULT_OUTER) : { ...P_DEFAULT_OUTER },
  };
  if (typeof v.after === "number" && Number.isFinite(v.after)) k.after = clamp(Math.round(v.after), 0, 60);
  const name = typeof v.name === "string" ? v.name.slice(0, 40) : "";
  if (name.trim()) k.name = name;
  return k;
}
function tidyKinds(v: unknown): PKind[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const ks = list(v, 512).map(tidyKind).filter((k): k is PKind => !!k).slice(0, 4);
  return ks.length ? ks : undefined;
}
const particleDefaults: Record<string, unknown> = {
  layout: "scattered", state: "gas", boxes: "one", afterState: "gas", arrowLabel: "",
  particles: [
    { count: 4, shape: "single", look: { size: "l", shade: "light", charge: "-" }, outer: { size: "s", shade: "white", charge: "" } },
    { count: 4, shape: "single", look: { size: "s", shade: "white", charge: "+" }, outer: { size: "s", shade: "white", charge: "" } },
  ],
  seed: 2, border: "single", pattern: "alternate", rows: 4, columns: 5, spacing: "touching",
  main: { size: "l", shade: "light", charge: "-" }, second: { size: "s", shade: "white", charge: "+" },
  secondCount: 4, mainName: "", secondName: "", latticeBorder: "none", show: "box", keyNote: "", keyList: "particles",
  atomNames: [], titleMode: "none", title: "",
};
type Disc = PLook & { x: number; y: number; r: number };
function outerDist(kind: PKind) {
  const rc = ownGet(P_RADIUS, kind.look.size) ?? 15, ro = ownGet(P_RADIUS, kind.outer.size) ?? 10;
  const touching = rc + ro - 0.2 * Math.min(rc, ro);
  const dirs = ownGet(P_DIRS, kind.shape) ?? [];
  if (dirs.length < 2) return touching;
  const sorted = [...dirs].sort((a, b) => a - b);
  const gaps = sorted.map((a, i) => (i ? a - sorted[i - 1] : a + 360 - sorted[sorted.length - 1]));
  const tight = (Math.min(...gaps) * Math.PI) / 180;
  return Math.max(touching, (0.9 * ro) / Math.max(1e-9, Math.sin(tight / 2)));
}
function kindDiscs(kind: PKind, angle = 0): Disc[] {
  const center: Disc = { ...kind.look, x: 0, y: 0, r: ownGet(P_RADIUS, kind.look.size) ?? 15 };
  if (kind.shape === "single") return [center];
  const dist = outerDist(kind);
  const outer = (ownGet(P_DIRS, kind.shape) ?? []).map((deg): Disc => {
    const a = (deg * Math.PI) / 180 + angle;
    return { ...kind.outer, x: dist * Math.cos(a), y: dist * Math.sin(a), r: ownGet(P_RADIUS, kind.outer.size) ?? 10 };
  });
  return [...outer, center];
}
const discBoundsOf = (ds: Disc[]) => ds.length ? { left: Math.min(...ds.map((d) => d.x - d.r)), right: Math.max(...ds.map((d) => d.x + d.r)), top: Math.min(...ds.map((d) => d.y - d.r)), bottom: Math.max(...ds.map((d) => d.y + d.r)) } : { left: 0, right: 0, top: 0, bottom: 0 };
const kindReach = (kind: PKind) => Math.max(1, ...kindDiscs(kind).map((d) => Math.hypot(d.x, d.y) + d.r));
function arrangeParticles(kinds: PKind[], state: string, width: number, height: number, seed: number): { discs: Disc[]; missing: number } {
  const rnd0 = seededRandom(seed);
  const shuffle = <T,>(arr: T[]) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd0() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (state === "solid") {
    const all = shuffle(kinds.flatMap((kind, order) => Array.from({ length: kind.count }, () => ({ kind, order }))));
    if (!all.length) return { discs: [], missing: 0 };
    const drawn = kinds.filter((k) => k.count).map((k) => discBoundsOf(kindDiscs(k)));
    const cellW = Math.max(...drawn.map((b) => b.right - b.left)) + 2;
    const cellH = Math.max(...drawn.map((b) => b.bottom - b.top)) + 2;
    const perRow = Math.max(0, Math.floor((width - 2) / cellW));
    const room = perRow * Math.max(0, Math.floor((height - 2) / cellH));
    const placed = all.slice(0, room);
    const discs: Disc[] = [];
    placed.forEach(({ kind }, i) => {
      const row = Math.floor(i / Math.max(1, perRow));
      const inRow = Math.min(perRow, placed.length - row * perRow);
      const left = (width - inRow * cellW) / 2;
      const own = kindDiscs(kind);
      const b = discBoundsOf(own);
      const cx = left + ((i % Math.max(1, perRow)) + 0.5) * cellW;
      const cy = height - 1 - (row + 0.5) * cellH;
      discs.push(...own.map((d) => ({ ...d, x: Math.round((d.x + cx - (b.left + b.right) / 2) * 1000) / 1000, y: Math.round((d.y + cy - (b.top + b.bottom) / 2) * 1000) / 1000 })));
    });
    return { discs, missing: all.length - placed.length };
  }
  if (state === "liquid") {
    const GAP = 2;
    const orderList = shuffle(kinds.flatMap((kind, order) => Array.from({ length: kind.count }, () => ({ kind, order }))));
    const discs: Disc[] = []; const full = new Set<number>(); let missing = 0;
    for (const { kind, order } of orderList) {
      let found: Disc[] | undefined; let lowest = -Infinity;
      for (let i = 0; !full.has(order) && i < 16; i++) {
        const shape = kindDiscs(kind, rnd0() * 2 * Math.PI).map((d) => ({ ...d, x: Math.round(d.x * 1000) / 1000, y: Math.round(d.y * 1000) / 1000 }));
        const b = discBoundsOf(shape);
        const across = width - 2 * GAP - (b.right - b.left);
        if (across < 0) continue;
        const x = Math.round((GAP - b.left + rnd0() * across) * 1000) / 1000;
        let y = height - GAP - b.bottom;
        for (const cc of shape) for (const o of discs) {
          const touch = cc.r + o.r + GAP; const dx = cc.x + x - o.x;
          if (Math.abs(dx) < touch) y = Math.min(y, o.y - Math.sqrt(Math.max(0, touch ** 2 - dx ** 2)) - cc.y);
        }
        y = Math.floor(y * 1000) / 1000;
        if (y + b.top >= GAP && y > lowest) { lowest = y; found = shape.map((d) => ({ ...d, x: Math.round((d.x + x) * 1000) / 1000, y: Math.round((d.y + y) * 1000) / 1000 })); }
      }
      if (found) discs.push(...found); else { missing++; full.add(order); }
    }
    return { discs, missing };
  }
  // gas: scatter
  const random = seededRandom(seed);
  const wanted = kinds.flatMap((kind, order) => { const r = kindReach(kind); return Array.from({ length: kind.count }, () => ({ kind, order, reach: r })); })
    .sort((a, b) => b.reach - a.reach || a.order - b.order);
  const discs: Disc[] = []; const full = new Set<number>(); let missing = 0; const GAP = 7;
  for (const { kind, order, reach: r } of wanted) {
    const margin = r + GAP;
    const room = !full.has(order) && width >= 2 * margin && height >= 2 * margin;
    let found: Disc[] | undefined;
    for (let i = 0; room && i < 400 && !found; i++) {
      const angle = random() * 2 * Math.PI;
      const x = margin + random() * (width - 2 * margin);
      const y = margin + random() * (height - 2 * margin);
      const cand = kindDiscs(kind, angle).map((d) => ({ ...d, x: Math.round((d.x + x) * 1000) / 1000, y: Math.round((d.y + y) * 1000) / 1000 }));
      if (cand.every((cc) => discs.every((o) => (cc.x - o.x) ** 2 + (cc.y - o.y) ** 2 >= (cc.r + o.r + GAP) ** 2))) found = cand;
    }
    if (found) discs.push(...found); else { missing++; full.add(order); }
  }
  // note: liquid/solid use rnd0 seeded above; gas re-seeds for determinism
  void rnd0;
  return { discs, missing };
}
function latticeDiscs(pattern: string, rows: number, columns: number, spacing: string, main: PLook, second: PLook, secondCount: number, seed: number) {
  const rm = ownGet(P_RADIUS, main.size) ?? 15, rs = ownGet(P_RADIUS, second.size) ?? 10;
  const gap = spacing === "spaced" ? 0.7 * Math.max(rm, rs) : 0;
  const step = pattern === "pure" ? 2 * rm + gap : pattern === "alternate" ? Math.max(rm + rs, Math.SQRT2 * Math.max(rm, rs)) + gap : pattern === "substitute" ? 2 * Math.max(rm, rs) + gap : Math.max(2 * rm, Math.SQRT2 * (rm + rs)) + gap;
  const edge = pattern === "pure" || pattern === "interstitial" ? (ownGet(P_RADIUS, main.size) ?? 15) : Math.max(rm, rs);
  const random = seededRandom(seed);
  const pick = (total: number, n: number) => {
    const order = Array.from({ length: total }, (_, i) => i);
    for (let i = total - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return new Set(order.slice(0, Math.max(0, Math.min(n, total))));
  };
  const room = pattern === "substitute" ? rows * columns : pattern === "interstitial" ? Math.max(0, rows - 1) * Math.max(0, columns - 1) : 0;
  const swapped = pattern === "substitute" ? pick(rows * columns, secondCount) : new Set<number>();
  const discs: Disc[] = [];
  const discAt = (look: PLook, col: number, row: number): Disc => ({ ...look, r: ownGet(P_RADIUS, look.size) ?? 15, x: edge + col * step, y: edge + row * step });
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    const isSecond = pattern === "alternate" ? (row + col) % 2 === 1 : swapped.has(row * columns + col);
    discs.push(discAt(isSecond ? second : main, col, row));
  }
  if (pattern === "interstitial" && columns > 1) {
    const across = columns - 1;
    for (const g of [...pick(room, secondCount)].sort((a, b) => a - b)) discs.push(discAt(second, (g % across) + 0.5, Math.floor(g / across) + 0.5));
  }
  const size = (n: number) => 2 * edge + Math.max(0, n - 1) * step;
  return { discs, width: size(columns), height: size(rows), missing: Math.max(0, secondCount - (pattern === "substitute" || pattern === "interstitial" ? room : secondCount)) };
}
const SIZE_WORDS: Record<string, string> = { xs: "tiny", s: "small", m: "medium", l: "large", xl: "extra large" };
const SHADE_NAMES: Record<string, string> = { white: "White", light: "Light gray", gray: "Gray", dark: "Dark gray", black: "Black" };
const describeLook = (l: PLook) => [ownGet(SIZE_WORDS, l.size) ?? "", (ownGet(SHADE_NAMES, l.shade) ?? "").toLowerCase(), l.charge.replace("-", "−")].filter(Boolean).join(" ");
function kindNameOf(kind: PKind) {
  if (kind.shape === "single") return kind.look.charge ? "Ion" : "Atom";
  return kind.look.charge || kind.outer.charge ? "Ion cluster" : "Molecule";
}
function describeKindOf(kind: PKind, count?: number) {
  const noun = kindNameOf(kind).toLowerCase() + (count === undefined || count === 1 ? "" : "s");
  if (kind.shape === "single") return [count, describeLook(kind.look), noun].filter((w) => w !== undefined && w !== "").join(" ");
  const outers = (ownGet(P_DIRS, kind.shape) ?? []).length;
  const around = outers === 1 ? `and ${describeLook(kind.outer)}` : `with ${outers} ${describeLook(kind.outer)}`;
  return [count, kind.shape === "bent" ? "bent" : kind.shape === "line" ? "linear" : "", noun].filter((w) => w !== undefined && w !== "").join(" ") + ` (${describeLook(kind.look)} ${around})`;
}
function atomKindsOf(kinds: PKind[], atomNames: unknown): PKind[] {
  const looks: PLook[] = [];
  const same = (a: PLook, b: PLook) => a.size === b.size && a.shade === b.shade && a.charge === b.charge;
  for (const kind of kinds) for (const look of kind.shape !== "single" ? [kind.look, kind.outer] : [kind.look]) if (!looks.some((l) => same(l, look))) looks.push({ ...look });
  const names: Array<{ look: PLook; name: string }> = [];
  if (Array.isArray(atomNames)) for (const item of list(atomNames, 8)) {
    if (!isObj(item) || !isObj(item.look) || typeof item.name !== "string" || !item.name.trim()) continue;
    const look = pLook(item.look, { size: "m", shade: "white", charge: "" });
    if (!names.some((n) => same(n.look, look))) names.push({ look, name: item.name.slice(0, 40) });
  }
  return looks.map((look) => { const nm = names.find((n) => same(n.look, look))?.name; return { count: 0, shape: "single", look, outer: { ...P_DEFAULT_OUTER }, ...(nm ? { name: nm } : {}) }; });
}
const particleRender: Render = (s, W, H, pal) => {
  const d = particleDefaults;
  const layout = oneOf(s.layout, ["scattered", "lattice"] as const, "scattered");
  const state = oneOf(s.state, ["gas", "liquid", "solid"] as const, "gas");
  const afterState = oneOf(s.afterState, ["gas", "liquid", "solid"] as const, "gas");
  const boxes = oneOf(s.boxes, ["one", "two"] as const, "one");
  const arrowLabel = strVal(s.arrowLabel, "", 24);
  const kinds = tidyKinds(Array.isArray(s.particles) ? s.particles : undefined) ?? (particleDefaults.particles as unknown as PKind[]);
  const seed = intVal(s.seed, 2, 1, 999999);
  const border = oneOf(s.border, ["single", "double", "none"] as const, "single");
  const pattern = oneOf(s.pattern, ["pure", "alternate", "substitute", "interstitial"] as const, "alternate");
  const rowsN = intVal(s.rows, 4, 1, 12), colsN = intVal(s.columns, 5, 1, 12);
  const spacing = oneOf(s.spacing, ["touching", "spaced"] as const, "touching");
  const main = pLook(s.main, { size: "l", shade: "light", charge: "-" });
  const second = pLook(s.second, { size: "s", shade: "white", charge: "+" });
  const secondCount = intVal(s.secondCount, 4, 0, 144);
  const mainName = strVal(s.mainName, "", 40), secondName = strVal(s.secondName, "", 40);
  const latticeBorder = oneOf(s.latticeBorder, ["single", "double", "none"] as const, "none");
  const show = oneOf(s.show, ["box", "both", "key"] as const, "box");
  const keyNote = strVal(s.keyNote, "", 80);
  const keyList = oneOf(s.keyList, ["particles", "atoms"] as const, "particles");
  const BOX = 300, INSET = 6;
  let boxW = BOX, boxH = BOX, boxBorder: string = border;
  let discs: Disc[] = [], afterDiscs: Disc[] | undefined;
  let keyKindsList: PKind[] = kinds;
  if (layout === "lattice") {
    const g = latticeDiscs(pattern, rowsN, colsN, spacing, main, second, pattern === "pure" ? 0 : secondCount, seed);
    const pad = latticeBorder === "none" ? 0 : 10 + (latticeBorder === "double" ? INSET : 0);
    boxW = g.width + 2 * pad; boxH = g.height + 2 * pad; boxBorder = latticeBorder;
    discs = g.discs.map((dd) => ({ ...dd, x: dd.x + pad, y: dd.y + pad }));
    const secs = pattern === "pure" ? 0 : pattern === "alternate" ? Math.floor((rowsN * colsN) / 2) : Math.min(secondCount, pattern === "substitute" ? rowsN * colsN : Math.max(0, rowsN - 1) * Math.max(0, colsN - 1));
    const mk = (look: PLook, name: string, count: number): PKind => ({ count, shape: "single", look, outer: { ...P_DEFAULT_OUTER }, ...(name.trim() ? { name } : {}) });
    keyKindsList = secs ? [mk(main, mainName, discs.length - secs), mk(second, secondName, secs)] : [mk(main, mainName, discs.length)];
  } else {
    const inset = border === "double" ? INSET : 0;
    const r1 = arrangeParticles(kinds, state, BOX - 2 * inset, BOX - 2 * inset, seed);
    discs = r1.discs.map((dd) => ({ ...dd, x: dd.x + inset, y: dd.y + inset }));
    if (boxes === "two") {
      const ak = kinds.map((k) => ({ ...k, count: k.after ?? k.count }));
      const r2 = arrangeParticles(ak, afterState, BOX - 2 * inset, BOX - 2 * inset, seed + 999999);
      afterDiscs = r2.discs.map((dd) => ({ ...dd, x: dd.x + inset, y: dd.y + inset }));
    }
    if (keyList === "atoms") keyKindsList = atomKindsOf(kinds, s.atomNames);
  }
  // Key layout (simplified upstream key.ts: heading + one line per kind).
  const keyLinesData = keyKindsList.map((k) => ({ kind: k, text: k.name?.trim() ? k.name : describeKindOf(k, k.count || undefined) }));
  const keyEntryH = 34;
  const keyW = Math.max(120, ...keyLinesData.map((l) => estW(l.text, 13) + 44), keyNote ? estW(keyNote, 13) + 16 : 0);
  const keyH = 30 + keyLinesData.length * keyEntryH + (keyNote ? 20 : 0) + 10;
  const arrowGap = Math.max(72, Math.ceil(estW(arrowLabel, 15)) + 28);
  const boxesW = afterDiscs ? 2 * boxW + arrowGap : boxW;
  const { titleH, keyH: answerH } = frameHeights(s, { titleMode: s.titleMode, title: s.title, answerKey: false }, []);
  void answerH;
  const iw = show === "box" ? boxesW : show === "key" ? keyW : boxesW + 24 + keyW;
  const ih = Math.max(show === "key" ? keyH : boxH, show === "both" ? keyH : 0) + titleH;
  const c = new Ctx(pal, W, H, Math.max(iw, 40), Math.max(ih, 40));
  const drawDisc = (dd: Disc, ox: number, oy: number) => {
    const fo = ownGet(P_SHADE_FILL_OP, dd.shade) ?? 0.2;
    const dark = dd.shade === "dark" || dd.shade === "black";
    let out = dd.shade === "white"
      ? c.circ(ox + dd.x, oy + dd.y, dd.r, { fill: "none", w: 1.5 })
      : c.circ(ox + dd.x, oy + dd.y, dd.r, { fill: pal.ink, fillOpacity: fo, w: 1.5 });
    if (dd.charge) out += c.txt(ox + dd.x, oy + dd.y + (ownGet(P_RADIUS, dd.size) ?? dd.r) * 0.34, dd.charge.replace("-", "−"), { size: Math.max(9, dd.r * 0.95), paint: dark ? "#ffffff" : pal.ink, weight: 700 });
    return out;
  };
  const drawBox = (ox: number, oy: number, ds: Disc[], bdr: string) => {
    let out = "";
    if (bdr !== "none") out += c.rect(ox + 0.75, oy + 0.75, boxW - 1.5, boxH - 1.5, { sw: 1.5 });
    if (bdr === "double") out += c.rect(ox + INSET, oy + INSET, boxW - 2 * INSET, boxH - 2 * INSET, { sw: 1.5 });
    for (const dd of ds) out += drawDisc(dd, ox, oy);
    return out;
  };
  let out = "";
  const boxX = 0, boxY = titleH + (show === "both" ? (Math.max(boxH, keyH) - boxH) / 2 : show === "key" ? 0 : 0);
  if (show !== "key") {
    out += drawBox(boxX, boxY, discs, boxBorder);
    if (afterDiscs) {
      const ax1 = boxX + boxW + 14, ax2 = boxX + boxW + arrowGap - 14, ay = boxY + boxH / 2;
      out += c.arrow(ax1, ay, ax2, ay, { w: 2.5 });
      if (arrowLabel.trim()) out += c.txt((ax1 + ax2) / 2, ay - 12, arrowLabel, { size: 15 });
      out += drawBox(boxX + boxW + arrowGap, boxY, afterDiscs, boxBorder);
    }
  }
  if (show !== "box") {
    const kx = show === "both" ? boxesW + 24 : 0;
    const ky = titleH + (show === "both" ? (Math.max(boxH, keyH) - keyH) / 2 : 0);
    out += c.txt(kx + 8, ky + 20, "Key", { size: 15, anchor: "start", weight: 700 });
    keyLinesData.forEach((ln, i) => {
      const ly = ky + 30 + i * keyEntryH + 12;
      const discs0 = kindDiscs(ln.kind, 0);
      const b = discBoundsOf(discs0);
      const cx = kx + 24 - (b.left + b.right) / 2, cy = ly - (b.top + b.bottom) / 2;
      for (const dd of discs0) out += drawDisc(dd, cx, cy);
      out += c.txt(kx + 48, ly + 5, ln.text, { size: 13, anchor: "start" });
    });
    if (keyNote) out += c.txt(kx + 8, ky + 30 + keyLinesData.length * keyEntryH + 14, keyNote, { size: 13, anchor: "start" });
  }
  if ((strVal(s.title, "", 400) && oneOf(s.titleMode, ["none", "text"] as const, "none") === "text")) out += c.txt(iw / 2, Math.max(15, titleH - 6), strVal(s.title, "", 400), { size: 19, weight: 700 });
  void d;
  return out;
};
// ================= Bohr Model =================
const BOHR_COLORS = ["red", "orange", "yellow", "green", "blue", "purple", "gray", "white", "black"] as const;
const BOHR_DARK = new Set(["red", "green", "blue", "purple", "black"]);
const bohrDefaults: Record<string, unknown> = {
  protons: 6, neutrons: 6, nucleus: "balls", seed: 1, electrons: [2, 4], placement: "even", emptyRings: false,
  protonColor: "red", protonSymbol: "+", neutronColor: "gray", neutronSymbol: "", electronColor: "blue", electronSymbol: "",
  gainedLost: false, gainedColor: "green", brackets: false, key: false, shellLabels: false, titleMode: "none", title: "",
};
const SYMBOL_DRAWN: Record<string, string> = { "": "", "+": "+", p: "p", "p+": "p⁺", "0": "0", n: "n", n0: "n⁰", "-": "−", e: "e", "e-": "e⁻" };
function nucleusBalls(protons: number, neutrons: number, seed: number) {
  const count = protons + neutrons;
  if (count > 40 || count <= 0) return [];
  const BALL_STEP = 2 * 7 * 0.9;
  const sites: Array<{ x: number; y: number; d: number }> = [];
  for (let j = -6; j <= 6; j++) for (let i = -8; i <= 8; i++) {
    const x = BALL_STEP * (i + j / 2), y = BALL_STEP * j * (Math.sqrt(3) / 2);
    sites.push({ x, y, d: Math.round(Math.hypot(x, y) * 1000) / 1000 });
  }
  const random = seededRandom(seed);
  const chosen = sites.map((s) => ({ ...s, tie: random() })).sort((a, b) => a.d - b.d || a.tie - b.tie).slice(0, count);
  const cx = chosen.reduce((s2, s3) => s2 + s3.x, 0) / count, cy = chosen.reduce((s2, s3) => s2 + s3.y, 0) / count;
  const comps: string[] = [...Array(protons).fill("proton"), ...Array(neutrons).fill("neutron")];
  for (let i = comps.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [comps[i], comps[j]] = [comps[j], comps[i]]; }
  const rr = (n: number) => Math.round(n * 1000) / 1000;
  return chosen.map((s3, i) => ({ x: rr(s3.x - cx), y: rr(s3.y - cy), r: 7, component: comps[i] })).sort((a, b) => b.x ** 2 + b.y ** 2 - (a.x ** 2 + a.y ** 2));
}
const bohrRender: Render = (s, W, H, pal) => {
  const d = bohrDefaults;
  const protons = intVal(s.protons, 6, 0, 200), neutrons = intVal(s.neutrons, 6, 0, 200);
  let nucleusStyle = oneOf(s.nucleus, ["balls", "text", "blank"] as const, "balls");
  if (nucleusStyle === "balls" && protons + neutrons > 40) nucleusStyle = "text";
  const seed = intVal(s.seed, 1, 1, 999999);
  let electronsIn: number[] = [2, 4];
  if (Array.isArray(s.electrons) && s.electrons.length >= 1 && s.electrons.length <= 7) {
    const arr = list(s.electrons, 7).map((v) => (typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), 0, 32) : NaN));
    if (arr.every((v) => Number.isFinite(v))) electronsIn = arr as number[];
  } else if (typeof s.electrons === "string" && (/^\d+(-\d+)*$/).test(s.electrons.slice(0, 60))) {
    const arr = s.electrons.split("-").map(Number).slice(0, 7).map((v) => clamp(Math.round(v), 0, 32));
    if (arr.length) electronsIn = arr;
  }
  const placement = oneOf(s.placement, ["even", "paired"] as const, "even");
  const emptyRings = boolVal(s.emptyRings, false);
  const pColor = oneOf(s.protonColor, BOHR_COLORS, "red");
  const pSym = oneOf(s.protonSymbol, ["+", "p", "p+", ""] as const, "+");
  const nColor = oneOf(s.neutronColor, BOHR_COLORS, "gray");
  const nSym = oneOf(s.neutronSymbol, ["0", "n", "n0", ""] as const, "");
  const eColor = oneOf(s.electronColor, BOHR_COLORS, "blue");
  const eSym = oneOf(s.electronSymbol, ["-", "e", "e-", ""] as const, "");
  const gainedLost = boolVal(s.gainedLost, false);
  const gColor = oneOf(s.gainedColor, BOHR_COLORS, "green");
  const bracketsOn = boolVal(s.brackets, false);
  const keyOn = boolVal(s.key, false);
  const shellLabels = boolVal(s.shellLabels, false);
  const colorOf = (name: string) => seriesPaint(pal, Math.max(0, BOHR_COLORS.indexOf(name as (typeof BOHR_COLORS)[number])));
  const neutral = gainedLost && !emptyRings ? groundShells(protons) : undefined;
  const srcElectrons = emptyRings ? electronsIn.map(() => 0) : electronsIn;
  const nShells = Math.max(srcElectrons.length, neutral?.length ?? 0, 1);
  const places = Array.from({ length: nShells }, (_, i) => Math.max(srcElectrons[i] ?? 0, neutral?.[i] ?? 0));
  const ringR = (sh: number) => 70 + sh * 26;
  const side = 2 * (ringR(nShells - 1) + 12);
  const charge = protons - electronsIn.reduce((a, b) => a + b, 0);
  const showBrackets = bracketsOn && charge !== 0;
  const padL = showBrackets ? 4 : 0, padR = showBrackets ? 4 + 4 + Math.max(estW("3+", 18), estW(chargeTextOf(charge), 18)) : 0;
  const padT = showBrackets ? 15 : 0, padB = showBrackets ? 4 : 0;
  type Dot2 = { x: number; y: number; r: number; comp: string; change?: string };
  const ringsData: Array<{ radius: number; electrons: Dot2[]; shell: number }> = places.map((cnt, shell) => {
    const radius = ringR(shell);
    const withSym = !!eSym;
    const baseR = withSym ? 8 : 4.5;
    const rE = cnt < 2 ? baseR : Math.round(Math.min(baseR, (0.42 * 2 * Math.PI * radius) / cnt) * 1000) / 1000;
    let angles: number[];
    const TOP = -90, COMPASS = [TOP, 0, 90, 180];
    if (placement === "even" || cnt > 8) angles = Array.from({ length: cnt }, (_, k) => TOP + (k * 360) / Math.max(1, cnt));
    else {
      const half = ((1.4 * rE) / radius) * (180 / Math.PI);
      angles = shell === 0 && cnt === 2 ? [TOP - half, TOP + half] : Array.from({ length: cnt }, (_, k) => { const cc = k % 4; return cc + 4 >= cnt ? COMPASS[cc] : COMPASS[cc] + (k < 4 ? -half : half); });
    }
    const countHere = srcElectrons[shell] ?? 0;
    const kept = neutral ? Math.min(countHere, neutral[shell] ?? 0) : countHere;
    const dots: Dot2[] = angles.map((a, k) => {
      const rad = (a * Math.PI) / 180;
      const change = neutral ? (k >= countHere ? "lost" : k >= kept ? "gained" : undefined) : undefined;
      return { x: Math.round(radius * Math.cos(rad) * 1000) / 1000, y: Math.round(radius * Math.sin(rad) * 1000) / 1000, r: rE, comp: "electron", ...(change ? { change } : {}) };
    });
    return { radius, electrons: dots, shell };
  });
  const balls = nucleusStyle === "balls" ? nucleusBalls(protons, neutrons, seed) : [];
  const components: Array<{ comp: string; r: number; change?: string }> = [];
  if (keyOn) {
    if (nucleusStyle === "balls") components.push({ comp: "proton", r: 7 }, { comp: "neutron", r: 7 });
    if (!emptyRings) components.push({ comp: "electron", r: eSym ? 8 : 4.5 });
    if (ringsData.some((r) => r.electrons.some((e) => e.change === "gained"))) components.push({ comp: "electron", r: eSym ? 8 : 4.5, change: "gained" });
    if (ringsData.some((r) => r.electrons.some((e) => e.change === "lost"))) components.push({ comp: "electron", r: eSym ? 8 : 4.5, change: "lost" });
  }
  const keyW = components.length ? 12 + 2 * Math.max(...components.map((c) => c.r)) + 12 + Math.max(...components.map((c) => estW(c.change ? (c.change === "gained" ? "Gained electron" : "Lost electron") : c.comp === "proton" ? "Proton" : c.comp === "neutron" ? "Neutron" : "Electron", 14))) + 12 : 0;
  const keyH = components.length ? 12 + 20 + 10 + components.reduce((a, c) => a + Math.max(2 * c.r, 20) + 10, 0) : 0;
  const modelW = padL + side + padR, modelH = padT + side + padB;
  const iw = modelW + (components.length ? 24 + keyW : 0);
  const ih0 = Math.max(modelH, keyH);
  const { titleH, keyH: ansH } = frameHeights(s, d, []);
  void ansH;
  const ih = ih0 + titleH;
  const c = new Ctx(pal, W, H, iw, ih);
  const cx = padL + side / 2, cy = titleH + (ih0 - modelH) / 2 + padT + side / 2;
  const colorFor = (comp: string, change?: string) => change === "gained" ? colorOf(gColor) : comp === "proton" ? colorOf(pColor) : comp === "neutron" ? colorOf(nColor) : colorOf(eColor);
  const symFor = (comp: string) => (comp === "proton" ? ownGet(SYMBOL_DRAWN, pSym) : comp === "neutron" ? ownGet(SYMBOL_DRAWN, nSym) : ownGet(SYMBOL_DRAWN, eSym)) ?? "";
  const nameFor = (name: string) => (name);
  void nameFor;
  const drawDot = (dot: Dot2) => {
    const X = cx + dot.x, Y = cy + dot.y;
    if (dot.change === "lost") {
      const step = (2 * Math.PI * dot.r) / Math.max(4, Math.round((2 * Math.PI * dot.r) / 3.4));
      return c.circ(X, Y, dot.r, { fill: pal.mode === "print" ? "#ffffff" : "none", w: 1.2, dash: `${fmt(step * 0.6)} ${fmt(step * 0.4)}` });
    }
    const paint = colorFor(dot.comp, dot.change);
    const sym = symFor(dot.comp);
    let out = c.circ(X, Y, dot.r, { fill: paint, w: dot.comp === "electron" && !sym ? 1 : 1.2 });
    if (sym) {
      const colName = dot.change === "gained" ? gColor : dot.comp === "proton" ? pColor : dot.comp === "neutron" ? nColor : eColor;
      const tf = pal.mode === "print" || BOHR_DARK.has(colName) ? "#ffffff" : pal.ink;
      out += c.txt(X, Y + dot.r * 0.35, sym, { size: dot.r * ([...sym].length > 1 ? 1.15 : 1.5), paint: tf, weight: 700 });
    }
    return out;
  };
  let out = "";
  for (const ring of ringsData) out += c.circ(cx, cy, ring.radius, { fill: "none", w: 1.5 });
  if (shellLabels) {
    for (const ring of ringsData) {
      const label = `n = ${ring.shell + 1}`;
      // place in widest gap near lower-left (135°), simplified from upstream labelAngle
      const angs = ring.electrons.map((e) => ((Math.atan2(e.y, e.x) * 180) / Math.PI + 360) % 360).sort((a, b) => a - b);
      let bestA = 135;
      if (angs.length) {
        let bestScore = -1;
        for (let cand = 0; cand < 360; cand += 5) {
          const dmin = Math.min(...angs.map((a) => { const dd = Math.abs(((cand - a) % 360 + 540) % 360 - 180); return dd; }));
          const near135 = 180 - Math.abs(((cand - 135) % 360 + 540) % 360 - 180);
          const score = dmin + near135 * 0.25;
          if (score > bestScore) { bestScore = score; bestA = cand; }
        }
      }
      const rad = (bestA * Math.PI) / 180;
      const lx = cx + ring.radius * Math.cos(rad), ly = cy + ring.radius * Math.sin(rad);
      const wdt = estW(label, 12) + 6;
      out += c.rect(lx - wdt / 2, ly - 8, wdt, 16, { fill: pal.mode === "print" ? "#ffffff" : "none", paint: "none", sw: 0 });
      out += c.txt(lx, ly + 4, label, { size: 12 });
    }
  }
  if (nucleusStyle === "balls") {
    for (const b of balls) out += drawDot({ x: b.x, y: b.y, r: b.r, comp: b.component });
  } else {
    out += c.circ(cx, cy, 40, { fill: pal.ink, fillOpacity: 0.08, w: 1.5 });
    if (nucleusStyle === "text") {
      out += c.txt(cx, cy - 4, `${protons} p⁺`, { size: 16, weight: 700 });
      out += c.txt(cx, cy + 16, `${neutrons} n⁰`, { size: 16, weight: 700 });
    }
  }
  for (const ring of ringsData) for (const e of ring.electrons) out += drawDot(e);
  if (showBrackets) {
    const halfSide = side / 2 + 3;
    const x1 = cx - halfSide, x2 = cx + halfSide, y1 = cy - halfSide, y2 = cy + halfSide;
    out += c.path(`M ${fmt(c.X(x1 + 8))} ${fmt(c.Y(y1))} H ${fmt(c.X(x1))} V ${fmt(c.Y(y2))} H ${fmt(c.X(x1 + 8))} M ${fmt(c.X(x2 - 8))} ${fmt(c.Y(y1))} H ${fmt(c.X(x2))} V ${fmt(c.Y(y2))} H ${fmt(c.X(x2 - 8))}`, { w: 1.8 });
    out += c.txt(x2 + 4, y1 + 7, chargeTextOf(charge), { size: 18, anchor: "start" });
  }
  if (keyOn && components.length) {
    const kx = modelW + 24, ky = titleH + (ih0 - keyH) / 2;
    out += c.rect(kx + 0.75, ky + 0.75, keyW - 1.5, keyH - 1.5, { sw: 1.5 });
    out += c.txt(kx + 12, ky + 22, "Key", { size: 17, anchor: "start", weight: 700 });
    let yy = ky + 32 + 10;
    const drawW = 2 * Math.max(...components.map((cc) => cc.r));
    for (const comp of components) {
      const lineH = Math.max(2 * comp.r, 20);
      const nm = comp.change ? (comp.change === "gained" ? "Gained electron" : "Lost electron") : comp.comp === "proton" ? "Proton" : comp.comp === "neutron" ? "Neutron" : "Electron";
      // drawDot places at (cx + x, cy + y), so pass key coords relative to the model centre.
      out += drawDot({ x: kx + 12 + drawW / 2 - cx, y: ky + yy + lineH / 2 - cy, r: comp.r, comp: comp.comp, ...(comp.change ? { change: comp.change } : {}) });
      out += c.txt(kx + 12 + drawW + 12, ky + yy + lineH / 2 + 5, nm, { size: 16, anchor: "start" });
      yy += lineH + 10;
    }
  }
  out += drawFrame(c, s, d, [], iw, ih);
  return out;
};

// ================= Nuclide Notation =================
const PARTICLE_INFO: Record<string, { name: string; what: string; mass: number; z: number; zText: string; symbols: string[] }> = {
  alpha: { name: "Alpha particle", what: "a helium-4 nucleus", mass: 4, z: 2, zText: "2", symbols: ["He", "alpha"] },
  beta: { name: "Beta particle", what: "an electron", mass: 0, z: -1, zText: "−1", symbols: ["e", "beta"] },
  positron: { name: "Positron", what: "a positive electron", mass: 0, z: 1, zText: "+1", symbols: ["e", "beta"] },
  neutron: { name: "Neutron", what: "", mass: 1, z: 0, zText: "0", symbols: ["n"] },
  proton: { name: "Proton", what: "a hydrogen-1 nucleus", mass: 1, z: 1, zText: "1", symbols: ["p", "H"] },
  gamma: { name: "Gamma ray", what: "a high-energy photon", mass: 0, z: 0, zText: "0", symbols: ["gamma"] },
};
const SYMBOL_TEXT: Record<string, string> = { He: "He", alpha: "α", e: "e", beta: "β", n: "n", p: "p", H: "H", gamma: "γ" };
const nuclideDefaults: Record<string, unknown> = {
  kind: "element", z: 6, mass: 12, charge: 0, symbol: "X", particle: "alpha", particleSymbol: "He",
  massPart: "shown", zPart: "shown", symbolPart: "shown", chargePart: "shown", blank: "box", notation: "symbol",
  hyphenName: "name", font: "sans", titleMode: "none", title: "", answerKey: false,
};
const nuclideRender: Render = (s, W, H, pal) => {
  const d = nuclideDefaults;
  const kind = oneOf(s.kind, ["element", "custom", "particle"] as const, "element");
  let z = intVal(s.z, 6, 0, 300);
  let mass = intVal(s.mass, 12, 0, 300);
  let charge = intVal(s.charge, 0, -8, 8);
  if (kind === "element") z = clamp(z, 1, 118);
  mass = Math.max(z, mass);
  charge = Math.min(z, charge);
  const customSym = strVal(s.symbol, "X", 3);
  const particle = oneOf(s.particle, ["alpha", "beta", "positron", "neutron", "proton", "gamma"] as const, "alpha");
  let pSym = oneOf(s.particleSymbol, ["He", "alpha", "e", "beta", "n", "p", "H", "gamma"] as const, "He");
  const pInfo = ownGet(PARTICLE_INFO, particle) ?? PARTICLE_INFO.alpha;
  if (!pInfo.symbols.includes(pSym)) pSym = pInfo.symbols[0] as typeof pSym;
  const SHOWS3 = ["shown", "blank", "off"] as const;
  const massPart = oneOf(s.massPart, SHOWS3, "shown"), zPart = oneOf(s.zPart, SHOWS3, "shown");
  const symbolPart = oneOf(s.symbolPart, SHOWS3, "shown"), chargePart = oneOf(s.chargePart, SHOWS3, "shown");
  const blankStyle = oneOf(s.blank, ["box", "line"] as const, "box");
  let notation = oneOf(s.notation, ["symbol", "hyphen", "both"] as const, "symbol");
  if (kind === "particle") notation = "symbol";
  const hyphenNameMode = oneOf(s.hyphenName, ["name", "symbol"] as const, "name");
  const font = oneOf(s.font, ["sans", "serif"] as const, "sans");
  const family = font === "serif" ? "Times New Roman, Times, serif" : "Arial, Helvetica, sans-serif";
  const values = kind === "particle"
    ? { mass: String(pInfo.mass), z: pInfo.zText, symbol: ownGet(SYMBOL_TEXT, pSym) ?? pSym, charge: "" }
    : { mass: String(mass), z: String(z), symbol: kind === "element" ? (elementByZ(z)?.symbol ?? "") : customSym.trim(), charge: chargeTextOf(charge) };
  const posUsed = (pos: string) => {
    if (kind === "particle" && pos === "charge") return false;
    if (notation === "hyphen") return pos === "mass" || pos === "symbol";
    return true;
  };
  type PartVal = { text: string } | "blank" | null;
  const partOf = (show: string, value: string): PartVal => (show === "off" ? null : show === "blank" ? "blank" : value ? { text: value } : null);
  const parts = {
    mass: posUsed("mass") ? partOf(massPart, values.mass) : null,
    z: posUsed("z") ? partOf(zPart, values.z) : null,
    symbol: posUsed("symbol") ? partOf(symbolPart, values.symbol) : null,
    charge: posUsed("charge") ? partOf(chargePart, values.charge) : null,
  };
  const hyphenNameOf = () => {
    const el = kind === "element" ? elementByZ(z) : undefined;
    return el && hyphenNameMode === "name" ? el.name.toLowerCase() : values.symbol;
  };
  // Layout (simplified upstream layout.ts with estimated widths).
  const SIZE = 80, NUM = 0.5;
  const capH = font === "serif" ? 0.662 : 0.716;
  const nSize = NUM * SIZE;
  const widthOfPart = (p: PartVal, ts: number, blankW: number) => (p === null ? 0 : p === "blank" ? blankW * SIZE : estW(p.text, ts));
  function layoutNuclide(pt: typeof parts) {
    const pad = 0.03 * SIZE;
    const massBase = -capH * SIZE - 0.06 * SIZE + capH * nSize;
    const zBase = 0.1 * SIZE;
    const top = -capH * SIZE - 0.06 * SIZE - pad - 0.03 * SIZE;
    const baseline = -top;
    const colW = Math.max(widthOfPart(pt.mass, nSize, 0.7), widthOfPart(pt.z, nSize, 0.7));
    const symbolX = 0.03 * SIZE + colW + (colW ? 0.05 * SIZE : 0);
    const symbolW = widthOfPart(pt.symbol, SIZE, 1.0);
    const chargeW = widthOfPart(pt.charge, nSize, 0.55);
    const chargeX = symbolX + symbolW + (symbolW && chargeW ? 0.03 * SIZE : 0);
    // Return placement descriptors in layout coords (origin top-left).
    const place = (p: PartVal, xEnd: number, yOff: number, ts: number, blankW: number, anchor: "start" | "end") => {
      if (p === null) return undefined;
      if (p !== "blank") return { kind: "text" as const, text: p.text, x: xEnd, y: baseline + yOff, size: ts, anchor };
      const wdt = blankW * SIZE;
      return { kind: "blank" as const, x: anchor === "end" ? xEnd - wdt : xEnd, y: baseline + yOff - capH * ts - pad, width: wdt, height: capH * ts + 2 * pad };
    };
    return {
      width: chargeX + chargeW + 0.03 * SIZE, height: baseline + 0.24 * SIZE, baseline, symbolX,
      mass: place(pt.mass, symbolX - 0.05 * SIZE, massBase, nSize, 0.7, "end"),
      z: place(pt.z, symbolX - 0.05 * SIZE, zBase, nSize, 0.7, "end"),
      symbol: place(pt.symbol, symbolX, 0, SIZE, 1.0, "start"),
      charge: place(pt.charge, chargeX, massBase, nSize, 0.55, "start"),
    };
  }
  const showNuc = notation !== "hyphen";
  const lay = showNuc ? layoutNuclide(parts) : undefined;
  const hyphenPart = partOf(symbolPart, hyphenNameOf());
  const hyphenMass = partOf(massPart, String(kind === "particle" ? pInfo.mass : mass));
  const hyphenNamesWide = kind === "element" && hyphenNameMode === "name";
  // Hyphen single-string with blanks: build segments.
  type Seg = { text?: string; blank?: number };
  const hSegs: Seg[] = [];
  const pushSeg = (p: PartVal, bw: number) => { if (p === "blank") hSegs.push({ blank: bw }); else if (p) hSegs.push({ text: p.text }); };
  pushSeg(hyphenPart, hyphenNamesWide ? 3.4 : 1.4);
  if (hyphenPart && hyphenMass) hSegs.push({ text: "-" });
  pushSeg(hyphenMass, 1.6);
  const hSize0 = SIZE * (showNuc ? 0.36 : 0.7);
  const hyphenW = hSegs.reduce((a, sg) => a + (sg.blank != null ? sg.blank * hSize0 : estW(sg.text ?? "", hSize0)) + 2, 0) + 4;
  const hyphenH = showNuc ? hSize0 * 1.1 : hSize0 * 1.15;
  // Answer key lines (upstream figure.ts).
  const fullCharge = (ch: number) => (ch ? `${Math.abs(ch)}${ch > 0 ? "+" : "−"}` : "0");
  const nameLine = (() => {
    if (kind === "particle") { return pInfo.what ? `${pInfo.name}, ${pInfo.what}` : pInfo.name; }
    const el = elementByZ(z);
    const ion = (sym: string) => (charge ? ` ion, ${sym}${superscript(chargeTextOf(charge).replace("−", "-"))}` : " atom");
    const real = el ? `${el.name}-${mass}${ion(el.symbol)}` : "";
    if (kind === "element") return real || `X-${mass}`;
    const sym = customSym.trim() || "?";
    return el ? `${sym} is ${real.charAt(0).toLowerCase()}${real.slice(1)}` : `${sym}-${mass}${charge ? " ion" : ""}`;
  })();
  const countsLine = kind === "particle"
    ? `Mass number ${pInfo.mass}, atomic number (charge) ${pInfo.zText}`
    : `${z} proton${z === 1 ? "" : "s"}, ${mass - z} neutron${mass - z === 1 ? "" : "s"}, ${z - charge} electron${z - charge === 1 ? "" : "s"}`;
  const blankEntries: Array<[string, string]> = [];
  const POSN: Record<string, string> = { mass: "mass number", z: "atomic number", symbol: "symbol", charge: "charge" };
  const showsMap: Record<string, string> = { mass: massPart, z: zPart, symbol: symbolPart, charge: chargePart };
  for (const p of ["mass", "z", "symbol", "charge"] as const) {
    if (showsMap[p] !== "blank" || !posUsed(p)) continue;
    if (p === "charge") blankEntries.push([POSN.charge, fullCharge(charge)]);
    else if (p === "symbol" && notation === "hyphen") blankEntries.push([hyphenNameMode === "name" && kind === "element" ? "name" : "symbol", hyphenNameOf()]);
    else blankEntries.push([ownGet(POSN, p) ?? p, values[p]]);
  }
  const keyLines = [nameLine, countsLine, ...(blankEntries.length ? [`${blankEntries.length === 1 ? "Blank" : "Blanks"}: ${blankEntries.map(([a, b]) => `${a} ${b}`).join(", ")}`] : [])];
  const { titleH, keyH } = frameHeights(s, d, keyLines);
  const gapH = lay && notation === "both" ? 0.06 * SIZE : 0;
  const iw0 = Math.max(lay?.width ?? 0, notation !== "symbol" ? hyphenW : 0, 60);
  const ih0 = (lay?.height ?? 0) + gapH + (notation !== "symbol" ? hyphenH : 0);
  const iw = iw0, ih = ih0 + titleH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  const drawPlaced = (p: ReturnType<typeof layoutNuclide>["mass"] | undefined, ox: number, oy: number) => {
    if (!p) return "";
    if (p.kind === "text") return c.txt(ox + p.x, oy + p.y, p.text, { size: p.size, anchor: p.anchor, family });
    return blankStyle === "box" ? c.blankBox(ox + p.x, oy + p.y, p.width, p.height) : c.line(ox + p.x, oy + p.y + p.height, ox + p.x + p.width, oy + p.y + p.height, { w: 1.8 });
  };
  let out = "";
  if (lay) {
    const ox = (iw - lay.width) / 2, oy = titleH;
    out += drawPlaced(lay.mass, ox, oy);
    out += drawPlaced(lay.z, ox, oy);
    // symbol + charge as one text when both text (charge raised after symbol)
    if (lay.symbol?.kind === "text" && lay.charge?.kind === "text") {
      out += c.runTxt(ox + lay.symbol.x, oy + lay.symbol.y, [{ t: lay.symbol.text }, { t: lay.charge.text, sup: true }], { size: SIZE, family });
    } else {
      out += drawPlaced(lay.symbol, ox, oy);
      out += drawPlaced(lay.charge, ox, oy);
    }
  }
  if (notation !== "symbol") {
    const oy = titleH + (lay?.height ?? 0) + gapH;
    let hx = (iw - hyphenW) / 2;
    const baseY = oy + hSize0 * 0.8;
    for (const sg of hSegs) {
      if (sg.blank != null) {
        const wdt = sg.blank * hSize0;
        out += blankStyle === "box" ? c.blankBox(hx, baseY - hSize0 * 0.72, wdt, hSize0 * 0.8) : c.line(hx, baseY + 4, hx + wdt, baseY + 4, { w: 1.5 });
        hx += wdt;
      } else {
        out += c.txt(hx, baseY, sg.text ?? "", { size: hSize0, anchor: "start", family });
        hx += estW(sg.text ?? "", hSize0);
      }
    }
  }
  out += drawFrame(c, s, d, keyLines, iw, ih - keyH);
  return out;
};
// ================= Lewis Structures =================
type LEl = { symbol: string; valence: number; period: number; en: number; ionic?: boolean };
const LEWIS_TABLE: Array<[string, number, number, number, boolean?]> = [
  ["H", 1, 1, 2.2], ["He", 2, 1, Infinity], ["Li", 1, 2, 0.98, true], ["Be", 2, 2, 1.57], ["B", 3, 2, 2.04], ["C", 4, 2, 2.55], ["N", 5, 2, 3.04], ["O", 6, 2, 3.44], ["F", 7, 2, 3.98], ["Ne", 8, 2, Infinity],
  ["Na", 1, 3, 0.93, true], ["Mg", 2, 3, 1.31, true], ["Al", 3, 3, 1.61], ["Si", 4, 3, 1.9], ["P", 5, 3, 2.19], ["S", 6, 3, 2.58], ["Cl", 7, 3, 3.16], ["Ar", 8, 3, Infinity],
  ["K", 1, 4, 0.82, true], ["Ca", 2, 4, 1.0, true], ["Ga", 3, 4, 1.81], ["Ge", 4, 4, 2.01], ["As", 5, 4, 2.18], ["Se", 6, 4, 2.55], ["Br", 7, 4, 2.96], ["Kr", 8, 4, 3.0],
  ["Rb", 1, 5, 0.82, true], ["Sr", 2, 5, 0.95, true], ["In", 3, 5, 1.78], ["Sn", 4, 5, 1.96], ["Sb", 5, 5, 2.05], ["Te", 6, 5, 2.1], ["I", 7, 5, 2.66], ["Xe", 8, 5, 2.6],
];
const LEWIS_ELEMENTS = new Map<string, LEl>(LEWIS_TABLE.map(([symbol, valence, period, en, ionic]) => [symbol, { symbol, valence, period, en, ...(ionic ? { ionic: true } : {}) }]));
const TRANSITION = new Set("Sc Ti V Cr Mn Fe Co Ni Cu Zn Y Zr Nb Mo Tc Ru Rh Pd Ag Cd La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Ac Th Pa U".split(" "));
const UNDRAWN_SET = new Set("Cs Ba Fr Ra Tl Pb Bi Po At Rn".split(" "));
const HALOGENS = new Set(["F", "Cl", "Br", "I"]);
const octetOf = (sym: string) => (sym === "H" || sym === "He" ? 2 : 8);
const canExpand = (sym: string) => (LEWIS_ELEMENTS.get(sym)?.period ?? 0) >= 3;
type FormulaT = { atoms: string[]; tokens: Array<{ symbol: string; count: number }>; charge: number; written: string; composition: string };
function plainFormula(text: string) {
  let out = ""; let sup = false;
  for (const ch of text.replace(/[−–]/g, "-")) {
    const sub = SUBS.indexOf(ch), sp = SUPS.indexOf(ch);
    const sign = ch === "⁺" ? "+" : ch === "⁻" ? "-" : "";
    if (sp >= 0 || sign) { out += (sup ? "" : "^") + (sign || String(sp)); sup = true; continue; }
    sup = false; out += sub >= 0 ? String(sub) : ch;
  }
  return out;
}
const CHARGE_PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => [string, string]]> = [
  [/\(\s*(\d*)\s*([+-])\s*\)$/, (m) => [m[1], m[2]]],
  [/\(\s*([+-])\s*(\d*)\s*\)$/, (m) => [m[2], m[1]]],
  [/(?:\^|\s)\s*(\d*)\s*([+-])$/, (m) => [m[1], m[2]]],
  [/(?:\^|\s)\s*([+-])\s*(\d+)$/, (m) => [m[2], m[1]]],
  [/([+-])$/, (m) => ["", m[1]]],
];
function splitChargeLewis(text: string): [string, number] {
  for (const [pat, parts] of CHARGE_PATTERNS) {
    const m = text.match(pat); if (!m) continue;
    const [digits, sign] = parts(m);
    const size = digits ? Number(digits) : 1;
    return [text.slice(0, m.index), sign === "-" ? -size : size];
  }
  return [text, 0];
}
const ionMeantOf = (tokens: FormulaT["tokens"], charge: number) => {
  if (tokens.length !== 1 || tokens[0].count < 2 || Math.abs(charge) !== 1) return undefined;
  const { symbol, count } = tokens[0];
  const script = toScript(String(count * charge < 0 ? count : count), SUPS);
  void script;
  const cs = toScript(String(count), SUPS) + (charge < 0 ? "⁻" : "⁺");
  return { name: symbol + cs, typed: `${symbol} ${count}${charge < 0 ? "-" : "+"}` };
};
function parseFormulaLewis(typed: string): { ok: true; formula: FormulaT } | { ok: false; message: string } {
  const fail = (message: string) => ({ ok: false as const, message });
  const [before, charge] = splitChargeLewis(plainFormula(typed).trim());
  const body = before.replace(/\s+/g, "");
  if (!body) return fail("Type a formula, like H2O or SO4 2-.");
  if (/^[a-z]/.test(body)) return fail("Start each element with a capital letter, like CO2.");
  if (!/^([A-Z][a-z]?\d*)+$/.test(body)) return fail(`Lewis Structures can't read "${typed.trim()}". Type a formula like H2O or SO4 2-.`);
  const tokens: FormulaT["tokens"] = [];
  for (const [, symbol, digits] of body.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    if (TRANSITION.has(symbol)) return fail(`Lewis Structures doesn't draw transition metals like ${symbol}.`);
    if (UNDRAWN_SET.has(symbol)) return fail(`Lewis Structures doesn't draw ${symbol}.`);
    if (!LEWIS_ELEMENTS.has(symbol)) return fail(`"${symbol}" isn't an element. Check the capital letters.`);
    const count = digits ? Number(digits) : 1;
    if (count < 1) return fail(`"${symbol}${digits}" needs a count of at least 1.`);
    tokens.push({ symbol, count });
  }
  const totalAtoms = tokens.reduce((a, t) => a + Math.min(t.count, 60), 0);
  if (totalAtoms > 60) return fail("That's too many atoms for a Lewis structure.");
  const atoms = tokens.flatMap((t) => Array<string>(Math.min(t.count, 60)).fill(t.symbol));
  const ionicTok = tokens.find((t) => LEWIS_ELEMENTS.get(t.symbol)?.ionic);
  if (ionicTok && atoms.length > 1) {
    const meant = ionMeantOf(tokens, charge);
    if (meant) return fail(`${typed.trim()} is ${atoms.length} ${ionicTok.symbol} atoms. For the ${meant.name} ion, type ${meant.typed}.`);
    return fail(`${ionicTok.symbol} forms ionic compounds, which Lewis Structures doesn't draw.`);
  }
  const counts = new Map<string, number>();
  for (const a of atoms) counts.set(a, (counts.get(a) ?? 0) + 1);
  const composition = [...counts].sort(([a], [b]) => (a < b ? -1 : 1)).map(([sym, n]) => `${sym}${n}`).join("") + `q${charge}`;
  const written = body + (charge ? ` ${Math.abs(charge) === 1 ? "" : Math.abs(charge)}${charge < 0 ? "-" : "+"}` : "");
  return { ok: true, formula: { atoms, tokens, charge, written, composition } };
}
const lewisFormulaText = (f: FormulaT) => {
  const body = f.tokens.map((t) => t.symbol + (t.count > 1 ? toScript(String(t.count), SUBS) : "")).join("");
  const cs = toScript(chargeTextOf(f.charge).replace(/\D/g, ""), SUPS) + (f.charge < 0 ? "⁻" : f.charge > 0 ? "⁺" : "");
  return body + cs;
};
type LStruct = { atoms: Array<{ element: string; x: number; y: number; lone: number; label?: number }>; bonds: Array<{ a: number; b: number; order: number }>; charge: number; brackets?: boolean; chargeLabel?: number };
const bondSumOf = (st: LStruct, i: number) => st.bonds.reduce((n, b) => n + (b.a === i || b.b === i ? b.order : 0), 0);
const formalChargeOf = (st: LStruct, i: number) => (LEWIS_ELEMENTS.get(st.atoms[i].element)?.valence ?? 0) - st.atoms[i].lone - bondSumOf(st, i);
const neighboursOf = (st: LStruct, i: number) => st.bonds.filter((b) => b.order > 0 && (b.a === i || b.b === i)).map((b) => (b.a === i ? b.b : b.a));
type Skeleton = { atoms: string[]; bonds: Array<[number, number]>; charge: number; central?: number };
function findCentral(f: FormulaT): { ok: true; central: number } | { ok: false; reason: string } {
  const atoms = f.atoms;
  const en = (s: string) => LEWIS_ELEMENTS.get(s)?.en ?? 0;
  if (atoms.length === 1) return { ok: true, central: 0 };
  if (atoms.length === 2) {
    const [a, b] = atoms;
    if (a === "H") return { ok: true, central: b === "H" ? 0 : 1 };
    return { ok: true, central: b !== "H" && en(b) < en(a) ? 1 : 0 };
  }
  if (new Set(atoms).size === 1) return atoms.length === 3 ? { ok: true, central: 1 } : { ok: false, reason: "several" };
  const count = (sym: string) => atoms.filter((a) => a === sym).length;
  let central = -1;
  atoms.forEach((a, i) => { if (a === "H" || count(a) !== 1) return; if (central < 0 || en(a) < en(atoms[central])) central = i; });
  if (central < 0) return { ok: false, reason: "several" };
  if (f.tokens[0].symbol === "H" && atoms.includes("O") && !["O", "C"].includes(atoms[central])) return { ok: false, reason: "acid" };
  return { ok: true, central };
}
function correctStructures(sk: Skeleton, rule: string, strict = true): LStruct[] {
  const { atoms, bonds } = sk;
  const degree = atoms.map((_, i) => bonds.filter(([a, b]) => a === i || b === i).length);
  const inner = (i: number) => degree[i] >= 2 || i === sk.central;
  const env = (s: string) => LEWIS_ELEMENTS.get(s)?.en ?? 0;
  const total = atoms.reduce((n, a) => n + (LEWIS_ELEMENTS.get(a)?.valence ?? 0), 0) - sk.charge;
  if (atoms.length === 1) {
    const t = total;
    return t >= 0 && t <= octetOf(atoms[0]) ? [{ atoms: [{ element: atoms[0], x: 0, y: 0, lone: t }], bonds: [], charge: sk.charge }] : [];
  }
  let left = total - 2 * bonds.length;
  if (left < 0) return [];
  const lone = atoms.map(() => 0);
  const give = (i: number, need: number) => { const g = Math.max(0, Math.min(need, left)); lone[i] += g; left -= g; };
  const indexes = atoms.map((_, i) => i);
  const inners = indexes.filter(inner).sort((a, b) => env(atoms[b]) - env(atoms[a]));
  for (const i of indexes) if (!inner(i)) give(i, octetOf(atoms[i]) - 2 * degree[i]);
  for (const i of inners) give(i, octetOf(atoms[i]) - 2 * degree[i]);
  if (left > 0) {
    const roomy = inners.filter((i) => canExpand(atoms[i])).sort((a, b) => env(atoms[a]) - env(atoms[b]));
    lone[roomy[0] ?? sk.central ?? inners[0] ?? 0] += left;
  }
  type St = { orders: number[]; lone: number[] };
  const around = (s3: St, i: number) => s3.lone[i] + 2 * bonds.reduce((n, [a, b], k) => n + (a === i || b === i ? s3.orders[k] : 0), 0);
  const formal = (s3: St, i: number) => (LEWIS_ELEMENTS.get(atoms[i])?.valence ?? 0) - s3.lone[i] - (around(s3, i) - s3.lone[i]) / 2;
  const canGive = (s3: St, i: number) => atoms[i] !== "H" && s3.lone[i] >= 2 && !(HALOGENS.has(atoms[i]) && !inner(i));
  function explore(starts: St[], takes: (s3: St, taker: number, giver: number, k: number) => boolean): St[] {
    const seen = new Map<string, St>(); const stack = [...starts];
    while (stack.length && seen.size < 5000) {
      const cur = stack.pop()!;
      const key = cur.orders.join("") + "|" + cur.lone.join(",");
      if (seen.has(key)) continue;
      seen.set(key, cur);
      bonds.forEach(([a, b], k) => {
        for (const [taker, giver] of [[a, b], [b, a]] as Array<[number, number]>) {
          if (!canGive(cur, giver) || !takes(cur, taker, giver, k)) continue;
          const nxt = { orders: [...cur.orders], lone: [...cur.lone] };
          nxt.orders[k]++; nxt.lone[giver] -= 2; stack.push(nxt);
        }
      });
    }
    return [...seen.values()];
  }
  const start: St = { orders: bonds.map(() => 1), lone };
  const toOctet = explore([start], (s3, i, _g, k) => atoms[i] !== "H" && s3.orders[k] < 3 && around(s3, i) + 2 <= octetOf(atoms[i]));
  const short = (s3: St) => indexes.reduce((n, i) => n + Math.max(0, octetOf(atoms[i]) - around(s3, i)), 0);
  const fewestShort = Math.min(...toOctet.map(short));
  let candidates = toOctet.filter((s3) => short(s3) === fewestShort);
  if (rule === "fewest") {
    candidates = explore(candidates, (s3, i, giver, k) => inner(i) && canExpand(atoms[i]) && s3.orders[k] < 2 && around(s3, i) >= octetOf(atoms[i]) && formal(s3, i) > 0 && formal(s3, giver) < 0);
  }
  const charges = (s3: St) => indexes.reduce((n, i) => n + Math.abs(formal(s3, i)), 0);
  const past = (s3: St) => indexes.reduce((n, i) => n + Math.max(0, around(s3, i) - octetOf(atoms[i])), 0);
  const least = (lst: St[], score: (s3: St) => number) => { const best = Math.min(...lst.map(score)); return lst.filter((s3) => score(s3) === best); };
  const best = least(least(candidates, charges), past).sort((x, y) => (x.orders.join("") < y.orders.join("") ? 1 : -1));
  const isCorrect = (s3: St) => {
    let odd = total % 2;
    return indexes.every((i) => {
      const n = around(s3, i); const room = octetOf(atoms[i]);
      if (n > room) return canExpand(atoms[i]);
      if (n === room) return true;
      if (inner(i) && ["B", "Be", "Al"].includes(atoms[i])) return true;
      if (odd && n === room - 1) return odd-- > 0;
      return false;
    });
  };
  if (!best.length || (strict && !isCorrect(best[0]))) return [];
  return best.map((s3) => ({ atoms: atoms.map((element, i) => ({ element, x: 0, y: 0, lone: s3.lone[i] })), bonds: bonds.map(([a, b], k) => ({ a, b, order: s3.orders[k] })), charge: sk.charge }));
}
const BX = 0.2504, BY = 0.9681;
type ListedT = { id: string; names: string[]; formula: string; aliases?: string[]; atoms: Array<[string, number, number]>; shaped?: Array<[number, number]>; bonds: Array<[number, number]>; charge?: number };
const LISTED: ListedT[] = [
  { id: "ethane", names: ["ethane"], formula: "C2H6", aliases: ["CH3CH3", "H3CCH3"], atoms: [["C", 0, 0], ["C", 1, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["H", 2, 0], ["H", 1, -1], ["H", 1, 1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]] },
  { id: "ethene", names: ["ethene", "ethylene"], formula: "C2H4", aliases: ["CH2CH2", "H2CCH2"], atoms: [["C", 0, 0], ["C", 1, 0], ["H", -0.5, -0.866], ["H", -0.5, 0.866], ["H", 1.5, -0.866], ["H", 1.5, 0.866]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]] },
  { id: "ethyne", names: ["ethyne", "acetylene"], formula: "C2H2", aliases: ["HCCH"], atoms: [["C", 0, 0], ["C", 1, 0], ["H", -1, 0], ["H", 2, 0]], bonds: [[0, 1], [0, 2], [1, 3]] },
  { id: "methanol", names: ["methanol", "methyl alcohol"], formula: "CH3OH", aliases: ["CH4O"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["O", 1, 0], ["H", 2, 0]], shaped: [[0, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [1 + BX, BY]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5]] },
  { id: "ethanol", names: ["ethanol", "ethyl alcohol"], formula: "C2H5OH", aliases: ["CH3CH2OH"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["C", 1, 0], ["H", 1, -1], ["H", 1, 1], ["O", 2, 0], ["H", 3, 0]], shaped: [[0, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [1, -1], [1, 1], [2, 0], [2 + BX, BY]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [4, 6], [4, 7], [7, 8]] },
  { id: "dimethyl-ether", names: ["dimethyl ether", "methoxymethane"], formula: "CH3OCH3", aliases: ["H3COCH3"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["O", 1, 0], ["C", 2, 0], ["H", 3, 0], ["H", 2, -1], ["H", 2, 1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [5, 6], [5, 7], [5, 8]] },
  { id: "acetic-acid", names: ["acetic acid", "ethanoic acid"], formula: "CH3COOH", aliases: ["HC2H3O2", "CH3CO2H"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["C", 1, 0], ["O", 1, -1], ["O", 2, 0], ["H", 3, 0]], shaped: [[0, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [1.5, -0.866], [1.5, 0.866], [2.5, 0.866]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [4, 6], [6, 7]] },
  { id: "acetate", names: ["acetate", "ethanoate"], formula: "CH3COO-", aliases: ["C2H3O2-", "CH3CO2-"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["C", 1, 0], ["O", 1, -1], ["O", 2, 0]], shaped: [[0, 0], [-1, 0], [0, -1], [0, 1], [1, 0], [1.5, -0.866], [1.5, 0.866]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [4, 6]], charge: -1 },
  { id: "formic-acid", names: ["formic acid", "methanoic acid"], formula: "HCOOH", aliases: ["HCO2H", "CH2O2"], atoms: [["H", -1, 0], ["C", 0, 0], ["O", 0, -1], ["O", 1, 0], ["H", 2, 0]], shaped: [[-0.5, 0.866], [0, 0], [-0.5, -0.866], [1, 0], [1 + BX, BY]], bonds: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  { id: "methylamine", names: ["methylamine", "methanamine"], formula: "CH3NH2", aliases: ["CH5N"], atoms: [["C", 0, 0], ["H", -1, 0], ["H", 0, -1], ["H", 0, 1], ["N", 1, 0], ["H", 2, 0], ["H", 1, 1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [4, 6]] },
  { id: "hydrazine", names: ["hydrazine"], formula: "N2H4", aliases: ["H2NNH2"], atoms: [["N", 0, 0], ["N", 1, 0], ["H", -1, 0], ["H", 0, 1], ["H", 2, 0], ["H", 1, 1]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]] },
  { id: "hydrogen-peroxide", names: ["hydrogen peroxide"], formula: "H2O2", aliases: ["HOOH"], atoms: [["H", -1, 0], ["H", 2, 0], ["O", 0, 0], ["O", 1, 0]], shaped: [[-BX, BY], [1 + BX, -BY], [0, 0], [1, 0]], bonds: [[0, 2], [2, 3], [3, 1]] },
  { id: "nitrous-oxide", names: ["nitrous oxide", "dinitrogen monoxide"], formula: "N2O", aliases: ["NNO"], atoms: [["N", 0, 0], ["N", 1, 0], ["O", 2, 0]], bonds: [[0, 1], [1, 2]] },
  { id: "hypochlorous-acid", names: ["hypochlorous acid"], formula: "HOCl", aliases: ["HClO"], atoms: [["H", -1, 0], ["O", 0, 0], ["Cl", 1, 0]], shaped: [[-BX, BY], [0, 0], [1, 0]], bonds: [[0, 1], [1, 2]] },
  { id: "nitrous-acid", names: ["nitrous acid"], formula: "HNO2", aliases: ["HONO"], atoms: [["H", -1, 0], ["N", 1, 0], ["O", 0, 0], ["O", 2, 0]], shaped: [[-BX, BY], [1, 0], [0, 0], [1.5, -0.866]], bonds: [[0, 2], [2, 1], [1, 3]] },
  { id: "nitric-acid", names: ["nitric acid"], formula: "HNO3", aliases: ["HONO2"], atoms: [["H", -1, 0], ["N", 1, 0], ["O", 0, 0], ["O", 2, 0], ["O", 1, -1]], shaped: [[-BX, BY], [1, 0], [0, 0], [1.5, 0.866], [1.5, -0.866]], bonds: [[0, 2], [2, 1], [1, 3], [1, 4]] },
  { id: "carbonic-acid", names: ["carbonic acid"], formula: "H2CO3", atoms: [["H", -2, 0], ["H", 2, 0], ["C", 0, 0], ["O", -1, 0], ["O", 1, 0], ["O", 0, -1]], bonds: [[0, 3], [1, 4], [2, 3], [2, 4], [2, 5]] },
  { id: "hydrogen-carbonate", names: ["hydrogen carbonate", "bicarbonate"], formula: "HCO3-", atoms: [["H", -2, 0], ["C", 0, 0], ["O", -1, 0], ["O", 1, 0], ["O", 0, -1]], bonds: [[0, 2], [1, 2], [1, 3], [1, 4]], charge: -1 },
  { id: "sulfuric-acid", names: ["sulfuric acid"], formula: "H2SO4", atoms: [["H", -2, 0], ["H", 2, 0], ["S", 0, 0], ["O", -1, 0], ["O", 1, 0], ["O", 0, -1], ["O", 0, 1]], bonds: [[0, 3], [1, 4], [2, 3], [2, 4], [2, 5], [2, 6]] },
  { id: "phosphoric-acid", names: ["phosphoric acid"], formula: "H3PO4", atoms: [["H", -2, 0], ["H", 2, 0], ["H", 0, 2], ["P", 0, 0], ["O", -1, 0], ["O", 1, 0], ["O", 0, 1], ["O", 0, -1]], bonds: [[0, 4], [1, 5], [2, 6], [3, 4], [3, 5], [3, 6], [3, 7]] },
  { id: "perchloric-acid", names: ["perchloric acid"], formula: "HClO4", atoms: [["H", -2, 0], ["Cl", 0, 0], ["O", -1, 0], ["O", 1, 0], ["O", 0, -1], ["O", 0, 1]], bonds: [[0, 2], [1, 2], [1, 3], [1, 4], [1, 5]] },
];
const LISTED_FORMULA = new Map<string, { formula: FormulaT; written: string[] }>();
for (const l of LISTED) {
  const rd = (t: string) => { const p = parseFormulaLewis(t); return p.ok ? p.formula : undefined; };
  const f = rd(l.formula);
  if (f) LISTED_FORMULA.set(l.id, { formula: f, written: [l.formula, ...(l.aliases ?? [])].map((t) => rd(t)?.written ?? "").filter(Boolean) });
}
function flatDirections(n: number): number[] {
  if (n === 2) return [180, 0];
  if (n === 3) return [180, 0, 90];
  if (n === 4) return [180, 0, 270, 90];
  return Array.from({ length: n }, (_, i) => 270 + (360 / Math.max(1, n)) * i);
}
const SHAPED_DIRS: Record<string, number[]> = {
  "2,2": [180, 0], "2,3": [150, 30], "2,4": [142.25, 37.75], "2,5": [180, 0], "3,3": [270, 150, 30], "3,4": [145, 35, 90],
  "3,5": [270, 90, 180], "4,4": [180, 0, 270, 90], "4,5": [270, 90, 150, 210], "4,6": [180, 0, 270, 90],
  "5,5": [270, 90, 180, 330, 30], "5,6": [270, 180, 0, 135, 45], "6,6": [270, 90, 180, 0, 225, 45],
};
const groupsOfLone = (lone: number) => Math.ceil(Math.max(0, lone) / 2);
function placeStar(st: LStruct, central: number, shape: string): LStruct {
  const outers = st.atoms.map((_, i) => i).filter((i) => i !== central);
  let directions: number[];
  if (outers.length === 1) directions = [outers[0] > central ? 0 : 180];
  else {
    const domains = outers.length + groupsOfLone(st.atoms[central]?.lone ?? 0);
    directions = (shape === "shaped" && SHAPED_DIRS[`${outers.length},${domains}`]) || flatDirections(outers.length);
  }
  // shortcut: like atoms grouped side by side by first occurrence (upstream tries every order)
  const firstIdx = new Map<string, number>();
  outers.forEach((oi, k) => { const el = st.atoms[oi].element; if (!firstIdx.has(el)) firstIdx.set(el, k); });
  const order = outers.map((_, k) => k).sort((a, b) => (firstIdx.get(st.atoms[outers[a]].element) ?? 0) - (firstIdx.get(st.atoms[outers[b]].element) ?? 0) || a - b);
  const given = [...directions];
  const assigned = new Array<number>(outers.length);
  order.forEach((k, j) => { assigned[k] = given[j]; });
  const rad = (d: number) => (d * Math.PI) / 180;
  const rnd = (v: number) => Math.round(v * 1e6) / 1e6;
  const atoms = st.atoms.map((a) => ({ ...a, x: 0, y: 0 }));
  outers.forEach((oi, k) => { atoms[oi].x = rnd(Math.cos(rad(assigned[k]))); atoms[oi].y = rnd(Math.sin(rad(assigned[k]))); });
  return { ...st, atoms };
}
type ResolvedL = { ok: true; formula: FormulaT; name: string; listed?: ListedT; choices: ListedT[]; central?: number; correct: LStruct[] } | { ok: false; message: string };
function resolveLewis(typedIn: string, which: string, rule: string, shape: string): ResolvedL {
  const typed = typedIn.slice(0, 40);
  const byName = LISTED.find((l) => l.names.includes(typed.trim().toLowerCase()));
  const parsed = byName ? { ok: true as const, formula: LISTED_FORMULA.get(byName.id)!.formula } : parseFormulaLewis(typed);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const f = parsed.formula;
  const exact = byName ?? LISTED.find((l) => LISTED_FORMULA.get(l.id)?.written.includes(f.written));
  const sharing = exact ? [] : LISTED.filter((l) => LISTED_FORMULA.get(l.id)?.formula.composition === f.composition);
  const listed = exact ?? sharing.find((l) => l.id === which) ?? sharing[0];
  const placeListed = (st: LStruct, l: ListedT): LStruct => {
    const pos = shape === "shaped" && l.shaped ? l.shaped : l.atoms.map((a) => [a[1], a[2]] as [number, number]);
    return { ...st, atoms: st.atoms.map((a, i) => ({ ...a, x: pos[i]?.[0] ?? 0, y: pos[i]?.[1] ?? 0 })) };
  };
  if (listed) {
    const lf = LISTED_FORMULA.get(listed.id)!.formula;
    const skel: Skeleton = { atoms: listed.atoms.map((a) => a[0]), bonds: listed.bonds, charge: listed.charge ?? 0 };
    const correct = correctStructures(skel, rule).map((s3) => placeListed(s3, listed));
    return { ok: true, formula: lf, name: lewisFormulaText(lf), listed, choices: sharing.length > 1 ? sharing : [], correct };
  }
  const name = lewisFormulaText(f);
  const centralRes = findCentral(f);
  if (!centralRes.ok) return { ok: false, message: centralRes.reason === "acid" ? `In acids like ${name}, H bonds to O, and ${name} isn't in the list yet.` : `${name} has more than one central atom, and it isn't in the list yet.` };
  const skel: Skeleton = { atoms: f.atoms, bonds: f.atoms.flatMap((_, i) => (i === centralRes.central ? [] : [[centralRes.central, i] as [number, number]])), charge: f.charge, central: centralRes.central };
  const built = correctStructures(skel, rule);
  if (!built.length) return { ok: false, message: f.atoms.length === 1 ? `${name} can't take its charge.` : `${name} can't be drawn as a correct Lewis structure with one central atom.` };
  const first = placeStar(built[0], centralRes.central, shape);
  const correct = built.map((s3) => ({ ...s3, atoms: s3.atoms.map((a, i) => ({ ...a, x: first.atoms[i].x, y: first.atoms[i].y })) }));
  return { ok: true, formula: f, name, choices: [], central: centralRes.central, correct };
}
// Changes (upstream changes.ts, string or array forms).
type LChange = { kind: string; bond?: number; atom?: number; order?: number; lone?: number; label?: number; on?: boolean };
function tidyChangesL(listIn: unknown[]): LChange[] {
  const byTarget = new Map<string, LChange>();
  const whole = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;
  for (const item of listIn.slice(0, 512)) {
    if (!isObj(item)) continue;
    const c = item as Record<string, unknown>;
    let ch: LChange | undefined, tgt = "";
    if (c.kind === "bond" && whole(c.bond, 0, 99) && whole(c.order, 0, 3)) { ch = { kind: "bond", bond: c.bond as number, order: c.order as number }; tgt = `b${c.bond}`; }
    else if (c.kind === "lone" && whole(c.atom, 0, 99) && whole(c.lone, 0, 8)) { ch = { kind: "lone", atom: c.atom as number, lone: c.lone as number }; tgt = `l${c.atom}`; }
    else if (c.kind === "label" && whole(c.atom, 0, 99) && whole(c.label, -4, 4)) { ch = { kind: "label", atom: c.atom as number, label: c.label as number }; tgt = `f${c.atom}`; }
    else if (c.kind === "brackets" && typeof c.on === "boolean") { ch = { kind: "brackets", on: c.on }; tgt = "k"; }
    else if (c.kind === "charge" && whole(c.label, -4, 4)) { ch = { kind: "charge", label: c.label as number }; tgt = "q"; }
    if (ch) byTarget.set(tgt, ch);
  }
  return [...byTarget.keys()].sort().map((k) => byTarget.get(k)!);
}
function parseChangesStr(text: string): LChange[] {
  const items = text.split(".").map((item) => {
    const m = item.match(/^([blfkq])(\d*)_(m?\d+)$/); if (!m) return undefined;
    const [, kind, index, value] = m;
    const i = index === "" ? NaN : Number(index);
    const n = /^m?\d+$/.test(value) ? (value[0] === "m" ? -Number(value.slice(1)) : Number(value)) : NaN;
    if (kind === "b") return { kind: "bond", bond: i, order: n };
    if (kind === "l") return { kind: "lone", atom: i, lone: n };
    if (kind === "f") return { kind: "label", atom: i, label: n };
    if (kind === "k") return index === "" && (n === 0 || n === 1) ? { kind: "brackets", on: n === 1 } : undefined;
    return index === "" ? { kind: "charge", label: n } : undefined;
  }).filter(Boolean) as unknown[];
  return tidyChangesL(items);
}
const changesOf = (v: unknown): LChange[] => {
  if (typeof v === "string") return parseChangesStr(v.slice(0, 1600));
  if (Array.isArray(v)) return tidyChangesL(v);
  return [];
};
function applyChangesL(base: LStruct, changes: LChange[]): LStruct {
  const st: LStruct = { ...base, atoms: base.atoms.map((a) => ({ ...a })), bonds: base.bonds.map((b) => ({ ...b })) };
  for (const c of changes) {
    if (c.kind === "bond" && c.bond != null && st.bonds[c.bond]) st.bonds[c.bond].order = c.order ?? 1;
    if (c.kind === "lone" && c.atom != null && st.atoms[c.atom]) st.atoms[c.atom].lone = c.lone ?? 0;
    if (c.kind === "brackets") st.brackets = !!c.on;
    if (c.kind === "charge") st.chargeLabel = c.label ?? 0;
  }
  for (const c of changes) if (c.kind === "label" && c.atom != null && st.atoms[c.atom] && c.label !== formalChargeOf(st, c.atom)) st.atoms[c.atom].label = c.label;
  return st;
}
// Lone-pair placement (shortcut: greedy widest-gap instead of upstream exhaustive search).
const dirTo = (st: LStruct, from: number, to: number) => { const a = st.atoms[from], b = st.atoms[to]; return ((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 360) % 360; };
const apartDeg = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function bondDirsOf(st: LStruct, i: number) { return st.bonds.filter((b) => b.a === i || b.b === i).map((b) => dirTo(st, i, b.a === i ? b.b : b.a)); }
function loneDirsOf(st: LStruct, i: number): number[] {
  const groups = groupsOfLone(st.atoms[i]?.lone ?? 0);
  if (!groups) return [];
  const taken = bondDirsOf(st, i);
  const SIDES = [0, 90, 180, 270];
  const onSide = (d: number) => SIDES.some((s3) => apartDeg(d, s3) < 1);
  const free = SIDES.filter((s3) => taken.every((t) => apartDeg(s3, t) >= 1));
  if (taken.every(onSide) && free.length >= groups) {
    // pick free sides maximizing spread (greedy)
    const picked: number[] = [];
    const cand = [...free];
    while (picked.length < groups && cand.length) {
      let best = cand[0], bestScore = -1;
      for (const cd of cand) {
        const score = Math.min(360, ...[...taken, ...picked].map((t) => apartDeg(cd, t)));
        if (score > bestScore) { bestScore = score; best = cd; }
      }
      picked.push(best); cand.splice(cand.indexOf(best), 1);
    }
    return picked;
  }
  const picked: number[] = [];
  for (let g = 0; g < groups; g++) {
    let best = 0, bestScore = -1;
    for (let cand = 0; cand < 360; cand += 15) {
      const near = Math.min(360, ...[...taken, ...picked].map((t) => apartDeg(cand, t)));
      const offSides = Math.min(cand % 90, 90 - (cand % 90));
      const score = near * 2 - offSides * 0.1 - picked.length * 0;
      if (score > bestScore) { bestScore = score; best = cand; }
    }
    picked.push(best);
  }
  return picked;
}
function electronGroupsOf(st: LStruct, i: number): Array<{ direction: number; electrons: number }> {
  const { element, lone } = st.atoms[i];
  if (st.bonds.some((b) => b.a === i || b.b === i)) {
    const dirs = loneDirsOf(st, i);
    return dirs.map((direction, g) => ({ direction, electrons: lone % 2 === 1 && g === dirs.length - 1 ? 1 : 2 }));
  }
  const FILL = [0, 180, 270, 90];
  const sides = FILL.map((direction) => ({ direction, electrons: 0 }));
  for (let e = 0; e < Math.min(lone, 8); e++) sides[octetOf(element) === 2 && e < 2 ? 0 : e % sides.length].electrons++;
  return sides.filter((g) => g.electrons);
}
function labelDirOf(st: LStruct, i: number, loneDirs: number[]) {
  const taken = [...bondDirsOf(st, i), ...loneDirs];
  const clearance = (d: number) => Math.min(360, ...taken.map((t) => apartDeg(d, t)));
  const opts = [315, 225, 45, 135, 270, 0, 180, 90];
  return opts.find((d) => clearance(d) >= 40) ?? opts.reduce((a, b) => (clearance(b) > clearance(a) ? b : a));
}
// Drawing geometry (port of drawing.ts, condensed).
const LWIDTHS: Record<string, number> = { A: 0.667, B: 0.667, C: 0.722, F: 0.611, G: 0.778, H: 0.722, I: 0.278, K: 0.667, L: 0.556, M: 0.833, N: 0.722, O: 0.778, P: 0.667, R: 0.722, S: 0.667, T: 0.611, X: 0.667, a: 0.556, b: 0.556, e: 0.556, g: 0.556, i: 0.222, l: 0.222, n: 0.556, o: 0.556, r: 0.333, s: 0.5, u: 0.556 };
const lTextW = (t: string, size: number) => [...t].reduce((w, ch) => w + (ownGet(LWIDTHS, ch) ?? 0.6), 0) * size;
function drawLewis(st: LStruct, opts: { bonds?: boolean; bondStyle?: string; electrons?: boolean; formalCharges?: boolean }) {
  const bondsOn = opts.bonds ?? true;
  const bondStyle = opts.bondStyle ?? "lines";
  const electronsOn = opts.electrons ?? true;
  const formalOn = opts.formalCharges ?? false;
  const FONT = 26, DOT_R = 2.6;
  const halfBox = (sym: string) => ({ w: lTextW(sym, FONT) / 2 + 1, h: FONT * 0.37 });
  const reach = (sym: string, direction: number) => {
    const { w, h } = halfBox(sym);
    const r = (direction * Math.PI) / 180, c = Math.abs(Math.cos(r)), s3 = Math.abs(Math.sin(r));
    return Math.min(c ? w / c : Infinity, s3 ? h / s3 : Infinity);
  };
  const unit = (d: number) => { const r = (d * Math.PI) / 180; return { x: Math.cos(r), y: Math.sin(r) }; };
  let spacing = 64;
  if (bondsOn && bondStyle === "dots") {
    const DOT_PAIRS = [[], [0], [-4.5, 4.5], [-8, 0, 8]];
    spacing = 40;
    for (const b of st.bonds) {
      const p = st.atoms[b.a], q = st.atoms[b.b];
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      const pairs = DOT_PAIRS[Math.min(3, Math.max(0, b.order))];
      if (!len || !pairs.length) continue;
      const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      const dotsW = 2 * Math.max(...pairs.map(Math.abs)) + 2 * DOT_R;
      spacing = Math.max(spacing, (reach(p.element, ang) + reach(q.element, ang + 180) + dotsW + 6) / len);
    }
  }
  const at = st.atoms.map((a) => ({ x: a.x * spacing, y: a.y * spacing }));
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const dots: Pt[] = [];
  const labels: Array<{ x: number; y: number; text: string }> = [];
  const MULTIPLE = [[], [0], [-3.5, 3.5], [-6.5, 0, 6.5]];
  const DOT_PAIRS2 = [[], [0], [-4.5, 4.5], [-8, 0, 8]];
  st.bonds.forEach((b) => {
    if (!bondsOn) return;
    const p = at[b.a], q = at[b.b];
    const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    const u = unit(ang);
    const from = reach(st.atoms[b.a].element, ang) + 4;
    const to = reach(st.atoms[b.b].element, ang + 180) + 4;
    const mid = { x: (p.x + q.x) / 2 + (u.x * (from - to)) / 2, y: (p.y + q.y) / 2 + (u.y * (from - to)) / 2 };
    const order = Math.min(3, Math.max(0, b.order));
    if (bondStyle === "dots") {
      for (const along of DOT_PAIRS2[order]) {
        const cc = { x: mid.x + u.x * along, y: mid.y + u.y * along };
        dots.push({ x: cc.x - u.y * 4.3, y: cc.y + u.x * 4.3 }, { x: cc.x + u.y * 4.3, y: cc.y - u.x * 4.3 });
      }
      return;
    }
    for (const off of MULTIPLE[order]) {
      const nx = -u.y * off, ny = u.x * off;
      lines.push({ x1: p.x + u.x * from + nx, y1: p.y + u.y * from + ny, x2: q.x - u.x * to + nx, y2: q.y - u.y * to + ny });
    }
  });
  st.atoms.forEach((a, i) => {
    const groups = electronsOn ? electronGroupsOf(st, i) : [];
    for (const g of groups) {
      const u = unit(g.direction);
      const alone = g.electrons === 1;
      const grp = (outD: number) => {
        const cc = { x: at[i].x + u.x * outD, y: at[i].y + u.y * outD };
        return alone ? [cc] : [{ x: cc.x - u.y * 4.3, y: cc.y + u.x * 4.3 }, { x: cc.x + u.y * 4.3, y: cc.y - u.x * 4.3 }];
      };
      const { w, h } = halfBox(a.element);
      const clear = (p: Pt) => Math.abs(p.x - at[i].x) >= w + DOT_R + 1 || Math.abs(p.y - at[i].y) >= h + DOT_R + 1;
      let outD = reach(a.element, g.direction) + 5.5;
      while (!grp(outD).every(clear) && outD < 40) outD += 0.5;
      dots.push(...grp(outD));
    }
    const charge = formalOn ? (a.label ?? formalChargeOf(st, i)) : 0;
    if (charge) {
      const ddir = labelDirOf(st, i, groups.map((g) => g.direction));
      const u = unit(ddir);
      const outD = reach(a.element, ddir) + (groups.length ? 14 : 9);
      labels.push({ x: at[i].x + u.x * outD, y: at[i].y + u.y * outD, text: signedOf(charge) });
    }
  });
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const cover = (x1: number, y1: number, x2: number, y2: number) => { left = Math.min(left, x1); top = Math.min(top, y1); right = Math.max(right, x2); bottom = Math.max(bottom, y2); };
  st.atoms.forEach((a, i) => { const hb = halfBox(a.element); cover(at[i].x - hb.w, at[i].y - hb.h, at[i].x + hb.w, at[i].y + hb.h); });
  for (const d0 of dots) cover(d0.x - DOT_R, d0.y - DOT_R, d0.x + DOT_R, d0.y + DOT_R);
  for (const l of labels) { const w = lTextW(l.text, 15) / 2; cover(l.x - w, l.y - 6, l.x + w, l.y + 6); }
  const hasBr = st.brackets ?? st.charge !== 0;
  let brackets: { x1: number; y1: number; x2: number; y2: number } | undefined;
  let chargePos: { x: number; y: number; text: string } | undefined;
  if (hasBr) { brackets = { x1: left - 9, y1: top - 7, x2: right + 9, y2: bottom + 7 }; cover(brackets.x1 - 1, brackets.y1 - 1, brackets.x2 + 1, brackets.y2 + 1); }
  const written = st.chargeLabel ?? st.charge;
  if (written) {
    const text = chargeTextOf(written);
    chargePos = { x: right + 3, y: top + 6.3, text };
    cover(right, top - 5.4, right + 3 + lTextW(text, 18), top);
  }
  const dx = -left, dy = -top;
  return {
    width: Math.max(10, right - left), height: Math.max(10, bottom - top),
    symbols: st.atoms.map((a, i) => ({ x: at[i].x + dx, y: at[i].y + dy, text: a.element })),
    lines: lines.map((l) => ({ x1: l.x1 + dx, y1: l.y1 + dy, x2: l.x2 + dx, y2: l.y2 + dy })),
    dots: dots.map((d0) => ({ x: d0.x + dx, y: d0.y + dy })),
    labels: labels.map((l) => ({ x: l.x + dx, y: l.y + dy, text: l.text })),
    brackets: brackets ? { x1: brackets.x1 + dx, y1: brackets.y1 + dy, x2: brackets.x2 + dx, y2: brackets.y2 + dy } : undefined,
    charge: chargePos ? { x: chargePos.x + dx, y: chargePos.y + dy, text: chargePos.text } : undefined,
  };
}
const lewisDefaults: Record<string, unknown> = {
  formula: "H2O", which: "", rule: "octet", resonance: "one", form: 1, shape: "flat", bondStyle: "lines",
  formalCharges: false, scaffold: "full", central: "", changes: "", titleMode: "none", title: "", answerKey: false,
};
const lewisRender: Render = (s, W, H, pal) => {
  const d = lewisDefaults;
  const formula = strVal(s.formula, "H2O", 40);
  const which = strVal(s.which, "", 40);
  const rule = oneOf(s.rule, ["octet", "fewest"] as const, "octet");
  const resonance = oneOf(s.resonance, ["one", "all"] as const, "one");
  const formN = intVal(s.form, 1, 1, 99);
  const shape = oneOf(s.shape, ["flat", "shaped"] as const, "flat");
  const bondStyle = oneOf(s.bondStyle, ["lines", "dots"] as const, "lines");
  let formalCharges = boolVal(s.formalCharges, false);
  let scaffold = oneOf(s.scaffold, ["full", "bonds", "skeleton"] as const, "full");
  const centralSel = strVal(s.central, "", 2);
  const changesAll = changesOf(s.changes);
  const resolved = resolveLewis(formula, which, rule, shape);
  const { titleH, keyH } = frameHeights(s, d, []);
  if (!resolved.ok || !resolved.correct.length) {
    const msg = resolved.ok ? "This formula can't be drawn yet." : resolved.message;
    const iw = Math.max(300, estW(formula, 26) + 40), ih = titleH + 120;
    const c = new Ctx(pal, W, H, iw, ih);
    let out = c.txt(iw / 2, titleH + 55, formula || "Lewis structure", { size: 26, weight: 700 });
    out += c.txt(iw / 2, titleH + 85, msg.slice(0, 400), { size: 14 });
    out += drawFrame(c, s, d, [], iw, ih);
    return out;
  }
  const forms = resolved.correct;
  if (forms[0].atoms.length === 1) {
    formalCharges = false;
    if (scaffold === "bonds") scaffold = "skeleton";
  }
  const form = forms[Math.min(formN, forms.length) - 1];
  let aroundStruct: LStruct | undefined;
  if (centralSel && resolved.central !== undefined && resolved.formula.atoms.length >= 3) {
    const choices = [...new Set(resolved.formula.atoms)].filter((a) => a !== resolved.formula.atoms[resolved.central!]);
    if (choices.includes(centralSel)) {
      const cenIdx = resolved.formula.atoms.indexOf(centralSel);
      const skel: Skeleton = { atoms: resolved.formula.atoms, bonds: resolved.formula.atoms.flatMap((_, i) => (i === cenIdx ? [] : [[cenIdx, i] as [number, number]])), charge: resolved.formula.charge, central: cenIdx };
      const rebuilt = correctStructures(skel, rule, false);
      if (rebuilt[0]) aroundStruct = placeStar(rebuilt[0], cenIdx, shape);
    }
  }
  const changes = formalCharges ? changesAll : changesAll.filter((c) => c.kind !== "label");
  const changed = changes.length > 0 || !!aroundStruct;
  const effScaffold = changed ? "full" as const : scaffold;
  const effResonance = changed ? "one" as const : resonance;
  const startStruct = aroundStruct ?? form;
  const shownList: LStruct[] = changed ? [applyChangesL(startStruct, changes)] : effResonance === "all" ? forms : [form];
  const drawOpts = effScaffold === "full" ? { bonds: true, bondStyle, electrons: true, formalCharges } : effScaffold === "bonds" ? { bonds: true, bondStyle, electrons: false, formalCharges: false } : { bonds: false, bondStyle, electrons: false, formalCharges: false };
  const drawings = shownList.map((st) => drawLewis(st, drawOpts));
  const gapX = 44;
  const totalW = drawings.reduce((a, dr) => a + dr.width, 0) + gapX * Math.max(0, drawings.length - 1);
  const maxH = Math.max(...drawings.map((dr) => dr.height), 40);
  const iw = Math.max(totalW, 80), ih = titleH + maxH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  let out = "";
  let ox = 0;
  drawings.forEach((dr, di) => {
    const oy = titleH + (maxH - dr.height) / 2;
    for (const l of dr.lines) out += c.line(ox + l.x1, oy + l.y1, ox + l.x2, oy + l.y2, { w: 2 });
    for (const dt of dr.dots) out += c.circ(ox + dt.x, oy + dt.y, 2.6, { fill: pal.ink, paint: "none", w: 0 });
    for (const sym of dr.symbols) out += c.txt(ox + sym.x, oy + sym.y + 9, sym.text, { size: 26 });
    for (const lb of dr.labels) out += c.txt(ox + lb.x, oy + lb.y + 5, lb.text, { size: 15 });
    if (dr.brackets) {
      const b = dr.brackets;
      out += c.path(`M ${fmt(c.X(ox + b.x1 + 9))} ${fmt(c.Y(oy + b.y1))} H ${fmt(c.X(ox + b.x1))} V ${fmt(c.Y(oy + b.y2))} H ${fmt(c.X(ox + b.x1 + 9))} M ${fmt(c.X(ox + b.x2 - 9))} ${fmt(c.Y(oy + b.y1))} H ${fmt(c.X(ox + b.x2))} V ${fmt(c.Y(oy + b.y2))} H ${fmt(c.X(ox + b.x2 - 9))}`, { w: 1.8 });
    }
    if (dr.charge) out += c.txt(ox + dr.charge.x, oy + dr.charge.y + 6, dr.charge.text, { size: 18, anchor: "start" });
    ox += dr.width;
    if (di < drawings.length - 1) {
      out += c.txt(ox + gapX / 2, titleH + maxH / 2 + 6, "↔", { size: 22 });
      ox += gapX;
    }
  });
  out += drawFrame(c, s, d, [], iw, ih - keyH);
  return out;
};
// ================= VSEPR Shapes =================
type Vec3 = [number, number, number];
const V_S3 = Math.sqrt(3) / 2, V_R2 = Math.SQRT1_2;
const V_TA: Vec3 = [0, -1, 0], V_TB: Vec3 = [-0.9428, 0.3333, 0], V_TC: Vec3 = [0.4714, 0.3333, 0.8165], V_TD: Vec3 = [0.4714, 0.3333, -0.8165];
const V_UP: Vec3 = [0, -1, 0], V_DOWN: Vec3 = [0, 1, 0], V_E1: Vec3 = [-1, 0, 0], V_E2: Vec3 = [0.5, 0, V_S3], V_E3: Vec3 = [0.5, 0, -V_S3];
const V_SQUARE: Vec3[] = [[V_R2, 0, V_R2], [-V_R2, 0, V_R2], [-V_R2, 0, -V_R2], [V_R2, 0, -V_R2]];
const vAllPairs = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (_, j) => [i, i + j + 1] as [number, number])).flat();
const vRoundSquare = (from: number) => [0, 1, 2, 3].map((i) => [from + i, from + ((i + 1) % 4)] as [number, number]);
type VSpec = { name: string; eg: string; atoms: Vec3[]; lone: Vec3[]; tilt: number; yaw?: number; angles: Array<{ ideal: number; squeezed: boolean; pairs: Array<[number, number]> }>; byEn?: boolean; apexOdd?: boolean };
const V_SPECS: Record<string, VSpec> = {
  "1,0": { name: "linear", eg: "linear", atoms: [[1, 0, 0]], lone: [], tilt: 0, angles: [] },
  "1,1": { name: "linear", eg: "linear", atoms: [[1, 0, 0]], lone: [[-1, 0, 0]], tilt: 0, angles: [] },
  "1,2": { name: "linear", eg: "trigonal planar", atoms: [[1, 0, 0]], lone: [[-0.5, -V_S3, 0], [-0.5, V_S3, 0]], tilt: 0, angles: [] },
  "1,3": { name: "linear", eg: "tetrahedral", atoms: [[1, 0, 0]], lone: [[-0.3333, -0.9428, 0], [-0.3333, 0.4714, 0.8165], [-0.3333, 0.4714, -0.8165]], tilt: -20, angles: [] },
  "2,0": { name: "linear", eg: "linear", atoms: [[-1, 0, 0], [1, 0, 0]], lone: [], tilt: 0, angles: [{ ideal: 180, squeezed: false, pairs: [[0, 1]] }] },
  "2,1": { name: "bent", eg: "trigonal planar", atoms: [[-V_S3, 0.5, 0], [V_S3, 0.5, 0]], lone: [V_UP], tilt: 0, angles: [{ ideal: 120, squeezed: true, pairs: [[0, 1]] }] },
  "2,2": { name: "bent", eg: "tetrahedral", atoms: [[-0.8165, 0.5774, 0], [0.8165, 0.5774, 0]], lone: [[0, -0.5774, 0.8165], [0, -0.5774, -0.8165]], tilt: 0, yaw: 28, angles: [{ ideal: 109.5, squeezed: true, pairs: [[0, 1]] }] },
  "2,3": { name: "linear", eg: "trigonal bipyramidal", atoms: [[-1, 0, 0], [1, 0, 0]], lone: [V_UP, [0, 0.5, V_S3], [0, 0.5, -V_S3]], tilt: -20, angles: [{ ideal: 180, squeezed: false, pairs: [[0, 1]] }] },
  "3,0": { name: "trigonal planar", eg: "trigonal planar", atoms: [V_UP, [-V_S3, 0.5, 0], [V_S3, 0.5, 0]], lone: [], tilt: 0, angles: [{ ideal: 120, squeezed: false, pairs: vAllPairs(3) }] },
  "3,1": { name: "trigonal pyramidal", eg: "tetrahedral", atoms: [V_TB, V_TC, V_TD], lone: [V_TA], tilt: -20, angles: [{ ideal: 109.5, squeezed: true, pairs: vAllPairs(3) }] },
  "3,2": { name: "T-shaped", eg: "trigonal bipyramidal", atoms: [V_UP, V_DOWN, V_E1], lone: [V_E2, V_E3], tilt: -20, angles: [{ ideal: 90, squeezed: true, pairs: [[0, 2], [1, 2]] }], byEn: true },
  "4,0": { name: "tetrahedral", eg: "tetrahedral", atoms: [V_TA, V_TB, V_TC, V_TD], lone: [], tilt: -20, angles: [{ ideal: 109.5, squeezed: false, pairs: vAllPairs(4) }] },
  "4,1": { name: "seesaw", eg: "trigonal bipyramidal", atoms: [V_UP, V_DOWN, V_E2, V_E3], lone: [V_E1], tilt: -20, angles: [{ ideal: 90, squeezed: true, pairs: [[0, 2], [0, 3], [1, 2], [1, 3]] }, { ideal: 120, squeezed: true, pairs: [[2, 3]] }], byEn: true },
  "4,2": { name: "square planar", eg: "octahedral", atoms: V_SQUARE, lone: [V_UP, V_DOWN], tilt: -35, angles: [{ ideal: 90, squeezed: false, pairs: vRoundSquare(0) }] },
  "5,0": { name: "trigonal bipyramidal", eg: "trigonal bipyramidal", atoms: [V_UP, V_DOWN, V_E1, V_E2, V_E3], lone: [], tilt: -20, angles: [{ ideal: 90, squeezed: false, pairs: [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4]] }, { ideal: 120, squeezed: false, pairs: [[2, 3], [2, 4], [3, 4]] }], byEn: true },
  "5,1": { name: "square pyramidal", eg: "octahedral", atoms: [V_UP, ...V_SQUARE], lone: [V_DOWN], tilt: -20, angles: [{ ideal: 90, squeezed: true, pairs: [[0, 1], [0, 2], [0, 3], [0, 4]] }, { ideal: 90, squeezed: false, pairs: vRoundSquare(1) }], apexOdd: true },
  "6,0": { name: "octahedral", eg: "octahedral", atoms: [V_UP, V_DOWN, ...V_SQUARE], lone: [], tilt: -20, angles: [{ ideal: 90, squeezed: false, pairs: [...vRoundSquare(2), ...[2, 3, 4, 5].flatMap((i) => [[0, i], [1, i]] as Array<[number, number]>)] }] },
};
const vSub = (n: number) => (n === 1 ? "" : toScript(String(n), SUBS));
const axeOf = (x: number, e: number) => `AX${vSub(x)}${e ? `E${vSub(e)}` : ""}`;
function vPlaced([x0, y, z0]: Vec3, spec: VSpec): Vec3 {
  const a = ((spec.yaw ?? 0) * Math.PI) / 180;
  const x = x0 * Math.cos(a) + z0 * Math.sin(a);
  const z = -x0 * Math.sin(a) + z0 * Math.cos(a);
  const t = (spec.tilt * Math.PI) / 180;
  return [x, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
}
const vseprDefaults: Record<string, unknown> = {
  formula: "NH3", style: "wedge-and-dash", yaw: 0, pitch: 0, lonePairs: "lobes", outerPairs: false, symbols: true,
  grayscale: false, shapeName: true, electronGeometry: false, axe: false, bondAngles: false, angles: "", question: false,
  titleMode: "none", title: "", answerKey: false,
};
const vseprRender: Render = (s, W, H, pal) => {
  const d = vseprDefaults;
  const formula = strVal(s.formula, "NH3", 40);
  const style = oneOf(s.style, ["wedge-and-dash", "ball-and-stick"] as const, "wedge-and-dash");
  const yaw = intVal(s.yaw, 0, -180, 180), pitch = intVal(s.pitch, 0, -90, 90);
  const loneMode = oneOf(s.lonePairs, ["lobes", "dots", "none"] as const, "lobes");
  const outerPairs = boolVal(s.outerPairs, false);
  const symbolsOn = boolVal(s.symbols, true);
  const grayscale = boolVal(s.grayscale, false);
  const shapeNameOn = boolVal(s.shapeName, true);
  const egOn = boolVal(s.electronGeometry, false);
  const axeOn = boolVal(s.axe, false);
  const bondAnglesOn = boolVal(s.bondAngles, false);
  const anglesTyped = strVal(s.angles, "", 60);
  const questionRaw = boolVal(s.question, false);
  const askingQ = questionRaw && (shapeNameOn || egOn || axeOn || bondAnglesOn);
  const resolved = resolveLewis(formula, "", "octet", "flat");
  const fail = (msg: string) => {
    const iw = Math.max(340, estW(formula, 26) + 40), ih = 140;
    const c = new Ctx(pal, W, H, iw, ih);
    return c.txt(iw / 2, 50, formula || "VSEPR shape", { size: 24, weight: 700 }) + c.txt(iw / 2, 82, msg.slice(0, 400), { size: 13 }) + drawFrame(c, s, d, [], iw, ih);
  };
  if (!resolved.ok) return fail(resolved.message.replace("a correct Lewis structure", "a structure"));
  if (resolved.listed) return fail(`${resolved.name} has more than one central atom, so it has a shape around each of them. VSEPR Shapes draws one central atom.`);
  if (resolved.formula.atoms.length === 1 || resolved.central === undefined) return fail(`${resolved.name} is one atom on its own, with no shape to draw.`);
  const structure = resolved.correct[0];
  const central = resolved.central;
  const bondsC = structure.bonds.filter((b) => b.order > 0 && (b.a === central || b.b === central));
  const outer = bondsC.map((b) => ({ atom: b.a === central ? b.b : b.a, order: b.order }));
  const loneDon = structure.atoms[central].lone;
  const pairsN = Math.floor(loneDon / 2), singleN = loneDon % 2;
  const xN = outer.length, eN = pairsN + singleN;
  const elC = structure.atoms[central].element;
  const planarRad = xN === 3 && pairsN === 0 && singleN === 1 && (LEWIS_ELEMENTS.get(elC)?.period ?? 0) === 2;
  let spec: VSpec | undefined = planarRad ? { ...V_SPECS["3,0"], lone: [[0, 0, 1]] } : V_SPECS[`${xN},${eN}`];
  if (!spec) return fail(`${elC} has ${xN} atom${xN === 1 ? "" : "s"} and ${eN} lone pair${eN === 1 ? "" : "s"} around it (${axeOf(xN, eN)}), which VSEPR Shapes doesn't draw yet.`);
  const firstMap = new Map<string, number>();
  outer.forEach((o, i) => { const el = structure.atoms[o.atom].element; if (!firstMap.has(el)) firstMap.set(el, i); });
  const enOf = (o: { atom: number }) => LEWIS_ELEMENTS.get(structure.atoms[o.atom].element)?.en ?? 0;
  const sorted = [...outer].sort((p, q) => (spec!.byEn && enOf(p) !== enOf(q) ? enOf(q) - enOf(p) : (firstMap.get(structure.atoms[p.atom].element) ?? 0) - (firstMap.get(structure.atoms[q.atom].element) ?? 0)));
  if (spec.apexOdd) {
    const cnt = (o: { atom: number }) => outer.filter((t) => structure.atoms[t.atom].element === structure.atoms[o.atom].element).length;
    const apex = sorted.reduce((best, o) => (o.order > best.order || (o.order === best.order && cnt(o) < cnt(best)) ? o : best));
    sorted.splice(sorted.indexOf(apex), 1); sorted.unshift(apex);
  }
  const anglesSpec = singleN ? spec.angles.map((a) => ({ ...a, squeezed: false })) : spec.angles;
  type VGroup = { atomEl: string; llone: number; order: number; dir: Vec3 };
  const atomGroups: VGroup[] = sorted.map((o, i) => ({ atomEl: structure.atoms[o.atom].element, llone: structure.atoms[o.atom].lone, order: o.order, dir: vPlaced(spec!.atoms[i], spec!) }));
  const loneGroups = Array.from({ length: eN }, (_, i) => ({ electrons: (i < pairsN ? 2 : 1), dir: vPlaced(spec!.lone[i], spec!) }));
  // View transform + projection (shortcut: schematic for wedge, perspective for ball).
  const turnV = (v: Vec3): Vec3 => {
    const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
    const x1 = v[0] * Math.cos(a) + v[2] * Math.sin(a);
    const z1 = -v[0] * Math.sin(a) + v[2] * Math.cos(a);
    return [x1, v[1] * Math.cos(b) - z1 * Math.sin(b), v[1] * Math.sin(b) + z1 * Math.cos(b)];
  };
  const bondLen = style === "ball-and-stick" ? 96 : 82;
  const project = (p: Vec3): Pt => {
    if (style === "wedge-and-dash") {
      const len = Math.hypot(...p), m = Math.hypot(p[0], p[1]);
      if (m < 1e-9) return { x: 0, y: 0 };
      const k = (Math.min(1, (1.7 * m) / len) * len) / m;
      return { x: p[0] * k, y: p[1] * k };
    }
    const k = 1 / (1 - p[2] / 380);
    return { x: p[0] * k, y: p[1] * k };
  };
  const sizeAt = (z: number) => (style === "ball-and-stick" ? 1 / (1 - z / 380) : 1);
  const radiusFor = (el: string) => (style === "ball-and-stick" ? (el === "H" ? 14 : (LEWIS_ELEMENTS.get(el)?.period ?? 1) <= 2 ? 20 : 24) : 17);
  const rc = radiusFor(elC);
  type PieceAtom = { x: number; y: number; r: number; el: string; central: boolean; z: number };
  type PieceBond = { from: Pt; to: Pt; order: number; depth: string; z: number; r0: number; r1: number; dir2: Pt };
  const atomsP: PieceAtom[] = [{ x: 0, y: 0, r: rc, el: elC, central: true, z: 0 }];
  const bondsP: PieceBond[] = [];
  for (const g of atomGroups) {
    const u = turnV(g.dir);
    const r = radiusFor(g.atomEl) * sizeAt(u[2] * bondLen);
    const c3: Vec3 = [u[0] * bondLen, u[1] * bondLen, u[2] * bondLen];
    const pt = project(c3);
    atomsP.push({ x: pt.x, y: pt.y, r, el: g.atomEl, central: false, z: u[2] * bondLen });
    bondsP.push({ from: { x: 0, y: 0 }, to: pt, order: g.order, depth: u[2] > 0.42 ? "wedge" : u[2] < -0.42 ? "dash" : "plane", z: (u[2] * bondLen) / 2, r0: rc, r1: r, dir2: { x: u[0], y: u[1] } });
  }
  // Lone-pair page angles (shortcut: projected direction, nudged apart greedily).
  const loneAngles = (() => {
    const fixed = bondsP.map((b) => Math.atan2(b.to.y, b.to.x));
    const base = loneGroups.map((g) => { const u = turnV(g.dir); return Math.hypot(u[0], u[1]) > 0.15 ? Math.atan2(u[1], u[0]) : -Math.PI / 2; });
    const diff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    for (let round = 0; round < 40; round++) {
      base.forEach((a, i) => {
        let push = 0;
        for (const f of fixed) { const dd = diff(a, f); if (Math.abs(dd) < (40 * Math.PI) / 180) push += (dd >= 0 ? 1 : -1) * ((40 * Math.PI) / 180 - Math.abs(dd)); }
        base.forEach((o, j) => { if (j === i) return; const dd = diff(a, o); if (Math.abs(dd) < (60 * Math.PI) / 180) push += (dd > 0 || (dd === 0 && i > j) ? 1 : -1) * (((60 * Math.PI) / 180 - Math.abs(dd)) / 2); });
        base[i] = a + push * 0.5;
      });
    }
    return base;
  })();
  const bodyPad = 8;
  let minX = -rc - bodyPad, minY = -rc - bodyPad, maxX = rc + bodyPad, maxY = rc + bodyPad;
  const reachPt = (x: number, y: number, r: number) => { minX = Math.min(minX, x - r); maxX = Math.max(maxX, x + r); minY = Math.min(minY, y - r); maxY = Math.max(maxY, y + r); };
  for (const a of atomsP) reachPt(a.x, a.y, a.r + 1);
  if (loneMode === "lobes") loneGroups.forEach((_g, i) => { const d2 = { x: Math.cos(loneAngles[i]), y: Math.sin(loneAngles[i]) }; reachPt(d2.x * (rc + bondLen * 0.7), d2.y * (rc + bondLen * 0.7), bondLen * 0.2 + 2); });
  // Angle arcs (simplified: first pair per kind, slerp polyline).
  type ArcD = { pts: Pt[]; label: string; at: Pt };
  const arcs: ArcD[] = [];
  if (bondAnglesOn) {
    const typed = anglesTyped.split("|");
    const labelsA = anglesSpec.map((a, i) => (typed[i]?.trim() || `${a.squeezed ? "<" : ""}${a.ideal}°`).slice(0, 12));
    const radius = rc + bondLen * 0.28;
    const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    anglesSpec.forEach((a, ai) => {
      const pair = a.pairs[0];
      if (!pair) return;
      const u0 = turnV(atomGroups[pair[0]].dir), v0 = turnV(atomGroups[pair[1]].dir);
      const ang = Math.acos(clamp(dot3(u0, v0), -1, 1));
      const wl: Vec3 = [-v0[1] * u0[2] + v0[2] * u0[1], -v0[2] * u0[0] + v0[0] * u0[2], -v0[0] * u0[1] + v0[1] * u0[0]];
      const wl2: Vec3[] = [wl, [-wl[0], -wl[1], -wl[2]]];
      let bestPts: Pt[] | undefined, bestAt: Pt | undefined, bestLen = -1;
      for (const w of wl2) {
        const wl3 = Math.hypot(...w) < 1e-9 ? [0, 1, 0] as Vec3 : ([w[0] / Math.hypot(...w), w[1] / Math.hypot(...w), w[2] / Math.hypot(...w)] as Vec3);
        const pts: Pt[] = [];
        for (let tI = 0; tI <= 16; tI++) {
          const th = (ang * tI) / 16;
          const vec: Vec3 = [u0[0] * Math.cos(th) + wl3[0] * Math.sin(th), u0[1] * Math.cos(th) + wl3[1] * Math.sin(th), u0[2] * Math.cos(th) + wl3[2] * Math.sin(th)];
          pts.push(project([vec[0] * radius, vec[1] * radius, vec[2] * radius]));
        }
        const len = pts.reduce((acc, p, i) => (i ? acc + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : acc), 0);
        const midV: Vec3 = [u0[0] * Math.cos(ang / 2) + wl3[0] * Math.sin(ang / 2), u0[1] * Math.cos(ang / 2) + wl3[1] * Math.sin(ang / 2), u0[2] * Math.cos(ang / 2) + wl3[2] * Math.sin(ang / 2)];
        const lp = project([midV[0] * radius, midV[1] * radius, midV[2] * radius]);
        const ml = Math.hypot(lp.x, lp.y) || 1;
        const edge = Math.hypot(lp.x, lp.y) / ml * (radius + 16);
        const at = { x: (lp.x / ml) * edge, y: (lp.y / ml) * edge };
        if (len > bestLen) { bestLen = len; bestPts = pts; bestAt = at; }
      }
      if (bestPts && bestAt) {
        arcs.push({ pts: bestPts, label: askingQ ? "____" : labelsA[ai], at: bestAt });
        reachPt(bestAt.x - 20, bestAt.y - 12, 22);
      }
    });
  }
  const charge = structure.charge;
  const chargeW = charge ? estW(chargeTextOf(charge), 18) + 4 : 0;
  const underAnswers: Array<[string, string]> = [];
  if (shapeNameOn) underAnswers.push(["Shape", spec.name]);
  if (egOn) underAnswers.push(["Electron geometry", spec.eg]);
  if (axeOn) underAnswers.push(["AXE notation", axeOf(xN, eN)]);
  const blankWord = "______________";
  const under = underAnswers.map(([w2, ans]) => `${w2}: ${askingQ ? blankWord : ans}`);
  const bodyW = (maxX - minX) + 2 * bodyPad + (charge ? 28 + chargeW : 0);
  const bodyH = (maxY - minY) + 2 * bodyPad + (charge ? 16 : 0);
  const underW = under.length ? Math.max(...under.map((t) => estW(t, 17))) + 8 : 0;
  const iw = Math.max(bodyW, underW, 120);
  const ih = bodyH + (under.length ? 14 + under.length * 26 : 0) + frameHeights(s, d, []).titleH;
  const c = new Ctx(pal, W, H, iw, ih);
  const titleH = frameHeights(s, d, []).titleH;
  const shiftX = (iw - bodyW) / 2 + bodyPad + (charge ? 14 : 0) - minX;
  const shiftY = titleH + bodyPad + (charge ? 8 : 0) - minY;
  const MX = (p: Pt) => ({ x: p.x + shiftX, y: p.y + shiftY });
  const ballPaint = (el: string) => {
    if (pal.mode === "print") return pal.ink;
    if (grayscale) return pal.muted;
    const order = ["H", "C", "N", "O", "F", "Cl", "S", "P", "Br", "I", "B", "Si", "He", "Li", "Be", "Ne", "Na", "Mg", "Al", "K", "Ca", "Ar", "Kr", "Xe", "Ga", "Ge", "As", "Se", "In", "Sn", "Sb", "Te"];
    const idx = Math.max(0, order.indexOf(el));
    return seriesPaint(pal, idx % 6);
  };
  let out = "";
  const sortedBonds = [...bondsP].sort((a, b) => a.z - b.z);
  const drawBond = (b: PieceBond) => {
    const from = MX(b.from), to = MX(b.to);
    const ball = style === "ball-and-stick";
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, px2 = -uy, py2 = ux;
    const a3 = ball ? { x: from.x + ux * b.r0, y: from.y + uy * b.r0 } : from;
    const b3 = ball ? { x: to.x - ux * b.r1, y: to.y - uy * b.r1 } : to;
    const offs = b.order === 1 ? [0] : b.order === 3 ? [-5, 0, 5] : [-3.5, 3.5];
    let s2 = "";
    if (b.depth === "wedge" && !ball) {
      const wdt = 7;
      s2 += c.polyline([{ x: from.x, y: from.y }, { x: to.x + px2 * wdt, y: to.y + py2 * wdt }, { x: to.x - px2 * wdt, y: to.y - py2 * wdt }], { fill: pal.ink, paint: "none", close: true, w: 0.5 });
    } else if (b.depth === "dash" && !ball) {
      for (let k = 0; k < 4; k++) {
        const t0 = k / 4, t1 = (k + 0.62) / 4;
        const wdt = 1.5 + k * 1.8;
        s2 += c.line(from.x + (to.x - from.x) * t0 + px2 * 0, from.y + (to.y - from.y) * t0, from.x + (to.x - from.x) * t1, from.y + (to.y - from.y) * t1, { w: wdt });
        void wdt;
      }
      // widen dashes via short perpendicular ticks
      for (let k = 0; k < 4; k++) {
        const t0 = (k + 0.3) / 4;
        const mx3 = from.x + (to.x - from.x) * t0, my3 = from.y + (to.y - from.y) * t0;
        const wdt = 2 + k * 2;
        s2 += c.line(mx3 - px2 * wdt, my3 - py2 * wdt, mx3 + px2 * wdt, my3 + py2 * wdt, { w: 2.2 });
      }
    } else {
      for (const off of offs) s2 += c.line(a3.x + px2 * off, a3.y + py2 * off, b3.x + px2 * off, b3.y + py2 * off, { w: ball ? 5 : 2.2 });
    }
    return s2;
  };
  for (const b of sortedBonds) out += drawBond(b);
  const sortedAtoms = [...atomsP].sort((a, b) => a.z - b.z);
  for (const a of sortedAtoms) {
    const p = MX(a);
    if (style === "ball-and-stick") {
      out += c.circ(p.x, p.y, a.r, { fill: ballPaint(a.el), w: 1.4 });
      if (symbolsOn) out += c.txt(p.x, p.y + a.r * 0.35, a.el, { size: Math.min(16, a.r * 0.85), paint: pal.mode === "print" ? "#ffffff" : pal.ink, weight: 700 });
    } else {
      out += c.circ(p.x, p.y, a.r, { fill: pal.mode === "print" ? "#ffffff" : pal.shaded ? pal.accent : "none", w: 1.6 });
      if (symbolsOn) out += c.txt(p.x, p.y + 6, a.el, { size: 18, weight: 700 });
    }
  }
  if (loneMode !== "none") {
    const bal = style === "ball-and-stick";
    loneGroups.forEach((g, i) => {
      const ang = loneAngles[i];
      const dx2 = Math.cos(ang), dy2 = Math.sin(ang);
      const px2 = -dy2, py2 = dx2;
      const center = MX({ x: 0, y: 0 });
      if (loneMode === "dots") {
        const at3 = { x: center.x + dx2 * (rc + 8), y: center.y + dy2 * (rc + 8) };
        if (g.electrons === 1) out += c.circ(at3.x, at3.y, 2.4, {});
        else { out += c.circ(at3.x - px2 * 3.6, at3.y - py2 * 3.6, 2.4, {}); out += c.circ(at3.x + px2 * 3.6, at3.y + py2 * 3.6, 2.4, {}); }
        return;
      }
      // lobe: balloon outline via two quadratic-ish polylines + end arc polyline
      const reach2 = bal ? rc * 0.8 : rc + 1.5;
      const tip = { x: center.x + dx2 * reach2, y: center.y + dy2 * reach2 };
      const length = bondLen * 0.78, wide = bondLen * 0.2;
      const endC = { x: tip.x + dx2 * length * 0.72, y: tip.y + dy2 * length * 0.72 };
      const pts: Pt[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const wdt = wide * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (t < 0.15 ? t / 0.15 : 1);
        pts.push({ x: tip.x + dx2 * length * t + px2 * wdt, y: tip.y + dy2 * length * t + py2 * wdt });
      }
      const ptsR = [...pts].reverse().map((p) => ({ x: p.x - px2 * 2 * (wide * 0), y: p.y }));
      // mirror points across axis
      const axisPts = pts.map((p) => { const vx = p.x - tip.x, vy = p.y - tip.y; const along = vx * dx2 + vy * dy2; const perp = vx * px2 + vy * py2; return { x: tip.x + dx2 * along - px2 * perp, y: tip.y + dy2 * along - py2 * perp }; });
      out += c.polyline([...pts, ...[...axisPts].reverse()], { w: 1.5, close: true });
      void ptsR; void endC;
      const dotC = { x: tip.x + dx2 * length * 0.66, y: tip.y + dy2 * length * 0.66 };
      if (g.electrons === 1) out += c.circ(dotC.x, dotC.y, 2.4, {});
      else { out += c.circ(dotC.x - px2 * 3.6, dotC.y - py2 * 3.6, 2.4, {}); out += c.circ(dotC.x + px2 * 3.6, dotC.y + py2 * 3.6, 2.4, {}); }
    });
  }
  if (outerPairs) {
    // Outer atoms' lone-pair dots, flat on the page (atomGroups align with atomsP[1..]).
    atomGroups.forEach((g, gi) => {
      const a = atomsP[gi + 1];
      if (!a) return;
      const lone = g.llone;
      const n = Math.ceil(lone / 2);
      const ctr = MX(a);
      const m = Math.hypot(a.x, a.y);
      const away = m < 1 ? -Math.PI / 2 : Math.atan2(a.y, a.x);
      const stepA = n >= 3 ? Math.PI / 2 : (2 * Math.PI) / 3;
      for (let i = 0; i < n; i++) {
        const aa = away + (i - (n - 1) / 2) * stepA;
        const at3 = { x: ctr.x + Math.cos(aa) * (a.r + 7), y: ctr.y + Math.sin(aa) * (a.r + 7) };
        const electrons = i < Math.floor(lone / 2) ? 2 : 1;
        if (electrons === 1) out += c.circ(at3.x, at3.y, 2.4, {});
        else { out += c.circ(at3.x + Math.sin(aa) * 3.6, at3.y - Math.cos(aa) * 3.6, 2.4, {}); out += c.circ(at3.x - Math.sin(aa) * 3.6, at3.y + Math.cos(aa) * 3.6, 2.4, {}); }
      }
    });
  }
  for (const arc of arcs) {
    const pts = arc.pts.map(MX);
    out += c.polyline(pts, { w: 1.4 });
    const at2 = MX(arc.at);
    out += c.txt(at2.x, at2.y + 5, arc.label, { size: 15 });
  }
  if (charge) {
    const x1 = shiftX + minX - 10, x2 = shiftX + maxX + 10, y1 = shiftY + minY - 6, y2 = shiftY + maxY + 6;
    out += c.path(`M ${fmt(c.X(x1 + 8))} ${fmt(c.Y(y1))} H ${fmt(c.X(x1))} V ${fmt(c.Y(y2))} H ${fmt(c.X(x1 + 8))} M ${fmt(c.X(x2 - 8))} ${fmt(c.Y(y1))} H ${fmt(c.X(x2))} V ${fmt(c.Y(y2))} H ${fmt(c.X(x2 - 8))}`, { w: 1.6 });
    out += c.txt(x2 + 4, y1 + 6, chargeTextOf(charge), { size: 18, anchor: "start" });
  }
  under.forEach((t, i) => { out += c.txt(iw / 2, titleH + bodyH + 14 + 17 + i * 26, t, { size: 17 }); });
  const keyLines: string[] = [];
  if (askingQ && boolVal(s.answerKey, false)) {
    const answers: Array<[string, string]> = [];
    if (shapeNameOn) answers.push(["Shape", spec.name]);
    if (egOn) answers.push(["Electron geometry", spec.eg]);
    if (axeOn) answers.push(["AXE notation", axeOf(xN, eN)]);
    if (bondAnglesOn && anglesSpec.length) answers.push([anglesSpec.length > 1 ? "Bond angles" : "Bond angle", anglesSpec.map((a, i) => (strVal(s.angles, "", 60).split("|")[i]?.trim() || `${a.squeezed ? "<" : ""}${a.ideal}°`)).join(" and ")]);
    if (answers.length) keyLines.push("Answer key", ...answers.map(([w2, ans]) => `${w2}: ${ans}`));
  }
  out += drawFrame(c, s, d, keyLines, iw, ih - frameHeights(s, d, keyLines).keyH);
  return out;
};

// ================= Dot-and-Cross =================
const DC_METALS = ["Li", "Na", "K", "Rb", "Mg", "Ca", "Sr", "Al"];
const DC_NONMETALS = ["N", "O", "F", "S", "Cl", "Br", "I"];
const DC_ION_CHARGE: Record<string, number> = { Li: 1, Na: 1, K: 1, Rb: 1, Be: 2, Mg: 2, Ca: 2, Sr: 2, Al: 3, N: -3, P: -3, O: -2, S: -2, F: -1, Cl: -1, Br: -1, I: -1 };
const dcChargeScript = (charge: number) => toScript(chargeTextOf(charge).replace(/\D/g, ""), SUPS) + (charge < 0 ? "⁻" : charge > 0 ? "⁺" : "");
const dcIonName = (sym: string, charge: number) => sym + dcChargeScript(charge);
const dcFormulaText = (tokens: Array<{ symbol: string; count: number }>) => tokens.map((t) => t.symbol + (t.count > 1 ? toScript(String(t.count), SUBS) : "")).join("");
const dcShellsOf = (sym: string, charge = 0) => groundShells(elementBySymbolMap.get(sym)?.z ?? 0, charge) ?? [0];
function readFormulaDC(typed: string): { ok: true; tokens: Array<{ symbol: string; count: number }>; charge: number } | { ok: false; message: string } {
  const fail = (message: string) => ({ ok: false as const, message });
  const [before, charge] = splitChargeLewis(plainFormula(typed).trim());
  const body = before.replace(/\s+/g, "");
  if (!body) return fail("Type a formula, like H2O or MgCl2, or one element, like Na.");
  if (/^[a-z]/.test(body)) return fail("Start each element with a capital letter, like CO2.");
  if (!/^([A-Z][a-z]?\d*)+$/.test(body)) return fail(`Dot-and-Cross Diagram can't read "${typed.trim()}". Type a formula like H2O or MgCl2.`);
  const tokens: Array<{ symbol: string; count: number }> = [];
  for (const [, symbol, digits] of body.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    if (TRANSITION.has(symbol)) return fail(`Dot-and-Cross Diagram doesn't draw transition metals like ${symbol} yet.`);
    if (UNDRAWN_SET.has(symbol)) return fail(`Dot-and-Cross Diagram doesn't draw ${symbol}.`);
    if (!LEWIS_ELEMENTS.has(symbol)) return fail(`"${symbol}" isn't an element. Check the capital letters.`);
    const count = digits ? Number(digits) : 1;
    if (count < 1) return fail(`"${symbol}${digits}" needs a count of at least 1.`);
    tokens.push({ symbol, count });
  }
  if (tokens.reduce((n, t) => n + t.count, 0) > 60) return fail("That's too many atoms for a dot-and-cross diagram.");
  return { ok: true, tokens, charge };
}
const MOLECULE_NAMES_DC: Record<string, string> = {
  water: "H2O", methane: "CH4", ammonia: "NH3", hydrogen: "H2", nitrogen: "N2", oxygen: "O2", fluorine: "F2", chlorine: "Cl2", bromine: "Br2", iodine: "I2",
  "carbon dioxide": "CO2", "hydrogen chloride": "HCl", "hydrogen fluoride": "HF", "hydrogen bromide": "HBr", "hydrogen iodide": "HI",
  "hydrogen sulfide": "H2S", "hydrogen sulphide": "H2S", "hydrogen cyanide": "HCN", "carbon disulfide": "CS2", "carbon disulphide": "CS2",
  tetrachloromethane: "CCl4", "carbon tetrachloride": "CCl4", "phosphorus trichloride": "PCl3", "boron trifluoride": "BF3", "nitrogen trichloride": "NCl3",
  silane: "SiH4", phosphine: "PH3",
};
const ANION_NAMES_DC: Record<string, string> = { nitride: "N", phosphide: "P", oxide: "O", sulfide: "S", sulphide: "S", fluoride: "F", chloride: "Cl", bromide: "Br", iodide: "I" };
function dcGcd(a: number, b: number): number { return b ? dcGcd(b, a % b) : a; }
function formulaOfNameDC(typed: string): string | undefined {
  const name = typed.trim().toLowerCase().replace(/\s+/g, " ");
  const molName = ownGet(MOLECULE_NAMES_DC, name);
  if (molName) return molName;
  const words = name.split(" ");
  const elEntry = [...elementBySymbolMap.values()].find((e) => e.name.toLowerCase() === words[0] || (words[0] === "aluminium" && e.symbol === "Al") || (words[0] === "sulphur" && e.symbol === "S") || (words[0] === "caesium" && e.symbol === "Cs"));
  const sym = elEntry?.symbol;
  const ionStr = (s2: string) => { const ch = ownGet(DC_ION_CHARGE, s2); return ch == null ? undefined : `${s2}${chargeTextOf(ch).length > 1 ? " " : ""}${chargeTextOf(ch).replace("−", "-")}`; };
  if (words.length === 1) { const an = ownGet(ANION_NAMES_DC, name); return sym ?? (an ? ionStr(an) : undefined); }
  if (words.length !== 2) return undefined;
  if (words[1] === "atom" && sym) return sym;
  if (words[1] === "ion") { const s2 = sym ?? ownGet(ANION_NAMES_DC, words[0]); return s2 && ownGet(DC_ION_CHARGE, s2) != null ? ionStr(s2) : undefined; }
  const anion = ownGet(ANION_NAMES_DC, words[1]);
  if (sym && anion && DC_METALS.includes(sym)) {
    const mc = ownGet(DC_ION_CHARGE, sym) ?? 0, xc = ownGet(DC_ION_CHARGE, anion) ?? 0;
    const g = dcGcd(mc, -xc);
    return `${sym}${-xc / g > 1 ? -xc / g : ""}${anion}${mc / g > 1 ? mc / g : ""}`;
  }
  return undefined;
}
type DCRead = { ok: true; kind: string; atom?: { symbol: string; charge: number; shells: number[] }; compound?: { metal: { symbol: string; charge: number; count: number; shells: number[] }; nonMetal: { symbol: string; charge: number; count: number; shells: number[] }; name: string }; molecule?: { structure: LStruct; hydrogen: number; owners: number[]; name: string }; name: string } | { ok: false; message: string };
function ownersOfDC(st: LStruct, central: number): number[] | undefined {
  const n = st.atoms.length;
  const half = Array<number>(n).fill(-1);
  for (const start of [central, ...st.atoms.map((_, i) => i)]) {
    if (half[start] >= 0) continue;
    half[start] = 0;
    const queue = [start];
    while (queue.length) {
      const i = queue.shift()!;
      for (const j of neighboursOf(st, i)) if (half[j] < 0 && st.atoms[j].element === st.atoms[i].element) { half[j] = 1 - half[i]; queue.push(j); }
    }
  }
  const kindOf = (i: number) => `${st.atoms[i].element} ${half[i]}`;
  const kinds: string[] = [];
  const add = (k: string) => { if (!kinds.includes(k)) kinds.push(k); };
  add(kindOf(central));
  const isOuter = (k: string) => st.atoms.every((_, i) => kindOf(i) !== k || neighboursOf(st, i).length === 1);
  for (let i = 0; i < n; i++) if (isOuter(kindOf(i))) add(kindOf(i));
  for (let i = 0; i < n; i++) add(kindOf(i));
  if (kinds.length > 4) return undefined;
  return st.atoms.map((_, i) => kinds.indexOf(kindOf(i)));
}
function placeCirclesDC(st: LStruct, hydrogen: number) {
  const SP = 1.5, OV = 0.5;
  const radius = (i: number) => (st.atoms[i].element === "H" ? hydrogen : 1);
  return st.atoms.map((a, i) => {
    const [nb] = neighboursOf(st, i);
    if (a.element !== "H" || nb === undefined || st.atoms[nb].element === "H") return { x: a.x * SP, y: a.y * SP, r: radius(i) };
    const b = st.atoms[nb];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const apart = 1 + hydrogen - OV;
    return { x: b.x * SP + ((a.x - b.x) / d) * apart, y: b.y * SP + ((a.y - b.y) / d) * apart, r: hydrogen };
  });
}
function crowdedPairDC(st: LStruct, hydrogen = 1): [number, number] | undefined {
  const cZ = placeCirclesDC(st, hydrogen);
  for (let i = 0; i < st.atoms.length; i++) for (let j = i + 1; j < st.atoms.length; j++) {
    if (neighboursOf(st, i).includes(j)) continue;
    if (Math.hypot(cZ[i].x - cZ[j].x, cZ[i].y - cZ[j].y) < cZ[i].r + cZ[j].r + 0.1 - 1e-9) return [i, j];
  }
  return undefined;
}
function hydrogenSizeDC(st: LStruct): number | undefined {
  if (!crowdedPairDC(st)) return 1;
  if (!st.atoms.some((a) => a.element === "H")) return undefined;
  for (let k = 0.99; k >= 0.62 - 1e-9; k -= 0.01) { const sz = Math.round(k * 100) / 100; if (!crowdedPairDC(st, sz)) return sz; }
  return undefined;
}
function readSpeciesDC(typedIn: string, which: string): DCRead {
  const typed = typedIn.slice(0, 40);
  const isListedName = LISTED.some((l) => l.names.includes(typed.trim().toLowerCase()));
  const moleculeRead = (text: string): DCRead => {
    const r = resolveLewis(text, which, "octet", "flat");
    if (!r.ok) return { ok: false, message: r.message.replace("a correct Lewis structure", "a correct structure") };
    const st = r.correct[0];
    if (st.charge) return { ok: false, message: `Polyatomic ions like ${r.name} aren't drawn yet.` };
    const electronsAround = (s3: LStruct, i: number) => s3.atoms[i].lone + 2 * bondSumOf(s3, i);
    const past = st.atoms.findIndex((_, i) => electronsAround(st, i) > octetOf(st.atoms[i].element));
    if (past >= 0) return { ok: false, message: `${r.name} has more than eight electrons around ${st.atoms[past].element}, which isn't drawn yet.` };
    if (st.atoms.some((_, i) => formalChargeOf(st, i) !== 0)) return { ok: false, message: `In ${r.name}, one atom gives both electrons of a shared pair (a dative bond), which isn't drawn yet.` };
    const hydrogen = hydrogenSizeDC(st);
    if (hydrogen === undefined) return { ok: false, message: `In ${r.name}, two atoms' circles would overlap, so it can't be drawn flat yet.` };
    const centralIdx = r.central ?? Math.max(0, st.atoms.findIndex((_, i) => neighboursOf(st, i).length > 1));
    const owners = ownersOfDC(st, centralIdx);
    if (!owners) return { ok: false, message: `${r.name} has more kinds of atoms than there are marks to tell them apart.` };
    return { ok: true, kind: "covalent", molecule: { structure: st, hydrogen, owners, name: r.name }, name: r.name };
  };
  if (isListedName) return moleculeRead(typed);
  const text = formulaOfNameDC(typed) ?? typed;
  const f = readFormulaDC(text);
  if (!f.ok) return f;
  const { tokens, charge } = f;
  if (tokens.length === 1 && tokens[0].count === 1) {
    const sym = tokens[0].symbol;
    const z = elementBySymbolMap.get(sym)?.z ?? 0;
    if (z > 20) return { ok: false, message: "Atoms and ions past calcium aren't drawn on their own yet." };
    const usual = ownGet(DC_ION_CHARGE, sym);
    if (charge && charge !== usual) return { ok: false, message: usual ? `${sym} forms the ${dcIonName(sym, usual)} ion.` : `${sym} isn't drawn as an ion.` };
    return { ok: true, kind: "atom", atom: { symbol: sym, charge, shells: dcShellsOf(sym, charge) }, name: dcIonName(sym, charge) };
  }
  if (tokens.some((t) => DC_METALS.includes(t.symbol))) {
    const counts = new Map<string, number>();
    for (const t of tokens) counts.set(t.symbol, (counts.get(t.symbol) ?? 0) + t.count);
    const elements = [...counts.keys()];
    const metal = elements.find((e) => DC_METALS.includes(e));
    if (elements.length > 2) return { ok: false, message: "Ionic compounds with polyatomic ions aren't drawn yet. Type two elements, like NaCl or MgCl2." };
    if (!metal) return moleculeRead(text);
    const other = elements.find((e) => e !== metal)!;
    if (charge) return { ok: false, message: "An ionic compound has no overall charge. Type it without one, like MgCl2." };
    if (DC_METALS.includes(other)) return { ok: false, message: `${metal} and ${other} are both metals, so they don't form an ionic compound.` };
    if (!DC_NONMETALS.includes(other)) return { ok: false, message: `Ionic compounds of ${metal} with ${other} aren't drawn yet.` };
    const mCh = ownGet(DC_ION_CHARGE, metal) ?? 0, xCh = ownGet(DC_ION_CHARGE, other) ?? 0;
    const mCnt = counts.get(metal)!, xCnt = counts.get(other)!;
    if (mCnt * mCh + xCnt * xCh !== 0) return { ok: false, message: `${dcFormulaText(tokens)} has charges ${signedOf(mCh)} and ${signedOf(xCh)}; it doesn't balance.` };
    return {
      ok: true, kind: "ionic",
      compound: { metal: { symbol: metal, charge: mCh, count: mCnt, shells: dcShellsOf(metal, mCh) }, nonMetal: { symbol: other, charge: xCh, count: xCnt, shells: dcShellsOf(other, xCh) }, name: dcFormulaText([{ symbol: metal, count: mCnt }, { symbol: other, count: xCnt }]) },
      name: dcFormulaText([{ symbol: metal, count: mCnt }, { symbol: other, count: xCnt }]),
    };
  }
  return moleculeRead(text);
}
// Dot-cross drawing geometry.
const DC_MARK = 3.6;
function dcRingAngles(shell: number, count: number, radius: number): number[] {
  const TOP = -90, COMPASS = [TOP, 0, 90, 180];
  if (count > 8) return Array.from({ length: count }, (_, k) => TOP + (k * 360) / count);
  const half = (11 / 2 / Math.max(1, radius)) * (180 / Math.PI);
  if (shell === 0 && count === 2) return [TOP - half, TOP + half];
  return Array.from({ length: count }, (_, k) => { const cc = k % 4; return cc + 4 >= count ? COMPASS[cc] : COMPASS[cc] + (k < 4 ? -half : half); });
}
const dcToXY = (cx: number, cy: number, radius: number, deg: number) => { const a = (deg * Math.PI) / 180; return { x: Math.round((cx + radius * Math.cos(a)) * 1000) / 1000, y: Math.round((cy + radius * Math.sin(a)) * 1000) / 1000 }; };
type DCMark = { x: number; y: number; owner: number };
function dcDrawMolecule(mol: { structure: LStruct; hydrogen: number; owners: number[] }, allShells: boolean) {
  const st = mol.structure;
  const innerShellsOf = (sym: string) => dcShellsOf(sym).slice(0, -1);
  const inner = allShells ? Math.max(0, ...st.atoms.map((a) => innerShellsOf(a.element).length)) : 0;
  const radius = !inner ? 52 : Math.max(52, Math.ceil(((28 + (inner - 1) * 14) + DC_MARK + 4) / 0.5));
  const circles0 = placeCirclesDC(st, mol.hydrogen);
  const atoms = circles0.map((cz, i) => {
    const at3 = { x: Math.round(cz.x * radius * 1000) / 1000, y: Math.round(cz.y * radius * 1000) / 1000 };
    const [nb] = neighboursOf(st, i);
    const shift = cz.r < 1 && nb !== undefined ? 0.6 * (1 - cz.r) * radius : 0;
    const away = shift ? Math.hypot(cz.x - circles0[nb].x, cz.y - circles0[nb].y) || 1 : 1;
    const label = shift ? { x: Math.round((at3.x + ((cz.x - circles0[nb].x) / away) * shift) * 1000) / 1000, y: Math.round((at3.y + ((cz.y - circles0[nb].y) / away) * shift) * 1000) / 1000 } : at3;
    return { ...at3, r: Math.round(cz.r * radius * 1000) / 1000, symbol: st.atoms[i].element, label };
  });
  const rings: Array<{ x: number; y: number; r: number }> = [];
  const marks: DCMark[] = [];
  atoms.forEach((p, i) => {
    if (allShells) innerShellsOf(p.symbol).forEach((cnt, shell) => {
      const r = 28 + shell * 14;
      rings.push({ x: p.x, y: p.y, r });
      dcRingAngles(shell, cnt, r).forEach((a) => marks.push({ ...dcToXY(p.x, p.y, r, a), owner: mol.owners[i] }));
    });
    const half = (11 / 2 / Math.max(1, radius)) * (180 / Math.PI);
    for (const g of electronGroupsOf(st, i)) {
      const angs = g.electrons === 2 ? [g.direction - half, g.direction + half] : [g.direction];
      for (const a of angs) marks.push({ ...dcToXY(p.x, p.y, radius, a), owner: mol.owners[i] });
    }
  });
  const shared = (a: { x: number; y: number; r: number }, b: { x: number; y: number; r: number }, order: number, oa: number, ob: number) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const middle = (d - b.r + a.r) / 2;
    const mx = a.x + ux * middle, my = a.y + uy * middle;
    const col = 11 / 2;
    for (let k = 0; k < order; k++) {
      const t = (k - (order - 1) / 2) * 12;
      const px2 = mx - uy * t, py2 = my + ux * t;
      marks.push({ x: Math.round((px2 - ux * col) * 1000) / 1000, y: Math.round((py2 - uy * col) * 1000) / 1000, owner: oa }, { x: Math.round((px2 + ux * col) * 1000) / 1000, y: Math.round((py2 + uy * col) * 1000) / 1000, owner: ob });
    }
  };
  for (const b of st.bonds) shared(atoms[b.a], atoms[b.b], b.order, mol.owners[b.a], mol.owners[b.b]);
  return { atoms, radius, rings, marks };
}
type EditsT = { electrons: Map<number, string>; symbols: Set<number>; charges: Map<number, string> };
function parseEditsDC(text: string): EditsT {
  const eOf: Record<string, string> = { d: "dot", x: "cross", o: "circle", s: "square", n: "gone" };
  const cOf: Record<string, string> = { s: "show", b: "blank", n: "none" };
  const out: EditsT = { electrons: new Map(), symbols: new Set(), charges: new Map() };
  for (const token of text.split("_").slice(0, 200)) {
    const m = /^([esc])(\d{1,3})([a-z]?)$/.exec(token.trim());
    if (!m) continue;
    const [, kind, digits, letter] = m;
    const idx = Number(digits);
    if (kind === "e" && eOf[letter]) out.electrons.set(idx, eOf[letter]);
    else if (kind === "s" && !letter) out.symbols.add(idx);
    else if (kind === "c" && cOf[letter]) out.charges.set(idx, cOf[letter]);
  }
  return out;
}
const MARK_KINDS_DC = ["dot", "cross", "circle", "square"] as const;
const markOfDC = (owner: number, swap: boolean) => MARK_KINDS_DC[swap && owner < 2 ? 1 - owner : Math.min(3, Math.max(0, owner))];
const swappedDC = (kind: string, swap: boolean) => (swap && kind === "dot" ? "cross" : swap && kind === "cross" ? "dot" : kind);
const dotCrossDefaults: Record<string, unknown> = {
  formula: "H2O", which: "", shells: "outer", atomShells: "all", layout: "auto", swap: false, color: false, blank: false,
  charges: "show", edits: "", titleMode: "none", title: "", answerKey: false,
};
const dotCrossRender: Render = (s, W, H, pal) => {
  const d = dotCrossDefaults;
  const formula = strVal(s.formula, "H2O", 40);
  const which = strVal(s.which, "", 40);
  const shellsMode = oneOf(s.shells, ["outer", "all"] as const, "outer");
  const atomShellsMode = oneOf(s.atomShells, ["outer", "all"] as const, "all");
  const layoutMode = oneOf(s.layout, ["auto", "every", "numbered"] as const, "auto");
  const swap = boolVal(s.swap, false);
  const colorOn = boolVal(s.color, false);
  const blankElectrons = boolVal(s.blank, false);
  const chargesMode = oneOf(s.charges, ["show", "blank", "none"] as const, "show");
  const edits = parseEditsDC(strVal(s.edits, "", 1600));
  const read = readSpeciesDC(formula, which);
  if (!read.ok) {
    const iw = Math.max(340, estW(formula, 26) + 40), ih = 150;
    const c = new Ctx(pal, W, H, iw, ih);
    return c.txt(iw / 2, 55, formula || "Dot-and-cross diagram", { size: 24, weight: 700 }) + c.txt(iw / 2, 88, read.message.slice(0, 400), { size: 13 }) + drawFrame(c, s, d, [], iw, ih);
  }
  const allShells = read.kind === "atom" ? atomShellsMode === "all" : shellsMode === "all";
  type Part = { circles: Array<{ x: number; y: number; r: number }>; symbols: Array<{ x: number; y: number; text: string }>; marks: DCMark[]; brackets: Array<{ x: number; y: number; half: number; chargeAt: Pt; chargeText: string }>; counts: Array<{ x: number; y: number; text: string }>; left: number; right: number; top: number; bottom: number };
  const emptyPart = (): Part => ({ circles: [], symbols: [], marks: [], brackets: [], counts: [], left: 0, right: 0, top: 0, bottom: 0 });
  const ionPart = (sym: string, shells: number[], owners: (shell: number, count: number) => number[], all: boolean, charge: number, count = 1): Part => {
    const p = emptyPart();
    const radii = all ? shells.map((_, k) => 28 + k * 17) : [52];
    const firstShell = all ? 0 : shells.length - 1;
    radii.forEach((r, k) => {
      const shell = firstShell + k;
      p.circles.push({ x: 0, y: 0, r });
      const own = owners(shell, shells[shell] ?? 0);
      dcRingAngles(shell, own.length, r).forEach((a, idx) => p.marks.push({ ...dcToXY(0, 0, r, a), owner: own[idx] ?? 0 }));
    });
    p.symbols.push({ x: 0, y: 0, text: sym });
    const outer = radii[radii.length - 1] ?? 52;
    const reach3 = outer + DC_MARK + 1;
    p.left = reach3; p.right = reach3; p.top = reach3; p.bottom = reach3;
    if (charge) {
      const half = Math.round((outer + DC_MARK + 7) * 1000) / 1000;
      const roomW = 0.6 * 20 * 2;
      p.brackets.push({ x: 0, y: 0, half, chargeAt: { x: half + 4, y: Math.round((-half + 7) * 1000) / 1000 }, chargeText: chargeTextOf(charge) });
      p.left = half + 1; p.right = half + 4 + roomW; p.top = half + 12; p.bottom = half + 1;
    }
    if (count > 1) {
      p.counts.push({ x: -p.left - 3, y: 0, text: String(count) });
      p.left += 3 + 0.6 * 30 * String(count).length;
    }
    return p;
  };
  const compoundIon = (ion: { symbol: string; charge: number; shells: number[] }, ownOwner: number, gainedOwner: number, all: boolean, count = 1) => {
    const last = ion.shells.length - 1;
    const gained = Math.max(0, -ion.charge);
    return ionPart(ion.symbol, ion.shells, (shell, n) => (shell === last && gained ? [...Array(Math.max(0, n - gained)).fill(ownOwner), ...Array(gained).fill(gainedOwner)] : Array(n).fill(ownOwner)), all, ion.charge, count);
  };
  const combine = (placed: Array<{ part: Part; x: number; y: number }>): Part => {
    const out = emptyPart();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const { part, x, y } of placed) {
      const mv = <T extends { x: number; y: number }>(t: T): T => ({ ...t, x: t.x + x, y: t.y + y });
      out.circles.push(...part.circles.map(mv));
      out.symbols.push(...part.symbols.map(mv));
      out.marks.push(...part.marks.map(mv));
      out.counts.push(...part.counts.map(mv));
      out.brackets.push(...part.brackets.map((b) => ({ ...mv(b), chargeAt: mv(b.chargeAt) })));
      minX = Math.min(minX, x - part.left); maxX = Math.max(maxX, x + part.right);
      minY = Math.min(minY, y - part.top); maxY = Math.max(maxY, y + part.bottom);
    }
    return { ...out, left: -minX, right: maxX, top: -minY, bottom: maxY };
  };
  const rowParts = (parts: Part[]) => {
    let x = 0;
    return parts.map((part, i) => { if (i) x += part.left; const at3 = { part, x, y: 0 }; x += part.right + 18; return at3; });
  };
  const METALO = 1, NONMETALO = 0;
  let part: Part;
  let effLayout: string = layoutMode;
  if (read.kind === "atom") {
    const a = read.atom!;
    part = combine([{ part: compoundIon({ symbol: a.symbol, charge: a.charge, shells: a.shells }, 0, 1, allShells), x: 0, y: 0 }]);
  } else if (read.kind === "ionic") {
    const cmp = read.compound!;
    if (layoutMode === "auto") effLayout = (cmp.metal.count + cmp.nonMetal.count) > 3 ? "numbered" : "every";
    if (effLayout === "numbered") {
      part = combine(rowParts([compoundIon(cmp.metal, METALO, METALO, allShells, cmp.metal.count), compoundIon(cmp.nonMetal, NONMETALO, METALO, allShells, cmp.nonMetal.count)]));
    } else {
      // shortcut: ions in a row, metal first (upstream centres the minority ion / mirrors anions)
      const seq: Part[] = [];
      for (let i = 0; i < cmp.metal.count; i++) seq.push(compoundIon(cmp.metal, METALO, METALO, allShells));
      for (let i = 0; i < cmp.nonMetal.count; i++) seq.push(compoundIon(cmp.nonMetal, NONMETALO, METALO, allShells));
      part = combine(rowParts(seq));
    }
  } else {
    const mol = read.molecule!;
    const dm = dcDrawMolecule(mol, allShells);
    part = {
      ...emptyPart(),
      circles: [...dm.atoms.map((a) => ({ x: a.x, y: a.y, r: a.r })), ...dm.rings],
      symbols: dm.atoms.map((a) => ({ ...a.label, text: a.symbol })),
      marks: dm.marks,
      left: Math.max(...dm.atoms.map((a) => a.r + DC_MARK + 1 - a.x)), right: Math.max(...dm.atoms.map((a) => a.x + a.r + DC_MARK + 1)),
      top: Math.max(...dm.atoms.map((a) => a.r + DC_MARK + 1 - a.y)), bottom: Math.max(...dm.atoms.map((a) => a.y + a.r + DC_MARK + 1)),
    };
  }
  // Apply edits.
  type DrawnM = DCMark & { kind: string | null };
  const drawnMarks: DrawnM[] = blankElectrons ? [] : part.marks.map((m, i) => {
    const own = MARK_KINDS_DC[Math.min(3, Math.max(0, m.owner))] as string;
    const edit = edits.electrons.get(i);
    if (edit === undefined || edit === own) return { ...m, kind: markOfDC(m.owner, swap) };
    return { ...m, kind: edit === "gone" ? null : swappedDC(edit, swap) };
  }).filter((m) => m.kind !== null) as DrawnM[];
  const drawnSymbols = part.symbols.map((t, i) => ({ ...t, blank: edits.symbols.has(i) }));
  const drawnBrackets = part.brackets.map((b, i) => ({ ...b, mode: edits.charges.get(i) ?? chargesMode }));
  // Answer lines (simplified from figure.ts).
  const ansLines: string[] = [];
  if (read.kind === "atom") {
    const a = read.atom!;
    ansLines.push(`${dcIonName(a.symbol, a.charge)}: ${a.shells.join(",")}${a.charge ? ` (${a.symbol} ${a.charge > 0 ? "loses" : "gains"} ${Math.abs(a.charge)} electron${Math.abs(a.charge) === 1 ? "" : "s"})` : ""}`);
  } else if (read.kind === "ionic") {
    const cmp = read.compound!;
    const lost = `${cmp.metal.charge} electron${cmp.metal.charge === 1 ? "" : "s"}`;
    ansLines.push(cmp.metal.count === 1 && cmp.nonMetal.count === 1 ? `${cmp.metal.symbol} loses ${lost} to ${cmp.nonMetal.symbol}.` : `${cmp.metal.symbol} loses ${lost}; each ${cmp.nonMetal.symbol} gains ${-cmp.nonMetal.charge}.`);
    ansLines.push(`${dcIonName(cmp.metal.symbol, cmp.metal.charge)} ${cmp.metal.shells.join(",")}; ${dcIonName(cmp.nonMetal.symbol, cmp.nonMetal.charge)} ${cmp.nonMetal.shells.join(",")}`);
  } else if (read.kind === "covalent") {
    const mol = read.molecule!;
    const st = mol.structure;
    const groups = new Map<string, { el: string; atoms: number; bonding: number; lone: number }>();
    st.atoms.forEach((a, i) => {
      const bonding = st.bonds.reduce((n, b) => n + (b.a === i || b.b === i ? b.order : 0), 0);
      const key = `${a.element} ${bonding} ${a.lone}`;
      const g = groups.get(key) ?? { el: a.element, atoms: 0, bonding, lone: Math.floor(a.lone / 2) };
      g.atoms++; groups.set(key, g);
    });
    const totalEl = (el: string) => st.atoms.filter((a) => a.element === el).length;
    for (const g of groups.values()) {
      const who = g.atoms === totalEl(g.el) ? (g.atoms === 1 ? g.el : `Each ${g.el}`) : g.atoms === 1 ? `One ${g.el}` : `${g.atoms} of the ${g.el} atoms each`;
      ansLines.push(`${who}: ${g.bonding} bonding pair${g.bonding === 1 ? "" : "s"}, ${g.lone ? `${g.lone} lone pair${g.lone === 1 ? "" : "s"}` : "no lone pairs"}`);
    }
  }
  const { titleH, keyH } = frameHeights(s, d, ansLines);
  const drawnW = part.left + part.right;
  const iw = Math.max(drawnW, 160);
  const ih = part.top + part.bottom + titleH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  const DX = part.left, DY = titleH + part.top;
  let out = "";
  for (const cir of part.circles) out += c.circ(DX + cir.x, DY + cir.y, cir.r, { fill: "none", w: 1.5 });
  const drawMark = (m: DrawnM) => {
    const X = DX + m.x, Y = DY + m.y;
    const paint = colorOn ? seriesPaint(pal, m.owner) : pal.ink;
    if (m.kind === "dot") return c.circ(X, Y, DC_MARK, { fill: paint, paint: "none", w: 0 });
    if (m.kind === "cross") {
      const h2 = DC_MARK * 0.9;
      return c.line(X - h2, Y - h2, X + h2, Y + h2, { paint, w: 1.8 }) + c.line(X - h2, Y + h2, X + h2, Y - h2, { paint, w: 1.8 });
    }
    if (m.kind === "circle") return c.circ(X, Y, DC_MARK, { fill: "none", paint, w: 1.6 });
    return c.rect(X - DC_MARK, Y - DC_MARK, 2 * DC_MARK, 2 * DC_MARK, { fill: "none", paint, sw: 1.6 });
  };
  for (const m of drawnMarks) out += drawMark(m);
  for (const sym of drawnSymbols) {
    if (!sym.blank) out += c.txt(DX + sym.x, DY + sym.y + 8, sym.text, { size: 24 });
    else out += c.line(DX + sym.x - 16, DY + sym.y + 4, DX + sym.x + 16, DY + sym.y + 4, { w: 1.4 });
  }
  for (const b of drawnBrackets) {
    const bx = DX + b.x, by = DY + b.y, half = b.half;
    out += c.path(`M ${fmt(c.X(bx - half + 9))} ${fmt(c.Y(by - half))} H ${fmt(c.X(bx - half))} V ${fmt(c.Y(by + half))} H ${fmt(c.X(bx - half + 9))} M ${fmt(c.X(bx + half - 9))} ${fmt(c.Y(by - half))} H ${fmt(c.X(bx + half))} V ${fmt(c.Y(by + half))} H ${fmt(c.X(bx + half - 9))}`, { w: 1.8 });
    if (b.mode === "show") out += c.txt(DX + b.chargeAt.x, DY + b.chargeAt.y + 7, b.chargeText, { size: 20, anchor: "start" });
    else if (b.mode === "blank") out += c.blankBox(DX + b.chargeAt.x, DY + b.chargeAt.y - 8, 22, 18);
  }
  for (const cnt of part.counts) out += c.txt(DX + cnt.x, DY + cnt.y + 10, cnt.text, { size: 30, anchor: "end" });
  out += drawFrame(c, s, d, ansLines, iw, ih - keyH);
  return out;
};
// ================= Orbital Diagram =================
const orbitalDefaults: Record<string, unknown> = {
  z: 8, charge: 0, rule: "real", order: "filling", core: false, arrows: "full", orbitals: "squares",
  arrangement: "row", symbol: "text", labels: "text", electrons: true, configLine: "none", extra: 0, changes: {},
  titleMode: "none", title: "", answerKey: false,
};
const groundOrbitalsOf = (orbitals: number, electrons: number) => Array.from({ length: orbitals }, (_, i) => (i < electrons - orbitals ? "ud" : i < electrons ? "u" : ""));
function drawnSublevelNames(config: Config, opts: { order: string; core: boolean; extra: number }) {
  let last = -1;
  FILLING_ORDER.forEach((s3, i) => { if (config[s3.name]) last = i; });
  const upTo = Math.min(FILLING_ORDER.length - 1, Math.max(last, 0) + clamp(Math.round(finite(opts.extra, 0)), 0, 3));
  const core = opts.core ? nobleCore(config) : undefined;
  const names = FILLING_ORDER.slice(0, upTo + 1).map((s3) => s3.name).filter((nm) => !core?.sublevels.includes(nm));
  return { core, names: inOrderNames(names, opts.order) };
}
function tidyOrbitalChanges(changes: unknown, config: Config, opts: { order: string; core: boolean; extra: number }): Record<string, string[]> {
  if (!isObj(changes)) return {};
  const { names } = drawnSublevelNames(config, opts);
  const tidy: Record<string, string[]> = {};
  const FILLS = ["", "u", "d", "ud", "uu", "dd"];
  for (const name of names) {
    const orbitals = changes[name];
    const sub = SUBLEVELS.get(name);
    if (!sub || !Array.isArray(orbitals) || orbitals.length !== sub.orbitals) continue;
    if (!orbitals.every((f) => typeof f === "string" && FILLS.includes(f))) continue;
    const ground = groundOrbitalsOf(sub.orbitals, config[name] ?? 0);
    if (orbitals.some((f, i) => f !== ground[i])) tidy[name] = orbitals as string[];
  }
  return tidy;
}
const orbitalRender: Render = (s, W, H, pal) => {
  const d = orbitalDefaults;
  const z = intVal(s.z, 8, 1, 118);
  let charge = intVal(s.charge, 0, -4, 8);
  charge = clamp(charge, Math.max(-4, z - 118), Math.min(z, 8));
  const rule = oneOf(s.rule, ["real", "filling"] as const, "real");
  const order = oneOf(s.order, ["filling", "shell"] as const, "filling");
  const coreOn = boolVal(s.core, false);
  const arrowStyle = oneOf(s.arrows, ["full", "half"] as const, "full");
  const orbStyle = oneOf(s.orbitals, ["squares", "lines"] as const, "squares");
  const arrangement = oneOf(s.arrangement, ["row", "energy"] as const, "row");
  const symMode = oneOf(s.symbol, ["text", "blank", "none"] as const, "text");
  const labMode = oneOf(s.labels, ["text", "blank", "none"] as const, "text");
  const electronsOn = boolVal(s.electrons, true);
  const configMode = oneOf(s.configLine, ["text", "blank", "none"] as const, "none");
  const extra = intVal(s.extra, 0, 0, 3);
  const ground = ionConfig(z, charge, rule);
  const opts = { order, core: coreOn, extra };
  const changes = tidyOrbitalChanges(s.changes, ground, opts);
  const { core, names } = drawnSublevelNames(ground, opts);
  const sublevels = names.map((name) => {
    const sub = SUBLEVELS.get(name)!;
    const fills = electronsOn ? (changes[name] ?? groundOrbitalsOf(sub.orbitals, ground[name] ?? 0)) : Array.from({ length: sub.orbitals }, () => "");
    return { name, orbitals: fills, width: sub.orbitals * 34 + (orbStyle === "lines" ? (sub.orbitals - 1) * 6 : 0) };
  });
  const drawnConfig: Config = {};
  if (core) for (const nm of core.sublevels) drawnConfig[nm] = ground[nm];
  for (const sub of sublevels) drawnConfig[sub.name] = sub.orbitals.reduce((a, f) => a + f.length, 0);
  const symRuns: Array<{ t: string; sup?: boolean }> = [{ t: elementByZ(z)?.symbol ?? "X" }];
  const chTxt = chargeTextOf(charge);
  if (chTxt) symRuns.push({ t: chTxt, sup: true });
  const symW = symMode === "text" ? symRuns.reduce((a, r) => a + estW(r.t, r.sup ? 28 * 0.62 : 28), 0) : symMode === "blank" ? 64 : 0;
  const left = symW ? symW + 22 : 0;
  const rowH = 34 + (labMode === "none" ? 0 : 26);
  const coreTxt = core ? `[${core.symbol}]` : "";
  const coreW = core ? estW(coreTxt, 22) : 0;
  type Placed = { name: string; x: number; y: number; width: number; fills: string[] };
  let placed: Placed[] = [];
  let height = 0;
  if (arrangement === "energy") {
    const upward = [...sublevels].sort((a, b) => fillingIndexOf(a.name) - fillingIndexOf(b.name));
    const letters = [...new Set(upward.map((x) => SUBLEVELS.get(x.name)!.l))].sort((a, b) => a - b);
    const cols = new Map<number, number>();
    let cx2 = 0;
    for (const l of letters) { cols.set(l, cx2); cx2 += (2 * l + 1) * 34 + (orbStyle === "lines" ? (2 * l) * 6 : 0) + 18; }
    const steps = upward.length + (core ? 1 : 0);
    const stepY = (step: number) => (steps - 1 - step) * (rowH + 10);
    const first = core ? 1 : 0;
    placed = upward.map((sub, i) => ({ name: sub.name, x: left + (cols.get(SUBLEVELS.get(sub.name)!.l) ?? 0), y: stepY(first + i), width: sub.width, fills: sub.orbitals }));
    height = Math.max(1, steps - 1) * (rowH + 10) + (core ? 34 : rowH);
  } else {
    let row = 0, x = coreW ? coreW + 12 : 0, widest = 0;
    for (const sub of sublevels) {
      if (x > 0 && x + sub.width > 600) { row++; x = 0; }
      placed.push({ name: sub.name, x: left + x, y: row * (rowH + 18), width: sub.width, fills: sub.orbitals });
      x += sub.width; widest = Math.max(widest, x); x += 18;
    }
    height = (row + 1) * (rowH + 18) - 18;
    void widest;
  }
  const maxRight = Math.max(left + (coreW ? coreW + 12 : 0), ...placed.map((p) => p.x + p.width), left + symW);
  const configPartsDrawn = configParts(drawnConfig, order, coreOn);
  const cfgRuns: Array<{ t: string; sup?: boolean }> = [];
  if (configPartsDrawn.core) cfgRuns.push({ t: `[${configPartsDrawn.core}]` });
  for (const sub of configPartsDrawn.sublevels) { cfgRuns.push({ t: `${cfgRuns.length ? " " : ""}${sub.name}` }, { t: String(sub.electrons), sup: true }); }
  const cfgW = configMode === "text" ? cfgRuns.reduce((a, r) => a + estW(r.t, r.sup ? 20 * 0.62 : 20), 0) : configMode === "blank" ? 300 : 0;
  const ansLines: string[] = [];
  {
    const first = `${speciesNameOf(z, charge)}: ${cfgCount(ground) ? writtenConfig(ground, order, coreOn) : "no electrons"}`;
    ansLines.push(first);
  }
  const { titleH, keyH } = frameHeights(s, d, ansLines);
  const configY = configMode !== "none" ? height + 16 + 20 : 0;
  const iw = Math.max(maxRight, left + cfgW, ...ansLines.map((l) => estW(l, 18)), 160);
  const ih = titleH + height + (configMode !== "none" ? 42 : 0) + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  let out = "";
  const OY = titleH;
  if (symMode === "text") out += c.runTxt(0, OY + 17 + 10, symRuns, { size: 28, anchor: "start", weight: 700 });
  else if (symMode === "blank") out += c.line(0, OY + 29, symW, OY + 29, { w: 1.5 });
  if (core) {
    const cyTop = arrangement === "energy" ? OY + height - rowH : OY;
    out += c.txt(left, cyTop + 17 + 8, coreTxt, { size: 22, anchor: "start" });
  }
  const drawArrow = (ax: number, ay: number, spin: string, orbW: number) => {
    const TIP = 6, HEAD = 7;
    const positions = spin.length === 1 ? [orbW / 2] : spin === "ud" && arrowStyle === "half" ? [orbW * 0.4, orbW * 0.6] : [orbW * 0.32, orbW * 0.68];
    let s2 = "";
    [...spin].forEach((sp, idx) => {
      const x = ax + positions[idx % positions.length];
      const fromY = sp === "u" ? ay + 34 - TIP : ay + TIP;
      const toY = sp === "u" ? ay + TIP : ay + 34 - TIP;
      const back = sp === "u" ? HEAD : -HEAD;
      s2 += c.line(x, fromY, x, toY, { w: 2 });
      if (arrowStyle === "half") s2 += c.line(x, toY, x + (sp === "u" ? -1 : 1) * (HEAD - 2), toY + back, { w: 2 });
      else s2 += c.polyline([{ x: x - (HEAD - 2), y: toY + back }, { x, y: toY }, { x: x + HEAD - 2, y: toY + back }], { w: 2 });
    });
    return s2;
  };
  for (const p of placed) {
    const fills = p.fills;
    fills.forEach((fill, i) => {
      const off = i * 34 + (orbStyle === "lines" ? i * 6 : 0);
      const ox3 = p.x + off, oy3 = OY + p.y;
      if (orbStyle === "squares") out += c.rect(ox3, oy3, 34, 34, { sw: 1.5 });
      else out += c.line(ox3, oy3 + 34, ox3 + 34, oy3 + 34, { w: 2 });
      if (fill) out += drawArrow(ox3, oy3, fill, 34);
    });
    if (labMode === "text") out += c.txt(p.x + p.width / 2, OY + p.y + 54, p.name, { size: 16 });
    else if (labMode === "blank") {
      const wdt = Math.min(p.width, 40);
      out += c.line(p.x + (p.width - wdt) / 2, OY + p.y + 56, p.x + (p.width + wdt) / 2, OY + p.y + 56, { w: 1.2 });
    }
  }
  if (configMode === "text") out += c.runTxt(left, OY + configY, cfgRuns, { size: 20, anchor: "start" });
  else if (configMode === "blank") out += c.line(left, OY + configY + 2, left + cfgW, OY + configY + 2, { w: 1.2 });
  out += drawFrame(c, s, d, ansLines, iw, ih - keyH);
  return out;
};

// ================= Line Spectrum =================
type LSLine = readonly [number, number];
const LS_ELEMENTS: Array<{ symbol: string; name: string; lines: LSLine[] }> = [
  { symbol: "H", name: "Hydrogen", lines: [[410.2, 70000], [434.0, 90000], [486.1, 180000], [656.3, 500000]] },
  { symbol: "He", name: "Helium", lines: [[447.1, 200], [471.3, 30], [492.2, 20], [501.6, 100], [587.6, 500], [667.8, 100], [706.5, 200]] },
  { symbol: "Li", name: "Lithium", lines: [[460.3, 13], [610.4, 320], [670.8, 3600]] },
  { symbol: "Na", name: "Sodium", lines: [[568.8, 9], [589.0, 80000], [589.6, 40000], [616.1, 2]] },
  { symbol: "K", name: "Potassium", lines: [[404.4, 18], [404.7, 17], [580.2, 17], [583.2, 17], [691.1, 19], [693.9, 20], [766.5, 25], [769.9, 24]] },
  { symbol: "Ca", name: "Calcium", lines: [[422.7, 50], [445.5, 30], [558.9, 27], [612.2, 29], [616.2, 30], [643.9, 35], [646.3, 34], [649.4, 32]] },
  { symbol: "Sr", name: "Strontium", lines: [[460.7, 29000], [483.2, 2900], [496.2, 2500], [548.1, 2700], [640.8, 3100], [679.1, 7000], [687.8, 12000], [707.0, 14000]] },
  { symbol: "Ba", name: "Barium", lines: [[553.5, 1830], [577.8, 740], [606.3, 840], [611.1, 880], [634.2, 900], [648.3, 1770], [649.9, 1060], [659.5, 740]] },
  { symbol: "Cu", name: "Copper", lines: [[465.1, 2000], [510.6, 1500], [515.3, 2000], [521.8, 2500], [570.0, 1500], [578.2, 1500]] },
  { symbol: "Zn", name: "Zinc", lines: [[468.0, 540000], [472.2, 1000000], [481.1, 1100000], [636.2, 240000]] },
  { symbol: "Cd", name: "Cadmium", lines: [[467.8, 200], [480.0, 300], [508.6, 1000], [643.8, 2000]] },
  { symbol: "Hg", name: "Mercury", lines: [[404.7, 12000], [407.8, 1000], [435.8, 12000], [546.1, 6000], [577.0, 1000], [579.1, 900]] },
  { symbol: "Ne", name: "Neon", lines: [[540.1, 20000], [585.2, 20000], [614.3, 10000], [640.2, 20000], [650.7, 15000], [659.9, 10000], [692.9, 100000], [703.2, 85000]] },
  { symbol: "Ar", name: "Argon", lines: [[415.9, 400], [420.1, 400], [425.9, 200], [451.1, 100], [675.3, 150], [687.1, 150], [696.5, 10000], [706.7, 10000]] },
  { symbol: "Kr", name: "Krypton", lines: [[427.4, 1000], [432.0, 1000], [446.4, 800], [557.0, 2000], [587.1, 3000]] },
];
const LS_BY_SYMBOL = new Map(LS_ELEMENTS.map((e) => [e.symbol, e]));
type LSStrip = { type: string; id: number; element?: string; name?: string; lines?: string; of?: number[] };
const LS_DEFAULT_STRIPS: LSStrip[] = [
  { type: "element", id: 1, element: "H" }, { type: "element", id: 2, element: "He" }, { type: "element", id: 3, element: "Na" }, { type: "mixture", id: 4, name: "Unknown", of: [1, 3] },
];
function tidyStripsLS(v: unknown): LSStrip[] {
  if (!Array.isArray(v)) return LS_DEFAULT_STRIPS.map((x) => ({ ...x }));
  const strips: LSStrip[] = [];
  const used = new Set<number>();
  for (const raw of list(v, 8)) {
    if (!isObj(raw)) continue;
    let id = typeof raw.id === "number" && Number.isInteger(raw.id) && raw.id > 0 ? raw.id : 0;
    if (!id || used.has(id)) id = Math.max(0, ...used) + 1;
    if (raw.type === "element" && typeof raw.element === "string" && LS_BY_SYMBOL.has(raw.element)) { used.add(id); strips.push({ type: "element", id, element: raw.element }); }
    else if (raw.type === "custom") { used.add(id); strips.push({ type: "custom", id, name: clampStr(raw.name, 30), lines: clampStr(raw.lines, 200) }); }
    else if (raw.type === "mixture") { used.add(id); strips.push({ type: "mixture", id, name: clampStr(raw.name, 30), of: Array.isArray(raw.of) ? raw.of.filter((n): n is number => typeof n === "number").slice(0, 512) : [] }); }
  }
  if (!strips.length) return LS_DEFAULT_STRIPS.map((x) => ({ ...x }));
  const mixable = new Set(strips.filter((x) => x.type !== "mixture").map((x) => x.id));
  for (const s3 of strips) if (s3.type === "mixture") s3.of = [...new Set((s3.of ?? []).filter((id) => mixable.has(id)))];
  return strips;
}
function parseCustomLines(text: string): number[] {
  const lines: number[] = [];
  for (const piece of text.split(/[\s,;]+/).filter(Boolean).slice(0, 512)) {
    const nm = Number(piece);
    if (Number.isFinite(nm) && nm >= 100 && nm <= 2000 && lines.length < 30 && !lines.includes(nm)) lines.push(nm);
  }
  return lines.sort((a, b) => a - b);
}
function lsElementLines(sym: string, relative: boolean): Array<{ nm: number; strength: number }> {
  const el = LS_BY_SYMBOL.get(sym);
  if (!el) return [];
  const strongest = Math.max(...el.lines.map((l) => l[1]));
  return el.lines.map(([nm, inten]) => ({ nm, strength: relative ? Math.max(0.3, Math.pow(inten / strongest, 0.35)) : 1 }));
}
const lsBucket = (nm: number) => (nm < 440 ? 0 : nm < 490 ? 5 : nm < 510 ? 1 : nm < 580 ? 3 : nm < 645 ? 2 : 4);
const lineSpectrumDefaults: Record<string, unknown> = {
  strips: LS_DEFAULT_STRIPS, style: "emission", strength: "uniform", labels: "names", from: 400, to: 700,
  ticks: "10", numbers: "50", axis: "bottom", axisTitleMode: "text", axisTitle: "Wavelength (nm)",
  titleMode: "none", title: "", answerKey: false,
};
const lineSpectrumRender: Render = (s, W, H, pal) => {
  const d = lineSpectrumDefaults;
  const strips = tidyStripsLS(s.strips);
  const style = oneOf(s.style, ["emission", "absorption", "print"] as const, "emission");
  const relative = oneOf(s.strength, ["uniform", "relative"] as const, "uniform") === "relative";
  const labelsMode = oneOf(s.labels, ["names", "symbols", "blank", "none"] as const, "names");
  let from = num(s.from, 400, 380, 780), to = num(s.to, 700, 380, 780);
  if (from > to) [from, to] = [to, from];
  if (to - from < 20) { to = Math.min(780, from + 20); from = to - 20; }
  const ticksMode = oneOf(s.ticks, ["none", "5", "10", "20", "25", "50"] as const, "10");
  const numbersMode = oneOf(s.numbers, ["10", "20", "25", "50", "100"] as const, "50");
  const axisMode = oneOf(s.axis, ["bottom", "each", "none"] as const, "bottom");
  const axisTitleMode = oneOf(s.axisTitleMode, ["text", "none"] as const, "text");
  const axisTitle = strVal(s.axisTitle, "Wavelength (nm)", 60);
  const linesOfStrip = (strip: LSStrip): Array<{ nm: number; strength: number }> => {
    if (strip.type === "element") return lsElementLines(strip.element ?? "", relative);
    if (strip.type === "custom") return parseCustomLines(strip.lines ?? "").map((nm) => ({ nm, strength: 1 }));
    const byNm = new Map<number, { nm: number; strength: number }>();
    for (const part of strips.filter((x) => x.type !== "mixture" && (strip.of ?? []).includes(x.id))) {
      for (const ln of linesOfStrip(part)) { const had = byNm.get(ln.nm); if (!had || had.strength < ln.strength) byNm.set(ln.nm, ln); }
    }
    return [...byNm.values()].sort((a, b) => a.nm - b.nm);
  };
  const labelOf = (strip: LSStrip) => {
    if (labelsMode === "none") return null;
    if (strip.type === "element") return labelsMode === "blank" ? { blank: true as const } : { text: labelsMode === "symbols" ? strip.element ?? "" : LS_BY_SYMBOL.get(strip.element ?? "")?.name ?? "" };
    const nm = (strip.name ?? "").trim();
    return nm ? { text: nm } : null;
  };
  const labelsArr = strips.map(labelOf);
  const labelW = Math.max(0, ...labelsArr.map((l) => (!l ? 0 : "blank" in l ? 110 : estW(l.text, 17))));
  const x0 = Math.max(labelW ? labelW + 12 : 0, 18);
  const PLOT_W = 600, STRIP_H = 44, STRIP_GAP = 14;
  const AXIS_H = 8 + 14 + 8;
  const axisTitleH = axisTitleMode === "text" && axisTitle.trim() ? 27 : 0;
  const axisHH = AXIS_H + axisTitleH;
  const xOf = (nm: number) => x0 + ((nm - from) / (to - from)) * PLOT_W;
  let y = 0;
  const drawn = strips.map((strip, i) => {
    const axis = axisMode === "each" || (axisMode === "bottom" && i === strips.length - 1);
    const linesAll = linesOfStrip(strip).filter((l) => l.nm >= from && l.nm <= to);
    const rec = { y, label: labelsArr[i], lines: linesAll, axis };
    y += STRIP_H + (axis ? axisHH : 0) + (i < strips.length - 1 ? STRIP_GAP : 0);
    return rec;
  });
  const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : a);
  const isMult = (nm: number, of: number) => Math.abs(nm / of - Math.round(nm / of)) < 1e-9;
  const ticksList: Array<{ x: number; major: boolean; number?: string }> = [];
  {
    const every = Number(numbersMode), tickN = ticksMode === "none" ? every : Number(ticksMode);
    const step = gcd2(tickN, every) || 1;
    for (let k = Math.ceil(from / step - 1e-9); k * step <= to + 1e-9 && ticksList.length < 512; k++) {
      const nm = Math.round(k * step * 1000) / 1000;
      const major = isMult(nm, every);
      if (!major && !isMult(nm, tickN)) continue;
      ticksList.push({ x: xOf(nm), major, ...(major ? { number: String(nm) } : {}) });
    }
  }
  const ansLines: string[] = [];
  for (const m of strips.filter((x) => x.type === "mixture")) {
    const names = strips.filter((x) => x.type !== "mixture" && (m.of ?? []).includes(x.id)).map((x) => (x.type === "element" ? (LS_BY_SYMBOL.get(x.element ?? "")?.name.toLowerCase() ?? "") : (x.name ?? "").trim() || "unnamed"));
    const list = names.length <= 1 ? (names[0] ?? "nothing") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    ansLines.push(`${(m.name ?? "").trim() || "Mixture"}: ${list}`);
  }
  if (labelsMode === "blank") {
    const blanks = strips.flatMap((x) => (x.type === "element" ? [LS_BY_SYMBOL.get(x.element ?? "")?.name ?? ""] : [])).filter(Boolean);
    if (blanks.length) ansLines.unshift(`Top to bottom: ${blanks.join(", ")}`);
  }
  const { titleH, keyH } = frameHeights(s, d, ansLines);
  const iw = x0 + PLOT_W + 18;
  const ih = titleH + y + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  let out = "";
  const lineWBase = style === "print" ? 2.5 : 3;
  for (const strip of drawn) {
    const sy = titleH + strip.y;
    if (strip.label && "text" in strip.label) out += c.txt(x0 - 12, sy + STRIP_H / 2 + 6, strip.label.text, { size: 17, anchor: "end", weight: 700 });
    else if (strip.label) out += c.line(0, sy + STRIP_H / 2 + 8, x0 - 12, sy + STRIP_H / 2 + 8, { w: 1.5 });
    if (style === "emission") out += c.rect(x0, sy, PLOT_W, STRIP_H, { fill: pal.ink, paint: "none", sw: 0 });
    else if (style === "absorption") {
      for (let nm = from; nm < to; nm += 10) {
        const segTo = Math.min(to, nm + 10);
        out += c.rect(xOf(nm), sy, Math.max(1, xOf(segTo) - xOf(nm)), STRIP_H, { fill: seriesPaint(pal, lsBucket((nm + segTo) / 2)), paint: "none", sw: 0 });
      }
    } else out += c.rect(x0, sy, PLOT_W, STRIP_H, { fill: pal.mode === "print" ? "#ffffff" : "none", paint: "none", sw: 0 });
    for (const ln of strip.lines) {
      const paint = style === "emission" ? seriesPaint(pal, lsBucket(ln.nm)) : pal.ink;
      const wdt = lineWBase * (relative ? 0.7 + 0.6 * ln.strength : 1);
      out += c.line(xOf(ln.nm), sy, xOf(ln.nm), sy + STRIP_H, { paint, w: wdt, opacity: relative ? clamp(ln.strength, 0.25, 1) : 1 });
    }
    out += c.rect(x0, sy, PLOT_W, STRIP_H, { sw: 1.5 });
    if (strip.axis) {
      const ay = sy + STRIP_H;
      for (const t of ticksList) out += c.line(t.x, ay, t.x, ay + (t.major ? 8 : 4), { w: 1.5 });
      for (const t of ticksList) if (t.number) out += c.txt(t.x, ay + 8 + 14 + 2, t.number, { size: 14 });
      if (axisTitleMode === "text" && axisTitle.trim()) out += c.txt(x0 + PLOT_W / 2, ay + AXIS_H + 15 + 4, axisTitle, { size: 15, weight: 700 });
    }
  }
  out += drawFrame(c, s, d, ansLines, iw, ih - keyH);
  return out;
};
// ================= Photoelectron Spectrum =================
const PES_TEXTBOOK: Record<number, number[]> = {
  1: [1.31], 2: [2.37], 3: [6.26, 0.52], 4: [11.5, 0.9], 5: [19.3, 1.36, 0.8], 6: [28.6, 1.72, 1.09], 7: [39.6, 2.45, 1.4], 8: [52.6, 3.12, 1.31], 9: [67.2, 3.88, 1.68], 10: [84.0, 4.68, 2.08],
  11: [104, 6.84, 3.67, 0.5], 12: [126, 9.07, 5.31, 0.74], 13: [151, 12.1, 7.79, 1.09, 0.58], 14: [178, 15.1, 10.3, 1.46, 0.79], 15: [208, 18.7, 13.5, 1.95, 1.01], 16: [239, 22.7, 16.5, 2.05, 1.0],
  17: [273, 26.8, 20.2, 2.44, 1.25], 18: [309, 31.5, 24.1, 2.82, 1.52], 19: [347, 37.1, 29.1, 3.93, 2.38, 0.42], 20: [390, 42.7, 34.0, 4.65, 2.9, 0.59],
};
const PES_TEXTBOOK_ORDER = ["1s", "2s", "2p", "3s", "3p", "4s"];
const PES_LOTZ: Record<number, string> = {
  21: "4494 503 408 403 55 33 33 8 0 6.54", 22: "4970 567 465 459 64 39 38 8 0 6.82", 23: "5470 633 525 518 72 44 43 8 0 6.74", 24: "5995 702 589 580 80 49 48 8.25 0 6.765",
  25: "6544 775 656 645 89 55 53 9 0 7.434", 26: "7117 851 726 713 98 61 59 9 0 7.87", 27: "7715 931 800 785 107 68 66 9 0 7.864", 28: "8338 1015 877 860 117 75 73 10 10 7.635",
  29: "8986 1103 958 938 127 82 80 11 10.4 7.726", 30: "9663 1198 1047 1024 141 94 91 12 11.2 9.394", 31: "10371 1302 1146 1119 162 111 107 21 20 11 6",
  32: "11107 1413 1251 1220 184 130 125 33 32 14.3 7.9", 33: "11871 1531 1362 1327 208 151 145 46 45 17 9.81", 34: "12662 1656 1479 1439 234 173 166 61 60 20.15 9.75",
  35: "13481 1787 1602 1556 262 197 189 77 76 23.8 11.85", 36: "14327 1927 1731 1678 292 222 214 95 93.8 27.51 14.67 14",
  37: "15203 2068 1867 1807 325 251 242 116 114 32 16 15.3 0 0 0 0 4.18", 38: "16108 2219 2010 1943 361 283 273 139 137 40 23 22 0 0 0 0 5.69",
  39: "17041 2375 2158 2083 397 315 304 163 161 48 30 29 6.38 0 0 0 6.48", 40: "18002 2536 2311 2227 434 348 335 187 185 56 35 33 8.61 0 0 0 6.84",
  41: "18990 2702 2469 2375 472 382 367 212 209 62 40 38 7.17 0 0 0 6.88", 42: "20006 2872 2632 2527 511 416 399 237 234 68 45 42 8.56 0 0 0 7.1",
  43: "21050 3048 2800 2683 551 451 432 263 259 74 49 45 8.6 0 0 0 7.28", 44: "22123 3230 2973 2844 592 488 466 290 286 81 53 49 8.5 0 0 0 7.37",
  45: "23225 3418 3152 3010 634 526 501 318 313 87 58 53 9.56 0 0 0 7.46", 46: "24357 3611 3337 3180 677 565 537 347 342 93 63 57 8.78 8.34",
  47: "25520 3812 3530 3357 724 608 577 379 373 101 69 63 11 10 0 0 7.58", 48: "26715 4022 3732 3542 775 655 621 415 408 112 78 71 14 13 0 0 8.99",
  49: "27944 4242 3943 3735 830 707 669 455 447 126 90 82 21 20 0 0 10 5.79", 50: "29204 4469 4160 3933 888 761 719 497 489 141 102 93 29 28 0 0 12 7.34",
  51: "30496 4703 4385 4137 949 817 771 542 533 157 114 104 38 37 0 0 15 8.64", 52: "31820 4945 4618 4347 1012 876 825 589 578 174 127 117 48 46 0 0 17.84 9.01",
  53: "33176 5195 4858 4563 1078 937 881 638 626 193 141 131 58 56 0 0 20.61 10.45", 54: "34565 5452 5106 4785 1149 1001 939 689 676 213 157 147 69.5 67.5 0 0 23.4 13.44 12.13",
};
const PES_LOTZ_SHELLS: Array<[string, Array<[number, number]>]> = [
  ["1s", [[0, 2]]], ["2s", [[1, 2]]], ["2p", [[2, 2], [3, 4]]], ["3s", [[4, 2]]], ["3p", [[5, 2], [6, 4]]], ["3d", [[7, 4], [8, 6]]],
  ["4s", [[9, 2]]], ["4p", [[10, 2], [11, 4]]], ["4d", [[12, 4], [13, 6]]], ["4f", [[14, 6], [15, 8]]], ["5s", [[16, 2]]], ["5p", [[17, 2], [18, 4]]],
];
function pesBinding(z: number): Record<string, number> {
  if (PES_TEXTBOOK[z]) return Object.fromEntries(PES_TEXTBOOK[z].map((mj, i) => [PES_TEXTBOOK_ORDER[i], mj]));
  const row = PES_LOTZ[z];
  if (!row) return {};
  const ev = row.split(" ").map(Number);
  const out: Record<string, number> = {};
  for (const [name, shells] of PES_LOTZ_SHELLS) {
    const found = shells.filter(([i]) => ev[i] > 0);
    if (!found.length) continue;
    const w = found.reduce((a, [, h]) => a + h, 0);
    out[name] = (found.reduce((a, [i, h]) => a + ev[i] * h, 0) / w) * 0.0964853;
  }
  return out;
}
type PesPeak = { sublevel: string; electrons: number; energy: number };
function pesPeaks(z: number, unit: string): PesPeak[] {
  const cfg = atomConfig(z, "real");
  const en = pesBinding(z);
  return FILLING_ORDER.filter((s3) => cfg[s3.name] && en[s3.name]).map((s3) => ({ sublevel: s3.name, electrons: cfg[s3.name], energy: unit === "eV" ? en[s3.name] / 0.0964853 : en[s3.name] })).sort((a, b) => b.energy - a.energy);
}
function energyTextOf(v: number) {
  const x = finite(v, 0);
  if (x >= 1000) return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (x >= 100) return String(Math.round(x));
  if (x >= 10) return x.toFixed(1);
  return x.toFixed(2);
}
const pesDefaults: Record<string, unknown> = {
  z: 11, compare: 0, unit: "MJ/mol", scale: "log", peaks: "peaks", sublevels: "text", counts: false, energies: false,
  yNumbers: true, gridlines: true, names: true, labelSize: "medium", titleMode: "none", title: "", answerKey: false,
};
const LABEL_SCALE_MAP: Record<string, number> = { small: 0.8, medium: 1, large: 1.4 };
const pesRender: Render = (s, W, H, pal) => {
  const d = pesDefaults;
  const z = intVal(s.z, 11, 1, 54);
  let compare = intVal(s.compare, 0, 0, 54);
  if (compare === z) compare = 0;
  const unit = oneOf(s.unit, ["MJ/mol", "eV"] as const, "MJ/mol");
  const scale = oneOf(s.scale, ["log", "broken", "linear"] as const, "log");
  const peakStyle = oneOf(s.peaks, ["peaks", "bars"] as const, "peaks");
  const subMode = oneOf(s.sublevels, ["text", "blank", "none"] as const, "text");
  const countsOn = boolVal(s.counts, false);
  const energiesOn = boolVal(s.energies, false);
  const yNumbersOn = boolVal(s.yNumbers, true);
  const gridOn = boolVal(s.gridlines, true);
  const namesOn = boolVal(s.names, true);
  const labelScale = ownGet(LABEL_SCALE_MAP, oneOf(s.labelSize, ["small", "medium", "large"] as const, "medium")) ?? 1;
  const main = pesPeaks(z, unit);
  const other = compare ? pesPeaks(compare, unit) : [];
  const all = [...main, ...other];
  const PW = 640, PH = 280;
  const fs = 14 * labelScale, charW = fs * 0.6, lineH = fs * 1.25;
  // Energy axis stretches (condensed port of upstream energyAxis).
  type Stretch = { top: number; bottom: number; x0: number; x1: number; log: boolean };
  const niceStep = (rough: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(rough, 1e-12))); const m = rough / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
  const nextStep = (st: number) => niceStep(st * 1.9);
  const tickTextOf = (v: number, step: number) => { const dec = Math.max(0, -Math.floor(Math.log10(Math.max(step, 1e-12)) + 1e-9)); return Number(v.toFixed(dec)).toLocaleString("en-US", { maximumFractionDigits: dec }); };
  const xIn = (st: Stretch, e: number) => (st.log ? st.x0 + ((Math.log10(st.top) - Math.log10(Math.max(e, 1e-12))) / (Math.log10(st.top) - Math.log10(st.bottom))) * (st.x1 - st.x0) : st.x0 + ((st.top - e) / (st.top - st.bottom || 1)) * (st.x1 - st.x0));
  const energies = all.map((p) => p.energy).filter((e) => Number.isFinite(e) && e > 0);
  const stretches: Stretch[] = [];
  const ticks: Array<{ x: number; major: boolean }> = [];
  const numbers: Array<{ x: number; text: string }> = [];
  if (energies.length) {
    const maxE = Math.max(...energies), minE = Math.min(...energies);
    if (scale === "log") {
      const hiK = Math.ceil(Math.log10(maxE * 1.15)), loK = Math.floor(Math.log10(minE / 1.15));
      const st: Stretch = { top: 10 ** hiK, bottom: 10 ** loK, x0: 0, x1: PW, log: true };
      stretches.push(st);
      for (let k = loK; k <= hiK && ticks.length < 512; k++) {
        ticks.push({ x: xIn(st, 10 ** k), major: true });
        numbers.push({ x: xIn(st, 10 ** k), text: tickTextOf(10 ** k, 10 ** k) });
        if (k < hiK) for (let m = 2; m <= 9; m++) ticks.push({ x: xIn(st, m * 10 ** k), major: false });
      }
    } else if (scale === "linear") {
      const apart = (step: number) => Math.max(tickTextOf(maxE * 1.08, step).length, tickTextOf(0, step).length) * charW + 12;
      let step = niceStep((maxE * 1.08) / 6);
      let guard = 0;
      while ((step / (maxE * 1.08)) * PW < apart(step) && guard++ < 40) step = nextStep(step);
      const topE = Math.ceil((maxE * 1.08) / step) * step;
      const st: Stretch = { top: topE, bottom: 0, x0: 0, x1: PW, log: false };
      stretches.push(st);
      for (let k = 0; k * step <= topE + step / 1e6 && ticks.length < 512; k++) { ticks.push({ x: xIn(st, k * step), major: true }); numbers.push({ x: xIn(st, k * step), text: tickTextOf(k * step, step) }); }
    } else {
      const sortedE = [...energies].sort((a, b) => b - a);
      const groups: Array<{ high: number; low: number; count: number }> = [];
      for (const e of sortedE) { const last = groups[groups.length - 1]; if (last && last.low / e < 2.5) { last.low = e; last.count++; } else groups.push({ high: e, low: e, count: 1 }); }
      const weights = groups.map((g) => g.count + 1);
      const totalW2 = weights.reduce((a, b) => a + b, 0);
      const room = PW - 18 * Math.max(0, groups.length - 1);
      let xx = 0;
      groups.forEach((g, i) => {
        const padE = g.high === g.low ? g.high * 0.12 : Math.max((g.high - g.low) * 0.3, g.high * 0.06);
        const above = i > 0 ? Math.sqrt(groups[i - 1].low * g.high) : Infinity;
        const below = i < groups.length - 1 ? Math.sqrt(g.low * groups[i + 1].high) : 0;
        const st: Stretch = { top: Math.min(g.high + padE, above), bottom: Math.max(0, g.low - padE, below), x0: xx, x1: xx + (room * weights[i]) / totalW2, log: false };
        stretches.push(st);
        const range = st.top - st.bottom || 1;
        const pxPer = (st.x1 - st.x0) / range;
        const apartB = (step: number) => Math.max(tickTextOf(st.top, step).length, tickTextOf(st.bottom, step).length) * charW + 12;
        let step = niceStep(range / 4);
        let guard = 0;
        while (step * pxPer < apartB(step) && guard++ < 40) step = nextStep(step);
        const inset = Math.max(range * 0.04, (apartB(step) / 2 + 4) / Math.max(pxPer, 1e-9));
        const vals: number[] = [];
        for (let v = Math.ceil((st.bottom + inset) / step) * step; v <= st.top - inset + step / 1e6 && vals.length < 40; v += step) vals.push(v);
        if (!vals.length) { const mid = (st.top + st.bottom) / 2; const stp = 10 ** Math.floor(Math.log10(Math.max(range / 2, 1e-12))); vals.push(Math.round(mid / stp) * stp); }
        for (const v of vals) { ticks.push({ x: xIn(st, v), major: true }); numbers.push({ x: xIn(st, v), text: tickTextOf(v, step) }); }
        xx = st.x1 + 18;
      });
    }
  }
  if (!stretches.length) stretches.push({ top: 1000, bottom: 0.1, x0: 0, x1: PW, log: true });
  numbers.sort((a, b) => a.x - b.x);
  const xOfE = (e: number) => { const st = stretches.find((s3) => e <= s3.top && e >= s3.bottom) ?? stretches[0]; return xIn(st, clamp(finite(e, st.bottom), Math.min(st.top, st.bottom), Math.max(st.top, st.bottom))); };
  const most = all.length ? Math.max(...all.map((p) => p.electrons)) : 6;
  const yTop = most + (most <= 4 ? 1 : 2);
  const yStepN = yTop > 10 ? 2 : 1;
  const yOfN = (n: number) => PH - (n / yTop) * PH;
  const yTicks = Array.from({ length: Math.floor(yTop / yStepN) + 1 }, (_, k) => k * yStepN);
  const peakPts = (x: number, h: number) => {
    const pts: Pt[] = [];
    for (let k = -24; k <= 24; k++) { const t = (k / 24) * 4 * 3.2; pts.push({ x: x + t, y: PH - h * Math.exp(-(t * t) / (2 * 3.2 * 3.2)) }); }
    return pts;
  };
  type DP = { x: number; top: number; h: number };
  const drawP = (p: PesPeak): DP => { const x = xOfE(p.energy); const h = PH - yOfN(p.electrons); return { x, top: PH - h, h }; };
  const mainD = main.map(drawP), otherD = other.map(drawP);
  type Lab = { x: number; y: number; lines: Array<{ text: string } | { blank: number }>; w: number };
  const labelsP: Lab[] = [];
  main.forEach((p, i) => {
    const lines: Lab["lines"] = [];
    const cnt = countsOn ? String(p.electrons) : "";
    if (subMode === "text") lines.push({ text: `${p.sublevel}${cnt ? superscript(cnt) : ""}` });
    else if (subMode === "blank") lines.push({ blank: 30 });
    else if (cnt) lines.push({ text: cnt });
    if (energiesOn) lines.push({ text: energyTextOf(p.energy) });
    if (!lines.length) return;
    const w = Math.max(...lines.map((l) => ("text" in l ? l.text.length * charW : l.blank)));
    const x = mainD[i].x;
    const under = [...mainD, ...otherD].filter((cc) => Math.abs(cc.x - x) < w / 2 + 6.4);
    let yTop2 = Math.min(...under.map((cc) => cc.top)) - 6;
    const hgt = lines.length * lineH;
    for (let moved = true; moved;) {
      moved = false;
      for (const l of labelsP) {
        const apart2 = Math.abs(l.x - x) >= (l.w + w) / 2 + 4;
        const clear = yTop2 - hgt >= l.y + 6 || yTop2 <= l.y - l.lines.length * lineH - 6;
        if (!apart2 && !clear) { yTop2 = l.y - l.lines.length * lineH - 6; moved = true; }
      }
    }
    labelsP.push({ x, y: yTop2, lines, w });
  });
  const labelsTop = Math.min(0, ...labelsP.map((l) => l.y - l.lines.length * lineH));
  const zsKey = compare ? [z, compare] : [z];
  const keyNamesP = zsKey.map((zz, i) => (namesOn ? elementByZ(zz)?.symbol ?? "X" : `Element ${"AB"[i]}`));
  const keyShown = !!compare || namesOn;
  const ansLines: string[] = zsKey.map((zz, i) => {
    const el = elementByZ(zz);
    const line = `${el?.name ?? "Element"} (${el?.symbol ?? "X"}): ${writtenConfig(atomConfig(zz, "real"))}`;
    return !namesOn && compare ? `${"AB"[i]}: ${line}` : line;
  });
  const { titleH, keyH } = frameHeights(s, d, ansLines);
  const yNumW = yNumbersOn ? Math.max(...yTicks.map((t) => String(t).length)) * charW + 10 : 4;
  const leftM = Math.min(-yNumW - fs, ...labelsP.map((l) => l.x - l.w / 2), 0);
  const numberY = PH + fs + 6;
  const xTitleY = numberY + fs * 1.2 + 10;
  const topM = Math.min(labelsTop, keyShown ? labelsTop - fs * 1.8 : 0);
  const rightM = Math.max(PW, ...numbers.map((n) => n.x + n.text.length * charW / 2), ...labelsP.map((l) => l.x + l.w / 2));
  const bottomM = xTitleY + fs * 0.4;
  const intrinsicW = rightM - leftM;
  const intrinsicH = bottomM - topM;
  const iw = intrinsicW, ih = titleH + intrinsicH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  const OX = -leftM, OY = titleH - topM;
  const PX2 = (v: number) => OX + v, PY2 = (v: number) => OY + v;
  let out = "";
  if (gridOn) for (const t of yTicks.slice(1)) out += c.line(PX2(0), PY2(yOfN(t)), PX2(PW), PY2(yOfN(t)), { paint: pal.muted, w: 1, opacity: 0.3 });
  // Compared element first (dashed, behind), then the main one, in intrinsic coords.
  const drawPeaks = (set: DP[], dashed: boolean) => {
    let s2 = "";
    for (const p of set) {
      if (peakStyle === "bars") {
        s2 += dashed ? c.rect(PX2(p.x - 4), PY2(p.top), 8, p.h, { fill: "none", paint: pal.muted, sw: 1.8, dash: "5 4" }) : c.rect(PX2(p.x - 4), PY2(p.top), 8, p.h, { fill: pal.ink, paint: "none", sw: 0 });
      } else {
        const pts = peakPts(p.x, p.h).map((q) => ({ x: PX2(q.x), y: PY2(q.y) }));
        s2 += c.polyline(pts, { paint: dashed ? pal.muted : pal.ink, w: dashed ? 2 : 2.2, dash: dashed ? "5 4" : undefined });
      }
    }
    return s2;
  };
  out += drawPeaks(otherD, true);
  out += drawPeaks(mainD, false);
  out += c.line(PX2(0), PY2(0), PX2(0), PY2(PH), { w: 2 });
  for (const st of stretches) out += c.line(PX2(st.x0), PY2(PH), PX2(st.x1), PY2(PH), { w: 2 });
  for (const t of ticks) out += c.line(PX2(t.x), PY2(PH), PX2(t.x), PY2(PH + (t.major ? 6 : 3.5)), { w: 1.5 });
  for (const t of yTicks) out += c.line(PX2(-5), PY2(yOfN(t)), PX2(0), PY2(yOfN(t)), { w: 1.5 });
  stretches.slice(1).forEach((st, i) => {
    for (const bx of [stretches[i].x1, st.x0]) out += c.line(PX2(bx - 3), PY2(PH + 6), PX2(bx + 3), PY2(PH - 6), { w: 1.5 });
  });
  for (const n of numbers) out += c.txt(PX2(n.x), PY2(numberY), n.text, { size: fs });
  if (yNumbersOn) for (const t of yTicks) out += c.txt(PX2(-9), PY2(yOfN(t) + fs * 0.35), String(t), { size: fs, anchor: "end" });
  for (const l of labelsP) {
    l.lines.forEach((line, k) => {
      const yy = PY2(l.y - k * lineH);
      if ("text" in line) out += c.txt(PX2(l.x), yy - fs * 0.2, line.text, { size: fs, weight: k === 0 ? 700 : 400 });
      else out += c.line(PX2(l.x - line.blank / 2), yy, PX2(l.x + line.blank / 2), yy, { w: 1.2 });
    });
  }
  if (keyShown) {
    const keyY = PY2(labelsTop - fs * 0.9);
    let kx = PX2(PW);
    const entries = keyNamesP.map((nm, i) => ({ name: nm, dashed: i === 1, sample: !!compare }));
    [...entries].reverse().forEach((e2) => {
      const ew = e2.name.length * charW * 1.05 + (compare ? 38 : 0);
      kx -= ew;
      if (e2.sample) {
        out += c.line(kx, keyY - fs * 0.35, kx + 30, keyY - fs * 0.35, { paint: e2.dashed ? pal.muted : pal.ink, w: 2, dash: e2.dashed ? "5 4" : undefined });
        out += c.txt(kx + 38, keyY, e2.name, { size: fs, anchor: "start", weight: 700 });
      } else out += c.txt(kx, keyY, e2.name, { size: fs, anchor: "start", weight: 700 });
      kx -= 22;
    });
  }
  out += c.txt(PX2(PW / 2), PY2(xTitleY), `Binding energy (${unit})`, { size: fs * 1.1, weight: 700 });
  out += c.txt(PX2(-yNumW - fs * 0.9 + fs * 2.2), PY2(PH / 2), "Relative number of electrons", { size: fs, weight: 400 });
  out += drawFrame(c, s, d, ansLines, iw, ih - keyH);
  return out;
};

// ================= Mass Spectrum =================
type Iso = readonly [number, number, number];
const ISOTOPES: Record<number, Iso[]> = {
  1: [[1, 1.00782503223, 99.9885], [2, 2.01410177812, 0.0115]], 2: [[3, 3.0160293201, 0.0002], [4, 4.00260325413, 99.9998]],
  3: [[6, 6.0151228874, 7.59], [7, 7.0160034366, 92.41]], 4: [[9, 9.012183065, 100]], 5: [[10, 10.01293695, 19.9], [11, 11.00930536, 80.1]],
  6: [[12, 12, 98.93], [13, 13.00335483507, 1.07]], 7: [[14, 14.00307400443, 99.636], [15, 15.00010889888, 0.364]],
  8: [[16, 15.99491461957, 99.757], [17, 16.99913175650, 0.038], [18, 17.99915961286, 0.205]], 9: [[19, 18.99840316273, 100]],
  10: [[20, 19.9924401762, 90.48], [21, 20.993846685, 0.27], [22, 21.991385114, 9.25]], 11: [[23, 22.9897692820, 100]],
  12: [[24, 23.985041697, 78.99], [25, 24.985836976, 10], [26, 25.982592968, 11.01]], 13: [[27, 26.98153853, 100]],
  14: [[28, 27.97692653465, 92.223], [29, 28.97649466490, 4.685], [30, 29.973770136, 3.092]], 15: [[31, 30.97376199842, 100]],
  16: [[32, 31.9720711744, 94.99], [33, 32.9714589098, 0.75], [34, 33.967867004, 4.25], [36, 35.96708071, 0.01]],
  17: [[35, 34.968852682, 75.76], [37, 36.965902602, 24.24]], 18: [[36, 35.967545105, 0.3336], [38, 37.96273211, 0.0629], [40, 39.9623831237, 99.6035]],
  19: [[39, 38.9637064864, 93.2581], [40, 39.963998166, 0.0117], [41, 40.9618252579, 6.7302]],
  20: [[40, 39.962590863, 96.941], [42, 41.95861783, 0.647], [43, 42.95876644, 0.135], [44, 43.95548156, 2.086], [46, 45.9536890, 0.004], [48, 47.95252276, 0.187]],
  21: [[45, 44.95590828, 100]], 22: [[46, 45.95262772, 8.25], [47, 46.95175879, 7.44], [48, 47.94794198, 73.72], [49, 48.94786568, 5.41], [50, 49.94478689, 5.18]],
  23: [[50, 49.94715601, 0.25], [51, 50.94395704, 99.75]], 24: [[50, 49.94604183, 4.345], [52, 51.94050623, 83.789], [53, 52.94064815, 9.501], [54, 53.93887916, 2.365]],
  25: [[55, 54.93804391, 100]], 26: [[54, 53.93960899, 5.845], [56, 55.93493633, 91.754], [57, 56.93539284, 2.119], [58, 57.93327443, 0.282]],
  27: [[59, 58.93319429, 100]], 28: [[58, 57.93534241, 68.0769], [60, 59.93078588, 26.2231], [61, 60.93105557, 1.1399], [62, 61.92834537, 3.6345], [64, 63.92796682, 0.9256]],
  29: [[63, 62.92959772, 69.15], [65, 64.92778970, 30.85]], 30: [[64, 63.92914201, 49.17], [66, 65.92603381, 27.73], [67, 66.92712775, 4.04], [68, 67.92484455, 18.45], [70, 69.9253192, 0.61]],
  31: [[69, 68.9255735, 60.108], [71, 70.92470258, 39.892]], 32: [[70, 69.92424875, 20.52], [72, 71.922075826, 27.45], [73, 72.923458956, 7.76], [74, 73.921177761, 36.52], [76, 75.921402726, 7.75]],
  33: [[75, 74.92159457, 100]], 34: [[74, 73.922475934, 0.86], [76, 75.919213704, 9.23], [77, 76.919914154, 7.6], [78, 77.91730928, 23.69], [80, 79.9165218, 49.8], [82, 81.9166995, 8.82]],
  35: [[79, 78.9183376, 50.69], [81, 80.9162897, 49.31]], 36: [[78, 77.92036494, 0.355], [80, 79.91637808, 2.286], [82, 81.91348273, 11.593], [83, 82.91412716, 11.5], [84, 83.9114977282, 56.987], [86, 85.9106106269, 17.279]],
  37: [[85, 84.9117897379, 72.17], [87, 86.9091805310, 27.83]], 38: [[84, 83.9134191, 0.56], [86, 85.9092606, 9.86], [87, 86.9088775, 7], [88, 87.9056125, 82.58]],
  39: [[89, 88.9058403, 100]], 40: [[90, 89.9046977, 51.47], [91, 90.9056396, 11.23], [92, 91.9050347, 17.16], [94, 93.9063108, 17.36], [96, 95.9082714, 2.78]],
  41: [[93, 92.9063730, 100]], 42: [[92, 91.90680796, 14.649], [94, 93.90508490, 9.187], [95, 94.90583877, 15.873], [96, 95.90467612, 16.673], [97, 96.90601812, 9.582], [98, 97.90540482, 24.292], [100, 99.9074718, 9.744]],
  44: [[96, 95.90759025, 5.54], [98, 97.9052868, 1.87], [99, 98.9059341, 12.76], [100, 99.9042143, 12.6], [101, 100.9055769, 17.06], [102, 101.9043441, 31.55], [104, 103.9054275, 18.62]],
  45: [[103, 102.9054980, 100]], 46: [[102, 101.9056022, 1.02], [104, 103.9040305, 11.14], [105, 104.9050796, 22.33], [106, 105.9034804, 27.33], [108, 107.9038916, 26.46], [110, 109.90517220, 11.72]],
  47: [[107, 106.9050916, 51.839], [109, 108.9047553, 48.161]],
  48: [[106, 105.9064599, 1.245], [108, 107.9041834, 0.888], [110, 109.90300661, 12.47], [111, 110.90418287, 12.795], [112, 111.90276287, 24.109], [113, 112.90440813, 12.227], [114, 113.90336509, 28.754], [116, 115.90476315, 7.512]],
  49: [[113, 112.90406184, 4.281], [115, 114.903878776, 95.719]], 50: [[112, 111.90482387, 0.97], [114, 113.9027827, 0.66], [115, 114.903344699, 0.34], [116, 115.90174280, 14.54], [117, 116.90295398, 7.68], [118, 117.90160657, 24.22], [119, 118.90331117, 8.59], [120, 119.90220163, 32.58], [122, 121.9034438, 4.63], [124, 123.9052766, 5.79]],
  51: [[121, 120.9038120, 57.21], [123, 122.9042132, 42.79]],
  52: [[120, 119.9040593, 0.09], [122, 121.9030435, 2.55], [123, 122.9042698, 0.89], [124, 123.9028171, 4.74], [125, 124.9044299, 7.07], [126, 125.9033109, 18.84], [128, 127.90446128, 31.74], [130, 129.906222748, 34.08]],
  53: [[127, 126.9044719, 100]],
  54: [[124, 123.9058920, 0.095], [126, 125.9042983, 0.089], [128, 127.9035310, 1.91], [129, 128.9047808611, 26.401], [130, 129.903509349, 4.071], [131, 130.90508406, 21.232], [132, 131.9041550856, 26.909], [134, 133.90539466, 10.436], [136, 135.907214484, 8.857]],
  78: [[190, 189.9599297, 0.012], [192, 191.9610387, 0.782], [194, 193.9626809, 32.864], [195, 194.9647917, 33.775], [196, 195.96495209, 25.211], [198, 197.9678949, 7.356]],
  79: [[197, 196.96656879, 100]],
  80: [[196, 195.9658326, 0.15], [198, 197.96676860, 10.04], [199, 198.96828064, 16.94], [200, 199.96832659, 23.14], [201, 200.97030284, 13.17], [202, 201.97064340, 29.74], [204, 203.97349398, 6.82]],
  82: [[204, 203.9730440, 1.4], [206, 205.9744657, 24.1], [207, 206.9758973, 22.1], [208, 207.9766525, 52.4]],
  92: [[234, 234.0409523, 0.0054], [235, 235.0439301, 0.7204], [238, 238.0507884, 99.2742]],
};
const ISO_ZS = Object.keys(ISOTOPES).map(Number);
const MS_SYMBOLS = ISO_ZS.map((z) => elementByZ(z)?.symbol ?? "").filter(Boolean);
type MSPeak = { mz: number; mass: number; pct: number };
function msElementPeaks(sym: string): MSPeak[] {
  const z = ISO_ZS.find((zz) => elementByZ(zz)?.symbol === sym) ?? 12;
  return (ISOTOPES[z] ?? []).map(([mz, mass, pct]) => ({ mz, mass, pct }));
}
const fixedTrim = (v: number) => {
  const t = finite(v, 0).toFixed(6);
  const trimmed = t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, "") : t;
  return trimmed === "-0" || trimmed === "" ? "0" : trimmed;
};
const msAbundanceText = (v: number) => { const x = finite(v, 0); if (x === 100) return "100"; if (x > 0 && x < 0.1) return fixedTrim(x); return x.toFixed(2); };
const massDefaults: Record<string, unknown> = {
  source: "element", element: "Mg", isotopes: [{ mass: 10, pct: 20 }, { mass: 11, pct: 80 }], name: "Element X",
  scale: "percent", abundances: true, names: true, leaveOut: 0, answerKey: false, xFit: true,
  xFrom: "22", xTo: "28", xStep: "0.5", xEvery: 2, yFrom: "0", yTo: "100", yStep: "10", yEvery: 1,
  title: "", titleMode: "none", xTitle: "Mass-to-charge ratio (m/z)", xTitleMode: "text", yTitle: "Abundance (%)", yTitleMode: "text",
  xLabel: "x", xLabelMode: "none", yLabel: "y", yLabelMode: "none",
  xStartCap: "none", xEndCap: "none", yStartCap: "none", yEndCap: "none", minor: 0, labelSize: "medium",
};
function tidyTypedIsotopes(v: unknown): Array<{ mass: number; pct: number }> {
  const fb = [{ mass: 10, pct: 20 }, { mass: 11, pct: 80 }];
  if (typeof v === "string") {
    const pairs = v.slice(0, 400).split("_").slice(0, 6);
    const out: Array<{ mass: number; pct: number }> = [];
    for (const pr of pairs) { const m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(pr); if (!m) return fb; out.push({ mass: Number(m[1]), pct: Number(m[2]) }); }
    return out.length && out.every((o) => o.mass >= 1 && o.mass <= 300 && o.pct >= 0 && o.pct <= 100) ? out : fb;
  }
  if (!Array.isArray(v)) return fb;
  const out: Array<{ mass: number; pct: number }> = [];
  for (const it of list(v, 6)) {
    if (!isObj(it)) continue;
    const mass = typeof it.mass === "number" ? it.mass : NaN, pct = typeof it.pct === "number" ? it.pct : NaN;
    if (Number.isFinite(mass) && mass >= 1 && mass <= 300 && Number.isFinite(pct) && pct >= 0 && pct <= 100) out.push({ mass, pct });
  }
  return out.length ? out : fb;
}
const massRender: Render = (s, W, H, pal) => {
  const source = oneOf(s.source, ["element", "custom"] as const, "element");
  const elemSym = oneOf(s.element, MS_SYMBOLS as string[], "Mg");
  const typed = tidyTypedIsotopes(s.isotopes);
  const peaks: MSPeak[] = source === "element" ? msElementPeaks(elemSym) : typed.map((t) => ({ mz: Math.round(t.mass), mass: t.mass, pct: t.pct })).sort((a, b) => a.mass - b.mass);
  const scale = oneOf(s.scale, ["percent", "relative"] as const, "percent");
  const abundancesOn = boolVal(s.abundances, true);
  const namesOn = boolVal(s.names, true);
  let leaveOut = intVal(s.leaveOut, 0, 0, 300);
  if (!peaks.some((p) => p.mz === leaveOut)) leaveOut = 0;
  const xFit = boolVal(s.xFit, true);
  const parseAxisNum = (v: unknown, fb: number) => { const t = typeof v === "string" ? v.slice(0, 40).replace("−", "-").trim() : ""; const n = t === "" ? NaN : Number(t); return Number.isFinite(n) ? n : fb; };
  const axisRange = (fromV: unknown, toV: unknown, stepV: unknown, fb: [number, number, number]) => {
    let from = parseAxisNum(fromV, fb[0]), to = parseAxisNum(toV, fb[1]), step = parseAxisNum(stepV, fb[2]);
    if (!(to > from) || !(step > 0) || !Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(step)) { from = fb[0]; to = fb[1]; step = fb[2]; }
    let blocks = clamp(Math.ceil((to - from) / step - 1e-9), 1, 50);
    return { from, to: from + blocks * step, step, blocks };
  };
  let xAxis: ReturnType<typeof axisRange>;
  if (xFit && peaks.length) {
    const mzs = peaks.map((p) => p.mz);
    const lo = Math.min(...mzs), hi = Math.max(...mzs);
    const span = Math.max(hi - lo + 2, 6);
    const STEPS = [0.5, 1, 2, 5, 10, 20, 50];
    const step = STEPS.find((st) => span / st + 2 <= 50) ?? 50;
    const fromF = Math.floor(Math.max(0, Math.floor((lo + hi - span) / 2)) / step) * step;
    const toF = Math.ceil(Math.max(fromF + span, hi + 1) / step) * step;
    xAxis = axisRange(String(fromF), String(toF), String(step), [22, 28, 0.5]);
  } else xAxis = axisRange(s.xFrom, s.xTo, s.xStep, [22, 28, 0.5]);
  const yAxis = axisRange(s.yFrom, s.yTo, s.yStep, [0, 100, 10]);
  const xEvery = [1, 2, 5, 10, 0].includes(Number(s.xEvery)) ? Number(s.xEvery) : 2;
  const yEvery = [1, 2, 5, 10, 0].includes(Number(s.yEvery)) ? Number(s.yEvery) : 1;
  const labelScale = ownGet(LABEL_SCALE_MAP, oneOf(s.labelSize, ["small", "medium", "large"] as const, "medium")) ?? 1;
  const fs = 14 * labelScale;
  const tallest = peaks.length ? Math.max(...peaks.map((p) => p.pct)) : 1;
  const heights = peaks.map((p) => (scale === "percent" || !tallest ? p.pct : (p.pct / tallest) * 100));
  const peakTexts = peaks.map((p, i) => (scale === "relative" ? msAbundanceText(heights[i]) : `${source === "custom" ? fixedTrim(p.pct) : msAbundanceText(p.pct)}%`));
  const relMass = (() => { const tot = peaks.reduce((a, p) => a + p.pct, 0); return tot > 0 ? peaks.reduce((a, p) => a + p.mass * p.pct, 0) / tot : null; })();
  const nameOfMs = source === "element" ? (elementBySymbolMap.get(elemSym)?.name ?? elemSym) : (strVal(s.name, "Element X", 40).trim() || "Element X");
  const ansLines: string[] = [];
  {
    const who = source === "element" ? `${nameOfMs} (${elemSym})` : nameOfMs;
    ansLines.push(`${who}: relative atomic mass ${relMass === null ? "not known" : relMass.toFixed(2)}`);
    const li = peaks.findIndex((p) => p.mz === leaveOut);
    if (li >= 0) ansLines.push(`Missing peak: m/z ${peaks[li].mz}, ${peakTexts[li]}`);
  }
  const titleMode = oneOf(s.titleMode, ["text", "blank", "none"] as const, "none");
  const xTitleMode = oneOf(s.xTitleMode, ["text", "blank", "none"] as const, "text");
  const yTitleMode = oneOf(s.yTitleMode, ["text", "blank", "none"] as const, "text");
  const Y_TITLES: Record<string, string> = { percent: "Abundance (%)", relative: "Relative abundance" };
  let yTitle = strVal(s.yTitle, "Abundance (%)", 400);
  if (yTitle === Y_TITLES.percent || yTitle === Y_TITLES.relative) yTitle = ownGet(Y_TITLES, scale) ?? yTitle;
  const titleTxt = strVal(s.title, "", 400), xTitleTxt = strVal(s.xTitle, "Mass-to-charge ratio (m/z)", 400);
  const titleHH = titleMode !== "none" ? 28 : 0;
  const nameHH = namesOn ? 24 : 0;
  const topExtra = titleHH + nameHH;
  const PLOT_W = 560, PLOT_H = 300;
  const L = 54, Rr = 16, T = 8, B = 44;
  const iw = L + PLOT_W + Rr;
  const ih = topExtra + T + PLOT_H + B + (xTitleMode !== "none" ? 24 : 0) + (boolVal(s.answerKey, false) ? ansLines.length * 19 + 8 : 0);
  const c = new Ctx(pal, W, H, iw, ih);
  const OY = topExtra + T;
  const px = (v: number) => L + ((v - xAxis.from) / (xAxis.to - xAxis.from || 1)) * PLOT_W;
  const py = (v: number) => OY + PLOT_H - ((v - yAxis.from) / (yAxis.to - yAxis.from || 1)) * PLOT_H;
  let out = "";
  if (titleMode === "text" && titleTxt.trim()) out += c.txt(iw / 2, Math.max(18, titleHH - 6), titleTxt, { size: 19, weight: 700 });
  else if (titleMode === "blank") out += c.blankLine(iw / 2 - 60, Math.max(18, titleHH - 6), 120);
  if (namesOn) out += c.txt(L + PLOT_W, titleHH + 18, nameOfMs, { size: fs * 1.2, anchor: "end", weight: 700 });
  // grid
  for (let i = 0; i <= xAxis.blocks; i++) {
    const xv = xAxis.from + i * xAxis.step;
    out += c.line(px(xv), OY, px(xv), OY + PLOT_H, { paint: pal.muted, w: 1, opacity: 0.25 });
    if (xEvery && i % xEvery === 0) out += c.txt(px(xv), OY + PLOT_H + 16, String(Number(xv.toFixed(6))), { size: 11 });
  }
  for (let i = 0; i <= yAxis.blocks; i++) {
    const yv = yAxis.from + i * yAxis.step;
    out += c.line(L, py(yv), L + PLOT_W, py(yv), { paint: pal.muted, w: 1, opacity: 0.25 });
    if (yEvery && i % yEvery === 0) out += c.txt(L - 6, py(yv) + 4, String(Number(yv.toFixed(6))), { size: 11, anchor: "end" });
  }
  out += c.line(L, py(yAxis.from), L + PLOT_W, py(yAxis.from), { w: 2 });
  out += c.line(L, py(yAxis.from), L, py(yAxis.to), { w: 2 });
  // bars + labels (stacked)
  type PL = { x: number; y: number; text: string; w: number };
  const pls: PL[] = [];
  peaks.forEach((p, i) => {
    if (p.mz < xAxis.from || p.mz > xAxis.to || p.mz === leaveOut) return;
    const xv = px(p.mz);
    const topY = py(Math.min(heights[i], yAxis.to));
    const botY = py(yAxis.from);
    out += c.rect(xv - 5, topY, 10, Math.max(0, botY - topY), { fill: pal.ink, paint: "none", sw: 0 });
    if (!abundancesOn) return;
    const wdt = peakTexts[i].length * fs * 0.6;
    let ly = topY - 6;
    for (let moved = true; moved;) {
      moved = false;
      for (const l of pls) {
        const apart3 = Math.abs(l.x - xv) >= (l.w + wdt) / 2 + 4;
        const clear = ly - fs >= l.y + 4 || ly <= l.y - fs - 4;
        if (!apart3 && !clear) { ly = l.y - fs - 4; moved = true; }
      }
    }
    pls.push({ x: xv, y: ly, text: peakTexts[i], w: wdt });
  });
  for (const l of pls) out += c.txt(l.x, l.y, l.text, { size: fs, weight: 700 });
  if (yTitleMode === "text" && yTitle.trim()) out += c.txt(L - 40, OY + 10, yTitle, { size: fs, anchor: "start", weight: 700 });
  else if (yTitleMode === "blank") out += c.blankLine(L - 40, OY + 12, 30);
  if (xTitleMode === "text" && xTitleTxt.trim()) out += c.txt(L + PLOT_W / 2, OY + PLOT_H + 38, xTitleTxt, { size: fs, weight: 700 });
  else if (xTitleMode === "blank") out += c.blankLine(L + PLOT_W / 2 - 60, OY + PLOT_H + 40, 120);
  if (boolVal(s.answerKey, false)) ansLines.forEach((ln, i) => { out += c.txt(iw / 2, OY + PLOT_H + B + 24 + i * 19, ln, { size: 14 }); });
  return out;
};
// ================= Electrochemical Cells =================
const CELL_METALS = ["Mg", "Al", "Zn", "Fe", "Ni", "Pb", "Cu", "Ag"] as const;
const METAL_INFO: Record<string, { name: string; ion: string; potential: number }> = {
  Mg: { name: "magnesium", ion: "Mg²⁺", potential: -2.37 }, Al: { name: "aluminum", ion: "Al³⁺", potential: -1.66 },
  Zn: { name: "zinc", ion: "Zn²⁺", potential: -0.76 }, Fe: { name: "iron", ion: "Fe²⁺", potential: -0.44 },
  Ni: { name: "nickel", ion: "Ni²⁺", potential: -0.25 }, Pb: { name: "lead", ion: "Pb²⁺", potential: -0.13 },
  Cu: { name: "copper", ion: "Cu²⁺", potential: 0.34 }, Ag: { name: "silver", ion: "Ag⁺", potential: 0.8 },
};
const metalInfoOf = (m: string) => ownGet(METAL_INFO, m) ?? METAL_INFO.Zn;
function cellOf(left: string, right: string) {
  const anode = metalInfoOf(left).potential < metalInfoOf(right).potential ? "left" : "right";
  return { anode, cathode: anode === "left" ? "right" : "left", voltage: Math.round(Math.abs(metalInfoOf(right).potential - metalInfoOf(left).potential) * 100) / 100 };
}
function cellReactions(left: string, right: string) {
  const cell = cellOf(left, right);
  const sides: Record<string, string> = { left, right };
  const anode = sides[cell.anode], cathode = sides[cell.cathode];
  const ionCh = (ion: string) => { const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹"; const nn = [...ion].map((ch) => digits.indexOf(ch)).filter((d) => d >= 0); return nn.length ? Number(nn.join("")) : 1; };
  const na = ionCh(metalInfoOf(anode).ion), nc = ionCh(metalInfoOf(cathode).ion);
  const gcd3 = (a: number, b: number): number => (b ? gcd3(b, a % b) : a);
  const lcm = (na * nc) / gcd3(na, nc);
  const times = (k: number, what: string) => `${k === 1 ? "" : k}${what}`;
  const electrons = (n: number) => `${n === 1 ? "" : n}e⁻`;
  return {
    oxidation: `${anode}(s) → ${metalInfoOf(anode).ion}(aq) + ${electrons(na)}`,
    reduction: `${metalInfoOf(cathode).ion}(aq) + ${electrons(nc)} → ${cathode}(s)`,
    overall: `${times(lcm / na, anode)}(s) + ${times(lcm / nc, metalInfoOf(cathode).ion)}(aq) → ${times(lcm / na, metalInfoOf(anode).ion)}(aq) + ${times(lcm / nc, cathode)}(s)`,
  };
}
const cellDefaults: Record<string, unknown> = {
  left: "Zn", right: "Cu", meter: "digital", reading: "table", voltage: 1.1, labels: true, electrodes: false, electronFlow: false,
  titleMode: "none", title: "", answerKey: false,
};
const cellRender: Render = (s, W, H, pal) => {
  const d = cellDefaults;
  let left = oneOf(s.left, CELL_METALS, "Zn");
  let right = oneOf(s.right, CELL_METALS, "Cu");
  if (left === right) right = left === "Cu" ? "Zn" : "Cu";
  const meter = oneOf(s.meter, ["digital", "dial", "coil"] as const, "digital");
  const readingMode = oneOf(s.reading, ["table", "typed"] as const, "table");
  const voltageTyped = clamp(Math.round(num(s.voltage, 1.1, 0, 9.99) * 100) / 100, 0, 9.99);
  const labelsOn = boolVal(s.labels, true);
  const electrodesOn = boolVal(s.electrodes, false);
  const flowOn = boolVal(s.electronFlow, false);
  const cell = cellOf(left, right);
  const voltage = readingMode === "typed" ? voltageTyped : cell.voltage;
  const reading = voltage.toFixed(2);
  const rxn = cellReactions(left, right);
  const ansLines = [
    `Anode: ${left === cell.anode ? left : right} (−) · Cathode: ${left === cell.cathode ? left : right} (+) · E°cell = ${reading} V`,
    `Anode (oxidation): ${rxn.oxidation}`, `Cathode (reduction): ${rxn.reduction}`, `Overall: ${rxn.overall}`,
  ];
  const aids = (side: string) => (side === "left" ? left : right);
  const { titleH, keyH } = frameHeights(s, d, ansLines);
  const IW = 560, IH = (electrodesOn ? 398 : 370) + titleH + keyH;
  const c = new Ctx(pal, W, H, IW, IH);
  const OY = titleH;
  const MID = 280, WIRE_Y = 60;
  const BEAKERS: Record<string, { x: number; strip: number; leg: number }> = { left: { x: 40, strip: 100, leg: 170 }, right: { x: 360, strip: 460, leg: 390 } };
  const meterBox = meter === "digital" ? { x: MID - 70, y: 24, w: 140, h: 72 } : meter === "dial" ? { x: MID - 75, y: 12, w: 150, h: 98 } : { x: MID - 40, y: WIRE_Y, w: 80, h: 0 };
  let out = "";
  const Y = (v: number) => OY + v;
  for (const side of ["left", "right"] as const) {
    const b = BEAKERS[side];
    out += c.rect(b.x, Y(205), 160, 155, { fill: pal.ink, fillOpacity: 0.07, paint: "none", sw: 0 });
    out += c.line(b.x, Y(205), b.x + 160, Y(205), { paint: pal.accent, w: 1.5 });
  }
  const bridgePts: Pt[] = [];
  {
    const lx = BEAKERS.left.leg, rx2 = BEAKERS.right.leg;
    bridgePts.push({ x: lx, y: Y(290) }, { x: lx, y: Y(165) });
    for (let k = 1; k <= 6; k++) { const t = k / 6; bridgePts.push({ x: lx + 20 * Math.sin((t * Math.PI) / 2), y: Y(165 - 20 * (1 - Math.cos((t * Math.PI) / 2))) }); }
    bridgePts.push({ x: rx2 - 20, y: Y(145) });
    for (let k = 1; k <= 6; k++) { const t = k / 6; bridgePts.push({ x: rx2 - 20 + 20 * Math.sin((t * Math.PI) / 2), y: Y(145 + 20 * Math.sin((t * Math.PI) / 2)) }); }
    bridgePts.push({ x: rx2, y: Y(290) });
  }
  // White knockout ribbon behind the ink stroke (fill only; print contract allows no white stroke).
  const knockoutFill = pal.mode === "print" ? "#ffffff" : "none";
  {
    const hw = 8.5;
    const leftPts: Pt[] = [], rightPts: Pt[] = [];
    bridgePts.forEach((p, i) => {
      const prev = bridgePts[Math.max(0, i - 1)], next = bridgePts[Math.min(bridgePts.length - 1, i + 1)];
      let dx = next.x - prev.x, dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      leftPts.push({ x: p.x - dy * hw, y: p.y + dx * hw });
      rightPts.push({ x: p.x + dy * hw, y: p.y - dx * hw });
    });
    out += c.polyline([...leftPts, ...rightPts.reverse()], { fill: knockoutFill, paint: "none", close: true, w: 0.5 });
  }
  out += c.polyline(bridgePts, { paint: pal.ink, w: 15 });
  for (const side of ["left", "right"] as const) {
    const b = BEAKERS[side];
    out += c.path(`M ${fmt(c.X(b.x - 6))} ${fmt(c.Y(Y(170)))} L ${fmt(c.X(b.x))} ${fmt(c.Y(Y(176)))} V ${fmt(c.Y(Y(360)))} H ${fmt(c.X(b.x + 160))} V ${fmt(c.Y(Y(176)))} L ${fmt(c.X(b.x + 166))} ${fmt(c.Y(Y(170)))}`, { w: 2.5 });
  }
  const metalPaint = (m: string) => seriesPaint(pal, Math.max(0, CELL_METALS.indexOf(m as (typeof CELL_METALS)[number])));
  for (const side of ["left", "right"] as const) {
    const b = BEAKERS[side];
    out += c.rect(b.strip - 11, Y(110), 22, 210, { fill: metalPaint(aids(side)), sw: 1.5 });
    const endX = side === "left" ? meterBox.x : meterBox.x + meterBox.w;
    out += c.polyline([{ x: b.strip, y: Y(110) }, { x: b.strip, y: Y(WIRE_Y) }, { x: endX, y: Y(WIRE_Y) }], { w: 2.5 });
    out += c.circ(b.strip, Y(110), 3.5, {});
  }
  if (meter === "coil") {
    const pts: Pt[] = [];
    const loops = 5, rr = 11, turns = loops + 0.5, pitch2 = (80 - 2 * rr) / turns, x0c = MID - 40, steps = Math.round(turns * 48);
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * turns * 2 * Math.PI;
      pts.push({ x: x0c + rr - rr * Math.cos(t) + (pitch2 * t) / (2 * Math.PI), y: Y(WIRE_Y - 1.4 * rr * Math.sin(t)) });
    }
    out += c.polyline(pts, { w: 2.5 });
  } else {
    out += c.rect(meterBox.x, Y(meterBox.y), meterBox.w, meterBox.h, { fill: pal.ink, fillOpacity: 0.05, sw: 2, rx: 8 });
    if (meter === "digital") {
      out += c.rect(MID - 46, Y(32), 92, 42, { fill: pal.ink, fillOpacity: 0.1, sw: 1.2, rx: 3 });
      // shortcut: reading as text instead of seven-segment digits
      out += c.txt(MID, Y(66), reading, { size: 28, weight: 700 });
      out += c.txt(MID, Y(90), "V", { size: 13, weight: 700 });
    } else {
      const on2 = (v: number, r: number) => { const a = ((150 - (v / 4) * 120) * Math.PI) / 180; return { x: MID + r * Math.cos(a), y: Y(96 - r * Math.sin(a)) }; };
      const arcPts: Pt[] = [];
      for (let k = 0; k <= 20; k++) arcPts.push(on2((k / 20) * 4, 62));
      out += c.polyline(arcPts, { w: 1.5 });
      for (let i2 = 0; i2 <= 20; i2++) {
        const v = i2 / 5;
        const major = Number.isInteger(v);
        const a3 = on2(v, 62), b3 = on2(v, 62 - (major ? 10 : 5));
        out += c.line(a3.x, a3.y, b3.x, b3.y, { w: major ? 1.6 : 1 });
        if (major) { const n2 = on2(v, 62 - 21); out += c.txt(n2.x, n2.y + 5, String(v), { size: 13 }); }
      }
      out += c.txt(meterBox.x + 14, Y(meterBox.y + 22), "V", { size: 14, weight: 700 });
      const needle = on2(clamp(voltage, 0, 4), 58);
      out += c.line(MID, Y(96), needle.x, needle.y, { paint: seriesPaint(pal, 2), w: 2 });
      out += c.circ(MID, Y(96), 4, {});
    }
    for (const side of ["left", "right"] as const) {
      const x2 = side === "left" ? meterBox.x : meterBox.x + meterBox.w;
      out += c.circ(x2, Y(WIRE_Y), 5, { fill: knockoutFill, w: 2 });
      const isCath = side === cell.cathode;
      out += c.txt(side === "left" ? meterBox.x + 12 : meterBox.x + meterBox.w - 12, Y(meterBox.y + meterBox.h - 8), isCath ? "+" : "−", { size: 17, weight: 700, paint: isCath ? seriesPaint(pal, 2) : pal.ink });
    }
  }
  if (flowOn) {
    const flowRight = cell.anode === "left";
    for (const side of ["left", "right"] as const) {
      const [a3, b3] = side === "left" ? [BEAKERS.left.strip + 25, meterBox.x - 15] : [meterBox.x + meterBox.w + 15, BEAKERS.right.strip - 25];
      const from = flowRight ? a3 : b3, to = flowRight ? b3 : a3;
      const dir = Math.sign(to - from) || 1;
      out += c.line(from, Y(42), to - dir * 8, Y(42), { paint: seriesPaint(pal, 5), w: 2 });
      out += c.polyline([{ x: to, y: Y(42) }, { x: to - dir * 10, y: Y(37) }, { x: to - dir * 10, y: Y(47) }], { fill: seriesPaint(pal, 5), paint: "none", close: true, w: 0.5 });
      out += c.txt((from + to) / 2, Y(33), "e⁻", { size: 15, paint: seriesPaint(pal, 5) });
    }
  }
  if (labelsOn) {
    for (const side of ["left", "right"] as const) {
      const b = BEAKERS[side];
      out += c.txt(side === "left" ? b.strip - 19 : b.strip + 19, Y(150), aids(side), { size: 18, anchor: side === "left" ? "end" : "start", weight: 700 });
      out += c.txt(b.x + 80, Y(346), `${metalInfoOf(aids(side)).ion}(aq)`, { size: 16 });
    }
    out += c.txt(MID, Y(182), "Salt bridge", { size: 15 });
  }
  if (electrodesOn) {
    for (const side of ["left", "right"] as const) {
      const b = BEAKERS[side];
      out += c.txt(b.x + 80, Y(388), side === cell.anode ? "Anode (−)" : "Cathode (+)", { size: 17, weight: 700 });
    }
  }
  out += drawFrame(c, s, d, ansLines, IW, IH - keyH);
  return out;
};
// ================= Structure Editor (static renderer) =================
const SE_ELEMENTS = ["C", "H", "O", "N", "S", "P", "F", "Cl", "Br", "I", "X", "R"] as const;
const SE_VALENCE: Record<string, { usual: number; most: number }> = {
  C: { usual: 4, most: 4 }, H: { usual: 1, most: 1 }, O: { usual: 2, most: 2 }, N: { usual: 3, most: 3 },
  S: { usual: 2, most: 6 }, P: { usual: 3, most: 5 }, F: { usual: 1, most: 1 }, Cl: { usual: 1, most: 1 },
  Br: { usual: 1, most: 1 }, I: { usual: 1, most: 1 }, X: { usual: 0, most: 1 }, R: { usual: 0, most: 1 },
};
type SEAtom = { id: string; element: string; x: number; y: number; hydrogens?: Pt[]; chiral?: boolean };
type SEBond = { id: string; a: string; b: string; order: number };
type SEStructure = { atoms: SEAtom[]; bonds: SEBond[] };
const SE_DEFAULT_STRUCTURE: SEStructure = (() => {
  const stepA = (p: Pt, deg: number, len = 70): Pt => { const r = (deg * Math.PI) / 180; return { x: Math.round((p.x + len * Math.cos(r)) * 100) / 100, y: Math.round((p.y + len * Math.sin(r)) * 100) / 100 }; };
  const cen = { x: 300, y: 300 };
  const ring: SEAtom[] = Array.from({ length: 6 }, (_, k) => ({ id: `r${k}`, element: "C", ...stepA(cen, -90 + k * 60) }));
  const a: SEAtom = { id: "a", element: "C", ...stepA(ring[1], 330) };
  const b: SEAtom = { id: "b", element: "C", ...stepA(a, 30) };
  const o: SEAtom = { id: "o", element: "O", ...stepA(b, 330) };
  const bond = (x: string, y: string, order = 1): SEBond => ({ id: `${x}-${y}`, a: x, b: y, order });
  return { atoms: [...ring, a, b, o], bonds: [...ring.map((r, k) => bond(r.id, ring[(k + 1) % 6].id, k % 2 ? 1 : 2)), bond("r1", "a"), bond("a", "b"), bond("b", "o")] };
})();
const seDefaults: Record<string, unknown> = {
  structure: SE_DEFAULT_STRUCTURE, view: "skeletal", labelEnds: false, labelRings: true, acids: false,
  reverseLeft: true, numbering: false, flip: false, caption: "", titleMode: "none", title: "", answerKey: false,
};
function tidyStructureSE(v: unknown): SEStructure {
  if (!isObj(v)) return { atoms: SE_DEFAULT_STRUCTURE.atoms.map((a) => ({ ...a })), bonds: SE_DEFAULT_STRUCTURE.bonds.map((b) => ({ ...b })) };
  const atomsRaw = Array.isArray(v.atoms) ? v.atoms : [];
  const atoms: SEAtom[] = [];
  const ids = new Set<string>();
  for (const raw of list(atomsRaw, 512)) {
    if (!isObj(raw) || typeof raw.id !== "string" || !(SE_ELEMENTS as readonly string[]).includes(String(raw.element))) continue;
    const id = raw.id.slice(0, 60);
    if (!id || ids.has(id)) continue;
    const x = typeof raw.x === "number" && Number.isFinite(raw.x) ? clamp(raw.x, 0, 1040) : 520;
    const y = typeof raw.y === "number" && Number.isFinite(raw.y) ? clamp(raw.y, 0, 660) : 330;
    const hs = Array.isArray(raw.hydrogens) ? list(raw.hydrogens, 6).filter((p): p is Pt => isObj(p) && typeof p.x === "number" && Number.isFinite(p.x) && typeof p.y === "number" && Number.isFinite(p.y)).map((p) => ({ x: clamp(p.x, -500, 500), y: clamp(p.y, -500, 500) })) : undefined;
    atoms.push({ id, element: String(raw.element), x, y, ...(hs && hs.length ? { hydrogens: hs } : {}), ...(raw.chiral === true ? { chiral: true } : {}) });
    ids.add(id);
  }
  const bonds: SEBond[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(v.bonds) ? list(v.bonds, 512) : []) {
    if (!isObj(raw) || typeof raw.a !== "string" || typeof raw.b !== "string") continue;
    const a = raw.a.slice(0, 60), b = raw.b.slice(0, 60);
    const order = raw.order === 2 || raw.order === 3 ? raw.order : 1;
    if (!ids.has(a) || !ids.has(b) || a === b) continue;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    bonds.push({ id: typeof raw.id === "string" ? raw.id.slice(0, 60) : `${a}-${b}`, a, b, order });
  }
  return atoms.length ? { atoms, bonds } : { atoms: SE_DEFAULT_STRUCTURE.atoms.map((a) => ({ ...a })), bonds: SE_DEFAULT_STRUCTURE.bonds.map((b) => ({ ...b })) };
}
const seRender: Render = (s, W, H, pal) => {
  const d = seDefaults;
  const structure = tidyStructureSE(s.structure);
  const view = oneOf(s.view, ["skeletal", "carbons", "condensed", "full"] as const, "skeletal");
  const labelEnds = boolVal(s.labelEnds, false);
  const labelRings = boolVal(s.labelRings, true);
  const acidsOn = boolVal(s.acids, false);
  const reverseLeft = boolVal(s.reverseLeft, true);
  const numberingOn = boolVal(s.numbering, false);
  const flip = boolVal(s.flip, false);
  const caption = strVal(s.caption, "", 200);
  const byId = new Map(structure.atoms.map((a) => [a.id, a]));
  const bondsOfSE = (id: string) => structure.bonds.filter((b) => b.a === id || b.b === id);
  const neighboursSE = (id: string) => bondsOfSE(id).map((b) => byId.get(b.a === id ? b.b : b.a)).filter((a): a is SEAtom => !!a);
  const bondSumSE = (id: string) => bondsOfSE(id).reduce((n, b) => n + b.order, 0);
  const addedH = (atom: SEAtom) => (atom.element === "H" ? 0 : Math.max(0, (ownGet(SE_VALENCE, atom.element)?.usual ?? 0) - bondSumSE(atom.id)));
  const inRingSE = (atom: SEAtom) => bondsOfSE(atom.id).some((bond) => {
    // BFS alternate path between bond ends avoiding this bond
    const from = bond.a, to = bond.b;
    const prev = new Map<string, string | null>([[from, null]]);
    const stack = [from];
    while (stack.length) {
      const at3 = stack.pop()!;
      if (at3 === to) break;
      for (const b2 of bondsOfSE(at3)) {
        if (b2.id === bond.id) continue;
        const nx = b2.a === at3 ? b2.b : b2.a;
        if (!prev.has(nx)) { prev.set(nx, at3); stack.push(nx); }
      }
    }
    return prev.has(to);
  });
  const bareRing = (atom: SEAtom) => !labelRings && view !== "skeletal" && atom.element === "C" && inRingSE(atom);
  // Acid groups (condensed/carbons views when acids on).
  const acidOf = new Map<string, string[]>();
  const inAcid = new Set<string>();
  if (acidsOn && (view === "condensed" || view === "carbons")) {
    for (const atom of structure.atoms) {
      const bonds = bondsOfSE(atom.id);
      if (atom.element !== "C" || bonds.length !== 3) continue;
      const loneO = (order: number) => bonds.filter((b) => b.order === order).map((b) => byId.get(b.a === atom.id ? b.b : b.a)).find((o) => o?.element === "O" && bondsOfSE(o.id).length === 1);
      const dbl = loneO(2), sgl = loneO(1);
      if (dbl && sgl) { acidOf.set(atom.id, [dbl.id, sgl.id]); inAcid.add(dbl.id); inAcid.add(sgl.id); }
    }
  }
  type RunSE = { t: string; sub?: boolean };
  const FONT = 24, SUBF = FONT * 0.7;
  const runW = (r: RunSE) => [...r.t].length * (r.sub ? SUBF : FONT) * 0.6;
  const counted = (t: string, n: number): RunSE[] => (n === 0 ? [] : n === 1 ? [{ t }] : [{ t }, { t: String(n), sub: true }]);
  type LabSE = { atomId: string | null; x: number; y: number; runs: RunSE[]; w: number; h: number };
  const labels: LabSE[] = [];
  for (const atom of structure.atoms) {
    if (inAcid.has(atom.id)) continue;
    let hs: number | null;
    if (bareRing(atom)) hs = null;
    else if (atom.element === "H" || view === "full") hs = 0;
    else {
      const h0 = addedH(atom);
      if (atom.element !== "C" || view === "condensed") hs = h0;
      else if (view === "carbons") hs = 0;
      else {
        const bonds = bondsOfSE(atom.id);
        if (!bonds.length) hs = h0;
        else if (labelEnds && bonds.length === 1 && bonds[0].order === 1 && h0 === 3) hs = 3;
        else hs = null;
      }
    }
    if (hs === null) continue;
    const near = neighboursSE(atom.id).filter((n) => !inAcid.has(n.id));
    const facesLeft = near.length > 0 && near.every((n) => n.x > atom.x + 1);
    const backward = facesLeft && reverseLeft;
    const follows: RunSE[] = acidOf.has(atom.id) ? [...counted("O", 2), ...counted("H", 1)] : counted("H", hs);
    const star: RunSE[] = atom.chiral ? [{ t: "*" }] : [];
    let runs: RunSE[];
    if (backward) {
      // groups reversed keeping subscripts attached (simplified)
      const groups: RunSE[][] = [];
      for (const r of follows) { if (r.sub && groups.length) groups[groups.length - 1].push(r); else groups.push([r]); }
      runs = [...groups.reverse().flat(), { t: atom.element }, ...star];
    } else runs = [...star, { t: atom.element }, ...follows];
    const totalW = runs.reduce((a, r) => a + runW(r), 0);
    const beforeSymbolW = backward ? runs.slice(0, Math.max(0, runs.filter((r) => !r.sub && r.t === atom.element).length ? runs.findIndex((r) => r.t === atom.element) : 0)).reduce((a, r) => a + runW(r), 0) : totalW / 2;
    // centre the symbol on the atom: x = atom.x - width-before-symbol-centre
    const symW = runW({ t: atom.element });
    const symIdx = runs.findIndex((r) => r.t === atom.element && !r.sub);
    const preW = runs.slice(0, Math.max(0, symIdx)).reduce((a, r) => a + runW(r), 0);
    const startX = atom.x - preW - symW / 2;
    void beforeSymbolW;
    labels.push({ atomId: atom.id, x: startX, y: atom.y, runs, w: totalW, h: 30 });
  }
  const labelBoxOf = (atomId: string) => {
    const l = labels.find((x) => x.atomId === atomId);
    return l ? { x1: l.x - 3, y1: l.y - 12, x2: l.x + l.w + 3, y2: l.y + 16 } : undefined;
  };
  type LineSE = { x1: number; y1: number; x2: number; y2: number };
  const bondLinesSE: LineSE[] = [];
  const fullHydrogens: Array<{ atomId: string; x: number; y: number }> = [];
  const leaveBoxSE = (p: Pt, q: Pt, box: ReturnType<typeof labelBoxOf>): Pt => {
    if (!box) return p;
    const dx = q.x - p.x, dy = q.y - p.y;
    let t = Infinity;
    if (dx > 0) t = Math.min(t, (box.x2 - p.x) / dx); else if (dx < 0) t = Math.min(t, (box.x1 - p.x) / dx);
    if (dy > 0) t = Math.min(t, (box.y2 - p.y) / dy); else if (dy < 0) t = Math.min(t, (box.y1 - p.y) / dy);
    t = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 1));
    return { x: p.x + dx * t, y: p.y + dy * t };
  };
  const addBondLines = (aId: string, bId: string, order: number) => {
    const a3 = byId.get(aId)!, b3 = byId.get(bId)!;
    const boxA = labelBoxOf(aId), boxB = labelBoxOf(bId);
    const len = Math.hypot(b3.x - a3.x, b3.y - a3.y) || 1;
    const ux = (b3.x - a3.x) / len, uy = (b3.y - a3.y) / len;
    const nx = -uy, ny = ux;
    const lineAt = (off: number, inset = false): LineSE => {
      const p0 = { x: a3.x + nx * off, y: a3.y + ny * off };
      const q0 = { x: b3.x + nx * off, y: b3.y + ny * off };
      const p1 = leaveBoxSE(p0, q0, boxA);
      const q1 = leaveBoxSE(q0, p1, boxB);
      const inA = inset && !boxA ? 70 * 0.14 : 0, inB = inset && !boxB ? 70 * 0.14 : 0;
      return { x1: p1.x + ux * inA, y1: p1.y + uy * inA, x2: q1.x - ux * inB, y2: q1.y - uy * inB };
    };
    if (order === 1) bondLinesSE.push(lineAt(0));
    else if (order === 3) { bondLinesSE.push(lineAt(-7), lineAt(0), lineAt(7)); }
    else {
      if (boxA && boxB) { bondLinesSE.push(lineAt(-3.5), lineAt(3.5)); }
      else {
        const sideOf = (p: Pt) => Math.sign((p.x - a3.x) * nx + (p.y - a3.y) * ny);
        const others = [...neighboursSE(aId).filter((n) => n.id !== bId), ...neighboursSE(bId).filter((n) => n.id !== aId)];
        const side = Math.sign(others.reduce((t, n) => t + sideOf(n), 0));
        if (side) { bondLinesSE.push(lineAt(0), lineAt(side * 7, true)); }
        else { bondLinesSE.push(lineAt(-3.5), lineAt(3.5)); }
      }
    }
  };
  for (const bond of structure.bonds) {
    if (inAcid.has(bond.a) || inAcid.has(bond.b)) continue;
    addBondLines(bond.a, bond.b, bond.order);
  }
  if (view === "full") {
    for (const atom of structure.atoms) {
      const cnt = bareRing(atom) ? 0 : addedH(atom);
      if (!cnt) continue;
      const kept = atom.hydrogens && atom.hydrogens.length === cnt ? atom.hydrogens : null;
      const bondAnglesSE = neighboursSE(atom.id).map((n) => ((Math.round(Math.atan2(n.y - atom.y, n.x - atom.x) / (Math.PI / 180)) % 360) + 360) % 360);
      const drawH = (end: Pt) => {
        labels.push({ atomId: null, x: end.x - 9, y: end.y, runs: [{ t: "H" }], w: 18, h: 24 });
        const boxA = labelBoxOf(atom.id);
        const p1 = leaveBoxSE(atom, end, boxA);
        const q1 = leaveBoxSE(end, atom, { x1: end.x - 12, y1: end.y - 12, x2: end.x + 12, y2: end.y + 16 });
        bondLinesSE.push({ x1: p1.x, y1: p1.y, x2: q1.x, y2: q1.y });
        fullHydrogens.push({ atomId: atom.id, x: end.x, y: end.y });
      };
      if (kept) { kept.forEach((p) => drawH({ x: atom.x + p.x, y: atom.y + p.y })); continue; }
      // greedy spread on 30° steps
      const open = Array.from({ length: 12 }, (_, i) => i * 30).filter((ang) => bondAnglesSE.every((t) => { const d2 = Math.abs(ang - t) % 360; return Math.min(d2, 360 - d2) > 1; }));
      const picked: number[] = [];
      for (let gi = 0; gi < cnt; gi++) {
        let best = open[0] ?? 330, bestScore = -1;
        for (const ang of open) {
          if (picked.includes(ang)) continue;
          const near = Math.min(360, ...[...bondAnglesSE, ...picked].map((t) => { const d2 = Math.abs(ang - t) % 360; return Math.min(d2, 360 - d2); }));
          if (near > bestScore) { bestScore = near; best = ang; }
        }
        picked.push(best);
      }
      for (const ang of picked) {
        const r = (ang * Math.PI) / 180;
        drawH({ x: atom.x + 56 * Math.cos(r), y: atom.y + 56 * Math.sin(r) });
      }
    }
  }
  // Numbering (shortcut: longest carbon path / ring order, capped size).
  const numberLabels: Array<{ x: number; y: number; n: number }> = [];
  if (numberingOn && structure.atoms.length <= 40) {
    const seenParts = new Set<string>();
    for (const atom of structure.atoms) {
      if (seenParts.has(atom.id)) continue;
      // connected part ids
      const part: string[] = [];
      const stack = [atom.id]; const seenP = new Set<string>([atom.id]);
      while (stack.length) { const at3 = stack.pop()!; part.push(at3); for (const n2 of neighboursSE(at3)) if (!seenP.has(n2.id)) { seenP.add(n2.id); stack.push(n2.id); } }
      part.forEach((id) => seenParts.add(id));
      const carbons = part.filter((id) => byId.get(id)?.element === "C");
      if (!carbons.length) continue;
      const rings = structure.bonds.filter((b) => seenP.has(b.a)).length - part.length + 1;
      if (rings >= 2) continue;
      let order: string[] = [];
      if (rings === 1) {
        // ring atoms in cycle order via pruning
        const deg = new Map(part.map((id) => [id, bondsOfSE(id).length]));
        const left = new Set(part);
        const queue = part.filter((id) => (deg.get(id) ?? 0) <= 1);
        while (queue.length) { const id = queue.pop()!; if (!left.delete(id)) continue; for (const n2 of neighboursSE(id)) if (left.has(n2.id)) { deg.set(n2.id, (deg.get(n2.id) ?? 0) - 1); if ((deg.get(n2.id) ?? 0) <= 1) queue.push(n2.id); } }
        const [first2] = [...left];
        if (!first2) continue;
        if ([...left].some((id) => byId.get(id)?.element !== "C")) continue;
        const cycle = [first2];
        let prev = "", cur = first2;
        for (;;) { const nxt = neighboursSE(cur).find((n2) => left.has(n2.id) && n2.id !== prev && n2.id !== first2); if (!nxt) break; prev = cur; cur = nxt.id; cycle.push(cur); }
        order = cycle;
        // start at top atom
        let topI = 0;
        cycle.forEach((id, i) => { const aTop = byId.get(cycle[topI])!, aI = byId.get(id)!; if (aI.y < aTop.y - 0.5 || (Math.abs(aI.y - aTop.y) <= 0.5 && aI.x < aTop.x)) topI = i; });
        order = [...cycle.slice(topI), ...cycle.slice(0, topI)];
        if (flip) order = [order[0], ...order.slice(1).reverse()];
      } else {
        // longest carbon-only path by BFS tree diameter search over carbonends
        const cEnds = carbons.filter((id) => neighboursSE(id).filter((n) => n.element === "C").length <= 1);
        let bestPath: string[] = [];
        const pathBetween = (from: string, to: string) => {
          const prev = new Map<string, string | null>([[from, null]]);
          const q2 = [from];
          while (q2.length) { const at3 = q2.shift()!; if (at3 === to) break; for (const n2 of neighboursSE(at3)) { if (n2.element !== "C" || prev.has(n2.id)) continue; prev.set(n2.id, at3); q2.push(n2.id); } }
          if (!prev.has(to)) return null;
          const path = [to];
          let cc: string | null = prev.get(to) ?? null;
          while (cc) { path.unshift(cc); cc = prev.get(cc) ?? null; }
          return path;
        };
        for (let i = 0; i < cEnds.length; i++) for (let j = i + 1; j < cEnds.length; j++) { const pth = pathBetween(cEnds[i], cEnds[j]); if (pth && pth.length > bestPath.length) bestPath = pth; }
        if (!bestPath.length && carbons.length) bestPath = [carbons[0]];
        if (flip) bestPath = [...bestPath].reverse();
        order = bestPath;
      }
      order.forEach((id, i) => {
        const a3 = byId.get(id)!;
        const taken = [...neighboursSE(id).map((n) => ((Math.atan2(n.y - a3.y, n.x - a3.x) * 180) / Math.PI + 360) % 360)];
        let bestA = 45, bestScore = -1;
        for (let cand = 0; cand < 360; cand += 15) { const near = taken.length ? Math.min(...taken.map((t) => { const d2 = Math.abs(cand - t) % 360; return Math.min(d2, 360 - d2); })) : 180; if (near > bestScore) { bestScore = near; bestA = cand; } }
        const r = (bestA * Math.PI) / 180;
        numberLabels.push({ x: a3.x + 20 * Math.cos(r), y: a3.y + 20 * Math.sin(r), n: i + 1 });
      });
    }
  }
  // Chiral stars on unlabelled atoms.
  const stars: Pt[] = [];
  for (const atom of structure.atoms) {
    if (!atom.chiral || labelBoxOf(atom.id) || inAcid.has(atom.id)) continue;
    stars.push({ x: atom.x + 16, y: atom.y - 8 });
  }
  // Bounds.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const touch = (x: number, y: number) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); };
  for (const l of labels) { touch(l.x, l.y - 12); touch(l.x + l.w, l.y + 16); }
  for (const bl of bondLinesSE) { touch(bl.x1, bl.y1); touch(bl.x2, bl.y2); }
  for (const n2 of numberLabels) touch(n2.x - 8, n2.y - 8);
  for (const s3 of stars) touch(s3.x, s3.y);
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 200; maxY = 120; }
  const padE = 14;
  const iw0 = Math.max(80, maxX - minX + 2 * padE);
  const ih0 = Math.max(60, maxY - minY + 2 * padE);
  const { titleH, keyH } = frameHeights(s, d, []);
  const capH = caption.trim() ? 30 : 0;
  const iw = Math.max(iw0, ...([caption.trim() ? estW(caption, 20) : 0]));
  const ih = titleH + ih0 + capH + keyH;
  const c = new Ctx(pal, W, H, iw, ih);
  const OX = padE - minX + (iw - iw0) / 2, OY = titleH + padE - minY;
  let out = "";
  for (const bl of bondLinesSE) out += c.line(OX + bl.x1, OY + bl.y1, OX + bl.x2, OY + bl.y2, { w: 2.2 });
  for (const l of labels) {
    out += c.runTxt(OX + l.x, OY + l.y + 8, l.runs.map((r) => ({ t: r.t, sub: r.sub })), { size: FONT, anchor: "start" });
  }
  for (const n2 of numberLabels) out += c.txt(OX + n2.x, OY + n2.y + 5, String(n2.n), { size: 15 });
  for (const s3 of stars) out += c.txt(OX + s3.x, OY + s3.y, "*", { size: 24 });
  if (caption.trim()) out += c.txt(iw / 2, OY + (maxY - minY) + padE + 22, caption, { size: 20 });
  out += drawFrame(c, s, d, [], iw, ih - keyH);
  return out;
};

export const CHEMISTRY_STRUCTURES_FIGURES: StemFigureRendererDef[] = [
  { type: "chemistry_chromatography", subject: "chemistry", label: "Chromatography", defaults: chromDefaults, render: chromRender },
  { type: "chemistry_structure_editor", subject: "chemistry", label: "Structure Editor", defaults: seDefaults, render: seRender },
  { type: "chemistry_particle_diagram", subject: "chemistry", label: "Particle Diagram", defaults: particleDefaults, render: particleRender },
  { type: "chemistry_bohr_model", subject: "chemistry", label: "Bohr Model", defaults: bohrDefaults, render: bohrRender },
  { type: "chemistry_nuclide_notation", subject: "chemistry", label: "Nuclide Notation", defaults: nuclideDefaults, render: nuclideRender },
  { type: "chemistry_lewis_structures", subject: "chemistry", label: "Lewis Structures", defaults: lewisDefaults, render: lewisRender },
  { type: "chemistry_vsepr_shapes", subject: "chemistry", label: "VSEPR Shapes", defaults: vseprDefaults, render: vseprRender },
  { type: "chemistry_dot_and_cross", subject: "chemistry", label: "Dot-and-Cross Diagram", defaults: dotCrossDefaults, render: dotCrossRender },
  { type: "chemistry_orbital_diagram", subject: "chemistry", label: "Orbital Diagram", defaults: orbitalDefaults, render: orbitalRender },
  { type: "chemistry_line_spectrum", subject: "chemistry", label: "Line Spectrum", defaults: lineSpectrumDefaults, render: lineSpectrumRender },
  { type: "chemistry_photoelectron_spectrum", subject: "chemistry", label: "Photoelectron Spectrum", defaults: pesDefaults, render: pesRender },
  { type: "chemistry_mass_spectrum", subject: "chemistry", label: "Mass Spectrum", defaults: massDefaults, render: massRender },
  { type: "chemistry_electrochemical_cells", subject: "chemistry", label: "Electrochemical Cells", defaults: cellDefaults, render: cellRender },
];








