import test from "node:test";
import assert from "node:assert/strict";

import {
  toDateOnly,
  validateCycleHours,
  validateCycleOrder,
  validateFilters,
  validatePageSize,
  validateQuestionSession,
  validateStudiedTopic,
  validateStudyHours,
  validateTopicLevel,
  MAX_COMMENT_LENGTH,
} from "./index";
import type { DisciplineId } from "./index";

const D1 = 1 as DisciplineId;
const D2 = 2 as DisciplineId;

test("validates question relationships and stable field errors", () => {
  const valid = validateQuestionSession(
    {
      studyDate: "2026-08-01",
      disciplineId: D1,
      questionsAttempted: 10,
      correctAnswers: 8,
      guesses: 2,
      correctGuesses: 1,
      difficulty: "medio",
      topic: null,
      subtopic: null,
      comment: "  Funções e questões  ",
    },
    { today: toDateOnly("2026-08-10") },
  );
  assert.equal(valid.success, true);
  if (valid.success) assert.equal(valid.data.comment, "Funções e questões");

  const invalid = validateQuestionSession(
    {
      studyDate: "2026-08-11",
      disciplineId: D1,
      questionsAttempted: 10,
      correctAnswers: 11,
      guesses: 2,
      correctGuesses: 3,
      difficulty: "medio",
      topic: null,
      subtopic: "Subtopico",
    },
    { today: toDateOnly("2026-08-10") },
  );
  assert.equal(invalid.success, false);
  if (!invalid.success) {
    assert.equal(invalid.error.error.code, "VALIDATION_ERROR");
    assert.ok(invalid.error.error.fields?.correctAnswers);
    assert.ok(invalid.error.error.fields?.studyDate);
    assert.ok(invalid.error.error.fields?.subtopic);
  }
});

test("validates hours, topics, and future dates", () => {
  assert.equal(
    validateStudyHours({ studyDate: "2026-08-10", hours: 1.25 }, { today: toDateOnly("2026-08-10") }).success,
    true,
  );
  assert.equal(
    validateStudyHours({ studyDate: "2026-08-10", hours: 24.001 }, { today: toDateOnly("2026-08-10") }).success,
    false,
  );
  assert.equal(
    validateStudiedTopic({ studyDate: "2026-08-10", disciplineId: D1, topic: "", subtopic: null }, { today: toDateOnly("2026-08-10") }).success,
    false,
  );
  assert.equal(
    validateStudiedTopic({ studyDate: "2026-08-11", disciplineId: D1, topic: "Direito", subtopic: null }, { today: toDateOnly("2026-08-10") }).success,
    false,
  );
  assert.equal(validateStudiedTopic({ studyDate: "2026-08-10", disciplineId: D1, topic: "Direito", subtopic: null, comment: "x".repeat(MAX_COMMENT_LENGTH + 1) }, { today: toDateOnly("2026-08-10") }).success, false);
});

test("preserves legacy text length and hour precision during migration", () => {
  const longTopic = "x".repeat(201);
  assert.equal(validateQuestionSession({
    studyDate: "2026-08-10",
    disciplineId: 1,
    questionsAttempted: 10,
    correctAnswers: 8,
    guesses: 1,
    correctGuesses: 1,
    difficulty: "medio",
    topic: longTopic,
    subtopic: null,
  }, { today: toDateOnly("2026-08-10"), allowLegacyTextLength: true }).success, true);
  assert.equal(validateStudyHours({ studyDate: "2026-08-10", hours: 3.383 }, { today: toDateOnly("2026-08-10"), allowLegacyPrecision: true }).success, true);
});

test("accepts long topics only when they belong to the catalog", () => {
  const longTopic = "x".repeat(201);
  const today = toDateOnly("2026-08-10");
  const isCatalogTopic = (disciplineId: DisciplineId, topic: string) => disciplineId === D1 && topic === longTopic;
  const question = { studyDate: "2026-08-10", questionsAttempted: 10, correctAnswers: 8, guesses: 0, correctGuesses: 0, difficulty: "medio", topic: longTopic, subtopic: null };
  const studied = { studyDate: "2026-08-10", topic: longTopic, subtopic: null };
  assert.equal(validateQuestionSession({ ...question, disciplineId: D1 }, { today, isCatalogTopic }).success, true);
  assert.equal(validateStudiedTopic({ ...studied, disciplineId: D1 }, { today, isCatalogTopic }).success, true);
  for (const options of [{ today }, { today, isCatalogTopic }]) {
    assert.equal(validateQuestionSession({ ...question, disciplineId: D2 }, options).success, false);
    assert.equal(validateStudiedTopic({ ...studied, disciplineId: D2 }, options).success, false);
  }
});

test("validates filter ranges and normalizes page size bounds", () => {
  const invalid = validateFilters({
    period: "custom",
    from: "2026-08-20",
    to: "2026-08-10",
    disciplineIds: [D1, D1],
    metric: "unknown",
    minQuestions: -1,
    includeSubtopics: false,
    week: null,
  });
  assert.equal(invalid.success, false);
  assert.equal(validatePageSize(0), 25);
  assert.equal(validatePageSize(1000), 100);
});

test("validates cycle uniqueness, known disciplines, and hour limits", () => {
  assert.equal(validateCycleOrder([D1, D2], [D1, D2]).success, true);
  assert.equal(validateCycleOrder([D1, D1], [D1, D2]).success, false);
  assert.equal(validateCycleOrder([D1, 3 as DisciplineId], [D1, D2]).success, false);
  assert.equal(validateCycleHours({ "1": 1.5 }).success, true);
  assert.equal(validateCycleHours({ "1": 60.1 }).success, false);
});

test("accepts a study level only for a topic of the discipline", () => {
  const isCatalogTopic = (id: DisciplineId, topic: string) => id === D1 && topic === "Crase";
  assert.deepEqual(validateTopicLevel({ topic: "Crase", level: "basico" }, D1, isCatalogTopic), { success: true, data: { disciplineId: D1, topic: "Crase", level: "basico" } });
  assert.equal(validateTopicLevel({ topic: "Crase", level: null }, D1, isCatalogTopic).success, true);
  for (const [value, id, field] of [
    [{ topic: "Crase", level: "basico" }, D2, "topic"],
    [{ topic: "Crase", level: "Básico" }, D1, "level"],
    [{ topic: "Crase" }, D1, "level"],
    [null, D1, "form"],
  ] as const) {
    const result = validateTopicLevel(value, id, isCatalogTopic);
    assert.deepEqual(result.success ? [] : Object.keys(result.error.error.fields ?? {}), [field]);
  }
});
