# Task 3 report — select.tsx wrappers + StemFigure grouping

## Changes

### `frontend/src/components/ui/select.tsx`
- Added `SelectGroup` as a direct alias (`const SelectGroup = SelectPrimitive.Group;`), mirroring the existing `Select`/`SelectValue` aliases at the top of the file. Radix `Group` takes no styling of its own in neighbouring shadcn-style wrappers, so no `forwardRef`/`cn` wrapper was added.
- Added `SelectLabel` as a `React.forwardRef` wrapper (same pattern as `SelectItem`/`SelectTrigger`), rendering `SelectPrimitive.Label` with `cn("px-2 py-1.5 text-sm font-semibold", className)` — aligned with `SelectItem`'s `py-1.5 pl-2 pr-8` in this file. `displayName` set from the primitive, as with the other wrappers.
- Both inserted between `SelectContent` and `SelectItem`; export list now also exports `SelectGroup` and `SelectLabel`.

### `frontend/src/components/StemFigure.tsx`
- Removed the local `TYPES` array and the now-unused `StemFigureType` type import (it was only used by `TYPES`).
- Imported `stemFigureTypeOptions` from `../lib/stemFigures.ts` (merged into the existing import line from that module) and select import line now also imports `SelectGroup`/`SelectLabel` from `./ui/select.tsx`.
- Added module-level `SUBJECT_LABELS` map: legacy→Legacy, economics→Economics, mathematics→Mathematics, physics→Physics, chemistry→Chemistry, biology→Biology.
- In the component: `const options = stemFigureTypeOptions();` and `const subjects = [...new Set(options.map((option) => option.subject))];` — `Set` preserves first-appearance order, so groups follow the order returned by `stemFigureTypeOptions()` (legacy, economics, mathematics, physics, chemistry, biology).
- Replaced the flat `SelectItem` list with one `SelectGroup` per subject present; `SelectLabel` text is `SUBJECT_LABELS[subject] ?? <capitalised subject>` (fallback capitalises the first character). Items use `value={option.type}` and text `option.label`.
- Preview: `const svg = useMemo(() => stemFigureSvg(content, { mode: "currentColor" }), [content]);`
- Wrapper div className is now `"stem-figure my-2 min-w-0 text-foreground"`.
- Unchanged: alt-text `Input`, caption rendering, `set` helper, `NewStemFigure`, and `Select` behaviour (`value={figure.figure_type}`, `onValueChange` → `set({ figure_type: value })`).

## Unexpected / notes on select.tsx
- The task text said the primitive is imported from `radix-ui/react-select`; the file actually imports `* as SelectPrimitive from "@radix-ui/react-select"`. The existing import was left untouched and the new wrappers use that alias. Verified against the installed package types (`frontend/node_modules/@radix-ui/react-select/dist/*.d.ts`): it exports `SelectGroup as Group` and `SelectLabel as Label`, both extending `PrimitiveDivProps` (accept `children`/`className`), so the wrappers type-check against the real API by inspection.
- No other surprises: no existing `SelectGroup`/`SelectLabel`, and no other file needed changes (only the two target files were edited).

## Verification / risks
- Per instructions, `npm run build`/`tsc` were NOT run: `stemFigureTypeOptions` and the `stemFigureSvg` `mode` option land in a later task, so the project intentionally does not compile yet. Both new call sites assume the stated contract exactly (function returning `Array<{ type: string; label: string; subject: string }>`, second arg `{ mode: "currentColor" }`).
- `options`/`subjects` are computed on every render of `StemFigure`, including non-editable renders where the select is not shown. This is a cheap static-list call plus a `Set` construction; if the later facade makes `stemFigureTypeOptions()` expensive, gate it behind `editable` then.
- If a `figure_type` value is not present in `options`, the select keeps its previous behaviour (no matching item) — unchanged from before, per spec.
