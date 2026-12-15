// Ported from teacherdotdev/stem-figures (Apache-2.0); see stemFigures/UPSTREAM_NOTICE.md
import { STEM_FIGURE_REGISTRY, stemFigureTypeOptions } from "./stemFigures/registry.ts";
import { stemFigurePalette } from "./stemFigures/palette.ts";
import type { StemFigurePalette, StemPaletteMode } from "./stemFigures/palette.ts";
import { attr, clamp, esc, finite } from "./stemFigures/shared.ts";

export { stemFigureTypeOptions };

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
  figure_type: StemFigureType | string;
  width: number;
  height: number;
  settings: Record<string, unknown>;
  altText: string;
  caption: string;
}

export interface StemFigureSvgOptions {
  mode?: StemPaletteMode;
  palette?: Partial<StemFigurePalette>;
}

const registryDef = (type: string) =>
  Object.prototype.hasOwnProperty.call(STEM_FIGURE_REGISTRY, type) ? STEM_FIGURE_REGISTRY[type] : undefined;

export function isStemFigureContent(content: Record<string, unknown> | undefined): content is StemFigureContent {
  return !!content && typeof content.figure_type === "string" && registryDef(content.figure_type) !== undefined;
}

export function normalizeStemFigure(content: Partial<StemFigureContent> & Record<string, unknown>): NormalizedStemFigure {
  const def = typeof content.figure_type === "string" ? registryDef(content.figure_type) : undefined;
  const type = (def?.type ?? "custom") as StemFigureType | string;
  const raw = content.settings && typeof content.settings === "object" ? content.settings as Record<string, unknown> : {};
  const width = clamp(Math.round(finite(raw.width, def?.width ?? 480)), 120, 1600);
  const height = clamp(Math.round(finite(raw.height, def?.height ?? 280)), 80, 1200);
  return {
    figure_type: type,
    width,
    height,
    settings: { ...raw, width, height },
    altText: String(content.alt_text ?? `${type.replace(/_/g, " ")} diagram`).slice(0, 240),
    caption: String(content.caption ?? "").slice(0, 240),
  };
}

export function stemFigureSvg(content: Partial<StemFigureContent> & Record<string, unknown>, opts: StemFigureSvgOptions = {}): string {
  const fig = normalizeStemFigure(content);
  const palette = stemFigurePalette(opts.mode ?? "print", { ...opts.palette, shaded: opts.palette?.shaded ?? fig.settings.shaded === true });
  const def = registryDef(fig.figure_type) ?? registryDef("custom");
  const body = def ? def.render(fig.settings, fig.width, fig.height, palette) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${attr(fig.altText)}" viewBox="0 0 ${fig.width} ${fig.height}" width="${fig.width}" height="${fig.height}" preserveAspectRatio="xMidYMid meet"><title>${esc(fig.altText)}</title>${body}</svg>`;
}

export function stemFigureDefaults(type: string = "triangle"): StemFigureContent {
  const def = registryDef(type) ?? registryDef("triangle");
  if (!def) return { figure_type: "triangle", settings: { width: 480, height: 280 }, alt_text: "triangle diagram" };
  return {
    figure_type: def.type,
    settings: { ...def.defaults, width: def.width ?? 480, height: def.height ?? 280 },
    alt_text: `${def.type.replace(/_/g, " ")} diagram`,
  };
}
