/**
 * Removes copies left behind by repeated imports: duplicate question trees,
 * duplicate blocks in every answer section (body, hint, answer, solution,
 * marking criteria), duplicate parts and identical MCQ options. Applied to
 * every imported bundle and to questions as a test is generated, so duplicates
 * already in the database never reach paper.
 *
 * Image, diagram and graph blocks are identified by their asset (not their
 * alt text), so the same picture imported under two asset ids still collapses.
 * Option de-duplication never leaves fewer than three choices. When options
 * collapse below that the question came from a flattened table, not a
 * duplicated import; deleting would leave a two-choice question and hide the
 * source defect, so it is left unchanged.
 */
type Block = { block_type?: string; content?: unknown };
type Option = { content?: Block[]; is_correct?: boolean };
type QuestionLike = {
  type_key?: string;
  difficulty?: unknown;
  marks?: unknown;
  part_label?: unknown;
  body?: Block[];
  hint?: Block[];
  answer?: Block[];
  solution?: Block[];
  marking_criteria?: Block[];
  parts?: QuestionLike[];
  mcq_options?: Option[];
};
type AssetKey = (assetPath: string) => string;

const MEDIA_TYPES = new Set(["image", "diagram", "graph"]);
export const QUESTION_SLOTS = ["body", "hint", "answer", "solution", "marking_criteria"] as const;
/** Slots that define the question itself; hint is an authoring variant. */
const QUESTION_FINGERPRINT_SLOTS = ["body", "answer", "solution", "marking_criteria"] as const;

function isMedia(block: Block): boolean {
  return MEDIA_TYPES.has(block?.block_type ?? "");
}

function blockKey(block: Block, assetKey?: AssetKey): string {
  const content = (block?.content ?? {}) as Record<string, unknown>;
  if (isMedia(block) && typeof content.asset_path === "string" && content.asset_path) {
    const id = assetKey ? assetKey(content.asset_path) : content.asset_path;
    return JSON.stringify(["media", id, content.caption ?? null]);
  }
  return JSON.stringify([block?.block_type ?? "", content]);
}

/**
 * Collapse adjacent duplicates, immediately repeated runs, and any later copy
 * of the same image/diagram/graph in the same body.
 */
export function dedupeBlocks<T extends Block>(
  blocks: T[] | undefined,
  assetKey?: AssetKey
): T[] | undefined {
  if (!Array.isArray(blocks) || blocks.length < 2) return blocks;
  const out = [...blocks];
  let removed = 0;
  for (let i = 0; i + 1 < out.length; ) {
    let matched = 0;
    for (let run = Math.floor((out.length - i) / 2); run >= 1; run--) {
      let same = true;
      for (let k = 0; k < run; k++) {
        if (blockKey(out[i + k], assetKey) !== blockKey(out[i + run + k], assetKey)) {
          same = false;
          break;
        }
      }
      if (same) {
        matched = run;
        break;
      }
    }
    if (matched) {
      out.splice(i + matched, matched);
      removed += matched;
    } else {
      i++;
    }
  }
  const seenMedia = new Set<string>();
  for (let i = 0; i < out.length; i++) {
    if (!isMedia(out[i])) continue;
    const key = blockKey(out[i], assetKey);
    if (seenMedia.has(key)) {
      out.splice(i, 1);
      removed++;
      i--;
    } else {
      seenMedia.add(key);
    }
  }
  if (!removed) return blocks;
  return out.map((block, position) => ({ ...block, position })) as T[];
}

/** Drop identical options, keeping the first and its position in the order. */
export function dedupeOptions<T extends Option>(
  options: T[] | undefined,
  assetKey?: AssetKey
): T[] | undefined {
  if (!Array.isArray(options) || options.length < 2) return options;
  const kept: T[] = [];
  const indexByKey = new Map<string, number>();
  let removed = 0;
  for (const option of options) {
    const key = JSON.stringify((option.content ?? []).map((block) => blockKey(block, assetKey)));
    const existing = indexByKey.get(key);
    if (existing === undefined) {
      indexByKey.set(key, kept.length);
      kept.push({ ...option });
    } else {
      removed++;
      if (option.is_correct) kept[existing] = { ...kept[existing], is_correct: true };
    }
  }
  if (!removed || kept.length < 3) return options;
  return kept.map((option, position) => ({ ...option, position }));
}

/**
 * Content identity for a question tree. Ids, positions, timestamps and source
 * metadata are ignored: two rows with the same visible question are one
 * question. Used to drop repeated whole questions, which is how a duplicated
 * import showed up (every section repeated, including answer and marking
 * criteria).
 */
export function questionFingerprint(question: QuestionLike, assetKey?: AssetKey): string {
  const optionKeys = (question.mcq_options ?? []).map((option) => [
    (option.content ?? []).map((block) => blockKey(block, assetKey)),
    Boolean(option.is_correct),
  ]);
  return JSON.stringify([
    question.type_key ?? null,
    question.difficulty ?? null,
    question.marks ?? null,
    question.part_label ?? null,
    // Hints are authoring variants of the same question, not question content.
    ...QUESTION_FINGERPRINT_SLOTS.map((slot) => (question[slot] ?? []).map((block) => blockKey(block, assetKey))),
    optionKeys,
    (question.parts ?? []).map((part) => [part.part_label ?? null, questionFingerprint(part, assetKey)]),
  ]);
}

/** Drop later exact copies of a question, keeping the first and its metadata. */
export function dedupeQuestions<T extends QuestionLike>(questions: T[], assetKey?: AssetKey): T[] {
  if (!Array.isArray(questions) || questions.length < 2) return questions;
  const seen = new Set<string>();
  const out: T[] = [];
  for (const question of questions) {
    const key = questionFingerprint(question, assetKey);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(question);
  }
  return out.length === questions.length ? questions : out;
}

/** Recursively clean one question tree without mutating the original. */
export function dedupeQuestion<T extends QuestionLike>(question: T, assetKey?: AssetKey): T {
  if (!question || typeof question !== "object") return question;
  let changed = false;
  const next = { ...question };
  for (const slot of QUESTION_SLOTS) {
    const cleaned = dedupeBlocks(question[slot], assetKey);
    if (cleaned !== question[slot]) {
      next[slot] = cleaned;
      changed = true;
    }
  }
  const mcq_options = dedupeOptions(question.mcq_options, assetKey);
  if (mcq_options !== question.mcq_options) {
    next.mcq_options = mcq_options;
    changed = true;
  }
  if (Array.isArray(question.parts)) {
    const cleaned = question.parts.map((part) => dedupeQuestion(part, assetKey));
    const unique = dedupeQuestions(cleaned, assetKey);
    const unchanged = unique === cleaned && cleaned.every((part, i) => part === question.parts![i]);
    if (!unchanged) {
      next.parts = unique;
      changed = true;
    }
  }
  return changed ? (next as T) : question;
}
