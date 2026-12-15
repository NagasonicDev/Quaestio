// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { arrowEl, attr, clamp, commonStroke, finite, hatchSegsCircle, hatchSegsPoly, hatchSegsRect, isShadableFill, label, lineEl, list, point, resolvePaint, strokePaint } from "./shared.ts";
import type { StemFigureRendererDef } from "./registry.ts";

type Settings = Record<string, unknown>;
type Render = (settings: Settings, width: number, height: number, palette: StemFigurePalette) => string;

const fillChunk = (value: unknown, palette: StemFigurePalette): string => {
  if (value == null || String(value) === "") return `fill="none"`;
  if (/^(white|#fff|#ffffff)$/i.test(String(value).trim())) return palette.mode === "print" ? `fill="#ffffff"` : `fill="none"`;
  const paint = resolvePaint(value, palette, "ink", "fill");
  return paint.startsWith("var(") ? `style="fill:${attr(paint)}"` : `fill="${attr(paint)}"`;
};

function primitiveSvg(raw: unknown, palette: StemFigurePalette): string {
  if (!raw || typeof raw !== "object") return "";
  const p = raw as Record<string, unknown>;
  if (p.type === "text") {
    return label(p.text, finite(p.x, 0), finite(p.y, 0), palette, {
      anchor: typeof p.anchor === "string" ? p.anchor : undefined,
      size: p.size,
      color: p.color,
    });
  }
  if (p.type === "line" || p.type === "arrow") {
    const start = point(p.from, { x: finite(p.x1, 0), y: finite(p.y1, 0) });
    const end = point(p.to, { x: finite(p.x2, 0), y: finite(p.y2, 0) });
    const opts = { color: p.color, dashed: p.dashed === true };
    const body = p.type === "arrow" ? arrowEl(start.x, start.y, end.x, end.y, palette, opts) : lineEl(start.x, start.y, end.x, end.y, palette, opts);
    return body + label(p.label, (start.x + end.x) / 2, (start.y + end.y) / 2 - 8, palette);
  }
  const hatch = (segs: Array<[number, number, number, number]>): string =>
    segs.map(([x1, y1, x2, y2]) => lineEl(x1, y1, x2, y2, palette, { width: 1.1, opacity: 0.85 })).join("");
  if (p.type === "circle") {
    const cx = clamp(finite(p.cx, 0), -2000, 3000), cy = clamp(finite(p.cy, 0), -2000, 3000), r = clamp(finite(p.r, 0), 1, 1000);
    const shaded = isShadableFill(palette, p.fill);
    return `<circle cx="${cx}" cy="${cy}" r="${r}" ${shaded ? `fill="none"` : fillChunk(p.fill, palette)} ${commonStroke(p.color, palette)}/>${shaded ? hatch(hatchSegsCircle(cx, cy, r)) : ""}${label(p.label, cx, cy - r - 8, palette)}`;
  }
  if (p.type === "rect") {
    const x = clamp(finite(p.x, 0), -2000, 3000), y = clamp(finite(p.y, 0), -2000, 3000), width = clamp(finite(p.width, 0), 0, 5000), height = clamp(finite(p.height, 0), 0, 5000);
    const shaded = isShadableFill(palette, p.fill);
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" ${shaded ? `fill="none"` : fillChunk(p.fill, palette)} ${commonStroke(p.color, palette)}/>${shaded ? hatch(hatchSegsRect(x, y, width, height)) : ""}${label(p.label, x + width / 2, y - 8, palette)}`;
  }
  if (p.type === "polygon") {
    const points = list(p.points).map((q) => point(q, { x: 0, y: 0 }));
    if (!points.length) return "";
    const shaded = isShadableFill(palette, p.fill);
    return `<polygon points="${points.map((q) => `${q.x},${q.y}`).join(" ")}" ${shaded ? `fill="none"` : fillChunk(p.fill, palette)} ${commonStroke(p.color, palette)}/>${shaded ? hatch(hatchSegsPoly(points)) : ""}${label(p.label, points[0].x, points[0].y - 8, palette)}`;
  }
  return "";
}

const triangle: Render = (s, w, h, palette) => {
  const a = point(s.a, { x: 80, y: h - 45 }), b = point(s.b, { x: w - 70, y: h - 45 }), c = point(s.c, { x: w / 2, y: 40 });
  return `<polygon points="${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y}" fill="none" ${commonStroke(s.color, palette)} />${label(s.a_label ?? "A", a.x - 12, a.y + 22, palette)}${label(s.b_label ?? "B", b.x + 12, b.y + 22, palette)}${label(s.c_label ?? "C", c.x, c.y - 10, palette)}${label(s.side_label, (a.x + b.x) / 2, a.y + 26, palette)}${label(s.angle_label, c.x, c.y + 34, palette)}`;
};

const vector: Render = (s, w, h, palette) => {
  const o = point(s.origin, { x: 80, y: h - 60 }), v = point(s.vector, { x: w - 90, y: 70 });
  return `${arrowEl(o.x, o.y, v.x, v.y, palette, { color: s.color })}${label(s.label ?? "v", (o.x + v.x) / 2 + 10, (o.y + v.y) / 2 - 10, palette)}${s.origin_label ? label(s.origin_label, o.x - 12, o.y + 20, palette) : ""}`;
};

const freeBody: Render = (s, w, h, palette) => {
  const center = point(s.center, { x: w / 2, y: h / 2 });
  const radius = clamp(finite(s.radius, 34), 10, 160);
  const forces = Array.isArray(s.forces) ? s.forces.slice(0, 16) : [{ angle: -90, length: 90, label: "N" }, { angle: 30, length: 80, label: "mg" }, { angle: 180, length: 60, label: "f" }];
  const arrows = forces.map((raw) => {
    const f = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const angle = finite(f.angle, 0) * Math.PI / 180;
    const length = clamp(finite(f.length, 70), 10, 500);
    const x = center.x + Math.cos(angle) * length, y = center.y + Math.sin(angle) * length;
    const color = f.color ?? s.color;
    return `${arrowEl(center.x, center.y, x, y, palette, { color })}${label(f.label ?? "F", (center.x + x) / 2, (center.y + y) / 2 - 8, palette)}`;
  }).join("");
  const shaded = isShadableFill(palette, s.fill);
  const hatch = shaded ? hatchSegsCircle(center.x, center.y, radius).map(([x1, y1, x2, y2]) => lineEl(x1, y1, x2, y2, palette, { width: 1.1, opacity: 0.85 })).join("") : "";
  return `<circle cx="${center.x}" cy="${center.y}" r="${radius}" ${shaded ? `fill="none"` : fillChunk(s.fill, palette)} ${commonStroke(s.color, palette)}/>${hatch}${arrows}`;
};

const coordinateGrid: Render = (s, w, h, palette) => {
  const step = clamp(finite(s.step, 40), 8, 200);
  const cx = finite(s.origin_x, w / 2), cy = finite(s.origin_y, h / 2);
  const muted = strokePaint(palette, "muted");
  const gridStroke = muted.startsWith("var(") ? `style="stroke:${attr(muted)}"` : `stroke="${attr(muted)}"`;
  let out = "";
  for (let x = cx % step; x <= w; x += step) out += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" ${gridStroke} stroke-width="1" opacity="0.3"/>`;
  for (let y = cy % step; y <= h; y += step) out += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" ${gridStroke} stroke-width="1" opacity="0.3"/>`;
  out += `${arrowEl(0, cy, w, cy, palette, { color: s.color })}${arrowEl(cx, h, cx, 0, palette, { color: s.color })}`;
  return out + label(s.x_label ?? "x", w - 12, cy - 10, palette) + label(s.y_label ?? "y", cx + 14, 16, palette);
};

const circuit: Render = (s, w, h, palette) => {
  const y = h / 2;
  return `<path d="M 35 ${y} H 100 V ${y - 45} H 170 V ${y} H 250 V ${y + 45} H 320 V ${y} H ${w - 35}" fill="none" ${commonStroke(s.color, palette)}/><line x1="155" y1="${y - 65}" x2="155" y2="${y - 25}" fill="none" ${commonStroke(s.color, palette)}/><line x1="185" y1="${y - 65}" x2="185" y2="${y - 25}" fill="none" ${commonStroke(s.color, palette)}/>${label(s.battery_label ?? "V", 170, y - 76, palette)}<circle cx="285" cy="${y + 45}" r="18" fill="none" ${commonStroke(s.color, palette)}/>${label(s.resistor_label ?? "R", 285, y + 50, palette)}`;
};

const wave: Render = (s, w, h, palette) => {
  const amp = clamp(finite(s.amplitude, 45), 2, h / 2);
  const cycles = clamp(finite(s.cycles, 2), 0.25, 12);
  const mid = finite(s.midline, h / 2);
  const samples = 120;
  const path = Array.from({ length: samples + 1 }, (_, i) => {
    const x = 20 + (w - 40) * i / samples;
    const y = mid - amp * Math.sin(i / samples * Math.PI * 2 * cycles);
    return `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  return `<path d="${path}" fill="none" ${commonStroke(s.color, palette)} />${label(s.label ?? "y", w - 15, mid - amp - 8, palette)}`;
};

const custom: Render = (s, _w, _h, palette) => list(s.elements, 200).map((p) => primitiveSvg(p, palette)).join("");

export const LEGACY_FIGURES: StemFigureRendererDef[] = [
  { type: "triangle", subject: "legacy", label: "Triangle", defaults: {}, render: triangle },
  { type: "vector", subject: "legacy", label: "Vector", defaults: {}, render: vector },
  { type: "free_body", subject: "legacy", label: "Free Body", defaults: {}, render: freeBody },
  { type: "coordinate_grid", subject: "legacy", label: "Coordinate Grid", defaults: {}, render: coordinateGrid },
  { type: "circuit", subject: "legacy", label: "Circuit", defaults: {}, render: circuit },
  { type: "wave", subject: "legacy", label: "Wave", defaults: {}, render: wave },
  { type: "custom", subject: "legacy", label: "Custom", defaults: {}, render: custom },
];
