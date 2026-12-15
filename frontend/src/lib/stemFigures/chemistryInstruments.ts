// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { attr, clamp, esc, finite, hatchSegsCircle, hatchSegsPoly, hatchSegsRect, isShadableFill, num, oneOf, seriesPaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type S = Record<string, unknown>;
type Pt = [number, number];
type Render = (settings: S, width: number, height: number, palette: StemFigurePalette) => string;

const fmt = (n: number): string => String(Number(clamp(finite(n, 0), -10000, 10000).toFixed(2)));
const obj = (v: unknown): S => (v && typeof v === "object" ? (v as S) : {});
const strVal = (v: unknown, fb: string, max: number) => (typeof v === "string" ? v.slice(0, max) : fb);
const boolVal = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
const has = (r: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(r, k);
const recGet = <T>(r: Record<string, T>, k: string, fb: T): T => (has(r, k) ? (r[k] ?? fb) : fb);
const roundN = (v: unknown, fb: number, min: number, max: number) => clamp(Math.round(num(v, fb, min, max)), min, max);

// ---- primitives (DOCX-safe: explicit geometry only, no defs/clips/markers) ----
type Prim =
  | { t: "poly"; pts: Pt[]; fill: string | null; fo?: number; stroke: string | null; w: number; dash?: [number, number]; so?: number }
  | { t: "rect"; x: number; y: number; w: number; h: number; rx: number; fill: string | null; fo?: number; stroke: string | null; sw: number }
  | { t: "circ"; c: Pt; r: number; fill: string | null; fo?: number; stroke: string | null; sw: number }
  | { t: "txt"; x: number; y: number; s: string; size: number; anchor: string; wt?: number; fill: string };

const poly = (pts: Pt[], fill: string | null, stroke: string | null, w: number, extra: Partial<Prim & { t: "poly" }> = {}): Prim => ({ t: "poly", pts, fill, stroke, w, ...extra });
const lineP = (a: Pt, b: Pt, stroke: string, w: number, dash?: [number, number]): Prim => ({ t: "poly", pts: [a, b], fill: null, stroke, w, dash });
const rectP = (x: number, y: number, w: number, h: number, rx: number, fill: string | null, stroke: string | null, sw: number, fo?: number): Prim => ({ t: "rect", x, y, w: Math.max(0, w), h: Math.max(0, h), rx: Math.max(0, rx), fill, stroke, sw, fo });
const circP = (c: Pt, r: number, fill: string | null, stroke: string | null, sw: number, fo?: number): Prim => ({ t: "circ", c, r: Math.max(0, r), fill, stroke, sw, fo });
const txtP = (x: number, y: number, s: string, size: number, anchor: string, fill: string, wt?: number): Prim => ({ t: "txt", x, y, s: String(s).slice(0, 400), size, anchor, fill, wt });

const paintAttrs = (fill: string | null, stroke: string | null): string => {
  const parts: string[] = [];
  if (fill && fill.startsWith("var(")) parts.push(`fill:${attr(fill)}`);
  if (stroke && stroke.startsWith("var(")) parts.push(`stroke:${attr(stroke)}`);
  const st = parts.length ? ` style="${parts.join(";")}"` : "";
  const f = !fill ? ` fill="none"` : fill.startsWith("var(") ? "" : ` fill="${attr(fill)}"`;
  const s = !stroke ? ` stroke="none"` : stroke.startsWith("var(") ? "" : ` stroke="${attr(stroke)}"`;
  return st + f + s;
};
const opAttrs = (fo?: number, so?: number): string =>
  (fo != null ? ` fill-opacity="${fmt(clamp(finite(fo, 1), 0, 1))}"` : "") + (so != null ? ` opacity="${fmt(clamp(finite(so, 1), 0, 1))}"` : "");

function emitPrim(p: Prim, map: (x: number, y: number) => Pt, us: number, pal: StemFigurePalette): string {
  const u = Math.max(finite(us, 1), 1e-6);
  const hatchLines = (segs: Array<[number, number, number, number]>): string =>
    segs.map(([x1, y1, x2, y2]) => {
      const [X1, Y1] = map(x1, y1); const [X2, Y2] = map(x2, y2);
      return `<line x1="${fmt(X1)}" y1="${fmt(Y1)}" x2="${fmt(X2)}" y2="${fmt(Y2)}"${paintAttrs(null, pal.ink)} stroke-width="1.1" opacity="0.85" />`;
    }).join("");
  const sp = Math.max(2, 7 / u);
  if (p.t === "txt") {
    const [x, y] = map(p.x, p.y);
    const size = clamp(finite(p.size, 12) * u, 3, 160);
    const wt = p.wt ? ` font-weight="${p.wt}"` : "";
    return `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${attr(p.anchor)}" font-size="${fmt(size)}"${wt} ${paintAttrs(p.fill, null)} font-family="Arial, sans-serif">${esc(p.s)}</text>`;
  }
  if (p.t === "rect") {
    const [x, y] = map(p.x, p.y);
    const rx = Math.min(p.rx * u, (p.w * u) / 2, (p.h * u) / 2);
    const shaded = p.fill != null && isShadableFill(pal, p.fill);
    const base = `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(Math.max(0, p.w * u))}" height="${fmt(Math.max(0, p.h * u))}" rx="${fmt(Math.max(0, rx))}"${paintAttrs(shaded ? "none" : p.fill, p.stroke)}${p.stroke ? ` stroke-width="${fmt(Math.max(0.2, p.sw * u))}"` : ""}${opAttrs(p.fo)} />`;
    return shaded ? base + hatchLines(hatchSegsRect(p.x, p.y, p.w, p.h, sp)) : base;
  }
  if (p.t === "circ") {
    const [x, y] = map(p.c[0], p.c[1]);
    const shaded = p.fill != null && isShadableFill(pal, p.fill);
    const base = `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(Math.max(0, p.r * u))}"${paintAttrs(shaded ? "none" : p.fill, p.stroke)}${p.stroke ? ` stroke-width="${fmt(Math.max(0.2, p.sw * u))}"` : ""}${opAttrs(p.fo)} />`;
    return shaded ? base + hatchLines(hatchSegsCircle(p.c[0], p.c[1], p.r, sp)) : base;
  }
  if (p.pts.length < 2) return "";
  const ptsStr = p.pts.map(([x, y]) => { const [X, Y] = map(x, y); return `${fmt(X)},${fmt(Y)}`; }).join(" ");
  const dash = p.dash ? ` stroke-dasharray="${fmt(Math.max(0.05, p.dash[0] * u))} ${fmt(Math.max(0.05, p.dash[1] * u))}" stroke-linecap="round"` : "";
  const sw = p.stroke ? ` stroke-width="${fmt(Math.max(0.2, p.w * u))}" stroke-linecap="round" stroke-linejoin="round"` : "";
  const shaded = p.fill != null && p.pts.length >= 3 && isShadableFill(pal, p.fill);
  const body = `${paintAttrs(shaded ? "none" : p.fill, p.stroke)}${sw}${dash}${opAttrs(p.fo, p.so)}`;
  const el = p.fill != null ? `<polygon points="${ptsStr}"${body} />` : `<polyline points="${ptsStr}"${body} />`;
  return shaded ? el + hatchLines(hatchSegsPoly(p.pts.map(([x, y]) => ({ x, y })), sp)) : el;
}

const shiftPrim = (p: Prim, dx: number, dy: number): Prim => {
  if (p.t === "poly") return { ...p, pts: p.pts.map(([x, y]): Pt => [x + dx, y + dy]) };
  if (p.t === "rect") return { ...p, x: p.x + dx, y: p.y + dy };
  if (p.t === "circ") return { ...p, c: [p.c[0] + dx, p.c[1] + dy] };
  return { ...p, x: p.x + dx, y: p.y + dy };
};
const shiftPrims = (prims: Prim[], dx: number, dy: number): Prim[] => prims.map((p) => shiftPrim(p, dx, dy));

// ---- sampling helpers ----
const quadPts = (p0: Pt, pc: Pt, p1: Pt, n = 6): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * pc[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * pc[1] + t * t * p1[1]]);
  }
  return out;
};
const cubicPts = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 10): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
};
const circlePts = (c: Pt, r: number, n = 32): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
};
const ellipsePts = (c: Pt, rx: number, ry: number, rot = 0, n = 20): Pt[] => {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const ex = rx * Math.cos(a), ey = ry * Math.sin(a);
    return [c[0] + ex * cs - ey * sn, c[1] + ex * sn + ey * cs] as Pt;
  });
};
function roundedRectPts(x: number, y: number, w: number, h: number, rx: number): Pt[] {
  const r = clamp(finite(rx, 0), 0, Math.max(0, Math.min(w, h) / 2));
  const pts: Pt[] = [];
  const corner = (cx: number, cy: number, a0: number) => { for (let i = 0; i <= 3; i++) { const a = a0 + (i / 3) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  corner(x + w - r, y + r, -Math.PI / 2);
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  return pts;
}

// ---- convex clipping (manual geometry in place of clipPath) ----
const centroidOf = (pts: Pt[]): Pt => {
  if (!pts.length) return [0, 0];
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length];
};
const cross2 = (a: Pt, b: Pt, p: Pt): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
function clipPolyToConvex(ptsIn: Pt[], clip: Pt[]): Pt[] {
  if (ptsIn.length < 3 || clip.length < 3) return [];
  const cen = centroidOf(clip);
  let out = ptsIn;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const sg = Math.sign(cross2(a, b, cen)) || 1;
    const inside = (p: Pt) => sg * cross2(a, b, p) >= -1e-9;
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const cur = inp[j], prev = inp[(j + inp.length - 1) % inp.length];
      const ci = inside(cur), pi = inside(prev);
      const inter = (): Pt => {
        const fc = sg * cross2(a, b, cur), fp = sg * cross2(a, b, prev);
        const t = fp / (fp - fc || 1e-30);
        return [prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t];
      };
      if (ci) { if (!pi) out.push(inter()); out.push(cur); }
      else if (pi) out.push(inter());
    }
  }
  return out;
}
function clipSegToConvex(a0: Pt, b0: Pt, clip: Pt[], cen: Pt): [Pt, Pt] | null {
  let t0 = 0, t1 = 1;
  const d: Pt = [b0[0] - a0[0], b0[1] - a0[1]];
  for (let i = 0; i < clip.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const sg = Math.sign(cross2(a, b, cen)) || 1;
    const f0 = sg * cross2(a, b, a0);
    const fd = sg * ((b[0] - a[0]) * d[1] - (b[1] - a[1]) * d[0]);
    if (Math.abs(fd) < 1e-15) { if (f0 < 0) return null; continue; }
    const t = -f0 / fd;
    if (fd > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [[a0[0] + d[0] * t0, a0[1] + d[1] * t0], [a0[0] + d[0] * t1, a0[1] + d[1] * t1]];
}
function clipPolylineToConvex(pts: Pt[], clip: Pt[]): Pt[][] {
  const cen = centroidOf(clip);
  const runs: Pt[][] = [];
  let cur: Pt[] = [];
  for (let i = 1; i < pts.length; i++) {
    const seg = clipSegToConvex(pts[i - 1], pts[i], clip, cen);
    if (!seg) { if (cur.length > 1) runs.push(cur); cur = []; continue; }
    const [p, q] = seg;
    if (!cur.length) cur = [p, q];
    else if (Math.hypot(cur[cur.length - 1][0] - p[0], cur[cur.length - 1][1] - p[1]) < 1e-9) cur.push(q);
    else { if (cur.length > 1) runs.push(cur); cur = [p, q]; }
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}
const primToPts = (p: Prim): Pt[] | null => {
  if (p.t === "poly") return p.pts;
  if (p.t === "rect") return roundedRectPts(p.x, p.y, p.w, p.h, p.rx);
  if (p.t === "circ") return circlePts(p.c, p.r, 28);
  return null;
};

// ---- magnifier / close-up layout (ported from upstream shared/magnify.ts, layout.ts) ----
const MAGNIFIER_VIEWS = ["both", "magnifier", "whole"] as const;
type MagnifierView = (typeof MAGNIFIER_VIEWS)[number];
const sizeAt = (zoom: number) => Math.pow(clamp(finite(zoom, 1), 0.05, 50), 0.4) / clamp(finite(zoom, 1), 0.05, 50);
interface Circ { x: number; y: number; r: number }
const MAG_R = 150, MAG_GAP = 56;
function magnifierLayout(view: MagnifierView, width: number, height: number, source: Circ) {
  const R = MAG_R;
  if (view === "whole") return { width, height, origin: { x: 0, y: 0 } as { x: number; y: number } | null, magnifier: null as Circ | null };
  if (view === "magnifier") return { width: 2 * R, height: 2 * R, origin: null as { x: number; y: number } | null, magnifier: { x: R, y: R, r: R } };
  const left = Math.max(0, source.r - source.x);
  const above = Math.max(0, source.r - source.y);
  const below = Math.max(0, source.y + source.r - height);
  const tall = above + height + below;
  const origin = { x: left, y: Math.max(0, R - tall / 2) + above };
  const total = Math.max(tall, 2 * R);
  const y = Math.min(Math.max(origin.y + source.y, R), Math.max(R, total - R));
  return { width: left + width + MAG_GAP + 2 * R, height: total, origin: origin as { x: number; y: number } | null, magnifier: { x: left + width + MAG_GAP + R, y, r: R } };
}
function magnifierAboveLayout(view: MagnifierView, width: number, height: number, source: Circ) {
  if (view !== "both") return magnifierLayout(view, width, height, source);
  const R = MAG_R;
  const left = Math.max(0, source.r - source.x);
  const right = Math.max(0, source.x + source.r - width);
  const above = Math.max(0, source.r - source.y);
  const below = Math.max(0, source.y + source.r - height);
  const wide = left + width + right;
  const origin = { x: Math.max(0, R - wide / 2) + left, y: 2 * R + MAG_GAP + above };
  const total = Math.max(wide, 2 * R);
  const x = Math.min(Math.max(origin.x + source.x, R), Math.max(R, total - R));
  return { width: total, height: origin.y + height + below, origin: origin as { x: number; y: number } | null, magnifier: { x, y: R, r: R } };
}
function outerTangents(a: Circ, b: Circ): [Pt, Pt][] {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d <= Math.abs(a.r - b.r) || d < 1e-9) return [];
  const toward = Math.atan2(dy, dx);
  const spread = Math.acos(clamp((a.r - b.r) / d, -1, 1));
  return [toward + spread, toward - spread].map((t): [Pt, Pt] => [
    [a.x + a.r * Math.cos(t), a.y + a.r * Math.sin(t)],
    [b.x + b.r * Math.cos(t), b.y + b.r * Math.sin(t)],
  ]);
}

// ---- marks (ported from upstream shared/marks.ts) ----
type MarkKind = "major" | "medium" | "minor";
interface Mark { value: number; kind: MarkKind; label?: string }
function marksFn(o: { max: number; labelEvery: number; minorEvery: number; from?: number }): Mark[] {
  const from = finite(o.from, 0);
  const minorEvery = Math.max(1e-12, finite(o.minorEvery, 1));
  const perLabel = Math.max(1, Math.round(finite(o.labelEvery, minorEvery) / minorEvery));
  const perMedium = perLabel % 2 === 0 ? perLabel / 2 : 0;
  const count = clamp(Math.round((finite(o.max, from) - from) / minorEvery), 0, 4000);
  const list: Mark[] = [];
  for (let i = 0; i <= count; i++) {
    const value = Number((from + i * minorEvery).toFixed(6));
    if (i % perLabel === 0) list.push({ value, kind: "major", label: String(value) });
    else list.push({ value, kind: perMedium && i % perMedium === 0 ? "medium" : "minor" });
  }
  return list;
}
function legibleMarks(list: Mark[], minorGap: number, labelRoom: number): Mark[] {
  const firstMajor = list.findIndex((m) => m.kind === "major");
  const perLabel = list.findIndex((m, i) => i > firstMajor && m.kind === "major") - firstMajor;
  if (firstMajor < 0 || perLabel < 1) return list;
  const labelGap = perLabel * minorGap;
  const labelStep = [1, 2, 5, 10, 20, 50].find((n) => n * labelGap >= labelRoom) ?? 100;
  const perMedium = list.some((m) => m.kind === "medium") ? perLabel / 2 : 0;
  let major = 0;
  return list.flatMap((m) => {
    if (m.kind === "minor" && minorGap < 2.4) return [];
    if (m.kind === "medium" && perMedium * minorGap < 2.4) return [];
    if (m.kind !== "major") return [m];
    const shown = major++ % labelStep === 0;
    return [shown ? m : { value: m.value, kind: "major" as const }];
  });
}

// ---- figure assembly: letterbox drawing coords into the authored box, title/answer frame ----
interface Group { prims: Prim[]; us: number }
const figureText = (s: S) => ({
  titleMode: oneOf(s.titleMode, ["none", "text"] as const, "none"),
  title: strVal(s.title, "", 400),
  answerKey: boolVal(s.answerKey, false),
});
function finishFigure(s: S, W: number, H: number, pal: StemFigurePalette, groups: Group[], drawW: number, drawH: number, answerText: string): string {
  const ft = figureText(s);
  const showTitle = ft.titleMode === "text" && ft.title !== "";
  const lines = ft.answerKey && answerText ? answerText.split("\n").slice(0, 4) : [];
  const PAD = 16, top = PAD + (showTitle ? 40 : 0);
  const figW = Math.max(10, drawW + 2 * PAD);
  const figH = Math.max(10, top + drawH + (lines.length ? 36 + 24 * (lines.length - 1) : 0) + PAD);
  const extra: Prim[] = [];
  if (showTitle) extra.push(txtP(figW / 2, PAD + 22, ft.title, 22, "middle", pal.ink, 700));
  lines.forEach((ln, i) => extra.push(txtP(figW / 2, top + drawH + 26 + i * 24, ln, 18, "middle", pal.ink)));
  const all: Group[] = [
    ...groups.map((g) => ({ prims: shiftPrims(g.prims, PAD, top), us: g.us })),
    ...(extra.length ? [{ prims: extra, us: 1 }] : []),
  ];
  const w = clamp(finite(W, 480), 10, 4000), h = clamp(finite(H, 280), 10, 4000);
  const fs = Math.min(w / figW, h / figH);
  const ox = (w - figW * fs) / 2, oy = (h - figH * fs) / 2;
  const map = (x: number, y: number): Pt => [ox + fs * x, oy + fs * y];
  return all.map((g) => g.prims.map((p) => emitPrim(p, map, fs * g.us, pal)).join("")).join("");
}

// Magnified copy of a scene, clipped to the target circle by explicit geometry.
// shortcut: text is kept only when its anchor lands inside the circle; upstream clips glyphs.
function magnifiedGroup(local: Prim[], source: Circ, target: Circ, pal: StemFigurePalette, markedOrigin: { x: number; y: number } | null): Group {
  const zoom = clamp(Math.max(1, finite(target.r, MAG_R)) / Math.max(1, finite(source.r, 1)), 0.05, 50);
  const M = (p: Pt): Pt => [target.x + (p[0] - source.x) * zoom, target.y + (p[1] - source.y) * zoom];
  const clip = circlePts([target.x, target.y], target.r, 48);
  const out: Prim[] = [circP([target.x, target.y], target.r, pal.ink, null, 0, 0.07)];
  for (const p of local) {
    if (p.t === "txt") {
      const q = M([p.x, p.y]);
      if (Math.hypot(q[0] - target.x, q[1] - target.y) <= target.r) out.push({ ...p, x: q[0], y: q[1] });
      continue;
    }
    const pts = primToPts(p);
    if (!pts) continue;
    const moved = pts.map(M);
    if (p.fill != null) {
      const clipped = clipPolyToConvex(moved, clip);
      if (clipped.length >= 3) out.push(poly(clipped, p.fill, p.stroke, p.t === "poly" ? p.w : p.sw, p.t === "poly" ? { fo: p.fo, so: p.so } : { fo: p.fo }));
    } else {
      const stroke = p.stroke;
      if (!stroke) continue;
      for (const run of clipPolylineToConvex(moved, clip)) out.push(poly(run, null, stroke, p.t === "poly" ? p.w : p.sw, p.t === "poly" && p.dash ? { dash: p.dash } : {}));
    }
  }
  out.push(circP([target.x, target.y], target.r, null, pal.ink, 3));
  if (markedOrigin) {
    const onDrawing: Circ = { x: source.x + markedOrigin.x, y: source.y + markedOrigin.y, r: source.r };
    out.push(circP([onDrawing.x, onDrawing.y], onDrawing.r, null, pal.ink, 1.5));
    for (const [a, b] of outerTangents(onDrawing, target)) out.push(poly([a, b], null, pal.ink, 1.2, { dash: [5, 4] }));
  }
  return { prims: out, us: zoom };
}

// Rectangular close-up (caliper scales), clipped to the target rect.
function closeUpGroup(local: Prim[], source: { x: number; y: number; width: number; height: number }, target: { x: number; y: number; width: number; height: number }, from: { x: number; y: number; width: number; height: number } | null, pal: StemFigurePalette): Group {
  const zoom = clamp(Math.max(1, finite(target.width, 300)) / Math.max(1, finite(source.width, 100)), 0.05, 50);
  const M = (p: Pt): Pt => [target.x + (p[0] - source.x) * zoom, target.y + (p[1] - source.y) * zoom];
  const clip: Pt[] = [[target.x, target.y], [target.x + target.width, target.y], [target.x + target.width, target.y + target.height], [target.x, target.y + target.height]];
  const out: Prim[] = [];
  if (from) {
    out.push(rectP(from.x, from.y, from.width, from.height, 2, null, pal.ink, 1.5));
    out.push({ t: "poly", pts: [[from.x, from.y + from.height], [target.x, target.y]], fill: null, stroke: pal.ink, w: 1.2, dash: [5, 4] });
    out.push({ t: "poly", pts: [[from.x + from.width, from.y + from.height], [target.x + target.width, target.y]], fill: null, stroke: pal.ink, w: 1.2, dash: [5, 4] });
  }
  out.push(rectP(target.x, target.y, target.width, target.height, 6, pal.ink, null, 0, 0.07));
  for (const p of local) {
    if (p.t === "txt") {
      const q = M([p.x, p.y]);
      if (q[0] >= target.x && q[0] <= target.x + target.width && q[1] >= target.y && q[1] <= target.y + target.height) out.push({ ...p, x: q[0], y: q[1] });
      continue;
    }
    const pts = primToPts(p);
    if (!pts) continue;
    const moved = pts.map(M);
    if (p.fill != null) {
      const clipped = clipPolyToConvex(moved, clip);
      if (clipped.length >= 3) out.push(poly(clipped, p.fill, p.stroke, p.t === "poly" ? p.w : p.sw, p.t === "poly" ? { fo: p.fo } : { fo: p.fo }));
    } else {
      if (!p.stroke) continue;
      for (const run of clipPolylineToConvex(moved, clip)) out.push(poly(run, null, p.stroke, p.t === "poly" ? p.w : p.sw, {}));
    }
  }
  out.push(rectP(target.x, target.y, target.width, target.height, 6, null, pal.ink, 3));
  return { prims: out, us: zoom };
}

// ---- shared paints ----
// Instrument surfaces that carry detail use a translucent ink wash so ink ticks/text stay
// legible in both modes; detail-free solid parts use the white knockout as a FILL only.
const knock = (pal: StemFigurePalette) => (pal.mode === "print" ? "#ffffff" : "none");
// Knockout as FILL only (physics.ts pattern): white in print, none in theme — never a stroke paint.
const knockoutFill = (pal: StemFigurePalette) => (pal.mode === "print" ? "#ffffff" : "none");
function offsetPolyline(pts: Pt[], d: number): Pt[] {
  if (pts.length < 2) return pts.slice();
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    return [p[0] - dy * d, p[1] + dx * d] as Pt;
  });
}
// Hollow tube/cable: knockout-filled ribbon (innerHalf) under ink edge strokes out to outerHalf.
function hollowTubePrims(pts: Pt[], innerHalf: number, outerHalf: number, pal: StemFigurePalette): Prim[] {
  const leftIn = offsetPolyline(pts, innerHalf);
  const rightIn = offsetPolyline(pts, -innerHalf);
  const mid = (innerHalf + outerHalf) / 2;
  const edgeW = Math.max(0.6, outerHalf - innerHalf);
  return [
    poly([...leftIn, ...[...rightIn].reverse()], knockoutFill(pal), null, 0),
    poly(offsetPolyline(pts, mid), null, pal.ink, edgeW),
    poly(offsetPolyline(pts, -mid), null, pal.ink, edgeW),
  ];
}
const liquidPaint = (pal: StemFigurePalette, tint: string) => {
  const idx = tint === "blue" ? 5 : tint === "red" ? 4 : tint === "green" ? 1 : -1;
  const fill = idx >= 0 ? seriesPaint(pal, idx) : pal.muted;
  return { fill, fo: pal.mode === "print" ? 0.16 : 0.38, surf: fill };
};
const thermoPaint = (pal: StemFigurePalette, tint: string) => (tint === "red" ? seriesPaint(pal, 4) : tint === "blue" ? seriesPaint(pal, 5) : pal.muted);
const meniscusPts = (left: number, right: number, y: number, depth: number): Pt[] => {
  const w = right - left, mid = left + w / 2, top = y - depth;
  return [
    [left, top],
    ...cubicPts([left, top], [left + 0.04 * w, y - 0.4 * depth], [left + 0.22 * w, y], [mid, y], 8),
    ...cubicPts([mid, y], [right - 0.22 * w, y], [right - 0.04 * w, y - 0.4 * depth], [right, top], 8),
  ];
};
const flatMeniscusPts = (left: number, right: number, y: number, depth: number, edge: number): Pt[] => {
  const top = y - depth;
  return [
    [left, top],
    ...cubicPts([left, top], [left + 0.15 * edge, y - 0.3 * depth], [left + 0.45 * edge, y], [left + edge, y], 6),
    [right - edge, y],
    ...cubicPts([right - edge, y], [right - 0.45 * edge, y], [right - 0.15 * edge, y - 0.3 * depth], [right, top], 6),
  ];
};
const estDecimals = (minorEvery: number) => Math.max(0, Math.ceil(-Math.log10(Math.max(1e-12, minorEvery)) - 1e-9) + 1);

// ================= volume scale (ported) =================
const VOL_INSTRUMENTS = ["cylinder", "buret", "beaker"] as const;
const CYL_SIZES = ["10", "25", "50", "100", "250", "1000"] as const;
const BEAKER_SIZES = ["small", "medium", "large"] as const;
const VOLUME_UNITS = ["mL", "cm3"] as const;
const UNIT_SYMBOLS: Record<string, string> = { mL: "mL", cm3: "cm³" };
const MARK_SPACINGS = ["standard", "0.1", "0.2", "0.5", "1", "2", "5", "10", "20", "25", "50", "100"] as const;
const NUMBER_SPACINGS = ["standard", "1", "2", "5", "10", "20", "25", "50", "100", "200", "none"] as const;
const LIQUID_TINTS = ["gray", "blue", "red", "green"] as const;
interface VMarks { capacity: number; labelEvery: number; minorEvery: number; lowest?: number; marks: number[]; numbers: number[] }
const CYLINDERS: Record<string, VMarks> = {
  "10": { capacity: 10, labelEvery: 1, minorEvery: 0.1, marks: [0.1, 0.2, 0.5], numbers: [1, 2, 5] },
  "25": { capacity: 25, labelEvery: 5, minorEvery: 0.5, marks: [0.2, 0.5, 1], numbers: [1, 5] },
  "50": { capacity: 50, labelEvery: 10, minorEvery: 1, marks: [0.5, 1, 2], numbers: [5, 10] },
  "100": { capacity: 100, labelEvery: 10, minorEvery: 1, marks: [0.5, 1, 2, 5], numbers: [5, 10, 20] },
  "250": { capacity: 250, lowest: 10, labelEvery: 20, minorEvery: 2, marks: [1, 2, 5], numbers: [10, 20] },
  "1000": { capacity: 1000, labelEvery: 100, minorEvery: 10, marks: [5, 10, 20, 50], numbers: [50, 100, 200] },
};
const BURET_MARKS: VMarks = { capacity: 50, labelEvery: 1, minorEvery: 0.1, marks: [0.1, 0.2, 0.5], numbers: [1, 2, 5] };
const BEAKERS: Record<string, VMarks> = {
  small: { capacity: 50, labelEvery: 10, minorEvery: 10, marks: [5, 10], numbers: [10, 25] },
  medium: { capacity: 250, labelEvery: 50, minorEvery: 25, marks: [10, 25, 50], numbers: [25, 50] },
  large: { capacity: 600, labelEvery: 100, minorEvery: 50, marks: [25, 50, 100], numbers: [100, 200] },
};
interface VolChoice { instrument: string; size: string; beaker: string; marks: string; numbers: string }
const marksOf = (c: VolChoice): VMarks => (c.instrument === "buret" ? BURET_MARKS : c.instrument === "beaker" ? recGet(BEAKERS, c.beaker, BEAKERS.medium) : recGet(CYLINDERS, c.size, CYLINDERS["100"]));
const numbersFit = (minor: number, numbered: number) => {
  const per = numbered / minor;
  return Number.isFinite(per) && Math.abs(per - Math.round(per)) < 1e-9 && Math.round(per) <= 20 && Math.round(per) >= 1;
};
const standardNumbers = (m: VMarks, minor: number) => (numbersFit(minor, m.labelEvery) ? m.labelEvery : [...m.numbers].reverse().find((n) => numbersFit(minor, n)) ?? m.labelEvery);
function fitScale(c: VolChoice): { marks: string; numbers: string } {
  const m = marksOf(c);
  const minor = c.marks === "standard" || !m.marks.includes(Number(c.marks)) ? m.minorEvery : Number(c.marks);
  const standard = standardNumbers(m, minor);
  const every = c.numbers === "standard" || c.numbers === "none" || !m.numbers.includes(Number(c.numbers)) ? standard : Number(c.numbers);
  return {
    marks: minor === m.minorEvery ? "standard" : String(minor),
    numbers: c.numbers === "none" ? "none" : !numbersFit(minor, every) || every === standard ? "standard" : String(every),
  };
}
interface VolScale { capacity: number; lowest: number; labelEvery: number; minorEvery: number; decimals: number; readsDown: boolean; numbered: boolean }
function volumeScale(c: VolChoice): VolScale {
  const m = marksOf(c);
  const fitted = fitScale(c);
  const minorEvery = fitted.marks === "standard" ? m.minorEvery : Number(fitted.marks);
  const labelEvery = fitted.numbers === "standard" || fitted.numbers === "none" ? standardNumbers(m, minorEvery) : Number(fitted.numbers);
  return { capacity: m.capacity, lowest: m.lowest ?? 0, labelEvery, minorEvery, decimals: estDecimals(minorEvery), readsDown: c.instrument === "buret", numbered: fitted.numbers !== "none" };
}
const scaleMarks = (sc: VolScale): Mark[] => marksFn({ max: sc.capacity, labelEvery: sc.labelEvery, minorEvery: sc.minorEvery, from: sc.lowest });
const roundReadingV = (sc: VolScale, value: number) => Number(clamp(finite(value, sc.lowest), sc.lowest, sc.capacity).toFixed(Math.min(6, Math.max(0, sc.decimals))));

// ---- volume instrument layouts (ported) ----
const CYL_TUBE_W: Record<string, number> = { "10": 36, "25": 42, "50": 50, "100": 58, "250": 70, "1000": 88 };
function cylinderLayout(scale: VolScale, size: string) {
  const SCALE_H = 400;
  const tubeW = recGet(CYL_TUBE_W, size, 58);
  const footW = tubeW + 52, width = footW + 4, cx = width / 2;
  const rimTop = 4, tubeTop = rimTop + 8, yFull = tubeTop + 44, yZero = yFull + SCALE_H;
  const innerBottom = yZero + 16, footTop = innerBottom + 16, height = footTop + 14 + 2;
  return {
    width, height, cx, left: cx - tubeW / 2, right: cx + tubeW / 2, tubeW, footW, rimTop, tubeTop, innerBottom, footTop,
    perMl: SCALE_H / scale.capacity,
    yOf: (ml: number) => yZero - (ml / scale.capacity) * SCALE_H,
    meniscus: tubeW * 0.12,
  };
}
function beakerLayout(scale: VolScale) {
  const SCALE_H = 240, INNER_W = 180;
  const left = 14, right = left + INNER_W, width = right + 10;
  const rimTop = 4, wallTop = rimTop + 8, yFull = wallTop + 54, yZero = yFull + SCALE_H;
  const scaleLeft = left + 30;
  return {
    width, height: yZero + 4, cx: (left + right) / 2, left, right, rimTop, wallTop, innerBottom: yZero, scaleLeft, scaleW: 56,
    readX: scaleLeft + 36, perMl: SCALE_H / scale.capacity,
    yOf: (ml: number) => yZero - (ml / scale.capacity) * SCALE_H,
    meniscusEdge: 12, meniscus: 5,
  };
}
function buretLayout() {
  const PER_ML = 10, tubeW = 28, width = 76, cx = width / 2;
  const tubeTop = 4, yZero = tubeTop + 46, yFifty = yZero + 50 * PER_ML, taperTop = yFifty + 36;
  const neckW = 8, stopcockY = taperTop + 34, tipTop = stopcockY + 14, tipBottom = tipTop + 44;
  return {
    width, height: tipBottom + 4, cx, left: cx - tubeW / 2, right: cx + tubeW / 2, tubeW, tubeTop, taperTop, neckW,
    stopcockY, tipTop, tipBottom, perMl: PER_ML,
    yOf: (ml: number) => yZero + ml * PER_ML, meniscus: 2,
  };
}
const cornerQuad = (from: Pt, ctrl: Pt, to: Pt) => quadPts(from, ctrl, to, 4);

function scaleTickPrims(shown: Mark[], left: number, tubeW: number, yOf: (v: number) => number, k: number, pal: StemFigurePalette, fontBase: number): Prim[] {
  const tick = { major: tubeW * 0.46, medium: tubeW * 0.34, minor: tubeW * 0.22 };
  const font = fontBase * k;
  const out: Prim[] = [];
  for (const m of shown) {
    const y = yOf(m.value);
    out.push(lineP([left, y], [left + tick[m.kind], y], pal.ink, (m.kind === "major" ? 1.5 : 1) * k));
    if (m.label) out.push(txtP(left + tick.major + 3 * k, y + font * 0.35, m.label, font, "start", pal.ink));
  }
  return out;
}
function dottedGuide(x1: number, x2: number, y: number, k: number, pal: StemFigurePalette): Prim {
  return { t: "poly", pts: [[x1, y], [x2, y]], fill: null, stroke: pal.ink, w: 1.6 * k, dash: [0.1, 3.5 * k] };
}

function cylinderDraw(scale: VolScale, size: string, reading: number, tint: string, unit: string, guide: boolean, k: number, zoom: number, pal: StemFigurePalette, children: Prim[] = []): Prim[] {
  const at = cylinderLayout(scale, size);
  const liq = liquidPaint(pal, tint);
  const r = 7;
  const out: Prim[] = [];
  out.push(poly([[at.cx - at.footW / 2 + 6, at.footTop], [at.cx + at.footW / 2 - 6, at.footTop], [at.cx + at.footW / 2, at.footTop + 14], [at.cx - at.footW / 2, at.footTop + 14]], knock(pal), pal.ink, 2 * k));
  out.push(lineP([at.left, at.innerBottom - r], [at.left, at.footTop], pal.ink, 2 * k));
  out.push(lineP([at.right, at.innerBottom - r], [at.right, at.footTop], pal.ink, 2 * k));
  const surface = meniscusPts(at.left, at.right, at.yOf(reading), at.meniscus);
  if (reading > 0) {
    const pts: Pt[] = [
      ...surface,
      [at.right, at.innerBottom - r],
      ...cornerQuad([at.right, at.innerBottom - r], [at.right, at.innerBottom], [at.right - r, at.innerBottom]),
      [at.left + r, at.innerBottom],
      ...cornerQuad([at.left + r, at.innerBottom], [at.left, at.innerBottom], [at.left, at.innerBottom - r]),
    ];
    out.push(poly(pts, liq.fill, null, 0, { fo: liq.fo }));
  }
  out.push(...children);
  const shown = legibleMarks(scaleMarks(scale), scale.minorEvery * at.perMl * zoom, 16).filter((m) => m.value > 0);
  out.push(...scaleTickPrims(shown, at.left, at.tubeW, at.yOf, k, pal, 11));
  out.push(txtP(at.cx, at.yOf(scale.capacity) - 22, unit, 11 * k, "middle", pal.ink));
  if (reading > 0) {
    out.push(poly(surface, null, liq.surf, 1.6 * k));
    if (guide) out.push(dottedGuide(at.cx, at.left, at.yOf(reading), k, pal));
  }
  const tubePts: Pt[] = [
    [at.left, at.tubeTop], [at.left, at.innerBottom - r],
    ...cornerQuad([at.left, at.innerBottom - r], [at.left, at.innerBottom], [at.left + r, at.innerBottom]),
    [at.right - r, at.innerBottom],
    ...cornerQuad([at.right - r, at.innerBottom], [at.right, at.innerBottom], [at.right, at.innerBottom - r]),
    [at.right, at.tubeTop],
  ];
  out.push(poly(tubePts, null, pal.ink, 2 * k));
  out.push(poly([[at.left - 6, at.rimTop + 2], ...quadPts([at.left - 6, at.rimTop + 2], [at.left - 2, at.tubeTop], [at.left, at.tubeTop + 4], 4)], null, pal.ink, 2 * k));
  out.push(poly([[at.left - 6, at.rimTop + 2], [at.right + 3, at.rimTop + 2], [at.right + 3, at.tubeTop], [at.right, at.tubeTop]], null, pal.ink, 2 * k));
  return out;
}
function beakerDraw(scale: VolScale, reading: number, tint: string, unit: string, k: number, zoom: number, pal: StemFigurePalette): Prim[] {
  const at = beakerLayout(scale);
  const liq = liquidPaint(pal, tint);
  const r = 12;
  const out: Prim[] = [];
  const surface = flatMeniscusPts(at.left, at.right, at.yOf(reading), at.meniscus, at.meniscusEdge);
  if (reading > 0) {
    const pts: Pt[] = [
      ...surface,
      [at.right, at.innerBottom - r],
      ...cornerQuad([at.right, at.innerBottom - r], [at.right, at.innerBottom], [at.right - r, at.innerBottom]),
      [at.left + r, at.innerBottom],
      ...cornerQuad([at.left + r, at.innerBottom], [at.left, at.innerBottom], [at.left, at.innerBottom - r]),
    ];
    out.push(poly(pts, liq.fill, null, 0, { fo: liq.fo }));
  }
  const shown = legibleMarks(scaleMarks(scale), scale.minorEvery * at.perMl * zoom, 16).filter((m) => m.value > 0);
  out.push(...scaleTickPrims(shown, at.scaleLeft, at.scaleW, at.yOf, k, pal, 11));
  out.push(txtP(at.readX, at.yOf(scale.capacity) - 22, unit, 11 * k, "middle", pal.ink));
  if (reading > 0) out.push(poly(surface, null, liq.surf, 1.6 * k));
  const glassPts: Pt[] = [
    [at.left, at.wallTop], [at.left, at.innerBottom - r],
    ...cornerQuad([at.left, at.innerBottom - r], [at.left, at.innerBottom], [at.left + r, at.innerBottom]),
    [at.right - r, at.innerBottom],
    ...cornerQuad([at.right - r, at.innerBottom], [at.right, at.innerBottom], [at.right, at.innerBottom - r]),
    [at.right, at.wallTop],
  ];
  out.push(poly(glassPts, null, pal.ink, 2 * k));
  out.push(poly([[at.left, at.wallTop], ...quadPts([at.left, at.wallTop], [at.left, at.rimTop + 1], [at.left - 10, at.rimTop], 5)], null, pal.ink, 2 * k));
  out.push(poly([[at.right, at.wallTop], ...quadPts([at.right, at.wallTop], [at.right, at.rimTop + 3], [at.right + 4, at.rimTop + 2], 5)], null, pal.ink, 2 * k));
  return out;
}
function buretDraw(scale: VolScale, reading: number, tint: string, unit: string, guide: boolean, k: number, zoom: number, pal: StemFigurePalette): Prim[] {
  const at = buretLayout();
  const liq = liquidPaint(pal, tint);
  const neckTop = at.taperTop + 22;
  const cavity: Pt[] = [
    [at.left, at.tubeTop], [at.left, at.taperTop], [at.cx - at.neckW / 2, neckTop], [at.cx - at.neckW / 2, at.tipTop],
    [at.cx - 1.5, at.tipBottom], [at.cx + 1.5, at.tipBottom], [at.cx + at.neckW / 2, at.tipTop], [at.cx + at.neckW / 2, neckTop],
    [at.right, at.taperTop], [at.right, at.tubeTop],
  ];
  const surface = meniscusPts(at.left, at.right, at.yOf(reading), at.meniscus);
  const liquidPts: Pt[] = [
    ...surface,
    [at.right, at.taperTop], [at.cx + at.neckW / 2, neckTop], [at.cx + at.neckW / 2, at.tipTop], [at.cx + 1.5, at.tipBottom],
    [at.cx - 1.5, at.tipBottom], [at.cx - at.neckW / 2, at.tipTop], [at.cx - at.neckW / 2, neckTop], [at.left, at.taperTop],
  ];
  const out: Prim[] = [poly(liquidPts, liq.fill, null, 0, { fo: liq.fo })];
  const shown = legibleMarks(scaleMarks(scale), scale.minorEvery * at.perMl * zoom, 15);
  out.push(...scaleTickPrims(shown, at.left, at.tubeW, at.yOf, k, pal, 10));
  out.push(txtP(at.cx, at.yOf(0) - 24, unit, 10 * k, "middle", pal.ink));
  out.push(poly(surface, null, liq.surf, 1.6 * k));
  if (guide) out.push(dottedGuide(at.cx, at.left, at.yOf(reading), k, pal));
  out.push(poly(cavity, null, pal.ink, 2 * k));
  out.push(lineP([at.left - 3, at.tubeTop], [at.left, at.tubeTop], pal.ink, 2 * k));
  out.push(lineP([at.right, at.tubeTop], [at.right + 3, at.tubeTop], pal.ink, 2 * k));
  out.push(rectP(at.cx - 32, at.stopcockY - 4, 64, 8, 4, pal.ink, pal.ink, 2 * k, 0.12));
  out.push(circP([at.cx, at.stopcockY], 9, pal.ink, pal.ink, 2 * k, 0.12));
  out.push(lineP([at.cx - 4, at.stopcockY], [at.cx + 4, at.stopcockY], pal.ink, 2 * k));
  return out;
}

// ================= displacement objects (ported) =================
const DISP_OBJECTS = ["marbles", "rock", "cube", "cylinder"] as const;
type Placed =
  | { kind: "marbles"; marbles: Circ[] }
  | { kind: "rock"; x: number; y: number; w: number; h: number }
  | { kind: "cube"; x: number; y: number; a: number; front: number; side: number }
  | { kind: "cylinder"; x: number; y: number; d: number; h: number };
interface Room { left: number; right: number; top: number; bottom: number }
const AREA_PER_RISE = 0.5, ROCK_ASPECT = 1.5, ROCK_FILL = 0.78, ROCK_TALLEST = 1.8;
const CUBE_TURN = (25 * Math.PI) / 180, CUBE_FRONT = Math.cos(CUBE_TURN), CUBE_SIDE = Math.sin(CUBE_TURN);
const cubeAreaFn = (a: number) => a ** 2 * (CUBE_FRONT + CUBE_SIDE);
const CYLINDER_ASPECT = 2, CYLINDER_LONGEST = 3.5, CYLINDER_EDGE = 0.1;
const CYLINDER_ROUNDING = (4 - Math.PI) * CYLINDER_EDGE ** 2;
const cylinderAreaFn = (d: number, h: number) => d * h - CYLINDER_ROUNDING * d ** 2;
function placeObject(kind: string, count: number, room: Room, area: number): Placed {
  const W = Math.max(0, room.right - room.left), H = Math.max(0, room.bottom - room.top);
  const cx = (room.left + room.right) / 2;
  const fin = finite(area, 0);
  const fit = (w: number, h: number) => Math.min(1, W / Math.max(w, 1e-9), H / Math.max(h, 1e-9));
  if (kind === "marbles") {
    const n = clamp(Math.round(finite(count, 1)), 1, 5);
    const wanted = Math.sqrt(Math.max(0, (4 * fin) / (n * Math.PI)));
    let biggest = 0;
    for (let cols = 1; cols <= n; cols++) biggest = Math.max(biggest, Math.min(W / cols, H / Math.ceil(n / cols)));
    const d = Math.max(0.1, Math.min(wanted, biggest));
    const cols = Math.max(1, Math.min(n, Math.floor(W / d + 1e-9)));
    const marbles: Circ[] = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const col = i % cols;
      marbles.push({ x: cx + (col - (inRow - 1) / 2) * d, y: room.bottom - d / 2 - row * d, r: d / 2 });
    }
    return { kind, marbles };
  }
  if (kind === "rock") {
    const w = Math.min(W, Math.sqrt(Math.max(0, (fin * ROCK_ASPECT) / ROCK_FILL)));
    const h = Math.min(H, ROCK_TALLEST * w, w > 0 ? fin / (ROCK_FILL * w) : 0);
    return { kind, x: cx - w / 2, y: room.bottom - h, w: Math.max(0, w), h: Math.max(0, h) };
  }
  if (kind === "cylinder") {
    const d0 = Math.min(W, Math.sqrt(Math.max(0, fin / Math.max(1e-9, cylinderAreaFn(1, CYLINDER_ASPECT)))));
    const h0 = Math.min(CYLINDER_LONGEST * d0, d0 > 0 ? fin / d0 + CYLINDER_ROUNDING * d0 : 0);
    const kk = fit(d0, h0);
    return { kind, x: cx - (d0 * kk) / 2, y: room.bottom - h0 * kk, d: Math.max(0, d0 * kk), h: Math.max(0, h0 * kk) };
  }
  const a0 = Math.sqrt(Math.max(0, fin / Math.max(1e-9, cubeAreaFn(1))));
  const a = a0 * fit(a0 * (CUBE_FRONT + CUBE_SIDE), a0);
  return { kind: "cube", x: cx - ((a * CUBE_FRONT + a * CUBE_SIDE) / 2), y: room.bottom - a, a, front: a * CUBE_FRONT, side: a * CUBE_SIDE };
}
function objectBounds(p: Placed): Room {
  if (p.kind === "marbles") {
    if (!p.marbles.length) return { left: 0, right: 0, top: 0, bottom: 0 };
    return {
      left: Math.min(...p.marbles.map((m) => m.x - m.r)), right: Math.max(...p.marbles.map((m) => m.x + m.r)),
      top: Math.min(...p.marbles.map((m) => m.y - m.r)), bottom: Math.max(...p.marbles.map((m) => m.y + m.r)),
    };
  }
  if (p.kind === "rock") return { left: p.x, right: p.x + p.w, top: p.y, bottom: p.y + p.h };
  if (p.kind === "cylinder") return { left: p.x, right: p.x + p.d, top: p.y, bottom: p.y + p.h };
  return { left: p.x, right: p.x + p.front + p.side, top: p.y, bottom: p.y + p.a };
}
const ROCK_OUTLINE: [number, number][] = [
  [0.3, 0.06], [0.55, 0], [0.8, 0.12], [0.97, 0.38], [1, 0.66], [0.9, 0.93],
  [0.62, 1], [0.3, 0.99], [0.07, 0.88], [0, 0.6], [0.1, 0.3],
];
function rockPts(x: number, y: number, w: number, h: number): Pt[] {
  const pts: Pt[] = ROCK_OUTLINE.map(([u, v]): Pt => [x + u * w, y + v * h]);
  const mid = (i: number): Pt => {
    const a = pts[((i % pts.length) + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const out: Pt[] = [mid(0)];
  for (let i = 1; i <= pts.length; i++) out.push(...quadPts(mid(i - 1), pts[i % pts.length], mid(i), 5));
  return out;
}
function marblePrims(circles: Circ[], k: number, pal: StemFigurePalette): Prim[] {
  const out: Prim[] = [];
  for (const m of circles) {
    out.push(circP([m.x, m.y], m.r, pal.ink, pal.ink, 1.6 * k, 0.45));
    out.push(poly(ellipsePts([m.x - m.r * 0.36, m.y - m.r * 0.38], m.r * 0.26, m.r * 0.17, (-35 * Math.PI) / 180), knock(pal), null, 0));
  }
  return out;
}
function rockPrims(x: number, y: number, w: number, h: number, k: number, pal: StemFigurePalette): Prim[] {
  return [
    poly(rockPts(x, y, w, h), pal.ink, pal.ink, 1.6 * k, { fo: 0.42 }),
    poly([[x + 0.18 * w, y + 0.36 * h], ...quadPts([x + 0.18 * w, y + 0.36 * h], [x + 0.45 * w, y + 0.26 * h], [x + 0.7 * w, y + 0.42 * h], 6), [x + 0.9 * w, y + 0.46 * h]], null, pal.ink, 1.1 * k),
    poly([[x + 0.7 * w, y + 0.42 * h], ...quadPts([x + 0.7 * w, y + 0.42 * h], [x + 0.64 * w, y + 0.68 * h], [x + 0.72 * w, y + 0.92 * h], 6)], null, pal.ink, 1.1 * k),
  ];
}
function placedObjectPrims(p: Placed, k: number, pal: StemFigurePalette): Prim[] {
  if (p.kind === "marbles") return marblePrims(p.marbles, k, pal);
  if (p.kind === "rock") return rockPrims(p.x, p.y, p.w, p.h, k, pal);
  if (p.kind === "cylinder") {
    const r = CYLINDER_EDGE * p.d;
    return [
      rectP(p.x, p.y, p.d, p.h, r, pal.ink, null, 0, 0.42),
      rectP(p.x + 0.16 * p.d, p.y, 0.16 * p.d, p.h, 0, pal.ink, null, 0, 0.12),
      rectP(p.x + 0.7 * p.d, p.y, 0.18 * p.d, p.h, 0, pal.ink, null, 0, 0.62),
      rectP(p.x, p.y, p.d, p.h, r, null, pal.ink, 1.6 * k),
    ];
  }
  return [
    rectP(p.x, p.y, p.front, p.a, 0, pal.ink, pal.ink, 1.6 * k, 0.45),
    rectP(p.x + p.front, p.y, p.side, p.a, 0, pal.ink, pal.ink, 1.6 * k, 0.62),
  ];
}
const stepOf = (sc: VolScale) => Math.pow(10, -clamp(sc.decimals, 0, 6));
function fixReadings(sc: VolScale, before: number, after: number) {
  const step = stepOf(sc);
  const b = Math.min(roundReadingV(sc, before), roundReadingV(sc, sc.capacity - step));
  return { before: b, after: Math.max(roundReadingV(sc, after), roundReadingV(sc, b + step)) };
}

// ================= gas syringe (ported) =================
const SYRINGE_SIZES = ["50", "100"] as const;
const SYRINGE_UNITS = ["cm3", "mL"] as const;
const SYRINGE_SETUPS = ["syringe", "setup"] as const;
const syringeScale = (size: string): VolScale => ({ capacity: Number(size) || 100, lowest: 0, labelEvery: 10, minorEvery: 1, decimals: 1, readsDown: false, numbered: true });
function syringeGeometry(scale: VolScale, size: string) {
  const barrelH = size === "50" ? 46 : 56;
  const half = barrelH / 2, nozzleEnd = 24, nozzleHalf = 5, xZero = nozzleEnd + 14;
  const perUnit = 360 / scale.capacity;
  const xOf = (v: number) => xZero + v * perUnit;
  const barrelEnd = xOf(scale.capacity) + 40, lip = 6;
  const piston = barrelEnd + lip + 10 - xZero, stem = 14, knob = 8;
  return { barrelH, half, nozzleEnd, nozzleHalf, xZero, xOf, perUnit, barrelEnd, lip, piston, stem, knob, top: -half - 22, bottom: half + lip, width: xOf(scale.capacity) + piston + stem + knob + 1 };
}
function setupGeometry(g: ReturnType<typeof syringeGeometry>) {
  const bench = 200;
  const flask = { cx: -104, bottomHalf: 64, shoulder: bench - 120, neckHalf: 17, neckTop: bench - 146 };
  const clampX = g.barrelEnd - 20;
  return {
    bench, flask,
    bung: { top: flask.neckTop - 9, bottom: flask.neckTop + 16, half: flask.neckHalf + 6 },
    tubeBottom: flask.neckTop + 44, tubeHalf: 3,
    sleeve: { left: -14, right: 12, half: 8 },
    clamp: { x: clampX, half: 7, reach: 7 },
    base: { x: clampX, half: 80, h: 12 },
    left: flask.cx - flask.bottomHalf - 2,
  };
}
function syringeLayout(scale: VolScale, size: string, setup: string) {
  const g = syringeGeometry(scale, size);
  const around = setup === "setup" ? setupGeometry(g) : null;
  const offset = { x: around ? -around.left : 0, y: -g.top };
  const bottom = around ? around.bench + 1 : g.bottom + 1;
  return { g, around, offset, width: offset.x + g.width, height: offset.y + bottom };
}
function syringeDraw(scale: VolScale, size: string, unit: string, reading: number, k: number, zoom: number, pal: StemFigurePalette): Prim[] {
  const g = syringeGeometry(scale, size);
  const out: Prim[] = [];
  const barrelPts: Pt[] = [
    [0, -g.nozzleHalf], [g.nozzleEnd, -g.nozzleHalf], [g.xZero, -g.half], [g.barrelEnd, -g.half],
    [g.barrelEnd, g.half], [g.xZero, g.half], [g.nozzleEnd, g.nozzleHalf], [0, g.nozzleHalf],
  ];
  out.push(poly(barrelPts, pal.ink, null, 0, { fo: 0.07 }));
  const face = g.xOf(reading);
  const pistonLine = 1.5 * k;
  const pistonHalf = Math.max(1, g.half - k - pistonLine / 2);
  const faceLine = 2.4 * k;
  const faceHalf = Math.max(1, pistonHalf + (pistonLine - faceLine) / 2);
  const stemHalf = g.half * 0.28, knobHalf = g.half * 0.8, pistonEnd = face + g.piston;
  out.push(rectP(pistonEnd, -stemHalf, g.stem + 2, 2 * stemHalf, 0, pal.ink, pal.ink, 1.5 * k, 0.18));
  out.push(rectP(pistonEnd + g.stem, -knobHalf, g.knob, 2 * knobHalf, 3, pal.ink, pal.ink, 2 * k, 0.18));
  out.push(rectP(face, -pistonHalf, g.piston, 2 * pistonHalf, 0, pal.ink, pal.ink, pistonLine, 0.18));
  out.push(lineP([face, -faceHalf], [face, faceHalf], pal.ink, faceLine));
  const shown = legibleMarks(marksFn({ max: scale.capacity, labelEvery: scale.labelEvery, minorEvery: scale.minorEvery }), scale.minorEvery * g.perUnit * zoom, 26);
  const tick = { major: g.barrelH * 0.42, medium: g.barrelH * 0.3, minor: g.barrelH * 0.19 };
  const font = 11 * k;
  for (const m of shown) {
    const x = g.xOf(m.value);
    out.push(lineP([x, -g.half], [x, -g.half + tick[m.kind]], pal.ink, (m.kind === "major" ? 1.5 : 1) * k));
    if (m.label) out.push(txtP(x, -g.half + tick.major + 2 * k + font * 0.85, m.label, font, "middle", pal.ink));
  }
  out.push(txtP(g.xOf(scale.capacity), -g.half - 7, UNIT_SYMBOLS[unit] ?? "cm³", font, "middle", pal.ink));
  out.push(poly(barrelPts, null, pal.ink, 2 * k));
  out.push(rectP(g.barrelEnd, -g.half - g.lip, g.lip, 2 * (g.half + g.lip), 2, knock(pal), pal.ink, 2 * k));
  return out;
}
function syringeSetupDraw(g: ReturnType<typeof syringeGeometry>, at: ReturnType<typeof setupGeometry>, k: number, pal: StemFigurePalette): Prim[] {
  const f = at.flask;
  const out: Prim[] = [];
  const flaskPts: Pt[] = [
    [f.cx - f.neckHalf - 3, f.neckTop], [f.cx - f.neckHalf, f.neckTop], [f.cx - f.neckHalf, f.shoulder],
    [f.cx - f.bottomHalf + 4, at.bench - 6],
    ...quadPts([f.cx - f.bottomHalf + 4, at.bench - 6], [f.cx - f.bottomHalf, at.bench], [f.cx - f.bottomHalf + 8, at.bench], 4),
    [f.cx + f.bottomHalf - 8, at.bench],
    ...quadPts([f.cx + f.bottomHalf - 8, at.bench], [f.cx + f.bottomHalf, at.bench], [f.cx + f.bottomHalf - 4, at.bench - 6], 4),
    [f.cx + f.neckHalf, f.shoulder], [f.cx + f.neckHalf, f.neckTop], [f.cx + f.neckHalf + 3, f.neckTop],
  ];
  const surface = at.bench - 42;
  const tS = clamp((surface - f.shoulder) / Math.max(1e-9, at.bench - 6 - f.shoulder), 0, 1);
  const hwSurf = f.neckHalf + tS * (f.bottomHalf - 4 - f.neckHalf);
  const liqPts: Pt[] = [
    [f.cx - hwSurf, surface], [f.cx + hwSurf, surface], [f.cx + f.bottomHalf - 4, at.bench - 6],
    ...quadPts([f.cx + f.bottomHalf - 4, at.bench - 6], [f.cx + f.bottomHalf, at.bench], [f.cx + f.bottomHalf - 8, at.bench], 4),
    [f.cx - f.bottomHalf + 8, at.bench],
    ...quadPts([f.cx - f.bottomHalf + 8, at.bench], [f.cx - f.bottomHalf, at.bench], [f.cx - f.bottomHalf + 4, at.bench - 6], 4),
  ];
  const liq = liquidPaint(pal, "gray");
  out.push(poly(liqPts, liq.fill, null, 0, { fo: liq.fo }));
  out.push(lineP([f.cx - hwSurf, surface], [f.cx + hwSurf, surface], pal.muted, 1.4 * k));
  out.push(poly(flaskPts, null, pal.ink, 2 * k));
  const b = at.bung;
  out.push(poly([[f.cx - b.half, b.top], [f.cx + b.half, b.top], [f.cx + f.neckHalf - 2, b.bottom], [f.cx - f.neckHalf + 2, b.bottom]], pal.ink, pal.ink, 2 * k, { fo: 0.35 }));
  const bend = 14;
  const tubePts: Pt[] = [[f.cx, at.tubeBottom], [f.cx, bend], ...quadPts([f.cx, bend], [f.cx, 0], [f.cx + bend, 0], 8), [at.sleeve.left + 8, 0]];
  out.push(...hollowTubePrims(tubePts, at.tubeHalf, at.tubeHalf + 1.5 * k, pal));
  const sl = at.sleeve;
  out.push(rectP(sl.left, -sl.half, sl.right - sl.left, 2 * sl.half, 3, pal.ink, pal.ink, 2 * k, 0.35));
  const c = at.clamp;
  out.push(rectP(c.x - 4, g.half + c.reach, 8, Math.max(0, at.bench - at.base.h - g.half - c.reach), 0, knock(pal), pal.ink, 2 * k));
  out.push(rectP(c.x - c.half, -g.half - c.reach, 2 * c.half, 2 * (g.half + c.reach), 2, knock(pal), pal.ink, 2 * k));
  out.push(rectP(at.base.x - at.base.half, at.bench - at.base.h, 2 * at.base.half, at.base.h, 2, knock(pal), pal.ink, 2 * k));
  return out;
}

// ================= seven segment (ported) =================
const SEGMENTS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg",
  "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": "",
};
const segDigitW = (h: number) => h * 0.64;
const segPointW = (h: number) => h * 0.22;
function segBar(x0: number, y0: number, x1: number, y1: number, t: number): Pt[] {
  const horizontal = y0 === y1;
  const a = t / 2, b = t / 2;
  return horizontal
    ? [[x0, y0], [x0 + a, y0 - b], [x1 - a, y1 - b], [x1, y1], [x1 - a, y1 + b], [x0 + a, y0 + b]]
    : [[x0, y0], [x0 + a, y0 + b], [x1 + a, y1 - b], [x1, y1], [x1 - a, y1 - b], [x0 - a, y0 + b]];
}
function sevenSegmentPolys(textStr: string, x: number, y: number, h: number): Pt[][] {
  const w = segDigitW(h), t = h * 0.14, gap = t * 0.2;
  const polys: Pt[][] = [];
  let cx = x;
  for (const ch of textStr) {
    if (ch === ".") {
      const s = t * 1.1;
      const px = cx + (segPointW(h) - s) / 2 - w * 0.08;
      polys.push([[px, y + h - s], [px + s, y + h - s], [px + s, y + h], [px, y + h]]);
      cx += segPointW(h);
      continue;
    }
    const L = cx + t / 2, R = cx + w - t / 2 - w * 0.16;
    const top = y + t / 2, mid = y + h / 2, bottom = y + h - t / 2;
    const bars: Record<string, [number, number, number, number]> = {
      a: [L + gap, top, R - gap, top], g: [L + gap, mid, R - gap, mid], d: [L + gap, bottom, R - gap, bottom],
      f: [L, top + gap, L, mid - gap], b: [R, top + gap, R, mid - gap],
      e: [L, mid + gap, L, bottom - gap], c: [R, mid + gap, R, bottom - gap],
    };
    for (const sg of recGet(SEGMENTS, ch, "")) { const bb = bars[sg]; if (bb) polys.push(segBar(bb[0], bb[1], bb[2], bb[3], t)); }
    cx += w;
  }
  return polys;
}
const segmentTextWidth = (textStr: string, h: number) => [...textStr].reduce((sum, ch) => sum + (ch === "." ? segPointW(h) : segDigitW(h)), 0);
const digitsPrims = (textStr: string, right: number, y: number, h: number, pal: StemFigurePalette): Prim[] =>
  sevenSegmentPolys(textStr, right - segmentTextWidth(textStr, h), y, h).map((pts) => poly(pts, pal.ink, null, 0));

// ================= mass (ported) =================
const MASS_INSTRUMENTS = ["triple-beam", "digital"] as const;
const MASS_VIEWS = ["both", "whole", "beams"] as const;
const PAN_CONTENTS = ["boat", "beaker", "empty"] as const;
const PAN_OBJECTS = ["none", "marbles", "rock", "cube", "cylinder"] as const;
const DIGITAL_CAPACITY: Record<string, number> = { "1": 1000, "2": 400, "3": 200, "4": 200 };
const DIGITAL_PAN = { cx: 190, top: 151 };
function digitalBalanceSize(analytical: boolean, pan: string, objectTop?: number) {
  const top = analytical ? 10 : objectTop !== undefined ? Math.min(142, Math.floor(objectTop) - 6) : pan === "beaker" ? 52 : pan === "boat" ? 104 : 142;
  return { width: 380, height: 266 - top, top };
}
const TRIPLE_CAPACITY = 610;
const roundTripleBeam = (g: number) => Number(clamp(finite(g, 0), 0, TRIPLE_CAPACITY).toFixed(2));
function splitRiders(grams: number) {
  let left = Math.round(roundTripleBeam(grams) * 100);
  const hundreds = Math.min(5, Math.floor(left / 10000));
  left -= hundreds * 10000;
  const tens = Math.min(10, Math.floor(left / 1000));
  left -= tens * 1000;
  return { hundreds: hundreds * 100, tens: tens * 10, front: left / 100 };
}
const MARBLE_D = 30, PAN_ROCK_W = 96, PAN_CUBE_SIDE = 56, PAN_CYL_D = 32;
function panArea(kind: string, marbles: number): number {
  if (kind === "marbles") return (marbles * Math.PI * MARBLE_D ** 2) / 4;
  if (kind === "rock") return (PAN_ROCK_W ** 2 * ROCK_FILL) / ROCK_ASPECT;
  if (kind === "cube") return cubeAreaFn(PAN_CUBE_SIDE);
  return cylinderAreaFn(PAN_CYL_D, CYLINDER_ASPECT * PAN_CYL_D);
}
function objectOnPan(kind: string, marbles: number, pan: { cx: number; top: number }): Placed {
  const half = (5 * MARBLE_D) / 2;
  const room = { left: pan.cx - half, right: pan.cx + half, top: pan.top - 90, bottom: pan.top };
  return placeObject(kind, Math.max(1, Math.round(finite(marbles, 1))), room, panArea(kind, Math.max(1, Math.round(finite(marbles, 1)))));
}
const TRIPLE_BEAM = {
  width: 692, height: 292, beamStart: 236, beamLength: 360, markStart: 248, markLength: 336,
  beamTops: [122, 170, 218], beamH: 24, frontPerGram: 33.6, pan: { cx: 98, top: 142 },
};
const frontRiderX = (front: number) => TRIPLE_BEAM.markStart + front * TRIPLE_BEAM.frontPerGram;
const frontBeamY = TRIPLE_BEAM.beamTops[2] + 4;
const TRIPLE_BEAM_BEAMS = (() => {
  const B = TRIPLE_BEAM, margin = 8;
  const x = B.beamStart - 18 - margin, y = B.beamTops[0] - 5 - margin;
  return { x, y, width: B.beamStart + B.beamLength + margin - x, height: B.beamTops[2] + B.beamH + 4 + margin - y };
})();
function digitalBalanceDraw(decimals: number, mass: number, panKind: string, object: Placed | null, pal: StemFigurePalette): Prim[] {
  const analytical = decimals >= 3;
  const cx = DIGITAL_PAN.cx;
  const out: Prim[] = [];
  out.push(poly([[34, 172], [346, 172], [370, 192], [10, 192]], pal.ink, pal.ink, 2, { fo: 0.08 }));
  out.push(rectP(10, 192, 360, 72, 8, pal.ink, pal.ink, 2, 0.08));
  if (analytical) {
    out.push(rectP(44, 20, 292, 154, 0, pal.ink, pal.ink, 1.5, 0.08));
    out.push(poly([[44, 20], [22, 36], [22, 190], [44, 174]], pal.ink, pal.ink, 1.5, { fo: 0.13 }));
    out.push(poly([[336, 20], [358, 36], [358, 190], [336, 174]], pal.ink, pal.ink, 1.5, { fo: 0.13 }));
  }
  out.push(rectP(cx - 10, 160, 20, 13, 0, pal.ink, pal.ink, 2, 0.1));
  out.push(rectP(cx - 110, DIGITAL_PAN.top, 220, 10, 3, pal.ink, pal.ink, 2, 0.1));
  if (object) out.push(...placedObjectPrims(object, 1, pal));
  else if (panKind === "boat") {
    out.push(poly([[cx - 36, 128], ...quadPts([cx - 36, 128], [cx, 108], [cx + 36, 128], 8)], pal.ink, pal.ink, 1.5, { fo: 0.45 }));
    out.push(poly([[cx - 58, 128], [cx + 58, 128], [cx + 42, 151], [cx - 42, 151]], pal.ink, pal.ink, 2, { fo: 0.08 }));
  } else if (panKind === "beaker") {
    const liq = liquidPaint(pal, "gray");
    out.push(rectP(cx - 38, 62, 76, 89, 0, pal.ink, null, 0, 0.08));
    out.push(poly([[cx - 38, 104], [cx + 38, 104], [cx + 38, 147], ...quadPts([cx + 38, 147], [cx + 38, 151], [cx + 34, 151], 4), [cx - 34, 151], ...quadPts([cx - 34, 151], [cx - 38, 151], [cx - 38, 147], 4)], liq.fill, null, 0, { fo: liq.fo }));
    out.push(lineP([cx - 38, 104], [cx + 38, 104], pal.muted, 1.5));
    for (const y of [80, 96, 112, 128]) out.push(lineP([cx + 16, y], [cx + 30, y], pal.ink, 1.2));
    out.push(poly([[cx - 46, 58], ...quadPts([cx - 46, 58], [cx - 40, 60], [cx - 38, 66], 4), [cx - 38, 147], ...quadPts([cx - 38, 147], [cx - 38, 151], [cx - 34, 151], 4), [cx + 34, 151], ...quadPts([cx + 34, 151], [cx + 38, 151], [cx + 38, 147], 4), [cx + 38, 60]], null, pal.ink, 2));
  }
  if (analytical) {
    // shortcut: upstream's white reflection streaks on the draft shield are omitted (no contrasting paint in palette)
    out.push(rectP(22, 36, 336, 154, 0, pal.ink, pal.ink, 2, 0.12));
    out.push(poly([[44, 20], [336, 20], [358, 36], [22, 36]], pal.ink, pal.ink, 2, { fo: 0.08 }));
    out.push(rectP(cx - 14, 24, 28, 6, 3, pal.ink, pal.ink, 1.5, 0.08));
  }
  out.push(rectP(28, 200, 222, 48, 5, pal.ink, pal.ink, 2, 0.06));
  const textStr = mass.toFixed(Math.min(6, Math.max(0, decimals)));
  out.push(...digitsPrims(textStr, 222, 208, 32, pal));
  out.push(txtP(229, 239, "g", 16, "start", pal.ink, 700));
  for (const [name, x] of [["ON/OFF", 268], ["TARE", 316]] as [string, number][]) {
    out.push(rectP(x, 210, 40, 24, 5, pal.ink, pal.ink, 1.5, 0.08));
    out.push(txtP(x + 20, 226, name, 8.5, "middle", pal.ink, 700));
  }
  out.push(lineP([70, 256], [150, 256], pal.muted, 2));
  out.push(lineP([70, 266], [150, 266], pal.muted, 2));
  return out;
}
function tripleBeamDraw(mass: number, zoom: number, beamsOnly: boolean, object: Placed | null, pal: StemFigurePalette): Prim[] {
  const B = TRIPLE_BEAM;
  const k = sizeAt(zoom);
  const riders = splitRiders(mass);
  const x0 = B.beamStart, x1 = B.beamStart + B.beamLength;
  const [rearTop, middleTop, frontTop] = B.beamTops;
  const xOn = (value: number, max: number) => B.markStart + (value / max) * B.markLength;
  const out: Prim[] = [];
  if (!beamsOnly) {
    out.push(rectP(8, 254, 676, 34, 10, pal.ink, pal.ink, 2 * k, 0.1));
    out.push(rectP(88, 158, 20, 96, 0, pal.ink, pal.ink, 2 * k, 0.1));
    out.push(poly([[18, 142], [178, 142], [168, 154], ...quadPts([168, 154], [98, 162], [28, 154], 6)], pal.ink, pal.ink, 2 * k, { fo: 0.1 }));
    if (object) out.push(...placedObjectPrims(object, k, pal));
    out.push(rectP(108, 164, x0 - 126, 9, 0, pal.ink, pal.ink, 2 * k, 0.1));
    out.push(poly([[x0 - 9, frontTop + B.beamH + 4], [x0 + 1, 254], [x0 - 19, 254]], pal.ink, pal.ink, 2 * k, { fo: 0.1 }));
  }
  out.push(rectP(x0 - 18, rearTop - 4, 18, frontTop + B.beamH - rearTop + 8, 0, pal.ink, pal.ink, 2 * k, 0.1));
  const notched = [{ top: rearTop, max: 100, step: 10 }, { top: middleTop, max: 500, step: 100 }];
  const notchHalf = 4, notchDepth = 5;
  for (const beam of notched) {
    const pts: Pt[] = [[x0, beam.top]];
    for (let v = 0; v <= beam.max; v += beam.step) {
      const x = xOn(v, beam.max);
      pts.push([x - notchHalf, beam.top], [x, beam.top + notchDepth], [x + notchHalf, beam.top]);
    }
    pts.push([x1, beam.top], [x1, beam.top + B.beamH], [x0, beam.top + B.beamH]);
    out.push(poly(pts, pal.ink, pal.ink, 2 * k, { fo: 0.07 }));
    for (let v = 0; v <= beam.max; v += beam.step) out.push(txtP(xOn(v, beam.max), beam.top + B.beamH - 5, String(v), 10 * k, "middle", pal.ink));
  }
  out.push(rectP(x0, frontTop, B.beamLength, B.beamH, 0, pal.ink, pal.ink, 2 * k, 0.07));
  const front = legibleMarks(marksFn({ max: 10, labelEvery: 1, minorEvery: 0.1 }), 0.1 * B.frontPerGram * zoom, 14);
  const tickLen = { major: 10, medium: 7, minor: 4.5 };
  for (const m of front) {
    const x = xOn(m.value, 10);
    out.push(lineP([x, frontTop], [x, frontTop + tickLen[m.kind] * Math.min(1, 1.6 * k)], pal.ink, (m.kind === "major" ? 1.4 : 1) * k));
    if (m.label) out.push(txtP(x, frontTop + B.beamH - 3 * k, m.label, 9 * k, "middle", pal.ink));
  }
  if (!beamsOnly) {
    const pointerY = middleTop + B.beamH / 2;
    out.push(rectP(x1 + 51, pointerY + 30, 10, Math.max(0, 254 - pointerY - 30), 0, pal.ink, pal.ink, 2 * k, 0.1));
    out.push(poly([[x1, rearTop], [x1 + 22, rearTop], [x1 + 44, pointerY], [x1 + 22, frontTop + B.beamH], [x1, frontTop + B.beamH]], null, pal.ink, 2 * k));
    out.push(rectP(x1 + 48, pointerY - 30, 16, 60, 0, pal.ink, pal.ink, 1.6 * k, 0.1));
    for (const dy of [-20, -10, 0, 10, 20]) out.push(lineP([x1 + 48, pointerY + dy], [x1 + (dy === 0 ? 62 : 56), pointerY + dy], pal.ink, (dy === 0 ? 1.6 : 1) * k));
    out.push(lineP([x1 + 30, pointerY], [x1 + 50, pointerY], pal.ink, 2 * k));
  }
  const rider = (x: number, top: number, half: number, lip: number, ph: number, pd: number) => {
    out.push(poly([[x - half, top - 5], [x + half, top - 5], [x + half, top + lip], [x + ph, top + lip], [x, top + lip + pd], [x - ph, top + lip], [x - half, top + lip]], pal.ink, pal.ink, 1.5 * k, { fo: 0.45 }));
  };
  rider(xOn(riders.tens, 100), rearTop, 12, 6, 3, 4);
  rider(xOn(riders.hundreds, 500), middleTop, 12, 6, 3, 4);
  rider(xOn(riders.front, 10), frontTop, 9, 1, 1.5, 3.5);
  return out;
}

// ================= temperature (ported) =================
const TEMP_UNITS = ["celsius", "kelvin", "fahrenheit"] as const;
const TEMP_SYMBOLS: Record<string, string> = { celsius: "°C", kelvin: "K", fahrenheit: "°F" };
const TEMP_TINTS = ["red", "blue", "gray"] as const;
interface GlassScale { min: number; max: number; labelEvery: number; minorEvery: number; decimals: number }
const GLASS_SCALES: Record<string, Omit<GlassScale, "decimals">> = {
  celsius: { min: -10, max: 110, labelEvery: 10, minorEvery: 1 },
  kelvin: { min: 260, max: 390, labelEvery: 10, minorEvery: 1 },
  fahrenheit: { min: 10, max: 230, labelEvery: 20, minorEvery: 2 },
};
const roundToDec = (t: number, decimals: number) => {
  const f = Math.pow(10, clamp(Math.round(finite(decimals, 0)), 0, 6));
  return (Math.sign(t) * Math.round(Math.abs(t) * f + 1e-6)) / f || 0;
};
function glassScaleOf(unit: string): GlassScale {
  const sc = recGet(GLASS_SCALES, unit, GLASS_SCALES.celsius);
  return { ...sc, decimals: Math.max(0, Math.ceil(-Math.log10(sc.minorEvery) - 1e-9)) + 1 };
}
const roundGlass = (sc: GlassScale, t: number) => roundToDec(clamp(finite(t, sc.min), sc.min, sc.max), sc.decimals);
function glassLayout(scale: GlassScale) {
  const SCALE_H = 480, width = 72, left = 4, right = width - 4, cx = width / 2;
  const top = 4, yMax = top + 44, yMin = yMax + SCALE_H, stemBottom = yMin + 28, neckY = stemBottom + 34, bulbBottom = neckY + 80;
  const bore = { x: cx, w: 6 };
  return {
    width, height: bulbBottom + 2, left, right, top, stemBottom, neckY, bulbBottom, bulbHalf: 6, wall: 3, bore,
    tickX: bore.x - bore.w / 2 - 2, labelX: bore.x + bore.w / 2 + 4,
    perDegree: SCALE_H / (scale.max - scale.min),
    yOf: (t: number) => yMin - ((t - scale.min) / (scale.max - scale.min)) * SCALE_H,
    yMin, yMax,
  };
}
function bulbOutlinePts(at: ReturnType<typeof glassLayout>, off: number): Pt[] {
  const cx = at.bore.x;
  const n = at.bore.w / 2 + off, b = at.bulbHalf + off;
  const y0 = at.neckY + 4, y1 = at.neckY + 22;
  const bottom = at.bulbBottom - at.wall + off;
  const pts: Pt[] = [];
  pts.push(...cubicPts([cx + n, y0], [cx + n, y0 + 9], [cx + b, y1 - 9], [cx + b, y1], 7));
  pts.push([cx + b, bottom - b]);
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI; pts.push([cx + b * Math.cos(a), bottom - b + b * Math.sin(a)]); }
  pts.push([cx - b, y1]);
  pts.push(...cubicPts([cx - b, y1], [cx - b, y1 - 9], [cx - n, y0 + 9], [cx - n, y0], 7));
  return pts;
}
function glassThermDraw(scale: GlassScale, unit: string, reading: number, tint: string, k: number, zoom: number, pal: StemFigurePalette): Prim[] {
  const at = glassLayout(scale);
  const cx = at.bore.x;
  const sb = at.stemBottom;
  const n = at.bore.w / 2 + at.wall;
  const rTop = 14;
  const glassPts: Pt[] = [
    [at.left, at.top + rTop],
    ...quadPts([at.left, at.top + rTop], [at.left, at.top], [at.left + rTop, at.top], 5),
    [at.right - rTop, at.top],
    ...quadPts([at.right - rTop, at.top], [at.right, at.top], [at.right, at.top + rTop], 5),
    [at.right, sb],
    ...cubicPts([at.right, sb], [at.right, sb + 24], [cx + n, at.neckY - 24], [cx + n, at.neckY], 8),
    ...bulbOutlinePts(at, at.wall),
    [cx - n, at.neckY],
    ...cubicPts([cx - n, at.neckY], [cx - n, at.neckY - 24], [at.left, sb + 24], [at.left, sb], 8),
  ];
  const boreTop = at.yMax - 26;
  const column = at.yOf(reading);
  const liquidPts: Pt[] = [[cx - at.bore.w / 2, column], [cx + at.bore.w / 2, column], ...bulbOutlinePts(at, 0)];
  const out: Prim[] = [
    poly(glassPts, pal.ink, pal.ink, 2 * k, { fo: 0.08 }),
    rectP(cx - at.bore.w / 2, boreTop, at.bore.w, Math.max(0, at.neckY - boreTop), at.bore.w / 2, pal.ink, pal.muted, k, 0.05),
    poly(liquidPts, thermoPaint(pal, tint), null, 0),
  ];
  const shown = legibleMarks(marksFn({ max: scale.max, from: scale.min, labelEvery: scale.labelEvery, minorEvery: scale.minorEvery }), scale.minorEvery * at.perDegree * zoom, 16);
  const tick = { major: 18, medium: 12, minor: 7 };
  const font = 11 * k;
  for (const m of shown) {
    const y = at.yOf(m.value);
    out.push(lineP([at.tickX - tick[m.kind], y], [at.tickX, y], pal.ink, (m.kind === "major" ? 1.5 : 1) * k));
    if (m.label) out.push(txtP(at.labelX, y + font * 0.35, m.label.replace("-", "−"), font, "start", pal.ink));
  }
  out.push(txtP(at.labelX, boreTop + 2 + font * 1.1 * 0.35, TEMP_SYMBOLS[unit] ?? "°C", font * 1.1, "start", pal.ink, 700));
  return out;
}
const tempConvert = (t: number, from: string, to: string): number => {
  const toC = (v: number) => (from === "kelvin" ? v - 273.15 : from === "fahrenheit" ? ((v - 32) * 5) / 9 : v);
  const c = toC(t);
  return to === "kelvin" ? c + 273.15 : to === "fahrenheit" ? (c * 9) / 5 + 32 : c;
};
function digitalTempRange(unit: string) {
  return { min: Math.round(tempConvert(-50, "celsius", unit)), max: Math.round(tempConvert(150, "celsius", unit)) };
}
function beakerBehindProbePrim(pal: StemFigurePalette): Prim[] {
  const beaker = { left: 248, right: 352, top: 150, bottom: 292, liquid: 194 };
  const liq = liquidPaint(pal, "gray");
  const out: Prim[] = [];
  out.push(rectP(beaker.left, beaker.top, beaker.right - beaker.left, beaker.bottom - beaker.top, 0, pal.ink, null, 0, 0.06));
  out.push(poly([[beaker.left, beaker.liquid], [beaker.right, beaker.liquid], [beaker.right, beaker.bottom - 4], ...quadPts([beaker.right, beaker.bottom - 4], [beaker.right, beaker.bottom], [beaker.right - 4, beaker.bottom], 4), [beaker.left + 4, beaker.bottom], ...quadPts([beaker.left + 4, beaker.bottom], [beaker.left, beaker.bottom], [beaker.left, beaker.bottom - 4], 4)], liq.fill, null, 0, { fo: liq.fo }));
  out.push(lineP([beaker.left, beaker.liquid], [beaker.right, beaker.liquid], pal.muted, 1.5));
  for (const y of [176, 204, 232, 260]) out.push(lineP([beaker.right - 22, y], [beaker.right - 6, y], pal.ink, 1.2));
  return out;
}
function digitalThermDraw(readingTextVal: string, decimals: number, unit: string, pal: StemFigurePalette): Prim[] {
  const out: Prim[] = [];
  const cablePts: Pt[] = [[172, 66], ...cubicPts([172, 66], [172, 10], [300, -6], [300, 26], 16)];
  out.push(...hollowTubePrims(cablePts, 1, 2.5, pal));
  out.push(rectP(160, 56, 24, 12, 3, pal.ink, pal.ink, 2, 0.08));
  out.push(rectP(10, 64, 200, 228, 18, pal.ink, pal.ink, 2, 0.08));
  out.push(rectP(26, 88, 168, 64, 5, pal.ink, pal.ink, 2, 0.06));
  out.push(...digitsPrims(readingTextVal, 160, 102, 36, pal));
  out.push(txtP(165, 137, TEMP_SYMBOLS[unit] ?? "°C", 18, "start", pal.ink, 700));
  for (const [name, x] of [["ON/OFF", 36], ["HOLD", 124]] as [string, number][]) {
    out.push(rectP(x, 196, 60, 28, 6, pal.ink, pal.ink, 1.5, 0.08));
    out.push(txtP(x + 30, 214, name, 10, "middle", pal.ink, 700));
  }
  out.push(lineP([70, 256], [150, 256], pal.muted, 2));
  out.push(lineP([70, 266], [150, 266], pal.muted, 2));
  out.push(...beakerBehindProbePrim(pal));
  const probe = 300;
  out.push(poly([[probe - 4, 22], [probe + 4, 22], [probe + 9, 34], [probe - 9, 34]], pal.ink, pal.ink, 1.5, { fo: 0.08 }));
  out.push(rectP(probe - 11, 34, 22, 62, 5, pal.ink, pal.ink, 2, 0.45));
  out.push(poly([[probe - 3, 96], [probe - 3, 268], ...quadPts([probe - 3, 268], [probe - 3, 272], [probe, 272], 4), ...quadPts([probe, 272], [probe + 3, 272], [probe + 3, 268], 4), [probe + 3, 96]], pal.ink, pal.ink, 1.5, { fo: 0.12 }));
  const beaker = { left: 248, right: 352, top: 150, bottom: 292 };
  out.push(poly([[beaker.left - 8, beaker.top - 4], ...quadPts([beaker.left - 8, beaker.top - 4], [beaker.left - 2, beaker.top - 2], [beaker.left, beaker.top + 4], 4), [beaker.left, beaker.bottom - 4], ...quadPts([beaker.left, beaker.bottom - 4], [beaker.left, beaker.bottom], [beaker.left + 4, beaker.bottom], 4), [beaker.right - 4, beaker.bottom], ...quadPts([beaker.right - 4, beaker.bottom], [beaker.right, beaker.bottom], [beaker.right, beaker.bottom - 4], 4), [beaker.right, beaker.top - 2]], null, pal.ink, 2));
  void decimals;
  return out;
}

// ================= pH (ported) =================
const PH_INSTRUMENTS = ["digital", "analog", "paper"] as const;
const ANALOG_METER = {
  width: 420, height: 330, pivot: { x: 150, y: 226 }, radius: 140,
  window: { left: 28, right: 272, top: 50, bottom: 240 },
  tick: { major: 11, medium: 8, minor: 6 }, labelOut: 20, needleOut: 9, electrode: 360,
};
const HALF_SWEEP = Math.PI / 4;
const angleAt = (ph: number) => -HALF_SWEEP + ((clamp(finite(ph, 0), 0, 14)) / 14) * 2 * HALF_SWEEP;
function dialPoint(ph: number, out = 0): Pt {
  const a = angleAt(ph);
  const r = ANALOG_METER.radius + out;
  return [ANALOG_METER.pivot.x + r * Math.sin(a), ANALOG_METER.pivot.y - r * Math.cos(a)];
}
const perPh = (ANALOG_METER.radius * 2 * HALF_SWEEP) / 14;
function electrodeDraw(x: number, top: number, bottom: number, from: Pt, pal: StemFigurePalette): Prim[] {
  const beaker = { left: x - 52, right: x + 52, top: bottom - 142, bottom, liquid: bottom - 98 };
  const lift = Math.min(from[1], top) - 30;
  const cablePts: Pt[] = [from, ...cubicPts(from, [from[0], lift], [x, lift], [x, top + 4], 16)];
  const tip = bottom - 22;
  const out: Prim[] = [];
  out.push(...hollowTubePrims(cablePts, 1, 2.5, pal));
  const liq = liquidPaint(pal, "gray");
  out.push(rectP(beaker.left, beaker.top, beaker.right - beaker.left, beaker.bottom - beaker.top, 0, pal.ink, null, 0, 0.06));
  out.push(poly([[beaker.left, beaker.liquid], [beaker.right, beaker.liquid], [beaker.right, beaker.bottom - 4], ...quadPts([beaker.right, beaker.bottom - 4], [beaker.right, beaker.bottom], [beaker.right - 4, beaker.bottom], 4), [beaker.left + 4, beaker.bottom], ...quadPts([beaker.left + 4, beaker.bottom], [beaker.left, beaker.bottom], [beaker.left, beaker.bottom - 4], 4)], liq.fill, null, 0, { fo: liq.fo }));
  out.push(lineP([beaker.left, beaker.liquid], [beaker.right, beaker.liquid], pal.muted, 1.5));
  for (const f of [0.23, 0.43, 0.63, 0.83]) {
    const y = beaker.top + f * (beaker.bottom - beaker.top);
    out.push(lineP([beaker.right - 22, y], [beaker.right - 6, y], pal.ink, 1.2));
  }
  out.push(poly([[x - 4, top], [x + 4, top], [x + 8, top + 12], [x - 8, top + 12]], pal.ink, pal.ink, 1.5, { fo: 0.08 }));
  out.push(rectP(x - 11, top + 12, 22, 40, 4, pal.ink, pal.ink, 2, 0.55));
  const wHalf = 7, rr = 2;
  out.push(poly([[x - wHalf, top + 52], [x - wHalf, tip - rr], ...quadPts([x - wHalf, tip - rr], [x - wHalf, tip], [x - wHalf + rr, tip], 4), [x + wHalf - rr, tip], ...quadPts([x + wHalf - rr, tip], [x + wHalf, tip], [x + wHalf, tip - rr], 4), [x + wHalf, top + 52]], pal.ink, pal.ink, 1.5, { fo: 0.1 }));
  out.push(lineP([x, top + 58], [x, tip - 6], pal.muted, 1.5));
  out.push(poly([[beaker.left - 8, beaker.top - 4], ...quadPts([beaker.left - 8, beaker.top - 4], [beaker.left - 2, beaker.top - 2], [beaker.left, beaker.top + 4], 4), [beaker.left, beaker.bottom - 4], ...quadPts([beaker.left, beaker.bottom - 4], [beaker.left, beaker.bottom], [beaker.left + 4, beaker.bottom], 4), [beaker.right - 4, beaker.bottom], ...quadPts([beaker.right - 4, beaker.bottom], [beaker.right, beaker.bottom], [beaker.right, beaker.bottom - 4], 4), [beaker.right, beaker.top - 2]], null, pal.ink, 2));
  return out;
}
function digitalPhDraw(reading: number, decimals: number, pal: StemFigurePalette): Prim[] {
  const out: Prim[] = [...electrodeDraw(300, 22, 292, [172, 58], pal)];
  out.push(rectP(160, 56, 24, 12, 3, pal.ink, pal.ink, 2, 0.08));
  out.push(rectP(10, 64, 200, 228, 18, pal.ink, pal.ink, 2, 0.08));
  out.push(rectP(26, 88, 168, 64, 5, pal.ink, pal.ink, 2, 0.06));
  out.push(...digitsPrims(reading.toFixed(clamp(Math.round(finite(decimals, 2)), 0, 6)), 150, 102, 36, pal));
  out.push(txtP(156, 137, "pH", 18, "start", pal.ink, 700));
  for (const [name, x] of [["ON/OFF", 36], ["CAL", 124]] as [string, number][]) {
    out.push(rectP(x, 196, 60, 28, 6, pal.ink, pal.ink, 1.5, 0.08));
    out.push(txtP(x + 30, 214, name, 10, "middle", pal.ink, 700));
  }
  out.push(lineP([70, 256], [150, 256], pal.muted, 2));
  out.push(lineP([70, 266], [150, 266], pal.muted, 2));
  return out;
}
function analogPhDraw(reading: number, k: number, zoom: number, pal: StemFigurePalette): Prim[] {
  const M = ANALOG_METER;
  const out: Prim[] = [...electrodeDraw(M.electrode, 52, M.height - 8, [262, 24], pal)];
  out.push(rectP(250, 22, 24, 12, 3, pal.ink, pal.ink, 2, 0.08));
  out.push(rectP(10, 30, 280, M.height - 38, 18, pal.ink, pal.ink, 2, 0.08));
  const w = M.window;
  out.push(rectP(w.left, w.top, w.right - w.left, w.bottom - w.top, 6, pal.ink, pal.ink, 2 * k, 0.05));
  const arcPts: Pt[] = [];
  for (let i = 0; i <= 56; i++) arcPts.push(dialPoint((i / 56) * 14));
  out.push(poly(arcPts, null, pal.ink, 1.5 * k));
  const shown = legibleMarks(marksFn({ max: 14, from: 0, labelEvery: 1, minorEvery: 0.2 }), 0.2 * perPh * zoom, 14);
  for (const m of shown) {
    out.push(lineP(dialPoint(m.value), dialPoint(m.value, M.tick[m.kind]), pal.ink, (m.kind === "major" ? 1.5 : 1) * k));
    if (m.label) {
      const at = dialPoint(m.value, M.labelOut);
      out.push(txtP(at[0], at[1] + 11 * k * 0.35, m.label, 11 * k, "middle", pal.ink));
    }
  }
  out.push(txtP(M.pivot.x, M.pivot.y - 62, "pH", 20, "middle", pal.ink, 700));
  const tip = dialPoint(reading, M.needleOut);
  out.push(lineP([M.pivot.x, M.pivot.y], tip, pal.ink, 1.8 * k));
  out.push(circP([M.pivot.x, M.pivot.y], 8, pal.ink, pal.ink, 1.5, 0.55));
  for (const [name, x] of [["CAL", 90], ["TEMP", 210]] as [string, number][]) {
    out.push(circP([x, 274], 15, pal.ink, pal.ink, 2, 0.08));
    out.push(lineP([x, 274], [x, 262], pal.ink, 2));
    out.push(txtP(x, 306, name, 10, "middle", pal.ink, 700));
  }
  return out;
}
const PH_CHART_N = 15;
const PH_PAPER = (() => {
  const SWATCH = 32, SWATCH_GAP = 4, CARD_PAD = 14;
  const cardWidth = 2 * CARD_PAD + PH_CHART_N * (SWATCH + SWATCH_GAP) - SWATCH_GAP;
  const strip = { x: cardWidth / 2 - 110, y: 4, width: 220, height: 30, wet: 84 };
  const card = { x: 0, y: strip.y + strip.height + 22, width: cardWidth, height: 96 };
  return {
    width: cardWidth, height: card.y + card.height + 2, strip, card, swatch: SWATCH,
    swatchX: (ph: number) => card.x + CARD_PAD + ph * (SWATCH + SWATCH_GAP),
    swatchY: card.y + 32,
  };
})();
function hatchRectPrims(x: number, y: number, w: number, h: number, idx: number, pal: StemFigurePalette): Prim[] {
  // Print-only distinguishing patterns: direction/spacing vary with the swatch index.
  const mode = idx % 4;
  const spacing = 5 + (idx % 3) * 2;
  const out: Prim[] = [];
  const clipSegRect = (a: Pt, b: Pt): [Pt, Pt] | null => {
    let t0 = 0, t1 = 1;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const edges: [number, number][] = [[-dx, a[0] - x], [dx, x + w - a[0]], [-dy, a[1] - y], [dy, y + h - a[1]]];
    for (const [p, q] of edges) {
      if (Math.abs(p) < 1e-12) { if (q < 0) return null; }
      else {
        const r = q / p;
        if (p < 0) { if (r > t1) return null; t0 = Math.max(t0, r); }
        else { if (r < t0) return null; t1 = Math.min(t1, r); }
      }
    }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
  };
  const pushLine = (a: Pt, b: Pt) => { const s = clipSegRect(a, b); if (s) out.push(poly([s[0], s[1]], null, pal.ink, 1)); };
  if (mode === 2) {
    for (let yy = y + spacing / 2; yy < y + h; yy += spacing) pushLine([x, yy], [x + w, yy]);
  } else if (mode === 3) {
    for (let xx = x + spacing / 2; xx < x + w; xx += spacing) pushLine([xx, y], [xx, y + h]);
  } else {
    const diag = Math.hypot(w, h) + spacing;
    for (let c = -diag; c <= diag; c += spacing) {
      if (mode === 0) pushLine([x + diag, y + c], [x, y + c + diag]);
      else pushLine([x, y + c], [x + diag, y + c + diag]);
    }
  }
  return out;
}
function phPaperDraw(reading: number, pal: StemFigurePalette): Prim[] {
  const P = PH_PAPER;
  const s = P.strip;
  const idx = clamp(Math.round(finite(reading, 0)), 0, 14);
  const out: Prim[] = [];
  out.push(rectP(s.x, s.y, s.width, s.height, 2, pal.ink, null, 0, 0.06));
  if (pal.mode === "print") {
    out.push(rectP(s.x, s.y, s.wet, s.height, 2, knock(pal), null, 0));
    out.push(...hatchRectPrims(s.x, s.y, s.wet, s.height, idx, pal));
  } else {
    out.push(rectP(s.x, s.y, s.wet, s.height, 2, seriesPaint(pal, idx), null, 0));
  }
  out.push(rectP(s.x, s.y, s.width, s.height, 2, null, pal.ink, 1.5));
  out.push(rectP(P.card.x + 1, P.card.y, P.card.width - 2, P.card.height, 8, pal.ink, pal.ink, 2, 0.06));
  out.push(txtP(P.swatchX(0), P.card.y + 22, "pH", 14, "start", pal.ink, 700));
  for (let i = 0; i < PH_CHART_N; i++) {
    const x = P.swatchX(i);
    if (pal.mode === "print") {
      out.push(rectP(x, P.swatchY, P.swatch, P.swatch, 0, knock(pal), pal.ink, 1));
      out.push(...hatchRectPrims(x, P.swatchY, P.swatch, P.swatch, i, pal));
    } else {
      out.push(rectP(x, P.swatchY, P.swatch, P.swatch, 0, seriesPaint(pal, i), pal.ink, 1));
    }
    out.push(txtP(x + P.swatch / 2, P.swatchY + P.swatch + 18, String(i), 13, "middle", pal.ink));
  }
  return out;
}

// ================= length reading (ported, chemistry app) =================
const LEN_SYSTEMS = ["metric", "imperial"] as const;
const LEN_UNITS: Record<string, string> = { metric: "cm", imperial: "in" };
const LEN_CM_SIZES = ["15", "20", "30", "50", "100"] as const;
const LEN_INCH_SIZES = ["6", "8", "12", "20"] as const;
const LEN_METRIC_MARKS = ["ten", "five", "cm", "half", "mm"] as const;
const METRIC_MINOR: Record<string, number> = { ten: 10, five: 5, cm: 1, half: 0.5, mm: 0.1 };
const LEN_IMPERIAL_MARKS = ["1", "2", "4", "8", "16"] as const;
const LEN_READS = ["estimate", "mark"] as const;
const LEN_INSTRUMENTS = ["ruler", "caliper", "micrometer"] as const;
const LEN_VIEWS = ["both", "whole"] as const;
const JAW_OBJECTS = ["none", "block", "cylinder", "ball", "wire"] as const;
const LEAST_COUNTS = ["0.1", "0.05", "0.02"] as const;
const CALIPER_RANGE = 150, CALIPER_MAX_ZERO = 0.5;
interface RulerScale { system: string; size: number; minor: number; numbered: number; step: number; decimals: number }
function rulerScaleOf(system: string, cm: string, inches: string, metricMarks: string, imperialMarks: string, read: string): RulerScale {
  if (system === "imperial") {
    const minor = 1 / Math.max(1, Number(imperialMarks) || 8);
    return { system, size: Number(inches) || 6, minor, numbered: 1, step: minor, decimals: 0 };
  }
  const minor = recGet(METRIC_MINOR, metricMarks, 0.1);
  const estimate = read === "estimate";
  const step = estimate ? Math.pow(10, Math.ceil(Math.log10(minor) - 1e-9) - 1) : minor;
  const decimals = Math.max(0, Math.round(-Math.log10(step) + 0.3));
  return { system, size: Number(cm) || 15, minor, numbered: minor < 5 ? 1 : 10, step, decimals };
}
const marksFitFn = (marksKey: string, cm: string) => recGet(METRIC_MINOR, marksKey, 0.1) < 5 || Number(cm) >= 50;
const shortestOf = (sc: RulerScale) => Math.max(sc.step, sc.system === "metric" ? 0.5 : 0.25);
function snapFn(scale: RulerScale, value: number, min = 0, max: number = scale.size): number {
  let hi = max;
  if (!(hi >= min)) hi = min;
  const clamped = clamp(finite(value, min), min, hi);
  const steps = Math.round(clamped / scale.step + 1e-9);
  const n = steps * scale.step > hi + 1e-9 ? steps - 1 : steps * scale.step < min - 1e-9 ? steps + 1 : steps;
  return Number((n * scale.step).toFixed(6));
}
const gcdFn = (a: number, b: number): number => (b ? gcdFn(b, a % b) : a);
function formatLengthFn(scale: RulerScale, value: number): string {
  if (scale.system === "metric") return finite(value, 0).toFixed(clamp(scale.decimals, 0, 6));
  const n = Math.max(1, Math.round(1 / Math.max(1e-12, scale.step)));
  const parts = Math.round(finite(value, 0) * n);
  const whole = Math.floor(parts / n);
  const rest = parts % n;
  if (!rest) return String(whole);
  const d = gcdFn(rest, n) || 1;
  const fraction = `${rest / d}/${n / d}`;
  return whole ? `${whole} ${fraction}` : fraction;
}
interface RulerTick { value: number; level: number; label?: string }
function rulerTicksFn(scale: RulerScale): RulerTick[] {
  const perNumber = Math.max(1, Math.round(scale.numbered / scale.minor));
  const count = clamp(Math.round(scale.size / scale.minor), 0, 4000);
  const ticks: RulerTick[] = [];
  for (let i = 0; i <= count; i++) {
    const value = Number((i * scale.minor).toFixed(6));
    const j = i % perNumber;
    if (!j) { ticks.push({ value, level: 0, label: String(value) }); continue; }
    const level = scale.system === "imperial" ? Math.round(Math.log2(Math.max(1, perNumber / (gcdFn(j, perNumber) || 1)))) : perNumber === 10 && j !== 5 ? 2 : 1;
    ticks.push({ value, level });
  }
  return ticks;
}
const CM_PER_INCH = 2.54;
function rulerGeometryFn(scale: RulerScale) {
  const PER_CM = 32, WIDEST = 1000;
  const cm = scale.size * (scale.system === "imperial" ? CM_PER_INCH : 1);
  const perUnit = (Math.min(PER_CM, WIDEST / Math.max(cm, 1e-9)) * cm) / scale.size;
  const tight = Math.min(1, (scale.numbered * perUnit) / PER_CM);
  const end = 22;
  const height = 84 * Math.max(0.6, tight);
  const tickHeights = scale.system === "imperial" ? [0.36, 0.28, 0.22, 0.16, 0.11] : [0.36, 0.26, 0.17];
  return {
    perUnit, end, height, width: 2 * end + scale.size * perUnit,
    xOf: (v: number) => end + v * perUnit,
    tickHeight: (level: number) => 84 * tight * tickHeights[Math.min(clamp(Math.round(finite(level, 0)), 0, tickHeights.length - 1), tickHeights.length - 1)],
  };
}
// ruler layout with magnifiers above (ported from length-reading/layout.ts)
function rulerLayoutFn(width: number, height: number, sources: Circ[], from: number, to: number) {
  const R = 150, GAP = 56, APART = 36;
  if (!sources.length) return { width, height, origin: { x: 0, y: 0 }, magnifiers: [] as Circ[] };
  const { r, y } = sources[0];
  const left = Math.max(0, r - from);
  const right = Math.max(0, to + r - width);
  const above = Math.max(0, r - y);
  const below = Math.max(0, y + r - height);
  const wide = left + width + right;
  const total = Math.max(wide, 4 * R + APART);
  const origin = { x: (total - wide) / 2 + left, y: 2 * R + GAP + above };
  const xs = sources.map((s) => origin.x + s.x);
  if (xs.length === 2 && xs[1] - xs[0] < 2 * R + APART) {
    const mid = (xs[0] + xs[1]) / 2;
    xs[0] = mid - R - APART / 2;
    xs[1] = mid + R + APART / 2;
  }
  const shift = Math.max(0, R - xs[0]) - Math.max(0, xs[xs.length - 1] - (total - R));
  return { width: total, height: origin.y + height + below, origin, magnifiers: xs.map((x) => ({ x: x + shift, y: R, r: R })) };
}
// object lying on ruler (ported)
type Lying =
  | { kind: "marbles"; marbles: Circ[] }
  | { kind: "rock"; x: number; y: number; w: number; h: number }
  | { kind: "cube"; x: number; y: number; a: number }
  | { kind: "cylinder"; x: number; y: number; l: number; d: number };
const ROCK_REACH = { min: 0.02, max: 0.98 };
function objectOnRuler(kind: string, count: number, left: number, right: number): Lying {
  const L = Math.max(0, right - left);
  if (kind === "marbles") {
    const n = clamp(Math.round(finite(count, 1)), 1, 5);
    const r = L / n / 2;
    return { kind, marbles: Array.from({ length: n }, (_, i) => ({ x: left + (2 * i + 1) * r, y: -r, r })) };
  }
  if (kind === "rock") {
    const w = L / Math.max(0.1, ROCK_REACH.max - ROCK_REACH.min);
    const h = Math.max(Math.min(84, L / ROCK_ASPECT), L / 2.2);
    return { kind, x: left - ROCK_REACH.min * w, y: -h, w, h };
  }
  if (kind === "cylinder") {
    const d = Math.min(60, L / CYLINDER_ASPECT);
    return { kind, x: left, y: -d, l: L, d };
  }
  return { kind: "cube", x: left, y: -L, a: L };
}
const lyingHeight = (p: Lying) => (p.kind === "marbles" ? 2 * (p.marbles[0]?.r ?? 0) : p.kind === "rock" ? p.h : p.kind === "cylinder" ? p.d : p.a);
function lyingObjectPrims(p: Lying, k: number, pal: StemFigurePalette): Prim[] {
  if (p.kind === "marbles") return marblePrims(p.marbles, k, pal);
  if (p.kind === "rock") return rockPrims(p.x, p.y, p.w, p.h, k, pal);
  if (p.kind === "cylinder") {
    const r = CYLINDER_EDGE * p.d;
    return [
      rectP(p.x, p.y, p.l, p.d, r, pal.ink, null, 0, 0.42),
      rectP(p.x, p.y + 0.16 * p.d, p.l, 0.16 * p.d, 0, pal.ink, null, 0, 0.12),
      rectP(p.x, p.y + 0.7 * p.d, p.l, 0.18 * p.d, 0, pal.ink, null, 0, 0.62),
      rectP(p.x, p.y, p.l, p.d, r, null, pal.ink, 1.6 * k),
    ];
  }
  return [rectP(p.x, p.y, p.a, p.a, 0, pal.ink, pal.ink, 1.6 * k, 0.5)];
}
function rulerDraw(g: ReturnType<typeof rulerGeometryFn>, scale: RulerScale, zoom: number, pal: StemFigurePalette): Prim[] {
  const k = sizeAt(zoom);
  const font = 15 * k;
  const labelY = g.tickHeight(0) + 3 * k + font * 0.85;
  const thick = (apart: number) => Math.min(1, 0.4 * apart * g.perUnit * zoom) * k;
  const room = String(scale.size).length * 0.6 * font + 4 * k;
  const every = [1, 2, 5, 10].find((n) => n * scale.numbered * g.perUnit >= room) ?? 10;
  const out: Prim[] = [rectP(0, 0, g.width, g.height, 4, pal.ink, pal.ink, 2 * k, 0.09)];
  for (const t of rulerTicksFn(scale)) {
    const x = g.xOf(t.value);
    out.push(lineP([x, 0], [x, g.tickHeight(t.level)], pal.ink, t.level === 0 ? 1.5 * thick(scale.numbered) : thick(scale.minor)));
    if (t.label && Math.round(t.value / scale.numbered) % every === 0) out.push(txtP(x, labelY, t.label, font, "middle", pal.ink));
  }
  out.push(txtP(g.xOf(0), g.height - 10, LEN_UNITS[scale.system] ?? "cm", font * 0.85, "middle", pal.ink, 700));
  return out;
}
// caliper / micrometer instruments (ported)
interface InstrumentSc { leastCount: number; decimals: number; range: number; maxZero: number }
const toStepFn = (n: number, step: number, decimals: number) => roundToDec(Math.sign(n) * Math.round(Math.abs(n) / Math.max(1e-12, step) + 1e-6) * step, decimals);
const tidyZeroFn = (i: InstrumentSc, zero: number) => clamp(toStepFn(finite(zero, 0), i.leastCount, i.decimals), -i.maxZero, i.maxZero);
const tidyReadingFn = (i: InstrumentSc, zero: number, reading: number) => clamp(toStepFn(finite(reading, 0), i.leastCount, i.decimals), Math.max(0, zero), i.range);
interface CaliperScale extends InstrumentSc { divisions: number; length: number; spacing: number; numberEvery: number; strip: number }
const CALIPER_SCALES: Record<string, { divisions: number; length: number; decimals: number; strip: number }> = {
  "0.1": { divisions: 10, length: 9, decimals: 1, strip: 22 },
  "0.05": { divisions: 20, length: 39, decimals: 2, strip: 18 },
  "0.02": { divisions: 50, length: 49, decimals: 2, strip: 16 },
};
function caliperScaleOf(lc: string): CaliperScale {
  const v = recGet(CALIPER_SCALES, lc, CALIPER_SCALES["0.05"]);
  const leastCount = Number(lc) || 0.05;
  return { ...v, leastCount, range: CALIPER_RANGE, maxZero: CALIPER_MAX_ZERO, spacing: v.length / v.divisions, numberEvery: Math.round(0.1 / leastCount) };
}
const caliperMainEnd = (v: CaliperScale) => Math.ceil((CALIPER_RANGE + v.length) / 10) * 10;
function slideMarksFn(v: CaliperScale, reading: number) {
  return Array.from({ length: clamp(v.divisions + 1, 0, 200) }, (_, i) => {
    const numbered = i % Math.max(1, v.numberEvery) === 0;
    return { i, at: reading + i * v.spacing, number: numbered ? String(i / Math.max(1, v.numberEvery)) : undefined };
  });
}
const CAL_PX = 4, CAL_FACE = 22, CAL_ZERO_IN = 5, CAL_TAIL = 15;
const CAL_Y = { tip: 0, top: 11, beamTop: 14, window: 15.5, edge: 26, beamBottom: 30, bottom: 37, jawTip: 78 };
const CAL_OBJECT = { cy: 57, depth: 24, wire: { above: 40, below: 40 } };
type HeldShape =
  | { kind: "ball"; left: number; width: number; top: number; bottom: number; cx: number; cy: number; r: number }
  | { kind: "wire"; left: number; width: number; top: number; bottom: number }
  | { kind: "cylinder"; left: number; width: number; top: number; bottom: number; ry: number }
  | { kind: "block"; left: number; width: number; top: number; bottom: number }
  | { kind: "none"; left: number; width: number; top: number; bottom: number };
function heldShape(kind: string, left: number, right: number, cy: number, depth: number, wire: { above: number; below: number }): HeldShape {
  const width = right - left;
  if (kind === "ball") return { kind, left, width, top: cy - width / 2, bottom: cy + width / 2, cx: left + width / 2, cy, r: width / 2 };
  if (kind === "wire") return { kind, left, width, top: cy - wire.above, bottom: cy + wire.below };
  if (kind === "cylinder") {
    const ry = Math.min(width * 0.16, depth * 0.14);
    return { kind, left, width, top: cy - depth / 2 - ry, bottom: cy + depth / 2 + ry, ry };
  }
  if (kind === "block") return { kind, left, width, top: cy - depth / 2, bottom: cy + depth / 2 };
  return { kind: "none", left, width, top: cy, bottom: cy };
}
function caliperLayoutFn(v: CaliperScale, reading: number, gap: number, objectKind: string, labeled: boolean) {
  const x = (mm: number) => mm * CAL_PX;
  const sliderLength = CAL_ZERO_IN + v.length + CAL_TAIL;
  const beamEnd = CAL_FACE + CALIPER_RANGE + CALIPER_MAX_ZERO + sliderLength + 4;
  const slider = CAL_FACE + gap;
  const shapeAt = (down: number) => heldShape(objectKind, x(CAL_FACE), x(slider), down + CAL_OBJECT.cy * CAL_PX, CAL_OBJECT.depth * CAL_PX, { above: CAL_OBJECT.wire.above * CAL_PX, below: CAL_OBJECT.wire.below * CAL_PX });
  const down = Math.max(0, 2 - shapeAt(0).top);
  const y = (mm: number) => down + mm * CAL_PX;
  const shape = shapeAt(down);
  const below = Math.max(y(CAL_Y.jawTip), objectKind === "none" ? 0 : shape.bottom);
  const labelY = below + 22;
  return {
    width: x(beamEnd + gap),
    height: labeled && objectKind !== "none" ? labelY + 6 : Math.max(below, y(CAL_Y.jawTip)) + 4,
    xOf: (mm: number) => x(CAL_FACE + CAL_ZERO_IN + mm),
    y: { tip: y(CAL_Y.tip), top: y(CAL_Y.top), beamTop: y(CAL_Y.beamTop), window: y(CAL_Y.window), edge: y(CAL_Y.edge), beamBottom: y(CAL_Y.beamBottom), bottom: y(CAL_Y.bottom), jawTip: y(CAL_Y.jawTip) },
    face: x(CAL_FACE),
    slider: { left: x(slider), right: x(slider + sliderLength) },
    screw: x(slider + CAL_ZERO_IN + v.length * 0.5),
    beamEnd: x(beamEnd),
    rodEnd: x(beamEnd + gap),
    slideZero: x(CAL_FACE + CAL_ZERO_IN + reading),
    object: shape,
    labelAt: { x: x(CAL_FACE + gap / 2), y: labelY },
  };
}
function caliperScaleSizes(zoom: number) {
  const z = clamp(finite(zoom, 1), 0.05, 50);
  const seen = (base: number, power: number, most: number) => Math.min(base * Math.pow(z, power), Math.max(base, most)) / z;
  return {
    major: seen(4.2 * CAL_PX, 0.6, 34), medium: seen(3 * CAL_PX, 0.6, 26), minor: seen(2.1 * CAL_PX, 0.6, 19),
    long: seen(4 * CAL_PX, 0.6, 32), short: seen(2.5 * CAL_PX, 0.6, 22),
    thick: seen(1.1, 0.4, 1.5), thin: seen(0.8, 0.4, 1),
    mainFont: seen(12, 0.4, 22), slideFont: seen(10.5, 0.4, 19), stampFont: seen(8, 0.4, 14),
    gap: seen(3.6, 0.4, 6), pad: seen(4, 0.4, 12),
  };
}
function stripSourceFn(v: CaliperScale, at: ReturnType<typeof caliperLayoutFn>, reading: number, printed: boolean) {
  const nearNumber = (edge: number) => {
    const n = Math.round(edge / 10) * 10;
    return Math.abs(edge - n) < 1.5 ? n : null;
  };
  let left = reading - 3;
  const l = nearNumber(left);
  if (l !== null) left = l < reading - 1.6 ? l + 1.4 : l - 1.4;
  let right = reading + v.length + (printed ? 12 : 4);
  const r = nearNumber(right);
  if (r !== null) right = r - 1.4;
  const z = caliperScaleSizes(v.strip / CAL_PX);
  const top = at.y.edge - z.major - z.gap - 0.75 * z.mainFont - z.pad;
  const bottom = at.y.edge + z.long + z.gap + 0.75 * z.slideFont + z.pad;
  return { x: at.xOf(left), y: top, width: Math.max(1, at.xOf(right) - at.xOf(left)), height: Math.max(1, bottom - top) };
}
type MmCmd = [string, ...number[]];
function mmPath(cmds: MmCmd[], X: (n: number) => number, Y: (n: number) => number): Pt[] {
  const pts: Pt[] = [];
  let cur: Pt = [0, 0];
  for (const [cmd, ...ns] of cmds) {
    if (cmd === "M") { cur = [X(ns[0]), Y(ns[1])]; pts.push(cur); }
    else if (cmd === "L") { cur = [X(ns[0]), Y(ns[1])]; pts.push(cur); }
    else if (cmd === "H") { cur = [X(ns[0]), cur[1]]; pts.push(cur); }
    else if (cmd === "V") { cur = [cur[0], Y(ns[0])]; pts.push(cur); }
    else if (cmd === "Q") {
      const ctrl: Pt = [X(ns[0]), Y(ns[1])];
      const end: Pt = [X(ns[2]), Y(ns[3])];
      pts.push(...quadPts(cur, ctrl, end, 5));
      cur = end;
    } else if (cmd === "Z") { /* closed by polygon element */ }
  }
  return pts;
}
function heldObjectPrims(shape: HeldShape, k: number, pal: StemFigurePalette): Prim[] {
  if (shape.kind === "block") return [rectP(shape.left, shape.top, Math.max(0, shape.width), Math.max(0, shape.bottom - shape.top), 0, pal.ink, pal.ink, 1.6 * k, 0.45)];
  if (shape.kind === "cylinder") {
    const { left, width, top, bottom, ry } = shape;
    const cx = left + width / 2;
    const sidePts: Pt[] = [[left, top + ry], [left, bottom - ry]];
    for (let i = 1; i < 8; i++) { const a = Math.PI - (i / 8) * Math.PI; sidePts.push([cx + (width / 2) * Math.cos(a), bottom - ry + ry * Math.sin(a)]); }
    sidePts.push([left + width, bottom - ry], [left + width, top + ry]);
    return [
      poly(sidePts, pal.ink, pal.ink, 1.6 * k, { fo: 0.4 }),
      rectP(left + width * 0.18, top + ry, width * 0.14, Math.max(0, bottom - top - 2 * ry), 0, pal.ink, null, 0, 0.14),
      rectP(left + width * 0.72, top + ry, width * 0.14, Math.max(0, bottom - top - 2 * ry), 0, pal.ink, null, 0, 0.62),
      poly(ellipsePts([cx, top + ry], width / 2, ry), pal.ink, pal.ink, 1.6 * k, { fo: 0.3 }),
    ];
  }
  if (shape.kind === "ball") {
    return [
      circP([shape.cx, shape.cy], shape.r, pal.ink, pal.ink, 1.6 * k, 0.42),
      poly(ellipsePts([shape.cx - shape.r * 0.36, shape.cy - shape.r * 0.38], shape.r * 0.26, shape.r * 0.16, (-35 * Math.PI) / 180), knock(pal), null, 0),
    ];
  }
  if (shape.kind === "wire") {
    return [
      rectP(shape.left, shape.top, Math.max(0, shape.width), Math.max(0, shape.bottom - shape.top), 0, pal.ink, pal.ink, 1.6 * k, 0.42),
      rectP(shape.left + shape.width * 0.2, shape.top, shape.width * 0.18, Math.max(0, shape.bottom - shape.top), 0, pal.ink, null, 0, 0.14),
    ];
  }
  return [];
}
function caliperDraw(v: CaliperScale, reading: number, gap: number, objectKind: string, objectLabel: string, printed: boolean, zoom: number, pal: StemFigurePalette): Prim[] {
  const at = caliperLayoutFn(v, reading, gap, objectKind, !!objectLabel);
  const k = sizeAt(zoom);
  const Y = at.y;
  const down = Y.tip;
  const mm = (n: number) => n * CAL_PX;
  const X = (n: number) => n * CAL_PX;
  const Yf = (n: number) => down + n * CAL_PX;
  const z = caliperScaleSizes(zoom);
  const out: Prim[] = [];
  if (objectKind !== "none") out.push(...heldObjectPrims(at.object, k, pal));
  out.push(rectP(at.beamEnd - mm(4), down + mm(21.6), Math.max(0, at.rodEnd - at.beamEnd + mm(4)), mm(1.8), 0, pal.ink, pal.ink, 1.2 * k, 0.1));
  out.push(rectP(mm(4), Y.beamTop, Math.max(0, at.beamEnd - mm(4)), Math.max(0, Y.beamBottom - Y.beamTop), mm(0.8), pal.ink, pal.ink, 1.6 * k, 0.07));
  out.push(lineP([at.face, Y.edge], [at.beamEnd, Y.edge], pal.ink, z.thin));
  const mainEnd = caliperMainEnd(v);
  for (let nn = 0; nn <= mainEnd; nn++) {
    const kind: MarkKind = nn % 10 === 0 ? "major" : nn % 5 === 0 ? "medium" : "minor";
    const x = at.xOf(nn);
    out.push(lineP([x, Y.edge - z[kind]], [x, Y.edge], pal.ink, kind === "minor" ? z.thin : z.thick));
    if (kind === "major") out.push(txtP(x, Y.edge - z.major - z.gap, String(nn / 10), z.mainFont, "middle", pal.ink));
  }
  const f = at.face / CAL_PX, sMm = at.slider.left / CAL_PX, sEndMm = at.slider.right / CAL_PX;
  const fixedInside = mmPath([["M", f, 14.4], ["V", 1.4], ["L", f - 0.6, 0], ["L", f - 2, 0.4], ["L", f - 2.6, 4], ["Q", f - 3.6, 10, f - 7.5, 14.4], ["Z"]], X, Yf);
  const head = mmPath([["M", 2, 15.2], ["Q", 2, 14, 3.2, 14], ["H", f], ["V", 76.4], ["L", f - 0.9, 78], ["L", f - 2.4, 78], ["L", f - 9, 52], ["Q", f - 11.6, 43, 5, 40.2], ["Q", 2, 39, 2, 36], ["Z"]], X, Yf);
  const slideInside = mmPath([["M", sMm, 11.4], ["V", 1.4], ["L", sMm + 0.6, 0], ["L", sMm + 2, 0.4], ["L", sMm + 2.6, 4], ["Q", sMm + 3.6, 9, sMm + 7.5, 11.4], ["Z"]], X, Yf);
  const slideJaw = mmPath([["M", sMm, 36], ["V", 76.4], ["L", sMm + 0.9, 78], ["L", sMm + 2.4, 78], ["L", sMm + 9, 52], ["Q", sMm + 11.4, 43.6, sMm + 18, 41.8], ["Q", sMm + 20, 41.2, sMm + 20.4, 38.6], ["L", sMm + 20.4, 36], ["Z"]], X, Yf);
  out.push(poly(fixedInside, pal.ink, pal.ink, 1.6 * k, { fo: 0.12 }));
  out.push(poly(head, pal.ink, pal.ink, 1.8 * k, { fo: 0.12 }));
  out.push(poly(slideInside, pal.ink, pal.ink, 1.6 * k, { fo: 0.12 }));
  out.push(poly(slideJaw, pal.ink, pal.ink, 1.8 * k, { fo: 0.12 }));
  const screwX = at.screw / CAL_PX;
  out.push(rectP(mm(screwX - 1.4), down + mm(7.6), mm(2.8), mm(3.6), 0, pal.ink, pal.ink, 1.2 * k, 0.12));
  out.push(rectP(mm(screwX - 4.2), down + mm(2.4), mm(8.4), mm(5.4), mm(1), pal.ink, pal.ink, 1.4 * k, 0.12));
  for (const dx of [-2.8, -1.4, 0, 1.4, 2.8]) out.push(lineP([mm(screwX + dx), down + mm(3)], [mm(screwX + dx), down + mm(7.2)], pal.ink, 0.7 * k));
  out.push(rectP(mm(sEndMm - 14), down + mm(35), mm(12), mm(5.6), mm(1.6), pal.ink, pal.ink, 1.4 * k, 0.12));
  for (let i = 0; i < 8; i++) out.push(lineP([mm(sEndMm - 12.4 + i * 1.25), down + mm(37.4)], [mm(sEndMm - 12.4 + i * 1.25), down + mm(40)], pal.ink, 0.7 * k));
  const sliderFramePts = mmPath([["M", sMm, 11], ["H", sEndMm - 2], ["Q", sEndMm, 11, sEndMm, 13], ["V", 35], ["Q", sEndMm, 37, sEndMm - 2, 37], ["H", sMm], ["Z"]], X, Yf);
  out.push(poly(sliderFramePts, pal.ink, pal.ink, 1.8 * k, { fo: 0.12 }));
  out.push(rectP(mm(sMm + 1.6), Y.window, Math.max(0, mm(sEndMm - 1.6) - mm(sMm + 1.6)), Math.max(0, Y.edge - Y.window), 0, pal.ink, null, 0, 0.05));
  out.push(rectP(mm(sMm + 1.6), Y.edge, Math.max(0, mm(sEndMm - sMm - 3.2)), Math.max(0, Y.bottom - Y.edge - mm(1.6)), 0, pal.ink, null, 0, 0.07));
  out.push(lineP([mm(sMm + 1.6), Y.edge], [mm(sEndMm - 1.6), Y.edge], pal.ink, z.thick));
  const vMarks = slideMarksFn(v, reading);
  const gapSeen = v.numberEvery * v.spacing * CAL_PX * zoom;
  const widest = 0.62 * z.slideFont * zoom + 6;
  const numberStep = [1, 5, 10].find((n) => n * gapSeen >= widest) ?? 10;
  for (const m of vMarks) {
    const x = at.xOf(m.at);
    out.push(lineP([x, Y.edge], [x, Y.edge + (m.number ? z.long : z.short)], pal.ink, m.number ? z.thick : z.thin));
    if (m.number && Number(m.number) % numberStep === 0) out.push(txtP(x, Y.edge + z.long + z.gap + 0.72 * z.slideFont, m.number, z.slideFont, "middle", pal.ink));
  }
  if (printed) out.push(txtP(at.xOf(reading + v.length) + mm(3.4), Y.edge + z.long + z.gap + 0.72 * z.slideFont, `${v.leastCount} mm`, z.stampFont, "start", pal.ink, 700));
  if (objectKind !== "none" && objectLabel) out.push(txtP(at.labelAt.x, at.labelAt.y, objectLabel, 16, "middle", pal.ink, 700));
  return out;
}
// micrometer
const MICROMETER: InstrumentSc = { leastCount: 0.01, decimals: 2, range: 25, maxZero: 0.05 };
const MICROMETER_EST: InstrumentSc = { ...MICROMETER, leastCount: 0.001, decimals: 3 };
const MIC_PX = 6;
const MIC_AT = {
  armOuter: -17, armInner: -7, hubInner: 28, hubOuter: 40, sleeveZero: 43,
  anvilR: 3.4, spindleR: 3.4, sleeveR: 4.6, thimbleR: 8.5, gripR: 8.9,
  scaleEnd: 15, gripEnd: 27, ratchetStart: 29, ratchetEnd: 41, ratchetR: 5.6,
  frameTop: -9, throat: 24, bottom: 40, lever: -16.5,
};
const MIC_LEFT = MIC_AT.armOuter - 1;
const MIC_RIGHT = MIC_AT.sleeveZero + MICROMETER.range + MICROMETER.maxZero + MIC_AT.ratchetEnd + 1;
function micrometerLayoutFn(reading: number, gap: number, objectKind: string, labeled: boolean) {
  const base = heldShape(objectKind, 0, gap, 0, 14, { above: 16, below: 15 });
  const labelY = Math.min(base.top, MIC_AT.frameTop) - 3.5;
  const top = Math.min(MIC_AT.lever - 0.5, objectKind !== "none" ? base.top - 1 : 0, labeled && objectKind !== "none" ? labelY - 3.5 : 0);
  const x = (mmv: number) => (mmv - MIC_LEFT) * MIC_PX;
  const y = (mmv: number) => (mmv - top) * MIC_PX;
  return {
    width: (MIC_RIGHT - MIC_LEFT) * MIC_PX,
    height: y(MIC_AT.bottom + 1),
    x, y,
    edge: x(MIC_AT.sleeveZero + reading),
    face: x(gap),
    xOf: (mmv: number) => x(MIC_AT.sleeveZero + mmv),
    object: heldShape(objectKind, x(0), x(gap), y(0), 14 * MIC_PX, { above: 16 * MIC_PX, below: 15 * MIC_PX }),
    labelAt: { x: x(gap / 2), y: y(labelY) },
  };
}
const micMagnifierSource = (at: ReturnType<typeof micrometerLayoutFn>) => ({ x: at.edge + 0.6 * MIC_PX, y: at.y(0), r: 10.5 * MIC_PX });
function thimbleMarksFn(reading: number) {
  const limit = (85 * Math.PI) / 180;
  const turned = (((reading % 0.5) + 0.5) % 0.5) / MICROMETER.leastCount;
  const out: { j: number; angle: number }[] = [];
  for (let j = 0; j < 50; j++) {
    let turns = (j - turned) / 50;
    turns -= Math.round(turns);
    const angle = turns * 2 * Math.PI;
    if (Math.abs(angle) <= limit) out.push({ j, angle });
  }
  return out;
}
function micrometerDraw(reading: number, gap: number, objectKind: string, objectLabel: string, printed: boolean, zoom: number, pal: StemFigurePalette): Prim[] {
  const at = micrometerLayoutFn(reading, gap, objectKind, !!objectLabel);
  const k = sizeAt(zoom);
  const X = (n: number) => at.x(n);
  const Y = (n: number) => at.y(n);
  const mmv = (n: number) => n * MIC_PX;
  const out: Prim[] = [];
  const { armOuter: ao, armInner: ai, hubInner: hi, hubOuter: ho, frameTop: ft, throat: th, bottom: bo } = MIC_AT;
  const framePts = mmPath([
    ["M", ao, ft + 2], ["Q", ao, ft, ao + 2, ft], ["H", ai], ["V", 14], ["Q", ai, th, ai + 10, th], ["H", hi - 10], ["Q", hi, th, hi, 14],
    ["V", ft], ["H", ho - 2], ["Q", ho, ft, ho, ft + 2], ["V", 12], ["Q", ho, bo, 12, bo], ["H", 6], ["Q", ao, bo, ao, 18], ["Z"],
  ], X, Y);
  const padPts = mmPath([
    ["M", ao + 3.4, 20], ["Q", ao + 3.4, bo - 3, 6, bo - 3], ["H", 12], ["Q", ho - 3.4, bo - 3, ho - 3.4, 14], ["L", hi + 3, 14],
    ["Q", hi + 3, th + 4, hi - 10, th + 4], ["H", ai + 10], ["Q", ai - 3, th + 4, ai - 3, 20], ["Z"],
  ], X, Y);
  out.push(poly(framePts, pal.ink, pal.ink, 1.8 * k, { fo: 0.12 }));
  // pad carries the printed stamp: dark in print with white text; pale wash with accent text in theme
  const padFill = pal.mode === "print" ? pal.ink : pal.ink;
  out.push(poly(padPts, padFill, pal.ink, 1.2 * k, { fo: pal.mode === "print" ? 0.85 : 0.15 }));
  if (printed) {
    const stampFill = pal.mode === "print" ? "#ffffff" : pal.accent;
    out.push(txtP(X(4), Y(33.6), "0–25 mm", 11 * k, "middle", stampFill, 700));
    out.push(txtP(X(18), Y(33.6), "0.01 mm", 11 * k, "middle", stampFill, 700));
  }
  out.push(poly([[X(34), Y(-10.4)], [X(39), Y(MIC_AT.lever + 1.2)]], null, pal.ink, mmv(2.4) + 1.6 * k));
  out.push(poly([[X(34), Y(-10.4)], [X(39), Y(MIC_AT.lever + 1.2)]], null, pal.ink, mmv(2.4), { so: 0.25 }));
  out.push(rectP(X(31.4), Y(-11.6), mmv(5.2), mmv(2.8), mmv(0.8), pal.ink, pal.ink, 1.4 * k, 0.12));
  out.push(rectP(X(ai - 0.5), Y(-MIC_AT.anvilR), mmv(0.5 - ai), mmv(2 * MIC_AT.anvilR), 0, pal.ink, pal.ink, 1.5 * k, 0.07));
  out.push(rectP(X(gap), Y(-MIC_AT.spindleR), Math.max(0, X(hi + 0.5) - X(gap)), mmv(2 * MIC_AT.spindleR), 0, pal.ink, pal.ink, 1.5 * k, 0.07));
  if (objectKind !== "none") out.push(...heldObjectPrims(at.object, k, pal));
  const edge = MIC_AT.sleeveZero + reading;
  out.push(rectP(X(ho), Y(-MIC_AT.sleeveR), Math.max(0, X(edge + 1) - X(ho)), mmv(2 * MIC_AT.sleeveR), 0, pal.ink, pal.ink, 1.5 * k, 0.07));
  out.push(lineP([X(ho + 0.4), Y(0)], [X(edge), Y(0)], pal.ink, 1.1 * k));
  const font = 12 * k;
  for (let i = 0; i <= MICROMETER.range * 2; i++) {
    const mv = i / 2;
    const showing = mv <= reading + 1e-9;
    if (!showing) continue;
    const xMark = Math.min(at.xOf(mv), at.edge - mmv(0.3));
    const whole = Number.isInteger(mv);
    out.push(lineP([xMark, Y(0)], [xMark, Y(whole ? -2.1 : 2.1)], pal.ink, 1 * k));
    if (whole && mv % 5 === 0) {
      const near = xMark > at.edge - mmv(1.2);
      const tx = near ? Math.min(xMark + mmv(0.35), at.edge - mmv(0.15)) : xMark;
      out.push(txtP(tx, Y(-2.1) - mmv(0.5), String(mv), font, near ? "end" : "middle", pal.ink));
    }
  }
  out.push(rectP(X(edge + MIC_AT.gripEnd - 0.5), Y(-3.8), mmv(MIC_AT.ratchetStart - MIC_AT.gripEnd + 1), mmv(7.6), 0, pal.ink, pal.ink, 1.3 * k, 0.12));
  out.push(rectP(X(edge + MIC_AT.ratchetStart), Y(-MIC_AT.ratchetR), mmv(MIC_AT.ratchetEnd - MIC_AT.ratchetStart), mmv(2 * MIC_AT.ratchetR), mmv(1.6), pal.ink, pal.ink, 1.5 * k, 0.12));
  const knurl = (from: number, to: number, step: number) => Array.from({ length: Math.max(0, Math.floor((to - from) / step)) }, (_, i) => from + (i + 0.5) * step);
  for (const kx of knurl(MIC_AT.ratchetStart + 1, MIC_AT.ratchetEnd - 1.5, 0.9)) out.push(lineP([X(edge + kx), Y(-MIC_AT.ratchetR + 0.6)], [X(edge + kx), Y(MIC_AT.ratchetR - 0.6)], pal.ink, 0.6 * k));
  out.push(rectP(X(edge + MIC_AT.scaleEnd), Y(-MIC_AT.gripR), mmv(MIC_AT.gripEnd - MIC_AT.scaleEnd), mmv(2 * MIC_AT.gripR), mmv(0.8), pal.ink, pal.ink, 1.6 * k, 0.12));
  for (const kx of knurl(MIC_AT.scaleEnd + 0.8, MIC_AT.gripEnd - 0.8, 0.8)) out.push(lineP([X(edge + kx), Y(-MIC_AT.gripR + 0.5)], [X(edge + kx), Y(MIC_AT.gripR - 0.5)], pal.ink, 0.6 * k));
  out.push(rectP(at.edge, Y(-MIC_AT.thimbleR), mmv(MIC_AT.scaleEnd), mmv(2 * MIC_AT.thimbleR), 0, pal.ink, pal.ink, 1.6 * k, 0.07));
  out.push(rectP(at.edge, Y(-MIC_AT.thimbleR), mmv(0.9), mmv(2 * MIC_AT.thimbleR), 0, pal.ink, pal.ink, 1.2 * k, 0.12));
  const thimbleFont = 12.5 * k;
  for (const m of thimbleMarksFn(reading)) {
    const y = Y(-MIC_AT.thimbleR * Math.sin(m.angle));
    const longM = m.j % 5 === 0;
    out.push(lineP([at.edge, y], [at.edge + mmv(longM ? 4 : 2.5), y], pal.ink, (longM ? 1.1 : 0.9) * k));
    // shortcut: thimble numbers are drawn unsquashed (upstream scales them by cos(angle))
    if (longM && Math.cos(m.angle) > 0.4) out.push(txtP(at.edge + mmv(4.6), y + thimbleFont * 0.35, String(m.j), thimbleFont, "start", pal.ink));
  }
  if (objectKind !== "none" && objectLabel) out.push(txtP(at.labelAt.x, at.labelAt.y, objectLabel, 16, "middle", pal.ink, 700));
  return out;
}

// ================= renderers =================
const renderVolume: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const instrument = oneOf(s.instrument, VOL_INSTRUMENTS, "cylinder");
  const size = oneOf(s.size, CYL_SIZES, "100");
  const beaker = oneOf(s.beaker, BEAKER_SIZES, "medium");
  const marksC = oneOf(s.marks, MARK_SPACINGS, "standard");
  const numbersC = oneOf(s.numbers, NUMBER_SPACINGS, "standard");
  const unit = oneOf(s.unit, VOLUME_UNITS, "mL");
  const fitted = fitScale({ instrument, size, beaker, marks: marksC, numbers: numbersC });
  const scale = volumeScale({ instrument, size, beaker, marks: fitted.marks, numbers: fitted.numbers });
  const reading = roundReadingV(scale, num(s.reading, 43.6, 0, 1000));
  const guide = boolVal(s.guide, false);
  const span = roundN(s.span, 3, 1, 6);
  const tint = oneOf(s.tint, LIQUID_TINTS, "gray");
  const view = (instrument === "beaker" ? oneOf(s.beakerView, MAGNIFIER_VIEWS, "whole") : oneOf(s.view, MAGNIFIER_VIEWS, "both")) as MagnifierView;
  const unitSym = UNIT_SYMBOLS[unit] ?? "mL";
  const at = instrument === "buret" ? buretLayout() : instrument === "beaker" ? beakerLayout(scale) : cylinderLayout(scale, size);
  const source: Circ = { x: "readX" in at ? at.readX : at.cx, y: at.yOf(reading), r: (span * scale.labelEvery * at.perMl) / 2 };
  const layout = magnifierLayout(view, at.width, at.height, source);
  const drawInstrument = (zoom: number): Prim[] => {
    const k = sizeAt(zoom);
    if (instrument === "buret") return buretDraw(scale, reading, tint, unitSym, guide, k, zoom, pal);
    if (instrument === "beaker") return beakerDraw(scale, reading, tint, unitSym, k, zoom, pal);
    return cylinderDraw(scale, size, reading, tint, unitSym, guide, k, zoom, pal);
  };
  const groups: Group[] = [];
  if (layout.origin) groups.push({ prims: shiftPrims(drawInstrument(1), layout.origin.x, layout.origin.y), us: 1 });
  if (layout.magnifier) {
    const zoom = layout.magnifier.r / Math.max(1, source.r);
    groups.push(magnifiedGroup(shiftPrims(drawInstrument(zoom), 0, 0), source, layout.magnifier, pal, layout.origin));
  }
  const answer = `Reading: ${reading.toFixed(clamp(scale.decimals, 0, 6))} ${unitSym}`;
  return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
};

const renderDisplacement: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const size = oneOf(s.size, CYL_SIZES, "10");
  const useSize = ["10", "25", "50", "100"].includes(size) ? size : "10";
  const marksC = oneOf(s.marks, MARK_SPACINGS, "standard");
  const numbersC = oneOf(s.numbers, NUMBER_SPACINGS, "standard");
  const unit = oneOf(s.unit, VOLUME_UNITS, "mL");
  const fitted = fitScale({ instrument: "cylinder", size: useSize, beaker: "medium", marks: marksC, numbers: numbersC });
  const scale = volumeScale({ instrument: "cylinder", size: useSize, beaker: "medium", marks: fitted.marks, numbers: fitted.numbers });
  const fixed = fixReadings(scale, num(s.before, 4, 0, 100), num(s.after, 6, 0, 100));
  const guide = boolVal(s.guide, false);
  const span = roundN(s.span, 3, 1, 6);
  const tint = oneOf(s.tint, LIQUID_TINTS, "gray");
  const objectKind = oneOf(s.object, DISP_OBJECTS, "marbles");
  const marbles = roundN(s.marbles, 2, 1, 5);
  const view = oneOf(s.view, ["whole", "both"] as const, "whole") as MagnifierView;
  const unitSym = UNIT_SYMBOLS[unit] ?? "mL";
  const at = cylinderLayout(scale, useSize);
  const displaced = Number((fixed.after - fixed.before).toFixed(clamp(scale.decimals, 0, 6)));
  const room: Room = { left: at.left + 3, right: at.right - 3, top: at.yOf(fixed.after) + 4, bottom: at.innerBottom - 1 };
  const area = AREA_PER_RISE * at.tubeW * displaced * at.perMl;
  const placed = placeObject(objectKind, marbles, room, area);
  const GAP = 64, CAPTION_H = 34;
  const beforeCaption = strVal(s.beforeCaption, "Before", 40);
  const afterCaption = strVal(s.afterCaption, "After", 40);
  const captioned = !!(beforeCaption.trim() || afterCaption.trim());
  const partFor = (reading: number) => {
    const source: Circ = { x: at.cx, y: at.yOf(reading), r: (span * scale.labelEvery * at.perMl) / 2 };
    const layout = magnifierLayout(view, at.width, at.height, source);
    return { source, layout, origin: layout.origin ?? { x: 0, y: 0 } };
  };
  const before = partFor(fixed.before);
  const after = partFor(fixed.after);
  const width = before.layout.width + GAP + after.layout.width;
  const height = Math.max(before.layout.height, after.layout.height) + (captioned ? CAPTION_H : 0);
  const makeGroups = (part: ReturnType<typeof partFor>, reading: number, withObject: boolean, xOff: number): Group[] => {
    const groups: Group[] = [];
    const drawScene = (zoom: number): Prim[] => {
      const k = sizeAt(zoom);
      const children = withObject ? placedObjectPrims(placed, k, pal) : [];
      return cylinderDraw(scale, useSize, reading, tint, unitSym, guide, k, zoom, pal, children);
    };
    groups.push({ prims: shiftPrims(drawScene(1), xOff + part.origin.x, part.origin.y), us: 1 });
    if (part.layout.magnifier) {
      const zoom = part.layout.magnifier.r / Math.max(1, part.source.r);
      const target: Circ = { x: part.layout.magnifier.x + xOff, y: part.layout.magnifier.y, r: part.layout.magnifier.r };
      // magnified scene is in part-local coords; shift source/target into figure coords consistently
      const localSource: Circ = { x: part.source.x + part.origin.x + xOff, y: part.source.y + part.origin.y, r: part.source.r };
      const shiftedScene = drawScene(zoom);
      const g = magnifiedGroup(shiftedScene, { x: part.source.x, y: part.source.y, r: part.source.r }, { x: part.layout.magnifier.x, y: part.layout.magnifier.y, r: part.layout.magnifier.r }, pal, part.origin);
      // move part-local magnifier prims into figure coords by (xOff, 0): re-emit via shift on prims
      void target; void localSource;
      groups.push({ prims: shiftPrims(g.prims, xOff, 0), us: g.us });
    }
    return groups;
  };
  const groups: Group[] = [
    ...makeGroups(before, fixed.before, false, 0),
    ...makeGroups(after, fixed.after, true, before.layout.width + GAP),
  ];
  const capPrims: Prim[] = [];
  if (beforeCaption.trim()) capPrims.push(txtP(before.origin.x + at.cx, before.layout.height + 24, beforeCaption.trim(), 18, "middle", pal.ink, 700));
  if (afterCaption.trim()) capPrims.push(txtP(before.layout.width + GAP + after.origin.x + at.cx, after.layout.height + 24, afterCaption.trim(), 18, "middle", pal.ink, 700));
  if (capPrims.length) groups.push({ prims: capPrims, us: 1 });
  const fmtR = (v: number) => v.toFixed(clamp(scale.decimals, 0, 6));
  const answer = `Before: ${fmtR(fixed.before)} ${unitSym} · After: ${fmtR(fixed.after)} ${unitSym} · Object: ${fmtR(displaced)} ${unitSym}`;
  return finishFigure(s, W, H, pal, groups, width, height, answer);
};

const renderGasSyringe: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const size = oneOf(s.size, SYRINGE_SIZES, "100");
  const unit = oneOf(s.unit, SYRINGE_UNITS, "cm3");
  const setup = oneOf(s.setup, SYRINGE_SETUPS, "setup");
  const scale0 = syringeScale(size);
  const reading = roundReadingV(scale0, num(s.reading, 43.6, 0, 100));
  const view = oneOf(s.view, MAGNIFIER_VIEWS, "both") as MagnifierView;
  const span = roundN(s.span, 2, 1, 6);
  const unitSym = UNIT_SYMBOLS[unit] ?? "cm³";
  const at = syringeLayout(scale0, size, setup);
  const source: Circ = { x: at.offset.x + at.g.xOf(reading), y: at.offset.y, r: (span * scale0.labelEvery * at.g.perUnit) / 2 };
  const layout = magnifierAboveLayout(view, at.width, at.height, source);
  const drawScene = (zoom: number): Prim[] => {
    const k = sizeAt(zoom);
    const prims = syringeDraw(scale0, size, unit, reading, k, zoom, pal);
    if (at.around) prims.push(...syringeSetupDraw(at.g, at.around, k, pal));
    return shiftPrims(prims, at.offset.x, at.offset.y);
  };
  const groups: Group[] = [];
  if (layout.origin) groups.push({ prims: shiftPrims(drawScene(1), layout.origin.x, layout.origin.y), us: 1 });
  if (layout.magnifier) {
    const zoom = layout.magnifier.r / Math.max(1, source.r);
    groups.push(magnifiedGroup(drawScene(zoom), source, layout.magnifier, pal, layout.origin));
  }
  const answer = `Volume of gas: ${reading.toFixed(1)} ${unitSym}`;
  return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
};

const renderMass: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const instrument = oneOf(s.instrument, MASS_INSTRUMENTS, "triple-beam");
  const decimals = roundN(s.decimals, 2, 1, 4);
  const panKind = oneOf(s.pan, PAN_CONTENTS, "boat");
  const objectKind = oneOf(s.object, PAN_OBJECTS, "none");
  const marbles = roundN(s.marbles, 2, 1, 5);
  const span = roundN(s.span, 3, 1, 6);
  const view = oneOf(s.view, MASS_VIEWS, "both");
  if (instrument === "digital") {
    const capacity = recGet(DIGITAL_CAPACITY, String(decimals), 400);
    const mass = Number(clamp(num(s.mass, 24.73, 0, 1000), 0, capacity).toFixed(decimals));
    const analytical = decimals >= 3;
    const object = objectKind === "none" ? null : objectOnPan(objectKind, marbles, DIGITAL_PAN);
    const size = digitalBalanceSize(analytical, panKind, object ? objectBounds(object).top : undefined);
    const prims = shiftPrims(digitalBalanceDraw(decimals, mass, panKind, object, pal), 0, -size.top);
    const answer = `Mass: ${mass.toFixed(decimals)} g`;
    return finishFigure(s, W, H, pal, [{ prims, us: 1 }], size.width, size.height, answer);
  }
  const mass = roundTripleBeam(num(s.mass, 24.73, 0, 1000));
  const object = objectKind === "none" ? null : objectOnPan(objectKind, marbles, TRIPLE_BEAM.pan);
  const riders = splitRiders(mass);
  const source: Circ = { x: frontRiderX(riders.front), y: frontBeamY, r: (span * TRIPLE_BEAM.frontPerGram) / 2 };
  const answer = `Mass: ${mass.toFixed(2)} g`;
  if (view === "beams") {
    const beams = TRIPLE_BEAM_BEAMS;
    const prims = shiftPrims(tripleBeamDraw(mass, 1, true, null, pal), -beams.x, -beams.y);
    return finishFigure(s, W, H, pal, [{ prims, us: 1 }], beams.width, beams.height, answer);
  }
  const layout = magnifierLayout(view as MagnifierView, TRIPLE_BEAM.width, TRIPLE_BEAM.height, source);
  const groups: Group[] = [];
  if (layout.origin) groups.push({ prims: shiftPrims(tripleBeamDraw(mass, 1, false, object, pal), layout.origin.x, layout.origin.y), us: 1 });
  if (layout.magnifier) {
    const zoom = layout.magnifier.r / Math.max(1, source.r);
    groups.push(magnifiedGroup(tripleBeamDraw(mass, zoom, false, object, pal), source, layout.magnifier, pal, layout.origin));
  }
  return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
};

const renderTemperature: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const instrument = oneOf(s.instrument, ["glass", "digital"] as const, "glass");
  const unit = oneOf(s.unit, TEMP_UNITS, "celsius");
  const decimalsSetting = roundN(s.decimals, 1, 0, 2);
  const tint = oneOf(s.tint, TEMP_TINTS, "red");
  const view = oneOf(s.view, MAGNIFIER_VIEWS, "both") as MagnifierView;
  const span = roundN(s.span, 3, 1, 6);
  const unitSym = TEMP_SYMBOLS[unit] ?? "°C";
  if (instrument === "digital") {
    const range = digitalTempRange(unit);
    const reading = roundToDec(clamp(num(s.reading, 23.4, -100, 500), range.min, range.max), decimalsSetting);
    const textStr = reading.toFixed(decimalsSetting);
    const answer = `Temperature: ${textStr} ${unitSym}`;
    return finishFigure(s, W, H, pal, [{ prims: digitalThermDraw(textStr, decimalsSetting, unit, pal), us: 1 }], 400, 300, answer);
  }
  const scale = glassScaleOf(unit);
  const reading = roundGlass(scale, num(s.reading, 23.4, -100, 500));
  const at = glassLayout(scale);
  const source: Circ = { x: at.bore.x + 2, y: at.yOf(reading), r: (span * scale.labelEvery * at.perDegree) / 2 };
  const layout = magnifierLayout(view, at.width, at.height, source);
  const drawGlass = (zoom: number) => glassThermDraw(scale, unit, reading, tint, sizeAt(zoom), zoom, pal);
  const groups: Group[] = [];
  if (layout.origin) groups.push({ prims: shiftPrims(drawGlass(1), layout.origin.x, layout.origin.y), us: 1 });
  if (layout.magnifier) {
    const zoom = layout.magnifier.r / Math.max(1, source.r);
    groups.push(magnifiedGroup(drawGlass(zoom), source, layout.magnifier, pal, layout.origin));
  }
  const answer = `Temperature: ${reading.toFixed(clamp(scale.decimals, 0, 6))} ${unitSym}`;
  return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
};

const renderPh: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const instrument = oneOf(s.instrument, PH_INSTRUMENTS, "digital");
  const decimalsSetting = roundN(s.decimals, 2, 1, 2);
  const view = oneOf(s.view, MAGNIFIER_VIEWS, "both") as MagnifierView;
  const span = roundN(s.span, 3, 1, 6);
  const effDecimals = instrument === "digital" ? decimalsSetting : instrument === "analog" ? 2 : 0;
  const phRound = (v: number) => roundToDec(clamp(finite(v, 0), 0, 14), effDecimals);
  const reading = phRound(num(s.reading, 4.62, 0, 14));
  const answer = `pH: ${reading.toFixed(effDecimals)}`;
  if (instrument === "digital") {
    return finishFigure(s, W, H, pal, [{ prims: digitalPhDraw(reading, effDecimals, pal), us: 1 }], 400, 300, answer);
  }
  if (instrument === "paper") {
    return finishFigure(s, W, H, pal, [{ prims: phPaperDraw(reading, pal), us: 1 }], PH_PAPER.width, PH_PAPER.height, answer);
  }
  const base = dialPoint(reading, ANALOG_METER.needleOut);
  const source: Circ = { x: base[0], y: base[1], r: Math.max((span * perPh) / 2, ANALOG_METER.labelOut - ANALOG_METER.needleOut + 8) };
  const layout = magnifierLayout(view, ANALOG_METER.width, ANALOG_METER.height, source);
  const drawAnalog = (zoom: number) => analogPhDraw(reading, sizeAt(zoom), zoom, pal);
  const groups: Group[] = [];
  if (layout.origin) groups.push({ prims: shiftPrims(drawAnalog(1), layout.origin.x, layout.origin.y), us: 1 });
  if (layout.magnifier) {
    const zoom = layout.magnifier.r / Math.max(1, source.r);
    groups.push(magnifiedGroup(drawAnalog(zoom), source, layout.magnifier, pal, layout.origin));
  }
  return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
};

function lengthAnswer(instrument: string, scale: RulerScale, length: number, start: number, end: number, calScale: CaliperScale, calReading: number, calZero: number, micScale: InstrumentSc, micReading: number, micZero: number): string {
  if (instrument === "caliper") {
    const rd = `Reading: ${calReading.toFixed(clamp(calScale.decimals, 0, 6))} mm`;
    if (!calZero) return rd;
    const corr = roundToDec(calReading - calZero, calScale.decimals);
    const sgn = (n: number) => (n < 0 ? "−" : n > 0 ? "+" : "");
    return `${rd}, zero error: ${sgn(calZero)}${Math.abs(calZero).toFixed(clamp(calScale.decimals, 0, 6))} mm\nCorrected reading: ${corr.toFixed(clamp(calScale.decimals, 0, 6))} mm`;
  }
  if (instrument === "micrometer") {
    const rd = `Reading: ${micReading.toFixed(clamp(micScale.decimals, 0, 6))} mm`;
    if (!micZero) return rd;
    const corr = roundToDec(micReading - micZero, micScale.decimals);
    const sgn = (n: number) => (n < 0 ? "−" : n > 0 ? "+" : "");
    return `${rd}, zero error: ${sgn(micZero)}${Math.abs(micZero).toFixed(clamp(micScale.decimals, 0, 6))} mm\nCorrected reading: ${corr.toFixed(clamp(micScale.decimals, 0, 6))} mm`;
  }
  const unitSym = LEN_UNITS[scale.system] ?? "cm";
  const lengthText = `Length: ${formatLengthFn(scale, length)} ${unitSym}`;
  if (!start) return lengthText;
  return `Left end: ${formatLengthFn(scale, start)} ${unitSym} · Right end: ${formatLengthFn(scale, end)} ${unitSym} · ${lengthText}`;
}

const renderLength: Render = (rawS, W, H, pal) => {
  const s = obj(rawS);
  const system = oneOf(s.system, LEN_SYSTEMS, "metric");
  const cm = oneOf(s.cm, LEN_CM_SIZES, "15");
  const inches = oneOf(s.inches, LEN_INCH_SIZES, "6");
  let metricMarks = oneOf(s.metricMarks, LEN_METRIC_MARKS, "mm");
  if (!marksFitFn(metricMarks, cm)) metricMarks = "cm";
  const imperialMarks = oneOf(s.imperialMarks, LEN_IMPERIAL_MARKS, "8");
  const read = oneOf(s.read, LEN_READS, "estimate");
  const objectKind = oneOf(s.object, DISP_OBJECTS, "cylinder");
  const marbles = roundN(s.marbles, 3, 1, 5);
  const guides = boolVal(s.guides, false);
  const span = roundN(s.span, 3, 1, 6);
  const instrument = oneOf(s.instrument, LEN_INSTRUMENTS, "ruler");
  const leastCount = oneOf(s.leastCount, LEAST_COUNTS, "0.05");
  const calScale = caliperScaleOf(leastCount);
  const caliperZero = tidyZeroFn(calScale, num(s.caliperZero, 0, -CALIPER_MAX_ZERO, CALIPER_MAX_ZERO));
  const caliperReading = tidyReadingFn(calScale, caliperZero, num(s.caliper, 23.45, 0, CALIPER_RANGE));
  const micRead = oneOf(s.micrometerRead, LEN_READS, "estimate");
  const micScale: InstrumentSc = micRead === "estimate" ? MICROMETER_EST : MICROMETER;
  const micrometerZero = tidyZeroFn(micScale, num(s.micrometerZero, 0, -MICROMETER.maxZero, MICROMETER.maxZero));
  const micrometerReading = tidyReadingFn(micScale, micrometerZero, num(s.micrometer, 7.38, 0, MICROMETER.range));
  const closedTwin = boolVal(s.closed, true);
  const jaws = oneOf(s.jaws, JAW_OBJECTS, "block");
  const jawsLabel = strVal(s.jawsLabel, "", 12);
  const printed = boolVal(s.printed, true);
  const closeUp = oneOf(s.closeUp, MAGNIFIER_VIEWS, "both") as MagnifierView;
  const scale = rulerScaleOf(system, cm, inches, metricMarks, imperialMarks, read);
  const lengthVal = snapFn(scale, num(s.length, 4.37, 0, 100), shortestOf(scale));
  const startVal = snapFn(scale, num(s.start, 0, 0, 100), 0, scale.size - lengthVal);
  const endVal = snapFn(scale, startVal + lengthVal);
  const answer = lengthAnswer(instrument, scale, lengthVal, startVal, endVal, calScale, caliperReading, caliperZero, micScale, micrometerReading, micrometerZero);
  if (instrument === "ruler") {
    const view = oneOf(s.view, LEN_VIEWS, "both");
    const g = rulerGeometryFn(scale);
    const placed = objectOnRuler(objectKind, marbles, g.xOf(startVal), g.xOf(endVal));
    const top = Math.ceil(lyingHeight(placed)) + 6;
    const drawH = top + g.height;
    const drawDrawing = (zoom: number): Prim[] => {
      const k = sizeAt(zoom);
      const prims: Prim[] = [];
      prims.push(...shiftPrims(rulerDraw(g, scale, zoom, pal), 0, top));
      if (guides) {
        for (const v of [startVal, endVal]) prims.push({ t: "poly", pts: [[g.xOf(v), 4], [g.xOf(v), top]], fill: null, stroke: pal.ink, w: 1.2 * k, dash: [5 * k, 4 * k] });
      }
      prims.push(...shiftPrims(lyingObjectPrims(placed, k, pal), 0, top));
      return prims;
    };
    const sources: Circ[] = [];
    if (view !== "whole") {
      const r = (span * scale.numbered * g.perUnit) / 2;
      const y = top + Math.min(0.3 * r, 20);
      for (const v of (startVal ? [startVal, endVal] : [endVal])) sources.push({ x: g.xOf(v), y, r });
    }
    const layout = rulerLayoutFn(g.width, drawH, sources, g.xOf(0), g.xOf(scale.size));
    const groups: Group[] = [{ prims: shiftPrims(drawDrawing(1), layout.origin.x, layout.origin.y), us: 1 }];
    layout.magnifiers.forEach((target, i) => {
      const src = sources[i];
      if (!src) return;
      const zoom = target.r / Math.max(1, src.r);
      groups.push(magnifiedGroup(drawDrawing(zoom), src, target, pal, layout.origin));
    });
    return finishFigure(s, W, H, pal, groups, layout.width, layout.height, answer);
  }
  if (instrument === "caliper") {
    const twin = caliperZero !== 0 && closedTwin;
    interface Row { reading: number; gap: number; object: string; label: string; caption: string }
    const measuring: Row = { reading: caliperReading, gap: caliperReading - caliperZero, object: jaws, label: jawsLabel, caption: "Measuring" };
    const closedRow: Row = { reading: caliperZero, gap: 0, object: "none", label: "", caption: "Jaws closed" };
    const rowsArr = twin ? [closedRow, measuring] : [measuring];
    const GAP = 44, CAPTION = 30;
    const showCaliper = closeUp !== "magnifier";
    const showClose = closeUp !== "whole";
    const parts = rowsArr.map((row) => {
      const at = caliperLayoutFn(calScale, row.reading, row.gap, row.object, !!row.label);
      const strip = stripSourceFn(calScale, at, row.reading, printed);
      return { row, at, strip };
    });
    const scaled = (r: { width: number; height: number }, perMm: number) => ({ width: (r.width * perMm) / CAL_PX, height: (r.height * perMm) / CAL_PX });
    const widths = parts.flatMap((p) => [showCaliper ? p.at.width : 0, showClose ? scaled(p.strip, calScale.strip).width : 0]);
    const figW = Math.max(10, ...widths);
    const below = (sourceR: { width: number; height: number }, perMm: number, over: number, y: number) => {
      const size = scaled(sourceR, perMm);
      const x = Math.min(Math.max(0, over - size.width / 2), Math.max(0, figW - size.width));
      return { x, y, width: size.width, height: size.height };
    };
    let yCursor = 0;
    const groups: Group[] = [];
    parts.forEach((p, i) => {
      if (i) yCursor += GAP;
      let captionY: number | null = null;
      if (twin && !showCaliper) { captionY = yCursor + 20; yCursor += CAPTION; }
      const origin = showCaliper ? { x: 0, y: yCursor } : null;
      if (origin) yCursor += p.at.height;
      if (captionY !== null) groups.push({ prims: [txtP(0, captionY, p.row.caption, 17, "start", pal.ink, 700)], us: 1 });
      if (origin) groups.push({ prims: shiftPrims(caliperDraw(calScale, p.row.reading, p.row.gap, p.row.object, p.row.label, printed, 1, pal), origin.x, origin.y), us: 1 });
      if (showClose) {
        if (origin) yCursor += GAP;
        const from = origin ? { ...p.strip, x: p.strip.x + origin.x, y: p.strip.y + origin.y } : null;
        const target = below(p.strip, calScale.strip, from ? from.x + from.width / 2 : figW / 2, yCursor);
        const zoom = target.width / Math.max(1, p.strip.width);
        const scene = caliperDraw(calScale, p.row.reading, p.row.gap, p.row.object, p.row.label, printed, zoom, pal);
        groups.push(closeUpGroup(scene, p.strip, target, from, pal));
        yCursor += target.height;
      }
    });
    // safety: figure height is at least the stacked content
    return finishFigure(s, W, H, pal, groups, figW, Math.max(10, yCursor), answer);
  }
  // micrometer
  const twinM = micrometerZero !== 0 && closedTwin;
  interface MRow { reading: number; gap: number; object: string; label: string; caption: string }
  const mMeasuring: MRow = { reading: micrometerReading, gap: micrometerReading - micrometerZero, object: jaws, label: jawsLabel, caption: "Measuring" };
  const mClosed: MRow = { reading: micrometerZero, gap: 0, object: "none", label: "", caption: "Closed" };
  const mRows = twinM ? [mClosed, mMeasuring] : [mMeasuring];
  const GAPM = 40, CAPTIONM = 30;
  const mParts = mRows.map((row) => {
    const at = micrometerLayoutFn(row.reading, row.gap, row.object, !!row.label);
    const source = micMagnifierSource(at);
    return { row, at, source, l: magnifierLayout(closeUp, at.width, at.height, source) };
  });
  const groups: Group[] = [];
  let figW: number, figH: number;
  if (closeUp === "magnifier") {
    const topOff = twinM ? CAPTIONM : 0;
    const w0 = mParts[0]?.l.width ?? 300;
    figW = mParts.length * w0 + (mParts.length - 1) * GAPM;
    figH = topOff + (mParts[0]?.l.height ?? 300);
    mParts.forEach((p, i) => {
      const xOff = i * (p.l.width + GAPM);
      if (twinM) groups.push({ prims: [txtP(xOff + p.l.width / 2, 20, p.row.caption, 17, "middle", pal.ink, 700)], us: 1 });
      if (p.l.magnifier) {
        const target: Circ = { x: p.l.magnifier.x + xOff, y: p.l.magnifier.y + topOff, r: p.l.magnifier.r };
        const zoom = target.r / Math.max(1, p.source.r);
        const scene = micrometerDraw(p.row.reading, p.row.gap, p.row.object, p.row.label, printed, zoom, pal);
        groups.push(magnifiedGroup(scene, p.source, { x: p.l.magnifier.x, y: p.l.magnifier.y, r: p.l.magnifier.r }, pal, null));
        // shift the part-local magnifier group into its slot (prims already in part coords)
        const last = groups[groups.length - 1];
        if (last) groups[groups.length - 1] = { prims: shiftPrims(last.prims, xOff, topOff), us: last.us };
        void target;
      }
    });
  } else {
    figW = Math.max(10, ...mParts.map((p) => p.l.width));
    let yCursor = 0;
    for (const p of mParts) {
      const idx = mParts.indexOf(p);
      if (idx) yCursor += GAPM;
      if (p.l.origin) groups.push({ prims: shiftPrims(micrometerDraw(p.row.reading, p.row.gap, p.row.object, p.row.label, printed, 1, pal), p.l.origin.x, yCursor + p.l.origin.y), us: 1 });
      if (p.l.magnifier) {
        const zoom = p.l.magnifier.r / Math.max(1, p.source.r);
        const scene = micrometerDraw(p.row.reading, p.row.gap, p.row.object, p.row.label, printed, zoom, pal);
        const g = magnifiedGroup(scene, p.source, p.l.magnifier, pal, p.l.origin);
        groups.push({ prims: shiftPrims(g.prims, 0, yCursor), us: g.us });
      }
      yCursor += p.l.height;
    }
    figH = Math.max(10, yCursor);
  }
  return finishFigure(s, W, H, pal, groups, figW, figH, answer);
};

// ================= defaults & registry entries =================
const figureTextDefaults = { titleMode: "none", title: "", answerKey: false };
const volumeDefaults: Record<string, unknown> = {
  instrument: "cylinder", size: "100", beaker: "medium", marks: "standard", numbers: "standard",
  unit: "mL", reading: 43.6, guide: false, view: "both", beakerView: "whole", span: 3, tint: "gray",
  ...figureTextDefaults,
};
const displacementDefaults: Record<string, unknown> = {
  size: "10", marks: "standard", numbers: "standard", unit: "mL", before: 4, after: 6,
  guide: false, tint: "gray", object: "marbles", marbles: 2, view: "whole", span: 3,
  beforeCaption: "Before", afterCaption: "After",
  ...figureTextDefaults,
};
const syringeDefaults: Record<string, unknown> = {
  size: "100", unit: "cm3", reading: 43.6, setup: "setup", view: "both", span: 2,
  ...figureTextDefaults,
};
const lengthDefaults: Record<string, unknown> = {
  system: "metric", cm: "15", inches: "6", metricMarks: "mm", imperialMarks: "8", read: "estimate",
  object: "cylinder", marbles: 3, guides: false, length: 4.37, start: 0, view: "both", span: 3,
  instrument: "ruler", leastCount: "0.05", caliper: 23.45, caliperZero: 0, micrometer: 7.38,
  micrometerRead: "estimate", micrometerZero: 0, closed: true, jaws: "block", jawsLabel: "", printed: true,
  closeUp: "both",
  ...figureTextDefaults,
};
const massDefaults: Record<string, unknown> = {
  instrument: "triple-beam", decimals: 2, pan: "boat", object: "none", marbles: 2, mass: 24.73,
  view: "both", span: 3,
  ...figureTextDefaults,
};
const temperatureDefaults: Record<string, unknown> = {
  instrument: "glass", unit: "celsius", decimals: 1, reading: 23.4, tint: "red", view: "both", span: 3,
  ...figureTextDefaults,
};
const phDefaults: Record<string, unknown> = {
  instrument: "digital", decimals: 2, reading: 4.62, view: "both", span: 3,
  ...figureTextDefaults,
};

export const CHEMISTRY_INSTRUMENTS_FIGURES: StemFigureRendererDef[] = [
  { type: "chemistry_volume_reading", subject: "chemistry", label: "Volume Reading", defaults: volumeDefaults, width: 505, height: 536, render: renderVolume },
  { type: "chemistry_volume_by_displacement", subject: "chemistry", label: "Volume by Displacement", defaults: displacementDefaults, width: 280, height: 570, render: renderDisplacement },
  { type: "chemistry_gas_syringe", subject: "chemistry", label: "Gas Syringe", defaults: syringeDefaults, width: 1039, height: 639, render: renderGasSyringe },
  { type: "chemistry_length_reading", subject: "chemistry", label: "Length Reading", defaults: lengthDefaults, width: 668, height: 538, render: renderLength },
  { type: "chemistry_mass_reading", subject: "chemistry", label: "Mass Reading", defaults: massDefaults, width: 1080, height: 332, render: renderMass },
  { type: "chemistry_temperature_reading", subject: "chemistry", label: "Temperature Reading", defaults: temperatureDefaults, width: 482, height: 704, render: renderTemperature },
  { type: "chemistry_ph_reading", subject: "chemistry", label: "pH Reading", defaults: phDefaults, width: 432, height: 332, render: renderPh },
];
