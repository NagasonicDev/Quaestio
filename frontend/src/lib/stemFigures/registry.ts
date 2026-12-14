// Ported from teacherdotdev/stem-figures (Apache-2.0); see UPSTREAM_NOTICE.md
import type { StemFigurePalette } from "./palette.ts";
import { LEGACY_FIGURES } from "./legacy.ts";
import { ECONOMICS_FIGURES } from "./economics.ts";
import { MATHEMATICS_CORE_FIGURES } from "./mathematicsCore.ts";
import { MATHEMATICS_GEOMETRY_FIGURES } from "./mathematicsGeometry.ts";
import { MATHEMATICS_STATS_FIGURES } from "./mathematicsStats.ts";
import { MATHEMATICS_SHAPES_EDITORS_FIGURES } from "./mathematicsShapesEditors.ts";
import { PHYSICS_FIGURES } from "./physics.ts";
import { CHEMISTRY_INSTRUMENTS_FIGURES } from "./chemistryInstruments.ts";
import { CHEMISTRY_GRAPHS_FIGURES } from "./chemistryGraphs.ts";
import { CHEMISTRY_STRUCTURES_FIGURES } from "./chemistryStructures.ts";
import { BIOLOGY_FIGURES } from "./biology.ts";

export type StemFigureSubject = "legacy" | "economics" | "mathematics" | "physics" | "chemistry" | "biology";

export interface StemFigureRendererDef {
  type: string;
  subject: StemFigureSubject;
  label: string;
  defaults: Record<string, unknown>;
  width?: number;
  height?: number;
  render: (settings: Record<string, unknown>, width: number, height: number, palette: StemFigurePalette) => string;
}

const SUBJECT_ORDER: StemFigureSubject[] = ["legacy", "economics", "mathematics", "physics", "chemistry", "biology"];

const PRIMARY_FIGURES: StemFigureRendererDef[] = [
  ...LEGACY_FIGURES,
  ...ECONOMICS_FIGURES,
  ...MATHEMATICS_CORE_FIGURES,
  ...MATHEMATICS_GEOMETRY_FIGURES,
  ...MATHEMATICS_STATS_FIGURES,
  ...MATHEMATICS_SHAPES_EDITORS_FIGURES,
  ...PHYSICS_FIGURES,
  ...CHEMISTRY_INSTRUMENTS_FIGURES,
  ...CHEMISTRY_GRAPHS_FIGURES,
  ...CHEMISTRY_STRUCTURES_FIGURES,
  ...BIOLOGY_FIGURES,
];

export const STEM_FIGURE_REGISTRY: Record<string, StemFigureRendererDef> = {};
for (const def of PRIMARY_FIGURES) {
  if (STEM_FIGURE_REGISTRY[def.type]) throw new Error(`duplicate stem figure type: ${def.type}`);
  STEM_FIGURE_REGISTRY[def.type] = def;
}

// Upstream catalogue "alsoOn" borrowings: the same generator listed under a
// second subject. Each becomes a separate prefixed type sharing the source
// renderer's defaults and render function.
const ALIASES: Array<{ source: string; type: string; subject: StemFigureSubject }> = [
  { source: "mathematics_coordinate_grid", type: "physics_coordinate_grid", subject: "physics" },
  { source: "physics_vector_diagram", type: "mathematics_vector_diagram", subject: "mathematics" },
  { source: "physics_spring_scale", type: "chemistry_spring_scale", subject: "chemistry" },
  { source: "chemistry_temperature_reading", type: "physics_temperature_reading", subject: "physics" },
  { source: "chemistry_ph_reading", type: "biology_ph_reading", subject: "biology" },
  { source: "chemistry_potential_energy_diagram", type: "biology_potential_energy_diagram", subject: "biology" },
  { source: "chemistry_nuclide_notation", type: "physics_nuclide_notation", subject: "physics" },
  { source: "chemistry_half_life_graph", type: "physics_half_life_graph", subject: "physics" },
  { source: "mathematics_bar_graph", type: "biology_bar_graph", subject: "biology" },
  { source: "mathematics_histogram", type: "biology_histogram", subject: "biology" },
];
for (const alias of ALIASES) {
  const source = STEM_FIGURE_REGISTRY[alias.source];
  if (!source) throw new Error(`stem figure alias source missing: ${alias.source}`);
  if (STEM_FIGURE_REGISTRY[alias.type]) throw new Error(`duplicate stem figure type: ${alias.type}`);
  STEM_FIGURE_REGISTRY[alias.type] = { ...source, type: alias.type, subject: alias.subject };
}

export function stemFigureTypeOptions(): Array<{ type: string; label: string; subject: StemFigureSubject }> {
  return Object.values(STEM_FIGURE_REGISTRY)
    .sort((a, b) => SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject))
    .map((def) => ({ type: def.type, label: def.label, subject: def.subject }));
}
