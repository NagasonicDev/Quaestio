import test from "node:test";
import assert from "node:assert/strict";
import { parseQuestionIdList } from "../src/lib/testHistory.ts";
import { parseQuestionIdInput } from "../src/lib/id.ts";

test("parseQuestionIdInput splits on comma and whitespace only", () => {
  assert.deepEqual(parseQuestionIdInput("AB12CD, EF34GH\nZZ99ZZ"), ["AB12CD", "EF34GH", "ZZ99ZZ"]);
  assert.deepEqual(parseQuestionIdInput(" A ,, B \n"), ["A", "B"]);
});

test("parseQuestionIdInput keeps ids that contain the letter s", () => {
  assert.deepEqual(parseQuestionIdInput("qsha1, sample-id s1"), ["qsha1", "sample-id", "s1"]);
});

test("parseQuestionIdList reads a well-formed id array", () => {
  assert.deepEqual(parseQuestionIdList('["q1","q2"]'), ["q1", "q2"]);
});

test("parseQuestionIdList drops non-string entries instead of failing", () => {
  assert.deepEqual(parseQuestionIdList('["q1",5,null,{"a":1},"q2"]'), ["q1", "q2"]);
});

test("parseQuestionIdList returns empty for malformed JSON rather than throwing", () => {
  assert.deepEqual(parseQuestionIdList("not json"), []);
  assert.deepEqual(parseQuestionIdList(""), []);
});

test("parseQuestionIdList returns empty when the JSON is not an array", () => {
  assert.deepEqual(parseQuestionIdList('{"question_ids":["q1"]}'), []);
  assert.deepEqual(parseQuestionIdList("null"), []);
});
