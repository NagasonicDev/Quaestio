import type { StemFigurePalette } from "./palette.ts";

export type StemPoint = { x: number; y: number };

export const finite = (value: unknown, fallback: number) => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const attr = (value: unknown) => esc(value).replace(/'/g, "&#39;");

const COLOR_RE = /^(#[0-9a-f]{3,8}|[a-z]{1,24}|rgb\([^)]{1,40}\)|hsl\([^)]{1,40}\))$/i;

export function num(value: unknown, fallback: number, min: number, max: number): number {
  return clamp(finite(value, fallback), min, max);
}

export function text(value: unknown, fallback: string, maxLen = 400): string {
  return String(value ?? fallback).slice(0, maxLen);
}

export function list(value: unknown, max?: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max ?? 512) : [];
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function point(value: unknown, fallback: StemPoint): StemPoint {
  const p = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return { x: clamp(finite(p.x, fallback.x), -2000, 3000), y: clamp(finite(p.y, fallback.y), -2000, 3000) };
}

const BLACK_RE = /^(black|#(?:000|0000|000000|00000000|111|111111)|rgba?\(\s*0\s*,\s*0\s*,\s*0\s*(?:,\s*[\d.]+%?\s*)?\)|hsla?\(\s*[\d.]+\s*,\s*[\d.]+%\s*,\s*0%\s*(?:,\s*[\d.]+%?\s*)?\))$/i;
const WHITE_RE = /^(white|#(?:fff|ffff|ffffff|ffffffff)|rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(?:,\s*[\d.]+%?\s*)?\)|hsla?\(\s*[\d.]+\s*,\s*[\d.]+%\s*,\s*100%\s*(?:,\s*[\d.]+%?\s*)?\))$/i;

// Print mode (generated tests) is pure black: every paint is the palette
// role (all #000000 in print) except a white FILL knockout. Theme mode
// keeps explicit colours verbatim; black-ish/white in any spelling remaps
// to ink so stored legacy colours never leak pure black into the app.
export function resolvePaint(value: unknown, palette: StemFigurePalette, role: "ink" | "muted" | "accent", kind: "stroke" | "fill" = "stroke"): string {
  const v = String(value ?? "").trim();
  if (palette.mode === "print") return WHITE_RE.test(v) && kind === "fill" ? "#ffffff" : palette[role];
  if (v === "") return palette[role];
  if (BLACK_RE.test(v) || WHITE_RE.test(v)) return palette.ink;
  return COLOR_RE.test(v) ? v : palette[role];
}

export function strokePaint(palette: StemFigurePalette, role: "ink" | "muted" | "accent"): string {
  return palette[role];
}

export function seriesPaint(palette: StemFigurePalette, index: number): string {
  const len = palette.categorical.length;
  if (!len) return palette.ink;
  return palette.categorical[((index % len) + len) % len];
}

// White knockout as a FILL only: white in print, transparent in theme mode so
// figures sit integrated on the page instead of showing a white box.
export const knockoutPaint = (palette: StemFigurePalette): string => (palette.mode === "print" ? "#ffffff" : "none");

// A fill is shadable when the figure asks for diagonal-line shading
// (settings.shaded) and the shape would otherwise be solid-filled — not a
// transparent knockout and not an ink/muted marker dot or head.
export const isShadableFill = (palette: StemFigurePalette, fill: unknown): boolean => {
  const f = String(fill ?? "");
  return palette.shaded && f !== "" && f !== "none" && f !== palette.ink && f !== palette.muted;
};

export type HatchSeg = [number, number, number, number];
const HATCH_S = Math.SQRT1_2;

// Diagonal hatch segments clipped to a shape, in the shape's own coordinates.
// Explicit line geometry only (DOCX-safe: no patterns/defs/clips).
export function hatchSegsRect(x: number, y: number, w: number, h: number, spacing = 7): HatchSeg[] {
  const s = HATCH_S, out: HatchSeg[] = [];
  if (w <= 0 || h <= 0) return out;
  const sp = Math.max(spacing, 1);
  const kMin = s * x - s * (y + h), kMax = s * (x + w) - s * y;
  for (let k = Math.ceil(kMin / sp) * sp; k <= kMax && out.length < 400; k += sp) {
    const fx = s * k, fy = -s * k;
    const t0 = Math.max((x - fx) / s, (y - fy) / s);
    const t1 = Math.min((x + w - fx) / s, (y + h - fy) / s);
    if (t1 - t0 > 3) out.push([fx + s * t0, fy + s * t0, fx + s * t1, fy + s * t1]);
  }
  return out;
}
export function hatchSegsCircle(cx: number, cy: number, r: number, spacing = 7): HatchSeg[] {
  const s = HATCH_S, out: HatchSeg[] = [];
  if (r <= 0) return out;
  const sp = Math.max(spacing, 1);
  const kc = s * cx - s * cy;
  for (let k = Math.ceil((kc - r) / sp) * sp; k <= kc + r && out.length < 400; k += sp) {
    const fx = s * k, fy = -s * k;
    const bx = fx - cx, by = fy - cy;
    const b = bx * s + by * s;
    const disc = r * r - (bx * bx + by * by - b * b);
    if (disc <= 0) continue;
    const half = Math.sqrt(disc);
    if (2 * half > 3) out.push([fx + s * (-b - half), fy + s * (-b - half), fx + s * (-b + half), fy + s * (-b + half)]);
  }
  return out;
}
export function hatchSegsPoly(pts: StemPoint[], spacing = 7): HatchSeg[] {
  const s = HATCH_S, out: HatchSeg[] = [];
  if (pts.length < 3) return out;
  const sp = Math.max(spacing, 1);
  const ns = pts.map((p) => s * p.x - s * p.y);
  const kMin = Math.min(...ns), kMax = Math.max(...ns);
  for (let k = Math.ceil(kMin / sp) * sp; k <= kMax && out.length < 400; k += sp) {
    const fx = s * k, fy = -s * k;
    const ts: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const da = s * a.x - s * a.y - k, db = s * b.x - s * b.y - k;
      if (da === 0 && db === 0) continue;
      if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) {
        const u = da / (da - db);
        const px = a.x + (b.x - a.x) * u, py = a.y + (b.y - a.y) * u;
        ts.push((px - fx) * s + (py - fy) * s);
      }
    }
    ts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < ts.length && out.length < 400; i += 2) {
      if (ts[i + 1] - ts[i] > 3) out.push([fx + s * ts[i], fy + s * ts[i], fx + s * ts[i + 1], fy + s * ts[i + 1]]);
    }
  }
  return out;
}

const paintChunk = (kind: "fill" | "stroke", paint: string) =>
  paint.startsWith("var(") ? `style="${kind}:${attr(paint)}"` : `${kind}="${attr(paint)}"`;

export function label(textValue: unknown, x: number, y: number, palette: StemFigurePalette, opts: { anchor?: string; size?: unknown; color?: unknown } = {}): string {
  if (textValue == null || String(textValue) === "") return "";
  const paint = resolvePaint(opts.color, palette, "ink", "fill");
  const cx = clamp(finite(x, 0), -2000, 3000), cy = clamp(finite(y, 0), -2000, 3000);
  return `<text x="${cx}" y="${cy}" text-anchor="${attr(opts.anchor ?? "middle")}" font-size="${clamp(finite(opts.size, 16), 8, 48)}" ${paintChunk("fill", paint)} font-family="Arial, sans-serif">${esc(String(textValue).slice(0, 400))}</text>`;
}

const opacityChunk = (opacity?: number) => opacity == null ? "" : ` opacity="${clamp(finite(opacity, 1), 0, 1)}"`;

export function commonStroke(colorValue: unknown, palette: StemFigurePalette, opts: { width?: number; dashed?: boolean; opacity?: number } = {}): string {
  const paint = resolvePaint(colorValue, palette, "ink");
  const dash = opts.dashed ? ` stroke-dasharray="6 5"` : "";
  return `${paintChunk("stroke", paint)} stroke-width="${finite(opts.width, 2)}" stroke-linecap="round" stroke-linejoin="round"${dash}${opacityChunk(opts.opacity)}`;
}

const coord = (n: number) => clamp(finite(n, 0), -2000, 3000);

export function lineEl(x1: number, y1: number, x2: number, y2: number, palette: StemFigurePalette, opts: { color?: unknown; width?: number; dashed?: boolean; opacity?: number } = {}): string {
  return `<line x1="${coord(x1)}" y1="${coord(y1)}" x2="${coord(x2)}" y2="${coord(y2)}" ${commonStroke(opts.color, palette, opts)} />`;
}

export function arrowEl(x1: number, y1: number, x2: number, y2: number, palette: StemFigurePalette, opts: { color?: unknown; width?: number; dashed?: boolean; opacity?: number } = {}): string {
  const X1 = coord(x1), Y1 = coord(y1), X2 = coord(x2), Y2 = coord(y2);
  const angle = Math.atan2(Y2 - Y1, X2 - X1);
  const half = 25 * Math.PI / 180;
  const head = 12;
  const fmt = (n: number) => Number(n.toFixed(2));
  const back = (s: number) => `${fmt(X2 - head * Math.cos(angle + s * half))},${fmt(Y2 - head * Math.sin(angle + s * half))}`;
  const paint = resolvePaint(opts.color, palette, "ink", "fill");
  return `${lineEl(X1, Y1, X2, Y2, palette, opts)}<polygon points="${fmt(X2)},${fmt(Y2)} ${back(1)} ${back(-1)}" ${paintChunk("fill", paint)}${opacityChunk(opts.opacity)} />`;
}
