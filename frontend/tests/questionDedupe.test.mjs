import test from "node:test";
import assert from "node:assert/strict";
import { dedupeBlocks, dedupeOptions, dedupeQuestion, dedupeQuestions, questionFingerprint } from "../src/lib/questionDedupe.ts";

const text = (value) => ({ block_type: "text", content: { text: value } });

test("adjacent duplicate body blocks collapse, positions reindex", () => {
  const out = dedupeBlocks([text("A"), text("B"), text("B"), text("C")]);
  assert.deepEqual(out.map((block) => block.content.text), ["A", "B", "C"]);
  assert.deepEqual(out.map((block) => block.position), [0, 1, 2]);
});

test("a repeated contiguous run collapses to one copy", () => {
  const out = dedupeBlocks([text("A"), text("B"), text("A"), text("B")]);
  assert.deepEqual(out.map((block) => block.content.text), ["A", "B"]);
});

test("three identical blocks collapse to one", () => {
  const out = dedupeBlocks([text("A"), text("A"), text("A")]);
  assert.equal(out.length, 1);
});

test("duplicate options collapse and keep the correct answer", () => {
  const out = dedupeOptions([
    { content: [text("A")], is_correct: false },
    { content: [text("B")], is_correct: false },
    { content: [text("C")], is_correct: false },
    { content: [text("A")], is_correct: true },
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].content[0].content.text, "A");
  assert.equal(out[0].is_correct, true);
  assert.equal(out[2].position, 2);
});

test("an MCQ whose every option is identical is left alone", () => {
  const options = [{ content: [text("A")] }, { content: [text("A")] }];
  assert.equal(dedupeOptions(options), options);
});

test("an MCQ that would collapse to two choices is left alone", () => {
  const options = [
    { content: [text("A")] },
    { content: [text("B")] },
    { content: [text("A")] },
    { content: [text("B")] },
  ];
  assert.equal(dedupeOptions(options), options);
});

const image = (path, alt, caption = null) => ({
  block_type: "image",
  content: { asset_path: path, alt_text: alt, caption },
});

test("the same image with different alt text collapses", () => {
  const out = dedupeBlocks([
    text("A"),
    image("asset_1", "first description"),
    text("B"),
    image("asset_1", "second description"),
  ]);
  assert.deepEqual(out.map((block) => block.block_type), ["text", "image", "text"]);
  assert.deepEqual(out.map((block) => block.position), [0, 1, 2]);
});

test("different images stay in the body", () => {
  const blocks = [image("asset_1", "one"), image("asset_2", "two")];
  assert.equal(dedupeBlocks(blocks), blocks);
});

test("the same image with a different caption stays", () => {
  const blocks = [image("asset_1", "one", "before"), image("asset_1", "one", "after")];
  assert.equal(dedupeBlocks(blocks), blocks);
});

test("an asset resolver collapses identical bytes at different paths", () => {
  const out = dedupeBlocks(
    [image("asset_a", "one"), image("asset_b", "two")],
    (path) => (path === "asset_b" ? "asset_a" : path)
  );
  assert.equal(out.length, 1);
  assert.equal(out[0].content.asset_path, "asset_a");
});

test("duplicate options with the same image and different alt text collapse", () => {
  const out = dedupeOptions([
    { content: [image("asset_1", "one")] },
    { content: [text("B")] },
    { content: [text("C")] },
    { content: [image("asset_1", "two")], is_correct: true },
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].is_correct, true);
});

test("parts are cleaned recursively and the original is untouched", () => {
  const source = {
    body: [text("stem"), text("stem")],
    parts: [{ body: [text("part"), text("part")] }],
  };
  const out = dedupeQuestion(source);
  assert.equal(source.body.length, 2);
  assert.equal(source.parts[0].body.length, 2);
  assert.equal(out.body.length, 1);
  assert.equal(out.parts[0].body.length, 1);
});

test("answer, solution and marking criteria sections are cleaned too", () => {
  const source = {
    body: [text("stem")],
    answer: [text("4"), text("4")],
    solution: [text("because"), text("because")],
    marking_criteria: [text("1 mark"), text("1 mark")],
  };
  const out = dedupeQuestion(source);
  assert.equal(out.answer.length, 1);
  assert.equal(out.solution.length, 1);
  assert.equal(out.marking_criteria.length, 1);
  assert.equal(source.answer.length, 2);
});

test("identical sibling parts collapse to one", () => {
  const part = (label) => ({ part_label: label, body: [text("same")], marks: 1 });
  const out = dedupeQuestion({ body: [text("stem")], parts: [part("a"), part("a"), part("b")] });
  assert.deepEqual(out.parts.map((p) => p.part_label), ["a", "b"]);
});

test("whole questions that differ only by id collapse to the first", () => {
  const questions = [
    { question_id: "q1", type_key: "short_answer", marks: 2, body: [text("same")], answer: [text("yes")] },
    { question_id: "q2", type_key: "short_answer", marks: 2, body: [text("same")], answer: [text("yes")] },
    { question_id: "q3", type_key: "short_answer", marks: 3, body: [text("same")], answer: [text("yes")] },
  ];
  const out = dedupeQuestions(questions);
  assert.deepEqual(out.map((q) => q.question_id), ["q1", "q3"]);
});

test("questions with a different answer are not treated as duplicates", () => {
  const base = { type_key: "short_answer", marks: 2, body: [text("stem")] };
  assert.notEqual(
    questionFingerprint({ ...base, answer: [text("4")] }),
    questionFingerprint({ ...base, answer: [text("5")] })
  );
});

test("the question fingerprint follows the asset resolver", () => {
  const base = { type_key: "short_answer", marks: 2, body: [image("asset_a", "one")] };
  const other = { type_key: "short_answer", marks: 2, body: [image("asset_b", "two")] };
  const assetKey = (path) => (path === "asset_b" ? "asset_a" : path);
  assert.notEqual(questionFingerprint(base), questionFingerprint(other));
  assert.equal(questionFingerprint(base, assetKey), questionFingerprint(other, assetKey));
});
