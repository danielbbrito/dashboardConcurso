import assert from "node:assert/strict";
import test from "node:test";

import { computeKpis, comparePhases, comparePhasesByArea, toDateOnly, weeklyPhaseSeries } from "./index";
import type { DisciplineId, MetricQuestion, TopicQuestionTotals } from "./index";

const CUTOFF = toDateOnly("2026-12-28");

function totals(disciplineId: number, topic: string | null, attempted: number, correct: number, guesses = 0, correctGuesses = 0): TopicQuestionTotals {
  return { disciplineId: disciplineId as DisciplineId, topic, attempted, correct, guesses, correctGuesses };
}

function day(data: string, attempted: number, correct: number, correctGuesses = 0): MetricQuestion {
  return { data: toDateOnly(data), disciplineId: 1 as DisciplineId, disciplineName: "D1", block: "basico", attempted, correct, guesses: correctGuesses, correctGuesses };
}

test("compares the phases and has no difference when one of them is empty", () => {
  const both = comparePhases([totals(1, null, 100, 70, 20, 10)], [totals(11, null, 50, 30, 5, 1)]);
  assert.equal(both.total.attempted, 150);
  assert.equal(both.total.correct, 100);
  assert.equal(both.accuracyDelta?.toFixed(6), "-10.000000");
  assert.equal(both.safeAccuracyDelta?.toFixed(6), "-2.000000");
  const onlyPre = comparePhases([totals(1, null, 100, 70)], []);
  assert.equal(onlyPre.post.accuracy, null);
  assert.equal(onlyPre.accuracyDelta, null);
  assert.equal(onlyPre.safeAccuracyDelta, null);
});

test("redistributes by area without losing or repeating questions", () => {
  const pre = [totals(1, "a", 10, 7, 2, 1), totals(1, "b", 20, 9), totals(2, null, 5, 5), totals(3, "x", 8, 1)];
  const post = [totals(11, "a", 40, 30, 4, 2), totals(1, "b", 6, 3), totals(77, "y", 3, 3)];
  const areaOf = (disciplineId: number, topic: string | null) => (disciplineId === 11 || topic === "a" ? 11 : topic === "b" ? 12 : disciplineId === 77 ? 99 : null);
  const areas = comparePhasesByArea(pre, post, [11, 12, 13], areaOf);
  assert.deepEqual(areas.map(({ area, pre: before, post: after }) => [area, before.attempted, after.attempted]), [[11, 10, 40], [12, 20, 6], [13, 0, 0], [null, 13, 3]]);
  const expected = computeKpis([...pre, ...post]);
  for (const key of ["attempted", "correct", "guesses", "correctGuesses"] as const) {
    assert.equal(areas.reduce((sum, row) => sum + row.total[key], 0), expected[key], key);
  }
});

test("builds continuous weeks and splits them at the cutoff", () => {
  const weeks = weeklyPhaseSeries([day("2026-12-09", 10, 5), day("2026-12-27", 20, 15, 5), day("2026-12-28", 4, 1)], CUTOFF);
  assert.deepEqual(weeks.map(({ weekStart, phase, attempted, accuracy, safeAccuracy }) => [weekStart, phase, attempted, accuracy, safeAccuracy]), [
    ["2026-12-07", "pre", 10, 0.5, 0.5],
    ["2026-12-14", "pre", 0, null, null],
    ["2026-12-21", "pre", 20, 0.75, 0.5],
    ["2026-12-28", "post", 4, 0.25, 0.25],
  ]);
});

test("shows the cutoff week even before the first session after it", () => {
  assert.deepEqual(weeklyPhaseSeries([day("2026-12-20", 10, 5)], CUTOFF).map(({ weekStart }) => weekStart), ["2026-12-14", "2026-12-21", "2026-12-28"]);
  assert.deepEqual(weeklyPhaseSeries([day("2027-01-12", 10, 5)], CUTOFF).map(({ weekStart }) => weekStart), ["2026-12-28", "2027-01-04", "2027-01-11"]);
  assert.deepEqual(weeklyPhaseSeries([], CUTOFF), []);
});
