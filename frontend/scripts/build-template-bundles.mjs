/**
 * Merge each template's per-year `.qbx` files in `public/templates/hsc/<id>/`
 * into a single shipped `<id>.qb` (course structure from
 * `buildTemplateBundle` + all questions + deduped assets), so the template
 * installer fetches and applies one file in one transaction.
 *
 * Prerequisites: run `copy-hsc-bundles` first to stage the latest `.qbx` from
 * the private `imports/` folder. Run this to regenerate the shipped banks:
 *
 *   npm run build-template-bundles
 *
 * `.qbx` files are deleted once merged. Re-running with no `.qbx` present
 * skips up-to-date templates (pass `--force` to rebuild anyway).
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

import {
  COURSE_TEMPLATES,
  buildTemplateBundle,
} from "../src/lib/courseTemplates.ts";
import { isValidQuestionId, newQuestionId } from "../src/lib/id.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templatesDir = path.resolve(__dirname, "..", "public", "templates", "hsc");
const force = process.argv.includes("--force");
const requestedCourses = new Set();
for (let i = 0; i < process.argv.length; i += 1) {
  if (process.argv[i] === "--course" && process.argv[i + 1]) {
    requestedCourses.add(process.argv[i + 1]);
    i += 1;
  } else if (process.argv[i].startsWith("--course=")) {
    requestedCourses.add(process.argv[i].slice("--course=".length));
  }
}

// Must stay in sync with COURSE_EXPORT_SCHEMA_VERSION in src/lib/exchange.ts.
const EXPORT_SCHEMA_VERSION = 4;
// Keep template generation bounded while accommodating the complete ME2 bank.
const MAX_BUNDLE_QUESTIONS = 10000;
const MAX_PART_DEPTH = 8;

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

// Mirrors data.validateQuestionForImport (marks + MCQ answer key), which
// parseCourseBundle enforces at install time.
function validateQuestion(q, label = "") {
  const problems = [];
  const id = String(q.question_id ?? "").trim();
  const tag = label || (id ? `Question '${id}': ` : "Question: ");
  const marks = q.marks;
  if (marks !== null && marks !== undefined && (!Number.isInteger(marks) || marks <= 0 || marks > 1000)) {
    problems.push(`${tag}marks must be a positive integer up to 1000 (got ${marks}).`);
  }
  if (q.type_key === "multiple_choice") {
    const correct = Array.isArray(q.mcq_options)
      ? q.mcq_options.filter((o) => o?.is_correct).length
      : 0;
    if (correct !== 1) {
      problems.push(`${tag}multiple-choice question must have exactly one correct option (found ${correct}).`);
    }
  }
  for (const part of Array.isArray(q.parts) ? q.parts : []) {
    problems.push(...validateQuestion(part, tag));
  }
  return problems;
}

const SLOTS = ["body", "hint", "answer", "solution", "marking_criteria"];

function rewriteAssetRefs(q, idMap) {
  for (const slot of SLOTS) {
    for (const block of q[slot] ?? []) {
      const old = block?.content?.asset_path;
      if (typeof old === "string" && idMap.has(old)) {
        block.content = { ...block.content, asset_path: idMap.get(old) };
      }
    }
  }
  for (const option of q.mcq_options ?? []) {
    for (const block of option.content ?? []) {
      const old = block?.content?.asset_path;
      if (typeof old === "string" && idMap.has(old)) {
        block.content = { ...block.content, asset_path: idMap.get(old) };
      }
    }
  }
  for (const asset of q.assets ?? []) {
    const mapped = idMap.get(String(asset.asset_id));
    if (mapped) {
      asset.asset_id = mapped;
      asset.file_path = mapped;
    }
  }
  for (const part of q.parts ?? []) rewriteAssetRefs(part, idMap);
}

function rewriteStimulusRefs(stimulus, idMap) {
  for (const block of stimulus.blocks ?? []) {
    const old = block?.content?.asset_path;
    if (typeof old === "string" && idMap.has(old)) {
      block.content = { ...block.content, asset_path: idMap.get(old) };
    }
  }
}

// Resolve a question's node refs (codes, then full paths, then legacy ids)
// to fresh template node ids; parts inherit the parent type key.
function remapQuestion(q, maps, parentType = null) {
  const pick = (refs) => {
    const out = [];
    for (const ref of refs ?? []) {
      const target = maps.code.get(String(ref)) ?? maps.path.get(String(ref)) ?? maps.id.get(String(ref));
      if (target && !out.includes(target)) out.push(target);
    }
    return out;
  };
  // Path-suffix match: the question's full path may omit the year root or
  // the template gained one since the question was classified. Longest
  // trailing match wins, and only when it is unique.
  const suffixResolve = (ref) => {
    const segs = String(ref).split(" / ");
    for (let len = segs.length; len >= 1; len -= 1) {
      const tail = segs.slice(-len).map((s) => s.trim().toLowerCase()).join(" ");
      let hit = null;
      let seen = 0;
      for (const entry of maps.paths) {
        if (entry.length < len) continue;
        if (entry.slice(-len).join(" ") === tail) {
          seen += 1;
          hit = entry[0];
          if (seen > 1) break;
        }
      }
      if (seen === 1) return hit;
      if (seen > 1) return null;
    }
    return null;
  };
  const suffixPick = (refs) => {
    const out = [];
    for (const ref of refs ?? []) {
      const target = suffixResolve(ref);
      if (target && !out.includes(target)) out.push(target);
    }
    return out;
  };
  let ids = pick(q.node_codes);
  if (!ids.length) ids = pick(q.node_names);
  if (!ids.length) ids = suffixPick(q.node_names);
  if (!ids.length) ids = pick(q.node_ids);
  q.node_ids = ids;
  if (!q.type_key && parentType) q.type_key = parentType;
  const type = q.type_key ?? parentType;
  for (const part of q.parts ?? []) remapQuestion(part, maps, type);
}

function buildMaps(nodes) {
  const maps = {
    code: new Map(),
    path: new Map(),
    id: new Map(),
    nodes: new Map(),
    pathText: new Map(),
    paths: [],
  };
  const walk = (list, prefix) => {
    for (const n of list) {
      maps.id.set(n.node_id, n.node_id);
      if (n.code) maps.code.set(String(n.code), n.node_id);
      maps.nodes.set(n.node_id, n);
      const full = prefix ? `${prefix} / ${n.name}` : n.name;
      maps.path.set(full, n.node_id);
      maps.pathText.set(n.node_id, full);
      maps.paths.push([n.node_id, ...full.split(" / ").map((s) => s.trim().toLowerCase())]);
      walk(n.children ?? [], full);
    }
  };
  walk(nodes, "");

  // Some course declarations store nodes as a flat list with parent_node_id
  // links rather than nested children. Reconstruct full paths from those
  // links so imported node_names remain valid after remapping.
  const pathFor = (node, seen = new Set()) => {
    if (!node || seen.has(node.node_id)) return node?.name ?? "";
    const nextSeen = new Set(seen).add(node.node_id);
    const parent = node.parent_node_id ? maps.nodes.get(node.parent_node_id) : null;
    const parentPath = parent ? pathFor(parent, nextSeen) : "";
    return parentPath ? `${parentPath} / ${node.name}` : node.name;
  };
  for (const node of maps.nodes.values()) {
    const full = pathFor(node);
    maps.pathText.set(node.node_id, full);
    maps.path.set(full, node.node_id);
  }
  maps.paths = [...maps.nodes.values()].map((node) => [
    node.node_id,
    ...pathFor(node).split(" / ").map((s) => s.trim().toLowerCase()),
  ]);
  return maps;
}

// Keep the most-specific classification first, then add every ancestor so
// direct node membership and parent filters agree with the syllabus tree.
function expandClassificationAncestors(q, maps, inheritedIds = []) {
  const ids = [];
  const ownIds = q.node_ids ?? [];
  const ownHasDotPoint = ownIds.some((id) => /-D\d+$/.test(maps.nodes.get(id)?.code ?? ""));
  const sourceIds = ownHasDotPoint || !inheritedIds.length ? ownIds : inheritedIds;
  for (const initialId of sourceIds) {
    let currentId = initialId;
    while (currentId && !ids.includes(currentId)) {
      ids.push(currentId);
      currentId = maps.nodes.get(currentId)?.parent_node_id ?? null;
    }
  }
  if (ids.length) {
    q.node_ids = ids;
    q.node_codes = ids
      .map((id) => maps.nodes.get(id)?.code)
      .filter(Boolean);
    q.node_names = ids
      .map((id) => maps.pathText.get(id))
      .filter(Boolean);
  }
  for (const part of q.parts ?? []) expandClassificationAncestors(part, maps, ids);
}

function collectDescendantTags(q) {
  const tags = new Set(q.tags ?? []);
  for (const part of q.parts ?? []) {
    for (const tag of collectDescendantTags(part)) tags.add(tag);
  }
  return tags;
}

function inheritTags(q, inheritedTags = [], fallbackTags = []) {
  const ownTags = Array.isArray(q.tags) ? q.tags : [];
  const tags = ownTags.length
    ? ownTags
    : inheritedTags.length
      ? inheritedTags
      : [...collectDescendantTags(q)].length
        ? [...collectDescendantTags(q)]
        : fallbackTags;
  if (tags.length) q.tags = [...new Set(tags)];
  for (const part of q.parts ?? []) inheritTags(part, q.tags ?? [], fallbackTags);
}

function countNested(q, depth = 0) {
  let total = 1;
  for (const part of q.parts ?? []) total += countNested(part, depth + 1);
  return total;
}

function blockText(blocks) {
  return (blocks ?? []).map((b) => String(b?.content?.text ?? b?.content?.latex ?? "")).join(" ");
}

function questionFingerprint(q) {
  const parts = (q.parts ?? []).map((p) => questionFingerprint(p)).join(";");
  return `${q.part_label ?? ""}|${q.type_key ?? ""}|${q.marks ?? ""}|${blockText(q.body)}|${parts}`;
}

// Ids already assigned in the shipped bundle, keyed by source identity +
// body fingerprint, so a rebuild keeps them instead of reshuffling.
// Ambiguous keys (same source and body twice) are dropped: no match is
// safe, a wrong match would attach an id to the wrong question.
async function loadExistingIdSeeds(outPath) {
  const seeds = new Map();
  if (!fs.existsSync(outPath)) return seeds;
  try {
    const zip = await JSZip.loadAsync(fs.readFileSync(outPath));
    const payload = JSON.parse(await zip.file("course.json").async("string"));
    const counts = new Map();
    const walk = (q, parentKey) => {
      const s = q.source ?? {};
      const key = parentKey
        ? `${parentKey}/${q.part_label ?? ""}`
        : `${s.name ?? ""}|${s.original_question_no ?? ""}`;
      const composite = `${key}#${questionFingerprint(q)}`;
      counts.set(composite, (counts.get(composite) ?? 0) + 1);
      if (isValidQuestionId(q.question_id)) seeds.set(composite, String(q.question_id));
      for (const part of q.parts ?? []) walk(part, key);
    };
    for (const q of payload.questions ?? []) walk(q, null);
    for (const [composite, n] of counts) if (n > 1) seeds.delete(composite);
  } catch { /* unreadable existing bundle: seed nothing, assign fresh ids */ }
  return seeds;
}

function normalizeQuestionIdentity(q, {
  parentId = null,
  parentSource = {},
  topIndex,
  partIndex = 0,
  yearHint,
  courseName,
  courseId,
  usedIds,
  questionIdMap,
  idSeeds = null,
  identityKey = null,
}) {
  const raw = String(q.question_id ?? "").trim();

  const inherited = parentId ? parentSource : {};
  const source = { ...inherited, ...(q.source ?? {}) };
  if (!source.name) source.name = `${yearHint} HSC ${courseName}`;
  if (!source.year && /^20\d{2}$/.test(yearHint)) source.year = Number(yearHint);
  if (!source.original_question_no) {
    const match = raw.match(/(?:q|hsc)(\d+)$/i);
    if (match) source.original_question_no = match[1];
  }
  q.source = source;

  const key = identityKey ?? `${source.name}|${source.original_question_no ?? ""}`;
  const seeded = idSeeds?.get(`${key}#${questionFingerprint(q)}`);
  // Authored ids are local labels only: keep one only when it is already a
  // canonical 6-character id and unused, otherwise assign a fresh one.
  // An id seeded from the previous shipped bundle wins over both, so ids
  // stay constant across rebuilds.
  let candidate = seeded && isValidQuestionId(seeded) && !usedIds.has(seeded)
    ? seeded
    : isValidQuestionId(raw) && !usedIds.has(raw) ? raw : newQuestionId();
  while (usedIds.has(candidate)) candidate = newQuestionId();
  if (raw && candidate !== raw && questionIdMap && !questionIdMap.has(raw)) {
    questionIdMap.set(raw, candidate);
  }
  q.question_id = candidate;
  usedIds.add(candidate);
  q.parent_question_id = parentId;

  for (let index = 0; index < (q.parts ?? []).length; index += 1) {
    normalizeQuestionIdentity(q.parts[index], {
      parentId: candidate,
      parentSource: source,
      topIndex,
      partIndex: index + 1,
      yearHint,
      courseName,
      courseId,
      usedIds,
      questionIdMap,
      idSeeds,
      identityKey: `${key}/${q.parts[index].part_label ?? ""}`,
    });
  }
}

function approve(q) {
  q.review_status = "approved";
  for (const part of q.parts ?? []) approve(part);
}

async function buildOne(template) {
  const bundle = buildTemplateBundle(template);
  const dir = path.join(templatesDir, template.id);
  const outPath = path.join(dir, `${template.id}.qb`);
  const qbxFiles = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith(".qbx")).sort()
    : [];

  if (!qbxFiles.length && fs.existsSync(outPath) && !force) {
    return { id: template.id, skipped: true };
  }

  const idSeeds = await loadExistingIdSeeds(outPath);

  const maps = buildMaps(bundle.course.nodes);
  const questions = [];
  const stimuli = [];
  const questionStimuli = [];
  const seenStimulusIds = new Set();
  // assetId bytes appear once per distinct content; identical image names
  // in different years with different bytes are renamed, not overwritten.
  const hashToId = new Map();
  const usedAssetIds = new Set();
  const assetBlobs = new Map(); // newId -> { bytes, ext }
  let nestedCount = 0;
  let unclassified = 0;
  const addedTags = [];

  for (const file of qbxFiles) {
    const zip = await JSZip.loadAsync(fs.readFileSync(path.join(dir, file)));
    const payload = JSON.parse(await zip.file("questions.json").async("string"));
    const yearHint = file.slice(0, 4);

    const idMap = new Map();
    for (const entryPath of Object.keys(zip.files)) {
      if (!entryPath.startsWith("assets/")) continue;
      const entry = zip.files[entryPath];
      if (entry.dir) continue;
      const filename = entryPath.split("/").pop();
      const oldId = filename.replace(/\.[^.]*$/, "");
      const ext = filename.includes(".") ? filename.split(".").pop() : "bin";
      const bytes = await entry.async("nodebuffer");
      const hash = sha256(bytes);
      let target;
      if (hashToId.has(hash)) {
        target = hashToId.get(hash);
      } else if (!usedAssetIds.has(oldId)) {
        target = oldId;
      } else {
        target = `${oldId}-${hash.slice(0, 8)}`;
      }
      hashToId.set(hash, target);
      usedAssetIds.add(target);
      if (!assetBlobs.has(target)) assetBlobs.set(target, { bytes, ext });
      idMap.set(oldId, target);
    }

    const questionIdMap = new Map();
    for (let topIndex = 0; topIndex < (payload.questions ?? []).length; topIndex += 1) {
      const q = payload.questions[topIndex];
      rewriteAssetRefs(q, idMap);
      remapQuestion(q, maps);
      expandClassificationAncestors(q, maps);
      normalizeQuestionIdentity(q, {
        topIndex: topIndex + 1,
        yearHint,
        courseName: bundle.course.name,
        courseId: bundle.course.course_id,
        usedIds: new Set(questions.flatMap((item) => {
          const ids = [];
          const walk = (node) => { ids.push(node.question_id); for (const part of node.parts ?? []) walk(part); };
          walk(item);
          return ids;
        })),
        questionIdMap,
        idSeeds,
      });
      inheritTags(q, [], bundle.course.tags.includes("problem_solving") ? ["problem_solving"] : []);
      approve(q);
      if (!q.node_ids?.length) unclassified += 1;
      nestedCount += countNested(q);
      if (nestedCount > MAX_BUNDLE_QUESTIONS) {
        throw new Error(`${template.id}: too many questions (over ${MAX_BUNDLE_QUESTIONS})`);
      }
      const problems = validateQuestion(q);
      if (problems.length) throw new Error(`${template.id} ${file}: ${problems[0]}`);
      questions.push(q);
    }

    for (const stimulus of payload.stimuli ?? []) {
      rewriteStimulusRefs(stimulus, idMap);
      if (seenStimulusIds.has(stimulus.stimulus_id)) {
        stimulus.stimulus_id = `${stimulus.stimulus_id}-${yearHint}`;
      }
      seenStimulusIds.add(stimulus.stimulus_id);
      stimuli.push(stimulus);
    }
    for (const link of payload.question_stimuli ?? []) {
      const authoredId = String(link.question_id ?? "").trim();
      questionStimuli.push(
        questionIdMap.has(authoredId)
          ? { ...link, question_id: questionIdMap.get(authoredId) }
          : link,
      );
    }
  }

  // Question tags must be in the course tag list or applyCourseBundle
  // rejects them; collect everything referenced so the bank imports cleanly.
  const tagSet = new Set(bundle.course.tags);
  const collectTags = (q) => {
    for (const tag of q.tags ?? []) {
      if (!tagSet.has(tag)) {
        tagSet.add(tag);
        addedTags.push(tag);
      }
    }
    for (const part of q.parts ?? []) collectTags(part);
  };
  questions.forEach(collectTags);
  bundle.course.tags = [...bundle.course.tags, ...addedTags];

  const courseJson = {
    export_schema_version: EXPORT_SCHEMA_VERSION,
    exported_at: new Date().toISOString(),
    includes: {
      course_structure: true,
      questions: true,
      images: assetBlobs.size > 0,
      learning_data: false,
      typed_answers: false,
      generated_files: false,
      stimuli: stimuli.length > 0,
      question_stimuli: questionStimuli.length > 0,
      drawing_notebooks: false,
    },
    course: bundle.course,
    questions,
    learning: null,
    stimuli,
    question_stimuli: questionStimuli,
    drawing_notebooks: [],
  };

  const zip = new JSZip();
  zip.file("course.json", JSON.stringify(courseJson), {
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  for (const [assetId, { bytes, ext }] of assetBlobs) {
    zip.file(`assets/${assetId}.${ext}`, bytes, {
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });
  }
  zip.file(
    "README.txt",
    [
      `${bundle.course.name} — Quaestio course bundle`,
      "",
      "Contents:",
      "- course.json: course structure, difficulty and tag definitions, and the questions listed in it.",
      assetBlobs.size
        ? `- assets/: images and diagrams referenced by the questions (${assetBlobs.size} file(s)).`
        : null,
      "- learning: not included.",
      "- Generated test files are not included; regenerate them from the questions.",
      "",
      "Installs as a new course; replaces nothing.",
    ]
      .filter((line) => line !== null)
      .join("\n") + "\n"
  );

  fs.mkdirSync(dir, { recursive: true });
  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  // Write via a temp name so an interrupted run cannot tear the shipped file.
  fs.writeFileSync(`${outPath}.tmp`, buffer);
  fs.renameSync(`${outPath}.tmp`, outPath);
  for (const file of qbxFiles) fs.unlinkSync(path.join(dir, file));

  return {
    id: template.id,
    merged: qbxFiles.length,
    top: questions.length,
    nested: nestedCount,
    assets: assetBlobs.size,
    unclassified,
    addedTags,
    bytes: buffer.length,
  };
}

const results = [];
for (const template of COURSE_TEMPLATES) {
  if (requestedCourses.size > 0 && !requestedCourses.has(template.id)) continue;
  const r = await buildOne(template);
  results.push(r);
  console.log(
    r.skipped
      ? `${r.id}: skipped (already built)`
      : `${r.id}: ${r.merged} .qbx -> 1 .qb | ${r.top} questions (${r.nested} nested) | ${r.assets} assets | ${r.unclassified} unclassified | ${r.bytes} bytes`
  );
}

const totals = results.reduce(
  (acc, r) => {
    if (r.skipped) return acc;
    acc.banks += 1;
    acc.top += r.top;
    acc.nested += r.nested;
    acc.assets += r.assets;
    acc.bytes += r.bytes;
    return acc;
  },
  { banks: 0, top: 0, nested: 0, assets: 0, bytes: 0 }
);
console.log(
  `Done: ${totals.banks} banks, ${totals.top} questions, ${totals.assets} assets, ${(totals.bytes / 1048576).toFixed(1)} MiB shipped`
);
