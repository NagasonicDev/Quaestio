import test from "node:test";
import assert from "node:assert/strict";
import { toggleInList } from "../src/lib/favourites.ts";

test("toggleInList adds a missing id and removes a present one without mutating the input", () => {
  const original = ["q1"];
  assert.deepEqual(toggleInList(original, "q2"), ["q1", "q2"]);
  assert.deepEqual(toggleInList(original, "q1"), []);
  assert.deepEqual(original, ["q1"]);
});

test("toggleInList ignores duplicates in the source list when removing", () => {
  assert.deepEqual(toggleInList(["q1", "q1", "q2"], "q1"), ["q2"]);
});
