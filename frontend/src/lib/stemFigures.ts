export type StemFigureType =
  | "triangle"
  | "vector"
  | "free_body"
  | "coordinate_grid"
  | "circuit"
  | "wave"
  | "custom";

export type StemPoint = { x: number; y: number };
export type StemPrimitive =
  | { type: "line" | "arrow"; x1: number; y1: number; x2: number; y2: number; label?: string; color?: string; dashed?: boolean }
  | { type: "circle"; cx: number; cy: number; r: number; label?: string; color?: string; fill?: string }
  | { type: "rect"; x: number; y: number; width: number; height: number; label?: string; color?: string; fill?: string }
  | { type: "polygon"; points: StemPoint[]; label?: string; color?: string; fill?: string }
  | { type: "text"; x: number; y: number; text: string; anchor?: "start" | "middle" | "end"; size?: number; color?: string };

export interface StemFigureContent {
  [key: string]: unknown;
  figure_type: StemFigureType | string;
  settings?: Record<string, unknown>;
  alt_text?: string;
  caption?: string;
}

export interface NormalizedStemFigure {
  figure_type: StemFigureType;
  width: number;
  height: number;
  settings: Record<string, unknown>;
  altText: string;
  caption: string;
}

const FIGURE_TYPES = new Set<StemFigureType>(["triangle", "vector", "free_body", "coordinate_grid", "circuit", "wave", "custom"]);
const finite = (value: unknown, fallback: number) => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (value: unknown) => esc(value).replace(/'/g, "&#39;");
const safeColor = (value: unknown, fallback = "#111") => {
  const color = String(value ?? "").trim();
  return /^(#[0-9a-f]{3,8}|[a-z]{1,24}|rgb\([^)]{1,40}\)|hsl\([^)]{1,40}\))$/i.test(color) ? color : fallback;
};

export function isStemFigureContent(content: Record<string, unknown> | undefined): content is StemFigureContent {
  return !!content && typeof content.figure_type === "string" && FIGURE_TYPES.has(content.figure_type as StemFigureType);
}

export function normalizeStemFigure(content: Partial<StemFigureContent> & Record<string, unknown>): NormalizedStemFigure {
  const type = FIGURE_TYPES.has(content.figure_type as StemFigureType) ? content.figure_type as StemFigureType : "custom";
  const raw = content.settings && typeof content.settings === "object" ? content.settings as Record<string, unknown> : {};
  const width = clamp(Math.round(finite(raw.width, 480)), 120, 1600);
  const height = clamp(Math.round(finite(raw.height, 280)), 80, 1200);
  return {
    figure_type: type,
    width,
    height,
    settings: { ...raw, width, height },
    altText: String(content.alt_text ?? `${type.replace(/_/g, " ")} diagram`).slice(0, 240),
    caption: String(content.caption ?? "").slice(0, 240),
  };
}

function point(value: unknown, fallback: StemPoint): StemPoint {
  const p = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return { x: clamp(finite(p.x, fallback.x), -2000, 3000), y: clamp(finite(p.y, fallback.y), -2000, 3000) };
}
function commonStroke(color?: unknown) {
  return `fill="none" stroke="${attr(safeColor(color))}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
}
function label(text: unknown, x: number, y: number, opts: { anchor?: string; size?: unknown; color?: unknown } = {}) {
  if (text == null || String(text) === "") return "";
  return `<text x="${x}" y="${y}" text-anchor="${attr(opts.anchor ?? "middle")}" font-size="${clamp(finite(opts.size, 16), 8, 48)}" fill="${attr(safeColor(opts.color))}" font-family="Arial, sans-serif">${esc(text)}</text>`;
}
function line(p: Extract<StemPrimitive, { type: "line" | "arrow" }>, marker = false) {
  const dash = p.dashed ? ` stroke-dasharray="6 5"` : "";
  return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" ${commonStroke(p.color)}${dash}${marker ? ` marker-end="url(#stem-arrow)"` : ""}/>${label(p.label, (p.x1 + p.x2) / 2, (p.y1 + p.y2) / 2 - 8)}`;
}
function primitiveSvg(p: StemPrimitive): string {
  if (p.type === "text") return label(p.text, p.x, p.y, p);
  if (p.type === "line") return line(p);
  if (p.type === "arrow") return line(p, true);
  if (p.type === "circle") return `<circle cx="${p.cx}" cy="${p.cy}" r="${clamp(p.r, 1, 1000)}" stroke="${attr(safeColor(p.color))}" stroke-width="2" fill="${attr(safeColor(p.fill, "none"))}"/>${label(p.label, p.cx, p.cy - p.r - 8)}`;
  if (p.type === "rect") return `<rect x="${p.x}" y="${p.y}" width="${Math.max(0, p.width)}" height="${Math.max(0, p.height)}" stroke="${attr(safeColor(p.color))}" stroke-width="2" fill="${attr(safeColor(p.fill, "none"))}"/>${label(p.label, p.x + p.width / 2, p.y - 8)}`;
  if (p.type === "polygon") return `<polygon points="${p.points.map((q) => `${q.x},${q.y}`).join(" ")}" stroke="${attr(safeColor(p.color))}" stroke-width="2" fill="${attr(safeColor(p.fill, "none"))}"/>${p.points[0] ? label(p.label, p.points[0].x, p.points[0].y - 8) : ""}`;
  return "";
}

function presetSvg(fig: NormalizedStemFigure): string {
  const s = fig.settings;
  const w = fig.width, h = fig.height;
  if (fig.figure_type === "triangle") {
    const a = point(s.a, { x: 80, y: h - 45 }), b = point(s.b, { x: w - 70, y: h - 45 }), c = point(s.c, { x: w / 2, y: 40 });
    return `<polygon points="${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y}" ${commonStroke(s.color)} />${label(s.a_label ?? "A", a.x - 12, a.y + 22)}${label(s.b_label ?? "B", b.x + 12, b.y + 22)}${label(s.c_label ?? "C", c.x, c.y - 10)}${label(s.side_label, (a.x + b.x) / 2, a.y + 26)}${label(s.angle_label, c.x, c.y + 34)}`;
  }
  if (fig.figure_type === "vector") {
    const o = point(s.origin, { x: 80, y: h - 60 }); const v = point(s.vector, { x: w - 90, y: 70 });
    return `<line x1="${o.x}" y1="${o.y}" x2="${v.x}" y2="${v.y}" ${commonStroke(s.color)} marker-end="url(#stem-arrow)"/>${label(s.label ?? "v", (o.x + v.x) / 2 + 10, (o.y + v.y) / 2 - 10)}${s.origin_label ? label(s.origin_label, o.x - 12, o.y + 20) : ""}`;
  }
  if (fig.figure_type === "free_body") {
    const center = point(s.center, { x: w / 2, y: h / 2 }); const radius = clamp(finite(s.radius, 34), 10, 160);
    const forces = Array.isArray(s.forces) ? s.forces : [{ angle: -90, length: 90, label: "N" }, { angle: 30, length: 80, label: "mg" }, { angle: 180, length: 60, label: "f" }];
    const arrows = forces.slice(0, 16).map((raw) => { const f = raw as Record<string, unknown>; const angle = finite(f.angle, 0) * Math.PI / 180; const length = clamp(finite(f.length, 70), 10, 500); const x = center.x + Math.cos(angle) * length; const y = center.y + Math.sin(angle) * length; return line({ type: "arrow", x1: center.x, y1: center.y, x2: x, y2: y, label: String(f.label ?? "F"), color: String(f.color ?? s.color ?? "#111") }, true); }).join("");
    return `<circle cx="${center.x}" cy="${center.y}" r="${radius}" ${commonStroke(s.color)} fill="${attr(safeColor(s.fill, "none"))}"/>${arrows}`;
  }
  if (fig.figure_type === "coordinate_grid") {
    const step = clamp(finite(s.step, 40), 8, 200); const cx = finite(s.origin_x, w / 2), cy = finite(s.origin_y, h / 2); let out = "";
    for (let x = cx % step; x <= w; x += step) out += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#bbb" stroke-width="1"/>`;
    for (let y = cy % step; y <= h; y += step) out += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#bbb" stroke-width="1"/>`;
    out += `<line x1="0" y1="${cy}" x2="${w}" y2="${cy}" ${commonStroke(s.color)} marker-end="url(#stem-arrow)"/><line x1="${cx}" y1="${h}" x2="${cx}" y2="0" ${commonStroke(s.color)} marker-end="url(#stem-arrow)"/>`;
    return out + label(s.x_label ?? "x", w - 12, cy - 10) + label(s.y_label ?? "y", cx + 14, 16);
  }
  if (fig.figure_type === "circuit") {
    const y = h / 2; return `<path d="M 35 ${y} H 100 V ${y - 45} H 170 V ${y} H 250 V ${y + 45} H 320 V ${y} H ${w - 35}" ${commonStroke(s.color)}/><line x1="155" y1="${y - 65}" x2="155" y2="${y - 25}" ${commonStroke(s.color)}/><line x1="185" y1="${y - 65}" x2="185" y2="${y - 25}" ${commonStroke(s.color)}/>${label(s.battery_label ?? "V", 170, y - 76)}<circle cx="285" cy="${y + 45}" r="18" ${commonStroke(s.color)}/>${label(s.resistor_label ?? "R", 285, y + 50)}`;
  }
  if (fig.figure_type === "wave") {
    const amp = clamp(finite(s.amplitude, 45), 2, h / 2); const cycles = clamp(finite(s.cycles, 2), 0.25, 12); const mid = finite(s.midline, h / 2); const samples = 120; const path = Array.from({ length: samples + 1 }, (_, i) => { const x = 20 + (w - 40) * i / samples; const y = mid - amp * Math.sin(i / samples * Math.PI * 2 * cycles); return `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" ");
    return `<path d="${path}" ${commonStroke(s.color)} />${label(s.label ?? "y", w - 15, mid - amp - 8)}`;
  }
  const raw = Array.isArray(s.elements) ? s.elements : [];
  return raw.slice(0, 200).map((p) => primitiveSvg(p as StemPrimitive)).join("");
}

export function stemFigureSvg(content: Partial<StemFigureContent> & Record<string, unknown>): string {
  const fig = normalizeStemFigure(content);
  const body = presetSvg(fig);
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${attr(fig.altText)}" viewBox="0 0 ${fig.width} ${fig.height}" width="${fig.width}" height="${fig.height}" preserveAspectRatio="xMidYMid meet"><title>${esc(fig.altText)}</title><defs><marker id="stem-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#111"/></marker></defs>${body}</svg>`;
}

export function stemFigureDefaults(type: StemFigureType = "triangle"): StemFigureContent {
  return { figure_type: type, settings: { width: 480, height: 280 }, alt_text: `${type.replace(/_/g, " ")} diagram` };
}
