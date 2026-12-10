import {
  AlignmentType,
  BorderStyle,
  ShadingType,
  Document,
  Footer,
  ImageRun,
  LevelFormat,
  OnOffElement,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  RunProperties,
  Tab,
  TabStopType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertInchesToTwip,
  type ParagraphChild,
} from "docx";
import type { ContentBlock, Question } from "../api/types.ts";
import { contentOf, formatMarks, formatSourceBracket, marksLabel, solutionSlots, tableCellText, tableColumnAligns, tableColumnWidths, tableRows } from "./criteria.ts";
import { inlineMathImageId, resolveEquations, resolveImages, yieldToUi, type ResolvedImage } from "./resolvers.ts";
import { latexToPlain, splitRichTokens } from "./mathText.ts";
import { logTiming } from "./timing.ts";
import { isStemFigureContent, normalizeStemFigure, stemFigureSvg } from "./stemFigures.ts";
import { DEFAULT_EXAM_PROFILE, type ExamProfile } from "./examProfile.ts";
import {
  EXAM,
  answerLinesForMarks,
  buildExamPaperPlan,
  formatMcOption,
  generalInstructionsLines,
  isMcOptionLine,
  mcqOptionBlocks,
  sectionOpeningLines,
  sectionOverviewLines,
} from "./examLayout.ts";

const GRAY = "6B6B64";
const RULE_COLOR = "999999";

const ptH = (pt: number) => pt * 2;
const inches = (n: number) => convertInchesToTwip(n);
/** A4 */
const PAGE_W_IN = 8.27;
const PAGE_H_IN = 11.69;
const MARGIN_IN = 0.75;
const MARKS_TAB_IN = 6.77;

export interface DocSection {
  label: string | null;
  questions: Question[];
}

export interface DocStimulusItem {
  stimulus: import("../api/types.ts").StimulusWithContent;
  questionNumbers: number[];
}

export interface DocOptions {
  title: string;
  courseName: string;
  achievedMarks: number;
  sections: DocSection[];
  /** Exam policy for the cover and timings; defaults to the NESA HSC profile. */
  profile?: ExamProfile;
  resolvedImages?: Map<string, ResolvedImage>;
  stimuli?: DocStimulusItem[];
  onQuestionProgress?: (completed: number, total: number) => void;
}

function runProps(opts: {
  text: string;
  bold?: boolean;
  italics?: boolean;
  color?: string;
  sizePt?: number;
    font?: string;
}): TextRun {
  return new TextRun({
    text: opts.text,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color,
    size: opts.sizePt !== undefined ? ptH(opts.sizePt) : ptH(EXAM.font.bodyPt),
    font: { name: opts.font ?? EXAM.font.family },
  });
}

function borderBottom(color = RULE_COLOR, size = 6, space = 1) {
  return { style: BorderStyle.SINGLE, size, space, color };
}

function tableGridBorders() {
  const all = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  return {
    top: all,
    bottom: all,
    left: all,
    right: all,
    insideHorizontal: all,
    insideVertical: all,
  };
}

function imageRun(img: ResolvedImage): ImageRun {
  const ext = (img.mime.split("/")[1] ?? "png").replace("jpeg", "jpg");
  const type = (ext === "png" || ext === "jpg" || ext === "gif" ? ext : "png") as
    | "png"
    | "jpg"
    | "gif";
  return new ImageRun({
    type,
    data: img.data,
    transformation: { width: img.widthPx, height: img.heightPx },
  });
}

function stemSvgRun(content: Record<string, any>): ImageRun {
  const figure = normalizeStemFigure(content);
  const fallback = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 8, 215, 99, 248, 207, 192, 240, 31, 0, 5, 0, 1, 255, 137, 153, 61, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
  return new ImageRun({
    type: "svg",
    data: new TextEncoder().encode(stemFigureSvg(content)),
    fallback: { type: "png", data: fallback },
    transformation: { width: figure.width, height: figure.height },
  });
}

function inlineMathRun(img: ResolvedImage): ImageRun {
  const run = imageRun(img) as ImageRun & { root?: unknown[] };
  // Inline images default to resting on the text baseline, which raises their
  // painted glyph baseline above the surrounding text. Shift the run down by an
  // approximate KaTeX descent delta so the equation's own baseline lines up.
  try {
    if (Array.isArray(run.root)) run.root[0] = new RunProperties({ position: `-${Math.max(1, Math.round(img.heightPx * 0.2 * 0.75))}pt` } );
  } catch {
    // Keep the image intact if the library's XML shape changes.
  }
  return run;
}

function inlineRuns(blockId: string, text: string, images: Map<string, ResolvedImage>, index: { value: number }): ParagraphChild[] {
  const children: ParagraphChild[] = [];
  for (const token of splitRichTokens(text)) {
    if ("text" in token) {
      if (token.text) children.push(runProps({ text: token.text, bold: token.bold, italics: token.italic }));
      continue;
    }
    const math = images.get(inlineMathImageId(blockId, index.value++));
    // Rendered at MATH_FONT_PX (16px = 12pt at 96dpi), which is the body size,
    // so the natural pixel size lands correctly beside Word's 12pt text.
    if (math) children.push(inlineMathRun(math));
    else children.push(runProps({ text: latexToPlain(token.math) }));
  }
  return children.length ? children : [runProps({ text })];
}

// ---------- block rendering ----------

function blocksOfQuestion(question: Question): ContentBlock[] {
  return question.body;
}

function renderBlock(
  block: ContentBlock,
  opts: { indentIn: number; images: Map<string, ResolvedImage>; lookup?: (block: ContentBlock) => ResolvedImage | undefined }
): Array<Paragraph | Table> {
  const { indentIn, images } = opts;
  const lookup = opts.lookup ?? ((candidate: ContentBlock) => images.get(candidate.block_id));
  const out: Array<Paragraph | Table> = [];
  const left = inches(indentIn);
  switch (block.block_type) {
    case "text": {
      const resolvedEq = lookup(block);
      if (resolvedEq) {
        out.push(new Paragraph({ children: [imageRun(resolvedEq)], alignment: AlignmentType.CENTER }));
        break;
      }
      const text = contentOf(block, "text", "");
      if (typeof text === "string" && text) {
        out.push(
          new Paragraph({ children: inlineRuns(block.block_id, text, images, { value: 0 }), indent: { left } })
        );
      }
      break;
    }
    case "heading": {
      const resolvedEq = lookup(block);
      if (resolvedEq) {
        out.push(new Paragraph({ children: [imageRun(resolvedEq)], alignment: AlignmentType.CENTER }));
        break;
      }
      const text = contentOf(block, "text", "");
      if (typeof text === "string" && text) {
        out.push(
          new Paragraph({
            children: inlineRuns(block.block_id, text, images, { value: 0 }),
            indent: { left },
          })
        );
      }
      break;
    }
    case "equation": {
      const latex = contentOf(block, "latex", "");
      const display = contentOf(block, "display", true) !== false;
      const resolved = lookup(block);
      if (resolved) {
        const para = new Paragraph({
          children: [display ? imageRun(resolved) : inlineMathRun(resolved)],
          alignment: display ? AlignmentType.CENTER : AlignmentType.START,
          indent: display ? undefined : { left },
        });
        out.push(para);
      } else {
        out.push(
          new Paragraph({
            children: [
              runProps({
                text: typeof latex === "string" ? latexToPlain(latex) : "",
                font: EXAM.font.family,
                sizePt: 11,
              }),
            ],
            alignment: display ? AlignmentType.CENTER : AlignmentType.START,
            indent: display ? undefined : { left },
          })
        );
      }
      break;
    }
    case "image":
    case "graph":
    case "function": {
      const path = contentOf(block, "asset_path");
      const caption = contentOf(block, "caption");
      const resolved = lookup(block);
      if (!resolved) {
        out.push(
          new Paragraph({
            children: [
              runProps({
                text: block.block_type === "function" ? `y = ${String(contentOf(block, "expression", ""))}` : `[missing image: ${typeof path === "string" ? path : ""}]`,
                italics: true,
              }),
            ],
            spacing: { after: inches(0.18) },
          })
        );
      } else {
        const targetIn = Math.min(4.5, 6.5 - indentIn);
        const maxHeightIn = 4.5;
        const scale = Math.min(
          (targetIn * 96) / resolved.widthPx,
          (maxHeightIn * 96) / resolved.heightPx,
        );
        const widthPx = Math.max(1, Math.round(resolved.widthPx * scale));
        const heightPx = Math.max(1, Math.round(resolved.heightPx * scale));
        const img = { ...resolved, widthPx, heightPx };
        out.push(
          new Paragraph({
            children: [imageRun(img)],
            alignment: AlignmentType.CENTER,
            spacing: caption ? undefined : { after: inches(0.18) },
          })
        );
        if (caption) {
          out.push(
            new Paragraph({
              children: [runProps({ text: caption, italics: true, sizePt: 9, color: GRAY })],
              alignment: AlignmentType.CENTER,
              spacing: { after: inches(0.18) },
            })
          );
        }
      }
      break;
    }
    case "diagram": {
      const caption = contentOf(block, "caption");
      if (isStemFigureContent(block.content)) {
        out.push(new Paragraph({ children: [stemSvgRun(block.content)], alignment: AlignmentType.CENTER, spacing: caption ? undefined : { after: inches(0.18) } }));
        if (caption) out.push(new Paragraph({ children: [runProps({ text: String(caption), italics: true, sizePt: 9, color: GRAY })], alignment: AlignmentType.CENTER, spacing: { after: inches(0.18) } }));
      } else {
        const path = contentOf(block, "asset_path");
        const resolved = lookup(block);
        if (!resolved) out.push(new Paragraph({ children: [runProps({ text: `[missing image: ${typeof path === "string" ? path : ""}]`, italics: true })] }));
        else {
          out.push(new Paragraph({ children: [imageRun(resolved)], alignment: AlignmentType.CENTER }));
          if (caption) out.push(new Paragraph({ children: [runProps({ text: String(caption), italics: true, sizePt: 9, color: GRAY })], alignment: AlignmentType.CENTER }));
        }
      }
      break;
    }
    case "table": {
      const columns: unknown = contentOf(block, "columns", []);
      const rawRows: unknown = contentOf(block, "rows", []);
      if (Array.isArray(columns)) {
        const rows = tableRows(rawRows, columns);
        const widthIn = 6.5 - indentIn;
        const columnWidths = tableColumnWidths(block, widthIn * 96);
        const columnAligns = tableColumnAligns(block);
        const colWidthTwips = columnWidths.map((w) => Math.round(inches(w / 96)));
        const inlineMathIndex = { value: 0 };
        const align = (index: number) =>
          columnAligns[index] === "center"
            ? AlignmentType.CENTER
            : columnAligns[index] === "right"
              ? AlignmentType.RIGHT
              : AlignmentType.LEFT;
        const buildRow = (cells: unknown[], header: boolean): TableRow => {
          const normalized = Array.from({ length: columns.length }, (_, i) => cells[i]);
          const cellChildren = normalized.map((c, i) => {
            const val = tableCellText(c);
            return new TableCell({
              children: [
                new Paragraph({
                  children: inlineRuns(block.block_id, val, images, inlineMathIndex),
                  alignment: header ? AlignmentType.CENTER : align(i),
                }),
              ],
              width: { size: colWidthTwips[i], type: WidthType.DXA },
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              verticalAlign: "center",
              ...(header ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: "F1F1EE" } } : {}),
            });
          });
          // cantSplit keeps a criteria row whole instead of breaking mid-cell.
          return new TableRow({ children: cellChildren, tableHeader: header, cantSplit: true });
        };
        const headerCells = columns.map(tableCellText);
        const bodyRows = rows.map((r) => r.map(tableCellText));
        out.push(
          new Table({
            alignment: AlignmentType.CENTER,
            borders: tableGridBorders(),
            columnWidths: colWidthTwips,
            width: { size: inches(widthIn), type: WidthType.DXA },
            layout: "fixed",
            rows: [buildRow(headerCells, true), ...bodyRows.map((r) => buildRow(r, false))],
          })
        );
      }
      break;
    }
    case "list": {
      const items: unknown = contentOf(block, "items", []);
      const ordered = contentOf(block, "ordered", false) === true;
      if (Array.isArray(items)) {
        const mc =
          !ordered && items.length > 0 && items.every((it) => isMcOptionLine(String(it ?? "")));
        const inlineMathIndex = { value: 0 };
        for (const item of items) {
          const text = mc ? formatMcOption(String(item ?? "")) : String(item ?? "");
          if (mc) {
            out.push(
              new Paragraph({
                indent: { left: inches(indentIn + 0.35) },
                children: inlineRuns(block.block_id, text, images, inlineMathIndex),
              })
            );
          } else {
            out.push(
              new Paragraph({
                numbering: {
                  reference: ordered ? "listNumber" : "listBullet",
                  level: 0,
                },
                indent: { left: inches(indentIn + 0.25) },
                children: inlineRuns(block.block_id, text, images, inlineMathIndex),
              })
            );
          }
        }
      }
      break;
    }
    case "code": {
      const code = contentOf(block, "code", "");
      const language = contentOf(block, "language");
      const text = typeof code === "string" ? code : "";
      const parts2 = typeof language === "string" && language ? ` (${language})` : "";
      const intro = parts2
        ? new Paragraph({
            children: [
              runProps({
                text: parts2.trim(),
                italics: true,
                sizePt: 8,
                color: GRAY,
              }),
            ],
            indent: { left: inches(indentIn + 0.15) },
          })
        : null;
      if (intro) out.push(intro);
      for (const line of text.split("\n")) {
        out.push(
          new Paragraph({
            children: [runProps({ text: line, font: "Courier New", sizePt: 10 })],
            indent: { left: inches(indentIn + 0.15) },
          })
        );
      }
      break;
    }
    case "answer_area": {
      const lines = Math.max(1, Number(contentOf(block, "lines", 3)) || 1);
      for (let i = 0; i < lines; i++) {
        const p = new Paragraph({
          children: [runProps({ text: "" })],
          spacing: { after: 14 * 20 },
          border: { bottom: borderBottom() },
          indent: { left },
          keepNext: i < lines - 1,
        });
        out.push(p);
      }
      break;
    }
    case "page_break": {
      out.push(new Paragraph({ children: [new PageBreak()] }));
      break;
    }
  }
  return out;
}

function renderBlocks(
  blocks: ContentBlock[],
  opts: { indentIn: number; images: Map<string, ResolvedImage> }
): Array<Paragraph | Table> {
  const sorted = [...blocks].sort((a, b) => a.position - b.position);
  const lookup = (block: ContentBlock) => {
    const path = contentOf(block, "asset_path");
    return (typeof path === "string" ? opts.images.get(path) : undefined) ?? opts.images.get(block.block_id);
  };
  const out: Array<Paragraph | Table> = [];
  for (const b of sorted) out.push(...renderBlock(b, { ...opts, lookup }));
  return out;
}

function questionHeader(question: Question, counter: { n: number }): Paragraph {
  counter.n += 1;
  const n = counter.n;
  const marks = formatMarks(question.marks);
  const children: ParagraphChild[] = [runProps({ text: `Question ${n}`, bold: true })];
  if (marks) {
    children.push(new Tab());
    children.push(runProps({ text: marks }));
  }
  return new Paragraph({
    children,
    spacing: { before: 14 * 20 },
    keepNext: true,
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: inches(MARKS_TAB_IN),
      },
    ],
  });
}

function answerAreaPseudo(marks: number): ContentBlock {
  return {
    block_id: "syn-answer-area",
    slot: "body",
    position: 999,
    block_type: "answer_area",
    content: { lines: answerLinesForMarks(marks) },
  };
}

function hasAnswerArea(q: Question): boolean {
  if (q.body.some((b: ContentBlock) => b.block_type === "answer_area")) return true;
  return (q.parts ?? []).some(hasAnswerArea);
}

function withSyntheticAnswerSpace(body: ContentBlock[], marks: number | null, skip = false): ContentBlock[] {
  if (skip) return body;
  if (body.some((b) => b.block_type === "answer_area")) return body;
  // Avoid duplicating when a nested part provides the space.
  if (body.length === 0) return body;
  return [...body, answerAreaPseudo(Number(marks) || 0)];
}

function renderQuestion(
  question: Question,
  counter: { n: number },
  images: Map<string, ResolvedImage>
): Array<Paragraph | Table> {
  const out: Array<Paragraph | Table> = [];
  out.push(questionHeader(question, counter));
  const body = hasAnswerArea(question) ? question.body : withSyntheticAnswerSpace(question.body, question.marks, (question.mcq_options?.length ?? 0) > 0);
  out.push(...renderBlocks(body, { indentIn: 0, images }));
  if (question.mcq_options?.length) out.push(...renderBlocks(mcqOptionBlocks(question), { indentIn: 0, images }));
  const renderParts = (parts: Question[], depth = 1) => {
  for (const part of parts) {
    const labelText = part.part_label ?? "";
    const marks = marksLabel(part.marks);
    const headChildren = [
      runProps({
        text: labelText ? `(${labelText})` : "",
        bold: true,
        sizePt: 12,
      }),
    ];
    if (marks) headChildren.push(runProps({ text: `  [${marks}]`, sizePt: 9 }));
    out.push(
      new Paragraph({ children: headChildren, indent: { left: inches(0.3 * depth) }, keepNext: true })
    );
    const partBody = hasAnswerArea(part)
      ? part.body
      : withSyntheticAnswerSpace(part.body, part.marks, (part.mcq_options?.length ?? 0) > 0);
    out.push(...renderBlocks(partBody, { indentIn: 0.3 * depth, images }));
    renderParts(part.parts, depth + 1);
  }
  };
  renderParts(question.parts);
  const src = formatSourceBracket(question.source);
  out.push(new Paragraph({
    children: [runProps({
      text: [src, `Question ID: ${question.question_id}`].filter(Boolean).join(" · "),
      italics: true,
      sizePt: 8,
      color: GRAY,
    })],
  }));
  // Keep the whole question together between paragraphs.
  for (let i = 0; i < out.length - 1; i++) {
    const pp = out[i] as any;
    if (pp?.properties?.push) {
      try { pp.properties.push(new OnOffElement("w:keepNext", true)); } catch { /* ignore */ }
    }
  }

  return out;
}
// ---------- cover ----------

function boxedParagraphs(lines: string[]): Table {
  const cellParas = lines.map((line) =>
    new Paragraph({
      children: [
        runProps({
          text: line,
          bold: line === "General Instructions",
          sizePt: line === "General Instructions" ? EXAM.font.bodyPt : EXAM.font.bodyPt,
        }),
      ],
      spacing: { after: line === "" ? 80 : 40 },
    })
  );
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: tableGridBorders(),
    rows: [
      new TableRow({
        children: [
          new TableCell({
            children: cellParas,
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
          }),
        ],
      }),
    ],
  });
}

function hscCoverPage(children: Array<Paragraph | Table>, opts: DocOptions): void {
  const plan = buildExamPaperPlan(opts);
  children.push(
    new Paragraph({
      children: [runProps({ text: DEFAULT_EXAM_PROFILE.coverTitle, bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [runProps({ text: plan.subjectLine, bold: true, sizePt: EXAM.font.coverTitlePt })],
      alignment: AlignmentType.CENTER,
    })
  );
  if (plan.paperTitle && plan.paperTitle !== plan.subjectLine) {
    children.push(
      new Paragraph({
        children: [runProps({ text: plan.paperTitle })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
      })
    );
  } else {
    children.push(new Paragraph({ spacing: { after: 200 } }));
  }

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: tableGridBorders(),
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({ children: [runProps({ text: "Centre Number", sizePt: EXAM.font.smallPt })] }),
                new Paragraph({ spacing: { after: 240 } }),
                new Paragraph({ children: [runProps({ text: "Student Number", sizePt: EXAM.font.smallPt })] }),
                new Paragraph({ spacing: { after: 240 } }),
                new Paragraph({ children: [runProps({ text: "Candidate Name", sizePt: EXAM.font.smallPt })] }),
                new Paragraph({ spacing: { after: 160 } }),
              ],
              margins: { top: 120, bottom: 120, left: 160, right: 160 },
            }),
          ],
        }),
      ],
    })
  );

  children.push(
    new Paragraph({ spacing: { after: 180 } }),
    boxedParagraphs(generalInstructionsLines(plan)),
    new Paragraph({ spacing: { before: 240 } }),
    new Paragraph({
      children: [runProps({ text: "Examination structure", bold: true })],
      spacing: { after: 80 },
    })
  );

  for (const sec of plan.sections) {
    for (const line of sectionOverviewLines(sec)) {
      children.push(
        new Paragraph({
          children: [runProps({ text: line || " ", sizePt: EXAM.font.bodyPt })],
          indent: line ? { left: inches(0.35) } : undefined,
          spacing: { after: line === "" ? 60 : 40 },
        })
      );
    }
    children.push(new Paragraph({ spacing: { after: 120 } }));
  }

  children.push(
    new Paragraph({
      children: [runProps({ text: plan.examDate, sizePt: EXAM.font.smallPt, color: GRAY })],
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ children: [new PageBreak()] })
  );
}

function appendSectionHeader(children: Array<Paragraph | Table>, sec: ReturnType<typeof buildExamPaperPlan>["sections"][number]) {
  for (const line of sectionOpeningLines(sec)) {
    if (line === "") {
      children.push(new Paragraph({ spacing: { after: 60 } }));
    } else if (line === sec.title) {
      children.push(
        new Paragraph({
          children: [runProps({ text: line, bold: true, sizePt: EXAM.font.titlePt })],
          spacing: { before: 240, after: 80 },
          keepNext: true,
        })
      );
      children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "777777", space: 1 } }, spacing: { after: 100 } }));
    } else if (line.endsWith(" marks")) {
      children.push(new Paragraph({ children: [runProps({ text: line, bold: true })], spacing: { after: 80 } }));
    } else {
      children.push(new Paragraph({ children: [runProps({ text: line })], spacing: { after: 60 } }));
      if (line.startsWith("Allow about ")) children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "777777", space: 1 } }, spacing: { after: 100 } }));
    }
  }
}

function pack(children: Array<Paragraph | Table>): Promise<Blob> {
  const numbering = {
    config: [
      {
        reference: "listNumber",
        levels: [
          {
            level: 0,
            format: LevelFormat.DECIMAL,
            text: "%1.",
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: inches(0.5) } } },
          },
        ],
      },
      {
        reference: "listBullet",
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: "\u2022",
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: inches(0.5) } } },
          },
        ],
      },
    ],
  };
  const doc = new Document({
    numbering,
    styles: {
      default: {
        document: {
          run: { font: EXAM.font.family, size: ptH(EXAM.font.bodyPt) },
        },
      },
    },
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  runProps({ text: "Made with Quaestio   |   Page ", sizePt: EXAM.font.smallPt, color: GRAY }),
                  new TextRun({ children: [PageNumber.CURRENT], size: ptH(EXAM.font.smallPt), color: GRAY, font: { name: EXAM.font.family } }),
                  runProps({ text: " of ", sizePt: EXAM.font.smallPt, color: GRAY }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: ptH(EXAM.font.smallPt), color: GRAY, font: { name: EXAM.font.family } }),
                ],
                alignment: AlignmentType.CENTER,
              }),
            ],

          }),
        },
        properties: {
          page: {
            size: { width: inches(PAGE_W_IN), height: inches(PAGE_H_IN) },
            margin: {
              top: inches(MARGIN_IN),
              bottom: inches(MARGIN_IN),
              left: inches(MARGIN_IN),
              right: inches(MARGIN_IN),
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}

// ---------- public builders ----------

export async function collectImages(
  sections: DocSection[],
  stimuli: DocStimulusItem[] = []
): Promise<Map<string, ResolvedImage>> {
  const blocks: ContentBlock[] = [];
  for (const sec of sections) {
    for (const q of sec.questions) {
      blocks.push(...blocksOfQuestion(q));
      if (q.mcq_options?.length) blocks.push(...mcqOptionBlocks(q));
      const collectParts = (parts: Question[]) => { for (const part of parts) {
        blocks.push(...blocksOfQuestion(part));
        collectParts(part.parts);
      } };
      collectParts(q.parts);
    }
  }
  for (const item of stimuli) blocks.push(...item.stimulus.blocks);
  const [images, equations] = await Promise.all([resolveImages(blocks), resolveEquations(blocks)]);
  for (const [id, img] of equations) images.set(id, img);
  return images;
}

function renderStimulusSection(stimuli: DocStimulusItem[], images: Map<string, ResolvedImage>): Array<Paragraph | Table> {
  const children: Array<Paragraph | Table> = [];
  if (!stimuli?.length) return children;
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(
    new Paragraph({
      children: [runProps({ text: "Stimulus Material", bold: true, sizePt: EXAM.font.titlePt })],
      spacing: { before: 240, after: 80 },
    })
  );
  children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "777777", space: 1 } }, spacing: { after: 100 } }));
  for (let i = 0; i < stimuli.length; i++) {
    const item = stimuli[i];
    const label = item.stimulus.title ? `Stimulus ${i + 1}: ${item.stimulus.title}` : `Stimulus ${i + 1}`;
    const refs = item.questionNumbers.length
      ? ` (Referenced by Question${item.questionNumbers.length > 1 ? "s" : ""}: ${item.questionNumbers.join(", ")})`
      : "";
    children.push(
      new Paragraph({
        children: [runProps({ text: `${label}${refs}`, bold: true })],
        spacing: { before: 160, after: 60 },
      })
    );
    children.push(...renderBlocks(item.stimulus.blocks, { indentIn: 0, images }));
    if (i < stimuli.length - 1) {
      children.push(new Paragraph({ spacing: { after: 80 } }));
      children.push(new Paragraph({ border: { bottom: borderBottom("DDDDDD") }, spacing: { after: 80 } }));
    }
  }
  children.push(
    new Paragraph({
      children: [runProps({ text: "End of Stimulus Material", bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { before: 8 * 20, after: 8 * 20 },
    })
  );
  return children;
}

export async function buildDocxPaper(opts: DocOptions): Promise<Blob> {
  const images = opts.resolvedImages ?? await collectImages(opts.sections, opts.stimuli);
  const plan = buildExamPaperPlan(opts);
  const children: Array<Paragraph | Table> = [];
  hscCoverPage(children, opts);
  const counter = { n: 0 };
  let planIdx = 0;
  const totalQuestions = opts.sections.reduce((sum, item) => sum + item.questions.length, 0);
  for (const sec of opts.sections) {
    if (!sec.questions.length) continue;
    const secPlan = plan.sections[planIdx++];
    if (!secPlan) continue;
    if (planIdx > 1) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    appendSectionHeader(children, secPlan);
    for (const q of sec.questions) {
      children.push(...renderQuestion(q, counter, images));
      if (opts.onQuestionProgress) {
        opts.onQuestionProgress(counter.n, totalQuestions);
        await yieldToUi();
      }
    }
    const isFinalSection = planIdx === plan.sections.length;
    children.push(
      new Paragraph({
        children: [runProps({ text: isFinalSection ? "End of Exam" : `End of ${secPlan.title}`, bold: true })],
        alignment: AlignmentType.CENTER,
        spacing: { before: 8 * 20, after: 8 * 20 },
      })
    );
  }
  children.push(...renderStimulusSection(opts.stimuli ?? [], images));
  return pack(children);
}

/** Build a separate answer and marking guide for a previously generated paper. */
export async function buildDocxSolutions(title: string, sections: DocSection[], onProgress?: (completed: number, total: number) => void): Promise<Blob> {
  // Resolve every question's figures and equations in one shared pass: the
  // per-question write loop below only paints, so image work stays parallel.
  const questions = sections.flatMap((section) => section.questions);
  const slotsByQuestion = new Map(questions.map((q) => [q, solutionSlots(q)] as const));
  const solutionBlocks = questions.flatMap((q) => (slotsByQuestion.get(q) ?? []).flatMap((slot) => slot.blocks));
  // Progress counts real work: each resolved figure/equation, then each written
  // question, plus one unit held back until the .docx is actually packed.
  const resolveTotals = [0, 0];
  const resolveDone = [0, 0];
  let questionsDone = 0;
  const totalWork = () => resolveTotals[0] + resolveTotals[1] + questions.length + 1;
  const report = () => onProgress?.(resolveDone[0] + resolveDone[1] + questionsDone, totalWork());
  const track = (i: number) => (completed: number, total: number) => {
    resolveTotals[i] = total;
    resolveDone[i] = completed;
    report();
  };
  const resolveStart = performance.now();
  const [images, equations] = await Promise.all([resolveImages(solutionBlocks, track(0)), resolveEquations(solutionBlocks, track(1))]);
  logTiming("solutions:resolve", resolveStart, `${resolveTotals[0]} figures, ${resolveTotals[1]} equations`);
  for (const [id, image] of equations) images.set(id, image);
  const children: Array<Paragraph | Table> = [
    new Paragraph({ children: [runProps({ text: title, bold: true, sizePt: 20 })], alignment: AlignmentType.CENTER }),
    new Paragraph({ children: [runProps({ text: "Solutions and marking guide", bold: true, sizePt: 14 })], alignment: AlignmentType.CENTER, spacing: { after: 240 } }),
  ];
  const appendSlot = (slot: { label: string; blocks: ContentBlock[]; heading?: string; sub?: boolean }) => {
    if (!slot.blocks.length) return;
    if (slot.heading) {
      children.push(new Paragraph({ children: [runProps({ text: slot.heading, bold: true, sizePt: slot.sub ? 12 : 13 })], spacing: { before: 280, after: 80 } }));
    }
    children.push(new Paragraph({ children: [runProps({ text: slot.label, bold: !slot.sub, sizePt: 11 })], spacing: { before: slot.sub ? 120 : 240, after: 80 } }));
    children.push(...renderBlocks(slot.blocks, { indentIn: slot.sub ? 0.25 : 0, images }));
  };
  const divider = () => children.push(new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: RULE_COLOR, space: 1 } },
    spacing: { before: 140, after: 180 },
  }));
  let number = 0;
  let sectionCount = 0;
  const writeStart = performance.now();
  for (const section of sections) {
    if (section.label) {
      children.push(new Paragraph({ children: [runProps({ text: section.label, bold: true, sizePt: 15 })], spacing: { before: 360, after: 120 }, pageBreakBefore: sectionCount > 0, keepNext: true }));
      sectionCount++;
    }
    for (const q of section.questions) {
      number++;
      if (number > 1) divider();
      children.push(new Paragraph({ children: [runProps({ text: `Question ${number}${q.marks != null ? ` (${formatMarks(q.marks)})` : ""}`, bold: true, sizePt: 13 })], spacing: { after: 60 }, keepNext: true }));
      const src = [formatSourceBracket(q.source), `Question ID: ${q.question_id}`].filter(Boolean).join(" · ");
      if (src) children.push(new Paragraph({ children: [runProps({ text: src, italics: true, sizePt: 8, color: GRAY })], spacing: { after: 100 } }));
      for (const slot of slotsByQuestion.get(q) ?? []) appendSlot(slot);
      questionsDone++;
      report();
      if (onProgress) await yieldToUi();
    }
  }
  logTiming("solutions:write", writeStart, `${questions.length} questions`);
  const packStart = performance.now();
  const blob = await pack(children);
  logTiming("solutions:pack", packStart);
  onProgress?.(totalWork(), totalWork());
  return blob;
}
