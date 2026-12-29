import test from "node:test";
import assert from "node:assert/strict";

import { movingAverage, movingAverageStart, toDateOnly } from "./index";
import type { DisciplineId } from "./index";

const row = (data: string, attempted: number, correct: number) => ({ data: toDateOnly(data), disciplineId: 1 as DisciplineId, disciplineName: "A", block: "basico" as const, attempted, correct, guesses: 0, correctGuesses: 0 });

test("weighs each day by its questions, not by its percentage", () => {
  const { latest } = movingAverage([row("2026-10-01", 5, 0), row("2026-10-02", 95, 95)], 7, null);
  assert.equal(latest?.accuracy, 0.95);
  assert.equal(latest?.attempted, 100);
  assert.equal(latest?.dayAccuracy, 1);
});

test("has a point for every calendar day and drops days that leave the window", () => {
  const { points } = movingAverage([row("2026-10-01", 40, 20), row("2026-10-04", 40, 40)], 3, null);
  assert.deepEqual(points.map(({ data, accuracy, attempted }) => [data, accuracy, attempted]), [
    ["2026-10-01", 0.5, 40],
    ["2026-10-02", 0.5, 40],
    ["2026-10-03", 0.5, 40],
    ["2026-10-04", 1, 40],
  ]);
  assert.equal(points[3].windowStart, "2026-10-02");
});

test("leaves out windows with fewer than 30 questions", () => {
  const { points } = movingAverage([row("2026-10-01", 29, 29), row("2026-10-02", 1, 1)], 7, null);
  assert.deepEqual(points.map(({ accuracy }) => accuracy), [null, 1]);
});

test("uses the days before the period only to fill the windows", () => {
  const rows = [row("2026-10-01", 50, 25), row("2026-10-08", 50, 40), row("2026-10-09", 50, 40)];
  const from = toDateOnly("2026-10-09");
  assert.equal(movingAverageStart(from, 7), "2026-09-26");
  const { points, latest, previous } = movingAverage(rows, 7, from);
  assert.deepEqual(points.map(({ data }) => data), ["2026-10-09"]);
  assert.equal(latest?.accuracy, 0.8);
  assert.deepEqual([previous?.data, previous?.accuracy], ["2026-10-02", 0.5]);
  assert.deepEqual(movingAverage(rows, 7, toDateOnly("2026-10-10")).points, []);
  assert.equal(movingAverage([], 7, null).latest, null);
});
