import test from "node:test";
import assert from "node:assert/strict";

import { parseFilters, serializeFilters } from "./filters";
import { toDateOnly } from "@/lib/domain";
import { EDITAIS } from "@/lib/editais";

const today = toDateOnly("2026-10-21");

test("normalizes invalid values and calculates preset ranges", () => {
  const filters = parseFilters(new URLSearchParams("period=30d&disciplines=3,invalid,1,3&metric=bad&minQuestions=-4"), today);
  assert.deepEqual(filters.disciplineIds, [1, 3]);
  assert.equal(filters.from, "2026-09-22");
  assert.equal(filters.to, "2026-10-21");
  assert.equal(filters.metric, "accuracy");
  assert.equal(filters.minQuestions, 10);
});

test("normalizes future and reversed custom ranges consistently", () => {
  const filters = parseFilters({ period: "custom", from: "2026-11-01", to: "2026-09-01" }, today);
  assert.deepEqual({ from: filters.from, to: filters.to }, { from: "2026-09-01", to: "2026-10-21" });
});

test("canonical serialization round-trips shareable state", () => {
  const filters = parseFilters(new URLSearchParams("period=custom&from=2026-10-10&to=2026-10-20&disciplines=2,1&metric=safeAccuracy&minQuestions=20&subtopics=1&week=2026-10-21"), today);
  const serialized = serializeFilters(filters);
  assert.equal(serialized, "period=custom&from=2026-10-10&to=2026-10-20&disciplines=1%2C2&metric=safeAccuracy&minQuestions=20&subtopics=1&week=2026-10-18");
  assert.deepEqual(parseFilters(new URLSearchParams(serialized), today), filters);
});

const pre = EDITAIS["pre-edital"];
const pos = EDITAIS["pos-edital"];

function range(query: string, date: string, edital: typeof pre) {
  const { period, from, to } = parseFilters(new URLSearchParams(query), toDateOnly(date), edital);
  return [period, from, to];
}

test("counts the Pré-edital shortcuts back from 27/12/2026", () => {
  const date = "2027-03-10";
  assert.deepEqual(range("", date, pre), ["all", null, "2026-12-27"]);
  assert.deepEqual(range("period=today", date, pre), ["today", "2026-12-27", "2026-12-27"]);
  assert.deepEqual(range("period=7d", date, pre), ["7d", "2026-12-21", "2026-12-27"]);
  assert.deepEqual(range("period=30d", date, pre), ["30d", "2026-11-28", "2026-12-27"]);
  assert.deepEqual(range("period=90d", date, pre), ["90d", "2026-09-29", "2026-12-27"]);
  assert.deepEqual(range("period=month", date, pre), ["month", "2026-12-01", "2026-12-27"]);
});

test("goes back before 28/12/2026 in the Pós-edital, where questions follow the discipline", () => {
  assert.deepEqual(range("", "2026-12-28", pos), ["30d", "2026-11-29", "2026-12-28"]);
  assert.deepEqual(range("period=7d", "2027-01-01", pos), ["7d", "2026-12-26", "2027-01-01"]);
  assert.deepEqual(range("period=month", "2026-12-30", pos), ["month", "2026-12-01", "2026-12-30"]);
  assert.deepEqual(range("period=30d", "2027-03-10", pos), ["30d", "2027-02-09", "2027-03-10"]);
  assert.deepEqual(range("period=90d", "2027-03-10", pos), ["90d", "2026-12-11", "2027-03-10"]);
  assert.deepEqual(range("period=all", "2027-03-10", pos), ["all", null, null]);
});

test("trims custom ranges only at the last day of the Pré-edital", () => {
  const crossing = "period=custom&from=2026-12-01&to=2027-01-31";
  assert.deepEqual(range(crossing, "2027-03-10", pre), ["custom", "2026-12-01", "2026-12-27"]);
  assert.deepEqual(range(crossing, "2027-03-10", pos), ["custom", "2026-12-01", "2027-01-31"]);
});

test("drops disciplines of the other edital from the filter", () => {
  const query = new URLSearchParams("disciplines=1,10,11,22");
  assert.deepEqual(parseFilters(query, today, pre).disciplineIds, [1, 10]);
  assert.deepEqual(parseFilters(query, today, pos).disciplineIds, [11, 22]);
});
