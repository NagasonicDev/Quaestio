import test from "node:test";
import assert from "node:assert/strict";
import { claimQuestionId } from "../src/lib/id.ts";

test("claimQuestionId keeps a free valid id", () => {
  const used = new Set();
  assert.equal(claimQuestionId("AB12CD", used), "AB12CD");
  assert.deepEqual([...used], ["AB12CD"]);
});

test("claimQuestionId replaces personalized, lowercase, missing or used ids", () => {
  const used = new Set(["AB12CD"]);
  const personalized = claimQuestionId("source-question-17", used);
  const lowercase = claimQuestionId("ab12cd", used);
  const duplicate = claimQuestionId("AB12CD", used);
  const missing = claimQuestionId(null, used);
  for (const id of [personalized, lowercase, duplicate, missing]) {
    assert.match(id, /^[A-Z0-9]{6}$/);
    assert.match(id, /[A-Z]/);
    assert.match(id, /[0-9]/);
  }
  assert.equal(new Set([personalized, lowercase, duplicate, missing, ...used]).size, 5);
});
