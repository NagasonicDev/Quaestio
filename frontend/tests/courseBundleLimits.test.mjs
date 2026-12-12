import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const { parseCourseBundle } = await vite.ssrLoadModule("/src/lib/exchange.ts");
test.after(async () => vite.close());

function makeCourseBundle(questionCount) {
  const zip = new JSZip();
  zip.file("course.json", JSON.stringify({
    export_schema_version: 4,
    course: { course_id: "record-limit-test", name: "Record limit test" },
    questions: Array.from({ length: questionCount }, (_, index) => ({
      question_id: `record-limit-${index}`,
      type_key: "short_answer",
      marks: 1,
      body: [{ block_type: "text", content: { text: `Question ${index}` } }],
    })),
  }));
  return zip.generateAsync({ type: "uint8array" }).then((bytes) => new File([bytes], "record-limit.qb"));
}

test("course bundle parser accepts more than 5,000 question records", async () => {
  const bundle = await parseCourseBundle(await makeCourseBundle(5001));
  assert.equal(bundle.questions.length, 5001);
});

test("course bundle parser still rejects more than 10,000 question records", async () => {
  await assert.rejects(
    () => makeCourseBundle(10001).then(parseCourseBundle),
    /too many questions \(over 10000\)/
  );
});
