import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Plus, Trash2 } from "lucide-react";
import { InlineMath, BlockMath } from "react-katex";
if (typeof window !== "undefined") void import("katex/dist/katex.min.css");
import type { BlockType } from "../api/types.ts";
import { api, assetUrl } from "../api/client.ts";
import { ensureAssetUrl } from "../lib/assets.ts";
import { pdfToImageBlocks } from "../lib/pdf.ts";
import { Field, Meta, Panel, PanelHead } from "./system.tsx";
import { Button } from "./ui/button.tsx";
import { notify } from "../lib/notifications.ts";
import { Checkbox } from "./ui/checkbox.tsx";
import { Input } from "./ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select.tsx";
import { Textarea } from "./ui/textarea.tsx";
import { MathText, normalizeEquationLatex } from "./MathText.tsx";
import { FunctionGraphPreview } from "./FunctionGraphPreview.tsx";
import { StemFigure } from "./StemFigure.tsx";
import { DEFAULT_FUNCTION_GRAPH } from "../lib/functionGraph.ts";

export interface EditableBlock {
  tempId: string;
  block_type: BlockType;
  content: Record<string, any>;
}

const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  text: "Text",
  heading: "Heading",
  equation: "Equation",
  image: "Image",
  diagram: "Diagram",
  graph: "Graph",
  function: "Function",
  table: "Table",
  list: "List",
  code: "Code",
  answer_area: "Answer space",
  page_break: "Page break",
};

let counter = 0;
function newTempId() {
  counter += 1;
  return `tmp_${Date.now()}_${counter}`;
}

export function emptyBlock(type: BlockType): EditableBlock {
  const defaults: Record<BlockType, Record<string, any>> = {
    text: { text: "" },
    heading: { text: "", level: 3 },
    equation: { latex: "", display: true },
    image: { asset_path: "", alt_text: "", caption: "" },
    diagram: { figure_type: "triangle", settings: { width: 480, height: 280 }, alt_text: "Triangle diagram", caption: "" },
    graph: { asset_path: "", alt_text: "", caption: "" },
    function: { expression: DEFAULT_FUNCTION_GRAPH.expression, x_min: DEFAULT_FUNCTION_GRAPH.xMin, x_max: DEFAULT_FUNCTION_GRAPH.xMax, y_min: DEFAULT_FUNCTION_GRAPH.yMin, y_max: DEFAULT_FUNCTION_GRAPH.yMax, x_label: DEFAULT_FUNCTION_GRAPH.xLabel, y_label: DEFAULT_FUNCTION_GRAPH.yLabel, caption: "" },
    table: { columns: ["", ""], rows: [["", ""]] },
    list: { ordered: false, items: [""] },
    code: { language: "", code: "" },
    answer_area: { lines: 3 },
    page_break: {},
  };
  return { tempId: newTempId(), block_type: type, content: defaults[type] };
}

export function blocksToPayload(blocks: EditableBlock[]) {
  return blocks.map((b) => ({ block_type: b.block_type, content: b.content }));
}

function AutoResizeTextarea({ value, onChange, ...props }: React.ComponentProps<typeof Textarea>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  return <Textarea {...props} ref={ref} value={value} onChange={onChange} />;
}

interface BlockEditorProps {
  label: string;
  blocks: EditableBlock[];
  onChange: (blocks: EditableBlock[]) => void;
  note?: string;
}

export function BlockEditor({ label, blocks, onChange, note }: BlockEditorProps) {
  const [addType, setAddType] = useState<BlockType>("text");
  const [pdfUploading, setPdfUploading] = useState(false);
  const pdfInput = useRef<HTMLInputElement>(null);

  function update(tempId: string, content: Record<string, any>) {
    onChange(blocks.map((b) => (b.tempId === tempId ? { ...b, content } : b)));
  }
  function remove(tempId: string) {
    onChange(blocks.filter((b) => b.tempId !== tempId));
  }
  function move(tempId: string, dir: -1 | 1) {
    const i = blocks.findIndex((b) => b.tempId === tempId);
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }
  function add() {
    onChange([...blocks, emptyBlock(addType)]);
  }
  function insert(index: number) {
    onChange([...blocks.slice(0, index), emptyBlock(addType), ...blocks.slice(index)]);
  }

  async function addPdf(file: File | null) {
    if (!file) return;
    setPdfUploading(true);
    try {
      const pages = await pdfToImageBlocks(file);
      onChange([
        ...blocks,
        ...pages.map((page) => ({ tempId: newTempId(), block_type: page.block_type, content: page.content })),
      ]);
    } catch (err) {
      notify("Could not attach PDF", "error", err instanceof Error ? err.message : "PDF upload failed.");
    } finally {
      setPdfUploading(false);
    }
  }

  function insertionControl(index: number, label: string) {
    return (
      <div className="group relative -my-1 flex h-3 items-center justify-center focus-within:h-10 hover:h-10">
        <div className="absolute z-10 flex items-center gap-1 rounded-md border border-border bg-background p-1 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <Select value={addType} onValueChange={(v) => setAddType(v as BlockType)}>
            <SelectTrigger aria-label={`Block type to insert ${label}`} className="h-7 w-32 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(BLOCK_TYPE_LABELS) as BlockType[]).map((t) => (
                <SelectItem key={t} value={t}>{BLOCK_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" size="sm" className="h-7 px-2" onClick={() => insert(index)} aria-label={`Insert block ${label}`}>
            <Plus />
            Insert
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Panel>
      <PanelHead
        title={label}
        note={note}
      />
      <div className="p-4">
        {blocks.length === 0 && (
          <p className="text-xs italic text-muted-foreground">
            No content yet. Add a block below, or attach a PDF of the question.
          </p>
        )}
        {blocks.length > 0 && insertionControl(0, "before the first block")}
        {blocks.map((block, i) => (
          <div key={block.tempId}>
            <div className="rounded-lg border border-border bg-surface/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <Meta>{block.block_type.replace(/_/g, " ")}</Meta>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(block.tempId, -1)}
                    className="h-7 w-7" title="Move up" aria-label="Move block up">
                    <ArrowUp />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" disabled={i === blocks.length - 1} onClick={() => move(block.tempId, 1)}
                    className="h-7 w-7" title="Move down" aria-label="Move block down">
                    <ArrowDown />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(block.tempId)}
                    className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive" title="Remove block" aria-label="Remove block">
                    <Trash2 />
                  </Button>
                </div>
              </div>
              <BlockFields block={block} onChange={(c) => update(block.tempId, c)} />
            </div>
            {insertionControl(i + 1, `after ${block.block_type.replace(/_/g, " ")}`)}
          </div>
        ))}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5 border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={pdfUploading}
            disabled={pdfUploading}
            disabledReason="Wait for the current PDF to finish."
            onClick={() => pdfInput.current?.click()}
          >
            <FileText /> Attach PDF
          </Button>
          <input
            ref={pdfInput}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              void addPdf(e.target.files?.[0] ?? null);
              e.currentTarget.value = "";
            }}
          />
          <Select value={addType} onValueChange={(v) => setAddType(v as BlockType)}>
            <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.keys(BLOCK_TYPE_LABELS) as BlockType[]).map((t) => (
                <SelectItem key={t} value={t}>{BLOCK_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" size="sm" onClick={add}><Plus />Add block</Button>
        </div>
      </div>
    </Panel>
  );
}

function ImageBlockFields({ content, onChange }: { content: Record<string, any>; onChange: (patch: Record<string, any>) => void }) {
  const [uploading, setUploading] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(() => assetUrl(content.asset_path ?? ""));
  useEffect(() => {
    let active = true;
    const assetPath = content.asset_path ?? "";
    void ensureAssetUrl(assetPath).then((url) => {
      if (active) setPreviewSrc(url || assetUrl(assetPath));
    });
    return () => { active = false; };
  }, [content.asset_path]);

  async function handleFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadAsset(file);
      onChange({ asset_path: res.asset_path });
    } catch (err) {
      notify("Image upload failed", "error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      {content.asset_path ? (
        <div className="flex items-start gap-2">
          <img
            src={previewSrc}
            alt={content.alt_text ?? ""}
            className="max-h-48 rounded-md border border-border"
          />
          <label className="cursor-pointer text-xs font-medium text-primary hover:underline">
            Replace image
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center rounded-md border border-dashed border-border px-3 py-5 text-sm text-muted-foreground hover:bg-surface">
          {uploading ? "Uploading…" : "Click to upload an image"}
          <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
        </label>
      )}
      <Field label="Alt text (for accessibility)">
        <Input value={content.alt_text ?? ""} onChange={(e) => onChange({ alt_text: e.target.value })} placeholder="Describe the image for screen readers" />
      </Field>
      <Field label="Caption (optional)">
        <Input value={content.caption ?? ""} onChange={(e) => onChange({ caption: e.target.value })} />
      </Field>
    </div>
  );
}

function BlockFields({ block, onChange }: { block: EditableBlock; onChange: (content: Record<string, any>) => void }) {
  const c = block.content;
  const set = (patch: Record<string, any>) => onChange({ ...c, ...patch });

  switch (block.block_type) {
    case "text":
      return (
        <div className="space-y-2">
          <AutoResizeTextarea
            value={c.text ?? ""}
            onChange={(e) => set({ text: e.target.value })}
            rows={3}
            placeholder="Question text…"
          />
          {String(c.text ?? "").trim() && (
            <div className="rounded-md bg-muted/60 px-3 py-2 text-sm" aria-live="polite">
              <MathText text={String(c.text ?? "")} />
            </div>
          )}
        </div>
      );

    case "heading":
      return (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_90px]">
          <Field label="Heading text">
            <Input value={c.text ?? ""} onChange={(e) => set({ text: e.target.value })} />
          </Field>
          <Field label="Level">
            <Input type="number" min={1} max={6} value={c.level ?? 3} onChange={(e) => set({ level: Number(e.target.value) })} />
          </Field>
        </div>
      );

    case "equation":
      return (
        <div className="space-y-2">
          <Field label="Equation">
            <Input
              value={c.latex ?? ""}
              onChange={(e) => set({ latex: e.target.value })}
              className="font-mono"
              placeholder="$x^2 - 5x + 6 = 0$ or 5 × 10^3"
            />
          </Field>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Checkbox checked={c.display ?? true} onCheckedChange={(v) => set({ display: v === true })} />
            Display (block) equation
          </label>
          {c.latex && (
            <div className="rounded-md bg-muted/60 px-3 py-2 text-sm">
              {c.display ? <BlockMath math={normalizeEquationLatex(String(c.latex ?? ""))} errorColor="#b3261e" /> : <InlineMath math={normalizeEquationLatex(String(c.latex ?? ""))} errorColor="#b3261e" />}
            </div>
          )}
        </div>
      );

    case "image":
    case "graph":
      return <ImageBlockFields content={c} onChange={set} />;

    case "diagram":
      return c.figure_type ? (
        <div className="space-y-2">
          <StemFigure content={c} editable onChange={onChange} />
          <Field label="Caption (optional)">
            <Input value={c.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} />
          </Field>
        </div>
      ) : <ImageBlockFields content={c} onChange={set} />;

    case "function":
      return (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="label">Function of x</span>
            <Input value={c.expression ?? ""} onChange={(e) => set({ expression: e.target.value })} className="font-mono" placeholder="x(x - 2)" />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([["x_min", "x minimum"], ["x_max", "x maximum"], ["y_min", "y minimum"], ["y_max", "y maximum"]] as const).map(([key, label]) => (
              <label key={key} className="space-y-1"><span className="label">{label}</span><Input type="number" value={c[key] ?? ""} onChange={(e) => set({ [key]: Number(e.target.value) })} /></label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="label">Horizontal axis label</span><Input value={c.x_label ?? "x"} onChange={(e) => set({ x_label: e.target.value })} /></label>
            <label className="space-y-1"><span className="label">Vertical axis label</span><Input value={c.y_label ?? "y"} onChange={(e) => set({ y_label: e.target.value })} /></label>
          </div>
          <div className="overflow-x-auto rounded-md border border-border bg-white p-1"><FunctionGraphPreview content={c} className="min-w-[480px]" /></div>
          <Field label="Caption (optional)">
            <Input value={c.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} />
          </Field>
        </div>
      );

    case "table": {
      const columns: string[] = c.columns ?? [];
      const rows: string[][] = c.rows ?? [];
      return (
        <div className="space-y-2">
          <div>
            <p className="label mb-1.5">Columns (comma-separated)</p>
            <Input
              value={columns.join(", ")}
              onChange={(e) => set({ columns: e.target.value.split(",").map((s) => s.trim()) })}
            />
          </div>
          <div>
            <p className="label mb-1.5">Rows (one per line, cells comma-separated)</p>
            <Textarea
              value={rows.map((r) => r.join(", ")).join("\n")}
              onChange={(e) => set({ rows: e.target.value.split("\n").map((line) => line.split(",").map((s) => s.trim())) })}
              rows={3}
            />
          </div>
        </div>
      );
    }

    case "list":
      return (
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Checkbox checked={c.ordered ?? false} onCheckedChange={(v) => set({ ordered: v === true })} />
            Ordered list
          </label>
          <Field label="List items (one per line)">
            <Textarea
              value={(c.items ?? []).join("\n")}
              onChange={(e) => set({ items: e.target.value.split("\n") })}
              rows={3}
            />
          </Field>
        </div>
      );

    case "code":
      return (
        <div className="space-y-2">
          <Field label="Language (optional)">
            <Input value={c.language ?? ""} onChange={(e) => set({ language: e.target.value })} placeholder="e.g. python" />
          </Field>
          <Field label="Code">
            <Textarea value={c.code ?? ""} onChange={(e) => set({ code: e.target.value })} rows={3} className="font-mono" />
          </Field>
        </div>
      );

    case "answer_area":
      return (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Lines of space:</span>
          <Input type="number" min={1} value={c.lines ?? 3} onChange={(e) => set({ lines: Number(e.target.value) })}
            className="h-8 w-20" />
        </div>
      );

    case "page_break":
      return <p className="text-xs italic text-muted-foreground">No fields — inserts a page break.</p>;

    default:
      return null;
  }
}
