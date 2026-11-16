import test from "node:test";
import assert from "node:assert/strict";
import { validateQuestionForImport, clearQuestions, createQuestion, updateQuestion, deleteQuestions } from "../src/lib/data.ts";
import { run, all, transaction, flush, isDirty } from "../src/lib/db/sqlite.ts";

test("import validation: MCQ with zero correct options is rejected", () => {
  const problems = validateQuestionForImport({
    question_id: "q-zero",
    type_key: "multiple_choice",
    marks: 1,
    mcq_options: [{ is_correct: false }, { is_correct: false }],
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /exactly one correct option \(found 0\)/);
});

test("import validation: MCQ with several correct options is rejected", () => {
  const problems = validateQuestionForImport({
    question_id: "q-many",
    type_key: "multiple_choice",
    marks: 1,
    mcq_options: [{ is_correct: true }, { is_correct: true }, { is_correct: false }],
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /exactly one correct option \(found 2\)/);
});

test("import validation: MCQ with exactly one correct option passes", () => {
  assert.deepEqual(
    validateQuestionForImport({
      question_id: "q-ok",
      type_key: "multiple_choice",
      marks: 2,
      mcq_options: [{ is_correct: true }, { is_correct: false }],
    }),
    []
  );
});

test("import validation: absurd marks are rejected, sane marks pass", () => {
  for (const bad of [-5, 0, 1e12, 2.5, "3", NaN]) {
    const problems = validateQuestionForImport({ question_id: "q-marks", type_key: "short_answer", marks: bad });
    assert.equal(problems.length, 1, `marks=${bad} should be rejected`);
    assert.match(problems[0], /marks must be a positive integer/);
  }
  assert.deepEqual(validateQuestionForImport({ question_id: "q-m", type_key: "short_answer", marks: 3 }), []);
  assert.deepEqual(validateQuestionForImport({ question_id: "q-m", type_key: "short_answer", marks: null }), []);
});

test("import validation: problems recurse into parts and name the question", () => {
  const problems = validateQuestionForImport({
    question_id: "parent",
    type_key: "short_answer",
    parts: [
      {
        question_id: "child",
        type_key: "multiple_choice",
        mcq_options: [{ is_correct: false }],
      },
    ],
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Question 'child'/);
});

test("clearQuestions only deletes the given course", async () => {
  const a = "test-course-clear-a";
  const b = "test-course-clear-b";
  for (const id of [a, b]) {
    await run("INSERT INTO course (course_id, name, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))", [id, id]);
  }
  await run(
    "INSERT INTO question (question_id, course_id, type_key, created_at, updated_at) VALUES (?, ?, 'short_answer', datetime('now'), datetime('now')), (?, ?, 'short_answer', datetime('now'), datetime('now'))",
    ["qa-1", a, "qb-1", b]
  );
  await run("INSERT INTO practice_attempt (attempt_id, question_id, status, created_at) VALUES (?, ?, 'seen', datetime('now')), (?, ?, 'seen', datetime('now'))", [
    "ata-1",
    "qa-1",
    "atb-1",
    "qb-1",
  ]);

  await clearQuestions(a);

  const remaining = await all("SELECT question_id FROM question ORDER BY question_id");
  assert.deepEqual(
    remaining.map((r) => r.question_id),
    ["qb-1"]
  );
  const attempts = await all("SELECT attempt_id FROM practice_attempt ORDER BY attempt_id");
  assert.deepEqual(
    attempts.map((r) => r.attempt_id),
    ["atb-1"]
  );

  await run("DELETE FROM practice_attempt WHERE question_id IN ('qa-1', 'qb-1')");
  await run("DELETE FROM question WHERE course_id IN (?, ?)", [a, b]);
  await run("DELETE FROM course WHERE course_id IN (?, ?)", [a, b]);
});

test("flush defers while a transaction is open", async () => {
  await run("CREATE TABLE IF NOT EXISTS flush_probe (id TEXT)");
  let flushedDuringTx = null;
  await transaction(async () => {
    await run("INSERT INTO flush_probe (id) VALUES ('x')");
    await flush();
    flushedDuringTx = isDirty();
  });
  // flush() must not have persisted mid-transaction; the write stays dirty
  // until the transaction exits and the follow-up flush runs.
  assert.equal(flushedDuringTx, true);
  await flush();
  assert.equal(isDirty(), false);
  await run("DROP TABLE IF EXISTS flush_probe");
});

test("questions from the same paper share one source row, removed when unused", async () => {
  const courseId = "test-course-source";
  await run(
    "INSERT OR IGNORE INTO course (course_id, name, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))",
    [courseId, courseId]
  );
  await run("INSERT OR IGNORE INTO question_type (type_key, display_name) VALUES ('short_answer', 'Short answer')");

  const payload = {
    course_id: courseId,
    type_key: "short_answer",
    marks: 1,
    source_name: "Trial Paper",
    source_year: 2024,
    source_institution: "Example High",
  };
  const first = await createQuestion(payload);
  const second = await createQuestion(payload);

  const sources = await all("SELECT source_id FROM source WHERE name = 'Trial Paper'");
  assert.equal(sources.length, 1);
  const owners = await all("SELECT source_id FROM question WHERE question_id IN (?, ?)", [
    first.question_id,
    second.question_id,
  ]);
  assert.equal(owners.length, 2);
  assert.equal(owners[0].source_id, sources[0].source_id);
  assert.equal(owners[1].source_id, sources[0].source_id);

  await deleteQuestions([first.question_id]);
  assert.equal(
    (await all("SELECT COUNT(*) AS n FROM source WHERE name = 'Trial Paper'"))[0].n,
    1,
    "source stays while a question still uses it"
  );
  await deleteQuestions([second.question_id]);
  assert.equal(
    (await all("SELECT COUNT(*) AS n FROM source WHERE name = 'Trial Paper'"))[0].n,
    0,
    "source is cleaned up with its last question"
  );
  await run("DELETE FROM course WHERE course_id = ?", [courseId]);
});

test("flush keeps foreign keys enforced after exporting", async () => {
  const courseId = "test-course-fk";
  await run(
    "INSERT OR IGNORE INTO course (course_id, name, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))",
    [courseId, courseId]
  );
  await run(
    "INSERT INTO question (question_id, course_id, type_key, created_at, updated_at) VALUES ('fk-parent', ?, 'short_answer', datetime('now'), datetime('now')), ('fk-part', ?, 'short_answer', datetime('now'), datetime('now'))",
    [courseId, courseId]
  );
  await run("UPDATE question SET parent_question_id = 'fk-parent' WHERE question_id = 'fk-part'");

  await flush();
  assert.equal((await all("PRAGMA foreign_keys"))[0].foreign_keys, 1, "export resets PRAGMAs unless re-applied");

  await run("DELETE FROM question WHERE question_id = 'fk-parent'");
  assert.equal(
    (await all("SELECT question_id FROM question WHERE question_id = 'fk-part'")).length,
    0,
    "deleting a parent still cascades to its parts"
  );
  await run("DELETE FROM course WHERE course_id = ?", [courseId]);
});

test("deleting a question deletes its parts' asset rows too", async () => {
  const courseId = "test-course-tree";
  await run(
    "INSERT OR IGNORE INTO course (course_id, name, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))",
    [courseId, courseId]
  );
  await run("INSERT OR IGNORE INTO question_type (type_key, display_name) VALUES ('short_answer', 'Short answer')");
  const parent = await createQuestion({ course_id: courseId, type_key: "short_answer", marks: 3 });
  const part = await createQuestion({
    course_id: courseId,
    type_key: "short_answer",
    marks: 1,
    parent_question_id: parent.question_id,
    part_label: "a",
  });
  await run(
    "INSERT INTO asset (asset_id, question_id, file_path, mime_type) VALUES ('sha-part-image', ?, 'sha-part-image', 'image/png')",
    [part.question_id]
  );

  await deleteQuestions([parent.question_id]);

  assert.equal((await all("SELECT question_id FROM question WHERE course_id = ?", [courseId])).length, 0);
  assert.equal((await all("SELECT asset_id FROM asset WHERE asset_id = 'sha-part-image'")).length, 0);
  await run("DELETE FROM course WHERE course_id = ?", [courseId]);
});

test("updateQuestion releases the old image asset row when the image is gone", async () => {
  const courseId = "test-course-assets";
  await run(
    "INSERT OR IGNORE INTO course (course_id, name, created_at, updated_at) VALUES (?, ?, datetime('now'), datetime('now'))",
    [courseId, courseId]
  );
  await run("INSERT OR IGNORE INTO question_type (type_key, display_name) VALUES ('short_answer', 'Short answer')");
  const created = await createQuestion({ course_id: courseId, type_key: "short_answer", marks: 1 });
  const questionId = created.question_id;

  await run(
    "INSERT INTO asset (asset_id, question_id, file_path, mime_type) VALUES ('sha-old-image', ?, 'sha-old-image', 'image/png')",
    [questionId]
  );
  await run(
    "INSERT INTO content_block (block_id, question_id, slot, position, block_type, content_json) VALUES ('blk-old', ?, 'body', 0, 'image', ?)",
    [questionId, JSON.stringify({ asset_path: "sha-old-image" })]
  );

  await updateQuestion(questionId, { body: [{ block_type: "text", content: { text: "no image now" } }] });

  assert.equal(
    (await all("SELECT asset_id FROM asset WHERE asset_id = 'sha-old-image'")).length,
    0,
    "unreferenced asset row is released"
  );

  await deleteQuestions([questionId]);
  await run("DELETE FROM course WHERE course_id = ?", [courseId]);
});
