import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import JSZip from "jszip";

const templatesRoot = path.resolve(process.cwd(), "public/templates/hsc");
const dotPointPattern = /-D\d+$/;

async function readBundle(bundlePath) {
  const archive = await JSZip.loadAsync(await fs.readFile(bundlePath));
  return JSON.parse(await archive.file("course.json").async("string"));
}

test("all shipped template questions have dot points and ancestor classifications", async () => {
  const entries = await fs.readdir(templatesRoot, { withFileTypes: true });
  const templateDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  assert.equal(templateDirs.length, 34, "the shipped template set should contain 34 templates");

  let questionCount = 0;
  for (const templateId of templateDirs) {
    const bundlePath = path.join(templatesRoot, templateId, `${templateId}.qb`);
    const payload = await readBundle(bundlePath);
    const nodes = payload.course.nodes ?? [];
    const byId = new Map(nodes.map((node) => [node.node_id, node]));
    const byCode = new Map(nodes.filter((node) => node.code).map((node) => [node.code, node]));
    const paths = new Map();

    for (const node of nodes) {
      const chain = [];
      const seen = new Set();
      let current = node;
      while (current && !seen.has(current.node_id)) {
        seen.add(current.node_id);
        chain.push(current.name);
        current = byId.get(current.parent_node_id);
      }
      paths.set(node.node_id, chain.reverse().join(" / "));
    }

    const visitQuestions = (questions, parentLabel = "") => {
      for (const question of questions ?? []) {
      questionCount += 1;
      const label = `${templateId}/${question.question_id ?? question.part_label ?? "part"}${parentLabel}`;
      const ids = question.node_ids ?? [];
      const codes = question.node_codes ?? [];
      const names = question.node_names ?? [];
      assert.ok(ids.length > 0, `${label} has no syllabus classification`);
      assert.ok(codes.some((code) => dotPointPattern.test(code)), `${label} has no syllabus dot point`);
      assert.ok((question.tags ?? []).length > 0, `${label} has no tags`);
      assert.equal(new Set(ids).size, ids.length, `${label} repeats a node ID`);
      assert.equal(new Set(codes).size, codes.length, `${label} repeats a node code`);

      for (const id of ids) {
        assert.ok(byId.has(id), `${label} references an unknown node ID ${id}`);
        assert.ok(codes.includes(byId.get(id).code), `${label} is missing code ${byId.get(id).code}`);
        assert.ok(names.includes(paths.get(id)), `${label} is missing path ${paths.get(id)}`);
      }

      for (const id of ids.filter((nodeId) => dotPointPattern.test(byId.get(nodeId)?.code ?? ""))) {
        let current = byId.get(id);
        while (current?.parent_node_id) {
          const parent = byId.get(current.parent_node_id);
          assert.ok(parent, `${label} has a broken parent link above ${id}`);
          assert.ok(ids.includes(parent.node_id), `${label} is missing parent node ${parent.code}`);
          assert.ok(codes.includes(parent.code), `${label} is missing parent code ${parent.code}`);
          current = parent;
        }
      }
      visitQuestions(question.parts, `${label} part`);
      }
    }
    visitQuestions(payload.questions);
  }

  assert.ok(questionCount > 0, "the template audit should inspect at least one question");
});

test("all shipped template question tags are declared by the course", async () => {
  const entries = await fs.readdir(templatesRoot, { withFileTypes: true });
  const templateDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

  for (const templateId of templateDirs) {
    const payload = await readBundle(path.join(templatesRoot, templateId, `${templateId}.qb`));
    const allowed = new Set(payload.course.tags ?? []);
    const visitQuestions = (questions, parentLabel = "") => {
      for (const question of questions ?? []) {
        const label = `${templateId}/${question.question_id ?? question.part_label ?? "part"}${parentLabel}`;
        for (const tag of question.tags ?? []) {
          assert.ok(allowed.has(tag), `${label} uses undeclared tag ${tag}`);
        }
        visitQuestions(question.parts, `${label} part`);
      }
    };
    visitQuestions(payload.questions);
  }
});

test("Studies of Religion post-1945 classifications cover every topic", async () => {
  for (const templateId of ["studies-of-religion-1", "studies-of-religion-2"]) {
    const payload = await readBundle(path.join(templatesRoot, templateId, `${templateId}.qb`));
    const nodes = payload.course.nodes ?? [];
    const byId = new Map(nodes.map((node) => [node.node_id, node]));
    const byCode = new Map(nodes.map((node) => [node.code, node]));
    const topicCodes = ["HSC-M1-T1", "HSC-M1-T2", "HSC-M1-T3"];
    const dotCounts = topicCodes.map((code) => nodes.filter((node) => node.parent_node_id === byCode.get(code)?.node_id).length);
    assert.deepEqual(dotCounts, [8, 15, 6], `${templateId} has the expected post-1945 dot-point split`);

    const questionCounts = new Map(topicCodes.map((code) => [code, 0]));
    const visit = (questions) => {
      for (const question of questions ?? []) {
        const dot = (question.node_codes ?? []).find((code) => dotPointPattern.test(code));
        let node = byCode.get(dot);
        while (node && !topicCodes.includes(node.code)) node = byId.get(node.parent_node_id);
        if (node) questionCounts.set(node.code, questionCounts.get(node.code) + 1);
        visit(question.parts);
      }
    };
    visit(payload.questions);
    assert.ok([...questionCounts.values()].every((count) => count > 0), `${templateId} has questions under all post-1945 topics`);
  }
});

test("Studies of Religion classifications do not union unrelated sibling branches", async () => {
  for (const templateId of ["studies-of-religion-1", "studies-of-religion-2"]) {
    const payload = await readBundle(path.join(templatesRoot, templateId, `${templateId}.qb`));
    const nodes = payload.course.nodes ?? [];
    const byId = new Map(nodes.map((node) => [node.node_id, node]));
    const byCode = new Map(nodes.map((node) => [node.code, node]));
    const branchFor = (code, moduleCode) => {
      let node = byCode.get(code);
      while (node && node.code !== moduleCode) {
        const parent = byId.get(node.parent_node_id);
        if (parent?.code === moduleCode) return node.code;
        node = byId.get(node.parent_node_id);
      }
      return null;
    };
    const visit = (questions) => {
      for (const question of questions ?? []) {
        for (const moduleCode of ["PRE-M2", "HSC-M2", "HSC-M1"]) {
          const branches = new Set((question.node_codes ?? [])
            .map((code) => branchFor(code, moduleCode))
            .filter(Boolean));
          assert.ok(
            branches.size <= 1,
            `${templateId}/${question.question_id ?? "part"} has unrelated ${moduleCode} branches: ${[...branches].join(", ")}`,
          );
        }
        visit(question.parts);
      }
    };
    visit(payload.questions);
  }
});
