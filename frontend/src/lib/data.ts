import { all, flush, getFirst, run, runMany, transaction } from "./db/sqlite.ts";
import { claimQuestionId, newId, newQuestionId, nowUtc } from "./id.ts";
import { resolveStimulusLinks } from "./stimulus.ts";
import {
  deleteUnreferencedAssetBlob,
  finalizeQuestionAssets,
  findUnreferencedAssetIds,
  referencedAssetIds,
} from "./assets.ts";
import { buildExamDocument, parseExamDocument } from "./examDocument.ts";
import { dedupeQuestion, dedupeQuestions, questionFingerprint } from "./questionDedupe.ts";
import { getAsset, getTestFile } from "./db/indexeddb.ts";
import { contentHash } from "./storage.ts";
import type { DocSection } from "./docx.ts";
import { logTiming } from "./timing.ts";

type TestRuntime = typeof import("./tests.ts");
let testRuntimePromise: Promise<TestRuntime> | null = null;

function loadTestRuntime(): Promise<TestRuntime> {
  return (testRuntimePromise ??= import("./tests.ts"));
}

async function deleteStoredTestOutputs(testId: string): Promise<void> {
  const { deleteTestOutputs } = await loadTestRuntime();
  await deleteTestOutputs(testId);
}
import type {
  AttemptInput,
  AttemptStatus,
  AttemptSummary,
  Confidence,
  Course,
  CourseFullConfig,
  CourseNode,
  DifficultyLevel,
  GlossaryTerm,
  DueQueue,
  DueQueueItem,
  GeneratedTestMeta,
  ImportResponse,
  LevelDef,
  NodeCount,
  PracticeFilters,
  PracticePoolCounts,
  PracticeSessionSummary,
  Question,
  QuestionCountsResponse,
  QuestionListItem,
  QuestionListResponse,
  ResponseCapture,
  ReviewOutcome,
  ReviewPolicy,
  ReviewStateRow,
  ScoredBy,
  SelfRating,
  SessionMode,
  SessionPlanItem,
  SessionTopicCoverage,
  Source,
  Stimulus,
  StimulusBlock,
  StimulusWithContent,
  StudyProgress,
  TestSectionInput,
  TestSectionResult,
  TopicProgress,
} from "../api/types.ts";
import {
  dueReason,
  emptyReviewState,
  formatSqlUtc,
  isSelfRating,
  newlyDueReviewState,
  nextReviewState,
  normalizePolicy,
  parseSqlUtc,
  rankDueQuestions,
} from "./reviewSchedule.ts";
import type { ReviewState } from "./reviewSchedule.ts";
import { buildSessionPlan, suggestedSessionSize } from "./sessionPlan.ts";
import type { PoolItem } from "./sessionPlan.ts";
import { EMPTY_ACTIVITY, describeMarkingMix, pickNextAction, rollupTopicActivity } from "./studyProgress.ts";
import type { NodeActivity } from "./studyProgress.ts";
import { selectQuestionIndexes } from "./questionSelection.ts";
import { recentlyUsedQuestionIds, parseQuestionIdList, savedTestSettings } from "./testHistory.ts";
import type { DrawingNotebook, DrawingPage } from "./drawingNotebook.ts";
import { MAX_DRAWING_NOTEBOOK_PAGES, validateDrawingPage } from "./drawingNotebook.ts";

// ---------- helpers ----------

function parseJson(raw: string | null | undefined): Record<string, any> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, any>;
  } catch {
    return {};
  }
}

type SqlRow = Record<string, any>;

function boolFrom(row: SqlRow, field: string): boolean {
  const v = row[field];
  return v === 1 || v === "1" || v === true;
}

function titleCaseKey(key: string): string {
  return key
    .split("_")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

// ---------- courses ----------

export async function listCourses(): Promise<Course[]> {
  return getCourseRows();
}

async function getCourseRows(): Promise<Course[]> {
  const rows = await all<SqlRow>(
    `SELECT course_id, name, description, subject, curriculum, version_year,
            schema_version, allow_multi_classification, is_sample, created_at, updated_at
     FROM course ORDER BY is_sample DESC, name`
  );
  return rows.map(courseOut);
}

function courseOut(r: SqlRow): Course {
  return {
    course_id: r.course_id,
    name: r.name,
    description: r.description,
    subject: r.subject,
    curriculum: r.curriculum,
    version_year: r.version_year,
    schema_version: r.schema_version,
    allow_multi_classification: boolFrom(r, "allow_multi_classification"),
    is_sample: boolFrom(r, "is_sample"),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

export async function getCourseRow(courseId: string): Promise<Course | null> {
  const rows = await all<SqlRow>(
    `SELECT course_id, name, description, subject, curriculum, version_year,
            schema_version, allow_multi_classification, is_sample, created_at, updated_at
     FROM course WHERE course_id = ?`,
    [courseId]
  );
  return rows.length ? courseOut(rows[0]) : null;
}

async function courseRow(courseId: string): Promise<SqlRow | null> {
  return getFirst<SqlRow>("SELECT * FROM course WHERE course_id = ?", [courseId]);
}

export async function getCourseFullConfig(courseId: string): Promise<CourseFullConfig | null> {
  const course = await courseRow(courseId);
  if (!course) return null;
  const [nodesRaw, typesRaw, tagsRaw, levelsRaw, diffsRaw, glossRaw] = await Promise.all([
    all<SqlRow>("SELECT * FROM course_node WHERE course_id = ?", [courseId]),
    all<SqlRow>(
      "SELECT type_key FROM question_type WHERE course_id = ? OR course_id IS NULL ORDER BY type_key",
      [courseId]
    ),
    all<SqlRow>("SELECT name FROM tag WHERE course_id = ? ORDER BY name", [courseId]),
    all<SqlRow>(
      "SELECT level_index, label, required FROM course_level_def WHERE course_id = ? ORDER BY level_index",
      [courseId]
    ),
    all<SqlRow>(
      "SELECT level, label FROM difficulty_level WHERE course_id = ? ORDER BY level",
      [courseId]
    ),
    all<SqlRow>(
      "SELECT term, definition FROM course_glossary WHERE course_id = ? ORDER BY term",
      [courseId]
    ),
  ]);
  return {
    course_id: course.course_id,
    name: course.name,
    schema_version: course.schema_version,
    hierarchy: levelsRaw.map((l) => ({
      level_index: l.level_index,
      label: l.label,
      required: boolFrom(l, "required"),
    })),
    allow_multi_classification: boolFrom(course, "allow_multi_classification"),
    difficulty_levels: diffsRaw.map((d) => ({ level: d.level, label: d.label })),
    glossary: glossRaw.map((g) => ({ term: g.term, definition: g.definition })),
    question_types: typesRaw.map((t) => t.type_key),
    tags: tagsRaw.map((t) => t.name),
    nodes: buildNodeTree(nodesRaw),
  };
}

export function buildNodeTree(raw: Array<SqlRow>): CourseNode[] {
  const byId = new Map<string, SqlRow>();
  for (const n of raw) byId.set(n.node_id, n);
  const children0 = new Map<string, SqlRow[]>();
  for (const n of raw) {
    const key = n.parent_node_id ?? "";
    if (!children0.has(key)) children0.set(key, []);
    children0.get(key)!.push(n);
  }
  for (const list of children0.values()) {
    list.sort((a, b) => a.sort_order - b.sort_order);
  }
  const build = (id: string): CourseNode => {
    const n = byId.get(id)!;
    return {
      node_id: n.node_id,
      course_id: n.course_id,
      parent_node_id: n.parent_node_id,
      level_index: n.level_index,
      name: n.name,
      code: n.code,
      description: n.description,
      sort_order: n.sort_order,
      children: (children0.get(id) ?? []).map((c) => build(c.node_id)),
    };
  };
  return (children0.get("") ?? []).map((c) => build(c.node_id));
}

export async function createCourse(payload: {
  name: string;
  description?: string | null;
  subject?: string | null;
  curriculum?: string | null;
  version_year?: string | null;
  allow_multi_classification?: boolean;
  is_sample?: boolean;
  hierarchy?: LevelDef[];
  difficulty_levels?: DifficultyLevel[];
  glossary?: GlossaryTerm[];
  question_types?: string[];
}): Promise<CourseFullConfig> {
  const courseId = newId("course");
  const now = nowUtc();
  await run(
    `INSERT INTO course (course_id, name, description, subject, curriculum, version_year,
        schema_version, allow_multi_classification, is_sample, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
    [
      courseId,
      payload.name,
      payload.description ?? null,
      payload.subject ?? null,
      payload.curriculum ?? null,
      payload.version_year ?? null,
      payload.allow_multi_classification === false ? 0 : 1,
      payload.is_sample ? 1 : 0,
      now,
      now,
    ]
  );
  await run("INSERT INTO tag (tag_id, course_id, name) VALUES (?, ?, ?)", [newId("tag"), courseId, "action_required"]);
  const hierarchy = payload.hierarchy ?? [];
  for (const level of hierarchy) {
    await run(
      "INSERT INTO course_level_def (course_id, level_index, label, required) VALUES (?, ?, ?, ?)",
      [courseId, level.level_index, level.label, level.required ? 1 : 0]
    );
  }
  const difficultyLevels = payload.difficulty_levels ?? [
    ...Array.from({ length: 6 }, (_, index) => ({ level: index + 1, label: `Band ${index + 1}` })),
  ];
  validateDifficultyLevelCount(difficultyLevels.length);
  const seenDifficultyLevels = new Set<number>();
  for (const d of difficultyLevels) {
    if (!d || !String(d.label ?? "").trim()) throw new Error("Difficulty label is required.");
    if (!Number.isInteger(d.level) || d.level < 1 || d.level > 10) {
      throw new Error("Difficulty level must be an integer between 1 and 10.");
    }
    if (seenDifficultyLevels.has(d.level)) throw new Error(`Duplicate difficulty level ${d.level}.`);
    seenDifficultyLevels.add(d.level);
  }
  for (const d of difficultyLevels) {
    await run(
      "INSERT INTO difficulty_level (course_id, level, label) VALUES (?, ?, ?)",
      [courseId, d.level, d.label]
    );
  }
  const glossaryTerms = payload.glossary ?? defaultGlossaryTerms();
  const seenGlossary = new Set<string>();
  for (const g of glossaryTerms) {
    const term = String(g?.term ?? "").trim();
    const definition = String(g?.definition ?? "").trim();
    if (!term || !definition) continue;
    if (seenGlossary.has(term.toLowerCase())) continue;
    seenGlossary.add(term.toLowerCase());
    await run(
      "INSERT INTO course_glossary (course_id, term, definition) VALUES (?, ?, ?)",
      [courseId, term, definition]
    );
  }
  const questionTypes =
    payload.question_types ?? ["multiple_choice", "short_answer", "extended_response"];
  const existing = await all<SqlRow>("SELECT type_key FROM question_type");
  const have = new Set(existing.map((r) => r.type_key));
  for (const key of questionTypes) {
    if (!have.has(key)) {
      await run(
        "INSERT INTO question_type (type_key, display_name) VALUES (?, ?)",
        [key, titleCaseKey(key)]
      );
      have.add(key);
    }
  }
  const config = await getCourseFullConfig(courseId);
  if (!config) throw new Error("Course not found");
  return config;
}

export async function deleteCourse(courseId: string, onDeleted?: () => void): Promise<void> {
  const course = await courseRow(courseId);
  if (!course) throw new Error("Course not found");

  const assetIds = new Set<string>();
  const blocks = await all<SqlRow>(
    `SELECT cb.content_json FROM content_block cb
     JOIN question q ON q.question_id = cb.question_id
     WHERE q.course_id = ? AND cb.block_type IN ('image', 'diagram', 'graph')`,
    [courseId]
  );
  const options = await all<SqlRow>(
    `SELECT mo.content_json FROM mcq_option mo
     JOIN question q ON q.question_id = mo.question_id WHERE q.course_id = ?`,
    [courseId]
  );
  for (const row of blocks) {
    try {
      const path = JSON.parse(String(row.content_json))?.asset_path;
      if (typeof path === "string" && path) assetIds.add(path);
    } catch { /* malformed JSON — skip */ }
  }
  for (const row of options) {
    try {
      const parsed = JSON.parse(String(row.content_json));
      for (const block of Array.isArray(parsed) ? parsed : [parsed]) {
        const path = block?.content?.asset_path;
        if (typeof path === "string" && path) assetIds.add(path);
      }
    } catch { /* malformed JSON — skip */ }
  }

  // Assets recorded only in the asset table (e.g. shared/imported images) must
  // also be candidates for cleanup.
  const courseAssetRows = await all<SqlRow>(
    `SELECT a.asset_id FROM asset a JOIN question q ON q.question_id = a.question_id WHERE q.course_id = ?`,
    [courseId]
  );
  for (const row of courseAssetRows) {
    const path = row.asset_id;
    if (typeof path === "string" && path) assetIds.add(path);
  }
  // Stimulus blocks owned by this course can also reference blobs, so include
  // their asset ids in the release candidate set.
  const courseStimulusBlocks = await all<SqlRow>(
    `SELECT sb.content_json FROM stimulus_block sb
     JOIN stimulus st ON st.stimulus_id = sb.stimulus_id WHERE st.course_id = ?`,
    [courseId]
  );
  for (const row of courseStimulusBlocks) {
    try {
      const collect = (value: unknown): void => {
        if (!value || typeof value !== "object") return;
        if (Array.isArray(value)) {
          for (const item of value) collect(item);
          return;
        }
        const record = value as Record<string, unknown>;
        const path = record.asset_path;
        if (typeof path === "string" && path) assetIds.add(path);
        for (const nested of Object.values(record)) collect(nested);
      };
      collect(JSON.parse(String(row.content_json)));
    } catch { /* malformed JSON - skip */ }
  }
  const tests = await all<SqlRow>("SELECT test_id FROM generated_test WHERE course_id = ?", [courseId]);
  for (const row of tests) await deleteStoredTestOutputs(String(row.test_id));

  const sources = await all<SqlRow>(
    "SELECT DISTINCT source_id FROM question WHERE course_id = ? AND source_id IS NOT NULL",
    [courseId]
  );
  // Find shared blobs in one pass. The previous correlated UPDATE searched all
  // other question content separately for every asset owned by this course.
  const sharedAssetOwners = new Map<string, string>();
  const findSharedAssets = (value: unknown, questionId: string): void => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      for (const item of value) findSharedAssets(item, questionId);
      return;
    }
    const record = value as Record<string, unknown>;
    const assetPath = record.asset_path;
    if (typeof assetPath === "string" && assetIds.has(assetPath) && !sharedAssetOwners.has(assetPath)) {
      sharedAssetOwners.set(assetPath, questionId);
    }
    for (const nested of Object.values(record)) findSharedAssets(nested, questionId);
  };
  const otherBlocks = await all<SqlRow>(
    `SELECT q.question_id, cb.content_json FROM content_block cb
     JOIN question q ON q.question_id = cb.question_id WHERE q.course_id <> ?`,
    [courseId]
  );
  for (const row of otherBlocks) {
    try { findSharedAssets(JSON.parse(String(row.content_json)), String(row.question_id)); }
    catch { /* malformed JSON — skip */ }
  }
  const otherOptions = await all<SqlRow>(
    `SELECT q.question_id, mo.content_json FROM mcq_option mo
     JOIN question q ON q.question_id = mo.question_id WHERE q.course_id <> ?`,
    [courseId]
  );
  for (const row of otherOptions) {
    try { findSharedAssets(JSON.parse(String(row.content_json)), String(row.question_id)); }
    catch { /* malformed JSON — skip */ }
  }
  // Other courses' stimuli can also borrow these blobs; keep a surviving
  // question as owner when one exists, otherwise preserve the asset row.
  const sharedStimulusAssets = new Set<string>();
  const survivingQuestions = await all<SqlRow>("SELECT course_id, question_id FROM question WHERE course_id <> ?", [courseId]);
  const firstQuestionByCourse = new Map<string, string>();
  for (const row of survivingQuestions) {
    if (!firstQuestionByCourse.has(String(row.course_id))) firstQuestionByCourse.set(String(row.course_id), String(row.question_id));
  }
  const otherStimuli = await all<SqlRow>(
    `SELECT st.course_id, sb.content_json FROM stimulus_block sb
     JOIN stimulus st ON st.stimulus_id = sb.stimulus_id WHERE st.course_id <> ?`,
    [courseId]
  );
  for (const row of otherStimuli) {
    const owner = firstQuestionByCourse.get(String(row.course_id));
    try {
      const parsed = JSON.parse(String(row.content_json));
      if (owner) findSharedAssets(parsed, owner);
      else {
        const collect = (value: unknown): void => {
          if (!value || typeof value !== "object") return;
          if (Array.isArray(value)) { for (const item of value) collect(item); return; }
          const record = value as Record<string, unknown>;
          const path = record.asset_path;
          if (typeof path === "string" && assetIds.has(path)) sharedStimulusAssets.add(path);
          for (const nested of Object.values(record)) collect(nested);
        };
        collect(parsed);
      }
    } catch { /* malformed JSON — skip */ }
  }
  const preservedStimulusAssets = [...sharedStimulusAssets].filter((id) => assetIds.has(id));
  const assetRowDeleteSql = preservedStimulusAssets.length
    ? `DELETE FROM asset WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?) AND asset_id NOT IN (${preservedStimulusAssets.map(() => "?").join(", ")})`
    : `DELETE FROM asset WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)`;
  const assetRowDeleteParams = [courseId, ...preservedStimulusAssets];
  await transaction((database) => {
    database.run(
      `DELETE FROM practice_attempt
       WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)
          OR session_id IN (SELECT session_id FROM practice_session WHERE course_id = ?)`,
      [courseId, courseId]
    );
    database.run(
      `UPDATE import_question SET final_question_id = NULL
       WHERE final_question_id IN (SELECT question_id FROM question WHERE course_id = ?)`,
      [courseId]
    );
    database.run("DELETE FROM generated_test WHERE course_id = ?", [courseId]);
    database.run("DELETE FROM import_job WHERE course_id = ?", [courseId]);
    for (const [assetId, questionId] of sharedAssetOwners) {
      database.run("UPDATE asset SET question_id = ? WHERE asset_id = ? AND question_id IN (SELECT question_id FROM question WHERE course_id = ?)", [questionId, assetId, courseId]);
    }
    database.run(assetRowDeleteSql, assetRowDeleteParams);
    database.run("DELETE FROM question WHERE course_id = ?", [courseId]);
    database.run("DELETE FROM practice_session WHERE course_id = ?", [courseId]);
    database.run("UPDATE question_type SET course_id = NULL WHERE course_id = ? AND EXISTS (SELECT 1 FROM question WHERE question.type_key = question_type.type_key)", [courseId]);
    database.run("DELETE FROM question_type WHERE course_id = ?", [courseId]);
    for (const source of sources) {
      database.run(
        "DELETE FROM source WHERE source_id = ? AND NOT EXISTS (SELECT 1 FROM question WHERE question.source_id = source.source_id)",
        [source.source_id]
      );
    }
    database.run("DELETE FROM course WHERE course_id = ?", [courseId]);
  });
  await flush();
  onDeleted?.();
  // Release shared content-hash blobs only when no remaining question references them.
  const unreferencedAssets = await findUnreferencedAssetIds(assetIds);
  if (unreferencedAssets.length) {
    await transaction((database) => {
      for (const assetId of unreferencedAssets) database.run("DELETE FROM asset WHERE asset_id = ?", [assetId]);
    });
    await Promise.all(unreferencedAssets.map(deleteUnreferencedAssetBlob));
  }
  await flush();
}

// ---------- levels ----------

/**
 * Clears one course's practice history: attempts, sessions and the review
 * schedule. The questions themselves stay exactly as they are. Used by the
 * sample course's "start again" action; kept generic so any disposable course
 * can use it.
 */
export async function resetCourseProgress(courseId: string): Promise<void> {
  await transaction((database) => {
    database.run(
      `DELETE FROM practice_attempt
       WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)
          OR session_id IN (SELECT session_id FROM practice_session WHERE course_id = ?)`,
      [courseId, courseId]
    );
    database.run(
      `DELETE FROM question_review_state
       WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)`,
      [courseId]
    );
    database.run("DELETE FROM practice_session WHERE course_id = ?", [courseId]);
  });
  await flush();
}

export async function addLevel(courseId: string, level: LevelDef): Promise<LevelDef> {
  const existing = await getFirst<SqlRow>(
    "SELECT level_index FROM course_level_def WHERE course_id = ? AND level_index = ?",
    [courseId, level.level_index]
  );
  if (existing) throw new Error(`Level index ${level.level_index} already exists`);
  await run(
    "INSERT INTO course_level_def (course_id, level_index, label, required) VALUES (?, ?, ?, ?)",
    [courseId, level.level_index, level.label, level.required ? 1 : 0]
  );
  return { level_index: level.level_index, label: level.label, required: level.required };
}

export async function updateLevel(
  courseId: string,
  levelIndex: number,
  level: LevelDef
): Promise<LevelDef> {
  const existing = await getFirst<SqlRow>(
    "SELECT level_index FROM course_level_def WHERE course_id = ? AND level_index = ?",
    [courseId, levelIndex]
  );
  if (!existing) throw new Error("Level not found");
  await run(
    "UPDATE course_level_def SET label = ?, required = ? WHERE course_id = ? AND level_index = ?",
    [level.label, level.required ? 1 : 0, courseId, levelIndex]
  );
  return { level_index: levelIndex, label: level.label, required: level.required };
}

export async function deleteLevel(courseId: string, levelIndex: number): Promise<void> {
  const existing = await getFirst<SqlRow>(
    "SELECT level_index FROM course_level_def WHERE course_id = ? AND level_index = ?",
    [courseId, levelIndex]
  );
  if (!existing) throw new Error("Level not found");
  const inUse = await getFirst<SqlRow>(
    "SELECT node_id FROM course_node WHERE course_id = ? AND level_index = ? LIMIT 1",
    [courseId, levelIndex]
  );
  if (inUse) {
    throw new Error(
      "Cannot delete a level that still has categories. Reassign or delete them first."
    );
  }
  await run("DELETE FROM course_level_def WHERE course_id = ? AND level_index = ?", [
    courseId,
    levelIndex,
  ]);
}

// ---------- difficulty levels ----------

function validateDifficultyLevelCount(count: number) {
  if (count < 2) throw new Error("A course must have at least 2 difficulty levels.");
  if (count > 10) throw new Error("A course can have at most 10 difficulty levels.");
}

export async function addDifficultyLevel(courseId: string, difficulty: DifficultyLevel): Promise<DifficultyLevel> {
  if (!difficulty || !String(difficulty.label ?? "").trim()) throw new Error("Difficulty label is required.");
  if (!Number.isInteger(difficulty.level) || difficulty.level < 1 || difficulty.level > 10) {
    throw new Error("Difficulty level must be an integer between 1 and 10.");
  }
  const existing = await getFirst<SqlRow>(
    "SELECT level FROM difficulty_level WHERE course_id = ? AND level = ?",
    [courseId, difficulty.level]
  );
  if (existing) throw new Error(`Difficulty level ${difficulty.level} already exists.`);
  const countRow = await getFirst<SqlRow>(
    "SELECT COUNT(*) AS c FROM difficulty_level WHERE course_id = ?",
    [courseId]
  );
  const count = Number(countRow?.c ?? 0);
  if (count >= 10) throw new Error("A course can have at most 10 difficulty levels.");
  const label = String(difficulty.label).trim();
  await run(
    "INSERT INTO difficulty_level (course_id, level, label) VALUES (?, ?, ?)",
    [courseId, difficulty.level, label]
  );
  return { level: difficulty.level, label };
}

export async function updateDifficultyLevel(
  courseId: string,
  level: number,
  difficulty: DifficultyLevel
): Promise<DifficultyLevel>;
export async function updateDifficultyLevel(
  courseId: string,
  difficulty: DifficultyLevel
): Promise<DifficultyLevel>;
export async function updateDifficultyLevel(
  courseId: string,
  levelOrDifficulty: number | DifficultyLevel,
  maybeDifficulty?: DifficultyLevel
): Promise<DifficultyLevel> {
  const difficulty =
    typeof levelOrDifficulty === "number" ? (maybeDifficulty as DifficultyLevel) : (levelOrDifficulty as DifficultyLevel);
  const level =
    typeof levelOrDifficulty === "number" ? levelOrDifficulty : (levelOrDifficulty as DifficultyLevel).level;
  const existing = await getFirst<SqlRow>(
    "SELECT level FROM difficulty_level WHERE course_id = ? AND level = ?",
    [courseId, level]
  );
  if (!existing) throw new Error("Difficulty level not found.");
  if (!difficulty || !String(difficulty.label ?? "").trim()) throw new Error("Difficulty label is required.");
  if (!Number.isInteger(difficulty.level) || difficulty.level < 1 || difficulty.level > 10) {
    throw new Error("Difficulty level must be an integer between 1 and 10.");
  }
  const label = String(difficulty.label).trim();
  if (difficulty.level !== level) {
    const target = await getFirst<SqlRow>(
      "SELECT level FROM difficulty_level WHERE course_id = ? AND level = ?",
      [courseId, difficulty.level]
    );
    if (target) throw new Error(`Difficulty level ${difficulty.level} already exists.`);
    await run("UPDATE question SET difficulty = ? WHERE course_id = ? AND difficulty = ?", [
      difficulty.level,
      courseId,
      level,
    ]);
    await run(
      "UPDATE difficulty_level SET level = ?, label = ? WHERE course_id = ? AND level = ?",
      [difficulty.level, label, courseId, level]
    );
  } else {
    await run(
      "UPDATE difficulty_level SET label = ? WHERE course_id = ? AND level = ?",
      [label, courseId, level]
    );
  }
  return { level: difficulty.level, label };
}

export async function deleteDifficultyLevel(courseId: string, level: number | DifficultyLevel): Promise<void> {
  const lvl = typeof level === "number" ? level : (level as DifficultyLevel).level;
  const existing = await getFirst<SqlRow>(
    "SELECT level FROM difficulty_level WHERE course_id = ? AND level = ?",
    [courseId, lvl]
  );
  if (!existing) throw new Error("Difficulty level not found.");
  const countRow = await getFirst<SqlRow>(
    "SELECT COUNT(*) AS c FROM difficulty_level WHERE course_id = ?",
    [courseId]
  );
  const count = Number(countRow?.c ?? 0);
  if (count <= 2) throw new Error("A course must have at least 2 difficulty levels.");
  const inUse = await getFirst<SqlRow>(
    "SELECT question_id FROM question WHERE course_id = ? AND difficulty = ? LIMIT 1",
    [courseId, lvl]
  );
  if (inUse) {
    throw new Error("Cannot delete a difficulty level that is still used by questions.");
  }
  await run("DELETE FROM difficulty_level WHERE course_id = ? AND level = ?", [courseId, lvl]);
}

export async function updateCourseDifficultyLevels(courseId: string, levels: DifficultyLevel[]): Promise<void> {
  if (!Array.isArray(levels)) throw new Error("Difficulty levels must be an array.");
  validateDifficultyLevelCount(levels.length);
  const seen = new Set<number>();
  for (const d of levels) {
    if (!d || !String(d.label ?? "").trim()) throw new Error("Difficulty label is required.");
    if (!Number.isInteger(d.level) || d.level < 1 || d.level > 10) {
      throw new Error("Difficulty level must be an integer between 1 and 10.");
    }
    if (seen.has(d.level)) throw new Error(`Duplicate difficulty level ${d.level}.`);
    seen.add(d.level);
  }
  const existingRows = await all<SqlRow>(
    "SELECT level FROM difficulty_level WHERE course_id = ?",
    [courseId]
  );
  const existingLevels = existingRows.map((r) => Number(r.level));
  for (const old of existingLevels) {
    if (!levels.some((d) => d.level === old)) {
      const inUse = await getFirst<SqlRow>(
        "SELECT question_id FROM question WHERE course_id = ? AND difficulty = ? LIMIT 1",
        [courseId, old]
      );
      if (inUse) throw new Error("Cannot remove a difficulty level that is still used by questions.");
    }
  }
  await transaction(async () => {
    for (const d of levels) {
      const label = String(d.label).trim();
      if (existingLevels.includes(d.level)) {
        await run(
          "UPDATE difficulty_level SET label = ? WHERE course_id = ? AND level = ?",
          [label, courseId, d.level]
        );
      } else {
        await run(
          "INSERT INTO difficulty_level (course_id, level, label) VALUES (?, ?, ?)",
          [courseId, d.level, label]
        );
      }
    }
    for (const old of existingLevels) {
      if (!levels.some((d) => d.level === old)) {
        await run("DELETE FROM difficulty_level WHERE course_id = ? AND level = ?", [courseId, old]);
      }
    }
  });
}

// aliases
export const addDifficulty = addDifficultyLevel;
export const updateDifficulty = updateDifficultyLevel;
export const deleteDifficulty = deleteDifficultyLevel;
export const updateDifficultyLevels = updateCourseDifficultyLevels;

// ---------- glossary ----------
export function defaultGlossaryTerms(): GlossaryTerm[] {
  return [
    { term: "analyse", definition: "Identify components and the relationship between them; draw out and relate implications." },
    { term: "apply", definition: "Use, utilise or employ in a particular situation." },
    { term: "assess", definition: "Make a judgement of value, quality, outcomes, results or size." },
    { term: "calculate", definition: "Find a numerical answer, showing relevant working." },
    { term: "compare", definition: "Estimate, measure or note how things are similar or different." },
    { term: "contrast", definition: "Show how things are different or opposite." },
    { term: "define", definition: "Give precise meaning." },
    { term: "describe", definition: "Provide characteristics and features." },
    { term: "discuss", definition: "Identify issues and provide points for and/or against." },
    { term: "distinguish", definition: "Recognise or note/indicate as being distinct or different from; note differences between." },
    { term: "evaluate", definition: "Make a judgement based on criteria; determine the value of." },
    { term: "explain", definition: "Relate cause and effect; make the relationships between things evident; provide why and/or how." },
    { term: "identify", definition: "Recognise and name." },
    { term: "justify", definition: "Support an argument or conclusion with evidence." },
    { term: "outline", definition: "Sketch in general terms; indicate the main features of." },
    { term: "predict", definition: "Suggest what may happen based on available information." },
    { term: "summarise", definition: "Express, concisely, the relevant details." },
  ];
}

export async function listGlossary(courseId: string): Promise<GlossaryTerm[]> {
  const rows = await all<SqlRow>(
    "SELECT term, definition FROM course_glossary WHERE course_id = ? ORDER BY term",
    [courseId]
  );
  return rows.map((r) => ({ term: String(r.term), definition: String(r.definition) }));
}

export async function addGlossaryTerm(courseId: string, term: string, definition: string): Promise<GlossaryTerm> {
  const t = String(term ?? "").trim();
  const d = String(definition ?? "").trim();
  if (!t) throw new Error("Term is required.");
  if (!d) throw new Error("Definition is required.");
  const existing = await getFirst<SqlRow>(
    "SELECT term FROM course_glossary WHERE course_id = ? AND term = ?",
    [courseId, t]
  );
  if (existing) throw new Error(`Glossary term "${t}" already exists.`);
  await run("INSERT INTO course_glossary (course_id, term, definition) VALUES (?, ?, ?)", [courseId, t, d]);
  return { term: t, definition: d };
}

export async function updateGlossaryTerm(courseId: string, oldTerm: string, newTerm: string, definition: string): Promise<GlossaryTerm> {
  const old = String(oldTerm ?? "").trim();
  const nt = String(newTerm ?? "").trim();
  const d = String(definition ?? "").trim();
  if (!old) throw new Error("Term is required.");
  if (!nt) throw new Error("Term is required.");
  if (!d) throw new Error("Definition is required.");
  const existing = await getFirst<SqlRow>(
    "SELECT term FROM course_glossary WHERE course_id = ? AND term = ?",
    [courseId, old]
  );
  if (!existing) throw new Error("Glossary term not found.");
  if (nt !== old) {
    const target = await getFirst<SqlRow>(
      "SELECT term FROM course_glossary WHERE course_id = ? AND term = ?",
      [courseId, nt]
    );
    if (target) throw new Error(`Glossary term "${nt}" already exists.`);
    await run("DELETE FROM course_glossary WHERE course_id = ? AND term = ?", [courseId, old]);
    await run("INSERT INTO course_glossary (course_id, term, definition) VALUES (?, ?, ?)", [courseId, nt, d]);
  } else {
    await run("UPDATE course_glossary SET definition = ? WHERE course_id = ? AND term = ?", [d, courseId, old]);
  }
  return { term: nt, definition: d };
}

export async function deleteGlossaryTerm(courseId: string, term: string): Promise<void> {
  const t = String(term ?? "").trim();
  await run("DELETE FROM course_glossary WHERE course_id = ? AND term = ?", [courseId, t]);
}

export async function updateCourseGlossary(courseId: string, terms: GlossaryTerm[]): Promise<void> {
  if (!Array.isArray(terms)) throw new Error("Glossary must be an array.");
  const seen = new Set<string>();
  const cleaned: GlossaryTerm[] = [];
  for (const g of terms) {
    const term = String(g?.term ?? "").trim();
    const definition = String(g?.definition ?? "").trim();
    if (!term || !definition) continue;
    if (seen.has(term.toLowerCase())) throw new Error(`Duplicate glossary term "${term}".`);
    seen.add(term.toLowerCase());
    cleaned.push({ term, definition });
  }
  await transaction(async () => {
    await run("DELETE FROM course_glossary WHERE course_id = ?", [courseId]);
    for (const g of cleaned) {
      await run("INSERT INTO course_glossary (course_id, term, definition) VALUES (?, ?, ?)", [courseId, g.term, g.definition]);
    }
  });
}

// ---------- nodes ----------

export async function createNode(
  courseId: string,
  payload: { level_index: number; parent_node_id?: string | null; name: string; code?: string | null }
): Promise<CourseNode> {
  const nodeId = newId("node");
  const now = nowUtc();
  await run(
    `INSERT INTO course_node (node_id, course_id, parent_node_id, level_index, name, code, description, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?, ?)`,
    [
      nodeId,
      courseId,
      payload.parent_node_id ?? null,
      payload.level_index,
      payload.name,
      payload.code ?? null,
      now,
      now,
    ]
  );
  return {
    node_id: nodeId,
    course_id: courseId,
    parent_node_id: payload.parent_node_id ?? null,
    level_index: payload.level_index,
    name: payload.name,
    code: payload.code ?? null,
    description: null,
    sort_order: 0,
    children: [],
  };
}

export async function updateNode(
  courseId: string,
  nodeId: string,
  payload: Partial<{
    name: string;
    code: string | null;
    description: string | null;
    sort_order: number;
    parent_node_id: string | null;
  }>
): Promise<CourseNode> {
  const existing = await getFirst<SqlRow>(
    "SELECT * FROM course_node WHERE node_id = ? AND course_id = ?",
    [nodeId, courseId]
  );
  if (!existing) throw new Error("Node not found");
  const sets: string[] = [];
  const params: any[] = [];
  const keys: Array<keyof typeof payload> = [
    "name",
    "code",
    "description",
    "sort_order",
    "parent_node_id",
  ];
  for (const k of keys) {
    // Only touch keys the caller actually supplied: `k in payload` is true for an
    // explicit `undefined`, and `?? null` would then blank an untouched column.
    if (k in payload && (payload as any)[k] !== undefined) {
      sets.push(`${k} = ?`);
      params.push((payload as any)[k]);
    }
  }
  sets.push("updated_at = ?");
  params.push(nowUtc());
  params.push(nodeId, courseId);
  await run(`UPDATE course_node SET ${sets.join(", ")} WHERE node_id = ? AND course_id = ?`, params);
  return {
    node_id: nodeId,
    course_id: courseId,
    parent_node_id: (payload.parent_node_id ?? null) as string | null,
    level_index: existing.level_index,
    name: (payload.name ?? existing.name) as string,
    code: (payload.code ?? existing.code) as string | null,
    description: (payload.description ?? existing.description) as string | null,
    sort_order: (payload.sort_order ?? existing.sort_order) as number,
    children: [],
  };
}

export async function deleteNode(courseId: string, nodeId: string): Promise<void> {
  const existing = await getFirst<SqlRow>(
    "SELECT node_id FROM course_node WHERE node_id = ? AND course_id = ?",
    [nodeId, courseId]
  );
  if (!existing) throw new Error("Node not found");
  await run("DELETE FROM course_node WHERE node_id = ?", [nodeId]);
}

// ---------- question filtering ----------

interface FilterOptions {
  courseId: string;
  approvedOnly?: boolean;
  wholeQuestions?: boolean;
  typeKey?: string | string[];
  typeKeys?: string[];
  difficulty?: number | string;
  difficulties?: Array<number | string>;
  difficultyMin?: number | string;
  difficultyMax?: number | string;
  marksMin?: number;
  marksMax?: number;
  nodeIds?: string[];
  tag?: string;
  q?: string;
  institutionYears?: Array<{ institution: string; years: number[] }>;
}

function buildFilters(opts: FilterOptions): { where: string[]; params: any[] } {
  const where: string[] = ["q.course_id = ?"];
  const params: any[] = [opts.courseId];
  if (opts.approvedOnly) {
    where.push("q.review_status = 'approved'");
  }
  if (opts.wholeQuestions) {
    where.push("q.parent_question_id IS NULL");
  }
  if (opts.institutionYears?.length) {
    const clauses: string[] = [];
    for (const selection of opts.institutionYears) {
      if (selection.years.length) {
        clauses.push(`(q.source_id IN (SELECT source_id FROM source WHERE COALESCE(NULLIF(TRIM(institution), ''), TRIM(name)) = ? AND year IN (${selection.years.map(() => "?").join(", ")})))`);
        params.push(selection.institution, ...selection.years);
      } else {
        clauses.push("(q.source_id IN (SELECT source_id FROM source WHERE COALESCE(NULLIF(TRIM(institution), ''), TRIM(name)) = ?))");
        params.push(selection.institution);
      }
    }
    where.push(`(${clauses.join(" OR ")})`);
  }
  if (opts.typeKey !== undefined && opts.typeKey !== null && opts.typeKey !== "") {
    const keys = Array.isArray(opts.typeKey) ? opts.typeKey : [opts.typeKey];
    // An empty array is the UI's "Any question type" selection. Treat it as
    // no type constraint instead of emitting `IN ()`, which matches no rows.
    if (keys.length) {
      where.push(`q.type_key IN (${keys.map(() => "?").join(", ")})`);
      params.push(...keys);
    }
  }
  if (opts.typeKeys && opts.typeKeys.length) {
    where.push(`q.type_key IN (${opts.typeKeys.map(() => "?").join(", ")})`);
    params.push(...opts.typeKeys);
  }
  if (opts.difficulty !== undefined && opts.difficulty !== null && opts.difficulty !== "") {
    where.push("q.difficulty = ?");
    params.push(Number(opts.difficulty));
  }
  if (opts.difficulties && opts.difficulties.length) {
    where.push(`q.difficulty IN (${opts.difficulties.map(() => "?").join(", ")})`);
    params.push(...opts.difficulties.map((d) => Number(d)));
  }
  if (opts.difficultyMin !== undefined && opts.difficultyMin !== null && opts.difficultyMin !== "") {
    where.push("q.difficulty >= ?");
    params.push(Number(opts.difficultyMin));
  }
  if (opts.difficultyMax !== undefined && opts.difficultyMax !== null && opts.difficultyMax !== "") {
    where.push("q.difficulty <= ?");
    params.push(Number(opts.difficultyMax));
  }
  if (opts.marksMin !== undefined && opts.marksMin !== null) {
    where.push("q.marks >= ?");
    params.push(opts.marksMin);
  }
  if (opts.marksMax !== undefined && opts.marksMax !== null) {
    where.push("q.marks <= ?");
    params.push(opts.marksMax);
  }
  if (opts.nodeIds && opts.nodeIds.length) {
    // AND across picks: a question must be classified in each picked subtree.
    // Subtree matching (not mere membership) covers both ancestor-chain and
    // leaf-only classification storage.
    for (const nodeId of [...new Set(opts.nodeIds)]) {
      where.push(
        `EXISTS (WITH RECURSIVE subtree(node_id) AS (
           SELECT node_id FROM course_node WHERE node_id = ?
           UNION ALL
           SELECT cn.node_id FROM course_node cn JOIN subtree s ON cn.parent_node_id = s.node_id
         ) SELECT 1 FROM question_classification qc
           WHERE qc.question_id = q.question_id AND qc.node_id IN (SELECT node_id FROM subtree))`
      );
      params.push(nodeId);
    }
  }
  if (opts.tag) {
    where.push(
      `q.question_id IN (
        SELECT qt.question_id FROM question_tag qt JOIN tag tg ON tg.tag_id = qt.tag_id
        WHERE tg.course_id = ? AND tg.name = ?
      )`
    );
    params.push(opts.courseId, opts.tag);
  }
  if (opts.q) {
    where.push(
      `(INSTR(LOWER(q.question_id), LOWER(?)) > 0
        OR q.source_id IN (SELECT source_id FROM source WHERE INSTR(LOWER(original_question_no), LOWER(?)) > 0)
        OR q.question_id IN (
          SELECT question_id FROM content_block WHERE slot = 'body' AND INSTR(LOWER(content_json), LOWER(?)) > 0
        ))`
    );
    params.push(opts.q, opts.q, opts.q);
  }
  return { where, params };
}

async function snippetMap(questionIds: string[], length: number): Promise<Map<string, string>> {
  if (!questionIds.length) return new Map();
  const rows = await all<SqlRow>(
    `SELECT question_id, slot, position, block_type, content_json FROM content_block
     WHERE question_id IN (${questionIds.map(() => "?").join(", ")}) AND slot = 'body'
     ORDER BY question_id, position`,
    questionIds
  );
  const firstBy = new Map<string, SqlRow>();
  for (const r of rows) {
    if (!firstBy.has(r.question_id)) firstBy.set(r.question_id, r);
  }
  const out = new Map<string, string>();
  for (const [id, row] of firstBy) {
    const content = parseJson(row.content_json);
    const text = typeof content.text === "string"
      ? content.text
      : typeof content.latex === "string" && row.block_type === "equation"
        ? `$${content.latex}$`
        : content.latex;
    if (typeof text === "string" && text.trim()) {
      const s = text.trim();
      let preview = s;
      if (s.length > length) {
        preview = s.slice(0, length);
        const dollarCount = (preview.match(/\$/g) ?? []).length;
        if (dollarCount % 2 === 1) preview = preview.slice(0, preview.lastIndexOf("$"));
        out.set(id, preview + "…");
      } else {
        out.set(id, preview);
      }
    } else {
      out.set(id, "");
    }
  }
  return out;
}

// ---------- question serialization ----------

const BLOCK_SQL =
  "SELECT block_id, slot, position, block_type, content_json FROM content_block WHERE question_id = ? ORDER BY position";

function blockOut(b: SqlRow): Question["body"][number] {
  return {
    block_id: b.block_id,
    slot: b.slot,
    position: b.position,
    block_type: b.block_type,
    content: parseJson(b.content_json),
  };
}

export async function questionToOut(q: SqlRow, includeParts: boolean): Promise<Question> {
  const [blocks, nodeRows, tagRows, assets, source] = await Promise.all([
    all<SqlRow>(BLOCK_SQL, [q.question_id]),
    all<SqlRow>("SELECT node_id FROM question_classification WHERE question_id = ?", [
      q.question_id,
    ]),
    all<SqlRow>(
      `SELECT t.name FROM tag t JOIN question_tag qt ON qt.tag_id = t.tag_id
       WHERE qt.question_id = ? ORDER BY t.name`,
      [q.question_id]
    ),
    all<SqlRow>(
      "SELECT asset_id, file_path, mime_type, width, height, alt_text, caption FROM asset WHERE question_id = ?",
      [q.question_id]
    ),
    q.source_id
      ? getFirst<SqlRow>("SELECT * FROM source WHERE source_id = ?", [q.source_id])
      : Promise.resolve(null),
  ]);
  const mcqRows = await all<SqlRow>(
    "SELECT position, content_json, is_correct FROM mcq_option WHERE question_id = ? ORDER BY position ASC",
    [q.question_id]
  );
  const sourceOut: Source | null =
    source && source.name
      ? {
          name: source.name,
          year: source.year ?? null,
          institution: source.institution ?? null,
          original_question_no: source.original_question_no ?? null,
        }
      : null;
  const slotOf = (slot: string) =>
    blocks.filter((b) => b.slot === slot).map((b) => blockOut(b));
  let parts: Question[] = [];
  if (includeParts) {
    const childRows = await all<SqlRow>(
      "SELECT * FROM question WHERE parent_question_id = ? ORDER BY part_label COLLATE NOCASE ASC, question_id",
      [q.question_id]
    );
    for (const child of childRows) {
      parts.push(await questionToOut(child, true));
    }
  }
  return {
    question_id: q.question_id,
    course_id: q.course_id,
    type_key: q.type_key,
    difficulty: q.difficulty ?? null,
    marks: q.marks ?? null,
    parent_question_id: q.parent_question_id ?? null,
    part_label: q.part_label ?? null,
    notes: q.notes ?? null,
    review_status: q.review_status,
    classification_confidence: q.classification_confidence ?? null,
    node_ids: nodeRows.map((r) => r.node_id),
    tags: tagRows.map((r) => r.name),
    body: slotOf("body"),
    mcq_options: mcqRows.map((row) => ({
      position: Number(row.position),
      content: JSON.parse(String(row.content_json)).map((block: any, i: number) => ({
        block_id: `option-${q.question_id}-${row.position}-${i}`,
        slot: "body" as const,
        position: i,
        block_type: block.block_type,
        content: block.content ?? {},
      })),
      is_correct: Boolean(row.is_correct),
    })),
    hint: slotOf("hint"),
    answer: slotOf("answer"),
    solution: slotOf("solution"),
    marking_criteria: slotOf("marking_criteria"),
    assets: assets.map((a) => ({
      asset_id: a.asset_id,
      file_path: a.file_path,
      mime_type: a.mime_type,
      width: a.width ?? null,
      height: a.height ?? null,
      alt_text: a.alt_text ?? null,
      caption: a.caption ?? null,
    })),
    source: sourceOut,
    parts,
    created_at: q.created_at,
    updated_at: q.updated_at,
  };
}

async function hydrateQuestion(questionId: string): Promise<Question> {
  const q = await getFirst<SqlRow>("SELECT * FROM question WHERE question_id = ?", [questionId]);
  if (!q) throw new Error("Question not found");
  return questionToOut(q, true);
}

// ---------- stimulus serialization ----------

function stimulusBlockOut(b: SqlRow): StimulusBlock {
  return {
    block_id: b.block_id,
    slot: "body",
    position: b.position,
    block_type: b.block_type,
    content: parseJson(b.content_json),
  };
}

async function hydrateStimulus(stimulusId: string): Promise<StimulusWithContent> {
  const s = await getFirst<SqlRow>("SELECT * FROM stimulus WHERE stimulus_id = ?", [stimulusId]);
  if (!s) throw new Error("Stimulus not found");
  const blocks = await all<SqlRow>(
    "SELECT block_id, position, block_type, content_json FROM stimulus_block WHERE stimulus_id = ? ORDER BY position",
    [stimulusId]
  );
  return {
    stimulus_id: s.stimulus_id,
    course_id: s.course_id,
    title: s.title ?? null,
    attach_all: Number(s.attach_all) === 1,
    created_at: s.created_at,
    updated_at: s.updated_at,
    blocks: blocks.map(stimulusBlockOut),
  };
}

async function hydrateQuestions(questionIds: string[]): Promise<Question[]> {
  if (!questionIds.length) return [];
  const queryInBatches = async (ids: string[], sql: (placeholders: string) => string) => {
    const rows: SqlRow[] = [];
    for (let offset = 0; offset < ids.length; offset += 400) {
      const batch = ids.slice(offset, offset + 400);
      rows.push(...await all<SqlRow>(sql(`(${batch.map(() => "?").join(",")})`), batch));
    }
    return rows;
  };
  const roots = await queryInBatches(
    questionIds,
    (inClause) => `SELECT * FROM question WHERE question_id IN ${inClause}`
  );
  const children = await queryInBatches(
    // Load every descendant level so nested question parts survive hydration.
    await (async () => {
      const descendants: string[] = [];
      const queued = [...questionIds];
      const seen = new Set(questionIds);
      while (queued.length) {
        const batch = queued.splice(0, 400);
        const rows = await all<SqlRow>(
          `SELECT question_id, parent_question_id FROM question WHERE parent_question_id IN (${batch.map(() => "?").join(",")})`,
          batch
        );
        for (const row of rows) {
          const id = String(row.question_id);
          if (seen.has(id)) continue;
          seen.add(id);
          descendants.push(id);
          queued.push(id);
        }
      }
      return descendants;
    })(), (inClause) => `SELECT * FROM question WHERE question_id IN ${inClause} ORDER BY parent_question_id, part_label COLLATE NOCASE ASC, question_id`
  );
  const allQuestions = [...roots, ...children];
  const relatedIds = [...new Set(allQuestions.map((q) => String(q.question_id)))];
  const sourceIds = [...new Set(allQuestions.map((q) => q.source_id).filter((id): id is string => !!id))];
  const [blocks, nodes, tags, assets, mcqRows, sources] = await Promise.all([
    queryInBatches(relatedIds, (inClause) => `SELECT * FROM content_block WHERE question_id IN ${inClause} ORDER BY question_id, position`),
    queryInBatches(relatedIds, (inClause) => `SELECT question_id, node_id FROM question_classification WHERE question_id IN ${inClause}`),
    queryInBatches(relatedIds, (inClause) => `SELECT qt.question_id, t.name FROM tag t JOIN question_tag qt ON qt.tag_id = t.tag_id WHERE qt.question_id IN ${inClause} ORDER BY qt.question_id, t.name`),
    queryInBatches(relatedIds, (inClause) => `SELECT * FROM asset WHERE question_id IN ${inClause}`),
    queryInBatches(relatedIds, (inClause) => `SELECT question_id, position, content_json, is_correct FROM mcq_option WHERE question_id IN ${inClause} ORDER BY question_id, position`),
    queryInBatches(sourceIds, (inClause) => `SELECT * FROM source WHERE source_id IN ${inClause}`),
  ]);
  const groupBy = (rows: SqlRow[], field: string) => {
    const grouped = new Map<string, SqlRow[]>();
    for (const row of rows) {
      const key = String(row[field]);
      const group = grouped.get(key) ?? [];
      group.push(row);
      grouped.set(key, group);
    }
    return grouped;
  };
  const blocksByQuestion = groupBy(blocks, "question_id");
  const nodesByQuestion = groupBy(nodes, "question_id");
  const tagsByQuestion = groupBy(tags, "question_id");
  const assetsByQuestion = groupBy(assets, "question_id");
  const mcqByQuestion = groupBy(mcqRows, "question_id");
  const sourcesById = groupBy(sources, "source_id");
  const childrenByParent = groupBy(children, "parent_question_id");
  const toQuestion = (q: SqlRow, includeParts: boolean): Question => {
    const id = String(q.question_id);
    const questionBlocks = blocksByQuestion.get(id) ?? [];
    const slotOf = (slot: string) => questionBlocks.filter((block) => block.slot === slot).map(blockOut);
    const sourceRows = q.source_id ? sourcesById.get(String(q.source_id)) ?? [] : [];
    const source = sourceRows.length
      ? {
          name: sourceRows[0].name,
          year: sourceRows[0].year ?? null,
          institution: sourceRows[0].institution ?? null,
          original_question_no: sourceRows[0].original_question_no ?? null,
        }
      : null;
    return {
      question_id: id,
      course_id: q.course_id,
      type_key: q.type_key,
      difficulty: q.difficulty ?? null,
      marks: q.marks ?? null,
      parent_question_id: q.parent_question_id ?? null,
      part_label: q.part_label ?? null,
      notes: q.notes ?? null,
      review_status: q.review_status,
      classification_confidence: q.classification_confidence ?? null,
      node_ids: (nodesByQuestion.get(id) ?? []).map((row) => row.node_id),
      tags: (tagsByQuestion.get(id) ?? []).map((row) => row.name),
      body: slotOf("body"),
      mcq_options: (mcqByQuestion.get(id) ?? []).map((row) => ({
        position: Number(row.position),
        content: JSON.parse(String(row.content_json)).map((block: any, i: number) => ({
          block_id: `option-${id}-${row.position}-${i}`,
          slot: "body" as const,
          position: i,
          block_type: block.block_type,
          content: block.content ?? {},
        })),
        is_correct: boolFrom(row, "is_correct"),
      })),
      hint: slotOf("hint"),
      answer: slotOf("answer"),
      solution: slotOf("solution"),
      marking_criteria: slotOf("marking_criteria"),
      assets: (assetsByQuestion.get(id) ?? []).map((asset) => ({
        asset_id: asset.asset_id,
        file_path: asset.file_path,
        mime_type: asset.mime_type,
        width: asset.width ?? null,
        height: asset.height ?? null,
        alt_text: asset.alt_text ?? null,
        caption: asset.caption ?? null,
      })),
      source,
      parts: includeParts ? (childrenByParent.get(id) ?? []).map((part) => toQuestion(part, true)) : [],
      created_at: q.created_at,
      updated_at: q.updated_at,
    };
  };
  const questionById = new Map(roots.map((q) => [String(q.question_id), q]));
  return questionIds.map((id) => {
    const q = questionById.get(id);
    if (!q) throw new Error(`Question not found: ${id}`);
    return toQuestion(q, true);
  });
}

export function getQuestion(questionId: string): Promise<Question> {
  return hydrateQuestion(questionId);
}

export async function getCourseQuestions(courseId: string): Promise<Question[]> {
  const f = buildFilters({ courseId, approvedOnly: false, wholeQuestions: true });
  const rows = await all<{ question_id: string }>(
    `SELECT q.question_id FROM question q WHERE ${f.where.join(" AND ")} ORDER BY q.created_at ASC`,
    f.params
  );
  // hydrateQuestions batches the per-question reads; one-at-a-time here was an
  // N+1 that made a whole-course export issue thousands of queries.
  const ids = rows.map((r) => String(r.question_id));
  const hydrated = await hydrateQuestions(ids);
  const byId = new Map(hydrated.map((q) => [q.question_id, q]));
  return ids.map((id) => byId.get(id)).filter((q): q is Question => !!q);
}

function sourceOutFrom(rows: SqlRow[]): Source | null {
  if (!rows.length) return null;
  const s = rows[0];
  return {
    name: s.name,
    year: s.year ?? null,
    institution: s.institution ?? null,
    original_question_no: s.original_question_no ?? null,
  };
}

// ---------- question CRUD ----------

export type BlockPayload = { block_type: string; content: Record<string, any> };

export interface QuestionCreatePayload {
  course_id?: string;
  type_key: string;
  difficulty?: number | null;
  marks?: number | null;
  parent_question_id?: string | null;
  part_label?: string | null;
  notes?: string | null;
  node_ids?: string[];
  tag_names?: string[];
  body?: BlockPayload[];
  hint?: BlockPayload[];
  answer?: BlockPayload[];
  solution?: BlockPayload[];
  marking_criteria?: BlockPayload[];
  mcq_options?: Array<{ content: BlockPayload[]; is_correct?: boolean }>;
  parts?: Array<QuestionCreatePayload & { question_id?: string }>;
  source_name?: string;
  source_year?: number;
  source_institution?: string;
  source_original_question_no?: string;
  review_status?: string;
  classification_confidence?: string | null;
}

const SLOTS = ["body", "hint", "answer", "solution", "marking_criteria"] as const;

function insertBlocks(
  questionId: string,
  slot: string,
  blocks: BlockPayload[] | undefined,
  statements: Array<[string, any[]]>,
  idPrefix = "blk"
): string[] {
  const ids: string[] = [];
  (blocks ?? []).forEach((b, i) => {
    const blockId = newId(idPrefix);
    ids.push(blockId);
    statements.push([
      "INSERT INTO content_block (block_id, question_id, slot, position, block_type, content_json) VALUES (?, ?, ?, ?, ?, ?)",
      [blockId, questionId, slot, i, b.block_type, JSON.stringify(b.content ?? {})],
    ]);
  });
  return ids;
}

function insertStimulusBlocks(
  stimulusId: string,
  blocks: BlockPayload[] | undefined,
  statements: Array<[string, any[]]>,
  idPrefix = "blk"
): string[] {
  const ids: string[] = [];
  (blocks ?? []).forEach((b, i) => {
    const blockId = newId(idPrefix);
    ids.push(blockId);
    statements.push([
      "INSERT INTO stimulus_block (block_id, stimulus_id, position, block_type, content_json) VALUES (?, ?, ?, ?, ?)",
      [blockId, stimulusId, i, b.block_type, JSON.stringify(b.content ?? {})],
    ]);
  });
  return ids;
}

async function requireTagId(courseId: string, name: string): Promise<string> {
  const row = await getFirst<SqlRow>("SELECT tag_id FROM tag WHERE course_id = ? AND name = ?", [
    courseId,
    name,
  ]);
  if (row) return row.tag_id;
  throw new Error(`Tag '${name}' is not in this course's allowed tag list. Update the list in Course Settings first.`);
}

/** Reuse an identical source row so saving or importing the same paper twice
 *  does not add duplicate rows. */
async function sourceIdFor(
  name: string,
  year?: number | null,
  institution?: string | null,
  originalQuestionNo?: string | null
): Promise<string | null> {
  const trimmedName = name.trim();
  if (!trimmedName) return null;
  const cleanedInstitution = institution?.trim() || null;
  const cleanedNumber = originalQuestionNo?.trim() || null;
  const row = await getFirst<SqlRow>(
    `SELECT source_id FROM source
     WHERE name = ? AND year IS ? AND institution IS ? AND original_question_no IS ?
     LIMIT 1`,
    [trimmedName, year ?? null, cleanedInstitution, cleanedNumber]
  );
  if (row) return String(row.source_id);
  const sourceId = newId("src");
  await run(
    "INSERT INTO source (source_id, name, year, institution, original_question_no) VALUES (?, ?, ?, ?, ?)",
    [sourceId, trimmedName, year ?? null, cleanedInstitution, cleanedNumber]
  );
  return sourceId;
}

export async function updateCourseName(courseId: string, name: string): Promise<void> {
  const normalized = name.trim();
  if (!normalized) throw new Error("Course name can't be empty.");
  if (!(await courseRow(courseId))) throw new Error("Course not found.");
  await run("UPDATE course SET name = ?, updated_at = ? WHERE course_id = ?", [normalized, nowUtc(), courseId]);
}

export async function updateCourseTags(courseId: string, names: string[]): Promise<void> {
  const normalized = Array.from(new Set(names.map((name) => name.trim()).filter(Boolean)));
  if (!normalized.includes("action_required")) normalized.unshift("action_required");
  const existing = await all<SqlRow>("SELECT name FROM tag WHERE course_id = ?", [courseId]);
  const oldNames = new Set(existing.map((row) => String(row.name)));
  await transaction((database) => {
    for (const name of normalized) {
      if (!oldNames.has(name)) database.run("INSERT INTO tag (tag_id, course_id, name) VALUES (?, ?, ?)", [newId("tag"), courseId, name]);
    }
    for (const name of oldNames) {
      if (!normalized.includes(name)) database.run("DELETE FROM tag WHERE course_id = ? AND name = ?", [courseId, name]);
    }
  });
}

interface SlotBlockSummary {
  slot: string;
  position: number;
  block_type: string;
  content_json: string;
}

async function finalizeAssetsForStatements(
  questionId: string,
  statements: Array<[string, any[]]>
): Promise<void> {
  const summaries: SlotBlockSummary[] = [];
  for (const [sql, params] of statements) {
    if (sql.includes("INSERT INTO content_block")) {
      summaries.push({
        slot: String(params[2]),
        position: Number(params[3]),
        block_type: String(params[4]),
        content_json: String(params[5]),
      });
    } else if (sql.includes("INSERT INTO mcq_option")) {
      let blocks: any[] = [];
      try { blocks = JSON.parse(String(params[3])); } catch { /* Ignore malformed option content. */ }
      for (const block of blocks) summaries.push({
        slot: "body",
        position: Number(params[2]),
        block_type: String(block.block_type ?? ""),
        content_json: JSON.stringify(block.content ?? {}),
      });
    }
  }
  await finalizeQuestionAssets(questionId, summaries);
}

export async function createQuestion(payload: QuestionCreatePayload): Promise<Question> {
  if (!payload.course_id) throw new Error("Course not found");
  const course = await courseRow(payload.course_id);
  if (!course) throw new Error("Course not found");
  const type = await getFirst<SqlRow>(
    "SELECT type_key FROM question_type WHERE type_key = ?",
    [payload.type_key]
  );
  if (!type) throw new Error(`Unknown question type '${payload.type_key}'`);

  const questionId = newQuestionId();
  // One transaction: a failed tag lookup or quota error must not leave a
  // question with no blocks, nodes or tags behind.
  await transaction(async () => {
    const sourceId = payload.source_name?.trim()
      ? await sourceIdFor(
          payload.source_name,
          payload.source_year ?? null,
          payload.source_institution ?? null,
          payload.source_original_question_no ?? null
        )
      : null;
    const now = nowUtc();
    await run(
      `INSERT INTO question (question_id, course_id, type_key, difficulty, marks, parent_question_id,
          part_label, notes, review_status, classification_confidence, source_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        questionId,
        payload.course_id,
        payload.type_key,
        payload.difficulty ?? null,
        payload.marks ?? null,
        payload.parent_question_id ?? null,
        payload.part_label ?? null,
        payload.notes ?? null,
        payload.review_status ?? "approved",
        payload.classification_confidence ?? null,
        sourceId,
        now,
        now,
      ]
    );

    const statements: Array<[string, any[]]> = [];
    (payload.node_ids ?? []).forEach((nodeId, i) => {
      statements.push([
        "INSERT INTO question_classification (question_id, node_id, is_primary) VALUES (?, ?, ?)",
        [questionId, nodeId, i === 0 ? 1 : 0],
      ]);
    });
    const insertedTagNames = new Set<string>();
    for (const rawTagName of payload.tag_names ?? []) {
      const tagName = rawTagName.trim();
      if (!tagName || insertedTagNames.has(tagName)) continue;
      insertedTagNames.add(tagName);
      const tagId = await requireTagId(payload.course_id!, tagName.trim());
      statements.push([
        "INSERT INTO question_tag (question_id, tag_id) VALUES (?, ?)",
        [questionId, tagId],
      ]);
    }
    for (const slot of SLOTS) {
      insertBlocks(questionId, slot, (payload as any)[slot], statements);
    }
    (payload.mcq_options ?? []).forEach((opt, i) => {
      statements.push([
        "INSERT INTO mcq_option (option_id, question_id, position, content_json, is_correct) VALUES (?, ?, ?, ?, ?)",
        [
          newId("opt"),
          questionId,
          i,
          JSON.stringify(opt.content ?? []),
          opt.is_correct ? 1 : 0,
        ],
      ]);
    });
    await runMany(statements);
    await finalizeAssetsForStatements(questionId, statements);
    for (const part of payload.parts ?? []) {
      const { question_id: _questionId, ...partPayload } = part;
      await createQuestion({ ...partPayload, course_id: payload.course_id, parent_question_id: questionId });
    }
  });
  return hydrateQuestion(questionId);
}

export async function updateQuestion(
  questionId: string,
  payload: Partial<QuestionCreatePayload>
): Promise<Question> {
  const existing = await getFirst<SqlRow>(
    "SELECT * FROM question WHERE question_id = ?",
    [questionId]
  );
  if (!existing) throw new Error("Question not found");

  // Old blocks/options are about to be replaced; remember their blobs so the
  // ones nothing still points at can be released after the edit commits.
  const replacesContent =
    payload.mcq_options !== undefined || SLOTS.some((slot) => (payload as any)[slot] !== undefined);
  const staleAssetIds = new Set<string>();
  if (replacesContent) await collectAssetIds(questionId, staleAssetIds);

  // One transaction: a failed tag lookup or quota error must not leave half
  // the edit applied (nodes wiped, marks updated, but no blocks).
  await transaction(async () => {
    const sets: string[] = [];
    const params: any[] = [];
    const scalarKeys = ["type_key", "difficulty", "marks", "notes", "review_status"] as const;
    for (const k of scalarKeys) {
      if (k in payload && (payload as any)[k] !== undefined) {
        sets.push(`${k} = ?`);
        params.push((payload as any)[k] ?? null);
      }
    }
    const sourceKeys = ["source_name", "source_year", "source_institution", "source_original_question_no"] as const;
    if (sourceKeys.some((key) => key in payload)) {
      const sourceName = (payload.source_name ?? "").trim();
      if (sourceName) {
        const sourceId = await sourceIdFor(
          sourceName,
          payload.source_year ?? null,
          payload.source_institution ?? null,
          payload.source_original_question_no ?? null
        );
        sets.push("source_id = ?");
        params.push(sourceId);
      } else {
        sets.push("source_id = ?");
        params.push(null);
      }
    }
    sets.push("updated_at = ?");
    params.push(nowUtc());
    params.push(questionId);
    await run(`UPDATE question SET ${sets.join(", ")} WHERE question_id = ?`, params);

    if (payload.node_ids) {
      await run("DELETE FROM question_classification WHERE question_id = ?", [questionId]);
      const nodeStatements: Array<[string, any[]]> = [];
      payload.node_ids.forEach((nodeId, i) => {
        nodeStatements.push([
          "INSERT INTO question_classification (question_id, node_id, is_primary) VALUES (?, ?, ?)",
          [questionId, nodeId, i === 0 ? 1 : 0],
        ]);
      });
      for (const [s, p] of nodeStatements) await run(s, p);
    }
    if (payload.tag_names) {
      await run("DELETE FROM question_tag WHERE question_id = ?", [questionId]);
      const insertedTagNames = new Set<string>();
      for (const rawTagName of payload.tag_names) {
        const tagName = rawTagName.trim();
        if (!tagName || insertedTagNames.has(tagName)) continue;
        insertedTagNames.add(tagName);
        const tagId = await requireTagId(existing.course_id, tagName);
        await run("INSERT INTO question_tag (question_id, tag_id) VALUES (?, ?)", [
          questionId,
          tagId,
        ]);
      }
    }
    if (payload.mcq_options !== undefined) {
      await run("DELETE FROM mcq_option WHERE question_id = ?", [questionId]);
      const options: Array<[string, any[]]> = [];
      payload.mcq_options.forEach((option, position) => options.push([
        "INSERT INTO mcq_option (option_id, question_id, position, content_json, is_correct) VALUES (?, ?, ?, ?, ?)",
        [newId("opt"), questionId, position, JSON.stringify(option.content ?? []), option.is_correct ? 1 : 0],
      ]));
      if (options.length) {
        await runMany(options);
        await finalizeAssetsForStatements(questionId, options);
      }
    }
    const statements: Array<[string, any[]]> = [];
    for (const slot of SLOTS) {
      const value = (payload as any)[slot];
      if (value !== undefined && value !== null) {
        await run("DELETE FROM content_block WHERE question_id = ? AND slot = ?", [
          questionId,
          slot,
        ]);
        insertBlocks(questionId, slot, value, statements);
      }
    }
    if (statements.length) {
      await runMany(statements);
      await finalizeAssetsForStatements(questionId, statements);
    }
    if (payload.parts !== undefined) {
      const existingParts = await all<SqlRow>("SELECT question_id FROM question WHERE parent_question_id = ?", [questionId]);
      const retainedIds = new Set(payload.parts.map((part) => part.question_id).filter((id): id is string => !!id));
      for (const part of payload.parts) {
        const { question_id: partId, ...partPayload } = part;
        if (partId && existingParts.some((row) => row.question_id === partId)) {
          await updateQuestion(partId, partPayload);
        } else {
          await createQuestion({ ...partPayload, course_id: existing.course_id, parent_question_id: questionId });
        }
      }
      for (const row of existingParts) {
        if (!retainedIds.has(String(row.question_id))) await deleteQuestion(String(row.question_id));
      }
    }
  });
  await releaseAssets(staleAssetIds);
  await deleteOrphanSources();
  return hydrateQuestion(questionId);
}

async function collectAssetIds(questionId: string, into: Set<string>): Promise<void> {
  // Scan content blocks (body/answer/solution/etc.) for asset_path references.
  const blocks = await all<SqlRow>(
    "SELECT content_json FROM content_block WHERE question_id = ?",
    [questionId]
  );
  for (const block of blocks) {
    try {
      const content = JSON.parse(String(block.content_json));
      const path = content?.asset_path;
      if (typeof path === "string" && path) into.add(path);
    } catch {
      /* malformed JSON — skip */
    }
  }
  // Scan MCQ option content blocks for asset_path references.
  const mcqOpts = await all<SqlRow>(
    "SELECT content_json FROM mcq_option WHERE question_id = ?",
    [questionId]
  );
  for (const opt of mcqOpts) {
    try {
      const parsed = JSON.parse(String(opt.content_json));
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      for (const block of arr) {
        const path = block?.content?.asset_path;
        if (typeof path === "string" && path) into.add(path);
      }
    } catch {
      /* malformed JSON — skip */
    }
  }
  // Scan asset ownership rows too, so assets tracked only in the asset table
  // (shared/imported images) are released when their owner question goes.
  const assetRows = await all<SqlRow>("SELECT asset_id FROM asset WHERE question_id = ?", [questionId]);
  for (const row of assetRows) {
    const path = row.asset_id;
    if (typeof path === "string" && path) into.add(path);
  }
  const children = await all<SqlRow>(
    "SELECT question_id FROM question WHERE parent_question_id = ?",
    [questionId]
  );
  for (const child of children) await collectAssetIds(String(child.question_id), into);
}


/** Release blobs for assets the caller has already ruled out; one reference
 *  scan for the whole batch, not one full scan per image. */
async function releaseAssets(assetIds: Set<string>): Promise<void> {
  if (!assetIds.size) return;
  // Ignore the asset table: its own row would keep the blob alive forever.
  const used = await referencedAssetIds(false);
  for (const assetId of assetIds) {
    if (used.has(assetId)) continue;
    await run("DELETE FROM asset WHERE asset_id = ?", [assetId]);
    await deleteUnreferencedAssetBlob(assetId);
  }
}

async function deleteOrphanSources(): Promise<void> {
  await run(
    "DELETE FROM source WHERE NOT EXISTS (SELECT 1 FROM question WHERE question.source_id = source.source_id)"
  );
}

/** Delete question trees, their attempts and import links, then their blobs. */
async function deleteQuestionTrees(questionIds: string[]): Promise<void> {
  const ids = [...new Set(questionIds.map(String))];
  if (!ids.length) return;
  // Collect the blobs before the rows go, release them after.
  const assetIds = new Set<string>();
  for (const questionId of ids) await collectAssetIds(questionId, assetIds);
  const placeholders = ids.map(() => "?").join(", ");
  // Asset rows point at their question without a cascade, so remove them for the
  // whole tree first; parts would otherwise block the parent's cascade delete.
  await run(
    `DELETE FROM asset WHERE question_id IN (
       WITH RECURSIVE tree(question_id) AS (
         SELECT question_id FROM question WHERE question_id IN (${placeholders})
         UNION ALL
         SELECT q.question_id FROM question q JOIN tree t ON q.parent_question_id = t.question_id
       ) SELECT question_id FROM tree
     )`,
    ids
  );
  await runMany([
    [`DELETE FROM practice_attempt WHERE question_id IN (${placeholders})`, ids],
    [`UPDATE import_question SET final_question_id = NULL WHERE final_question_id IN (${placeholders})`, ids],
    [`DELETE FROM question WHERE question_id IN (${placeholders})`, ids],
  ]);
  await releaseAssets(assetIds);
  await deleteOrphanSources();
}

export async function deleteQuestion(questionId: string): Promise<void> {
  const existing = await getFirst<SqlRow>(
    "SELECT question_id FROM question WHERE question_id = ?",
    [questionId]
  );
  if (!existing) throw new Error("Question not found");
  await deleteQuestionTrees([questionId]);
}

/** Delete several question trees atomically. Deleting one at a time left a
 *  half-wiped course if a later delete failed. */
export async function deleteQuestions(questionIds: string[]): Promise<void> {
  const ids = [...new Set(questionIds.map(String))];
  if (!ids.length) return;
  const placeholders = ids.map(() => "?").join(", ");
  const roots = await all<SqlRow>(
    `SELECT question_id FROM question WHERE question_id IN (${placeholders})`,
    ids
  );
  await deleteQuestionTrees(roots.map((row) => String(row.question_id)));
}

/** Remove this course's question content and its related data while preserving course structure. */
export async function clearQuestions(courseId: string): Promise<void> {
  if (!courseId) throw new Error("A course is required");
  // Clear references that do not cascade before deleting question trees.
  await run(
    `DELETE FROM practice_attempt
     WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)
        OR session_id IN (SELECT session_id FROM practice_session WHERE course_id = ?)`,
    [courseId, courseId]
  );
  await run(
    "UPDATE import_question SET final_question_id = NULL WHERE final_question_id IN (SELECT question_id FROM question WHERE course_id = ?)",
    [courseId]
  );

  const tests = await all<SqlRow>("SELECT test_id FROM generated_test WHERE course_id = ?", [courseId]);
  for (const row of tests) await deleteStoredTestOutputs(row.test_id);
  await run("DELETE FROM generated_test WHERE course_id = ?", [courseId]);
  await run(
    "DELETE FROM import_question WHERE import_job_id IN (SELECT import_job_id FROM import_job WHERE course_id = ?)",
    [courseId]
  );
  await run("DELETE FROM import_job WHERE course_id = ?", [courseId]);
  await run("DELETE FROM practice_session WHERE course_id = ?", [courseId]);

  const questionRows = await all<SqlRow>("SELECT question_id FROM question WHERE course_id = ?", [courseId]);
  await deleteQuestionTrees(questionRows.map((row) => String(row.question_id)));
  // Settings reloads immediately after this resolves. Persist synchronously so
  // the reload cannot restore the pre-clear database from IndexedDB.
  await flush();
}

// ---------- listing / counts / random ----------

const SORT_SQL: Record<string, string> = {
  created_desc: "q.created_at DESC",
  created_asc: "q.created_at ASC",
  difficulty_asc: "q.difficulty ASC",
  difficulty_desc: "q.difficulty DESC",
  random: "RANDOM()",
};

export async function listQuestions(
  courseId: string,
  filters: {
    node_id?: string | string[];
    type?: string | string[];
    difficulty?: string | number | Array<string | number>;
    tag?: string;
    q?: string;
    sort?: string;
    page?: number;
    page_size?: number;
    source_filters?: Array<{ institution: string; years: number[] }>;
  } = {}
): Promise<QuestionListResponse> {
  const difficulty = filters.difficulty;
  const f = buildFilters({
    courseId,
    approvedOnly: true,
    wholeQuestions: true,
    typeKey: filters.type,
    difficulties: Array.isArray(difficulty) ? difficulty : undefined,
    difficulty: Array.isArray(difficulty) ? undefined : (difficulty as string | number | undefined),
    nodeIds: filters.node_id ? (Array.isArray(filters.node_id) ? filters.node_id : [filters.node_id]) : undefined,
    tag: filters.tag,
    q: filters.q,
    institutionYears: filters.source_filters,
  });
  const whereSql = f.where.join(" AND ");
  const totalRow = await getFirst<SqlRow>(
    `SELECT COUNT(*) AS c FROM question q WHERE ${whereSql}`,
    f.params
  );
  const total = totalRow ? Number(totalRow.c) : 0;
  const page = filters.page ?? 1;
  const pageSize = filters.page_size ?? 25;
  const sortSql = SORT_SQL[filters.sort ?? ""] ?? SORT_SQL.created_desc;
  const rows = await all<SqlRow>(
    `SELECT q.question_id, q.type_key, q.difficulty, q.marks,
            s.name, s.year, s.institution, s.original_question_no
     FROM question q LEFT JOIN source s ON s.source_id = q.source_id
     WHERE ${whereSql}
     ORDER BY ${sortSql}
     LIMIT ? OFFSET ?`,
    [...f.params, pageSize, (page - 1) * pageSize]
  );
  const snippets = await snippetMap(rows.map((r) => r.question_id), 160);
  const items: QuestionListItem[] = rows.map((r) => ({
    question_id: r.question_id,
    type_key: r.type_key,
    difficulty: r.difficulty ?? null,
    marks: r.marks ?? null,
    snippet: snippets.get(r.question_id) ?? "",
    source: sourceOutFrom([r]),
  }));
  return { total, page, page_size: pageSize, items };
}

export async function questionSourceOptions(courseId: string): Promise<{ institutions: Array<{ name: string; years: number[] }> }> {
  const rows = await all<SqlRow>(
    `SELECT s.year, COALESCE(NULLIF(TRIM(s.institution), ''), TRIM(s.name)) AS institution
     FROM source s JOIN question q ON q.source_id = s.source_id
     WHERE q.course_id = ? AND q.review_status = 'approved' AND q.parent_question_id IS NULL
     GROUP BY COALESCE(NULLIF(TRIM(s.institution), ''), TRIM(s.name)), s.year
     ORDER BY institution, COALESCE(s.year, 0) DESC`,
    [courseId]
  );
  const byInstitution = new Map<string, Set<number>>();
  for (const row of rows) {
    if (row.institution == null) continue;
    const years = byInstitution.get(String(row.institution)) ?? new Set<number>();
    if (row.year != null) years.add(Number(row.year));
    byInstitution.set(String(row.institution), years);
  }
  return { institutions: [...byInstitution].sort(([a], [b]) => a.localeCompare(b)).map(([name, years]) => ({ name, years: [...years].sort((a, b) => b - a) })) };
}

export async function questionSourceCounts(
  courseId: string,
  opts: { type?: string[]; difficulties?: number[]; node_ids?: string[]; tag?: string } = {}
): Promise<Record<string, { total: number; years: Record<string, number> }>> {
  const filters = buildFilters({
    courseId, approvedOnly: true, wholeQuestions: true,
    typeKey: opts.type, difficulties: opts.difficulties, nodeIds: opts.node_ids, tag: opts.tag,
  });
  const rows = await all<SqlRow>(
    `SELECT COALESCE(NULLIF(TRIM(s.institution), ''), TRIM(s.name)) AS institution,
            s.year, COUNT(*) AS count
     FROM question q JOIN source s ON s.source_id = q.source_id
     WHERE ${filters.where.join(" AND ")}
     GROUP BY institution, s.year ORDER BY institution, s.year`,
    filters.params
  );
  const counts: Record<string, { total: number; years: Record<string, number> }> = {};
  for (const row of rows) {
    if (row.institution == null) continue;
    const name = String(row.institution);
    const count = Number(row.count);
    const item = counts[name] ??= { total: 0, years: {} };
    item.total += count;
    if (row.year != null) item.years[String(row.year)] = count;
  }
  return counts;
}

export async function renameInstitution(courseId: string, currentName: string, nextName: string): Promise<number> {
  const trimmed = nextName.trim();
  if (!trimmed) throw new Error("Institution name cannot be empty.");
  const matchingSources = await all<SqlRow>(
    `SELECT DISTINCT s.source_id, s.name, s.year, s.institution, s.original_question_no,
       EXISTS(SELECT 1 FROM question other_q WHERE other_q.source_id = s.source_id AND other_q.course_id <> ?) AS shared
     FROM source s JOIN question q ON q.source_id = s.source_id
     WHERE q.course_id = ? AND COALESCE(NULLIF(TRIM(s.institution), ''), TRIM(s.name)) = ?`,
    [courseId, courseId, currentName]
  );
  if (!matchingSources.length) return 0;
  await transaction((database) => {
    for (const source of matchingSources) {
      const sourceId = String(source.source_id);
      if (boolFrom(source, "shared")) {
        const courseSourceId = newId("src");
        database.run(
          "INSERT INTO source (source_id, name, year, institution, original_question_no) VALUES (?, ?, ?, ?, ?)",
          [courseSourceId, source.name, source.year ?? null, trimmed, source.original_question_no ?? null]
        );
        database.run("UPDATE question SET source_id = ? WHERE source_id = ? AND course_id = ?", [courseSourceId, sourceId, courseId]);
      } else {
        database.run("UPDATE source SET institution = ? WHERE source_id = ?", [trimmed, sourceId]);
      }
    }
  });
  return matchingSources.length;
}

export async function questionCounts(
  courseId: string,
  opts: {
    type?: string | string[];
    difficulty?: string | number;
    difficulties?: Array<string | number>;
    node_ids?: string[];
    tag?: string;
  } = {}
): Promise<QuestionCountsResponse> {
  const f = buildFilters({
    courseId,
    approvedOnly: true,
    wholeQuestions: true,
    typeKey: opts.type,
    difficulty: opts.difficulty,
    difficulties: opts.difficulties,
    nodeIds: opts.node_ids,
    tag: opts.tag,
  });
  const whereSql = f.where.join(" AND ");
  const totalRow = await getFirst<SqlRow>(
    `SELECT COUNT(*) AS c FROM question q WHERE ${whereSql}`,
    f.params
  );
  const total = totalRow ? Number(totalRow.c) : 0;

  const nodesRaw = await all<SqlRow>(
    "SELECT * FROM course_node WHERE course_id = ? ORDER BY sort_order",
    [courseId]
  );
  const nodeRows = await all<SqlRow>(
    `SELECT node_id, question_id FROM question_classification
     WHERE question_id IN (SELECT question_id FROM question q WHERE ${whereSql})
     `,
    f.params
  );
  const questionIdsByNode = new Map<string, Set<string>>();
  for (const r of nodeRows) {
    const ids = questionIdsByNode.get(r.node_id) ?? new Set<string>();
    ids.add(String(r.question_id));
    questionIdsByNode.set(r.node_id, ids);
  }
  const byId = new Map(nodesRaw.map((n) => [n.node_id, n]));
  const childrenByParent = new Map<string, SqlRow[]>();
  for (const node of nodesRaw) {
    const parent = node.parent_node_id == null ? "" : String(node.parent_node_id);
    const list = childrenByParent.get(parent) ?? [];
    list.push(node);
    childrenByParent.set(parent, list);
  }
  for (const list of childrenByParent.values()) list.sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
  const rollup = (id: string): { node: NodeCount; questionIds: Set<string> } => {
    const n = byId.get(id)!;
    const questionIds = new Set(questionIdsByNode.get(id) ?? []);
    const childResults = (childrenByParent.get(id) ?? []).map((c) => rollup(String(c.node_id)));
    for (const child of childResults) {
      child.questionIds.forEach((questionId) => questionIds.add(questionId));
    }
    return {
      node: {
        node_id: n.node_id,
        name: n.name,
        level_index: n.level_index,
        count: questionIds.size,
        children: childResults.map((child) => child.node),
      },
      questionIds,
    };
  };
  const byNode = (childrenByParent.get("") ?? []).map((n) => rollup(String(n.node_id)).node);

  const byTypeRows = await all<SqlRow>(
    `SELECT type_key, COUNT(*) AS c FROM question q WHERE ${whereSql} GROUP BY type_key`,
    f.params
  );
  const byType: Record<string, number> = {};
  for (const r of byTypeRows) byType[r.type_key] = Number(r.c);

  const byDiffRows = await all<SqlRow>(
    `SELECT difficulty, COUNT(*) AS c FROM question q WHERE ${whereSql} GROUP BY difficulty`,
    f.params
  );
  const byDifficulty: Record<string, number> = {};
  for (const r of byDiffRows) byDifficulty[String(r.difficulty)] = Number(r.c);

  return { total, by_node: byNode, by_type: byType, by_difficulty: byDifficulty };
}

/**
 * Draw up to `count` random matching questions in one pass. A quiz uses this so
 * it issues one id query plus one batched hydrate instead of a COUNT + OFFSET
 * query per question.
 */
export async function randomQuestions(params: {
  course_id: string;
  node_id?: string | string[];
  type?: string | string[];
  difficulty?: string | number | Array<string | number>;
  tag?: string;
  exclude_question_ids?: Array<string | number>;
  exclude_recent_days?: number;
  source_filters?: Array<{ institution: string; years: number[] }>;
  count: number;
}): Promise<Question[]> {
  const difficulty = params.difficulty;
  const f = buildFilters({
    courseId: params.course_id,
    approvedOnly: true,
    wholeQuestions: true,
    typeKey: params.type,
    difficulties: Array.isArray(difficulty) ? difficulty : undefined,
    difficulty: Array.isArray(difficulty) ? undefined : (difficulty as string | number | undefined),
    nodeIds: params.node_id
      ? Array.isArray(params.node_id)
        ? params.node_id
        : [params.node_id]
      : undefined,
    tag: params.tag,
    institutionYears: params.source_filters,
  });
  const where = [...f.where];
  const sqlParams = [...f.params];
  const excludes = (params.exclude_question_ids ?? []).map((x) => String(x));
  if (excludes.length) {
    where.push(`q.question_id NOT IN (${excludes.map(() => "?").join(", ")})`);
    sqlParams.push(...excludes);
  }
  if (params.exclude_recent_days) {
    where.push(
      `q.question_id NOT IN (
        SELECT question_id FROM practice_attempt
        WHERE created_at >= datetime('now', ?)
      )`
    );
    sqlParams.push(`-${params.exclude_recent_days} days`);
  }
  const rows = await all<SqlRow>(
    `SELECT q.question_id FROM question q WHERE ${where.join(" AND ")}`,
    sqlParams
  );
  const ids = rows.map((r) => String(r.question_id));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const picked = ids.slice(0, Math.max(0, params.count));
  const hydrated = await hydrateQuestions(picked);
  const byId = new Map(hydrated.map((q) => [q.question_id, q]));
  return picked.map((id) => byId.get(id)).filter((q): q is Question => !!q);
}

// ---------- practice ----------

// ---------- study settings ----------

const SETTING_REVIEW_POLICY = "review_policy";
const SETTING_QUEUE_PAUSE = "review_queue_paused_until";
const SETTING_RESPONSE_CAPTURE = "save_response_text";
const SETTING_TIMER = "practice_timer";

export async function getSetting(key: string): Promise<string | null> {
  const row = await getFirst<SqlRow>("SELECT value FROM app_setting WHERE setting_key = ?", [key]);
  return row && row.value != null ? String(row.value) : null;
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  if (value == null) {
    await run("DELETE FROM app_setting WHERE setting_key = ?", [key]);
    return;
  }
  await run(
    "INSERT OR REPLACE INTO app_setting (setting_key, value, updated_at) VALUES (?, ?, datetime('now'))",
    [key, value]
  );
}

export async function getReviewPolicy(): Promise<ReviewPolicy> {
  const raw = await getSetting(SETTING_REVIEW_POLICY);
  if (!raw) return normalizePolicy(null);
  try {
    return normalizePolicy(JSON.parse(raw));
  } catch {
    return normalizePolicy(null);
  }
}

export async function setReviewPolicy(policy: ReviewPolicy): Promise<void> {
  await setSetting(SETTING_REVIEW_POLICY, JSON.stringify(normalizePolicy(policy)));
}

export async function getQueuePause(): Promise<{ paused_until: string | null; paused: boolean }> {
  const until = await getSetting(SETTING_QUEUE_PAUSE);
  if (!until) return { paused_until: null, paused: false };
  return { paused_until: until, paused: until > nowUtc() };
}

export async function setQueuePause(pausedUntil: string | null): Promise<void> {
  await setSetting(SETTING_QUEUE_PAUSE, pausedUntil);
}

/** Whether free-response text is kept on the device. Defaults to keeping it. */
export async function getResponseCapture(): Promise<ResponseCapture> {
  return (await getSetting(SETTING_RESPONSE_CAPTURE)) === "off" ? "off" : "on";
}

export async function setResponseCapture(value: ResponseCapture): Promise<void> {
  await setSetting(SETTING_RESPONSE_CAPTURE, value);
}

/** The timer is opt-in: elapsed time is not treated as evidence of mastery. */
export async function getTimerEnabled(): Promise<boolean> {
  return (await getSetting(SETTING_TIMER)) === "on";
}

export async function setTimerEnabled(enabled: boolean): Promise<void> {
  await setSetting(SETTING_TIMER, enabled ? "on" : "off");
}

// ---------- review schedule ----------

const REVIEW_COLUMNS = `question_id, next_due_at, interval_days, last_reviewed_at, review_count,
                       lapse_count, ladder_step, last_rating, last_outcome, updated_at`;

function reviewStateFromRow(r: SqlRow): ReviewStateRow {
  return {
    question_id: String(r.question_id),
    next_due_at: r.next_due_at == null ? null : String(r.next_due_at),
    interval_days: Number(r.interval_days ?? 0),
    last_reviewed_at: r.last_reviewed_at == null ? null : String(r.last_reviewed_at),
    review_count: Number(r.review_count ?? 0),
    lapse_count: Number(r.lapse_count ?? 0),
    ladder_step: Number(r.ladder_step ?? 0),
    last_rating: isSelfRating(r.last_rating) ? r.last_rating : null,
    last_outcome: r.last_outcome == null ? null : (String(r.last_outcome) as ReviewOutcome),
    updated_at: r.updated_at == null ? "" : String(r.updated_at),
  };
}

export async function getReviewState(questionId: string): Promise<ReviewStateRow> {
  const row = await getFirst<SqlRow>(
    `SELECT ${REVIEW_COLUMNS} FROM question_review_state WHERE question_id = ?`,
    [questionId]
  );
  return row ? reviewStateFromRow(row) : emptyReviewState(questionId, nowUtc());
}

const REVIEW_UPSERT = `INSERT INTO question_review_state (${REVIEW_COLUMNS})
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(question_id) DO UPDATE SET
    next_due_at = excluded.next_due_at,
    interval_days = excluded.interval_days,
    last_reviewed_at = excluded.last_reviewed_at,
    review_count = excluded.review_count,
    lapse_count = excluded.lapse_count,
    ladder_step = excluded.ladder_step,
    last_rating = excluded.last_rating,
    last_outcome = excluded.last_outcome,
    updated_at = excluded.updated_at`;

function reviewStateParams(state: ReviewStateRow): any[] {
  return [
    state.question_id,
    state.next_due_at,
    state.interval_days,
    state.last_reviewed_at,
    state.review_count,
    state.lapse_count,
    state.ladder_step,
    state.last_rating,
    state.last_outcome,
    state.updated_at,
  ];
}

/** Put a question on the queue as of now, without pretending it was reviewed. */
export async function enqueueForReview(questionId: string, at?: string): Promise<ReviewStateRow> {
  const state = newlyDueReviewState(questionId, at ?? nowUtc());
  await run(REVIEW_UPSERT, reviewStateParams(state));
  return state;
}

// ---------- attempt lifecycle ----------

const ATTEMPT_COLUMNS = `attempt_id, session_id, question_id, status, correct, time_spent_sec,
                         user_notes, created_at, response_text, response_image, confidence, self_rating,
                         hints_revealed, scored_by, score_earned, score_possible`;

export async function recordAttempt(payload: AttemptInput): Promise<{ attempt_id: string; created_at: string }> {
  const exists = await getFirst<SqlRow>("SELECT question_id FROM question WHERE question_id = ?", [
    payload.question_id,
  ]);
  if (!exists) throw new Error("Question not found");
  const capture = await getResponseCapture();
  const attemptId = newId("att");
  const createdAt = nowUtc();
  // `correct` is only written when the app itself decided the answer. A mark the
  // student typed is stored as a score with its provenance attached, so nothing
  // downstream can mistake it for an app-verified result.
  const objective = payload.scored_by === "objective" && payload.correct != null;
  await run(
    `INSERT INTO practice_attempt (${ATTEMPT_COLUMNS})
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      attemptId,
      payload.session_id ?? null,
      payload.question_id,
      payload.status,
      objective ? (payload.correct ? 1 : 0) : null,
      payload.time_spent_sec ?? null,
      payload.user_notes ?? null,
      createdAt,
      capture === "on" ? payload.response_text ?? null : null,
      capture === "on" ? payload.response_image ?? null : null,
      payload.confidence ?? null,
      payload.self_rating ?? null,
      payload.hints_revealed ?? 0,
      payload.scored_by ?? null,
      payload.score_earned ?? null,
      payload.score_possible ?? null,
    ]
  );
  // Old 'seen' attempts add storage without review value, so prune them for
  // this question occasionally; scored attempts are never pruned here.
  if (Math.random() < 0.02) {
    await run(
      "DELETE FROM practice_attempt WHERE question_id = ? AND status = 'seen' AND created_at < datetime('now', '-90 days')",
      [payload.question_id]
    );
  }
  return { attempt_id: attemptId, created_at: createdAt };
}

export interface ReviewSubmission {
  session_id?: string | null;
  question_id: string;
  rating: SelfRating;
  /** Set only when something objective decided the outcome, such as a marked MCQ. */
  objective_correct?: boolean | null;
  response_text?: string | null;
  response_image?: string | null;
  confidence?: Confidence | null;
  hints_revealed?: number | null;
  time_spent_sec?: number | null;
  user_notes?: string | null;
  score_earned?: number | null;
  score_possible?: number | null;
  scored_by?: ScoredBy | null;
}

/**
 * Finish one review: the attempt, the self-rating and the new due date are
 * written together, so a rating can never be saved without moving the question
 * and a question can never move without the student's rating being recorded.
 */
export async function recordReview(
  input: ReviewSubmission
): Promise<{ attempt_id: string; review: ReviewStateRow }> {
  const exists = await getFirst<SqlRow>("SELECT question_id FROM question WHERE question_id = ?", [
    input.question_id,
  ]);
  if (!exists) throw new Error("Question not found");
  const policy = await getReviewPolicy();
  const at = nowUtc();
  const previous = await getReviewState(input.question_id);
  const review = nextReviewState(previous, {
    rating: input.rating,
    objectiveCorrect: input.objective_correct ?? null,
    at,
    policy,
  });
  const capture = await getResponseCapture();
  const attemptId = newId("att");
  const objective = input.objective_correct != null;
  const scoredBy = input.scored_by ?? (objective ? "objective" : null);

  await transaction((database) => {
    database.run(
      `INSERT INTO practice_attempt (${ATTEMPT_COLUMNS})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        attemptId,
        input.session_id ?? null,
        input.question_id,
        "reviewed",
        objective ? (input.objective_correct ? 1 : 0) : null,
        input.time_spent_sec ?? null,
        input.user_notes ?? null,
        at,
        capture === "on" ? input.response_text ?? null : null,
        capture === "on" ? input.response_image ?? null : null,
        input.confidence ?? null,
        input.rating,
        input.hints_revealed ?? 0,
        scoredBy,
        input.score_earned ?? null,
        input.score_possible ?? null,
      ]
    );
    database.run(REVIEW_UPSERT, reviewStateParams(review));
    if (input.session_id) {
      database.run(
        `UPDATE practice_session
         SET completed_count = (SELECT COUNT(DISTINCT question_id) FROM practice_attempt
                                WHERE session_id = ? AND status = 'reviewed'),
             status = CASE WHEN (SELECT COUNT(DISTINCT question_id) FROM practice_attempt
                                 WHERE session_id = ? AND status = 'reviewed') >= planned_count
                           THEN 'completed' ELSE status END,
             updated_at = ?
         WHERE session_id = ?`,
        [input.session_id, input.session_id, at, input.session_id]
      );
    }
  });
  return { attempt_id: attemptId, review };
}

/** Attempts for one question, newest first, for the "inspect your answers" view. */
export async function questionAttempts(questionId: string, limit = 20): Promise<AttemptSummary[]> {
  const rows = await all<SqlRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM practice_attempt WHERE question_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`,
    [questionId, limit]
  );
  return rows.map((r) => ({
    attempt_id: String(r.attempt_id),
    session_id: r.session_id ?? null,
    question_id: String(r.question_id),
    status: String(r.status) as AttemptStatus,
    correct: r.correct == null ? null : boolFrom(r, "correct"),
    scored_by: (r.scored_by ?? null) as ScoredBy | null,
    score_earned: r.score_earned == null ? null : Number(r.score_earned),
    score_possible: r.score_possible == null ? null : Number(r.score_possible),
    time_spent_sec: r.time_spent_sec == null ? null : Number(r.time_spent_sec),
    user_notes: r.user_notes ?? null,
    response_text: r.response_text ?? null,
    response_image: r.response_image ?? null,
    confidence: (r.confidence ?? null) as Confidence | null,
    self_rating: (r.self_rating ?? null) as SelfRating | null,
    hints_revealed: Number(r.hints_revealed ?? 0),
    created_at: String(r.created_at),
  }));
}

export async function recentQuestions(
  courseId: string,
  limit: number = 10
): Promise<Array<{ question_id: string; course_id: string; snippet: string; type_key: string; status: string; scored_by: string | null; score_earned: number | null; score_possible: number | null; seen_at: string }>> {
  const rows = await all<SqlRow>(
    `SELECT a.question_id, q.type_key, q.course_id, MAX(a.created_at) AS last_seen,
            (SELECT a2.status FROM practice_attempt a2
             WHERE a2.question_id = a.question_id ORDER BY a2.created_at DESC, a2.rowid DESC LIMIT 1) AS latest_status,
            (SELECT a3.scored_by FROM practice_attempt a3
             WHERE a3.question_id = a.question_id AND a3.scored_by IS NOT NULL
             ORDER BY a3.created_at DESC, a3.rowid DESC LIMIT 1) AS latest_scored_by,
            (SELECT a4.score_earned FROM practice_attempt a4
             WHERE a4.question_id = a.question_id AND a4.scored_by IS NOT NULL
             ORDER BY a4.created_at DESC, a4.rowid DESC LIMIT 1) AS latest_score_earned,
            (SELECT a5.score_possible FROM practice_attempt a5
             WHERE a5.question_id = a.question_id AND a5.scored_by IS NOT NULL
             ORDER BY a5.created_at DESC, a5.rowid DESC LIMIT 1) AS latest_score_possible
     FROM practice_attempt a JOIN question q ON q.question_id = a.question_id
     WHERE q.course_id = ?
     GROUP BY a.question_id
     ORDER BY last_seen DESC
     LIMIT ?`,
    [courseId, limit]
  );
  const snippets = await snippetMap(rows.map((r) => r.question_id), 90);
  return rows.map((r) => ({
    question_id: r.question_id,
    course_id: r.course_id,
    snippet: snippets.get(r.question_id) ?? "",
    type_key: r.type_key,
    status: r.latest_status ?? "seen",
    scored_by: r.latest_scored_by ?? null,
    score_earned: r.latest_score_earned == null ? null : Number(r.latest_score_earned),
    score_possible: r.latest_score_possible == null ? null : Number(r.latest_score_possible),
    seen_at: r.last_seen,
  }));
}

// ---------- practice pool, sessions and queues ----------

interface PoolWhere {
  where: string[];
  params: any[];
}

/**
 * Turn the filters the student picked into SQL. Kept in one place so the counts,
 * the pool and the session plan can never disagree about what "matching" means.
 */
function practiceWhere(filters: PracticeFilters, dueAt: string | null, applyAvoidRecent = true): PoolWhere {
  const f = buildFilters({
    courseId: filters.course_id,
    approvedOnly: true,
    wholeQuestions: true,
    typeKey: filters.type_key ?? undefined,
    typeKeys: filters.type_keys?.length ? filters.type_keys : undefined,
    difficulties: filters.difficulties?.length ? filters.difficulties : undefined,
    difficultyMin: filters.difficulty_min ?? undefined,
    difficultyMax: filters.difficulty_max ?? undefined,
    nodeIds: filters.node_ids?.length ? filters.node_ids : undefined,
    tag: filters.tag ?? undefined,
    institutionYears: filters.source_filters,
  });
  const where = [...f.where];
  const params = [...f.params];
  if (dueAt) {
    where.push(
      `q.question_id IN (SELECT question_id FROM question_review_state
                         WHERE next_due_at IS NOT NULL AND next_due_at <= ?)`
    );
    params.push(dueAt);
  }
  const avoidRecentDays = Number(filters.avoid_recent_days ?? 0);
  if (applyAvoidRecent && avoidRecentDays > 0) {
    where.push(
      `q.question_id NOT IN (SELECT question_id FROM practice_attempt WHERE created_at >= datetime('now', ?))`
    );
    params.push(`-${avoidRecentDays} days`);
  }
  return { where, params };
}

const PRIMARY_NODE_SQL = `(SELECT qc.node_id FROM question_classification qc
                          WHERE qc.question_id = q.question_id
                          ORDER BY qc.is_primary DESC, qc.node_id LIMIT 1)`;

async function poolRows(filters: PracticeFilters, dueAt: string | null): Promise<Array<{ question_id: string; topic_id: string | null }>> {
  const { where, params } = practiceWhere(filters, dueAt);
  const rows = await all<SqlRow>(
    `SELECT q.question_id, ${PRIMARY_NODE_SQL} AS primary_node
     FROM question q WHERE ${where.join(" AND ")} ORDER BY q.question_id`,
    params
  );
  return rows.map((r) => ({ question_id: String(r.question_id), topic_id: r.primary_node ?? null }));
}

export interface PoolCountOptions {
  /** Questions already taken in this session, so the student is not shown the same one twice. */
  excludeIds?: string[];
  /** Questions attempted in the last N days, for "avoid recently attempted". */
  avoidRecentDays?: number | null;
  /** Restrict to questions the schedule says are due. */
  dueAt?: string | null;
}

/**
 * Three deliberately separate numbers, because collapsing them is what makes
 * "nothing matches" confusing: what the filters match, what is still available
 * in this session, and what is merely on a cooldown.
 */
export async function practicePoolCounts(
  filters: PracticeFilters,
  options: PoolCountOptions = {}
): Promise<PracticePoolCounts> {
  const { where, params } = practiceWhere(filters, options.dueAt ?? null, false);
  const baseWhere = where.join(" AND ");
  const countOf = async (extra: { sql: string; params: any[] }): Promise<number> => {
    const clause = extra.sql ? `${baseWhere} AND ${extra.sql}` : baseWhere;
    const row = await getFirst<SqlRow>(
      `SELECT COUNT(*) AS total FROM question q WHERE ${clause}`,
      [...params, ...extra.params]
    );
    return Number(row?.total ?? 0);
  };

  const filterMatch = await countOf({ sql: "", params: [] });
  const exclude = (options.excludeIds ?? []).map(String);
  const excludeClause = exclude.length
    ? { sql: `q.question_id NOT IN (${exclude.map(() => "?").join(", ")})`, params: exclude as any[] }
    : { sql: "", params: [] as any[] };
  // Session exclusions and the recent-attempt cooldown stay separate so the
  // numbers the exhausted screen shows do not double-count one question.
  const seen = await countOf(excludeClause);
  const recentDays = Number(options.avoidRecentDays ?? 0);
  const recentClause =
    recentDays > 0
      ? {
          sql: `q.question_id NOT IN (SELECT question_id FROM practice_attempt WHERE created_at >= datetime('now', ?))`,
          params: [`-${recentDays} days`],
        }
      : { sql: "", params: [] as any[] };
  const eligible = await countOf({
    sql: [excludeClause.sql, recentClause.sql].filter(Boolean).join(" AND "),
    params: [...excludeClause.params, ...recentClause.params],
  });
  const withRecent = await countOf(recentClause);

  return {
    filter_match_count: filterMatch,
    eligible_count: eligible,
    excluded_seen_count: Math.max(0, filterMatch - seen),
    recently_excluded_count: Math.max(0, filterMatch - withRecent),
  };
}

export interface StartSessionInput {
  course_id: string;
  mode: SessionMode;
  filters: PracticeFilters;
  /** Cap the plan, or leave null to take the whole pool. */
  size?: number | null;
}

function planTopicByQuestion(items: SessionPlanItem[]): Map<string, string | null> {
  return new Map(items.map((i) => [i.question_id, i.topic_id ?? null]));
}

/**
 * A session is a stored list of questions, not a pile of filters. Persisting the
 * plan is what lets the app say "you have practised all 12 of these" and explain why
 * a question is being shown.
 */
export async function startPracticeSession(input: StartSessionInput): Promise<PracticeSessionSummary> {
  const course = await courseRow(input.course_id);
  if (!course) throw new Error("Course not found");
  const at = nowUtc();
  const filters: PracticeFilters = { ...input.filters, course_id: input.course_id };
  const dueAt = input.mode === "due_review" ? at : null;

  let pool: PoolItem[] = (await poolRows(filters, dueAt)).map((r) => ({
    question_id: r.question_id,
    topic_id: r.topic_id,
  }));

  if (input.mode === "due_review") {
    const states = await reviewStatesForIds(pool.map((p) => p.question_id));
    const topics = planTopicByQuestion(pool as SessionPlanItem[]);
    pool = rankDueQuestions(states, at, 10000).map((state) => {
      const reason = dueReason(state, at, { includeRatedDifficult: true });
      return {
        question_id: state.question_id,
        topic_id: topics.get(state.question_id) ?? null,
        reason_kind: reason.kind,
        reason_text: reason.text,
      };
    });
  }

  // A due session is a batch, not a backlog: the queue stays visible and the
  // student is told how much is left, instead of being handed all 300 at once.
  const size = input.size ?? suggestedSessionSize(input.mode, pool.length) ?? null;
  const plan = buildSessionPlan(pool, { mode: input.mode, size });
  const sessionId = newId("sess");
  // Starting a new session retires the previous unfinished one: reload does not
  // resume it, so leaving it active only accumulates dead rows.
  await run(
    "UPDATE practice_session SET status = 'abandoned', updated_at = ? WHERE course_id = ? AND status = 'active'",
    [at, input.course_id]
  );
  await run(
    `INSERT INTO practice_session (session_id, course_id, filter_json, mode, created_at,
                                   config_json, plan_json, status, planned_count, completed_count, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?)`,
    [
      sessionId,
      input.course_id,
      JSON.stringify(filters),
      input.mode,
      at,
      JSON.stringify({ mode: input.mode, size, started_at: at, dominant_topic_share: plan.dominant_topic_share }),
      JSON.stringify({ items: plan.items, topic_coverage: plan.topic_coverage }),
      plan.question_ids.length,
      at,
    ]
  );

  const poolCounts = await practicePoolCounts(filters, {
    avoidRecentDays: filters.avoid_recent_days,
  });
  return {
    session_id: sessionId,
    course_id: input.course_id,
    mode: input.mode,
    status: "active",
    filters,
    created_at: at,
    updated_at: at,
    planned_count: plan.question_ids.length,
    completed_count: 0,
    remaining_count: plan.question_ids.length,
    next_question_id: plan.question_ids[0] ?? null,
    plan: plan.items,
    topic_coverage: plan.topic_coverage,
    dominant_topic_share: plan.dominant_topic_share,
    pool: poolCounts,
  };
}
export async function reviewStatesForIds(questionIds: string[]): Promise<ReviewState[]> {
  if (!questionIds.length) return [];
  const rows = await all<SqlRow>(
    `SELECT ${REVIEW_COLUMNS} FROM question_review_state
     WHERE question_id IN (${questionIds.map(() => "?").join(", ")})`,
    questionIds
  );
  return rows.map(reviewStateFromRow);
}

function sessionSummaryFromRow(
  row: SqlRow,
  plan: { items?: SessionPlanItem[]; topic_coverage?: SessionTopicCoverage[] },
  remaining: string[],
  pool: PracticePoolCounts
): PracticeSessionSummary {
  const items = plan.items ?? [];
  const config = parseJson(row.config_json);
  return {
    session_id: String(row.session_id),
    course_id: String(row.course_id),
    mode: String(row.mode ?? "focused") as SessionMode,
    status: (String(row.status ?? "active") as PracticeSessionSummary["status"]),
    filters: parseJson(row.filter_json) as unknown as PracticeFilters,
    created_at: String(row.created_at),
    updated_at: row.updated_at == null ? null : String(row.updated_at),
    planned_count: Number(row.planned_count ?? items.length),
    completed_count: Number(row.completed_count ?? 0),
    remaining_count: remaining.length,
    next_question_id: remaining[0] ?? null,
    plan: items,
    topic_coverage: plan.topic_coverage ?? [],
    dominant_topic_share: typeof config.dominant_topic_share === "number" ? config.dominant_topic_share : 0,
    pool,
  };
}

async function offeredQuestionIds(sessionId: string): Promise<Set<string>> {
  const rows = await all<SqlRow>(
    "SELECT DISTINCT question_id FROM practice_attempt WHERE session_id = ?",
    [sessionId]
  );
  return new Set(rows.map((r) => String(r.question_id)));
}

export async function getPracticeSession(sessionId: string): Promise<PracticeSessionSummary | null> {
  const row = await getFirst<SqlRow>("SELECT * FROM practice_session WHERE session_id = ?", [sessionId]);
  if (!row) return null;
  const plan = parseJson(row.plan_json);
  const items: SessionPlanItem[] = Array.isArray(plan.items) ? plan.items : [];
  const offered = await offeredQuestionIds(sessionId);
  const remaining = items.filter((i) => !offered.has(i.question_id)).map((i) => i.question_id);
  const filters = parseJson(row.filter_json) as unknown as PracticeFilters;
  const pool = await practicePoolCounts(filters, {
    excludeIds: [...offered],
    avoidRecentDays: filters?.avoid_recent_days,
  });
  return sessionSummaryFromRow(row, { items, topic_coverage: plan.topic_coverage }, remaining, pool);
}

export async function setSessionStatus(sessionId: string, status: "active" | "completed" | "abandoned"): Promise<void> {
  await run("UPDATE practice_session SET status = ?, updated_at = ? WHERE session_id = ?", [
    status,
    nowUtc(),
    sessionId,
  ]);
}

/**
 * Clear the questions this session already offered, keeping the plan and every
 * review the student has actually completed.
 */
export async function resetPracticeSession(sessionId: string): Promise<PracticeSessionSummary | null> {
  await transaction((database) => {
    // Keep offered attempts in history when resetting the queue, while releasing
    // them from this session so each question can be offered as a new attempt.
    database.run(
      "UPDATE practice_attempt SET session_id = NULL WHERE session_id = ? AND status = 'seen'",
      [sessionId]
    );
    database.run(
      "UPDATE practice_session SET status = 'active', completed_count = 0, updated_at = ? WHERE session_id = ?",
      [nowUtc(), sessionId]
    );
  });
  return getPracticeSession(sessionId);
}

/** Drop a session without touching the attempts or the review schedule behind it. */
export async function discardPracticeSession(sessionId: string): Promise<void> {
  await run("DELETE FROM practice_session WHERE session_id = ?", [sessionId]);
}

// ---------- question activity ----------

export interface QuestionActivity {
  question_id: string;
  type_key: string;
  events: number;
  attempted: number;
  reviewed: number;
  difficult: number;
  lapses: number;
  objective_reviews: number;
  self_reviews: number;
  last_event_at: string | null;
  state: ReviewState;
  node_ids: string[];
  primary_node: string | null;
}

const ATTEMPT_AGGREGATE_SQL = `SELECT a.question_id AS question_id,
    COUNT(*) AS events,
    MAX(CASE WHEN a.status IN ('attempted', 'revealed', 'reviewed') THEN 1 ELSE 0 END) AS attempted,
    MAX(CASE WHEN a.status = 'reviewed' THEN 1 ELSE 0 END) AS reviewed,
    SUM(CASE WHEN a.status = 'reviewed' AND a.self_rating IN ('again', 'hard') THEN 1 ELSE 0 END) AS difficult,
    SUM(CASE WHEN a.status = 'reviewed' AND (a.self_rating = 'again' OR (a.scored_by = 'objective' AND a.correct = 0)) THEN 1 ELSE 0 END) AS lapses,
    SUM(CASE WHEN a.status = 'reviewed' AND a.scored_by = 'objective' THEN 1 ELSE 0 END) AS objective_reviews,
    SUM(CASE WHEN a.status = 'reviewed' AND a.scored_by IS NOT NULL AND a.scored_by <> 'objective' THEN 1 ELSE 0 END) AS self_reviews,
    MAX(a.created_at) AS last_event_at
  FROM practice_attempt a GROUP BY a.question_id`;

/** One row per approved, whole question: attempts on the left, schedule on the right. */
export async function loadQuestionActivity(courseId: string): Promise<QuestionActivity[]> {
  const rows = await all<SqlRow>(
    `SELECT q.question_id, q.type_key,
       COALESCE(p.events, 0) AS events,
       COALESCE(p.attempted, 0) AS attempted,
       COALESCE(p.reviewed, 0) AS reviewed,
       COALESCE(p.difficult, 0) AS difficult,
       COALESCE(p.lapses, 0) AS lapses,
       COALESCE(p.objective_reviews, 0) AS objective_reviews,
       COALESCE(p.self_reviews, 0) AS self_reviews,
       p.last_event_at,
       ${PRIMARY_NODE_SQL} AS primary_node,
       rs.question_id AS state_present, rs.next_due_at, rs.interval_days, rs.last_reviewed_at,
       rs.review_count, rs.lapse_count, rs.ladder_step, rs.last_rating, rs.last_outcome, rs.updated_at
     FROM question q
     LEFT JOIN (${ATTEMPT_AGGREGATE_SQL}) p ON p.question_id = q.question_id
     LEFT JOIN question_review_state rs ON rs.question_id = q.question_id
     WHERE q.course_id = ? AND q.review_status = 'approved' AND q.parent_question_id IS NULL
     ORDER BY q.question_id`,
    [courseId]
  );
  const classificationRows = await all<SqlRow>(
    "SELECT question_id, node_id FROM question_classification WHERE question_id IN (SELECT question_id FROM question WHERE course_id = ?)",
    [courseId]
  );
  const nodesByQuestion = new Map<string, string[]>();
  for (const c of classificationRows) {
    const list = nodesByQuestion.get(c.question_id) ?? [];
    list.push(String(c.node_id));
    nodesByQuestion.set(c.question_id, list);
  }
  return rows.map((r) => ({
    question_id: String(r.question_id),
    type_key: String(r.type_key ?? ""),
    events: Number(r.events ?? 0),
    attempted: Number(r.attempted ?? 0),
    reviewed: Number(r.reviewed ?? 0),
    difficult: Number(r.difficult ?? 0),
    lapses: Number(r.lapses ?? 0),
    objective_reviews: Number(r.objective_reviews ?? 0),
    self_reviews: Number(r.self_reviews ?? 0),
    last_event_at: r.last_event_at ?? null,
    state: r.state_present == null ? emptyReviewState(String(r.question_id), nowUtc()) : reviewStateFromRow(r),
    node_ids: nodesByQuestion.get(String(r.question_id)) ?? [],
    primary_node: r.primary_node ?? null,
  }));
}

const MINUTES_PER_REVIEW = 1.5;

export async function dueQueue(courseId: string, limit = 10): Promise<DueQueue> {
  const at = nowUtc();
  const activity = await loadQuestionActivity(courseId);
  const scheduled = activity.filter((a) => a.state.next_due_at != null).map((a) => a.state);
  const ranked = rankDueQuestions(scheduled, at, 10000);
  const byId = new Map(activity.map((a) => [a.question_id, a]));
  const items: DueQueueItem[] = ranked.slice(0, Math.max(1, limit)).map((state) => {
    const row = byId.get(state.question_id);
    const reason = dueReason(state, at, { includeRatedDifficult: true });
    return {
      question_id: state.question_id,
      snippet: "",
      type_key: row?.type_key ?? "",
      next_due_at: state.next_due_at,
      reason_kind: reason.kind,
      reason_text: reason.text,
      interval_days: state.interval_days,
      review_count: state.review_count,
      lapse_count: state.lapse_count,
      last_rating: state.last_rating,
      last_outcome: state.last_outcome,
    };
  });
  if (items.length) {
    const snippets = await snippetMap(items.map((i) => i.question_id), 90);
    for (const item of items) item.snippet = snippets.get(item.question_id) ?? "";
  }
  const pause = await getQueuePause();
  return {
    due_count: ranked.length,
    items,
    paused_until: pause.paused_until,
    paused: pause.paused,
    estimated_minutes: Math.max(1, Math.round(items.length * MINUTES_PER_REVIEW)),
  };
}

export async function studyProgress(courseId: string): Promise<StudyProgress> {
  const at = nowUtc();
  const activity = await loadQuestionActivity(courseId);
  const nodes = buildNodeTree(
    await all<SqlRow>("SELECT * FROM course_node WHERE course_id = ? ORDER BY sort_order, name", [courseId])
  );
  const snippets = await snippetMap(
    activity.filter((a) => a.difficult >= 2 || a.lapses >= 2).map((a) => a.question_id),
    90
  );

  const direct = new Map<string, NodeActivity>();
  const bump = (nodeId: string, a: QuestionActivity): void => {
    const current = direct.get(nodeId) ?? EMPTY_ACTIVITY;
    const questionIds = new Set(current.question_ids);
    questionIds.add(a.question_id);
    const due = a.state.next_due_at != null && a.state.next_due_at <= at;
    direct.set(nodeId, {
      questions: questionIds.size,
      question_ids: questionIds,
      seen: current.seen + (a.events > 0 ? 1 : 0),
      attempted: current.attempted + (a.attempted > 0 ? 1 : 0),
      reviewed: current.reviewed + (a.reviewed > 0 ? 1 : 0),
      due_now: current.due_now + (due ? 1 : 0),
      review_events: current.review_events + a.reviewed,
      lapses: current.lapses + a.lapses,
      difficult_ratings: current.difficult_ratings + a.difficult,
      objective_reviews: current.objective_reviews + a.objective_reviews,
      self_reviews: current.self_reviews + a.self_reviews,
      last_reviewed_at: laterTimestamp(current.last_reviewed_at, a.state.last_reviewed_at ?? a.last_event_at),
    });
  };
  for (const a of activity) {
    for (const nodeId of a.node_ids.length ? a.node_ids : a.primary_node ? [a.primary_node] : []) {
      bump(nodeId, a);
    }
  }

  const topics: TopicProgress[] = rollupTopicActivity(nodes, direct, at).map((t) => ({
    node_id: t.node_id,
    name: t.name,
    level_index: t.level_index,
    questions: t.questions,
    subtree_questions: t.subtree_questions,
    subtree_reviewed: t.subtree_reviewed,
    subtree_due_now: t.subtree_due_now,
    seen: t.seen,
    attempted: t.attempted,
    reviewed: t.reviewed,
    due_now: t.due_now,
    review_events: t.review_events,
    lapses: t.lapses,
    difficult_ratings: t.difficult_ratings,
    objective_reviews: t.objective_reviews,
    self_reviews: t.self_reviews,
    last_reviewed_at: t.last_reviewed_at,
    days_since_review: t.days_since_review,
    evidence: t.evidence,
    standing: t.standing,
    evidence_note: t.evidence_note,
  }));

  const dueNow = activity.filter((a) => a.state.next_due_at != null && a.state.next_due_at <= at).length;
  const weekAgo = daysBefore(at, 7);
  const reviewed = activity.filter((a) => a.reviewed > 0).length;
  const objectiveReviews = activity.reduce((n, a) => n + a.objective_reviews, 0);
  const selfReviews = activity.reduce((n, a) => n + a.self_reviews, 0);
  const pause = await getQueuePause();

  return {
    course_id: courseId,
    generated_at: at,
    total_questions: activity.length,
    ever_seen: activity.filter((a) => a.events > 0).length,
    attempted: activity.filter((a) => a.attempted > 0).length,
    reviewed,
    due_now: dueNow,
    queue_paused_until: pause.paused ? pause.paused_until : null,
    reviewed_last_7_days: activity.filter(
      (a) => a.reviewed > 0 && (a.state.last_reviewed_at ?? a.last_event_at ?? "") >= weekAgo
    ).length,
    objective_reviews: objectiveReviews,
    self_reviews: selfReviews,
    marking_mix_note: describeMarkingMix(objectiveReviews, selfReviews),
    topics,
    repeated_difficulty: activity
      .filter((a) => a.difficult >= 2 || a.lapses >= 2)
      .sort((a, b) => b.difficult + b.lapses - (a.difficult + a.lapses))
      .slice(0, 8)
      .map((a) => ({
        question_id: a.question_id,
        snippet: snippets.get(a.question_id) ?? "",
        type_key: a.type_key,
        hard_or_again: a.difficult,
        lapses: a.lapses,
        last_rating: a.state.last_rating,
        last_reviewed_at: a.state.last_reviewed_at,
      })),
    next_action: pickNextAction({
      totalQuestions: activity.length,
      dueNow,
      topics,
      queuePaused: pause.paused,
    }),
  };
}

function daysBefore(at: string, days: number): string {
  const epoch = parseSqlUtc(at);
  return epoch == null ? at : formatSqlUtc(epoch - days * 86400000);
}

function laterTimestamp(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b;
}

// ---------- instructions / skill ----------

export async function getInstructions(courseId: string): Promise<{ course_id: string; instructions_markdown: string }> {
  const config = await getCourseFullConfig(courseId);
  if (!config) throw new Error("Course not found");
  return { course_id: courseId, instructions_markdown: buildInstructionsMarkdown(config) };
}

export function buildInstructionsMarkdown(config: CourseFullConfig): string {
  const lines: string[] = [];
  lines.push(`# COURSE: ${config.name}`);
  lines.push(`schema_version: ${config.schema_version}`);
  lines.push("");
  lines.push("## STRUCTURE");
  for (const level of config.hierarchy) {
    lines.push(`Level ${level.level_index + 1}: ${level.label}${level.required ? "" : " (optional)"}`);
  }
  lines.push("");
  lines.push("## VALID NODES");
  const walk = (nodes: CourseNode[], depth: number): string[] => {
    const out: string[] = [];
    for (const n of nodes) {
      out.push(`${"  ".repeat(depth)}${n.code ? `${n.code} — ` : ""}${n.name}`);
      out.push(...walk(n.children, depth + 1));
    }
    return out;
  };
  lines.push(...walk(config.nodes, 0));
  lines.push("");
  lines.push("## QUESTION TYPES");
  lines.push(config.question_types.join(", "));
  lines.push("");
  lines.push("## VALID TAGS");
  lines.push(...config.tags.map((tag) => `- ${tag}`));
  lines.push("Use only these exact tags. Never invent tags; only the user can edit this list.");
  lines.push("");
  lines.push("## DIFFICULTY");
  lines.push(config.difficulty_levels.map((d) => `"${d.level} = ${d.label}"`).join(", "));
  lines.push("");
  lines.push("## CLASSIFICATION RULES");
  lines.push(
    config.allow_multi_classification
      ? "- A question MAY be classified under more than one node."
      : "- A question MUST be classified under exactly one node."
  );
  lines.push("- A question may span more than one node only when the answer genuinely uses both.");
  lines.push("- Never mark a classification as low or medium confidence if you are sure of it.");
  lines.push(
    "- If you are unsure but the question is otherwise complete, still import it but set classification_confidence to low."
  );
  lines.push("");
  lines.push("## OUTPUT FORMAT");
  lines.push("The output must be JSON matching schema_version 1 and the import format.");
  lines.push("Multi-part questions: the parent carries the shared stem and `parts` each carry one marked subsection.");
  return lines.join("\n");
}

/**
 * Import-time validation shared by the JSON importer (importJson) and the
 * .qb course-bundle importer (parseCourseBundle). An MCQ question with zero
 * or several correct options has no usable answer key, and marks must be a
 * positive integer (test generation sums integer marks), so reject these
 * instead of inserting them verbatim. Returns human errors naming the
 * question id, recursing into parts.
 */
export function validateQuestionForImport(question: any): string[] {
  if (!question || typeof question !== "object") return ["Invalid question entry."];
  const id = String(question.question_id ?? "").trim();
  const label = id ? `Question '${id}': ` : "Question: ";
  const problems: string[] = [];
  const marks = question.marks;
  if (marks !== null && marks !== undefined && (!Number.isInteger(marks) || marks <= 0 || marks > 1000)) {
    problems.push(`${label}marks must be a positive integer up to 1000 (got ${marks}).`);
  }
  if (question.type_key === "multiple_choice") {
    const correct = Array.isArray(question.mcq_options)
      ? question.mcq_options.filter((option: any) => option?.is_correct).length
      : 0;
    if (correct !== 1) {
      problems.push(`${label}multiple-choice question must have exactly one correct option (found ${correct}).`);
    }
  }
  for (const part of Array.isArray(question.parts) ? question.parts : []) {
    problems.push(...validateQuestionForImport(part));
  }
  return problems;
}

// ---------- import ----------

export async function importJson(courseId: string, data: any): Promise<ImportResponse> {
  const course = await courseRow(courseId);
  if (!course) throw new Error("Course not found");
  const jobWarnings: string[] = [];
  if (data && data.course_id !== null && data.course_id !== undefined && String(data.course_id) !== String(courseId)) {
    const fileCourseName = data.course_name ? String(data.course_name).trim() : "";
    const nameMatches = fileCourseName !== "" && fileCourseName.toLowerCase() === course.name.trim().toLowerCase();
    if (nameMatches) {
      jobWarnings.push(
        `This file was generated for course id '${data.course_id}', but you're importing into '${course.name}' (id '${courseId}'). ` +
          `Course and node ids are regenerated when a course is re-imported, so the file was matched by course name and node codes instead.`
      );
    } else if (fileCourseName) {
      throw new Error(
        `This file is for course '${fileCourseName}' (id '${data.course_id}'), not '${course.name}' (id '${courseId}').`
      );
    } else {
      throw new Error(
        `This file was generated for course id '${data.course_id}', not '${courseId}'. If you re-imported this course and its ids were regenerated, add "course_name" to the file (see the course skill) so it can be matched by name.`
      );
    }
  }
  const config = await getCourseFullConfig(courseId);
  if (!config) throw new Error("Course not found");
  const validTypeKeys = new Set(config.question_types);
  const validTags = new Set(config.tags);
  const validDifficulties = config.difficulty_levels.map((d) => d.level);
  const validNodeIds = new Set<string>();
  const codeToNodeId = new Map<string, string>();
  const pathToNodeId = new Map<string, string>();
  const nameToNodeIds = new Map<string, string[]>();
  const collect = (nodes: CourseNode[], parentPath: string) => {
    for (const n of nodes) {
      validNodeIds.add(n.node_id);
      if (n.code) codeToNodeId.set(String(n.code), n.node_id);
      const fullPath = parentPath ? `${parentPath} / ${n.name}` : n.name;
      pathToNodeId.set(fullPath, n.node_id);
      const list = nameToNodeIds.get(n.name) ?? [];
      list.push(n.node_id);
      nameToNodeIds.set(n.name, list);
      collect(n.children, fullPath);
    }
  };
  collect(config.nodes, "");

  const jobId = newId("imp");
  const now = nowUtc();

  let outcome: any = null;
  await transaction(async () => {
  await run(
    "INSERT INTO import_job (import_job_id, course_id, source_filename, status, created_at) VALUES (?, ?, ?, 'processing', ?)",
    [jobId, courseId, data?.source_filename ?? null, now]
  );

  const questions: any[] = dedupeQuestions((data?.questions ?? []).map((question: any) => dedupeQuestion(question)));
  const existingQuestionIds = await all<{ question_id: string }>("SELECT question_id FROM question");
  // Re-importing a file that is already in this course must not add a second
  // copy of every question. Ids may have been regenerated, so compare content.
  const existingCourseRows = await all<{ question_id: string }>(
    "SELECT question_id FROM question WHERE course_id = ?",
    [courseId]
  );
  const existingFingerprints = new Set(
    (await hydrateQuestions(existingCourseRows.map((row) => String(row.question_id))))
      .map((question) => questionFingerprint(question))
  );
  let skippedDuplicateCount = 0;
  const usedQuestionIds = new Set(existingQuestionIds.map((row) => String(row.question_id)));
  const questionMap = new Map<string, string>();
  const results: ImportResponse["results"] = [];
  let importedCount = 0;
  let errorCount = 0;

  const hasValue = (value: any): boolean => {
    if (typeof value === "string") return value.trim().length > 0;
    if (typeof value === "number") return Number.isFinite(value) && value > 0;
    if (Array.isArray(value)) return value.some(hasValue);
    if (value && typeof value === "object") return Object.values(value).some(hasValue);
    return false;
  };
  const hasContent = (blocks: any): boolean =>
    Array.isArray(blocks) && blocks.some((block) => hasValue(block?.content));

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const errors: string[] = [];
    const warnings: string[] = [];
    if (!validTypeKeys.has(q.type_key)) {
      errors.push(
        `Unknown question type '${q.type_key}'. Valid types: ${[...validTypeKeys].sort().join(", ")}`
      );
    }
    const invalidTags = [...new Set((q.tags ?? []).map(String).filter((tag: string) => !validTags.has(tag)))];
    if (invalidTags.length) {
      errors.push(`Tags not allowed for this course: ${invalidTags.join(", ")}. Valid tags: ${[...validTags].sort().join(", ")}`);
    }
    if (validDifficulties.length && !validDifficulties.includes(q.difficulty)) {
      errors.push(
        `Invalid difficulty level ${q.difficulty}. Valid: ${[...validDifficulties].sort().join(", ")}`
      );
    }
    for (const problem of validateQuestionForImport(q)) errors.push(problem);
    const byCode = Array.isArray(q.node_codes) && q.node_codes.length > 0;
    const byName = Array.isArray(q.node_names) && q.node_names.length > 0;
    let nodeRefs: string[] = [];
    if (byCode) nodeRefs = q.node_codes.map(String);
    else if (byName) nodeRefs = q.node_names.map(String);
    else nodeRefs = (q.node_ids ?? []).map(String);
    const resolvedNodes: Array<{ node_id: string; ref: string; remapped: boolean }> = [];
    const unknownNodes: string[] = [];
    const seenNodes = new Set<string>();
    for (const ref of nodeRefs) {
      let target: string | null = null;
      let remapped = false;
      if (validNodeIds.has(ref)) {
        target = ref;
      } else if (codeToNodeId.has(ref)) {
        target = codeToNodeId.get(ref)!;
        remapped = true;
      } else if (pathToNodeId.has(ref)) {
        target = pathToNodeId.get(ref)!;
        remapped = true;
      } else {
        const cands = nameToNodeIds.get(ref);
        if (cands && cands.length === 1) {
          target = cands[0];
          remapped = true;
        } else if (cands && cands.length > 1) {
          unknownNodes.push(`${ref} (matches ${cands.length} nodes — use a full path)`);
          continue;
        }
      }
      if (!target) {
        unknownNodes.push(ref);
      } else if (!seenNodes.has(target)) {
        seenNodes.add(target);
        resolvedNodes.push({ node_id: target, ref, remapped });
      }
    }
    if (unknownNodes.length) {
      errors.push(
        `Unknown node${unknownNodes.length > 1 ? "s" : ""}: ${unknownNodes.join(", ")}. Every node must be a valid node_id, node code, node name or full node path from the course's import-schema.json.`
      );
    }
    const remapped = resolvedNodes.filter((n) => n.remapped);
    if (remapped.length) {
      warnings.push(
        `Classified ${
          remapped.length > 1 ? "using stable references" : "by stable reference"
        } (${remapped.map((n) => n.ref).join(", ")}) — node ids were regenerated when this course was re-imported.`
      );
    }
    const hasBody = Array.isArray(q.body) && q.body.length > 0;
    if (!hasBody) errors.push("Question has no body content blocks");
    const parts: any[] = Array.isArray(q.parts) ? q.parts : [];
    if (parts.length > 0) {
      const missingAnswers: string[] = [];
      const missingGuides: string[] = [];
      parts.forEach((part, partIndex) => {
        const label = part.part_label ? `part ${part.part_label}` : `part ${partIndex + 1}`;
        if (!hasContent(part.answer) && !hasContent(part.solution)) missingAnswers.push(label);
        if (!hasContent(part.marking_criteria)) missingGuides.push(label);
      });
      if (missingAnswers.length) {
        warnings.push(`No answer or solution provided for ${missingAnswers.join(", ")}`);
      }
      if (missingGuides.length) {
        warnings.push(`No marking guide (marking_criteria) provided for ${missingGuides.join(", ")}`);
      }
    } else {
      const hasMc = hasContent(q.marking_criteria);
      const hasAnswer = hasContent(q.answer);
      const hasSolution = hasContent(q.solution);
      if (!hasMc && !hasAnswer && !hasSolution) {
        warnings.push("No marking guide, answer, or solution provided for this question");
      } else if (!hasMc) {
        warnings.push("No marking guide (marking_criteria) provided — only answer/solution");
      }
    }
    const confidence = q.classification_confidence ?? "medium";
    await run(
      `INSERT INTO import_question (import_question_id, import_job_id, proposed_json, confidence, resolution, final_question_id)
       VALUES (?, ?, ?, ?, ?, NULL)`,
      [newId("iq"), jobId, JSON.stringify(q), confidence, errors.length ? "rejected" : "approved"]
    );
    if (errors.length) {
      errorCount++;
      results.push({ index: i, status: "error", errors, warnings });
      continue;
    }
    const fingerprint = questionFingerprint(q);
    if (existingFingerprints.has(fingerprint)) {
      skippedDuplicateCount++;
      continue;
    }
    existingFingerprints.add(fingerprint);
    const sourceId = q.source?.name
      ? await sourceIdFor(
          q.source.name,
          q.source.year ?? null,
          q.source.institution ?? null,
          q.source.original_question_no ?? null
        )
      : null;
    const parentId = claimQuestionId(q.question_id, usedQuestionIds);
    if (String(q.question_id ?? "").trim()) questionMap.set(String(q.question_id).trim(), parentId);
    await run(
      `INSERT INTO question (question_id, course_id, type_key, difficulty, marks, review_status, classification_confidence, source_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'approved', ?, ?, ?, ?)`,
      [parentId, courseId, q.type_key, q.difficulty ?? null, q.marks ?? null, confidence, sourceId, now, now]
    );
    const statements: Array<[string, any[]]> = [];
    resolvedNodes.forEach((n, idx) => {
      statements.push([
        "INSERT INTO question_classification (question_id, node_id, is_primary) VALUES (?, ?, ?)",
        [parentId, n.node_id, idx === 0 ? 1 : 0],
      ]);
    });
    for (const tagName of q.tags ?? []) {
      const tagId = await requireTagId(courseId, tagName);
      statements.push(["INSERT INTO question_tag (question_id, tag_id) VALUES (?, ?)", [parentId, tagId]]);
    }
    for (const slot of SLOTS) {
      if (Array.isArray(q[slot])) {
        insertBlocks(parentId, slot, q[slot], statements);
      }
    }
    (q.mcq_options ?? []).forEach((option: any, position: number) => {
      statements.push([
        "INSERT INTO mcq_option (option_id, question_id, position, content_json, is_correct) VALUES (?, ?, ?, ?, ?)",
        [newId("opt"), parentId, position, JSON.stringify(option.content ?? []), option.is_correct ? 1 : 0],
      ]);
    });
    await runMany(statements);
    await finalizeAssetsForStatements(parentId, statements);
    const importPart = async (part: any, partParentId: string, inheritedType: string): Promise<void> => {
      const partId = claimQuestionId(part.question_id, usedQuestionIds);
      if (String(part.question_id ?? "").trim()) questionMap.set(String(part.question_id).trim(), partId);
      await run(
        `INSERT INTO question (question_id, course_id, type_key, marks, parent_question_id, part_label, review_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'approved', ?, ?)`,
        [partId, courseId, part.type_key ?? inheritedType, part.marks ?? null, partParentId, part.part_label ?? null, now, now]
      );
      const partStatements: Array<[string, any[]]> = [];
      for (const slot of SLOTS) {
        if (Array.isArray(part[slot])) {
          insertBlocks(partId, slot, part[slot], partStatements);
        }
      }
      await runMany(partStatements);
      await finalizeAssetsForStatements(partId, partStatements);
      for (const child of Array.isArray(part.parts) ? part.parts : []) {
        await importPart(child, partId, part.type_key ?? inheritedType);
      }
    };
    for (const part of parts) await importPart(part, parentId, q.type_key);
    importedCount++;
    results.push({ index: i, status: "imported", question_id: parentId, errors, warnings });
  }

  const stimuli: any[] = Array.isArray(data?.stimuli) ? data.stimuli : [];
  if (data?.stimuli !== undefined && data?.stimuli !== null && !Array.isArray(data.stimuli)) {
    jobWarnings.push("Ignored 'stimuli' because it is not an array.");
  }
  const stimulusMap = new Map<string, string>();
  for (const stimulus of stimuli) {
    const authoredStimulusId = String(stimulus?.stimulus_id ?? "").trim();
    if (!authoredStimulusId) {
      jobWarnings.push("Skipped a stimulus with no stimulus_id.");
      continue;
    }
    if (stimulusMap.has(authoredStimulusId)) {
      jobWarnings.push(`Skipped duplicate stimulus '${authoredStimulusId}'.`);
      continue;
    }
    if (
      !Array.isArray(stimulus.blocks) ||
      stimulus.blocks.length === 0 ||
      stimulus.blocks.some((block: any) => !block || typeof block.block_type !== "string")
    ) {
      jobWarnings.push(`Skipped stimulus '${authoredStimulusId}' because its blocks are missing or malformed.`);
      continue;
    }
    const newStimulusId = newId("stim");
    const statements: Array<[string, any[]]> = [
      [
        "INSERT INTO stimulus (stimulus_id, course_id, title, attach_all, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        [
          newStimulusId,
          courseId,
          typeof stimulus.title === "string" ? stimulus.title : null,
          stimulus.attach_all ? 1 : 0,
          now,
          now,
        ],
      ],
    ];
    insertStimulusBlocks(newStimulusId, stimulus.blocks, statements);
    await runMany(statements);
    stimulusMap.set(authoredStimulusId, newStimulusId);
  }
  if (data?.question_stimuli !== undefined && data?.question_stimuli !== null && !Array.isArray(data.question_stimuli)) {
    jobWarnings.push("Ignored 'question_stimuli' because it is not an array.");
  }
  const linkRows: any[] = Array.isArray(data?.question_stimuli) ? data.question_stimuli : [];
  const resolvedStimulusLinks = resolveStimulusLinks(linkRows, questionMap, stimulusMap);
  await runMany(
    resolvedStimulusLinks.links.map(([questionId, stimulusId]) => [
      "INSERT OR IGNORE INTO question_stimulus (question_id, stimulus_id) VALUES (?, ?)",
      [questionId, stimulusId],
    ])
  );
  if (resolvedStimulusLinks.skipped > 0) {
    jobWarnings.push(
      `Skipped ${resolvedStimulusLinks.skipped} question–stimulus link(s) whose question or stimulus was not imported.`
    );
  }

  if (skippedDuplicateCount > 0) {
    jobWarnings.push(
      `Skipped ${skippedDuplicateCount} duplicate question(s) already present in this course.`
    );
  }
  await run("UPDATE import_job SET status = ? WHERE import_job_id = ?", [
    importedCount ? "imported" : "failed",
    jobId,
  ]);
  outcome = { import_job_id: jobId, imported_count: importedCount, error_count: errorCount, results, warnings: jobWarnings };
  });
  return outcome;
}

// ---------- test generation ----------

export interface GenerateTestPayload {
  title?: string;
  node_ids?: string[];
  type_key?: string;
  difficulty_min?: number;
  difficulty_max?: number;
  target_marks?: number;
  format?: "docx" | "pdf";
  shuffle?: boolean;
  ordering?: string;
  random?: () => number;
  sections?: TestSectionInput[];
  /** Exclude questions used by this many most recent tests (0 = off). */
  excludeRecentTests?: number;
  /** Question ids to keep in the paper; the solver fills the rest. */
  keepQuestionIds?: string[];
  onProgress?: (progress: { phase: "selecting" | "hydrating" | "paper" | "preview" | "saving"; questionCount?: number; completedQuestions?: number }) => void;
}

async function matchingQuestionIds(
  courseId: string,
  opts: {
    type_key?: string;
    type_keys?: string[];
    difficulties?: Array<number | string>;
    difficulty_min?: number;
    difficulty_max?: number;
    marks_min?: number;
    marks_max?: number;
    node_ids?: string[];
    tag?: string;
    institutionYears?: Array<{ institution: string; years: number[] }>;
    limit?: number;
  }
): Promise<SqlRow[]> {
  const f = buildFilters({
    courseId,
    approvedOnly: true,
    wholeQuestions: true,
    typeKey: opts.type_key,
    typeKeys: opts.type_keys,
    difficulties: opts.difficulties,
    difficultyMin: opts.difficulty_min,
    difficultyMax: opts.difficulty_max,
    marksMin: opts.marks_min,
    marksMax: opts.marks_max,
    nodeIds: opts.node_ids,
    tag: opts.tag,
    institutionYears: opts.institutionYears,
  });
  const limitSql = opts.limit ? "LIMIT ?" : "";
  const params = opts.limit ? [...f.params, opts.limit] : f.params;
  return all<SqlRow>(
    `SELECT q.question_id FROM question q WHERE ${f.where.join(
      " AND "
    )} ORDER BY q.created_at ASC ${limitSql}`,
    params
  );
}

async function matchingQuestionMarks(
  courseId: string,
  opts: Parameters<typeof matchingQuestionIds>[1]
): Promise<SqlRow[]> {
  const f = buildFilters({
    courseId, approvedOnly: true, wholeQuestions: true,
    typeKey: opts.type_key, typeKeys: opts.type_keys,
    difficulties: opts.difficulties, difficultyMin: opts.difficulty_min,
    difficultyMax: opts.difficulty_max, marksMin: opts.marks_min,
    marksMax: opts.marks_max, nodeIds: opts.node_ids,
    tag: opts.tag,
    institutionYears: opts.institutionYears,
  });
  return all<SqlRow>(
    `SELECT q.question_id, q.marks FROM question q WHERE ${f.where.join(" AND ")} AND q.marks IS NOT NULL`,
    f.params
  );
}

export async function estimateTestSections(
  courseId: string,
  sections: TestSectionInput[]
): Promise<Array<{ question_count: number; available_marks: number }>> {
  return Promise.all(sections.map(async (sec) => {
    const opts = {
      type_keys: sec.type_keys,
      difficulties: sec.difficulties,
      tag: sec.tag,
      node_ids: sec.node_ids,
      institutionYears: sec.source_filters,
    };
    const f = buildFilters({
      courseId, approvedOnly: true, wholeQuestions: true,
      typeKeys: opts.type_keys, difficulties: opts.difficulties, tag: opts.tag, nodeIds: opts.node_ids, institutionYears: opts.institutionYears,
    });
    const row = await getFirst<SqlRow>(
      `SELECT COUNT(*) AS question_count, COALESCE(SUM(q.marks), 0) AS available_marks FROM question q WHERE ${f.where.join(" AND ")} AND q.marks IS NOT NULL`,
      f.params
    );
    return {
      question_count: Number(row?.question_count ?? 0),
      available_marks: round2(Number(row?.available_marks ?? 0)),
    };
  }));
}

const TYPE_ORDER: Record<string, number> = {
  multiple_choice: 0,
  short_answer: 1,
  extended_response: 2,
};

/**
 * Order a section for the paper: multiple choice, then short answer, then
 * extended response, and ascending difficulty within each type. `shuffle`
 * false keeps a stable topic-then-id order instead of `created_at`.
 */
export type QuestionOrdering = "random" | "sequential" | "difficulty";

function resolveOrdering(ordering: unknown): QuestionOrdering {
  if (typeof ordering === "boolean") return ordering ? "random" : "sequential";
  if (typeof ordering === "string") {
    const v = ordering.toLowerCase().trim();
    if (v === "difficulty" || v === "by_difficulty") return "difficulty";
    if (v === "sequential" || v === "oldest") return "sequential";
  }
  return "random";
}

export function orderSectionQuestions(
  questions: Question[],
  ordering: unknown = "random"
): Question[] {
  const mode = resolveOrdering(ordering);
  const byTopicThenId = (a: Question, b: Question) =>
    (a.node_ids?.[0] ?? "").localeCompare(b.node_ids?.[0] ?? "") || a.question_id.localeCompare(b.question_id);
  if (mode === "sequential") return [...questions].sort(byTopicThenId);
  if (mode === "difficulty") {
    return [...questions].sort((a, b) => (a.difficulty ?? 0) - (b.difficulty ?? 0)
      || (TYPE_ORDER[a.type_key] ?? 9) - (TYPE_ORDER[b.type_key] ?? 9)
      || byTopicThenId(a, b));
  }
  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function recordGenerationTiming(name: string, start: number): void {
  const endMark = `${name}:end`;
  performance.mark(endMark);
  performance.measure(name, { start, end: endMark });
  logTiming(name, start);
}

async function selectForMarks(
  courseId: string,
  target: number,
  opts: Parameters<typeof matchingQuestionIds>[1],
  excludeIds: ReadonlySet<string>,
  keepIds: ReadonlySet<string>,
  onHydrating?: () => void,
  cachedCandidates?: Promise<SqlRow[]>,
  timingPrefix?: string,
  random?: () => number
): Promise<{ questions: Question[]; infeasible: boolean; nearestBelow: number; nearestAbove: number | null }> {
  const queryStart = performance.now();
  if (timingPrefix) performance.mark(`${timingPrefix}:candidate-query:start`);
  const rng = random ?? Math.random;
  const rows = [...await (cachedCandidates ?? matchingQuestionMarks(courseId, opts))];
  // Candidate order must not be inherited from storage so filtered selections
  // vary across runs; Fisher-Yates is stable regardless of filter clauses.
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  if (timingPrefix) recordGenerationTiming(`${timingPrefix}:candidate-query`, queryStart);
  // A question already used in another section must not be selected again;
  // author-pinned questions must be. Both are index sets into this section.
  const excluded = new Set<number>();
  const kept = new Set<number>();
  rows.forEach((row, index) => {
    const id = String(row.question_id);
    // An author-pinned question wins over the usage-history exclusion, so a
    // deliberately kept question is never dropped silently.
    if (keepIds.has(id)) kept.add(index);
    else if (excludeIds.has(id)) excluded.add(index);
  });
  const selectionStart = performance.now();
  if (timingPrefix) performance.mark(`${timingPrefix}:selection:start`);
  const { indexes, infeasible, nearestBelow, nearestAbove } = selectQuestionIndexes(
    rows.map((row) => Number(row.marks)),
    target,
    { excludeIndexes: excluded, keepIndexes: kept }
  );
  const pickedRows = indexes.map((index) => rows[index]);
  if (timingPrefix) recordGenerationTiming(`${timingPrefix}:selection`, selectionStart);
  onHydrating?.();
  const hydrateStart = performance.now();
  if (timingPrefix) performance.mark(`${timingPrefix}:hydration:start`);
  const questions = await hydrateQuestions(pickedRows.map((row) => String(row.question_id)));
  if (timingPrefix) recordGenerationTiming(`${timingPrefix}:hydration`, hydrateStart);
  return {
    questions,
    infeasible: Boolean(infeasible),
    nearestBelow: nearestBelow ?? 0,
    nearestAbove: nearestAbove ?? null,
  };
}

async function sectionQuestions(
  courseId: string,
  index: number,
  sec: TestSectionInput,
  usedQuestionIds: ReadonlySet<string>,
  keepQuestionIds: ReadonlySet<string>,
  onHydrating: () => void,
  candidateCache: Map<string, Promise<SqlRow[]>>,
  timingPrefix: string,
  random?: () => number
): Promise<{
  questions: Question[];
  marks: number;
  infeasible: boolean;
  nearestBelow: number;
  nearestAbove: number | null;
}> {
  const hasMarks = sec.marks !== undefined && sec.marks !== null;
  if (!hasMarks) throw new Error(`Section ${index}: set a marks target.`);
  const opts = {
    type_key: undefined,
    type_keys: sec.type_keys,
    difficulties: sec.difficulties,
    tag: sec.tag,
    node_ids: sec.node_ids,
    institutionYears: sec.source_filters,
  };
  const signature = JSON.stringify({
    courseId,
    type_key: opts.type_key ?? null,
    type_keys: [...(opts.type_keys ?? [])].sort(),
    difficulties: [...(opts.difficulties ?? [])].map(Number).sort((a, b) => a - b),
    node_ids: [...(opts.node_ids ?? [])].sort(),
    tag: opts.tag ?? null,
    institutionYears: [...(opts.institutionYears ?? [])]
      .map(({ institution, years }) => ({ institution, years: [...years].sort((a, b) => a - b) }))
      .sort((a, b) => a.institution.localeCompare(b.institution)),
  });
  let cachedCandidates = candidateCache.get(signature);
  if (!cachedCandidates) {
    cachedCandidates = matchingQuestionMarks(courseId, opts);
    candidateCache.set(signature, cachedCandidates);
  }
  const display = sec.name || `Section ${index + 1}`;
  const result = await selectForMarks(courseId, sec.marks!, opts, usedQuestionIds, keepQuestionIds, onHydrating, cachedCandidates, timingPrefix, random);
  const { questions, infeasible, nearestBelow, nearestAbove } = result;
  const secMarks = round2(questions.reduce((sum, q) => sum + (q.marks ?? 0), 0));
  if (!questions.length) {
    throw new Error(
      `No approved questions match ${display}. Try widening the topics/type filters, or set marks on matching questions.`
    );
  }
  if (infeasible) {
    // Never approximate silently: say why and what is actually achievable.
    const available = await estimateSectionMarks(courseId, opts);
    throw new Error(
      `${display} cannot hit ${sec.marks} marks. ${available} marks are available in this section, ` +
        `so the nearest achievable totals are ${nearestBelow} marks or ${nearestAbove ?? "none above"}. ` +
        `Lower the target to ${nearestBelow}${nearestAbove ? ` or raise it to ${nearestAbove}` : ""}, or widen the filters.`
    );
  }
  return { questions, marks: secMarks, infeasible, nearestBelow, nearestAbove };
}

/** Approved, unexcluded marks available to a section — for infeasibility messages. */
async function estimateSectionMarks(courseId: string, opts: Parameters<typeof matchingQuestionIds>[1]): Promise<number> {
  const f = buildFilters({
    courseId, approvedOnly: true, wholeQuestions: true,
    typeKeys: opts.type_keys, difficulties: opts.difficulties, nodeIds: opts.node_ids,
    tag: opts.tag,
    institutionYears: opts.institutionYears,
  });
  const row = await getFirst<SqlRow>(
    `SELECT COUNT(*) AS n, COALESCE(SUM(q.marks), 0) AS marks FROM question q WHERE ${f.where.join(" AND ")} AND q.marks IS NOT NULL`,
    f.params
  );
  return Number(row?.marks ?? 0);
}

/** Map each referenced asset path to its content hash, so de-duplication can
 *  collapse one picture that repeated imports stored under two asset ids. */
async function assetContentKeys(questions: Question[]): Promise<(assetPath: string) => string> {
  const paths = new Set<string>();
  const collect = (question: any) => {
    for (const slot of [question.body, question.hint, question.answer, question.solution, question.marking_criteria]) {
      for (const block of slot ?? []) {
        const path = block?.content?.asset_path;
        if (typeof path === "string" && path) paths.add(path);
      }
    }
    for (const option of question.mcq_options ?? []) {
      for (const block of option.content ?? []) {
        const path = block?.content?.asset_path;
        if (typeof path === "string" && path) paths.add(path);
      }
    }
    for (const part of question.parts ?? []) collect(part);
  };
  questions.forEach(collect);
  const keys = new Map<string, string>();
  for (const path of paths) {
    const blob = await getAsset(path);
    if (blob) keys.set(path, await contentHash(new Uint8Array(await blob.arrayBuffer())));
  }
  return (assetPath) => keys.get(assetPath) ?? assetPath;
}

export async function generateTest(
  courseId: string,
  payload: GenerateTestPayload
): Promise<GeneratedTestMeta> {
  const config = await getCourseFullConfig(courseId);
  if (!config) throw new Error("Course not found");
  const sections = payload.sections ?? [];
  const single = sections.length <= 1;
  let work: Array<TestSectionInput & { label: string | null; display: string }>;
  if (!sections.length) {
    if (!payload.target_marks || payload.target_marks <= 0) {
      throw new Error("target_marks must be greater than 0");
    }
    work = [{ marks: payload.target_marks, label: null, display: "Section 1" }];
  } else {
    work = sections.map((sec, i) => ({
      ...sec,
      label: sec.name ?? (single ? null : `Section ${String.fromCharCode(65 + i)}`),
      display: sec.name ?? `Section ${i + 1}`,
    }));
  }

  const sectionResults: TestSectionResult[] = [];
  const allQuestions: Question[] = [];
  const sectionQuestionsByWork: Array<{ label: string | null; questions: Question[] }> = [];
  let targetMarks = 0;
  const testId = newId("test");
  const timingPrefix = `test-generation:${testId}`;
  const generationStart = performance.now();
  performance.mark(`${timingPrefix}:start`);
  const selectionStart = performance.now();
  performance.mark(`${timingPrefix}:selection-and-hydration:start`);
  payload.onProgress?.({ phase: "selecting" });
  const candidateCache = new Map<string, Promise<SqlRow[]>>();
  // Usage history: never repeat questions from the last N tests when asked.
  const usedQuestionIds = new Set<string>();
  if (payload.excludeRecentTests && payload.excludeRecentTests > 0) {
    const recent = await all<SqlRow>(
      `SELECT question_ids_json FROM generated_test WHERE course_id = ? ORDER BY created_at DESC LIMIT ?`,
      [courseId, payload.excludeRecentTests]
    );
    for (const id of recentlyUsedQuestionIds(recent, payload.excludeRecentTests)) usedQuestionIds.add(id);
  }
  const keepQuestionIds = new Set(payload.keepQuestionIds ?? []);
  // Sections are solved in user-given order; each section excludes ids already
  // taken by earlier sections.
  const selected: Array<{ questions: Question[]; marks: number; infeasible: boolean; nearestBelow: number; nearestAbove: number | null }> = [];
  for (let i = 0; i < work.length; i++) {
    selected.push(await sectionQuestions(
      courseId, i, work[i], usedQuestionIds, keepQuestionIds,
      () => payload.onProgress?.({ phase: "hydrating" }),
      candidateCache,
      `${timingPrefix}:section-${i + 1}`,
      payload.random
    ));
    for (const q of selected[i].questions) usedQuestionIds.add(q.question_id);
  }
  recordGenerationTiming(`${timingPrefix}:selection-and-hydration`, selectionStart);
  // Resolve image bytes once, before the paper is built, so the same picture
  // stored under two asset ids still compares equal.
  const assetKey = await assetContentKeys(selected.flatMap((item) => item.questions));
  // Identical questions can still exist under different ids (an older import
  // stored the whole question twice). Only the first copy reaches the paper;
  // marks follow what was actually selected.
  const seenFingerprints = new Set<string>();
  for (let i = 0; i < work.length; i++) {
    const sec = work[i];
    const picked = orderSectionQuestions(selected[i].questions, payload.ordering ?? payload.shuffle)
      .map((question) => dedupeQuestion(question, assetKey))
      .filter((question) => {
        const key = questionFingerprint(question, assetKey);
        if (seenFingerprints.has(key)) return false;
        seenFingerprints.add(key);
        return true;
      });
    const marks = round2(picked.reduce((sum, q) => sum + (q.marks ?? 0), 0));
    allQuestions.push(...picked);
    sectionQuestionsByWork.push({ label: sec.label, questions: picked });
    sectionResults.push({
      name: sec.label ?? sec.display,
      question_count: picked.length,
      marks,
      count_requested: null,
      marks_requested: sec.marks ?? null,
    });
    if (sec.marks !== undefined && sec.marks !== null) targetMarks += sec.marks;
  }
  const questionCount = allQuestions.length;

  if (!allQuestions.length) {
    throw new Error("No questions were selected for this test.");
  }

  const stimulusStart = performance.now();
  const stimulusOrder: string[] = [];
  const stimulusQuestions = new Map<string, Set<number>>();
  const stimuliByQuestion = await getStimuliForQuestions(allQuestions.map((q) => q.question_id));
  for (let i = 0; i < allQuestions.length; i++) {
    for (const s of stimuliByQuestion.get(allQuestions[i].question_id) ?? []) {
      const ids = stimulusQuestions.get(s.stimulus_id);
      if (ids) {
        ids.add(i + 1);
      } else {
        stimulusOrder.push(s.stimulus_id);
        stimulusQuestions.set(s.stimulus_id, new Set([i + 1]));
      }
    }
  }
  const stimuli: Array<{ stimulus: StimulusWithContent; questionNumbers: number[] }> = [];
  for (const stimulusId of stimulusOrder) {
    const stimulus = await getStimulus(stimulusId);
    if (stimulus) {
      stimuli.push({
        stimulus,
        questionNumbers: Array.from(stimulusQuestions.get(stimulusId)!).sort((a, b) => a - b),
      });
    }
  }

  logTiming("generate:stimuli", stimulusStart, `${stimuli.length} stimuli`);

  const title = payload.title?.trim() || `${config.name} — Practice Test`;
  const format = payload.format ?? "docx";
  const achieved = round2(allQuestions.reduce((sum, q) => sum + (q.marks ?? 0), 0));
  // Frozen snapshot: solutions and later re-renders read this, never live questions.
  const snapshot = buildExamDocument({
    testId,
    title,
    courseName: config.name,
    format,
    generatedAt: nowUtc(),
    targetMarks: round2(targetMarks),
    totalMarks: achieved,
    sections: sectionQuestionsByWork,
    stimuli,
  });
  const renderStart = performance.now();
  performance.mark(`${timingPrefix}:render-and-export:start`);
  const { buildTestOutputs, ensureTestFileUrl, storeTestFiles } = await loadTestRuntime();
  const files = await buildTestOutputs({
    testId,
    title,
    courseName: config.name,
    format,
    questions: allQuestions,
    sectionResults,
    achievedMarks: achieved,
    sections: sectionQuestionsByWork,
    stimuli,
    doc: snapshot,
    onProgress: payload.onProgress,
  });
  recordGenerationTiming(`${timingPrefix}:render-and-export`, renderStart);
  payload.onProgress?.({ phase: "saving", questionCount });
  const savingStart = performance.now();
  performance.mark(`${timingPrefix}:saving:start`);
  await storeTestFiles(testId, files);
  const testUrl = (await ensureTestFileUrl(testId, "test")) ?? "";
  const previewUrl = (await ensureTestFileUrl(testId, "preview")) ?? "";
  // format 'pdf' is the HTML print pipeline, so its artifact is .html.
  const extension = format === "pdf" ? "html" : "docx";

  await run(
    `INSERT INTO generated_test (test_id, course_id, title, format, target_marks, achieved_marks,
        question_count, filter_json, question_ids_json, test_file_path, solutions_file_path, preview_file_path,
        document_json, solutions_generated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      testId,
      courseId,
      title,
      format,
      round2(targetMarks),
      achieved,
      allQuestions.length,
      JSON.stringify({
        ...payload,
        generated_sections: sectionQuestionsByWork.map((section) => ({
          label: section.label,
          question_ids: section.questions.map((question) => question.question_id),
        })),
      }),
      JSON.stringify(allQuestions.map((q) => q.question_id)),
      `${testId}-test.${extension}`,
      "",
      `${testId}-preview.html`,
      JSON.stringify(snapshot),
      0,
      nowUtc(),
    ]
  );
  recordGenerationTiming(`${timingPrefix}:saving`, savingStart);
  recordGenerationTiming(`${timingPrefix}:total`, generationStart);
  return {
    test_id: testId,
    title,
    format,
    target_marks: round2(targetMarks),
    achieved_marks: achieved,
    question_count: allQuestions.length,
    test_download_url: testUrl,
    preview_url: previewUrl,
    created_at: nowUtc(),
    section_results: sectionResults,
  };
}

export async function listTests(courseId: string, limit: number = 20): Promise<GeneratedTestMeta[]> {
  const rows = await all<SqlRow>(
    `SELECT * FROM generated_test WHERE course_id = ? ORDER BY created_at DESC LIMIT ?`,
    [courseId, limit]
  );
  const { ensureTestFileUrl } = await loadTestRuntime();
  return Promise.all(
    rows.map(async (r) => {
      const [testUrl, previewUrl, solutions] = await Promise.all([
        ensureTestFileUrl(r.test_id, "test"),
        ensureTestFileUrl(r.test_id, "preview"),
        getTestFile(r.test_id, "solutions"),
      ]);
      return {
        test_id: r.test_id,
        title: r.title,
        format: r.format,
        target_marks: r.target_marks,
        achieved_marks: r.achieved_marks,
        question_count: r.question_count,
        created_at: r.created_at,
        test_download_url: testUrl ?? "",
        preview_url: previewUrl ?? "",
        solutions_available: Boolean(solutions),
        settings: savedTestSettings(String(r.filter_json)) ?? undefined,
      };
    })
  );
}

export async function generateTestSolutions(testId: string, onProgress?: (completed: number, total: number) => void): Promise<void> {
  const solutionsStart = performance.now();
  const row = await getFirst<SqlRow>("SELECT * FROM generated_test WHERE test_id = ?", [testId]);
  if (!row) throw new Error("Generated test not found");
  const snapshot = parseExamDocument(row.document_json == null ? null : String(row.document_json));
  let doc: ReturnType<typeof buildExamDocument>;
  if (snapshot) {
    // Frozen at generation: later edits to source questions must not leak in.
    doc = snapshot;
  } else {
    // Legacy test with no snapshot: rebuild from live data once, then freeze it.
    const questionIds = parseQuestionIdList(String(row.question_ids_json));
    if (!questionIds.length) {
      throw new Error("This test's question list is unreadable, so its solutions cannot be rebuilt.");
    }
    const hydrateStart = performance.now();
    const questions = await hydrateQuestions(questionIds);
    logTiming("solutions:hydrate", hydrateStart, `${questions.length} questions`);
    const savedFilter = parseJson(String(row.filter_json));
    const generatedSections = Array.isArray(savedFilter.generated_sections)
      ? savedFilter.generated_sections as Array<{ label: string | null; question_ids: string[] }>
      : [];
    const questionById = new Map(questions.map((question) => [question.question_id, question]));
    const sections = generatedSections.length
      ? generatedSections.map((section) => ({
          label: section.label,
          questions: section.question_ids.map((id) => questionById.get(id)).filter((question): question is Question => !!question),
        }))
      : [{ label: null, questions }];
    doc = buildExamDocument({
      testId,
      title: String(row.title),
      format: String(row.format),
      generatedAt: nowUtc(),
      targetMarks: Number(row.target_marks) || 0,
      totalMarks: questions.reduce((sum, question) => sum + (question.marks ?? 0), 0),
      sections,
      legacy: true,
    });
  }
  const { createRenderer } = await import("./paperRenderer.ts");
  const renderer = createRenderer(String(row.format));
  const output = await renderer.renderSolutions(doc, new Map(), onProgress);
  const { storeTestSolutionFile } = await loadTestRuntime();
  await storeTestSolutionFile(testId, output);
  // Single write: flag the solutions as present, and freeze a legacy test's
  // first solutions build as its snapshot (existing snapshots are never rewritten).
  await run(
    "UPDATE generated_test SET solutions_generated = 1, document_json = COALESCE(document_json, ?) WHERE test_id = ?",
    [snapshot ? null : JSON.stringify(doc), testId]
  );
  logTiming("solutions:total", solutionsStart, `${row.format}`);
}

export async function rerenderTest(
  testId: string,
  onProgress?: (progress: { phase: "paper" | "preview" | "saving"; questionCount?: number; completedQuestions?: number }) => void,
): Promise<void> {
  const row = await getFirst<SqlRow>("SELECT * FROM generated_test WHERE test_id = ?", [testId]);
  if (!row) throw new Error("Generated test not found");

  const snapshot = parseExamDocument(row.document_json == null ? null : String(row.document_json));
  let doc: ReturnType<typeof buildExamDocument>;
  if (snapshot) {
    doc = snapshot;
  } else {
    const questionIds = parseQuestionIdList(String(row.question_ids_json));
    if (!questionIds.length) {
      throw new Error("This test's question list is unreadable, so it cannot be rerendered.");
    }
    const questions = await hydrateQuestions(questionIds);
    const savedFilter = parseJson(String(row.filter_json));
    const generatedSections = Array.isArray(savedFilter.generated_sections)
      ? savedFilter.generated_sections as Array<{ label: string | null; question_ids: string[] }>
      : [];
    const questionById = new Map(questions.map((question) => [question.question_id, question]));
    const sections = generatedSections.length
      ? generatedSections.map((section) => ({
          label: section.label,
          questions: section.question_ids.map((id) => questionById.get(id)).filter((q): q is Question => !!q),
        }))
      : [{ label: null, questions }];
    doc = buildExamDocument({
      testId,
      title: String(row.title),
      format: String(row.format),
      generatedAt: String(row.created_at ?? nowUtc()),
      targetMarks: Number(row.target_marks) || 0,
      totalMarks: questions.reduce((sum, q) => sum + (q.marks ?? 0), 0),
      sections,
      legacy: true,
    });
  }

  const format = String(row.format) as "docx" | "pdf";
  const sections = doc.sections.map((section) => ({
    label: section.label,
    questions: section.questions,
  })) as DocSection[];
  const stimuli = (doc.stimuli ?? []).map((item) => ({
    stimulus: item.stimulus,
    questionNumbers: item.questionNumbers,
  })) as any;
  const questions = sections.flatMap((section) => section.questions);
  const { buildTestOutputs, storeTestFiles } = await loadTestRuntime();
  const files = await buildTestOutputs({
    testId,
    title: String(row.title),
    courseName: doc.courseName ?? "",
    format,
    questions,
    sectionResults: [],
    achievedMarks: doc.totalMarks,
    sections,
    stimuli,
    doc,
    onProgress: (p) => {
      if (p.phase === "paper" || p.phase === "preview" || p.phase === "saving") {
        onProgress?.({ phase: p.phase as "paper" | "preview" | "saving", questionCount: p.questionCount, completedQuestions: p.completedQuestions });
      }
    },
  });
  await storeTestFiles(testId, files);
  onProgress?.({ phase: "saving" });

  if (Number(row.solutions_generated) === 1) {
    await generateTestSolutions(testId, (completed, total) => {
      onProgress?.({ phase: "paper", questionCount: total, completedQuestions: completed });
    });
  }
  logTiming("rerender:total", performance.now());
}


export async function deleteTest(testId: string): Promise<void> {
  await deleteStoredTestOutputs(testId);
  await run("DELETE FROM generated_test WHERE test_id = ?", [testId]);
}

// ---------- stimulus CRUD ----------

export interface StimulusCreatePayload {
  course_id: string;
  title?: string | null;
  attach_all?: boolean;
  body?: BlockPayload[];
}

export async function createStimulus(payload: StimulusCreatePayload): Promise<StimulusWithContent> {
  const course = await courseRow(payload.course_id);
  if (!course) throw new Error("Course not found");

  const stimulusId = newId("stim");
  const now = nowUtc();
  await run(
    `INSERT INTO stimulus (stimulus_id, course_id, title, attach_all, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [stimulusId, payload.course_id, payload.title ?? null, payload.attach_all ? 1 : 0, now, now]
  );

  const statements: Array<[string, any[]]> = [];
  insertStimulusBlocks(stimulusId, payload.body, statements);
  if (statements.length) {
    await runMany(statements);
  }
  return hydrateStimulus(stimulusId);
}

export async function updateStimulus(
  stimulusId: string,
  payload: Partial<StimulusCreatePayload>
): Promise<StimulusWithContent> {
  const existing = await getFirst<SqlRow>("SELECT * FROM stimulus WHERE stimulus_id = ?", [stimulusId]);
  if (!existing) throw new Error("Stimulus not found");

  const sets: string[] = [];
  const params: any[] = [];
  if (payload.title !== undefined) {
    sets.push("title = ?");
    params.push(payload.title ?? null);
  }
  if (payload.attach_all !== undefined) {
    sets.push("attach_all = ?");
    params.push(payload.attach_all ? 1 : 0);
  }
  if (sets.length) {
    sets.push("updated_at = ?");
    params.push(nowUtc());
    params.push(stimulusId);
    await run(`UPDATE stimulus SET ${sets.join(", ")} WHERE stimulus_id = ?`, params);
  } else if (payload.body !== undefined) {
    await run("UPDATE stimulus SET updated_at = ? WHERE stimulus_id = ?", [nowUtc(), stimulusId]);
  }

  if (payload.body !== undefined) {
    await run("DELETE FROM stimulus_block WHERE stimulus_id = ?", [stimulusId]);
    const statements: Array<[string, any[]]> = [];
    insertStimulusBlocks(stimulusId, payload.body, statements);
    if (statements.length) {
      await runMany(statements);
    }
  }

  return hydrateStimulus(stimulusId);
}

export async function deleteStimulus(stimulusId: string): Promise<void> {
  const existing = await getFirst<SqlRow>("SELECT stimulus_id FROM stimulus WHERE stimulus_id = ?", [stimulusId]);
  if (!existing) return;
  await run("DELETE FROM stimulus WHERE stimulus_id = ?", [stimulusId]);
}

export async function getStimulus(stimulusId: string): Promise<StimulusWithContent | null> {
  const s = await getFirst<SqlRow>("SELECT * FROM stimulus WHERE stimulus_id = ?", [stimulusId]);
  if (!s) return null;
  const blocks = await all<SqlRow>(
    "SELECT block_id, position, block_type, content_json FROM stimulus_block WHERE stimulus_id = ? ORDER BY position",
    [stimulusId]
  );
  return {
    stimulus_id: s.stimulus_id,
    course_id: s.course_id,
    title: s.title ?? null,
    attach_all: Number(s.attach_all) === 1,
    created_at: s.created_at,
    updated_at: s.updated_at,
    blocks: blocks.map(stimulusBlockOut),
  };
}

export async function listStimuliForCourse(courseId: string): Promise<Stimulus[]> {
  const rows = await all<SqlRow>(
    `SELECT stimulus_id, course_id, title, attach_all, created_at, updated_at
     FROM stimulus WHERE course_id = ? ORDER BY created_at DESC, stimulus_id`,
    [courseId]
  );
  return rows.map((r) => ({
    stimulus_id: r.stimulus_id,
    course_id: r.course_id,
    title: r.title ?? null,
    attach_all: Number(r.attach_all) === 1,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
}

export async function getStimuliForQuestion(questionId: string): Promise<Stimulus[]> {
  // A stimulus flagged attach_all is implicitly linked to every question in
  // its course, so new questions pick it up without a question_stimulus row.
  const rows = await all<SqlRow>(
    `SELECT s.stimulus_id, s.course_id, s.title, s.attach_all, s.created_at, s.updated_at
     FROM stimulus s
     WHERE s.stimulus_id IN (SELECT stimulus_id FROM question_stimulus WHERE question_id = ?)
        OR (s.attach_all = 1 AND s.course_id = (SELECT course_id FROM question WHERE question_id = ?))
     ORDER BY s.created_at DESC, s.stimulus_id`,
    [questionId, questionId]
  );
  return rows.map((r) => ({
    stimulus_id: r.stimulus_id,
    course_id: r.course_id,
    title: r.title ?? null,
    attach_all: Number(r.attach_all) === 1,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));
}

export async function getStimuliForQuestions(questionIds: string[]): Promise<Map<string, Stimulus[]>> {
  const byQuestion = new Map<string, Stimulus[]>();
  const ids = [...new Set(questionIds.map(String))];
  if (!ids.length) return byQuestion;
  const placeholders = ids.map(() => "?").join(", ");
  const rows = await all<SqlRow>(
    `SELECT qs.question_id, s.stimulus_id, s.course_id, s.title, s.attach_all, s.created_at, s.updated_at
     FROM question_stimulus qs JOIN stimulus s ON s.stimulus_id = qs.stimulus_id
     WHERE qs.question_id IN (${placeholders})
     UNION
     SELECT q.question_id, s.stimulus_id, s.course_id, s.title, s.attach_all, s.created_at, s.updated_at
     FROM question q JOIN stimulus s ON s.course_id = q.course_id AND s.attach_all = 1
     WHERE q.question_id IN (${placeholders})
     ORDER BY question_id, created_at DESC, stimulus_id`,
    [...ids, ...ids]
  );
  for (const row of rows) {
    const list = byQuestion.get(String(row.question_id)) ?? [];
    list.push({
      stimulus_id: row.stimulus_id,
      course_id: row.course_id,
      title: row.title ?? null,
      attach_all: Number(row.attach_all) === 1,
      created_at: row.created_at,
      updated_at: row.updated_at,
    });
    byQuestion.set(String(row.question_id), list);
  }
  return byQuestion;
}

export async function linkStimulusToQuestion(stimulusId: string, questionId: string): Promise<void> {
  await run(
    `INSERT OR IGNORE INTO question_stimulus (question_id, stimulus_id) VALUES (?, ?)`,
    [questionId, stimulusId]
  );
}

export async function unlinkStimulusFromQuestion(stimulusId: string, questionId: string): Promise<void> {
  await run(
    `DELETE FROM question_stimulus WHERE question_id = ? AND stimulus_id = ?`,
    [questionId, stimulusId]
  );
}

// ---------- question drawing notebooks ----------

function drawingPageOut(row: SqlRow): DrawingPage {
  let strokes: unknown;
  try { strokes = JSON.parse(row.strokes_json); } catch { strokes = []; }
  return {
    page_id: row.page_id,
    question_id: row.question_id,
    position: Number(row.position),
    title: row.title,
    background: row.background,
    strokes: Array.isArray(strokes) ? strokes : [],
  } as DrawingPage;
}

export async function getDrawingNotebook(questionId: string, attemptId?: string): Promise<DrawingNotebook> {
  if (typeof questionId !== "string" || !questionId.trim()) throw new Error("Invalid question id");
  if (attemptId !== undefined && (typeof attemptId !== "string" || !attemptId.trim())) throw new Error("Invalid attempt id");
  const instanceId = attemptId ?? null;
  let rows = await all<SqlRow>(
    "SELECT * FROM question_drawing_page WHERE question_id = ? AND attempt_id IS ? ORDER BY position, page_id", [questionId, instanceId]
  );
  if (!rows.length) {
    const pageId = newId("draw");
    await transaction((db) => db.run(
      `INSERT INTO question_drawing_page (page_id, question_id, position, title, background, strokes_json, updated_at, attempt_id)
       VALUES (?, ?, 0, 'Page 1', 'ruled', '[]', ?, ?)`, [pageId, questionId, nowUtc(), instanceId]
    ));
    rows = await all<SqlRow>(
      "SELECT * FROM question_drawing_page WHERE question_id = ? AND attempt_id IS ? ORDER BY position, page_id", [questionId, instanceId]
    );
  }
  return { question_id: questionId, pages: rows.map(drawingPageOut) };
}

export async function saveDrawingPage(questionId: string, page: DrawingPage, attemptId?: string): Promise<void> {
  validateDrawingPage(questionId, page);
  if (attemptId !== undefined && (typeof attemptId !== "string" || !attemptId.trim())) throw new Error("Invalid attempt id");
  const instanceId = attemptId ?? null;
  await transaction((db) => {
    const existing = db.exec("SELECT question_id, attempt_id FROM question_drawing_page WHERE page_id = ?", [page.page_id]);
    if (existing[0]?.values.length && String(existing[0].values[0][0]) !== questionId) {
      throw new Error("Drawing page belongs to another question");
    }
    if (existing[0]?.values.length && (existing[0].values[0][1] ?? null) !== instanceId) {
      throw new Error("Drawing page belongs to another attempt");
    }
    if (!existing[0]?.values.length) {
      const count = db.exec("SELECT COUNT(*) FROM question_drawing_page WHERE question_id = ? AND attempt_id IS ?", [questionId, instanceId]);
      if (Number(count[0]?.values[0]?.[0] ?? 0) >= MAX_DRAWING_NOTEBOOK_PAGES) {
        throw new Error(`A drawing notebook can have no more than ${MAX_DRAWING_NOTEBOOK_PAGES} pages`);
      }
    }
    db.run(
      `INSERT INTO question_drawing_page (page_id, question_id, position, title, background, strokes_json, updated_at, attempt_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(page_id) DO UPDATE SET position=excluded.position, title=excluded.title,
       background=excluded.background, strokes_json=excluded.strokes_json, updated_at=excluded.updated_at`,
      [page.page_id, questionId, page.position, page.title, page.background, JSON.stringify(page.strokes), nowUtc(), instanceId]
    );
  });
}

export async function deleteDrawingPage(questionId: string, pageId: string, attemptId?: string): Promise<void> {
  if (!questionId?.trim() || !pageId?.trim()) throw new Error("Invalid drawing page id");
  const instanceId = attemptId ?? null;
  await transaction((db) => {
    const count = db.exec("SELECT COUNT(*) FROM question_drawing_page WHERE question_id = ? AND attempt_id IS ?", [questionId, instanceId]);
    const pages = Number(count[0]?.values[0]?.[0] ?? 0);
    const target = db.exec("SELECT 1 FROM question_drawing_page WHERE question_id = ? AND page_id = ? AND attempt_id IS ?", [questionId, pageId, instanceId]);
    if (target[0]?.values.length && pages <= 1) throw new Error("A drawing notebook must keep at least one page");
    db.run("DELETE FROM question_drawing_page WHERE question_id = ? AND page_id = ? AND attempt_id IS ?", [questionId, pageId, instanceId]);
  });
}

export async function reorderDrawingPages(questionId: string, pageIds: string[], attemptId?: string): Promise<void> {
  if (!questionId?.trim() || !Array.isArray(pageIds) || pageIds.some((id) => typeof id !== "string" || !id.trim()) ||
      new Set(pageIds).size !== pageIds.length) throw new Error("Invalid drawing page order");
  const instanceId = attemptId ?? null;
  await transaction((db) => {
    const result = db.exec("SELECT page_id FROM question_drawing_page WHERE question_id = ? AND attempt_id IS ? ORDER BY position, page_id", [questionId, instanceId]);
    const current = (result[0]?.values ?? []).map(([id]) => String(id));
    if (current.length !== pageIds.length || current.some((id) => !pageIds.includes(id))) {
      throw new Error("Page order must include every notebook page exactly once");
    }
    pageIds.forEach((id, position) => db.run(
      "UPDATE question_drawing_page SET position = ?, updated_at = ? WHERE question_id = ? AND page_id = ? AND attempt_id IS ?",
      [position, nowUtc(), questionId, id, instanceId]
    ));
  });
}
export async function listDrawingNotebooksForCourse(courseId: string): Promise<DrawingNotebook[]> {
  const rows = await all<SqlRow>(
    `SELECT p.* FROM question_drawing_page p JOIN question q ON q.question_id = p.question_id
     WHERE q.course_id = ? AND p.attempt_id IS NULL ORDER BY p.question_id, p.position, p.page_id`,
    [courseId]
  );
  const grouped = new Map<string, DrawingPage[]>();
  for (const row of rows) {
    const page = drawingPageOut(row);
    const pages = grouped.get(page.question_id) ?? [];
    pages.push(page);
    grouped.set(page.question_id, pages);
  }
  return [...grouped].map(([question_id, pages]) => ({ question_id, pages }));
}

export async function importDrawingNotebooks(notebooks: DrawingNotebook[], questionIdMap: Map<string, string>): Promise<void> {
  for (const notebook of notebooks) {
    if (notebook.pages.length > MAX_DRAWING_NOTEBOOK_PAGES) {
      throw new Error(`A drawing notebook can have no more than ${MAX_DRAWING_NOTEBOOK_PAGES} pages`);
    }
    const questionId = questionIdMap.get(notebook.question_id);
    if (!questionId) continue;
    for (const page of notebook.pages) {
      await saveDrawingPage(questionId, { ...page, page_id: newId("draw"), question_id: questionId });
    }
  }
}
