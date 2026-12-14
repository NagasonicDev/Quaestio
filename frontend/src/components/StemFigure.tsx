import { useMemo } from "react";
import { stemFigureDefaults, stemFigureSvg, normalizeStemFigure, stemFigureTypeOptions } from "../lib/stemFigures.ts";
import { Input } from "./ui/input.tsx";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "./ui/select.tsx";

const SUBJECT_LABELS: Record<string, string> = { legacy: "Legacy", economics: "Economics", mathematics: "Mathematics", physics: "Physics", chemistry: "Chemistry", biology: "Biology" };

export function StemFigure({ content, editable = false, onChange }: {
  content: Record<string, any>;
  editable?: boolean;
  onChange?: (content: Record<string, any>) => void;
}) {
  const figure = useMemo(() => normalizeStemFigure(content), [content]);
  const svg = useMemo(() => stemFigureSvg(content, { mode: "currentColor" }), [content]);
  const options = stemFigureTypeOptions();
  const subjects = [...new Set(options.map((option) => option.subject))];
  const set = (patch: Record<string, unknown>) => onChange?.({ ...content, ...patch, settings: { ...(content.settings ?? {}), ...(patch.settings ?? {}) } });
  return (
    <div className="stem-figure my-2 min-w-0 text-foreground">
      <div className="flex justify-center overflow-x-auto [&>svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      {editable && (
        <div className="mt-2 grid gap-2 rounded-md border border-border bg-surface/50 p-2 sm:grid-cols-[12rem_1fr]">
          <Select value={figure.figure_type} onValueChange={(value) => set({ figure_type: value })}>
            <SelectTrigger aria-label="STEM figure type"><SelectValue /></SelectTrigger>
            <SelectContent>{subjects.map((subject) => (
              <SelectGroup key={subject}>
                <SelectLabel>{SUBJECT_LABELS[subject] ?? subject.charAt(0).toUpperCase() + subject.slice(1)}</SelectLabel>
                {options.filter((option) => option.subject === subject).map((option) => <SelectItem key={option.type} value={option.type}>{option.label}</SelectItem>)}
              </SelectGroup>
            ))}</SelectContent>
          </Select>
          <Input value={content.alt_text ?? figure.altText} onChange={(event) => set({ alt_text: event.target.value })} aria-label="Figure alternative text" placeholder="Figure alternative text" />
        </div>
      )}
      {figure.caption && <p className="mt-1 text-center text-[13px] text-muted-foreground">{figure.caption}</p>}
    </div>
  );
}

export function NewStemFigure({ onChange }: { onChange: (content: Record<string, any>) => void }) {
  return <StemFigure content={stemFigureDefaults()} editable onChange={onChange} />;
}
