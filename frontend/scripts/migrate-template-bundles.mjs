import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

import { COURSE_TEMPLATES, buildTemplateBundle } from "../src/lib/courseTemplates.ts";

const templatesDir = path.resolve(new URL("../public/templates/hsc", import.meta.url).pathname);
const dotPointPattern = /-D\d+$/;

function key(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function similarity(left, right) {
  const a = key(left);
  const b = key(right);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return Math.min(a.length, b.length) / Math.max(a.length, b.length);
  const wordsA = new Set(String(left).toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const wordsB = new Set(String(right).toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const overlap = [...wordsA].filter((word) => wordsB.has(word)).length;
  return overlap / Math.max(1, new Set([...wordsA, ...wordsB]).size);
}

function indexNodes(nodes) {
  const byId = new Map(nodes.map((node) => [node.node_id, node]));
  const byCode = new Map(nodes.filter((node) => node.code).map((node) => [String(node.code), node]));
  const byName = new Map();
  const paths = new Map();
  for (const node of nodes) {
    const names = [];
    let current = node;
    while (current) {
      names.unshift(current.name);
      current = byId.get(current.parent_node_id);
    }
    paths.set(node.node_id, names);
    const list = byName.get(node.name) ?? [];
    list.push(node);
    byName.set(node.name, list);
  }
  return { byId, byCode, byName, paths };
}

function expandAncestors(question, index, inheritedIds = []) {
  const own = question.node_ids ?? [];
  const source = own.length ? own : inheritedIds;
  const ids = [];
  for (const initial of source) {
    let current = initial;
    while (current && !ids.includes(current)) {
      ids.push(current);
      current = index.byId.get(current)?.parent_node_id ?? null;
    }
  }
  if (ids.length) {
    question.node_ids = ids;
    question.node_codes = ids.map((id) => index.byId.get(id)?.code).filter(Boolean);
    question.node_names = ids.map((id) => index.paths.get(id)?.join(" / ")).filter(Boolean);
  }
  for (const part of question.parts ?? []) expandAncestors(part, index, ids);
}

function remapQuestion(question, oldIndex, newIndex, inheritedIds = []) {
  const mapped = [];
  for (const oldId of question.node_ids ?? []) {
    const oldNode = oldIndex.byId.get(oldId);
    if (!oldNode) continue;
    let candidate;
    if (dotPointPattern.test(oldNode.code ?? "")) {
      const candidates = (newIndex.byName.get(oldNode.name) ?? []).filter((node) => dotPointPattern.test(node.code ?? ""));
      const oldPath = oldIndex.paths.get(oldId) ?? [];
      const oldTopic = oldPath.length > 1 ? oldPath[oldPath.length - 2] : "";
      candidate = [...candidates].sort((left, right) => {
        const leftPath = newIndex.paths.get(left.node_id) ?? [];
        const rightPath = newIndex.paths.get(right.node_id) ?? [];
        return similarity(rightPath[rightPath.length - 2], oldTopic) - similarity(leftPath[leftPath.length - 2], oldTopic);
      })[0];
    }
    candidate ??= newIndex.byCode.get(String(oldNode.code));
    if (!candidate) {
      const oldPath = oldIndex.paths.get(oldId)?.join(" / ");
      candidate = [...newIndex.byId.values()].find((node) => (newIndex.paths.get(node.node_id)?.join(" / ")) === oldPath);
    }
    if (candidate && !mapped.includes(candidate.node_id)) mapped.push(candidate.node_id);
  }
  const hasDot = mapped.some((id) => dotPointPattern.test(newIndex.byId.get(id)?.code ?? ""));
  if (!hasDot) {
    const scope = new Set(mapped.length ? mapped : inheritedIds ?? []);
    const descendants = [...newIndex.byId.values()].filter((node) => {
      if (!dotPointPattern.test(node.code ?? "")) return false;
      let current = node.parent_node_id;
      while (current) {
        if (scope.has(current)) return true;
        current = newIndex.byId.get(current)?.parent_node_id ?? null;
      }
      return false;
    });
    const oldYear = [...(oldIndex.paths.get((question.node_ids ?? [])[0]) ?? [])].find((name) => name === "Year 11" || name === "Year 12");
    const candidates = descendants.length
      ? descendants
      : [...newIndex.byId.values()].filter((node) => dotPointPattern.test(node.code ?? "") && (!oldYear || (newIndex.paths.get(node.node_id) ?? []).includes(oldYear)));
    const questionText = JSON.stringify(question);
    const fallback = candidates.sort((left, right) => similarity(right.name, questionText) - similarity(left.name, questionText))[0];
    if (fallback) mapped.push(fallback.node_id);
  }
  question.node_ids = mapped.length ? mapped : [...(inheritedIds ?? [])];
  for (const part of question.parts ?? []) remapQuestion(part, oldIndex, newIndex, question.node_ids);
}

function walkQuestions(questions, callback) {
  for (const question of questions ?? []) {
    callback(question);
    walkQuestions(question.parts, callback);
  }
}

function questionText(question) {
  return JSON.stringify([
    question.body,
    question.prompt,
    question.stem,
    question.question_text,
    question.mcq_options,
  ]).toLocaleLowerCase();
}

function ancestorsOf(nodeId, index) {
  const ids = [];
  let current = nodeId;
  while (current) {
    ids.push(current);
    current = index.byId.get(current)?.parent_node_id ?? null;
  }
  return ids;
}

function repairStudiesOfReligionBranches(question, index) {
  const courseId = String(index.byId.values().next().value?.course_id ?? "");
  if (!courseId.startsWith("studies-of-religion-")) return;

  const text = questionText(question);
  const branchKeywords = [
    ["Buddhism", ["buddh", "sangha", "noble truth", "wesak", "dhamma"]],
    ["Christianity", ["christ", "jesus", "baptism", "church", "christian"]],
    ["Hinduism", ["hindu", "shiva", "vishnu", "gandhi", "puja", "dharma", "karma"]],
    ["Islam", ["islam", "muslim", "qur", "allah", "mosque", "hajj"]],
    ["Judaism", ["jew", "judaism", "torah", "synagogue", "shabbat"]],
  ];
  const postKeywords = [
    ["HSC-M1-T2", ["aboriginal", "dreaming", "land rights", "native title", "mabo", "wik", "uluru", "dispossession", "stolen generation", "kinship", "ceremonial", "reconciliation"]],
    ["HSC-M1-T3", ["ecumen", "interfaith", "religious expression", "national council", "nsw ecumenical"]],
    ["HSC-M1-T1", ["new age", "secular", "religious landscape", "census", "migration", "immigration", "denomination", "religious affiliation", "multicultural"]],
  ];

  for (const moduleCode of ["PRE-M2", "HSC-M2", "HSC-M1"]) {
    const branchIds = [...index.byCode.values()]
      .filter((node) => node.code?.startsWith(`${moduleCode}-T`))
      .map((node) => node.node_id);
    if (branchIds.length < 2) continue;
    const branchForId = (id) => {
      const chain = ancestorsOf(id, index);
      return branchIds.find((branchId) => chain.includes(branchId));
    };
    const present = [...new Set((question.node_ids ?? []).map(branchForId).filter(Boolean))];
    if (present.length < 2) continue;

    let target;
    if (moduleCode === "HSC-M1") {
      target = postKeywords.find(([, keywords]) => keywords.some((keyword) => text.includes(keyword)))?.[0];
    } else {
      const named = branchKeywords.find(([name, keywords]) => keywords.some((keyword) => text.includes(keyword)));
      target = named && present.find((branchId) => index.byId.get(branchId)?.name === named[0]);
    }
    const targetId = target
      ? (index.byCode.get(target)?.node_id ?? target)
      : present[0];
    question.node_ids = (question.node_ids ?? []).filter((id) => {
      const branch = branchForId(id);
      return !branch || branch === targetId;
    });
    if (!(question.node_ids ?? []).some((id) => dotPointPattern.test(index.byId.get(id)?.code ?? ""))) {
      const descendants = [...index.byId.values()].filter((node) => {
        if (!dotPointPattern.test(node.code ?? "")) return false;
        return ancestorsOf(node.node_id, index).includes(targetId);
      });
      const fallback = descendants.sort((left, right) => similarity(right.name, text) - similarity(left.name, text))[0];
      if (fallback) question.node_ids = [...(question.node_ids ?? []), fallback.node_id];
    }
  }
  for (const part of question.parts ?? []) repairStudiesOfReligionBranches(part, index);
}

const templateById = new Map(COURSE_TEMPLATES.map((template) => [template.id, template]));
const requested = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const ids = requested.length ? requested : [...templateById.keys()];

for (const id of ids) {
  const template = templateById.get(id);
  if (!template) throw new Error(`Unknown template: ${id}`);
  const bundlePath = path.join(templatesDir, id, `${id}.qb`);
  const archive = await JSZip.loadAsync(await fs.readFile(bundlePath));
  const courseJson = JSON.parse(await archive.file("course.json").async("string"));
  const oldIndex = indexNodes(courseJson.course.nodes ?? []);
  const replacement = buildTemplateBundle(template);
  const newIndex = indexNodes(replacement.course.nodes ?? []);

  walkQuestions(courseJson.questions, (question) => remapQuestion(question, oldIndex, newIndex));
  if (id.startsWith("studies-of-religion-")) {
    walkQuestions(courseJson.questions, (question) => repairStudiesOfReligionBranches(question, newIndex));
  }
  walkQuestions(courseJson.questions, (question) => expandAncestors(question, newIndex));
  courseJson.course = replacement.course;

  archive.file("course.json", JSON.stringify(courseJson));
  const temporary = `${bundlePath}.migrating`;
  await fs.writeFile(temporary, await archive.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  await fs.rename(temporary, bundlePath);
  console.log(`${id}: migrated ${courseJson.questions?.length ?? 0} top-level questions`);
}
