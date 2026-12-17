/**
 * Shared math-span handling for the solutions exporters.
 *
 * Every delimiter form an importer or editor can produce (`$…$`, `$$…$$`,
 * `\(…\)`, `\[…\]`) is recognised here so the PDF and DOCX writers route all
 * of it through the one KaTeX pipeline instead of printing raw markup.
 *
 * KaTeX rasterises at {@link MATH_FONT_PX}, so a rendered image's pixel size
 * maps to points as `targetPt / MATH_FONT_PX` — see `mathPtSize`.
 */
// KaTeX's `.katex` rules render at `1.21em` relative to the wrapper, so pinning
// the wrapper at 16px would yield ~19.3 CSS px glyphs. Compensate here so the
// raster matches the body text size (16px ≈ 12pt).
export const MATH_FONT_PX = 16 / 1.21;

export interface TextToken {
  text: string;
  bold?: boolean;
  italic?: boolean;
}
export interface MathToken {
  math: string;
}
export type RichToken = TextToken | MathToken;

// `$$…$$` first so display math is not mistaken for an empty inline span.
// An opening `$` must not be escaped (`\$` is a literal dollar), and the
// inline body may contain `\$` (escaped dollars inside maths).
const MATH_SPAN_SOURCE =
  "(?<!\\\\)\\$\\$([\\s\\S]+?)\\$\\$|\\\\\\[([\\s\\S]+?)\\\\\\]|\\\\\\(([\\s\\S]+?)\\\\\\)|(?<!\\\\)\\$((?:\\\\[\\s\\S]|[^$\\\\])+?)\\$";

function spanRegExp(): RegExp {
  return new RegExp(MATH_SPAN_SOURCE, "g");
}

// Commands produced by a buggy earlier repair that inserted the correct
// command before the orphaned fragment instead of replacing it, e.g.
// `\fracrac` for `\frac`, `\anglelpha` for `\angle\alpha` (fragment wins).
const CORRUPT_WORDS: Record<string, string> = {
  fracrac: "frac", anglengle: "angle", ngle: "angle", alphalpha: "alpha",
  anglelpha: "alpha", alphangle: "angle", argngle: "angle", alpharg: "arg",
  argrg: "arg", barar: "bar", tanec: "vec", tanheta: "theta", pprox: "approx",
  gerac: "ge\\frac", pmrac: "pm\\frac", intrac: "int\\frac", argpprox: "approx",
  thet: "theta",
};

// Fragment (the letters after the swallowed first letter) -> full command,
// for commands whose `\x` was decoded as a Python escape (\a, \b, \f, \n,
// \r, \t, \v). Keyed by fragment only: the fragment determines the command.
const CONTROL_SUFFIX: Record<string, string> = {
  rac: "frac", lpha: "alpha", ngle: "angle", pprox: "approx", rg: "arg",
  eta: "beta", ar: "bar", egin: "begin", inom: "binom", athbf: "mathbf",
  oldsymbol: "boldsymbol", orall: "forall", ec: "vec", ho: "rho", u: "nu",
  abla: "nabla", eq: "neq", ot: "not", otin: "notin", ert: "vert",
  ightarrow: "rightarrow", ight: "right", arphi: "varphi",
  arepsilon: "varepsilon", aromething: "varnothing", e: "ne", eg: "neg",
};
// `\t`-origin fragments: a real TAB, or a space left where the TAB was
// collapsed by whitespace normalisation.
const TAB_SUFFIX: Record<string, string> = {
  heta: "theta", an: "tan", imes: "times", riangle: "triangle", ext: "text",
  o: "to", frac: "tfrac",
};
// Fragments with no prefix character left at all (token-boundary only).
const BARE_SUFFIX: Record<string, string> = {
  rac: "frac", heta: "theta", lpha: "alpha", ngle: "angle", pprox: "approx",
  imes: "times", riangle: "triangle", egin: "begin", inom: "binom",
  athbf: "mathbf", ext: "text", ight: "right", eft: "left",
  ightarrow: "rightarrow", eftarrow: "leftarrow",
};
const BARE_GREEK = new Set([
  "alpha", "beta", "gamma", "delta", "epsilon", "theta", "lambda", "mu", "nu",
  "xi", "pi", "rho", "sigma", "tau", "phi", "omega",
]);
const BARE_TRIG = new Set([
  "sin", "cos", "tan", "sec", "csc", "cot", "sinh", "cosh", "tanh", "ln", "log", "exp",
]);
const TEXT_COMMANDS = new Set([
  "mathrm", "text", "operatorname", "mathbf", "mathit", "textbf", "textit", "textsf", "texttt",
]);
const MATRIX_ENVS = new Set([
  "pmatrix", "bmatrix", "vmatrix", "Vmatrix", "matrix", "smallmatrix", "array",
  "cases", "aligned", "align", "gathered", "split",
]);

/** Exact fragment lookup: a fragment is the whole letter run that follows. */
function matchSuffix(run: string, table: Record<string, string>): [string, string] | null {
  return table[run] ? [run, table[run]] : null;
}

function skipBraceGroup(s: string, pos: number): number {
  if (s[pos] !== "{") return pos;
  let depth = 0;
  for (let i = pos; i < s.length; i++) {
    if (s[i] === "{") depth += 1;
    else if (s[i] === "}") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return pos;
}

/**
 * Repair LaTeX corrupted by decoded Python escapes during import
 * (`\frac` -> LF + "rac", `\theta` -> " heta", `\f` leftovers, doubled
 * `\\frac`, …) plus the handful of brace/prime slips that came with them.
 * Idempotent. Applied at render time so questions already installed in a
 * browser from older templates are fixed without rewriting stored data.
 */
export function repairMath(source: string): string {
  let out = "";
  let lastCommand = "";
  let suppressed = 0;
  const braceStack: boolean[] = [];
  const envStack: string[] = [];
  const inMatrix = () => envStack.some((e) => MATRIX_ENVS.has(e));
  const readRun = (pos: number): [string, number] => {
    let end = pos;
    while (end < source.length && /[A-Za-z]/.test(source[end])) end += 1;
    return [source.slice(pos, end), end];
  };
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    // Decoded escape character where `\` + first letter used to be.
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(ch) || ch === "\n" || ch === "\r") {
      const [run] = readRun(i + 1);
      const hit = suppressed === 0 ? matchSuffix(run, CONTROL_SUFFIX) : null;
      if (hit) { out += `\\${hit[1]}`; lastCommand = hit[1]; i += 1 + hit[0].length; }
      else i += 1; // orphan control character: drop it
      continue;
    }
    if (ch === "\t") {
      const [run] = readRun(i + 1);
      const hit = suppressed === 0 ? matchSuffix(run, TAB_SUFFIX) : null;
      if (hit) { out += `\\${hit[1]}`; lastCommand = hit[1]; i += 1 + hit[0].length; }
      else i += 1;
      continue;
    }
    // Space where a TAB was collapsed: " heta" was "\theta".
    if (ch === " " && suppressed === 0) {
      let spacesEnd = i;
      while (source[spacesEnd] === " ") spacesEnd += 1;
      const [run] = readRun(spacesEnd);
      const hit = matchSuffix(run, TAB_SUFFIX);
      if (hit) {
        if (out && !out.endsWith(" ")) out += " ";
        out += `\\${hit[1]}`; lastCommand = hit[1]; i = spacesEnd + hit[0].length; continue;
      }
    }
    if (/[A-Za-z]/.test(ch)) {
      const [run, end] = readRun(i);
      const prev = out[out.length - 1] ?? "";
      const boundary = prev === "" || /[\s=+\-*/(<[{,;:.}^)\d]/.test(prev);
      if (suppressed > 0) out += run;
      else if (run === "binomnk") {
        out += "\\binom{n}{k}";
        lastCommand = "binom";
        let pos = end;
        for (let g = 0; g < 2; g++) {
          const after = skipBraceGroup(source, pos);
          if (after !== pos) pos = after; else break;
        }
        i = pos;
        continue;
      } else if (run.length > 5 && run.endsWith("right") && source[end] === ")") out += `${run.slice(0, -5)}\\right`;
      else if (run.length > 4 && run.endsWith("left") && (source[end] === ")" || source[end] === "]")) out += `${run.slice(0, -4)}\\left`;
      else if (run === "right" && (prev === "}" || prev === ")")) out += "\\right";
      else if (run === "left" && (prev === "(" || prev === "=")) out += "\\left";
      else if (BARE_SUFFIX[run] && (boundary || prev === "")) out += `\\${BARE_SUFFIX[run]}`;
      else if (run === "eta" && prev === "," && (source[end] === "," || source[end] === "+" || source[end] === "}" || source[end] === undefined)) out += "\\beta";
      else if ((run === "rg" || run === "arg") && source[end] === "(" && boundary) out += `\\${run === "rg" ? "arg" : "arg"}`;
      else if (BARE_GREEK.has(run) && boundary) out += `\\${run}`;
      else if (BARE_TRIG.has(run) && boundary) out += `\\${run}`;
      else out += run;
      i = end;
      continue;
    }
    if (ch === "\\") {
      let runEnd = i;
      while (source[runEnd] === "\\") runEnd += 1;
      const count = runEnd - i;
      if (count >= 2) {
        // `\\end{…}` is a doubled backslash on \end, not a row separator.
        if (/^(?:end|begin)\{/.test(source.slice(runEnd))) i += count - 1;
        else if (inMatrix()) { out += "\\\\"; i = runEnd; }
        else i += count - 1; // keep one backslash for the command that follows
        continue;
      }
      const next = source[i + 1];
      if (next === undefined) { i += 1; continue; }
      if (/[A-Za-z]/.test(next)) {
        const [word, end] = readRun(i + 1);
        if (word === "f") {
          // `\frac` lost its "rac": "=\f=\frac..", "-\f\frac..", or a
          // function literally named f at the start of the span
          // ("f=\frac{d}{dx}…" is a derivative, not a stray "=").
          if (source[end] === "=") {
            const rest = source.slice(end + 1);
            if (out.trim() === "" && /^\\[dt]?frac\{d\}/.test(rest)) { out += "f"; i = end; }
            else i = end + 1;
          } else i = end;
          continue;
        }
        if (word === "binomnk") {
          out += "\\binom{n}{k}";
          lastCommand = "binom";
          let pos = end;
          for (let g = 0; g < 2; g++) {
            const after = skipBraceGroup(source, pos);
            if (after !== pos) pos = after; else break;
          }
          i = pos;
          continue;
        }
        // Literal `\n` newline markers before a capitalised word.
        if (/^n[A-Z]/.test(word)) { out += `\n${word.slice(1)}`; i = end; continue; }
        if (inMatrix() && word.length === 1 && word !== "i" && word !== "j") {
          out += `\\\\${word}`;
          i = end;
          continue;
        }
        // Unknown one-letter commands (\a, \D, \l, …) are insertion debris.
        if (word.length === 1 && word !== "i" && word !== "j" && word !== "o") { i = end; continue; }
        const mapped = CORRUPT_WORDS[word];
        if (["frac", "dfrac", "tfrac", "sqrt", "binom", "mathbf", "mathrm", "text", "vec", "overrightarrow", "hat", "bar", "underline"].includes(mapped ?? word) && end >= source.length) { i = end; continue; }
        if (word === "frac" && out.endsWith("\\frac")) { i = end; continue; }
        const emit = mapped ?? word;
        out += `\\${emit}`;
        lastCommand = emit.split("\\").pop() ?? emit;
        i = end;
        continue;
      }
      if (next === "'") { out += "'"; i += 2; continue; }
      if (next === "(" || next === ")" || next === "[" || next === "]") { i += 2; continue; }
      if (inMatrix() && /[0-9+\-]/.test(next)) { out += `\\\\${next}`; i += 2; continue; }
      out += `\\${next}`;
      i += 2;
      continue;
    }
    if (ch === "{") {
      const isTextArg = TEXT_COMMANDS.has(lastCommand);
      braceStack.push(isTextArg);
      if (isTextArg) suppressed += 1;
      if ((lastCommand === "begin" || lastCommand === "end")) {
        const m = source.slice(i).match(/^\{([A-Za-z*]+)\}/);
        if (m) {
          if (lastCommand === "begin") envStack.push(m[1]);
          else envStack.pop();
        }
      }
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "}") {
      if (braceStack.pop()) suppressed -= 1;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "#" && out.trim() === "") { i += 1; continue; }
    if (ch === "%") { out += "\\%"; i += 1; continue; }
    out += ch;
    i += 1;
  }
  // Truncated tails: a lone trailing `\frac{…}` gets its empty second
  // argument; unbalanced `\left` gets invisible `\right.` closers.
  if (/\\(?:frac|dfrac|tfrac)\{[^{}]*\}$/.test(out)) out += "{}";
  const lefts = (out.match(/\\left(?![A-Za-z])/g) ?? []).length;
  const rights = (out.match(/\\right(?![A-Za-z])/g) ?? []).length;
  if (lefts > rights) out += "\\right.".repeat(lefts - rights);
  // Brace balance: drop closers that go negative, append missing closers.
  let fixed = "";
  let depth = 0;
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (c === "\\") { fixed += c + (out[i + 1] ?? ""); i += 1; continue; }
    if (c === "{") depth += 1;
    else if (c === "}") {
      if (depth === 0) continue;
      depth -= 1;
    }
    fixed += c;
  }
  return fixed + "}".repeat(depth);
}

/** The LaTeX inside every math span of `text`, in document order. */
export function mathExpressions(text: string): string[] {
  const out: string[] = [];
  const re = spanRegExp();
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) out.push(repairMath(match[1] ?? match[2] ?? match[3] ?? match[4] ?? ""));
  return out;
}

export function hasMath(text: string): boolean {
  return spanRegExp().test(text);
}

/** Markdown-style `**bold**`, `*italic*` and `***both***` inside plain text. */
function splitEmphasis(text: string): TextToken[] {
  const out: TextToken[] = [];
  const re = /\*\*\*([^*\n]+)\*\*\*|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (match.index > last) out.push({ text: text.slice(last, match.index) });
    if (match[1] != null) out.push({ text: match[1], bold: true, italic: true });
    else if (match[2] != null) out.push({ text: match[2], bold: true });
    else out.push({ text: match[3], italic: true });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** A `$…$` span of prose (currency amounts), not maths: many long words, no commands. */
function looksLikeProseSpan(content: string): boolean {
  if (/[\\^_]/.test(content)) return false;
  // A fully-mangled span has no backslash left, only control characters
  // and fragments ("lpha" x3 reads as prose words) - never prose.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(content)) return false;
  if (/(?:\n| )(?:rac|heta|imes|riangle|lpha|ngle|pprox)(?![A-Za-z])/.test(content)) return false;
  return (content.match(/[A-Za-z]{4,}/g) ?? []).length >= 3;
}

function unescapeDollar(text: string): string {
  return text.replace(/\\\$/g, "$").replace(/\\%/g, "%");
}

/** Split `text` into plain and math runs, preserving every other character. */
export function splitRichTokens(text: string): RichToken[] {
  if (text.trim() === "\\") return []; // lone-backslash artifact block
  const out: RichToken[] = [];
  const re = spanRegExp();
  let last = 0;
  let sawMath = false;
  let match: RegExpExecArray | null;
  const pushText = (chunk: string) => {
    if (chunk) out.push(...splitEmphasis(unescapeDollar(chunk)));
  };
  while ((match = re.exec(text))) {
    const content = match[1] ?? match[2] ?? match[3] ?? match[4] ?? "";
    if (match.index > last) pushText(text.slice(last, match.index));
    const plainNewlineDisplay =
      match[1] !== undefined && content.includes("\n") && !content.includes("\\") && !content.includes("{");
    if ((match[4] !== undefined && looksLikeProseSpan(content)) || plainNewlineDisplay) {
      pushText(match[0]); // currency/prose dollars: keep them as literal text
    } else {
      out.push({ math: repairMath(content) });
      sawMath = true;
    }
    last = re.lastIndex;
  }
  if (last < text.length) pushText(text.slice(last));
  // A whole block of bare LaTeX that lost its delimiters renders as maths.
  // Require some original evidence (a backslash or a decoded escape) so
  // plain prose words are never promoted by the repair conversions.
  const latexEvidence = text.includes("\\") || /[\u0007\u0008\u000b\u000c]/.test(text);
  if (!sawMath && !text.includes("**") && latexEvidence) {
    const repaired = repairMath(text);
    let stripped = repaired;
    let prevStripped = "";
    while (prevStripped !== stripped) {
      prevStripped = stripped;
      stripped = stripped.replace(/\\[A-Za-z]+\{[^{}]*\}/g, "");
    }
    if (
      looksLikeStandaloneLatex(repaired) &&
      !/[A-Za-z]{4,}/.test(stripped.replace(/\\[A-Za-z]+/g, ""))
    ) {
      return [{ math: repaired }];
    }
  }
  return out;
}

/** Point size of a rendered equation placed at font size `targetPt`. */
export function mathPtSize(widthPx: number, heightPx: number, targetPt: number): { width: number; height: number } {
  const scale = targetPt / MATH_FONT_PX;
  return { width: widthPx * scale, height: heightPx * scale };
}

/**
 * True when a whole block is nothing but LaTeX that lost its `$` delimiters —
 * e.g. `t = \dfrac{2.5 - 0}{3.5 - 0} = 0.714\,\mathrm{s}.` Mixed prose and
 * maths is deliberately excluded, since guessing the maths span there would
 * risk mangling the sentence.
 */
export function looksLikeStandaloneLatex(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.includes("$")) return false;
  if (!/\\[a-zA-Z]+/.test(trimmed)) return false;
  if (!/[=]/.test(trimmed) && !/\\(?:frac|dfrac|tfrac|sqrt|approx|times|cdot|left)(?![A-Za-z])/.test(trimmed)) return false;
  const leftover = trimmed.replace(/\\(?:[a-zA-Z]+|[^a-zA-Z])/g, "").replace(/[{}\s0-9A-Za-z+\-*/^_=().,[\]]/g, "");
  return leftover.length === 0;
}

const GREEK: Record<string, string> = {
  alpha: "\u03b1", beta: "\u03b2", gamma: "\u03b3", delta: "\u03b4", Delta: "\u0394",
  epsilon: "\u03b5", varepsilon: "\u03b5", zeta: "\u03b6", eta: "\u03b7", theta: "\u03b8",
  iota: "\u03b9", kappa: "\u03ba", lambda: "\u03bb", mu: "\u03bc", nu: "\u03bd", xi: "\u03be",
  pi: "\u03c0", rho: "\u03c1", sigma: "\u03c3", Sigma: "\u03a3", tau: "\u03c4", upsilon: "\u03c5",
  phi: "\u03c6", varphi: "\u03c6", chi: "\u03c7", psi: "\u03c8", omega: "\u03c9", Omega: "\u03a9",
};

const SYMBOLS: Record<string, string> = {
  times: "\u00d7", div: "\u00f7", pm: "\u00b1", mp: "\u2213", cdot: "\u00b7",
  approx: "\u2248", neq: "\u2260", leq: "\u2264", geq: "\u2265", le: "\u2264", ge: "\u2265",
  to: "\u2192", rightarrow: "\u2192", leftarrow: "\u2190", Rightarrow: "\u21d2", Leftarrow: "\u21d0",
  infty: "\u221e", propto: "\u221d", partial: "\u2202", nabla: "\u2207", circ: "\u00b0",
  angle: "\u2220", sum: "\u2211", int: "\u222b", in: "\u2208", perp: "\u22a5", parallel: "\u2225",
  cdots: "\u22ef", ldots: "\u2026", dots: "\u2026", leftrightarrow: "\u2194",
};

const SUPERSCRIPTS: Record<string, string> = {
  "0": "\u2070", "1": "\u00b9", "2": "\u00b2", "3": "\u00b3", "4": "\u2074", "5": "\u2075",
  "6": "\u2076", "7": "\u2077", "8": "\u2078", "9": "\u2079", "+": "\u207a", "-": "\u207b",
  "=": "\u207c", "(": "\u207d", ")": "\u207e", n: "\u207f", i: "\u2071",
};

const SUBSCRIPTS: Record<string, string> = {
  "0": "\u2080", "1": "\u2081", "2": "\u2082", "3": "\u2083", "4": "\u2084", "5": "\u2085",
  "6": "\u2086", "7": "\u2087", "8": "\u2088", "9": "\u2089", "+": "\u208a", "-": "\u208b",
  "=": "\u208c", "(": "\u208d", ")": "\u208e", a: "\u2090", e: "\u2091", o: "\u2092",
  x: "\u2093", h: "\u2095", k: "\u2096", l: "\u2097", m: "\u2098", n: "\u2099", p: "\u209a",
  s: "\u209b", t: "\u209c",
};

/** Replace `\cmd{...}` (nested braces included) with `fn(inner)`. */
function matchBrace(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function replaceBraced(source: string, command: string, fn: (inner: string) => string): string {
  const marker = `\\${command}{`;
  let text = source;
  while (true) {
    const index = text.indexOf(marker);
    if (index === -1) break;
    const open = index + marker.length - 1;
    const close = matchBrace(text, open);
    if (close === -1) break;
    const inner = text.slice(open + 1, close);
    text = text.slice(0, index) + fn(inner) + text.slice(close + 1);
  }
  return text;
}

function scripted(inner: string, table: Record<string, string>): string {
  return Array.from(inner).map((char) => table[char] ?? char).join("");
}

/**
 * Best-effort plain-text rendering of LaTeX for when KaTeX fails and no image
 * exists. Enough to keep the printed guide free of literal markup; it is not a
 * substitute for the rendered equation.
 *
 * shortcut: covers the commands actually seen in imported solutions, not all of
 * LaTeX. Revisit if a source uses a command outside GREEK/SYMBOLS.
 */
export function latexToPlain(latex: string): string {
  let text = repairMath(latex.trim());
  for (const style of ["mathrm", "text", "operatorname", "mathbf", "mathit"]) {
    text = replaceBraced(text, style, (inner) => inner);
  }
  text = replaceBraced(text, "sqrt", (inner) => `\u221a(${inner})`);
  for (const frac of ["frac", "dfrac", "tfrac"]) {
    // \frac{a}{b} -> (a)/(b), repeatedly for the innermost pair.
    const marker = `\\${frac}{`;
    let index = text.indexOf(marker);
    while (index !== -1) {
      const openA = index + marker.length - 1;
      const closeA = matchBrace(text, openA);
      if (closeA === -1) break;
      const openB = closeA + 1;
      if (text[openB] !== "{") break;
      const closeB = matchBrace(text, openB);
      if (closeB === -1) break;
      const numerator = text.slice(openA + 1, closeA);
      const denominator = text.slice(openB + 1, closeB);
      text = `${text.slice(0, index)}(${numerator})/(${denominator})${text.slice(closeB + 1)}`;
      index = text.indexOf(marker);
    }
  }
  text = replaceBraced(text, "vec", (inner) => `${inner}\u20d7`);
  text = text.replace(/\\(left|right|big|Big|bigg|Bigg)\b/g, "");
  text = text.replace(/\\(,|;|:|!|quad|qquad)/g, " ");
  text = text.replace(/\\(?:displaystyle|textstyle|limits)\b/g, "");
  // ^{...} and _{...} first, then the single-character forms.
  text = text.replace(/\^\{([^{}]*)\}/g, (_m, inner: string) => scripted(inner, SUPERSCRIPTS));
  text = text.replace(/_\{([^{}]*)\}/g, (_m, inner: string) => scripted(inner, SUBSCRIPTS));
  text = text.replace(/\^(\S)/g, (_m, char: string) => SUPERSCRIPTS[char] ?? `^${char}`);
  text = text.replace(/_(\S)/g, (_m, char: string) => SUBSCRIPTS[char] ?? `_${char}`);
  text = text.replace(/\\([a-zA-Z]+)/g, (_m, name: string) => GREEK[name] ?? SYMBOLS[name] ?? name);
  text = text.replace(/[{}]/g, "");
  return text.replace(/\s+/g, " ").trim();
}
