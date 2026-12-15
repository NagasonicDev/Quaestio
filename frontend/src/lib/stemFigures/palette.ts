// Theme palette for stem figures; see docs/superpowers/specs/2026-12-14-stem-figures-library-design.md
export type StemPaletteMode = "currentColor" | "print";

export interface StemFigurePalette {
  mode: StemPaletteMode;
  ink: string;
  muted: string;
  accent: string;
  categorical: string[];
  // settings.shaded: solid shape fills render as spaced diagonal lines instead.
  shaded: boolean;
}

export const STEM_PRINT_INK = "#000000";
export const STEM_CATEGORICAL_LIGHT = ["#5b4a8a", "#1f7a6d", "#b45309", "#5c7a3a", "#9d4e6e", "#38618c"];
export const STEM_CATEGORICAL_DARK = ["#a78bca", "#5ec2b0", "#e8a04c", "#a3c47a", "#e08bb0", "#7ba7d9"];

export function stemFigurePalette(mode: StemPaletteMode = "print", overrides?: Partial<StemFigurePalette>): StemFigurePalette {
  const base: StemFigurePalette =
    mode === "currentColor"
      ? {
          mode,
          ink: "currentColor",
          muted: "currentColor",
          accent: "var(--primary)",
          categorical: [1, 2, 3, 4, 5, 6].map((n) => `var(--stem-cat-${n})`),
          shaded: false,
        }
      : {
          mode,
          ink: STEM_PRINT_INK,
          muted: STEM_PRINT_INK,
          accent: STEM_PRINT_INK,
          categorical: [STEM_PRINT_INK, STEM_PRINT_INK, STEM_PRINT_INK, STEM_PRINT_INK, STEM_PRINT_INK, STEM_PRINT_INK],
          shaded: false,
        };
  return { ...base, ...overrides };
}
